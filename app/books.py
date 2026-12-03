"""The books the app can search, which are enabled, and which are loaded.

Each book is one dataset file (see ``scripts/build_dataset.py``). Only the
default book is loaded at boot; any other enabled book is read the first time
a request asks for it and stays in memory until ``MAX_CACHED_BOOKS`` or the memory
guard (``app/memory_guard.py``) drops the least recently used one. Which books are available is
configuration (``ENABLED_BOOKS``), validated when the library is built so a
typo or a missing data file stops the server at startup instead of failing a
visitor's request.
"""

from __future__ import annotations

import gzip
import json
import threading
import zipfile
from collections.abc import Mapping, Sequence
from contextlib import nullcontext
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .archive_corpus import ArchiveCorpus
from .corpus import Corpus, load_corpus
from .lru import BoundedLRU, CacheStats, combine_stats
from .memory_guard import DEFAULT_MAX_CACHED_TRACTATES, MemoryGuard, read_int_env

DEFAULT_MAX_CACHED_BOOKS = 5

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DEFAULT_BOOK = "bavli"

# The dataset file writes its descriptive fields first and its (large)
# "tractates" list last, so everything up to this marker is a complete JSON
# object once closed -- enough to describe a book without loading it.
_HEADER_END = b',"tractates":'
_HEADER_READ_BYTES = 4096


class BookError(Exception):
    """Base class for errors about the book library."""


class UnknownBookError(BookError, LookupError):
    """A request named a book that does not exist or is not enabled."""


class BookConfigError(BookError, ValueError):
    """The configured set of books is invalid; raised at startup."""


@dataclass(frozen=True)
class Book:
    """One searchable book: who it is, and where its dataset lives."""

    id: str
    he: str
    en: str
    data_file: str
    # Set on a commentary keyed to another book's pages: the id of that book, and
    # what to put before one of its tractate names to get this book's (Rashi on
    # Berakhot is "Rashi on " + "Berakhot").
    commentary_on: str | None = None
    title_prefix: str = ""
    # Resident memory the book adds once loaded, measured on the production dataset; the
    # memory guard uses it to make room before the load, not to account for it afterwards.
    expected_mb: int = 100

    @property
    def data_path(self) -> Path:
        return DATA_DIR / self.data_file

    @property
    def is_archive(self) -> bool:
        """Whether the book is a zip read a tractate at a time, not a gzip read whole."""
        return self.data_file.endswith(".zip")


KNOWN_BOOKS: tuple[Book, ...] = (
    Book("bavli", "תלמוד בבלי", "Babylonian Talmud", "shas.json.gz", expected_mb=120),
    Book("yerushalmi", "תלמוד ירושלמי", "Jerusalem Talmud", "yerushalmi.json.gz", expected_mb=75),
    Book("mishnah", "משנה", "Mishnah", "mishnah.json.gz", expected_mb=5),
    Book("tosefta", "תוספתא", "Tosefta", "tosefta.json.gz", expected_mb=5),
    Book(
        "rashi",
        "רש״י על הבבלי",
        "Rashi on the Bavli",
        "rashi.zip",
        commentary_on="bavli",
        title_prefix="Rashi on ",
    ),
)


def read_header(path: Path) -> dict[str, Any]:
    """Read a dataset's descriptive fields without parsing the whole file.

    Args:
        path: A dataset written by ``scripts/build_dataset.py``.

    Returns:
        Every field that precedes the ``tractates`` list.

    Raises:
        BookConfigError: If the file does not start with a header followed by
            ``tractates``.
    """
    if path.suffix == ".zip":
        with zipfile.ZipFile(path) as archive:
            header: dict[str, Any] = json.loads(archive.read("header.json"))
        header.pop("tractates", None)
        return header
    with gzip.open(path, "rb") as handle:
        head = handle.read(_HEADER_READ_BYTES)
    end = head.find(_HEADER_END)
    if end < 0:
        raise BookConfigError(f"{path}: no dataset header found ahead of 'tractates'")
    gzip_header: dict[str, Any] = json.loads(head[:end] + b"}")
    return gzip_header


class BookLibrary:
    """The enabled books, loaded lazily and shared by every request."""

    def __init__(
        self,
        enabled: Sequence[Book],
        default: str = DEFAULT_BOOK,
        max_cached_books: int = DEFAULT_MAX_CACHED_BOOKS,
        guard: MemoryGuard | None = None,
        max_cached_tractates: int = DEFAULT_MAX_CACHED_TRACTATES,
    ):
        """
        Args:
            enabled: The books to serve, in the order they should be listed.
            default: The id of the book used when a request names none. It is never dropped
                from memory.
            max_cached_books: How many books to keep in memory at once.
            guard: Makes room before a book is loaded; none means no memory check.
            max_cached_tractates: How many indexed tractates an archive book keeps in memory.

        Raises:
            BookConfigError: If ``enabled`` is empty or repeats an id, the
                default is not among them, or a data file is missing.
        """
        if not enabled:
            raise BookConfigError("at least one book must be enabled")
        self._books = {book.id: book for book in enabled}
        if len(self._books) != len(enabled):
            raise BookConfigError("a book is listed more than once")
        if default not in self._books:
            raise BookConfigError(f"the default book {default!r} must be enabled")
        for book in enabled:
            if not book.data_path.is_file():
                raise BookConfigError(f"data file for {book.id!r} is missing: {book.data_path}")
        self.default = default
        self._locks = {book_id: threading.Lock() for book_id in self._books}
        self._loaded: BoundedLRU[str, Corpus] = BoundedLRU(max_cached_books, pinned=[default])
        self._guard = guard
        # An archive book is opened at once, since that reads only its header; its tractates
        # are indexed as they are asked for and dropped before any whole book is.
        self._archives = {
            book.id: ArchiveCorpus(book.data_path, max_cached_tractates, guard)
            for book in enabled
            if book.is_archive
        }
        if guard is not None:
            for archive in self._archives.values():
                guard.register_evictor(archive.evict_oldest)
            guard.register_evictor(self.evict_oldest)
        self._headers: dict[str, dict[str, Any]] = {}

    @classmethod
    def from_environ(
        cls, environ: Mapping[str, str], guard: MemoryGuard | None = None
    ) -> BookLibrary:
        """Build the library from ``ENABLED_BOOKS`` (comma-separated ids).

        Unset means just the default book. ``MAX_CACHED_BOOKS`` bounds how many stay loaded.

        Raises:
            BookConfigError: If a listed id is not a known book, or the
                resulting set is invalid (see ``__init__``).
        """
        known = {book.id: book for book in KNOWN_BOOKS}
        ids = [part.strip() for part in environ.get("ENABLED_BOOKS", DEFAULT_BOOK).split(",")]
        ids = [book_id for book_id in ids if book_id]
        unknown = [book_id for book_id in ids if book_id not in known]
        if unknown:
            raise BookConfigError(
                f"ENABLED_BOOKS names unknown books {unknown}; known: {sorted(known)}"
            )
        max_cached = read_int_env(environ, "MAX_CACHED_BOOKS", DEFAULT_MAX_CACHED_BOOKS)
        tractates = read_int_env(environ, "MAX_CACHED_TRACTATES", DEFAULT_MAX_CACHED_TRACTATES)
        return cls(
            [known[book_id] for book_id in ids],
            max_cached_books=max_cached,
            guard=guard,
            max_cached_tractates=tractates,
        )

    def books(self) -> list[Book]:
        """The enabled books, in configured order."""
        return list(self._books.values())

    def commentary_for(self, book_id: str) -> Book | None:
        """The enabled book that comments on ``book_id``'s pages, if there is one."""
        return next((b for b in self._books.values() if b.commentary_on == book_id), None)

    def book(self, book_id: str) -> Book:
        """The enabled book with this id.

        Raises:
            UnknownBookError: If there is no such enabled book.
        """
        try:
            return self._books[book_id]
        except KeyError:
            raise UnknownBookError(book_id) from None

    def header(self, book_id: str) -> dict[str, Any]:
        """The book's descriptive fields (license, source, ...) without loading it."""
        book = self.book(book_id)
        if book.id not in self._headers:
            self._headers[book.id] = read_header(book.data_path)
        return self._headers[book.id]

    def is_loaded(self, book_id: str) -> bool:
        """Whether the book is in memory; for an archive book, whether any tractate is."""
        if book_id in self._archives:
            return bool(self._archives[book_id].loaded_tractates())
        return book_id in self._loaded

    def archive_tractates(self) -> dict[str, list[str]]:
        """The indexed tractates in memory, by archive book id."""
        return {book_id: a.loaded_tractates() for book_id, a in self._archives.items()}

    def archive_stats(self) -> CacheStats:
        """Hits, misses and evictions summed over the archive books' tractate caches."""
        return combine_stats(a.cache_stats() for a in self._archives.values())

    def archive(self, book_id: str) -> ArchiveCorpus | None:
        """The book as an archive read a tractate at a time, or ``None`` if it is read whole."""
        self.book(book_id)
        return self._archives.get(book_id)

    def loaded_ids(self) -> list[str]:
        """The ids of the books in memory, least recently used first."""
        return self._loaded.keys()

    def cache_stats(self) -> CacheStats:
        """Hits, misses and evictions of the book cache."""
        return self._loaded.stats()

    def evict_oldest(self) -> bool:
        """Drop the least recently used book that is not the default; whether one was dropped.

        A request that already holds the book keeps using it; the memory is freed once the
        last of them finishes.
        """
        return self._loaded.evict_oldest() is not None

    def corpus(self, book_id: str) -> Corpus | ArchiveCorpus:
        """The book's corpus, loading it on first use.

        An archive book answers with its ``ArchiveCorpus``, which loads a tractate at a time.

        A lock per book keeps two simultaneous first requests from each
        reading the dataset, which would briefly hold two copies in memory.
        The memory guard, if there is one, makes room first.

        Raises:
            UnknownBookError: If there is no such enabled book.
            MemoryPressureError: If there is no room for the book even after
                dropping every other cached one.
        """
        book = self.book(book_id)
        if book.id in self._archives:
            return self._archives[book.id]
        loaded = self._loaded.get(book.id)
        if loaded is not None:
            return loaded
        with self._locks[book.id]:
            loaded = self._loaded.peek(book.id)
            if loaded is None:
                with self._guard.loading(book.expected_mb) if self._guard else nullcontext():
                    loaded = self._loaded.put(book.id, load_corpus(book.data_path))
            return loaded
