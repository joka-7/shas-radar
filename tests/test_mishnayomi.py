"""Tests for app/mishnayomi.py and /api/mishnayomi: the Mishna Yomi calendar."""

from datetime import date
from itertools import pairwise

import pytest
from fastapi.testclient import TestClient

from app.main import app, library
from app.mishnayomi import load_cycle, mishnayot_for, month_days


class TestLoadCycle:
    def test_holds_four_thousand_one_hundred_ninety_two_mishnayot_in_sixty_three_tractates(self):
        cycle = load_cycle()
        assert cycle.days == 2096
        assert sum(count for _, _, count in cycle.chapters) == 2096 * 2
        assert len({tractate for tractate, _, _ in cycle.chapters}) == 63

    def test_names_every_tractate_as_the_mishnah_book_here_does(self):
        held = {t.en.removeprefix("Mishnah ") for t in library.corpus("mishnah").tractates}
        assert {tractate for tractate, _, _ in load_cycle().chapters} == held


class TestMishnayotFor:
    @pytest.mark.parametrize(
        ("day", "expected"),
        [
            (date(2021, 12, 25), (("Berakhot", 1, 1), ("Berakhot", 1, 2))),  # the cycle begins
            (date(2027, 9, 20), (("Oktzin", 3, 11), ("Oktzin", 3, 12))),  # it ends
            (date(2027, 9, 21), (("Berakhot", 1, 1), ("Berakhot", 1, 2))),  # and begins again
            (date(2026, 11, 28), (("Negaim", 4, 3), ("Negaim", 4, 4))),
            (date(2019, 1, 1), (("Bava Metzia", 3, 3), ("Bava Metzia", 3, 4))),
            (date(2017, 6, 1), (("Eruvin", 7, 8), ("Eruvin", 7, 9))),
            (date(2030, 1, 1), (("Nazir", 1, 2), ("Nazir", 1, 3))),
        ],
    )
    def test_matches_the_published_cycle(self, day, expected):
        found = mishnayot_for(day)
        assert tuple((r.tractate, r.chapter, r.mishnah) for r in found.mishnayot) == expected

    def test_a_day_can_cross_into_the_next_chapter(self):
        found = mishnayot_for(date(2026, 12, 2))
        assert [(r.tractate, r.chapter, r.mishnah) for r in found.mishnayot] == [
            ("Negaim", 4, 11),
            ("Negaim", 5, 1),
        ]

    def test_uses_the_apps_spelling_for_the_two_tractates_the_cycle_spells_otherwise(self):
        names = {tractate for tractate, _, _ in load_cycle().chapters}
        assert {"Ta'anit", "Pirkei Avot"} <= names and not {"Taanit", "Avot"} & names

    def test_rejects_a_day_before_the_checked_span(self):
        with pytest.raises(ValueError, match="only calculated from"):
            mishnayot_for(date(2016, 12, 31))


class TestMonthDays:
    @pytest.mark.parametrize(("year", "month", "length"), [(2026, 11, 30), (2028, 2, 29)])
    def test_has_a_day_for_each_date_of_the_month(self, year, month, length):
        assert [day.date.day for day in month_days(year, month)] == list(range(1, length + 1))

    def test_consecutive_days_run_on_without_a_gap_or_repeat(self):
        days = month_days(2026, 11)
        for before, after in pairwise(days):
            last, first = before.mishnayot[-1], after.mishnayot[0]
            same_chapter = (last.tractate, last.chapter) == (first.tractate, first.chapter)
            assert (same_chapter and first.mishnah == last.mishnah + 1) or first.mishnah == 1

    def test_rejects_a_month_that_is_not_one_to_twelve(self):
        with pytest.raises(ValueError, match="bad month number"):
            month_days(2026, 13)


class TestMishnayomiEndpoint:
    def test_json_shape(self):
        body = TestClient(app).get("/api/mishnayomi", params={"month": "2026-11"}).json()
        assert body.keys() == {"month", "days"}
        assert body["days"][27] == {
            "date": "2026-11-28",
            "mishnayot": [
                {
                    "tractate": {"he": "משנה נגעים", "en": "Mishnah Negaim"},
                    "chapter": 4,
                    "mishnah": 3,
                },
                {
                    "tractate": {"he": "משנה נגעים", "en": "Mishnah Negaim"},
                    "chapter": 4,
                    "mishnah": 4,
                },
            ],
        }

    @pytest.mark.parametrize("month", ["", "2026-13", "2026-1", "nov-2026"])
    def test_rejects_a_malformed_month(self, month):
        assert TestClient(app).get("/api/mishnayomi", params={"month": month}).status_code == 422

    def test_rejects_a_month_before_the_checked_span_with_a_code(self):
        response = TestClient(app).get("/api/mishnayomi", params={"month": "2016-05"})
        assert response.status_code == 400
        assert response.json()["code"] == "month_out_of_range"
