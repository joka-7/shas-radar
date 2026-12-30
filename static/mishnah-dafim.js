/*
 * The mishnayot printed on each daf of Kinnim and Middot. The Bavli's cycles read the two tractates, which
 * have no Gemara: in the printed Shas their Mishnah fills these dafim, after Meilah and after Tamid.
 *
 * Pure functions with no browser dependency, so they run under Node (`node --test tests/static/*.test.js`).
 */
(function (root) {
  "use strict";

  // By the cycle's name of the tractate: `he` as the Mishnah here names it, and daf -> [first, last] mishnah.
  var DAFIM = new Map([
    ["Kinnim", {
      he: "משנה קינים",
      dafim: { 23: [[1, 1], [1, 4]], 24: [[2, 1], [2, 5]], 25: [[3, 1], [3, 6]] },
    }],
    ["Middot", {
      he: "משנה מדות",
      dafim: { 34: [[1, 1], [1, 9]], 35: [[2, 1], [2, 6]], 36: [[3, 1], [3, 8]], 37: [[4, 1], [5, 4]] },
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

  var api = { positionOf: positionOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MishnahDafim = api;
})(typeof window !== "undefined" ? window : globalThis);
