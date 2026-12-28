/*
 * The addresses of the reader's pages, as clean paths a search engine can index:
 * /daf/<tractate>/<daf>/<a|b>[-<last daf>], /mishnah/<tractate>/<chapter>[/<mishnah>[-<chapter>:<mishnah>]]
 * and /dafyomi. Searches stay in the hash (#q=...), and Az Kavanu's return link keeps its
 * query and hash: those name a state, not a page.
 *
 * Older links carried the page in the hash (#/daf/...). `legacyHashToUrl` turns one into its path so
 * a saved or shared link still opens the same page.
 *
 * Pure functions with no browser dependency, so they run under Node (`node --test tests/static/*.test.js`).
 */
(function (root) {
  "use strict";

  var DAF = /^\/daf\/([^/]+)\/(\d+)\/([ab])(?:-(\d+))?\/?$/;
  var MISHNAH = /^\/mishnah\/([^/]+)\/(\d+)(?:\/(\d+)(?:-(\d+):(\d+))?)?\/?$/;
  var LEGACY_VIEW = /\?view=([a-z]+)$/;

  function isMishnahPosition(position) {
    return !!position && Number.isInteger(position.chapter);
  }

  // The path of a reader position: {tractate, daf, amud[, toDaf]} or {tractate, chapter[, mishnah[, to]]}.
  function readerPath(position) {
    if (isMishnahPosition(position)) {
      var base = "/mishnah/" + encodeURIComponent(position.tractate) + "/" + position.chapter;
      if (!position.mishnah) return base;
      return base + "/" + position.mishnah + (position.to ? "-" + position.to.chapter + ":" + position.to.mishnah : "");
    }
    return "/daf/" + encodeURIComponent(position.tractate) + "/" + position.daf + "/" + position.amud +
      (position.toDaf ? "-" + position.toDaf : "");
  }

  // The position a path names, or null for any other path or one with a malformed %-escape.
  function parseReaderPath(pathname) {
    var mishnah = MISHNAH.exec(pathname);
    var match = mishnah || DAF.exec(pathname);
    if (!match) return null;
    try {
      if (!mishnah) {
        var page = { tractate: decodeURIComponent(match[1]), daf: Number(match[2]), amud: match[3] };
        if (match[4] && Number(match[4]) > page.daf) page.toDaf = Number(match[4]);
        return page;
      }
      var position = { tractate: decodeURIComponent(match[1]), chapter: Number(match[2]) };
      if (match[3]) position.mishnah = Number(match[3]);
      if (match[4]) position.to = { chapter: Number(match[4]), mishnah: Number(match[5]) };
      return position;
    } catch (err) {
      return null;
    }
  }

  // Whether a day's mishnayot, the last of them `to` ({chapter, mishnah}), finish `chapter`, whose last
  // mishnah is `lastMishnah`. Learned marks are kept by chapter, so a day that stops earlier earns none.
  function finishesChapter(to, chapter, lastMishnah) {
    return to.chapter > chapter || (to.chapter === chapter && to.mishnah >= lastMishnah);
  }

  function isDafyomiPath(pathname) {
    return pathname === "/dafyomi" || pathname === "/dafyomi/";
  }

  // The path (and query) an old hash link stands for, or null if the hash names no page. `search`
  // is the address's own query, kept; the old "?view=" at the end of the hash becomes part of it.
  function legacyHashToUrl(hash, search) {
    var view = LEGACY_VIEW.exec(hash);
    var bare = hash.replace(LEGACY_VIEW, "");
    var path = null;
    if (bare === "#/dafyomi") path = "/dafyomi";
    else if (parseReaderPath(bare.slice(1))) path = bare.slice(1);
    if (path === null) return null;
    var params = new URLSearchParams(search || "");
    if (view) params.set("view", view[1]);
    var query = params.toString();
    return path + (query ? "?" + query : "");
  }

  var api = {
    readerPath: readerPath,
    parseReaderPath: parseReaderPath,
    finishesChapter: finishesChapter,
    isDafyomiPath: isDafyomiPath,
    legacyHashToUrl: legacyHashToUrl,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PageRouter = api;
})(typeof window !== "undefined" ? window : globalThis);
