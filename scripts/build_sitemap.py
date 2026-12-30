#!/usr/bin/env python3
"""Write ``static/sitemap.xml``: the home page, the Daf Yomi calendar and every page of the Bavli.

The pages are read from ``/api/tractates`` (each tractate's first and last page), so the sitemap
lists exactly the pages the reader can open, at the addresses ``static/router.js`` gives them.

    python -m scripts.build_sitemap
"""

from __future__ import annotations

import os
import sys
from collections.abc import Iterator
from pathlib import Path
from urllib.parse import quote
from xml.sax.saxutils import escape

SITE_URL = "https://shas-radar.vercel.app"
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
SITEMAP = STATIC_DIR / "sitemap.xml"


def pages(first: dict[str, object], last: dict[str, object]) -> Iterator[tuple[int, str]]:
    """Every (daf, amud) from ``first`` to ``last`` inclusive, amud a before amud b."""
    start = int(str(first["daf"])) * 2 + (first["amud"] == "b")
    end = int(str(last["daf"])) * 2 + (last["amud"] == "b")
    for number in range(start, end + 1):
        yield number // 2, "ab"[number % 2]


def page_urls(tractates: list[dict[str, object]]) -> list[str]:
    """The address of every page of the tractates, in the tractates' order."""
    urls = []
    for tractate in tractates:
        page_range = tractate["pageRange"]
        if not isinstance(page_range, dict):
            raise ValueError(f"{tractate['he']} has no page range")
        name = quote(str(tractate["he"]), safe="")
        urls.extend(
            f"{SITE_URL}/daf/{name}/{daf}/{amud}"
            for daf, amud in pages(page_range["first"], page_range["last"])
        )
    return urls


def render(urls: list[str]) -> str:
    """The sitemap document for ``urls``."""
    entries = "".join(f"  <url><loc>{escape(url)}</loc></url>\n" for url in urls)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + "</urlset>\n"
    )


def main() -> int:
    os.environ["ENABLED_BOOKS"] = "bavli"
    from fastapi.testclient import TestClient

    from app.main import app

    response = TestClient(app).get("/api/tractates", params={"book": "bavli"})
    response.raise_for_status()
    listed = response.json()
    tractates = [*listed["tractates"], *listed["printedDafim"]]
    urls = [f"{SITE_URL}/", f"{SITE_URL}/dafyomi", *page_urls(tractates)]
    SITEMAP.write_text(render(urls), encoding="utf-8")
    print(f"wrote {SITEMAP} ({len(urls)} addresses)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
