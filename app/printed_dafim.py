"""The dafim of the printed Shas that are not the Bavli's: Shekalim, Kinnim and Middot.

The Daf Yomi cycle reads them by daf, but their text is the Yerushalmi's (Shekalim) and the
Mishnah's (Kinnim, Middot), so the Bavli's dataset has none of it.
``scripts/build_printed_dafim.py`` lays that text out by page in ``data/printed-dafim.json.gz``,
and this reads it. The tractates are for reading only: a search finds their words in the book they
come from, once.
"""

from __future__ import annotations

import gzip
import json
from dataclasses import dataclass
from functools import cached_property
from pathlib import Path
from typing import Any

from .books import DATA_DIR
from .citation import CITATION_SCHEMES, Ref
from .commentary import Comment
from .corpus import Tractate
from .hebrew import tokenize
from .mishnah_commentary import MISHNAH_BOOK, MishnahCommentaryStores

DEFAULT_PATH = DATA_DIR / "printed-dafim.json.gz"


@dataclass(frozen=True)
class PrintedTractate:
    """One tractate laid out by daf, and where each of its paragraphs comes from."""

    tractate: Tractate
    after: str  # the Bavli's tractate it follows in the print, by English name
    source_book: str
    source_he: str
    source_en: str
    places: dict[Ref, list[list[int]]]  # page -> the source location of each paragraph
    words: int  # of the text itself: a paragraph two pages share counts once

    def source_json(self, page: Ref) -> dict[str, Any]:
        """What ``GET /api/daf`` adds for a page: the source text, and each paragraph's place in it.

        Sefaria has no such dafim, so the page's link goes to where its text begins there.
        """
        first = tuple(self.places[page][0])
        scheme = CITATION_SCHEMES[
            "chapter" if self.source_book == MISHNAH_BOOK else "chapter-segment"
        ]
        return {
            "sefariaUrl": scheme.sefaria_url(self.tractate.sefaria_title, first),
            "source": {"book": self.source_book, "he": self.source_he, "en": self.source_en},
            "places": self.places[page],
        }


class PrintedDafim:
    """The three tractates, read from their file the first time one is asked for."""

    def __init__(self, path: Path = DEFAULT_PATH):
        """
        Args:
            path: The file ``scripts/build_printed_dafim.py`` writes.
        """
        self._path = path

    @cached_property
    def tractates(self) -> list[PrintedTractate]:
        """The tractates, in the order of the print."""
        with gzip.open(self._path, "rt", encoding="utf-8") as handle:
            entries = json.load(handle)["tractates"]
        return [_read_tractate(entry) for entry in entries]

    def by_name(self, name_he: str) -> PrintedTractate | None:
        """The tractate called ``name_he``, or ``None`` if it is not one of these."""
        return next((t for t in self.tractates if t.tractate.he == name_he), None)


def _read_tractate(entry: dict[str, Any]) -> PrintedTractate:
    source = entry["source"]
    tractate = Tractate(
        entry["he"],
        entry["en"],
        entry["sederHe"],
        entry["seder"],
        source["sefariaTitle"],
        CITATION_SCHEMES["daf"],
        entry["license"],
    )
    text_by_place: dict[Ref, str] = {}
    for section in entry["sections"]:
        for place, text in zip(section["places"], section["segments"], strict=True):
            tractate.add_segment(tuple(section["ref"]), text)
            text_by_place[tuple(place)] = text
    return PrintedTractate(
        tractate=tractate,
        after=entry["after"],
        source_book=source["book"],
        source_he=source["he"],
        source_en=source["en"],
        places={tuple(section["ref"]): section["places"] for section in entry["sections"]},
        words=sum(len(tokenize(text)) for text in text_by_place.values()),
    )


def commentaries_on_printed(
    printed: PrintedTractate, stores: MishnahCommentaryStores
) -> list[dict[str, str]]:
    """The commentaries beside a tractate's dafim: the Mishnah's where it is Mishnah, or none."""
    if printed.source_book != MISHNAH_BOOK:
        return []
    return [{"id": info.id, "he": info.he, "en": info.en} for info in stores.infos()]


def mishnah_commentary_on_page(
    printed: PrintedTractate, stores: MishnahCommentaryStores, commentary_id: str, page: Ref
) -> dict[str, Any]:
    """A Mishnah commentary on one page, in the JSON shape of ``GET /api/commentary``.

    Args:
        printed: A tractate whose text is the Mishnah's.
        stores: The enabled Mishnah commentaries.
        commentary_id: The commentary, e.g. ``"bartenura"``.
        page: The page, ``(daf, amud)``. A page the tractate does not have gives no comments.

    Raises:
        UnknownMishnahCommentaryError: If ``commentary_id`` is not an enabled commentary.
    """
    store = stores.store(commentary_id)
    tractate = store.tractate(printed.source_en)
    comments = [
        Comment(ref=(*page, paragraph), text=text, sefaria_url=None)
        for paragraph, (chapter, mishnah) in enumerate(printed.places.get(page, []), start=1)
        for text in (tractate.chapters[chapter - 1][mishnah - 1] if tractate else ())
    ]
    return {
        "book": {"id": store.info.id, "he": store.info.he, "en": store.info.en},
        "tractate": {"he": tractate.he, "en": tractate.en} if tractate else None,
        "citation": None,
        "sefariaUrl": None,
        "license": tractate.license if tractate else None,
        "aligned": True,
        "comments": [
            {"ref": list(comment.ref), "text": comment.text, "sefariaUrl": None}
            for comment in comments
        ],
    }
