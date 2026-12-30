#!/usr/bin/env python3
"""Write ``static/offline/sizes.json``: how much each thing the settings offer to save weighs.

The settings and the reader show a size beside every choice before the visitor taps, so the page
needs them without asking the server. They are measured from the data files the API answers from,
as the UTF-8 size of the text (close to what the saved answers take), rounded to the kilobyte:

    {"ahead": bytes,
     "parts": {"<part>": {"book": "<book id>", "bytes": total, "tractates": {"<he>": bytes}}},
     "seders": [["<seder>", ["<Bavli tractate>", ...]], ...]}

A part is one kind of content, saved whole or for one tractate: "mishnah", "yerushalmi" and
"tosefta" are those books' text; "bartenura", "rambam" and "tosafot-yom-tov" the Mishnah's
commentaries; "bavli-text" the Bavli's pages, and "bavli-rashi", "bavli-tosafot",
"bavli-steinsaltz" and "bavli-english" what goes beside them. ``seders`` groups the Bavli's
tractates for the settings. ``ahead`` is the most the coming days download when kept ready: the
largest page bundle in ``static/pages/`` (the run reads those first) and ``AHEAD_PAGES`` average
Bavli pages.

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


def _part(book: str, tractates: dict[str, int]) -> dict[str, Any]:
    kept = {name: round(size, -3) for name, size in tractates.items() if size}
    return {"book": book, "bytes": sum(kept.values()), "tractates": kept}


def _in_print_order(
    bavli: list[dict[str, Any]], printed: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """The Bavli's tractates with those only the print has, each after the one it follows there."""
    return [
        tractate
        for listed in bavli
        for tractate in (listed, *(extra for extra in printed if extra["after"] == listed["en"]))
    ]


def _title(tractate: dict[str, Any]) -> str:
    return tractate.get("sefariaTitle") or tractate["en"]


def sizes(data_dir: Path = DATA_DIR, bundles: Path = PAGE_BUNDLES) -> dict[str, Any]:
    """The sizes, from the datasets and commentary archives in ``data_dir``."""
    loaded = {book: _tractates(dataset, data_dir) for book, dataset in BOOKS.items()}
    parts: dict[str, Any] = {}
    for book in ("mishnah", "yerushalmi", "tosefta"):
        parts[book] = _part(book, {t["he"]: _text_size(t["sections"]) for t in loaded[book]})
    printed = _tractates("printed-dafim", data_dir)
    # Saving one of these saves the Mishnah commentaries beside it too.
    beside_printed = {t["he"]: 0 for t in printed}
    for commentary in ("bartenura", "rambam", "tosafot-yom-tov"):
        members = _members(commentary, data_dir)
        for tractate in printed:
            member = f"{tractate['source']['sefariaTitle']}.json"
            beside_printed[tractate["he"]] += members.get(member, 0)
        parts[commentary] = _part(
            "mishnah", {t["he"]: members.get(f"{_title(t)}.json", 0) for t in loaded["mishnah"]}
        )
    bavli = _in_print_order(loaded["bavli"], printed)
    parts["bavli-text"] = _part(
        "bavli",
        {t["he"]: _text_size(t["sections"]) + beside_printed.get(t["he"], 0) for t in bavli},
    )
    for name, prefix in (
        ("rashi", "Rashi on "),
        ("tosafot", "Tosafot on "),
        ("steinsaltz", "Steinsaltz on "),
    ):
        members = _members(name, data_dir)
        parts[f"bavli-{name}"] = _part(
            "bavli", {t["he"]: members.get(f"{prefix}{_title(t)}.json", 0) for t in bavli}
        )
    english = _by_folder(_members("gemara-en", data_dir))
    parts["bavli-english"] = _part("bavli", {t["he"]: english.get(_title(t), 0) for t in bavli})
    seders: list[list[Any]] = []
    for tractate in bavli:
        seder = tractate.get("sederHe") or tractate.get("seder") or ""
        if not seders or seders[-1][0] != seder:
            seders.append([seder, []])
        seders[-1][1].append(tractate["he"])
    pages = sum(len(t["sections"]) for t in bavli)
    largest_bundle = max((path.stat().st_size for path in bundles.glob("*.json")), default=0)
    ahead = largest_bundle + parts["bavli-text"]["bytes"] * AHEAD_PAGES // pages
    return {"ahead": round(ahead, -3), "parts": parts, "seders": seders}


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
