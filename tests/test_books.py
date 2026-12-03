"""Tests for app/books.py: the book registry, configuration, and lazy loading."""

import gzip
import re
import threading

import pytest

import app.books as books_module
from app.archive_corpus import ArchiveCorpus
from app.books import (
    DEFAULT_BOOK,
    KNOWN_BOOKS,
    Book,
    BookConfigError,
    BookLibrary,
    UnknownBookError,
    read_header,
)
from app.main import library
from app.memory_guard import MemoryConfig, MemoryGuard, MemoryPressureError

BAVLI = KNOWN_BOOKS[0]
MISSING_FILE = Book("ghost", "רוח", "Ghost", "does-not-exist.json.gz")


class TestReadHeader:
    def test_reads_the_real_datasets_descriptive_fields_without_its_tractates(self):
        header = read_header(BAVLI.data_path)
        assert header["book"] == "bavli"
        assert header["citationScheme"] == "daf"
        assert header["tractateCount"] == 37
        assert "tractates" not in header

    def test_rejects_a_file_with_no_header_ahead_of_tractates(self, tmp_path):
        path = tmp_path / "bad.json.gz"
        with gzip.open(path, "wb") as handle:
            handle.write(b'{"book":"x"}')
        with pytest.raises(BookConfigError):
            read_header(path)


class TestBookLibraryConfiguration:
    @pytest.mark.parametrize(
        ("enabled", "default"),
        [
            ([], DEFAULT_BOOK),  # nothing enabled
            ([BAVLI, BAVLI], DEFAULT_BOOK),  # a book listed twice
            ([BAVLI], "mishnah"),  # default is not among the enabled books
            ([BAVLI, MISSING_FILE], DEFAULT_BOOK),  # data file is missing
        ],
    )
    def test_rejects_an_invalid_set_of_books(self, enabled, default):
        with pytest.raises(BookConfigError):
            BookLibrary(enabled, default)

    @pytest.mark.parametrize(
        ("environ", "expected_ids"),
        [
            ({}, ["bavli"]),
            ({"ENABLED_BOOKS": "bavli"}, ["bavli"]),
            ({"ENABLED_BOOKS": " bavli , "}, ["bavli"]),
            (
                {"ENABLED_BOOKS": "bavli,yerushalmi,mishnah,tosefta,rashi"},
                ["bavli", "yerushalmi", "mishnah", "tosefta", "rashi"],
            ),
            ({"ENABLED_BOOKS": "mishnah,bavli"}, ["mishnah", "bavli"]),  # order is kept
        ],
    )
    def test_from_environ_reads_enabled_books(self, environ, expected_ids):
        library = BookLibrary.from_environ(environ)
        assert [book.id for book in library.books()] == expected_ids
        assert library.default == DEFAULT_BOOK

    @pytest.mark.parametrize("value", ["nope", "bavli,nope", ""])
    def test_from_environ_rejects_unknown_or_empty_values(self, value):
        with pytest.raises(BookConfigError):
            BookLibrary.from_environ({"ENABLED_BOOKS": value})


class TestBookLibraryLookup:
    def test_unknown_book_raises(self):
        library = BookLibrary([BAVLI])
        with pytest.raises(UnknownBookError):
            library.book("nope")
        with pytest.raises(UnknownBookError):
            library.corpus("nope")

    def test_header_describes_a_book_without_loading_it(self):
        library = BookLibrary([BAVLI])
        assert library.header("bavli")["license"] == "CC-BY-NC"
        assert not library.is_loaded("bavli")


class TestBookLibraryCommentary:
    RASHI = next(b for b in KNOWN_BOOKS if b.id == "rashi")

    def test_finds_the_enabled_book_that_comments_on_another(self):
        library = BookLibrary([BAVLI, self.RASHI])
        assert library.commentary_for("bavli") is self.RASHI

    @pytest.mark.parametrize("enabled", [[BAVLI], [BAVLI, RASHI]])
    def test_a_book_nothing_comments_on_has_none(self, enabled):
        assert BookLibrary(enabled).commentary_for("rashi") is None

    def test_a_commentary_that_is_not_enabled_is_not_offered(self):
        assert BookLibrary([BAVLI]).commentary_for("bavli") is None


class TestBookLibraryLoading:
    def test_loads_on_first_use_and_returns_the_same_corpus_after(self, monkeypatch):
        loads = []

        def fake_load(path):
            loads.append(path)
            return object()

        monkeypatch.setattr(books_module, "load_corpus", fake_load)
        library = BookLibrary([BAVLI])
        assert not library.is_loaded("bavli")

        first = library.corpus("bavli")

        assert library.is_loaded("bavli")
        assert library.corpus("bavli") is first
        assert loads == [BAVLI.data_path]

    def test_simultaneous_first_requests_load_the_book_once(self, monkeypatch):
        entered = threading.Event()
        release = threading.Event()
        calls = []

        def slow_load(path):
            calls.append(path)
            entered.set()
            release.wait(timeout=5)
            return object()

        monkeypatch.setattr(books_module, "load_corpus", slow_load)
        library = BookLibrary([BAVLI])
        start = threading.Barrier(5)
        seen = []

        def request():
            start.wait()
            seen.append(library.corpus("bavli"))

        threads = [threading.Thread(target=request) for _ in range(4)]
        for thread in threads:
            thread.start()
        start.wait()
        entered.wait(timeout=5)
        release.set()
        for thread in threads:
            thread.join(timeout=5)

        assert len(calls) == 1
        assert len({id(corpus) for corpus in seen}) == 1


class TestBookLibraryMemory:
    @staticmethod
    def stubbed(monkeypatch, **kwargs):
        monkeypatch.setattr(books_module, "load_corpus", lambda path: object())
        return BookLibrary(KNOWN_BOOKS[:3], **kwargs)

    def test_beyond_max_cached_books_the_least_recently_used_goes_but_never_the_default(
        self, monkeypatch
    ):
        library = self.stubbed(monkeypatch, max_cached_books=2)
        library.corpus("bavli")
        library.corpus("yerushalmi")
        library.corpus("mishnah")  # over the bound: "yerushalmi" is oldest unpinned
        assert library.loaded_ids() == ["bavli", "mishnah"]
        assert library.cache_stats().evictions == 1

    def test_a_book_dropped_from_the_cache_is_loaded_again_on_the_next_request(self, monkeypatch):
        loads = []
        monkeypatch.setattr(
            books_module, "load_corpus", lambda path: loads.append(path) or object()
        )
        library = BookLibrary(KNOWN_BOOKS[:3], max_cached_books=2)
        for book_id in ("bavli", "yerushalmi", "mishnah", "yerushalmi"):
            library.corpus(book_id)
        assert len(loads) == 4

    def test_evict_oldest_reports_whether_it_dropped_a_book_and_spares_the_default(
        self, monkeypatch
    ):
        library = self.stubbed(monkeypatch)
        library.corpus("bavli")
        assert library.evict_oldest() is False
        library.corpus("mishnah")
        assert library.evict_oldest() is True
        assert library.loaded_ids() == ["bavli"]

    def test_the_guard_drops_other_books_before_a_load_that_would_pass_the_soft_limit(
        self, monkeypatch
    ):
        resident = {"mb": 0.0}
        sizes = {"bavli": 120, "yerushalmi": 75, "mishnah": 5}

        def load(path):
            name = next(b.id for b in KNOWN_BOOKS if b.data_path == path)
            resident["mb"] += sizes[name]
            return name

        library_ref = []

        def evict() -> bool:
            dropped = library_ref[0].evict_oldest()
            if dropped:
                resident["mb"] -= sizes["yerushalmi"]
            return dropped

        guard = MemoryGuard(MemoryConfig(180, 300), lambda: resident["mb"], lambda: None)
        monkeypatch.setattr(books_module, "load_corpus", load)
        library = BookLibrary(KNOWN_BOOKS[:3], guard=guard)
        library_ref.append(library)
        library.corpus("bavli")  # 120MB
        library.corpus("yerushalmi")  # 120 + 75 = 195 > 180, but the default is pinned
        assert library.loaded_ids() == ["bavli", "yerushalmi"]
        library.corpus("mishnah")  # 195 + 5 > 180: yerushalmi is dropped first
        assert library.loaded_ids() == ["bavli", "mishnah"]

    def test_a_load_with_no_room_is_refused_and_nothing_is_read(self, monkeypatch):
        loads = []
        monkeypatch.setattr(
            books_module, "load_corpus", lambda path: loads.append(path) or object()
        )
        guard = MemoryGuard(MemoryConfig(300, 400, wait_seconds=0), lambda: 390.0, lambda: None)
        library = BookLibrary(KNOWN_BOOKS[:3], guard=guard)
        with pytest.raises(MemoryPressureError):
            library.corpus("bavli")
        assert loads == []
        assert not library.is_loaded("bavli")

    @pytest.mark.parametrize(
        ("environ", "message"),
        [({"MAX_CACHED_BOOKS": "0"}, "at least 1"), ({"MAX_CACHED_BOOKS": "x"}, "integer")],
    )
    def test_from_environ_rejects_an_unusable_max_cached_books(self, environ, message):
        with pytest.raises(ValueError, match=message):
            BookLibrary.from_environ(environ)

    def test_concurrent_requests_across_books_under_a_tight_bound_never_fail(self, monkeypatch):
        library = self.stubbed(monkeypatch, max_cached_books=2)
        errors = []
        start = threading.Barrier(6)

        def request(offset):
            try:
                start.wait()
                for i in range(200):
                    book_id = ("bavli", "yerushalmi", "mishnah")[(offset + i) % 3]
                    assert library.corpus(book_id) is not None
            except BaseException as err:
                errors.append(err)

        threads = [threading.Thread(target=request, args=(n,)) for n in range(6)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=30)
        assert errors == []
        assert len(library.loaded_ids()) <= 2


def tractates_of(book_id):
    """Every tractate of a book, reading them one by one for a book kept as an archive."""
    corpus = library.corpus(book_id)
    if isinstance(corpus, ArchiveCorpus):
        return [corpus.tractate_by_en(entry.en) for entry in corpus.entries]
    return corpus.tractates


class TestDatasets:
    """Every shipped dataset, as loaded by the app, holds up its end of the contract."""

    @pytest.mark.parametrize("book_id", [book.id for book in KNOWN_BOOKS])
    def test_header_matches_the_loaded_corpus(self, book_id):
        header = library.header(book_id)
        corpus = library.corpus(book_id)
        assert corpus.book == book_id == header["book"]
        assert len(tractates_of(book_id)) == header["tractateCount"]
        assert corpus.license == header["license"]

    @pytest.mark.parametrize("book_id", [book.id for book in KNOWN_BOOKS])
    def test_tractate_names_are_unique_within_the_book(self, book_id):
        names = [t.he for t in tractates_of(book_id)]
        assert len(set(names)) == len(names)

    @pytest.mark.parametrize("book_id", [book.id for book in KNOWN_BOOKS])
    def test_no_markup_or_entities_survive_in_the_text(self, book_id):
        leftovers = re.compile(r"<[A-Za-z/]|&[A-Za-z#0-9]+;")
        dirty = [
            (t.he, segment.text[:40])
            for t in tractates_of(book_id)
            for segment in t.segments
            if leftovers.search(segment.text)
        ]
        assert dirty == []


class TestRashi:
    def test_the_one_tractate_under_another_license_carries_it_and_the_rest_do_not(self):
        corpus = library.corpus("rashi")
        tractates = tractates_of("rashi")
        assert len(tractates) == 36
        assert "omitted" not in library.header("rashi")
        by_license = {t.en: t.license for t in tractates if t.license != corpus.license}
        assert by_license == {"Rashi on Sanhedrin": "CC-BY-SA"}
