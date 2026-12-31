const test = require("node:test");
const assert = require("node:assert/strict");
const { dayOn, month, tractates } = require("../../static/talmud-reviews.js");
const dafYomi = require("../../static/calendar-bavli.json");

const DAY_MS = 86400000;
const START = "2026-10-11";
const addDays = (date, n) => new Date(Date.parse(date) + n * DAY_MS).toISOString().slice(0, 10);
const run = ({ tractate, from, to }) => `${tractate.en} ${from}${to > from ? `-${to}` : ""}`;
const parts = (date) => dayOn(date).parts.map((part) => `${part.role}: ${part.dapim.map(run).join(", ")}`);
const dapimOf = (runs) => runs.flatMap((r) => Array.from({ length: r.to - r.from + 1 }, (_, i) => `${r.tractate.en} ${r.from + i}`));

// The days of the order until it is back at the tractate it began with.
function wholeOrder() {
  const days = [];
  for (let date = START; ; date = addDays(date, 1)) {
    const day = dayOn(date);
    if (days.length > 100 && run(day.dapim[0]) === "Sanhedrin 2") return days;
    days.push(day);
  }
}

test("dayOn gives each kind of day its parts, in the order they are studied", () => {
  for (const [name, date, expected] of [
    ["the first day", START, ["new: Sanhedrin 2", "again: Sanhedrin 2"]],
    ["a new daf", "2026-12-31", ["previous: Sanhedrin 50", "new: Sanhedrin 51", "again: Sanhedrin 51"]],
    ["Friday", "2027-01-01", ["week: Sanhedrin 47-51"]],
    ["Shabbat", "2027-01-02", ["week: Sanhedrin 47-51"]],
    ["the first day of a review week", "2027-01-17", ["previous: Sanhedrin 61", "review: Sanhedrin 42-45"]],
    ["a review day", "2027-01-18", ["previous: Sanhedrin 42-45", "review: Sanhedrin 46-49"]],
    ["the Friday of a review week", "2027-01-22", ["week: Sanhedrin 42-51"]],
    ["its Shabbat", "2027-01-23", ["week: Sanhedrin 52-61"]],
    ["the last daf", "2027-04-12", ["previous: Sanhedrin 112", "new: Sanhedrin 113", "again: Sanhedrin 113"]],
    ["the day after it", "2027-04-13", ["previous: Sanhedrin 113", "review: Sanhedrin 82-84"]],
    ["the Friday of the ending week", "2027-04-16", ["weekNew: Sanhedrin 112-113", "week: Sanhedrin 82-86"]],
    ["its Shabbat", "2027-04-17", ["weekNew: Sanhedrin 112-113", "week: Sanhedrin 87-90"]],
    ["the last Shabbat", "2027-05-01", ["week: Sanhedrin 109-113"]],
    ["the first day of the next tractate", "2027-05-02", ["previous: Sanhedrin 112-113", "new: Makkot 2", "again: Makkot 2"]],
  ]) {
    assert.deepEqual(parts(date), expected, name);
  }
});

test("dayOn has nothing before the order began, or for what is not a date", () => {
  assert.equal(dayOn("2026-10-10"), null);
  assert.equal(dayOn("soon"), null);
});

test("the whole order learns every daf once and reviews it once, and rests from new dapim on Friday and Shabbat", () => {
  const days = wholeOrder();
  const every = tractates.flatMap((t) => Array.from({ length: t.count }, (_, i) => `${t.en} ${t.first + i}`)).sort();
  const studied = (role) => dapimOf(days.flatMap((day) => day.parts.filter((part) => part.role === role).flatMap((part) => part.dapim)));

  assert.equal(every.length, 2711);
  assert.equal(days.length, 4872);
  assert.deepEqual(studied("new").sort(), every);
  assert.deepEqual(studied("review").sort(), every);
  for (const day of days) {
    const weekend = new Date(day.date).getUTCDay() >= 5;
    assert.equal(day.parts.some((part) => part.role === "week"), weekend, day.date);
  }
});

test("a review day has at most four dapim, and goes over at most eight with the day before it", () => {
  for (const day of wholeOrder().filter((d) => d.parts.some((part) => part.role === "review"))) {
    assert.ok(dapimOf(day.dapim).length <= 4, day.date);
    assert.ok(dapimOf(day.parts.flatMap((part) => part.dapim)).length <= 8, day.date);
  }
});

test("a run over the end of a joined tractate is split between the two, each with its own dapim", () => {
  const crossing = wholeOrder().filter((day) => new Set(day.dapim.map((r) => r.tractate.en)).size > 1);
  const pairs = new Set(crossing.map((day) => [...new Set(day.dapim.map((r) => r.tractate.en))].join("+")));

  assert.ok(pairs.has("Avodah Zarah+Horayot"));
  assert.ok([...pairs].every((pair) => !pair.includes("Sanhedrin")), [...pairs].join());
});

test("the tractates and their dapim are those of Daf Yomi", () => {
  const seen = new Map();
  for (const { days } of Object.values(dafYomi)) {
    for (const { tractate, daf } of days) {
      const known = seen.get(tractate.en) ?? { he: tractate.he, first: daf, last: daf };
      seen.set(tractate.en, { he: tractate.he, first: Math.min(known.first, daf), last: Math.max(known.last, daf) });
    }
  }

  assert.deepEqual(
    new Map(tractates.map((t) => [t.en, { he: t.he, first: t.first, last: t.first + t.count - 1 }])),
    new Map(tractates.map((t) => [t.en, seen.get(t.en)])),
  );
  assert.equal(seen.size, tractates.length);
});

test("month gives the days of a month, only those the order reaches", () => {
  assert.equal(month("2027-01").month, "2027-01");
  assert.deepEqual(month("2027-02").days.map((day) => day.date), Array.from({ length: 28 }, (_, i) => addDays("2027-02-01", i)));
  assert.equal(month("2026-10").days[0].date, START);
  assert.equal(month("2026-10").days.length, 21);
  assert.deepEqual(month("2026-09").days, []);
});
