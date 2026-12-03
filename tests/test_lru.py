"""Tests for app/lru.py: the bounded LRU cache."""

import threading

import pytest

from app.lru import BoundedLRU, CacheStats, combine_stats


class TestBoundedLRU:
    def test_rejects_a_bound_below_one(self):
        with pytest.raises(ValueError, match="at least 1"):
            BoundedLRU[str, int](0)

    def test_put_beyond_the_bound_drops_the_least_recently_used(self):
        cache = BoundedLRU[str, int](3)
        for key in "abc":
            cache.put(key, ord(key))
        cache.put("d", 100)
        assert cache.keys() == ["b", "c", "d"]

    def test_the_least_recently_used_goes_first_after_a_read(self):
        cache = BoundedLRU[str, int](2)
        cache.put("a", 1)
        cache.put("b", 2)
        cache.get("a")
        cache.put("c", 3)
        assert cache.keys() == ["a", "c"]

    def test_put_of_an_existing_key_keeps_the_first_value(self):
        cache = BoundedLRU[str, list[int]](2)
        first = cache.put("a", [1])
        second = cache.put("a", [2])
        assert second is first

    def test_pinned_keys_survive_however_old_they_are(self):
        cache = BoundedLRU[str, int](2, pinned=["a"])
        for key in "abcd":
            cache.put(key, 0)
        assert "a" in cache
        assert len(cache) == 2

    def test_a_bound_below_the_pinned_count_is_exceeded_rather_than_a_pin_dropped(self):
        cache = BoundedLRU[str, int](1, pinned=["a", "b"])
        cache.put("a", 1)
        cache.put("b", 2)
        assert sorted(cache.keys()) == ["a", "b"]
        assert cache.evict_oldest() is None

    def test_evict_oldest_returns_the_key_dropped_or_none_when_empty(self):
        cache = BoundedLRU[str, int](3)
        assert cache.evict_oldest() is None
        cache.put("a", 1)
        cache.put("b", 2)
        assert cache.evict_oldest() == "a"
        assert cache.keys() == ["b"]

    def test_stats_count_hits_misses_and_evictions_and_peek_counts_nothing(self):
        cache = BoundedLRU[str, int](1)
        cache.get("a")  # miss
        cache.put("a", 1)
        cache.get("a")  # hit
        cache.peek("a")
        cache.put("b", 2)  # evicts "a"
        assert cache.stats() == CacheStats(entries=1, max_entries=1, hits=1, misses=1, evictions=1)

    def test_concurrent_readers_and_writers_never_break_the_bound_or_the_values(self):
        cache = BoundedLRU[int, int](8)
        errors: list[BaseException] = []
        barrier = threading.Barrier(8)

        def work(seed: int) -> None:
            try:
                barrier.wait()
                for i in range(2000):
                    key = (seed + i) % 20
                    value = cache.get(key)
                    if value is None:
                        value = cache.put(key, key * 10)
                    assert value == key * 10
            except BaseException as err:
                errors.append(err)

        threads = [threading.Thread(target=work, args=(n,)) for n in range(8)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        assert errors == []
        assert len(cache) <= 8


class TestCombineStats:
    def test_sums_every_counter(self):
        total = combine_stats([CacheStats(1, 4, 2, 3, 4), CacheStats(2, 4, 5, 6, 7)])
        assert total == CacheStats(3, 8, 7, 9, 11)

    def test_of_nothing_is_all_zero(self):
        assert combine_stats([]) == CacheStats(0, 0, 0, 0, 0)
