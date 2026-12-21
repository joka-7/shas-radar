const test = require("node:test");
const assert = require("node:assert/strict");
const { chooser } = require("../../static/offline-store.js");

// Just enough of a page for the chooser: elements that hold children and answer change events.
function fakeElement(tag) {
  const listeners = {};
  const node = {
    tag, className: "", type: "", checked: false, disabled: false, hidden: false, children: [], parent: null,
    setAttribute() {},
    addEventListener(name, fn) { (listeners[name] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach((fn) => fn(event)); },
    appendChild(child) { child.parent = node; node.children.push(child); return child; },
    insertBefore(child, before) {
      child.parent = node;
      node.children.splice(node.children.indexOf(before), 0, child);
      return child;
    },
    get firstChild() { return node.children[0] || null; },
    set textContent(value) { node.children = []; node.text = value; },
    querySelectorAll(selector) {
      const wanted = selector.split(".").pop();
      const found = [];
      const walk = (n) => n.children.forEach((c) => {
        if (c.className.split(" ").includes(wanted)) found.push(c);
        walk(c);
      });
      walk(node);
      return found;
    },
  };
  return node;
}

function makeChooser() {
  global.document = {
    createElement: fakeElement,
    createTextNode: (text) => ({ className: "", children: [], text }),
  };
  const summary = fakeElement("p");
  const button = fakeElement("button");
  const texts = {
    "offline.selected": (v) => `${v.count} chosen`,
    "offline.saveSelected": (v) => `save ${v.size}`,
    "offline.selectAll": () => "select all",
  };
  const picker = chooser({
    summary, button, text: (key, vars) => (texts[key] ? texts[key](vars || {}) : key),
    format: (bytes) => `${bytes} B`, onSave: async () => {}, onDelete: async () => {},
  });
  const list = fakeElement("ul");
  const part = (id, bytes, saved = null) => ({ name: id, parts: [{ id, label: id, bytes, saved }] });
  return { picker, list, summary, part };
}

const boxesOf = (list) => list.querySelectorAll("offline-pick").filter((b) => b.className !== "offline-pick offline-pick-all");
const allBoxOf = (list) => list.querySelectorAll("offline-pick-all")[0];
const toggle = (box, on) => { box.checked = on; box.dispatchEvent({ type: "change" }); };

test("ticking select-all chooses every unsaved part and sums their sizes", () => {
  const { picker, list, summary, part } = makeChooser();
  picker.render(list, [part("a", 10), part("b", 20), part("c", 30)]);

  toggle(allBoxOf(list), true);

  assert.deepEqual(boxesOf(list).map((b) => b.checked), [true, true, true]);
  assert.equal(summary.text, "3 chosen");
  assert.deepEqual(picker.items().map((i) => i.id), ["a", "b", "c"]);
});

test("unticking one part clears the select-all box, and unticking select-all clears every part", () => {
  const { picker, list, part } = makeChooser();
  picker.render(list, [part("a", 10), part("b", 20)]);
  toggle(allBoxOf(list), true);

  toggle(boxesOf(list)[0], false);
  assert.equal(allBoxOf(list).checked, false);

  toggle(boxesOf(list)[0], true);
  assert.equal(allBoxOf(list).checked, true);
  toggle(allBoxOf(list), false);
  assert.deepEqual(picker.items(), []);
});

test("a part that is already saved is not chosen by select-all", () => {
  const { picker, list, part } = makeChooser();
  picker.render(list, [part("a", 10), part("b", 20), part("c", 30, 30)]);

  toggle(allBoxOf(list), true);

  assert.deepEqual(picker.items().map((i) => i.id), ["a", "b"]);
});

test("a list with fewer than two parts to choose gets no select-all box", () => {
  const { picker, list, part } = makeChooser();
  picker.render(list, [part("a", 10), part("b", 20, 20)]);

  assert.equal(allBoxOf(list), undefined);
});
