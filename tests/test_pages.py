"""Tests for the addresses of the reader's pages (app/main.py serves the app at them)."""

from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient

from app import page_meta
from app.main import STATIC_DIR, app

client = TestClient(app)
TRACTATE = quote("סנהדרין", safe="")
MISHNAH_TRACTATE = quote("משנה סנהדרין", safe="")


class TestAppPages:
    @pytest.mark.parametrize(
        "path",
        [
            f"/daf/{TRACTATE}/34/a",
            f"/daf/{TRACTATE}/34/b-36",
            f"/mishnah/{MISHNAH_TRACTATE}/3",
            f"/mishnah/{MISHNAH_TRACTATE}/3/2",
            f"/mishnah/{MISHNAH_TRACTATE}/3/2-4:1",
            "/dafyomi",
        ],
    )
    def test_an_address_the_page_can_read_gets_the_app(self, path):
        response = client.get(path)

        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/html")
        assert '<link rel="canonical"' in response.text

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
            f"/daf/{quote('אין כזאת')}/2/a",
            f"/mishnah/{quote('משנה אין כזאת')}/1",
            f"/mishnah/{TRACTATE}/1",
        ],
    )
    def test_any_other_address_is_a_real_404(self, path):
        assert client.get(path).status_code == 404

    @pytest.mark.parametrize(
        ("path", "canonical", "title"),
        [
            (
                f"/daf/{TRACTATE}/31/b-36",
                f"/daf/{TRACTATE}/31/b",
                "סנהדרין דף ל״א עמוד ב׳ | ש״ס רדאר",
            ),
            (
                f"/mishnah/{MISHNAH_TRACTATE}/3/2",
                f"/mishnah/{MISHNAH_TRACTATE}/3",
                "משנה סנהדרין פרק 3 | ש״ס רדאר",
            ),
            ("/dafyomi", "/dafyomi", "ש״ס רדאר — חיפוש ולימוד"),
        ],
    )
    def test_an_address_arrives_naming_itself(self, path, canonical, title):
        page = client.get(path).text

        assert f'id="canonical" href="https://shas-radar.vercel.app{canonical}">' in page
        assert f'<title id="doc-title">{title}</title>' in page

    def test_an_address_answers_a_head_request(self):
        assert client.head(f"/daf/{TRACTATE}/2/a").status_code == 200

    def test_the_words_are_the_ones_the_page_writes_itself(self):
        words = (STATIC_DIR / "i18n.js").read_text(encoding="utf-8")
        for key, template in [
            ("meta.dafTitle", page_meta.DAF_TITLE),
            ("meta.dafDescription", page_meta.DAF_DESCRIPTION),
            ("meta.mishnahTitle", page_meta.MISHNAH_TITLE),
            ("meta.mishnahDescription", page_meta.MISHNAH_DESCRIPTION),
        ]:
            assert f'"{key}": "{template}"' in words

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
