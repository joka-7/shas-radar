"""Tests for app/archive_corpus.py: a book indexed one tractate at a time from a zip."""

import threading

import pytest

from app.archive_corpus import ArchiveCorpus, TractateScopeRequiredError
from app.memory_guard import MemoryConfig, MemoryGuard, MemoryPressureError
from scripts.build_dataset import write_archive


def tractate(name: str, he: str, text: str) -> dict:
    return {
        "he": he,
        "en": name,
        "sefariaTitle": name,
        "seder": "Seder Moed",
        "sederHe": "סדר מועד",
        "sections": [{"ref": [2, 0, 1, 1], "segments": [text]}],
    }


DATASET = {
    "book": "rashi",
    "citationScheme": "daf-comment",
    "source": "https://example.test",
    "textSource": "test",
    "license": "Public Domain",
    "tractateCount": 3,
    "wordCount": 9,
    "tractates": [
        tractate("Rashi on A", "רש״י על א", "שלום עולם"),
        tractate("Rashi on B", "רש״י על ב", "תורה אור"),
        {**tractate("Rashi on C", "רש״י על ג", "דין אמת"), "license": "CC-BY-SA"},
    ],
}


@pytest.fixture
def archive_path(tmp_path):
    path = tmp_path / "book.zip"
    write_archive(path, DATASET)
    return path


class TestArchiveCorpus:
    def test_lists_the_tractates_from_the_header_without_reading_any(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=2)
        assert [(e.he, e.en, e.seder_en) for e in corpus.entries] == [
            ("רש״י על א", "Rashi on A", "Seder Moed"),
            ("רש״י על ב", "Rashi on B", "Seder Moed"),
            ("רש״י על ג", "Rashi on C", "Seder Moed"),
        ]
        assert corpus.loaded_tractates() == []
        assert (corpus.book, corpus.license, len(corpus)) == ("rashi", "Public Domain", 9)

    def test_tractate_lookups_index_it_and_return_none_for_an_unknown_name(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=2)
        by_en = corpus.tractate_by_en("Rashi on A")
        assert by_en is not None
        assert len(by_en) == 2  # "שלום עולם": indexed, two words
        assert corpus.tractate_by_name("רש״י על א") is by_en
        assert corpus.tractate_by_en("Rashi on Z") is None
        assert corpus.tractate_by_name("אין") is None

    def test_a_tractate_under_its_own_license_carries_it_and_the_rest_the_books(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=3)
        assert corpus.tractate_by_en("Rashi on A").license == "Public Domain"
        assert corpus.tractate_by_en("Rashi on C").license == "CC-BY-SA"

    def test_keeps_only_the_last_few_tractates_and_counts_hits_and_evictions(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=2)
        first = corpus.tractate_by_en("Rashi on A")
        corpus.tractate_by_en("Rashi on B")
        assert corpus.tractate_by_en("Rashi on A") is first  # a hit; "B" is now the oldest
        corpus.tractate_by_en("Rashi on C")  # evicts "B"
        assert corpus.loaded_tractates() == ["Rashi on A", "Rashi on C"]
        stats = corpus.cache_stats()
        assert (stats.hits, stats.misses, stats.evictions) == (1, 3, 1)

    def test_evict_oldest_drops_one_tractate_and_says_whether_it_did(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=2)
        assert corpus.evict_oldest() is False
        corpus.tractate_by_en("Rashi on A")
        assert corpus.evict_oldest() is True
        assert corpus.loaded_tractates() == []

    def test_scoped_gives_a_view_of_just_the_named_tractate(self, archive_path):
        view = ArchiveCorpus(archive_path, cache_size=2).scoped("רש״י על ב")
        assert view.book == "rashi"
        assert [t.en for t in view.tractates] == ["Rashi on B"]

    @pytest.mark.parametrize("name", [None, ""])
    def test_scoped_without_a_tractate_is_refused_rather_than_reading_the_whole_book(
        self, archive_path, name
    ):
        with pytest.raises(TractateScopeRequiredError):
            ArchiveCorpus(archive_path, cache_size=2).scoped(name)

    def test_scoped_to_a_tractate_the_book_lacks_is_a_lookup_error(self, archive_path):
        with pytest.raises(LookupError):
            ArchiveCorpus(archive_path, cache_size=2).scoped("אין")

    def test_asking_for_every_tractate_at_once_fails_loudly(self, archive_path):
        with pytest.raises(TractateScopeRequiredError):
            _ = ArchiveCorpus(archive_path, cache_size=2).tractates

    def test_a_read_with_no_room_is_refused_and_nothing_is_cached(self, archive_path):
        guard = MemoryGuard(MemoryConfig(300, 400, wait_seconds=0), lambda: 399.0, lambda: None)
        corpus = ArchiveCorpus(archive_path, cache_size=2, guard=guard)
        with pytest.raises(MemoryPressureError):
            corpus.tractate_by_en("Rashi on A")
        assert corpus.loaded_tractates() == []

    def test_concurrent_readers_of_few_tractates_never_fail_and_share_one_bound(self, archive_path):
        corpus = ArchiveCorpus(archive_path, cache_size=2)
        names = ["Rashi on A", "Rashi on B", "Rashi on C"]
        errors = []
        start = threading.Barrier(6)

        def read(offset):
            try:
                start.wait()
                for i in range(100):
                    assert corpus.tractate_by_en(names[(offset + i) % 3]) is not None
            except BaseException as err:
                errors.append(err)

        threads = [threading.Thread(target=read, args=(n,)) for n in range(6)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=30)
        assert errors == []
        assert len(corpus.loaded_tractates()) <= 2
