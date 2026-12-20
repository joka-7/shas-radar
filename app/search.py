"""Talmud search: exact word, attached-prefix, exact phrase, and KWIC context.

Three ways a query can match a word in the corpus:

1. **Exact** — the query, normalized, equals the word exactly.
2. **With an attached prefix** — the word *ends with* the query. Hebrew and
   Aramaic clitics (ו/ה/ב/כ/ל/מ/ש, and combinations of them) attach to the
   *front* of a word, so "אביי" also has to find "דאביי", "לאביי", "ואביי":
   the query is a suffix of the word, not a prefix of it, despite the
   traditional name for this ("prefix search") describing the grammar being
   matched rather than the string operation used to match it.
3. **Exact phrase** — a query of more than one word matches that exact
   consecutive sequence. The *first* word of the phrase also gets the
   attached-prefix treatment from (2) — "אמר רבא" also finds "ואמר רבא" —
   but every word after it still has to match exactly; a clitic can attach
   to whichever word actually starts the sentence, so loosening only the
   first word (not the whole phrase) is what the grammar itself calls for.

A comma separates independent queries (OR), each one searched and reported
as its own group — mirroring how משמע/פסוק לשם's search box works, but
without that app's letter-matching custom, which the Talmud has no
equivalent tradition for.
"""

from __future__ import annotations

import bisect

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Protocol

from .corpus import Tractate
from .hebrew import has_hebrew, has_marks, pointed_form, tokenize

DEFAULT_LIMIT = 50
MAX_LIMIT = 200

DEFAULT_CONTEXT = 5
MIN_CONTEXT = 1
MAX_CONTEXT = 50


class SearchableCorpus(Protocol):
    """What a search reads of a corpus: its book id and the tractates to scan.

    A whole ``Corpus`` has it, and so does the ``CorpusView`` of a book that is searched one
    tractate at a time.
    """

    @property
    def book(self) -> str: ...

    @property
    def tractates(self) -> Sequence[Tractate]: ...


@dataclass
class Query:
    """One parsed search term: a word, or a phrase of several."""

    raw: str
    words_norm: tuple[str, ...]
    # Per word: its niqqud in canonical form when the user typed any, else None.
    # A pointed word finds only that vocalization; an unpointed one finds any.
    pointed: tuple[str | None, ...] = ()

    @classmethod
    def parse(cls, raw: str) -> Query:
        text = raw.strip()
        if not has_hebrew(text):
            raise ValueError(f"'{raw}' does not contain Hebrew letters")
        tokens = tokenize(text)
        if not tokens:
            raise ValueError(f"'{raw}' does not contain Hebrew letters")
        return cls(
            raw=text,
            words_norm=tuple(normalized for _, normalized in tokens),
            pointed=tuple(pointed_form(word) if has_marks(word) else None for word, _ in tokens),
        )

    @property
    def is_phrase(self) -> bool:
        return len(self.words_norm) > 1


@dataclass
class Match:
    """One place in the corpus where a query matched."""

    tractate: Tractate
    start: int  # token position, inclusive
    length: int  # number of tokens the match itself spans
    kind: str  # "exact" | "withPrefix"


# --- Finding matches ---------------------------------------------------------


def _pointing_agrees(
    tr: Tractate, start: int, pointed: Sequence[str | None], first_is_exact: bool
) -> bool:
    """Whether the words at ``start`` carry the vocalization the query typed.

    Only words the user pointed are checked; the rest match any vocalization.
    A first word that is allowed an attached prefix is matched at its end.
    """
    for offset, wanted in enumerate(pointed):
        if wanted is None:
            continue
        printed = pointed_form(tr.tokens_raw[start + offset])
        if offset == 0 and not first_is_exact:
            if not printed.endswith(wanted):
                return False
        elif printed != wanted:
            return False
    return True


def find_exact_word(
    corpus: SearchableCorpus, word_norm: str, pointed: Sequence[str | None] = ()
) -> list[Match]:
    return [
        Match(tractate=tr, start=pos, length=1, kind="exact")
        for tr in corpus.tractates
        for pos in tr.by_word.get(word_norm, [])
        if _pointing_agrees(tr, pos, pointed, first_is_exact=True)
    ]


def find_with_prefix(
    corpus: SearchableCorpus, word_norm: str, pointed: Sequence[str | None] = ()
) -> list[Match]:
    """Words that end with the query but aren't the query outright.

    Each tractate's ``WordIndex`` finds those words by binary search over its
    vocabulary sorted by reversed spelling, so no vocabulary is scanned.
    """
    matches: list[Match] = []
    for tr in corpus.tractates:
        for _, positions in tr.by_word.suffix_matches(word_norm):
            matches.extend(
                Match(tractate=tr, start=p, length=1, kind="withPrefix")
                for p in positions
                if _pointing_agrees(tr, p, pointed, first_is_exact=False)
            )
    return matches


def find_phrase(
    corpus: SearchableCorpus, words_norm: tuple[str, ...], pointed: Sequence[str | None] = ()
) -> list[Match]:
    """Consecutive-word matches for a multi-word query, first word exact."""
    first, rest = words_norm[0], words_norm[1:]
    matches = []
    for tr in corpus.tractates:
        for pos in tr.by_word.get(first, []):
            end = pos + len(words_norm)
            if end > len(tr):
                continue
            if all(
                tr.tokens[pos + offset] == rest[offset - 1] for offset in range(1, len(words_norm))
            ) and _pointing_agrees(tr, pos, pointed, first_is_exact=True):
                matches.append(Match(tractate=tr, start=pos, length=len(words_norm), kind="exact"))
    return matches


def find_phrase_with_prefix(
    corpus: SearchableCorpus, words_norm: tuple[str, ...], pointed: Sequence[str | None] = ()
) -> list[Match]:
    """Phrase matches where the *first* word carries an attached prefix.

    Same "ends with" clitic rule as :func:`find_with_prefix`, applied only
    to the phrase's first word -- every word after it still has to match
    exactly, the same way :func:`find_phrase` requires. Same cost profile as
    :func:`find_with_prefix`, with a phrase check per candidate position.
    """
    first, rest = words_norm[0], words_norm[1:]
    matches = []
    for tr in corpus.tractates:
        for _, positions in tr.by_word.suffix_matches(first):
            for pos in positions:
                end = pos + len(words_norm)
                if end > len(tr):
                    continue
                if all(
                    tr.tokens[pos + offset] == rest[offset - 1]
                    for offset in range(1, len(words_norm))
                ) and _pointing_agrees(tr, pos, pointed, first_is_exact=False):
                    matches.append(
                        Match(tractate=tr, start=pos, length=len(words_norm), kind="withPrefix")
                    )
    return matches


# --- Proximity (bonus) -------------------------------------------------------


def find_proximity(
    corpus: SearchableCorpus, word_a: str, word_b: str, within: int, limit: int
) -> tuple[int, list[dict[str, Any]]]:
    """Pairs of positions where ``word_a`` and ``word_b`` occur within ``within``
    tokens of each other, in the same tractate, either order.

    Each position of A finds its partners by binary search in B's ascending
    positions, so the cost grows with A's matches rather than with A times B,
    and only the first ``limit`` pairs are built; the rest are only counted.

    Returns:
        The number of pairs, and the first ``limit`` of them, tractate by
        tractate, A's positions in order and B's partners in order within each.
    """
    total = 0
    shown: list[dict[str, Any]] = []
    for tr in corpus.tractates:
        positions_a = tr.by_word.get(word_a)
        positions_b = tr.by_word.get(word_b)
        if not positions_a or not positions_b:
            continue
        for pa in positions_a:
            lo = bisect.bisect_left(positions_b, pa - within)
            hi = bisect.bisect_right(positions_b, pa + within, lo)
            same = bisect.bisect_left(positions_b, pa, lo, hi)
            total += hi - lo - (same < hi and positions_b[same] == pa)
            if len(shown) < limit:
                shown.extend(
                    {"tractate": tr, "posA": pa, "posB": pb}
                    for pb in positions_b[lo:hi]
                    if pb != pa
                )
    return total, shown[:limit]


# --- Context window (KWIC) ---------------------------------------------------


def serialize_match(
    corpus: SearchableCorpus, match: Match, before: int, after: int
) -> dict[str, Any]:
    """Shape one match into a KWIC result: context, citation, deep link."""
    tr = match.tractate
    start, end = match.start, match.start + match.length

    context_before = " ".join(tr.tokens_raw[max(0, start - before) : start])
    matched_text = " ".join(tr.tokens_raw[start:end])
    context_after = " ".join(tr.tokens_raw[end : end + after])

    segment = tr.segment_at(start)

    return {
        "book": corpus.book,
        "kind": match.kind,
        "before": context_before,
        "match": matched_text,
        "after": context_after,
        "tractate": {"he": tr.he, "en": tr.en},
        "seder": {"he": tr.seder_he, "en": tr.seder_en},
        "ref": list(tr.ref_at(start)),
        **tr.ref_fields(start),
        "citation": tr.citation(start),
        "citationEn": tr.citation_en(start),
        "sefariaUrl": tr.sefaria_url(start),
        "segment": tr.index_in_location(start),
        "fullParagraph": segment.text,
    }


# --- Entry point -------------------------------------------------------------


def search_one(
    corpus: SearchableCorpus,
    query: Query,
    before: int,
    after: int,
    limit: int,
    tractate_filter: str | None = None,
    offset: int = 0,
) -> dict[str, Any]:
    """Run one query (a word or a phrase) and shape its result group.

    ``offset`` skips this many matches before taking ``limit`` -- what lets
    a group's own "show more" button fetch the next page of the *same*
    query instead of being stuck with whatever the first request capped at.
    Matches are sorted deterministically (exact tier, then with-prefix, each
    in the same corpus-scan order every time), so repeated calls with a
    growing offset walk the same sequence without skipping or repeating a
    result.
    """
    if query.is_phrase:
        matches = find_phrase(corpus, query.words_norm, query.pointed) + find_phrase_with_prefix(
            corpus, query.words_norm, query.pointed
        )
    else:
        word = query.words_norm[0]
        matches = find_exact_word(corpus, word, query.pointed) + find_with_prefix(
            corpus, word, query.pointed
        )

    if tractate_filter:
        # A tractate's Hebrew name, or a seder's ("סדר זרעים") for all of its tractates.
        matches = [m for m in matches if tractate_filter in (m.tractate.he, m.tractate.seder_he)]

    # Exact matches first, then attached-prefix forms; stable within each tier
    # so results read in a consistent order across repeated searches.
    matches.sort(key=lambda m: 0 if m.kind == "exact" else 1)

    total = len(matches)
    shown = matches[offset : offset + limit]
    return {
        "query": query.raw,
        "isPhrase": query.is_phrase,
        "total": total,
        "exactTotal": sum(1 for m in matches if m.kind == "exact"),
        "prefixTotal": sum(1 for m in matches if m.kind == "withPrefix"),
        "results": [serialize_match(corpus, m, before, after) for m in shown],
    }


def search(
    corpus: SearchableCorpus,
    queries: list[Query],
    before: int = DEFAULT_CONTEXT,
    after: int = DEFAULT_CONTEXT,
    limit: int = DEFAULT_LIMIT,
    tractate_filter: str | None = None,
    offset: int = 0,
) -> dict[str, Any]:
    """Run every comma-separated query independently (OR)."""
    before = max(MIN_CONTEXT, min(before, MAX_CONTEXT))
    after = max(MIN_CONTEXT, min(after, MAX_CONTEXT))
    limit = max(1, min(limit, MAX_LIMIT))
    offset = max(0, offset)
    return {
        "before": before,
        "after": after,
        "groups": [
            search_one(corpus, q, before, after, limit, tractate_filter, offset) for q in queries
        ],
    }
