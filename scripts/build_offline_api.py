"""Write the answers the Android app gives for the book and tractate lists with no server.

``mobile/offline-api/`` holds what ``/api/books`` and ``/api/tractates`` answer for the books the
app carries, under the books and commentaries ``render.yaml`` enables.
``tests/test_device_search.py`` fails when the files differ from what the server answers.

    python -m scripts.build_offline_api [--check]
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "mobile" / "offline-api"
DEVICE_BOOKS = ("bavli", "mishnah", "yerushalmi", "tosefta")


def use_deployed_books() -> None:
    """Set the environment variables that choose what is served, as render.yaml sets them."""
    config = (ROOT / "render.yaml").read_text(encoding="utf-8")
    for name in ("ENABLED_BOOKS", "ENABLED_COMMENTARIES"):
        found = re.search(rf"- key: {name}\n\s+value: (\S+)", config)
        if found is None:
            raise ValueError(f"render.yaml sets no {name}")
        os.environ[name] = found[1]


def answers() -> dict[str, str]:
    """Each file's name and exact text."""
    use_deployed_books()
    from app.main import books_endpoint, tractates_endpoint  # reads the environment on import

    books = books_endpoint()
    for book in books["books"]:
        book["loaded"] = False  # nothing is loaded on a server that isn't there
    files = {"books": books} | {
        f"tractates-{book}": tractates_endpoint(book) for book in DEVICE_BOOKS
    }
    return {
        f"{name}.json": json.dumps(body, ensure_ascii=False) + "\n" for name, body in files.items()
    }


def main() -> int:
    check = "--check" in sys.argv[1:]
    stale = []
    TARGET.mkdir(parents=True, exist_ok=True)
    for name, text in answers().items():
        path = TARGET / name
        if not path.is_file() or path.read_text(encoding="utf-8") != text:
            stale.append(name)
            if not check:
                path.write_text(text, encoding="utf-8")
    if check and stale:
        print(f"stale, run python -m scripts.build_offline_api: {', '.join(stale)}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
