"""Tests for static/privacy.html: it names every kind of data the app keeps in the browser."""

import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
PRIVACY_PAGE = ROOT / "static" / "privacy.html"

# The phrase on the privacy page that covers each kind of data.
SETTINGS = "הגדרות התצוגה"
STUDY = "הלימוד שלכם"
SAVED = "דפים וחיפושים ששמרתם"
AI = "מפתחות API"
DRIVE = "אישור הגישה של Google"
ACCOUNT = "כתובת הדוא״ל של החשבון"
DEVICE = "מזהה אקראי של המכשיר"
OTHER_DEVICES = "האחרונים שהגיעו ממכשירים אחרים"
MARKS = "סימונים טכניים"
OFFLINE = "עותק של קבצי האפליקציה"
RETURN = "אז קבענו"
SEARCH_BOOKS = "ספרים ששמרתם לחיפוש בלי אינטרנט"

# Every name the code stores data under in this browser (localStorage, sessionStorage, IndexedDB
# and the service worker's cache), with the phrase that covers it. A new name fails
# test_every_stored_name_is_covered until it is added here: the moment to check that the privacy
# page still says what stays on the device.
COVERED_BY = {
    "shas-radar:keep-ahead": SETTINGS,
    "shas-radar:keep-ahead-wifi": SETTINGS,
    "shas-radar:locale": SETTINGS,
    "shas-radar:book": SETTINGS,
    "shas-radar:search-lang": SETTINGS,
    "shas-radar:text-lang": SETTINGS,
    "shas-radar:show-numbers": SETTINGS,
    "shas-radar:mishnah-titles": SETTINGS,
    "shas-radar:reader-buttons": SETTINGS,
    "shas-radar:theme": SETTINGS,
    "shas-radar:text-size": SETTINGS,
    "shas-radar:reader-commentaries": SETTINGS,
    "shas-radar:mishnah-commentaries": SETTINGS,
    "shas-radar:reader-rashi": SETTINGS,
    "shas-radar:reader-view": SETTINGS,
    "shas-radar:printed-page": SETTINGS,
    "shas-radar:calendar-book": SETTINGS,
    "shas-radar:calendar-kind": SETTINGS,
    "shas-radar:reviews-cycle": SETTINGS,
    "shas-radar:bookmarks": STUDY,
    "shas-radar:places": STUDY,
    "shas-radar:notes": STUDY,
    "shas-radar:done": STUDY,
    "shas-radar:done-times": STUDY,
    "shas-radar:done-mishnayot": STUDY,
    "shas-radar:calendar-done": STUDY,
    "shas-radar:reader-position": STUDY,
    "shas-radar:resume": STUDY,
    "shas-radar:ai-config": AI,
    "shas-radar:ai-external-chat-favorite": AI,
    "shas-radar:drive-on": DRIVE,
    "shas-radar:drive-token": DRIVE,
    "shas-radar:drive-ledger": DRIVE,
    "shas-radar:drive-marks": DRIVE,
    "shas-radar:drive-deleted": DRIVE,
    "shas-radar:drive-account": ACCOUNT,
    "shas-radar:drive-device": DEVICE,
    "shas-radar:drive-recent-sig": DEVICE,
    "shas-radar:recent-remote": OTHER_DEVICES,
    "shas-radar:recent-hidden": OTHER_DEVICES,
    "shas-radar:tour-seen": MARKS,
    "shas-radar:guide-tried": MARKS,
    "shas-radar:guide-stopped": MARKS,
    "shas-radar:reminder-time": MARKS,
    "shas-radar:installed": MARKS,
    "shas-radar:install-offer": MARKS,
    "shas-radar:offline-offer": MARKS,
    "shas-radar:storage-persist-asked": MARKS,
    "shas-radar:locale-changed": MARKS,
    "shas-radar:recent-limit": MARKS,
    "shas-radar:dafyomi-months": OFFLINE,
    "shas-radar:mishnayomi-months": OFFLINE,
    "shas-radar:yerushalmiyomi-months": OFFLINE,
    "shas-radar:dafweekly-months": OFFLINE,
    "shas-radar:amudyomi-months": OFFLINE,
    "shas-radar:perekyomi-months": OFFLINE,
    "shas-radar:avot-months": OFFLINE,
    "shas-radar": SAVED,
    "shas-radar-shell-v4": OFFLINE,
    "shas-radar-search-v1": SEARCH_BOOKS,
    "shas-radar-offline-v1": OFFLINE,
    "kavanu-return": RETURN,
}

# A storage name written out as a string, and the keys drive-sync.js builds from its prefix. A name
# assembled any other way (`KEY.replace(...)`) is not seen; give such names their own literal.
STORED_NAME = re.compile(r"[\"'`]((?:shas-radar)(?:[:-][\w.-]+)?|kavanu-return)[\"'`]")
DRIVE_KEY = re.compile(r'prefix \+ ":([\w-]+)"')


def stored_names() -> set[str]:
    """Every storage name in the page's code (static/*.js and the React sources)."""
    sources = [*(ROOT / "static").glob("*.js"), *(ROOT / "frontend" / "src").rglob("*.ts*")]
    names: set[str] = set()
    for path in sources:
        code = path.read_text(encoding="utf-8")
        names |= set(STORED_NAME.findall(code))
        names |= {f"shas-radar:{suffix}" for suffix in DRIVE_KEY.findall(code)}
    return names


class TestPrivacyPage:
    def test_every_stored_name_is_covered(self):
        assert stored_names() - COVERED_BY.keys() == set()

    def test_lists_no_name_the_code_no_longer_uses(self):
        assert COVERED_BY.keys() - stored_names() == set()

    @pytest.mark.parametrize("phrase", sorted(set(COVERED_BY.values())))
    def test_names_each_kind_of_stored_data(self, phrase):
        assert phrase in PRIVACY_PAGE.read_text(encoding="utf-8")
