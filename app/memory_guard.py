"""Keep the process under a memory budget by dropping cached data before loading more.

Loading a book or a commentary tractate costs tens of megabytes at once, and a container of
512MB is killed, with every visitor's request, when it passes the limit. The guard reads the
process's resident memory (RSS) before each load and, if the load would pass the soft limit,
drops the least recently used cached data first. If even that cannot make room, it refuses the
load with ``MemoryPressureError`` so one request fails instead of the whole process.

Dropping a Python object frees memory to the allocator, not to the operating system, so RSS
stays high until ``malloc_trim`` hands it back; ``release_memory`` does both.
"""

from __future__ import annotations

import ctypes
import gc
import logging
import os
import resource
import threading
from collections.abc import Callable, Iterator, Mapping
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Any

log = logging.getLogger(__name__)

DEFAULT_SOFT_LIMIT_MB = 420
DEFAULT_HARD_LIMIT_MB = 480
DEFAULT_MAX_CACHED_TRACTATES = 4
# The most one commentary tractate adds once parsed (Steinsaltz, all tractates: about 26MB).
TRACTATE_EXPECTED_MB = 4
_STATM_PATH = "/proc/self/statm"


class MemoryPressureError(RuntimeError):
    """A load was refused because it would take the process past its hard memory limit."""


class MemoryConfigError(ValueError):
    """A memory setting in the environment is not a usable number; raised at startup."""


def read_int_env(environ: Mapping[str, str], name: str, default: int, minimum: int = 1) -> int:
    """An integer setting from the environment.

    Args:
        environ: The environment to read.
        name: The variable's name.
        default: The value when the variable is unset or empty.
        minimum: The smallest accepted value.

    Raises:
        MemoryConfigError: If the value is not an integer of at least ``minimum``.
    """
    raw = environ.get(name, "").strip()
    if not raw:
        return default
    try:
        value = int(raw)
    except ValueError:
        raise MemoryConfigError(f"{name} must be an integer, got {raw!r}") from None
    if value < minimum:
        raise MemoryConfigError(f"{name} must be at least {minimum}, got {value}")
    return value


def read_rss_mb() -> float:
    """The process's resident memory in MB.

    Reads ``/proc/self/statm`` (current RSS). Where that does not exist, falls back to the
    peak RSS from ``resource``, which only ever grows, so the guard is then conservative.
    """
    try:
        with open(_STATM_PATH, encoding="ascii") as handle:
            pages = int(handle.read().split()[1])
        return pages * os.sysconf("SC_PAGE_SIZE") / 1048576
    except (OSError, IndexError, ValueError):
        peak_kb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return peak_kb / 1024


def _load_malloc_trim() -> Callable[[int], int] | None:
    """glibc's ``malloc_trim``, or ``None`` where there is none (musl, macOS, Windows)."""
    try:
        trim: Callable[[int], int] = ctypes.CDLL("libc.so.6").malloc_trim
    except (OSError, AttributeError):
        return None
    return trim


_MALLOC_TRIM = _load_malloc_trim()


def release_memory() -> None:
    """Collect garbage and return freed heap pages to the operating system."""
    gc.collect()
    if _MALLOC_TRIM is not None:
        _MALLOC_TRIM(0)


@dataclass(frozen=True)
class MemoryConfig:
    """The memory budget: evict above ``soft_limit_mb``, refuse above ``hard_limit_mb``."""

    soft_limit_mb: int = DEFAULT_SOFT_LIMIT_MB
    hard_limit_mb: int = DEFAULT_HARD_LIMIT_MB

    def __post_init__(self) -> None:
        if self.soft_limit_mb >= self.hard_limit_mb:
            raise MemoryConfigError(
                f"MEMORY_SOFT_LIMIT_MB ({self.soft_limit_mb}) must be below "
                f"MEMORY_HARD_LIMIT_MB ({self.hard_limit_mb})"
            )

    @classmethod
    def from_environ(cls, environ: Mapping[str, str]) -> MemoryConfig:
        """Build from ``MEMORY_SOFT_LIMIT_MB`` and ``MEMORY_HARD_LIMIT_MB``.

        Raises:
            MemoryConfigError: If a value is not a positive integer or soft is not below hard.
        """
        return cls(
            read_int_env(environ, "MEMORY_SOFT_LIMIT_MB", DEFAULT_SOFT_LIMIT_MB),
            read_int_env(environ, "MEMORY_HARD_LIMIT_MB", DEFAULT_HARD_LIMIT_MB),
        )


class MemoryGuard:
    """Makes room before a load, using the evictors registered with it."""

    def __init__(
        self,
        config: MemoryConfig | None = None,
        rss_reader: Callable[[], float] = read_rss_mb,
        releaser: Callable[[], None] = release_memory,
    ):
        """
        Args:
            config: The limits; the defaults for a 512MB container if omitted.
            rss_reader: Returns the process's RSS in MB (replaced in tests).
            releaser: Frees garbage and heap pages (replaced in tests).
        """
        self.config = config or MemoryConfig()
        self._rss_reader = rss_reader
        self._releaser = releaser
        self._evictors: list[Callable[[], bool]] = []
        self._lock = threading.RLock()
        self._forced_evictions = 0
        self._refusals = 0

    @classmethod
    def from_environ(cls, environ: Mapping[str, str]) -> MemoryGuard:
        """A guard with the limits named in the environment."""
        return cls(MemoryConfig.from_environ(environ))

    def register_evictor(self, evictor: Callable[[], bool]) -> None:
        """Add a function that drops one cached value and returns whether it dropped any.

        Evictors are tried in registration order, so register the cheapest data to reload first.
        """
        self._evictors.append(evictor)

    def rss_mb(self) -> float:
        """The process's resident memory in MB now."""
        return self._rss_reader()

    def ensure_headroom(self, expected_mb: float) -> None:
        """Make room for a load of about ``expected_mb`` before it happens.

        Frees memory the allocator is holding, and if the load would still pass the soft limit,
        drops cached values one at a time until it would not or none are left.

        Raises:
            MemoryPressureError: If the load would still pass the hard limit with nothing
                left to drop.
        """
        with self._lock:
            rss = self._rss_reader()
            if rss + expected_mb <= self.config.soft_limit_mb:
                return
            self._releaser()
            rss = self._rss_reader()
            while rss + expected_mb > self.config.soft_limit_mb and self._evict_one():
                self._releaser()
                rss = self._rss_reader()
            if rss + expected_mb > self.config.hard_limit_mb:
                self._refusals += 1
                raise MemoryPressureError(
                    f"loading about {expected_mb:.0f}MB at {rss:.0f}MB resident would pass "
                    f"the {self.config.hard_limit_mb}MB limit"
                )

    @contextmanager
    def loading(self, expected_mb: float) -> Iterator[None]:
        """Hold the guard's lock while a load of about ``expected_mb`` happens.

        Makes room first (see ``ensure_headroom``). Loads then run one at a time, so two
        simultaneous ones cannot both judge the same RSS to have room and together pass the
        limit, and the transient peak of a load is never doubled.

        Raises:
            MemoryPressureError: As ``ensure_headroom``; the body does not run.
        """
        with self._lock:
            self.ensure_headroom(expected_mb)
            yield

    def snapshot(self) -> dict[str, Any]:
        """The guard's limits, current RSS and counters, for the health report."""
        return {
            "rssMb": round(self._rss_reader(), 1),
            "softLimitMb": self.config.soft_limit_mb,
            "hardLimitMb": self.config.hard_limit_mb,
            "forcedEvictions": self._forced_evictions,
            "refusedLoads": self._refusals,
        }

    def _evict_one(self) -> bool:
        """Drop one value from the first evictor that has any. The caller holds the lock."""
        for evictor in self._evictors:
            if evictor():
                self._forced_evictions += 1
                log.warning("memory soft limit: dropped one cached value")
                return True
        return False
