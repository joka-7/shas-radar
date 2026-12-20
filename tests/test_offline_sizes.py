"""The sizes the settings show before a tractate is saved (scripts/build_offline_sizes.py)."""

from __future__ import annotations

import json

import pytest
from fastapi.testclient import TestClient

from app.main import app
from scripts import build_offline_sizes


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


def test_the_committed_sizes_are_current():
    """They are shown as what saving takes, so they follow the data."""
    assert build_offline_sizes.TARGET.read_text(encoding="utf-8") == build_offline_sizes.render()


@pytest.mark.parametrize("book", ["bavli", "mishnah", "yerushalmi", "tosefta"])
def test_every_tractate_the_settings_list_has_a_size(client, book):
    sizes = json.loads(build_offline_sizes.TARGET.read_text(encoding="utf-8"))["books"][book]
    listed = client.get("/api/tractates", params={"book": book}).json()["tractates"]
    assert {tractate["he"] for tractate in listed} <= set(sizes)
    for default, everything in sizes.values():
        assert 0 < default <= everything
