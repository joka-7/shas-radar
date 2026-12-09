"""Tests for scripts/build_gemara_english.py, on synthetic data (no network)."""

import json
import zipfile

import pytest

from scripts import build_gemara_english as build


class TestAlignPages:
    @pytest.mark.parametrize(
        ("hebrew", "english", "expected"),
        [
            # index 2 is 2a: one English string for each kept Hebrew segment
            ([[], [], ["א", "ב"]], [[], [], ["a", "b"]], {"2.0": ["a", "b"]}),
            # an empty Hebrew segment is not kept, so its English position is skipped too
            ([[], [], ["א", "", "ג"]], [[], [], ["a", "x", "c"]], {"2.0": ["a", "c"]}),
            # an English segment the translation lacks is empty
            ([[], [], ["א", "ב"]], [[], [], ["a", ""]], {"2.0": ["a", ""]}),
            # a page the English text stops short of
            ([[], [], ["א"], ["ב"]], [[], [], ["a"]], {"2.0": ["a"], "2.1": [""]}),
            # markup is stripped from the English as from the Hebrew
            ([[], [], ["א"]], [[], [], ["<b>a</b> b"]], {"2.0": ["a b"]}),
            # a page with no Hebrew has no entry
            ([[], [], []], [[], [], ["a"]], {}),
        ],
    )
    def test_lines_each_page_up_with_the_hebrew_segments_the_dataset_keeps(
        self, hebrew, english, expected
    ):
        assert build.align_pages(hebrew, english) == expected


class TestWriteArchive:
    def test_writes_a_header_and_a_member_per_page(self, tmp_path, monkeypatch):
        monkeypatch.setattr(build, "TARGET", tmp_path / "x.zip")
        tractates = [{"en": "Berakhot", "license": "CC-BY-NC", "pages": {"2.0": ["a"]}}]
        build.write_archive(tractates)
        with zipfile.ZipFile(tmp_path / "x.zip") as archive:
            header = json.loads(archive.read("header.json"))
            member = json.loads(archive.read("Berakhot/2.0.json"))
        assert header == {"tractates": [{"en": "Berakhot", "license": "CC-BY-NC"}]}
        assert member == {"segments": ["a"]}
