"""Commentaries shown under each mishna but never searched: Bartenura, Rambam, Tosafot Yom Tov.

Each is one zip (``scripts/build_mishnah_commentaries.py``), a member per tractate, read when a
chapter of that tractate is first asked for; only the last few stay in memory. They are indexed
by chapter, mishna and comment, so a comment sits under the mishna it explains with no guessing.
"""

from __future__ import annotations

import json
import zipfile
from collections.abc import Mapping, Sequence
from contextlib import nullcontext
from dataclasses import dataclass
from pathlib import Path

from .books import DATA_DIR, BookConfigError, BookError, BookLibrary
from .lru import BoundedLRU, CacheStats, combine_stats
from .memory_guard import (
    DEFAULT_MAX_CACHED_TRACTATES,
    TRACTATE_EXPECTED_MB,
    MemoryGuard,
    read_int_env,
)
from .reader import NotChapteredBookError, TractateNotFoundError, chapter_numbers, is_chaptered

DEFAULT_CACHE_SIZE = DEFAULT_MAX_CACHED_TRACTATES
MISHNAH_BOOK = "mishnah"


class UnknownMishnahCommentaryError(BookError, LookupError):
    """A request named a Mishnah commentary that does not exist or is not enabled."""


@dataclass(frozen=True)
class MishnahCommentary:
    """One display-only commentary on the Mishnah: who it is and where its archive is."""

    id: str
    he: str
    en: str
    data_file: str  # under data/

    @property
    def data_path(self) -> Path:
        """Where the archive is, under ``data/``."""
        return DATA_DIR / self.data_file


# In the order the reader lists them: the Rishonim, then the Acharon.
KNOWN_MISHNAH_COMMENTARIES: tuple[MishnahCommentary, ...] = (
    MishnahCommentary("bartenura", "ברטנורא", "Bartenura", "bartenura.zip"),
    MishnahCommentary("rambam", "רמב״ם", "Rambam", "rambam.zip"),
    MishnahCommentary(
        "tosafot-yom-tov", "תוספות יום טוב", "Tosafot Yom Tov", "tosafot-yom-tov.zip"
    ),
)


@dataclass(frozen=True)
class StoredMishnahTractate:
    """One tractate's commentary: ``chapters[c - 1][m - 1]`` is mishna ``m`` of chapter ``c``."""

    he: str
    en: str
    license: str | None
    chapters: Sequence[Sequence[Sequence[str]]]


class MishnahCommentaryStore:
    """One commentary's archive, read a tractate at a time."""

    def __init__(
        self,
        info: MishnahCommentary,
        path: Path | None = None,
        cache_size: int = DEFAULT_CACHE_SIZE,
        guard: MemoryGuard | None = None,
    ):
        """Open an archive and read its header.

        Args:
            info: The commentary this archive holds.
            path: The archive; ``info.data_path`` unless a test supplies another.
            cache_size: How many tractates to keep in memory.
            guard: Makes room before a tractate is read; none means no memory check.
        """
        self.info = info
        self._path = path or info.data_path
        self._guard = guard
        self._cache: BoundedLRU[str, StoredMishnahTractate] = BoundedLRU(cache_size)
        with zipfile.ZipFile(self._path) as archive:
            header = json.loads(archive.read("header.json"))
        self._members = {tractate["en"] for tractate in header["tractates"]}

    def tractate(self, name: str) -> StoredMishnahTractate | None:
        """The commentary on a tractate, or ``None`` if it has none.

        Args:
            name: The tractate's English name in the Mishnah book, e.g. ``"Mishnah Berakhot"``.
        """
        if name not in self._members:
            return None
        cached = self._cache.get(name)
        if cached is not None:
            return cached
        # Only a read waits on the guard, so a cached tractate never does. Two first
        # requests for one tractate may each read it; the second keeps the first's copy.
        with self._guard.loading(TRACTATE_EXPECTED_MB) if self._guard else nullcontext():
            with zipfile.ZipFile(self._path) as archive:
                member = json.loads(archive.read(f"{name}.json"))
            stored = StoredMishnahTractate(
                he=member["he"],
                en=member["en"],
                license=member.get("license"),
                chapters=member["chapters"],
            )
            return self._cache.put(name, stored)

    def evict_oldest(self) -> bool:
        """Drop the least recently used tractate; whether one was dropped."""
        return self._cache.evict_oldest() is not None

    def loaded_tractates(self) -> list[str]:
        """The tractates in memory, least recently used first."""
        return self._cache.keys()

    def cache_stats(self) -> CacheStats:
        """Hits, misses and evictions of this store's tractate cache."""
        return self._cache.stats()


class MishnahCommentaryStores:
    """The enabled Mishnah commentaries."""

    def __init__(
        self,
        enabled: Sequence[MishnahCommentary],
        cache_size: int = DEFAULT_CACHE_SIZE,
        guard: MemoryGuard | None = None,
    ):
        """Open each enabled commentary's archive.

        Raises:
            BookConfigError: If one is listed twice or its data file is missing.
        """
        ids = [info.id for info in enabled]
        if len(set(ids)) != len(ids):
            raise BookConfigError("a Mishnah commentary is listed more than once")
        for info in enabled:
            if not info.data_path.is_file():
                raise BookConfigError(f"data file for {info.id!r} is missing")
        self._stores = {
            info.id: MishnahCommentaryStore(info, cache_size=cache_size, guard=guard)
            for info in enabled
        }
        if guard is not None:
            for store in self._stores.values():
                guard.register_evictor(store.evict_oldest)

    @classmethod
    def from_environ(
        cls, environ: Mapping[str, str], guard: MemoryGuard | None = None
    ) -> MishnahCommentaryStores:
        """Build the registry from ``ENABLED_MISHNAH_COMMENTARIES`` (comma-separated ids).

        Unset means every known commentary; set but empty means none.

        Raises:
            BookConfigError: If a listed id is not a known commentary.
        """
        known = {info.id: info for info in KNOWN_MISHNAH_COMMENTARIES}
        cache_size = read_int_env(environ, "MAX_CACHED_TRACTATES", DEFAULT_CACHE_SIZE)
        if "ENABLED_MISHNAH_COMMENTARIES" not in environ:
            return cls(list(KNOWN_MISHNAH_COMMENTARIES), cache_size, guard)
        ids = [part.strip() for part in environ["ENABLED_MISHNAH_COMMENTARIES"].split(",")]
        ids = [commentary_id for commentary_id in ids if commentary_id]
        unknown = [commentary_id for commentary_id in ids if commentary_id not in known]
        if unknown:
            raise BookConfigError(
                f"ENABLED_MISHNAH_COMMENTARIES names unknown commentaries {unknown}; "
                f"known: {sorted(known)}"
            )
        return cls([known[commentary_id] for commentary_id in ids], cache_size, guard)

    def loaded_tractates(self) -> dict[str, list[str]]:
        """The tractates in memory, by commentary id."""
        return {cid: store.loaded_tractates() for cid, store in self._stores.items()}

    def cache_stats(self) -> CacheStats:
        """Hits, misses and evictions summed over every store."""
        return combine_stats(store.cache_stats() for store in self._stores.values())

    def infos(self) -> list[MishnahCommentary]:
        """The enabled commentaries, in configured order."""
        return [store.info for store in self._stores.values()]

    def store(self, commentary_id: str) -> MishnahCommentaryStore:
        """One enabled commentary's store.

        Raises:
            UnknownMishnahCommentaryError: If it is not an enabled commentary.
        """
        try:
            return self._stores[commentary_id]
        except KeyError:
            raise UnknownMishnahCommentaryError(commentary_id) from None


@dataclass(frozen=True)
class ChapterComments:
    """A commentary's comments on each mishna of one chapter."""

    commentary: MishnahCommentary
    tractate: StoredMishnahTractate | None
    chapter: int
    mishnayot: list[
        tuple[int, list[str]]
    ]  # (mishna number, its comments), only mishnayot with some

    def as_dict(self) -> dict[str, object]:
        """The JSON shape of ``GET /api/mishnah-commentary``."""
        return {
            "commentary": {
                "id": self.commentary.id,
                "he": self.commentary.he,
                "en": self.commentary.en,
            },
            "tractate": {"he": self.tractate.he, "en": self.tractate.en} if self.tractate else None,
            "chapter": self.chapter,
            "license": self.tractate.license if self.tractate else None,
            "mishnayot": [
                {"section": number, "comments": list(comments)}
                for number, comments in self.mishnayot
            ],
        }


def mishnah_commentary_on_chapter(
    library: BookLibrary,
    stores: MishnahCommentaryStores,
    commentary_id: str,
    tractate_he: str,
    chapter: int,
) -> ChapterComments:
    """A commentary's comments on each mishna of one chapter of the Mishnah.

    Args:
        library: The enabled books.
        stores: The enabled Mishnah commentaries.
        commentary_id: The commentary, e.g. ``"bartenura"``.
        tractate_he: The Mishnah's tractate, by its Hebrew name.
        chapter: The chapter number, from 1.

    Returns:
        The mishnayot it has comments on, in order. A tractate or chapter it does not
        cover gives no mishnayot rather than an error.

    Raises:
        UnknownMishnahCommentaryError: If ``commentary_id`` is not an enabled commentary.
        UnknownBookError: If the Mishnah is not an enabled book.
        TractateNotFoundError: If the Mishnah has no such tractate.
        NotChapteredBookError: If the tractate is not numbered by chapter.
    """
    store = stores.store(commentary_id)
    base = library.corpus(MISHNAH_BOOK).tractate_by_name(tractate_he)
    if base is None:
        raise TractateNotFoundError(tractate_he)
    if not is_chaptered(base):
        raise NotChapteredBookError(MISHNAH_BOOK)
    tractate = store.tractate(base.en)
    if tractate is None or chapter not in chapter_numbers(base) or chapter > len(tractate.chapters):
        return ChapterComments(store.info, tractate, chapter, [])
    return ChapterComments(
        store.info,
        tractate,
        chapter,
        [
            (number, list(comments))
            for number, comments in enumerate(tractate.chapters[chapter - 1], start=1)
            if comments
        ],
    )
