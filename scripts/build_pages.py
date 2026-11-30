#!/usr/bin/env python3
"""Write the pages the page keeps ready, as files served with it, so they need no server.

``static/pages/`` holds bundles, each mapping a page's key to exactly what the API answers for
it (``/api/mishnah`` or ``/api/daf``), and ``index.json``, which maps every key to its bundle:

* every chapter of the Mishnah, one bundle a seder (it is small: about 3 MB);
* the dafim the Daf Yomi cycle reaches in the next ``WINDOW_DAYS`` days from the day it is built,
  one bundle a tractate. The Bavli is too big to ship whole, so a page outside the window is asked
  of the API as before; build again to move the window on.

A key is the one the page saves a page under: ``<tractate>|<chapter>`` for the Mishnah and
``<tractate>|<daf><side>`` for the Bavli.

    python -m scripts.build_pages
"""

from __future__ import annotations

import json
import os
import re
import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Any

WINDOW_DAYS = 240
PAGES_DIR = Path(__file__).resolve().parent.parent / "static" / "pages"


def slug(text: str) -> str:
    """A file-name-safe form of an English name, e.g. ``Seder Zeraim`` -> ``Seder_Zeraim``."""
    return re.sub(r"[^A-Za-z0-9]+", "_", text).strip("_")


def bundle_name(group: str) -> str:
    """The file name of one bundle, e.g. ``Seder_Zeraim.json``."""
    return f"{slug(group)}.json"


def main() -> int:
    # The Mishnah's chapters need that book enabled as well as the Bavli.
    os.environ["ENABLED_BOOKS"] = "bavli,mishnah"
    from fastapi.testclient import TestClient

    from app.dafyomi import daf_for
    from app.main import app

    client = TestClient(app)
    bundles: dict[str, dict[str, Any]] = {}
    index: dict[str, str] = {}

    def keep(group: str, key: str, response_json: Any) -> None:
        name = bundle_name(group)
        bundles.setdefault(name, {})[key] = response_json
        index[key] = name

    for tractate in client.get("/api/tractates", params={"book": "mishnah"}).json()["tractates"]:
        for chapter in range(1, (tractate["chapters"] or 0) + 1):
            params = {"book": "mishnah", "tractate": tractate["he"], "chapter": chapter}
            response = client.get("/api/mishnah", params=params)
            if response.status_code != 200:
                raise SystemExit(f"{tractate['he']} {chapter}: HTTP {response.status_code}")
            keep(tractate["sederEn"], f"{tractate['he']}|{chapter}", response.json())

    today = date.today()
    for offset in range(WINDOW_DAYS):
        day = daf_for(today + timedelta(days=offset))
        for side in ("a", "b"):
            key = f"{day.tractate.he}|{day.daf}{side}"
            if key in index:
                continue
            params = {"book": "bavli", "tractate": day.tractate.he, "daf": day.daf, "amud": side}
            response = client.get("/api/daf", params=params)
            if response.status_code == 200:
                keep(day.tractate.en, key, response.json())
            elif response.status_code not in (400, 404):
                raise SystemExit(f"{key}: HTTP {response.status_code}")

    PAGES_DIR.mkdir(parents=True, exist_ok=True)
    for stale in PAGES_DIR.glob("*.json"):
        stale.unlink()
    for name, pages in bundles.items():
        text = json.dumps(pages, ensure_ascii=False, separators=(",", ":"))
        (PAGES_DIR / name).write_text(text, encoding="utf-8")
    manifest = {"builtOn": today.isoformat(), "windowDays": WINDOW_DAYS, "pages": index}
    (PAGES_DIR / "index.json").write_text(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    size = sum(f.stat().st_size for f in PAGES_DIR.glob("*.json")) / 1048576
    print(f"Wrote {len(index)} pages in {len(bundles)} bundles, {size:.1f} MB", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
