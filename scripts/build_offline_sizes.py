#!/usr/bin/env python3
"""Write ``static/offline/sizes.json``: how much saving each tractate takes.

The settings show a size beside every choice before the visitor taps, so the page needs them
without asking the server. They are measured from the data files the API answers from, as the
UTF-8 size of the text (close to what the saved answers take), and rounded to the kilobyte:

    {"ahead": bytes, "bundle": bytes,
     "books": {"bavli": {"<tractate>": [default, with everything, text only]}, ...}}

A Bavli tractate by default is its pages, Rashi (twice: the search's cards ask for it with no
commentary named) and Tosafot; with everything it adds Steinsaltz and the English translation.
A Mishnah tractate is its text and Bartenura, then the Rambam and Tosafot Yom Tov. The
Yerushalmi and the Tosefta are their text either way. ``bundle`` is the settings' one-tap
choice: every Mishnah tractate with Bartenura, the Yerushalmi, and the Bavli's text only.
``ahead`` is the most the coming days download when kept ready: the largest page bundle in
``static/pages/`` (the run reads those first) and ``AHEAD_PAGES`` average Bavli pages.

    python -m scripts.build_offline_sizes
"""

from __future__ import annotations

import gzip
import json
import sys
import zipfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
TARGET = ROOT / "static" / "offline" / "sizes.json"
PAGE_BUNDLES = ROOT / "static" / "pages"
AHEAD_PAGES = 40
BOOKS = {"bavli": "shas", "mishnah": "mishnah", "yerushalmi": "yerushalmi", "tosefta": "tosefta"}


def _text_size(value: Any) -> int:
    return len(json.dumps(value, ensure_ascii=False).encode("utf-8"))


def _members(name: str, data_dir: Path) -> dict[str, int]:
    with zipfile.ZipFile(data_dir / f"{name}.zip") as opened:
        return {info.filename: info.file_size for info in opened.infolist()}


def _by_folder(members: dict[str, int]) -> dict[str, int]:
    folders: dict[str, int] = {}
    for name, size in members.items():
        if "/" in name:
            folder = name.split("/", 1)[0]
            folders[folder] = folders.get(folder, 0) + size
    return folders


def _tractates(name: str, data_dir: Path) -> list[dict[str, Any]]:
    with gzip.open(data_dir / f"{name}.json.gz", "rt", encoding="utf-8") as handle:
        return json.load(handle)["tractates"]


def sizes(data_dir: Path = DATA_DIR, bundles: Path = PAGE_BUNDLES) -> dict[str, Any]:
    """The sizes, from the datasets and commentary archives in ``data_dir``."""
    rashi = _members("rashi", data_dir)
    tosafot = _members("tosafot", data_dir)
    steinsaltz = _members("steinsaltz", data_dir)
    english = _by_folder(_members("gemara-en", data_dir))
    mishnah_extra = [_members(name, data_dir) for name in ("rambam", "tosafot-yom-tov")]
    bartenura = _members("bartenura", data_dir)
    found: dict[str, dict[str, list[int]]] = {}
    pages = 0
    page_bytes = 0
    for book, dataset in BOOKS.items():
        found[book] = {}
        for tractate in _tractates(dataset, data_dir):
            text = _text_size(tractate["sections"])
            title = tractate.get("sefariaTitle") or tractate["en"]
            if book == "bavli":
                pages += len(tractate["sections"])
                page_bytes += text
                commentary = f"{title}.json"
                base = text + 2 * rashi.get(f"Rashi on {commentary}", 0)
                base += tosafot.get(f"Tosafot on {commentary}", 0)
                more = steinsaltz.get(f"Steinsaltz on {commentary}", 0) + english.get(title, 0)
            elif book == "mishnah":
                member = f"{title}.json"
                base = text + bartenura.get(member, 0)
                more = sum(extra.get(member, 0) for extra in mishnah_extra)
            else:
                base, more = text, 0
            sizes_of = [round(base, -3), round(base + more, -3)]
            if book == "bavli":
                sizes_of.append(round(text, -3))
            found[book][tractate["he"]] = sizes_of
    largest_bundle = max((path.stat().st_size for path in bundles.glob("*.json")), default=0)
    ahead = largest_bundle + page_bytes * AHEAD_PAGES // pages
    bundle = sum(
        values[2] if book == "bavli" else values[0]
        for book in ("bavli", "mishnah", "yerushalmi")
        for values in found[book].values()
    )
    return {"ahead": round(ahead, -3), "bundle": bundle, "books": found}


def render(data_dir: Path = DATA_DIR) -> str:
    """The file's exact text."""
    return json.dumps(sizes(data_dir), ensure_ascii=False, separators=(",", ":"))


def main() -> int:
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(render(), encoding="utf-8")
    print(f"Wrote {TARGET.stat().st_size} bytes", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
