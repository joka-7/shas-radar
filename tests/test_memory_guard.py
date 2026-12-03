"""Tests for app/memory_guard.py: the RSS watchdog that evicts before a load."""

import threading
import time

import pytest

from app.memory_guard import (
    MemoryConfig,
    MemoryConfigError,
    MemoryGuard,
    MemoryPressureError,
    read_int_env,
    read_rss_mb,
    release_memory,
)


class FakeProcess:
    """A process whose RSS is the sum of the data it holds: evicting an item frees its size."""

    def __init__(self, base_mb: float, items: dict[str, float]):
        self.base_mb = base_mb
        self.items = dict(items)  # name -> MB, oldest first
        self.releases = 0
        self.dropped: list[str] = []

    def rss(self) -> float:
        return self.base_mb + sum(self.items.values())

    def evict_oldest(self) -> bool:
        if not self.items:
            return False
        name = next(iter(self.items))
        del self.items[name]
        self.dropped.append(name)
        return True

    def release(self) -> None:
        self.releases += 1


def guard_for(process: FakeProcess, soft: int = 400, hard: int = 480) -> MemoryGuard:
    guard = MemoryGuard(MemoryConfig(soft, hard), process.rss, process.release)
    guard.register_evictor(process.evict_oldest)
    return guard


class TestReadIntEnv:
    @pytest.mark.parametrize(
        ("environ", "expected"),
        [({}, 7), ({"X": ""}, 7), ({"X": " 12 "}, 12)],
    )
    def test_reads_the_value_or_the_default(self, environ, expected):
        assert read_int_env(environ, "X", 7) == expected

    @pytest.mark.parametrize(("raw", "message"), [("many", "integer"), ("0", "at least 1")])
    def test_rejects_a_value_that_is_not_a_usable_number(self, raw, message):
        with pytest.raises(MemoryConfigError, match=message):
            read_int_env({"X": raw}, "X", 7)


class TestMemoryConfig:
    def test_defaults_suit_a_512mb_container(self):
        config = MemoryConfig.from_environ({})
        assert (config.soft_limit_mb, config.hard_limit_mb, config.wait_seconds) == (420, 480, 5)

    def test_reads_both_limits_from_the_environment(self):
        config = MemoryConfig.from_environ(
            {"MEMORY_SOFT_LIMIT_MB": "300", "MEMORY_HARD_LIMIT_MB": "350"}
        )
        assert (config.soft_limit_mb, config.hard_limit_mb) == (300, 350)

    def test_rejects_a_soft_limit_not_below_the_hard_one(self):
        with pytest.raises(MemoryConfigError, match="below"):
            MemoryConfig(soft_limit_mb=480, hard_limit_mb=480)


class TestEnsureHeadroom:
    def test_does_nothing_while_the_load_fits_under_the_soft_limit(self):
        process = FakeProcess(100, {"a": 100, "b": 100})
        guard_for(process).ensure_headroom(100)  # 300 + 100 <= 400
        assert process.dropped == []
        assert process.releases == 0

    def test_over_the_soft_limit_it_drops_the_oldest_first_until_the_load_fits(self):
        process = FakeProcess(50, {"a": 120, "b": 120, "c": 120})  # 410 resident
        guard_for(process, soft=400).ensure_headroom(150)  # needs <= 250
        assert process.dropped == ["a", "b"]
        assert process.rss() == 170

    def test_frees_what_the_allocator_holds_before_dropping_anything(self):
        process = FakeProcess(50, {"a": 100})
        original_release = process.release

        def release_and_shrink() -> None:
            original_release()
            process.base_mb = 10  # what malloc_trim gave back

        guard = MemoryGuard(MemoryConfig(400, 480), process.rss, release_and_shrink)
        guard.register_evictor(process.evict_oldest)
        process.items["big"] = 250  # 400 resident; a 20MB load passes the soft limit
        guard.ensure_headroom(20)
        assert process.dropped == []

    def test_with_nothing_left_to_drop_a_load_under_the_hard_limit_goes_ahead(self):
        process = FakeProcess(380, {})
        guard_for(process).ensure_headroom(50)  # 430: over soft, under hard
        assert process.dropped == []

    def test_refuses_a_load_that_would_pass_the_hard_limit_after_dropping_everything(self):
        process = FakeProcess(440, {"a": 10})
        guard = guard_for(process)
        with pytest.raises(MemoryPressureError, match="480MB"):
            guard.ensure_headroom(60)
        assert process.dropped == ["a"]
        assert guard.snapshot()["refusedLoads"] == 1

    def test_evictors_run_in_registration_order(self):
        order: list[str] = []
        resident = [500.0]
        guard = MemoryGuard(MemoryConfig(400, 600), lambda: resident[0], lambda: None)

        def cheap() -> bool:
            order.append("cheap")
            resident[0] -= 50
            return len(order) <= 1

        def costly() -> bool:
            order.append("costly")
            resident[0] -= 200
            return True

        guard.register_evictor(cheap)
        guard.register_evictor(costly)
        guard.ensure_headroom(10)
        assert order == ["cheap", "cheap", "costly"]

    def test_counts_forced_evictions_for_the_health_report(self):
        process = FakeProcess(50, {"a": 200, "b": 200})
        guard = guard_for(process)
        guard.ensure_headroom(100)
        assert guard.snapshot()["forcedEvictions"] == 1


class TestLoading:
    def test_makes_room_before_the_body_and_skips_the_body_when_refused(self):
        process = FakeProcess(470, {})
        guard = MemoryGuard(MemoryConfig(400, 480, wait_seconds=0), process.rss, process.release)
        ran = []
        with pytest.raises(MemoryPressureError), guard.loading(50):
            ran.append(True)
        assert ran == []

    def test_loads_in_flight_count_against_the_room_of_the_next(self):
        guard = MemoryGuard(MemoryConfig(400, 480, wait_seconds=0), lambda: 250.0, lambda: None)
        with (
            guard.loading(100),
            guard.loading(100),  # 250 + 200 fits under 480
            pytest.raises(MemoryPressureError),
            guard.loading(100),  # 250 + 300 does not
        ):
            pass
        with guard.loading(100):  # both finished: their reservations are released
            pass

    def test_a_load_that_does_not_fit_waits_for_memory_to_be_released_then_goes_ahead(self):
        resident = [470.0]
        guard = MemoryGuard(
            MemoryConfig(400, 480, wait_seconds=5), lambda: resident[0], lambda: None
        )
        threading.Timer(0.4, lambda: resident.__setitem__(0, 200.0)).start()
        started = time.monotonic()
        with guard.loading(50):
            waited = time.monotonic() - started
        assert 0.3 < waited < 4
        assert guard.snapshot()["refusedLoads"] == 0

    def test_a_reservation_is_released_even_when_the_body_fails(self):
        guard = MemoryGuard(MemoryConfig(400, 480, wait_seconds=0), lambda: 300.0, lambda: None)
        with pytest.raises(RuntimeError), guard.loading(150):
            raise RuntimeError("read failed")
        with guard.loading(150):  # 300 + 150 fits only if the failed load gave its 150 back
            pass

    def test_simultaneous_loads_never_run_more_than_the_room_allows(self):
        guard = MemoryGuard(MemoryConfig(400, 480, wait_seconds=10), lambda: 100.0, lambda: None)
        inside = 0
        peak = 0
        lock = threading.Lock()

        def load() -> None:
            nonlocal inside, peak
            with guard.loading(100):  # 100 resident + 100 each: at most 3 fit under 400
                with lock:
                    inside += 1
                    peak = max(peak, inside)
                time.sleep(0.05)
                with lock:
                    inside -= 1

        threads = [threading.Thread(target=load) for _ in range(8)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        assert 1 <= peak <= 3


class TestSnapshot:
    def test_reports_rss_limits_and_counters(self):
        guard = MemoryGuard(MemoryConfig(300, 350), lambda: 123.456, lambda: None)
        assert guard.snapshot() == {
            "rssMb": 123.5,
            "softLimitMb": 300,
            "hardLimitMb": 350,
            "waitSeconds": 5,
            "forcedEvictions": 0,
            "refusedLoads": 0,
        }


class TestReadRssMb:
    def test_reads_a_plausible_resident_size_for_this_process(self):
        assert 5 < read_rss_mb() < 4096


class TestReleaseMemory:
    def test_runs_without_error_whether_or_not_malloc_trim_exists(self):
        release_memory()
