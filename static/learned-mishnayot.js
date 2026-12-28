/*
 * Which mishnayot were learned, kept apart from the reader's "learned" mark, which is a whole chapter's:
 * a day of one mishnah must not say the chapter was learned.
 *
 * A flat map, one line for each run of mishnayot in a chapter: "<tractate>|<chapter>:<first>-<last>" -> the
 * time it was marked (a shape static/drive-sync.js carries as it is). `<last>` is empty for a run that goes
 * to the chapter's end, so a day that runs on into later chapters is written without knowing their lengths.
 *
 * Pure functions with no browser dependency, so they run under Node (`node --test tests/static/*.test.js`).
 */
(function (root) {
  "use strict";

  var KEY = /^([^|]{1,60})\|([1-9]\d{0,2}):([1-9]\d{0,2})-([1-9]\d{0,2})?$/;

  // {tractate, chapter, first, last} (`last` is Infinity to the chapter's end), or null for any other key:
  // the map also arrives from Drive.
  function parse(key) {
    var match = KEY.exec(key);
    if (!match) return null;
    return { tractate: match[1], chapter: Number(match[2]), first: Number(match[3]), last: match[4] ? Number(match[4]) : Infinity };
  }

  function keyOf(tractate, chapter, first, last) {
    return tractate + "|" + chapter + ":" + first + "-" + (last === Infinity ? "" : last);
  }

  // The runs in one chapter, each with its key.
  function runsIn(map, tractate, chapter) {
    return Object.keys(map).map(function (key) {
      var run = parse(key);
      return run && run.tractate === tractate && run.chapter === chapter ? { key: key, first: run.first, last: run.last } : null;
    }).filter(Boolean);
  }

  function has(map, tractate, chapter, mishnah) {
    return runsIn(map, tractate, chapter).some(function (run) { return mishnah >= run.first && mishnah <= run.last; });
  }

  // The runs a day is made of, `from` and `to` each {chapter, mishnah}. A `to` past the tractate's end
  // (`lastChapter`) means to its end.
  function runsOfDay(from, to, lastChapter) {
    var runs = [];
    var end = Math.min(to.chapter, Math.max(lastChapter, from.chapter));
    for (var chapter = from.chapter; chapter <= end; chapter++) {
      runs.push({ chapter: chapter, first: chapter === from.chapter ? from.mishnah : 1, last: chapter === to.chapter ? to.mishnah : Infinity });
    }
    return runs;
  }

  // Whether every mishnah of a day is marked, in one run or in several.
  function hasDay(map, tractate, from, to, lastChapter) {
    return runsOfDay(from, to, lastChapter).every(function (part) {
      var runs = runsIn(map, tractate, part.chapter);
      var next = part.first;
      for (;;) {
        var reach = runs.reduce(function (last, run) { return run.first <= next && run.last >= next ? Math.max(last, run.last) : last; }, 0);
        if (reach >= part.last) return true;
        if (!reach) return false;
        next = reach + 1;
      }
    });
  }

  // The map with a day's mishnayot marked. A run marked before keeps its time: learning it again adds nothing.
  function mark(map, tractate, from, to, lastChapter, when) {
    var next = Object.assign({}, map);
    runsOfDay(from, to, lastChapter).forEach(function (run) {
      var key = keyOf(tractate, run.chapter, run.first, run.last);
      if (!next[key]) next[key] = when;
    });
    return next;
  }

  // The map without a day's mishnayot; the rest of a run they stood in stays marked, with its time.
  function unmark(map, tractate, from, to, lastChapter) {
    var next = Object.assign({}, map);
    runsOfDay(from, to, lastChapter).forEach(function (gone) {
      runsIn(next, tractate, gone.chapter).forEach(function (run) {
        if (gone.last < run.first || gone.first > run.last) return;
        var when = next[run.key];
        delete next[run.key];
        if (gone.first > run.first) next[keyOf(tractate, gone.chapter, run.first, gone.first - 1)] = when;
        if (gone.last < run.last) next[keyOf(tractate, gone.chapter, gone.last + 1, run.last)] = when;
      });
    });
    return next;
  }

  var api = { parse: parse, has: has, hasDay: hasDay, mark: mark, unmark: unmark };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LearnedMishnayot = api;
})(typeof window !== "undefined" ? window : globalThis);
