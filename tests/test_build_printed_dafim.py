"""Tests for scripts/build_printed_dafim.py: laying a text out by the print's pages."""

import gzip
import json

import pytest

from scripts import build_printed_dafim as build

PARAGRAPHS = [((1, 1), "a"), ((1, 2), "b"), ((2, 1), "c")]


def tractate(*starts: build.PageStart) -> build.PrintedTractate:
    return build.PrintedTractate(
        he="x", en="X", after="Y", book="mishnah", source_en="X", first_page=(5, 1), starts=starts
    )


class TestLayOut:
    def test_a_paragraph_cut_by_the_page_is_on_both_pages(self):
        pages = build.lay_out(
            tractate(build.PageStart((1, 1)), build.PageStart((1, 2), cut=True)), PARAGRAPHS
        )
        assert [(page["ref"], page["segments"]) for page in pages] == [
            ([5, 1], ["a", "b"]),
            ([6, 0], ["b", "c"]),
        ]

    def test_a_page_that_starts_a_paragraph_does_not_repeat_it(self):
        pages = build.lay_out(
            tractate(build.PageStart((1, 1)), build.PageStart((2, 1))), PARAGRAPHS
        )
        assert [page["places"] for page in pages] == [[[1, 1], [1, 2]], [[2, 1]]]

    def test_refuses_pages_that_do_not_start_at_the_beginning(self):
        with pytest.raises(ValueError, match="not in reading order"):
            build.lay_out(tractate(build.PageStart((1, 2))), PARAGRAPHS)


class TestShippedFile:
    def test_is_what_the_datasets_give(self):
        with gzip.open(build.TARGET, "rt", encoding="utf-8") as handle:
            assert json.load(handle) == build.build()
