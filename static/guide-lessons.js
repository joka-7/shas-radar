/*
 * The explanations of the short guide (static/guide.js shows them), the list they are chosen from, and
 * the offer of the first ones on the first visit.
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
    return !!node && node.getClientRects().length > 0;
  }

  function firstVisible(selector) {
    return Array.prototype.filter.call(document.querySelectorAll(selector), visible)[0];
  }

  // options: storage() -> localStorage; keys {seen, tried}: storage names; text(key, vars) -> label;
  // unitSelector, a passage; calendar {view, grid}: its tab, and the selector of its days; tabs, the
  // choice between the forms of a page, where there are several; pageForm, the key of the words on how
  // the printed page is shown, where that can be set; noteLabel, the key of the notes button; week,
  // whether there is a weekly portion; install {hidden, text}: whether there is nothing to install, and
  // the key of how it is done; menuPicture(label) -> the "⋯" menu as it looks open, with that button
  // marked; atHome() -> whether the visitor came to no particular page.
  function create(options) {
    var text = options.text;
    var guide = root.Guide.create({ text: text });
    var dialog = byId("guide-dialog");
    var list = byId("guide-list");
    var menu = byId("reader-more").querySelector("summary");
    var settings = byId("settings-guide").closest("dialog");

    // --- Steps ---

    function words(key, name) {
      return function () { return text(key, name && { name: text(name) }); };
    }

    // Something in one of the views. While another view is open it points at the tab that leads there.
    function inView(view, find, step) {
      var tab = byId("view-tabs").querySelector('[data-view="' + view + '"]');
      function elsewhere() { return !tab.classList.contains("active"); }
      return {
        text: step.text,
        passage: step.passage,
        target: function () { return elsewhere() ? tab : find(); },
        picture: function () { return !elsewhere() && step.picture ? step.picture() : null; },
        lead: function () {
          return [elsewhere() && text("guide.inTab", { name: tab.textContent.trim() }), step.lead && step.lead()]
            .filter(Boolean).join("\n");
        },
      };
    }

    function gathered() { return byId("reader").classList.contains("is-tidy"); }

    // What the page shows of its buttons is only "⋯", so that is explained before the menu is shown open.
    function menuSteps() {
      return gathered() && visible(menu) ? [inView("read", function () { return menu; }, { text: words("guide.menuOpens") })] : [];
    }

    // A button of the reader: in the "⋯" menu, shown open with the button marked, or on the page for who
    // chose to show the buttons there. From another view the menu is only named.
    function toolStep(button, label, key) {
      return inView("read", function () { return gathered() ? menu : button; }, {
        text: words(key),
        lead: function () { return gathered() && !visible(menu) && text("guide.inMenu", { name: text(label) }); },
        picture: function () { return gathered() ? options.menuPicture(label) : null; },
      });
    }

    function settingsStep(key) {
      return {
        text: words(key),
        target: function () { return byId("settings-btn"); },
        lead: words("guide.inSettings"),
      };
    }

    // --- Lessons ---

    function basics() {
      return [
        inView("read", function () { return firstVisible(".reader-page " + options.unitSelector); }, { text: words("guide.basics.unit"), passage: true }),
        inView("read", function () { return visible(menu) ? menu : byId("reader-tools"); }, {
          text: function () { return text(gathered() ? "guide.basics.menu" : "guide.basics.more"); },
        }),
        { text: words("guide.basics.views"), target: function () { return byId("view-tabs"); } },
        { text: words("guide.basics.settings"), target: function () { return byId("settings-btn"); } },
      ];
    }

    function search() {
      function openLink() {
        return Array.prototype.filter.call(document.querySelectorAll("#results a.copy"), function (link) {
          return link.textContent === text("reader.openInReader");
        })[0];
      }
      return [
        inView("search", function () { return firstVisible("#search-form .input"); }, { text: words("guide.search.try") }),
        inView("search", function () { return openLink() || firstVisible("#search-form [type=submit]"); }, {
          text: words("guide.search.open", "reader.openInReader"),
        }),
      ];
    }

    function study() {
      var commentaries = byId("reader-commentaries");
      // Not every book has more than one form. Before the reader is opened its buttons are not drawn.
      var forms = options.tabs && (byId("reader").hidden || visible(options.tabs));
      function choice() { return firstVisible("#reader-book-panel, .reader .reader-controls .reader-row"); }
      return [
        inView("read", choice, { text: words("guide.study.page") }),
      ].concat(forms ? [
        inView("read", function () { return options.tabs; }, { text: words("guide.study.tab") }),
      ] : [], commentaries.hidden ? [] : [
        inView("read", function () { return commentaries; }, { text: words("guide.study.choose") }),
      ], menuSteps(), [
        toolStep(byId("reader-note-summary"), options.noteLabel, "guide.study.note"),
        inView("read", function () { return byId("reader-done"); }, { text: words("guide.study.done", "reader.done") }),
      ]);
    }

    function week() {
      return ["guide.week.day", "guide.week.done"].map(function (key) {
        return inView("week", function () { return firstVisible(".week-day a"); }, { text: words(key) });
      });
    }

    function calendar() {
      return ["guide.calendar.day", "guide.calendar.cycle"].map(function (key) {
        return inView(options.calendar.view, function () { return firstVisible(options.calendar.grid); }, { text: words(key) });
      });
    }

    function saved() {
      return menuSteps().concat([
        toolStep(byId("reader-save"), "reader.save", "guide.saved.page"),
        toolStep(byId("reader-saved").querySelector("summary"), "reader.savedList", "guide.saved.list"),
      ]);
    }

    function offline() {
      return menuSteps().concat([
        toolStep(byId("reader-offline"), "offline.readerButton", "guide.offline.choose"),
        settingsStep("guide.offline.books"),
      ]);
    }

    function install() {
      return [settingsStep(options.install.text)];
    }

    function sync() {
      return [settingsStep("guide.sync.connect")];
    }

    function ai() {
      return menuSteps().concat([toolStep(byId("reader-ai-toggle"), "reader.aiToggle", "guide.ai.passage"), settingsStep("guide.ai.key")]);
    }

    function settingsTour() {
      return [settingsStep("guide.settings.look")]
        .concat(options.pageForm ? [settingsStep(options.pageForm)] : [], [settingsStep("guide.settings.rest")]);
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

    // In the order of the list. steps() are shown by the guide, or start(done) shows something else;
    // `needs` is hidden where the browser or the server does not offer it.
    var LESSONS = [
      { id: "basics", steps: basics },
      { id: "search", steps: search },
      { id: "study", steps: study },
      { id: "week", steps: week, left: !options.week },
      { id: "calendar", steps: calendar },
      { id: "saved", steps: saved },
      { id: "offline", steps: offline, needs: byId("reader-offline") },
      { id: "install", steps: install, needs: options.install },
      { id: "sync", steps: sync, needs: byId("drive-section") },
      { id: "ai", steps: ai },
      { id: "settings", steps: settingsTour },
      { id: "buttons", start: labelButtons },
    ];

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

    // Read to its end, it goes on to `next`; closed in the middle, the visitor is back on the page.
    function start(lesson, next) {
      function done(completed) {
        if (!completed) return;
        rememberTried(lesson.id);
        if (next) next();
      }
      if (lesson.start) lesson.start(done);
      else guide.run(lesson.steps(), done);
    }

    function openMenu() {
      var tried = triedLessons();
      list.textContent = "";
      LESSONS.forEach(function (lesson) {
        if (lesson.left || (lesson.needs && lesson.needs.hidden)) return;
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
        button.addEventListener("click", function () {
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
    byId("settings-guide").addEventListener("click", function () {
      settings.close();
      openMenu();
    });

    // Once, on the first visit, unless the visitor came to a place (a link to a page).
    function offer() {
      try {
        if (options.storage().getItem(options.keys.seen) || !options.atHome()) return;
        options.storage().setItem(options.keys.seen, "1");
      } catch (err) {
        return; // it could not be remembered, so it would come back on every visit
      }
      guide.ask(text("guide.offer"), text("guide.start"), text("guide.later"), function (yes) {
        if (yes) start(LESSONS[0]);
      });
    }

    offer();
  }

  root.GuideLessons = { create: create };
})(window);
