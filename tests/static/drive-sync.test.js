const test = require("node:test");
const assert = require("node:assert/strict");
const { reconcile } = require("../../static/drive-sync.js");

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
