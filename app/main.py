"""FastAPI application.

Serves the JSON search API and, from ``static/``, the mobile web UI.

Historically those were always the same origin, so CORS never came up. The UI
is now *also* deployed to Vercel (see ``static/config.js`` for why -- in short,
a CDN has nothing to wake, so the page paints while this service is still
starting), which makes that copy cross-origin. Both deployments are served from
the same ``static/`` directory and the same routes below; the only difference is
the CORS allowlist a cross-origin caller has to pass.
"""

from __future__ import annotations

import logging
import os
import re
import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, Header, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from . import ai
from .access_log import hide_visitor_details
from .archive_corpus import ArchiveCorpus, CorpusView, TractateScopeRequiredError
from .body_limit import BodyLimitMiddleware
from .books import DEFAULT_BOOK, BookLibrary, UnknownBookError
from .client_errors import ClientErrorReport, log_client_error
from .commentary import NoCommentaryError, UnknownTractateError, commentary_for_page
from .commentary_store import CommentaryStores, UnknownCommentaryError
from .corpus import Corpus, Tractate
from .dafyomi import FIRST_SUPPORTED_DAY, month_days
from .feedback import (
    FeedbackConfig,
    FeedbackDeliveryError,
    FeedbackNotConfiguredError,
    FeedbackReport,
    file_feedback,
)
from .gemara_search import (
    EnglishSearchError,
    EnglishSearchIndex,
    empty_group,
    english_group,
    query_words,
)
from .gemara_translation import GemaraTranslation
from .health import memory_report
from .hebcalcycles import PerekDay, avot_month, perek_month
from .hebcalcycles import bavli_month as bavli_cycle_month
from .hebcalcycles import first_day as hebcal_first_day
from .hebcalcycles import last_day as hebcal_last_day
from .memory_guard import MemoryGuard, MemoryPressureError
from .mishnah_commentary import (
    MishnahCommentaryStores,
    UnknownMishnahCommentaryError,
    mishnah_commentary_on_chapter,
)
from .mishnayomi import FIRST_SUPPORTED_DAY as MISHNA_FIRST_DAY
from .mishnayomi import month_days as mishna_month_days
from .operator_token import operator_token_from_environ, presents_operator_token
from .page_meta import CHAPTER_BOOKS, PageMeta, daf_meta, mishnah_meta, render_page
from .printed_dafim import (
    PrintedDafim,
    PrintedTractate,
    commentaries_on_printed,
    mishnah_commentary_on_page,
)
from .rate_limit import (
    RateLimitConfig,
    RateLimiter,
    client_address,
    hop_address,
    retry_after_header,
)
from .reader import (
    NotChapteredBookError,
    NotPagedBookError,
    PageNotFoundError,
    TractateNotFoundError,
    chapter_numbers,
    chapter_text,
    page_json,
    page_range,
    page_text,
    tractate_page,
)
from .search import (
    DEFAULT_CONTEXT,
    DEFAULT_LIMIT,
    MAX_CONTEXT,
    MAX_LIMIT,
    MIN_CONTEXT,
    find_proximity,
    search,
)
from .search import (
    Query as SearchQuery,
)
from .yerushalmiyomi import first_day as yerushalmi_first_day
from .yerushalmiyomi import last_day as yerushalmi_last_day
from .yerushalmiyomi import month_days as yerushalmi_month_days

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"

# A term separator, same convention as פסוק לשם: comma (Latin or Arabic) or
# semicolon separates independent OR-searched terms.
SEPARATORS = ",،;"
MAX_QUERIES = 5


# Built at import, so a bad ENABLED_BOOKS or a missing data file stops the
# server at startup rather than failing a visitor's request.
# The guard's evictors run in registration order: the commentary tractates (a few MB, quick to
# read again) go before a whole book (tens of MB, seconds to load).
memory_guard = MemoryGuard.from_environ(os.environ)
commentary_stores = CommentaryStores.from_environ(os.environ, memory_guard)
mishnah_commentary_stores = MishnahCommentaryStores.from_environ(os.environ, memory_guard)
library = BookLibrary.from_environ(os.environ, memory_guard)
operator_token = operator_token_from_environ(os.environ)
gemara_translation = GemaraTranslation()
printed_dafim = PrintedDafim()
english_index = EnglishSearchIndex()


logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Load and index the default book at boot, rather than on the first request."""
    corpus = library.corpus(library.default)
    # uvicorn configures only its own loggers; without this the app's INFO lines are dropped.
    logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s: %(message)s")
    hide_visitor_details()
    logger.info("Loaded %s tokens from %d tractates.", f"{len(corpus):,}", len(corpus.tractates))
    yield


app = FastAPI(
    title="Shas Radar",
    description=(
        "Search the Babylonian Talmud for words, names, and phrases with surrounding context."
    ),
    version="1.0.0",
    lifespan=lifespan,
)


# Innermost, so that a refused request still counts against the rate limit and carries the
# CORS and security headers.
app.add_middleware(BodyLimitMiddleware)

# Registered before CORS and the security headers so that they wrap it: a refused
# request still carries both. Only the API is limited; the page and its assets are not.
rate_limit_config = RateLimitConfig.from_environ(os.environ)
rate_limiter = RateLimiter(rate_limit_config, time.monotonic)
# A looser limit per last proxy address, which holds back a caller who forges a new
# first X-Forwarded-For entry on every request (app/rate_limit.py).
hop_limiter = RateLimiter(rate_limit_config.for_hops(), time.monotonic)


@app.middleware("http")
async def limit_api_rate(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Answer 429, with Retry-After, to a client past its share of API requests."""
    if not request.url.path.startswith("/api/"):
        return await call_next(request)
    peer = request.client.host if request.client else None
    forwarded_for = request.headers.get("x-forwarded-for")
    wait = rate_limiter.retry_after(client_address(forwarded_for, peer))
    # Only behind a proxy: there the last entry is the proxy's, not the caller's.
    if wait == 0 and forwarded_for:
        wait = hop_limiter.retry_after(hop_address(forwarded_for, peer))
    if wait > 0:
        return JSONResponse(
            status_code=429,
            headers={"Retry-After": retry_after_header(wait)},
            content={"error": "Too many requests; try again shortly.", "code": "rate_limited"},
        )
    return await call_next(request)


# Who may call this API from a browser on another origin.
#
# An explicit allowlist rather than "*", so an unrelated page can't use this
# API through its visitors' browsers. allow_credentials stays False -- this
# API has no cookies and no auth, so there is nothing for a credentialed
# cross-origin request to carry, and leaving it off is what lets the
# allowlist stay this simple.
#
# Override in the Render dashboard (ALLOWED_ORIGINS, comma-separated) when the
# frontend moves to a custom domain.
DEFAULT_ALLOWED_ORIGINS = (
    "https://shas-radar.vercel.app,https://localhost,http://localhost:3000,http://127.0.0.1:3000"
)

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    # Vercel gives every branch and every deploy its own preview hostname, so
    # those can't be listed one by one. Anchored at both ends, and to this
    # project's name, so it matches this app's previews and nothing else.
    allow_origin_regex=r"https://shas-radar-[a-z0-9-]+\.vercel\.app",
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
    allow_credentials=False,
    # Cache the preflight, so POST /api/analyze/prompt doesn't pay an extra
    # round trip on every call. Only that POST triggers one at all -- the GET endpoints
    # send no custom headers, so they are "simple" requests.
    max_age=3600,
)


@app.middleware("http")
async def no_cache_static_assets(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Force revalidation on every load of the page and its static assets.

    Without this, a browser (or an intermediate cache) holding a cached copy
    of e.g. app.js from before a deploy can go on serving it indefinitely,
    since the URL never changes. "no-cache" still lets the browser keep its
    copy -- it just has to check with the server first (a cheap conditional
    request), so a change always takes effect on the very next load.
    """
    response = await call_next(request)
    path = request.url.path
    if path == "/" or path.endswith((".html", ".js", ".css")):
        response.headers["Cache-Control"] = "no-cache"
    return response


# The page keeps the visitor's AI keys and Google Drive token in localStorage, so no
# script but ours may run on it: scripts come only from this origin and Google's
# sign-in. Styles may be inline because the page injects <style> (the HTML exports,
# and the vendored daf renderer in shas-radar). connect-src stays open to any https
# origin and to localhost, because the AI settings take any provider's address,
# Ollama on this machine included. vercel.json sends the same headers for the copy
# on Vercel; a test keeps the two equal.
CONTENT_SECURITY_POLICY = "; ".join(
    [
        "default-src 'self'",
        "script-src 'self' https://accounts.google.com/gsi/client",
        "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
        "font-src 'self'",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
        "frame-src https://accounts.google.com/gsi/",
        "worker-src 'self'",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ]
)

SECURITY_HEADERS = {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
}


@app.middleware("http")
async def security_headers(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Send ``SECURITY_HEADERS`` with every response, the API's included."""
    response = await call_next(request)
    response.headers.update(SECURITY_HEADERS)
    return response


def error(code: str, message: str) -> dict[str, str]:
    return {"code": code, "message": message}


def corpus_for(book: str) -> Corpus | ArchiveCorpus:
    """The corpus for a request's ``book``, or a 400 if there is no such book."""
    try:
        return library.corpus(book)
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None


def searchable(book: str, tractate: str | None) -> Corpus | CorpusView:
    """What a search of ``book`` runs over: the book, or the one tractate for a book that is
    read a tractate at a time (Rashi). A 400 for an unknown book or tractate, or for a book
    that needs a tractate and was given none.
    """
    corpus = corpus_for(book)
    if not isinstance(corpus, ArchiveCorpus):
        return corpus
    try:
        return corpus.scoped(tractate)
    except TractateScopeRequiredError:
        raise HTTPException(
            status_code=400,
            detail=error(
                "tractate_required",
                "החיפוש בספר זה נעשה בתוך מסכת אחת; יש לבחור מסכת",
            ),
        ) from None
    except LookupError:
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת בספר")
        ) from None


def split_terms(raw: str) -> list[str]:
    """The independent terms of a search box's text; a 400 if there are none or too many."""
    for separator in SEPARATORS[1:]:
        raw = raw.replace(separator, SEPARATORS[0])
    parts = [part.strip() for part in raw.split(SEPARATORS[0]) if part.strip()]

    if not parts:
        raise HTTPException(
            status_code=400, detail=error("empty", "יש להזין מילה, שם או ביטוי לחיפוש")
        )
    if len(parts) > MAX_QUERIES:
        raise HTTPException(
            status_code=400,
            detail=error("too_many", f"אפשר לחפש עד {MAX_QUERIES} מונחים בבת אחת"),
        )
    return parts


def parse_queries(raw: str) -> list[SearchQuery]:
    parts = split_terms(raw)
    try:
        return [SearchQuery.parse(part) for part in parts]
    except ValueError:
        raise HTTPException(
            status_code=400, detail=error("invalid_query", "יש להזין טקסט באותיות עבריות")
        ) from None


@app.get("/api/health")
def health(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    """Liveness check that also reports what corpus is loaded.

    ``commit`` echoes Render's own RENDER_GIT_COMMIT env var (set
    automatically on every deploy) so the footer can show which commit is
    actually running -- a plain, unambiguous way to tell whether a given
    fix has really been deployed, rather than inferring it from behavior.
    ``memory`` is added only for the operator (app/operator_token.py).
    """
    corpus = library.corpus(library.default)
    report: dict[str, Any] = {
        "status": "ok",
        "words": len(corpus),
        "tractates": len(corpus.tractates),
        "source": corpus.source,
        "license": corpus.license,
        "books": [book.id for book in library.books()],
        "loadedBooks": [book.id for book in library.books() if library.is_loaded(book.id)],
        "commit": os.environ.get("RENDER_GIT_COMMIT", "dev")[:7],
    }
    if presents_operator_token(authorization, operator_token):
        report["memory"] = memory_report(
            memory_guard, library, commentary_stores, mishnah_commentary_stores
        )
    return report


@app.get("/api/health/memory")
def health_memory(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    """Process memory against its limits, what is loaded, and cache hit and eviction counts.

    Unlike ``/api/health`` this loads nothing, so it is safe to poll on a small container.
    Served only to the operator (app/operator_token.py); anyone else gets a 404.
    """
    if not presents_operator_token(authorization, operator_token):
        raise HTTPException(status_code=404)
    return memory_report(memory_guard, library, commentary_stores, mishnah_commentary_stores)


def commentaries_on(book_id: str) -> list[dict[str, str]]:
    """Every enabled commentary on a book's pages, the searchable one (Rashi) first."""
    listed = [
        {"id": searchable.id, "he": searchable.he, "en": searchable.en}
        for searchable in [library.commentary_for(book_id)]
        if searchable
    ]
    stored = [
        {"id": info.id, "he": info.he, "en": info.en}
        for info in commentary_stores.for_book(book_id)
    ]
    # The Mishnah's own commentaries are keyed by chapter and mishna, not by page.
    if book_id == "mishnah":
        stored += [
            {"id": info.id, "he": info.he, "en": info.en}
            for info in mishnah_commentary_stores.infos()
        ]
    return listed + stored


@app.get("/api/mishnah-commentary")
def mishnah_commentary_endpoint(
    tractate: str = Query(..., description="Tractate of the Mishnah, by Hebrew name"),
    chapter: int = Query(..., ge=1, le=65535, description="Chapter number"),
    commentary: str = Query(..., description="Which commentary, from /api/books"),
) -> dict[str, Any]:
    """A commentary's comments on each mishna of one chapter of the Mishnah."""
    try:
        found = mishnah_commentary_on_chapter(
            library, mishnah_commentary_stores, commentary, tractate, chapter
        )
    except UnknownMishnahCommentaryError:
        raise HTTPException(
            status_code=400, detail=error("unknown_commentary", "הפירוש המבוקש אינו קיים")
        ) from None
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except TractateNotFoundError:
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת")
        ) from None
    except NotChapteredBookError:
        raise HTTPException(
            status_code=400, detail=error("not_chaptered", "הספר אינו ממוספר לפי פרקים")
        ) from None
    return found.as_dict()


@app.get("/api/books/{book}/dataset")
def book_dataset_endpoint(book: str) -> FileResponse:
    """A searchable book's file as stored, for a visitor who saves it to search with no network."""
    try:
        found = library.book(book)
    except UnknownBookError:
        found = None
    if found is None or found.is_archive:
        raise HTTPException(status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים"))
    return FileResponse(found.data_path, media_type="application/gzip")


@app.get("/api/books")
def books_endpoint() -> dict[str, Any]:
    """The enabled books and what each one is, without loading any of them."""
    books = []
    for book in library.books():
        header = library.header(book.id)
        books.append(
            {
                "id": book.id,
                "he": book.he,
                "en": book.en,
                "citationScheme": header["citationScheme"],
                "tractates": header["tractateCount"],
                "source": header["source"],
                "textSource": header["textSource"],
                "license": header["license"],
                "loaded": library.is_loaded(book.id),
                "commentary": commentary.id
                if (commentary := library.commentary_for(book.id))
                else None,
                "commentaries": commentaries_on(book.id),
            }
        )
    return {"default": library.default, "books": books}


@app.get("/api/commentary")
def commentary_endpoint(
    tractate: str = Query(..., description="Tractate of the book, by Hebrew name"),
    daf: int = Query(..., ge=1, le=65535, description="Page number"),
    amud: Literal["a", "b"] = Query(..., description="Side of the page"),
    book: str = Query(DEFAULT_BOOK, description="The book whose page it is; see /api/books"),
    commentary: str | None = Query(
        None, description="Which commentary, from /api/books; Rashi when omitted"
    ),
) -> dict[str, Any]:
    """A commentary (Rashi, unless another is named) on one page of a book."""
    ref = (daf, 0 if amud == "a" else 1)
    try:
        if commentary and (printed := printed_tractate(book, tractate)):
            return mishnah_commentary_on_page(printed, mishnah_commentary_stores, commentary, ref)
        page = commentary_for_page(library, commentary_stores, book, tractate, *ref, commentary)
    except (UnknownCommentaryError, UnknownMishnahCommentaryError):
        raise HTTPException(
            status_code=400, detail=error("unknown_commentary", "הפירוש המבוקש אינו קיים")
        ) from None
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except NoCommentaryError:
        raise HTTPException(
            status_code=400, detail=error("no_commentary", "אין פירוש זמין לספר זה")
        ) from None
    except UnknownTractateError:
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת")
        ) from None
    return page.as_dict()


def printed_tractate(book: str, tractate_he: str) -> PrintedTractate | None:
    """The tractate the Bavli's print has and its dataset does not, or ``None`` for any other."""
    return printed_dafim.by_name(tractate_he) if book == DEFAULT_BOOK else None


@app.get("/api/daf")
def daf_endpoint(
    tractate: str = Query(..., description="Tractate of the book, by Hebrew name"),
    daf: int = Query(..., ge=1, le=65535, description="Page number"),
    amud: Literal["a", "b"] = Query(..., description="Side of the page"),
    book: str = Query(DEFAULT_BOOK, description="The book to read; see /api/books"),
) -> dict[str, Any]:
    """The text of one page of a book, for reading it straight through."""
    ref = (daf, 0 if amud == "a" else 1)
    try:
        if printed := printed_tractate(book, tractate):
            page = tractate_page(library.book(book), printed.tractate, *ref)
            return {
                **page.as_dict(),
                **printed.source_json(ref),
                "commentaries": commentaries_on_printed(printed, mishnah_commentary_stores),
            }
        page = page_text(library, book, tractate, *ref)
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except TractateNotFoundError:
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת")
        ) from None
    except NotPagedBookError:
        raise HTTPException(
            status_code=400, detail=error("not_paged", "הספר אינו ממוספר לפי דפים")
        ) from None
    except PageNotFoundError:
        raise HTTPException(
            status_code=400, detail=error("page_not_found", "אין טקסט בעמוד המבוקש")
        ) from None
    return page.as_dict()


@app.get("/api/daf/translation")
def daf_translation_endpoint(
    tractate: str = Query(..., description="Tractate of the book, by Hebrew name"),
    daf: int = Query(..., ge=1, le=65535, description="Page number"),
    amud: Literal["a", "b"] = Query(..., description="Side of the page"),
    book: str = Query(DEFAULT_BOOK, description="The book to read; see /api/books"),
) -> dict[str, Any]:
    """The English of one page, a string for each Hebrew segment; empty where there is none."""
    try:
        found = library.corpus(library.book(book).id).tractate_by_name(tractate)
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    if found is None:
        if printed_tractate(book, tractate):
            return {"license": None, "segments": []}
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת")
        )
    page = gemara_translation.page(found.en, daf, 0 if amud == "a" else 1)
    if page is None:
        return {"license": None, "segments": []}
    return {"license": page.license, "segments": list(page.segments)}


@app.get("/api/mishnah")
def mishnah_endpoint(
    tractate: str = Query(..., description="Tractate of the book, by Hebrew name"),
    chapter: int = Query(..., ge=1, le=65535, description="Chapter number"),
    book: str = Query("mishnah", description="The book to read; see /api/books"),
) -> dict[str, Any]:
    """The text of one chapter of the Mishnah, for reading it straight through."""
    try:
        page = chapter_text(library, book, tractate, chapter)
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except TractateNotFoundError:
        raise HTTPException(
            status_code=400, detail=error("unknown_tractate", "המסכת המבוקשת אינה קיימת")
        ) from None
    except NotChapteredBookError:
        raise HTTPException(
            status_code=400, detail=error("not_chaptered", "הספר אינו ממוספר לפי פרקים")
        ) from None
    except PageNotFoundError:
        raise HTTPException(
            status_code=400, detail=error("page_not_found", "אין טקסט בפרק המבוקש")
        ) from None
    return page.as_dict()


@app.get("/api/tractates")
def tractates_endpoint(
    book: str = Query(DEFAULT_BOOK, description="Book id; see /api/books"),
) -> dict[str, Any]:
    """A book's tractate list, grouped by seder, for the UI's filter picker."""
    corpus = corpus_for(book)
    if isinstance(corpus, ArchiveCorpus):
        return {
            "tractates": [
                {
                    "he": e.he,
                    "en": e.en,
                    "sederHe": e.seder_he,
                    "sederEn": e.seder_en,
                    "words": None,
                    "chapters": None,
                    "pageRange": None,
                }
                for e in corpus.entries
            ],
            "searchBy": "tractate",
        }
    listed: dict[str, Any] = {"tractates": [tractate_json(t) for t in corpus.tractates]}
    if book == DEFAULT_BOOK:
        # Apart from the others: the reader opens them, but they are not in the book's search.
        listed["printedDafim"] = [
            {
                **tractate_json(printed.tractate),
                "words": printed.words,
                "after": printed.after,
                "commentaries": commentaries_on_printed(printed, mishnah_commentary_stores),
            }
            for printed in printed_dafim.tractates
        ]
    return listed


def tractate_json(tractate: Tractate) -> dict[str, Any]:
    """One tractate as ``GET /api/tractates`` lists it."""
    pages = page_range(tractate)
    return {
        "he": tractate.he,
        "en": tractate.en,
        "sederHe": tractate.seder_he,
        "sederEn": tractate.seder_en,
        "words": len(tractate),
        "chapters": len(chapter_numbers(tractate)) or None,
        "pageRange": (
            {"first": page_json(pages[0]), "last": page_json(pages[1])} if pages else None
        ),
    }


def has_dafim(tractate_he: str) -> bool:
    """Whether the reader has the dafim of a tractate of the Daf Yomi cycle."""
    bavli = library.corpus(DEFAULT_BOOK)
    return (bavli.tractate_by_name(tractate_he) or printed_dafim.by_name(tractate_he)) is not None


@app.get("/api/dafyomi")
def dafyomi_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """The Daf Yomi of every day of a month, for the calendar."""
    year, number = (int(part) for part in month.split("-"))
    try:
        days = month_days(year, number)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=error("month_out_of_range", f"החישוב זמין מ-{FIRST_SUPPORTED_DAY}"),
        ) from None
    return {
        "month": month,
        "days": [
            {
                "date": day.date.isoformat(),
                "tractate": {"he": day.tractate.he, "en": day.tractate.en},
                "daf": day.daf,
                "inBavli": has_dafim(day.tractate.he),
            }
            for day in days
        ],
    }


@app.get("/api/mishnayomi")
def mishnayomi_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """The Mishna Yomi of every day of a month, for the calendar."""
    year, number = (int(part) for part in month.split("-"))
    try:
        days = mishna_month_days(year, number)
        corpus = library.corpus("mishnah")
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=error("month_out_of_range", f"החישוב זמין מ-{MISHNA_FIRST_DAY}"),
        ) from None
    names = {t.en.removeprefix("Mishnah "): {"he": t.he, "en": t.en} for t in corpus.tractates}
    return {
        "month": month,
        "days": [
            {
                "date": day.date.isoformat(),
                "mishnayot": [
                    {
                        "tractate": names[ref.tractate],
                        "chapter": ref.chapter,
                        "mishnah": ref.mishnah,
                    }
                    for ref in day.mishnayot
                ],
            }
            for day in days
        ],
    }


@app.get("/api/yerushalmiyomi")
def yerushalmiyomi_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """The Yerushalmi Yomi of every day of a month, for the calendar."""
    year, number = (int(part) for part in month.split("-"))
    try:
        days = yerushalmi_month_days(year, number)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=error(
                "month_out_of_range",
                f"הלוח זמין מ-{yerushalmi_first_day()} עד {yerushalmi_last_day()}",
            ),
        ) from None
    return {
        "month": month,
        "days": [
            {
                "date": day.date.isoformat(),
                "tractate": {"he": day.tractate_he, "en": day.tractate_en},
                "daf": day.daf,
                "ref": day.ref,
                "sefariaUrl": day.sefaria_url,
            }
            for day in days
        ],
    }


def _hebcal_month_range_error() -> HTTPException:
    return HTTPException(
        status_code=400,
        detail=error(
            "month_out_of_range", f"הלוח זמין מ-{hebcal_first_day()} עד {hebcal_last_day()}"
        ),
    )


def bavli_cycle_response(cycle: str, month: str, with_side: bool) -> dict[str, Any]:
    """A month of a Bavli cycle read from the exported table, shaped like ``/api/dafyomi``."""
    year, number = (int(part) for part in month.split("-"))
    try:
        days = bavli_cycle_month(cycle, year, number)
    except ValueError:
        raise _hebcal_month_range_error() from None
    return {
        "month": month,
        "days": [
            {
                "date": day.date.isoformat(),
                "tractate": {"he": day.tractate.he, "en": day.tractate.en},
                "daf": day.daf,
                "inBavli": has_dafim(day.tractate.he),
                **({"side": day.side} if with_side else {}),
            }
            for day in days
        ],
    }


@app.get("/api/dafweekly")
def dafweekly_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """The Daf-a-Week of every day of a month (each day shows its week's daf), for the calendar."""
    return bavli_cycle_response("dafWeekly", month, with_side=False)


@app.get("/api/amudyomi")
def amudyomi_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """Dirshu's Amud Yomi of every day of a month, for the calendar."""
    return bavli_cycle_response("amudYomi", month, with_side=True)


def mishnah_chapters_response(
    month: str, read_month: Callable[[int, int], list[PerekDay]]
) -> dict[str, Any]:
    """A month of a cycle of Mishnah chapters, as ``/api/perekyomi`` answers."""
    year, number = (int(part) for part in month.split("-"))
    try:
        days = read_month(year, number)
        corpus = library.corpus("mishnah")
    except UnknownBookError:
        raise HTTPException(
            status_code=400, detail=error("unknown_book", "הספר המבוקש אינו קיים")
        ) from None
    except ValueError:
        raise _hebcal_month_range_error() from None
    names = {t.en.removeprefix("Mishnah "): {"he": t.he, "en": t.en} for t in corpus.tractates}
    return {
        "month": month,
        "days": [
            {
                "date": day.date.isoformat(),
                "tractate": names[day.tractate],
                "chapter": day.chapter,
                "lastChapter": day.last_chapter,
            }
            for day in days
        ],
    }


@app.get("/api/perekyomi")
def perekyomi_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """The Perek Yomi (a chapter of the Mishnah) of every day of a month, for the calendar."""
    return mishnah_chapters_response(month, perek_month)


@app.get("/api/avot")
def avot_endpoint(
    month: str = Query(
        ..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="The Gregorian month, YYYY-MM"
    ),
) -> dict[str, Any]:
    """Pirkei Avot on the Shabbatot of summer, for the calendar (a month may have none)."""
    return mishnah_chapters_response(month, avot_month)


def english_search(
    raw: str, book: str, tractate: str | None, before: int, after: int, limit: int, offset: int
) -> dict[str, Any]:
    """A search in the English of the Gemara; only the Bavli has one, other books find nothing."""
    parts = split_terms(raw)
    if not all(query_words(part) for part in parts):
        raise HTTPException(
            status_code=400, detail=error("invalid_query", "Enter words in English letters")
        )
    corpus = corpus_for(book)
    before = max(MIN_CONTEXT, min(before, MAX_CONTEXT))
    after = max(MIN_CONTEXT, min(after, MAX_CONTEXT))
    limit = max(1, min(limit, MAX_LIMIT))
    offset = max(0, offset)
    try:
        groups = [
            english_group(english_index, corpus, part, before, after, limit, tractate, offset)
            if isinstance(corpus, Corpus) and corpus.book == DEFAULT_BOOK
            else empty_group(part)
            for part in parts
        ]
    except EnglishSearchError:
        raise HTTPException(
            status_code=503,
            detail=error("english_search_unavailable", "חיפוש באנגלית אינו זמין כעת"),
        ) from None
    return {"before": before, "after": after, "groups": groups}


@app.get("/api/search")
def search_endpoint(
    q: str = Query(..., description="One term, or several separated by a comma"),
    before: int = Query(
        DEFAULT_CONTEXT,
        description="Words of context before the match; clamped to the allowed range",
    ),
    after: int = Query(
        DEFAULT_CONTEXT,
        description="Words of context after the match; clamped to the allowed range",
    ),
    limit: int = Query(
        DEFAULT_LIMIT, description="Max results per group; clamped to the allowed range"
    ),
    tractate: str | None = Query(None, description="Restrict to one tractate (Hebrew name)"),
    book: str = Query(DEFAULT_BOOK, description="Book id to search; see /api/books"),
    offset: int = Query(
        0,
        description=(
            "Skip this many matches per group, for a group's own 'show more'; clamped to >= 0"
        ),
    ),
    lang: Literal["he", "en"] = Query(
        "he", description="'en' searches the English of the Gemara instead of the Hebrew text"
    ),
) -> dict[str, Any]:
    if lang == "en":
        return english_search(q, book, tractate, before, after, limit, offset)
    corpus = searchable(book, tractate)
    queries = parse_queries(q)
    return search(
        corpus,
        queries,
        before=before,
        after=after,
        limit=limit,
        tractate_filter=tractate,
        offset=offset,
    )


@app.get("/api/proximity")
def proximity_endpoint(
    a: str = Query(..., description="First word"),
    b: str = Query(..., description="Second word"),
    within: int = Query(6, ge=1, le=50, description="Maximum distance in words"),
    limit: int = Query(DEFAULT_LIMIT, ge=1, le=MAX_LIMIT),
    book: str = Query(DEFAULT_BOOK, description="Book id to search; see /api/books"),
    tractate: str | None = Query(
        None, description="Tractate by Hebrew name; required for a book searched by tractate"
    ),
) -> dict[str, Any]:
    """Bonus: find A and B occurring within `within` words of each other."""
    corpus = searchable(book, tractate)
    try:
        word_a = SearchQuery.parse(a).words_norm[0]
        word_b = SearchQuery.parse(b).words_norm[0]
    except (ValueError, IndexError):
        raise HTTPException(
            status_code=400, detail=error("invalid_query", "יש להזין שתי מילים באותיות עבריות")
        ) from None

    total, shown = find_proximity(corpus, word_a, word_b, within, limit)
    results = []
    for pair in shown:
        tr = pair["tractate"]
        lo, hi = sorted((pair["posA"], pair["posB"]))
        results.append(
            {
                "text": " ".join(tr.tokens_raw[lo : hi + 1]),
                "tractate": {"he": tr.he, "en": tr.en},
                "citation": tr.citation(lo),
                "sefariaUrl": tr.sefaria_url(lo),
            }
        )
    return {"total": total, "results": results}


class AnalyzeResultItem(BaseModel):
    """The subset of a search result the analysis prompt actually needs."""

    model_config = ConfigDict(str_max_length=2000)

    citation: str = ""
    before: str = ""
    match: str = ""
    after: str = ""


class AnalyzeGroup(BaseModel):
    model_config = ConfigDict(str_max_length=2000)

    query: str
    results: list[AnalyzeResultItem] = Field(default_factory=list, max_length=ai.MAX_TICKED_RESULTS)


class ChatTurn(BaseModel):
    """One prior turn of a follow-up conversation about an analysis answer.

    Sent back by the client on every follow-up question -- there is no
    server-side session, so the whole exchange since the initial answer
    (see ``AnalyzeBody.history``) rides along with each request, the same
    way the groups do. Never persisted past the request.
    """

    model_config = ConfigDict(str_max_length=2000)

    role: Literal["user", "assistant"]
    content: str


class AnalyzeBody(BaseModel):
    """One analysis turn: the search groups, the UI locale, and any follow-up history.

    Unknown fields are rejected, not ignored: an older client sent visitors'
    API keys in this body, and one still doing so must fail loudly rather
    than have the server accept them. Keys are used only by the browser now
    (see ``analyze_prompt_endpoint``).
    """

    model_config = ConfigDict(extra="forbid")

    # Same cap as a search's own comma-separated term limit (MAX_QUERIES) --
    # an analysis can never legitimately cover more groups than one search
    # response can contain.
    groups: list[AnalyzeGroup] = Field(min_length=1, max_length=MAX_QUERIES)
    locale: str = "he"
    # Empty on the first analysis of a set of groups; a follow-up question
    # in the "continue chatting" dialog resends everything said since (see
    # ChatTurn) so the model sees a coherent conversation, since nothing is
    # kept server-side between requests.
    history: list[ChatTurn] = Field(default_factory=list, max_length=ai.MAX_HISTORY_TURNS)


@app.post("/api/analyze/prompt")
def analyze_prompt_endpoint(body: AnalyzeBody) -> dict[str, Any]:
    """The exact prompt for an analysis, for the browser to send with the visitor's own key.

    No model call and no key: the browser calls the vendor directly (see
    app/ai.py's module docstring), so a visitor's key -- and the model's
    answer -- never reach this server.
    """
    prompt = ai.build_prompt(
        [g.model_dump() for g in body.groups],
        body.locale,
        [turn.model_dump() for turn in body.history],
    )
    return {"system": prompt.system, "messages": prompt.messages}


class ChatPage(BaseModel):
    """The page the visitor has open, as plain text, to ground a free chat in."""

    model_config = ConfigDict(extra="forbid")

    citation: str = Field(max_length=200)
    text: str = Field(max_length=20000)


class ChatBody(BaseModel):
    """One free-chat turn: the exchange so far (ending with the new question) and the open page.

    Unknown fields are rejected for the same reason as in ``AnalyzeBody``: a client must never be
    able to hand this server a key.
    """

    model_config = ConfigDict(extra="forbid")

    locale: str = "he"
    page: ChatPage | None = None
    selection: str = Field(default="", max_length=4000)
    history: list[ChatTurn] = Field(min_length=1, max_length=ai.MAX_HISTORY_TURNS)


@app.post("/api/chat/prompt")
def chat_prompt_endpoint(body: ChatBody) -> dict[str, Any]:
    """The exact prompt for a free chat, for the browser to send with the visitor's own key.

    Like ``/api/analyze/prompt``: no model call and no key on this side.
    """
    prompt = ai.build_chat_prompt(
        body.page.model_dump() if body.page else None,
        body.selection,
        body.locale,
        [turn.model_dump() for turn in body.history],
    )
    return {"system": prompt.system, "messages": prompt.messages}


@app.exception_handler(HTTPException)
def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    detail = exc.detail
    if isinstance(detail, dict):
        content = {"error": detail.get("message", ""), "code": detail.get("code")}
    else:
        content = {"error": detail, "code": None}
    return JSONResponse(status_code=exc.status_code, content=content)


def _known_location(error: Any) -> tuple[object, ...]:
    """Where a validation error is, without the key name a client made up for an unknown field."""
    location: tuple[object, ...] = tuple(error["loc"])
    return location[:-1] if error["type"] == "extra_forbidden" else location


@app.exception_handler(RequestValidationError)
def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Return FastAPI's own 422s in the ``{error, code}`` shape every other error uses.

    ``code`` is null, as for any error without a stable code, so the page shows its generic
    message; ``error`` names each invalid field for a direct API caller. The submitted values
    are left out: they are the caller's input, not ours to echo.
    """
    problems = "; ".join(
        f"{'.'.join(str(part) for part in _known_location(error))}: {error['msg']}"
        for error in exc.errors()
    )
    return JSONResponse(
        status_code=422, content={"error": f"Invalid request: {problems}", "code": None}
    )


FEEDBACK_REPOSITORY = "joka-7/shas-radar"
# A few reports at once, then one a minute: enough for a person, little for a script.
feedback_limiter = RateLimiter(RateLimitConfig(per_minute=1, burst=3), time.monotonic)
# All visitors' reports together, whatever addresses a script forges: at most ten at once,
# then one a minute, so the repository cannot be flooded with issues.
feedback_total_limiter = RateLimiter(RateLimitConfig(per_minute=1, burst=10), time.monotonic)


@app.post("/api/feedback", status_code=201)
async def feedback_endpoint(report: FeedbackReport, request: Request) -> dict[str, bool]:
    """File a visitor's feedback as an issue in the app's repository."""
    if report.website:  # only a bot fills the hidden field: answer as if it had worked
        return {"ok": True}
    peer = request.client.host if request.client else None
    wait = feedback_limiter.retry_after(
        client_address(request.headers.get("x-forwarded-for"), peer)
    )
    if wait == 0:
        wait = feedback_total_limiter.retry_after("all")
    if wait > 0:
        raise HTTPException(
            status_code=429,
            headers={"Retry-After": retry_after_header(wait)},
            detail=error("rate_limited", "Too many reports; try again shortly."),
        )
    config = FeedbackConfig.from_environ(os.environ, FEEDBACK_REPOSITORY)
    try:
        await file_feedback(report, config)
    except FeedbackNotConfiguredError:
        raise HTTPException(
            status_code=501, detail=error("feedback_unavailable", "Feedback is not set up here.")
        ) from None
    except FeedbackDeliveryError:
        raise HTTPException(
            status_code=500, detail=error("feedback_failed", "The report could not be sent.")
        ) from None
    return {"ok": True}


# Errors from visitors' browsers (static/telemetry.js). A few at once from one visitor, and all
# visitors' together are bounded too, so a script cannot fill the log.
client_error_limiter = RateLimiter(RateLimitConfig(per_minute=5, burst=10), time.monotonic)
client_error_total_limiter = RateLimiter(RateLimitConfig(per_minute=60, burst=120), time.monotonic)


@app.post("/api/client-error", status_code=204)
async def client_error_endpoint(report: ClientErrorReport, request: Request) -> Response:
    """Write an error that a visitor's browser reported to the server log."""
    peer = request.client.host if request.client else None
    wait = client_error_limiter.retry_after(
        client_address(request.headers.get("x-forwarded-for"), peer)
    )
    if wait == 0:
        wait = client_error_total_limiter.retry_after("all")
    if wait > 0:
        raise HTTPException(
            status_code=429,
            headers={"Retry-After": retry_after_header(wait)},
            detail=error("rate_limited", "Too many error reports; try again shortly."),
        )
    log_client_error(report, request.headers.get("user-agent"))
    return Response(status_code=204)


@app.exception_handler(MemoryPressureError)
def memory_pressure_handler(request: Request, exc: MemoryPressureError) -> JSONResponse:
    """Refuse the one request whose data cannot fit, rather than let the container be killed."""
    return JSONResponse(
        status_code=503,
        headers={"Retry-After": "30"},
        content={"error": "The server is short of memory; try again shortly.", "code": "memory"},
    )


# The reader's pages have clean addresses (static/router.js), so a link or a reload on one must get
# the app itself. Only addresses the page can parse are answered: anything else under /daf is a
# real 404, not a soft one a search engine would index. Vercel sends the same set here through
# vercel.json's rewrites, so each page arrives with its own head (app/page_meta.py).
_DAF_SIDE = re.compile(r"[ab](?:-\d+)?")
_MISHNAH_RANGE = re.compile(r"\d+(?:-\d+:\d+)?")


def _app_page(meta: PageMeta) -> HTMLResponse:
    page = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    return HTMLResponse(render_page(page, meta))


def _known_tractate(book: str, tractate: str) -> str:
    """``tractate`` if ``book`` has it, else a real 404."""
    try:
        corpus = library.corpus(book)
    except UnknownBookError:
        raise HTTPException(status_code=404) from None
    found = corpus.tractate_by_name(tractate) is not None
    if not found and book == DEFAULT_BOOK:
        found = printed_dafim.by_name(tractate) is not None
    if not found:
        raise HTTPException(status_code=404)
    return tractate


def _chapter_book(tractate: str) -> str:
    return next((book for prefix, book in CHAPTER_BOOKS.items() if tractate.startswith(prefix)), "")


def _page_route(path: str) -> Callable[[Callable[..., HTMLResponse]], Callable[..., HTMLResponse]]:
    return app.api_route(path, methods=["GET", "HEAD"], include_in_schema=False)


@_page_route("/daf/{tractate}/{daf}/{amud}")
def daf_page(tractate: str, daf: str, amud: str) -> HTMLResponse:
    """Serve the app at the address of one Gemara page, ``/daf/<tractate>/<daf>/<a|b>``."""
    if not daf.isdecimal() or int(daf) < 1 or not _DAF_SIDE.fullmatch(amud):
        raise HTTPException(status_code=404)
    return _app_page(daf_meta(_known_tractate(DEFAULT_BOOK, tractate), int(daf), amud[0]))


@_page_route("/mishnah/{tractate}/{chapter}")
def mishnah_chapter_page(tractate: str, chapter: str) -> HTMLResponse:
    """Serve the app at the address of one Mishnah chapter."""
    if not chapter.isdecimal() or int(chapter) < 1:
        raise HTTPException(status_code=404)
    known = _known_tractate(_chapter_book(tractate), tractate)
    return _app_page(mishnah_meta(known, int(chapter)))


@_page_route("/mishnah/{tractate}/{chapter}/{mishnah}")
def mishnah_page(tractate: str, chapter: str, mishnah: str) -> HTMLResponse:
    """Serve the app at the address of one Mishnah, or a range of them."""
    if not _MISHNAH_RANGE.fullmatch(mishnah):
        raise HTTPException(status_code=404)
    return mishnah_chapter_page(tractate, chapter)


@_page_route("/dafyomi")
def dafyomi_page() -> HTMLResponse:
    """Serve the app at the Daf Yomi calendar's address."""
    return _app_page(PageMeta(path="/dafyomi"))


# Mounted last so that /api/* routes win; html=True serves index.html at "/".
app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
