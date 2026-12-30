"""Tests for app/reader.py: reading one page of the Bavli, on the real data."""

import pytest
from fastapi.testclient import TestClient

from app.books import UnknownBookError
from app.commentary import commentary_on_page
from app.hebrew import printed_text, tokenize
from app.main import app, library
from app.reader import (
    HEBREWBOOKS_NUMBERS,
    NotChapteredBookError,
    NotPagedBookError,
    PageNotFoundError,
    TractateNotFoundError,
    chapter_numbers,
    chapter_text,
    page_range,
    page_text,
    print_scan_url,
)

BERAKHOT = "ברכות"
YERUSHALMI_BERAKHOT = "תלמוד ירושלמי ברכות"


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


class TestSidesWithoutGemara:
    def test_nazir_33b_is_a_page_with_no_text_between_its_neighbours(self):
        page = page_text(library, "bavli", "נזיר", 33, 1)
        assert (page.segments, page.previous, page.next) == ([], (33, 0), (34, 0))
        assert page_text(library, "bavli", "נזיר", 33, 0).next == (33, 1)
        assert page_text(library, "bavli", "נזיר", 34, 0).previous == (33, 1)


class TestPageText:
    def test_gives_the_page_in_reading_order_with_its_citation(self):
        page = page_text(library, "bavli", BERAKHOT, 2, 0)
        assert page.citation == "ברכות ב."
        assert page.sefaria_url == "https://www.sefaria.org/Berakhot.2a"
        opening = [normalized for _, normalized in tokenize(page.segments[0])][:4]
        assert opening == [normalized for _, normalized in tokenize("מאימתי קורין את שמע")]

    @pytest.mark.parametrize("amud", [0, 1])
    def test_paragraph_k_is_the_one_rashis_line_k_explains(self, amud):
        # The reader puts each Rashi comment under the paragraph its line number names.
        page = page_text(library, "bavli", BERAKHOT, 2, amud)
        comments = commentary_on_page(library, "bavli", BERAKHOT, 2, amud).comments
        assert {c.ref[2] for c in comments} <= set(range(1, len(page.segments) + 1))
        assert comments
        first = comments[0]
        opening = " ".join(normalized for _, normalized in tokenize(first.text))
        opening = " ".join(opening.split()[:3])
        paragraph = " ".join(
            normalized for _, normalized in tokenize(page.segments[first.ref[2] - 1])
        )
        assert f" {opening} " in f" {paragraph} "  # whole words, not a fragment

    def test_the_two_sides_of_a_daf_are_separate(self):
        side_a = page_text(library, "bavli", BERAKHOT, 2, 0)
        side_b = page_text(library, "bavli", BERAKHOT, 2, 1)
        assert set(side_a.segments).isdisjoint(side_b.segments)

    @pytest.mark.parametrize(
        ("tractate", "daf", "amud", "previous", "next"),
        [
            (BERAKHOT, 2, 0, None, (2, 1)),  # the first page has nothing before it
            (BERAKHOT, 2, 1, (2, 0), (3, 0)),  # side b leads on to the next daf
            (BERAKHOT, 3, 0, (2, 1), (3, 1)),  # side a follows the previous daf's side b
            (BERAKHOT, 64, 0, (63, 1), None),  # Berakhot ends at 64a
            ("תמיד", 25, 1, None, (26, 0)),  # a tractate that starts on side b
        ],
    )
    def test_neighbours_are_the_pages_that_have_text(self, tractate, daf, amud, previous, next):
        page = page_text(library, "bavli", tractate, daf, amud)
        assert (page.previous, page.next) == (previous, next)

    @pytest.mark.parametrize(
        ("book", "tractate", "daf", "amud", "error"),
        [
            ("nope", BERAKHOT, 2, 0, UnknownBookError),
            ("bavli", "not a tractate", 2, 0, TractateNotFoundError),
            ("mishnah", "משנה ברכות", 1, 0, NotPagedBookError),
            ("bavli", BERAKHOT, 1, 0, PageNotFoundError),  # before the first page
            ("bavli", BERAKHOT, 64, 1, PageNotFoundError),  # after the last
            ("bavli", BERAKHOT, 900, 0, PageNotFoundError),
        ],
    )
    def test_rejects_what_it_cannot_serve(self, book, tractate, daf, amud, error):
        with pytest.raises(error):
            page_text(library, book, tractate, daf, amud)

    def test_json_shape(self):
        body = page_text(library, "bavli", BERAKHOT, 2, 1).as_dict()
        assert body.keys() == {
            "book",
            "tractate",
            "daf",
            "amud",
            "citation",
            "sefariaUrl",
            "license",
            "segments",
            "plainSegments",
            "printUrl",
            "previous",
            "next",
        }
        assert body["book"] == {"id": "bavli", "he": "תלמוד בבלי", "en": "Babylonian Talmud"}
        assert body["tractate"] == {"he": BERAKHOT, "en": "Berakhot"}
        assert (body["daf"], body["amud"]) == (2, "b")
        assert body["previous"] == {"daf": 2, "amud": "a"}
        assert body["next"] == {"daf": 3, "amud": "a"}
        assert body["plainSegments"] == [printed_text(segment) for segment in body["segments"]]
        assert body["plainSegments"] != body["segments"]  # the real text has niqqud
        assert not any(mark in "".join(body["plainSegments"]) for mark in ",.;?!\u2013\u2014")
        assert body["printUrl"] == "https://hebrewbooks.org/shas.aspx?mesechta=1&daf=2b&format=pdf"

    def test_json_has_null_neighbours_at_the_ends(self):
        first = page_text(library, "bavli", BERAKHOT, 2, 0).as_dict()
        last = page_text(library, "bavli", BERAKHOT, 64, 0).as_dict()
        assert first["previous"] is None
        assert last["next"] is None


class TestPrintScanUrl:
    @pytest.mark.parametrize(
        ("tractate", "daf", "amud", "expected"),
        [
            # The last two are the addresses copied from the site for Sanhedrin 22 and Niddah 2b.
            ("ברכות", 2, 0, "https://hebrewbooks.org/shas.aspx?mesechta=1&daf=2&format=pdf"),
            ("סוכה", 3, 1, "https://hebrewbooks.org/shas.aspx?mesechta=7&daf=3b&format=pdf"),
            ("סנהדרין", 22, 0, "https://hebrewbooks.org/shas.aspx?mesechta=24&daf=22&format=pdf"),
            ("נדה", 2, 1, "https://hebrewbooks.org/shas.aspx?mesechta=37&daf=2b&format=pdf"),
            ("תמיד", 26, 0, None),  # listed on the site, but its pages do not open
        ],
    )
    def test_builds_the_address_with_the_side_in_the_daf_value(self, tractate, daf, amud, expected):
        found = library.corpus("bavli").tractate_by_name(tractate)
        assert found is not None
        assert print_scan_url(found, daf, amud) == expected

    def test_numbers_every_bavli_tractate_but_tamid_once_within_the_sites_range(self):
        tractates = library.corpus("bavli").tractates
        assert {t.en for t in tractates} - HEBREWBOOKS_NUMBERS.keys() == {"Tamid"}
        assert HEBREWBOOKS_NUMBERS.keys() <= {t.en for t in tractates}
        assert len(set(HEBREWBOOKS_NUMBERS.values())) == len(HEBREWBOOKS_NUMBERS)
        assert (
            max(HEBREWBOOKS_NUMBERS.values()) == 37
        )  # mesechta=38 was tried on the site: not found


class TestPageRange:
    @pytest.mark.parametrize(
        ("book", "tractate", "expected"),
        [
            ("bavli", BERAKHOT, ((2, 0), (64, 0))),
            ("bavli", "תמיד", ((25, 1), (33, 1))),  # begins on side b
            ("mishnah", "משנה ברכות", None),  # numbered by chapter, not daf
            ("yerushalmi", "תלמוד ירושלמי ברכות", None),
        ],
    )
    def test_gives_first_and_last_page_of_a_paged_tractate_only(self, book, tractate, expected):
        found = library.corpus(book).tractate_by_name(tractate)
        assert found is not None
        assert page_range(found) == expected


class TestDafEndpoint:
    def test_serves_a_page(self, client):
        response = client.get("/api/daf", params={"tractate": BERAKHOT, "daf": 2, "amud": "a"})
        assert response.status_code == 200
        body = response.json()
        assert body["citation"] == "ברכות ב."
        assert body["segments"] and body["previous"] is None

    @pytest.mark.parametrize(
        ("params", "code"),
        [
            ({"tractate": BERAKHOT, "daf": 2, "amud": "a", "book": "nope"}, "unknown_book"),
            ({"tractate": "nope", "daf": 2, "amud": "a"}, "unknown_tractate"),
            ({"tractate": "משנה ברכות", "daf": 2, "amud": "a", "book": "mishnah"}, "not_paged"),
            ({"tractate": BERAKHOT, "daf": 900, "amud": "a"}, "page_not_found"),
        ],
    )
    def test_reports_what_it_cannot_serve_with_a_code(self, client, params, code):
        response = client.get("/api/daf", params=params)
        assert response.status_code == 400
        assert response.json()["code"] == code

    @pytest.mark.parametrize("amud", ["c", ""])
    def test_rejects_a_side_that_is_not_a_or_b(self, client, amud):
        response = client.get("/api/daf", params={"tractate": BERAKHOT, "daf": 2, "amud": amud})
        assert response.status_code == 422


class TestTractatesEndpointPageRange:
    @pytest.mark.parametrize(
        ("book", "expected"),
        [
            ("bavli", {"first": {"daf": 2, "amud": "a"}, "last": {"daf": 64, "amud": "a"}}),
            ("mishnah", None),
        ],
    )
    def test_lists_the_page_range_of_a_paged_book_only(self, client, book, expected):
        body = client.get("/api/tractates", params={"book": book}).json()
        assert body["tractates"][0]["pageRange"] == expected


MISHNAH_BERAKHOT = "משנה ברכות"


class TestChapterText:
    def test_gives_a_chapters_mishnayot_in_order_with_its_citation(self):
        page = chapter_text(library, "mishnah", MISHNAH_BERAKHOT, 1)
        assert [section for section, _ in page.mishnayot] == [1, 2, 3, 4, 5]
        assert printed_text(page.mishnayot[0][1]).startswith("מאימתי קורין את שמע")
        assert page.citation == "משנה ברכות א"
        assert page.sefaria_url == "https://www.sefaria.org/Mishnah_Berakhot.1"

    def test_gives_a_yerushalmi_chapter_by_halakhah_with_its_segments_together(self):
        page = chapter_text(library, "yerushalmi", YERUSHALMI_BERAKHOT, 1)
        sections = [section for section, _ in page.mishnayot]
        assert sections == sorted(set(sections))
        assert sections[0] == 1
        assert "\n" in page.mishnayot[0][1]  # a halakhah has several segments
        assert page.sefaria_url == "https://www.sefaria.org/Jerusalem_Talmud_Berakhot.1"

    @pytest.mark.parametrize(
        ("chapter", "previous", "next"),
        [(1, None, 2), (5, 4, 6), (9, 8, None)],  # Berakhot has nine chapters
    )
    def test_neighbours_stop_at_the_ends_of_the_tractate(self, chapter, previous, next):
        page = chapter_text(library, "mishnah", MISHNAH_BERAKHOT, chapter)
        assert (page.previous, page.next) == (previous, next)

    @pytest.mark.parametrize(
        ("book", "tractate", "chapter", "error"),
        [
            ("nope", MISHNAH_BERAKHOT, 1, UnknownBookError),
            ("mishnah", "nope", 1, TractateNotFoundError),
            ("bavli", BERAKHOT, 1, NotChapteredBookError),  # numbered by daf, not by chapter
            ("mishnah", MISHNAH_BERAKHOT, 10, PageNotFoundError),
            ("mishnah", MISHNAH_BERAKHOT, 0, PageNotFoundError),
        ],
    )
    def test_rejects_what_it_cannot_serve(self, book, tractate, chapter, error):
        with pytest.raises(error):
            chapter_text(library, book, tractate, chapter)


class TestChapterNumbers:
    def test_lists_a_tractates_chapters_and_none_for_a_paged_one(self):
        tractates = {t.he: t for t in library.corpus("mishnah").tractates}
        assert chapter_numbers(tractates[MISHNAH_BERAKHOT]) == list(range(1, 10))
        bavli = {t.he: t for t in library.corpus("bavli").tractates}
        assert chapter_numbers(bavli[BERAKHOT]) == []

    def test_lists_the_chapters_of_a_yerushalmi_tractate(self):
        tractates = {t.he: t for t in library.corpus("yerushalmi").tractates}
        assert chapter_numbers(tractates[YERUSHALMI_BERAKHOT]) == list(range(1, 10))


class TestYerushalmiEndpoint:
    def test_serves_a_chapter_by_halakhah(self, client):
        response = client.get(
            "/api/mishnah",
            params={"book": "yerushalmi", "tractate": YERUSHALMI_BERAKHOT, "chapter": 1},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["book"]["id"] == "yerushalmi"
        assert body["mishnayot"][0]["section"] == 1
        assert "\n" in body["mishnayot"][0]["text"]

    def test_lists_its_tractates_with_their_chapters(self, client):
        body = client.get("/api/tractates", params={"book": "yerushalmi"}).json()
        berakhot = next(t for t in body["tractates"] if t["he"] == YERUSHALMI_BERAKHOT)
        assert berakhot["chapters"] == 9


class TestMishnahEndpoint:
    def test_serves_a_chapter(self, client):
        response = client.get("/api/mishnah", params={"tractate": MISHNAH_BERAKHOT, "chapter": 1})
        assert response.status_code == 200
        body = response.json()
        assert body.keys() == {
            "book",
            "tractate",
            "chapter",
            "chapterHe",
            "citation",
            "sefariaUrl",
            "license",
            "mishnayot",
            "previous",
            "next",
        }
        assert (
            body["chapterHe"] == "א" and body["previous"] is None and body["next"] == {"chapter": 2}
        )
        assert body["mishnayot"][0].keys() == {"section", "sectionHe", "text"}

    @pytest.mark.parametrize(
        ("params", "code"),
        [
            ({"tractate": MISHNAH_BERAKHOT, "chapter": 1, "book": "nope"}, "unknown_book"),
            ({"tractate": "nope", "chapter": 1}, "unknown_tractate"),
            ({"tractate": BERAKHOT, "chapter": 1, "book": "bavli"}, "not_chaptered"),
            ({"tractate": MISHNAH_BERAKHOT, "chapter": 99}, "page_not_found"),
        ],
    )
    def test_reports_what_it_cannot_serve_with_a_code(self, client, params, code):
        response = client.get("/api/mishnah", params=params)
        assert response.status_code == 400
        assert response.json()["code"] == code

    def test_tractates_list_says_how_many_chapters_a_chaptered_book_has(self, client):
        mishnah = client.get("/api/tractates", params={"book": "mishnah"}).json()["tractates"]
        assert mishnah[0]["chapters"] == 9
        bavli = client.get("/api/tractates", params={"book": "bavli"}).json()["tractates"]
        assert bavli[0]["chapters"] is None
