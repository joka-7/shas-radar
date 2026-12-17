#!/usr/bin/env python3
"""Write the calendar months the page can show without asking the server.

The files ``static/calendar-<book>.json`` (bavli, mishnah, yerushalmi, dafweekly, amudyomi,
perekyomi, avot) map a month (``YYYY-MM``) to exactly what the cycle's endpoint (``/api/dafyomi``,
``/api/mishnayomi`` and so on) answers for it, so the page paints the calendar from files served
with the page itself and only asks the API for a month outside them.
A month the endpoint refuses (before the cycle's first supported day) is left out.

    python -m scripts.build_calendar
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

FIRST_YEAR = 2021
LAST_YEAR = 2031
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
ENDPOINTS = {
    "bavli": "/api/dafyomi",
    "mishnah": "/api/mishnayomi",
    "yerushalmi": "/api/yerushalmiyomi",
    "dafweekly": "/api/dafweekly",
    "amudyomi": "/api/amudyomi",
    "perekyomi": "/api/perekyomi",
    "avot": "/api/avot",
}


def months() -> list[str]:
    """Every month of the covered years, as ``YYYY-MM``."""
    return [
        f"{year}-{month:02d}" for year in range(FIRST_YEAR, LAST_YEAR + 1) for month in range(1, 13)
    ]


def main() -> int:
    # The Mishna Yomi answer needs the Mishnah's tractate names, so that book must be enabled.
    os.environ["ENABLED_BOOKS"] = "bavli,mishnah"
    from fastapi.testclient import TestClient

    from app.main import app

    client = TestClient(app)
    for book, endpoint in ENDPOINTS.items():
        kept: dict[str, object] = {}
        for month in months():
            response = client.get(endpoint, params={"month": month})
            if response.status_code == 200:
                kept[month] = response.json()
            elif response.status_code not in (400, 422):
                raise SystemExit(f"{endpoint}?month={month}: HTTP {response.status_code}")
        target = STATIC_DIR / f"calendar-{book}.json"
        target.write_text(
            json.dumps(kept, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
        size = target.stat().st_size / 1024
        print(f"Wrote {target.name}: {len(kept)} months, {size:.0f} KB", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
