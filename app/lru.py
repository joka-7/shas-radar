"""A small thread-safe LRU cache with a size bound, pinned keys and counters."""

from __future__ import annotations

import threading
from collections import OrderedDict
from collections.abc import Collection, Hashable, Iterable
from dataclasses import dataclass


@dataclass(frozen=True)
class CacheStats:
    """Counters of one cache since it was built."""

    entries: int
    max_entries: int
    hits: int
    misses: int
    evictions: int


def combine_stats(parts: Iterable[CacheStats]) -> CacheStats:
    """The sum of several caches' counters, for one report over a family of caches."""
    parts = list(parts)
    return CacheStats(
        sum(p.entries for p in parts),
        sum(p.max_entries for p in parts),
        sum(p.hits for p in parts),
        sum(p.misses for p in parts),
        sum(p.evictions for p in parts),
    )


class BoundedLRU[K: Hashable, V]:
    """Keeps the most recently used ``max_entries`` values; the rest are dropped.

    Every method takes one lock for its few dictionary operations, so concurrent readers
    and writers never see a half-updated order. A value dropped from the cache stays alive
    for as long as a request still holds it; only the cache's own reference goes.
    """

    def __init__(self, max_entries: int, pinned: Collection[K] = ()):
        """
        Args:
            max_entries: How many values to keep, at least 1.
            pinned: Keys that are never dropped, whatever their age. They still count
                toward ``max_entries``, so a bound below their number is exceeded.

        Raises:
            ValueError: If ``max_entries`` is below 1.
        """
        if max_entries < 1:
            raise ValueError(f"max_entries must be at least 1, got {max_entries}")
        self._max_entries = max_entries
        self._pinned = frozenset(pinned)
        self._lock = threading.Lock()
        self._items: OrderedDict[K, V] = OrderedDict()
        self._hits = 0
        self._misses = 0
        self._evictions = 0

    def get(self, key: K) -> V | None:
        """The value for ``key``, marked most recently used; ``None`` (a miss) if absent."""
        with self._lock:
            if key in self._items:
                self._items.move_to_end(key)
                self._hits += 1
                return self._items[key]
            self._misses += 1
            return None

    def peek(self, key: K) -> V | None:
        """The value for ``key`` without touching its age or the counters."""
        with self._lock:
            return self._items.get(key)

    def put(self, key: K, value: V) -> V:
        """Store ``value`` unless ``key`` is already there; return the value now held.

        A second writer that lost a race gets the first writer's value back, so both
        callers end up sharing one copy. Dropping beyond the bound removes the least
        recently used values that are not pinned.
        """
        with self._lock:
            held = self._items.setdefault(key, value)
            self._items.move_to_end(key)
            while len(self._items) > self._max_entries:
                if not self._drop_oldest():
                    break
            return held

    def evict_oldest(self) -> K | None:
        """Drop the least recently used value that is not pinned; return its key, if any."""
        with self._lock:
            return self._drop_oldest()

    def keys(self) -> list[K]:
        """The cached keys, least recently used first."""
        with self._lock:
            return list(self._items)

    def stats(self) -> CacheStats:
        """The counters and size right now."""
        with self._lock:
            return CacheStats(
                len(self._items), self._max_entries, self._hits, self._misses, self._evictions
            )

    def __contains__(self, key: object) -> bool:
        with self._lock:
            return key in self._items

    def __len__(self) -> int:
        with self._lock:
            return len(self._items)

    def _drop_oldest(self) -> K | None:
        """Drop the oldest unpinned entry. The caller holds the lock."""
        victim = next((key for key in self._items if key not in self._pinned), None)
        if victim is None:
            return None
        del self._items[victim]
        self._evictions += 1
        return victim
