"""Three more worldwide cycles: Perek Yomi, Daf-a-Week and Dirshu's Amud Yomi.

Their days are not a formula this app computes: ``scripts/build_hebcal_calendars.mjs`` copies
what ``@hebcal/learning`` answers for each date into ``data/hebcal-calendars.json``, and this
module reads that table. A Bavli day is shaped like a Daf Yomi day (and shares its tractates);
a Perek Yomi day is a chapter of the Mishnah, named as the Mishnah book here names its tractates.
"""

from __future__ import annotations

import calendar
import json
from dataclasses import dataclass
from datetime import date
from functools import cache
from pathlib import Path
from typing import Any

from .dafyomi import CYCLE, CycleTractate
from .mishnayomi import APP_NAMES

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "hebcal-calendars.json"
# The library's spelling of Bavli tractates that this app (and the Daf Yomi table) spells otherwise.
BAVLI_NAMES = {
    "Baba Kamma": "Bava Kamma",
    "Baba Metzia": "Bava Metzia",
    "Baba Batra": "Bava Batra",
    "Gitin": "Gittin",
    "Rosh Hashana": "Rosh Hashanah",
}


class HebcalCyclesError(Exception):
    """Base class for errors reading the exported cycles."""


class UnknownTractateError(HebcalCyclesError, ValueError):
    """The export names a tractate that this app's table of the cycle does not have."""


@dataclass(frozen=True)
class BavliDay:
    """The daf (and for Amud Yomi the amud) a Bavli cycle reaches on one date."""

    date: date
    tractate: CycleTractate
    daf: int
    side: str | None  # "a" or "b" for the amud of the day; None where the whole daf is meant


@dataclass(frozen=True)
class PerekDay:
    """The chapter of the Mishnah that Perek Yomi reaches on one date."""

    date: date
    tractate: str  # as the Mishnah book here names it, without "Mishnah "
    chapter: int
    last_chapter: int  # the same as ``chapter`` unless the day reads several (Pirkei Avot)


@cache
def _document() -> dict[str, Any]:
    document: dict[str, Any] = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    return document


def first_day() -> date:
    """The first date the data file covers."""
    return date.fromisoformat(_document()["firstDay"])


def last_day() -> date:
    """The last date the data file covers."""
    return date.fromisoformat(_document()["lastDay"])


def _month_keys(year: int, month: int) -> list[date]:
    length = calendar.monthrange(year, month)[1]
    first, last = date(year, month, 1), date(year, month, length)
    if first < first_day() or last > last_day():
        raise ValueError(f"the cycle is covered from {first_day()} to {last_day()}")
    return [date(year, month, number) for number in range(1, length + 1)]


def _bavli_tractate(name: str) -> CycleTractate:
    wanted = BAVLI_NAMES.get(name, name)
    for tractate in CYCLE:
        if tractate.en == wanted:
            return tractate
    raise UnknownTractateError(name)


def bavli_month(cycle: str, year: int, month: int) -> list[BavliDay]:
    """The days of a month of ``dafWeekly`` or ``amudYomi``, in date order.

    Raises:
        ValueError: If the data file does not cover the whole month.
        UnknownTractateError: If the file names a tractate the Daf Yomi table lacks.
    """
    days = _document()["cycles"][cycle]
    found: list[BavliDay] = []
    for day in _month_keys(year, month):
        entry = days.get(day.isoformat())
        if entry is None:
            continue
        tractate = _bavli_tractate(entry[0])
        found.append(BavliDay(day, tractate, int(entry[1]), entry[2] if len(entry) > 2 else None))
    return found


def perek_month(year: int, month: int) -> list[PerekDay]:
    """The Perek Yomi days of a month, in date order.

    Raises:
        ValueError: If the data file does not cover the whole month.
    """
    days = _document()["cycles"]["perekYomi"]
    found: list[PerekDay] = []
    for day in _month_keys(year, month):
        entry = days.get(day.isoformat())
        if entry is not None:
            name, chapter = APP_NAMES.get(entry[0], entry[0]), int(entry[1])
            found.append(PerekDay(day, name, chapter, chapter))
    return found


def avot_month(year: int, month: int) -> list[PerekDay]:
    """The Shabbatot of a month on which Pirkei Avot is read (between Pesach and Rosh Hashana).

    Raises:
        ValueError: If the data file does not cover the whole month.
    """
    days = _document()["cycles"]["avot"]
    name = APP_NAMES["Avot"]
    found: list[PerekDay] = []
    for day in _month_keys(year, month):
        chapters = days.get(day.isoformat())
        if chapters:
            found.append(PerekDay(day, name, int(chapters[0]), int(chapters[-1])))
    return found
