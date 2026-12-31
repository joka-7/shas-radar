# Low-level design — Shas Radar

Per-module contracts, the exact response shapes, and the non-obvious logic.
System-level context is in [`HLD.md`](HLD.md).

## `app/hebrew.py` — normalization primitives

Pure functions over `str`. No knowledge of the corpus, tractates, or HTTP.

| Function | Contract |
| --- | --- |
| `normalize_finals(text)` | Fold ך ם ן ף ץ onto כ מ נ פ צ |
| `has_hebrew(text)` | Whether any Hebrew consonant is present |
| `strip_marks(text)` | Niqqud and cantillation marks (`MARKS`) removed; letters, maqaf, spacing and ordinary punctuation stay |
| `printed_text(text)` | `strip_marks`, plus comma, period, semicolon, `?`, `!` and dashes removed and spacing tidied; colon, geresh, gershayim, maqaf, brackets, parentheses and a hyphen between two letters (a range such as ו-ט) stay |
| `words(text)` | Text split into normalized words on any non-letter run |
| `pointed_form(raw)` / `has_marks(text)` | A word with its niqqud in canonical (NFC) order and finals folded, for comparing pointed words; whether a text has any mark |
| `tokenize(text)` | `(raw, normalized)` pairs in reading order, off runs of letters plus attached niqqud |
| `he_number(value)` | Integer → Hebrew numeral (`15 → ט״ו`, not יה) |
| `daf_citation(daf, amud)` | The printed page suffix: `ב.` for 2a, `ל:` for 30b |

**Why tokenizing works off letter-runs, not whitespace.** A vocalized
word's niqqud sits *between* its letters, so a bare-letters regex would
fragment `מֵאֵימָתַי` into five pieces. `WORD_RUN` matches letters and their
attached niqqud together, keeping the word one token; `MARKS.sub` then
strips niqqud only from the `normalized` half of the pair, so `raw` still
reads exactly as printed.

**Why maqaf (`־`) is a separator, not a stripped mark.** It joins two words
in the source text (`אֲשֶׁר־אָמַר`). Stripping it like an ordinary mark would
fuse the two words into one for matching purposes; treating it as
non-letter (and therefore a boundary in `NON_LETTERS`/`WORD_RUN`) keeps
`אשר` and `אמר` as two tokens.

## `app/citation.py` — locations and how they are cited

A location is a `Ref`: a tuple of small integers in the source text's own
numbering (Bavli: `(daf, amud)`, with amud `0` for "a" and `1` for "b"). A
`CitationScheme` turns a `Ref` into the printed citation, the English
citation, the Sefaria link, and any extra result fields.

| Name | Contract |
| --- | --- |
| `pack_ref(ref, arity)` | One `int`, up to four 16-bit parts; raises `ValueError` if the part count or a value does not fit |
| `unpack_ref(packed, arity)` | Inverse of `pack_ref` |
| `CitationScheme` | Protocol: `arity`, `hebrew(tractate_he, ref)`, `english(tractate_en, ref)`, `sefaria_url(sefaria_title, ref)`, `fields(ref)` |
| `DafScheme(arity=2)` | The folio scheme; `fields()` returns `daf` and `amud`. With arity 4 (`"daf-comment"`, Rashi) the ref also carries `line` and `comment`: they are in the Sefaria link and the fields, not in the printed citation |
| `ChapterScheme(arity)` | `chapter:section` (arity 2) or with a segment (arity 3). The printed citation shows only chapter and section, in Hebrew numerals (`ט״ו`); the Sefaria link carries every part; `fields()` returns `chapter`, `section` and, for arity 3, `segment` |
| `CITATION_SCHEMES` | Name → scheme; the dataset's `citationScheme` key selects one: `"daf"`, `"daf-comment"`, `"chapter"`, `"chapter-segment"` |

## `app/books.py` — which books exist, and which are loaded

| Name | Contract |
| --- | --- |
| `Book` | Frozen record: `id`, `he`, `en`, `data_file` (under `data/`); a commentary also sets `commentary_on` (the base book's id) and `title_prefix` (`"Rashi on "`, put before a base tractate's name to get the commentary's) |
| `KNOWN_BOOKS` | Every book the code knows; today just `bavli` |
| `read_header(path)` | A dataset's descriptive fields, read without parsing its tractates; relies on the dataset writing them before `tractates` |
| `BookLibrary(enabled, default)` | Raises `BookConfigError` for an empty or repeated set, a default that is not enabled, or a missing data file |
| `BookLibrary.from_environ(environ)` | Reads `ENABLED_BOOKS` (comma-separated ids; unset means `bavli`) |
| `books()` / `book(id)` / `header(id)` / `is_loaded(id)` | Listing and lookup; `book` raises `UnknownBookError` |
| `commentary_for(id)` | The enabled book that comments on `id`'s pages (Rashi, for `bavli`), or `None` |
| `corpus(id)` | The book's `Corpus`, loaded on first use under a per-book lock so two simultaneous first requests load it once |

`BookError` is the base of `UnknownBookError` (a request named no enabled
book) and `BookConfigError` (the configuration is invalid; raised at startup).

## `app/commentary.py` — a commentary on one page

`commentary_on_page(library, book_id, tractate_he, daf, amud)` finds the
enabled commentary on `book_id` (`NoCommentaryError` if none), maps the base
tractate to the commentary's (`title_prefix + base.en`; `UnknownTractateError` if
the base has no such tractate), and returns a `PageCommentary` with that page's
`Comment`s (`ref`, `text`, `sefaria_url`) in reading order. A page or tractate
the commentary does not cover gives no comments, not an error. `as_dict()` is
the JSON shape of `GET /api/commentary`.

`stored_commentary_on_page(library, stores, commentary_id, book_id, tractate_he, daf,
amud)` is the same for a display-only commentary: a `StoredPageCommentary` with one
`Comment` per comment (`ref` is `(daf, amud, paragraph)`, `sefaria_url` is `None`),
and `aligned`, which is true when the commentary has as many paragraph slots on the
page as the Gemara has paragraphs (or has nothing there, or records no count, as Tosafot). `commentary_for_page(...,
commentary_id)` dispatches: an enabled display-only id, else Rashi (named or not);
`UnknownCommentaryError` for anything else.

## `app/commentary_store.py` — display-only commentaries

For a commentary that is only read beside a page, never searched (Steinsaltz, Tosafot). A
`StoredCommentary` is a frozen record (`id`, `he`, `en`, `data_file`,
`commentary_on`, `title_prefix`); `KNOWN_COMMENTARIES` lists them.
`CommentaryStore(info)` opens the zip, reads `header.json` once, and `tractate(base_en)`
returns the `StoredTractate` for `title_prefix + base_en` (or `None`), reading that
member on first use and keeping the last `cache_size` (4) under a lock.

A `StoredTractate` has `pages`, `(daf, amud)` to `[(paragraph, text)]`, where the
paragraph number is the Gemara paragraph the text explains and a paragraph with no
text is simply absent; and `slots`, `(daf, amud)` to how many paragraph slots the
commentary has there, empty ones included (empty for Tosafot, which records none).
`parse_tractate(member, default_license)` shapes one member; a section's ref may
carry a comment number after the paragraph (Tosafot has several comments on a line).

`CommentaryStores.from_environ(environ)` reads `ENABLED_COMMENTARIES`: unset means
none, an unknown id or a missing data file raises `BookConfigError` at startup.
`ids()`, `store(id)` (`UnknownCommentaryError`, rooted at `BookError`, if not
enabled) and `for_book(book_id)` look them up.

## `app/mishnah_commentary.py` — display-only commentaries on the Mishnah

Bartenura, Rambam and Tosafot Yom Tov, one zip each under `data/` (a member per tractate, read when a
chapter of it is first asked for, the last four kept). Unlike `commentary_store.py` they are keyed by
chapter and mishna, not by page: `chapters[c - 1][m - 1]` is the list of comments on mishna `m` of chapter
`c`, so a comment sits under the mishna it explains with no alignment check.
`MishnahCommentaryStores.from_environ(environ)` reads `ENABLED_MISHNAH_COMMENTARIES` (unset: all; empty: none;
an unknown id stops startup). `mishnah_commentary_on_chapter(library, stores, id, tractate_he, chapter)`
returns the mishnayot that have comments; a tractate or chapter the commentary does not cover gives none
rather than an error. `scripts/build_mishnah_commentaries.py` builds the zips from Sefaria's export: per
tractate the allowed-license version with the most commented mishnayot, its body taken from the empty key
when the tractate has an introduction, cleaned with `clean_markup`; a tractate with no allowed version is
left out and reported.

## `app/reader.py` — one page of the Bavli

`page_text(library, book_id, tractate_he, daf, amud)` returns a `DafPage`: the
page's paragraphs in reading order (`Tractate.segments_under`), its Hebrew
citation and Sefaria link, and the `previous` and `next` pages that have text
(`None` at either end of the tractate). Neighbours come from
`Tractate.page_refs()`, so a tractate that begins on side b (Tamid, 25b) or
ends on side a has no phantom page. `as_dict()` is the JSON shape of
`GET /api/daf`; `page_json(ref)` and `page_range(tractate)` serve
`GET /api/tractates`.

`ReaderError` is rooted at `BookError`: `TractateNotFoundError` (no such
tractate), `NotPagedBookError` (the tractate's scheme is not a two-part
daf/amud one, which excludes the chapter-numbered books) and
`PageNotFoundError` (no text on that page). An unknown book raises
`UnknownBookError`.

## `app/corpus.py` — model and indexes

### `Segment`

A `__slots__` record: one paragraph's full `text` and its `[start, end)`
token-position range in the tractate's stream. Its location lives in the
tractate's parallel `segment_refs` column.

### `Tractate`

```python
Tractate(he, en, seder_he, seder_en, sefaria_title, scheme, license)
```

Built incrementally: `add_segment(ref, text)` tokenizes one segment
and appends it to the tractate's flat, continuous token stream (see
**HLD — Data storage** for why interning and `array.array` are used here),
then `build_index()` builds `by_word` once all segments are in.

| Field / method | Contract |
| --- | --- |
| `tokens` / `tokens_raw` | Normalized / as-printed token stream, interned |
| `segment_refs` | `array.array("Q")`, one packed `Ref` per segment, parallel to `segments` |
| `by_word` | A `WordIndex`: `get(word)` gives the ascending token positions of a normalized word (binary search over the sorted words, then a slice of one shared positions array); `suffix_matches(suffix)` yields the words that end with `suffix`, in order of first appearance, so results page in the same order as before |
| `segment_at(position)` | The `Segment` (paragraph) containing that token, via `bisect` on `segment_starts` |
| `ref_at(position)` | The `Ref` of the segment containing that token |
| `segments_under(prefix)` | `(Ref, Segment)` for every segment whose location starts with `prefix`, in reading order (`bisect` over the packed `segment_refs`; `add_segment` rejects out-of-order locations, which this relies on) |
| `ref_fields(position)` / `citation(position)` / `citation_en(position)` / `sefaria_url(position)` | The scheme's output for that token's `Ref` |
| `__len__` | Token count |

### `Corpus`

```python
Corpus(dataset: dict[str, Any])
```

Builds one `Tractate` per entry in the dataset (`sections`, each with a `ref`
and its `segments`), using the scheme named by the dataset's
`citationScheme`, in the order the file lists them (the traditional Vilna Shas order — see `scripts/build_dataset.py`).

| Method | Contract |
| --- | --- |
| `tractate_by_name(name_he)` | The `Tractate` with that Hebrew name, or `None` |
| `tractate_by_en(name_en)` | The `Tractate` with that English name, or `None` |
| `__len__` | Total token count across every tractate |

`load_corpus(path)` reads and indexes one dataset and is not cached;
`BookLibrary.corpus` is what makes the gzip read and the indexing pass happen
once per book per process. Passing an
explicit `path` is how tests load a fixture instead of the real corpus.

## `app/search.py` — matching, proximity, and KWIC shaping

### `Query`

`Query.parse(raw)` strips, rejects input with no Hebrew (`ValueError`), and
stores `raw` plus `words_norm` (a tuple — one entry for a single word, more
for a phrase). `is_phrase` is `len(words_norm) > 1`. `pointed` has one entry per word: the word's niqqud in `pointed_form` when the user typed any, else `None`.

### `Match`

One place a query matched: `tractate`, `start` (token position), `length`
(tokens spanned), `kind` (`"exact"` | `"withPrefix"`).

### Finding matches

| Function | Returns | Cost |
| --- | --- | --- |
| `find_exact_word(corpus, word)` | Every position for `word` | One `by_word` binary search per tractate |
| `find_with_prefix(corpus, word)` | Positions where a word *ends with* `word` but isn't it | One `by_word.suffix_matches` binary search per tractate |
| `find_phrase(corpus, words)` | Consecutive-position matches for a multi-word query | `by_word` lookup of the first word, then a positional check |
| `find_phrase_with_prefix(corpus, words)` | Same, but the phrase's first word also gets attached-prefix treatment | `suffix_matches` + positional check |
| `find_proximity(corpus, a, b, within, limit)` | The number of `{tractate, posA, posB}` pairs within `within` tokens, either order, and the first `limit` of them | `by_word` hits on both; each A position finds its B partners by binary search, and only `limit` pairs are built |

The four `find_*` functions take an optional `pointed` tuple (a `Query`'s `pointed`). `_pointing_agrees` then keeps a candidate only if each pointed word equals the printed word's `pointed_form` (the first word of a with-prefix match: ends with it); unpointed words match any vocalization.

**Why "prefix" search is really a suffix lookup.** Hebrew/Aramaic clitics
(ו/ה/ב/כ/ל/מ/ש, and combinations) attach to the *front* of a word, so a
search for אביי also has to find דאביי. The rule that expresses that is "the
candidate word ends with the query" — `find_with_prefix` is named for the
grammar being matched, not the string operation used.

**Why only the phrase's first word gets that treatment.** A clitic attaches
to whichever word actually starts the sentence; the words after it in a
phrase still have to match exactly. `find_phrase_with_prefix` applies the
suffix check only to `words_norm[0]`, then requires every later word to
match `rest` positionally, same as `find_phrase`.

### Shaping results

```python
search_one(corpus, query, before, after, limit, tractate_filter=None, offset=0) -> dict[str, Any]
search(corpus, queries, before=DEFAULT_CONTEXT, after=DEFAULT_CONTEXT,
       limit=DEFAULT_LIMIT, tractate_filter=None, offset=0) -> dict[str, Any]
```

`search_one` runs one query's match functions, optionally filters by
tractate, sorts exact matches before with-prefix matches (stable within each
tier), and slices `[offset:offset+limit]` — what lets a group's own "show
more" button fetch the next page of the *same* query without skipping or
repeating a result. `search` clamps `before`/`after`/`limit`/`offset` into
their allowed ranges and runs every comma-separated query independently
(OR), one result group each.

`serialize_match(corpus, match, before, after)` shapes one match into the
KWIC payload: `before`/`match`/`after` text slices off `tokens_raw`,
citation (Hebrew and English), the Sefaria URL, and `segment` (the paragraph's index on its page, `Tractate.index_in_location`), `fullParagraph` (the
whole segment, for the UI's on-demand expansion).

Constants: `DEFAULT_LIMIT = 50`, `MAX_LIMIT = 200`, `DEFAULT_CONTEXT = 5`,
`MIN_CONTEXT = 1`, `MAX_CONTEXT = 50`.

## `app/ai.py` — optional AI connections

Builds the analysis prompt. Pure: no model call, no key, no network. The
browser gets it from `POST /api/analyze/prompt` and sends it to the vendor
with the visitor's own key (`frontend/src/browserAi.ts`, on
modeldispatcher-browser-agent); the server has no AI key of its own.

```python
build_prompt(groups: list[dict[str, Any]], locale: str = "he",
             history: list[dict[str, str]] | None = None) -> AnalysisPrompt
    # AnalysisPrompt(system: str, messages: list[{"role", "content"}])
```

| Behavior | Detail |
| --- | --- |
| Prompt | `_SYSTEM_PROMPT` (asking for the answer in the UI locale's language, Hebrew for an unknown locale) plus `_format_groups(groups)` as the first user turn, capped to `MAX_GROUPS` (5) groups and `MAX_RESULTS_PER_GROUP` (6) results each, each snippet side capped to `SNIPPET_WORD_CAP` (40) words |
| `history` param | A "continue chatting" follow-up's prior turns (`[{"role": "assistant"\|"user", "content": ...}, ...]`), appended after the groups turn, capped at `MAX_HISTORY_TURNS` (20); any role but `assistant` is sent as `user`. The client resends the whole exchange on every follow-up since nothing is kept server-side |

## `app/main.py` — HTTP boundary

### Wiring

`library` (a `BookLibrary`, built at import from `ENABLED_BOOKS`) owns which
corpora are loaded. `lifespan` loads and indexes the default book at boot;
`corpus_for(book)` returns a book's corpus, so every later call in a handler
is a dict lookup, not a reload, and answers `400 unknown_book` for a book that
does not exist or is not enabled.

The `no_cache_static_assets` middleware forces revalidation on `/` and
`static/*.js`/`*.css`, so a deploy always takes effect on the next load
rather than a stale bundle outliving it (its URL never changes).

The `security_headers` middleware sends `SECURITY_HEADERS` with every response: a
Content-Security-Policy (scripts only from this origin and Google's sign-in, inline
styles allowed, `connect-src` open to https and localhost for the AI providers, no
framing) and `nosniff`, `Referrer-Policy`, `Permissions-Policy`. `vercel.json` repeats
them for the copy on Vercel; `tests/test_search.py` fails if the two differ.

**Rate limit.** The `limit_api_rate` middleware (`app/rate_limit.py`) gives each client
a token bucket: `RATE_LIMIT_BURST` requests at once (default 200), refilled at
`RATE_LIMIT_PER_MINUTE` (default 600; `0` turns the limit off), generous because a school
behind one address is one client. Past it, an `/api/` request
gets 429 with `Retry-After` and `{"error", "code": "rate_limited"}`; the page and its assets
are never limited. The client is the first and the last `X-Forwarded-For` entry together:
Vercel overwrites that header with the visitor's address and the proxies in front of Render
append theirs. A caller that reaches Render directly can forge the first entry but not the
last, so it gets a bucket of its own rather than using up the visitor's; if the last proxy's
address varies, a visitor gets several buckets, which loosens the limit and never wrongly
throttles. A caller that forges a new first entry on every request would get a new bucket each time, so a second bucket, ten times as large (`hop_limiter`, `RateLimitConfig.for_hops`), is kept per last entry alone and is checked only behind a proxy. At most 10,000 clients are tracked, least recently seen dropped first. The buckets live in the process, so
a restart or a second instance starts them afresh. A bad value stops startup.

**Body size.** `BodyLimitMiddleware` (`app/body_limit.py`) answers 413 with
`{"error", "code": "body_too_large"}` to a body over 256KB, by its `Content-Length` or, for a
chunked body, as soon as the bytes read pass the limit. Pydantic's own length caps run only
after the whole body is in memory, so they alone would not keep a huge request from
exhausting the container.

**Access log.** uvicorn logs the client's IP address and the full address of each request, and
a search's address holds the words searched. `hide_visitor_details` (`app/access_log.py`),
called in `lifespan`, drops both, so the log keeps the method, the path and the status.
`static/privacy.html` says so; change the two together.

**CORS.** `ALLOWED_ORIGINS` is an explicit allowlist plus an
`allow_origin_regex` for Vercel's per-branch preview hostnames.
`allow_credentials` stays `False` — no cookies, no auth — which is what lets
the allowlist stay a plain list rather than a stricter per-request check.

### Routes

| Route | Query / body | Response |
| --- | --- | --- |
| `GET /api/health/memory` | `Authorization: Bearer <HEALTH_TOKEN>`, else 404 | `rssMb`, `softLimitMb`, `hardLimitMb`, `forcedEvictions`, `refusedLoads`, `loadedBooks`, `loadedTractates`, `caches` (`entries`, `maxEntries`, `hits`, `misses`, `evictions` for books, commentaries, Mishnah commentaries); loads nothing |
| `GET /api/health` | — | `status`, `words`, `tractates`, `source`, `license`, `books`, `loadedBooks`, `commit`; `memory` (the report of `/api/health/memory`) only with that header (the counts describe the default book) |
| `GET /api/books` | — | `default`, `books[]` of `id`, `he`, `en`, `citationScheme`, `tractates`, `source`, `textSource`, `license`, `loaded`, `commentary` (the id of the enabled book that comments on it, or `null`), `commentaries[]` of `id`, `he`, `en` (every enabled commentary on its pages, Rashi first); read from each dataset's header, so listing never loads a book |
| `GET /api/tractates` | `book` | That book's tractate list, grouped by seder; each has `pageRange` (`{first, last}` as `{daf, amud}`, or `null` for a book not numbered by daf) and `chapters` (how many, or `null` for a book not numbered by chapter). For `bavli` also `printedDafim`, see `app/printed_dafim.py` |
| `GET /api/dafyomi` | `month` (`YYYY-MM`, required; 400 `month_out_of_range` before 2012-08) | `month`, `days[]` of `date`, `tractate` (`he`, `en`), `daf`, `inBavli` (true for every tractate since Shekalim, Kinnim and Middot have pages; kept for a copy of the app from before) — see `app/dafyomi.py` |
| `GET /api/mishnah` | `tractate` (Hebrew name, as the Mishnah spells it, e.g. `משנה ברכות`), `chapter`, `book` (default `mishnah`) | `book`, `tractate`, `chapter`, `chapterHe`, `citation`, `sefariaUrl`, `license`, `mishnayot[]` of `section`, `sectionHe`, `text`, `previous` and `next` (`{chapter}` or `null`) — see `chapter_text` in `app/reader.py`; 400 `not_chaptered` for a book numbered by daf |
| `GET /api/mishnah-commentary` | `tractate` (Hebrew name), `chapter`, `commentary` (an id from `/api/books`'s Mishnah entry), all required | `commentary`, `tractate`, `chapter`, `license`, `mishnayot[]` of `section` and `comments[]` (only mishnayot it has comments on); 400 `unknown_commentary`, `unknown_tractate`, `not_chaptered` — see `app/mishnah_commentary.py` |
| `GET /api/mishnayomi` | `month` (`YYYY-MM`, required; 400 `month_out_of_range` before 2017-01) | `month`, `days[]` of `date`, `mishnayot[]` of `tractate` (`he`, `en`, as the Mishnah book names it), `chapter`, `mishnah` — the day's two mishnayot as the cycle counts them; see `app/mishnayomi.py` |
| `GET /api/yerushalmiyomi` | `month` (`YYYY-MM`, required; 400 `month_out_of_range` outside the data file's span) | `month`, `days[]` of `date`, `tractate` (`he`, `en`), `daf`, `ref` (`Tractate chapter:halakhah:segment`), `sefariaUrl`; a day the cycle rests is left out; see `app/yerushalmiyomi.py` |
| `GET /api/dafweekly`, `GET /api/amudyomi` | `month` (`YYYY-MM`, required; 400 `month_out_of_range` outside `data/hebcal-calendars.json`'s span) | `month`, `days[]` of `date`, `tractate` (`he`, `en`), `daf`, `inBavli`, and for Amud Yomi `side` (`a`/`b`) — see `app/hebcalcycles.py` |
| `GET /api/perekyomi`, `GET /api/avot` | the same | `month`, `days[]` of `date`, `tractate` (`he`, `en`, as the Mishnah book names it), `chapter`, `lastChapter` |
| `GET /api/daf/translation` | `tractate` (Hebrew name), `daf`, `amud`, `book`: `license` and `segments[]`, one English string per Hebrew paragraph of the page from `data/gemara-en.zip` (`app/gemara_translation.py`); `{license: null, segments: []}` where there is none; 400 `unknown_tractate` / `unknown_book` |
| `GET /api/daf` | `tractate` (Hebrew name), `daf`, `amud` (`a`/`b`), `book` | `book`, `tractate`, `daf`, `amud`, `citation`, `sefariaUrl`, `license`, `segments[]` (vocalized paragraphs), `plainSegments[]` (the same as the print has it: no niqqud, no modern punctuation, via `printed_text`, for the page layout), `printUrl` (HebrewBooks' PDF address for the page, or `null` for Tamid; see the note in `app/reader.py` on which numbers are confirmed), `previous` and `next` (`{daf, amud}` or `null`); for Shekalim, Kinnim and Middot also `source`, `places` and `commentaries` (`app/printed_dafim.py`) |
| `GET /api/commentary` | `tractate` (Hebrew name), `daf`, `amud` (`a`/`b`), `book`, `commentary` (optional: `rashi`, the default, or an enabled display-only id) | `book`, `tractate`, `citation`, `sefariaUrl`, `license` (the commentary tractate's own), `comments[]` of `ref`, `text`, `plain` (`text` as the print has it, via `printed_text`), `sefariaUrl`; a page with no Rashi gives `comments: []`. For a display-only commentary: `plain` only for Tosafot (the one set in the page layout), `sefariaUrl` is `null`, `text` may carry `<b>`, `<small>` and `<big>`, and `aligned` says whether its paragraph numbers can be trusted |
| `GET /api/search` | `q`, `before`, `after`, `limit`, `tractate`, `offset`, `book`, `lang` (`en` searches the English of the Bavli, `app/gemara_search.py`: results carry `lang: "en"`, 400 `invalid_query` for a query with no English words, 503 if the index cannot be built; other books find nothing) (`tractate` is required for a book searched by tractate, Rashi: 400 `tractate_required`; 400 `unknown_tractate` for one it lacks) | `before`, `after`, `groups[]`; each result carries `book` and `ref` |
| `GET /api/proximity` | `a`, `b`, `within`, `limit`, `book`, `tractate` (required for Rashi, as for search) | `total`, `results[]` |
| `POST /api/analyze/prompt` | `AnalyzeBody` (`groups`, `locale`, `history`; unknown fields → 422) | `{system, messages}` — no model call; the browser sends it with the visitor's own key |
| `POST /api/chat/prompt` | `ChatBody` (`history` of 1–20 turns, `page` `{citation, text}` or none, `selection`, `locale`; unknown fields → 422) | `{system, messages}` — the open page and selection as background, `SEARCH:` lines for suggested searches; no model call |
| `POST /api/feedback` | `{kind: bug\|idea\|question, message (5–2000 chars), contact?, website?}` (unknown fields → 422); files a GitHub issue through `app/feedback.py` and answers 201 `{ok}`; 501 `feedback_unavailable` with no token, 500 `feedback_failed`, 429 after 3 reports in a row (one a minute after); a filled `website` (the hidden field) is answered 201 and dropped |
| `POST /api/client-error` | `{kind: error\|rejection, message (≤2000 chars), source?, line?, column?, page?}` (unknown kind → 422); sent by `static/telemetry.js` for an uncaught browser error; writes one `client error (...)` warning to the log through `app/client_errors.py` (message cut to 300 chars, no query or hash) and answers 204; 429 past 10 reports at once from one visitor (5 a minute after), or 120 from all visitors together (60 a minute after) |
| `GET /` + `/static/*` | — | The frontend, same origin |

### Error contract

One shape everywhere, raised as `HTTPException` (search/validation errors)
or built directly as a `JSONResponse` (AI errors, matching the same shape),
and rendered by `http_exception_handler`:

```json
{"error": "<message, mostly Hebrew>", "code": "<stable machine code>"}
```

`code` values: `empty`, `too_many`, `invalid_query`, `unknown_book`, `no_commentary`,
`unknown_tractate`, `not_paged`, `not_chaptered`, `page_not_found`, `unknown_commentary`, `month_out_of_range`. The frontend's `error.code.*` lookup keys off these. The
AI analysis's own codes (`no_credential`, `own_key_failed`,
`provider_error`) are raised in the browser, not by the server.

`parse_queries(raw)` splits on `,`، or `;`, drops blanks, enforces
`MAX_QUERIES` (5), and parses each part as a `SearchQuery`.

## Daily reminder — `dailyReminderIcs` and `googleReminderUrl` in `static/app.js`

A collapsed "Daily reminder" row below the calendar opens a card that is set up as in the Az Kavanu
app: up to six reminders, each with a time of day (hour and minutes typed or picked with the phone's clock, 24-hour) and its own days ("every day", or chosen weekdays) and, under "More options", a title, the first date, an end (never, a date, after a
number of times), the calendar alert (for the file) and details. It can then be used in these ways:

- **Open in Google Calendar**, the main button, is a link per reminder (`googleReminderUrl`) that opens Google
  Calendar's new-event screen with the same settings. Such a link cannot carry an alert, so Google Calendar
  uses the person's own default.
- **File for another calendar** downloads `daily-reminder.ics`: one repeating event per reminder (`RRULE`
  `FREQ=DAILY`, or `FREQ=WEEKLY;BYDAY=…` when days are chosen; `UNTIL` or `COUNT` when it ends), with
  an alarm as chosen and a link back to the app. The times have no time zone, so they follow the phone's.
- **Remind me in the app** shows only in the Android app (`window.SCHEDULES_REMINDERS`). A web page is stopped
  once it is closed or the phone sleeps, so it cannot remind.

The reminders are stored as `{items: [{time, days}]}` under `shas-radar:reminder-time`. On the web that only fills
the card in on the next visit; in the Android app it is what reminds, so there only the button saves it.

In the Android app `mobile/src/native.js` hears the page's `reminder-changed` event and schedules the
saved times with Android (`notificationsFor` in `mobile/src/reminders.js`, one weekly notification per
time and weekday), so they fire with the app closed; alarms are inexact and can be a few minutes late.

## Times learned — `adjustDoneTimes` in `static/app.js`

Beside the reader's "learned" mark, a plus and a minus count how many times a page was
learned. The count is kept in `shas-radar:done-times` (key → count, only for 2 or more), next
to the done mark in `shas-radar:done`: a page that is marked and has no count was learned once.
The buttons show only while the page is marked; minus stops at one (the mark itself
removes it), and marking a page again starts from one. Nothing is sent to a server.

## Learned mishnayot — `static/learned-mishnayot.js`

The mark above is a whole chapter's, so a day of one mishnah (coming back from Az Kavanu, `markDayLearned` in
`static/app.js`, or a day of the Mishna Yomi calendar, `markPartialDay`) is kept apart, in `shas-radar:done-mishnayot`: `<tractate>|<chapter>:<first>-<last>` → the time it was
marked, one line for each run in a chapter, `<last>` empty when the run goes to the chapter's end. Marking a run again
changes nothing, and clearing one mishnah splits its run. `syncLearnedMishnayot` draws the check marks. On a page
opened from the calendar, or from Az Kavanu, for part of a chapter (`partialDay`) the "learned" button is the day's; opened any
other way it is the chapter's. The map is one
of the `marks` Google Drive sync carries; an app from before it ignores it.

## Gemara with reviews — `static/talmud-reviews.js`

`dayOn(date)` gives a date's `dapim` (what names the day) and its `parts` in the order they are studied, each with a
`role` and its runs of dapim; `month(key)` gives a month in the shape of the other cycles, so the calendar draws it
through `CALENDARS.reviews.months` with no request. The rules are those of `packages/core/src/talmudReviews.ts` in
AzKavanu, and a change has to be made in both:

- A block is 20 dapim over four weeks, then a week of review, four dapim a weekday. Every weekday goes over the dapim of
  the weekday before first.
- What is left at a tractate's end joins its last 20 dapim. Their review starts on the next weekday and takes the rest
  of that week and one more, or two more where one would take over four dapim a day.
- Friday and Shabbat go over the week's dapim. In a week with reviewed dapim each takes half of those, and any new ones
  are gone over on both.
- A tractate shorter than 20 dapim is studied as one with the tractate before it. After Niddah comes Berakhot.

A part opened from the calendar is not the whole day, so the reader's "learned" button there is the page's own
(`openReviewRun`).

## Shekalim, Kinnim and Middot by daf — `app/printed_dafim.py`

`scripts/build_printed_dafim.py` writes `data/printed-dafim.json.gz`: `PRINTED_TRACTATES` holds where each page
begins (`PageStart`; `cut` when it begins inside a paragraph, which is then on both pages) and `lay_out` gives each
page's `segments` and their `places` in the source text. `PrintedDafim` reads the file the first time one of the
three is asked for, into `Tractate`s numbered by daf, so `tractate_page` in `app/reader.py` serves them as it does
the Bavli's; the Yerushalmi's and the Mishnah's own datasets are not loaded for it. They are not in the Bavli's
`Corpus`, so a search does not find them twice.

- `GET /api/daf` adds `source` (`book`, `he`, `en`), `places` (a location per segment) and `commentaries`.
- `GET /api/tractates?book=bavli` lists them apart, in `printedDafim`, each with `after` (the tractate it follows
  in print) and `commentaries`; `withPrintedDafim` in `static/app.js` puts them in the reader's list.
- `GET /api/commentary` answers for Kinnim and Middot with the Mishnah's commentaries (`mishnah_commentary_on_page`).

In `static/app.js`, `printedDaf()` is the page or tractate on screen when it is one of these: it decides the
commentaries, the views offered (`effectiveReaderView`) and the scan (`scanUrl`). `placeLabel` puts the chapter and
mishnah over the first paragraph of each, and `drawTitlesByPlace` the titles of `mishnah-titles.json`. On two days
of the Daf Yomi the next tractate begins on the same daf (Kinnim on Meilah 22, Tamid on Kinnim 25):
`secondDayPosition` gives it, and the day shows a second button (`#calendar-day-open-second`).

`SIDES_WITHOUT_GEMARA` in `app/reader.py` lists a side that is all Tosafot in the print (Nazir 33b): a page with no
segments between its neighbours, for which `renderSideWithoutGemara` shows a message and a button to the next side.

## `app/feedback.py` — feedback as a GitHub issue

`FeedbackReport` is the validated form; `FeedbackConfig.from_environ` reads
`FEEDBACK_GITHUB_TOKEN` (a token that can only create issues; unset = feedback off) and
`FEEDBACK_GITHUB_REPO` (default: this app's repository; several apps can share one private
repository, because each issue's title and body name the app, taken from the default repository's name). `file_feedback` posts the issue with
`urllib` in a thread and raises `FeedbackNotConfiguredError` or `FeedbackDeliveryError`;
`main.py` turns those into 503 and 502, and never returns the token or GitHub's answer. The
visitor's text goes inside a code fence (`issue_payload`), so links and `@mentions` in it do nothing.
The optional email is written into the issue (also fenced) only where `FEEDBACK_GITHUB_REPO` is set
explicitly, which must name a private repository; with the default (this app's public repository)
it is dropped. `feedback_limiter` in `main.py` is separate from the API-wide limit.

## Reader tools — AI icons and the passage card, in `static/app.js`

The "AI" button beside the note button (`#reader-ai-toggle`) puts a small AI icon on every paragraph of the open page (`addAiIcons`, class `ai-open` on the page); tapping one calls `openFreeChat(passage)` with that paragraph's text (`aiPassage`, without the note and AI icons and the commentaries inside it). The chat window shows the passage it was opened about as a card at the top (`chatQuoteCard`, with "show more" and "remove from the question"); what is removed is not sent. `chatSelection` remembers the last selection for 15 seconds (`SELECTION_MEMORY_MS`), because a tap on a button clears a phone's selection before the click arrives, and uses it once. Where the page has no passages (a layout that is not split into them), the button opens the chat directly instead, like the one at the top of the page. The page information opens from the line under the title (`#reader-info`), not an icon.

## `static/drive-sync.js` — saved items to Google Drive

`DriveSync.create({clientId, prefix, store, validate, recents, onPulled, onRenewing})` returns `{configured, state, onStatus, preload, resume, renewOnGesture, connect, disconnect, changed, refreshIfStale, syncNow}`. `store` is `{listKept(), put(item), remove(id)}` over the saved-items IndexedDB; `validate(item)` rebuilds a downloaded item or throws. `onRenewing()` is called when a renewal or connect starts, and Google's sign-in window opens 2.5 s later (`NOTICE_MS`, inside the few seconds a browser allows after a tap), so the app can say why first. While the phase is `needsSignIn`, a strip at the top of the page (`#sync-renew`) says that a tap anywhere syncs again, and tapping the strip itself connects. A connected page loads Google's script at `resume()` even with a live token, and `armExpiry()` sets the phase to `needsSignIn` once the token is within `RENEW_AHEAD_MS` of expiring, so a page left open past the hour renews on the next tap without a reload.

- One Drive file per saved item in `appDataFolder`, named `item-<first 40 hex of SHA-256(id)>`; appProperties `sa` (the item's `savedAt`) and `del` (`"1"` for a tombstone, an empty file kept for 90 days).
- `reconcile(local, remote, ledger, now, deleted)` is pure: per item the newer `savedAt` wins; an item present only on Drive is pulled, and a tombstone is written only for an item the visitor deleted or unsaved here. The app tells `markDeleted(id)` (stored as `<prefix>:drive-deleted`, id → time, forgotten once Drive has been told) from `savedDelete`, the unsave buttons and the note box. An item that is merely missing here (the browser dropped this site's storage, a failed write) is never taken as a deletion: Drive's copy is brought back.
- The recent list travels as one small file per device, `recent-<16 hex>` (titles and places only, never page text, at most 120 entries, plus the ids the visitor hid and when). A device writes only its own file, so two devices cannot overwrite each other, but it reads its own file back too, and what it writes is the union of its entries and what the file already held (`mergeOwnRecents`), so a device whose storage was cleared gets its list back and never writes an empty one over it; `recents.receive({entries, hidden})` gets the union of the other devices' files (newest read time per id) and the app shows it beside its own recents, within the chosen limit, opening an entry from the server. `recents.own()` returns this device's `{entries, hidden}`; the file is rewritten only when its content changed (`<prefix>:drive-recent-sig`). A file untouched for 90 days is deleted. The device id is `<prefix>:drive-device`; the entries received are in `<prefix>:recent-remote` and the hidden ids in `<prefix>:recent-hidden`.
- A page's notes travel as one item each, `notes|<page key>` (`noteItemsForSync`, `putSyncedNotes`, `removeSyncedNotes` and `validSyncedNotes` in `static/app.js`), kept in `localStorage` under the notes key as before: the store adapter lists them beside the IndexedDB items, and the notes' `at` is the item's `savedAt`. Only the fields the notes use are taken from Drive.
- Apps that share a Google Cloud project share `appDataFolder`, so new files carry appProperties `app` (the `prefix`) and files marked with another app are ignored. Files from before the mark are read by all.
- Learned marks (`marks` option: the reader's done marks, their counts, the calendar's days, and the remembered and the chosen line of each book, `static/bookmarks.js`) travel as one file per device, `marks-<16 hex>`, holding every entry as `[when, value]`, a removed one with a `null` value; the newest of each entry wins (`noteMarks`, `syncMarks`). A store that is missing or unreadable removes nothing.
- Downloaded content is untrusted: `validate` failing leaves the item untouched and counts it in `state().skipped`.
- The access token lives in `localStorage` (`<prefix>:drive-token`) with its expiry, so a reload or a new visit within its hour stays connected. It is never uploaded, and it opens only this app's hidden Drive folder. A browser offers no silent renewal, so `renewOnGesture()` (called from every tap, `static/app.js`) asks for a new token from that tap once the current one has under 5 minutes left; with the account's email remembered (`<prefix>:drive-account`, sent as `login_hint`) Google skips its chooser and the window closes by itself. If the visitor closes that window the app stops asking until they tap the cloud (`connect`); the status then stays `needsSignIn` and the cloud crossed out. Google's script loads on `preload()` (settings opened) or `resume()` (already connected).
- Errors are `SyncError` with `code` `auth`, `network` or `drive`; the status phase is `off`, `signedOut`, `syncing`, `synced`, `needsSignIn` or `error`.

## `scripts/build_dataset.py` — corpus build

Build-time only; never imported by the running service.

| Function | Contract |
| --- | --- |
| `clean_segment(text)` | Strips Sefaria's display markup (`<big><strong>`, `<br>`, …) from one segment, then unescapes entities (`&lt;`) |
| `tractate_url(seder, name)` | Builds the export URL for one tractate |
| `fetch_tractate(entry)` | Downloads one tractate, derives `daf`/`amud` from Sefaria's flat `text` array index (`daf = index // 2 + 1`, `amud = "a" if even else "b"`), cleans and shapes its pages |
| `build_bavli()` | Fetches all 37 tractates (`ThreadPoolExecutor(max_workers=8)`), restores canonical order |
| `BookSpec` / `SPECS` | For each chaptered book: table-of-contents path, nesting depth, the exact Sefaria version, the licenses allowed, and the header strings; `keep_markup` keeps `<b>`/`<small>`/`<big>` (Steinsaltz), `archive` writes a zip read a tractate at a time |
| `clean_markup(text)` | Like `clean_segment` but keeps `<b>`, `<small>` and `<big>` (lower-cased, no attributes); filters tags again after unescaping, because the source has one broken tag written as escaped text |
| `write_archive(target, dataset)` | Writes a zip: `header.json` and one JSON member per tractate (named by its English title, which must be unique) |
| `toc_leaves(contents, path, skip)` | The texts under a category path in Sefaria's table of contents, in order; `KeyError` if the path is missing |
| `walk_sections(text, arity)` | Yields `(ref, segment)` with 1-based indices; `ValueError` if the text is not `arity` levels deep |
| `fetch_chaptered_tractate(spec, leaf)` | Fetches the chosen version file (not `merged.json`), stops if its license is not allowed, shapes the sections |
| `daf_ref(ref)` | A leading 1-based daf index to `daf, amud` (index 1 is 1a, 3 is 2a); used for Rashi |
| `build_chaptered_book(spec)` | Builds Mishnah, Tosefta, Yerushalmi or Rashi; stops if tractate names repeat. A spec with `omit_disallowed` (Rashi) leaves out a tractate whose license is not allowed (`OmittedTractate`) and lists it under `omitted` in the dataset header; `tractate_licenses` (Rashi on Sanhedrin: CC-BY-SA) allows one named tractate another license and stores it as that tractate's `license` |
| `main(argv)` | `--book bavli` (default) / `mishnah` / `tosefta` / `yerushalmi` / `rashi` / `steinsaltz` / `tosafot`; writes the book's file under `data/` via `write_dataset` (header fields first, which `read_header` relies on) |

## Logging

Deliberately minimal: one `print` at boot reporting token/tractate counts.
No users to correlate, no request IDs, no aggregator to ship to. Structured
logging would be the right call the moment anything stateful or
multi-tenant arrives; today it would be ceremony.

## Test plan

Arrange–Act–Assert throughout, no mocking of the corpus itself.

| File | Targets |
| --- | --- |
| `tests/test_hebrew.py` | Every normalization primitive, including niqqud stripping (`strip_marks` keeps maqaf, finals and punctuation), maqaf as a separator, and the ט״ו/ט״ז gematria exception |
| `tests/test_search.py` | Index correctness, all four match kinds (exact, with-prefix, phrase, phrase-with-prefix), proximity, offset/limit pagination, and the HTTP surface via `TestClient` — status codes, the error contract, clamping |
| `tests/test_citation.py` | Ref packing, and the folio and chapter schemes' Hebrew/English/URL output |
| `tests/test_commentary.py` | A page's comments on the real Bavli and Rashi data, the pages and tractates that have none, and the errors; a display-only commentary's comments, whether a page lines up, and the dispatch between Rashi and the others |
| `tests/test_commentary_store.py` | Shaping a tractate member, reading a tractate from the real archive and the cache, and enabling commentaries from the environment |
| `tests/test_reader.py` | A page's text and its neighbours at the start, middle and end of a tractate (including one that begins on side b), the page range, every error, and the `/api/daf` and `/api/tractates` JSON on the real data, and a chapter of the Mishnah with its neighbours, every error, and the `/api/mishnah` JSON and chapter counts on the real data |
| `tests/test_dafyomi.py` | The cycle length and tractate names against the Bavli the app holds, the daf on the cycle's published boundary dates, every month length, and the `/api/dafyomi` shape and errors |
| `tests/test_mishnayomi.py` | The table's totals and names against the Mishnah book, the mishnayot on the cycle's published dates (start, end, restart, a chapter crossing, years before and after), months running on without a gap, and the `/api/mishnayomi` shape and errors |
| `tests/test_yerushalmiyomi.py` | Days on the published cycle's dates, Hebrew names, the Sefaria link, a resting day left out, months outside the data, and the `/api/yerushalmiyomi` shape and errors |
| `tests/test_hebcalcycles.py` | Amud Yomi sides and Daf-a-Week weeks, every covered day a real daf of its tractate, the library's tractate spellings, Perek Yomi names, months outside the file, and the three endpoints' shapes and errors |
| `tests/test_build_yerushalmi_yomi.py` | Reading a day of Sefaria's calendar (tractate, daf, ref), a resting day, the request URL, and retries (the network is faked) |
| `tests/test_mishnah_commentary.py` | Enabling commentaries from the environment, each archive's first mishna on the real data (opening on its words), a chapter past the end, the errors, and `/api/mishnah-commentary` and the Mishnah's entry in `/api/books` |
| `tests/test_printed_dafim.py` | Shekalim, Kinnim and Middot by daf on the real data: their pages, that they hold the source text whole and in order, their commentaries, and what the API answers for them |
| `tests/test_build_printed_dafim.py` | Laying paragraphs out by page, cut ones included, and that the shipped file is what the datasets give |
| `tests/test_books.py` | The registry and `ENABLED_BOOKS` parsing, per-book lazy loading under a lock, and every shipped dataset (header matches corpus, unique tractate names, no markup or entities left in the text) |
| `tests/test_build_dataset.py` | The build script's pure helpers: cleaning (with and without markup), the nested-text walk, table-of-contents lookup, and writing the zip |
| `tests/test_ai.py` | `build_prompt` (language, group/result/word caps, history order and cap) `build_chat_prompt` (page and selection context, caps, newest turns kept) and `POST /api/analyze/prompt` and `POST /api/chat/prompt` (success, invalid bodies including a visitor key, and that the old server-side AI endpoints are gone) — pure, no network |

`tests/conftest.py` enables all five books, so the real datasets load once per session and are shared by `test_search.py` and `test_books.py`. The real ~1.86M-token Bavli corpus is among them. The
trade is a startup cost for tests that exercise matching against genuine
text — `אביי` and `רבא` each turning up thousands of times is itself part of
what the tests assert — rather than a fixture that agrees with the
implementation by construction.

## `static/device-search.mjs` — search on the device

`native.js` sets `window.DEVICE_ANSWER`; `apiFetch` asks it first. `device-answer.js` answers `/api/search` (Hebrew), `/api/books` and `/api/tractates` for the four books in `DEVICE_BOOKS`, and returns `null` for everything else, which goes to the server. One book is held in memory at a time. A tractate is kept as its paragraphs and one string of normalized words, so a word, an ending or a phrase is a substring search; results keep `app/search.py`'s order. The two list files are written by `scripts/build_offline_api.py` from the settings in `render.yaml`.

The website uses the same engine for books the visitor saved (`static/saved-search.mjs`, settings, "search without internet"): the dataset is downloaded from `GET /api/books/{book}/dataset` into a cache of its own, with the book and tractate lists. `apiFetch` asks it only when the server can't be reached.
