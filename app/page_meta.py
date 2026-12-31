"""The head of the app's page for one reader address, as a search engine first reads it.

``static/index.html`` is one file for every address. These write an address's own canonical link,
title and description into it, in the words ``static/app.js`` puts there once the page has loaded
(``static/i18n.js``, Hebrew), so the two never disagree.
"""

from __future__ import annotations

import html
import re
from collections.abc import Callable
from dataclasses import dataclass
from urllib.parse import quote

from .hebrew import he_number

SITE_URL = "https://shas-radar.vercel.app"
DAF_TITLE = "{tractate} דף {daf} עמוד {amud}׳ | ש״ס רדאר"
DAF_DESCRIPTION = "{tractate} דף {daf} עמוד {amud}: קריאת הדף עם רש״י ותוספות, וחיפוש בכל הש״ס."
MISHNAH_TITLE = "משנה {tractate} פרק {chapter} | ש״ס רדאר"
MISHNAH_DESCRIPTION = "משנה {tractate} פרק {chapter}: קריאה עם הפרשנים, וחיפוש בכל הש״ס."
AMUD_NAMES = {"a": "א", "b": "ב"}
# The books read by chapter, by the words their tractates' names begin with.
CHAPTER_BOOKS = {"תלמוד ירושלמי ": "yerushalmi", "תוספתא ": "tosefta", "משנה ": "mishnah"}

_ADDRESS_TAGS = (
    r'(<link rel="canonical" id="canonical" href=")',
    r'(<meta property="og:url" id="og-url" content=")',
)
_TITLE_TAGS = (r'(<title id="doc-title">)', r'(<meta property="og:title" id="og-title" content=")')
_DESCRIPTION_TAGS = (
    r'(<meta name="description" id="meta-description" content=")',
    r'(<meta property="og:description" id="og-description" content=")',
)


@dataclass(frozen=True)
class PageMeta:
    """What one address says about itself; no title or description means the home page's."""

    path: str
    title: str | None = None
    description: str | None = None


def _segment(name: str) -> str:
    """One path segment, escaped as the page's ``encodeURIComponent`` escapes it."""
    return quote(name, safe="!*'()")


def daf_meta(tractate: str, daf: int, amud: str) -> PageMeta:
    """The head of one Gemara page; a range of pages is named by its first."""
    words = {"tractate": tractate, "daf": he_number(daf), "amud": AMUD_NAMES[amud]}
    return PageMeta(
        path=f"/daf/{_segment(tractate)}/{daf}/{amud}",
        title=DAF_TITLE.format(**words),
        description=DAF_DESCRIPTION.format(**words),
    )


def mishnah_meta(tractate: str, chapter: int) -> PageMeta:
    """The head of one chapter; a single mishnah of it is named by the chapter."""
    prefix = next((prefix for prefix in CHAPTER_BOOKS if tractate.startswith(prefix)), "")
    words = {"tractate": tractate.removeprefix(prefix), "chapter": chapter}
    return PageMeta(
        path=f"/mishnah/{_segment(tractate)}/{chapter}",
        title=MISHNAH_TITLE.format(**words),
        description=MISHNAH_DESCRIPTION.format(**words),
    )


def _followed_by(value: str) -> Callable[[re.Match[str]], str]:
    """A replacement that keeps the tag's opening and puts ``value`` after it."""
    return lambda match: match[1] + value


def render_page(page: str, meta: PageMeta) -> str:
    """``page`` with ``meta`` written into its head.

    Raises:
        ValueError: if a tag to write into is not in ``page`` exactly once.
    """
    values = [
        (_ADDRESS_TAGS, SITE_URL + meta.path),
        (_TITLE_TAGS, meta.title),
        (_DESCRIPTION_TAGS, meta.description),
    ]
    for tags, value in values:
        if value is None:
            continue
        written = html.escape(value)
        for tag in tags:
            page, found = re.subn(tag + r'[^"<]*', _followed_by(written), page)
            if found != 1:
                raise ValueError(f"index.html has {found} of {tag}")
    return page
