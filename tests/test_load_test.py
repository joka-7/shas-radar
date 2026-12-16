"""Tests for scripts/load_test.py: whether a run passes or fails."""

import pytest

from scripts.load_test import Result, Tally, report


def tally_of(statuses: list[int]) -> Tally:
    tally = Tally(rss_samples=[300.0])
    for status in statuses:
        tally.add(Result("search", status, 0.1))
    return tally


class TestReport:
    @pytest.mark.parametrize(
        ("statuses", "expected"),
        [
            pytest.param([200] * 100, 0, id="all ok passes"),
            pytest.param([200] * 99 + [503], 0, id="1% refused passes"),
            pytest.param([200] * 98 + [503] * 2, 1, id="2% refused fails"),
            pytest.param([200] * 60 + [503] * 40, 1, id="40% refused fails"),
            pytest.param([200] * 99 + [500], 1, id="any other 5xx fails"),
            pytest.param([200] * 99 + [0], 1, id="a dropped request fails"),
        ],
    )
    def test_exit_code_reflects_refusals_and_errors(self, statuses, expected, capsys):
        assert report(tally_of(statuses), max_rss_mb=480) == expected

    def test_peak_memory_over_the_limit_fails(self, capsys):
        tally = tally_of([200] * 10)
        tally.rss_samples.append(481.0)

        assert report(tally, max_rss_mb=480) == 1
