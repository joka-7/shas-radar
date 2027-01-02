# High-level design — Shas Radar

What the system is, why it is shaped this way, and how a request flows
through it. Per-function detail is in [`LLD.md`](LLD.md); the file-by-file
map is in [`STRUCTURE.md`](STRUCTURE.md).

## Requirements

**Functional.** Given a Hebrew/Aramaic word, name, or phrase (up to 5,
comma/semicolon-separated, OR'd together), find every occurrence across all
37 tractates of the Babylonian Talmud and return it as KWIC (Keyword-In-
Context): a configurable window of words before and after the match, plus
the full surrounding paragraph on demand. A query matches three ways —
exact, with a Hebrew/Aramaic clitic prefix attached to the matched word, and
exact phrase (with the same prefix allowance on the phrase's first word
only). A word typed with niqqud finds only that vocalization (the other words of the query still match any). Every result carries an authoritative citation (tractate, daf, amud)
and a Sefaria deep link. A bonus proximity search finds two words within N
tokens of each other. The Bavli can also be read a page (daf side) at a time,
with Rashi and Steinsaltz beside it on demand and the neighbouring pages one step away. An optional AI feature ("find connections") looks for
what links a set of results the visitor has selected.

**Non-functional.**

- *No runtime network access for search.* The corpus (~1.86M words, all 37
  tractates) ships in the repository, so search itself has no upstream to be
  slow, rate-limited, or down. The one exception is the optional AI
  connections feature — see **Dynamic view**.
- *Cold start pays once.* Loading and indexing ~1.86M tokens runs at boot,
  not on the first visitor's search.
- *Memory-bounded.* The naive representation of the corpus (plain Python
  lists) overran a 512MB deploy target before the server even finished
  starting. `app/corpus.py` trades that for string interning and packed
  `array.array` columns — see **Data storage**. Measured on the real server:
  the Bavli alone is about 168MB, and the four enabled books (Bavli,
  Yerushalmi, Mishnah, Tosefta) about 247MB once each has been used.
  `ENABLED_BOOKS` is the switch: Rashi added about 137MB when it was held whole (all five books
  reached about 384MB, re-measured at 392MB); it is now read a tractate at a time (below), which
  removes that.
  Steinsaltz is held differently, since it is never searched: a tractate at a
  time from a zip, with no index, which measured about 26MB more (418MB); Tosafot
  is held the same way, and with both the process reached about 425MB.
- *Rashi is read a tractate at a time.* Indexing all 36 tractates cost about 140MB for the life
  of the process, and only Rashi's own search needs the index. `data/rashi.zip` holds a member
  per tractate (`write_archive`, as for Steinsaltz) and `app/archive_corpus.py` reads and indexes
  one when asked for it, which took a median 0.08s and at most 0.43s (Rashi on Shabbat) when
  measured, and keeps the last `MAX_CACHED_TRACTATES`. The price: Rashi is searched within one
  tractate (`GET /api/search` and `/api/proximity` need `tractate` for it and answer 400
  `tractate_required` without), and `/api/tractates` lists it from the archive header with
  `searchBy: "tractate"`. On the load test (10 visitors, 90% of searches on the Bavli) page reads
  went from 197 to 972 a minute, p95 from 2.4s to 0.3s, and nothing was refused.
- *Bounded, not just small.* The measurements above are a steady state; nothing used
  to stop the process growing past it. `app/memory_guard.py` now reads the resident
  size (`/proc/self/statm`) before each load of a book (`Book.expected_mb`) or a
  commentary tractate, and above `MEMORY_SOFT_LIMIT_MB` (420) drops the least recently
  used cached data first, commentary tractates before books and never the default
  book. Dropping an object only frees it to the allocator, so the guard follows each
  drop with `gc.collect()` and `malloc_trim(0)` (on the real data, deleting the Bavli left
  276MB resident until the trim brought it to 125MB). A load that would still pass
  `MEMORY_HARD_LIMIT_MB` (480) is first made to wait up to `MEMORY_WAIT_SECONDS` (5) for running
  requests to finish, because dropping a book from the cache frees nothing while a request still
  holds it, and then refused with a 503 and `Retry-After`, so one request fails instead of Render
  killing the process. The front end (`apiFetch` in `static/app.js`) tells this 503 (`code: "memory"`) apart from a sleeping server: it retries a GET twice (3 s, 6 s) under a "server is busy" notice, then shows `error.code.memory`. Each load in flight is counted as memory not yet resident, so
  simultaneous loads cannot all see the same room. `scripts/load_test.py` checks this under
  concurrent visitors (a 4-core machine, all five books and both commentaries enabled): with 10
  visitors, 90% of searches on the Bavli, peak 453MB, p95 2.5s and 2% of requests refused; with 20
  visitors the guard refuses many requests (up to most of them when books are chosen evenly) and
  RSS reached 479 to 486MB, past the 480MB hard limit, which a load already running can overshoot.
  The guard bounds memory but does not make five books fit 512MB for a crowd: a book dropped
  from the cache is not always returned to the OS (RSS stayed at 450MB with only the Bavli loaded),
  so the sure ways to serve more at once are fewer enabled books or a larger instance.
- *Two malloc arenas.* Most of that growth was not data. Measured on one core with the guard's
  limits raised out of the way, all five books loaded and idle took 249MB, yet 20 visitors drove
  the process to 576MB and 50 to 629MB; page reads alone reached 548MB. Sync endpoints run on a
  thread pool, glibc gives each thread its own malloc arena, and the memory freed after every
  commentary tractate is parsed (the cache keeps four of 37, so a random page usually misses)
  stays spread over them. `render.yaml` sets `MALLOC_ARENA_MAX=2`; with the production limits
  (420/480MB), all five books and both commentaries, the peak was 336MB at 20 visitors, 364MB at
  50 and 368MB at 100, with no refusals and no book dropped, at the same throughput. What limits
  a crowd now is CPU: at 100 visitors on one core, p95 of a page read was 6.2s.
  `MAX_CACHED_BOOKS` and `MAX_CACHED_TRACTATES` bound the caches by count as well
  (`app/lru.py`); `/api/health/memory` reports RSS, what is loaded and hit and
  eviction counts, to the operator only: the figures would tell an attacker how near the
  limit the container is, so they need the `HEALTH_TOKEN` secret (`app/operator_token.py`).
- *A guide that is only read.* On the first visit (not to someone who arrives by a link) the page offers a few short explanations, each in a card at the bottom of the screen, with a ring around the thing it is about: a passage, "⋯", the tabs, the settings. The page is scrolled so that the thing stands above the card; of a long passage only the first three lines are ringed. That is the short introduction. Its last card can go on to the long one: every topic in order, with the topic, its place among them and a way to skip it on each card. Stopped midway, it goes on later from the topic it was stopped at (`shas-radar:guide-stopped`). The settings have a row for each of the two, and one for the list to choose a single topic from. The guide stands in a modal dialog, so nothing under it can be tapped. Each explanation shows the view or the window it speaks of (`stage()`), with an example where the visitor has nothing of their own yet, and closes it before the next one; it marks, saves and sets nothing, and at the end the page is where it was. An AI chat that stood open under the settings makes room for it, and comes back with its conversation when the guide ends. What is said about an entry of "⋯" shows a picture of the open menu with that entry marked. The card is purple, a colour none of the three apps uses, so it is not taken for a part of the page. `static/guide.js` shows the steps and `static/guide-lessons.js` holds them, both shared by the three apps; `static/app.js` gives them what differs here. (An earlier guide had the visitor use the real buttons, and got stuck on any tap out of order.)
- *A new version without a second opening.* An installed app left open in the background goes on running its old code. When the visitor comes back, `static/fresh-copy.js` compares the scripts and styles it runs with the server's (at most every ten minutes) and loads the page again, in the same place: at once if nothing was touched yet, or else when the app is next left, and never while a window is open or something is being written (`pageInUse` in `static/app.js`).
- *One shape for every setting.* The settings are groups of rows (`.settings-card`, `.settings-row`): a setting that is on or off is a switch, a choice between a few things is one bar, and what is long (the books to save, the AI keys) is folded. Longer explanations wait behind one switch. The guide is the first row.
- *Installing always says how it stands.* `static/install-offer.js` (shared by the three apps) fills a row near the top of the settings and in the menu of the apps: "installed" where there is a sign of it, and otherwise a button, which installs where the browser offers to and where it does not, shows how to do it by hand once pressed. The signs are the page open as the installed app, the browser's `appinstalled` event (both remembered on the device, and forgotten when the browser offers to install again) and Chrome's `getInstalledRelatedApps()`. The last also answers for ot-va-ot and helech-va-ruach, on Android only and once their `assetlinks.json` lets this site ask; the manifest names them in `related_applications`, of which Chrome reads three. A bar, shown once on the third day of use, offers it too.
- *Sync without a server.* `static/drive-sync.js` copies what the visitor saved to the app's hidden Google Drive folder (scope `drive.appdata`) straight from the browser, when they connect it in the settings; `static/config.js`'s `GOOGLE_CLIENT_ID` turns it on. Nothing else is synced and no server of ours is involved.
- *Installable, and usable with a weak or no connection.* The service worker (`static/sw.js`)
  shows the cached shell when the network fails or takes over four seconds, counting an answer only
  once all of it has arrived. In `static/app.js` the lists of books and tractates are kept on the
  device (`fetchList`), a page read lately is shown after four seconds without an answer, and a
  request that never answers gives up after `WAKE_RETRY_BUDGET_MS`. A search needs the server
  unless its tractate was saved for searching.
- *An Android app from the same page.* `mobile/` packages `static/` with Capacitor and adds
  `mobile/src/native.js` (API address, Google sign-in, scheduled reminders); it calls the Render
  service from the origin `https://localhost`.
- *A CDN has nothing to wake.* The same `static/` directory is deployed
  twice (Render, alongside the API, and Vercel, standalone) so the page
  paints immediately on a cold Render instance instead of showing a blank
  screen for up to a minute. See **Dynamic view**.

## Static view

```mermaid
flowchart TD
    Browser["Browser<br/>static/index.html + app.js + i18n.js"]
    Vercel["Vercel<br/>static/ mirror, proxies /api/* and page addresses"]
    Main["app/main.py<br/>FastAPI: routing, CORS, validation, errors"]
    Search["app/search.py<br/>matching + KWIC shaping"]
    Books["app/books.py<br/>which books are enabled and loaded"]
    Reader["app/reader.py<br/>one page's text and its neighbours"]
    DafYomi["app/dafyomi.py<br/>the daf of the worldwide cycle on a date"]
    Store["app/commentary_store.py<br/>display-only commentary, a tractate at a time"]
    Citation["app/citation.py<br/>locations and citation schemes"]
    Corpus["app/corpus.py<br/>Tractate model + word index"]
    Hebrew["app/hebrew.py<br/>normalization primitives"]
    AI["app/ai.py<br/>optional AI connections"]
    Data[("data/shas.json.gz<br/>~1.86M words, 37 tractates, 5.1MB")]
    Build["scripts/build_dataset.py<br/>build-time only"]
    Sefaria[("Sefaria export<br/>William Davidson Edition text")]
    Vendor[("Gemini / OpenAI / Anthropic / Groq / local Ollama<br/>the visitor's own key")]

    Browser -->|"same origin (Render)"| Main
    Browser -->|"or via"| Vercel
    Vercel -->|"server-side proxy, no CORS"| Main
    Main --> Search
    Main --> Books
    Main -->|"GET /api/daf"| Reader
    Main -->|"GET /api/dafyomi"| DafYomi
    Reader --> Books
    Reader --> Corpus
    Main -->|"GET /api/commentary?commentary=steinsaltz"| Store
    Books --> Corpus
    Main -->|"POST /api/analyze/prompt<br/>(builds the prompt, no call)"| AI
    Search --> Corpus
    Search --> Hebrew
    Corpus --> Hebrew
    Corpus --> Citation
    Corpus -->|"each book read once, on first use"| Data
    Browser -.->|"browser-ai.js, visitor's own key:<br/>never through Main"| Vendor
    Build -.->|"regenerates, offline"| Data
    Sefaria -.->|"fetched by hand, not at runtime"| Build
```

The dotted edges are deliberate: `build_dataset.py` is run by a maintainer
to regenerate the corpus and is never invoked by the service, and the AI
call is made by the browser (`frontend/src/browserAi.ts`) with the
visitor's own key, after fetching the prompt from
`POST /api/analyze/prompt`. The service itself never leaves the process
at runtime and holds no AI key.

Module boundaries run one way — `main` → `books`/`search`/`reader`/`ai` → `corpus` →
`citation`/`hebrew` — and nothing calls back upward. `hebrew.py` is pure string
manipulation with no knowledge of the corpus or HTTP.

## Dynamic view

```mermaid
sequenceDiagram
    participant B as Browser
    participant V as Vercel (static mirror)
    participant M as main.py (Render)
    participant S as search.py
    participant C as Corpus (in memory)
    participant A as ai.py
    participant Vend as AI vendor (optional)

    B->>V: GET / (page paints immediately, nothing to wake)
    B->>V: GET /api/health (fires on load, starts waking Render)
    V->>M: proxied server-side -- same-origin from the browser's view
    Note over M: cold start: up to ~1 minute on Render's free tier
    B->>V: GET /api/search?q=...&before=&after=&limit=
    V->>M: retried with backoff for up to ~90s if the edge drops it
    M->>M: parse_queries() -- split on separators, validate Hebrew, cap at 5
    alt invalid
        M-->>B: 4xx {"error": "<hebrew>", "code": "<stable>"}
    else valid
        M->>S: search(corpus, queries, before, after, limit, tractate, offset)
        loop each query
            S->>C: by_word lookups (exact, with-prefix, phrase)
            C-->>S: token positions
            S->>S: serialize_match() -- KWIC window, citation, Sefaria link
        end
        S-->>M: {before, after, groups: [...]}
        M-->>B: 200 JSON
    end
    opt visitor checks >=2 results and asks for connections
        Note over B: history is empty on the first call; a follow-up<br/>question in the "continue chatting" dialog resends<br/>the whole exchange so far as history
        alt visitor has a key of their own
            B->>V: POST /api/analyze/prompt {groups, locale, history?}
            V->>M: proxied
            M->>A: build_prompt(groups, locale, history)
            M-->>B: 200 {system, messages}
            B->>Vend: browser-ai.js sends it with the visitor's key
            Vend-->>B: completion
        else no key
            B->>B: show AI settings + "ask an external AI" links
        end
    end
```

Reading a page is independent requests: `GET /api/daf` for the text, and one
`GET /api/commentary` per ticked commentary (Rashi, Steinsaltz, Tosafot) for the same page.
The browser asks only for the ones the visitor has ticked, so a page paints
without waiting on them.

Matching never scans the whole ~1.86M-token corpus for the common cases:
`Tractate.build_index()` builds `by_word` (normalized word → positions, a
`WordIndex` of flat arrays), so exact-word lookups are binary searches. The attached-prefix modes (`find_with_
prefix`, `find_phrase_with_prefix`) need every word that ends with the searched
word; `WordIndex` keeps its word ids sorted by reversed spelling, so those words
form one run found by binary search instead of a scan of the vocabulary. Measured
in-process on the full Bavli, this took the median search request from 53 ms to
11 ms, for 4 bytes more per distinct word (about 2.6 MB across all books).

The Render-cold-start problem is why the frontend is deployed twice rather
than once: served only from Render, the *page itself* would wait on the
wake, showing a blank screen. Served from Vercel, the page paints while its
own first API call starts Render waking in the background.

## Data storage

There is no database, cache, or blob store. The stores are the dataset files
under `data/`: `shas.json.gz` (the Bavli, ~5.3 MB, all 37 tractates) and one
per other book (`yerushalmi`, `mishnah`, `tosefta`; ~3 MB together), each decompressed and indexed
into process memory at startup by `BookLibrary.corpus()`, which keeps one
instance so every request shares it. Other enabled books are read the first
time a request asks for one and then stay resident until `MAX_CACHED_BOOKS` or the
memory guard drops the least recently used (the default book is pinned); a book
dropped is read again on its next request, which costs 0.5 to 5 seconds.

`printed-dafim.json.gz` (~70 KB) is Shekalim, Kinnim and Middot laid out by the daf of the printed Shas,
from the Yerushalmi's and the Mishnah's text; `app/printed_dafim.py` reads it when one of them is opened.

`steinsaltz.zip` (~12 MB) and `tosafot.zip` (~5 MB) are the stores that are not loaded that way: each is a
zip with a member per tractate, `CommentaryStore` opens it and reads one member
when a page of that tractate is asked for, and keeps the last `MAX_CACHED_TRACTATES` (four) in memory.

In memory, `Tractate` trades the naive representation (four plain Python
lists per tractate) for two things, both keyed off the fact that a token
stream is highly repetitive (fewer than 7% of normalized forms are
distinct):

- `sys.intern()` on every token string, so ~1.86M entries collapse to
  sharing far fewer actual string objects.
- `array.array` instead of a plain list for the purely-numeric columns
  (each paragraph's packed location in `segment_refs`, and word positions in `by_word`),
  trading a Python object + pointer per entry for a few raw bytes.
- One flat positions array per tractate behind `by_word`, not one small array
  object per distinct word: that per-word overhead (about 100 bytes) was larger
  than the positions themselves, since over half the distinct words occur once.
  Moving to the flat layout cut the server's memory by about 100MB with every
  book loaded (488MB to 384MB), with byte-identical search results.

Together this holds the corpus in a bit over a third of the naive memory
footprint — the difference between fitting a 512MB deploy target and not.

The data is immutable and versioned by the `source`/`license` fields inside
the file itself, reported by `/api/health`. Backup and DR are therefore the
git repository: the corpus is a tracked artifact, and recovering the
service is redeploying the image.

## Configuration and secrets

Search itself needs no configuration beyond `$PORT` (supplied by the
platform), `ALLOWED_ORIGINS` (the CORS allowlist — a plain list of
hostnames, not a secret) and `ENABLED_BOOKS` (comma-separated book ids, default
`bavli`; a typo or a missing data file stops the server at startup).
`RATE_LIMIT_PER_MINUTE` and `RATE_LIMIT_BURST` (defaults 600 and 200; `0` turns the
limit off) set how many `/api/` requests one client may make before getting a 429 — see
[`LLD.md`](LLD.md). `FEEDBACK_GITHUB_TOKEN` (a secret: a token that can only create issues) and
`FEEDBACK_GITHUB_REPO` (default: this repository) turn on the in-app feedback form; without a token the
form says so and points to the email address. `HEALTH_TOKEN` is the server's one secret: it unlocks the memory
figures of `/api/health` and `/api/health/memory` (`app/operator_token.py`; at least 32
printable ASCII characters, set in the Render dashboard and never in the repository; unset,
the figures are never served). The
optional AI feature needs no server configuration: there is no server AI
key. A visitor's own key ("bring your own key") never reaches the server;
the browser sends it straight to the vendor, and `POST /api/analyze/prompt`
rejects unknown request fields — see
[`README.md`](../README.md#bring-your-own-key-per-visitor).

## Validation at the edge

All request validation happens in `main.py` before any search or AI call
runs, and every rejection carries a stable machine-readable `code` alongside
a Hebrew message, because the frontend keys its translated error text off
that code:

| Condition | Code |
| --- | --- |
| Empty or whitespace-only query | `empty` |
| No Hebrew letters in a query | `invalid_query` |
| More than `MAX_QUERIES` (5) | `too_many` |
| An analysis request body with an unknown field (e.g. an API key) | 422 (pydantic) |

`before`/`after`/`limit`/`offset` are clamped (not rejected) to their
allowed ranges inside `search()`, so a caller passing anything gets a sane
result back rather than a 4xx.

## Integration-test strategy

`tests/test_search.py` and `tests/test_hebrew.py` run against the real
committed corpus rather than a fixture — the point of most of them is that
the actual Talmud gives the expected answer. `tests/test_ai.py` covers the
prompt the server builds for the AI feature; the server makes no AI call,
so the suite never needs a network or an API key; see
[`LLD.md`](LLD.md#test-plan) for the full breakdown. CI enforces a 95%
coverage floor, set just under the measured ~97% so it ratchets rather than
fails on arrival.
