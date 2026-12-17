"""Tests for app/hebcalcycles.py and its endpoints: Perek Yomi, Daf-a-Week and Amud Yomi."""

from datetime import date
from itertools import pairwise

import pytest
from fastapi.testclient import TestClient

from app.dafyomi import CYCLE
from app.hebcalcycles import (
    UnknownTractateError,
    avot_month,
    bavli_month,
    first_day,
    last_day,
    perek_month,
)
from app.main import app

client = TestClient(app)


def every_month():
    day = first_day()
    while day <= last_day():
        yield day.year, day.month
        day = date(day.year + (day.month == 12), day.month % 12 + 1, 1)


class TestBavliMonth:
    def test_amud_yomi_gives_the_amud_of_each_day(self):
        days = {day.date: day for day in bavli_month("amudYomi", 2026, 12)}

        sukkah = days[date(2026, 12, 17)]
        assert (sukkah.tractate.en, sukkah.daf, sukkah.side) == ("Sukkah", 31, "b")
        assert days[date(2026, 12, 18)].side == "a"

    def test_daf_weekly_gives_the_same_daf_all_week(self):
        days = {day.date: day for day in bavli_month("dafWeekly", 2026, 12)}

        assert {days[date(2026, 12, d)].daf for d in (13, 14, 15, 16, 17, 18, 19)} == {22}
        assert days[date(2026, 12, 17)].side is None

    def test_spells_the_librarys_tractates_as_the_daf_yomi_table_does(self):
        names = {day.tractate.en for day in bavli_month("amudYomi", 2025, 1)}

        assert names <= {tractate.en for tractate in CYCLE}

    @pytest.mark.parametrize("cycle", ["dafWeekly", "amudYomi"])
    def test_every_day_of_every_covered_month_is_a_daf_of_its_tractate(self, cycle):
        for year, month in every_month():
            days = bavli_month(cycle, year, month)
            assert len(days) > 27
            for day in days:
                assert day.tractate.first_daf <= day.daf <= day.tractate.last_daf

    def test_amud_yomi_walks_one_amud_at_a_time(self):
        days = bavli_month("amudYomi", 2026, 11) + bavli_month("amudYomi", 2026, 12)
        position = [(d.tractate.en, d.daf, d.side) for d in days]
        steps = [
            (
                after[0] == before[0]
                and after[1] == before[1]
                and before[2] == "a"
                and after[2] == "b"
            )
            or (
                after[0] == before[0]
                and after[1] == before[1] + 1
                and before[2] == "b"
                and after[2] == "a"
            )
            or (after[0] != before[0] and after[1] == 2 and after[2] == "a" and before[2] == "b")
            for before, after in pairwise(position)
        ]
        assert all(steps)

    def test_rejects_a_month_outside_the_file(self):
        with pytest.raises(ValueError, match="covered from"):
            bavli_month("amudYomi", 2024, 12)

    def test_names_an_unknown_tractate(self, monkeypatch):
        monkeypatch.setattr("app.hebcalcycles.BAVLI_NAMES", {"Nazir": "Nowhere"})
        with pytest.raises(UnknownTractateError):
            bavli_month("dafWeekly", 2026, 12)


class TestPerekMonth:
    def test_gives_one_chapter_a_day(self):
        days = {day.date: day for day in perek_month(2026, 12)}

        assert (days[date(2026, 12, 17)].tractate, days[date(2026, 12, 17)].chapter) == (
            "Ta'anit",
            4,
        )
        assert len(days) == 31

    def test_uses_the_mishnah_books_names_for_taanit_and_avot(self):
        names = {day.tractate for year, month in every_month() for day in perek_month(year, month)}

        assert {"Ta'anit", "Pirkei Avot"} <= names
        assert not names & {"Taanit", "Avot"}

    def test_rejects_a_month_outside_the_file(self):
        with pytest.raises(ValueError, match="covered from"):
            perek_month(first_day().year - 1, 12)


class TestEndpoints:
    def test_amud_yomi_has_the_shape_of_the_daf_yomi_plus_the_side(self):
        body = client.get("/api/amudyomi", params={"month": "2026-12"}).json()

        assert body["days"][16] == {
            "date": "2026-12-17",
            "tractate": {"he": "סוכה", "en": "Sukkah"},
            "daf": 31,
            "inBavli": True,
            "side": "b",
        }

    def test_daf_weekly_has_no_side(self):
        day = client.get("/api/dafweekly", params={"month": "2026-12"}).json()["days"][16]

        assert day["tractate"]["en"] == "Nazir"
        assert "side" not in day

    def test_perek_yomi_names_the_mishnah_tractate(self):
        day = client.get("/api/perekyomi", params={"month": "2026-12"}).json()["days"][16]

        assert day == {
            "date": "2026-12-17",
            "tractate": {"he": "משנה תענית", "en": "Mishnah Ta'anit"},
            "chapter": 4,
            "lastChapter": 4,
        }

    @pytest.mark.parametrize("path", ["/api/dafweekly", "/api/amudyomi", "/api/perekyomi"])
    def test_a_month_outside_the_file_is_refused_with_a_code(self, path):
        response = client.get(path, params={"month": "2020-01"})

        assert response.status_code == 400
        assert response.json()["code"] == "month_out_of_range"

    @pytest.mark.parametrize("path", ["/api/dafweekly", "/api/amudyomi", "/api/perekyomi"])
    @pytest.mark.parametrize("month", ["", "2026-13", "nov-2026"])
    def test_a_malformed_month_is_refused(self, path, month):
        assert client.get(path, params={"month": month}).status_code == 422


def test_a_week_of_daf_weekly_starts_on_sunday():
    days = bavli_month("dafWeekly", 2026, 12)
    changes = [after.date for before, after in pairwise(days) if before.daf != after.daf]

    assert changes
    assert all(change.weekday() == 6 for change in changes)


class TestAvot:
    def test_reads_chapters_on_the_shabbatot_of_summer(self):
        days = avot_month(2026, 5)

        assert days
        assert all(day.date.weekday() == 5 for day in days)
        assert all(day.tractate == "Pirkei Avot" for day in days)

    def test_has_no_reading_in_the_winter(self):
        assert avot_month(2026, 12) == []

    def test_a_day_can_read_two_chapters(self):
        longest = [
            d for y, m in every_month() for d in avot_month(y, m) if d.last_chapter > d.chapter
        ]

        assert longest
        assert all(d.last_chapter == d.chapter + 1 for d in longest)

    def test_the_endpoint_names_the_mishnah_tractate_and_the_last_chapter(self):
        day = client.get("/api/avot", params={"month": "2026-05"}).json()["days"][0]

        assert day["tractate"] == {"he": "משנה אבות", "en": "Pirkei Avot"}
        assert day["lastChapter"] >= day["chapter"]
