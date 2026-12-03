"""Tests for app/health.py and the health routes that report memory."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


class TestMemoryReport:
    def test_memory_route_reports_rss_limits_loaded_data_and_cache_counters(self):
        body = client.get("/api/health/memory").json()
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

    def test_health_route_carries_the_same_report_under_memory(self):
        body = client.get("/api/health").json()
        assert body["status"] == "ok"
        assert body["memory"]["rssMb"] > 0
        assert "bavli" in body["memory"]["loadedBooks"]

    def test_a_refused_load_answers_503_with_retry_after(self, monkeypatch):
        import app.main as main
        from app.memory_guard import MemoryPressureError

        def refuse(book_id):
            raise MemoryPressureError("full")

        monkeypatch.setattr(main.library, "corpus", refuse)
        response = client.get("/api/tractates")
        assert response.status_code == 503
        assert response.headers["retry-after"] == "30"
        assert response.json()["code"] == "memory"
