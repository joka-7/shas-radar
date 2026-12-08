#!/usr/bin/env python3
"""Build the English translation of the Gemara the reader lays over the Hebrew.

Written as ``data/gemara-en.zip``: a ``header.json`` and a member per page,
``<English name>/<daf>.<amud>.json``, each ``{"segments": [...]}``, so a page is read without
parsing its tractate. A page's list is lined up with the Hebrew page's segments in
``data/shas.json.gz``: item ``i`` is the English of Hebrew segment ``i``, empty where the
translation has none.

The translation is the William Davidson Edition (Koren), whose segments are those of the Hebrew
edition the app reads, so they line up by position in Sefaria's own arrays.

    python -m scripts.build_gemara_english

Source : https://github.com/Sefaria/Sefaria-Export
"""

from __future__ import annotations

import json
import sys
import urllib.parse
import zipfile
from collections.abc import Sequence
from typing import Any

from scripts.build_dataset import BUCKET, DATA_DIR, TRACTATES, clean_segment, fetch_json

TARGET = DATA_DIR / "gemara-en.zip"
VERSION = "William Davidson Edition - English"
LICENSE = "CC-BY-NC"
# Less of a tractate than this share of its Hebrew segments translated, and it is left out.
MIN_COVERAGE = 0.5


class EnglishGemaraError(Exception):
    """A tractate's translation cannot be built; the message says why."""


def tractate_base(seder: str, name: str, language: str) -> str:
    """The export's folder for a tractate in a language."""
    return f"{BUCKET}/{urllib.parse.quote(f'{seder}/{name}/{language}')}"


def align_pages(
    hebrew: Sequence[Sequence[str]], english: Sequence[Sequence[str]]
) -> dict[str, list[str]]:
    """Each page's English, lined up with the Hebrew page's kept segments.

    Args:
        hebrew: Sefaria's Hebrew ``text``: a list of segments per page side, index 0 being 1a.
        english: The English ``text`` in the same layout.

    Returns:
        ``{"<daf>.<amud>": [English of each kept Hebrew segment]}``, for every page with Hebrew.
        A Hebrew segment is kept when the dataset keeps it (see ``fetch_tractate``): it and its
        cleaned text are non-empty.
    """
    pages: dict[str, list[str]] = {}
    for index, segments in enumerate(hebrew):
        kept = [i for i, segment in enumerate(segments) if segment and clean_segment(segment)]
        if not kept:
            continue
        translated = english[index] if index < len(english) else []
        pages[f"{index // 2 + 1}.{index % 2}"] = [
            clean_segment(translated[i]) if i < len(translated) and translated[i] else ""
            for i in kept
        ]
    return pages


def build_tractate(seder: str, name: str) -> dict[str, Any]:
    """One tractate's translation.

    Raises:
        EnglishGemaraError: If it has no William Davidson English, or too little of it.
    """
    hebrew = fetch_json(f"{tractate_base(seder, name, 'Hebrew')}/merged.json")
    try:
        english = fetch_json(
            f"{tractate_base(seder, name, 'English')}/{urllib.parse.quote(VERSION + '.json')}"
        )
    except SystemExit as exc:  # fetch_json stops with the address on any HTTP error
        raise EnglishGemaraError(f"{name}: no {VERSION}") from exc
    if english.get("license") != LICENSE:
        raise EnglishGemaraError(f"{name}: license {english.get('license')!r}, not {LICENSE}")
    pages = align_pages(hebrew["text"], english["text"])
    total = sum(len(segments) for segments in pages.values())
    translated = sum(1 for segments in pages.values() for segment in segments if segment)
    if translated < MIN_COVERAGE * total:
        raise EnglishGemaraError(f"{name}: {translated} of {total} segments translated")
    return {"en": hebrew["title"], "license": LICENSE, "pages": pages}


def write_archive(tractates: Sequence[dict[str, Any]]) -> None:
    """Write ``header.json`` and a member per page to :data:`TARGET`."""
    header = {"tractates": [{"en": t["en"], "license": t["license"]} for t in tractates]}
    with zipfile.ZipFile(TARGET, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr(
            "header.json", json.dumps(header, ensure_ascii=False, separators=(",", ":"))
        )
        for tractate in tractates:
            for page, segments in tractate["pages"].items():
                member = json.dumps(
                    {"segments": segments}, ensure_ascii=False, separators=(",", ":")
                )
                archive.writestr(f"{tractate['en']}/{page}.json", member)


def main() -> int:
    built = []
    for seder, name in TRACTATES:
        try:
            tractate = build_tractate(seder, name)
        except EnglishGemaraError as exc:
            print(f"  left out: {exc}", file=sys.stderr)
            continue
        built.append(tractate)
        print(f"  {name:<16} {len(tractate['pages']):>4} pages", file=sys.stderr)
    if not built:
        raise SystemExit("no tractate has an English translation")
    write_archive(built)
    print(
        f"\nWrote {TARGET}: {len(built)} tractates, {TARGET.stat().st_size / 1e6:.2f} MB",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
