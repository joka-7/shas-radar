"""AI-assisted analysis: the prompt for finding connections across search results.

Optional feature layered on top of the plain-concordance search engine (see
``search.py``). This server never calls an AI model and never holds a key:
the visitor's browser asks ``POST /api/analyze/prompt`` for the prompt built
here, then sends it to the vendor with the visitor's own key
(frontend/src/browserAi.ts, on modeldispatcher-browser-agent). A visitor
with no key gets the "ask an external AI" links instead. So the operator
never sees a visitor's key or the model's answer, and the prompt stays
defined in one place.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

# Mirrors app/main.py's own MAX_QUERIES -- an analysis request can never cover
# more groups than a single search can produce in the first place. Enforced
# again here (not just trusted from the request body) as defense in depth,
# the same belt-and-suspenders style search.py uses for before/after/limit.
MAX_GROUPS = 5

# Per-group and per-result caps keep the prompt -- and the visitor's bill --
# small: the model only needs enough of each KWIC window to spot a
# connection, not the full page of hits a human would page through.
MAX_RESULTS_PER_GROUP = 6
# How many results a visitor can tick in all (SELECTION_CAP in static/app.js).
MAX_TICKED_RESULTS = 15
SNIPPET_WORD_CAP = 40

# Re-checked here too (not just trusted from AnalyzeBody.history's own
# max_length in app/main.py), same belt-and-suspenders reasoning as
# MAX_GROUPS above -- a follow-up conversation in the "continue chatting"
# dialog is resent in full on every turn, so this bounds how much of it
# keeps growing with the prompt.
MAX_HISTORY_TURNS = 20

_LANGUAGE_NAMES = {"he": "Hebrew", "en": "English", "fr": "French"}

_SYSTEM_PROMPT = (
    "You are a study companion for Talmud and Mishnah texts. The user "
    "ran a concordance search for one or more words/phrases (up to "
    "{max_groups} at once) and is looking at the results. Given only the "
    "excerpts below (a citation plus the words immediately around each "
    "match), find what connects them. If there is more than one search "
    "term, suggest what links the terms across their occurrences: a shared "
    "sugya, a halachic theme, amoraim/tannaim who appear together, a "
    "recurring dispute, a cross-reference, or a plausible reason someone "
    "would search these together. If there is only **one** search term, "
    "look instead for a pattern across its own different occurrences below "
    "-- a recurring context it keeps appearing in, a halachic theme, a "
    "particular group of sages who use it a specific way, or a notable "
    "shift in how it's used across tractates. Be concrete and point to the "
    "tractate/section you mean. If the excerpts genuinely show no connection or "
    "pattern, say so plainly rather than inventing one. Keep the whole "
    "answer under roughly 180 words. The Talmud text itself stays in "
    "Hebrew/Aramaic exactly as given; write your own analysis in {language}. "
    "Plain prose only -- the app displays this as plain text verbatim, so "
    "no markdown (no **bold**, no *; or -/1. list markers, no # headings)."
)


@dataclass(frozen=True, slots=True)
class AnalysisPrompt:
    """Everything a model needs for one analysis turn, vendor-neutral.

    ``messages`` is the conversation after the system prompt: the formatted
    search groups as the first user turn, then any follow-up history, each
    ``{"role": "user"|"assistant", "content": ...}``.
    """

    system: str
    messages: list[dict[str, str]]


def _cap_words(text: str, limit: int = SNIPPET_WORD_CAP) -> str:
    return " ".join(text.split()[:limit])


def _format_groups(groups: list[dict[str, Any]]) -> str:
    """Render each group's query and top results as plain text for the prompt."""
    blocks = []
    for group in groups[:MAX_GROUPS]:
        lines = [f"Query: {group.get('query', '')}"]
        for result in group.get("results", [])[:MAX_RESULTS_PER_GROUP]:
            citation = result.get("citation", "")
            before = _cap_words(result.get("before", ""))
            match = result.get("match", "")
            after = _cap_words(result.get("after", ""))
            lines.append(f"- ({citation}) {before} **{match}** {after}".strip())
        blocks.append("\n".join(lines))
    return "\n\n".join(blocks)


def build_prompt(
    groups: list[dict[str, Any]],
    locale: str = "he",
    history: list[dict[str, str]] | None = None,
) -> AnalysisPrompt:
    """Build the analysis prompt for ``groups``, with the same caps either path uses.

    Pure: no keys, no network. ``POST /api/analyze/prompt`` returns this to
    the browser, which sends it to the vendor with the visitor's own key.

    ``history`` is the "continue chatting" follow-up on a prior answer:
    ``[{"role": "assistant"|"user", "content": ...}, ...]``, starting with
    the assistant's own first answer, capped at ``MAX_HISTORY_TURNS``. Any
    role other than ``"assistant"`` is sent as ``"user"``.
    """
    language = _LANGUAGE_NAMES.get(locale, _LANGUAGE_NAMES["he"])
    messages = [{"role": "user", "content": _format_groups(groups)}]
    messages.extend(
        {
            "role": "assistant" if turn.get("role") == "assistant" else "user",
            "content": turn.get("content", ""),
        }
        for turn in (history or [])[:MAX_HISTORY_TURNS]
    )
    return AnalysisPrompt(
        system=_SYSTEM_PROMPT.format(max_groups=MAX_GROUPS, language=language),
        messages=messages,
    )


# What the open page contributes to a free chat: enough of its text to answer from, not the whole
# tractate, so the prompt (and the visitor's bill) stays small.
MAX_PAGE_WORDS = 700
MAX_SELECTION_WORDS = 300

# A line the model starts with this marker is a search worth running; app.js makes it a button.
# English in every locale: it is a protocol token, never shown.
SEARCH_MARKER = "SEARCH:"
MAX_SUGGESTED_SEARCHES = 3

_CHAT_SYSTEM_PROMPT = (
    "You are a study companion for Talmud and Mishnah texts, inside a concordance app "
    "that can search every word of the Talmud. Answer the user's questions about what "
    "they are studying. {context} Be concrete, point to the tractate and page you mean, "
    "and say plainly when you are unsure rather than inventing a source. If a search "
    "would help the user, suggest at most {max_searches}: put each on its own line "
    "that starts with {marker} followed by the Hebrew/Aramaic word or phrase to search "
    "for, and nothing else on that line. The Talmud text itself stays in Hebrew/Aramaic "
    "exactly as given; write your own words in {language}. Plain prose only -- the app "
    "displays this as plain text verbatim, so no markdown (no **bold**, no list markers, "
    "no # headings). Keep answers under roughly 200 words."
)

_NO_PAGE_CONTEXT = (
    "No page is open: answer from general knowledge and say so when a source matters."
)


def _page_context(page: dict[str, str] | None, selection: str) -> str:
    """The open page and the selected passage, as text for the system prompt."""
    if page is None:
        return _NO_PAGE_CONTEXT
    lines = [
        f"The user has open: {page.get('citation', '')}. Its text:",
        _cap_words(page.get("text", ""), MAX_PAGE_WORDS),
    ]
    if selection.strip():
        selected = _cap_words(selection, MAX_SELECTION_WORDS)
        lines.append(f"The user selected this passage: {selected}")
    return "\n".join(lines)


def build_chat_prompt(
    page: dict[str, str] | None,
    selection: str,
    locale: str,
    history: list[dict[str, str]],
) -> AnalysisPrompt:
    """Build the prompt for a free chat: the user's questions, with the open page as background.

    Pure, like ``build_prompt``. ``page`` is ``{"citation", "text"}`` or ``None`` when no page is
    open; ``history`` is the exchange so far, ending with the user's new question, capped at
    ``MAX_HISTORY_TURNS``.
    """
    language = _LANGUAGE_NAMES.get(locale, _LANGUAGE_NAMES["he"])
    messages = [
        {
            "role": "assistant" if turn.get("role") == "assistant" else "user",
            "content": turn.get("content", ""),
        }
        for turn in history[-MAX_HISTORY_TURNS:]
    ]
    return AnalysisPrompt(
        system=_CHAT_SYSTEM_PROMPT.format(
            context=_page_context(page, selection),
            max_searches=MAX_SUGGESTED_SEARCHES,
            marker=SEARCH_MARKER,
            language=language,
        ),
        messages=messages,
    )
