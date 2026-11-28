"""The Mishna Yomi calendar: the two mishnayot the worldwide cycle reaches on a date.

The cycle is two mishnayot a day for 2,096 days, from Berakhot 1:1 on 2021-12-25, and has
repeated unchanged since at least 2017. Its table (``data/mishnayomi.json``, built by
``scripts/build_mishnayomi.mjs``) counts each chapter's mishnayot as the cycle does, which is
not always as Sefaria's text does, so a day's refs are the cycle's own.
"""

from __future__ import annotations

import bisect
import calendar
import json
from dataclasses import dataclass
from datetime import date, timedelta
from functools import cache
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "mishnayomi.json"
FIRST_SUPPORTED_DAY = date(2017, 1, 1)  # checked day by day against @hebcal/learning from here
MISHNAYOT_PER_DAY = 2
# The cycle's names for two tractates that Sefaria's Mishnah spells differently.
APP_NAMES = {"Taanit": "Ta'anit", "Avot": "Pirkei Avot"}


@dataclass(frozen=True)
class MishnahRef:
    """One mishna: its tractate (named as the Mishnah book here names it), chapter and number."""

    tractate: str
    chapter: int
    mishnah: int


@dataclass(frozen=True)
class MishnaYomiDay:
    """The mishnayot the cycle reaches on one date."""

    date: date
    mishnayot: tuple[MishnahRef, ...]


@dataclass(frozen=True)
class _Cycle:
    start: date
    days: int
    chapters: tuple[tuple[str, int, int], ...]  # (tractate, chapter, how many mishnayot)
    first_ordinal: tuple[int, ...]  # the cycle's ordinal of each chapter's first mishna


@cache
def load_cycle() -> _Cycle:
    """The cycle's table, read once from ``data/mishnayomi.json``.

    Raises:
        ValueError: If the table does not hold the cycle's ``days`` times two mishnayot.
    """
    raw = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    chapters = tuple(
        (APP_NAMES.get(tractate["en"], tractate["en"]), number, count)
        for tractate in raw["tractates"]
        for number, count in enumerate(tractate["chapters"], start=1)
    )
    first_ordinal: list[int] = []
    running = 0
    for _, _, count in chapters:
        first_ordinal.append(running)
        running += count
    if running != raw["cycleDays"] * MISHNAYOT_PER_DAY:
        raise ValueError(f"the table holds {running} mishnayot, not {raw['cycleDays'] * 2}")
    return _Cycle(
        date.fromisoformat(raw["cycleStart"]), raw["cycleDays"], chapters, tuple(first_ordinal)
    )


def mishnayot_for(day: date) -> MishnaYomiDay:
    """The two mishnayot the Mishna Yomi cycle reaches on ``day``.

    Args:
        day: A date, from 2017-01-01 on.

    Raises:
        ValueError: If ``day`` is before the span checked against the cycle.
    """
    if day < FIRST_SUPPORTED_DAY:
        raise ValueError(f"Mishna Yomi is only calculated from {FIRST_SUPPORTED_DAY}, not {day}")
    cycle = load_cycle()
    first = ((day - cycle.start).days % cycle.days) * MISHNAYOT_PER_DAY
    refs = []
    for ordinal in range(first, first + MISHNAYOT_PER_DAY):
        index = bisect.bisect_right(cycle.first_ordinal, ordinal) - 1
        tractate, chapter, _ = cycle.chapters[index]
        refs.append(MishnahRef(tractate, chapter, ordinal - cycle.first_ordinal[index] + 1))
    return MishnaYomiDay(day, tuple(refs))


def month_days(year: int, month: int) -> list[MishnaYomiDay]:
    """The mishnayot of every day of a Gregorian month.

    Raises:
        ValueError: If the month is not 1 to 12, or begins before the supported span.
    """
    last = calendar.monthrange(year, month)[1]
    first = date(year, month, 1)
    return [mishnayot_for(first + timedelta(days=offset)) for offset in range(last)]
