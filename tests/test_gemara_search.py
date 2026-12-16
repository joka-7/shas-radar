"""Tests for app/gemara_search.py and /api/search?lang=en, on a small archive and the real one."""

import gc
import json
import warnings
import zipfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.gemara_search import (
    EnglishHit,
    EnglishSearchError,
    EnglishSearchIndex,
    kwic,
    query_words,
)
from app.main import app

PAGES = {
    "Berakhot/2.0.json": ["From when do we read? In the evening.", "", "Love your neighbor."],
    "Berakhot/2.1.json": ["The rabbis loved Shabbat."],
    "Shabbat/3.0.json": ["Shabbat begins at dusk; love of Shabbat."],
}


@pytest.fixture
def archive(tmp_path: Path) -> Path:
    path = tmp_path / "gemara-en.zip"
    with zipfile.ZipFile(path, "w") as out:
        out.writestr("header.json", json.dumps({"tractates": []}))
        for name, segments in PAGES.items():
            out.writestr(name, json.dumps({"segments": segments}))
    return path


@pytest.fixture
def index(archive: Path, tmp_path: Path) -> EnglishSearchIndex:
    return EnglishSearchIndex(archive, tmp_path / "cache")


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


class TestQueryWords:
    @pytest.mark.parametrize(
        ("raw", "words"),
        [
            ("Love your Neighbor", ("love", "your", "neighbor")),
            ('"don\'t" stop!', ("don't", "stop")),
            ("שבת", ()),
            ("", ()),
        ],
    )
    def test_lowercases_and_drops_punctuation_and_other_scripts(self, raw, words):
        assert query_words(raw) == words


class TestEnglishSearchIndex:
    def test_finds_a_word_in_reading_order_with_its_place_on_the_page(self, index):
        total, hits = index.search(("shabbat",), None, 10, 0)
        assert total == 2
        assert hits == [EnglishHit("Berakhot", 2, 1, 0), EnglishHit("Shabbat", 3, 0, 0)]

    def test_finds_other_forms_of_a_word(self, index):
        total, hits = index.search(("love",), None, 10, 0)
        assert total == 3
        assert [hit.tractate_en for hit in hits] == ["Berakhot", "Berakhot", "Shabbat"]

    def test_finds_words_only_in_a_row_as_a_phrase(self, index):
        assert index.search(("love", "your", "neighbor"), None, 10, 0)[0] == 1
        assert index.search(("neighbor", "love"), None, 10, 0)[0] == 0

    def test_counts_every_match_but_returns_the_slice_asked_for(self, index):
        total, hits = index.search(("love",), None, 1, 1)
        assert total == 3
        assert hits == [EnglishHit("Berakhot", 2, 1, 0)]

    def test_keeps_a_paragraphs_place_when_an_empty_one_precedes_it(self, index):
        _, hits = index.search(("neighbor",), None, 10, 0)
        assert hits == [EnglishHit("Berakhot", 2, 0, 2)]

    def test_can_be_limited_to_one_tractate(self, index):
        total, hits = index.search(("love",), ["Shabbat"], 10, 0)
        assert (total, [hit.tractate_en for hit in hits]) == (1, ["Shabbat"])

    @pytest.mark.parametrize("words", [(), ("nothing", "like", "this")])
    def test_finds_nothing_for_no_words_or_unknown_ones(self, index, words):
        assert index.search(words, None, 10, 0) == (0, [])

    def test_does_not_read_a_query_as_search_syntax(self, index):
        assert index.search(("love", "or", "NOT"), None, 10, 0)[0] == 0

    def test_finds_nothing_without_a_translation(self, tmp_path):
        missing = EnglishSearchIndex(tmp_path / "none.zip", tmp_path)
        assert not missing.available
        assert missing.search(("love",), None, 10, 0) == (0, [])

    def test_reads_the_text_of_a_hit_and_nothing_for_a_missing_page(self, index):
        assert index.paragraph(EnglishHit("Berakhot", 2, 1, 0)) == "The rabbis loved Shabbat."
        assert index.paragraph(EnglishHit("Berakhot", 9, 0, 0)) is None
        assert index.paragraph(EnglishHit("Berakhot", 2, 1, 5)) is None

    def test_reuses_its_file_until_the_archive_changes(self, archive, tmp_path):
        cache = tmp_path / "cache"
        EnglishSearchIndex(archive, cache).search(("love",), None, 1, 0)
        built = (cache / "shas-radar-gemara-en.sqlite").stat().st_mtime_ns
        EnglishSearchIndex(archive, cache).search(("love",), None, 1, 0)
        assert (cache / "shas-radar-gemara-en.sqlite").stat().st_mtime_ns == built
        with zipfile.ZipFile(archive, "a") as out:
            out.writestr("Shabbat/4.0.json", json.dumps({"segments": ["Another love."]}))
        assert EnglishSearchIndex(archive, cache).search(("love",), None, 10, 0)[0] == 4

    def test_closes_every_database_connection_it_opens(self, archive, tmp_path):
        # Arrange: a cache the second index finds already built, so building, checking and
        # searching all open a connection.
        cache = tmp_path / "cache"
        make = lambda: EnglishSearchIndex(archive, cache)  # noqa: E731

        # Act
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", ResourceWarning)
            make().search(("love",), None, 1, 0)
            make().search(("love",), None, 1, 0)
            gc.collect()

        # Assert
        assert [w for w in caught if issubclass(w.category, ResourceWarning)] == []

    def test_raises_when_the_archive_is_not_readable(self, tmp_path):
        broken = tmp_path / "broken.zip"
        broken.write_bytes(b"not a zip")
        with pytest.raises(EnglishSearchError):
            EnglishSearchIndex(broken, tmp_path / "cache").search(("love",), None, 1, 0)


class TestKwic:
    @pytest.mark.parametrize(
        ("text", "words", "expected"),
        [
            ("a b c Love your neighbor d e", ("love", "your"), ("b c", "Love your", "neighbor d")),
            ("He loved it", ("love",), ("He", "loved", "it")),
            ("Nothing here at all", ("zebra",), ("", "", "Nothing here")),
            ("“And love” it", ("love",), ("“And", "love”", "it")),
        ],
    )
    def test_shows_the_words_around_the_first_match(self, text, words, expected):
        assert kwic(text, words, 2, 2) == expected


class TestEnglishSearchEndpoint:
    def test_gives_results_shaped_like_the_hebrew_ones(self, client):
        body = client.get(
            "/api/search", params={"q": "love your neighbor", "lang": "en", "limit": 3}
        ).json()
        group = body["groups"][0]
        assert group["isPhrase"] is True
        assert group["total"] >= 1
        first = group["results"][0]
        assert first["lang"] == "en"
        assert first["match"].lower().startswith("love your neighbor")
        assert first["fullParagraph"]
        assert first["citationEn"] and first["segment"] >= 0

    def test_pages_through_the_same_results(self, client):
        params = {"q": "Shabbat", "lang": "en"}

        def places(offset):
            group = client.get("/api/search", params={**params, "limit": 2, "offset": offset})
            return [(r["citationEn"], r["segment"]) for r in group.json()["groups"][0]["results"]]

        first, second = places(0), places(2)
        assert len(first) == len(second) == 2
        assert not set(first) & set(second)

    def test_searches_several_terms_and_one_tractate(self, client):
        body = client.get(
            "/api/search", params={"q": "Shabbat, Sabbath", "lang": "en", "tractate": "ברכות"}
        ).json()
        assert len(body["groups"]) == 2
        for group in body["groups"]:
            assert {r["tractate"]["en"] for r in group["results"]} <= {"Berakhot"}

    def test_a_seder_covers_all_its_tractates(self, client):
        def group(name):
            return client.get(
                "/api/search", params={"q": "Shabbat", "lang": "en", "tractate": name, "limit": 50}
            ).json()["groups"][0]

        moed = group("סדר מועד")
        assert moed["total"] > group("שבת")["total"] > 0
        assert {r["seder"]["he"] for r in moed["results"]} == {"סדר מועד"}
        assert group("סדר אין")["total"] == 0

    def test_finds_nothing_in_a_book_without_a_translation(self, client):
        body = client.get(
            "/api/search", params={"q": "Shabbat", "lang": "en", "book": "mishnah"}
        ).json()
        assert body["groups"][0]["total"] == 0

    @pytest.mark.parametrize("q", ["שבת", "   ", ",", "!!!"])
    def test_refuses_a_query_without_english_words(self, client, q):
        response = client.get("/api/search", params={"q": q, "lang": "en"})
        assert response.status_code == 400

    def test_still_searches_hebrew_by_default(self, client):
        body = client.get("/api/search", params={"q": "אביי", "limit": 1}).json()
        assert "lang" not in body["groups"][0]["results"][0]


class TestEnglishSearchIndexCache:
    def test_raises_when_the_index_cannot_be_written(self, archive, tmp_path):
        blocked = tmp_path / "blocked"
        blocked.write_text("a file, not a directory")
        with pytest.raises(EnglishSearchError):
            EnglishSearchIndex(archive, blocked).search(("love",), None, 1, 0)
