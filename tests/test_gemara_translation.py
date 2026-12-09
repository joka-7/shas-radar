"""Tests for app/gemara_translation.py and /api/daf/translation, on the real archive."""

import gzip
import json
import zipfile

import pytest
from fastapi.testclient import TestClient

from app.books import DATA_DIR
from app.gemara_translation import GemaraTranslation
from app.main import app

BERAKHOT = "ברכות"


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


class TestGemaraTranslation:
    @pytest.mark.parametrize(
        ("tractate", "daf", "amud", "found"),
        [
            ("Berakhot", 2, 0, True),
            ("Berakhot", 2, 1, True),
            ("Berakhot", 1, 0, False),  # the Gemara begins at 2a
            ("Berakhot", 99, 0, False),  # past the end of the tractate
            ("Nope", 2, 0, False),  # a tractate that is not translated
        ],
    )
    def test_gives_a_page_only_where_the_translation_has_it(self, tractate, daf, amud, found):
        page = GemaraTranslation().page(tractate, daf, amud)
        assert (page is not None) is found
        if found:
            assert page.license == "CC-BY-NC"
            assert any(page.segments)

    def test_every_page_has_one_string_per_segment_of_the_hebrew_page(self):
        with gzip.open(DATA_DIR / "shas.json.gz", "rt", encoding="utf-8") as handle:
            shas = json.load(handle)
        translation = GemaraTranslation()
        assert translation.tractates()
        for tractate in shas["tractates"]:
            if tractate["en"] not in translation.tractates():
                continue
            for section in tractate["sections"]:
                daf, amud = section["ref"]
                page = translation.page(tractate["en"], daf, amud)
                assert page is not None, (tractate["en"], daf, amud)
                assert len(page.segments) == len(section["segments"]), (tractate["en"], daf, amud)

    def test_without_an_archive_nothing_is_translated(self, tmp_path):
        translation = GemaraTranslation(tmp_path / "none.zip")
        assert translation.tractates() == frozenset()
        assert translation.page("Berakhot", 2, 0) is None

    def test_an_unreadable_header_stops_startup(self, tmp_path):
        path = tmp_path / "bad.zip"
        with zipfile.ZipFile(path, "w") as archive:
            archive.writestr("header.json", "{}")
        with pytest.raises(ValueError, match=r"bad\.zip"):
            GemaraTranslation(path)


class TestDafTranslationEndpoint:
    def test_gives_the_english_of_a_page_for_each_hebrew_segment(self, client):
        params = {"tractate": BERAKHOT, "daf": 2, "amud": "a"}
        hebrew = client.get("/api/daf", params=params).json()
        english = client.get("/api/daf/translation", params=params).json()

        assert len(english["segments"]) == len(hebrew["segments"])
        assert english["license"] == "CC-BY-NC"

    def test_a_page_without_a_translation_gives_none(self, client):
        params = {"tractate": BERAKHOT, "daf": 99, "amud": "a"}
        assert client.get("/api/daf/translation", params=params).json() == {
            "license": None,
            "segments": [],
        }

    @pytest.mark.parametrize(
        ("params", "code"),
        [
            ({"tractate": "nope", "daf": 2, "amud": "a"}, "unknown_tractate"),
            ({"tractate": BERAKHOT, "daf": 2, "amud": "a", "book": "nope"}, "unknown_book"),
        ],
    )
    def test_an_unknown_tractate_or_book_is_a_400_with_a_stable_code(self, client, params, code):
        response = client.get("/api/daf/translation", params=params)
        assert (response.status_code, response.json()["code"]) == (400, code)
