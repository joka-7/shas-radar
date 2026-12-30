"""Tests for app/printed_dafim.py and its data: Shekalim, Kinnim and Middot read by daf."""

import gzip
import json

import pytest
from fastapi.testclient import TestClient

from app.books import DATA_DIR
from app.main import app, mishnah_commentary_stores
from app.mishnah_commentary import UnknownMishnahCommentaryError
from app.printed_dafim import PrintedDafim, commentaries_on_printed, mishnah_commentary_on_page

DAFIM = PrintedDafim()


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


def source_refs(book: str, tractate_en: str) -> list[list[int]]:
    with gzip.open(DATA_DIR / f"{book}.json.gz", "rt", encoding="utf-8") as handle:
        tractates = json.load(handle)["tractates"]
    return [s["ref"] for t in tractates if t["en"] == tractate_en for s in t["sections"]]


class TestPrintedDafim:
    @pytest.mark.parametrize(
        ("name", "after", "first", "last"),
        [
            ("שקלים", "Pesachim", (2, 0), (22, 1)),
            ("קנים", "Meilah", (22, 0), (25, 0)),
            ("מידות", "Tamid", (34, 0), (37, 1)),
        ],
    )
    def test_by_name_gives_the_dafim_of_the_print(self, name, after, first, last):
        printed = DAFIM.by_name(name)
        pages = printed.tractate.page_refs()
        assert (printed.after, pages[0], pages[-1]) == (after, first, last)
        assert len(pages) == (last[0] - first[0]) * 2 + last[1] - first[1] + 1

    def test_by_name_gives_none_for_a_tractate_of_the_bavli(self):
        assert DAFIM.by_name("ברכות") is None

    def test_the_pages_hold_the_whole_text_in_order(self):
        for printed in DAFIM.tractates:
            places = [place for page in printed.places.values() for place in page]
            assert places == sorted(places)
            assert list(map(list, dict.fromkeys(map(tuple, places)))) == source_refs(
                printed.source_book, printed.source_en
            )

    def test_a_paragraph_two_pages_share_is_counted_once(self):
        printed = DAFIM.by_name("מידות")
        assert printed.words == len(printed.tractate)  # no page of Middot begins inside a mishnah
        assert DAFIM.by_name("קנים").words < len(DAFIM.by_name("קנים").tractate)


class TestCommentaries:
    def test_the_mishnahs_commentaries_are_beside_its_dafim_alone(self):
        ids = [
            c["id"]
            for c in commentaries_on_printed(DAFIM.by_name("קנים"), mishnah_commentary_stores)
        ]
        assert "bartenura" in ids
        assert commentaries_on_printed(DAFIM.by_name("שקלים"), mishnah_commentary_stores) == []

    def test_a_comment_names_the_paragraph_of_its_mishnah(self):
        printed = DAFIM.by_name("קנים")
        body = mishnah_commentary_on_page(printed, mishnah_commentary_stores, "bartenura", (23, 0))
        comments = mishnah_commentary_stores.store("bartenura").tractate("Mishnah Kinnim").chapters
        for paragraph, (chapter, mishnah) in enumerate(printed.places[23, 0], start=1):
            here = [c["text"] for c in body["comments"] if c["ref"] == [23, 0, paragraph]]
            assert here == list(comments[chapter - 1][mishnah - 1])

    def test_an_unknown_commentary_is_refused(self):
        with pytest.raises(UnknownMishnahCommentaryError):
            mishnah_commentary_on_page(
                DAFIM.by_name("קנים"), mishnah_commentary_stores, "x", (23, 0)
            )


class TestApi:
    def test_a_daf_of_kinnim_says_where_its_text_is_from(self, client):
        params = {"tractate": "קנים", "daf": 23, "amud": "a"}
        body = client.get("/api/daf", params=params).json()
        assert body["citation"] == "קנים כ״ג."
        assert body["source"] == {"book": "mishnah", "he": "משנה קינים", "en": "Mishnah Kinnim"}
        assert body["places"][0] == [2, 1]
        assert len(body["places"]) == len(body["segments"])
        assert body["sefariaUrl"] == "https://www.sefaria.org/Mishnah_Kinnim.2.1"
        assert body["printUrl"] is None
        assert "bartenura" in [commentary["id"] for commentary in body["commentaries"]]

    @pytest.mark.parametrize(("daf", "amud"), [(21, "b"), (25, "b")])
    def test_a_page_outside_the_tractate_is_refused(self, client, daf, amud):
        params = {"tractate": "קנים", "daf": daf, "amud": amud}
        assert client.get("/api/daf", params=params).json()["code"] == "page_not_found"

    def test_commentary_and_translation_answer_for_these_dafim(self, client):
        params = {"tractate": "מידות", "daf": 34, "amud": "a"}
        comments = client.get("/api/commentary", params={**params, "commentary": "bartenura"})
        assert comments.json()["comments"]
        assert (
            client.get("/api/commentary", params={**params, "commentary": "x"}).status_code == 400
        )
        translation = client.get("/api/daf/translation", params=params).json()
        assert translation == {"license": None, "segments": []}

    def test_they_are_listed_apart_from_the_tractates_a_search_covers(self, client):
        body = client.get("/api/tractates", params={"book": "bavli"}).json()
        assert [t["he"] for t in body["printedDafim"]] == ["שקלים", "קנים", "מידות"]
        assert not {"שקלים", "קנים", "מידות"} & {t["he"] for t in body["tractates"]}
        assert "printedDafim" not in client.get("/api/tractates", params={"book": "mishnah"}).json()
