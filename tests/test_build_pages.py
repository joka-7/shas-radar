"""Tests for scripts/build_pages.py: the Mishnah and the coming dafim shipped with the page."""

import json

import pytest
from fastapi.testclient import TestClient

from app.main import app
from scripts import build_pages as build


def manifest() -> dict:
    return json.loads((build.PAGES_DIR / "index.json").read_text(encoding="utf-8"))


def bundle(name: str) -> dict:
    return json.loads((build.PAGES_DIR / name).read_text(encoding="utf-8"))


class TestSlug:
    @pytest.mark.parametrize(
        ("text", "expected"),
        [
            ("Seder Zeraim", "Seder_Zeraim"),
            ("Rosh Hashanah", "Rosh_Hashanah"),
            ("Ta'anit", "Ta_anit"),
            ("Berakhot", "Berakhot"),
        ],
    )
    def test_makes_a_file_name_safe_form(self, text, expected):
        assert build.slug(text) == expected


class TestBundleName:
    def test_names_the_file_by_group(self):
        assert build.bundle_name("Seder Zeraim") == "Seder_Zeraim.json"


class TestShippedFiles:
    def test_every_page_in_the_index_is_in_the_bundle_it_names(self):
        for key, name in manifest()["pages"].items():
            assert key in bundle(name), key

    def test_has_every_chapter_of_the_mishnah(self):
        client = TestClient(app)
        tractates = client.get("/api/tractates", params={"book": "mishnah"}).json()["tractates"]
        expected = {f"{t['he']}|{c}" for t in tractates for c in range(1, (t["chapters"] or 0) + 1)}

        assert expected <= set(manifest()["pages"])

    def test_a_shipped_mishnah_chapter_equals_what_the_api_answers(self):
        key = "משנה נגעים|4"
        params = {"book": "mishnah", "tractate": "משנה נגעים", "chapter": 4}

        answer = TestClient(app).get("/api/mishnah", params=params)

        assert bundle(manifest()["pages"][key])[key] == answer.json()

    def test_a_shipped_daf_equals_what_the_api_answers(self):
        key = next(k for k in manifest()["pages"] if "|" in k and k.split("|")[1][-1] in "ab")
        tractate, page = key.split("|")
        params = {"book": "bavli", "tractate": tractate, "daf": int(page[:-1]), "amud": page[-1]}

        answer = TestClient(app).get("/api/daf", params=params)

        assert bundle(manifest()["pages"][key])[key] == answer.json()
