"""The English translation of the Gemara, read a tractate at a time.

``scripts/build_gemara_english.py`` writes ``data/gemara-en.zip``: a member per page, its English
lined up with the Hebrew page's segments. Only the page asked for is read, and it is not kept, so
the translation holds no memory between requests: the server is run close to its memory limit
(``app/memory_guard.py``).
"""

from __future__ import annotations

import json
import zipfile
from dataclasses import dataclass
from pathlib import Path

from .books import DATA_DIR

DEFAULT_PATH = DATA_DIR / "gemara-en.zip"


@dataclass(frozen=True)
class TranslatedDaf:
    """One page's English, a string for each Hebrew segment, empty where there is none."""

    license: str
    segments: tuple[str, ...]


class GemaraTranslation:
    """The tractates that have an English translation, and a page-at-a-time reader of it."""

    def __init__(self, path: Path = DEFAULT_PATH):
        """Open the archive's header, if there is an archive.

        Args:
            path: The archive; with no file there nothing is translated.

        Raises:
            ValueError: If the archive's header is not readable.
        """
        self._path = path
        self._licenses: dict[str, str] = {}
        if path.is_file():
            try:
                with zipfile.ZipFile(path) as archive:
                    header = json.loads(archive.read("header.json"))
                self._licenses = {entry["en"]: entry["license"] for entry in header["tractates"]}
            except (OSError, zipfile.BadZipFile, KeyError, TypeError, ValueError) as exc:
                raise ValueError(f"{path.name}: {exc!r}") from exc

    def tractates(self) -> frozenset[str]:
        """The English names of the tractates that have a translation."""
        return frozenset(self._licenses)

    def page(self, tractate_en: str, daf: int, amud: int) -> TranslatedDaf | None:
        """The English of one page, or ``None`` if there is none.

        Args:
            tractate_en: The tractate's English name.
            daf: The page number.
            amud: ``0`` for side a, ``1`` for side b.
        """
        license_name = self._licenses.get(tractate_en)
        if license_name is None:
            return None
        with zipfile.ZipFile(self._path) as archive:
            try:
                member = archive.read(f"{tractate_en}/{daf}.{amud}.json")
            except KeyError:
                return None  # the tractate has no such page
        return TranslatedDaf(license_name, tuple(json.loads(member)["segments"]))
