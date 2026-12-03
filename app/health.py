"""The memory report behind ``/api/health``: what is resident and how the caches have fared."""

from __future__ import annotations

from typing import Any

from .books import BookLibrary
from .commentary_store import CommentaryStores
from .lru import CacheStats
from .memory_guard import MemoryGuard
from .mishnah_commentary import MishnahCommentaryStores


def _stats(stats: CacheStats) -> dict[str, int]:
    return {
        "entries": stats.entries,
        "maxEntries": stats.max_entries,
        "hits": stats.hits,
        "misses": stats.misses,
        "evictions": stats.evictions,
    }


def memory_report(
    guard: MemoryGuard,
    library: BookLibrary,
    commentaries: CommentaryStores,
    mishnah_commentaries: MishnahCommentaryStores,
) -> dict[str, Any]:
    """Current RSS against the limits, what is loaded, and each cache's counters.

    Args:
        guard: The memory guard, for RSS, limits and forced-eviction counts.
        library: The book library.
        commentaries: The display-only Bavli commentaries.
        mishnah_commentaries: The Mishnah commentaries.
    """
    return {
        **guard.snapshot(),
        "loadedBooks": library.loaded_ids(),
        "loadedTractates": {
            **commentaries.loaded_tractates(),
            **mishnah_commentaries.loaded_tractates(),
            **library.archive_tractates(),
        },
        "caches": {
            "books": _stats(library.cache_stats()),
            "archiveBooks": _stats(library.archive_stats()),
            "commentaries": _stats(commentaries.cache_stats()),
            "mishnahCommentaries": _stats(mishnah_commentaries.cache_stats()),
        },
    }
