#!/usr/bin/env python3
"""Drive a running server with concurrent visitors and report whether memory and latency hold.

Each simulated visitor loops over a realistic mix: reading a Bavli page with its commentary
(spread over random tractates, so the commentary caches churn), searching a random enabled book
(the heavy path: it loads the whole book), and proximity searches. A sampler polls
``/api/health/memory`` once a second for the peak resident size. That route answers only the
operator, so the server and this script need the same HEALTH_TOKEN (app/operator_token.py).
Standard library only.

    HEALTH_TOKEN=... python scripts/load_test.py --base-url http://localhost:8000 --users 20

Exits 1 if the peak RSS passes ``--max-rss-mb``, a response is a 5xx other than the memory 503,
a request fails outright, or more than ``--max-refused-share`` of requests got the memory 503.
An occasional 503 is the guard doing its job; a steady stream of them is a server that does not
fit its memory.
"""

from __future__ import annotations

import argparse
import json
import os
import random
import statistics
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

TERMS = ["שלום", "תורה", "מצוה", "עולם", "אדם", "ברכה", "דין", "חכמים"]
COMMENTARIES = ["steinsaltz", "tosafot"]
REQUEST_TIMEOUT_S = 60
DEFAULT_MAX_REFUSED_SHARE = 0.01


@dataclass
class Result:
    """What one request came to."""

    scenario: str
    status: int  # 0 when the request failed before any response
    seconds: float


@dataclass
class Tally:
    """Every result and the memory samples, shared by the worker threads."""

    results: list[Result] = field(default_factory=list)
    rss_samples: list[float] = field(default_factory=list)
    last_memory: dict[str, object] = field(default_factory=dict)
    lock: threading.Lock = field(default_factory=threading.Lock)

    def add(self, result: Result) -> None:
        with self.lock:
            self.results.append(result)


def fetch(
    base: str, path: str, params: dict[str, str | int], headers: dict[str, str] | None = None
) -> tuple[int, bytes]:
    """GET ``base``+``path``; return the status and body, status 0 on a transport failure."""
    url = f"{base}{path}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers=headers or {})
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_S) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as err:
        return err.code, b""
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        return 0, b""


def discover(base: str) -> tuple[list[str], list[str], dict[str, list[str]]]:
    """The enabled book ids, the Bavli's tractate names, and the tractates of each book that
    is searched one tractate at a time, from the server itself."""
    status, body = fetch(base, "/api/books", {})
    if status != 200:
        raise SystemExit(f"/api/books answered {status}; is the server up at {base}?")
    books = [book["id"] for book in json.loads(body)["books"]]
    status, body = fetch(base, "/api/tractates", {"book": "bavli"})
    if status != 200:
        raise SystemExit(f"/api/tractates answered {status}")
    scoped: dict[str, list[str]] = {}
    for book in books:
        status, listing = fetch(base, "/api/tractates", {"book": book})
        if status == 200 and json.loads(listing).get("searchBy") == "tractate":
            scoped[book] = [t["he"] for t in json.loads(listing)["tractates"]]
    return books, [t["he"] for t in json.loads(body)["tractates"]], scoped


def pick_book(books: list[str], rng: random.Random, default_share: float) -> str:
    """The default book with probability ``default_share``, else any enabled book."""
    return books[0] if rng.random() < default_share else rng.choice(books)


def scope_params(book: str, scoped: dict[str, list[str]], rng: random.Random) -> dict[str, str]:
    """A random tractate for a book that is searched by tractate, else nothing."""
    return {"tractate": rng.choice(scoped[book])} if book in scoped else {}


def one_visit(base, books, tractates, scoped, rng, tally, default_share):
    """One visitor action, chosen at random, timed and recorded."""
    roll = rng.random()
    if roll < 0.45:
        name = "read+commentary"
        tractate, daf = rng.choice(tractates), rng.randint(2, 20)
        started = time.monotonic()
        status, _ = fetch(
            base, "/api/daf", {"tractate": tractate, "daf": daf, "amud": rng.choice("ab")}
        )
        if status == 200:
            status, _ = fetch(
                base,
                "/api/commentary",
                {
                    "tractate": tractate,
                    "daf": daf,
                    "amud": "a",
                    "book": "bavli",
                    "commentary": rng.choice(COMMENTARIES),
                },
            )
    elif roll < 0.85:
        name = "search"
        started = time.monotonic()
        book = pick_book(books, rng, default_share)
        status, _ = fetch(
            base,
            "/api/search",
            {"q": rng.choice(TERMS), "book": book, **scope_params(book, scoped, rng)},
        )
    else:
        name = "proximity"
        started = time.monotonic()
        book = pick_book(books, rng, default_share)
        status, _ = fetch(
            base,
            "/api/proximity",
            {
                "a": rng.choice(TERMS),
                "b": rng.choice(TERMS),
                "book": book,
                **scope_params(book, scoped, rng),
            },
        )
    tally.add(Result(name, status, time.monotonic() - started))


def visitor(base, books, tractates, scoped, deadline, seed, tally, default_share) -> None:
    rng = random.Random(seed)
    while time.monotonic() < deadline:
        one_visit(base, books, tractates, scoped, rng, tally, default_share)
        time.sleep(rng.uniform(0.05, 0.3))  # a person reads a moment between actions


def operator_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def sample_memory(base: str, deadline: float, tally: Tally, token: str) -> None:
    while time.monotonic() < deadline:
        status, body = fetch(base, "/api/health/memory", {}, operator_headers(token))
        if status == 200:
            memory = json.loads(body)
            with tally.lock:
                tally.rss_samples.append(float(memory["rssMb"]))
                tally.last_memory = memory
        time.sleep(1)


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, int(len(ordered) * fraction))]


def report(
    tally: Tally, max_rss_mb: float, max_refused_share: float = DEFAULT_MAX_REFUSED_SHARE
) -> int:
    """Print the outcome; return the process exit code."""
    failures = 0
    print(
        f"\n{'scenario':<18}{'n':>6}{'ok':>6}{'503':>5}{'5xx':>5}{'fail':>5}"
        f"{'p50 s':>8}{'p95 s':>8}{'p99 s':>8}"
    )
    for name in sorted({r.scenario for r in tally.results}):
        rows = [r for r in tally.results if r.scenario == name]
        times = [r.seconds for r in rows]
        ok = sum(r.status == 200 for r in rows)
        refused = sum(r.status == 503 for r in rows)
        server_errors = sum(r.status >= 500 and r.status != 503 for r in rows)
        dead = sum(r.status == 0 for r in rows)
        failures += server_errors + dead
        print(
            f"{name:<18}{len(rows):>6}{ok:>6}{refused:>5}{server_errors:>5}{dead:>5}"
            f"{statistics.median(times):>8.2f}{percentile(times, 0.95):>8.2f}"
            f"{percentile(times, 0.99):>8.2f}"
        )
    peak = max(tally.rss_samples, default=0.0)
    memory = tally.last_memory
    books = memory.get("caches", {}).get("books", {}) if memory else {}
    print(
        f"\npeak RSS {peak:.0f} MB (limit {max_rss_mb:.0f}); forced evictions "
        f"{memory.get('forcedEvictions')}, refused loads {memory.get('refusedLoads')}, "
        f"book evictions {books.get('evictions')}, loaded {memory.get('loadedBooks')}"
    )
    refused = sum(r.status == 503 for r in tally.results)
    share = refused / len(tally.results) if tally.results else 0.0
    if share > max_refused_share:
        print(f"FAIL: {share:.1%} of requests refused with 503, over {max_refused_share:.1%}")
        failures += 1
    if peak > max_rss_mb:
        print(f"FAIL: peak RSS {peak:.0f} MB passed {max_rss_mb:.0f} MB")
        failures += 1
    print("FAIL" if failures else "PASS", f"({failures} problems)")
    return 1 if failures else 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--users", type=int, default=20, help="concurrent visitors")
    parser.add_argument("--duration", type=int, default=60, help="seconds to run")
    parser.add_argument("--max-rss-mb", type=float, default=480, help="fail above this peak RSS")
    parser.add_argument(
        "--max-refused-share",
        type=float,
        default=DEFAULT_MAX_REFUSED_SHARE,
        help="fail when more than this share of requests get the memory 503",
    )
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument(
        "--default-share",
        type=float,
        default=0.7,
        help="share of searches on the default book (0 = every book equally, the worst case)",
    )
    parser.add_argument(
        "--health-token",
        default=os.environ.get("HEALTH_TOKEN"),
        help="the server's HEALTH_TOKEN, for its memory figures (default: $HEALTH_TOKEN)",
    )
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    if not args.health_token:
        parser.error("set HEALTH_TOKEN (or --health-token) to the server's HEALTH_TOKEN")
    status, _ = fetch(base, "/api/health/memory", {}, operator_headers(args.health_token))
    if status == 0:
        parser.error(f"no answer from {base}; is the server running?")
    if status != 200:
        # Without the figures the peak RSS would read as 0 and the run would pass unmeasured.
        parser.error(f"/api/health/memory answered {status}; is the token the server's?")
    books, tractates, scoped = discover(base)
    print(f"{args.users} visitors for {args.duration}s against {base}; books: {books}")
    tally = Tally()
    deadline = time.monotonic() + args.duration
    sampler = threading.Thread(
        target=sample_memory, args=(base, deadline, tally, args.health_token), daemon=True
    )
    sampler.start()
    with ThreadPoolExecutor(max_workers=args.users) as pool:
        for n in range(args.users):
            pool.submit(
                visitor,
                base,
                books,
                tractates,
                scoped,
                deadline,
                args.seed + n,
                tally,
                args.default_share,
            )
    sampler.join(timeout=3)
    return report(tally, args.max_rss_mb, args.max_refused_share)


if __name__ == "__main__":
    sys.exit(main())
