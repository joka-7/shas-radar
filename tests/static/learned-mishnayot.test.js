const test = require("node:test");
const assert = require("node:assert/strict");
const { parse, has, hasDay, mark, unmark } = require("../../static/learned-mishnayot.js");

const B = "משנה ברכות";
const MONDAY = "2026-12-28T08:00:00.000Z";
const TUESDAY = "2026-12-29T08:00:00.000Z";
const at = (chapter, mishnah) => ({ chapter, mishnah });
const learned = (map, chapter, upTo) => Array.from({ length: upTo }, (_, i) => i + 1).filter((m) => has(map, B, chapter, m));

test("mark keeps exactly the day's mishnayot", () => {
  for (const [from, to, expected] of [
    [at(1, 2), at(1, 2), { 1: [2], 2: [] }],
    [at(1, 2), at(1, 4), { 1: [2, 3, 4], 2: [] }],
    [at(1, 4), at(2, 1), { 1: [4, 5], 2: [1] }],
    [at(1, 5), at(3, 2), { 1: [5], 2: [1, 2, 3, 4, 5], 3: [1, 2], 4: [] }],
    [at(9, 4), at(999, 999), { 8: [], 9: [4, 5], 10: [] }],
  ]) {
    const map = mark({}, B, from, to, 9, MONDAY);
    for (const [chapter, mishnayot] of Object.entries(expected)) assert.deepEqual(learned(map, Number(chapter), 5), mishnayot, JSON.stringify([from, to, chapter]));
  }
});

test("hasDay asks for every mishnah of the day, however they were marked", () => {
  const apart = mark(mark({}, B, at(1, 2), at(1, 2), 9, MONDAY), B, at(1, 3), at(1, 3), 9, TUESDAY);
  const across = mark({}, B, at(1, 4), at(2, 2), 9, MONDAY);
  for (const [map, from, to, expected] of [
    [{}, at(1, 2), at(1, 2), false],
    [apart, at(1, 2), at(1, 3), true],
    [apart, at(1, 2), at(1, 4), false],
    [apart, at(1, 1), at(1, 2), false],
    [across, at(1, 4), at(2, 2), true],
    [across, at(1, 5), at(2, 1), true],
    [across, at(1, 4), at(2, 3), false],
    [unmark(across, B, at(1, 5), at(1, 5), 9), at(1, 4), at(2, 2), false],
  ]) assert.equal(hasDay(map, B, from, to, 9), expected, JSON.stringify([map, from, to]));
});

test("mark again changes nothing: there is no count, and the first time stays", () => {
  const once = mark({}, B, at(1, 2), at(1, 2), 9, MONDAY);
  assert.deepEqual(mark(once, B, at(1, 2), at(1, 2), 9, TUESDAY), once);
});

test("mark leaves another tractate alone", () => {
  assert.equal(has(mark({}, B, at(1, 2), at(1, 2), 9, MONDAY), "משנה פאה", 1, 2), false);
});

test("unmark takes out one mishnah and keeps the rest of its run with its time", () => {
  for (const [to, taken, expected] of [
    [at(1, 4), 3, [1, 2, 4]],
    [at(1, 4), 1, [2, 3, 4]],
    [at(1, 4), 4, [1, 2, 3]],
    [at(2, 1), 3, [1, 2, 4, 5]],
    [at(1, 1), 1, []],
  ]) {
    const map = unmark(mark({}, B, at(1, 1), to, 9, MONDAY), B, at(1, taken), at(1, taken), 9);
    assert.deepEqual(learned(map, 1, 5), expected, JSON.stringify([to, taken]));
    for (const when of Object.values(map)) assert.equal(when, MONDAY);
  }
});

test("unmark takes out a whole day, across chapters, and nothing beside it", () => {
  const map = mark(mark({}, B, at(1, 1), at(1, 5), 9, MONDAY), B, at(2, 1), at(2, 5), 9, MONDAY);
  const left = unmark(map, B, at(1, 4), at(2, 2), 9);
  assert.deepEqual([learned(left, 1, 5), learned(left, 2, 5)], [[1, 2, 3], [3, 4, 5]]);
});

test("what is not a run of mishnayot is skipped", () => {
  for (const key of ["", "x", `${B}|1`, `${B}|1:0-2`, `${B}|1:2`, `${B}|2a`, "|1:1-1"]) assert.equal(parse(key), null, key);
  assert.equal(has({ [`${B}|1`]: MONDAY, junk: 3 }, B, 1, 1), false);
});
