"""Tests for scripts/build_calendar.py: the calendar months shipped with the page."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from scripts import build_calendar as build

STATIC = Path(build.STATIC_DIR)
ENDPOINTS = {"bavli": "/api/dafyomi", "mishnah": "/api/mishnayomi"}
YERUSHALMI_MONTHS = ["2022-02", "2026-11", "2028-02", "2030-12"]


class TestMonths:
    def test_lists_every_month_of_the_covered_years_in_order(self):
        listed = build.months()

        assert listed[0] == f"{build.FIRST_YEAR}-01"
        assert listed[-1] == f"{build.LAST_YEAR}-12"
        assert len(listed) == 12 * (build.LAST_YEAR - build.FIRST_YEAR + 1)
        assert listed == sorted(listed)


class TestShippedFiles:
    @pytest.mark.parametrize("book", sorted(ENDPOINTS))
    @pytest.mark.parametrize("month", ["2021-12", "2026-11", "2028-02", "2031-12"])
    def test_a_shipped_month_equals_what_the_api_answers(self, book, month):
        shipped = json.loads((STATIC / f"calendar-{book}.json").read_text(encoding="utf-8"))

        answer = TestClient(app).get(ENDPOINTS[book], params={"month": month})

        assert shipped[month] == answer.json()

    @pytest.mark.parametrize("book", sorted(ENDPOINTS))
    def test_covers_every_month_of_the_years_it_names(self, book):
        shipped = json.loads((STATIC / f"calendar-{book}.json").read_text(encoding="utf-8"))

        assert set(build.months()) <= set(shipped)


class TestShippedYerushalmi:
    @pytest.mark.parametrize("month", YERUSHALMI_MONTHS)
    def test_a_shipped_month_equals_what_the_api_answers(self, month):
        shipped = json.loads((STATIC / "calendar-yerushalmi.json").read_text(encoding="utf-8"))

        answer = TestClient(app).get("/api/yerushalmiyomi", params={"month": month})

        assert shipped[month] == answer.json()


class TestShippedHebcalCycles:
    @pytest.mark.parametrize(
        ("book", "endpoint"),
        [
            ("dafweekly", "/api/dafweekly"),
            ("amudyomi", "/api/amudyomi"),
            ("perekyomi", "/api/perekyomi"),
            ("avot", "/api/avot"),
        ],
    )
    @pytest.mark.parametrize("month", ["2025-01", "2026-05", "2028-02", "2031-12"])
    def test_a_shipped_month_equals_what_the_api_answers(self, book, endpoint, month):
        shipped = json.loads((STATIC / f"calendar-{book}.json").read_text(encoding="utf-8"))

        answer = TestClient(app).get(endpoint, params={"month": month})

        assert shipped[month] == answer.json()
