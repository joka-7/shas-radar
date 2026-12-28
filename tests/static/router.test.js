const test = require("node:test");
const assert = require("node:assert/strict");
const router = require("../../static/router.js");

const SAN = encodeURIComponent("סנהדרין");

test("readerPath names a page by path", () => {
  const cases = [
    [{ tractate: "סנהדרין", daf: 34, amud: "a" }, `/daf/${SAN}/34/a`],
    [{ tractate: "סנהדרין", daf: 34, amud: "b", toDaf: 36 }, `/daf/${SAN}/34/b-36`],
    [{ tractate: "סנהדרין", chapter: 3 }, `/mishnah/${SAN}/3`],
    [{ tractate: "סנהדרין", chapter: 3, mishnah: 2 }, `/mishnah/${SAN}/3/2`],
    [{ tractate: "סנהדרין", chapter: 3, mishnah: 2, to: { chapter: 4, mishnah: 1 } }, `/mishnah/${SAN}/3/2-4:1`],
  ];
  for (const [position, expected] of cases) assert.equal(router.readerPath(position), expected);
});

test("parseReaderPath reads back what readerPath wrote, and nothing else", () => {
  const positions = [
    { tractate: "סנהדרין", daf: 34, amud: "a" },
    { tractate: "ברכות", daf: 2, amud: "b", toDaf: 4 },
    { tractate: "ברכות", chapter: 1 },
    { tractate: "ברכות", chapter: 1, mishnah: 3 },
    { tractate: "ברכות", chapter: 1, mishnah: 3, to: { chapter: 2, mishnah: 1 } },
  ];
  for (const position of positions) {
    assert.deepEqual(router.parseReaderPath(router.readerPath(position)), position);
  }
  const rejected = [
    "/", "/dafyomi", "/daf/x/34", "/daf/x/34/c", "/daf/x/abc/a", "/api/daf", "/daf/%E0%A4%A/1/a", "/daf/x/1/a/extra",
  ];
  for (const path of rejected) assert.equal(router.parseReaderPath(path), null, path);
});

test("parseReaderPath ignores a last daf that is not after the first", () => {
  assert.deepEqual(router.parseReaderPath(`/daf/${SAN}/34/a-34`), { tractate: "סנהדרין", daf: 34, amud: "a" });
});

test("parseReaderPath accepts a trailing slash", () => {
  assert.deepEqual(router.parseReaderPath(`/daf/${SAN}/34/a/`), { tractate: "סנהדרין", daf: 34, amud: "a" });
});

test("isDafyomiPath is true only for the calendar page", () => {
  assert.equal(router.isDafyomiPath("/dafyomi"), true);
  assert.equal(router.isDafyomiPath("/dafyomi/"), true);
  assert.equal(router.isDafyomiPath("/dafyomi/x"), false);
  assert.equal(router.isDafyomiPath("/"), false);
});

test("legacyHashToUrl turns an old hash link into the path, keeping the query", () => {
  const cases = [
    [`#/daf/${SAN}/34/a`, "", `/daf/${SAN}/34/a`],
    [`#/daf/${SAN}/34/a?view=page`, "", `/daf/${SAN}/34/a?view=page`],
    [`#/daf/${SAN}/34/a`, "?kavanu=t&day=2026-01-02", `/daf/${SAN}/34/a?kavanu=t&day=2026-01-02`],
    [`#/daf/${SAN}/34/a?view=scan`, "?kavanu=t", `/daf/${SAN}/34/a?kavanu=t&view=scan`],
    [`#/mishnah/${SAN}/3/2`, "", `/mishnah/${SAN}/3/2`],
    ["#/dafyomi", "", "/dafyomi"],
  ];
  for (const [hash, search, expected] of cases) assert.equal(router.legacyHashToUrl(hash, search), expected);
});

test("legacyHashToUrl leaves a hash that names no page alone", () => {
  for (const hash of ["", "#", "#q=%D7%90", "#done=t&day=1", "#/daf/x/1", "#/other"]) {
    assert.equal(router.legacyHashToUrl(hash, ""), null, hash);
  }
});

test("finishesChapter: only a day that reaches the chapter's last mishnah finishes it", () => {
  for (const [to, expected] of [
    [{ chapter: 2, mishnah: 3 }, false],
    [{ chapter: 2, mishnah: 8 }, true],
    [{ chapter: 3, mishnah: 1 }, true],
    [{ chapter: 999, mishnah: 999 }, true], // Az Kavanu's "to the end of the tractate"
    [{ chapter: 1, mishnah: 9 }, false],
  ]) assert.equal(router.finishesChapter(to, 2, 8), expected, JSON.stringify(to));
});
