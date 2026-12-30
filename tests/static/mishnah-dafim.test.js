const test = require("node:test");
const assert = require("node:assert/strict");
const { positionOf } = require("../../static/mishnah-dafim.js");

const range = (tractate, from, to) => ({
  tractate,
  chapter: from[0],
  mishnah: from[1],
  to: { chapter: to[0], mishnah: to[1] },
});

test("positionOf gives the mishnayot printed on each daf of Kinnim and Middot", () => {
  for (const [tractate, daf, expected] of [
    ["Kinnim", 23, range("משנה קינים", [1, 1], [1, 4])],
    ["Kinnim", 24, range("משנה קינים", [2, 1], [2, 5])],
    ["Kinnim", 25, range("משנה קינים", [3, 1], [3, 6])],
    ["Middot", 34, range("משנה מדות", [1, 1], [1, 9])],
    ["Middot", 35, range("משנה מדות", [2, 1], [2, 6])],
    ["Middot", 36, range("משנה מדות", [3, 1], [3, 8])],
    ["Middot", 37, range("משנה מדות", [4, 1], [5, 4])],
  ]) assert.deepEqual(positionOf(tractate, daf), expected, `${tractate} ${daf}`);
});

test("positionOf gives null for any other daf", () => {
  for (const [tractate, daf] of [["Kinnim", 22], ["Kinnim", 26], ["Middot", 38], ["Shekalim", 2], ["Tamid", 26], ["constructor", 1]]) {
    assert.equal(positionOf(tractate, daf), null, `${tractate} ${daf}`);
  }
});
