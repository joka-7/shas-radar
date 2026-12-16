"""Search in the English of the Gemara, through an index kept in a file on disk.

``data/gemara-en.zip`` holds the translation a page at a time. This module builds, from it, one
SQLite full-text (FTS5) file and asks that file which paragraphs hold a word or phrase. The
index is read from disk by each query and never held in memory, so it costs the server (run
close to its memory limit, see ``app/memory_guard.py``) almost nothing but disk. The file is
built on first use and kept in a cache directory; it is rebuilt when the archive changes.
"""

from __future__ import annotations

import contextlib
import json
import os
import re
import sqlite3
import tempfile
import threading
import zipfile
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .corpus import Corpus
from .gemara_translation import DEFAULT_PATH

WORD = re.compile(r"[A-Za-z0-9]+(?:'[A-Za-z]+)?")
SCHEMA_VERSION = 1


class EnglishSearchError(Exception):
    """The English index cannot be built or read; the message says why."""


@dataclass(frozen=True)
class EnglishHit:
    """One paragraph of the translation that holds the searched words."""

    tractate_en: str
    daf: int
    amud: int
    index: int  # the paragraph's place on its page, as in ``TranslatedDaf.segments``


def query_words(raw: str) -> tuple[str, ...]:
    """The words of an English query, lower-cased; punctuation and quotes are dropped."""
    return tuple(word.lower() for word in WORD.findall(raw))


def _match_expression(words: tuple[str, ...]) -> str:
    # Each word is quoted so that nothing a visitor types can be read as FTS5 syntax.
    return '"' + " ".join(words) + '"'


def _paragraphs(path: Path) -> Iterator[tuple[str, int, int, int, str]]:
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if name == "header.json":
                continue
            tractate, _, page = name.removesuffix(".json").partition("/")
            daf, _, amud = page.partition(".")
            segments = json.loads(archive.read(name))["segments"]
            for index, text in enumerate(segments):
                if text:
                    yield tractate, int(daf), int(amud), index, text


class EnglishSearchIndex:
    """A word-and-phrase search over the English of the Gemara, backed by a file."""

    def __init__(self, archive: Path = DEFAULT_PATH, cache_dir: Path | None = None):
        """Say where the translation is and where the index file is kept; builds nothing yet.

        Args:
            archive: The translation (``data/gemara-en.zip``); without it nothing is found.
            cache_dir: Where the index file lives; the system's temporary directory by default.
        """
        self._archive = archive
        directory = cache_dir if cache_dir is not None else Path(tempfile.gettempdir())
        self._path = directory / "shas-radar-gemara-en.sqlite"
        self._lock = threading.Lock()
        self._ready = False

    @property
    def available(self) -> bool:
        """Whether there is a translation to search."""
        return self._archive.is_file()

    def _stamp(self) -> str:
        stat = self._archive.stat()
        return f"{SCHEMA_VERSION}:{stat.st_size}:{stat.st_mtime_ns}"

    def _is_current(self) -> bool:
        if not self._path.is_file():
            return False
        try:
            with (
                contextlib.closing(sqlite3.connect(f"file:{self._path}?mode=ro", uri=True)) as db,
                db,
            ):
                row = db.execute("SELECT value FROM meta WHERE key = 'stamp'").fetchone()
        except sqlite3.Error:
            return False
        return bool(row) and row[0] == self._stamp()

    def _build(self) -> None:
        partial = self._path.with_suffix(f".{os.getpid()}.part")
        try:
            self._path.parent.mkdir(parents=True, exist_ok=True)
            partial.unlink(missing_ok=True)
            with contextlib.closing(sqlite3.connect(partial)) as db, db:
                db.execute("CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
                db.execute(
                    "CREATE TABLE para (id INTEGER PRIMARY KEY, tractate TEXT NOT NULL,"
                    " daf INTEGER NOT NULL, amud INTEGER NOT NULL, idx INTEGER NOT NULL)"
                )
                db.execute(
                    "CREATE VIRTUAL TABLE fts USING fts5(text, content='',"
                    " tokenize='porter unicode61 remove_diacritics 2')"
                )
                for row_id, (tractate, daf, amud, index, text) in enumerate(
                    _paragraphs(self._archive), start=1
                ):
                    db.execute(
                        "INSERT INTO para VALUES (?, ?, ?, ?, ?)",
                        (row_id, tractate, daf, amud, index),
                    )
                    db.execute("INSERT INTO fts (rowid, text) VALUES (?, ?)", (row_id, text))
                db.execute("INSERT INTO meta VALUES ('stamp', ?)", (self._stamp(),))
            os.replace(partial, self._path)
        except (OSError, sqlite3.Error, zipfile.BadZipFile, KeyError, ValueError) as exc:
            with contextlib.suppress(OSError):
                partial.unlink(missing_ok=True)
            raise EnglishSearchError(f"{self._archive.name}: {exc!r}") from exc

    def _ensure(self) -> None:
        if self._ready:
            return
        with self._lock:
            if not self._ready:
                if not self._is_current():
                    self._build()
                self._ready = True

    def paragraph(self, hit: EnglishHit) -> str | None:
        """The English text of a hit, read from the archive; ``None`` if the page is not there."""
        with zipfile.ZipFile(self._archive) as archive:
            try:
                member = archive.read(f"{hit.tractate_en}/{hit.daf}.{hit.amud}.json")
            except KeyError:
                return None
        segments = json.loads(member)["segments"]
        return segments[hit.index] if hit.index < len(segments) else None

    def search(
        self, words: tuple[str, ...], tractates_en: Sequence[str] | None, limit: int, offset: int
    ) -> tuple[int, list[EnglishHit]]:
        """The paragraphs that hold ``words`` as a phrase, in reading order.

        Args:
            words: The query's words, from :func:`query_words`; a word matches its other
                forms too ("love" finds "loves").
            tractates_en: Only these tractates' English names, or ``None`` for all.
            limit: How many hits to return.
            offset: How many hits to skip first.

        Returns:
            The total number of paragraphs that match, and the requested slice of them.

        Raises:
            EnglishSearchError: If the index cannot be built or read.
        """
        if not words or not self.available:
            return 0, []
        self._ensure()
        where = "fts MATCH ?"
        args: list[object] = [_match_expression(words)]
        if tractates_en:
            where += f" AND para.tractate IN ({', '.join('?' * len(tractates_en))})"
            args.extend(tractates_en)
        join = "FROM fts JOIN para ON para.id = fts.rowid"
        try:
            with (
                contextlib.closing(sqlite3.connect(f"file:{self._path}?mode=ro", uri=True)) as db,
                db,
            ):
                db.execute("PRAGMA cache_size = -2000")
                total = db.execute(f"SELECT count(*) {join} WHERE {where}", args).fetchone()[0]
                rows = db.execute(
                    f"SELECT para.tractate, para.daf, para.amud, para.idx {join}"
                    f" WHERE {where} ORDER BY para.id LIMIT ? OFFSET ?",
                    [*args, limit, offset],
                ).fetchall()
        except sqlite3.Error as exc:
            raise EnglishSearchError(repr(exc)) from exc
        return total, [EnglishHit(*row) for row in rows]


def kwic(text: str, words: tuple[str, ...], before: int, after: int) -> tuple[str, str, str]:
    """A paragraph's words around the first place the query is found.

    A word of the query matches a word of the text that starts with its first letters, which
    is how a stemmed match ("loves" for "love") is found again to be shown.

    Args:
        text: The paragraph.
        words: The query's words.
        before: How many words to show before the match.
        after: How many words to show after it.

    Returns:
        The words before, the match and the words after; the match is empty if it is not found
        (the paragraph then opens the context after).
    """
    tokens = text.split()
    stems = [word[: max(3, len(word) - 2)] for word in words]
    plain = [token.lower() for token in tokens]

    def starts_at(position: int) -> bool:
        window = plain[position : position + len(stems)]
        return len(window) == len(stems) and all(
            re.sub(r"^\W+", "", token).startswith(stem)
            for token, stem in zip(window, stems, strict=True)
        )

    start = next((i for i in range(len(tokens)) if starts_at(i)), None)
    if start is None:
        return "", "", " ".join(tokens[:after])
    end = start + len(stems)
    return (
        " ".join(tokens[max(0, start - before) : start]),
        " ".join(tokens[start:end]),
        " ".join(tokens[end : end + after]),
    )


def english_group(
    index: EnglishSearchIndex,
    corpus: Corpus,
    raw: str,
    before: int,
    after: int,
    limit: int,
    tractate_he: str | None,
    offset: int,
) -> dict[str, Any]:
    """One English query's result group, shaped like a Hebrew one (``search_one``).

    Each result is a paragraph of the translation, shown with its words around the match; its
    Hebrew paragraph, location and citation come from ``corpus`` (a result carries
    ``"lang": "en"``, so the page knows the context is English).

    Args:
        index: The English index.
        corpus: The Bavli, which the translation is lined up with.
        raw: The query as typed.
        before: Words of context before the match.
        after: Words of context after it.
        limit: Results to return.
        tractate_he: Only this tractate (Hebrew name) or this seder's tractates (e.g.
            ``"סדר זרעים"``), or ``None``.
        offset: Results to skip first.

    Raises:
        EnglishSearchError: If the index cannot be built or read.
    """
    words = query_words(raw)
    scope = corpus.tractates_in_scope(tractate_he) if tractate_he else None
    if tractate_he and not scope:
        return empty_group(raw)
    total, hits = index.search(words, [tr.en for tr in scope] if scope else None, limit, offset)
    results = []
    for hit in hits:
        tractate = corpus.tractate_by_en(hit.tractate_en)
        english = index.paragraph(hit)
        if tractate is None or english is None:
            continue
        paragraphs = tractate.segments_under((hit.daf, hit.amud))
        if hit.index >= len(paragraphs):
            continue
        segment = paragraphs[hit.index][1]
        ahead, match, behind = kwic(english, words, before, after)
        results.append(
            {
                "book": corpus.book,
                "lang": "en",
                "kind": "exact",
                "before": ahead,
                "match": match,
                "after": behind,
                "tractate": {"he": tractate.he, "en": tractate.en},
                "seder": {"he": tractate.seder_he, "en": tractate.seder_en},
                "ref": list(tractate.ref_at(segment.start)),
                **tractate.ref_fields(segment.start),
                "citation": tractate.citation(segment.start),
                "citationEn": tractate.citation_en(segment.start),
                "sefariaUrl": tractate.sefaria_url(segment.start),
                "segment": hit.index,
                "fullParagraph": segment.text,
            }
        )
    return {
        "query": raw.strip(),
        "isPhrase": len(words) > 1,
        "total": total,
        "exactTotal": total,
        "prefixTotal": 0,
        "results": results,
    }


def empty_group(raw: str) -> dict[str, Any]:
    """A result group with no results, for a query that has nothing to search."""
    return {
        "query": raw.strip(),
        "isPhrase": len(query_words(raw)) > 1,
        "total": 0,
        "exactTotal": 0,
        "prefixTotal": 0,
        "results": [],
    }
