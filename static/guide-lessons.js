/*
 * The explanations of the guide (static/guide.js shows them): the short introduction, offered on the first
 * visit, the long one that goes on from it, topic after topic, and the list to choose one topic from.
 *
 * They only point: no page is opened, nothing is marked, saved or set. What is explained is found by the
 * ids the three apps share, and a button is named by the name it has on the page, so a renamed button
 * needs no change here.
 *
 * Shared by shas-radar, helech-va-ruach and ot-va-ot: change it in all three (shared-files.sha256).
 */
(function (root) {
  "use strict";

  function byId(id) {
    return document.getElementById(id);
  }

  function visible(node) {
    return !!node && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
  }

  function firstVisible(selector) {
    return Array.prototype.filter.call(document.querySelectorAll(selector), visible)[0];
  }

  // options: storage() -> localStorage; keys {seen, tried, stopped}: storage names; text(key, vars) -> label;
  // unitSelector, a passage; view(name) shows that view and returns what brings back the one before;
  // page() -> a promise that a page of the reader is loaded, or could not be; showResult(), showSaved(),
  // showDownloads(), showChat() show an example result, the saved list, the downloads of the book and the
  // chat, and return what closes them; showTimes(), where a page can be marked as learned several times,
  // shows that count; hasKey(): whether an AI key is saved; calendar {view, day(), cycle(), reminder}: its
  // tab and its parts; tabs, the choice between the forms of a page, where there are several; pageForm, the key of the words on how
  // the printed page is shown, where that can be set; noteLabel, the key of the notes button; week,
  // whether there is a weekly portion; install {hidden, text}: whether there is nothing to install, and
  // the key of how it is done; menuPicture(label) -> the "⋯" menu as it looks open, with that button
  // marked; putAway() closes a window that stood open under the settings and returns what opens it again, or
  // nothing; atHome() -> whether the visitor came to no particular page.
  function create(options) {
    var text = options.text;
    var guide = root.Guide.create({ text: text });
    var dialog = byId("guide-dialog");
    var list = byId("guide-list");
    var menu = byId("reader-more").querySelector("summary");
    var settings = byId("settings-guide").closest("dialog");

    // --- Steps ---
    // Each one shows what it speaks of: it opens the view or the window, and what it returns closes it again.

    function words(key, name) {
      return function () { return text(key, name && { name: text(name) }); };
    }

    function gathered() { return byId("reader").classList.contains("is-tidy"); }

    // `stage` after `view`; undone in the opposite order.
    function inView(view, step) {
      return Object.assign({ fromTop: view !== "read" }, step, {
        stage: function () {
          var leave = options.view(view);
          var close = step.stage && step.stage();
          return function () {
            if (close) close();
            leave();
          };
        },
      });
    }

    function unfold(details) {
      return function () {
        var was = details.open;
        details.open = true;
        return function () { details.open = was; };
      };
    }

    // What the page shows of its buttons is only "⋯", so that comes first, before the menu is shown open.
    function menuSteps() {
      return gathered() ? [inView("read", { opensMenu: true, text: words("guide.menuOpens"), target: function () { return menu; } })] : [];
    }

    // A button of the reader: in the "⋯" menu, shown open with the button marked, or on the page for who
    // chose to show the buttons there.
    function toolStep(button, label, key) {
      return inView("read", {
        text: function () {
          return text(gathered() ? "guide.menuTap" : "guide.tap", { name: text(label) }) + (key ? "\n" + text(key) : "");
        },
        target: function () { return gathered() ? menu : button; },
        picture: function () { return gathered() ? options.menuPicture(label) : null; },
      });
    }

    // In the settings, opened at the part that has `node`.
    function settingsStep(key, node, fold) {
      return {
        text: words(key),
        stage: function () {
          var close = fold && unfold(fold)();
          byId("settings-btn").click();
          return function () {
            settings.close();
            if (close) close();
          };
        },
        target: function () { return node; },
      };
    }

    function rowOf(id) { return byId(id).closest(".settings-row"); }
    function cardOf(id) { return byId(id).closest(".settings-card"); }

    // --- Lessons ---

    // Opens the row of the first passage, or closes it.
    function tapPassage() {
      var passage = firstVisible(".reader-page " + options.unitSelector);
      if (passage) passage.click();
    }

    function basics() {
      return [
        inView("read", {
          text: words("guide.basics.unit"),
          stage: function () {
            return function () {
              if (document.querySelector(".copy-row")) tapPassage();
            };
          },
          target: function () {
            // The page may be drawn again while it loads, and the row goes with it.
            if (!firstVisible(".copy-row")) tapPassage();
            return firstVisible(".copy-row");
          },
        }),
      ].concat(menuSteps(), [
        inView("read", {
          text: function () { return text(gathered() ? "guide.basics.menu" : "guide.basics.more"); },
          target: function () { return gathered() ? menu : byId("reader-tools"); },
          picture: function () { return gathered() ? options.menuPicture() : null; },
        }),
        { text: words("guide.basics.views"), fromTop: true, target: function () { return byId("view-tabs"); } },
        settingsStep("guide.basics.settings", cardOf("text-size-switch")),
      ]);
    }

    function search() {
      return [
        inView("search", {
          text: words("guide.search.try"),
          target: function () { return firstVisible("#search-form .field"); },
        }),
        inView("search", {
          text: words("guide.search.open", "reader.openInReader"),
          stage: options.showResult,
          target: function () { return firstVisible("#results .card"); },
        }),
      ];
    }

    // The reader itself may be out of sight by now, behind another tab of the app.
    function shownInReader(node) {
      for (; node.id !== "reader"; node = node.parentElement) {
        if (getComputedStyle(node).display === "none") return false;
      }
      return true;
    }

    function study() {
      var commentaries = byId("reader-commentaries");
      var note = byId("reader-note-box");
      var steps = [inView("read", {
        text: words("guide.study.page"),
        target: function () { return firstVisible("#reader-book-panel, .reader .reader-controls .reader-row"); },
      })];
      if (options.tabs && shownInReader(options.tabs)) { // not every book has more than one form
        steps.push(inView("read", { text: words("guide.study.tab"), target: function () { return options.tabs; } }));
      }
      steps.push(
        inView("read", { text: words("guide.study.find"), target: function () { return byId("reader-search-form"); } }),
        inView("read", {
          text: function () { return text("guide.study.move", { previous: text("reader.previous"), next: text("reader.next") }); },
          target: function () { return Array.from(document.querySelector("#reader .reader-nav").querySelectorAll(".reader-step")); },
        })
      );
      if (!commentaries.hidden) {
        steps.push(inView("read", {
          text: words("guide.study.choose"),
          stage: unfold(commentaries),
          target: function () { return [commentaries, byId("reader-commentaries-panel")]; },
        }));
      }
      return steps.concat(menuSteps(), [
        toolStep(byId("reader-note-summary"), options.noteLabel),
        inView("read", { text: words("guide.study.note"), stage: unfold(note), target: function () { return note; } }),
        inView("read", { text: words("guide.study.done", "reader.done"), target: function () { return byId("reader-done"); } }),
      ], options.showTimes ? [inView("read", {
        text: words("guide.study.times"),
        stage: options.showTimes,
        target: function () { return [byId("reader-done"), byId("reader-done-times")]; },
      })] : []);
    }

    function week() {
      return [["guide.week.day", ".week-day a"], ["guide.week.done", ".week-day-checks"]].map(function (entry) {
        return inView("week", { text: words(entry[0]), target: function () { return firstVisible(entry[1]); } });
      });
    }

    function calendar() {
      return [
        inView(options.calendar.view, { text: words("guide.calendar.day"), target: options.calendar.day }),
        inView(options.calendar.view, { text: words("guide.calendar.cycle"), target: options.calendar.cycle }),
        inView(options.calendar.view, {
          text: words("guide.calendar.reminder"),
          stage: unfold(options.calendar.reminder),
          target: function () { return options.calendar.reminder; },
        }),
      ];
    }

    function saved() {
      return menuSteps().concat([
        toolStep(byId("reader-save"), "reader.save", "guide.saved.page"),
        inView("read", {
          text: words("guide.saved.list", "reader.savedList"),
          stage: options.showSaved,
          target: function () { return byId("reader-saved-panel"); },
        }),
      ]);
    }

    function offline() {
      return menuSteps().concat([
        toolStep(byId("reader-offline"), "offline.readerButton"),
        inView("read", {
          text: words("guide.offline.choose"),
          stage: options.showDownloads,
          target: function () { return byId("offline-dialog"); },
        }),
        settingsStep("guide.offline.books", byId("offline-section")),
      ]);
    }

    function install() {
      return [settingsStep(options.install.text, document.querySelector("#ai-settings-dialog [data-install-row]"))];
    }

    function apps() {
      var button = byId("apps-btn");
      var opened = byId("apps-menu");
      return [{
        text: words("guide.apps.open"),
        fromTop: true,
        stage: function () {
          if (!opened.hidden) return null;
          button.click();
          return function () { if (!opened.hidden) button.click(); };
        },
        target: function () { return [button, opened]; },
      }];
    }

    function sync() {
      return [settingsStep("guide.sync.connect", byId("drive-section")), settingsStep("guide.sync.moment", byId("drive-moment"))];
    }

    // The buttons at the top of the chat: [its name, what it does].
    var CHAT_BUTTONS = [
      ["chat.save", "guide.ai.save"],
      ["chat.savedList", "guide.ai.saved"],
      ["chat.select", "guide.ai.select"],
      ["chat.external", "guide.ai.external"],
    ];

    function ai() {
      return menuSteps().concat([
        toolStep(byId("reader-ai-toggle"), "reader.aiToggle"),
        inView("read", {
          text: words("guide.ai.passage"),
          stage: function () {
            var toggle = byId("reader-ai-toggle");
            var was = toggle.getAttribute("aria-pressed") === "true";
            if (!was) toggle.click();
            return function () { if (!was) toggle.click(); };
          },
          target: function () { return firstVisible(".reader-page .seg-ai"); },
        }),
        inView("read", {
          text: words("guide.ai.chat"),
          stage: options.showChat,
          target: function () { return byId("ai-chat-dialog"); },
        }),
        inView("read", {
          text: function () {
            return CHAT_BUTTONS.map(function (entry) { return entry.map(function (key) { return text(key); }); });
          },
          stage: options.showChat,
          target: function () { return byId("ai-chat-save").parentElement; },
        }),
        settingsStep(options.hasKey() ? "guide.ai.keys" : "guide.ai.key", byId("ai-section"), byId("ai-section")),
      ]);
    }

    function settingsTour() {
      return [settingsStep("guide.settings.look", cardOf("text-size-switch"))]
        .concat(options.pageForm ? [settingsStep(options.pageForm, rowOf("printed-page-switch"))] : [],
          [settingsStep("guide.settings.rest", cardOf("recent-limit"))]);
    }

    function labelButtons(done) {
      var names = { "sync-chip": "guide.buttons.sync", "reader-search-go": "guide.buttons.find" }; // where its own label says less
      var icons = document.querySelectorAll(".header-top > button, .reader-search-go, .reader-head [aria-label], #search-tools [aria-label]");
      guide.label(Array.prototype.map.call(icons, function (node) {
        var name = Object.keys(names).filter(function (key) { return node.classList.contains(key); })[0];
        return { node: node, name: name ? text(names[name]) : node.getAttribute("aria-label") };
      }), done);
    }

    // --- The list ---

    // In the order of the list. steps() are shown by the guide, or start(done) shows something else; `page`
    // where they show a page of the reader;
    // `needs` is hidden where the browser or the server does not offer it.
    var LESSONS = [
      { id: "basics", steps: basics, page: true },
      { id: "search", steps: search },
      { id: "study", steps: study, page: true },
      { id: "week", steps: week, left: !options.week },
      { id: "calendar", steps: calendar },
      { id: "saved", steps: saved, page: true },
      { id: "offline", steps: offline, page: true, needs: byId("reader-offline") },
      { id: "install", steps: install, needs: options.install },
      { id: "sync", steps: sync, needs: byId("drive-section") },
      { id: "ai", steps: ai, page: true },
      { id: "apps", steps: apps },
      { id: "settings", steps: settingsTour },
      { id: "buttons", start: labelButtons },
    ];

    function offered(lesson) { return !lesson.left && !(lesson.needs && lesson.needs.hidden); }

    // The topics of the long introduction, in its order: from studying a page to what is set up once. The first is
    // the short introduction.
    var LONG = [["basics"], ["study"], ["saved"], ["week"], ["calendar"], ["search"], ["ai"], ["offline"], ["sync"], ["install", "apps"]];

    // [{name: the key of its name, lessons}], without what is not offered here.
    function topics() {
      return LONG.map(function (ids) {
        var lessons = LESSONS.filter(function (lesson) { return ids.indexOf(lesson.id) >= 0 && offered(lesson); });
        return { name: lessons.length > 1 ? "guide.installApps" : lessons.length && "guide." + lessons[0].id, lessons: lessons };
      }).filter(function (topic) { return topic.lessons.length; });
    }

    function triedLessons() {
      try {
        var ids = JSON.parse(options.storage().getItem(options.keys.tried));
        return Array.isArray(ids) ? ids : [];
      } catch (err) {
        return []; // storage blocked, or a value that is not JSON
      }
    }

    function rememberTried(id) {
      var others = triedLessons().filter(function (tried) { return tried !== id; });
      try {
        options.storage().setItem(options.keys.tried, JSON.stringify(others.concat(id)));
      } catch (err) {
        /* the list just does not show it as read */
      }
    }

    // --- Where the long introduction was stopped ---

    function keepStopped(name) {
      try {
        options.storage().setItem(options.keys.stopped, name);
      } catch (err) {
        /* the next time it begins from its start */
      }
      showStopped();
    }

    // The number of the topic it was stopped at; 0, its start, for none.
    function stoppedAt() {
      var name = null;
      try { name = options.storage().getItem(options.keys.stopped); } catch (err) { /* storage blocked */ }
      return Math.max(0, topics().findIndex(function (topic) { return topic.name === name; }));
    }

    // Its row in the settings names that topic.
    function showStopped() {
      var at = stoppedAt();
      byId("guide-long-hint").hidden = at > 0;
      byId("guide-long-stopped").hidden = at === 0;
      var name = byId("guide-long-topic");
      name.dataset.i18n = topics()[at].name; // drawn again with the rest when the language changes
      name.textContent = text(name.dataset.i18n);
    }

    // What stood open under the settings comes back once the visitor left the list, or a lesson in its middle.
    var bringBack = null;
    var reading = false;

    function left() {
      var back = bringBack;
      bringBack = null;
      if (back) back();
    }

    // Read to its end, it goes on to `next`; closed in the middle, the visitor is back on the page.
    function start(lesson, next) {
      reading = true;
      function done(completed) {
        reading = false;
        if (!completed) {
          left();
          return;
        }
        rememberTried(lesson.id);
        next();
      }
      if (lesson.start) lesson.start(done);
      else if (lesson.page) options.page().then(function () { guide.run(lesson.steps(), done); });
      else guide.run(lesson.steps(), done);
    }

    // Its last card offers to go on to the long one.
    function startShort() {
      reading = true;
      options.page().then(function () {
        guide.run(basics(), function (completed) {
          if (completed) rememberTried("basics");
          if (completed === "more") {
            runLong(1);
            return;
          }
          reading = false;
          left();
        }, { more: { words: text("guide.long.more", { n: topics().length - 1 }), label: text("guide.long.goOn") } });
      });
    }

    function startLong() {
      reading = true;
      options.page().then(function () { runLong(stoppedAt()); });
    }

    // All the topics as one guide, from topic number `from`.
    function runLong(from) {
      var all = topics();
      var steps = [];
      all.forEach(function (topic, n) {
        topic.at = steps.length;
        topic.lessons.forEach(function (lesson) {
          // "⋯" opens a menu: said once, in the first topic.
          steps = steps.concat(lesson.steps().filter(function (step) { return n === 0 || !step.opensMenu; }));
        });
        topic.size = steps.length - topic.at;
      });
      function numberOf(index) {
        return all.filter(function (topic) { return topic.at <= index; }).length - 1;
      }
      var now = from;
      guide.run(steps, function (completed) {
        reading = false;
        keepStopped(completed || now === 0 ? "" : all[now].name);
        left();
      }, {
        topics: {
          from: all[from].at,
          of: function (index) {
            var n = numberOf(index);
            var line = text("guide.topic", { n: n + 1, total: all.length });
            if (all[n].size > 1) line += " · " + text("guide.step", { n: index - all[n].at + 1, total: all[n].size });
            return { name: text(all[n].name), line: line, part: n + 1, parts: all.length };
          },
          next: function (index) {
            var following = all[numberOf(index) + 1];
            return following && following.at;
          },
          skip: text("guide.topicSkip"),
          moved: function (before, index) {
            var left = all[now];
            now = Math.min(numberOf(index), all.length - 1);
            if (index === before + 1 && index === left.at + left.size) {
              left.lessons.forEach(function (lesson) { rememberTried(lesson.id); });
            }
          },
        },
      });
    }

    function openMenu() {
      var tried = triedLessons();
      list.textContent = "";
      LESSONS.forEach(function (lesson) {
        if (!offered(lesson)) return;
        var button = document.createElement("button");
        button.type = "button";
        var name = document.createElement("span");
        name.textContent = text("guide." + lesson.id);
        button.appendChild(name);
        if (tried.indexOf(lesson.id) >= 0) {
          var mark = document.createElement("span");
          mark.className = "guide-tried";
          mark.textContent = "✓ " + text("guide.tried");
          button.appendChild(mark);
        }
        button.addEventListener("click", function (event) {
          event.stopPropagation(); // the page takes a tap outside for one that closes what is open
          dialog.close();
          start(lesson, openMenu);
        });
        var item = document.createElement("li");
        item.appendChild(button);
        list.appendChild(item);
      });
      dialog.showModal();
    }

    byId("guide-close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      if (!reading && !dialog.open) left();
    });
    [["settings-guide", startShort], ["settings-guide-long", startLong], ["settings-guide-list", openMenu]].forEach(function (row) {
      byId(row[0]).addEventListener("click", function () {
        settings.close();
        bringBack = options.putAway ? options.putAway() : null;
        row[1]();
      });
    });
    showStopped();

    // Once, on the first visit, unless the visitor came to a place (a link to a page).
    function offer() {
      try {
        if (options.storage().getItem(options.keys.seen) || !options.atHome()) return;
        options.storage().setItem(options.keys.seen, "1");
      } catch (err) {
        return; // it could not be remembered, so it would come back on every visit
      }
      guide.ask(text("guide.offer"), text("guide.start"), text("guide.later"), function (yes) {
        if (yes) startShort();
      });
    }

    offer();
  }

  root.GuideLessons = { create: create };
})(window);
