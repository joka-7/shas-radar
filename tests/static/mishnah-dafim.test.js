const test = require("node:test");
const assert = require("node:assert/strict");
const { positionOf, secondPositionOf } = require("../../static/mishnah-dafim.js");

const range = (tractate, from, to) => ({
  tractate,
  chapter: from[0],
  mishnah: from[1],
  to: { chapter: to[0], mishnah: to[1] },
});

test("positionOf gives the mishnayot printed on each daf of Kinnim and Middot", () => {
  for (const [tractate, daf, expected] of [
    ["Kinnim", 23, range("משנה קינים", [2, 1], [3, 1])],
    ["Kinnim", 24, range("משנה קינים", [3, 1], [3, 5])],
    ["Kinnim", 25, range("משנה קינים", [3, 5], [3, 6])],
    ["Middot", 34, range("משנה מדות", [1, 1], [2, 2])],
    ["Middot", 35, range("משנה מדות", [2, 3], [3, 2])],
    ["Middot", 36, range("משנה מדות", [3, 3], [4, 2])],
    ["Middot", 37, range("משנה מדות", [4, 3], [5, 4])],
  ]) assert.deepEqual(positionOf(tractate, daf), expected, `${tractate} ${daf}`);
});

test("positionOf gives null for any other daf", () => {
  for (const [tractate, daf] of [["Kinnim", 26], ["Middot", 33], ["Middot", 38], ["Shekalim", 2], ["Tamid", 26], ["constructor", 1]]) {
    assert.equal(positionOf(tractate, daf), null, `${tractate} ${daf}`);
  }
});

test("secondPositionOf gives the tractate that begins on the last daf of the one before it", () => {
  for (const [tractate, daf, expected] of [
    ["Meilah", 22, range("משנה קינים", [1, 1], [1, 4])],
    ["Kinnim", 25, { tractate: "תמיד", daf: 25, amud: "b" }],
    ["Meilah", 21, null],
    ["Tamid", 33, null],
  ]) assert.deepEqual(secondPositionOf(tractate, daf), expected, `${tractate} ${daf}`);
});
