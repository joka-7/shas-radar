/*
 * The mishnayot printed on each daf of Kinnim and Middot. The Bavli's cycles read the two tractates, which
 * have no Gemara: in the printed Shas their Mishnah runs on from Meilah and from Tamid, so a daf can hold the
 * end of one tractate and the start of the next. The division is that of Sefaria's Daf Yomi calendar; a
 * mishnah that is cut by the end of a daf belongs to both.
 *
 * Pure functions with no browser dependency, so they run under Node (`node --test tests/static/*.test.js`).
 */
(function (root) {
  "use strict";

  // By the cycle's name of the tractate: `he` as the Mishnah here names it, and daf -> [first, last] mishnah.
  var DAFIM = new Map([
    ["Kinnim", {
      he: "משנה קינים",
      dafim: { 22: [[1, 1], [1, 4]], 23: [[2, 1], [3, 1]], 24: [[3, 1], [3, 5]], 25: [[3, 5], [3, 6]] },
    }],
    ["Middot", {
      he: "משנה מדות",
      dafim: { 34: [[1, 1], [2, 2]], 35: [[2, 3], [3, 2]], 36: [[3, 3], [4, 2]], 37: [[4, 3], [5, 4]] },
    }],
  ]);

  // The reader position of a daf's mishnayot, or null for a daf of any other tractate.
  function positionOf(tractate, daf) {
    var printed = DAFIM.get(tractate);
    var range = printed && printed.dafim[daf];
    if (!range) return null;
    return {
      tractate: printed.he,
      chapter: range[0][0],
      mishnah: range[0][1],
      to: { chapter: range[1][0], mishnah: range[1][1] },
    };
  }

  // The reader position of the tractate that begins on a daf the cycle names after the one before it: Kinnim's
  // first chapter is on Meilah 22 and Tamid's first page on Kinnim 25. Null for any other daf.
  function secondPositionOf(tractate, daf) {
    if (tractate === "Meilah" && daf === 22) return positionOf("Kinnim", 22);
    if (tractate === "Kinnim" && daf === 25) return { tractate: "תמיד", daf: 25, amud: "b" };
    return null;
  }

  var api = { positionOf: positionOf, secondPositionOf: secondPositionOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MishnahDafim = api;
})(typeof window !== "undefined" ? window : globalThis);
