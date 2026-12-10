"""Tests for scripts/build_yerushalmi_yomi.py: reading a day of Sefaria's calendar."""

import io
import json
from datetime import date

import pytest

from scripts import build_yerushalmi_yomi as build


def calendar_with(items):
    return io.BytesIO(json.dumps({"calendar_items": items}).encode())


YERUSHALMI = {
    "title": {"en": "Yerushalmi Yomi", "he": "ירושלמי יומי"},
    "displayValue": {
        "en": "Jerusalem Talmud Avodah Zarah 3",
        "he": "תלמוד ירושלמי עבודה זרה ג",
    },
    "ref": "Jerusalem Talmud Avodah Zarah 1:2:3-3:3",
}


class TestFetchDay:
    def test_reads_the_tractate_the_daf_and_the_ref(self, monkeypatch):
        monkeypatch.setattr(
            build.urllib.request, "urlopen", lambda url, timeout: calendar_with([YERUSHALMI])
        )

        entry = build.fetch_day(date(2026, 12, 18))

        assert entry == ["Avodah Zarah", "עבודה זרה", 3, "Avodah Zarah 1:2:3-3:3"]

    def test_gives_none_for_a_day_the_cycle_rests(self, monkeypatch):
        other = {"title": {"en": "Daf Yomi", "he": "דף יומי"}}
        monkeypatch.setattr(
            build.urllib.request, "urlopen", lambda url, timeout: calendar_with([other])
        )

        assert build.fetch_day(date(2022, 8, 7)) is None

    def test_asks_for_the_given_day_in_jerusalem_time(self, monkeypatch):
        asked = []

        def urlopen(url, timeout):
            asked.append(url)
            return calendar_with([YERUSHALMI])

        monkeypatch.setattr(build.urllib.request, "urlopen", urlopen)

        build.fetch_day(date(2026, 12, 18))

        assert asked == [
            "https://www.sefaria.org/api/calendars?year=2026&month=12&day=18&timezone=Asia/Jerusalem"
        ]

    def test_retries_a_failed_request_then_gives_up(self, monkeypatch):
        calls = []

        def urlopen(url, timeout):
            calls.append(url)
            raise build.urllib.error.URLError("down")

        monkeypatch.setattr(build.urllib.request, "urlopen", urlopen)
        monkeypatch.setattr(build.time, "sleep", lambda seconds: None)

        with pytest.raises(build.urllib.error.URLError):
            build.fetch_day(date(2026, 12, 18))

        assert len(calls) == build.RETRIES
