"""Tests for the corpus, matching logic, and API -- against the real
committed corpus rather than a fixture, the same way פסוק לשם's tests do.
"""

import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import main
from app.books import DEFAULT_BOOK
from app.main import SECURITY_HEADERS, app, library
from app.rate_limit import RateLimitConfig, RateLimiter
from app.search import (
    Query,
    find_exact_word,
    find_phrase,
    find_phrase_with_prefix,
    find_proximity,
    find_with_prefix,
    search,
)


@pytest.fixture(scope="session")
def corpus():
    return library.corpus(DEFAULT_BOOK)


@pytest.fixture(scope="session")
def client():
    return TestClient(app)


class TestCorpus:
    def test_tractate_count(self, corpus):
        assert len(corpus.tractates) == 37

    def test_word_count_matches_the_committed_dataset(self, corpus):
        # ~1.9M, in the range the Talmud is generally described as (~1.8M).
        assert 1_800_000 < len(corpus) < 2_000_000

    def test_canonical_order_starts_with_berakhot(self, corpus):
        assert corpus.tractates[0].he == "ברכות"
        assert corpus.tractates[0].en == "Berakhot"

    def test_berakhot_ends_at_the_traditional_64a(self, corpus):
        berakhot = corpus.tractate_by_name("ברכות")
        last_daf, _ = berakhot.ref_at(len(berakhot) - 1)
        assert last_daf == 64

    def test_every_tractate_has_tokens(self, corpus):
        assert all(len(t) > 0 for t in corpus.tractates)

    def test_citation_format(self, corpus):
        berakhot = corpus.tractate_by_name("ברכות")
        assert berakhot.citation(0) == "ברכות ב."  # token 0 is the start of 2a


class TestTokenization:
    """The niqqud-fragmentation bug, guarded against regressing."""

    def test_a_vocalized_multi_syllable_word_is_one_token(self, corpus):
        berakhot = corpus.tractate_by_name("ברכות")
        # The Gemara's opening word, מֵאֵימָתַי, is one token, not fragments
        # split at each of its vowel points.
        assert berakhot.tokens[0] == "מאימתי"
        assert berakhot.tokens_raw[0] == "מֵאֵימָתַי"

    def test_raw_form_keeps_niqqud(self, corpus):
        berakhot = corpus.tractate_by_name("ברכות")
        assert any(0x05B0 <= ord(ch) <= 0x05C7 for ch in berakhot.tokens_raw[0])

    def test_normalized_form_has_no_niqqud(self, corpus):
        berakhot = corpus.tractate_by_name("ברכות")
        assert not any(0x05B0 <= ord(ch) <= 0x05C7 for ch in berakhot.tokens[0])


class TestFindExactWord:
    def test_known_sage_names_have_plausible_counts(self, corpus):
        # Abaye and Rava are among the most-cited Amoraim in the Bavli --
        # thousands of mentions each is the expected order of magnitude.
        assert len(find_exact_word(corpus, "אביי")) > 2000
        assert len(find_exact_word(corpus, "רבא")) > 3500

    def test_unknown_word_has_no_matches(self, corpus):
        assert find_exact_word(corpus, "זזזזזזז") == []


class TestFindWithPrefix:
    def test_attached_prefixes_are_found(self, corpus):
        """The example from the spec: אביי should also find דאביי/לאביי/ואביי."""
        matches = find_with_prefix(corpus, "אביי")
        found_words = {m.tractate.tokens[m.start] for m in matches}
        assert "לאביי" in found_words
        assert "ואביי" in found_words
        assert "דאביי" in found_words

    def test_exact_matches_are_excluded(self, corpus):
        """The two tiers never overlap: an exact hit isn't also a prefix hit."""
        matches = find_with_prefix(corpus, "אביי")
        assert all(m.tractate.tokens[m.start] != "אביי" for m in matches)

    def test_unrelated_words_are_not_matched(self, corpus):
        """A word ending in similar-but-different letters must not match."""
        matches = find_with_prefix(corpus, "אביי")
        found_words = {m.tractate.tokens[m.start] for m in matches}
        assert "אבי" not in found_words  # missing the second י -- not a match


class TestPointedQuery:
    """A word typed with niqqud finds only that vocalization; the rest find any."""

    @pytest.mark.parametrize(
        ("query", "total"),
        [
            ("מאימתי", 80),  # no niqqud: every vocalization
            ("מֵאֵימָתַי", 79),  # the printed form
            ("מֶאֵימָתַי", 0),  # a vowel the text never has
            ("אָמַר רבא", 2378),  # only the first word pointed
            ("אָמַר רִבָא", 0),  # the second word pointed wrongly
        ],
    )
    def test_total_depends_on_the_vowels_typed(self, corpus, query, total):
        result = search(corpus, [Query.parse(query)])
        assert result["groups"][0]["total"] == total

    def test_vowel_order_on_a_letter_does_not_matter(self):
        dagesh_first = Query.parse("בּ\u05b8")
        vowel_first = Query.parse("ב\u05b8\u05bc")
        assert dagesh_first.pointed == vowel_first.pointed

    def test_unpointed_words_carry_no_pointing(self):
        assert Query.parse("אמר רבא").pointed == (None, None)


class TestFindPhrase:
    def test_exact_phrase_matches_consecutive_words_only(self, corpus):
        matches = find_phrase(corpus, ("אמר", "רבא"))
        assert len(matches) > 500
        for m in matches[:20]:
            assert m.tractate.tokens[m.start] == "אמר"
            assert m.tractate.tokens[m.start + 1] == "רבא"

    def test_phrase_length_is_reported(self, corpus):
        matches = find_phrase(corpus, ("אמר", "רבא"))
        assert matches[0].length == 2


class TestFindPhraseWithPrefix:
    """Only the phrase's *first* word gets the attached-prefix treatment --
    e.g. "אמר רבא" also finds "ואמר רבא"/"דאמר רבא" -- every word after it
    still has to match exactly, same as an ordinary exact phrase."""

    def test_prefixed_first_word_is_found(self, corpus):
        matches = find_phrase_with_prefix(corpus, ("אמר", "רבא"))
        assert len(matches) > 100
        found_first_words = {m.tractate.tokens[m.start] for m in matches}
        assert "ואמר" in found_first_words
        assert "דאמר" in found_first_words

    def test_second_word_still_must_match_exactly(self, corpus):
        matches = find_phrase_with_prefix(corpus, ("אמר", "רבא"))
        for m in matches[:50]:
            assert m.tractate.tokens[m.start + 1] == "רבא"

    def test_exact_first_word_is_excluded(self, corpus):
        """The two tiers never overlap, same as the single-word case."""
        matches = find_phrase_with_prefix(corpus, ("אמר", "רבא"))
        assert all(m.tractate.tokens[m.start] != "אמר" for m in matches)

    def test_kind_is_with_prefix(self, corpus):
        matches = find_phrase_with_prefix(corpus, ("אמר", "רבא"))
        assert all(m.kind == "withPrefix" for m in matches)


class TestProximity:
    def test_within_distance_finds_pairs(self, corpus):
        total, pairs = find_proximity(corpus, "אביי", "רבא", within=6, limit=20)
        assert total > 0
        for pair in pairs:
            assert abs(pair["posA"] - pair["posB"]) <= 6

    def test_tighter_distance_finds_fewer_pairs(self, corpus):
        loose, _ = find_proximity(corpus, "אביי", "רבא", within=20, limit=1)
        tight, _ = find_proximity(corpus, "אביי", "רבא", within=2, limit=1)
        assert tight <= loose

    def test_limit_caps_the_pairs_built_but_not_the_total(self, corpus):
        total, pairs = find_proximity(corpus, "אמר", "רבא", within=6, limit=5)
        assert len(pairs) == 5
        assert total > 5

    def test_a_word_is_not_paired_with_itself(self, corpus):
        _, pairs = find_proximity(corpus, "אביי", "אביי", within=3, limit=100)
        assert all(pair["posA"] != pair["posB"] for pair in pairs)


class TestKwicContext:
    def test_context_window_respects_before_after_counts(self, corpus):
        query = Query.parse("אביי")
        result = search(corpus, [query], before=3, after=7)
        group = result["groups"][0]
        for r in group["results"][:10]:
            assert len(r["before"].split()) <= 3
            assert len(r["after"].split()) <= 7

    def test_full_paragraph_contains_the_match(self, corpus):
        query = Query.parse("אביי")
        result = search(corpus, [query], before=5, after=5, limit=5)
        for r in result["groups"][0]["results"]:
            assert r["match"] in r["fullParagraph"]

    def test_citation_and_link_are_present(self, corpus):
        query = Query.parse("אביי")
        result = search(corpus, [query], limit=1)
        r = result["groups"][0]["results"][0]
        assert r["citation"].startswith(r["tractate"]["he"])
        assert r["sefariaUrl"].startswith("https://www.sefaria.org/")


class TestPagination:
    """A group's own "show more": offset walks the same deterministic match
    order, so paging through it never skips or repeats a result."""

    def test_offset_skips_the_first_page_without_gaps_or_repeats(self, corpus):
        # Two pages fetched separately must line up exactly with one fetch
        # covering both -- proof that offset neither skips nor repeats a
        # match, not just that the two pages happen to look different.
        query = Query.parse("אביי")
        first_page = search(corpus, [query], limit=20)["groups"][0]["results"]
        second_page = search(corpus, [query], limit=20, offset=20)["groups"][0]["results"]
        whole = search(corpus, [query], limit=40)["groups"][0]["results"]
        assert whole == first_page + second_page

    def test_total_is_unaffected_by_offset(self, corpus):
        query = Query.parse("אביי")
        total_at_zero = search(corpus, [query], offset=0)["groups"][0]["total"]
        total_at_offset = search(corpus, [query], offset=1000)["groups"][0]["total"]
        assert total_at_zero == total_at_offset

    def test_offset_past_the_end_returns_no_results(self, corpus):
        query = Query.parse("אביי")
        group = search(corpus, [query], offset=10_000_000)["groups"][0]
        assert group["results"] == []
        assert group["total"] > 0

    def test_negative_offset_is_clamped_to_zero(self, corpus):
        query = Query.parse("אביי")
        clamped = search(corpus, [query], limit=5, offset=-50)["groups"][0]["results"]
        zero = search(corpus, [query], limit=5, offset=0)["groups"][0]["results"]
        assert [r["citation"] for r in clamped] == [r["citation"] for r in zero]


class TestMultiQuery:
    def test_comma_separates_independent_or_queries(self, corpus):
        queries = [Query.parse("אביי"), Query.parse("רבא")]
        result = search(corpus, queries)
        assert len(result["groups"]) == 2
        assert result["groups"][0]["query"] == "אביי"
        assert result["groups"][1]["query"] == "רבא"

    def test_tractate_filter_restricts_results(self, corpus):
        query = Query.parse("אביי")
        unfiltered = search(corpus, [query])["groups"][0]["total"]
        filtered = search(corpus, [query], tractate_filter="ברכות")["groups"][0]["total"]
        assert 0 < filtered < unfiltered

    def test_a_seder_filter_covers_all_its_tractates(self, corpus):
        query = Query.parse("אביי")
        single = search(corpus, [query], tractate_filter="בבא קמא")["groups"][0]["total"]
        seder = search(corpus, [query], tractate_filter="סדר נזיקין")["groups"][0]
        unfiltered = search(corpus, [query])["groups"][0]["total"]
        assert single < seder["total"] < unfiltered
        assert {r["seder"]["he"] for r in seder["results"]} == {"סדר נזיקין"}


class TestCorpusTractatesInScope:
    @pytest.mark.parametrize(
        ("name", "first", "count"),
        [
            ("ברכות", "ברכות", 1),
            ("סדר זרעים", "ברכות", 1),
            ("סדר מועד", "שבת", 11),
            ("סדר אין", None, 0),
            ("אין", None, 0),
        ],
    )
    def test_gives_the_tractate_or_all_of_a_seder_in_book_order(self, corpus, name, first, count):
        found = corpus.tractates_in_scope(name)
        assert (found[0].he if found else None, len(found)) == (first, count)


class TestApi:
    def test_health(self, client):
        body = client.get("/api/health").json()
        assert body["status"] == "ok"
        assert body["tractates"] == 37
        assert body["license"] == "CC-BY-NC"

    def test_health_reports_enabled_and_loaded_books(self, client):
        body = client.get("/api/health").json()
        assert body["books"] == ["bavli", "yerushalmi", "mishnah", "tosefta", "rashi"]
        assert "bavli" in body["loadedBooks"]

    def test_books_endpoint_describes_enabled_books_without_loading_them(self, client):
        body = client.get("/api/books").json()
        assert body["default"] == "bavli"
        assert [book["id"] for book in body["books"]] == [
            "bavli",
            "yerushalmi",
            "mishnah",
            "tosefta",
            "rashi",
        ]
        bavli = body["books"][0]
        assert bavli["en"] == "Babylonian Talmud"
        assert bavli["citationScheme"] == "daf"
        assert bavli["tractates"] == 37
        assert bavli["license"] == "CC-BY-NC"
        assert bavli["loaded"] is True

    @pytest.mark.parametrize(
        "path",
        [
            "/api/search?q=אביי&book=nope",
            "/api/tractates?book=nope",
            "/api/proximity?a=אביי&b=רבא&book=nope",
        ],
    )
    def test_unknown_book_is_a_400_with_a_stable_code(self, client, path):
        response = client.get(path)
        assert response.status_code == 400
        assert response.json()["code"] == "unknown_book"

    def test_book_parameter_defaults_to_the_default_book(self, client):
        explicit = client.get("/api/search?q=אביי&book=bavli&limit=3").json()
        implicit = client.get("/api/search?q=אביי&limit=3").json()
        assert explicit == implicit

    def test_search_results_carry_their_book_and_ref(self, client):
        first = client.get("/api/search?q=אביי&limit=1").json()["groups"][0]["results"][0]
        assert first["book"] == "bavli"
        assert first["ref"] == [first["daf"], 0 if first["amud"] == "a" else 1]

    def test_tractates_endpoint(self, client):
        body = client.get("/api/tractates").json()
        assert len(body["tractates"]) == 37
        assert body["tractates"][0]["he"] == "ברכות"

    def test_search_single_word(self, client):
        body = client.get("/api/search", params={"q": "אביי"}).json()
        assert len(body["groups"]) == 1
        assert body["groups"][0]["total"] > 2000

    def test_search_multi_term(self, client):
        body = client.get("/api/search", params={"q": "אביי, רבא"}).json()
        assert len(body["groups"]) == 2

    def test_search_phrase(self, client):
        body = client.get("/api/search", params={"q": "אמר רבא"}).json()
        assert body["groups"][0]["isPhrase"] is True

    def test_search_phrase_includes_prefixed_first_word_matches(self, client):
        """A phrase group can carry both tiers now, same as a single word --
        "אמר רבא" also reports the "ואמר רבא"/"דאמר רבא" matches, even
        though (like the single-word case) exact matches sort first, so a
        first page well within the exact tier's own size shows only "exact"."""
        body = client.get("/api/search", params={"q": "אמר רבא", "limit": 200}).json()
        group = body["groups"][0]
        assert group["exactTotal"] > 0
        assert group["prefixTotal"] > 0
        assert group["total"] == group["exactTotal"] + group["prefixTotal"]
        assert all(r["kind"] == "exact" for r in group["results"])

        # Page past the entire exact tier to reach into the with-prefix one.
        tail = client.get(
            "/api/search", params={"q": "אמר רבא", "limit": 5, "offset": group["exactTotal"]}
        ).json()["groups"][0]
        assert all(r["kind"] == "withPrefix" for r in tail["results"])

    def test_before_after_are_clamped(self, client):
        body = client.get("/api/search", params={"q": "אביי", "before": 999, "after": 0}).json()
        assert body["before"] == 50  # MAX_CONTEXT
        assert body["after"] == 1  # MIN_CONTEXT

    def test_offset_pages_through_a_groups_own_results(self, client):
        """The "show more" button's own request shape: same term, growing
        offset, appended to what the first page already showed."""
        first = client.get("/api/search", params={"q": "אביי", "limit": 20}).json()
        second = client.get("/api/search", params={"q": "אביי", "limit": 20, "offset": 20}).json()
        assert first["groups"][0]["results"] != second["groups"][0]["results"]
        assert first["groups"][0]["total"] == second["groups"][0]["total"]

    def test_empty_query_is_rejected(self, client):
        response = client.get("/api/search", params={"q": "  ,  "})
        assert response.status_code == 400
        assert response.json()["code"] == "empty"

    def test_non_hebrew_is_rejected(self, client):
        response = client.get("/api/search", params={"q": "abc"})
        assert response.status_code == 400
        assert response.json()["code"] == "invalid_query"

    def test_too_many_terms_are_rejected(self, client):
        response = client.get("/api/search", params={"q": "א, ב, ג, ד, ה, ו"})
        assert response.status_code == 400
        assert response.json()["code"] == "too_many"

    def test_proximity_endpoint(self, client):
        body = client.get("/api/proximity", params={"a": "אביי", "b": "רבא", "within": 6}).json()
        assert body["total"] > 0

    def test_static_assets_force_revalidation(self, client):
        response = client.get("/")
        assert response.headers["cache-control"] == "no-cache"

    @pytest.mark.parametrize("path", ["/", "/app.js", "/api/books"])
    def test_every_response_carries_the_security_headers(self, client, path):
        response = client.get(path)
        assert {name: response.headers.get(name) for name in SECURITY_HEADERS} == SECURITY_HEADERS

    def test_a_caller_forging_new_visitors_is_held_back_by_its_proxy_address(
        self, client, monkeypatch
    ):
        monkeypatch.setattr(
            main, "hop_limiter", RateLimiter(RateLimitConfig(per_minute=60, burst=2), lambda: 0.0)
        )
        statuses = [
            client.get(
                "/api/health", headers={"X-Forwarded-For": f"198.51.100.{n}, 203.0.113.9"}
            ).status_code
            for n in range(3)
        ]

        assert statuses == [200, 200, 429]

    def test_a_client_over_its_limit_gets_429_and_others_do_not(self, client, monkeypatch):
        monkeypatch.setattr(
            main, "rate_limiter", RateLimiter(RateLimitConfig(per_minute=60, burst=1), lambda: 0.0)
        )
        visitor = {"X-Forwarded-For": "203.0.113.7, 76.76.21.9"}

        first = client.get("/api/health", headers=visitor)
        refused = client.get("/api/health", headers=visitor)
        other = client.get("/api/health", headers={"X-Forwarded-For": "198.51.100.2"})
        page = client.get("/", headers=visitor)

        assert first.status_code == 200
        assert refused.status_code == 429
        assert refused.json()["code"] == "rate_limited"
        assert refused.headers["Retry-After"] == "1"
        assert (
            refused.headers["Content-Security-Policy"]
            == SECURITY_HEADERS["Content-Security-Policy"]
        )
        assert other.status_code == 200
        assert page.status_code == 200

    def test_page_opens_with_a_link_that_skips_to_the_main_content(self, client):
        """The first Tab stop jumps past the header to <main>, named in every language."""
        page = client.get("/").text
        body = page[page.index("<body>") + len("<body>") :].lstrip()
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        assert body.startswith('<a class="skip-link" href="#main" data-i18n="a11y.skipToMain">')
        assert 'id="main" tabindex="-1"' in page
        assert i18n.count('"a11y.skipToMain":') == 3

    def test_daily_reminder_is_offered_in_every_language(self, client):
        """The daily view carries the reminder controls, and each language has their words."""
        page = client.get("/").text
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        for element_id in (
            "daily-reminder-card",
            "reminder-items",
            "reminder-add-time",
            "reminder-alarm",
            "daily-reminder-app",
            "daily-reminder-save",
        ):
            assert f'id="{element_id}"' in page
        for key in (
            "reminderHeading",
            "reminderTime",
            "reminderSave",
            "reminderTitle",
            "reminderToast",
            "reminderApp",
            "reminderAppOff",
            "reminderAppOn",
            "reminderAppTitle",
            "reminderNote",
            "reminderAddTime",
            "reminderDays",
            "reminderMore",
            "reminderAlarm",
            "reminderGoogle",
            "reminderAllDays",
            "reminderClock",
        ):
            assert i18n.count(f'"daily.{key}":') == 3

    def test_reader_can_count_how_many_times_a_page_was_learned(self, client):
        """The reader has a plus and a minus beside the learned mark, in every language."""
        page = client.get("/").text
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        for element_id in ("reader-done-times", "reader-times-minus", "reader-times-plus"):
            assert f'id="{element_id}"' in page
        for key in ("doneOnce", "doneTimes", "timesMore", "timesLess"):
            assert i18n.count(f'"reader.{key}":') == 3

    def test_footer_has_the_healing_names_before_the_memorial_ones(self, client):
        """The healing list comes first in the footer row, so it sits right of the memorial one."""
        page = client.get("/").text
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        assert page.index("footer-healing") < page.index('data-i18n="footer.memorialTitle"')
        assert "לרפואת" in page
        assert i18n.count('"footer.healingTitle":') == 3

    def test_learned_mark_is_repeated_below_the_text_and_logged_in_the_calendar(self, client):
        """The learned mark repeats below the text; the calendar lists a day's learned pages."""
        page = client.get("/").text
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        for element_id in (
            "reader-done-bottom",
            "reader-done-times-bottom",
            "reader-times-minus-bottom",
            "reader-times-plus-bottom",
            "calendar-day-learned",
        ):
            assert f'id="{element_id}"' in page
        assert i18n.count('"calendar.learnedOnDay":') == 3
        assert i18n.count('"chat.externalEmpty":') == 3
        assert i18n.count('"reader.scanDownloadHow":') == 3

    def test_reader_has_the_ai_button_and_the_info_line(self, client):
        """The AI button sits by the note button and the page information has its own line."""
        page = client.get("/").text
        i18n = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text()

        for element_id in ("reader-ai-toggle", "reader-info"):
            assert f'id="{element_id}"' in page
        for key in (
            "reader.aiToggle",
            "reader.aiOnPart",
            "reader.infoLink",
            "chat.quoteHeading",
            "chat.quoteMore",
            "chat.quoteLess",
            "chat.quoteRemove",
        ):
            assert i18n.count(f'"{key}":') == 3

    def test_vercel_sends_the_same_security_headers_as_the_server(self):
        config = json.loads((Path(__file__).parent.parent / "vercel.json").read_text())
        rules = [rule for rule in config["headers"] if rule["source"] == "/(.*)"]
        assert [{h["key"]: h["value"] for h in rule["headers"]} for rule in rules] == [
            SECURITY_HEADERS
        ]

    def test_spa_is_served_at_the_root(self, client):
        response = client.get("/")
        assert response.status_code == 200
        assert 'dir="rtl"' in response.text


class TestOtherBooks:
    """Mishnah, Tosefta and Yerushalmi, through the same endpoints as the Bavli."""

    @pytest.mark.parametrize(
        ("book", "tractates", "scheme", "license"),
        [
            ("yerushalmi", 39, "chapter-segment", "CC-BY"),
            ("mishnah", 63, "chapter", "Public Domain"),
            ("tosefta", 61, "chapter", "Public Domain"),
            ("rashi", 36, "daf-comment", "Public Domain"),
        ],
    )
    def test_listed_with_its_scheme_and_license(self, client, book, tractates, scheme, license):
        listed = {b["id"]: b for b in client.get("/api/books").json()["books"]}[book]
        assert (listed["tractates"], listed["citationScheme"], listed["license"]) == (
            tractates,
            scheme,
            license,
        )
        assert len(client.get(f"/api/tractates?book={book}").json()["tractates"]) == tractates

    @pytest.mark.parametrize(
        ("book", "citation", "citation_en", "url_pattern", "ref"),
        [
            (
                "mishnah",
                "משנה ברכות א:א",
                "Mishnah Berakhot 1:1",
                r"^https://www\.sefaria\.org/Mishnah_Berakhot\.1\.1$",
                [1, 1],
            ),
            (
                "tosefta",
                "תוספתא ברכות א:א",
                "Tosefta Berakhot 1:1",
                r"^https://www\.sefaria\.org/Tosefta_Berakhot\.1\.1$",
                [1, 1],
            ),
            (
                "yerushalmi",
                "תלמוד ירושלמי ברכות א:א",
                "Jerusalem Talmud Berakhot 1:1",
                r"^https://www\.sefaria\.org/Jerusalem_Talmud_Berakhot\.1\.1\.1$",
                [1, 1, 1],
            ),
        ],
    )
    def test_the_opening_of_berakhot_is_cited_in_the_books_own_numbering(
        self, client, book, citation, citation_en, url_pattern, ref
    ):
        params = {"q": "מאימתי קורין את שמע", "book": book, "limit": 1}
        first = client.get("/api/search", params=params).json()["groups"][0]["results"][0]
        assert first["book"] == book
        assert first["citation"] == citation
        assert first["citationEn"] == citation_en
        assert re.match(url_pattern, first["sefariaUrl"])
        assert first["ref"] == ref
        assert (first["chapter"], first["section"]) == (1, 1)
        assert "daf" not in first

    def test_a_sage_of_the_gemara_is_not_in_the_mishnah(self, client):
        group = client.get("/api/search", params={"q": "אביי", "book": "mishnah"}).json()["groups"][
            0
        ]
        assert group["total"] == 0

    def test_the_tractate_filter_applies_within_the_book(self, client):
        params = {"q": "רבי", "book": "mishnah", "tractate": "משנה ברכות", "limit": 200}
        group = client.get("/api/search", params=params).json()["groups"][0]
        assert group["total"] > 0
        assert {r["tractate"]["he"] for r in group["results"]} == {"משנה ברכות"}

    def test_proximity_searches_the_named_book(self, client):
        params = {"a": "רבי", "b": "אליעזר", "within": 2, "book": "mishnah", "limit": 1}
        body = client.get("/api/proximity", params=params).json()
        assert body["total"] > 0
        assert body["results"][0]["citation"].startswith("משנה ")


class TestRashiSearchByTractate:
    def test_searching_rashi_without_a_tractate_is_a_400_that_asks_for_one(self, client):
        response = client.get("/api/search", params={"q": "שמע", "book": "rashi"})
        assert response.status_code == 400
        assert response.json()["code"] == "tractate_required"

    def test_searching_rashi_in_a_tractate_that_does_not_exist_is_a_400(self, client):
        params = {"q": "שמע", "book": "rashi", "tractate": "אין כזו"}
        response = client.get("/api/search", params=params)
        assert (response.status_code, response.json()["code"]) == (400, "unknown_tractate")

    def test_proximity_in_rashi_needs_a_tractate_and_finds_matches_inside_it(self, client):
        base = {"a": "מאימתי", "b": "קורין", "book": "rashi"}
        assert client.get("/api/proximity", params=base).status_code == 400
        scoped = client.get("/api/proximity", params={**base, "tractate": 'רש"י על ברכות'})
        assert scoped.status_code == 200
        assert scoped.json()["total"] > 0

    def test_the_tractate_list_of_rashi_comes_from_the_header_and_says_search_is_by_tractate(
        self, client
    ):
        body = client.get("/api/tractates", params={"book": "rashi"}).json()
        assert body["searchBy"] == "tractate"
        assert len(body["tractates"]) == 36
        assert {t["he"] for t in body["tractates"]} >= {'רש"י על ברכות'}

    def test_other_books_are_still_searched_whole_and_list_no_search_by(self, client):
        body = client.get("/api/tractates", params={"book": "bavli"}).json()
        assert "searchBy" not in body


class TestRashiApi:
    def test_a_comment_is_cited_by_folio_and_linked_to_the_comment(self, client):
        params = {
            "q": "מאימתי קורין את שמע",
            "book": "rashi",
            "tractate": 'רש"י על ברכות',
            "limit": 1,
        }
        first = client.get("/api/search", params=params).json()["groups"][0]["results"][0]
        assert first["book"] == "rashi"
        assert first["citation"] == 'רש"י על ברכות ב.'
        assert first["citationEn"] == "Rashi on Berakhot 2a"
        assert re.match(
            r"^https://www\.sefaria\.org/Rashi_on_Berakhot\.2a\.\d+\.\d+$", first["sefariaUrl"]
        )
        assert first["ref"][:2] == [2, 0]
        assert (first["daf"], first["amud"]) == (2, "a")
        assert first["fullParagraph"].startswith("מאימתי קורין את שמע")


class TestCommentaryApi:
    def test_books_say_which_one_has_a_commentary(self, client):
        books = {b["id"]: b["commentary"] for b in client.get("/api/books").json()["books"]}
        assert books == {
            "bavli": "rashi",
            "yerushalmi": None,
            "mishnah": None,
            "tosefta": None,
            "rashi": None,
        }

    def test_books_list_every_commentary_on_them_rashi_first(self, client):
        books = {b["id"]: b["commentaries"] for b in client.get("/api/books").json()["books"]}
        assert [c["id"] for c in books["bavli"]] == ["rashi", "steinsaltz", "tosafot"]
        assert books["bavli"][1] == {"id": "steinsaltz", "he": "ביאור שטיינזלץ", "en": "Steinsaltz"}
        assert [c["id"] for c in books["mishnah"]] == ["bartenura", "rambam", "tosafot-yom-tov"]

    def test_gives_the_named_commentary_on_a_page_and_whether_it_lines_up(self, client):
        params = {"tractate": "ברכות", "daf": 34, "amud": "b", "commentary": "steinsaltz"}
        body = client.get("/api/commentary", params=params).json()
        assert body["book"]["id"] == "steinsaltz"
        assert (len(body["comments"]), body["aligned"]) == (31, False)

    def test_rejects_a_commentary_that_does_not_exist(self, client):
        params = {"tractate": "ברכות", "daf": 2, "amud": "a", "commentary": "nope"}
        response = client.get("/api/commentary", params=params)
        assert response.status_code == 400
        assert response.json()["code"] == "unknown_commentary"

    def test_gives_the_comments_on_a_bavli_page(self, client):
        params = {"book": "bavli", "tractate": "ברכות", "daf": 2, "amud": "a"}
        body = client.get("/api/commentary", params=params).json()
        assert body["citation"] == 'רש"י על ברכות ב.'
        assert body["sefariaUrl"] == "https://www.sefaria.org/Rashi_on_Berakhot.2a"
        assert len(body["comments"]) == 17

    def test_the_book_defaults_to_the_default_book(self, client):
        params = {"tractate": "ברכות", "daf": 2, "amud": "b"}
        assert client.get("/api/commentary", params=params).json()["comments"]

    @pytest.mark.parametrize(
        ("params", "code"),
        [
            ({"book": "nope", "tractate": "ברכות", "daf": 2, "amud": "a"}, "unknown_book"),
            ({"book": "mishnah", "tractate": "משנה ברכות", "daf": 2, "amud": "a"}, "no_commentary"),
            ({"book": "bavli", "tractate": "nope", "daf": 2, "amud": "a"}, "unknown_tractate"),
        ],
    )
    def test_rejects_what_it_cannot_answer_with_a_stable_code(self, client, params, code):
        response = client.get("/api/commentary", params=params)
        assert response.status_code == 400
        assert response.json()["code"] == code

    @pytest.mark.parametrize(
        "params",
        [
            {"tractate": "ברכות", "daf": 2, "amud": "c"},  # no such side
            {"tractate": "ברכות", "daf": 0, "amud": "a"},  # no page 0
            {"tractate": "ברכות", "amud": "a"},  # missing daf
        ],
    )
    def test_rejects_malformed_requests(self, client, params):
        assert client.get("/api/commentary", params=params).status_code == 422


class TestValidationExceptionHandler:
    def test_a_missing_field_gets_the_error_envelope_naming_it(self, client):
        response = client.get("/api/search")

        assert response.status_code == 422
        assert response.json() == {
            "error": "Invalid request: query.q: Field required",
            "code": None,
        }

    @pytest.mark.parametrize(
        "body", [{"groups": "do-not-echo-me"}, {"groups": [], "do-not-echo-me": 1}]
    )
    def test_a_submitted_value_or_key_is_not_echoed_back(self, client, body):
        response = client.post("/api/analyze/prompt", json=body)

        assert response.status_code == 422
        assert "do-not-echo-me" not in response.json()["error"]
