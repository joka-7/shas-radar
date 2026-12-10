"""Tests for app/yerushalmiyomi.py and /api/yerushalmiyomi: the Yerushalmi Yomi calendar."""

from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.yerushalmiyomi import first_day, last_day, month_days

client = TestClient(app)


class TestMonthDays:
    @pytest.mark.parametrize(
        ("day", "tractate", "daf", "ref"),
        [
            (date(2026, 12, 10), "Sanhedrin", 52, "Sanhedrin 10:2:15-23"),
            (date(2026, 12, 11), "Sanhedrin", 53, "Sanhedrin 10:2:23-6:1"),
            (date(2026, 12, 16), "Avodah Zarah", 1, "Avodah Zarah 1:1:1-8"),
        ],
    )
    def test_matches_the_published_cycle(self, day, tractate, daf, ref):
        found = {d.date: d for d in month_days(day.year, day.month)}[day]

        assert (found.tractate_en, found.daf, found.ref) == (tractate, daf, ref)

    def test_names_the_tractate_in_hebrew_without_the_book_title(self):
        found = {d.date: d for d in month_days(2026, 12)}[date(2026, 12, 16)]

        assert found.tractate_he == "עבודה זרה"

    def test_builds_the_sefaria_link_from_the_ref(self):
        found = {d.date: d for d in month_days(2026, 12)}[date(2026, 12, 16)]

        assert found.sefaria_url == "https://www.sefaria.org/Jerusalem_Talmud_Avodah_Zarah.1.1.1-8"

    def test_leaves_out_a_day_the_cycle_rests(self):
        days = [d.date for d in month_days(2022, 8)]

        assert date(2022, 8, 7) not in days  # Tisha B'Av
        assert date(2022, 8, 6) in days

    def test_lists_the_days_in_date_order(self):
        days = [d.date for d in month_days(2026, 12)]

        assert days == sorted(days)

    @pytest.mark.parametrize("year", [first_day().year - 1, last_day().year + 1])
    def test_rejects_a_month_the_data_does_not_cover(self, year):
        with pytest.raises(ValueError, match="covered from"):
            month_days(year, 6)


class TestEndpoint:
    def test_answers_a_month(self):
        body = client.get("/api/yerushalmiyomi", params={"month": "2026-12"}).json()

        day = {d["date"]: d for d in body["days"]}["2026-12-10"]
        assert body["month"] == "2026-12"
        assert day == {
            "date": "2026-12-10",
            "tractate": {"he": "סנהדרין", "en": "Sanhedrin"},
            "daf": 52,
            "ref": "Sanhedrin 10:2:15-23",
            "sefariaUrl": "https://www.sefaria.org/Jerusalem_Talmud_Sanhedrin.10.2.15-23",
        }

    def test_refuses_a_month_outside_the_data(self):
        response = client.get("/api/yerushalmiyomi", params={"month": "2001-01"})

        assert response.status_code == 400
        assert response.json()["detail"]["code"] == "month_out_of_range"

    @pytest.mark.parametrize("month", ["2026-13", "26-12", "december"])
    def test_refuses_a_malformed_month(self, month):
        assert client.get("/api/yerushalmiyomi", params={"month": month}).status_code == 422
