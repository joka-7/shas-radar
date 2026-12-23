const test = require("node:test");
const assert = require("node:assert/strict");
const { reconcile, mergeOwnRecents } = require("../../static/drive-sync.js");

const NOW = 1_800_000_000_000;
const remoteItem = (sa) => ({ fileId: "f", sa, del: false });

test("an item the visitor deleted here is marked deleted on Drive", () => {
  const actions = reconcile({}, { a: remoteItem(10) }, { a: { sa: 10 } }, NOW, { a: true });
  assert.deepEqual(actions.map((a) => a.type), ["tombstone"]);
});

test("an item that is only missing here is restored from Drive, however few are missing", () => {
  const actions = reconcile({}, { a: remoteItem(10) }, { a: { sa: 10 } }, NOW);
  assert.deepEqual(actions.map((a) => a.type), ["pull"]);
});

test("only the items marked deleted are deleted; the others that are missing come back", () => {
  const names = ["a", "b", "c", "d"];
  const remote = Object.fromEntries(names.map((n) => [n, remoteItem(10)]));
  const ledger = Object.fromEntries(names.map((n) => [n, { sa: 10 }]));
  const types = reconcile({}, remote, ledger, NOW, { b: true }).map((a) => a.type);
  assert.deepEqual(types, ["pull", "tombstone", "pull", "pull"]);
});

test("an item never synced here is pulled", () => {
  assert.deepEqual(reconcile({}, { a: remoteItem(10) }, {}, NOW).map((a) => a.type), ["pull"]);
});

test("a device that lost its storage keeps the entries its recent file already held", () => {
  const before = [{ id: "a", at: 5 }, { id: "b", at: 7 }];
  assert.deepEqual(mergeOwnRecents([], before, {}).map((e) => e.id), ["b", "a"]);
});

test("recent entries merge by id, newest first, and drop the hidden ones", () => {
  const before = [{ id: "a", at: 5 }, { id: "b", at: 7 }, { id: "c", at: 9 }];
  const current = [{ id: "a", at: 20 }];
  const merged = mergeOwnRecents(current, before, { c: 9 });
  assert.deepEqual(merged.map((e) => [e.id, e.at]), [["a", 20], ["b", 7]]);
});

// A fake Drive and device, to run a whole sync of the recent list.
function fakeDevice({ ownEntries, localEntries }) {
  const files = new Map();
  files.set("own1", { name: "recent-aaaaaaaaaaaaaaaa", props: { sa: "5", del: "0" }, content: JSON.stringify({ v: 1, entries: ownEntries, hidden: [] }) });
  const storage = new Map([
    ["t:drive-on", "1"],
    ["t:drive-device", "aaaaaaaaaaaaaaaa"],
    ["t:drive-token", JSON.stringify({ token: "x", exp: NOW + 3_600_000 })],
  ]);
  const local = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
  const received = [];
  const fetchFn = async (url, init = {}) => {
    const reply = (body, text) => ({ ok: true, status: 200, json: async () => body, text: async () => text });
    if (url.includes("/upload/drive/v3/files")) {
      const content = init.body.split("\r\n\r\n").slice(2).join("").split("\r\n--")[0];
      const id = decodeURIComponent((url.match(/files\/([^?]+)/) || [])[1] || "new");
      files.set(id, { ...(files.get(id) || { name: "recent-aaaaaaaaaaaaaaaa" }), props: { sa: "9", del: "0" }, content });
      return reply({});
    }
    if (url.includes("alt=media")) return reply({}, files.get(decodeURIComponent(url.match(/files\/([^?]+)/)[1])).content);
    return reply({ files: [...files].map(([id, f]) => ({ id, name: f.name, appProperties: f.props })) });
  };
  const sync = require("../../static/drive-sync.js").create({
    clientId: "c", prefix: "t", fetch: fetchFn, local, now: () => NOW, subtle: require("node:crypto").webcrypto.subtle,
    store: { listKept: async () => [], put: async () => {}, remove: async () => {} },
    validate: (item) => item,
    recents: { own: async () => ({ entries: localEntries, hidden: {} }), receive: async (r) => { received.push(...r.entries); return true; } },
  });
  return { files, sync, received };
}

test("a sync of a device with no local recents restores its file's entries and keeps them on Drive", async () => {
  const entry = { id: "daf|a", kind: "daf", title: "ערכין י״ד.", at: 1000 };
  const { files, sync, received } = fakeDevice({ ownEntries: [entry], localEntries: [] });
  await sync.syncNow();
  assert.deepEqual(received.map((e) => e.id), ["daf|a"]);
  assert.deepEqual(JSON.parse(files.get("own1").content).entries.map((e) => e.id), ["daf|a"]);
});

// A fake Drive holding one saved item that this device synced before and no longer has locally.
async function deviceMissingAnItem() {
  const { nameOf, create } = require("../../static/drive-sync.js");
  const subtle = require("node:crypto").webcrypto.subtle;
  const id = "chat|1";
  const name = await nameOf(id, subtle);
  const files = new Map([["f1", { name, props: { sa: "5", del: "0" }, content: JSON.stringify({ v: 1, item: { id, title: "t" } }) }]]);
  const storage = new Map([
    ["t:drive-on", "1"],
    ["t:drive-device", "aaaaaaaaaaaaaaaa"],
    ["t:drive-token", JSON.stringify({ token: "x", exp: NOW + 3_600_000 })],
    ["t:drive-ledger", JSON.stringify({ [name]: { sa: 5 } })],
  ]);
  const local = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
  const put = [];
  const fetchFn = async (url, init = {}) => {
    const reply = (body, text) => ({ ok: true, status: 200, json: async () => body, text: async () => text });
    if (url.includes("/upload/drive/v3/files")) {
      const metadata = JSON.parse(init.body.split("\r\n\r\n")[1].split("\r\n--")[0]);
      const fileId = decodeURIComponent((url.match(/files\/([^?]+)/) || [])[1] || "new");
      files.set(fileId, { ...(files.get(fileId) || { name }), props: metadata.appProperties });
      return reply({});
    }
    if (url.includes("alt=media")) return reply({}, files.get(decodeURIComponent(url.match(/files\/([^?]+)/)[1])).content);
    return reply({ files: [...files].map(([fileId, f]) => ({ id: fileId, name: f.name, appProperties: f.props })) });
  };
  const sync = create({
    clientId: "c", prefix: "t", fetch: fetchFn, local, now: () => NOW, subtle,
    store: { listKept: async () => [], put: async (item) => { put.push(item.id); }, remove: async () => {} },
    validate: (item) => ({ ...item }),
    recents: { own: async () => ({ entries: [], hidden: {} }), receive: async () => false },
  });
  return { files, sync, put, storage };
}

test("an item that is only missing here is brought back from Drive, not deleted there", async () => {
  const { files, sync, put } = await deviceMissingAnItem();
  await sync.syncNow();
  assert.deepEqual(put, ["chat|1"]);
  assert.equal(files.get("f1").props.del, "0");
});

test("an item the visitor deleted here is marked deleted on Drive, and the mark is then forgotten", async () => {
  const { files, sync, put, storage } = await deviceMissingAnItem();
  sync.markDeleted("chat|1");
  await sync.syncNow();
  assert.deepEqual(put, []);
  assert.equal(files.get("f1").props.del, "1");
  assert.equal(storage.has("t:drive-deleted"), false);
});

// Two apps with one Google project share one hidden Drive folder.
test("a file another app wrote is left alone, and new files carry this app's name", async () => {
  const { nameOf, create } = require("../../static/drive-sync.js");
  const subtle = require("node:crypto").webcrypto.subtle;
  const [theirs, mine, old] = await Promise.all(["chat|1", "chat|2", "chat|3"].map((id) => nameOf(id, subtle)));
  const file = (name, id, app) => ({ name, props: { sa: "5", del: "0", ...(app && { app }) }, content: JSON.stringify({ v: 1, item: { id, title: "t" } }) });
  const files = new Map([
    ["theirs", file(theirs, "chat|1", "other")],
    ["old", file(old, "chat|3")],
    ["their-recent", { name: "recent-bbbbbbbbbbbbbbbb", props: { sa: "5", del: "0", app: "other" }, content: JSON.stringify({ entries: [{ id: "x", kind: "search", title: "x", at: 1 }] }) }],
  ]);
  const storage = new Map([["t:drive-on", "1"], ["t:drive-device", "aaaaaaaaaaaaaaaa"], ["t:drive-token", JSON.stringify({ token: "x", exp: NOW + 3_600_000 })]]);
  const local = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
  const created = [];
  const fetchFn = async (url, init = {}) => {
    const reply = (body, text) => ({ ok: true, status: 200, json: async () => body, text: async () => text });
    if (url.includes("/upload/drive/v3/files")) {
      created.push(JSON.parse(init.body.split("\r\n\r\n")[1].split("\r\n--")[0]));
      return reply({});
    }
    if (url.includes("alt=media")) return reply({}, files.get(decodeURIComponent(url.match(/files\/([^?]+)/)[1])).content);
    return reply({ files: [...files].map(([id, f]) => ({ id, name: f.name, appProperties: f.props })) });
  };
  const put = [];
  const recents = [];
  const sync = create({
    clientId: "c", prefix: "t", fetch: fetchFn, local, now: () => NOW, subtle,
    store: { listKept: async () => [{ id: "chat|2", title: "t", savedAt: 7 }], put: async (item) => { put.push(item.id); }, remove: async () => {} },
    validate: (item) => ({ ...item }),
    recents: { own: async () => ({ entries: [], hidden: {} }), receive: async (r) => { recents.push(...r.entries); return false; } },
  });

  await sync.syncNow();

  assert.deepEqual(put, ["chat|3"]);
  assert.deepEqual(recents, []);
  assert.deepEqual(created.map((m) => [m.name, m.appProperties.app]), [[mine, "t"], ["recent-aaaaaaaaaaaaaaaa", "t"]]);
});

// Learned marks: flat maps in localStorage, merged per entry across devices.
function markDevices() {
  const { create } = require("../../static/drive-sync.js");
  const files = new Map();
  let clock = NOW;
  let created = 0;
  const fetchFn = async (url, init = {}) => {
    const reply = (body, text) => ({ ok: true, status: 200, json: async () => body, text: async () => text });
    if (url.includes("/upload/drive/v3/files")) {
      const [metadata, content] = init.body.split("\r\n\r\n").slice(1).map((part) => part.split("\r\n--")[0]);
      const id = decodeURIComponent((url.match(/files\/([^?]+)/) || [])[1] || `f${++created}`);
      const meta = JSON.parse(metadata);
      files.set(id, { name: meta.name || files.get(id).name, props: meta.appProperties.app ? meta.appProperties : files.get(id).props, content });
      return reply({});
    }
    if (url.includes("alt=media")) return reply({}, files.get(decodeURIComponent(url.match(/files\/([^?]+)/)[1])).content);
    return reply({ files: [...files].map(([id, f]) => ({ id, name: f.name, appProperties: f.props })) });
  };
  return (device, initial) => {
    const storage = new Map(Object.entries({
      "t:drive-on": "1",
      "t:drive-device": device.repeat(16),
      "t:drive-token": JSON.stringify({ token: "x", exp: NOW * 2 }),
      ...initial,
    }));
    const local = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
    const sync = create({
      clientId: "c", prefix: "t", fetch: fetchFn, local, now: () => ++clock, subtle: require("node:crypto").webcrypto.subtle,
      store: { listKept: async () => [], put: async () => {}, remove: async () => {} },
      validate: (item) => item,
      marks: { done: "t:done", times: "t:times" },
    });
    return { sync: () => sync.syncNow(), read: (k) => JSON.parse(storage.get(k) || "null"), write: (k, v) => storage.set(k, JSON.stringify(v)) };
  };
}

const AT = "2026-01-02T00:00:00.000Z";

test("marks made on two devices are both kept on both", async () => {
  const device = markDevices();
  const phone = device("a", { "t:done": JSON.stringify({ x: AT }) });
  const laptop = device("b", { "t:done": JSON.stringify({ y: AT }), "t:times": JSON.stringify({ y: 3 }) });
  await phone.sync();
  await laptop.sync();
  await phone.sync();
  assert.deepEqual(phone.read("t:done"), { x: AT, y: AT });
  assert.deepEqual(laptop.read("t:done"), { x: AT, y: AT });
  assert.deepEqual(phone.read("t:times"), { y: 3 });
});

test("an unmarked page stays unmarked on the other device", async () => {
  const device = markDevices();
  const phone = device("a", { "t:done": JSON.stringify({ x: AT }) });
  const laptop = device("b", {});
  await phone.sync();
  await laptop.sync();
  phone.write("t:done", {});
  await phone.sync();
  await laptop.sync();
  assert.deepEqual(laptop.read("t:done"), {});
});

test("a store that is missing or damaged here unmarks nothing", async () => {
  const device = markDevices();
  const phone = device("a", { "t:done": JSON.stringify({ x: AT }) });
  const laptop = device("b", { "t:done": "not json" });
  await phone.sync();
  await laptop.sync();
  await phone.sync();
  assert.deepEqual(phone.read("t:done"), { x: AT });
});
