/*
 * The short guide: one explanation at a time, in a card of its own colour at the bottom of the screen,
 * and a ring around the thing it explains. It is only read: "next", "previous" and "close" are all there is to tap.
 *
 * Everything stands in a modal dialog over the whole screen, so nothing of the page can be tapped
 * meanwhile. The page may be scrolled to show what is explained, and goes back when the guide ends; its
 * own listeners hear nothing of that, or it would remember a line the visitor never read.
 *
 * Shared by shas-radar, helech-va-ruach and ot-va-ot: change it in all three (shared-files.sha256).
 */
(function (root) {
  "use strict";

  var GAP = 6; // between two labels
  var EDGE = 24; // from the side of the screen
  var MARGIN = 20; // from what is explained to the top of the screen and to the card
  var LONG_TEXT = 4; // lines; of a longer text only the first three are marked
  var MORE_TEXT = 76; // of the text after them, left in view
  var RING = 8;
  var UNDER = 16; // from the ringed button to the picture under it
  var LEAST_PICTURE = 96;
  var DOUBLE_TAP_MS = 350;
  var HEARD_BY_THE_PAGE = ["scroll", "wheel", "touchstart", "mousedown", "keydown"];

  // Where each label goes under its button: as high as it fits without covering an earlier label.
  // boxes: [{x, y, width, height}], x and y the wanted corner.
  function stack(boxes) {
    var placed = [];
    boxes.forEach(function (box) {
      var y = box.y;
      function clash() {
        return placed.filter(function (other) {
          return box.x < other.x + other.width + GAP && other.x < box.x + box.width + GAP
            && y < other.y + other.height + GAP && other.y < y + box.height + GAP;
        })[0];
      }
      for (var hit = clash(); hit; hit = clash()) y = hit.y + hit.height + GAP;
      placed.push(Object.assign({}, box, { y: y }));
    });
    return placed;
  }

  // How far to scroll so that the box {top, bottom} is in the room above the card, as little as possible.
  function scrollFor(box, room) {
    if (box.top < MARGIN) return box.top - MARGIN;
    return Math.max(0, Math.min(Math.ceil(box.bottom + MARGIN - room), box.top - MARGIN)); // the page scrolls by whole pixels
  }

  // Where the third line of a long text ends; nothing for a text short enough to be marked whole.
  // rects: the boxes {top, bottom, width, height} of its pieces, in the order of reading.
  function thirdLineEnd(rects) {
    var ends = [];
    rects.forEach(function (rect) {
      if (!rect.width) return;
      var last = ends.length - 1;
      if (last < 0 || rect.top > ends[last] - rect.height / 3) ends.push(rect.bottom);
      else ends[last] = Math.max(ends[last], rect.bottom);
    });
    return ends.length > LONG_TEXT ? ends[2] : undefined;
  }

  function element(tag, className) {
    var node = document.createElement(tag);
    node.className = className;
    return node;
  }

  function button(className, label, onClick) {
    var node = element("button", className);
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", onClick);
    return node;
  }

  function visible(node) {
    return node && node.getClientRects().length ? node : null;
  }

  function muffle(event) {
    event.stopImmediatePropagation();
  }

  function swallow(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // options: text(key, vars) -> label.
  function create(options) {
    var overlay = element("dialog", "guide-overlay");
    var open = null; // {draw, done, scroll: where the page was}
    var watcher = new ResizeObserver(function () { redraw(); });

    function redraw() {
      if (open) open.draw();
    }

    function scrollPage(top) {
      root.scrollTo({ top: top, behavior: "instant" });
    }

    // `draw` lays out what the overlay shows, now and whenever the page under it changes its size.
    function show(draw, done) {
      finish(false);
      open = { draw: draw, done: done, scroll: root.scrollY };
      HEARD_BY_THE_PAGE.forEach(function (name) { root.addEventListener(name, muffle, true); });
      document.documentElement.classList.add("guide-open");
      document.body.appendChild(overlay);
      overlay.showModal();
      draw();
      watcher.observe(document.body);
    }

    function finish(completed, stayPut) {
      if (!open) return;
      var ended = open;
      open = null;
      watcher.disconnect();
      if (!stayPut) scrollPage(ended.scroll);
      if (overlay.open) overlay.close();
      overlay.remove();
      overlay.textContent = "";
      document.documentElement.classList.remove("guide-open");
      HEARD_BY_THE_PAGE.forEach(function (name) { root.removeEventListener(name, muffle, true); });
      // The second tap of a double one would land on the page that was under the button.
      root.addEventListener("click", swallow, true);
      setTimeout(function () { root.removeEventListener("click", swallow, true); }, DOUBLE_TAP_MS);
      ended.done(completed);
    }

    // Escape, or the phone's back button. The event comes late, when the next step may already be open.
    overlay.addEventListener("close", function () { if (!overlay.open) finish(false); });
    overlay.addEventListener("click", function (event) { event.stopPropagation(); });
    root.addEventListener("popstate", function () { finish(false, true); }); // the page is another one now
    root.addEventListener("pagehide", function () { finish(false); });
    root.addEventListener("resize", redraw);
    // The page notes the line in view when it is hidden, so it is back in its place by then.
    root.addEventListener("visibilitychange", function () {
      if (!open) return;
      if (document.visibilityState === "hidden") scrollPage(open.scroll);
      else redraw();
    }, true);

    // The card's own line on top, its words, and its buttons [{label, action, main}].
    function card(title, words, buttons, onClose) {
      var node = element("div", "guide-card");
      node.tabIndex = -1; // it takes the focus, and the next Tab is its first button
      var head = element("div", "guide-card-head");
      var heading = element("span", "guide-count");
      heading.textContent = title;
      head.appendChild(heading);
      if (onClose) head.appendChild(button("guide-stop", options.text("guide.close"), onClose));
      var said = element("div", "guide-words");
      said.setAttribute("role", "status");
      words.filter(Boolean).forEach(function (line) {
        var paragraph = element("p", "");
        paragraph.textContent = line;
        said.appendChild(paragraph);
      });
      var row = element("div", "guide-actions");
      buttons.forEach(function (entry) {
        row.appendChild(button(entry.main ? "guide-main" : "guide-other", entry.label, entry.action));
      });
      node.append(head, said, row);
      return node;
    }

    // What to put a ring around: `target`, or its first lines if it is a long text, and never more than
    // there is room for above the card.
    function markOf(target, passage, room) {
      var box = target.getBoundingClientRect();
      var end;
      if (passage) {
        var range = document.createRange();
        range.selectNodeContents(target);
        end = thirdLineEnd(Array.from(range.getClientRects()));
      }
      var bottom = end || Math.min(box.bottom, box.top + room - 2 * MARGIN);
      return { top: box.top, bottom: bottom, left: box.left, right: box.right, cut: !!end };
    }

    // Puts the card in the overlay, always at the bottom of the screen, and a ring around `target` in the
    // room above it. `picture` stands right under the target; `passage` says that the target is a text.
    function put(node, target, picture, passage) {
      overlay.textContent = "";
      overlay.appendChild(node);
      overlay.setAttribute("aria-label", options.text("guide.title"));
      overlay.classList.toggle("is-dim", !target);
      node.focus({ preventScroll: true });
      if (!target) return;
      var room = root.innerHeight - node.offsetHeight;
      var below = 0;
      if (picture) {
        overlay.appendChild(picture);
        picture.style.maxHeight = Math.max(LEAST_PICTURE, room - 2 * MARGIN - target.offsetHeight - UNDER) + "px";
        below = UNDER + picture.offsetHeight;
        var marked = picture.querySelector(".is-explained");
        if (marked) picture.scrollTop = marked.offsetTop - (picture.clientHeight - marked.offsetHeight) / 2;
      }
      scrollPage(open.scroll);
      var mark = markOf(target, passage, room);
      root.scrollBy({
        top: scrollFor({ top: mark.top, bottom: mark.bottom + below + (mark.cut ? MORE_TEXT : 0) }, room), behavior: "instant",
      });
      mark = markOf(target, passage, room);
      var ring = element("div", "guide-ring");
      ring.style.cssText = "top:" + (mark.top - RING) + "px;left:" + (mark.left - RING) + "px;width:"
        + (mark.right - mark.left + 2 * RING) + "px;height:" + (mark.bottom - mark.top + 2 * RING) + "px";
      overlay.prepend(ring);
      if (!picture) return;
      // From the side of the button that has room for it.
      var fits = mark.left + picture.offsetWidth + EDGE <= root.innerWidth;
      picture.style.left = (fits ? mark.left : mark.right - picture.offsetWidth) + "px";
      picture.style.top = mark.bottom + UNDER + "px";
    }

    return {
      // steps: [{text() -> the words, target() -> what they are about, or nothing, lead() -> a line before
      // them, or nothing, picture() -> an element to show under the target, or nothing,
      // passage: whether the target is a text}]; done(completed) when it ends, however it ends.
      run: function (steps, done) {
        var index = 0;
        var shownAt = 0;
        function go(by) {
          if (Date.now() - shownAt < DOUBLE_TAP_MS) return; // the second tap of a double one
          shownAt = Date.now();
          index += by;
          if (index === steps.length) finish(true);
          else redraw();
        }
        show(function () {
          var step = steps[index];
          var last = index === steps.length - 1;
          var buttons = [{ label: options.text(last ? "guide.done" : "guide.next"), action: function () { go(1); }, main: true }];
          if (index > 0) buttons.unshift({ label: options.text("guide.previous"), action: function () { go(-1); } });
          put(card(
            steps.length > 1 ? options.text("guide.step", { n: index + 1, total: steps.length }) : options.text("guide.title"),
            [step.lead && step.lead(), step.text()], buttons, function () { finish(false); }
          ), visible(step.target()), step.picture && step.picture(), step.passage);
        }, done);
      },
      // A question before the guide; done(yes).
      ask: function (words, yes, no, done) {
        show(function () {
          put(card(options.text("guide.title"), [words], [
            { label: no, action: function () { finish(false); } },
            { label: yes, action: function () { finish(true); }, main: true },
          ]), null);
        }, done);
      },
      // The name of every button given ({node, name}), beside it on the page, until the next tap.
      label: function (buttons, done) {
        show(function () {
          overlay.textContent = "";
          overlay.classList.remove("is-dim");
          scrollPage(0);
          var layer = button("guide-labels", "", function () { finish(true); });
          layer.setAttribute("aria-label", options.text("guide.close"));
          overlay.appendChild(layer);
          var tags = buttons.filter(function (entry) { return visible(entry.node); }).map(function (entry) {
            var tag = element("span", "guide-label");
            tag.textContent = entry.name;
            layer.appendChild(tag);
            var box = entry.node.getBoundingClientRect();
            var middle = box.left + box.width / 2;
            return {
              tag: tag, button: box, middle: middle, width: tag.offsetWidth, height: tag.offsetHeight, y: box.bottom + 14,
              x: Math.max(GAP, Math.min(middle - tag.offsetWidth / 2, root.innerWidth - tag.offsetWidth - GAP)),
            };
          });
          stack(tags).forEach(function (spot) {
            spot.tag.style.left = spot.x + "px";
            spot.tag.style.top = spot.y + "px";
            var frame = document.createElement("i");
            frame.style.cssText = "left:" + spot.button.left + "px;top:" + spot.button.top + "px;width:"
              + spot.button.width + "px;height:" + spot.button.height + "px";
            var line = document.createElement("b");
            line.style.cssText = "left:" + spot.middle + "px;top:" + spot.button.bottom + "px;height:"
              + (spot.y - spot.button.bottom) + "px";
            layer.prepend(frame, line);
          });
          layer.focus({ preventScroll: true });
        }, done);
      },
    };
  }

  var api = { create: create, stack: stack, scrollFor: scrollFor, thirdLineEnd: thirdLineEnd };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Guide = api;
})(typeof window !== "undefined" ? window : globalThis);
