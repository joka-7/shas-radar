// The app on a phone with a poor connection, in a real browser against the real server: pages are read,
// the connection is lost, and the app is opened again. `node --test tests/e2e/weak-connection.mjs`
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import { chromium } from "playwright";

const APP = {
  server: 8875,
  proxy: 8876,
  start: "daf/%D7%91%D7%A8%D7%9B%D7%95%D7%AA/2/a",
  text: "#reader-page",
  picker: "#reader-daf",
  unread: "daf/%D7%A9%D7%91%D7%AA/20/a",
};
const BASE = `http://localhost:${APP.proxy}/`;
const PYTHON = process.env.PYTHON || "python";
const SHOWN_WITHIN_MS = 12000; // what a person would wait through with no connection
const FIRST_READ_MS = 60000; // a cold server answering for the first time

// "ok" passes requests on. "offline" drops them at once. "silent" takes them and never answers.
// "halfway" sends the start of an answer and then nothing.
let mode = "ok";

const proxy = http.createServer((request, response) => {
  if (mode === "offline") return request.socket.destroy();
  if (mode === "silent") return undefined;
  const headers = { ...request.headers, "accept-encoding": "identity" };
  if (mode === "halfway") {
    delete headers["if-none-match"];
    delete headers["if-modified-since"];
  }
  const upstream = http.request(
    { port: APP.server, path: request.url, method: request.method, headers },
    (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      if (mode !== "halfway") return answer.pipe(response);
      return answer.once("data", (data) => {
        response.write(data.subarray(0, 200));
        answer.destroy();
      });
    },
  );
  upstream.on("error", () => response.destroy());
  return request.pipe(upstream);
});

let server;
let browser;
let context;

async function serverUp() {
  for (let i = 0; i < 240; i++) {
    const answered = await fetch(`http://localhost:${APP.server}/`).then((r) => r.ok, () => false);
    if (answered) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("the app server did not start");
}

const citation = (page) => page.locator("#reader-citation").innerText();

// Waits for a page's text, and returns the name of the page shown.
async function shown(page, not, within = SHOWN_WITHIN_MS) {
  await page.waitForFunction(
    ([selector, previous]) => {
      const name = document.getElementById("reader-citation").innerText.trim();
      const text = document.querySelector(selector);
      return name && name !== previous && text.innerText.trim().length > 40 && text.getAttribute("aria-busy") !== "true";
    },
    [APP.text, not ?? ""],
    { timeout: within },
  );
  return citation(page);
}

async function open(path) {
  const page = await context.newPage();
  page.goto(BASE + path, { timeout: 60000 }).catch(() => {}); // what is painted is what counts
  await page.waitForFunction(() => document.getElementById("reader-citation"), null, { timeout: SHOWN_WITHIN_MS });
  return page;
}

const press = (page, selector) => page.locator(selector).first().evaluate((element) => element.click());

describe("reading with a poor connection", () => {
  const read = [];

  before(async () => {
    server = spawn(PYTHON, ["-m", "uvicorn", "app.main:app", "--port", String(APP.server)], { stdio: "ignore" });
    await serverUp();
    proxy.listen(APP.proxy);
    await once(proxy, "listening");
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
    context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "he-IL" });
    await context.addInitScript(() => localStorage.setItem("guide-seen", "1"));

    // Three pages are read with a good connection.
    const page = await open(APP.start);
    read.push(await shown(page, "", FIRST_READ_MS));
    await page.evaluate(() => navigator.serviceWorker.ready);
    for (let i = 0; i < 2; i++) {
      await press(page, ".reader-next");
      read.push(await shown(page, read.at(-1), FIRST_READ_MS));
    }
    await page.waitForTimeout(2000);
    await page.close();
  });

  after(async () => {
    await browser?.close();
    proxy.closeAllConnections();
    proxy.close();
    server?.kill();
  });

  for (const state of ["offline", "silent", "halfway"]) {
    it(`${state}: the app opens on the last page and pages back and forward`, async () => {
      mode = state;
      await context.setOffline(state === "offline");
      const page = await open("");
      try {
        await press(page, '[data-view="read"]');
        assert.equal(await shown(page), read[2]);
        // The picker above the page still offers the book's other pages.
        await page.waitForFunction((selector) => document.querySelectorAll(`${selector} option`).length > 2, APP.picker, {
          timeout: SHOWN_WITHIN_MS,
        });
        await press(page, ".reader-prev");
        assert.equal(await shown(page, read[2]), read[1]);
        await press(page, ".reader-next");
        assert.equal(await shown(page, read[1]), read[2]);
      } finally {
        await page.close();
      }
    });
  }

  it("offline: every page read is listed and opens", async () => {
    mode = "offline";
    await context.setOffline(true);
    const page = await open("");
    try {
      await press(page, '[data-view="read"]');
      let on = await shown(page);
      const rows = page.locator("#reader-saved-panel .reader-saved-open");
      await rows.nth(2).waitFor({ state: "attached", timeout: SHOWN_WITHIN_MS });
      for (const name of [...read].reverse().slice(1)) {
        await rows.filter({ hasText: name }).first().evaluate((element) => element.click());
        on = await shown(page, on);
        assert.equal(on, name);
      }
    } finally {
      await page.close();
    }
  });

  it("offline: a page never read says there is no connection", async () => {
    mode = "offline";
    await context.setOffline(true);
    const page = await open(APP.unread);
    try {
      await page.locator(`${APP.text} .error-offline`).waitFor({ timeout: 45000 });
    } finally {
      await page.close();
    }
  });
});
