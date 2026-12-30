#!/usr/bin/env python3
"""Write ``data/printed-dafim.json.gz``: the dafim of the printed Shas that hold no Bavli.

The Daf Yomi reads three tractates the Bavli does not have: Shekalim, from the Yerushalmi, and
Kinnim and Middot, which are Mishnah alone. The printed Shas gives them dafim of their own, so the
reader shows them by daf too. Their text is already in the Yerushalmi's and the Mishnah's datasets;
this lays it out by page, so the server need not load those books to show one.

``PRINTED_TRACTATES`` says where each page begins. Where a page begins inside a paragraph (``cut``),
that paragraph is on both pages, whole.

* Shekalim's division is Sefaria's own ("Daf Yomi" in
  ``sefaria.org/api/v2/raw/index/Jerusalem_Talmud_Shekalim``), which gives every page as a range
  whose ends are shared.
* Kinnim's and Middot's are read off the pages themselves, in the Bomberg print (Venice), whose
  dafim the later prints keep: ``manuscripts.sefaria.org/bomberg/masekhet_04_0046.jpg`` to ``0052``
  and ``0070`` to ``0077``.

    python -m scripts.build_printed_dafim
"""

from __future__ import annotations

import gzip
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
TARGET = DATA_DIR / "printed-dafim.json.gz"

Ref = tuple[int, ...]


@dataclass(frozen=True)
class PageStart:
    """The paragraph a page begins at; ``cut`` when it begins inside it."""

    ref: Ref
    cut: bool = False


@dataclass(frozen=True)
class PrintedTractate:
    """One of the three tractates: where its text is, and how the print divides it."""

    he: str
    en: str
    after: str  # the Bavli's tractate it follows in the print, by English name
    book: str  # the dataset its text is in
    source_en: str
    first_page: tuple[int, int]
    starts: tuple[PageStart, ...]


# Where each page of Shekalim after the first begins: chapter:halakhah:segment.
SHEKALIM_STARTS = """
    1:1:5 1:1:10 1:2:5 1:4:1 1:4:5 1:4:9 2:1:4 2:3:1 2:4:1 2:4:5 2:5:4 3:1:3 3:2:2 3:2:8
    3:3:1 4:1:1 4:2:1 4:2:4 4:3:2 4:4:1 4:4:5 4:4:9 5:1:3 5:1:12 5:1:21 5:3:2 5:4:10 6:1:5
    6:1:11 6:2:1 6:2:7 6:3:3 6:4:2 6:4:7 7:2:1 7:2:7 7:3:2 7:3:7 8:1:1 8:3:1 8:4:4
"""

PRINTED_TRACTATES = (
    PrintedTractate(
        he="שקלים",
        en="Shekalim",
        after="Pesachim",
        book="yerushalmi",
        source_en="Jerusalem Talmud Shekalim",
        first_page=(2, 0),
        starts=(
            PageStart((1, 1, 1)),
            *(
                PageStart(tuple(int(part) for part in ref.split(":")), cut=True)
                for ref in SHEKALIM_STARTS.split()
            ),
        ),
    ),
    PrintedTractate(
        he="קנים",
        en="Kinnim",
        after="Meilah",
        book="mishnah",
        source_en="Mishnah Kinnim",
        first_page=(22, 0),
        starts=(
            PageStart((1, 1)),
            PageStart((1, 2)),
            PageStart((2, 1)),
            PageStart((2, 3), cut=True),
            PageStart((3, 1), cut=True),
            PageStart((3, 5), cut=True),
            PageStart((3, 6), cut=True),
        ),
    ),
    PrintedTractate(
        he="מידות",
        en="Middot",
        after="Tamid",
        book="mishnah",
        source_en="Mishnah Middot",
        first_page=(34, 0),
        starts=(
            PageStart((1, 1)),
            PageStart((1, 7)),
            PageStart((2, 3)),
            PageStart((2, 6)),
            PageStart((3, 2)),
            PageStart((4, 1)),
            PageStart((4, 3)),
            PageStart((5, 1)),
        ),
    ),
)


def lay_out(tractate: PrintedTractate, paragraphs: list[tuple[Ref, str]]) -> list[dict[str, Any]]:
    """The tractate's pages, each with its paragraphs and where in the source each is from.

    Args:
        tractate: Which tractate, with its page starts.
        paragraphs: Every paragraph of the source text, in order.

    Raises:
        ValueError: If a page starts at a paragraph the text does not have, or out of order.
    """
    refs = [ref for ref, _ in paragraphs]
    begins = [refs.index(start.ref) for start in tractate.starts]
    if begins[0] != 0 or begins != sorted(begins):
        raise ValueError(f"{tractate.en}: the page starts are not in reading order from the first")
    ends = [
        begin + 1 if start.cut else begin
        for begin, start in zip(begins[1:], tractate.starts[1:], strict=True)
    ]
    first = tractate.first_page[0] * 2 + tractate.first_page[1]
    return [
        {
            "ref": list(divmod(first + number, 2)),
            "segments": [text for _, text in paragraphs[begin:end]],
            "places": [list(ref) for ref in refs[begin:end]],
        }
        for number, (begin, end) in enumerate(zip(begins, [*ends, len(paragraphs)], strict=True))
    ]


def build(data_dir: Path = DATA_DIR) -> dict[str, Any]:
    """The file's content, from the datasets in ``data_dir``."""
    tractates = []
    for printed in PRINTED_TRACTATES:
        with gzip.open(data_dir / f"{printed.book}.json.gz", "rt", encoding="utf-8") as handle:
            dataset = json.load(handle)
        source = next(t for t in dataset["tractates"] if t["en"] == printed.source_en)
        paragraphs = [
            (tuple(section["ref"]), "\n".join(section["segments"]))
            for section in source["sections"]
        ]
        tractates.append(
            {
                "he": printed.he,
                "en": printed.en,
                "after": printed.after,
                "seder": source["seder"],
                "sederHe": source["sederHe"],
                "license": source.get("license", dataset["license"]),
                "source": {
                    "book": printed.book,
                    "he": source["he"],
                    "en": source["en"],
                    "sefariaTitle": source["sefariaTitle"],
                },
                "sections": lay_out(printed, paragraphs),
            }
        )
    return {"tractates": tractates}


def main() -> int:
    text = json.dumps(build(), ensure_ascii=False, separators=(",", ":"))
    # No timestamp in the gzip header, so the same text always gives the same file.
    TARGET.write_bytes(gzip.compress(text.encode("utf-8"), mtime=0))
    print(f"Wrote {TARGET.name}: {TARGET.stat().st_size / 1024:.0f} KB", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
