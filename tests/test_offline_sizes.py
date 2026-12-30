"""The sizes the settings show before anything is saved (scripts/build_offline_sizes.py)."""

from __future__ import annotations

import json

import pytest
from fastapi.testclient import TestClient

from app.main import app
from scripts import build_offline_sizes


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def sizes():
    return json.loads(build_offline_sizes.TARGET.read_text(encoding="utf-8"))


def test_the_committed_sizes_are_current():
    """They are shown as what saving takes, so they follow the data."""
    assert build_offline_sizes.TARGET.read_text(encoding="utf-8") == build_offline_sizes.render()


def test_each_part_names_tractates_the_settings_list(client, sizes):
    listed = {}
    for part in sizes["parts"].values():
        book = part["book"]
        if book not in listed:
            body = client.get("/api/tractates", params={"book": book}).json()
            tractates = [*body["tractates"], *body.get("printedDafim", [])]
            listed[book] = {tractate["he"] for tractate in tractates}
        assert set(part["tractates"]) <= listed[book]
        assert part["bytes"] == sum(part["tractates"].values()) > 0


def test_the_seders_hold_every_bavli_tractate_once(sizes):
    tractates = [he for _seder, names in sizes["seders"] for he in names]
    assert len(tractates) == len(set(tractates))
    assert set(sizes["parts"]["bavli-text"]["tractates"]) == set(tractates)
