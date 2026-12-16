"""Tests for scripts/build_sitemap.py: the sitemap shipped with the page."""

import re
from pathlib import Path
from xml.etree import ElementTree

import pytest

from scripts import build_sitemap as build

STATIC = Path(build.STATIC_DIR)


class TestPages:
    @pytest.mark.parametrize(
        ("first", "last", "expected"),
        [
            ({"daf": 2, "amud": "a"}, {"daf": 2, "amud": "a"}, [(2, "a")]),
            ({"daf": 2, "amud": "a"}, {"daf": 3, "amud": "a"}, [(2, "a"), (2, "b"), (3, "a")]),
            ({"daf": 2, "amud": "b"}, {"daf": 3, "amud": "b"}, [(2, "b"), (3, "a"), (3, "b")]),
        ],
    )
    def test_lists_every_side_from_first_to_last(self, first, last, expected):
        assert list(build.pages(first, last)) == expected


class TestPageUrls:
    def test_names_each_page_by_its_encoded_tractate(self):
        page_range = {"first": {"daf": 2, "amud": "a"}, "last": {"daf": 2, "amud": "b"}}
        tractates = [{"he": "ברכות", "pageRange": page_range}]

        assert build.page_urls(tractates) == [
            f"{build.SITE_URL}/daf/%D7%91%D7%A8%D7%9B%D7%95%D7%AA/2/a",
            f"{build.SITE_URL}/daf/%D7%91%D7%A8%D7%9B%D7%95%D7%AA/2/b",
        ]

    def test_refuses_a_tractate_with_no_page_range(self):
        with pytest.raises(ValueError, match="no page range"):
            build.page_urls([{"he": "ברכות", "pageRange": None}])


class TestRender:
    def test_writes_a_sitemap_document_with_one_entry_per_address(self):
        document = build.render(["https://x/a&b", "https://x/c"])

        root = ElementTree.fromstring(document)
        locs = [loc.text for loc in root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        assert locs == ["https://x/a&b", "https://x/c"]


class TestShippedFiles:
    def test_the_sitemap_lists_the_home_page_the_calendar_and_every_bavli_page(self):
        root = ElementTree.parse(STATIC / "sitemap.xml").getroot()
        locs = [loc.text for loc in root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]

        assert locs[:2] == [f"{build.SITE_URL}/", f"{build.SITE_URL}/dafyomi"]
        assert len(locs) == len(set(locs))
        assert all(re.fullmatch(rf"{build.SITE_URL}/daf/[^/]+/\d+/[ab]", loc) for loc in locs[2:])
        assert len(locs) > 5000

    def test_robots_points_at_the_sitemap_and_leaves_the_api_crawlable(self):
        robots = (STATIC / "robots.txt").read_text(encoding="utf-8")

        assert f"Sitemap: {build.SITE_URL}/sitemap.xml" in robots
        assert "Disallow" not in robots

    def test_the_page_names_the_same_site_address(self):
        config = (STATIC / "config.js").read_text(encoding="utf-8")

        assert f'window.SITE_BASE = "{build.SITE_URL}"' in config
