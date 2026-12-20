const test = require("node:test");
const assert = require("node:assert/strict");
const { reconcile, mergeOwnRecents } = require("../../static/drive-sync.js");

const NOW = 1_800_000_000_000;
const remoteItem = (sa) => ({ fileId: "f", sa, del: false });

test("an item missing here that this device synced before is marked deleted", () => {
  const actions = reconcile({}, { a: remoteItem(10) }, { a: { sa: 10 } }, NOW);
  assert.deepEqual(actions.map((a) => a.type), ["tombstone"]);
});

test("many items missing at once are restored from Drive, not marked deleted", () => {
  const names = ["a", "b", "c", "d"];
  const remote = Object.fromEntries(names.map((n) => [n, remoteItem(10)]));
  const ledger = Object.fromEntries(names.map((n) => [n, { sa: 10 }]));
  const actions = reconcile({}, remote, ledger, NOW);
  assert.deepEqual(actions.map((a) => a.type), ["pull", "pull", "pull", "pull"]);
});

test("three missing out of many kept items are still deletions", () => {
  const names = ["a", "b", "c", "d", "e", "f", "g"];
  const remote = Object.fromEntries(names.map((n) => [n, remoteItem(10)]));
  const ledger = Object.fromEntries(names.map((n) => [n, { sa: 10 }]));
  const local = { d: { savedAt: 10 }, e: { savedAt: 10 }, f: { savedAt: 10 }, g: { savedAt: 10 } };
  const types = reconcile(local, remote, ledger, NOW).filter((a) => a.type !== "note").map((a) => a.type);
  assert.deepEqual(types, ["tombstone", "tombstone", "tombstone"]);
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
