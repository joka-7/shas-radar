"""Tests for the addresses of the reader's pages (app/main.py serves the app at them)."""

from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
TRACTATE = quote("סנהדרין", safe="")


class TestAppPages:
    @pytest.mark.parametrize(
        "path",
        [
            f"/daf/{TRACTATE}/34/a",
            f"/daf/{TRACTATE}/34/b-36",
            f"/mishnah/{TRACTATE}/3",
            f"/mishnah/{TRACTATE}/3/2",
            f"/mishnah/{TRACTATE}/3/2-4:1",
            "/dafyomi",
        ],
    )
    def test_an_address_the_page_can_read_gets_the_app(self, path):
        response = client.get(path)

        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/html")
        # One file serves every address, so a canonical written into it would name the home page
        # for all of them; static/app.js adds the page's own.
        assert 'rel="canonical"' not in response.text

    @pytest.mark.parametrize(
        "path",
        [
            f"/daf/{TRACTATE}/34/c",
            f"/daf/{TRACTATE}/34",
            f"/daf/{TRACTATE}/x/a",
            f"/daf/{TRACTATE}/0/a",
            f"/mishnah/{TRACTATE}/0",
            f"/mishnah/{TRACTATE}/3/x",
            "/daf",
            "/nothing-here",
        ],
    )
    def test_any_other_address_is_a_real_404(self, path):
        assert client.get(path).status_code == 404

    def test_the_api_still_answers_json(self):
        response = client.get("/api/health")

        assert response.headers["content-type"].startswith("application/json")


class TestSearchEngineFiles:
    @pytest.mark.parametrize(
        ("path", "type_prefix"),
        [("/robots.txt", "text/plain"), ("/sitemap.xml", ("application/xml", "text/xml"))],
    )
    def test_are_served_from_the_site_root(self, path, type_prefix):
        response = client.get(path)

        assert response.status_code == 200
        assert response.headers["content-type"].startswith(type_prefix)
