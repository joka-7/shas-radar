"""The Yerushalmi Yomi calendar: the daf the cycle reaches on a date, and where it lies in the text.

Unlike the Bavli's cycle this one is not a formula: each day is a stretch of a halakhah chosen by
the cycle's own table, so the days are copied from Sefaria's calendar into
``data/yerushalmi-yomi.json`` by ``scripts/build_yerushalmi_yomi.py``. A day's ref is
``chapter:halakhah:segment``, the shape of this app's Yerushalmi text.
"""

from __future__ import annotations

import calendar
import json
from dataclasses import dataclass
from datetime import date
from functools import cache
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "yerushalmi-yomi.json"
SEFARIA_URL = "https://www.sefaria.org/Jerusalem_Talmud_"


@dataclass(frozen=True)
class YerushalmiDay:
    """The daf the cycle reaches on one date."""

    date: date
    tractate_en: str
    tractate_he: str
    daf: int
    ref: str  # "Sanhedrin 10:2:15-23": the tractate, then the stretch of text, as Sefaria writes it

    @property
    def sefaria_url(self) -> str:
        """The day's stretch of text on Sefaria."""
        title, _, span = self.ref.rpartition(" ")
        return f"{SEFARIA_URL}{title.replace(' ', '_')}.{span.replace(':', '.')}"


@cache
def _document() -> dict[str, list[str | int] | None]:
    """The data file's days by ISO date; a day the cycle rests (Tisha B'Av) is None."""
    document: dict[str, dict[str, list[str | int] | None]] = json.loads(
        DATA_PATH.read_text(encoding="utf-8")
    )
    return document["days"]


def first_day() -> date:
    """The first date the data file covers."""
    return date.fromisoformat(min(_document()))


def last_day() -> date:
    """The last date the data file covers."""
    return date.fromisoformat(max(_document()))


def month_days(year: int, month: int) -> list[YerushalmiDay]:
    """The days of one month on which the cycle learns, in date order.

    Raises:
        ValueError: if the data file does not cover the whole month.
    """
    length = calendar.monthrange(year, month)[1]
    if date(year, month, 1) < first_day() or date(year, month, length) > last_day():
        raise ValueError(f"the Yerushalmi Yomi is covered from {first_day()} to {last_day()}")
    days = _document()
    found: list[YerushalmiDay] = []
    for number in range(1, length + 1):
        key = date(year, month, number).isoformat()
        entry = days[key]
        if entry is not None:
            tractate_en, tractate_he, daf, ref = entry
            found.append(
                YerushalmiDay(
                    date(year, month, number),
                    str(tractate_en),
                    str(tractate_he),
                    int(daf),
                    str(ref),
                )
            )
    return found
