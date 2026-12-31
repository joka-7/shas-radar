import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = await import(process.env.PW);
const out = "shots/out"; mkdirSync(out, { recursive: true });
const log = []; const note = (...a) => { const l = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "); console.log(l); log.push(l); };
const browser = await chromium.launch({ channel: "chrome" });
async function open({ lang = "he-IL", width = 390, height = 844, theme = "light", size = "", on = true, store = {} } = {}) {
  const context = await browser.newContext({ locale: lang, timezoneId: "Asia/Jerusalem", viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await context.route(/googleapis|accounts\.google|_vercel/, (r) => r.abort());
  await context.addInitScript(({ theme, size, on, store }) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("shas-radar:tour-seen", "1");
    localStorage.setItem("shas-radar:theme", theme);
    if (size) localStorage.setItem("shas-radar:text-size", size);
    if (on) { localStorage.setItem("shas-radar:reviews-cycle", "1"); localStorage.setItem("shas-radar:calendar-book", "reviews"); }
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
  }, { theme, size, on, store: { ...store, "shas-radar:locale": lang.slice(0, 2) } });
  const page = await context.newPage(); page.setDefaultTimeout(12000);
  await page.clock.setFixedTime(new Date("2026-12-31T21:00:00+02:00"));
  page.on("pageerror", (e) => note("PAGE ERROR", String(e)));
  await page.goto("http://localhost:8000/dafyomi");
  await page.waitForSelector(".dafyomi-day");
  return page;
}
const next = async (page, n = 1) => { for (let i = 0; i < n; i++) { await page.click("#dafyomi-next"); await page.waitForTimeout(200); } };
// The nth day of the month on screen.
const day = async (page, n) => { await page.locator(".dafyomi-day").nth(n - 1).click(); await page.waitForTimeout(150); };
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
const panel = (page) => page.evaluate(() => ({ title: document.getElementById("calendar-day-title").textContent, parts: [...document.querySelectorAll(".cal-part")].map((r) => [...r.children].map((c) => c.textContent).join(" | ")) }));
const overflow = (page) => page.evaluate(() => ({
  sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  cut: [...document.querySelectorAll(".dafyomi-day, .cal-part, .cal-part-name, .cal-part-ref, .dafyomi-ref, .settings-row")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && e.clientWidth).length,
  out: [...document.querySelectorAll(".dafyomi-day")].filter((c) => [...c.querySelectorAll("*")].some((x) => { const a = x.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.width && (a.left < b.left - 0.5 || a.right > b.right + 0.5 || a.bottom > b.bottom + 0.5); })).length,
  tallest: Math.max(0, ...[...document.querySelectorAll(".dafyomi-day")].map((c) => Math.round(c.getBoundingClientRect().height))),
}));
try {
  { // Off at first: not in the list. On in the settings: in the list, chosen, kept after a reload.
    const page = await open({ on: false });
    const options = () => page.locator("#calendar-cycle option").allTextContents();
    const before = await options();
    assert.ok(!before.includes("גמרא עם חזרות"), "off at first");
    await shot(page, "he-off-daf-yomi");
    await page.click("#settings-btn");
    const box = page.locator("#show-reviews-cycle");
    assert.equal(await box.isChecked(), false);
    await box.scrollIntoViewIfNeeded(); await box.click();
    await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById("show-reviews-cycle").closest(".settings-card").previousElementSibling.previousElementSibling.scrollIntoView({ block: "center" }));
    await page.screenshot({ path: `${out}/he-settings.png` });
    note("settings", await overflow(page));
    await page.locator("#ai-settings-dialog .dialog-close").click();
    const after = await options();
    assert.deepEqual(after, [before[0], "גמרא עם חזרות", ...before.slice(1)]);
    await page.selectOption("#calendar-cycle", "reviews"); await page.waitForTimeout(200);
    note("today", await panel(page));
    await page.reload(); await page.waitForSelector(".cal-part");
    assert.equal(await page.inputValue("#calendar-cycle"), "reviews");
    // One mark for the day.
    await page.click("#calendar-day-done");
    assert.equal(await page.locator(".dafyomi-day.selected.done").count(), 1);
    note("marked", await page.evaluate(() => localStorage.getItem("shas-radar:calendar-done")), await page.textContent("#calendar-day-learned"));
    // Each part opens its daf, and the reader's mark there is the page's, not the day's.
    await page.click("#calendar-day-done");
    for (const [i, path] of [[0, "50/a"], [1, "51/a"], [2, "51/a"]]) {
      await page.locator(".cal-part button").nth(i).click();
      await page.waitForFunction((p) => decodeURIComponent(location.pathname).endsWith(p), path);
      await page.waitForFunction(() => document.querySelector("#reader-page [data-segment], #reader-page p, #reader-page .segment")).catch(() => note("no text"));
      await page.waitForTimeout(700); note("opened", path, await page.textContent("#reader-citation"));
      if (i === 1) {
        assert.equal(await page.locator("#reader-day-switch").isVisible(), false);
        await shot(page, "he-reader");
        await page.locator("#reader-done-bottom").click();
        note("after the reader's mark", await page.evaluate(() => [localStorage.getItem("shas-radar:done"), localStorage.getItem("shas-radar:calendar-done")]));
      }
      await page.goBack(); await page.waitForSelector(".cal-part");
    }
    // Off again: back to Daf Yomi, the list as before.
    await page.click("#settings-btn"); await page.locator("#show-reviews-cycle").click(); await page.locator("#ai-settings-dialog .dialog-close").click();
    assert.deepEqual(await options(), before);
    assert.equal(await page.inputValue("#calendar-cycle"), "bavli");
    assert.equal(await page.locator(".cal-part").count(), 0);
    assert.equal(await page.locator("#calendar-day-open").isVisible(), true);
    await shot(page, "he-off-again");
    await page.context().close();
  }
  await Promise.all(Object.entries({
    "he-light": {}, "he-dark": { theme: "dark" }, "en-light": { lang: "en-US" }, "en-dark": { lang: "en-US", theme: "dark" }, "fr-light": { lang: "fr-FR" },
    "he-320-large": { width: 320, height: 568, size: "large" }, "fr-320-large": { lang: "fr-FR", width: 320, height: 568, size: "large" },
  }).map(async ([name, options]) => {
    const page = await open(options);
    await next(page); // January 2027
    for (const [what, n] of [["new", 4], ["review", 18], ["friday", 22]]) {
      await day(page, n); note(name, what, await panel(page), await overflow(page)); await shot(page, `${name}-jan-${what}`);
    }
    await next(page, 3); // April 2027
    for (const [what, n] of [["ending-friday", 16], ["ending-shabbat", 17]]) {
      await day(page, n); note(name, what, await panel(page), await overflow(page)); await shot(page, `${name}-apr-${what}`);
    }
    await page.context().close();
  }));
  {
    const page = await open();
    await next(page); await day(page, 18);
    await page.locator(".cal-part button").nth(1).click();
    await page.waitForFunction(() => document.querySelector(".reader-range-note"));
    note("range", decodeURIComponent(new URL(page.url()).pathname), await page.textContent(".reader-range-note"));
    await shot(page, "he-reader-range");
    await page.goBack(); await page.waitForSelector(".cal-part"); note("back", await panel(page));
    await page.click('#calendar-kind [data-kind="hebrew"]'); await page.waitForTimeout(200); note("hebrew month", await page.textContent("#dafyomi-title"), await overflow(page)); await shot(page, "he-hebrew-month");
    await page.click("#dafyomi-today"); await page.click('#calendar-kind [data-kind="gregorian"]');
    for (let i = 0; i < 3; i++) await page.click("#dafyomi-prev");
    await page.waitForTimeout(200); note("before the order", await page.textContent("#dafyomi-grid"));
    await page.context().close();
  }
  {
    const page = await open({ width: 1280, height: 800 }); await next(page); await day(page, 18); await shot(page, "he-wide"); await page.context().close();
  }
  note("DONE");
} catch (error) { for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${out}/failed.png` }).catch(() => {}); note("FAILED", String(error.stack)); process.exitCode = 1; }
writeFileSync("shots/out/log.txt", log.join("\n"));
await browser.close();
