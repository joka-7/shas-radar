"""Tests for static/gemara-titles.json: the titles above the subjects on a page of Gemara."""

import gzip
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
MAX_TITLE_LENGTH = 50
HEBREW_LETTER = re.compile("[\u05d0-\u05ea]")
TITLES: dict[str, dict[str, dict[str, str]]] = json.loads(
    (ROOT / "static" / "gemara-titles.json").read_text(encoding="utf-8")
)
SHAS = json.loads(gzip.decompress((ROOT / "data" / "shas.json.gz").read_bytes()))
PAGES: dict[str, dict[str, int]] = {
    tractate["en"]: {
        f"{section['ref'][0]}{'ab'[section['ref'][1]]}": len(section["segments"])
        for section in tractate["sections"]
    }
    for tractate in SHAS["tractates"]
}


@pytest.mark.parametrize("tractate", TITLES)
class TestGemaraTitles:
    def test_every_page_of_the_tractate_has_titles_in_order(self, tractate: str) -> None:
        assert list(TITLES[tractate]) == list(PAGES[tractate])

    def test_every_title_begins_at_a_paragraph_of_its_page(self, tractate: str) -> None:
        for page, titles in TITLES[tractate].items():
            lines = [int(line) for line in titles]

            assert lines == sorted(set(lines)), page
            assert lines[0] >= 1 and lines[-1] <= PAGES[tractate][page], page

    def test_the_first_page_begins_with_a_title(self, tractate: str) -> None:
        assert "1" in next(iter(TITLES[tractate].values()))

    def test_every_title_is_short_hebrew_and_used_once(self, tractate: str) -> None:
        titles = [title for page in TITLES[tractate].values() for title in page.values()]

        assert all(title == title.strip() and HEBREW_LETTER.search(title) for title in titles)
        assert max(map(len, titles)) <= MAX_TITLE_LENGTH
        assert len(set(titles)) == len(titles)


def test_only_a_visitor_who_turns_the_titles_on_downloads_the_file() -> None:
    worker = (ROOT / "static" / "sw.js").read_text(encoding="utf-8")

    assert "gemara-titles.json" not in worker
