import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { createDeviceAnswer } from "../../static/device-answer.mjs";

const dataset = {
  book: "bavli",
  citationScheme: "daf",
  tractates: [{ he: "ברכות", en: "Berakhot", seder: "Seder Zeraim", sederHe: "סדר זרעים", sefariaTitle: "Berakhot",
    sections: [{ ref: [2, 0], segments: ["אמר רבא"] }] }],
};
const asked = [];
const fetchFn = async (path) => {
  asked.push(path);
  return new Response(gzipSync(JSON.stringify(dataset)));
};
const query = (q) => `/api/search?q=${encodeURIComponent(q)}`;

test("createDeviceAnswer searches the app's own book", async () => {
  const body = await (await createDeviceAnswer(fetchFn)(query("רבא"))).json();
  assert.equal(body.groups[0].total, 1);
  assert.equal(body.groups[0].results[0].citation, "ברכות ב.");
  assert.deepEqual(asked, ["/books/bavli.gzdata"]);
});

test("createDeviceAnswer gives the book and tractate lists from the app's files", () => {
  const read = [];
  const answer = createDeviceAnswer(async (path) => read.push(path));
  answer("/api/books");
  answer("/api/tractates?book=mishnah");
  assert.deepEqual(read, ["/offline-api/books.json", "/offline-api/tractates-mishnah.json"]);
});

test("createDeviceAnswer leaves to the server what it cannot answer as the server does", () => {
  const answer = createDeviceAnswer(fetchFn);
  for (const path of [query("abc"), query(""), `${query("רבא")}&lang=en`, `${query("רבא")}&book=rashi`, "/api/daf?x=1"]) {
    assert.equal(answer(path), null, path);
  }
});
