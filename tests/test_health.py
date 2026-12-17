"""Tests for app/health.py and the health routes that report memory."""

import pytest
from fastapi.testclient import TestClient

import app.main as main
from app.main import app

client = TestClient(app)
TOKEN = "t" * 32
OPERATOR = {"Authorization": f"Bearer {TOKEN}"}


@pytest.fixture
def operator_token(monkeypatch):
    monkeypatch.setattr(main, "operator_token", TOKEN)


class TestMemoryReport:
    def test_memory_route_reports_rss_limits_loaded_data_and_cache_counters(self, operator_token):
        body = client.get("/api/health/memory", headers=OPERATOR).json()
        assert body["rssMb"] > 0
        assert body["softLimitMb"] < body["hardLimitMb"]
        assert "bavli" in body["loadedBooks"] or body["loadedBooks"] == []
        assert set(body["caches"]) == {
            "books",
            "archiveBooks",
            "commentaries",
            "mishnahCommentaries",
        }
        assert set(body["caches"]["books"]) == {
            "entries",
            "maxEntries",
            "hits",
            "misses",
            "evictions",
        }

    def test_health_route_carries_the_same_report_under_memory(self, operator_token):
        body = client.get("/api/health", headers=OPERATOR).json()
        assert body["status"] == "ok"
        assert body["memory"]["rssMb"] > 0
        assert "bavli" in body["memory"]["loadedBooks"]

    @pytest.mark.parametrize(
        ("configured", "headers"),
        [
            (None, {}),
            (None, OPERATOR),
            (TOKEN, {}),
            (TOKEN, {"Authorization": "Bearer " + "x" * 32}),
        ],
    )
    def test_anyone_but_the_operator_gets_no_memory_figures(self, monkeypatch, configured, headers):
        monkeypatch.setattr(main, "operator_token", configured)
        health = client.get("/api/health", headers=headers)
        memory = client.get("/api/health/memory", headers=headers)
        assert health.status_code == 200
        assert "memory" not in health.json()
        assert (memory.status_code, memory.json()) == (404, {"error": "Not Found", "code": None})

    def test_a_refused_load_answers_503_with_retry_after(self, monkeypatch):
        from app.memory_guard import MemoryPressureError

        def refuse(book_id):
            raise MemoryPressureError("full")

        monkeypatch.setattr(main.library, "corpus", refuse)
        response = client.get("/api/tractates")
        assert response.status_code == 503
        assert response.headers["retry-after"] == "30"
        assert response.json()["code"] == "memory"
