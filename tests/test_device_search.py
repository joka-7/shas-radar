"""The Android app's search (mobile/src/device-search.js) answers as the server does."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from app.corpus import load_corpus
from app.search import Query, search

ROOT = Path(__file__).resolve().parent.parent
RUNNER = ROOT / "mobile" / "tests" / "run-device-search.mjs"

# Words, endings that take prefixes, phrases, niqqud, several terms, filters and paging.
CASES: list[tuple[str, dict[str, object]]] = [
    ("שבת", {}),
    ("אביי", {"limit": 200, "offset": 150}),
    ("אמר רבא", {"before": 12, "after": 1}),
    ("שַׁבָּת", {}),
    ("אָמַר רַבִּי", {"limit": 10}),
    ("מים, אור; תפלה", {"limit": 5}),
    ("לא", {"tractate": "ברכות", "offset": 400}),
    ("הלכה", {"tractate": "סדר זרעים"}),
    ("אין כזו מילה בכלל", {}),
]


@pytest.mark.skipif(shutil.which("node") is None, reason="needs Node")
@pytest.mark.parametrize(
    "data_file", ["shas.json.gz", "mishnah.json.gz", "yerushalmi.json.gz", "tosefta.json.gz"]
)
def test_device_search_matches_the_server(data_file: str) -> None:
    corpus = load_corpus(ROOT / "data" / data_file)
    expected = []
    for raw, options in CASES:
        options = dict(options)
        if "tractate" in options:
            options["tractate_filter"] = options.pop("tractate")
        queries = [Query.parse(part) for part in raw.replace(";", ",").split(",")]
        expected.append(search(corpus, queries, **options))  # type: ignore[arg-type]

    run = subprocess.run(
        [
            "node",
            str(RUNNER),
            str(ROOT / "data" / data_file),
            json.dumps(CASES, ensure_ascii=False),
        ],
        capture_output=True,
        text=True,
        check=True,
        timeout=120,
    )

    for (raw, _), want, got in zip(CASES, expected, json.loads(run.stdout), strict=True):
        assert got == want, raw


def test_offline_book_lists_match_the_server() -> None:
    run = subprocess.run(
        [sys.executable, "-m", "scripts.build_offline_api", "--check"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=120,
    )

    assert run.returncode == 0, run.stdout + run.stderr
