const assert = require("node:assert/strict");
const { test } = require("node:test");
const { gzipSync } = require("node:zlib");

const DATASET = {
  book: "bavli",
  citationScheme: "daf",
  tractates: [{ he: "ברכות", en: "Berakhot", seder: "Zeraim", sederHe: "זרעים", work: "W", workHe: "ו", sefariaTitle: "Berakhot",
    sections: [{ ref: [2, 0], segments: ["אמר רבא"] }] }],
};

function fakeStorage() {
  const files = new Map();
  const cache = {
    match: async (key) => files.get(key)?.clone(),
    put: async (key, response) => files.set(key, response),
    delete: async (key) => files.delete(key),
  };
  return { open: async () => cache, delete: async () => files.clear() };
}

const api = async (path) => new Response(path.endsWith("/dataset") ? gzipSync(JSON.stringify(DATASET)) : "{}");
const search = `/api/search?q=${encodeURIComponent("רבא")}`;

test("a saved book is searched with no server, until it is removed", async () => {
  const { createSavedSearch } = await import("../../static/saved-search.mjs");
  const saved = createSavedSearch(api, fakeStorage());
  assert.equal(await saved.answer(search), null);

  await saved.save("bavli");
  const body = await (await saved.answer(search)).json();
  assert.equal(body.groups[0].total, 1);
  assert.deepEqual(await saved.saved(), ["bavli"]);

  await saved.remove("bavli");
  assert.equal(await saved.answer(search), null);
});

test("a failed download saves nothing to search", async () => {
  const { createSavedSearch } = await import("../../static/saved-search.mjs");
  const saved = createSavedSearch(async (path) => new Response("{}", { status: path.endsWith("/dataset") ? 503 : 200 }), fakeStorage());
  await assert.rejects(saved.save("bavli"), /answered 503/);
  assert.deepEqual(await saved.saved(), []);
});
