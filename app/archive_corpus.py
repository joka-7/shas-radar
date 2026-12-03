"""A book kept as one zip, a member per tractate, indexed one tractate at a time.

Rashi is searched, so it needs a word index, but indexing all 36 tractates at once costs about
140MB of resident memory for as long as the process lives. Here each tractate is read from
the archive and indexed when asked for, which takes under half a second (median 0.08s), and
only the last few stay in memory. The price is that a search runs inside one tractate: there
is no index over the whole book to search at once.
"""

from __future__ import annotations

import json
import zipfile
from contextlib import nullcontext
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .citation import CITATION_SCHEMES
from .corpus import Tractate
from .lru import BoundedLRU, CacheStats
from .memory_guard import MemoryGuard

# What indexing the largest tractate (Rashi on Shabbat, 142,000 words) adds, from the 63 bytes
# a word costs across the whole book. The guard uses it to make room first.
TRACTATE_EXPECTED_MB = 10


class TractateScopeRequiredError(ValueError):
    """A search or listing asked of the whole of a book that is only searched by tractate."""


@dataclass(frozen=True)
class ArchiveEntry:
    """What the archive's header says about one tractate, without reading the tractate."""

    he: str
    en: str
    seder_he: str
    seder_en: str
    sefaria_title: str


@dataclass(frozen=True)
class CorpusView:
    """The part of a corpus a search runs over: its book id and the tractates to scan."""

    book: str
    tractates: list[Tractate]


class ArchiveCorpus:
    """A book read a tractate at a time from a zip, with the corpus's lookups."""

    def __init__(
        self,
        path: Path,
        cache_size: int,
        guard: MemoryGuard | None = None,
    ):
        """Open the archive and read its header.

        Args:
            path: A zip written by ``scripts/build_dataset.py`` with ``write_archive``.
            cache_size: How many indexed tractates to keep in memory.
            guard: Makes room before a tractate is indexed; none means no memory check.
        """
        self._path = path
        self._guard = guard
        with zipfile.ZipFile(path) as archive:
            header: dict[str, Any] = json.loads(archive.read("header.json"))
        self.book: str = header["book"]
        self.source: str = header["source"]
        self.text_source: str = header["textSource"]
        self.license: str = header["license"]
        self.word_count: int = header["wordCount"]
        scheme_name = header["citationScheme"]
        if scheme_name not in CITATION_SCHEMES:
            raise ValueError(f"unknown citation scheme {scheme_name!r}")
        self._scheme = CITATION_SCHEMES[scheme_name]
        self.entries = [
            ArchiveEntry(t["he"], t["en"], t["sederHe"], t["seder"], t["sefariaTitle"])
            for t in header["tractates"]
        ]
        self._licenses = {t["en"]: t["license"] for t in header["tractates"] if "license" in t}
        self._cache: BoundedLRU[str, Tractate] = BoundedLRU(cache_size)

    def __len__(self) -> int:
        return self.word_count

    @property
    def tractates(self) -> list[Tractate]:
        """Not available: reading every tractate at once is what this class exists to avoid.

        Raises:
            TractateScopeRequiredError: Always. Use ``tractate_by_en``/``tractate_by_name``,
                ``scoped``, or ``entries`` for the list without the text.
        """
        raise TractateScopeRequiredError(self.book)

    def tractate_by_en(self, name_en: str) -> Tractate | None:
        """The tractate with this English name, read and indexed if it is not in memory."""
        if not any(entry.en == name_en for entry in self.entries):
            return None
        cached = self._cache.get(name_en)
        if cached is not None:
            return cached
        with self._guard.loading(TRACTATE_EXPECTED_MB) if self._guard else nullcontext():
            return self._cache.put(name_en, self._read(name_en))

    def tractate_by_name(self, name_he: str) -> Tractate | None:
        """The tractate with this Hebrew name, read and indexed if it is not in memory."""
        entry = next((e for e in self.entries if e.he == name_he), None)
        return self.tractate_by_en(entry.en) if entry else None

    def scoped(self, tractate_he: str | None) -> CorpusView:
        """The view a search runs over: just this tractate.

        Raises:
            TractateScopeRequiredError: If no tractate is named, since searching the whole
                book would index all of it.
            LookupError: If the book has no tractate of that name.
        """
        if not tractate_he:
            raise TractateScopeRequiredError(self.book)
        tractate = self.tractate_by_name(tractate_he)
        if tractate is None:
            raise LookupError(tractate_he)
        return CorpusView(self.book, [tractate])

    def loaded_tractates(self) -> list[str]:
        """The tractates in memory, least recently used first."""
        return self._cache.keys()

    def evict_oldest(self) -> bool:
        """Drop the least recently used tractate; whether one was dropped."""
        return self._cache.evict_oldest() is not None

    def cache_stats(self) -> CacheStats:
        """Hits, misses and evictions of the tractate cache."""
        return self._cache.stats()

    def _read(self, name_en: str) -> Tractate:
        with zipfile.ZipFile(self._path) as archive:
            entry: dict[str, Any] = json.loads(archive.read(f"{name_en}.json"))
        tractate = Tractate(
            entry["he"],
            entry["en"],
            entry["sederHe"],
            entry["seder"],
            entry["sefariaTitle"],
            self._scheme,
            self._licenses.get(name_en, self.license),
        )
        for section in entry["sections"]:
            ref = tuple(section["ref"])
            for segment_text in section["segments"]:
                tractate.add_segment(ref, segment_text)
        tractate.build_index()
        return tractate
