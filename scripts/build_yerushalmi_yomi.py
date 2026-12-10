"""Write ``data/yerushalmi-yomi.json``: the daf of the Yerushalmi Yomi cycle for every day.

The cycle's schedule is not a formula this app can compute (each day is a stretch of a halakhah
chosen by the cycle's own table), so it is copied day by day from Sefaria's calendar API, which
keeps the cycle's own naming: ``"Jerusalem Talmud Sanhedrin 52"`` and a ref such as
``"Jerusalem Talmud Sanhedrin 10:2:15-23"`` (chapter:halakhah:segment, the same shape as this
app's Yerushalmi text). Days already in the file are kept, so a run only fetches what is missing.

    python -m scripts.build_yerushalmi_yomi [FIRST_ISO_DAY LAST_ISO_DAY]
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import date, timedelta
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "yerushalmi-yomi.json"
API = "https://www.sefaria.org/api/calendars?year={y}&month={m}&day={d}&timezone=Asia/Jerusalem"
DEFAULT_FIRST = date(2022, 2, 1)
DEFAULT_LAST = date(2030, 12, 31)
PAUSE_SECONDS = 0.2
RETRIES = 4
PREFIX = "Jerusalem Talmud "
PREFIX_HE = "תלמוד ירושלמי "


def fetch_day(day: date) -> list[object] | None:
    """The cycle's entry for one day: ``[tractate_en, tractate_he, daf, ref]``, or None.

    The cycle rests on some days (Tisha B'Av, for one), and Sefaria lists no daf for them.
    """
    url = API.format(y=day.year, m=day.month, d=day.day)
    for attempt in range(RETRIES):
        try:
            with urllib.request.urlopen(url, timeout=30) as response:
                payload = json.load(response)
            break
        except OSError:  # URLError, a reset connection and a timeout are all OSErrors
            if attempt == RETRIES - 1:
                raise
            time.sleep(2**attempt)
    for item in payload["calendar_items"]:
        if item["title"]["en"] == "Yerushalmi Yomi":
            name, _, daf = item["displayValue"]["en"].removeprefix(PREFIX).rpartition(" ")
            name_he = item["displayValue"]["he"].removeprefix(PREFIX_HE).rpartition(" ")[0]
            return [name, name_he, int(daf), item["ref"].removeprefix(PREFIX)]
    return None


def write(days: dict[str, list[object] | None]) -> None:
    """Save the days fetched so far, in date order."""
    document = {
        "source": "https://www.sefaria.org/api/calendars (Yerushalmi Yomi)",
        "days": dict(sorted(days.items())),
    }
    DATA_PATH.write_text(
        json.dumps(document, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )


def main(argv: list[str]) -> int:
    first, last = (
        (date.fromisoformat(argv[0]), date.fromisoformat(argv[1]))
        if len(argv) == 2
        else (DEFAULT_FIRST, DEFAULT_LAST)
    )
    kept: dict[str, list[object] | None] = {}
    if DATA_PATH.exists():
        kept = json.loads(DATA_PATH.read_text(encoding="utf-8"))["days"]
    day = first
    while day <= last:
        key = day.isoformat()
        if key not in kept:
            kept[key] = fetch_day(day)
            time.sleep(PAUSE_SECONDS)
            if len(kept) % 100 == 0:
                print(f"{key}: {len(kept)} days", file=sys.stderr)
                write(kept)
        day += timedelta(days=1)
    write(kept)
    print(f"Wrote {DATA_PATH.name}: {len(kept)} days", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
