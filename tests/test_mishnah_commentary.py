"""Tests for app/mishnah_commentary.py and /api/mishnah-commentary, on the real archives."""

import pytest
from fastapi.testclient import TestClient

from app.books import BookConfigError
from app.hebrew import printed_text
from app.main import app, library
from app.mishnah_commentary import (
    KNOWN_MISHNAH_COMMENTARIES,
    MishnahCommentaryStores,
    UnknownMishnahCommentaryError,
    mishnah_commentary_on_chapter,
)
from app.reader import TractateNotFoundError

MISHNAH_BERAKHOT = "משנה ברכות"
ALL_IDS = [info.id for info in KNOWN_MISHNAH_COMMENTARIES]


@pytest.fixture(scope="module")
def stores():
    return MishnahCommentaryStores.from_environ({})


class TestStores:
    def test_unset_means_every_known_commentary(self, stores):
        assert [info.id for info in stores.infos()] == ALL_IDS

    @pytest.mark.parametrize(
        ("value", "expected"),
        [("rambam", ["rambam"]), ("rambam, bartenura", ["rambam", "bartenura"]), ("", [])],
    )
    def test_a_list_serves_only_those_and_an_empty_value_none(self, value, expected):
        enabled = MishnahCommentaryStores.from_environ({"ENABLED_MISHNAH_COMMENTARIES": value})
        assert [info.id for info in enabled.infos()] == expected

    def test_an_unknown_id_stops_startup(self):
        with pytest.raises(BookConfigError, match="unknown commentaries"):
            MishnahCommentaryStores.from_environ({"ENABLED_MISHNAH_COMMENTARIES": "nope"})

    def test_a_commentary_listed_twice_stops_startup(self):
        info = KNOWN_MISHNAH_COMMENTARIES[0]
        with pytest.raises(BookConfigError, match="more than once"):
            MishnahCommentaryStores([info, info])

    def test_every_archive_holds_only_licenses_sefaria_allows_here(self, stores):
        allowed = {"CC-BY-NC", "Public Domain", "CC0"}
        for info in stores.infos():
            tractate = stores.store(info.id).tractate("Mishnah Berakhot")
            assert tractate is not None and tractate.license in allowed, info.id


class TestMishnahCommentaryOnChapter:
    @pytest.mark.parametrize(
        ("commentary", "mishnayot", "opening"),
        [
            ("bartenura", [1, 2, 3, 4, 5], "מאימתי קורין"),
            ("rambam", [1, 2, 3, 4, 5], "מאימתי קורין את שמע בערבין"),
            ("tosafot-yom-tov", [1, 2, 3, 4, 5], "מאימתי קורין את שמע בערבית"),
        ],
    )
    def test_gives_each_mishnas_comments_under_its_number(
        self, stores, commentary, mishnayot, opening
    ):
        found = mishnah_commentary_on_chapter(library, stores, commentary, MISHNAH_BERAKHOT, 1)
        assert [number for number, _ in found.mishnayot] == mishnayot
        first = found.mishnayot[0][1][0]
        assert first.startswith("<b>") and opening in printed_text(first)  # opens on its words

    def test_a_chapter_past_the_end_gives_no_mishnayot_not_an_error(self, stores):
        found = mishnah_commentary_on_chapter(library, stores, "rambam", MISHNAH_BERAKHOT, 99)
        assert found.mishnayot == []

    @pytest.mark.parametrize(
        ("commentary", "tractate", "error"),
        [
            ("nope", MISHNAH_BERAKHOT, UnknownMishnahCommentaryError),
            ("rambam", "nope", TractateNotFoundError),
            ("rambam", "ברכות", TractateNotFoundError),  # a Bavli name is not a Mishnah tractate
        ],
    )
    def test_rejects_what_it_cannot_serve(self, stores, commentary, tractate, error):
        with pytest.raises(error):
            mishnah_commentary_on_chapter(library, stores, commentary, tractate, 1)

    def test_a_tractate_a_commentary_does_not_cover_gives_none(self, stores):
        found = mishnah_commentary_on_chapter(library, stores, "bartenura", "משנה מקואות", 1)
        assert found.tractate is None and found.mishnayot == []


class TestMishnahCommentaryEndpoint:
    def test_lists_the_commentaries_under_the_mishnah_book_only(self):
        client = TestClient(app)
        books = {book["id"]: book for book in client.get("/api/books").json()["books"]}
        assert [c["id"] for c in books["mishnah"]["commentaries"]] == ALL_IDS
        assert not {c["id"] for c in books["bavli"]["commentaries"]} & set(ALL_IDS)

    def test_json_shape(self):
        params = {"tractate": MISHNAH_BERAKHOT, "chapter": 1, "commentary": "bartenura"}
        body = TestClient(app).get("/api/mishnah-commentary", params=params).json()
        assert body.keys() == {"commentary", "tractate", "chapter", "license", "mishnayot"}
        assert body["license"] == "CC-BY-NC" and body["commentary"]["id"] == "bartenura"
        assert body["mishnayot"][0].keys() == {"section", "comments"}

    @pytest.mark.parametrize(
        ("params", "status", "code"),
        [
            (
                {"tractate": MISHNAH_BERAKHOT, "chapter": 1, "commentary": "nope"},
                400,
                "unknown_commentary",
            ),
            ({"tractate": "nope", "chapter": 1, "commentary": "rambam"}, 400, "unknown_tractate"),
            ({"tractate": MISHNAH_BERAKHOT, "chapter": 0, "commentary": "rambam"}, 422, None),
        ],
    )
    def test_reports_what_it_cannot_serve(self, params, status, code):
        response = TestClient(app).get("/api/mishnah-commentary", params=params)
        assert response.status_code == status
        if code:
            assert response.json()["code"] == code
