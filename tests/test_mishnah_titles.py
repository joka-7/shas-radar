"""Tests for static/mishnah-titles.json: the titles above the mishnayot of a chapter."""

import gzip
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
MAX_TITLE_LENGTH = 60
HEBREW_LETTER = re.compile("[\u05d0-\u05ea]")
TITLES: dict[str, dict[str, dict[str, str]]] = json.loads(
    (ROOT / "static" / "mishnah-titles.json").read_text(encoding="utf-8")
)
MISHNAH = json.loads(gzip.decompress((ROOT / "data" / "mishnah.json.gz").read_bytes()))
MISHNAYOT: dict[str, list[tuple[int, int]]] = {
    tractate["en"]: [tuple(section["ref"]) for section in tractate["sections"]]
    for tractate in MISHNAH["tractates"]
}


@pytest.mark.parametrize("tractate", TITLES)
class TestMishnahTitles:
    def test_every_mishnah_of_the_tractate_has_a_title(self, tractate: str) -> None:
        titled = [
            (int(chapter), int(mishnah))
            for chapter, titles in TITLES[tractate].items()
            for mishnah in titles
        ]

        assert titled == MISHNAYOT[tractate]

    def test_every_title_is_short_hebrew_and_used_once(self, tractate: str) -> None:
        titles = [title for chapter in TITLES[tractate].values() for title in chapter.values()]

        assert all(title == title.strip() and HEBREW_LETTER.search(title) for title in titles)
        assert max(map(len, titles)) <= MAX_TITLE_LENGTH
        assert len(set(titles)) == len(titles)


def test_every_tractate_has_titles() -> None:
    assert list(TITLES) == list(MISHNAYOT)


def test_only_a_visitor_who_turns_the_titles_on_downloads_the_file() -> None:
    worker = (ROOT / "static" / "sw.js").read_text(encoding="utf-8")

    assert "mishnah-titles.json" not in worker
