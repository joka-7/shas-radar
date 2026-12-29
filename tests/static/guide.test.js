"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { cardPlace, scrollFor, stack } = require("../../static/guide.js");

test("stack moves a label down only when it would cover an earlier one", () => {
  const box = (x, y) => ({ x, y, width: 50, height: 20 });
  const cases = [
    ["apart", [box(0, 0), box(100, 0)], [0, 0]],
    ["on top of each other", [box(0, 0), box(10, 0), box(20, 0)], [0, 26, 52]],
    ["none", [], []],
  ];
  for (const [name, boxes, expected] of cases) {
    assert.deepEqual(stack(boxes).map((placed) => placed.y), expected, name);
  }
});

test("scrollFor brings the box and the card under it onto the screen, as little as possible", () => {
  const cases = [
    ["room under it", { top: 100, bottom: 150 }, 0],
    ["just fits", { top: 500, bottom: 544 }, 0],
    ["low on the screen", { top: 580, bottom: 700 }, 156],
    ["a part of a pixel short", { top: 500, bottom: 544.3 }, 1],
    ["above the screen", { top: -200, bottom: -150 }, -224],
    ["taller than the screen", { top: 300, bottom: 2000 }, 276],
  ];
  for (const [name, box, expected] of cases) assert.equal(scrollFor(box, 800, 200), expected, name);
});

test("cardPlace puts the card under the box, else over its top, else low on the screen", () => {
  const cases = [
    ["under", { top: 100, bottom: 150 }, { top: 182, side: "below" }],
    ["at the end of the page", { top: 600, bottom: 780 }, { top: 368, side: "above" }],
    ["no room beside it", { top: 24, bottom: 1700 }, { top: 576, side: "over" }],
  ];
  for (const [name, box, expected] of cases) assert.deepEqual(cardPlace(box, 800, 200), expected, name);
});
