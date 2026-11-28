#!/usr/bin/env python3
"""Build the commentaries the reader shows under each mishna but never searches.

Each is written as ``data/<id>.zip``: a ``header.json`` and one member per tractate, read when
a chapter of that tractate is first asked for (``app/mishnah_commentary.py``). Only commentaries
that Sefaria indexes by chapter, mishna and comment are built: they line up with the Mishnah text
here exactly, because both are Sefaria's numbering. (Yachin and Boaz are indexed by chapter and
comment number only, so they cannot be placed under a mishna and are left out.)

For each tractate the allowed version with the most text is used; a tractate whose only versions
are not under an allowed license is left out and reported, not guessed at.

    python -m scripts.build_mishnah_commentaries                  # all three
    python -m scripts.build_mishnah_commentaries --commentary rambam    # or bartenura, ...

Source : https://github.com/Sefaria/Sefaria-Export
"""

from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from scripts.build_dataset import clean_markup

EXPORT = "https://storage.googleapis.com/sefaria-export"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MISHNAH_PATH = DATA_DIR / "mishnah.json.gz"
TITLE_TAIL = re.compile(r" on (?:Mishnah )?(?P<name>.+)$")
# Sefaria's commentaries name two tractates differently from the Mishnah text here.
NAME_ALIASES = {"Taanit": "Ta'anit", "Avot": "Pirkei Avot"}


@dataclass(frozen=True)
class CommentarySpec:
    """Where a commentary is in the export and which licenses may be shown."""

    id: str
    toc_path: tuple[str, ...]
    allowed_licenses: frozenset[str]


SPECS: dict[str, CommentarySpec] = {
    spec.id: spec
    for spec in (
        # Bartenura's only Hebrew version on Sefaria is CC-BY-NC, credited on the page.
        CommentarySpec(
            "bartenura",
            ("Mishnah", "Rishonim on Mishnah", "Bartenura"),
            frozenset({"CC-BY-NC"}),
        ),
        CommentarySpec(
            "rambam",
            ("Mishnah", "Rishonim on Mishnah", "Rambam"),
            frozenset({"Public Domain", "CC0"}),
        ),
        CommentarySpec(
            "tosafot-yom-tov",
            ("Mishnah", "Acharonim on Mishnah", "Tosafot Yom Tov"),
            frozenset({"Public Domain", "CC0"}),
        ),
    )
}


def fetch_json(url: str) -> Any:
    """Read one JSON file from the export; raises ``urllib.error.HTTPError`` if missing."""
    if not url.startswith("https://"):
        raise ValueError(f"refusing to fetch a non-https URL: {url}")
    with urllib.request.urlopen(url, timeout=180) as response:  # nosec B310 - scheme checked above
        return json.loads(response.read().decode("utf-8"))


def toc_leaves(nodes: Sequence[dict[str, Any]], path: Sequence[str]) -> list[dict[str, Any]]:
    """The books under a table-of-contents path, e.g. every ``Bartenura on Mishnah ...``."""
    for node in nodes:
        if node.get("category") == path[0]:
            children = node.get("contents", [])
            if len(path) == 1:
                return [leaf for child in children for leaf in _leaves(child)]
            return toc_leaves(children, path[1:])
    raise ValueError(f"table of contents has no {'/'.join(path)}")


def _leaves(node: dict[str, Any]) -> Iterator[dict[str, Any]]:
    if "contents" in node:
        for child in node["contents"]:
            yield from _leaves(child)
    else:
        yield node


def tractate_of(title: str) -> str | None:
    """The tractate a commentary title is on, named as the Mishnah text here names it.

    Returns ``None`` for a title that is not on one tractate, such as an introduction.
    """
    found = TITLE_TAIL.search(title)
    if found is None:
        return None
    return NAME_ALIASES.get(found["name"], found["name"])


def comments_of(part: object) -> list[str]:
    """One mishna's comments as a flat list of cleaned, non-empty strings.

    An empty placeholder (``false``, ``None``) is no comment; anything else that is not text or a
    list of it is refused, not guessed at.
    """
    if isinstance(part, str):
        cleaned = clean_markup(part)
        return [cleaned] if cleaned else []
    if isinstance(part, list):
        return [comment for item in part for comment in comments_of(item)]
    if part is None or part is False:
        return []
    raise ValueError(f"unexpected {type(part).__name__} in a commentary's text")


def body_of(text: Any) -> Any:
    """The chapters of a version's text. A tractate with an introduction is stored as a
    dictionary: the introduction under its own title, the chapters under the empty key."""
    return text.get("") if isinstance(text, dict) else text


def align(
    text: list[Any], mishnayot_per_chapter: Sequence[int], name: str
) -> list[list[list[str]]]:
    """Line a commentary up with a tractate: ``[chapter][mishna]`` is that mishna's comments.

    A chapter that has more mishnayot of commentary than the tractate has is left empty and
    reported: it is split against a different boundary, so position would be wrong.
    """
    chapters: list[list[list[str]]] = []
    for index, count in enumerate(mishnayot_per_chapter):
        chapter = text[index] if index < len(text) else []
        if not isinstance(chapter, list) or len(chapter) > count:
            print(f"  warning: {name} ch.{index + 1} does not line up -- skipping", file=sys.stderr)
            chapters.append([[] for _ in range(count)])
            continue
        mishnayot = [comments_of(mishnah) for mishnah in chapter]
        chapters.append(mishnayot + [[] for _ in range(count - len(mishnayot))])
    return chapters


def usable(text: object) -> int:
    """How many mishnayot have comments, or 0 if the text is not chapters of mishnayot."""
    text = body_of(text)
    if not isinstance(text, list) or not all(isinstance(chapter, list) for chapter in text):
        return 0
    try:
        return sum(1 for chapter in text for mishnah in chapter if comments_of(mishnah))
    except ValueError:
        return 0


def choose_version(base: str, spec: CommentarySpec) -> dict[str, Any] | None:
    """The allowed version with the most commented mishnayot, or ``None`` if none is usable."""
    best: tuple[int, dict[str, Any]] | None = None
    for name, *_ in fetch_json(base + "merged.json")["versions"]:
        try:
            version = fetch_json(base + urllib.parse.quote(f"{name}.json"))
        except urllib.error.HTTPError:
            continue
        score = usable(version["text"])
        if (
            version.get("license") in spec.allowed_licenses
            and score > 0
            and score > (best[0] if best else 0)
        ):
            best = (score, version)
    return best[1] if best else None


def mishnah_shape() -> dict[str, tuple[str, list[int]]]:
    """Each Mishnah tractate: name as the text names it -> (Hebrew name, mishnayot per chapter)."""
    with gzip.open(MISHNAH_PATH, "rt", encoding="utf-8") as handle:
        dataset = json.load(handle)
    shape: dict[str, tuple[str, list[int]]] = {}
    for tractate in dataset["tractates"]:
        counts: dict[int, int] = {}
        for section in tractate["sections"]:
            chapter, mishnah = section["ref"][:2]
            counts[chapter] = max(counts.get(chapter, 0), mishnah)
        shape[tractate["en"].removeprefix("Mishnah ")] = (
            tractate["he"],
            [counts.get(chapter, 0) for chapter in range(1, max(counts) + 1)],
        )
    return shape


def build_tractate(
    spec: CommentarySpec, leaf: dict[str, Any], shape: dict[str, tuple[str, list[int]]]
) -> dict[str, Any] | None:
    """One tractate's commentary, shaped for the archive, or ``None`` if it cannot be shown."""
    name = tractate_of(leaf["title"])
    if name is None or name not in shape:
        print(f"  {leaf['title']}: not on a tractate of the Mishnah, left out", file=sys.stderr)
        return None
    path = urllib.parse.quote("/".join([*leaf["categories"], leaf["title"]]))
    version = choose_version(f"{EXPORT}/json/{path}/Hebrew/", spec)
    if version is None:
        print(f"  {name}: no allowed version, left out", file=sys.stderr)
        return None
    he, counts = shape[name]
    chapters = align(body_of(version["text"]), counts, name)
    commented = sum(1 for chapter in chapters for mishnah in chapter if mishnah)
    print(f"  {name:<18} {commented:>4} mishnayot  {version['license']}", file=sys.stderr)
    return {
        "en": f"Mishnah {name}",
        "he": he,
        "license": version["license"],
        "chapters": chapters,
    }


def write_archive(target: Path, archive_id: str, tractates: Sequence[dict[str, Any]]) -> None:
    """Write ``header.json`` and a member per tractate, in the Mishnah's order."""
    header = {
        "id": archive_id,
        "tractates": [{"en": t["en"], "he": t["he"], "license": t["license"]} for t in tractates],
    }
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr(
            "header.json", json.dumps(header, ensure_ascii=False, separators=(",", ":"))
        )
        for tractate in tractates:
            member = json.dumps(tractate, ensure_ascii=False, separators=(",", ":"))
            archive.writestr(f"{tractate['en']}.json", member)


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Build a Mishnah commentary's archive under data/."
    )
    parser.add_argument("--commentary", choices=sorted(SPECS), action="append")
    chosen = parser.parse_args(argv).commentary or sorted(SPECS)
    shape = mishnah_shape()
    toc = fetch_json(f"{EXPORT}/table_of_contents.json")
    for commentary_id in chosen:
        spec = SPECS[commentary_id]
        leaves = toc_leaves(toc, spec.toc_path)
        print(f"Fetching {spec.id}: {len(leaves)} titles…", file=sys.stderr)
        built = {}
        for leaf in leaves:
            result = build_tractate(spec, leaf, shape)
            if result:
                built[result["en"]] = result
        order = [f"Mishnah {name}" for name in shape]
        tractates = [built[name] for name in order if name in built]
        if not tractates:
            raise SystemExit(f"{spec.id}: no tractate had an allowed version")
        target = DATA_DIR / f"{spec.id}.zip"
        write_archive(target, spec.id, tractates)
        size = target.stat().st_size / 1024 / 1024
        print(f"Wrote {target}: {len(tractates)} tractates, {size:.2f} MB", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
