/*
 * Shas Radar — frontend.
 *
 * Plain ES2020, no build step and no framework. The server does the matching
 * and returns the context window already sliced, so this file is only
 * concerned with asking, rendering, and the small interactions around a
 * result (copy, expand to full paragraph, language switching).
 *
 * The UI supports Hebrew, English and French (see i18n.js, loaded before
 * this file). The Talmud text itself -- KWIC context, the full paragraph,
 * and the citation -- is never translated; it stays in the original
 * Hebrew/Aramaic in every locale, same as פסוק לשם never translates a verse.
 */

(function () {
  "use strict";

  // An older link names the page in the hash (#/daf/...): make it the address before anything reads it.
  (function adoptLegacyAddress() {
    var url = PageRouter.legacyHashToUrl(location.hash, location.search);
    if (url) history.replaceState(null, "", url);
  })();

  // Mobile browsers skip :active/tap-highlight rendering on pages with no
  // touch listeners (treated as passively scrollable) -- this one-time
  // no-op listener makes tap feedback on the footer icon links actually
  // render.
  document.addEventListener("touchstart", function () {}, { passive: true });

  var t = I18N.t;
  var plural = I18N.plural;

  var LOCALE_STORAGE_KEY = "shas-radar:locale";
  var BOOK_STORAGE_KEY = "shas-radar:book";

  var form = document.getElementById("search-form");
  var input = document.getElementById("q");
  var submit = document.getElementById("submit");
  var clearBtn = document.getElementById("clear");
  var results = document.getElementById("results");
  var searchHeadEl = document.getElementById("search-head");
  var toastEl = document.getElementById("toast");
  var wakingEl = document.getElementById("waking");
  var tractateSelect = document.getElementById("tractate");
  var bookSelect = document.getElementById("book");
  var bookField = document.getElementById("book-field");
  var langSwitch = document.getElementById("lang-switch");
  var settingsBtn = document.getElementById("settings-btn");

  // A menu of the other apps in the header, one tap from anywhere. It copies the list in the
  // settings dialog each time it opens, so the apps and their translated names live in one place.
  (function wireAppSwitcher() {
    var button = document.getElementById("apps-btn");
    var menu = document.getElementById("apps-menu");
    // Each app's own logo, from its own address; an app whose logo is not there is listed without one.
    var ICON_PATHS = { "kavanu-yahad.vercel.app": "/icon-192.png" };
    function addIcon(entry) {
      var link = entry.querySelector("a");
      if (!link) return;
      var origin;
      try { origin = new URL(link.href).origin; } catch (err) { return; }
      var image = document.createElement("img");
      image.className = "apps-menu-icon";
      image.alt = "";
      image.width = 40;
      image.height = 40;
      image.loading = "lazy";
      image.src = origin + (ICON_PATHS[new URL(origin).hostname] || "/icons/app-icon.png");
      image.addEventListener("error", function () { image.remove(); });
      var text = document.createElement("span");
      text.className = "apps-menu-text";
      while (link.firstChild) text.appendChild(link.firstChild);
      link.appendChild(image);
      link.appendChild(text);
    }
    function close() {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
    }
    button.addEventListener("click", function () {
      if (!menu.hidden) { close(); return; }
      var list = menu.querySelector("ul");
      list.textContent = "";
      document.querySelectorAll("#settings-apps li").forEach(function (item) {
        if (menu.contains(item) || item.querySelector('a[href*="kach-mispar"]')) return; // not a study app
        var entry = item.cloneNode(true);
        addIcon(entry);
        list.appendChild(entry);
      });
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
    });
    document.addEventListener("click", function (event) {
      if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) close();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) { close(); button.focus(); }
    });
  })();
  var aiDialog = document.getElementById("ai-settings-dialog");

  var before = 5;
  var after = 5;

  // Batch size for both the initial search and each "show more" page --
  // matches the server's own default limit (app/search.py DEFAULT_LIMIT).
  var PAGE_SIZE = 50;

  var inFlight = null;

  // The current UI language, and enough state to redraw without a network
  // round-trip when it changes: the last successful search response (plus
  // the before/after/tractate it was made with), the tractate list (its
  // option labels are locale-dependent), and the footer's word/tractate
  // totals.
  var locale = loadLocale();
  var lastSearchData = null;
  var searchAnswer = null; // the AI answer shown for the results on screen: {text, groups}
  var searchShowingSaved = false; // the results on screen are a copy kept on the device
  var lastSearchQuery = ""; // the query that produced lastSearchData, which the box may no longer show
  var lastSnapshot = null;
  var lastTractates = null;

  // The books the API offers (GET /api/books), and which one is selected.
  // "" means the server's own default until the list arrives. tractatesBook
  // is the book whose tractate list was requested last, so a slower, older
  // response never overwrites a newer one.
  var lastBooks = null;
  var bookDefault = "";
  var selectedBook = loadStoredBook();
  var SEARCH_LANG_KEY = "shas-radar:search-lang";
  var ENGLISH_SEARCH_BOOK = "bavli";
  var searchLangSwitch = document.getElementById("search-lang-switch");
  var searchLangField = document.getElementById("search-lang-field");
  var niqqudBox = document.getElementById("niqqud");
  var examplesBox = document.getElementById("examples");
  var tractatesBook = null;

  function loadLocale() {
    try {
      var stored = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored && I18N.isSupported(stored)) return stored;
    } catch (err) {
      /* private browsing / storage disabled -- fall through to the default */
    }
    return I18N.DEFAULT_LOCALE;
  }

  function loadStoredBook() {
    try {
      return localStorage.getItem(BOOK_STORAGE_KEY) || "";
    } catch (err) {
      return "";
    }
  }

  function saveBook(value) {
    try {
      localStorage.setItem(BOOK_STORAGE_KEY, value);
    } catch (err) {
      /* not remembered next visit; the picker still works */
    }
  }

  function saveLocale(value) {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, value);
    } catch (err) {
      /* not persisted this session; the switcher still works */
    }
  }

  var DIR = { he: "rtl", en: "ltr", fr: "ltr" };

  // --- Small helpers -----------------------------------------------------

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // The credit lines under a page sit behind one "credits" button instead of showing as open text.
  function creditsFold(className) {
    var fold = el("details", className);
    fold.appendChild(el("summary", null, t(locale, "footer.creditsTitle")));
    return fold;
  }

  function pageCredits(page) {
    var fold = page.querySelector(".credit-fold");
    if (!fold) {
      fold = creditsFold("credit-fold");
      page.appendChild(fold);
    }
    return fold;
  }

  /*
   * A run of Hebrew/Aramaic text (a citation, the search term itself)
   * embedded inside a page that may currently be laid out left-to-right.
   * Isolating it keeps the bidi algorithm from reordering it around
   * neighbouring punctuation -- without this, a citation like "ברכות ה."
   * can render with the period on the wrong side once the page itself is
   * ltr for en/fr.
   */
  function hebrewSpan(tag, className, text) {
    var node = el(tag, className, text);
    node.setAttribute("dir", "rtl");
    return node;
  }

  function toast(message, duration) {
    toastEl.textContent = message;
    // Raised again each time, and after this tap is over, so that it stands above a window that opened meanwhile.
    if (toastEl.showPopover) setTimeout(function () {
      if (toastEl.matches(":popover-open")) toastEl.hidePopover();
      toastEl.showPopover();
    }, 0);
    toastEl.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, duration || 1900);
  }

  // Tractate/seder names switch with the locale using the English name
  // already carried on every match and in /api/tractates. There's no
  // separate set of French names, so French falls back to English rather
  // than leaving just this one label in Hebrew.
  function localizedName(he, en) {
    return locale === "he" ? he : (en || he);
  }

  // Free hosts sleep the server when idle; show a notice only once a request
  // has been pending a couple of seconds, so it never flashes on a normal
  // warm response. Reference-counted since the initial page load fires two
  // requests (health + tractate list) at once.
  var WAKE_DELAY_MS = 2500;
  var wakeTimer = null;
  var wakingRefs = 0;

  function armWaking() {
    wakingRefs++;
    if (wakingRefs === 1) {
      wakeTimer = setTimeout(function () { wakingEl.hidden = false; }, WAKE_DELAY_MS);
    }
    var disarmed = false;
    return function disarmWaking() {
      if (disarmed) return;
      disarmed = true;
      wakingRefs = Math.max(0, wakingRefs - 1);
      if (wakingRefs === 0) {
        clearTimeout(wakeTimer);
        wakingEl.hidden = true;
      }
    };
  }

  // --- Talking to the API --------------------------------------------------

  /*
   * fetch, but patient about a sleeping backend.
   *
   * On the free plan the API sleeps after 15 idle minutes and takes up to a
   * minute to come back. The page is served from a CDN and so paints long
   * before that, and the request that arrives meanwhile does not simply wait:
   * whatever sits in front of the API answers first, with a gateway error or a
   * dropped connection, well before the app itself is up. Retrying is what
   * turns that into the wait it looks like it should be -- the caller's promise
   * stays pending, so the "waking the server" notice stays up and the request
   * completes on its own once the API answers.
   *
   * Only transport failures and gateway statuses are retried. A 4xx is the API
   * itself talking (a bad query, a missing key) and is returned as-is.
   */
  var WAKE_RETRY_BUDGET_MS = 90000;
  var KEPT_COPY_WAIT_MS = 4000; // as long as the service worker waits for a file (static/sw.js)
  var WAKE_RETRY_STEPS_MS = [1000, 2000, 3000, 5000, 5000, 8000];
  var GATEWAY_STATUSES = [502, 503, 504];
  // A 503 with code "memory" means the server is awake but short of memory: a
  // couple of short retries (the server already waited for room itself), then
  // the caller shows the "busy" message with the chance to try again.
  var BUSY_RETRY_STEPS_MS = [3000, 6000];

  function setWakingMessage(key) {
    var node = wakingEl.querySelector("[data-i18n]");
    node.setAttribute("data-i18n", key);
    node.textContent = t(locale, key);
  }

  function isBusyResponse(response) {
    if (response.status !== 503) return Promise.resolve(false);
    return response.clone().json().then(function (body) {
      return body.code === "memory";
    }, function () { return false; });
  }

  // --- Saving for use with no network ------------------------------------------
  // Nothing is saved without the visitor's tap. The settings list each book's tractates, to save one
  // with its pages and Rashi and Tosafot (or every commentary and the English, by a checkbox); the
  // reader can save the tractate it shows; the first visit points once to the settings. A saved
  // tractate is the API's own answers, kept by static/offline-store.js, and opened from there before
  // the API is asked.
  var offlineStore = window.OfflineStore
    ? window.OfflineStore.create("shas-radar-offline-v1", function (path) { return networkFetch(path, {}); })
    : null;

  // Books saved for searching with no connection (static/saved-search.mjs). The Android app carries its own.
  var canSaveSearch = !window.DEVICE_ANSWER && typeof caches !== "undefined" && typeof DecompressionStream === "function";
  var savedSearch = null;
  function loadSavedSearch() {
    if (!savedSearch) {
      savedSearch = import("/saved-search.mjs").then(function (module) {
        var search = module.createSavedSearch(function (path) { return networkFetch(path, {}); });
        search.sizes = module.SAVABLE;
        return search;
      });
      savedSearch.catch(function () { savedSearch = null; });
    }
    return savedSearch;
  }
  function searchSaved(path, options) {
    if (!canSaveSearch) return null;
    return loadSavedSearch()
      .then(function (search) { return search.answer(path, options); })
      .catch(function () { return null; });
  }

  // What is saved on this device comes before the server (static/saved-first.js).
  var savedFirst = window.SavedFirst
    ? window.SavedFirst.create({
      store: offlineStore,
      network: networkFetch,
      device: searchSaved,
      apiBase: window.API_BASE,
      gatewayStatuses: GATEWAY_STATUSES,
    })
    : networkFetch;

  function apiFetch(path, options) {
    // The Android app answers from the books it carries; null means this is for the server.
    var held = window.DEVICE_ANSWER ? window.DEVICE_ANSWER(path, options || {}) : null;
    return held || savedFirst(path, options);
  }

  // `onTrouble`, if given, is called each time a try fails and another is coming.
  function networkFetch(path, options, onTrouble) {
    options = options || {};
    // With no connection at all there is no server to wake: fail now rather than retry.
    if (navigator.onLine === false && (window.PAGE_ORIGIN || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
      return Promise.reject(codedError("offline"));
    }
    // A POST can have a cost on the far side (POST /api/analyze spends a model
    // call), so it gets one retry to cover a dropped connection, not a full
    // wake's worth.
    var maxAttempts = (options.method || "GET").toUpperCase() === "GET"
      ? WAKE_RETRY_STEPS_MS.length + 1
      : 2;
    var deadline = Date.now() + WAKE_RETRY_BUDGET_MS;

    // On a weak connection a request can neither answer nor fail. A GET gives up when the time for
    // waking the server has run out, so the page can say so and offer what is saved.
    function send() {
      var whole = fetch(window.API_BASE + path, options);
      if ((options.method || "GET").toUpperCase() !== "GET") return whole;
      return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { reject(codedError("offline")); }, Math.max(deadline - Date.now(), 0));
        whole.then(function (response) {
          return response.clone().arrayBuffer().then(function () { return response; });
        }).then(resolve, reject).then(function () { clearTimeout(timer); });
      });
    }

    function attempt(n) {
      return send().then(function (response) {
        if (GATEWAY_STATUSES.indexOf(response.status) === -1) return response;
        return isBusyResponse(response).then(function (busy) {
          return busy ? retryBusy(0, response) : retryOr(n, response, null);
        });
      }, function (error) {
        // The caller aborted (a superseded search) -- not a failure to retry.
        if (error && error.name === "AbortError") throw error;
        return retryOr(n, null, error);
      });
    }

    function retryBusy(n, response) {
      if (n >= BUSY_RETRY_STEPS_MS.length || (options.method || "GET").toUpperCase() !== "GET") {
        setWakingMessage("waking.message");
        return response;
      }
      if (options.signal && options.signal.aborted) throw new Error("aborted");
      setWakingMessage("busy.message");
      return new Promise(function (resolve) { setTimeout(resolve, BUSY_RETRY_STEPS_MS[n]); })
        .then(send)
        .then(function (next) {
          return isBusyResponse(next).then(function (busy) {
            if (busy) return retryBusy(n + 1, next);
            setWakingMessage("waking.message");
            return next;
          });
        });
    }

    function retryOr(n, response, error) {
      var waitMs = WAKE_RETRY_STEPS_MS[n] || WAKE_RETRY_STEPS_MS[WAKE_RETRY_STEPS_MS.length - 1];
      if (n + 1 >= maxAttempts || Date.now() + waitMs > deadline) {
        if (response) return response;
        throw error;
      }
      if (options.signal && options.signal.aborted) throw new Error("aborted");
      if (onTrouble) onTrouble();
      return new Promise(function (resolve) { setTimeout(resolve, waitMs); })
        .then(function () { return attempt(n + 1); });
    }

    return attempt(0).catch(function (error) {
      // fetch rejects with a TypeError, in the browser's own English, when nothing answered.
      if (!(error instanceof TypeError)) throw error;
      throw codedError(navigator.onLine === false ? "offline" : "unreachable");
    });
  }

  // --- Stepper controls ----------------------------------------------------

  function wireStepper(containerId, min, max, onChange) {
    var container = document.getElementById(containerId);
    var output = container.querySelector(".stepper-value");
    var value = parseInt(output.textContent, 10);
    var set = function (next) {
      value = Math.max(min, Math.min(max, next));
      output.textContent = String(value);
      onChange(value);
    };

    container.querySelectorAll(".stepper-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        set(value + parseInt(button.dataset.step, 10));
      });
    });
    return set;
  }

  var setBefore = wireStepper("stepper-before", 1, 50, function (v) { before = v; syncStaleNotice(); });
  var setAfter = wireStepper("stepper-after", 1, 50, function (v) { after = v; syncStaleNotice(); });

  // --- Rendering -----------------------------------------------------------

  function copyButton(result) {
    var button = el("button", "copy", t(locale, "copy.button"));
    button.type = "button";

    button.addEventListener("click", function () {
      var quote = result.before + " " + result.match + " " + result.after;
      var payload = '"...' + quote.trim() + '..." (' + result.citation + ")";

      function done() {
        button.textContent = t(locale, "copy.done");
        button.classList.add("done");
        toast(t(locale, "copy.toastCopied"));
        setTimeout(function () {
          button.textContent = t(locale, "copy.button");
          button.classList.remove("done");
        }, 1900);
      }

      function legacyCopy() {
        var area = document.createElement("textarea");
        area.value = payload;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand("copy");
          done();
        } catch (err) {
          toast(t(locale, "copy.toastFailed"));
        }
        document.body.removeChild(area);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).then(done, legacyCopy);
      } else {
        legacyCopy();
      }
    });

    return button;
  }

  // Hands the address of what is on screen to the OS share sheet, or copies it. The
  // address already holds the page or the search (#/daf/..., #q=...), so opening it
  // shows the same thing.
  function shareLink(url, title) {
    function copied() {
      toast(t(locale, "share.linkCopied"));
    }
    function copy() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(copied, function () {
          toast(t(locale, "copy.toastFailed"));
        });
        return;
      }
      var area = document.createElement("textarea");
      area.value = url;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        copied();
      } catch (err) {
        toast(t(locale, "copy.toastFailed"));
      }
      document.body.removeChild(area);
    }
    if (navigator.share) {
      navigator.share({ title: title, url: url }).catch(function (err) {
        if (err && err.name === "AbortError") return; // the visitor cancelled the share sheet
        copy();
      });
    } else {
      copy();
    }
  }

  // The address of a page (a path) or of a search (a #q= hash on the home page), to hand to someone.
  function pageUrl(target) {
    // The Android app's own address is not one anybody else can open (mobile/src/native.js).
    return (window.PAGE_ORIGIN || location.origin) + (target.charAt(0) === "#" ? "/" : "") + target;
  }

  /*
   * Hands the result off to whatever the OS offers to share text with
   * (Messages, WhatsApp, Mail, …) via the Web Share API. Browsers without it
   * (most desktop browsers) fall back to the same clipboard copy the Copy
   * button does, so the action is never a dead end -- just a slower one.
   */
  function shareButton(result) {
    var button = el("button", "copy", t(locale, "share.button"));
    button.type = "button";

    button.addEventListener("click", function () {
      var quote = result.before + " " + result.match + " " + result.after;
      var payload = '"...' + quote.trim() + '..." (' + result.citation + ")";

      function legacyCopy() {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload).then(function () {
            toast(t(locale, "copy.toastCopied"));
          }, function () {
            toast(t(locale, "copy.toastFailed"));
          });
          return;
        }
        var area = document.createElement("textarea");
        area.value = payload;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand("copy");
          toast(t(locale, "copy.toastCopied"));
        } catch (err) {
          toast(t(locale, "copy.toastFailed"));
        }
        document.body.removeChild(area);
      }

      if (navigator.share) {
        navigator.share({ text: payload }).catch(function (err) {
          if (err && err.name === "AbortError") return; // the visitor cancelled the share sheet
          legacyCopy();
        });
      } else {
        legacyCopy();
      }
    });

    return button;
  }

  // --- AI-connections selection --------------------------------------------
  //
  // Opt-in: every result card carries its own checkbox (see resultCard),
  // none checked by default. Only cards actually rendered on screen can be
  // selected at all -- there's no "select everything, including results not
  // yet loaded" shortcut, so what gets sent to the AI is always exactly what
  // the visitor can see and has chosen. Capped at SELECTION_CAP total across
  // every group, matching app/ai.py's own per-request prompt-size caps.
  var SELECTION_CAP = 15;

  function createSelection() {
    var byQuery = {}; // query -> array of result refs, insertion order
    var order = []; // query insertion order, so groups() has a stable shape
    var listeners = [];

    function count() {
      var total = 0;
      for (var q in byQuery) total += byQuery[q].length;
      return total;
    }

    var api = {
      toggle: function (query, result, checked) {
        var arr = byQuery[query];
        if (!arr) {
          arr = byQuery[query] = [];
          order.push(query);
        }
        var idx = arr.indexOf(result);
        if (checked && idx === -1) {
          if (count() >= SELECTION_CAP) return false; // cap reached, not applied
          arr.push(result);
        } else if (!checked && idx !== -1) {
          arr.splice(idx, 1);
        }
        listeners.forEach(function (fn) { fn(); });
        return true;
      },
      isSelected: function (query, result) {
        var arr = byQuery[query];
        return !!arr && arr.indexOf(result) !== -1;
      },
      count: count,
      groups: function () {
        return order
          .map(function (q) { return { query: q, results: byQuery[q].slice() }; })
          .filter(function (g) { return g.results.length > 0; });
      },
      onChange: function (fn) { listeners.push(fn); },
    };
    return api;
  }

  // The commentary on one page of a book, as GET /api/commentary answers it.
  function fetchCommentary(book, tractate, daf, amud, commentary) {
    var params = new URLSearchParams({ book: book, tractate: tractate, daf: String(daf), amud: amud });
    if (commentary) params.set("commentary", commentary);
    return apiFetch("/api/commentary?" + params.toString()).then(function (response) {
      if (!response.ok) throw new Error("commentary " + response.status);
      return response.json();
    });
  }

  // "Rashi on this page": the comments on the result's page, fetched the first
  // time the section is opened (a failed fetch can be retried by reopening it).
  function commentaryBlock(result) {
    var details = document.createElement("details");
    details.className = "paragraph commentary";
    var summary = document.createElement("summary");
    summary.textContent = t(locale, "commentary.show");
    var body = el("div", "commentary-body");
    details.appendChild(summary);
    details.appendChild(body);

    var loaded = false;
    details.addEventListener("toggle", function () {
      if (!details.open || loaded) return;
      loaded = true;
      body.textContent = t(locale, "commentary.loading");
      fetchCommentary(result.book, result.tractate.he, result.daf, result.amud)
        .then(function (data) { renderCommentary(body, data); })
        .catch(function () {
          loaded = false;
          body.textContent = t(locale, "commentary.error");
        });
    });
    return details;
  }

  function renderCommentary(body, data) {
    body.textContent = "";
    if (!data.comments.length) {
      body.textContent = t(locale, "commentary.none");
      return;
    }
    data.comments.forEach(function (comment) {
      body.appendChild(commentParagraph({ id: "rashi" }, comment));
    });
    if (data.license) {
      body.appendChild(el("p", "attribution", t(locale, "commentary.credit", { license: data.license })));
    }
    if (/^https:\/\//.test(data.sefariaUrl || "")) {
      var link = el("a", "copy", t(locale, "openInSefaria"));
      link.href = httpsUrl(data.sefariaUrl);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      body.appendChild(link);
    }
  }

  // Outside Hebrew, the English of the paragraph a match is in, under the match. The page's
  // translation is lined up with the page's paragraphs, which `result.segment` counts; a page
  // without one leaves the card as it was.
  function resultTranslation(result) {
    if (result.lang === "en" || textLang() !== "en" || result.book !== READER_BOOK || typeof result.segment !== "number") return null;
    var node = el("p", "card-translation");
    node.lang = "en";
    node.setAttribute("dir", "ltr");
    node.hidden = true;
    pageTranslation(result.tractate.he, result.daf, result.amud).then(function (loaded) {
      var english = loaded.segments[result.segment];
      if (!english) return;
      node.textContent = english;
      node.appendChild(el("span", "card-translation-credit", t(locale, "result.translationBy", { license: loaded.license || "" })));
      node.hidden = false;
    }).catch(function () { /* the Hebrew stands alone */ });
    return node;
  }

  function resultCard(result, query, selection) {
    var card = el("article", "card");

    var head = el("div", "card-head");
    var book = bookById(result.book);
    if (book && lastBooks.length > 1) {
      head.appendChild(el("span", "badge", localizedName(book.he, book.en)));
    }
    head.appendChild(el("span", "badge badge-tractate", localizedName(result.tractate.he, result.tractate.en)));
    head.appendChild(hebrewSpan("span", "badge", result.citation));
    var kindLabel = t(locale, result.kind === "exact" ? "matchKind.exact" : "matchKind.withPrefix");
    if (result.lang !== "en") head.appendChild(el("span", "badge", kindLabel));
    card.appendChild(head);

    var kwic = el("p", "kwic");
    kwic.setAttribute("dir", result.lang === "en" ? "ltr" : "rtl");
    if (result.lang === "en") kwic.lang = "en";
    if (result.before) kwic.appendChild(el("span", "context", result.before + " "));
    kwic.appendChild(el("span", "match", result.match));
    if (result.after) kwic.appendChild(el("span", "context", " " + result.after));
    card.appendChild(kwic);

    var translation = resultTranslation(result);
    if (translation) card.appendChild(translation);

    var details = document.createElement("details");
    details.className = "paragraph";
    var summary = document.createElement("summary");
    summary.textContent = t(locale, "result.showFullParagraph");
    details.appendChild(summary);
    details.appendChild(hebrewSpan("p", "paragraph-text", result.fullParagraph));
    card.appendChild(details);

    // A book keyed to the same pages (Rashi, for the Bavli) can be opened right
    // under the result, for the page the match is on.
    var host = bookById(result.book);
    if (host && host.commentary && result.daf) card.appendChild(commentaryBlock(result));

    var foot = el("div", "card-foot");
    foot.appendChild(copyButton(result));
    foot.appendChild(shareButton(result));
    if (result.book === READER_BOOK && result.daf) foot.appendChild(readerLink(result));
    // Same row, same size, as copy/Sefaria above -- a third pill-shaped
    // control rather than a separate label sitting above the card, which
    // read as unrelated to this card's own actions.
    var selectBtn = el("label", "copy select-ai");
    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "select-ai-checkbox";
    checkbox.checked = selection.isSelected(query, result);
    if (checkbox.checked) selectBtn.classList.add("checked");
    checkbox.addEventListener("change", function () {
      var ok = selection.toggle(query, result, checkbox.checked);
      if (!ok) {
        checkbox.checked = false; // reverted -- the cap was already reached
        toast(t(locale, "connections.selectionCapToast", { n: SELECTION_CAP }));
      }
      selectBtn.classList.toggle("checked", checkbox.checked);
    });
    selectBtn.appendChild(checkbox);
    selectBtn.appendChild(document.createTextNode(t(locale, "connections.selectForAi")));
    foot.appendChild(selectBtn);
    card.appendChild(foot);

    return card;
  }

  function renderGroup(group, snapshot, selection) {
    if (!group.total) {
      return notice(
        t(locale, "result.empty.title", { query: group.query }),
        t(locale, "result.empty.body")
      );
    }

    var section = el("section", "group");
    var head = el("div", "group-head");
    head.appendChild(hebrewSpan("h3", "group-title", group.query));
    var countLabel = el("span", "group-count");
    head.appendChild(countLabel);
    section.appendChild(head);
    section.appendChild(searchLinks(group.query));

    var prefixTag = null;
    if (group.prefixTotal > 0) {
      var breakdown = el("p", "group-breakdown");
      var exactSpan = el("span", "tag-exact", t(locale, "matchKind.exactTag", { n: I18N.formatNumber(locale, group.exactTotal) }));
      var prefixSpan = el("button", "tag-prefix tag-link", t(locale, "matchKind.withPrefixTag", { n: I18N.formatNumber(locale, group.prefixTotal) }));
      prefixSpan.type = "button";
      prefixSpan.addEventListener("click", openPrefixResults);
      prefixTag = prefixSpan;
      breakdown.appendChild(exactSpan);
      breakdown.appendChild(document.createTextNode(" · "));
      breakdown.appendChild(prefixSpan);
      section.appendChild(breakdown);
    }

    var list = el("div", "group-results");
    section.appendChild(list);
    // Tracked across both this initial batch and every later "show more"
    // page (they share this object by reference), so the divider lands in
    // the right place even when a page happens to straddle the exact/
    // with-prefix boundary -- matches are already sorted exact-first, but
    // that boundary can fall in the middle of any page, not just the first.
    var kindSoFar = { last: null };
    appendResults(list, group.results, kindSoFar, group.query, selection);

    var shownCount = group.results.length; // in the main list
    var prefixShown = 0; // in the with-a-prefix list that its tag opens
    var scope = { limit: group.total }; // how far the main list may run
    var prefixSection = null;
    var moreWrap = null;

    function updateCountLabel() {
      var shown = shownCount + prefixShown;
      countLabel.textContent = shown < group.total
        ? t(locale, "result.showingOf", { shown: I18N.formatNumber(locale, shown), totalPhrase: plural(locale, "result.total", group.total) })
        : plural(locale, "result.total", group.total);
    }
    updateCountLabel();

    if (shownCount < group.total) {
      moreWrap = moreButton(group, snapshot, list, kindSoFar, selection, {
        get shownCount() { return shownCount; },
        get limit() { return scope.limit; },
        addShown: function (n) { shownCount += n; updateCountLabel(); },
      });
      section.appendChild(moreWrap);
    }

    // The tag of the matches with a prefix letter jumps to them. They come after every exact match,
    // which can be thousands of cards away, so they open as a list of their own below, from where
    // they start, and the main list stops short of them.
    function openPrefixResults() {
      var existing = prefixSection || list.querySelector(".group-subheading");
      if (existing) {
        existing.scrollIntoView({ block: "start", behavior: "smooth" });
        return;
      }
      prefixTag.disabled = true;
      loadPage(group, snapshot, group.exactTotal, PAGE_SIZE).then(function (page) {
        scope.limit = group.exactTotal;
        if (moreWrap) moreWrap.refresh();
        prefixSection = el("div", "group-prefix");
        prefixSection.appendChild(el("h4", "group-subheading", t(locale, "matchKind.withPrefix")));
        var prefixList = el("div", "group-results");
        prefixSection.appendChild(prefixList);
        appendResults(prefixList, page.results, { last: "withPrefix" }, group.query, selection);
        prefixShown += page.results.length;
        updateCountLabel();
        if (prefixShown < group.prefixTotal) prefixSection.appendChild(prefixMoreButton(prefixList));
        section.appendChild(prefixSection);
        prefixSection.scrollIntoView({ block: "start", behavior: "smooth" });
      }).catch(function () {
        prefixTag.disabled = false;
        toast(t(locale, "more.error"));
      });
    }

    function prefixMoreButton(prefixList) {
      var wrap = el("div", "more-wrap");
      var button = el("button", "more");
      button.type = "button";
      wrap.appendChild(button);
      function remaining() { return group.prefixTotal - prefixShown; }
      function setLabel() {
        button.disabled = false;
        button.textContent = t(locale, "more.button", { n: I18N.formatNumber(locale, Math.min(PAGE_SIZE, remaining())) });
      }
      setLabel();
      button.addEventListener("click", function () {
        button.disabled = true;
        button.textContent = t(locale, "more.loading");
        loadPage(group, snapshot, group.exactTotal + prefixShown, Math.min(PAGE_SIZE, remaining())).then(function (page) {
          appendResults(prefixList, page.results, { last: "withPrefix" }, group.query, selection);
          prefixShown += page.results.length;
          updateCountLabel();
          if (remaining() <= 0) wrap.remove();
          else setLabel();
        }).catch(function () {
          button.disabled = false;
          button.textContent = t(locale, "more.error");
        });
      });
      return wrap;
    }

    return section;
  }

  // Appends result cards to `list`, inserting a subheading exactly where
  // the list crosses from exact matches into with-prefix ones -- otherwise
  // the two kinds run together with nothing but each card's own small badge
  // to tell them apart, even though the breakdown line above already
  // promises they're two distinct groups. `query`/`selection` let each
  // card's own AI-selection checkbox (see resultCard) participate in the
  // same selection regardless of whether it came from the initial page or
  // a later "show more" page.
  function appendResults(list, results, kindSoFar, query, selection) {
    results.forEach(function (result) {
      if (kindSoFar.last === "exact" && result.kind === "withPrefix") {
        list.appendChild(el("h4", "group-subheading", t(locale, "matchKind.withPrefix")));
      }
      list.appendChild(resultCard(result, query, selection));
      kindSoFar.last = result.kind;
    });
  }

  // A group's own "show more": re-searches the same single term with a
  // growing `offset` and appends the next page, rather than being stuck
  // with whatever the original search's `limit` capped at -- a common word
  // like אביי or רבא has thousands of hits, far past any first page.
  // One page of a single term's matches from `offset`, as the group the server answers with.
  function loadPage(group, snapshot, offset, limit) {
    var params = new URLSearchParams({
      q: group.query,
      before: String(snapshot.before),
      after: String(snapshot.after),
      offset: String(offset),
      limit: String(limit),
    });
    if (snapshot.tractate) params.set("tractate", snapshot.tractate);
    if (snapshot.book) params.set("book", snapshot.book);
    if (snapshot.lang === "en") params.set("lang", "en");
    return apiFetch("/api/search?" + params.toString())
      .then(function (response) { return response.json(); })
      .then(function (data) { return data.groups[0]; });
  }

  function moreButton(group, snapshot, list, kindSoFar, selection, state) {
    var wrap = el("div", "more-wrap");
    var button = el("button", "more");
    button.type = "button";
    wrap.appendChild(button);

    function remaining() {
      return state.limit - state.shownCount;
    }
    function setLabel() {
      button.disabled = false;
      button.textContent = t(locale, "more.button", { n: I18N.formatNumber(locale, Math.min(PAGE_SIZE, remaining())) });
    }
    setLabel();

    // After the main list has been cut short (the matches with a prefix opened below it).
    wrap.refresh = function () {
      if (remaining() <= 0) wrap.remove();
      else setLabel();
    };

    button.addEventListener("click", function () {
      button.disabled = true;
      button.textContent = t(locale, "more.loading");
      loadPage(group, snapshot, state.shownCount, Math.min(PAGE_SIZE, remaining()))
        .then(function (page) {
          appendResults(list, page.results, kindSoFar, group.query, selection);
          state.addShown(page.results.length);
          wrap.refresh();
        })
        .catch(function () {
          button.disabled = false;
          button.textContent = t(locale, "more.error");
        });
    });

    return wrap;
  }

  function notice(title, body, className) {
    var box = el("div", className || "empty");
    box.appendChild(el("strong", null, title));
    box.appendChild(document.createTextNode(body));
    return box;
  }

  function errorMessage(error) {
    if (error.code === "offline") return t(locale, "error.offlineHint");
    return error.code === "unreachable" ? t(locale, "error.unreachable") : error.message;
  }

  // What went wrong with a request; with no connection, also a way to what can be kept on the device.
  function errorNotice(error) {
    var offline = error.code === "offline";
    var box = notice(t(locale, offline ? "error.offline" : "error.title"), errorMessage(error), "error");
    if (offline && !offlineSection.hidden) {
      var open = el("button", "copy error-offline", t(locale, "offline.whatHeading"));
      open.type = "button";
      open.addEventListener("click", function () {
        openAiSettings();
        offlineSection.scrollIntoView({ block: "start" });
      });
      box.appendChild(open);
    }
    return box;
  }

  // --- AI settings: bring-your-own-key (BYOK) -----------------------------
  //
  // The provider/model/key picker itself is a mounted React island (see
  // frontend/src/main.tsx -> static/vendor/model-picker/) -- the same
  // <ModelPicker> every other app on this framework renders, so this
  // section only bridges the two sides of that boundary:
  //   - imports frontend/src/browserAi.ts's small build on demand to ask
  //     whether the visitor has a key of their own, and if so has it run the
  //     analysis straight from this browser (requestAnalysis);
  //   - forwards a locale switch into the island (see setLocale below).
  // Keys the visitor adds live only in this browser's localStorage and go
  // only to the AI vendor itself, never to this app's server: the server
  // builds the prompt (POST /api/analyze/prompt) and the browser sends it
  // (see app/ai.py's module docstring / README's "AI connections" section).
  // The server holds no AI key of its own: without the visitor's key, the
  // "ask an external AI" links are the way to an answer.

  var LOCALE_CHANGED_EVENT = "shas-radar:locale-changed";

  function postAnalyzeRequest(path, payload) {
    return apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(function (response) {
      return response.json().then(function (result) {
        if (!response.ok) {
          var err = new Error(result.error || "");
          err.code = result.code;
          throw err;
        }
        return result;
      });
    });
  }

  /* One analysis turn, run in this browser on the visitor's own key;
   * resolves to the answer text. The server only builds the prompt. Rejects
   * with an Error carrying `.code` (see analysisErrorMessage). */
  function requestAnalysis(groups, history) {
    var payload = { locale: locale, groups: groups };
    if (history) payload.history = history;
    return loadBrowserAi().then(function (browserAi) {
      if (!browserAi.hasOwnKey()) throw codedError("no_credential");
      return postAnalyzeRequest("/api/analyze/prompt", payload)
        .then(function (prompt) {
          return browserAi.completeAnalysis(prompt);
        });
    });
  }

  /* One free-chat turn, on the visitor's own key, like requestAnalysis. */
  function requestChat(page, selection, history) {
    var payload = { locale: locale, history: history };
    if (page) payload.page = page;
    if (selection) payload.selection = selection;
    return loadBrowserAi().then(function (browserAi) {
      if (!browserAi.hasOwnKey()) throw codedError("no_credential");
      return postAnalyzeRequest("/api/chat/prompt", payload)
        .then(function (prompt) { return browserAi.completeAnalysis(prompt); });
    });
  }

  function codedError(code, message) {
    var err = new Error(message || code);
    err.code = code;
    return err;
  }

  /* Small (no React) and only needed once an analysis runs, so it's
   * imported then rather than shipped with the page. */
  var browserAiModule = null;
  function loadBrowserAi() {
    browserAiModule = browserAiModule || import("/vendor/model-picker/browser-ai.js").catch(function (err) {
      browserAiModule = null; // a failed load (offline) is retried next time
      if (!(err instanceof TypeError)) throw err;
      throw codedError(navigator.onLine === false ? "offline" : "unreachable"); // not the browser's own English
    });
    return browserAiModule;
  }

  /* `t` answers its own key for a missing string, so an unknown code
   * falls back to the generic message instead of showing that key. */
  function analysisErrorMessage(err, fallbackKey) {
    if (err && err.code === "offline") return t(locale, "error.offline");
    if (err && err.code === "unreachable") return t(locale, "error.unreachable");
    var key = "connections.error.code." + (err && err.code);
    var message = err && err.code ? t(locale, key) : key;
    return message === key ? t(locale, fallbackKey) : message;
  }

  // The <ModelPicker> island (~180KB gzipped: React + ReactDOM, bundled --
  // see frontend/vite.config.ts) is loaded on first open of this dialog,
  // not up front with the rest of the page. Most visitors just search the
  // Talmud and never touch AI settings at all; shipping that weight to
  // every one of them for a rarely-opened panel would undercut the exact
  // thing this app is otherwise careful about (see README's "no build
  // step" quick start -- the *page* stays light even though this one
  // widget now has a build step of its own).
  var modelPickerLoadStarted = false;
  function ensureModelPickerLoaded() {
    if (modelPickerLoadStarted) return;
    modelPickerLoadStarted = true;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/vendor/model-picker/main.css";
    document.head.appendChild(link);
    var script = document.createElement("script");
    script.type = "module";
    script.src = "/vendor/model-picker/main.js";
    document.body.appendChild(script);
  }

  // From the top each time: a window opens where it was last scrolled to. Who wants a part of it scrolls there next.
  function openAiSettings() {
    if (drive) drive.preload();
    ensureModelPickerLoaded();
    showKeyCount();
    if (typeof aiDialog.showModal === "function") {
      aiDialog.showModal();
    } else {
      aiDialog.setAttribute("open", ""); // very old browser: falls back to non-modal
    }
    aiDialog.scrollTop = 0;
  }

  settingsBtn.addEventListener("click", openAiSettings);

  document.getElementById("settings-explain-toggle").addEventListener("change", function (event) {
    aiDialog.classList.toggle("show-explain", event.target.checked);
  });

  var aiSection = document.getElementById("ai-section");

  // From a place that lacks a key: straight to where one is added.
  function openAiKeys() {
    openAiSettings();
    aiSection.open = true;
    aiSection.scrollIntoView({ block: "start" });
  }

  function aiKeysButton() {
    var button = el("button", "connections-settings-link", t(locale, "aiSettings.openButton"));
    button.type = "button";
    button.addEventListener("click", openAiKeys);
    return button;
  }

  // How many keys are saved, or the free chat chosen instead, beside the folded screen. That screen is the island's and saves by itself,
  // so they are counted when the dialog opens and when the screen is folded or opened.
  function savedKeyCount() {
    var count = 0;
    try {
      JSON.parse(localStorage.getItem("shas-radar:ai-config")).providers.forEach(function (provider) {
        count += provider.provider === "ollama" ? 1 : provider.apiKeys.length;
      });
    } catch (err) {
      /* nothing saved, or storage blocked */
    }
    return count;
  }

  function showKeyCount() {
    var count = savedKeyCount();
    var free = loadExternalChatFavorite();
    var key = count > 1 ? "aiSettings.keysMany" : count ? "aiSettings.keysOne" : free ? "aiSettings.keysFree" : "aiSettings.keysNone";
    document.getElementById("ai-keys-count").textContent = t(locale, key, { n: count, name: free && free.name });
  }
  aiSection.addEventListener("toggle", showKeyCount);
  window.addEventListener(LOCALE_CHANGED_EVENT, showKeyCount);

  // --- External AI fallback ------------------------------------------------
  //
  // No key configured at all (server or BYOK), or the request came back
  // blocked/exhausted -- rather than a dead end, hand the same question to a
  // free, public AI chat product in a new tab. No key, no backend call: the
  // question is copied to the clipboard (since a target site's prefill
  // parameter is an unofficial, unstable convention that might not land the
  // text) and the site opens ready to paste it in.

  // ids match modeldispatcher-browser-agent's own ExternalChatProviderId
  // exactly ("gemini" = AI Mode, "geminiApp" = the real app -- not the more
  // obvious naming) since the AI settings dialog's favorite picker (the
  // mounted <ModelPicker> island) stores a favorite under those same ids;
  // loadExternalChatFavorite() below reads that value straight out of this
  // list, so a mismatch here would silently point "ask my favorite" at the
  // wrong product.
  var EXTERNAL_CHAT_PROVIDERS = [
    {
      id: "chatgpt", name: "ChatGPT", homeUrl: "https://chatgpt.com/",
      buildUrl: function (q) { return "https://chatgpt.com/?" + new URLSearchParams({ q: q, hints: "search" }); },
    },
    {
      id: "claude", name: "Claude", homeUrl: "https://claude.ai/new",
      buildUrl: function (q) { return "https://claude.ai/new?" + new URLSearchParams({ q: q }); },
    },
    {
      id: "gemini", name: "Google AI Mode", homeUrl: "https://www.google.com/",
      buildUrl: function (q) { return "https://www.google.com/search?" + new URLSearchParams({ q: q, udm: "50" }); },
    },
    {
      // The actual Gemini app -- gemini.google.com has no known prefill
      // parameter (unlike ChatGPT/Claude above), so this one has no
      // buildUrl; externalChatLinks still copies the question to the
      // clipboard first so it's ready to paste once the app opens. Not to
      // be confused with Google Search's "AI Mode" above, which *is*
      // pre-fillable but is a different product from Gemini itself.
      id: "geminiApp", name: "Gemini", homeUrl: "https://gemini.google.com/app", buildUrl: null,
    },
    {
      // No known prefill parameter (like Gemini above) -- externalChatLinks
      // still copies the question to the clipboard first, ready to paste
      // once GroqChat opens.
      id: "groq", name: "Groq", homeUrl: "https://chat.groq.com/", buildUrl: null,
    },
  ];

  /* The favorite saved from the AI settings dialog's <ModelPicker> island
   * (see frontend/src/main.tsx) -- `null` if none is set or the stored
   * value isn't one of the ids above. */
  function loadExternalChatFavorite() {
    try {
      var raw = localStorage.getItem("shas-radar:ai-external-chat-favorite");
      return EXTERNAL_CHAT_PROVIDERS.filter(function (p) { return p.id === raw; })[0] || null;
    } catch (err) {
      return null;
    }
  }

  function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function () { /* nothing actionable here */ });
      }
    } catch (err) { /* best effort only */ }
  }

  /* Plain-text version of the same question app/ai.py asks the model --
   * doesn't need to match its engineered prompt verbatim, just give an
   * external chat enough context to work with. Localized to the current UI
   * language (the intro line only -- the Talmud text and citations inside
   * it stay Hebrew/Aramaic regardless, same as everywhere else in this app). */
  function externalQuestionText(groups) {
    var lines = [t(locale, "external.questionIntro"), ""];
    groups.slice(0, 5).forEach(function (group) {
      lines.push("Query: " + group.query);
      group.results.slice(0, 6).forEach(function (result) {
        lines.push("- (" + result.citation + ") " + result.before + " " + result.match + " " + result.after);
      });
      lines.push("");
    });
    return lines.join("\n").trim();
  }

  /* A row of provider links. With `question`, a link that supports a
   * prefill parameter opens pre-filled; every link (prefillable or not)
   * copies the question to the clipboard first, so a provider like Gemini
   * with no known prefill parameter still opens ready to paste into. With
   * `question` omitted (the settings dialog's generic "no key at all"
   * list, not tied to any particular search), every link just opens the
   * plain homepage and nothing is copied. */
  function externalChatLinks(question) {
    var wrap = el("div", "external-links");
    EXTERNAL_CHAT_PROVIDERS.forEach(function (provider) {
      var link = document.createElement("a");
      link.className = "external-link";
      link.textContent = provider.name;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.href = (question && provider.buildUrl) ? provider.buildUrl(question) : provider.homeUrl;
      if (question) {
        link.addEventListener("click", function () {
          copyToClipboard(question);
          toast(t(locale, "external.copiedToast"), 7000);
        });
      }
      wrap.appendChild(link);
    });
    return wrap;
  }

  /* The "find connections" failure state for every code in NEEDS_KEY_CODES
   * (see below) -- one cohesive block rather than a red error box followed
   * by a separately-styled paragraph underneath it, which visitors read as
   * "that's the end of the message" and never got to. `reason` is already
   * the localized per-code message (e.g. "No AI key is available"); if a
   * favorite external app is saved, its own button leads -- pressing it
   * opens that app with the question ready to paste, no key needed -- with
   * the rest of the providers a click away instead of a wall of five links. */
  function noProviderNotice(reason, groups) {
    var box = el("div", "connections-noprovider");
    var favorite = loadExternalChatFavorite();
    var question = externalQuestionText(groups);

    box.appendChild(el("p", "connections-noprovider-reason", reason));
    box.appendChild(el("p", "connections-noprovider-cta", t(locale, "connections.error.tryOwnKey")));

    var actions = el("div", "connections-noprovider-actions");
    actions.appendChild(aiKeysButton());

    if (favorite) {
      var askBtn = el("button", "connections-ask-favorite-btn", t(locale, "connections.noProvider.askFavorite", { favorite: favorite.name }));
      askBtn.type = "button";
      askBtn.addEventListener("click", function () {
        copyToClipboard(question);
        toast(t(locale, "external.copiedToast"), 7000);
        window.open(favorite.buildUrl ? favorite.buildUrl(question) : favorite.homeUrl, "_blank", "noopener,noreferrer");
      });
      actions.appendChild(askBtn);
    }
    box.appendChild(actions);

    if (favorite) {
      var otherToggle = el("button", "connections-settings-link", t(locale, "connections.noProvider.otherProvider"));
      otherToggle.type = "button";
      var otherWrap = el("div", "connections-external-wrap");
      otherWrap.hidden = true;
      otherToggle.addEventListener("click", function () {
        if (otherWrap.hidden) {
          otherWrap.innerHTML = "";
          otherWrap.appendChild(externalChatLinks(question));
          otherWrap.hidden = false;
        } else {
          otherWrap.hidden = true;
        }
      });
      box.appendChild(otherToggle);
      box.appendChild(otherWrap);
    } else {
      box.appendChild(externalChatLinks(question));
    }

    return box;
  }

  // --- AI connections (optional) ------------------------------------------
  //
  // Section itself renders whenever there are at least 2 individual result
  // rows on screen to relate to each other -- true both for a single search
  // term with several occurrences (look for a pattern across them) and for
  // several comma-separated terms (look for what links them), so the gate is
  // on total result count, not on how many groups the query happened to have
  // (see hasEnoughToConnect below). What actually gets sent is opt-in, not
  // automatic: each visible result card has its own checkbox (none checked
  // by default -- see resultCard/createSelection), only cards currently
  // rendered on screen can be checked at all, and the button itself stays
  // disabled until at least 2 are (a single row has nothing to connect to).
  // Posts exactly the checked rows -- selection.groups() -- rather than
  // re-searching or auto-including everything on screen, so what gets
  // analyzed is always what the visitor actually chose. The browser runs it
  // on the visitor's own key (requestAnalysis above). A request that fails
  // surfaces a plain inline error, with a nudge toward AI settings and the
  // external-AI fallback for the failure codes that mean "no usable key
  // here" (see NEEDS_KEY_CODES below).

  // Every way this browser's own AI path can fail: no key configured, or the
  // service of the key did not answer (frontend/src/browserAi.ts tells why). Each
  // gets the way to the keys in the settings and to the external AIs, which always answer.
  var NEEDS_KEY_CODES = ["no_credential", "key_refused", "quota_used", "service_busy", "provider_unreachable", "own_key_failed", "provider_error"];

  function connectionsSection(data, selection, restored) {
    var section = el("section", "connections");

    var hint = el("p", "connections-hint");
    section.appendChild(hint);

    var button = el("button", "connections-btn", t(locale, "connections.button"));
    button.type = "button";
    button.disabled = true;

    var linksRow = el("div", "connections-links");
    var settingsLink = el("button", "connections-settings-link", t(locale, "connections.settingsLink"));
    settingsLink.type = "button";
    settingsLink.addEventListener("click", openAiKeys);
    linksRow.appendChild(settingsLink);

    var externalToggle = el("button", "connections-settings-link", t(locale, "connections.orExternal"));
    externalToggle.type = "button";
    var externalWrap = el("div", "connections-external-wrap");
    externalWrap.hidden = true;
    externalToggle.addEventListener("click", function () {
      if (externalWrap.hidden) {
        externalWrap.innerHTML = "";
        externalWrap.appendChild(externalChatLinks(externalQuestionText(selection.groups())));
        externalWrap.hidden = false;
      } else {
        externalWrap.hidden = true;
      }
    });
    linksRow.appendChild(externalToggle);

    var body = el("div", "connections-body");
    body.hidden = true;

    section.appendChild(button);
    section.appendChild(linksRow);
    section.appendChild(externalWrap);
    section.appendChild(body);

    // Live hint + button enablement, driven by every checkbox toggle across
    // every group's cards (including ones loaded later via "show more") --
    // selection is a single object shared by reference with every
    // resultCard, so this fires regardless of where the toggle happened.
    function updateState() {
      var n = selection.count();
      button.disabled = n < 2;
      if (n === 0) {
        hint.textContent = t(locale, "connections.selectHint");
      } else if (n === 1) {
        hint.textContent = t(locale, "connections.selectHintOneMore");
      } else {
        hint.textContent = plural(locale, "connections.selectedCount", n);
      }
    }
    selection.onChange(updateState);
    updateState();

    // The answer in the body, from a fresh request or a saved one.
    function showAnswer(connection, groups) {
      body.appendChild(el("p", "connections-answer-label", t(locale, "connections.answerLabel")));
      body.appendChild(el("p", "connections-text", connection));
      var chatBtn = el("button", "connections-btn connections-chat-btn", t(locale, "chat.continueButton"));
      chatBtn.type = "button";
      chatBtn.addEventListener("click", function () {
        openAiChat(groups, connection);
      });
      body.appendChild(chatBtn);
      body.hidden = false;
      section.classList.add("answered");
      // Deliberately left visible and re-enabled, not hidden away: the
      // checkboxes on the result cards are still live, so a visitor can
      // change what's selected and press this again for a fresh answer
      // without having to redo the whole search from scratch (this used
      // to hide button/links/hint outright -- once the "still shows
      // מחפש קשר" CSS-specificity bug got fixed and `hidden` actually
      // started working, that read as "the AI panel just disappeared").
      button.disabled = selection.count() < 2;
      button.textContent = t(locale, "connections.button");
    }

    if (restored) showAnswer(restored.text, restored.groups);

    button.addEventListener("click", function () {
      var groups = selection.groups();
      if (groups.length === 0) return; // button is disabled below 2, but be defensive

      button.disabled = true;
      button.textContent = t(locale, "connections.loading");
      body.hidden = true;
      body.innerHTML = "";

      requestAnalysis(groups)
        .then(function (connection) {
          showAnswer(connection, groups);
          // The visitor may have searched again while it was thinking: its answer is for
          // results that are no longer the ones kept.
          if (lastSearchData !== data) return;
          searchAnswer = { text: connection, groups: groups };
          rememberRecentSearch();
        })
        .catch(function (err) {
          var message = analysisErrorMessage(err, "connections.error.generic");
          if (err.code && NEEDS_KEY_CODES.indexOf(err.code) !== -1) {
            body.appendChild(noProviderNotice(message, groups));
          } else {
            body.appendChild(notice(t(locale, "error.title"), message, "error"));
          }
          body.hidden = false;
          button.disabled = selection.count() < 2;
          button.textContent = t(locale, "connections.button");
        });
    });

    return section;
  }

  // --- AI chat: continue the conversation (optional) ----------------------
  //
  // Opened from the "continue chatting" button under a connections-section
  // answer (see connectionsSection above), in a modal <dialog> like the AI
  // settings one. Conversation state lives only in this closure for as long
  // as the dialog is open -- nothing is kept server-side between requests
  // (see app/ai.py's module docstring), so every follow-up resends the full
  // exchange so far as `history` alongside the same `groups` the original
  // answer was about. Reopening the dialog on a fresh "find connections"
  // answer resets it; there's exactly one chat dialog on the page, shared
  // across however many connections-sections a visitor works through.

  var chatDialog = document.getElementById("ai-chat-dialog");
  var chatMessagesEl = document.getElementById("ai-chat-messages");
  var chatInput = document.getElementById("ai-chat-input");
  var chatSendBtn = document.getElementById("ai-chat-send");
  var chatSaveBtn = document.getElementById("ai-chat-save");
  var chatSavedToggle = document.getElementById("ai-chat-saved-toggle");
  var chatSelectBtn = document.getElementById("ai-chat-select");
  var chatActionsEl = document.getElementById("ai-chat-actions");
  var chatPickedEl = document.getElementById("ai-chat-picked");
  var chatSavedEl = document.getElementById("ai-chat-saved");

  var chatGroups = null; // set: a chat about search results; null: a free chat about the open page
  var chatTurns = []; // history sent so far: [{role, content}, ...]
  var chatOpen = false;
  var chatPage = null; // free chat: the page it is about, or null
  var chatSelectionText = ""; // free chat: the passage selected when it was opened
  var chatSavedId = null; // set once the conversation is kept; every later reply updates the kept copy
  var SEARCH_LINE = /^\s*SEARCH:\s*(.+?)\s*$/;

  function chatBubble(role, text) {
    return el("p", "ai-chat-bubble ai-chat-bubble-" + role, text);
  }

  // --- Copy and share parts of the chat -----------------------------------
  // A tap on a message offers copy / share / select more; "בחירה" picks several messages (or all).
  var CHAT_BUBBLES = ".ai-chat-bubble-user, .ai-chat-bubble-assistant";
  var CHAT_SKIPPED = ".ai-chat-intro, .ai-chat-bubble-pending";

  function chatBubbles() {
    return Array.prototype.filter.call(chatMessagesEl.querySelectorAll(CHAT_BUBBLES), function (bubble) {
      return !bubble.matches(CHAT_SKIPPED);
    });
  }

  function bubbleText(bubble) {
    var copy = bubble.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll(".ai-chat-search"), function (button) { button.remove(); });
    return copy.textContent.trim();
  }

  // One message is copied as it is; several carry who said what.
  function chatPayload(bubbles) {
    if (bubbles.length === 1) return bubbleText(bubbles[0]);
    return bubbles.map(function (bubble) {
      var who = bubble.classList.contains("ai-chat-bubble-user") ? "chat.roleUser" : "chat.roleAi";
      return t(locale, who) + ": " + bubbleText(bubble);
    }).join("\n\n");
  }

  function copyText(text) {
    function legacy() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      document.body.removeChild(area);
      toast(t(locale, ok ? "copy.toastCopied" : "copy.toastFailed"));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(t(locale, "copy.toastCopied")); }, legacy);
    } else {
      legacy();
    }
  }

  // The OS share sheet where there is one; otherwise the same copy, so it is never a dead end.
  function shareText(text) {
    if (!navigator.share) {
      copyText(text);
      return;
    }
    navigator.share({ text: text }).catch(function (err) {
      if (err && err.name === "AbortError") return; // the visitor cancelled the share sheet
      copyText(text);
    });
  }

  function closeChatMenu() {
    var menu = chatMessagesEl.querySelector(".chat-menu");
    if (menu) menu.remove();
  }

  function syncChatPicked() {
    // The links were made from the messages picked then; picking differently makes them stale.
    chatExternalWrap.hidden = true;
    var picked = chatMessagesEl.querySelectorAll(".chat-picked").length;
    chatPickedEl.textContent = t(locale, "chat.picked", { n: picked });
    document.getElementById("ai-chat-copy").disabled = !picked;
    document.getElementById("ai-chat-share").disabled = !picked;
  }

  function enterChatSelect(first) {
    closeChatMenu();
    chatMessagesEl.classList.add("chat-selecting");
    chatDialog.classList.add("chat-selecting");
    chatActionsEl.hidden = false;
    if (first) first.classList.add("chat-picked");
    syncChatPicked();
  }

  function exitChatSelect() {
    chatMessagesEl.classList.remove("chat-selecting");
    chatDialog.classList.remove("chat-selecting");
    chatActionsEl.hidden = true;
    Array.prototype.forEach.call(chatMessagesEl.querySelectorAll(".chat-picked"), function (bubble) {
      bubble.classList.remove("chat-picked");
    });
  }

  function openChatMenu(bubble) {
    closeChatMenu();
    var role = bubble.classList.contains("ai-chat-bubble-user") ? "user" : "assistant";
    var menu = el("div", "chat-menu chat-menu-" + role);
    [["chat.copy", function () { copyText(bubbleText(bubble)); closeChatMenu(); }],
      ["chat.share", function () { shareText(bubbleText(bubble)); closeChatMenu(); }],
      ["chat.pickMore", function () { enterChatSelect(bubble); }]].forEach(function (entry) {
      var button = el("button", "copy", t(locale, entry[0]));
      button.type = "button";
      button.addEventListener("click", entry[1]);
      menu.appendChild(button);
    });
    bubble.after(menu);
  }

  chatMessagesEl.addEventListener("click", function (event) {
    var bubble = event.target.closest(CHAT_BUBBLES);
    if (!bubble || bubble.matches(CHAT_SKIPPED) || event.target.closest("button, a")) return;
    if (String(window.getSelection())) return; // the visitor is selecting text, not tapping
    if (chatMessagesEl.classList.contains("chat-selecting")) {
      bubble.classList.toggle("chat-picked");
      syncChatPicked();
    } else if (bubble.nextElementSibling && bubble.nextElementSibling.classList.contains("chat-menu")) {
      closeChatMenu();
    } else {
      openChatMenu(bubble);
    }
  });

  // What goes to an outside AI: the messages picked, or else the whole conversation. No key is used:
  // the favourite app opens with the text copied, or the list of apps shows.
  var chatExternalBtn = document.getElementById("ai-chat-external");
  var chatExternalWrap = document.getElementById("ai-chat-external-wrap");

  chatExternalBtn.addEventListener("click", function () {
    if (chatMessagesEl.hidden || !chatBubbles().length) {
      toast(t(locale, "chat.externalEmpty"));
      return;
    }
    var picked = chatBubbles().filter(function (bubble) { return bubble.classList.contains("chat-picked"); });
    var text = chatPayload(picked.length ? picked : chatBubbles());
    var favorite = loadExternalChatFavorite();
    if (favorite) {
      copyToClipboard(text);
      toast(t(locale, "external.copiedToast"), 7000);
      window.open(favorite.buildUrl ? favorite.buildUrl(text) : favorite.homeUrl, "_blank", "noopener,noreferrer");
      return;
    }
    chatExternalWrap.innerHTML = "";
    chatExternalWrap.appendChild(externalChatLinks(text));
    chatExternalWrap.hidden = !chatExternalWrap.hidden;
  });

  chatSelectBtn.addEventListener("click", function () {
    if (chatMessagesEl.hidden || !chatBubbles().length) return;
    enterChatSelect(null);
  });
  document.getElementById("ai-chat-select-done").addEventListener("click", exitChatSelect);
  document.getElementById("ai-chat-pick-all").addEventListener("click", function () {
    var bubbles = chatBubbles();
    var every = bubbles.every(function (bubble) { return bubble.classList.contains("chat-picked"); });
    bubbles.forEach(function (bubble) { bubble.classList.toggle("chat-picked", !every); });
    syncChatPicked();
  });
  document.getElementById("ai-chat-copy").addEventListener("click", function () {
    copyText(chatPayload(chatBubbles().filter(function (bubble) { return bubble.classList.contains("chat-picked"); })));
  });
  document.getElementById("ai-chat-share").addEventListener("click", function () {
    shareText(chatPayload(chatBubbles().filter(function (bubble) { return bubble.classList.contains("chat-picked"); })));
  });

  // An answer's "SEARCH: term" lines become buttons that run that search; the rest stays text.
  function assistantBubble(text) {
    var terms = [];
    var prose = text.split("\n").filter(function (line) {
      var found = SEARCH_LINE.exec(line);
      if (found) terms.push(found[1]);
      return !found;
    }).join("\n").trim();
    if (!terms.length) return chatBubble("assistant", text);
    var bubble = el("div", "ai-chat-bubble ai-chat-bubble-assistant");
    if (prose) bubble.appendChild(el("p", "ai-chat-prose", prose));
    terms.forEach(function (term) {
      var button = el("button", "ai-chat-search", t(locale, "chat.searchFor", { term: term }));
      button.type = "button";
      button.addEventListener("click", function () {
        chatDialog.close();
        runSearch(term, true);
      });
      bubble.appendChild(button);
    });
    return bubble;
  }

  function scrollChatToEnd() {
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function openAiChat(groups, firstAnswer) {
    chatGroups = groups;
    chatSavedId = null;
    chatTurns = [{ role: "assistant", content: firstAnswer }];
    chatMessagesEl.innerHTML = "";
    chatMessagesEl.appendChild(assistantBubble(firstAnswer));
    chatInput.value = "";
    autosizeTextarea(chatInput);
    showChatDialog();
  }

  // The page open in the reader (its text, capped to what the server accepts), or null elsewhere.
  function chatPageContext() {
    var readerOpen = !document.getElementById("reader").hidden;
    if (!readerOpen || !readerData) return null;
    var text = Array.isArray(readerData.plainSegments)
      ? readerData.plainSegments.join("\n")
      : (readerData.mishnayot || []).map(function (mishnah) { return mishnah.text; }).join("\n");
    return { citation: readerData.citation, text: text.slice(0, 19000) };
  }

  // A tap on the AI button clears a selection on a phone before the click arrives, so the last selection
  // is remembered for a few seconds, and used once.
  var SELECTION_MEMORY_MS = 15000;
  var lastSelection = { text: "", at: 0 };

  document.addEventListener("selectionchange", function () {
    var text = window.getSelection ? window.getSelection().toString().trim() : "";
    if (text) lastSelection = { text: text, at: Date.now() };
  });

  function chatSelection() {
    var current = window.getSelection ? window.getSelection().toString().trim() : "";
    var recent = Date.now() - lastSelection.at < SELECTION_MEMORY_MS ? lastSelection.text : "";
    lastSelection = { text: "", at: 0 };
    return (current || recent).slice(0, 3900);
  }

  // The passage the question is about, at the top of the window, with a way to drop it from the question.
  function chatQuoteCard() {
    if (!chatSelectionText) return null;
    var card = el("div", "ai-chat-quote");
    card.appendChild(el("p", "ai-chat-quote-head", t(locale, "chat.quoteHeading")));
    var body = el("p", "ai-chat-quote-text", chatSelectionText);
    body.dir = "auto";
    card.appendChild(body);
    var actions = el("div", "ai-chat-quote-actions");
    if (chatSelectionText.length > 140) {
      var more = el("button", "copy", t(locale, "chat.quoteMore"));
      more.type = "button";
      more.addEventListener("click", function () {
        var open = card.classList.toggle("ai-chat-quote-open");
        more.textContent = t(locale, open ? "chat.quoteLess" : "chat.quoteMore");
      });
      actions.appendChild(more);
    }
    var drop = el("button", "copy", t(locale, "chat.quoteRemove"));
    drop.type = "button";
    drop.addEventListener("click", function () {
      chatSelectionText = "";
      card.remove();
    });
    actions.appendChild(drop);
    card.appendChild(actions);
    return card;
  }

  function showChatQuote() {
    var card = chatQuoteCard();
    if (card) chatMessagesEl.insertBefore(card, chatMessagesEl.firstChild);
  }

  // A free chat: asked at any time, about the open page and the selected passage if there are any.
  // `passage` is given when the question is about one paragraph; otherwise it is the selection, if any.
  function openFreeChat(passage) {
    chatGroups = null;
    chatSavedId = null;
    chatTurns = [];
    chatPage = chatPageContext();
    chatSelectionText = typeof passage === "string" ? passage.slice(0, 3900) : chatSelection();
    chatMessagesEl.innerHTML = "";
    showChatQuote();
    var intro = chatPage
      ? t(locale, "chat.introPage", { citation: chatPage.citation })
      : t(locale, "chat.intro");
    // The passage card already says what the question is about, so the greeting is left out.
    if (!chatSelectionText) {
      var greeting = chatBubble("assistant", intro);
      greeting.classList.add("ai-chat-intro");
      chatMessagesEl.appendChild(greeting);
    }
    if (!savedKeyCount()) chatMessagesEl.appendChild(chatNoKeyNote());
    chatInput.value = "";
    autosizeTextarea(chatInput);
    showChatDialog();
  }

  function showChatDialog(untouched) {
    exitChatSelect();
    chatExternalWrap.hidden = true;
    chatOpen = true;
    chatInput.placeholder = t(locale, chatSelectionText ? "chat.placeholderPassage" : "chat.placeholder");
    chatSavedEl.hidden = true;
    chatMessagesEl.hidden = false;
    syncChatSaveButton();
    syncChatSavedCount();
    if (typeof chatDialog.showModal === "function") {
      chatDialog.showModal();
    } else {
      chatDialog.setAttribute("open", "");
    }
    scrollChatToEnd();
    if (!untouched) chatInput.focus(); // a phone opens its keyboard for it
  }

  // The event comes late, when the window may be open again.
  chatDialog.addEventListener("close", function () { chatOpen = chatDialog.open; });

  // Said before the first question, and not only once it failed.
  function chatNoKeyNote() {
    var note = el("div", "ai-chat-nokey");
    note.appendChild(el("p", null, t(locale, "chat.noKey")));
    note.appendChild(aiKeysButton());
    note.appendChild(el("p", null, t(locale, "chat.withoutKey")));
    return note;
  }

  // The settings open over the chat; back in it with a key, the note about having none is gone.
  aiDialog.addEventListener("close", function () {
    var note = chatMessagesEl.querySelector(".ai-chat-nokey");
    if (note && savedKeyCount()) note.remove();
  });

  // --- Keeping a conversation ----------------------------------------------

  function chatTitle() {
    var first = chatTurns.filter(function (turn) { return turn.role === "user"; })[0];
    var text = first ? first.content : chatPage ? chatPage.citation : chatTurns.length ? chatTurns[0].content : "";
    text = text.replace(/\s+/g, " ").trim();
    return text.length > 70 ? text.slice(0, 70) + "…" : text || t(locale, "chat.heading");
  }

  function keepChat() {
    if (!chatSavedId) chatSavedId = "chat|" + Date.now();
    return savedPut({
      id: chatSavedId, kind: "chat", kept: true, savedAt: Date.now(), title: chatTitle(),
      data: { turns: chatTurns, groups: chatGroups, page: chatPage, selection: chatSelectionText },
    });
  }

  // Once kept, the button only says so (a second tap must not delete the chat); a kept chat is removed
  // from the saved list.
  function syncChatSaveButton() {
    var kept = Boolean(chatSavedId);
    chatSaveBtn.setAttribute("aria-pressed", kept ? "true" : "false");
    chatSaveBtn.textContent = t(locale, kept ? "chat.saved" : "chat.save");
    chatSaveBtn.disabled = kept || !chatTurns.length;
  }

  // "Saved chats (3)": how many are kept, so a saved chat is seen to have been added.
  function syncChatSavedCount() {
    savedAll().then(function (items) {
      var count = items.filter(function (item) { return item.kind === "chat" && item.kept; }).length;
      chatSavedToggle.textContent = t(locale, "chat.savedList") + (count ? " (" + count + ")" : "");
    }).catch(function () {});
  }

  chatSaveBtn.addEventListener("click", function () {
    if (chatSavedId) return;
    keepChat().then(function () {
      syncChatSaveButton();
      syncChatSavedCount();
      toast(t(locale, "chat.savedToast"), 3500);
    }).catch(function () {
      chatSaveBtn.textContent = "!"; // not kept: the browser refused the write
    });
  });

  function restoreChat(item) {
    exitChatSelect();
    chatExternalWrap.hidden = true;
    var data = item.data;
    chatSavedId = item.id;
    chatTurns = data.turns;
    chatGroups = data.groups;
    chatPage = data.page;
    chatSelectionText = data.selection;
    chatMessagesEl.innerHTML = "";
    showChatQuote();
    chatTurns.forEach(function (turn) {
      chatMessagesEl.appendChild(turn.role === "user" ? chatBubble("user", turn.content) : assistantBubble(turn.content));
    });
    chatSavedEl.hidden = true;
    chatMessagesEl.hidden = false;
    syncChatSaveButton();
    scrollChatToEnd();
  }

  // One saved chat as a row of its own: the first question, then its date and length. The chat open
  // now is marked, and a delete needs a second tap.
  function savedChatRow(item) {
    var row = el("div", "reader-saved-row chat-saved-row");
    row.classList.toggle("chat-saved-current", item.id === chatSavedId);
    var opener = el("button", "reader-saved-open chat-saved-open");
    opener.type = "button";
    opener.appendChild(el("span", "chat-saved-title", item.title));
    var meta = [];
    if (item.id === chatSavedId) meta.push(t(locale, "chat.current"));
    if (item.savedAt) meta.push(new Date(item.savedAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }));
    meta.push(t(locale, "chat.messageCount", { n: item.data.turns.length }));
    opener.appendChild(el("span", "chat-saved-meta", meta.join(" · ")));
    opener.addEventListener("click", function () { restoreChat(item); });
    var remove = el("button", "reader-saved-remove chat-saved-remove", "✕");
    remove.type = "button";
    remove.setAttribute("aria-label", t(locale, "reader.delete"));
    remove.addEventListener("click", function () {
      if (!remove.classList.contains("chat-saved-sure")) {
        remove.classList.add("chat-saved-sure");
        remove.textContent = t(locale, "chat.deleteSure");
        setTimeout(function () {
          remove.classList.remove("chat-saved-sure");
          remove.textContent = "✕";
        }, 4000);
        return;
      }
      savedDelete(item.id).then(function () {
        if (chatSavedId === item.id) { chatSavedId = null; syncChatSaveButton(); }
        renderSavedChats();
        syncChatSavedCount();
      }).catch(function () { remove.textContent = "!"; });
    });
    row.appendChild(opener);
    row.appendChild(remove);
    return row;
  }

  // The newest rows show, as many as the "rows to show" setting says; the rest wait behind a button.
  function renderSavedChats() {
    savedAll().then(function (items) {
      var chats = items.filter(function (item) { return item.kind === "chat" && item.kept; });
      chats.sort(function (a, b) { return b.savedAt - a.savedAt; });
      chatSavedEl.textContent = "";
      chatSavedEl.appendChild(el("p", "reader-saved-heading", t(locale, chats.length ? "chat.savedCount" : "chat.savedEmpty", { n: chats.length })));
      appendLimited(chatSavedEl, chats.map(savedChatRow), "chats", renderSavedChats);
    }).catch(function () {});
  }

  chatSavedToggle.addEventListener("click", function () {
    chatSavedEl.hidden = !chatSavedEl.hidden;
    chatMessagesEl.hidden = !chatSavedEl.hidden;
    if (!chatSavedEl.hidden) renderSavedChats();
  });

  function sendChatMessage() {
    var question = chatInput.value.trim();
    if (!question || !chatOpen || chatSendBtn.disabled) return;

    var userBubble = chatBubble("user", question);
    chatMessagesEl.appendChild(userBubble);
    chatInput.value = "";
    autosizeTextarea(chatInput);
    chatSendBtn.disabled = true;

    var pending = chatBubble("assistant", t(locale, "chat.thinking"));
    pending.classList.add("ai-chat-bubble-pending");
    chatMessagesEl.appendChild(pending);
    scrollChatToEnd();

    // Sent, not yet committed to chatTurns -- only on a successful reply,
    // so a failed question can be retried without duplicating it in history.
    var turnsForRequest = chatTurns.concat([{ role: "user", content: question }]);

    var answered = chatGroups
      ? requestAnalysis(chatGroups, turnsForRequest)
      : requestChat(chatPage, chatSelectionText, turnsForRequest);
    answered
      .then(function (connection) {
        pending.remove();
        chatMessagesEl.appendChild(assistantBubble(connection));
        chatTurns = turnsForRequest.concat([{ role: "assistant", content: connection }]);
        if (chatSavedId) keepChat().catch(function () {});
        syncChatSaveButton();
      })
      .catch(function (err) {
        pending.remove();
        var errorBubble = el("div", "ai-chat-bubble ai-chat-bubble-error");
        errorBubble.appendChild(document.createTextNode(analysisErrorMessage(err, "chat.error.generic")));
        // Where the cause is not one we know, the service's own reason is what tells the visitor what to fix;
        // it never contains the key.
        if ((err.code === "own_key_failed" || err.code === "provider_error") && err.message !== err.code) {
          var detail = el("p", "ai-chat-detail", err.message);
          detail.dir = "ltr";
          errorBubble.appendChild(detail);
        }
        var actions = el("div", "ai-chat-error-actions");
        if (NEEDS_KEY_CODES.indexOf(err.code) !== -1) actions.appendChild(aiKeysButton());
        var retry = el("button", "copy ai-chat-retry", t(locale, "chat.retry"));
        retry.type = "button";
        retry.addEventListener("click", function () {
          errorBubble.remove();
          userBubble.remove();
          chatInput.value = question;
          sendChatMessage();
        });
        actions.appendChild(retry);
        errorBubble.appendChild(actions);
        if (err.code === "no_credential") {
          var note = chatMessagesEl.querySelector(".ai-chat-nokey"); // the same, said again here
          if (note) note.remove();
        }
        if (NEEDS_KEY_CODES.indexOf(err.code) !== -1 && err.code !== "provider_unreachable") {
          errorBubble.appendChild(el("p", "ai-chat-withoutkey", t(locale, "chat.withoutKeySent")));
        }
        chatMessagesEl.appendChild(errorBubble);
      })
      .then(function () {
        chatSendBtn.disabled = false;
        scrollChatToEnd();
      });
  }

  chatInput.addEventListener("input", function () {
    autosizeTextarea(chatInput);
  });
  // Enter sends (textareas don't submit their form on Enter on their own,
  // same reasoning as #q's own keydown handler above); Shift+Enter still
  // inserts a newline for a multi-line follow-up.
  chatInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendChatMessage();
    }
  });
  chatSendBtn.addEventListener("click", sendChatMessage);
  document.getElementById("chat-btn").addEventListener("click", function () { openFreeChat(); });

  function hasEnoughToConnect(data) {
    var total = 0;
    for (var i = 0; i < data.groups.length; i++) {
      total += data.groups[i].total;
      if (total >= 2) return true;
    }
    return false;
  }

  // The search's first term, carried to another study app in a new tab so this page and its
  // results stay where they are. Each target's own address (config.js) takes a #q= or #t= link
  // that runs the search on arrival.
  function crossAppLinks(query, targets) {
    var term = (query || "").split(/[,،;]/)[0].trim();
    var row = el("p", "cross-app-row");
    if (!term) return row;
    row.appendChild(el("span", "cross-app-label", t(locale, "cross.label")));
    targets.forEach(function (target) {
      var link = el("a", "copy cross-app", t(locale, target.label));
      link.href = target.base + target.hash + encodeURIComponent(term);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      row.appendChild(link);
    });
    return row;
  }

  function searchLinks(query) {
    return crossAppLinks(query, [
      { base: window.OT_VA_OT_BASE, hash: "/#t=", label: "cross.tanakh" },
      { base: window.HELECH_BASE, hash: "/#q=", label: "cross.halakha" },
    ]);
  }

  function render(data, snapshot) {
    results.innerHTML = "";
    if (searchLang() === "he" && data.groups.length) {
      results.appendChild(el("p", "tap-hint", t(locale, "results.tapWordHint")));
    }
    if (searchShowingSaved) results.appendChild(el("p", "attribution", t(locale, "reader.savedCopy")));
    // One selection, shared by reference between the connections section
    // and every card in every group (including cards from a later "show
    // more" page) -- a single source of truth for what's currently checked.
    var selection = createSelection();
    // Above the results, not below: it's the first thing offered on a
    // search worth analyzing, not an afterthought scrolled past.
    if (hasEnoughToConnect(data)) {
      results.appendChild(connectionsSection(data, selection, searchAnswer));
    }
    data.groups.forEach(function (group) {
      results.appendChild(renderGroup(group, snapshot, selection));
    });
  }

  // What the reader shows in place of a page that did not load: the server's own reason, no connection,
  // or a plain "could not load".
  function readerErrorNotice(error) {
    if (!error.userMessage && error.code) return errorNotice(error);
    return notice(t(locale, "error.title"), error.userMessage || t(locale, "reader.error"), "error");
  }

  function renderSkeleton() {
    results.innerHTML = "";
    for (var i = 0; i < 3; i++) {
      var card = el("article", "card skeleton");
      for (var j = 0; j < 4; j++) card.appendChild(el("div", "line"));
      results.appendChild(card);
    }
  }

  // --- Language switching ------------------------------------------------

  function applyStaticTranslations() {
    document.documentElement.lang = locale;
    document.documentElement.dir = DIR[locale];
    applyPageMeta();

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(locale, nodes[i].getAttribute("data-i18n"));
    }
    var ariaNodes = document.querySelectorAll("[data-i18n-aria-label]");
    for (var j = 0; j < ariaNodes.length; j++) {
      ariaNodes[j].setAttribute("aria-label", t(locale, ariaNodes[j].getAttribute("data-i18n-aria-label")));
      // An icon with no text of its own says what it is when the pointer rests on it.
      if (!ariaNodes[j].textContent.trim() && (!ariaNodes[j].title || ariaNodes[j].dataset.autoTitle)) {
        ariaNodes[j].title = ariaNodes[j].getAttribute("aria-label");
        ariaNodes[j].dataset.autoTitle = "1";
      }
    }
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (node) {
      node.placeholder = t(locale, node.getAttribute("data-i18n-placeholder"));
    });

    labelNiqqudKeys();

    syncSearchLang();

    renderFooterAttribution();
    syncTractateAllLabel();

    if (lastBooks) populateBookSelect();
    if (lastTractates) populateTractateSelect(lastTractates);
    if (readerTractates) populateReaderTractates();
    else if (readerEl.classList.contains("reader-loading")) showReaderLoading();
    syncReaderCommentaries();
    if (readerTractates) syncReaderTools();
    syncSearchTools();
    setStaticToolLabels();
    if (readerData) renderReaderPage(readerData);
    else if (bookmarks) bookmarks.refresh();
    renderDafyomi();

    // Tells the mounted <ModelPicker> island to relabel itself -- it has no
    // other way to learn about a locale switch (see frontend/src/main.tsx).
    window.dispatchEvent(new CustomEvent(LOCALE_CHANGED_EVENT, { detail: locale }));
    if (installHelpDialog.open) openInstallHelp();
    if (installOffer) installOffer.refresh();

    var buttons = langSwitch.querySelectorAll(".lang-btn");
    for (var k = 0; k < buttons.length; k++) {
      var isActive = buttons[k].dataset.lang === locale;
      buttons[k].classList.toggle("active", isActive);
      buttons[k].setAttribute("aria-pressed", isActive ? "true" : "false");
    }
    if (drive) renderDrive(drive.state());
  }


  function setLocale(next) {
    if (!I18N.isSupported(next) || next === locale) return;
    locale = next;
    saveLocale(locale);
    forgetTextLang();
    forgetSearchLang();
    applyStaticTranslations();
    // Redraw the current results in the new language without a network
    // round-trip -- the data itself doesn't change, only its labels. Any
    // "show more" pages loaded before the switch reset to the first page,
    // the same simplification פסוק לשם makes for its own "show more".
    if (lastSearchData) render(lastSearchData, lastSnapshot);
    renderSavedList();
  }

  langSwitch.addEventListener("click", function (event) {
    var button = event.target.closest(".lang-btn");
    if (button) setLocale(button.dataset.lang);
  });

  // The colour theme (static/theme.js): the device's own by default, or light, or dark.
  var themeSwitch = document.getElementById("theme-switch");

  function syncThemeButtons() {
    var chosen = window.ThemeChoice.get();
    Array.prototype.forEach.call(themeSwitch.querySelectorAll(".lang-btn"), function (button) {
      var isActive = button.dataset.theme === chosen;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  themeSwitch.addEventListener("click", function (event) {
    var button = event.target.closest(".lang-btn");
    if (!button) return;
    window.ThemeChoice.set(button.dataset.theme);
    syncThemeButtons();
  });
  syncThemeButtons();

  // The reading text's size: small, normal (none stored) or large. Only the study text and the
  // commentaries follow it (styles.css, --read-scale).
  var TEXT_SIZE_KEY = "shas-radar:text-size";
  var textSizeSwitch = document.getElementById("text-size-switch");

  function storedTextSize() {
    try {
      var value = localStorage.getItem(TEXT_SIZE_KEY);
      return value === "small" || value === "large" ? value : "";
    } catch (err) {
      return "";
    }
  }

  function applyTextSize(size) {
    if (size) document.documentElement.setAttribute("data-text-size", size);
    else document.documentElement.removeAttribute("data-text-size");
    Array.prototype.forEach.call(textSizeSwitch.querySelectorAll(".lang-btn"), function (button) {
      var isActive = button.dataset.size === size;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  textSizeSwitch.addEventListener("click", function (event) {
    var button = event.target.closest(".lang-btn");
    if (!button) return;
    try {
      if (button.dataset.size) localStorage.setItem(TEXT_SIZE_KEY, button.dataset.size);
      else localStorage.removeItem(TEXT_SIZE_KEY);
    } catch (err) { /* not kept, still shown */ }
    applyTextSize(button.dataset.size);
  });
  applyTextSize(storedTextSize());

  // --- Install (Add to Home Screen) ---------------------------------------
  // The rows and the bar are static/install-offer.js; here are the steps by hand, and what differs in this app.

  var installOffer = null;
  var installHelpDialog = document.getElementById("install-help-dialog");
  var installHelpSteps = document.getElementById("install-help-steps");

  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  }

  // --- Feedback ---------------------------------------------------------------
  // The form files an issue through the server (POST /api/feedback), so a visitor needs no GitHub
  // account. Without script the footer link still goes to GitHub's own new-issue page.
  var feedbackDialog = document.getElementById("feedback-dialog");
  var feedbackForm = document.getElementById("feedback-form");
  var feedbackStatus = document.getElementById("feedback-status");
  var feedbackSend = document.getElementById("feedback-send");
  var FEEDBACK_ERRORS = { 429: "feedback.rateLimited", 501: "feedback.unavailable" };

  // Opened from the settings footer link and from the button at the bottom of the page.
  ["feedback-link", "footer-feedback"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function (event) {
      event.preventDefault();
      feedbackStatus.textContent = "";
      if (typeof feedbackDialog.showModal === "function") feedbackDialog.showModal();
      else feedbackDialog.setAttribute("open", "");
    });
  });
  document.getElementById("feedback-close").addEventListener("click", function () {
    if (typeof feedbackDialog.close === "function") feedbackDialog.close();
    else feedbackDialog.removeAttribute("open");
  });

  feedbackForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var message = document.getElementById("feedback-message").value.trim();
    if (message.length < 5) {
      feedbackStatus.textContent = t(locale, "feedback.tooShort");
      return;
    }
    var contact = document.getElementById("feedback-contact").value.trim();
    if (contact && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) {
      feedbackStatus.textContent = t(locale, "feedback.badContact");
      return;
    }
    feedbackSend.disabled = true;
    feedbackStatus.textContent = t(locale, "feedback.sending");
    apiFetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: document.getElementById("feedback-kind").value,
        message: message,
        contact: contact,
        website: document.getElementById("feedback-website").value,
      }),
    })
      .then(function (response) {
        if (!response.ok) {
          feedbackStatus.textContent = t(locale, FEEDBACK_ERRORS[response.status] || "feedback.failed");
          return;
        }
        feedbackForm.reset();
        feedbackStatus.textContent = t(locale, "feedback.thanks");
      })
      .catch(function () { feedbackStatus.textContent = t(locale, "feedback.failed"); })
      .then(function () { feedbackSend.disabled = false; });
  });

  function openInstallHelp() {
    var step1 = t(locale, isIOS() ? "install.iosStep1" : "install.genericStep1");
    var step2 = t(locale, isIOS() ? "install.iosStep2" : "install.genericStep2");
    installHelpSteps.innerHTML = "";
    installHelpSteps.appendChild(el("li", null, step1));
    installHelpSteps.appendChild(el("li", null, step2));
    if (typeof installHelpDialog.showModal === "function") {
      installHelpDialog.showModal();
    } else {
      installHelpDialog.setAttribute("open", "");
    }
  }

  installOffer = window.InstallOffer.create({
    storage: function () { return localStorage; },
    key: "shas-radar:install-offer",
    // The installed app and the browser share this storage on Android. The packaged app sets it too.
    installedKey: "shas-radar:installed",
    inside: isStandalone() || !!window.DEVICE_ANSWER,
    howKey: isIOS() ? "install.howIos" : "install.how",
    help: openInstallHelp,
    apps: document.getElementById("settings-apps"),
    text: function (key) { return t(locale, key); },
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () { /* installability just degrades gracefully */ });
    });
  }

  // --- Searching -------------------------------------------------------------

  /*
   * Back to a blank page, and to the bare URL.
   *
   * A search puts its query in the hash so results can be shared and the back
   * button steps between them -- which also means the URL stays "dirty" after
   * one, and reloading or bookmarking re-runs the old search. Clearing drops
   * the hash with replaceState rather than pushState, so it tidies the address
   * bar without adding a history entry of its own (pressing Back still returns
   * to the previous search rather than to an empty page you just left).
   */
  // A phone's keyboard comes up whenever a field is focused, so a field is focused for the visitor only
  // where they have a pointer to type with.
  function focusWhereTypingIsLikely(field) {
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;
    field.focus();
  }

  function clearSearch() {
    if (inFlight) {
      inFlight.abort();
      inFlight = null;
    }
    input.value = "";
    autosizeInput();
    lastSearchData = null;
    lastSnapshot = null;
    lastSearchQuery = "";
    searchAnswer = null;
    searchShowingSaved = false;
    syncSearchSaveButton();
    results.innerHTML = "";
    results.setAttribute("aria-busy", "false");
    submit.disabled = false;
    history.replaceState(null, "", "/");
    syncClearButton();
    focusWhereTypingIsLikely(input);
  }

  // Only offered when there is something to clear, so it never sits there as
  // dead weight on a first visit.
  function syncClearButton() {
    clearBtn.hidden = !input.value && !results.firstChild;
  }

  // --- Niqqud keys -----------------------------------------------------------
  //
  // Most keyboards have no easy way to type vowels, so a row of keys inserts one at
  // the caret, after the letter just typed. A word typed with niqqud finds only that
  // vocalization. The server puts the marks on a letter in one order, so a dagesh
  // typed before or after a vowel finds the same words.

  // [text to insert, key suffix of its `niqqud.name.*` label in i18n.js, true if it is a letter with its mark]
  var NIQQUD_KEYS = [
    ["\u05B0", "B0"], ["\u05B1", "B1"], ["\u05B2", "B2"], ["\u05B3", "B3"],
    ["\u05B4", "B4"], ["\u05B5", "B5"], ["\u05B6", "B6"], ["\u05B7", "B7"],
    ["\u05B8", "B8"], ["\u05B9", "B9"], ["\u05BB", "BB"], ["\u05BC", "BC"],
    ["\u05C1", "C1"], ["\u05C2", "C2"],
    // A vav with its mark: the shuruk and the full holam are no mark of their own.
    ["\u05D5\u05BC", "SH", true], ["\u05D5\u05B9", "HM", true],
  ];
  var DOTTED_CIRCLE = "\u25CC";
  var niqqudToggle = document.getElementById("niqqud-toggle");
  var niqqudPad = document.getElementById("niqqud-pad");
  var niqqudNames = [];

  NIQQUD_KEYS.forEach(function (key) {
    var button = el("button", "niqqud-key");
    button.type = "button";
    button.dataset.mark = key[0];
    button.appendChild(el("span", "niqqud-glyph", key[2] ? key[0] : DOTTED_CIRCLE + key[0]));
    var name = el("span", "niqqud-name");
    button.appendChild(name);
    niqqudNames.push([button, name, key[1]]);
    niqqudPad.appendChild(button);
  });

  // The mark's name is shown under it, so a key is never only a shape to guess.
  function labelNiqqudKeys() {
    niqqudNames.forEach(function (entry) {
      var label = t(locale, "niqqud.name." + entry[2]);
      entry[1].textContent = label;
      entry[0].title = label;
      entry[0].setAttribute("aria-label", label);
    });
  }

  function setNiqqudPadOpen(open) {
    niqqudPad.hidden = !open;
    niqqudToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function insertAtCaret(text) {
    var start = input.selectionStart == null ? input.value.length : input.selectionStart;
    var end = input.selectionEnd == null ? start : input.selectionEnd;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    input.setSelectionRange(start + text.length, start + text.length);
    input.focus();
    autosizeTextarea(input);
    syncClearButton();
  }

  niqqudToggle.addEventListener("click", function () {
    setNiqqudPadOpen(niqqudPad.hidden);
  });

  // Pressing a key must not take focus from the box, or the caret (and on a
  // phone the keyboard) would be lost with every vowel.
  niqqudPad.addEventListener("mousedown", function (event) {
    event.preventDefault();
  });

  niqqudPad.addEventListener("click", function (event) {
    var key = event.target.closest(".niqqud-key");
    if (key) insertAtCaret(key.dataset.mark);
  });

  // #q (and the AI chat's own composer, see openAiChat below) are
  // <textarea>s styled to look like a single-line field so long text (multi-
  // word chips, pasted phrases, a follow-up question) wraps into view
  // instead of being clipped the way a native <input> would. Growing it
  // back to a fixed height on every change keeps it from ballooning as
  // text is removed; the CSS max-height caps it and hands off to scrolling.
  function autosizeTextarea(node) {
    node.style.height = "auto";
    node.style.height = node.scrollHeight + "px";
  }
  function autosizeInput() {
    autosizeTextarea(input);
  }

  // Outside Hebrew, a search can look in the English of the Gemara instead of the Hebrew text (the
  // Bavli only; `lang=en` on /api/search). Hebrew | English is chosen above the tractate filter.

  function searchLangAvailable() {
    return locale !== "he" && (selectedBook || bookDefault) === ENGLISH_SEARCH_BOOK;
  }

  function searchLang() {
    if (!searchLangAvailable()) return "he";
    try {
      var stored = localStorage.getItem(SEARCH_LANG_KEY);
      if (stored === "he" || stored === "en") return stored;
    } catch (err) { /* storage blocked: the default stands */ }
    return "en";
  }

  function forgetSearchLang() {
    try {
      localStorage.removeItem(SEARCH_LANG_KEY);
    } catch (err) { /* nothing to forget */ }
  }

  function setSearchLang(lang) {
    try { localStorage.setItem(SEARCH_LANG_KEY, lang); } catch (err) { /* not remembered */ }
    syncSearchLang();
  }

  // Words in Hebrew letters are searched in the Hebrew, and words in Latin letters in the English,
  // whichever was chosen: the other search can only refuse them.
  function matchSearchLang(query) {
    if (!searchLangAvailable()) return;
    var hebrew = /[\u05d0-\u05ea]/.test(query);
    var latin = /[a-z]/i.test(query);
    if (hebrew === latin) return; // both, or neither: the visitor's choice stands
    var lang = hebrew ? "he" : "en";
    if (searchLang() !== lang) setSearchLang(lang);
  }

  function syncSearchLang() {
    searchLangField.hidden = !searchLangAvailable();
    var lang = searchLang();
    searchLangSwitch.textContent = "";
    if (searchLangAvailable()) {
      var group = el("div", "text-lang-switch");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", t(locale, "searchLang.label"));
      [["he", "עברית"], ["en", "English"]].forEach(function (option) {
        var button = el("button", "text-lang-btn", option[1]);
        button.type = "button";
        button.classList.toggle("active", lang === option[0]);
        button.setAttribute("aria-pressed", lang === option[0] ? "true" : "false");
        button.addEventListener("click", function () {
          if (searchLang() !== option[0]) setSearchLang(option[0]);
        });
        group.appendChild(button);
      });
      searchLangSwitch.appendChild(group);
    }
    var english = lang === "en";
    input.setAttribute("dir", english ? "ltr" : "rtl");
    input.placeholder = english
      ? t(locale, "search.placeholderEn")
      : t(locale, "search.placeholder", { example: I18N.PLACEHOLDER_EXAMPLE });
    niqqudBox.hidden = english;
    examplesBox.hidden = english;
  }

  // Tapping a word of a result searches for that word, with its niqqud (the same as in the Tanakh
  // app). The result's DOM is left as the server built it (spans around the match), so the tapped
  // point is mapped back to an offset in the paragraph's plain text.

  // Letters and niqqud. Maqaf, paseq and sof pasuq are left out, so they end a word.
  var WORD_CHAR = /[\u05D0-\u05EA\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/;
  // Cantillation: shown in the text, not typed into the search box.
  var CANTILLATION = /[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g;

  function caretAt(x, y) {
    if (document.caretPositionFromPoint) {
      var pos = document.caretPositionFromPoint(x, y);
      return pos ? { node: pos.offsetNode, offset: pos.offset } : null;
    }
    if (document.caretRangeFromPoint) {
      var range = document.caretRangeFromPoint(x, y);
      return range ? { node: range.startContainer, offset: range.startOffset } : null;
    }
    return null;
  }

  function textOffsetIn(container, node, offset) {
    if (node.nodeType !== Node.TEXT_NODE || !container.contains(node)) return -1;
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    var before = 0;
    while (walker.nextNode()) {
      if (walker.currentNode === node) return before + offset;
      before += walker.currentNode.nodeValue.length;
    }
    return -1;
  }

  function wordAt(text, offset) {
    var start = offset;
    var end = offset;
    while (start > 0 && WORD_CHAR.test(text.charAt(start - 1))) start--;
    while (end < text.length && WORD_CHAR.test(text.charAt(end))) end++;
    return text.slice(start, end);
  }

  results.addEventListener("click", function (event) {
    var text = event.target.closest(".kwic:not([lang='en']), .paragraph-text");
    if (!text) return;
    var selection = window.getSelection();
    if (selection && !selection.isCollapsed) return; // selecting text to copy, not tapping
    var caret = caretAt(event.clientX, event.clientY);
    if (!caret) return;
    var at = textOffsetIn(text, caret.node, caret.offset);
    if (at < 0) return;
    var word = wordAt(text.textContent, at).replace(CANTILLATION, "");
    if (word) runSearch(word);
  });

  function runSearch(query, pushHash) {
    query = (query || "").trim();
    if (!query) {
      toast(t(locale, "search.emptyQuery"));
      input.focus();
      return;
    }

    matchSearchLang(query);
    input.value = query;
    autosizeInput();
    showView("search");

    if (inFlight) inFlight.abort();
    var controller = new AbortController();
    inFlight = controller;
    searchAnswer = null;
    searchShowingSaved = false;

    submit.disabled = true;
    results.setAttribute("aria-busy", "true");
    renderSkeleton();
    var disarmWaking = armWaking();

    // Snapshotted so a later "show more" click on this render keeps
    // requesting with the same context/filter, even if the steppers or the
    // tractate filter change in the meantime for the *next* search.
    var snapshot = { before: before, after: after, tractate: wantedTractate !== null ? wantedTractate : tractateSelect.value, book: selectedBook, lang: searchLang() };
    if (pushHash !== false) {
      var encoded = searchHash(query, snapshot);
      if (location.hash !== encoded || location.pathname !== "/") history.pushState(null, "", "/" + encoded);
    }

    var params = new URLSearchParams({
      q: query,
      before: String(snapshot.before),
      after: String(snapshot.after),
      limit: String(PAGE_SIZE),
    });
    if (snapshot.tractate) params.set("tractate", snapshot.tractate);
    if (snapshot.book) params.set("book", snapshot.book);
    if (snapshot.lang === "en") params.set("lang", "en");

    apiFetch("/api/search?" + params.toString(), { signal: controller.signal })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) {
            var message = (body.code && t(locale, "error.code." + body.code)) || t(locale, "error.generic");
            throw new Error(message);
          }
          return body;
        });
      })
      .then(function (data) {
        lastSearchData = data;
        lastSnapshot = snapshot;
        lastSearchQuery = query;
        render(data, snapshot);
        rememberRecentSearch();
        syncSearchSaveButton();
        results.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(function (error) {
        if (error.name === "AbortError") return;
        lastSearchData = null;
        syncSearchSaveButton();
        results.innerHTML = "";
        results.appendChild(errorNotice(error));
      })
      .then(function () {
        if (inFlight === controller) {
          inFlight = null;
          submit.disabled = false;
          results.setAttribute("aria-busy", "false");
        }
        disarmWaking();
        syncClearButton();
      });
  }

  // --- Reader ------------------------------------------------------------
  //
  // One page of the Bavli read straight through (GET /api/daf), with Rashi
  // under it and the pages on either side one tap away. The page being read is
  // in the hash (#/daf/<tractate>/<daf>/<a|b>), so it can be linked to and the
  // back button steps between pages; the last page read is remembered, and
  // the Read tab reopens it.

  var READER_BOOK = "bavli";
  var READER_POSITION_KEY = "shas-radar:reader-position";
  var READER_COMMENTARIES_KEY = "shas-radar:reader-commentaries";
  // Before there were several commentaries this was one on/off switch for Rashi.
  var READER_RASHI_KEY = "shas-radar:reader-rashi";
  var READER_VIEW_KEY = "shas-radar:reader-view";

  var viewTabs = document.getElementById("view-tabs");
  var readerEl = document.getElementById("reader");
  var readerTractateSelect = document.getElementById("reader-tractate");
  var readerBookSelect = document.getElementById("reader-book");
  var readerDafSelect = document.getElementById("reader-daf");
  var readerAmudGroup = document.getElementById("reader-amud");
  var readerCommentariesEl = document.getElementById("reader-commentaries");
  var readerCommentariesPanel = document.getElementById("reader-commentaries-panel");
  var readerPageEl = document.getElementById("reader-page");
  var readerCitationEl = document.getElementById("reader-citation");
  var readerToolsEl = document.getElementById("reader-tools");
  var readerSaveBtn = document.getElementById("reader-save");
  var readerDownloadBtn = document.getElementById("reader-download");
  var readerShareBtn = document.getElementById("reader-share");
  var readerSavedEl = document.getElementById("reader-saved");
  var readerSavedPanel = document.getElementById("reader-saved-panel");
  var readerViewGroup = document.getElementById("reader-viewmode");
  var readerPrintLink = document.getElementById("reader-print-link");
  var PRINTED_PAGE_KEY = "shas-radar:printed-page";
  var printedPageSwitch = document.getElementById("printed-page-switch");

  // GET /api/tractates for the Bavli, loaded the first time the reader opens
  // (the search filter's list is for whichever book is selected there).
  var readerTractates = null;
  var readerCommentariesShown = ""; // the ids of the commentaries the menu lists now
  var readerBookShown = null; // the book whose tractates the picker lists now
  var readerMishnah = null; // /api/tractates of the chapter books (Mishnah, Tosefta, Yerushalmi), each tractate with its book; none where the server has none
  var readerPosition = null; // {tractate, daf, amud} being shown
  var readerData = null; // the last /api/daf response, kept to redraw on a language switch
  // The mishnayot of a day (Mishna Yomi) within the chapter shown: {tractate, from, to, showAll},
  // each end {chapter, mishnah}; null when the whole chapter is what was asked for.
  var readerRange = null;
  // The dafim of a study session (a link from Az Kavanu naming several): {tractate, from, to}. It is
  // kept while the visitor steps within them, and dropped once they leave.
  var readerDafRange = null;
  var readerRequest = 0; // a slower, older response never replaces a newer one
  var readerCommentaryCache = {};
  var readerShowingSaved = false; // the page on screen is a copy kept on the device
  var readerOfflineList = []; // the commentaries a saved page had, for when the book list never loaded

  function isAmud(value) {
    return value === "a" || value === "b";
  }

  // A position in the Mishnah is {tractate, chapter}; one in the Bavli is {tractate, daf, amud}.
  function isMishnahPosition(position) {
    return !!position && Number.isInteger(position.chapter);
  }

  function isMishnahData(data) {
    return !!data && Array.isArray(data.mishnayot);
  }

  // The books read by chapter. Their tractate names start with the book's name, so the book of a
  // position is known from its tractate (see /api/tractates).
  var CHAPTER_BOOKS = [
    { id: "yerushalmi", prefix: "תלמוד ירושלמי " },
    { id: "tosefta", prefix: "תוספתא " },
    { id: "mishnah", prefix: "משנה " },
  ];

  function chapterBookOf(tractateHe) {
    var found = CHAPTER_BOOKS.filter(function (book) { return tractateHe.indexOf(book.prefix) === 0; })[0];
    return found ? found.id : "mishnah";
  }

  // The book a reader position belongs to: the Bavli, or one of the chapter books.
  function positionBook(position) {
    return isMishnahPosition(position) ? chapterBookOf(position.tractate) : READER_BOOK;
  }

  // A tractate's name without its book's name, for a list that is already of one book.
  function shortTractateName(name) {
    var book = CHAPTER_BOOKS.filter(function (item) { return name.indexOf(item.prefix) === 0; })[0];
    return book ? name.slice(book.prefix.length) : name;
  }

  function positionKey(position) {
    return isMishnahPosition(position)
      ? position.tractate + "|" + position.chapter
      : position.tractate + "|" + position.daf + position.amud;
  }

  function loadReaderPosition() {
    try {
      var stored = JSON.parse(localStorage.getItem(READER_POSITION_KEY));
      var pageLike = Number.isInteger(stored && stored.daf) && isAmud(stored.amud);
      if (stored && typeof stored.tractate === "string" && (pageLike || isMishnahPosition(stored))) {
        return stored;
      }
    } catch (err) {
      /* private browsing, or a value that is not JSON -- start at the beginning */
    }
    return null;
  }

  function saveReaderPosition(position) {
    try {
      localStorage.setItem(READER_POSITION_KEY, JSON.stringify(position));
    } catch (err) {
      /* the Read tab just opens at the beginning next visit */
    }
  }

  // Which commentaries the visitor ticked, by id. The old single Rashi switch is read
  // once if the new choice has not been saved yet.
  function loadReaderCommentaries() {
    try {
      var stored = JSON.parse(localStorage.getItem(READER_COMMENTARIES_KEY));
      if (Array.isArray(stored)) {
        return stored.filter(function (id) { return typeof id === "string"; });
      }
      return localStorage.getItem(READER_RASHI_KEY) === "0" ? [] : ["rashi"];
    } catch (err) {
      return ["rashi"];
    }
  }

  function saveReaderCommentaries(ids) {
    try {
      localStorage.setItem(READER_COMMENTARIES_KEY, JSON.stringify(ids));
    } catch (err) {
      /* the choice holds until the page is reloaded */
    }
  }

  var readerCommentaryChoice = loadReaderCommentaries();

  // The Mishnah's commentaries are ticked separately from the Bavli's; Bartenura is on at first.
  var READER_MISHNAH_COMMENTARIES_KEY = "shas-radar:mishnah-commentaries";

  function loadMishnahCommentaries() {
    try {
      var stored = JSON.parse(localStorage.getItem(READER_MISHNAH_COMMENTARIES_KEY));
      if (Array.isArray(stored)) return stored.filter(function (id) { return typeof id === "string"; });
    } catch (err) {
      /* private browsing, or a value that is not JSON -- the default */
    }
    return ["bartenura"];
  }

  var readerMishnahChoice = loadMishnahCommentaries();

  // The ticked commentaries of the book being read.
  function activeCommentaryChoice() {
    return readsMishnah() ? readerMishnahChoice : readerCommentaryChoice;
  }

  // A chapter, or a daf whose text is the Mishnah's (Kinnim, Middot): the Mishnah's commentaries are beside it.
  function readsMishnah() {
    return isMishnahPosition(readerPosition) || !!printedDaf();
  }

  // The daf on screen, or while it loads its tractate, when the print has it and the Bavli does not
  // (withPrintedDafim); each lists the commentaries beside it. Null for any other page.
  function printedDaf() {
    if (!readerPosition || isMishnahPosition(readerPosition)) return null;
    var here = readerData && readerData.tractate.he === readerPosition.tractate;
    var found = here ? readerData : readerTractateInfo(readerPosition.tractate);
    return found && (found.places || found.after) ? found : null;
  }

  function setActiveCommentaryChoice(ids) {
    if (readsMishnah()) {
      readerMishnahChoice = ids;
      try {
        localStorage.setItem(READER_MISHNAH_COMMENTARIES_KEY, JSON.stringify(ids));
      } catch (err) {
        /* the choice holds until the page is reloaded */
      }
    } else {
      readerCommentaryChoice = ids;
      saveReaderCommentaries(ids);
    }
  }

  // --- Saved pages -------------------------------------------------------
  //
  // A page the visitor saves, and the last few they read, are kept in this browser's
  // IndexedDB (never sent anywhere) with the commentaries that were loaded for them, so
  // they open again with no connection. Where IndexedDB is not available (some private
  // windows) the save controls are hidden and the Read tab works as before.

  var SAVED_DB_NAME = "shas-radar";
  var SAVED_STORE = "saved";
  var RECENT_LIMIT_KEY = "shas-radar:recent-limit";
  var RECENT_LIMIT_DEFAULT = 10;

  var COUNT_MIN = 1;
  var COUNT_MAX = 500;

  // A saved count setting: a whole number from COUNT_MIN to COUNT_MAX, else the default.
  function readCount(key) {
    try {
      var chosen = Number(localStorage.getItem(key));
      return Number.isInteger(chosen) && chosen >= COUNT_MIN && chosen <= COUNT_MAX ? chosen : RECENT_LIMIT_DEFAULT;
    } catch (err) {
      return RECENT_LIMIT_DEFAULT; // private browsing: the default holds
    }
  }

  function saveCount(key, count) {
    try {
      localStorage.setItem(key, String(count));
    } catch (err) {
      /* the choice holds until the page is reloaded */
    }
  }

  var COUNT_PRESETS = [5, 10, 20, 50];

  // A count to set: tap one of the usual counts, or "other" and type a whole number into the box.
  // `choose(count)` runs only with a valid whole number; anything else is flagged and not saved.
  function mountCountSetting(field, current, choose) {
    var row = el("div", "lang-switch");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", field.getAttribute("aria-label"));
    row.dataset.i18nAriaLabel = field.dataset.i18nAriaLabel;
    field.before(row);

    function choice(label, onClick) {
      var button = el("button", "lang-btn", label);
      button.type = "button";
      button.addEventListener("click", onClick);
      row.appendChild(button);
      return button;
    }

    var presets = COUNT_PRESETS.map(function (count) {
      return choice(String(count), function () {
        field.value = String(count);
        field.setCustomValidity("");
        showChosen(false);
        choose(count);
      });
    });
    var other = choice(t(locale, "settings.countOther"), function () {
      showChosen(true);
      field.focus();
    });
    other.dataset.i18n = "settings.countOther";

    function showChosen(typed) {
      typed = typed || presets.every(function (button) { return button.textContent !== field.value; });
      presets.concat(other).forEach(function (button) {
        var chosen = button === other ? typed : !typed && button.textContent === field.value;
        button.classList.toggle("active", chosen);
        button.setAttribute("aria-pressed", chosen ? "true" : "false");
      });
      field.hidden = !typed;
    }

    field.value = String(current);
    showChosen(false);
    field.addEventListener("change", function () {
      var count = Number(field.value);
      var valid = field.value !== "" && Number.isInteger(count) && count >= COUNT_MIN && count <= COUNT_MAX;
      field.setCustomValidity(valid ? "" : t(locale, "settings.countCustomLabel"));
      if (valid) choose(count);
      else field.reportValidity();
    });
  }

  // How many of the merely recent items (pages and searches, each) are kept; set in the settings.
  function recentLimit() {
    return readCount(RECENT_LIMIT_KEY);
  }
  var AHEAD_LIMIT = 40; // pages of the days ahead kept ready on the device
  var AHEAD_DAYS = 7;
  var savedDbPromise = null;
  var savingNow = false; // a save or un-save is in progress

  function savedDb() {
    if (savedDbPromise) return savedDbPromise;
    savedDbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("no indexedDB"));
        return;
      }
      var open = indexedDB.open(SAVED_DB_NAME, 1);
      open.onupgradeneeded = function () {
        open.result.createObjectStore(SAVED_STORE, { keyPath: "id" });
      };
      open.onsuccess = function () { resolve(open.result); };
      open.onerror = function () { reject(open.error); };
    });
    return savedDbPromise;
  }

  function savedRequest(mode, run) {
    return savedDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var transaction = db.transaction(SAVED_STORE, mode);
        var request = run(transaction.objectStore(SAVED_STORE));
        transaction.oncomplete = function () { resolve(request && request.result); };
        transaction.onerror = function () { reject(transaction.error); };
        transaction.onabort = function () { reject(transaction.error); };
      });
    });
  }

  function savedAll() {
    return savedRequest("readonly", function (store) { return store.getAll(); });
  }

  // The page kept on this device under an id, or null: a saved one, or one read lately.
  function keptCopy(id) {
    return savedRequest("readonly", function (store) { return store.get(id); })
      .then(function (item) { return item || null; }, function () { return null; });
  }

  // A link taken from a saved copy, which can come from Drive: only https addresses are followed.
  function httpsUrl(url) {
    return typeof url === "string" && /^https:\/\//i.test(url) ? url : "#";
  }

  function savedPut(item) {
    return savedRequest("readwrite", function (store) { return store.put(item); }).then(function (result) {
      if (drive) drive.changed();
      return result;
    });
  }

  // A kept item the visitor removes is told to Drive as a deletion. Nothing else is: an item that is
  // only missing here (the browser dropped this site's storage) comes back from Drive.
  function driveDeleted(id) {
    if (drive) drive.markDeleted(id);
  }

  function savedDelete(id) {
    var wasKept = false;
    return savedRequest("readwrite", function (store) {
      var read = store.get(id);
      read.onsuccess = function () {
        wasKept = Boolean(read.result && read.result.kept);
        store["delete"](id);
      };
      return read;
    }).then(function (result) {
      if (wasKept) driveDeleted(id);
      if (drive) drive.changed();
      return result;
    });
  }

  function savedKey(data) {
    return isMishnahData(data)
      ? data.tractate.he + "|" + data.chapter
      : data.tractate.he + "|" + data.daf + data.amud;
  }

  function commentaryCacheKey(id, data) {
    return id + "|" + savedKey(data);
  }

  // The commentaries loaded so far for this page, to keep beside it.
  function loadedCommentariesFor(data) {
    var found = {};
    readerCommentaryList().forEach(function (commentary) {
      var cached = readerCommentaryCache[commentaryCacheKey(commentary.id, data)];
      if (cached) found[commentary.id] = cached;
    });
    return found;
  }

  // One page as it is kept: `kept` is true for one the visitor saved, false for one only
  // remembered as recently read.
  function savedItem(data, kept) {
    var loaded = loadedCommentariesFor(data);
    return {
      id: savedKey(data),
      kind: "daf",
      kept: kept,
      title: data.citation,
      savedAt: Date.now(),
      data: data,
      commentaries: loaded,
      commentaryList: readerCommentaryList().filter(function (commentary) { return loaded[commentary.id]; }),
    };
  }

  // The newer commentaries over the ones already kept, so reading a saved page again can
  // only add to its saved copy.
  function mergedCommentaries(kept, loaded) {
    var merged = {};
    Object.keys(kept || {}).forEach(function (id) { merged[id] = kept[id]; });
    Object.keys(loaded || {}).forEach(function (id) { merged[id] = loaded[id]; });
    return merged;
  }

  // Forget the oldest of the merely recent pages, and of the merely recent searches, past
  // the chosen limit of each.
  function pruneRecent() {
    return savedRequest("readwrite", function (store) {
      var all = store.getAll();
      all.onsuccess = function () {
        ["daf", "search"].forEach(function (kind) {
          var recent = all.result.filter(function (item) { return !item.kept && !item.ahead && (item.kind || "daf") === kind; });
          recent.sort(function (a, b) { return b.savedAt - a.savedAt; });
          recent.slice(recentLimit()).forEach(function (old) { store.delete(old.id); });
        });
      };
      return all;
    });
  }

  mountCountSetting(document.getElementById("recent-limit"), recentLimit(), function (count) {
    saveCount(RECENT_LIMIT_KEY, count);
    // A smaller number forgets the oldest at once.
    pruneRecent().then(function () {
      renderSavedList();
      if (typeof renderSearchSavedList === "function") renderSearchSavedList();
    }).catch(function () { /* nothing to forget, or no storage */ });
  });

  // Remember the item just read. A saved one keeps its saved state, date and commentaries
  // (new ones are added); the read and the write are one transaction, so a save made at the
  // same moment is never undone.
  function rememberRecent(data) {
    savedRequest("readwrite", function (store) {
      var read = store.get(savedKey(data));
      read.onsuccess = function () {
        var existing = read.result;
        var item = savedItem(data, existing ? existing.kept : false);
        if (existing) {
          item.commentaries = mergedCommentaries(existing.commentaries, item.commentaries);
          item.commentaryList = existing.commentaryList.length > item.commentaryList.length
            ? existing.commentaryList : item.commentaryList;
          if (existing.kept) item.savedAt = existing.savedAt;
        }
        store.put(item);
      };
      return read;
    }).then(pruneRecent).then(renderSavedList).then(function () {
      if (drive) drive.changed();
    }).catch(function () { /* nothing is remembered; reading is unaffected */ });
  }

  // Ask the browser once not to clear this site's stored pages when it is short of space. It may
  // refuse, or ask the visitor; asked once so a prompt is not repeated on every visit.
  var PERSIST_ASKED_KEY = "shas-radar:storage-persist-asked";

  function askPersistentStorage() {
    if (!(navigator.storage && navigator.storage.persist)) return;
    try {
      if (localStorage.getItem(PERSIST_ASKED_KEY)) return;
      localStorage.setItem(PERSIST_ASKED_KEY, "1");
    } catch (err) {
      return; // no localStorage: nothing to remember the ask by, so none is made
    }
    navigator.storage.persist().catch(function () { /* the browser decides; reading is unaffected */ });
  }

  // The pages of the coming days' Daf Yomi and Mishna Yomi, fetched in the background and kept as
  // `ahead` items, so a day opens at once even when the server is asleep. A page the visitor has
  // read or saved is never replaced, and reading an ahead page makes it an ordinary recent one.
  function keepAhead(data) {
    return savedRequest("readwrite", function (store) {
      var read = store.get(savedKey(data));
      read.onsuccess = function () {
        if (!read.result) store.put(Object.assign(savedItem(data, false), { ahead: true }));
      };
      return read;
    });
  }

  function dropStaleAhead(wanted) {
    return savedRequest("readwrite", function (store) {
      var all = store.getAll();
      all.onsuccess = function () {
        all.result
          .filter(function (item) { return item.ahead && wanted.indexOf(item.id) === -1; })
          .forEach(function (item) { store.delete(item.id); });
      };
      return all;
    });
  }

  // The reader positions a day asks for: the sides of its daf the tractate has, or the chapters of its mishnayot.
  function aheadPositions(book, day) {
    if (book === "mishnah") {
      return day.mishnayot.map(function (ref) { return { tractate: ref.tractate.he, chapter: ref.chapter }; });
    }
    var second = secondDayPosition(book, day);
    return sidesOfDaf(day.tractate.he, day.daf).concat(second ? sidesOfDaf(second.tractate, second.daf) : []);
  }

  function sidesOfDaf(tractateHe, daf) {
    // A tractate can end on the first side of its last daf (Arakhin 34a). The tractate list is known
    // only once the reader has opened; before that both sides are asked for, and skipMissingPage drops the one missing.
    var info = readerTractateInfo(tractateHe);
    return ["a", "b"]
      .filter(function (amud) { return !(info && info.pageRange) || pageInRange(info, daf, amud); })
      .map(function (amud) { return { tractate: tractateHe, daf: daf, amud: amud }; });
  }

  // The Mishnah and the coming months' dafim are also files served with the page (scripts/build_pages.py):
  // an index of page key -> bundle, and the bundles. The keep-ready run reads them first, so it needs no
  // server, and asks the API only for a page they lack.
  var shippedPageIndex = null;
  var shippedBundles = {};

  function loadShippedPageIndex() {
    if (!shippedPageIndex) {
      shippedPageIndex = fetch("pages/index.json")
        .then(function (response) {
          if (!response.ok) throw new Error("page index " + response.status);
          return response.json();
        })
        .then(function (index) { return index.pages || {}; })
        .catch(function () { return {}; }); // not shipped or not reachable: the API answers instead
    }
    return shippedPageIndex;
  }

  function loadShippedBundle(name) {
    if (!shippedBundles[name]) {
      shippedBundles[name] = fetch("pages/" + name).then(function (response) {
        if (!response.ok) throw new Error("page bundle " + response.status);
        return response.json();
      });
      shippedBundles[name].catch(function () { delete shippedBundles[name]; }); // tried again next time
    }
    return shippedBundles[name];
  }

  function aheadRequestFromApi(position) {
    var mishnah = isMishnahPosition(position);
    var params = mishnah
      ? new URLSearchParams({ book: chapterBookOf(position.tractate), tractate: position.tractate, chapter: String(position.chapter) })
      : new URLSearchParams({ book: READER_BOOK, tractate: position.tractate, daf: String(position.daf), amud: position.amud });
    return apiFetch((mishnah ? "/api/mishnah?" : "/api/daf?") + params.toString())
      .then(function (response) {
        if (!response.ok) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            var error = new Error("page " + response.status);
            error.code = body && body.code;
            throw error;
          });
        }
        return response.json();
      });
  }

  // A page the server says is not there is skipped, so it cannot stop the pages after it from being kept.
  // Anything else (a waking server, the rate limit, a misconfigured book) still fails the run, which is then tried again.
  function skipMissingPage(error) {
    if (error && error.code === "page_not_found") return;
    throw error;
  }

  function aheadRequest(position) {
    var key = positionKey(position);
    return loadShippedPageIndex()
      .then(function (index) {
        if (!index[key]) throw new Error("not shipped");
        return loadShippedBundle(index[key]);
      })
      .then(function (bundle) {
        if (!bundle[key]) throw new Error("not in its bundle");
        return bundle[key];
      })
      .catch(function () { return aheadRequestFromApi(position); });
  }

  function prefetchAheadPages() {
    if (navigator.connection && navigator.connection.saveData) return Promise.resolve();
    var today = new Date();
    var dates = [];
    for (var offset = 0; offset < AHEAD_DAYS; offset++) {
      dates.push(dafyomiIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset)));
    }
    var months = {};
    dates.forEach(function (date) { months[date.slice(0, 7)] = true; });
    var books = ["bavli", "mishnah"]; // the Yerushalmi Yomi has no pages of its own to keep ready
    var fetches = [];
    books.forEach(function (book) {
      Object.keys(months).forEach(function (month) {
        fetches.push(fetchCalendarMonth(book, month).then(function (data) { return { book: book, data: data }; }));
      });
    });
    return savedDb().then(function () { return Promise.all(fetches.concat([savedAll()])); }).then(function (loaded) {
      var held = {};
      loaded[loaded.length - 1].forEach(function (item) { held[item.id] = true; });
      var wanted = [];
      loaded.slice(0, -1).forEach(function (entry) {
        entry.data.days.forEach(function (day) {
          if (dates.indexOf(day.date) !== -1) wanted = wanted.concat(aheadPositions(entry.book, day));
        });
      });
      var seen = {};
      wanted = wanted.filter(function (position) {
        var key = positionKey(position);
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      }).slice(0, AHEAD_LIMIT);
      var missing = wanted.filter(function (position) { return !held[positionKey(position)]; });
      return dropStaleAhead(wanted.map(positionKey)).then(function () {
        // One at a time: the server may be waking, and the reader's own request should not queue behind many.
        return missing.reduce(function (done, position) {
          return done.then(function () { return aheadRequest(position).then(keepAhead, skipMissingPage); });
        }, Promise.resolve()).then(function () { if (missing.length) askPersistentStorage(); });
      });
    });
  }

  // A server that is still waking answers after the page's own patience has run out, so the keep-ready
  // run is tried again, a few times, while the page stays open.
  var AHEAD_RETRY_MS = [15000, 30000, 60000, 60000, 120000, 120000];

  function keepAheadReady(attempt) {
    prefetchAheadPages().catch(function (error) {
      if (error && error.message === "no indexedDB") return; // nothing can be kept here: do not try again
      var wait = AHEAD_RETRY_MS[attempt];
      if (wait !== undefined) setTimeout(function () { keepAheadReady(attempt + 1); }, wait);
    });
  }

  // --- Progress: pages marked as finished ------------------------------------
  // Kept apart from the saved pages: a plain map of key -> ISO date in localStorage, so
  // marking a page done never touches what is saved or recently read.
  var DONE_STORAGE_KEY = "shas-radar:done";
  var readerDoneBtn = document.getElementById("reader-done");
  var readerDoneLabel = document.getElementById("reader-done-label");
  // The same button again below the text, for marking the page at the end of the study.
  var readerDoneBottom = document.getElementById("reader-done-bottom");
  var readerDoneLabelBottom = document.getElementById("reader-done-label-bottom");

  function readDone() {
    try {
      var stored = JSON.parse(localStorage.getItem(DONE_STORAGE_KEY));
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (err) {
      return {}; // private browsing, or a value that is not JSON: nothing is marked
    }
  }

  // The "learned" count in the position line follows the button.
  function refreshPositionNote() {
    var current = readerPageEl.querySelector(".reader-position");
    var fresh = readerData && current ? positionNote(readerData) : null;
    if (fresh) current.replaceWith(fresh);
    updateReaderProgress();
  }

  // How many times a page was learned: a map key -> count for 2 or more, kept next to the done mark; a
  // page that is done and has no count was learned once.
  var DONE_TIMES_KEY = "shas-radar:done-times";
  var MAX_DONE_TIMES = 99;
  var DONE_SHADES = 5; // styles.css has a shade of the button for each
  var readerTimesEl = document.getElementById("reader-done-times");
  var readerTimesLabel = document.getElementById("reader-times-label");
  var readerTimesMinus = document.getElementById("reader-times-minus");
  var readerTimesPlus = document.getElementById("reader-times-plus");
  var readerTimesBottom = {
    box: document.getElementById("reader-done-times-bottom"),
    label: document.getElementById("reader-times-label-bottom"),
    minus: document.getElementById("reader-times-minus-bottom"),
    plus: document.getElementById("reader-times-plus-bottom"),
  };

  function readDoneTimes() {
    try {
      var stored = JSON.parse(localStorage.getItem(DONE_TIMES_KEY));
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (err) {
      return {};
    }
  }

  function writeDoneTimes(times) {
    try {
      localStorage.setItem(DONE_TIMES_KEY, JSON.stringify(times));
      if (drive) drive.changed();
      return true;
    } catch (err) {
      return false;
    }
  }

  // Marking a page learned again starts from once, whatever an earlier mark left behind.
  function forgetDoneTimes(key) {
    var times = readDoneTimes();
    if (times[key] === undefined) return;
    delete times[key];
    writeDoneTimes(times);
  }

  function doneTimesOf(key) {
    var count = readDoneTimes()[key];
    return Number.isInteger(count) && count > 1 ? Math.min(count, MAX_DONE_TIMES) : 1;
  }

  function adjustDoneTimes(step) {
    if (!readerData || !readDone()[savedKey(readerData)]) return;
    var key = savedKey(readerData);
    var next = Math.max(1, Math.min(MAX_DONE_TIMES, doneTimesOf(key) + step));
    var times = readDoneTimes();
    if (next === 1) delete times[key]; else times[key] = next;
    if (!writeDoneTimes(times)) toast(t(locale, "reader.saveFailed"));
    syncDoneButton();
  }

  readerTimesMinus.addEventListener("click", function () { adjustDoneTimes(-1); });
  readerTimesPlus.addEventListener("click", function () { adjustDoneTimes(1); });
  readerTimesBottom.minus.addEventListener("click", function () { adjustDoneTimes(-1); });
  readerTimesBottom.plus.addEventListener("click", function () { adjustDoneTimes(1); });

  // "Learned 3 times", with the number in the shade of the button.
  function showDoneTimes(label, count, shade) {
    if (count === 1) {
      label.textContent = t(locale, "reader.doneOnce");
      return;
    }
    var words = t(locale, "reader.doneTimes", { n: "|" }).split("|");
    var number = el("span", "done-count", String(count));
    number.dataset.times = shade;
    label.textContent = "";
    label.append(words[0], number, words[1]);
  }

  function drawDoneTimes(count) {
    var shade = String(Math.min(count, DONE_SHADES));
    [readerDoneBtn, readerDoneBottom].forEach(function (button) { button.dataset.times = shade; });
    [readerTimesLabel, readerTimesBottom.label].forEach(function (label) { showDoneTimes(label, count, shade); });
    readerTimesMinus.disabled = readerTimesBottom.minus.disabled = count <= 1;
    readerTimesPlus.disabled = readerTimesBottom.plus.disabled = count >= MAX_DONE_TIMES;
  }

  function syncDoneTimes(learned) {
    readerTimesEl.hidden = !learned;
    readerTimesBottom.box.hidden = !learned;
    [readerDoneBtn, readerDoneBottom].forEach(function (button) { delete button.dataset.times; });
    if (learned) drawDoneTimes(doneTimesOf(savedKey(readerData)));
  }

  function syncDoneButton() {
    refreshPositionNote();
    readerDoneBtn.disabled = !readerData;
    var part = readerData ? partialDay() : null;
    var done = part ? part.learned : !!readerData && !!readDone()[savedKey(readerData)];
    readerDoneBottom.disabled = !readerData;
    [readerDoneBtn, readerDoneBottom].forEach(function (button) {
      button.setAttribute("aria-pressed", done ? "true" : "false");
    });
    readerDoneLabel.textContent = readerDoneLabelBottom.textContent = t(locale, done ? "reader.doneMarked" : "reader.done");
    syncDoneTimes(done && !part); // the count is the chapter's
    readerKavanuBtn.hidden = !readerData || !onKavanuPage(readerData);
    readerKavanuBtn.title = t(locale, "reader.kavanuDone");
    syncReaderDayButton();
  }

  // --- Mishnayot learned one by one (static/learned-mishnayot.js) ---------------------------------
  var MISHNAYOT_KEY = "shas-radar:done-mishnayot";

  function readLearnedMishnayot() {
    try {
      var stored = JSON.parse(localStorage.getItem(MISHNAYOT_KEY));
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (err) {
      return {}; // private browsing, or a value that is not JSON: nothing is marked
    }
  }

  function writeLearnedMishnayot(map) {
    try {
      localStorage.setItem(MISHNAYOT_KEY, JSON.stringify(map));
      if (drive) drive.changed();
      return true;
    } catch (err) {
      return false;
    }
  }

  // The check mark beside each learned mishnah's number. Pressing it clears the mark; it then stays, empty,
  // until the page is drawn again, so a slip can be put right.
  function syncLearnedMishnayot() {
    if (!isMishnahData(readerData)) return;
    var data = readerData;
    var map = readLearnedMishnayot();
    readerPageEl.querySelectorAll(".reader-segment[data-mishnah]").forEach(function (row) {
      var number = Number(row.dataset.mishnah);
      var learned = LearnedMishnayot.has(map, data.tractate.he, data.chapter, number);
      var button = row.querySelector(".mishnah-learned");
      if (!button) {
        if (!learned) return;
        button = el("button", "mishnah-learned"); // its check mark is drawn by the stylesheet, so copied text has none
        button.type = "button";
        button.setAttribute("aria-label", t(locale, "reader.mishnahLearned", { n: locale === "he" ? hebrewNumeral(number) : number }));
        button.title = t(locale, "reader.mishnahLearnedHint");
        button.addEventListener("click", function () { toggleLearnedMishnah(data, number); });
        row.querySelector(".mishnah-number").after(button);
      }
      button.setAttribute("aria-pressed", learned ? "true" : "false");
    });
  }

  function toggleLearnedMishnah(data, number) {
    var map = readLearnedMishnayot();
    var at = { chapter: data.chapter, mishnah: number };
    var next = LearnedMishnayot.has(map, data.tractate.he, data.chapter, number)
      ? LearnedMishnayot.unmark(map, data.tractate.he, at, at, data.chapter)
      : LearnedMishnayot.mark(map, data.tractate.he, at, at, data.chapter, new Date().toISOString());
    if (!writeLearnedMishnayot(next)) toast(t(locale, "reader.saveFailed"));
    syncDoneButton();
    syncLearnedMishnayot();
  }

  function lastChapterOf(tractateHe, fallback) {
    var info = readerMishnahInfo(tractateHe);
    return (info && info.chapters) || fallback;
  }

  // The mishnayot of a Mishna Yomi day, marked or cleared together: true when it was written.
  function setDayMishnayot(position, learned) {
    var from = { chapter: position.chapter, mishnah: position.mishnah };
    var last = lastChapterOf(position.tractate, position.chapter);
    var map = readLearnedMishnayot();
    return writeLearnedMishnayot(learned
      ? LearnedMishnayot.mark(map, position.tractate, from, position.to, last, new Date().toISOString())
      : LearnedMishnayot.unmark(map, position.tractate, from, position.to, last));
  }

  // The day on screen when it is only part of a chapter: one opened from the calendar (Mishna Yomi, Yerushalmi
  // Yomi), or mishnayot Az Kavanu sent. The "learned" button is then the day's, and the chapter is left alone.
  // {learned, set(learned) -> whether it was written}; null for any other page.
  function partialDay() {
    var day = activeReaderDay();
    if (day && (readerDay.book === "mishnah" || readerDay.book === "yerushalmi")) {
      var book = readerDay.book;
      return {
        key: CALENDAR_DONE_KEY,
        learned: !!readCalendarDone()[book + "|" + day.date],
        set: function (learned) { return markPartialDay(book, day.date, day.position, learned); },
      };
    }
    if (!isMishnahData(readerData) || !onKavanuPage(readerData)) return null;
    var page = (readKavanuContext() || {}).page;
    if (!page) return null;
    return {
      key: MISHNAYOT_KEY,
      learned: LearnedMishnayot.hasDay(readLearnedMishnayot(), page.tractate, page.first, page.last, lastChapterOf(page.tractate, page.from)),
      set: function (learned) {
        return setDayMishnayot({ tractate: page.tractate, chapter: page.first.chapter, mishnah: page.first.mishnah, to: page.last }, learned);
      },
    };
  }

  // What "done" means for a day sent back to Az Kavanu: its mishnayot, or both sides of its daf, or the one
  // side of an Amud Yomi day. Only what was learned is marked, never a whole chapter of the Mishnah, and
  // marking again counts nothing: the count is the visitor's own, by the plus.
  function markDayLearned(page) {
    var when = new Date().toISOString();
    if (page.mishnah) {
      writeLearnedMishnayot(LearnedMishnayot.mark(readLearnedMishnayot(), page.tractate, page.first, page.last, lastChapterOf(page.tractate, page.from), when));
      return;
    }
    var done = readDone();
    (page.side ? [page.side] : ["a", "b"]).forEach(function (side) {
      var key = page.tractate + "|" + readerData.daf + side;
      if (done[key]) return;
      done[key] = when;
      forgetDoneTimes(key);
    });
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(done));
      if (drive) drive.changed();
    } catch (err) {
      /* the mark is not kept here; Az Kavanu still gets it */
    }
  }

  // --- Az Kavanu: "done" sent back ------------------------------------------------
  // Az Kavanu opens a page with ?kavanu=<track>&day=<date> (and &side=1 when the day is one side of the
  // daf, Amud Yomi). That is kept for this tab only, and
  // while it is there the reader offers a button that marks the page done and returns to it.
  var KAVANU_CONTEXT_KEY = "kavanu-return";
  var readerKavanuBtn = document.getElementById("reader-kavanu");

  (function keepKavanuContext() {
    var query = new URLSearchParams(location.search);
    if (!query.has("kavanu")) return;
    var track = query.get("kavanu");
    var day = query.get("day");
    if (/^[\w:.-]{1,100}$/.test(track) && /^\d{4}-\d{2}-\d{2}$/.test(day || "")) {
      try {
        sessionStorage.setItem(KAVANU_CONTEXT_KEY, JSON.stringify({ track: track, day: day, oneSide: query.get("side") === "1" }));
      } catch (err) {
        /* no return button, nothing else is lost */
      }
    }
    // The tab a shared link names is the one other part of the query worth keeping.
    var kept = new URLSearchParams();
    if (query.has("view")) kept.set("view", query.get("view"));
    history.replaceState(null, "", location.pathname + (kept.toString() ? "?" + kept : "") + location.hash);
  })();

  function readKavanuContext() {
    try {
      var stored = JSON.parse(sessionStorage.getItem(KAVANU_CONTEXT_KEY));
      return stored && typeof stored.track === "string" && typeof stored.day === "string" ? stored : null;
    } catch (err) {
      return null;
    }
  }

  // The button belongs to the page Az Kavanu sent the visitor to, which is the first one shown: not to
  // whatever the tab is on later. A link to several dafim, or to mishnayot of several chapters, covers them all.
  function onKavanuPage(data) {
    var context = readKavanuContext();
    if (!context) return false;
    var mishnah = isMishnahData(data);
    var at = mishnah ? data.chapter : data.daf;
    if (!context.page) {
      var range = mishnah ? null : readerDafRange;
      context.page = { tractate: data.tractate.he, mishnah: mishnah, from: range ? range.from : at, to: range ? range.to : at };
      if (mishnah) {
        // Kept here: leaving the page and coming back drops the reader's own range.
        context.page.first = readerRange ? readerRange.from : { chapter: at, mishnah: 1 };
        context.page.last = readerRange ? readerRange.to : { chapter: at, mishnah: data.mishnayot.length };
        context.page.to = context.page.last.chapter;
      } else if (context.oneSide) {
        context.page.side = data.amud;
      }
      try {
        sessionStorage.setItem(KAVANU_CONTEXT_KEY, JSON.stringify(context));
      } catch (err) {
        return true; // shown on this page too; nothing else is lost
      }
    }
    var page = context.page;
    return page.tractate === data.tractate.he && page.mishnah === mishnah && at >= page.from && at <= page.to;
  }

  function returnToKavanu() {
    var context = readKavanuContext();
    if (!context || !readerData) return;
    if (context.page) markDayLearned(context.page);
    try {
      sessionStorage.removeItem(KAVANU_CONTEXT_KEY);
    } catch (err) {
      /* the button stays until the tab is closed */
    }
    location.href = window.KAVANU_BASE + "/#done=" + encodeURIComponent(context.track) + "&day=" + context.day;
  }

  readerKavanuBtn.addEventListener("click", returnToKavanu);

  function toggleDone() {
    if (!readerData) return;
    var part = partialDay();
    if (part) {
      if (!part.set(!part.learned)) toast(t(locale, "reader.saveFailed"));
      syncDoneButton();
      syncLearnedMishnayot();
      return;
    }
    var key = savedKey(readerData);
    var done = readDone();
    if (done[key]) {
      delete done[key];
    } else {
      done[key] = new Date().toISOString();
    }
    forgetDoneTimes(key);
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(done));
      if (drive) drive.changed();
    } catch (err) {
      flashFailed(readerDoneBtn, "reader.saveFailed", syncDoneButton);
      return;
    }
    // A page opened from the calendar's day is that day's study: the calendar shows it too.
    var day = activeReaderDay();
    if (day) markCalendarDay(readerDay.book, day.date, !!done[key]);
    syncDoneButton();
  }

  // --- Notes: a few words on a page, in this browser only ---------------------------------------
  //
  // Kept apart from the saved and recent pages, so a note needs no save and outlives their limits: a map
  // from the page's key to its title, where to open it and its notes, as many as the visitor adds.

  var NOTES_KEY = "shas-radar:notes";
  var readerNoteBox = document.getElementById("reader-note-box");
  var readerNoteSummary = document.getElementById("reader-note-summary");
  var readerNoteCount = document.getElementById("reader-note-count");
  var readerNoteList = document.getElementById("reader-note-list");
  var readerNoteAdd = document.getElementById("reader-note-add");
  var noteSaveTimer = null;

  // The notes of every page. The first version kept one a page, as `text`; it reads as a list of one.
  function readNotes() {
    var stored;
    try {
      stored = JSON.parse(localStorage.getItem(NOTES_KEY));
    } catch (err) {
      return {}; // private browsing, or a value that is not JSON: there are no notes
    }
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
    Object.keys(stored).forEach(function (key) {
      var record = stored[key];
      if (!record || typeof record !== "object") {
        delete stored[key];
        return;
      }
      if (!Array.isArray(record.items)) {
        record.items = typeof record.text === "string" ? [{ text: record.text, at: record.at || 0 }] : [];
      }
      record.items = record.items.filter(function (item) { return item && typeof item.text === "string" && item.text; });
      record.items.forEach(function (item) {
        if (!Number.isInteger(item.part) || item.part < 0) delete item.part;
        if (typeof item.label !== "string" || !("part" in item)) delete item.label;
      });
      if (!record.items.length) delete stored[key];
    });
    return stored;
  }

  function writeNotes(notes) {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
      return true;
    } catch (err) {
      return false;
    }
  }

  function noteTarget(data) {
    return { key: savedKey(data), title: data.citation, position: isMishnahData(data) ? { tractate: data.tractate.he, chapter: data.chapter } : { tractate: data.tractate.he, daf: data.daf, amud: data.amud } };
  }

  // The opening words of a paragraph, to say which one a note is about.
  var NOTE_LABEL_WORDS = 5;
  function segmentLabel(index) {
    var segment = readerPageEl.querySelectorAll(".reader-segment")[index];
    if (!segment) return "";
    var words = segment.textContent.trim().split(/\s+/);
    return words.slice(0, NOTE_LABEL_WORDS).join(" ") + (words.length > NOTE_LABEL_WORDS ? "…" : "");
  }

  // One note's field, with a button to remove it. A note on one paragraph (`part` is its place among
  // the page's paragraphs) says which, by its opening words; the label is kept with the note, so it
  // reads the same on a layout that has no paragraphs.
  function noteItem(text, part, label) {
    var row = el("div", "note-item");
    if (Number.isInteger(part)) {
      row.dataset.part = String(part);
      row.dataset.label = label || segmentLabel(part);
      row.appendChild(hebrewSpan("span", "note-part", row.dataset.label));
    }
    var field = document.createElement("textarea");
    field.className = "input";
    field.rows = 2;
    field.maxLength = 2000;
    field.value = text;
    field.placeholder = t(locale, "reader.noteHint");
    field.addEventListener("input", saveNotesSoon);
    var remove = el("button", "reader-saved-remove", "✕");
    remove.type = "button";
    remove.setAttribute("aria-label", t(locale, "reader.noteRemove"));
    remove.addEventListener("click", function () {
      row.remove();
      saveNotesNow();
    });
    row.appendChild(field);
    row.appendChild(remove);
    return row;
  }

  // What the box holds: the notes with text, each with its paragraph if it has one.
  function fieldItems() {
    return Array.prototype.map.call(readerNoteList.querySelectorAll(".note-item"), function (row) {
      var item = { text: row.querySelector("textarea").value.trim() };
      if (row.dataset.part !== undefined) {
        item.part = Number(row.dataset.part);
        item.label = row.dataset.label;
      }
      return item;
    }).filter(function (item) { return item.text; });
  }

  // The summary says there are notes: a filled chip with their number, and the notes open.
  function markNotes(count) {
    readerNoteBox.toggleAttribute("data-has-note", count > 0);
    readerNoteCount.hidden = count === 0;
    readerNoteCount.textContent = String(count);
  }

  // The box shows the notes of the page on screen.
  function syncNoteBox() {
    readerNoteBox.hidden = !(readerData);
    readerAiToggle.hidden = readerNoteBox.hidden;
    if (readerNoteBox.hidden) return;
    if (readerAiToggle.getAttribute("aria-pressed") === "true") addAiIcons();
    if (readerNoteBox.open) addSegmentPencils();
    if (readerNoteList.contains(document.activeElement)) return;
    var record = readNotes()[savedKey(readerData)];
    var items = record ? record.items : [];
    readerNoteList.textContent = "";
    items.forEach(function (item) { readerNoteList.appendChild(noteItem(item.text, item.part, item.label)); });
    readerNoteBox.open = items.length > 0;
    markNotes(items.length);
    markNotedSegments(items);
  }

  // The page's notes are what its fields hold; the page is taken as it is when the visitor types, not
  // when the save runs a moment later.
  function saveNotesSoon() {
    if (!(readerData)) return;
    var target = noteTarget(readerData);
    var items = fieldItems();
    clearTimeout(noteSaveTimer);
    noteSaveTimer = setTimeout(function () { storeNotes(target, items); }, 400);
  }

  function saveNotesNow() {
    if (!(readerData)) return;
    clearTimeout(noteSaveTimer);
    storeNotes(noteTarget(readerData), fieldItems());
  }

  function storeNotes(target, fields) {
    var notes = readNotes();
    var kept = notes[target.key] ? notes[target.key].items : [];
    if (fields.length) {
      notes[target.key] = Object.assign({}, target, {
        items: fields.map(function (field, index) {
          var before = kept[index];
          var unchanged = before && before.text === field.text;
          return Object.assign({}, field, { at: unchanged ? before.at : Date.now() });
        }),
        at: Date.now(),
      });
    } else {
      delete notes[target.key];
      driveDeleted(NOTES_SYNC_PREFIX + target.key);
    }
    if (!writeNotes(notes)) {
      flashFailed(readerNoteSummary, "reader.saveFailed", syncNoteBox);
      return;
    }
    markNotes(fields.length);
    markNotedSegments(fields);
    renderSavedList();
    if (drive) drive.changed();
  }

  readerNoteAdd.addEventListener("click", function () {
    var row = noteItem("");
    readerNoteList.appendChild(row);
    readerNoteBox.open = true;
    row.querySelector("textarea").focus();
  });

  // While the note box is open, each paragraph of the page has a small pencil: tapping it adds a note
  // about that paragraph to the box (or goes to the one it has). Closed, the page is as it was.
  function addSegmentPencils() {
    readerPageEl.querySelectorAll(".reader-segment").forEach(function (segment, index) {
      if (segment.querySelector(".seg-note")) return;
      var pencil = el("button", "seg-note");
      pencil.type = "button";
      pencil.setAttribute("aria-label", t(locale, "reader.noteOnPart"));
      pencil.addEventListener("click", function () { noteOnSegment(index); });
      segment.insertBefore(pencil, segment.firstChild);
    });
  }

  // The AI button next to the note: while it is on, each paragraph has a small AI icon, and tapping it asks
  // the AI about that paragraph. Off, the page is as it was.
  var readerAiToggle = document.getElementById("reader-ai-toggle");

  function aiPassage(segment) {
    var copy = segment.cloneNode(true);
    copy.querySelectorAll(".seg-note, .seg-ai, details").forEach(function (extra) { extra.remove(); });
    return copy.textContent.replace(/\s+/g, " ").trim();
  }

  function addAiIcons() {
    readerPageEl.querySelectorAll(".reader-segment").forEach(function (segment) {
      if (segment.querySelector(".seg-ai")) return;
      var icon = el("button", "seg-ai");
      icon.type = "button";
      icon.setAttribute("aria-label", t(locale, "reader.aiOnPart"));
      icon.addEventListener("click", function () { openFreeChat(aiPassage(segment)); });
      segment.insertBefore(icon, segment.firstChild);
    });
  }

  // Where the page is not split into passages (another layout), there is nothing to tap, so the
  // button opens the chat, as the one at the top of the page does.
  readerAiToggle.addEventListener("click", function () {
    if (!readerPageEl.querySelector(".reader-segment")) {
      readerAiToggle.setAttribute("aria-pressed", "false");
      openFreeChat();
      return;
    }
    var on = readerAiToggle.getAttribute("aria-pressed") !== "true";
    readerAiToggle.setAttribute("aria-pressed", String(on));
    readerPageEl.classList.toggle("ai-open", on);
    if (on) addAiIcons();
  });

  // The pencils of the paragraphs that have a note are coloured.
  function markNotedSegments(items) {
    var noted = items.filter(function (item) { return Number.isInteger(item.part); }).map(function (item) { return item.part; });
    readerPageEl.querySelectorAll(".reader-segment").forEach(function (segment, index) {
      segment.classList.toggle("has-seg-note", noted.indexOf(index) !== -1);
    });
  }

  function noteOnSegment(index) {
    var existing = readerNoteList.querySelector('.note-item[data-part="' + index + '"] textarea');
    var field = existing;
    if (!field) {
      // The empty field the box opens with is not wanted once the note has a paragraph.
      readerNoteList.querySelectorAll(".note-item:not([data-part])").forEach(function (blank) {
        if (!blank.querySelector("textarea").value) blank.remove();
      });
      var row = noteItem("", index);
      readerNoteList.appendChild(row);
      field = row.querySelector("textarea");
    }
    readerNoteBox.scrollIntoView({ block: "center" });
    field.focus({ preventScroll: true });
  }

  // Opening the box on a page with no notes gives it a first, empty field. It is not focused, so a phone's
  // keyboard does not come up until the visitor taps it.
  readerNoteBox.addEventListener("toggle", function () {
    readerPageEl.classList.toggle("notes-open", readerNoteBox.open);
    if (readerNoteBox.open) addSegmentPencils();
    if (readerNoteBox.open && !readerNoteList.children.length) readerNoteList.appendChild(noteItem(""));
  });

  // The pages that have notes, under the saved ones in the saved list.
  function appendNotesToSavedPanel(panel) {
    var notes = readNotes();
    var keys = Object.keys(notes).sort(function (a, b) { return notes[b].at - notes[a].at; });
    if (!keys.length) return;
    panel.appendChild(el("p", "reader-saved-heading", t(locale, "reader.notesHeading")));
    var rows = keys.map(function (key) {
      var note = notes[key];
      var first = note.items[0].text;
      var row = el("div", "reader-saved-row");
      var open = savedTitleButton(note);
      open.type = "button";
      var excerpt = first.length > 60 ? first.slice(0, 60) + "…" : first;
      if (note.items.length > 1) excerpt += " · " + t(locale, "reader.noteMore", { n: note.items.length - 1 });
      open.appendChild(el("span", "reader-note-excerpt", excerpt));
      open.addEventListener("click", function () {
        readerSavedEl.open = false;
        openLastRead(note.position, true);
      });
      var remove = el("button", "reader-saved-remove", "✕");
      remove.type = "button";
      remove.setAttribute("aria-label", t(locale, "reader.delete"));
      remove.addEventListener("click", function () {
        if (note.items.length > 1 && !window.confirm(t(locale, "reader.notesDeleteAll", { n: note.items.length }))) return;
        var all = readNotes();
        delete all[key];
        writeNotes(all);
        renderSavedList();
        syncNoteBox();
      });
      row.appendChild(open);
      row.appendChild(remove);
      return row;
    });
    appendLimited(panel, rows, "notes", renderSavedList);
  }

  // Searching from the reader, in three reaches picked on the button beside the box: this page (the
  // amud, or the chapter), the whole daf (both amudim; the other one is only counted, with a button
  // to go there) and the whole tractate, which runs the ordinary search with the tractate filter set.
  // The first two look in the text on screen and mark every match; a match stays within one text node.
  var readerSearchForm = document.getElementById("reader-search-form");
  var readerSearchInput = document.getElementById("reader-search-input");
  var readerScopeButton = document.getElementById("reader-scope-button");
  var readerScopeMenu = document.getElementById("reader-scope-menu");
  var readerFindStatus = document.getElementById("reader-find-status");
  var readerFindCount = document.getElementById("reader-find-count");
  var readerFindPrev = document.getElementById("reader-find-prev");
  var readerFindNext = document.getElementById("reader-find-next");
  var findScope = "page";
  var findState = { query: "", hits: [], index: -1, anchor: null };
  var pendingFind = ""; // a query to run again once the page it was sent to has drawn

  function foldMarks(text) {
    var folded = "";
    var map = [];
    for (var i = 0; i < text.length; i += 1) {
      if (/[֑-ׇ]/.test(text[i])) continue;
      folded += text[i].toLowerCase();
      map.push(i);
    }
    return { folded: folded, map: map };
  }

  function clearFindMarks() {
    Array.prototype.forEach.call(readerPageEl.querySelectorAll("mark.find-hit"), function (mark) {
      var parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
    findState = { query: "", hits: [], index: -1, anchor: null };
    showFindControls();
  }

  function markMatches(query) {
    clearFindMarks();
    var needle = foldMarks(query).folded.trim();
    if (!needle) return [];
    var nodes = [];
    var walker = document.createTreeWalker(readerPageEl, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        return node.parentElement.closest(".reader-position, .passage-title, summary, button, .credit-fold, .study-links, [hidden]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var hits = [];
    nodes.forEach(function (node) {
      var seen = foldMarks(node.data);
      var starts = [];
      for (var at = seen.folded.indexOf(needle); at !== -1; at = seen.folded.indexOf(needle, at + needle.length)) starts.push(at);
      var made = [];
      starts.reverse().forEach(function (at) {
        var from = seen.map[at];
        var to = seen.map[at + needle.length - 1] + 1;
        while (to < node.data.length && /[֑-ׇ]/.test(node.data[to])) to += 1;
        var range = document.createRange();
        range.setStart(node, from);
        range.setEnd(node, to);
        var mark = document.createElement("mark");
        mark.className = "find-hit";
        range.surroundContents(mark);
        made.unshift(mark);
      });
      hits = hits.concat(made);
    });
    return hits;
  }

  // The count and the two arrows sit inside the search box, and only once a search has found something.
  function showFindControls() {
    var found = findState.hits.length > 0;
    readerFindCount.hidden = !found;
    readerFindPrev.hidden = !found;
    readerFindNext.hidden = !found;
    document.getElementById("reader-search-form").classList.toggle("is-finding", found);
    readerFindCount.textContent = found ? (findState.index + 1) + "/" + findState.hits.length : "";
  }

  function showFindStatus(text, action) {
    readerFindStatus.textContent = text;
    if (action) {
      var button = el("button", "copy", action.label);
      button.type = "button";
      button.addEventListener("click", action.run);
      readerFindStatus.appendChild(document.createTextNode(" "));
      readerFindStatus.appendChild(button);
    }
    readerFindStatus.hidden = !text;
  }

  // A match can be inside a commentary that is folded: open it, or there is nothing to see.
  function revealHit(mark) {
    for (var fold = mark.closest("details:not([open])"); fold; fold = fold.parentElement.closest("details:not([open])")) fold.open = true;
  }

  function stepToHit(step) {
    var hits = findState.hits;
    if (!hits.length) return;
    if (findState.index >= 0) hits[findState.index].classList.remove("current");
    findState.index = (findState.index + step + hits.length) % hits.length;
    var mark = hits[findState.index];
    mark.classList.add("current");
    revealHit(mark);
    mark.scrollIntoView({ block: "center" });
    showFindControls();
  }

  // Finds a word or a phrase in the text on screen, ignoring niqqud and cantillation; the same query
  // again steps to the next match.
  function findOnScreen(query) {
    if (findState.query === query && findState.hits.length && findState.anchor === readerData) {
      stepToHit(1);
      return;
    }
    var hits = markMatches(query);
    findObserver.takeRecords();
    findState = { query: query, hits: hits, index: -1, anchor: readerData };
    showFindStatus(hits.length ? "" : t(locale, "reader.find.none"));
    stepToHit(1);
    showFindControls();
  }

  // Marks the words again on a text that changed, staying on the match the reader is at if it is still there.
  function refreshFind() {
    var query = findState.query;
    var current = findState.anchor === readerData ? findState.hits[findState.index] : null;
    var holder = current && current.isConnected ? current.parentElement : null;
    var place = holder ? findState.hits.filter(function (hit) { return hit.parentElement === holder; }).indexOf(current) : -1;
    var hits = markMatches(query);
    var kept = holder ? hits.filter(function (hit) { return hit.parentElement === holder; })[place] : null;
    if (kept) kept.classList.add("current");
    findState = { query: query, hits: hits, index: kept ? hits.indexOf(kept) : -1, anchor: readerData };
    showFindControls();
    showFindStatus(hits.length ? "" : t(locale, "reader.find.none"));
  }

  // A page turned or redrawn, or a commentary that arrived after the search: the same words are marked
  // on the new text (without scrolling: the page opens at its top, and the arrows step to the matches).
  var findObserver = new MutationObserver(function (changes) {
    if (!findState.query) return;
    var needle = foldMarks(findState.query).folded.trim();
    var stale = findState.anchor !== readerData || findState.hits.some(function (hit) { return !hit.isConnected; }) ||
      changes.some(function (change) {
        return change.type === "attributes" || Array.prototype.some.call(change.addedNodes, function (node) {
          return foldMarks(node.textContent).folded.indexOf(needle) !== -1;
        });
      });
    if (!stale) return;
    refreshFind();
    findObserver.takeRecords(); // the marks themselves
  });
  findObserver.observe(readerPageEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  readerSearchInput.addEventListener("input", function () {
    if (readerSearchInput.value.trim()) return;
    clearFindMarks();
    showFindStatus("");
  });
  readerFindPrev.addEventListener("click", function () { stepToHit(-1); });
  readerFindNext.addEventListener("click", function () { stepToHit(1); });

  // The reach of the search is chosen from a small menu on the button beside the box.
  function setFindScope(scope) {
    findScope = scope;
    clearFindMarks();
    showFindStatus("");
    syncReaderSearch();
  }

  function closeScopeMenu() {
    readerScopeMenu.hidden = true;
    readerScopeButton.setAttribute("aria-expanded", "false");
  }

  readerScopeButton.addEventListener("click", function () {
    var open = readerScopeMenu.hidden;
    readerScopeMenu.hidden = !open;
    readerScopeButton.setAttribute("aria-expanded", String(open));
  });
  Array.prototype.forEach.call(readerScopeMenu.querySelectorAll("[data-scope]"), function (item) {
    item.addEventListener("click", function () {
      closeScopeMenu();
      setFindScope(item.dataset.scope);
    });
  });
  document.addEventListener("click", function (event) {
    if (!readerScopeMenu.hidden && !event.target.closest(".reader-scope")) closeScopeMenu();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !readerScopeMenu.hidden) {
      closeScopeMenu();
      readerScopeButton.focus();
    }
  });

  function syncScopeMenu(hiddenScopes) {
    Array.prototype.forEach.call(readerScopeMenu.querySelectorAll("[data-scope]"), function (item) {
      item.hidden = hiddenScopes.indexOf(item.dataset.scope) !== -1;
      item.setAttribute("aria-selected", String(item.dataset.scope === findScope));
    });
    document.getElementById("reader-scope-label").textContent = t(locale, "reader.search.scope." + findScope);
    readerSearchInput.placeholder = t(locale, "reader.search.placeholder." + findScope);
  }

  function otherAmud(data) {
    return { tractate: data.tractate.he, daf: data.daf, amud: data.amud === "a" ? "b" : "a" };
  }

  function countMatches(segments, query) {
    var needle = foldMarks(query).folded.trim();
    if (!needle) return 0;
    return segments.reduce(function (sum, text) {
      var folded = foldMarks(text).folded;
      var count = 0;
      for (var at = folded.indexOf(needle); at !== -1; at = folded.indexOf(needle, at + needle.length)) count += 1;
      return sum + count;
    }, 0);
  }

  function findInDaf(query, data) {
    var other = otherAmud(data);
    return aheadRequest(other)
      .then(function (page) {
        var count = countMatches(page.plainSegments || [], query);
        if (!count) return;
        var side = t(locale, "reader.amud." + other.amud);
        var base = readerFindStatus.textContent;
        showFindStatus((base ? base + " " : "") + t(locale, "reader.find.other", { side: side, n: count }), {
          label: t(locale, "reader.find.go", { side: side }),
          run: function () {
            pendingFind = query;
            showReaderPage(other, true);
          },
        });
      })
      .catch(function () {
        showFindStatus(t(locale, "reader.find.otherFailed"));
      });
  }

  function applyPendingFind() {
    if (!pendingFind) return;
    var query = pendingFind;
    pendingFind = "";
    readerSearchInput.value = query;
    findOnScreen(query);
  }

  readerSearchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var query = readerSearchInput.value.trim();
    if (!query || !readerData) return;
    if (findScope === "tractate") {
      if (isMishnahData(readerData)) return;
      tractateSelect.value = readerData.tractate.he;
      runSearch(query);
      return;
    }
    findOnScreen(query);
    if (findScope === "daf" && !isMishnahData(readerData)) findInDaf(query, readerData);
  });

  function syncReaderSearch() {
    readerSearchForm.hidden = !readerData;
    // A chapter has no second side, and the tractate search is the Bavli's alone.
    var chaptered = !!readerData && isMishnahData(readerData);
    if (chaptered) findScope = "page";
    var printed = !!readerData && !!readerData.places; // read by daf, but searched in the book its text is from
    if (printed && findScope === "tractate") findScope = "page";
    syncScopeMenu(chaptered ? ["daf", "tractate"] : printed ? ["tractate"] : []);
  }

  function syncSaveButton() {
    syncReaderSearch();
    syncDoneButton();
    syncNoteBox();
    readerSaveBtn.disabled = !readerData;
    readerDownloadBtn.disabled = !readerData;
    readerShareBtn.disabled = !readerData;
    if (!readerData) {
      readerSaveBtn.setAttribute("aria-pressed", "false");
      setSaveLabel(readerSaveBtn, false);
      return;
    }
    savedAll().then(function (items) {
      var saved = items.some(function (item) { return item.id === savedKey(readerData) && item.kept; });
      readerSaveBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      setSaveLabel(readerSaveBtn, saved);
    }).catch(function () {});
  }

  // One commentary for a page, into the cache, for a save.
  // One commentary on the page or chapter being read: a daf's from /api/commentary, a chapter of
  // the Mishnah from /api/mishnah-commentary.
  function fetchPageCommentary(data, id) {
    if (!isMishnahData(data)) return fetchCommentary(READER_BOOK, data.tractate.he, data.daf, data.amud, id);
    var params = new URLSearchParams({ tractate: data.tractate.he, chapter: String(data.chapter), commentary: id });
    return apiFetch("/api/mishnah-commentary?" + params.toString()).then(function (response) {
      if (!response.ok) throw new Error("mishnah commentary " + response.status);
      return response.json();
    });
  }

  function fetchCommentaryForSave(id, data) {
    var key = commentaryCacheKey(id, data);
    if (readerCommentaryCache[key]) return Promise.resolve();
    return fetchPageCommentary(data, id).then(function (commentary) {
      readerCommentaryCache[key] = commentary;
    }).catch(function () { /* the page is saved with the ones that did load */ });
  }

  // Save, or un-save, the page on screen, with the commentaries ticked for it.
  function toggleSaved() {
    if (!readerData || savingNow) return;
    savingNow = true;
    var data = readerData;
    var wasSaved = readerSaveBtn.getAttribute("aria-pressed") === "true";
    var step = wasSaved
      ? savedPut(savedItem(data, false)).then(pruneRecent)
      : Promise.all(chosenCommentaries().map(function (commentary) {
        return fetchCommentaryForSave(commentary.id, data);
      })).then(function () { return savedPut(savedItem(data, true)); });
    step.then(function () {
      if (wasSaved) driveDeleted(savedKey(data));
      syncSaveButton();
      renderSavedList();
      toast(t(locale, wasSaved ? "reader.toastUnsaved" : "reader.toastSaved"));
    }).catch(function () {
      flashFailed(readerSaveBtn, "reader.saveFailed", syncSaveButton);
    }).then(function () { savingNow = false; });
  }

  // Show a kept page from the device, whether or not there is a connection.
  function openSaved(item, keepAddress, stayPut) {
    var data = item.data;
    readerOfflineList = item.commentaryList || [];
    Object.keys(item.commentaries || {}).forEach(function (id) {
      readerCommentaryCache[commentaryCacheKey(id, data)] = item.commentaries[id];
    });
    readerRequest++;
    readerShowingSaved = true;
    readerPosition = isMishnahData(data)
      ? { tractate: data.tractate.he, chapter: data.chapter }
      : { tractate: data.tractate.he, daf: data.daf, amud: data.amud };
    readerData = data;
    if (readerTractates) syncReaderPickers(); // the list is not there when the server cannot be reached
    renderReaderPage(data);
    syncReaderNav(data);
    syncSaveButton();
    readerPageEl.setAttribute("aria-busy", "false");
    if (!keepAddress) history.pushState(null, "", readerPath(readerPosition));
    readerSavedEl.open = false;
    if (!stayPut) readerEl.scrollIntoView({ block: "start" });
  }

  // An icon button has no text of its own: its label is for screen readers and a tooltip.
  function setToolLabel(button, key) {
    var label = t(locale, key);
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  // Say a tool failed for a few seconds, then run `restore` to put its label back.
  // The message is also a toast: a tooltip does not show on a phone, and a colour is not enough.
  function flashFailed(button, key, restore) {
    setToolLabel(button, key);
    toast(t(locale, key));
    button.classList.add("failed");
    clearTimeout(button.failedTimer);
    button.failedTimer = setTimeout(function () {
      button.classList.remove("failed");
      if (restore) restore();
    }, 3000);
  }

  // The save button's name stays "Save" and aria-pressed says whether it is saved; the
  // tooltip says which.
  function setSaveLabel(button, saved) {
    button.setAttribute("aria-label", t(locale, "reader.save"));
    button.title = t(locale, saved ? "reader.saved" : "reader.save");
  }

  // The labels of the buttons whose text never changes, in the current language.
  function setStaticToolLabels() {
    [[readerDownloadBtn, readerSavedEl], [searchDownloadBtn, searchSavedEl]].forEach(function (pair) {
      setToolLabel(pair[0], "reader.download");
      setToolLabel(pair[1].querySelector("summary"), "reader.savedList");
    });
  }

  // The saved items of one kind, "Saved" then "Recently read", into a panel.
  // Only the newest rows of a list show; the rest wait behind a button, so a long list stays short.
  var LIST_SHOWN_KEY = RECENT_LIMIT_KEY.replace("recent-limit", "list-shown");

  // How many rows a list shows when it opens, and how many each "show more" adds; set in the settings.
  function savedShown() {
    return readCount(LIST_SHOWN_KEY);
  }
  var savedExpanded = {}; // list key -> rows showing, once the reader asked for more

  function appendLimited(panel, rows, key, rerender) {
    var step = savedShown();
    var visible = Math.max(savedExpanded[key] || 0, step);
    rows.slice(0, visible).forEach(function (row) { panel.appendChild(row); });
    if (rows.length <= step) return;
    var remaining = rows.length - visible;
    var more = el("button", "copy saved-more", t(locale, remaining > 0 ? "reader.savedMore" : "reader.savedLess", { n: Math.min(step, remaining) }));
    more.type = "button";
    more.setAttribute("aria-expanded", remaining > 0 ? "false" : "true");
    more.addEventListener("click", function () {
      savedExpanded[key] = remaining > 0 ? visible + step : 0;
      rerender();
    });
    panel.appendChild(more);
  }

  mountCountSetting(document.getElementById("list-shown"), savedShown(), function (count) {
    saveCount(LIST_SHOWN_KEY, count);
    savedExpanded = {};
    renderSavedList();
    if (typeof renderSearchSavedList === "function") renderSearchSavedList();
  });

  // Drive content is untrusted: a saved item that came from there is checked and rebuilt from the
  // fields this app reads, so nothing else in it is ever used.
  function validSyncedItem(item) {
    var bad = function () { throw new Error("not a saved item"); };
    if (!item || typeof item !== "object" || typeof item.id !== "string" || item.id.length > 1200) bad();
    if (typeof item.title !== "string" || !item.data || typeof item.data !== "object") bad();
    if (item.kind === "daf") {
      if (!item.data.tractate || typeof item.data.tractate.he !== "string") bad();
      return {
        id: item.id, kind: "daf", kept: true, savedAt: 0, title: item.title, data: item.data,
        commentaries: item.commentaries && typeof item.commentaries === "object" ? item.commentaries : {},
        commentaryList: Array.isArray(item.commentaryList) ? item.commentaryList : [],
      };
    }
    if (item.kind === "search") {
      if (typeof item.query !== "string") bad();
      return {
        id: item.id, kind: "search", kept: true, savedAt: 0, title: item.title, query: item.query, data: item.data,
        snapshot: item.snapshot, answer: item.answer && typeof item.answer === "object" ? item.answer : null,
      };
    }
    if (item.kind === "chat") return validSyncedChat(item, bad);
    if (item.kind === "notes") return validSyncedNotes(item, bad);
    return bad();
  }

  // A page's notes travel through Drive as one item each (`notes|<page key>`), so they outlive this
  // browser's storage. What comes from Drive is untrusted: only the fields the notes use are taken.
  var NOTES_SYNC_PREFIX = "notes|";

  function noteItemsForSync() {
    var notes = readNotes();
    return Object.keys(notes).map(function (key) {
      var record = notes[key];
      return { id: NOTES_SYNC_PREFIX + key, kind: "notes", kept: true, savedAt: record.at || 0, title: record.title || key, data: record };
    });
  }

  function putSyncedNotes(item) {
    var notes = readNotes();
    notes[item.data.key] = Object.assign({}, item.data, { at: item.savedAt });
    return writeNotes(notes) ? Promise.resolve() : Promise.reject(new Error("notes not written"));
  }

  function removeSyncedNotes(id) {
    var notes = readNotes();
    delete notes[id.slice(NOTES_SYNC_PREFIX.length)];
    writeNotes(notes);
    return Promise.resolve();
  }

  function validSyncedNotes(item, bad) {
    var data = item.data;
    if (item.id.indexOf(NOTES_SYNC_PREFIX) !== 0 || data.key !== item.id.slice(NOTES_SYNC_PREFIX.length)) bad();
    if (!Array.isArray(data.items) || !data.items.length || data.items.length > 100) bad();
    var items = data.items.map(function (note) {
      if (!note || typeof note.text !== "string" || !note.text) bad();
      var clean = { text: note.text.slice(0, 2000), at: Number.isFinite(note.at) ? note.at : 0 };
      if (Number.isInteger(note.part) && note.part >= 0 && typeof note.label === "string") {
        clean.part = note.part;
        clean.label = note.label.slice(0, 200);
      }
      return clean;
    });
    var position = {};
    if (data.position && typeof data.position === "object") {
      Object.keys(data.position).slice(0, 6).forEach(function (name) {
        var value = data.position[name];
        if ((typeof value === "string" && value.length <= 100) || Number.isFinite(value)) position[name] = value;
      });
    }
    return {
      id: item.id, kind: "notes", kept: true, savedAt: 0, title: item.title.slice(0, 200),
      data: { key: data.key, title: item.title.slice(0, 200), position: position, items: items, at: 0 },
    };
  }

  // A kept conversation from Drive: only well-formed turns are taken, and the page and the groups of results
  // are bounded, so they are safe to send back to the prompt builder.
  function validSyncedChat(item, bad) {
    var data = item.data;
    if (!Array.isArray(data.turns) || data.turns.length > 200) bad();
    var turns = data.turns.map(function (turn) {
      if (!turn || (turn.role !== "user" && turn.role !== "assistant") || typeof turn.content !== "string") bad();
      return { role: turn.role, content: turn.content.slice(0, 20000) };
    });
    var page = data.page && typeof data.page.citation === "string" && typeof data.page.text === "string"
      ? { citation: data.page.citation.slice(0, 200), text: data.page.text.slice(0, 19000) }
      : null;
    return {
      id: item.id, kind: "chat", kept: true, savedAt: 0, title: item.title.slice(0, 200),
      data: {
        turns: turns, page: page,
        groups: Array.isArray(data.groups) ? data.groups.slice(0, 5) : null,
        selection: typeof data.selection === "string" ? data.selection.slice(0, 3900) : "",
      },
    };
  }

  var drive = null;
  var googleAskedAt = 0; // when Google's sign-in window was last about to open
  var driveSectionEl = document.getElementById("drive-section");
  var driveStatusEl = document.getElementById("drive-status");
  var driveButtons = {
    connect: document.getElementById("drive-connect"),
    sync: document.getElementById("drive-sync"),
    disconnect: document.getElementById("drive-disconnect"),
  };

  function renderDrive(state) {
    var key = "drive.status" + state.phase.charAt(0).toUpperCase() + state.phase.slice(1);
    if (state.phase === "error") key = state.detail === "network" ? "drive.statusNetwork" : "drive.statusError";
    var text = t(locale, key, { time: new Date(state.at).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" }) });
    var chip = document.getElementById("sync-chip");
    document.getElementById("sync-renew").hidden = state.phase !== "needsSignIn";
    chip.dataset.phase = state.phase;
    chip.setAttribute("aria-label", text);
    chip.title = text;
    if (!driveStatusEl) return;
    if (state.skipped) text += " " + t(locale, "drive.statusSkipped", { n: state.skipped });
    driveStatusEl.textContent = text;
    var connected = state.phase !== "signedOut" && state.phase !== "off";
    driveButtons.connect.hidden = state.phase !== "signedOut" && state.phase !== "needsSignIn";
    driveButtons.connect.textContent = t(locale, state.phase === "needsSignIn" ? "drive.reconnect" : "drive.connect");
    driveButtons.sync.hidden = !(state.phase === "synced" || state.phase === "syncing" || state.phase === "error");
    driveButtons.sync.disabled = state.phase === "syncing";
    driveButtons.disconnect.hidden = !connected;
  }

  drive = window.DriveSync.create({
    clientId: window.GOOGLE_CLIENT_ID || "",
    prefix: "shas-radar",
    marks: { done: "shas-radar:done", times: "shas-radar:done-times", days: "shas-radar:calendar-done", bookmarks: "shas-radar:bookmarks", places: "shas-radar:places", mishnayot: "shas-radar:done-mishnayot" },
    store: {
      listKept: function () {
        return savedAll().then(function (items) {
          return items.filter(function (item) { return item.kept === true && !item.ahead && (item.kind === "daf" || item.kind === "search" || item.kind === "chat"); }).concat(noteItemsForSync());
        });
      },
      put: function (item) {
        return item.kind === "notes" ? putSyncedNotes(item) : savedRequest("readwrite", function (store) { return store.put(item); });
      },
      remove: function (id) {
        return id.indexOf(NOTES_SYNC_PREFIX) === 0 ? removeSyncedNotes(id) : savedRequest("readwrite", function (store) { return store["delete"](id); });
      },
    },
    validate: validSyncedItem,
    recents: {
      own: function () {
        return savedAll().then(function (items) { return { entries: ownRecentEntries(items), hidden: recentHidden() }; });
      },
      receive: receiveRecents,
    },
    onRenewing: function () {
      googleAskedAt = Date.now();
      toast(t(locale, drive.state().phase === "signedOut" ? "drive.connecting" : "drive.renewing"), 3500);
    },
    onPulled: function () {
      syncDoneButton();
      syncLearnedMishnayot();
      syncNoteBox();
      renderSavedList();
      if (typeof renderSearchSavedList === "function") renderSearchSavedList();
      bookmarks.refresh();
    },
  });
  if (drive.configured) {
    driveSectionEl.hidden = false;
    document.getElementById("sync-chip").hidden = false;
    var syncChip = document.getElementById("sync-chip");
    // Google's script is fetched only when a visitor reaches for the sign-in, never on page load.
    syncChip.addEventListener("pointerdown", function () {
      var phase = drive.state().phase;
      if (phase === "signedOut" || phase === "needsSignIn") drive.preload();
    });
    // Signed in before and run out: the tap signs in again. Failed: it tries again. Otherwise it opens the
    // sync settings, which say what connecting does before Google's window opens.
    syncChip.addEventListener("click", function () {
      var phase = drive.state().phase;
      if (phase === "needsSignIn") {
        drive.preload().then(function () { return drive.connect(); });
      } else if (phase === "error") {
        drive.syncNow();
      } else {
        openAiSettings();
        driveSectionEl.scrollIntoView({ block: "start" });
      }
    });
    document.getElementById("sync-renew").addEventListener("click", function () {
      drive.preload().then(function () { return drive.connect(); });
    });
    drive.onStatus(renderDrive);
    renderDrive(drive.state());
    driveButtons.connect.addEventListener("click", function () { drive.connect(); });
    driveButtons.sync.addEventListener("click", function () { drive.syncNow(); });
    driveButtons.disconnect.addEventListener("click", function () { drive.disconnect(); });
    // Any tap renews a sign-in that has run out or is about to, but not in the middle of the guide; the sync
    // controls handle their own taps.
    document.addEventListener("click", function (event) {
      if (!event.target.closest("#sync-chip, #drive-section, [id^=\"settings-guide\"], .guide-dialog, .guide-overlay")) drive.renewOnGesture();
    }, true);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") drive.refreshIfStale();
    });
    drive.resume();
  }

  // --- The recent list across devices --------------------------------------
  //
  // What was read recently also travels through Drive (see drive-sync.js), as titles and places only.
  // The entries from other devices are kept here, apart from the pages on this device, and shown beside
  // them; one opens from the server, like a page not read before. A recent entry removed here is hidden
  // by its id and time, so the other devices drop it too, unless it is read again later.
  var RECENT_REMOTE_KEY = "shas-radar:recent-remote";
  var RECENT_HIDDEN_KEY = "shas-radar:recent-hidden";
  var RECENT_KEPT_MAX = 100;

  function readStoredObject(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      return value && typeof value === "object" ? value : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStoredObject(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* the list just stays as it was */ }
  }

  function recentHidden() { return readStoredObject(RECENT_HIDDEN_KEY, {}); }

  function hideRecent(id) {
    var hidden = recentHidden();
    hidden[id] = Date.now();
    var newest = Object.keys(hidden).sort(function (a, b) { return hidden[b] - hidden[a]; }).slice(0, 200);
    var kept = {};
    newest.forEach(function (key) { kept[key] = hidden[key]; });
    writeStoredObject(RECENT_HIDDEN_KEY, kept);
    if (drive) drive.changed();
  }

  function remoteRecents() {
    var list = readStoredObject(RECENT_REMOTE_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function dropRemoteRecent(id) {
    writeStoredObject(RECENT_REMOTE_KEY, remoteRecents().filter(function (entry) { return entry.id !== id; }));
  }

  function forgetRecent(item) {
    if (item.remote) {
      dropRemoteRecent(item.id);
      hideRecent(item.id);
      return Promise.resolve();
    }
    return savedDelete(item.id).then(function () {
      if (item.kept) return;
      dropRemoteRecent(item.id);
      hideRecent(item.id);
    });
  }

  // A page or search from another device, as far as it can be trusted: nothing else is taken.
  function cleanRemoteRecent(entry) {
    var base = { id: entry.id, kind: entry.kind, title: entry.title.slice(0, 300), at: entry.at };
    if (entry.kind === "search") {
      if (typeof entry.query !== "string" || !entry.query.trim() || entry.query.length > 400) return null;
      base.query = entry.query;
      return base;
    }
    var place = entry.position;
    if (!place || typeof place.tractate !== "string" || place.tractate.length > 100) return null;
    if (Number.isInteger(place.chapter) && place.chapter > 0 && place.chapter < 1000) {
      base.position = { tractate: place.tractate, chapter: place.chapter };
    } else if (Number.isInteger(place.daf) && place.daf > 0 && place.daf < 1000 && (place.amud === "a" || place.amud === "b")) {
      base.position = { tractate: place.tractate, daf: place.daf, amud: place.amud };
    } else {
      return null;
    }
    return base;
  }

  function ownRecentEntries(items) {
    return items.filter(function (item) {
      var kind = item.kind || "daf";
      return !item.kept && !item.ahead && (kind === "search" || (kind === "daf" && item.data && item.data.tractate));
    }).map(function (item) {
      if (item.kind === "search") return { id: item.id, kind: "search", title: item.title, at: item.savedAt, query: item.query };
      var data = item.data;
      var position = isMishnahData(data)
        ? { tractate: data.tractate.he, chapter: data.chapter }
        : { tractate: data.tractate.he, daf: data.daf, amud: data.amud };
      return { id: item.id, kind: "daf", title: item.title, at: item.savedAt, position: position };
    });
  }

  // From drive-sync: the other devices' entries and what they hid. Returns whether the list changed.
  function receiveRecents(received) {
    var hiddenHere = recentHidden();
    var entries = received.entries.filter(function (entry) {
      var hiddenAt = Math.max(hiddenHere[entry.id] || 0, received.hidden[entry.id] || 0);
      return entry.at > hiddenAt;
    }).map(cleanRemoteRecent).filter(Boolean);
    entries.sort(function (a, b) { return b.at - a.at; });
    entries = entries.slice(0, RECENT_KEPT_MAX);
    var before = JSON.stringify(remoteRecents());
    writeStoredObject(RECENT_REMOTE_KEY, entries);
    return JSON.stringify(entries) !== before;
  }

  // The device's pages, and the other devices' entries not read here, together at most as many as the
  // chosen limit of recent ones. An entry also kept or read on this device shows once, from here.
  function withRemoteRecents(items, kind) {
    var present = {};
    items.forEach(function (item) { present[item.id] = true; });
    var remote = remoteRecents().filter(function (entry) { return entry.kind === kind && !present[entry.id]; }).map(function (entry) {
      return { id: entry.id, kind: kind, kept: false, remote: true, title: entry.title, savedAt: entry.at, position: entry.position, query: entry.query };
    });
    var recent = items.filter(function (item) { return !item.kept && !item.ahead && (item.kind || "daf") === kind; }).concat(remote);
    recent.sort(function (a, b) { return b.savedAt - a.savedAt; });
    var dropped = {};
    recent.slice(recentLimit()).forEach(function (item) { dropped[item.id] = true; });
    return items.concat(remote).filter(function (item) { return !dropped[item.id]; });
  }

  function openRecent(item) {
    bookmarks.arrive(true);
    if (!item.remote) return openSaved(item);
    return openLastRead(item.position, true);
  }

  function openRecentSearch(item) {
    if (!item.remote) return openSavedSearch(item);
    return runSearch(item.query, true);
  }

  function fillSavedPanel(panel, items, kind, open, refresh) {
    panel.textContent = "";
    var groups = [
      ["reader.savedHeading", true],
      [kind === "search" ? "reader.recentSearchesHeading" : "reader.recentHeading", false],
    ];
    var any = false;
    groups.forEach(function (group) {
      var chosen = items.filter(function (item) {
        // A page only kept ready for the days ahead (`ahead`) was not read, so it is not listed.
        return (item.kind || "daf") === kind && item.kept === group[1] && !item.ahead;
      });
      chosen.sort(function (a, b) { return b.savedAt - a.savedAt; });
      if (!chosen.length) return;
      // The same words in the same place, searched again with another context, are one recent line.
      if (kind === "search" && !group[1]) {
        var listed = {};
        chosen = chosen.filter(function (item) {
          var title = savedTitle(item);
          if (listed[title]) return false;
          listed[title] = true;
          return true;
        });
      }
      any = true;
      panel.appendChild(el("p", "reader-saved-heading", t(locale, group[0])));
      var rows = chosen.map(function (item) {
        var row = el("div", "reader-saved-row");
        var opener = savedTitleButton(item);
        opener.type = "button";
        opener.addEventListener("click", function () { open(item); });
        var remove = el("button", "reader-saved-remove", "✕");
        remove.type = "button";
        remove.setAttribute("aria-label", t(locale, "reader.delete"));
        remove.addEventListener("click", function () {
          forgetRecent(item).then(refresh).catch(function () {
            remove.textContent = "!"; // the row is still there: the delete did not happen
          });
        });
        row.appendChild(opener);
        row.appendChild(remove);
        return row;
      });
      appendLimited(panel, rows, kind + ":" + group[1], refresh);
    });
    if (!any) panel.appendChild(el("p", "reader-saved-heading", t(locale, "reader.savedEmpty")));
  }

  function renderSavedList() {
    savedAll().then(function (items) {
      fillSavedPanel(readerSavedPanel, withRemoteRecents(items, "daf"), "daf", openRecent, function () { renderSavedList(); syncSaveButton(); });
      appendNotesToSavedPanel(readerSavedPanel);
    }).catch(function () {});
  }

  // --- Downloading what is on screen ---------------------------------------

  var DOWNLOAD_FALLBACK_CSS =
    "body{font-family:serif;max-width:46rem;margin:1rem auto;padding:0 1rem;line-height:1.9}" +
    ".reader-segment{margin:0 0 .6rem}.daf{display:grid;gap:1.25rem}";

  function downloadFile(name, html) {
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000);
  }

  // The page as the visitor sees it (the notes they opened and the ones they did not, all
  // open) in one self-contained .html file, styled with the app's own stylesheet.
  function downloadReaderPage() {
    if (!readerData) return;
    // The scan is another site's picture the browser may not read, so the page file would hold no image.
    if (effectiveReaderView() === "scan") {
      toast(t(locale, "reader.scanDownloadHow"));
      return;
    }
    // An English name: a Hebrew file name is lost in some browsers' downloads.
    var where = isMishnahData(readerData) ? "ch" + readerData.chapter : readerData.daf + readerData.amud;
    var fileName = readerData.tractate.en.replace(/[^A-Za-z0-9]+/g, "_") + "_" + where + ".html";
    downloadPage(readerPageEl, readerData.citation, fileName, readerDownloadBtn);
  }

  // `source`'s content as a file, with its title; `button` shows if that fails.
  // With `plain`, the buttons and boxes in it are dropped: they do nothing in a file.
  function downloadPage(source, title, fileName, button, plain) {
    fetch("styles.css").then(function (response) {
      if (!response.ok) throw new Error("css " + response.status);
      return response.text();
    }).catch(function () { return DOWNLOAD_FALLBACK_CSS; }).then(function (css) {
      var doc = document.implementation.createHTMLDocument(title);
      doc.documentElement.lang = locale;
      doc.documentElement.dir = "rtl";
      doc.head.appendChild(doc.createElement("meta")).setAttribute("charset", "utf-8");
      doc.head.appendChild(doc.createElement("style")).textContent = css;
      var page = source.cloneNode(true);
      page.removeAttribute("id");
      page.hidden = false;
      if (plain) page.querySelectorAll("button, input").forEach(function (control) { control.remove(); });
      page.querySelectorAll("details").forEach(function (details) { details.setAttribute("open", ""); });
      // The title lives beside the page, not in it: put it back above, in the card it sat in.
      var card = doc.createElement("div");
      card.className = "reader-card";
      var h2 = doc.createElement("h2");
      h2.className = "reader-citation";
      h2.textContent = title;
      card.appendChild(h2);
      card.appendChild(page);
      doc.body.appendChild(card);
      downloadFile(fileName, "<!doctype html>\n" + doc.documentElement.outerHTML);
    }).catch(function () {
      flashFailed(button, "reader.downloadFailed", function () { setToolLabel(button, "reader.download"); });
    });
  }

  function syncReaderTools() {
    savedDb().then(function () {
      readerToolsEl.hidden = false;
      setToolLabel(readerDownloadBtn, "reader.download");
      setToolLabel(readerSavedEl.querySelector("summary"), "reader.savedList");
      renderSavedList();
      syncSaveButton();
    }).catch(function () { readerToolsEl.hidden = true; });
  }

  // --- Saved searches ----------------------------------------------------
  //
  // The same for the Search tab: the results on screen, with the AI answer if one was asked
  // for, can be saved, are remembered as recent, and download as a file. A search is kept as
  // the response it got, so it shows again with no connection ("show more" still needs one).

  var savingSearch = false; // a save or un-save of the results is in progress
  var searchToolsEl = document.getElementById("search-tools");
  var searchSaveBtn = document.getElementById("search-save");
  var searchDownloadBtn = document.getElementById("search-download");
  var searchShareBtn = document.getElementById("search-share");
  var searchSavedEl = document.getElementById("search-saved");
  var searchSavedPanel = document.getElementById("search-saved-panel");
  var searchTitleEl = document.getElementById("search-title");

  function searchSavedKey(query, snapshot) {
    return "search|" + query + "|" + JSON.stringify([snapshot.tractate || "", snapshot.book || "", snapshot.before, snapshot.after, snapshot.lang || "he"]);
  }

  function searchItem(kept) {
    var query = lastSearchQuery;
    return {
      id: searchSavedKey(query, lastSnapshot),
      kind: "search",
      kept: kept,
      title: query,
      savedAt: Date.now(),
      query: query,
      data: lastSearchData,
      snapshot: lastSnapshot,
      answer: searchAnswer,
    };
  }

  // Remember the results just shown, as a recent search; a saved one keeps its saved state and
  // date (an AI answer belongs to the results it was asked about, so a new run has none).
  function rememberRecentSearch() {
    if (!lastSearchData) return;
    var fresh = searchItem(false);
    savedRequest("readwrite", function (store) {
      var read = store.get(fresh.id);
      read.onsuccess = function () {
        var existing = read.result;
        if (existing) {
          fresh.kept = existing.kept;
          if (existing.kept) fresh.savedAt = existing.savedAt;
        }
        store.put(fresh);
      };
      return read;
    }).then(pruneRecent).then(renderSearchSavedList).then(function () {
      if (drive) drive.changed();
    }).catch(function () { /* nothing is remembered */ });
  }

  function renderSearchSavedList() {
    savedAll().then(function (items) {
      fillSavedPanel(searchSavedPanel, withRemoteRecents(items, "search"), "search", openRecentSearch, function () {
        renderSearchSavedList();
        syncSearchSaveButton();
      });
    }).catch(function () {});
  }

  function syncSearchSaveButton() {
    searchTitleEl.textContent = lastSearchQuery;
    searchTitleEl.hidden = !lastSearchQuery;
    searchSaveBtn.disabled = !lastSearchData;
    searchDownloadBtn.disabled = !lastSearchData;
    searchShareBtn.disabled = !lastSearchData;
    if (!lastSearchData) {
      searchSaveBtn.setAttribute("aria-pressed", "false");
      setSaveLabel(searchSaveBtn, false);
      return;
    }
    var id = searchItem(false).id;
    savedAll().then(function (items) {
      var saved = items.some(function (item) { return item.id === id && item.kept; });
      searchSaveBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      setSaveLabel(searchSaveBtn, saved);
    }).catch(function () {});
  }

  // Save, or un-save, the results on screen. Whether it is saved already is read in the same
  // transaction as the write, not taken from the button, which may not have caught up.
  function toggleSavedSearch() {
    if (!lastSearchData || inFlight || savingSearch) return;
    savingSearch = true;
    var fresh = searchItem(true);
    var nowSaved = false;
    savedRequest("readwrite", function (store) {
      var read = store.get(fresh.id);
      read.onsuccess = function () {
        var wasSaved = Boolean(read.result && read.result.kept);
        fresh.kept = !wasSaved;
        nowSaved = fresh.kept;
        store.put(fresh);
      };
      return read;
    }).then(pruneRecent).then(function () {
      if (!nowSaved) driveDeleted(fresh.id);
      syncSearchSaveButton();
      renderSearchSavedList();
      toast(t(locale, nowSaved ? "reader.toastSaved" : "reader.toastUnsaved"));
    }).catch(function () {
      flashFailed(searchSaveBtn, "reader.saveFailed", syncSearchSaveButton);
    }).then(function () { savingSearch = false; });
  }

  // Show kept results from the device, whether or not there is a connection.
  function openSavedSearch(item) {
    if (inFlight) inFlight.abort();
    showView("search");
    input.value = item.query;
    autosizeInput();
    lastSearchData = item.data;
    lastSnapshot = item.snapshot;
    lastSearchQuery = item.query;
    searchAnswer = item.answer || null;
    searchShowingSaved = true;
    render(item.data, item.snapshot);
    results.setAttribute("aria-busy", "false");
    // No "#q=": back, forward or a reload would run that search live and replace the saved copy.
    history.pushState(null, "", "/");
    searchSavedEl.open = false;
    syncSearchSaveButton();
    syncClearButton();
    results.scrollIntoView({ block: "start" });
  }

  function downloadSearch() {
    if (!lastSearchData || inFlight) return;
    var now = new Date();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + "_" + pad(now.getHours()) + pad(now.getMinutes());
    downloadPage(results, lastSearchQuery, "search_" + stamp + ".html", searchDownloadBtn, true);
  }

  function syncSearchTools() {
    savedDb().then(function () {
      searchToolsEl.hidden = false;
      setToolLabel(searchDownloadBtn, "reader.download");
      setToolLabel(searchSavedEl.querySelector("summary"), "reader.savedList");
      renderSearchSavedList();
      syncSearchSaveButton();
    }).catch(function () { searchToolsEl.hidden = true; });
  }

  searchSaveBtn.addEventListener("click", toggleSavedSearch);
  searchDownloadBtn.addEventListener("click", downloadSearch);
  searchShareBtn.addEventListener("click", function () {
    if (lastSearchQuery) shareLink(pageUrl(searchHash(lastSearchQuery, lastSnapshot)), lastSearchQuery);
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest("#search-saved")) searchSavedEl.open = false;
  });
  syncSearchTools();
  // The reader's tools too, now: they need the device, not the server, and the server may
  // take a minute to wake.
  syncReaderTools();

  // The commentaries that stand in a column beside the Gemara in צורת הדף, as in the print.
  var PRINTED_COLUMNS = ["rashi", "tosafot"];

  // "vocalized": the text with niqqud, one paragraph at a time, the commentaries under it.
  // "page": צורת הדף -- plain running text with Rashi and Tosafot beside it, as in the print.
  // "steinsaltz": Steinsaltz's commentary alone.
  // "scan": the scanned Vilna page itself, as an image.
  function loadReaderView() {
    try {
      var saved = localStorage.getItem(READER_VIEW_KEY);
      return saved === "page" || saved === "steinsaltz" || saved === "scan" ? saved : "vocalized";
    } catch (err) {
      return "vocalized";
    }
  }

  function saveReaderView(view) {
    try {
      localStorage.setItem(READER_VIEW_KEY, view);
    } catch (err) {
      /* the choice holds until the page is reloaded */
    }
  }

  var readerView = loadReaderView();

  // The Steinsaltz tab exists only where the server has Steinsaltz; without it that
  // saved choice reads as the plain vocalized view.
  function effectiveReaderView() {
    var printed = printedDaf();
    if (printed && (readerView === "page" || (readerView === "scan" && !scannedTractate(printed)))) return "vocalized";
    return readerView === "steinsaltz" && !steinsaltzListed() ? "vocalized" : readerView;
  }

  function steinsaltzListed() {
    return readerCommentaryList().some(function (commentary) { return commentary.id === "steinsaltz"; });
  }

  // Neither of the prints scanned (scanUrl) has Shekalim. `item` is a page or a listed tractate.
  function scannedTractate(item) {
    return (item.places ? item.tractate.en : item.en) !== "Shekalim";
  }

  function syncReaderViewButtons() {
    var shown = effectiveReaderView();
    readerViewGroup.querySelectorAll("button").forEach(function (button) {
      if (button.dataset.view === "steinsaltz") button.hidden = !steinsaltzListed();
      // The page layout sets Rashi and Tosafot around the text, and these dafim have neither here.
      if (button.dataset.view === "page") button.hidden = !!printedDaf();
      button.setAttribute("aria-pressed", button.dataset.view === shown ? "true" : "false");
    });
  }

  function readerPath(position) {
    return PageRouter.readerPath(position);
  }

  var READER_VIEWS = ["vocalized", "steinsaltz", "page", "scan"];

  // The shared link names the tab the sender was looking at; the address bar does not.
  function sharedReaderPath(position) {
    return readerPath(position) + "?view=" + effectiveReaderView();
  }

  // A link's tab applies to this visit only: it does not overwrite the visitor's own saved choice.
  function applyViewFromAddress() {
    var named = new URLSearchParams(location.search).get("view");
    if (READER_VIEWS.indexOf(named) === -1) return;
    readerView = named;
    syncReaderViewButtons();
    syncReaderCommentaries();
  }

  function readerPositionFromAddress() {
    return PageRouter.parseReaderPath(location.pathname);
  }

  function updateDafRange(position) {
    if (isMishnahPosition(position)) {
      readerDafRange = null;
    } else if (position.toDaf) {
      readerDafRange = { tractate: position.tractate, from: position.daf, to: position.toDaf };
    } else if (readerDafRange && !(position.tractate === readerDafRange.tractate &&
        position.daf >= readerDafRange.from && position.daf <= readerDafRange.to)) {
      readerDafRange = null;
    }
  }

  // The day's mishnayot a position names: from its mishna to `to`, or to that mishna alone.
  function mishnahRangeOf(position) {
    if (!isMishnahPosition(position) || !position.mishnah) return null;
    return {
      tractate: position.tractate,
      from: { chapter: position.chapter, mishnah: position.mishnah },
      to: position.to || { chapter: position.chapter, mishnah: position.mishnah },
      showAll: false,
    };
  }

  function readerMishnahInfo(he) {
    if (!readerMishnah) return null;
    for (var i = 0; i < readerMishnah.tractates.length; i++) {
      if (readerMishnah.tractates[i].he === he) return readerMishnah.tractates[i];
    }
    return null;
  }

  function readerTractateInfo(he) {
    if (!readerTractates) return null;
    for (var i = 0; i < readerTractates.tractates.length; i++) {
      if (readerTractates.tractates[i].he === he) return readerTractates.tractates[i];
    }
    return null;
  }

  // Dafim count from the first page's daf; side a comes before side b.
  function pageNumber(page) {
    return page.daf * 2 + (page.amud === "b" ? 1 : 0);
  }

  // What is on screen, in numbers: the open page and its tractate, then Shas as a whole by seder.
  // Everything comes from /api/tractates, which the reader already holds.
  var readerInfoDialog = document.getElementById("reader-info-dialog");
  var readerInfoBody = document.getElementById("reader-info-body");

  function tractateDafim(info) {
    return info.pageRange ? info.pageRange.last.daf - info.pageRange.first.daf + 1 : 0;
  }

  function infoLine(label, value) {
    var line = el("p", "reader-info-line");
    line.appendChild(el("strong", null, label + ": "));
    line.appendChild(document.createTextNode(value));
    return line;
  }

  function renderReaderInfo() {
    readerInfoBody.textContent = "";
    var info = readerData ? readerTractateInfo(readerData.tractate.he) : null;
    if (info) {
      readerInfoBody.appendChild(el("h3", null, localizedName(info.he, info.en)));
      readerInfoBody.appendChild(infoLine(t(locale, "info.seder"), localizedName(info.sederHe, info.sederEn)));
      if (info.chapters) readerInfoBody.appendChild(infoLine(t(locale, "info.chapters"), String(info.chapters)));
      else readerInfoBody.appendChild(infoLine(t(locale, "info.pages"), String(tractateDafim(info))));
      readerInfoBody.appendChild(infoLine(t(locale, "info.words"), info.words.toLocaleString(locale)));
    }
    if (!readerTractates) return;
    readerInfoBody.appendChild(el("h3", null, t(locale, "info.shas")));
    var tractates = readerTractates.tractates.filter(function (item) { return !item.chapters; });
    var pages = tractates.reduce(function (sum, item) { return sum + tractateDafim(item); }, 0);
    var words = tractates.reduce(function (sum, item) { return sum + item.words; }, 0);
    readerInfoBody.appendChild(el("p", "reader-info-line", t(locale, "info.shasTotal", {
      tractates: tractates.length, pages: pages.toLocaleString(locale), words: words.toLocaleString(locale),
    })));
    var seders = [];
    tractates.forEach(function (item) {
      var last = seders[seders.length - 1];
      if (!last || last.he !== item.sederHe) {
        last = { he: item.sederHe, en: item.sederEn, items: [] };
        seders.push(last);
      }
      last.items.push(item);
    });
    seders.forEach(function (seder) {
      var group = el("details", "reader-info-seder");
      group.appendChild(el("summary", null, localizedName(seder.he, seder.en) + " · " + seder.items.length));
      var list = el("ul", "reader-info-list");
      seder.items.forEach(function (item) {
        list.appendChild(el("li", null, localizedName(item.he, item.en) + " — " + t(locale, "info.pagesCount", { n: tractateDafim(item) })));
      });
      group.appendChild(list);
      readerInfoBody.appendChild(group);
    });
  }

  document.getElementById("reader-info").addEventListener("click", function () {
    renderReaderInfo();
    readerInfoDialog.showModal();
  });

  var GEMATRIA = [
    [400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"], [90, "צ"], [80, "פ"], [70, "ע"], [60, "ס"],
    [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"], [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"],
    [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"],
  ];

  // The same numerals the citations use (app/hebrew.py he_number): 15 and 16
  // are ט״ו and ט״ז, and a gershayim goes before the last of two or more letters.
  function hebrewNumeral(value) {
    var letters = "";
    var remainder = value;
    while (remainder > 0) {
      if (remainder === 15 || remainder === 16) {
        letters += remainder === 15 ? "טו" : "טז";
        break;
      }
      for (var i = 0; i < GEMATRIA.length; i++) {
        if (remainder >= GEMATRIA[i][0]) {
          letters += GEMATRIA[i][1];
          remainder -= GEMATRIA[i][0];
          break;
        }
      }
    }
    return letters.length === 1 ? letters : letters.slice(0, -1) + "״" + letters.slice(-1);
  }

  // A saved page or a note is listed by its name in the UI language. What is stored is the Hebrew
  // citation; the page data (or, for a note, its position and the tractate list) names it in the others.
  function tractateNameEn(he) {
    var list = lastTractates ? withPrintedDafim(lastTractates).tractates : [];
    var found = list.find(function (tr) { return tr.he === he; });
    return found ? found.en : null;
  }

  function positionTitle(position, englishName) {
    var name = localizedName(position.tractate, englishName);
    if (position.chapter) return name + " " + position.chapter;
    return name + " " + position.daf + (position.amud === "b" ? "b" : "a");
  }

  // The tractate or book a search was limited to, from the entry's snapshot or, for a search made on
  // another device, from its id.
  function searchScopeName(entry) {
    var scope;
    try {
      scope = entry.snapshot ? [entry.snapshot.tractate, entry.snapshot.book] : JSON.parse(entry.id.slice(entry.id.lastIndexOf("|[") + 1));
    } catch (err) {
      return "";
    }
    if (scope[0]) return (locale !== "he" && tractateNameEn(scope[0])) || scope[0];
    var book = bookById(scope[1] || bookDefault);
    return book ? localizedName(book.he, book.en) : "";
  }

  function savedTitle(entry) {
    if (entry.kind === "search") {
      var scope = searchScopeName(entry);
      return scope ? entry.title + " · " + scope : entry.title;
    }
    if (locale === "he") return entry.title;
    var data = entry.data;
    if (data && data.tractate) {
      var place = isMishnahData(data)
        ? { tractate: data.tractate.he, chapter: data.chapter }
        : { tractate: data.tractate.he, daf: data.daf, amud: data.amud };
      return positionTitle(place, data.tractate.en);
    }
    var english = entry.position && tractateNameEn(entry.position.tractate);
    return english ? positionTitle(entry.position, english) : entry.title;
  }

  function savedTitleButton(entry) {
    var text = savedTitle(entry);
    return locale === "he" ? hebrewSpan("button", "reader-saved-open", text) : el("button", "reader-saved-open", text);
  }

  function dafLabel(daf) {
    return locale === "he" ? hebrewNumeral(daf) : String(daf);
  }

  function pageInRange(info, daf, amud) {
    var number = pageNumber({ daf: daf, amud: amud });
    return number >= pageNumber(info.pageRange.first) && number <= pageNumber(info.pageRange.last);
  }

  var readerHit = null; // the passage a search result is in, for the page about to open

  // The passage's row, marked; null where the page is not shown passage by passage (the print, the scan).
  function markReaderHit(index, data) {
    var rows = readerPageEl.querySelectorAll(".reader-segment");
    if (index == null || !data.segments || rows.length !== data.segments.length || !rows[index]) return null;
    rows[index].classList.add("reader-hit");
    return rows[index];
  }

  function readerLink(result) {
    var position = { tractate: result.tractate.he, daf: result.daf, amud: result.amud };
    var link = el("a", "copy", t(locale, "reader.openInReader"));
    link.href = readerPath(position);
    link.addEventListener("click", function (event) {
      event.preventDefault();
      readerHit = result.segment;
      openReader(position, true);
    });
    return link;
  }

  // What a search engine and a shared link show for the page on screen: its title, description and
  // address. Null is the home page's own.
  var pageMeta = null;
  var pageMetaShown = false;

  function applyPageMeta() {
    // At a page's own address the server has already written its head (app/page_meta.py); it stays
    // until the page is read, rather than naming the home page meanwhile.
    if (!pageMetaShown && PageRouter.parseReaderPath(location.pathname)) return;
    var title = pageMeta ? pageMeta.title : t(locale, "doc.title");
    var description = pageMeta ? pageMeta.description : t(locale, "meta.description");
    // The home address opens the reader on a default page; it is still the home page's address.
    var own = PageRouter.isDafyomiPath(location.pathname) ? "/dafyomi" : "/";
    var address = window.SITE_BASE + (pageMeta && location.pathname !== "/" ? pageMeta.path : own);
    document.title = title;
    document.getElementById("meta-description").setAttribute("content", description);
    document.getElementById("canonical").setAttribute("href", address);
    document.getElementById("og-title").setAttribute("content", title);
    document.getElementById("og-description").setAttribute("content", description);
    document.getElementById("og-url").setAttribute("content", address);
  }

  function setPageMeta(meta) {
    // A page redrawn behind another view (a change of language) does not rename the tab.
    if (meta && readerEl.hidden) return;
    if (meta) pageMetaShown = true;
    pageMeta = meta;
    applyPageMeta();
  }

  function tractateName(tractate) {
    return locale === "he" ? tractate.he : tractate.en;
  }

  function dafPageMeta(data) {
    var vars = {
      tractate: tractateName(data.tractate),
      daf: dafLabel(data.daf),
      amud: t(locale, data.amud === "a" ? "reader.amud.a" : "reader.amud.b"),
    };
    return {
      title: t(locale, "meta.dafTitle", vars),
      description: t(locale, "meta.dafDescription", vars),
      path: readerPath({ tractate: data.tractate.he, daf: data.daf, amud: data.amud }),
    };
  }

  function mishnahPageMeta(data) {
    // The title's template already says "Mishnah", and the tractate's own name begins with it.
    var name = locale === "he" ? shortTractateName(data.tractate.he) : data.tractate.en.replace(/^Mishnah /, "");
    var vars = { tractate: name, chapter: String(data.chapter) };
    return {
      title: t(locale, "meta.mishnahTitle", vars),
      description: t(locale, "meta.mishnahDescription", vars),
      path: readerPath({ tractate: data.tractate.he, chapter: data.chapter }),
    };
  }

  function showView(name) {
    if (name !== "read") setPageMeta(null);
    var searching = name === "search";
    form.hidden = !searching;
    results.hidden = !searching;
    searchHeadEl.hidden = !searching;
    readerEl.hidden = name !== "read";
    dafyomiEl.hidden = name !== "dafyomi";
    viewTabs.querySelectorAll(".view-tab").forEach(function (tab) {
      var active = tab.dataset.view === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  // The books the reader can open: the Bavli, then the chapter books the server has, in the order
  // of the book list the search uses (/api/books).
  function readerBookIds() {
    var ids = [READER_BOOK];
    ["yerushalmi", "mishnah", "tosefta"].forEach(function (id) {
      if (readerMishnah && readerMishnah.tractates.some(function (tractate) { return tractate.book === id; })) ids.push(id);
    });
    return ids;
  }

  var READER_BOOK_KEYS = { bavli: "reader.bookBavli", mishnah: "reader.bookMishnah", yerushalmi: "reader.bookYerushalmi", tosefta: "reader.bookTosefta" };

  // One book's tractates, by seder. The list of a chapter book is chosen with the book picker, so
  // it is not as long as all the books together. A chapter book's option value starts with "m:".
  function populateReaderTractates() {
    readerEl.classList.remove("reader-loading");
    readerTractateSelect.disabled = false;
    readerDafSelect.disabled = false;
    var ids = readerBookIds();
    readerBookSelect.textContent = "";
    ids.forEach(function (id) {
      var option = document.createElement("option");
      option.value = id;
      option.textContent = t(locale, READER_BOOK_KEYS[id]);
      readerBookSelect.appendChild(option);
    });
    readerBookSelect.hidden = ids.length < 2;
    var book = readerPosition ? positionBook(readerPosition) : READER_BOOK;
    readerBookSelect.value = book;
    readerTractateSelect.textContent = "";
    var tractates = book === READER_BOOK
      ? readerTractates.tractates
      : readerMishnah.tractates.filter(function (tractate) { return tractate.book === book; });
    var prefix = book === READER_BOOK ? "" : "m:";
    var groups = {};
    tractates.forEach(function (tr) {
      var seder = localizedName(tr.sederHe, tr.sederEn);
      if (!groups[seder]) {
        groups[seder] = document.createElement("optgroup");
        groups[seder].label = seder;
        readerTractateSelect.appendChild(groups[seder]);
      }
      var option = document.createElement("option");
      option.value = prefix + tr.he;
      option.textContent = book === READER_BOOK ? localizedName(tr.he, tr.en) : shortTractateName(localizedName(tr.he, tr.en));
      groups[seder].appendChild(option);
    });
    readerBookShown = book;
    syncReaderPickers();
  }

  // Just the numeral, as the daf picker shows; the picker's own name says it is a chapter.
  function chapterLabel(chapter) {
    return locale === "he" ? hebrewNumeral(chapter) : String(chapter);
  }

  function syncReaderPickers() {
    if (!readerPosition) return;
    if (readerBookShown !== null && readerBookShown !== positionBook(readerPosition)) {
      populateReaderTractates();
      return;
    }
    var mishnah = isMishnahPosition(readerPosition);
    var changedBook = readerEl.classList.contains("reader-mishnah") !== mishnah;
    readerEl.classList.toggle("reader-mishnah", mishnah);
    var commentaries = readerCommentaryList().map(function (commentary) { return commentary.id; }).join();
    if (changedBook || commentaries !== readerCommentariesShown) syncReaderCommentaries(); // the menu lists the commentaries of this book
    readerTractateSelect.value = (mishnah ? "m:" : "") + readerPosition.tractate;
    readerDafSelect.setAttribute("aria-label", t(locale, mishnah ? "reader.chapter" : "reader.daf"));
    readerDafSelect.textContent = "";
    if (mishnah) {
      var mishnahInfo = readerMishnahInfo(readerPosition.tractate);
      for (var chapter = 1; chapter <= ((mishnahInfo && mishnahInfo.chapters) || 0); chapter++) {
        var chapterOption = document.createElement("option");
        chapterOption.value = String(chapter);
        chapterOption.textContent = chapterLabel(chapter);
        readerDafSelect.appendChild(chapterOption);
      }
      readerDafSelect.value = String(readerPosition.chapter);
      return;
    }
    var info = readerTractateInfo(readerPosition.tractate);
    if (info && info.pageRange) {
      for (var daf = info.pageRange.first.daf; daf <= info.pageRange.last.daf; daf++) {
        var option = document.createElement("option");
        option.value = String(daf);
        option.textContent = dafLabel(daf);
        readerDafSelect.appendChild(option);
      }
      readerDafSelect.value = String(readerPosition.daf);
    }
    readerAmudGroup.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.dataset.amud === readerPosition.amud ? "true" : "false");
      button.disabled = !(info && info.pageRange) || !pageInRange(info, readerPosition.daf, button.dataset.amud);
    });
  }

  // The printed page is a scan shown here or a PDF on HebrewBooks, which opens outside the app. One
  // tab serves both, as the visitor chose in the settings.
  function printedPageChoice() {
    try {
      return localStorage.getItem(PRINTED_PAGE_KEY) === "pdf" ? "pdf" : "image";
    } catch (err) {
      return "image"; // storage blocked: the default stands
    }
  }

  // Tamid has no working page on HebrewBooks.
  function printedPdfUrl(data) {
    var url = data && data.printUrl;
    return typeof url === "string" && /^https:\/\/hebrewbooks\.org\//.test(url) ? url : null;
  }

  // A page that has only one of the two gets that one. A scan already on screen (a shared link can
  // open it) keeps its tab. While a page loads the tab stays in place, with no address to open.
  function syncPrintedPageTab(data) {
    var pdf = printedPdfUrl(data);
    var asImage = effectiveReaderView() === "scan" ||
      (data && !pdf) ||
      (printedPageChoice() === "image" && (!data || !!scanUrl(data)));
    var printed = printedDaf();
    var neither = !!printed && !scannedTractate(printed);
    readerViewGroup.querySelector('[data-view="scan"]').hidden = neither || !asImage;
    readerPrintLink.hidden = neither || !!asImage;
    readerViewGroup.classList.toggle("single-view", neither); // one tab is no choice
    if (pdf) readerPrintLink.href = pdf;
    else readerPrintLink.removeAttribute("href");
  }

  function syncPrintedPageSwitch() {
    printedPageSwitch.querySelectorAll("button").forEach(function (button) {
      var isActive = button.dataset.printed === printedPageChoice();
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  printedPageSwitch.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    try {
      localStorage.setItem(PRINTED_PAGE_KEY, button.dataset.printed);
    } catch (err) { /* not remembered */ }
    syncPrintedPageSwitch();
    if (printedPageChoice() === "pdf" && readerView === "scan") showReaderView("vocalized");
    else syncPrintedPageTab(readerData);
  });
  syncPrintedPageSwitch();

  // The page before or after `data`, named without its book: "ברכות ג" for a chapter of the Mishnah.
  function neighborNames(data, page) {
    if (!page) return null;
    if (locale !== "he") {
      var place = { tractate: data.tractate.he, chapter: page.chapter, daf: page.daf, amud: page.amud };
      return [positionTitle(place, data.tractate.en.replace(/^(Jerusalem Talmud|Tosefta|Mishnah) /, ""))];
    }
    var number = page.chapter
      ? hebrewNumeral(page.chapter)
      : hebrewNumeral(page.daf) + (page.amud === "b" ? ":" : ".");
    return [shortTractateName(data.tractate.he) + " " + number];
  }

  var readerSteps = ReaderSteps.create(readerEl); // static/reader-steps.js

  function syncReaderNav(data) {
    readerSteps.show(data && neighborNames(data, data.previous), data && neighborNames(data, data.next));
  }

  // The commentaries the reader can show beside a page: what /api/books lists for the
  // Bavli, Rashi first. A server that predates the list names only Rashi.
  function readerCommentaryList() {
    var mishnah = isMishnahPosition(readerPosition);
    var host = bookById(positionBook(readerPosition));
    var printed = printedDaf();
    if (printed) return printed.commentaries;
    if (!host) return readerOfflineList;
    if (Array.isArray(host.commentaries)) return host.commentaries;
    return !mishnah && host.commentary ? [{ id: host.commentary, he: "רש״י", en: "Rashi" }] : [];
  }

  // The ticked commentaries that exist, in the order the server lists them.
  function chosenCommentaries() {
    var choice = activeCommentaryChoice();
    return readerCommentaryList().filter(function (commentary) {
      return choice.indexOf(commentary.id) !== -1;
    });
  }

  // A string for one commentary: Rashi's keep their plain keys, the others are suffixed.
  function commentaryText(base, id, vars) {
    return t(locale, id === "rashi" ? base : base + "." + id, vars);
  }

  function commentaryName(commentary) {
    var key = "reader." + commentary.id;
    var label = t(locale, key);
    return label === key ? commentary[locale] || commentary.he : label;
  }

  function syncReaderCommentaries() {
    syncReaderViewButtons();
    var list = readerCommentaryList();
    // The Steinsaltz view shows his commentary alone, so there is nothing to tick. The
    // Mishnah has no such view or page layout.
    var mishnah = isMishnahPosition(readerPosition);
    readerCommentariesEl.hidden =
      !list.length || (!mishnah && ["steinsaltz", "scan"].indexOf(effectiveReaderView()) !== -1);
    readerCommentariesPanel.textContent = "";
    readerCommentariesShown = list.map(function (commentary) { return commentary.id; }).join();
    // The page layout is the printed page, which has Rashi and Tosafot and no other commentary.
    var printed = !mishnah && effectiveReaderView() === "page";
    list.forEach(function (commentary) {
      var option = el("label", "reader-commentary-option");
      var box = document.createElement("input");
      box.type = "checkbox";
      box.value = commentary.id;
      box.checked = activeCommentaryChoice().indexOf(commentary.id) !== -1;
      box.disabled = printed && PRINTED_COLUMNS.indexOf(commentary.id) === -1;
      option.appendChild(box);
      option.appendChild(el("span", null, commentaryName(commentary)));
      readerCommentariesPanel.appendChild(option);
    });
    if (printed && list.length > PRINTED_COLUMNS.length) {
      readerCommentariesPanel.appendChild(el("p", "reader-commentaries-hint", t(locale, "reader.pageViewOnlyPrinted")));
    }
  }

  // One commentary on the page being read, from the cache or the network. Only the
  // newest page's callbacks run: a slower, older response is dropped.
  function loadReaderCommentary(id, data, request, onLoaded, onFailed) {
    var key = commentaryCacheKey(id, data);
    if (readerCommentaryCache[key]) {
      onLoaded(readerCommentaryCache[key]);
      return;
    }
    fetchPageCommentary(data, id)
      .then(function (commentary) {
        readerCommentaryCache[key] = commentary;
        if (request === readerRequest) {
          onLoaded(commentary);
          if (readerData === data) rememberRecent(data);
        }
      })
      .catch(function () {
        if (request === readerRequest) onFailed();
      });
  }

  // Steinsaltz's text carries <b> (the Gemara he quotes), <small> and <big>, and nothing
  // else. It is read tag by tag into elements, never through innerHTML, and a tag that
  // is never closed (the source has one) lasts only to the end of its paragraph.
  function markupNodes(text) {
    var open = { b: false, small: false, big: false };
    var nodes = [];
    text.split(/(<\/?(?:b|small|big)>)/i).forEach(function (part) {
      var tag = /^<(\/?)(b|small|big)>$/i.exec(part);
      if (tag) {
        open[tag[2].toLowerCase()] = tag[1] === "";
        return;
      }
      if (!part) return;
      var node = document.createTextNode(part);
      ["big", "small", "b"].forEach(function (name) {
        if (!open[name]) return;
        var wrapper = document.createElement(name);
        wrapper.appendChild(node);
        node = wrapper;
      });
      nodes.push(node);
    });
    return nodes;
  }

  // Tosafot's text opens with the words it comments on, then a dash (a hyphen or an en
  // dash, depending on the tractate). Where the source did not mark them bold, they are,
  // so each comment can be found by its opening.
  var OPENING_END = /\s[-\u2013]\s/;
  function boldOpening(text) {
    var found = OPENING_END.exec(text);
    if (text.indexOf("<b>") !== -1 || !found || found.index < 1 || found.index > 90) return text;
    var end = found.index + found[0].length;
    return "<b>" + text.slice(0, end) + "</b>" + text.slice(end);
  }

  function commentNodes(commentary, text) {
    return markupNodes(commentary.id === "tosafot" || commentary.id === "rashi" ? boldOpening(text) : text);
  }

  // One comment: the markup above, with the words it opens on in bold.
  function commentParagraph(commentary, comment) {
    var paragraph = hebrewSpan("p", "paragraph-text commentary-comment", null);
    commentNodes(commentary, comment.text).forEach(function (node) { paragraph.appendChild(node); });
    return paragraph;
  }

  function noteDetails(summary, commentary, comments, order, explanation) {
    var details = el("details", "paragraph commentary reader-note");
    details.dataset.order = String(order);
    details.appendChild(el("summary", null, summary));
    var body = el("div", "commentary-body");
    if (explanation) body.appendChild(el("p", "attribution", explanation));
    comments.forEach(function (comment) { body.appendChild(commentParagraph(commentary, comment)); });
    details.appendChild(body);
    return details;
  }

  // Put a note among its paragraph's other notes in the order the commentaries are listed,
  // whichever answered first.
  function insertNote(container, details, order) {
    var later = null;
    container.childNodes.forEach(function (child) {
      if (!later && Number(child.dataset.order) > order) later = child;
    });
    container.insertBefore(details, later);
  }

  // Show a loaded commentary: a button under each paragraph it has something on. Where
  // it does not line up with the Gemara's paragraphs (``aligned`` is false) its comments
  // are for the page as a whole, so they are one button under the page instead, and are
  // never put under the wrong paragraph.
  function showCommentary(commentary, order, loaded, view) {
    var comments = loaded.comments;
    if (loaded.aligned === false) {
      var whole = t(locale, "reader.pageNote", { name: commentaryName(commentary) });
      var why = t(locale, "reader.pageNoteWhy", { name: commentaryName(commentary) });
      if (comments.length) {
        insertNote(view.top, noteDetails(whole, commentary, comments, order, why), order);
      }
    } else {
      var byParagraph = [];
      comments.forEach(function (comment) {
        // A comment with no usable line, or past the last paragraph, goes with the
        // last one rather than vanishing.
        var line = Number.isInteger(comment.ref[2]) ? comment.ref[2] : view.notes.length;
        var index = Math.min(Math.max(line, 1), view.notes.length) - 1;
        (byParagraph[index] = byParagraph[index] || []).push(comment);
      });
      byParagraph.forEach(function (here, index) {
        var summary = commentary.id === "rashi"
          ? t(locale, "reader.rashiCount", { n: here.length })
          : commentaryName(commentary);
        insertNote(view.notes[index], noteDetails(summary, commentary, here, order), order);
      });
    }
    view.credit.textContent = readsMishnah()
      ? mishnahCommentaryCredit(commentary, comments.length, loaded.license)
      : !comments.length
        ? commentaryText("commentary.none", commentary.id)
        : loaded.license
          ? commentaryText("commentary.credit", commentary.id, { license: loaded.license })
          : "";
  }

  // The line under the text for one of the Mishnah's commentaries: its license, or that it has nothing here.
  function mishnahCommentaryCredit(commentary, count, license) {
    var name = commentaryName(commentary);
    if (!count) return t(locale, isMishnahPosition(readerPosition) ? "reader.mishnahCommentaryNone" : "reader.mishnahCommentaryNoneDaf", { name: name });
    return license ? t(locale, "reader.mishnahCommentaryCredit", { name: name, license: license }) : "";
  }

  // The Steinsaltz view: his commentary alone, a paragraph at a time, with the Gemara
  // words he quotes in bold. The Gemara itself is not repeated.
  function renderSteinsaltz(data, request) {
    var commentary = readerCommentaryList().filter(function (candidate) {
      return candidate.id === "steinsaltz";
    })[0];
    var text = el("div", "reader-text steinsaltz-text");
    var status = el("p", "attribution", t(locale, "commentary.loading"));
    text.appendChild(status);
    loadReaderCommentary(
      commentary.id,
      data,
      request,
      function (loaded) {
        loaded.comments.forEach(function (comment) {
          var paragraph = commentParagraph(commentary, comment);
          // Where he does not line up with the page's paragraphs, a title could land on the wrong one.
          if (loaded.aligned !== false) paragraph.dataset.line = String(comment.ref[2]);
          text.insertBefore(paragraph, status);
        });
        drawPassageTitles();
        bookmarks.refresh();
        status.textContent = !loaded.comments.length
          ? commentaryText("commentary.none", commentary.id)
          : loaded.license
            ? commentaryText("commentary.credit", commentary.id, { license: loaded.license })
            : "";
      },
      function () { status.textContent = commentaryText("commentary.error", commentary.id); }
    );
    return text;
  }

  var englishGemaraCache = {};

  // Outside Hebrew, the English translation replaces the Hebrew in each paragraph it has text for,
  // matched by position (the archive is lined up with the page's paragraphs when it is built).
  // Which language the text is read in, where there is a translation: the one the page is in, until
  // the visitor picks the other, which holds until the page language changes.
  var SHOW_NUMBERS_KEY = "shas-radar:show-numbers";

  // The numbers under a page's title (place, size) can be switched off in the settings.
  function showNumbers() {
    try {
      return localStorage.getItem(SHOW_NUMBERS_KEY) === "1";
    } catch (err) {
      return false; // storage blocked: the default stands
    }
  }

  function syncShowNumbers() {
    document.body.classList.toggle("hide-numbers", !showNumbers());
    var box = document.getElementById("show-numbers");
    if (box) box.checked = showNumbers();
  }

  document.getElementById("show-numbers").addEventListener("change", function (event) {
    try {
      localStorage.setItem(SHOW_NUMBERS_KEY, event.target.checked ? "1" : "0");
    } catch (err) { /* not remembered */ }
    syncShowNumbers();
  });
  syncShowNumbers();

  // Short titles above each mishnah, and above each subject on a page of Gemara, off until the visitor
  // asks for them in the settings. static/mishnah-titles.json maps a tractate's English name to its
  // chapters, and each chapter to the title of every mishnah by its number. The Gemara has a file for each
  // tractate, static/gemara-titles/<its English name>.json, which maps a page ("2a") to its titles by the
  // paragraph a subject begins at. A tractate with no titles is shown without.
  var PASSAGE_TITLES_KEY = "shas-radar:mishnah-titles";
  var MISHNAH_TITLES_FILE = "/mishnah-titles.json";
  var TITLED_GEMARA = ["Berakhot", "Shabbat", "Sanhedrin", "Temurah", "Keritot", "Meilah", "Tamid", "Niddah"]; // the tractates with a file in static/gemara-titles
  var passageTitles = {}; // each file by its address, once it is needed and has loaded
  var passageTitlesLoading = {};
  var passageTitlesBox = document.getElementById("show-mishnah-titles");

  function showPassageTitles() {
    try {
      return localStorage.getItem(PASSAGE_TITLES_KEY) === "1";
    } catch (err) {
      return false; // storage blocked: the default stands
    }
  }

  function gemaraTitlesFile(tractateEn) {
    return TITLED_GEMARA.indexOf(tractateEn) === -1 ? null : "/gemara-titles/" + encodeURIComponent(tractateEn) + ".json";
  }

  function loadPassageTitles(file) {
    if (passageTitles[file] || passageTitlesLoading[file]) return;
    passageTitlesLoading[file] = true;
    fetch(file).then(function (response) {
      if (!response.ok) throw new Error(file + " " + response.status);
      return response.json();
    }).then(function (titles) {
      passageTitles[file] = titles;
      drawPassageTitles();
    }).catch(function () { /* the page is read without titles; tried again on the next one */ })
      .finally(function () { passageTitlesLoading[file] = false; });
  }

  // The words sit in a span of their own: the colour is behind them and not across the page.
  function passageTitle(words) {
    var title = hebrewSpan("h3", "passage-title", null);
    title.appendChild(el("span", null, words));
    return title;
  }

  // Put the titles over the open page, or take them away.
  function drawPassageTitles() {
    readerPageEl.querySelectorAll(".passage-title, .passage-titles-note").forEach(function (old) { old.remove(); });
    if (!readerData || !showPassageTitles()) return;
    var mishnah = isMishnahData(readerData);
    var dafOfMishnah = !!readerData.source && readerData.source.book === "mishnah";
    var file = mishnah || dafOfMishnah ? MISHNAH_TITLES_FILE : gemaraTitlesFile(readerData.tractate.en);
    if (!file) return;
    if (!passageTitles[file]) loadPassageTitles(file);
    else if (mishnah) drawMishnahTitles(passageTitles[file]);
    else if (dafOfMishnah) drawTitlesByPlace(passageTitles[file][readerData.source.en] || {});
    else drawGemaraTitles(passageTitles[file]);
  }

  function drawMishnahTitles(tractates) {
    var titles = (tractates[readerData.tractate.en] || {})[readerData.chapter] || {};
    readerPageEl.querySelectorAll(".reader-segment[data-mishnah]").forEach(function (row) {
      if (!titles[row.dataset.mishnah]) return;
      var title = passageTitle(titles[row.dataset.mishnah]);
      // Hidden with its mishnah where only a day's mishnayot are shown (markMishnahRange).
      title.classList.toggle("reader-range-outside", row.classList.contains("reader-range-outside"));
      row.before(title);
    });
  }

  // On a daf of Kinnim or Middot, each mishnah's title from its chapter.
  function drawTitlesByPlace(chapters) {
    readerPageEl.querySelectorAll(".reader-segment[data-line]").forEach(function (row) {
      var place = readerData.places[Number(row.dataset.line) - 1];
      var words = (chapters[place[0]] || {})[place[1]];
      if (words) row.before(passageTitle(words));
    });
  }

  // The titles are Hebrew, so they are not put over the English translation.
  function drawGemaraTitles(pages) {
    var rows = Array.from(readerPageEl.querySelectorAll("[data-line]"));
    if (!rows.length || textLang() !== "he") return;
    var titles = pages[readerData.daf + readerData.amud] || {};
    var lines = Object.keys(titles).map(Number);
    var before = pages[readerData.amud === "b" ? readerData.daf + "a" : readerData.daf - 1 + "b"];
    if (!titles[1] && before) {
      rows[0].before(passageTitle(t("he", "reader.titleContinued", { title: Object.values(before).pop() })));
    }
    lines.forEach(function (line, index) {
      // Steinsaltz does not comment on every paragraph: the title goes over the first one he does
      // comment on, unless that is already the next title's.
      var row = rows.find(function (candidate) { return Number(candidate.dataset.line) >= line; });
      if (!row || Number(row.dataset.line) >= lines[index + 1]) return;
      row.before(passageTitle(titles[line]));
    });
    readerPageEl.querySelector(".reader-text").appendChild(el("p", "attribution passage-titles-note", t(locale, "reader.titlesByAi")));
  }

  passageTitlesBox.checked = showPassageTitles();
  passageTitlesBox.addEventListener("change", function () {
    try {
      localStorage.setItem(PASSAGE_TITLES_KEY, passageTitlesBox.checked ? "1" : "0");
    } catch (err) { /* not remembered */ }
    drawPassageTitles();
    // Fetched as it is turned on, so the titles are kept for later with no connection.
    if (!passageTitlesBox.checked) return;
    loadPassageTitles(MISHNAH_TITLES_FILE);
    if (offlineStore) loadSavedTractatesTitles();
  });

  // The titles of every Gemara tractate saved for reading with no connection.
  function loadSavedTractatesTitles() {
    Promise.all([offlineStore.units(), offlineTractates(READER_BOOK)]).then(function (loaded) {
      var saved = Object.keys(loaded[0]).map(offlinePartFromId).filter(function (choice) { return choice.part.indexOf("bavli-") === 0; });
      loaded[1].tractates.forEach(function (tractate) {
        var file = gemaraTitlesFile(tractate.en);
        if (file && saved.some(function (choice) { return !choice.tractate || choice.tractate === tractate.he; })) loadPassageTitles(file);
      });
    }).catch(function () { /* loaded when the tractate is opened */ });
  }

  var TEXT_LANG_KEY = "shas-radar:text-lang";

  function textLang() {
    if (locale === "he") return "he";
    try {
      var stored = localStorage.getItem(TEXT_LANG_KEY);
      if (stored === "he" || stored === "en") return stored;
    } catch (err) { /* storage blocked: the default stands */ }
    return "en";
  }

  function setTextLang(lang) {
    try {
      localStorage.setItem(TEXT_LANG_KEY, lang);
    } catch (err) { /* not remembered */ }
  }

  function forgetTextLang() {
    try {
      localStorage.removeItem(TEXT_LANG_KEY);
    } catch (err) { /* nothing to forget */ }
  }

  // Hebrew | English, shown over a page that has both.
  function textLangSwitch(onChange) {
    var group = el("div", "text-lang-switch");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t(locale, "reader.textLanguage"));
    [["he", "עברית"], ["en", "English"]].forEach(function (option) {
      var button = el("button", "text-lang-btn", option[1]);
      button.type = "button";
      var active = textLang() === option[0];
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      button.addEventListener("click", function () {
        if (textLang() === option[0]) return;
        setTextLang(option[0]);
        onChange();
      });
      group.appendChild(button);
    });
    return group;
  }

  // One page's English, fetched once: the reader and the result cards ask for the same pages.
  function pageTranslation(tractate, daf, amud) {
    var key = tractate + "|" + daf + "|" + amud;
    if (!englishGemaraCache[key]) {
      var params = new URLSearchParams({ tractate: tractate, daf: String(daf), amud: amud });
      englishGemaraCache[key] = apiFetch("/api/daf/translation?" + params.toString()).then(function (response) {
        if (!response.ok) throw new Error("translation " + response.status);
        return response.json();
      }).catch(function (err) {
        delete englishGemaraCache[key];
        throw err;
      });
    }
    return englishGemaraCache[key];
  }

  // Where the page has an English translation, a switch between it and the Hebrew; the English
  // replaces each paragraph while it is chosen. A page without one stays in Hebrew.
  function showEnglishGemara(data, text, credits, request) {
    if (locale === "he") return;
    if (typeof data.daf !== "number") return;
    pageTranslation(data.tractate.he, data.daf, data.amud).then(function (loaded) {
      if (request !== readerRequest || loaded.segments.length !== data.segments.length) return;
      if (!loaded.segments.some(Boolean)) return;
      text.insertBefore(textLangSwitch(function () { renderReaderPage(data); }), text.firstChild);
      if (textLang() !== "en") return;
      var paragraphs = text.querySelectorAll(".reader-segment");
      loaded.segments.forEach(function (english, index) {
        if (!english || !paragraphs[index]) return;
        paragraphs[index].textContent = english;
        paragraphs[index].lang = "en";
        paragraphs[index].setAttribute("dir", "ltr");
      });
      credits.insertBefore(el("p", "attribution", t(locale, "reader.translationCredit", { license: loaded.license || "" })), credits.children[1] || null);
    }).catch(function () { /* the Hebrew stays, as it came with the page */ });
  }

  // A side the print gives wholly to Tosafot (Nazir 33b): it says so, and the Gemara goes on from the next side.
  function renderSideWithoutGemara(data) {
    var text = el("div", "reader-text");
    text.appendChild(el("p", "attribution", t(locale, "reader.noGemara")));
    var next = el("button", "copy", t(locale, "reader.noGemaraNext", { page: dafLabel(data.next.daf) + amudSuffix({ side: data.next.amud }) }));
    next.type = "button";
    next.addEventListener("click", function () { goToReaderPage(data.next); });
    text.appendChild(next);
    return text;
  }

  // "ב:א", over the first paragraph of each mishnah or halakhah on a daf that is not the Bavli's.
  function placeLabel(data, index) {
    var place = data.places[index];
    var before = data.places[index - 1];
    if (before && before[0] === place[0] && before[1] === place[1]) return null;
    return el("b", "mishnah-number", chapterLabel(place[0]) + ":" + chapterLabel(place[1]) + " ");
  }

  function renderParagraphs(data, request) {
    var text = el("div", "reader-text");
    var top = el("div", "reader-notes");
    text.appendChild(top);
    var notes = data.segments.map(function (segment, index) {
      var paragraph = hebrewSpan("p", "reader-segment", segment);
      paragraph.dataset.line = String(index + 1);
      var place = data.places ? placeLabel(data, index) : null;
      if (place) paragraph.insertBefore(place, paragraph.firstChild);
      text.appendChild(paragraph);
      var container = el("div", "reader-notes");
      text.appendChild(container);
      return container;
    });
    var credits = creditsFold("credit-fold reader-credits");
    text.appendChild(credits);
    showEnglishGemara(data, text, credits, request);
    chosenCommentaries().forEach(function (commentary, order) {
      var credit = el("p", "attribution", t(locale, "commentary.loading"));
      credits.appendChild(credit);
      var view = { top: top, notes: notes, credit: credit };
      loadReaderCommentary(
        commentary.id,
        data,
        request,
        function (loaded) { showCommentary(commentary, order, loaded, view); },
        function () {
          credit.textContent = readsMishnah()
            ? t(locale, "reader.mishnahCommentaryError", { name: commentaryName(commentary) })
            : commentaryText("commentary.error", commentary.id);
        }
      );
    });
    return text;
  }

  // צורת הדף: the Gemara without niqqud as one running text, with Rashi and Tosafot around
  // it, laid out like the Vilna print by the vendored daf-renderer (static/vendor/daf-renderer).
  // The hint is only true when the page is wider than the screen.
  function syncDafHint() {
    var scroller = readerPageEl.querySelector(".daf-scroll");
    var hint = readerPageEl.querySelector(".daf-hint");
    if (scroller && hint) hint.hidden = scroller.scrollWidth <= scroller.clientWidth + 1;
  }

  // The renderer takes HTML, so a column's text goes through DOM nodes first and is read
  // back as markup: whatever the data holds is escaped, never parsed as tags.
  function columnHtml(nodes) {
    var holder = document.createElement("div");
    nodes.forEach(function (node) { holder.appendChild(node); });
    return holder.innerHTML;
  }

  function printColumnNodes(commentary, loaded) {
    if (commentary.id === "rashi") {
      // The page can be newer than the API (they deploy separately): an older
      // server sends no `plain`, so fall back to the text as it is.
      return [document.createTextNode(loaded.comments.map(function (comment) {
        return typeof comment.plain === "string" ? comment.plain : comment.text;
      }).filter(function (plain) { return plain.length > 0; }).join(" "))];
    }
    var nodes = [];
    loaded.comments.forEach(function (comment, index) {
      if (index) nodes.push(document.createTextNode(" "));
      // As for Rashi, an older server sends no `plain`.
      var text = typeof comment.plain === "string" ? comment.plain : comment.text;
      commentNodes(commentary, text).forEach(function (node) { nodes.push(node); });
    });
    return nodes;
  }

  // The page is as wide as the reader, but never narrower than the renderer can lay out
  // legibly: below that it scrolls sideways. The type grows with the page.
  var DAF_MIN_WIDTH = 600;
  var DAF_MAX_WIDTH = 900;

  function dafWidth(scroller) {
    return Math.min(Math.max(scroller.clientWidth, DAF_MIN_WIDTH), DAF_MAX_WIDTH);
  }

  function tenth(value) {
    return Math.round(value * 10) / 10;
  }

  // What is on the page now, so a resize can draw it again at the new width.
  var drawnDaf = null;

  function drawDaf(scroller, data, columns) {
    var width = dafWidth(scroller);
    var scale = width / DAF_MIN_WIDTH;
    // The renderer measures its text, so each drawing gets a fresh element.
    var target = el("div", "daf");
    if (drawnDaf && drawnDaf.target.parentNode === scroller) scroller.replaceChild(target, drawnDaf.target);
    else scroller.appendChild(target);
    drawnDaf = { target: target, scroller: scroller, data: data, columns: columns, width: width };
    // With no commentary to wrap around it the renderer has no page to make (it reports an error), so
    // the Gemara stands alone.
    if (!columns.rashi && !columns.tosafot) {
      target.appendChild(hebrewSpan("p", "daf-plain", data.plainSegments.join(" ")));
      syncDafHint();
      return;
    }
    var renderer = window.dafRenderer(target, {
      contentWidth: width + "px",
      fontFamily: { inner: "Rashi", outer: "Rashi", main: "Vilna" },
      fontSize: { main: tenth(15 * scale) + "px", side: tenth(10.5 * scale) + "px" },
      lineHeight: { main: tenth(17 * scale) + "px", side: tenth(14 * scale) + "px" },
    });
    renderer.render(columnHtml([document.createTextNode(data.plainSegments.join(" "))]), columns.rashi, columns.tosafot, data.amud);
    syncDafHint();
  }

  var dafResizeTimer = null;

  // Turning the phone changes the width the page is drawn at; the renderer does not redo that itself.
  function redrawDafAfterResize() {
    clearTimeout(dafResizeTimer);
    dafResizeTimer = setTimeout(function () {
      if (!drawnDaf || !drawnDaf.scroller.isConnected) return;
      if (dafWidth(drawnDaf.scroller) !== drawnDaf.width) drawDaf(drawnDaf.scroller, drawnDaf.data, drawnDaf.columns);
    }, 150);
  }

  function renderPrintLayout(data, request) {
    var chosen = chosenCommentaries().filter(function (commentary) {
      return PRINTED_COLUMNS.indexOf(commentary.id) !== -1;
    });
    var wrapper = el("div", "daf-wrapper");
    var scroller = el("div", "daf-scroll");
    var hint = el("p", "daf-hint", t(locale, "reader.rotateHint"));
    hint.hidden = true; // shown by syncDafHint once the page is drawn
    wrapper.appendChild(hint);
    wrapper.appendChild(scroller);
    var columns = { rashi: "", tosafot: "" };
    var notes = el("div", "daf-notes");
    wrapper.appendChild(notes);
    // The layout measures text, so it waits for the fonts. If they fail to load, the page is
    // still drawn, in the fallback fonts, rather than left blank.
    var fontsReady = Promise.all([document.fonts.load("1em Vilna"), document.fonts.load("1em Rashi")]).catch(function (err) {
      console.warn("daf fonts did not load", err);
    });
    function draw() {
      fontsReady.then(function () {
        if (request !== readerRequest) return;
        try {
          drawDaf(scroller, data, columns);
        } catch (err) {
          notes.appendChild(el("p", "attribution", t(locale, "reader.error")));
          throw err;
        }
      });
    }
    function columnLoaded(commentary, loaded) {
      var comments = loaded ? loaded.comments : [];
      columns[commentary.id] = loaded && comments.length ? columnHtml(printColumnNodes(commentary, loaded)) : "";
      // A column that has nothing to show says so under the page, not in the typeset text.
      if (!loaded) notes.appendChild(el("p", "attribution", commentaryText("commentary.error", commentary.id)));
      else if (!comments.length) notes.appendChild(el("p", "attribution", commentaryText("commentary.none", commentary.id)));
      else if (loaded.license) notes.appendChild(el("p", "attribution", commentaryText("commentary.credit", commentary.id, { license: loaded.license })));
      draw();
    }
    draw(); // the Gemara at once; each commentary is drawn in as it arrives
    chosen.forEach(function (commentary) {
      loadReaderCommentary(
        commentary.id,
        data,
        request,
        function (loaded) { columnLoaded(commentary, loaded); },
        function () { columnLoaded(commentary, null); }
      );
    });
    return wrapper;
  }

  // The Vilna page as the Romm press printed it (1880-86), a public-domain scan that Sefaria serves
  // (the file is named after the tractate's English name, as in /api/manuscripts). The address is built
  // only from a name of letters and spaces, a number and a side, on a fixed host. Niddah has no scan,
  // and a page can lack one: the image then gives way to a message.
  var SCAN_BASE = "https://manuscripts.sefaria.org/vilna-romm/";

  // Kinnim and Middot are not in that scan. The Bomberg print has them, in one volume whose images are
  // numbered on from its first page.
  var BOMBERG_SCAN_BASE = "https://manuscripts.sefaria.org/bomberg/masekhet_04_";
  var BOMBERG_TRACTATES = ["Kinnim", "Middot"];

  function scanUrl(data) {
    var name = data.tractate.en;
    if (name === "Niddah" || name === "Shekalim") return null;
    if (BOMBERG_TRACTATES.indexOf(name) !== -1) {
      return BOMBERG_SCAN_BASE + String(data.daf * 2 + (data.amud === "b" ? 3 : 2)).padStart(4, "0") + ".jpg";
    }
    if (!/^[A-Za-z ]+$/.test(name) || !/^[ab]$/.test(data.amud) || !Number.isInteger(data.daf)) return null;
    return SCAN_BASE + name.replace(/ /g, "_") + "_" + data.daf + data.amud + ".jpg";
  }

  // In place of a scan that is missing: the PDF of the page, where there is one.
  function scanMissing(data) {
    var note = el("p", "attribution", t(locale, "reader.scanMissing"));
    var pdf = printedPdfUrl(data);
    if (!pdf) return note;
    var link = el("a", "", t(locale, "reader.scanMissingPdf"));
    link.href = pdf;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    note.appendChild(document.createTextNode(" "));
    note.appendChild(link);
    return note;
  }

  function renderScan(data) {
    var wrapper = el("div", "reader-scan");
    var url = scanUrl(data);
    if (!url) {
      wrapper.appendChild(scanMissing(data));
      return wrapper;
    }
    var image = document.createElement("img");
    image.alt = t(locale, "reader.scanAlt", { citation: data.citation });
    image.loading = "lazy";
    image.addEventListener("error", function () {
      wrapper.textContent = "";
      wrapper.appendChild(scanMissing(data));
    });
    image.src = url;
    var link = el("a", "reader-scan-link");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(image);
    wrapper.appendChild(link);
    wrapper.appendChild(el("p", "attribution", t(locale, BOMBERG_TRACTATES.indexOf(data.tractate.en) === -1 ? "reader.scanCredit" : "reader.scanCreditBomberg")));
    return wrapper;
  }

  // Where the page sits in its tractate and how much there is to read, as a quiet line under the title.
  // The pages and chapters of the tractate come from /api/tractates; without them only the size shows.
  function positionNote(data) {
    var info = readerTractateInfo(data.tractate.he);
    var parts = [];
    var words;
    var learnedTotal = 0;
    if (isMishnahData(data)) {
      words = countWords(data.mishnayot.map(function (mishnah) { return mishnah.text; }).join(" "));
      if (info && info.chapters) {
        learnedTotal = info.chapters;
        parts.push(t(locale, "reader.position.chapter", { n: data.chapter, total: info.chapters }));
      }
      parts.push(t(locale, data.book && data.book.id === "yerushalmi" ? "reader.position.halakhot" : "reader.position.mishnayot", { n: data.mishnayot.length }));
    } else {
      words = countWords(Array.isArray(data.plainSegments) ? data.plainSegments.join(" ") : "");
      if (info && info.pageRange) {
        var first = pageNumber(info.pageRange.first);
        var total = pageNumber(info.pageRange.last) - first + 1;
        var firstDaf = info.pageRange.first.daf;
        learnedTotal = info.pageRange.last.daf - firstDaf + 1;
        var n = pageNumber(data) - first + 1;
        if (n >= 1 && n <= total) {
          parts.push(t(locale, "reader.position.page", { n: data.daf, total: info.pageRange.last.daf }));
          parts.push(t(locale, "reader.position.percent", { n: Math.round((n / total) * 100) }));
        }
      }
    }
    if (words) {
      parts.push(t(locale, "reader.position.words", { n: words }));
    }
    var learned = learnedIn(data.tractate.he);
    if (learned && learnedTotal) parts.push(t(locale, "reader.position.learned", { n: learned, total: learnedTotal }));
    var streak = learningStreak(learnedDays(), new Date());
    if (streak >= 2) parts.push(t(locale, "reader.position.streak", { n: streak }));
    if (!parts.length) return null;
    var note = el("p", "reader-position", parts.join(" · "));
    return note;
  }

  // The local dates (YYYY-MM-DD) on which a page or a calendar day was marked as learned.
  function learnedDays() {
    var days = new Set();
    [readDone(), readCalendarDone()].forEach(function (marks) {
      Object.keys(marks).forEach(function (key) {
        var when = new Date(marks[key]);
        if (!isNaN(when.getTime())) days.add(localDateKey(when));
      });
    });
    return days;
  }

  function localDateKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  // Consecutive days with something learned, ending today (or yesterday, while today is still open).
  function learningStreak(days, today) {
    var cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!days.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    var streak = 0;
    while (days.has(localDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  // A thin bar at the top of the screen showing how far down the open page the visitor is. It follows
  // the "show numbers" setting.
  // The book and chapter stay in view at the top once the title has scrolled away; a tap goes back up.
  var citeBar = el("button", "reader-cite-bar");
  citeBar.type = "button";
  citeBar.hidden = true;
  document.body.appendChild(citeBar);
  var citeFrame = 0;

  function updateCiteBar() {
    citeFrame = 0;
    var title = document.getElementById("reader-citation");
    var shown = !!title && title.offsetParent !== null && title.textContent !== "" && title.getBoundingClientRect().bottom < 0;
    citeBar.hidden = !shown;
    if (shown) {
      citeBar.textContent = title.textContent;
      citeBar.lang = title.lang;
      citeBar.dir = title.dir;
    }
    if (shown) document.documentElement.style.setProperty("--cite-h", citeBar.offsetHeight + "px");
    else document.documentElement.style.removeProperty("--cite-h");
  }

  citeBar.addEventListener("click", function () {
    document.getElementById("reader-citation").scrollIntoView({ block: "start", behavior: "smooth" });
  });
  ["scroll", "resize"].forEach(function (name) {
    window.addEventListener(name, function () {
      if (!citeFrame) citeFrame = window.requestAnimationFrame(updateCiteBar);
    }, { passive: true });
  });

  var readerProgressEl = el("div", "reader-progress");
  readerProgressEl.hidden = true;
  document.body.appendChild(readerProgressEl);
  var readerProgressFrame = 0;

  function updateReaderProgress() {
    readerProgressFrame = 0;
    var rect = readerPageEl.getBoundingClientRect();
    var active = !readerEl.hidden && showNumbers() && !!readerData && rect.height > window.innerHeight;
    readerProgressEl.hidden = !active;
    if (!active) return;
    // How much of the page has come into view so far: its bottom edge on screen counts as read.
    var fraction = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / rect.height));
    readerProgressEl.style.setProperty("--p", fraction.toFixed(3));
    citeBar.style.setProperty("--p", fraction.toFixed(3));
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!readerProgressFrame) readerProgressFrame = window.requestAnimationFrame(updateReaderProgress);
    },
    { passive: true }
  );

  // How many dafim (or chapters) of a tractate have something marked as learned; the keys are
  // "tractate|daf+amud" or "tractate|chapter", so the amud is dropped to count a daf once.
  function learnedIn(tractateHe) {
    var done = readDone();
    var units = Object.keys(done)
      .filter(function (key) { return done[key] && key.indexOf(tractateHe + "|") === 0; })
      .map(function (key) { return key.slice(tractateHe.length + 1).replace(/[ab]$/, ""); });
    return new Set(units).size;
  }

  function appendPositionNote(data) {
    var note = positionNote(data);
    if (note) readerPageEl.appendChild(note);
    updateReaderProgress();
  }

  function countWords(text) {
    return text.split(/\s+/).filter(Boolean).length;
  }

  function renderReaderPage(data) {
    if (isMishnahData(data)) return renderMishnahPage(data);
    setPageMeta(dafPageMeta(data));
    readerPageEl.textContent = "";
    syncPrintedPageTab(data);
    readerCitationEl.textContent = savedTitle({ title: data.citation, data: data });
    appendPositionNote(data);
    if (readerShowingSaved) readerPageEl.appendChild(el("p", "attribution", t(locale, "reader.savedCopy")));
    var session = readerDafRange;
    if (session && session.tractate === data.tractate.he && data.daf >= session.from && data.daf <= session.to) {
      readerPageEl.appendChild(el("p", "reader-range-note", t(locale, "reader.dafRange", {
        tractate: locale === "he" ? data.tractate.he : data.tractate.en,
        from: dafLabel(session.from),
        to: dafLabel(session.to),
      })));
    }
    // A server that predates plainSegments gets the vocalized view, not a blank page.
    if (effectiveReaderView() === "page" && data.segments.length && Array.isArray(data.plainSegments)) {
      readerPageEl.appendChild(renderPrintLayout(data, readerRequest));
    } else if (effectiveReaderView() === "steinsaltz" && data.segments.length) {
      readerPageEl.appendChild(renderSteinsaltz(data, readerRequest));
    } else if (effectiveReaderView() === "scan") {
      readerPageEl.appendChild(renderScan(data));
    } else if (!data.segments.length) {
      readerPageEl.appendChild(renderSideWithoutGemara(data));
    } else {
      readerPageEl.appendChild(renderParagraphs(data, readerRequest));
    }
    drawPassageTitles();
    appendCreditAndSefaria(data);
    bookmarks.refresh();
    syncReaderNav(data);
  }

  // Apps and sites that go further with the same text, shown folded under the page. External
  // addresses, fixed here: nothing in a link or a response chooses where these go.
  var STUDY_LINKS = {
    mishnah: [
      ["sefariaApp", "https://www.sefaria.org/app"],
      ["hebrewBooks", "https://hebrewbooks.org"],
      ["kehati", "https://play.google.com/store/apps/details?id=com.nocker.kehati"],
      ["steinsaltzStudy", "https://play.google.com/store/apps/details?id=app.steinsaltz.study"],
    ],
    bavli: [
      ["sefariaApp", "https://www.sefaria.org/app"],
      ["hebrewBooks", "https://hebrewbooks.org"],
      ["dafYomiApp", "https://play.google.com/store/apps/details?id=com.mogy.dafyomi"],
      ["dafYomiSite", "https://daf-yomi.com/dafYomi.aspx"],
    ],
  };

  function appendStudyLinks(kind) {
    var links = STUDY_LINKS[kind];
    var fold = el("details", "study-links");
    fold.appendChild(el("summary", null, t(locale, "reader.moreStudy")));
    var list = el("ul", "settings-apps");
    links.forEach(function (link) {
      var item = el("li");
      var anchor = el("a");
      anchor.href = link[1];
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.appendChild(el("span", "settings-app-name", t(locale, "studyLink." + link[0])));
      item.appendChild(anchor);
      list.appendChild(item);
    });
    fold.appendChild(list);
    readerPageEl.appendChild(fold);
  }

  function appendCreditAndSefaria(data) {
    if (data.license) {
      (readerPageEl.querySelector(".credit-fold") || readerPageEl).appendChild(el("p", "attribution", t(locale, "reader.credit", { license: data.license })));
    }
    if (/^https:\/\//.test(data.sefariaUrl || "")) {
      var link = el("a", "copy", t(locale, "openInSefaria"));
      link.href = httpsUrl(data.sefariaUrl);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      readerPageEl.appendChild(link);
    }
    appendStudyLinks(isMishnahData(data) ? "mishnah" : "bavli");
  }

  // A day's mishnayot are shown alone, with a button for the whole chapter; the others are hidden,
  // not removed, so their commentaries still load and the whole chapter is one tap away.
  function markMishnahRange(data, text) {
    readerPageEl.classList.remove("show-whole-chapter");
    var range = readerRange;
    if (!range || range.tractate !== data.tractate.he) return;
    var from = range.from.chapter * 1000 + range.from.mishnah;
    var to = range.to.chapter * 1000 + range.to.mishnah;
    var inside = 0;
    text.querySelectorAll("[data-mishnah]").forEach(function (row) {
      var here = data.chapter * 1000 + Number(row.dataset.mishnah);
      var within = here >= from && here <= to;
      row.classList.add(within ? "reader-range-target" : "reader-range-outside");
      if (within && row.classList.contains("reader-segment")) inside += 1;
    });
    if (!inside) return;
    var note = el("p", "reader-range-note");
    var toggle = el("button", "copy");
    toggle.type = "button";
    note.appendChild(document.createTextNode(""));
    note.appendChild(toggle);
    function sync() {
      readerPageEl.classList.toggle("show-whole-chapter", !!range.showAll);
      var suffix = data.book && data.book.id === "yerushalmi" ? "Halakhot" : "";
      var day = readerDayPhrase();
      var vars = { day: day };
      var buttonVars = { day: readerDayPhrase(true) };
      note.firstChild.textContent = t(locale, (range.showAll ? "reader.rangeMarked" : "reader.rangeOnly") + suffix + (day ? "Day" : ""), vars) + " ";
      toggle.textContent = t(locale, range.showAll ? "reader.rangeOnlyButton" + (day ? suffix + "Day" : "") : "reader.rangeWholeButton", buttonVars);
    }
    toggle.addEventListener("click", function () {
      range.showAll = !range.showAll;
      sync();
    });
    sync();
    readerPageEl.insertBefore(note, text);
  }

  // One chapter of the Mishnah: its mishnayot, numbered, in the page's usual layout.
  function renderMishnahPage(data) {
    setPageMeta(mishnahPageMeta(data));
    readerPageEl.textContent = "";
    syncPrintedPageTab(null);
    readerCitationEl.textContent = savedTitle({ title: data.citation, data: data });
    appendPositionNote(data);
    if (readerShowingSaved) readerPageEl.appendChild(el("p", "attribution", t(locale, "reader.savedCopy")));
    var text = el("div", "reader-text");
    var notes = {}; // mishna number -> where its commentaries' notes go
    data.mishnayot.forEach(function (mishnah) {
      var paragraph = hebrewSpan("p", "reader-segment", null);
      paragraph.dataset.mishnah = String(mishnah.section);
      paragraph.appendChild(el("b", "mishnah-number", (locale === "he" ? mishnah.sectionHe : mishnah.section) + " "));
      paragraph.appendChild(document.createTextNode(mishnah.text));
      if (mishnah.text.indexOf("\n") !== -1) paragraph.classList.add("reader-multiline");
      text.appendChild(paragraph);
      notes[mishnah.section] = el("div", "reader-notes");
      notes[mishnah.section].dataset.mishnah = String(mishnah.section);
      text.appendChild(notes[mishnah.section]);
    });
    var credits = creditsFold("credit-fold reader-credits");
    text.appendChild(credits);
    readerPageEl.appendChild(text);
    markMishnahRange(data, text);
    drawPassageTitles();
    syncLearnedMishnayot();
    showMishnahCommentaries(data, notes, credits);
    appendCreditAndSefaria(data);
    bookmarks.refresh();
    syncReaderNav(data);
  }

  // The ticked commentaries, fetched one by one: a note under each mishna it has something on,
  // and a line below for its license (or for what went wrong).
  function showMishnahCommentaries(data, notes, credits) {
    chosenCommentaries().forEach(function (commentary, order) {
      var name = commentaryName(commentary);
      var credit = el("p", "attribution", t(locale, "reader.mishnahCommentaryLoading", { name: name }));
      credits.appendChild(credit);
      loadReaderCommentary(
        commentary.id,
        data,
        readerRequest,
        function (loaded) {
          loaded.mishnayot.forEach(function (mishnah) {
            if (!notes[mishnah.section]) return;
            var comments = mishnah.comments.map(function (comment) { return { text: comment }; });
            insertNote(notes[mishnah.section], noteDetails(name, commentary, comments, order), order);
          });
          credit.textContent = mishnahCommentaryCredit(commentary, loaded.mishnayot.length, loaded.license);
          credit.hidden = !credit.textContent;
        },
        function () { credit.textContent = t(locale, "reader.mishnahCommentaryError", { name: name }); }
      );
    });
  }

  var guideLoading = false; // the page is loaded only for the guide to show
  // The page drawn from the device at start (openLastRead), kept on screen until its live version arrives.
  var deviceCopyKey = null;

  function readerApiPath(position) {
    var place = isMishnahPosition(position)
      ? { book: chapterBookOf(position.tractate), tractate: position.tractate, chapter: String(position.chapter) }
      : { book: READER_BOOK, tractate: position.tractate, daf: String(position.daf), amud: position.amud };
    return (isMishnahPosition(position) ? "/api/mishnah?" : "/api/daf?") + new URLSearchParams(place);
  }

  function showReaderPage(position, pushHash, stayPut) {
    var request = ++readerRequest;
    var hit = readerHit;
    readerHit = null;
    var keepCopy = deviceCopyKey === positionKey(position);
    deviceCopyKey = null;
    var onScreen = keepCopy ? readerData : null; // the device copy drawn at the start, if any
    readerShowingSaved = false;
    readerPosition = position;
    readerRange = mishnahRangeOf(position);
    updateDafRange(position);
    readerData = onScreen; // while the copy is on screen, its buttons and swipes work
    if (readerToolsEl) syncSaveButton();
    syncReaderPickers();
    syncReaderNav(onScreen);
    syncPrintedPageTab(null);
    if (pushHash && location.pathname !== readerPath(position)) {
      history.pushState(null, "", readerPath(position));
    }

    if (!keepCopy) showReaderSkeleton();
    var disarm = armWaking();
    // A page read lately need not wait out a weak connection: after a short wait its copy is shown.
    var late = keepCopy ? null : setTimeout(function () {
      keptCopy(positionKey(position)).then(function (kept) {
        if (!kept || request !== readerRequest || readerData) return;
        openSaved(kept, true, stayPut);
        disarm();
      });
    }, KEPT_COPY_WAIT_MS);

    apiFetch(readerApiPath(position))
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) {
            var failure = new Error("daf " + response.status);
            failure.userMessage = body.code && t(locale, "error.code." + body.code);
            throw failure;
          }
          return body;
        }, function () {
          throw new Error("daf " + response.status); // an error body that is not JSON
        });
      })
      .then(function (data) {
        if (request !== readerRequest) return;
        readerData = data;
        if (!guideLoading) saveReaderPosition(position);
        renderReaderPage(data);
        if (readerEl.classList.contains("reader-loading")) fillReaderPickers();
        if (!guideLoading) rememberRecent(data);
        guideLoading = false;
        syncSaveButton();
        if (pendingFind) applyPendingFind();
        var row = markReaderHit(hit, data);
        if (row) row.scrollIntoView({ block: "center" });
        else if (!stayPut) readerEl.scrollIntoView({ block: "start" });
      })
      .catch(function (error) {
        if (request !== readerRequest || keepCopy) return; // the device copy stays if the server cannot answer
        return keptCopy(positionKey(position)).then(function (kept) {
          if (request !== readerRequest) return;
          if (kept && !error.userMessage) {
            openSaved(kept, true, stayPut);
            return;
          }
          readerPageEl.textContent = "";
          readerPageEl.appendChild(readerErrorNotice(error));
          readerPageEl.appendChild(firstPageButton(position));
        });
      })
      .then(function () {
        clearTimeout(late);
        if (request === readerRequest) readerPageEl.setAttribute("aria-busy", "false");
        disarm();
      });
  }

  // The way out of a page that does not exist: the first page of its tractate, or of the Talmud.
  function firstPageButton(position) {
    var info = readerTractateInfo(position.tractate) || readerMishnahInfo(position.tractate);
    var target = !info ? { tractate: "ברכות", daf: 2, amud: "a" }
      : info.pageRange ? { tractate: position.tractate, daf: info.pageRange.first.daf, amud: info.pageRange.first.amud }
      : { tractate: position.tractate, chapter: 1 };
    var button = el("button", "copy", t(locale, "reader.toFirstPage"));
    button.type = "button";
    button.addEventListener("click", function () { showReaderPage(target, true); });
    return button;
  }

  function showReaderSkeleton() {
    // The tab is not named after the page being left while the next one loads.
    setPageMeta(null);
    readerCitationEl.textContent = "";
    readerPageEl.setAttribute("aria-busy", "true");
    readerPageEl.textContent = "";
    var skeleton = el("div", "skeleton");
    for (var i = 0; i < 4; i++) skeleton.appendChild(el("div", "line"));
    readerPageEl.appendChild(skeleton);
  }

  // Before the tractate list arrives (a sleeping server) the pickers have nothing to
  // offer: say so, rather than showing empty boxes above an empty card.
  function showReaderLoading() {
    [readerTractateSelect, readerDafSelect].forEach(function (select) {
      select.textContent = "";
      var option = document.createElement("option");
      option.textContent = t(locale, "commentary.loading");
      select.appendChild(option);
      select.disabled = true;
    });
    readerEl.classList.add("reader-loading");
    readerAmudGroup.querySelectorAll("button").forEach(function (button) { button.disabled = true; });
    syncReaderNav(null);
    if (!readerShowingSaved) showReaderSkeleton(); // a copy kept on the device stays on screen
  }

  // The lists the reader's pickers and buttons are built from are kept on the device: a saved page is
  // of little use if there is no way to turn to the next one. The kept list is used at once, and the
  // server's answer replaces it for the next visit.
  function fetchList(path) {
    var key = "shas-radar:list:" + path;
    var kept = null;
    try { kept = JSON.parse(localStorage.getItem(key)); } catch (e) { /* no storage: ask the server */ }
    var fresh = apiFetch(path).then(function (response) {
      if (!response.ok) throw new Error(path + " " + response.status);
      return response.json();
    }).then(function (data) {
      try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* full: ask again next time */ }
      return data;
    });
    if (!kept) return fresh;
    fresh.catch(function () { /* the kept list serves */ });
    return Promise.resolve(kept);
  }

  function fetchTractates(book) {
    return fetchList("/api/tractates?book=" + encodeURIComponent(book));
  }

  // The Bavli's tractates with the ones only the print has, each after the tractate it follows there:
  // Shekalim (Yerushalmi), and Kinnim and Middot (Mishnah alone). The search has them in their own books.
  function withPrintedDafim(list) {
    var printed = list.printedDafim || [];
    return {
      tractates: [].concat.apply([], list.tractates.map(function (tractate) {
        return [tractate].concat(printed.filter(function (item) { return item.after === tractate.en; }));
      })),
    };
  }

  // GET /api/books, asked once: the search's book picker and the reader both need it.
  var booksRequest = null;
  function loadBooks() {
    if (!booksRequest) {
      booksRequest = fetchList("/api/books");
      booksRequest.catch(function () { booksRequest = null; }); // a failed answer is asked again next time
    }
    return booksRequest;
  }

  // The chapter books the server serves; without its book list, every one is tried.
  function servedChapterBooks() {
    return loadBooks().then(function (data) {
      var served = data.books.map(function (book) { return book.id; });
      return CHAPTER_BOOKS.filter(function (book) { return served.indexOf(book.id) !== -1; });
    }, function () { return CHAPTER_BOOKS; });
  }

  var readerListsRequest = null;
  function ensureReaderTractates() {
    if (!readerListsRequest) {
      readerListsRequest = fetchReaderTractates();
      readerListsRequest.catch(function () { readerListsRequest = null; }); // tried again next time
    }
    return readerListsRequest;
  }

  function fetchReaderTractates() {
    var disarm = armWaking();
    // The chapter books are optional: a server without one just has no group for it.
    var chapterLists = servedChapterBooks().then(function (books) {
      return Promise.all(books.map(function (book) {
        return fetchTractates(book.id).then(function (list) {
          return list.tractates.map(function (tractate) { return Object.assign({ book: book.id }, tractate); });
        }).catch(function () { return []; });
      }));
    });
    return fetchTractates(READER_BOOK)
      .then(function (data) {
        readerTractates = withPrintedDafim(data);
        fillReaderPickers();
        return chapterLists;
      })
      .then(function (lists) {
        var tractates = [].concat.apply([], lists);
        readerMishnah = tractates.length ? { tractates: tractates } : null;
        disarm();
      }, function (error) {
        disarm();
        throw error;
      });
  }

  // The pickers of the page on screen, once the list of its own book is here.
  function fillReaderPickers() {
    if (!readerData || !readerTractates) return;
    if (isMishnahPosition(readerPosition) && !readerMishnahInfo(readerPosition.tractate)) return;
    populateReaderTractates();
  }

  // `position` is where to open; without one, where the visitor left off, or
  // the first page of the first tractate.
  function openReader(position, pushHash, replaceCopy, stayPut) {
    showView("read");
    syncReaderTools();
    if (!readerTractates) showReaderLoading();
    var wanted = position || readerPosition || loadReaderPosition();
    var saved = wanted && offlineStore && (replaceCopy || !readerShowingSaved)
      ? offlineStore.answer(readerApiPath(wanted))
      : Promise.resolve(null);
    saved.then(function (hit) {
      if (!hit) {
        openReaderFromLists(position, pushHash, replaceCopy, stayPut);
        return;
      }
      // A page saved on this device does not wait for the lists of tractates: they only fill the pickers.
      readerPosition = wanted;
      readerShowingSaved = false;
      syncReaderCommentaries();
      showReaderPage(wanted, pushHash, stayPut);
      ensureReaderTractates().then(fillReaderPickers, clearReaderPickers);
    });
  }

  // Nothing to pick from: drop the "Loading…" labels.
  function clearReaderPickers() {
    readerEl.classList.remove("reader-loading");
    [readerTractateSelect, readerDafSelect].forEach(function (select) { select.textContent = ""; });
  }

  function openReaderFromLists(position, pushHash, replaceCopy, stayPut) {
    ensureReaderTractates()
      .then(function () {
        var first = readerTractates.tractates[0];
        var start = position || readerPosition || loadReaderPosition();
        if (!start || (isMishnahPosition(start) && !readerMishnahInfo(start.tractate))) {
          start = { tractate: first.he, daf: first.pageRange.first.daf, amud: first.pageRange.first.amud };
        }
        readerPosition = start;
        syncReaderCommentaries();
        syncReaderTools();
        populateReaderTractates();
        // A saved page opened while the server was waking stays: do not replace it now.
        // The device copy drawn at the start (openLastRead) is replaced by the live one.
        if (readerShowingSaved && !replaceCopy) return;
        readerShowingSaved = false;
        showReaderPage(start, pushHash, stayPut);
      })
      .catch(function (error) {
        // Opening the tab again retries. Without the server the saved pages are still there to open.
        syncReaderTools();
        clearReaderPickers();
        if (readerShowingSaved) { // the device copy stays if the server cannot answer
          syncReaderNav(readerData);
          return;
        }
        readerPageEl.textContent = "";
        readerPageEl.appendChild(readerErrorNotice(error));
      });
  }

  // Open `wanted` (a page linked to), or where the visitor left off. The copy of that page kept on the
  // device is drawn at once, so the first screen does not wait on a server that may be waking.
  function openLastRead(wanted, pushHash) {
    var position = wanted || loadReaderPosition();
    var key = position && positionKey(position);
    savedAll()
      .then(function (items) { return items.find(function (item) { return item.id === key; }); })
      .catch(function () { return null; }) // no device copy: the page is fetched as usual
      .then(function (kept) {
        if (kept) {
          showView("read");
          readerRange = mishnahRangeOf(wanted); // a day's mishnayot are marked in the copy as in the live page
          if (wanted) updateDafRange(wanted);
          openSaved(kept, true, !pushHash); // the page loading is not a jump to the reader
          deviceCopyKey = key;
          // The address is set now, not once the server answers, so back and reload work without it.
          if (pushHash && wanted && location.pathname !== readerPath(wanted)) history.pushState(null, "", readerPath(wanted));
        }
        openReader(wanted || null, !!pushHash, true, !pushHash);
      });
  }

  function goToReaderPage(page) {
    showReaderPage(
      isMishnahPosition(readerPosition)
        ? { tractate: readerPosition.tractate, chapter: page.chapter }
        : { tractate: readerPosition.tractate, daf: page.daf, amud: page.amud },
      true
    );
  }

  viewTabs.addEventListener("click", function (event) {
    var tab = event.target.closest(".view-tab");
    if (!tab) return;
    if (tab.dataset.view === "read") {
      guideLoading = false;
      bookmarks.arrive();
      if (!openBookmarkFromAfar()) openReader(null, true, false, true);
    } else if (tab.dataset.view === "dafyomi") {
      openDafyomi(true);
    } else if (!readerEl.hidden || !dafyomiEl.hidden) {
      showView("search");
      history.pushState(null, "", "/");
    }
  });

  // Picking a book opens its first tractate; the tractate list then shows only that book.
  readerBookSelect.addEventListener("change", function () {
    var book = readerBookSelect.value;
    var kept = bookmarks.latest(function (id) {
      return book === READER_BOOK ? !!readerTractateInfo(id) : (readerMishnahInfo(id) || {}).book === book;
    });
    if (kept) {
      openBookmark(kept);
      return;
    }
    if (book === READER_BOOK) {
      var first = readerTractates.tractates[0];
      showReaderPage({ tractate: first.he, daf: first.pageRange.first.daf, amud: first.pageRange.first.amud }, true);
      return;
    }
    var tractate = readerMishnah.tractates.filter(function (item) { return item.book === book; })[0];
    showReaderPage({ tractate: tractate.he, chapter: 1 }, true);
  });

  readerTractateSelect.addEventListener("change", function () {
    var value = readerTractateSelect.value;
    var kept = bookmarks.latest(function (id) { return id === value.replace("m:", ""); });
    if (kept) {
      openBookmark(kept);
      return;
    }
    if (value.indexOf("m:") === 0) {
      showReaderPage({ tractate: value.slice(2), chapter: 1 }, true);
      return;
    }
    var first = readerTractateInfo(value).pageRange.first;
    showReaderPage({ tractate: value, daf: first.daf, amud: first.amud }, true);
  });

  readerDafSelect.addEventListener("change", function () {
    if (isMishnahPosition(readerPosition)) {
      showReaderPage({ tractate: readerPosition.tractate, chapter: Number(readerDafSelect.value) }, true);
      return;
    }
    var info = readerTractateInfo(readerPosition.tractate);
    var daf = Number(readerDafSelect.value);
    // Keep the side if the new daf has it; a tractate's first or last daf may have only one.
    var amud = pageInRange(info, daf, readerPosition.amud) ? readerPosition.amud : (readerPosition.amud === "a" ? "b" : "a");
    showReaderPage({ tractate: readerPosition.tractate, daf: daf, amud: amud }, true);
  });

  readerAmudGroup.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button || button.disabled) return;
    showReaderPage({ tractate: readerPosition.tractate, daf: readerPosition.daf, amud: button.dataset.amud }, true);
  });

  // Left and right arrows turn the page toward the button they point at: with a right-to-left layout
  // "next" is the one on the left. A swipe goes the other way, as pages turn in a book. Not while typing, choosing, with a dialog
  // open, or when text is being selected.
  function turnReaderPage(forward) {
    if (!readerData || readerEl.hidden) return;
    var target = forward ? readerData.next : readerData.previous;
    if (target) goToReaderPage(target);
  }

  function pageLayoutShown() {
    return !!readerData && !isMishnahData(readerData) && !!readerPageEl.querySelector(".daf-scroll");
  }

  function readerPagesLeftToRight() {
    return document.documentElement.dir !== "rtl";
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    if (document.querySelector("dialog[open]")) return;
    if (event.target.closest && event.target.closest("input, select, textarea, [contenteditable]")) return;
    // Arrow left is "next" when the layout runs right to left, "previous" when it runs left to right.
    turnReaderPage((event.key === "ArrowLeft") === !readerPagesLeftToRight());
  });

  var readerSwipe = null;
  readerEl.addEventListener("touchstart", function (event) {
    var touch = event.touches[0];
    var single = event.touches.length === 1;
    // Not over the page layout: there a sideways drag scrolls the page.
    var plain = !pageLayoutShown() &&
      !event.target.closest("select, input, textarea, button, summary, a, details[open] .reader-saved-panel");
    readerSwipe = single && touch && plain ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null;
  }, { passive: true });
  readerEl.addEventListener("touchend", function (event) {
    var start = readerSwipe;
    readerSwipe = null;
    var touch = event.changedTouches[0];
    if (!start || !touch) return;
    var dx = touch.clientX - start.x;
    var dy = touch.clientY - start.y;
    var quick = Date.now() - start.at < 600;
    var mostlySideways = Math.abs(dx) >= 70 && Math.abs(dx) >= Math.abs(dy) * 1.8;
    if (!quick || !mostlySideways) return;
    if (window.getSelection && String(window.getSelection())) return; // selecting text, not turning
    // A swipe turns the page as a book does: with a right-to-left layout, dragging to the right goes on.
    turnReaderPage((dx < 0) === readerPagesLeftToRight());
  }, { passive: true });

  readerEl.addEventListener("click", function (event) {
    if (!readerData) return;
    if (event.target.closest(".reader-prev") && readerData.previous) goToReaderPage(readerData.previous);
    if (event.target.closest(".reader-next") && readerData.next) goToReaderPage(readerData.next);
  });

  window.addEventListener("resize", syncDafHint);
  window.addEventListener("resize", redrawDafAfterResize);

  readerViewGroup.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button || button.dataset.view === readerView) return;
    showReaderView(button.dataset.view);
  });

  function showReaderView(view) {
    readerView = view;
    saveReaderView(readerView);
    syncReaderViewButtons();
    syncReaderCommentaries();
    if (readerData) renderReaderPage(readerData);
    else syncPrintedPageTab(null);
  }

  syncReaderViewButtons();
  syncPrintedPageTab(null);

  readerSaveBtn.addEventListener("click", toggleSaved);
  readerDoneBtn.addEventListener("click", toggleDone);
  readerDoneBottom.addEventListener("click", toggleDone);
  readerDownloadBtn.addEventListener("click", downloadReaderPage);
  // --- Copy and share the text being read -------------------------------------------------------
  // A tap on a passage offers copy and share for it; the share button also offers the whole page;
  // text the visitor selects gets a bar at the bottom. Every copy ends with where it is from.
  // A paragraph of the Gemara or a mishnah, and in the Steinsaltz view a paragraph of his commentary.
  var READER_UNIT = ".reader-segment, .steinsaltz-text .commentary-comment";
  var READER_BAR_HIDE_MS = 600; // a tap on the bar clears the selection first; the bar outlives it for this long
  var readerSelectionText = "";
  var readerBarTimer = null;

  function readerCitationText() {
    return readerCitationEl.textContent;
  }

  function withSource(text, source) {
    return text + "\n\n— " + source;
  }

  function readerCopyUnits() {
    return Array.prototype.slice.call(readerPageEl.querySelectorAll(".reader-segment"));
  }

  // Where the visitor stopped, a line of the page: remembered, or chosen by its number (static/bookmarks.js).
  // A mishnah is "c<chapter>.<mishnah>"; a passage of Gemara is "<page>.<its number on the page>".
  function bookmarkPlace(unit) {
    if (!readerData) return null;
    var place = isMishnahData(readerData)
      ? "c" + readerData.chapter + "." + unit.dataset.mishnah
      : readerData.daf + readerData.amud + "." + bookmarkLine(unit);
    return { id: readerData.tractate.he, place: place };
  }

  // The number of the Gemara paragraph a line belongs to, so a mark holds across the views. 0 for no line.
  function bookmarkLine(unit) {
    if (unit && unit.classList.contains("commentary-comment")) {
      // Where his paragraphs do not line up with the page's, only their own order is known.
      return Number(unit.dataset.line) || Array.prototype.indexOf.call(unit.parentNode.querySelectorAll(".commentary-comment"), unit) + 1;
    }
    return readerCopyUnits().indexOf(unit) + 1;
  }

  function bookmarkTitle(mark) {
    var info = readerTractateInfo(mark.id) || readerMishnahInfo(mark.id);
    var name = localizedName(mark.id, info && info.en);
    var mishnah = /^c(\d+)\.(\d+)$/.exec(mark.place);
    if (mishnah) {
      return name + " " + (locale === "he"
        ? hebrewNumeral(Number(mishnah[1])) + ", " + hebrewNumeral(Number(mishnah[2]))
        : mishnah[1] + ":" + mishnah[2]);
    }
    var page = mark.place.split(".")[0];
    return name + " " + (locale === "he" ? hebrewNumeral(parseInt(page, 10)) + (page.slice(-1) === "a" ? "." : ":") : page);
  }

  function openBookmark(mark) {
    bookmarks.arrive(true, mark.place);
    var spot = mark.place.split(".")[0];
    openLastRead(spot[0] === "c"
      ? { tractate: mark.id, chapter: Number(spot.slice(1)) }
      : { tractate: mark.id, daf: parseInt(spot, 10), amud: spot.slice(-1) }, true);
  }

  // Opens the page read last on any of the visitor's devices, when it is not the one this device has.
  function openBookmarkFromAfar() {
    var mark = bookmarks.latest();
    var position = loadReaderPosition();
    if (!mark || (position && mark.id + "|" + Bookmarks.pageOf(mark.place) === position.tractate + "|" + (isMishnahPosition(position) ? "c" + position.chapter : position.daf + position.amud))) return false;
    openBookmark(mark);
    return true;
  }

  var BOOKMARKS_KEY = "shas-radar:bookmarks";
  var bookmarks = Bookmarks.create({
    storage: function () { return localStorage; },
    placesKey: "shas-radar:places",
    marksKey: BOOKMARKS_KEY,
    now: Date.now,
    page: readerPageEl,
    unitSelector: READER_UNIT,
    list: document.getElementById("bookmarks"),
    text: function (name, vars) { return t(locale, name, vars); },
    title: bookmarkTitle,
    placeOf: bookmarkPlace,
    open: openBookmark,
    sync: function () { if (drive) drive.changed(); },
    marked: function () { toast(t(locale, "bookmark.saved")); },
    failed: function () { toast(t(locale, "reader.saveFailed")); },
  });
  bookmarks.refresh();

  // The buttons above the text, gathered in one menu (static/reader-menu.js).
  var readerMenu = ReaderMenu.create({
    storage: function () { return localStorage; },
    key: "shas-radar:reader-buttons",
    reader: readerEl,
    menu: document.getElementById("reader-more"),
    panel: document.getElementById("reader-more-panel"),
    arrow: document.getElementById("reader-arrow"),
    setting: document.getElementById("show-reader-buttons"),
    title: document.getElementById("reader-citation"),
    entries: [
      { button: document.getElementById("reader-save"), label: "reader.save" },
      { button: document.getElementById("reader-share"), label: "reader.share" },
      { button: document.getElementById("reader-note-summary"), label: "reader.noteTitle", sign: "✎" },
      { button: document.getElementById("reader-ai-toggle"), label: "reader.aiToggle", sign: "✦" },
      { button: document.getElementById("reader-download"), label: "reader.download" },
      { button: document.getElementById("reader-offline"), label: "offline.readerButton" },
      { button: readerSavedEl.querySelector("summary"), label: "reader.savedList" },
    ],
    text: function (key) { return t(locale, key); },
  });

  function closeReaderCopyRow() {
    Array.prototype.forEach.call(document.querySelectorAll(".copy-row"), function (row) {
      if (row.previousElementSibling) row.previousElementSibling.classList.remove("copy-row-anchor");
      row.remove();
    });
  }

  // The icons of the row of actions, by the label they stand beside: one path each, drawn in a 24x24 box.
  var COPY_ICON = "M9 9h11v11H9zM5 15H4V4h11v1";
  var SHARE_ICON = "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M12 15V3m0 0L8 7m4-4l4 4";
  var PIN_ICON = "M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.8 12 21 12 21z";
  var ACTION_ICONS = {
    "bookmark.set": PIN_ICON + "M12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
    "bookmark.clear": PIN_ICON + "M10 7.5l4 4m0-4l-4 4",
    "reader.copyMishnah": COPY_ICON,
    "reader.copySegment": COPY_ICON,
    "reader.copyPage": COPY_ICON,
    "reader.share": SHARE_ICON,
    "reader.sharePage": SHARE_ICON,
    "reader.shareLinkOption": "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  };

  function actionIcon(key) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ACTION_ICONS[key]);
    svg.appendChild(path);
    return svg;
  }

  function openReaderCopyRow(anchor, entries) {
    closeReaderCopyRow();
    var row = el("div", "copy-row");
    entries.forEach(function (entry) {
      var button = el("button", "copy", t(locale, entry[0]));
      button.type = "button";
      button.prepend(actionIcon(entry[0]));
      button.addEventListener("click", function () {
        closeReaderCopyRow();
        entry[1]();
      });
      row.appendChild(button);
    });
    if (!anchor.classList.contains("reader-head")) anchor.classList.add("copy-row-anchor");
    anchor.after(row);
    // The row can open below the screen's edge, under a long line: bring its buttons into view.
    row.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  readerPageEl.addEventListener("click", function (event) {
    var unit = event.target.closest(READER_UNIT);
    if (!unit || event.target.closest("a, button, summary, details, input, textarea")) return;
    if (String(window.getSelection())) return; // the visitor is selecting text, not tapping
    if (unit.classList.contains("copy-row-anchor")) {
      closeReaderCopyRow();
      return;
    }
    openReaderCopyRow(unit, [
      bookmarks.action(unit),
      [readerData && isMishnahData(readerData) ? "reader.copyMishnah" : "reader.copySegment", function () { copyText(withSource(unit.textContent.trim(), readerCitationEl.textContent)); }],
      ["reader.share", function () { shareText(withSource(unit.textContent.trim(), readerCitationEl.textContent)); }],
    ]);
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".copy-row, .copy-row-anchor, #reader-share")) closeReaderCopyRow();
  });

  var readerSelectionBar = el("div", "reader-selection-bar");
  readerSelectionBar.hidden = true;
  var readerSelectionLabels = [];
  var readerSelectionLabel = el("span", "reader-selection-label");
  readerSelectionBar.appendChild(readerSelectionLabel);
  [["reader.copy", copyText], ["reader.share", shareText]].forEach(function (entry) {
    var button = el("button", "submit");
    readerSelectionLabels.push([button, entry[0]]);
    button.type = "button";
    button.addEventListener("click", function () {
      if (!readerSelectionText) return;
      entry[1](withSource(readerSelectionText, readerCitationText()));
      readerSelectionBar.hidden = true;
    });
    readerSelectionBar.appendChild(button);
  });
  readerSelectionBar.addEventListener("mousedown", function (event) { event.preventDefault(); });
  document.body.appendChild(readerSelectionBar);

  document.addEventListener("selectionchange", function () {
    var selection = window.getSelection();
    var text = selection ? selection.toString().trim() : "";
    var inside = text && selection.anchorNode && readerPageEl.contains(selection.anchorNode);
    clearTimeout(readerBarTimer);
    if (inside) {
      readerSelectionText = text;
      readerSelectionLabel.textContent = t(locale, "reader.selected");
      readerSelectionLabels.forEach(function (entry) { entry[0].textContent = t(locale, entry[1]); });
      readerSelectionBar.hidden = false;
      return;
    }
    readerBarTimer = setTimeout(function () {
      readerSelectionBar.hidden = true;
      readerSelectionText = "";
    }, READER_BAR_HIDE_MS);
  });

  // The share button offers the address, as it always did, and the text of the whole page.
  readerShareBtn.addEventListener("click", function () {
    if (!readerPosition) return;
    var head = readerShareBtn.closest(".reader-head");
    if (head.nextElementSibling && head.nextElementSibling.classList.contains("copy-row")) {
      closeReaderCopyRow();
      return;
    }
    openReaderCopyRow(head, [
      ["reader.shareLinkOption", function () { if (readerPosition) shareLink(pageUrl(sharedReaderPath(readerPosition)), readerCitationEl.textContent); }],
      ["reader.copyPage", function () { copyText(withSource(readerPageText(), readerCitationText())); }],
      ["reader.sharePage", function () { shareText(withSource(readerPageText(), readerCitationText())); }],
    ]);
  });

  function readerPageText() {
    var units = readerCopyUnits();
    if (units.length) return units.map(function (unit) { return unit.textContent.trim(); }).join("\n\n");
    // The print-layout, Steinsaltz and scan views have no tappable units, and their page holds buttons and
    // notes: the page's own text is copied instead.
    if (!readerData) return "";
    var parts = Array.isArray(readerData.segments)
      ? readerData.segments
      : (readerData.mishnayot || []).map(function (mishnah) { return mishnah.text; });
    return parts.join("\n\n");
  }
  document.addEventListener("click", function (event) {
    if (!event.target.closest("#reader-saved")) readerSavedEl.open = false;
  });

  readerCommentariesPanel.addEventListener("change", function (event) {
    var id = event.target.value;
    var choice = activeCommentaryChoice().filter(function (chosen) { return chosen !== id; });
    if (event.target.checked) choice.push(id);
    setActiveCommentaryChoice(choice);
    if (readerData) renderReaderPage(readerData);
  });

  // The dropdown closes when the visitor taps anywhere else, presses Escape, or tabs out of it.
  document.addEventListener("click", function (event) {
    if (!event.target.closest("#reader-commentaries")) readerCommentariesEl.open = false;
  });
  readerCommentariesEl.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    readerCommentariesEl.open = false;
    readerCommentariesEl.querySelector("summary").focus();
  });
  readerCommentariesEl.addEventListener("focusout", function (event) {
    if (event.relatedTarget && !readerCommentariesEl.contains(event.relatedTarget)) {
      readerCommentariesEl.open = false;
    }
  });

  // --- Wiring ------------------------------------------------------------

  clearBtn.addEventListener("click", clearSearch);

  // Keeps the button in step while typing, not just after a search.
  input.addEventListener("input", function () {
    syncClearButton();
    autosizeInput();
  });

  // A <textarea> doesn't submit its form on Enter -- it inserts a newline.
  // Queries here are always single-line, so Enter submits like the old
  // <input> did; Shift+Enter is left alone in case someone pastes/edits
  // multi-line text before searching.
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit ? form.requestSubmit() : runSearch(input.value);
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    input.blur();
    runSearch(input.value);
  });

  document.getElementById("examples").addEventListener("click", function (event) {
    var chip = event.target.closest(".chip");
    if (chip) runSearch(chip.dataset.q);
  });

  // "#q=<words>", with the filters the results came from, so a link shows the same results anywhere.
  function searchHash(query, snapshot) {
    var params = new URLSearchParams();
    if (snapshot.book) params.set("book", snapshot.book);
    if (snapshot.tractate) params.set("tractate", snapshot.tractate);
    params.set("before", String(snapshot.before));
    params.set("after", String(snapshot.after));
    return "#q=" + encodeURIComponent(query) + "&" + params.toString();
  }

  function fromHash() {
    var match = /^#q=([^&]*)/.exec(location.hash);
    if (!match) return "";
    try {
      return decodeURIComponent(match[1]);
    } catch (err) {
      return ""; // a mangled link is treated as no link
    }
  }

  // A tractate named by a link, kept until the list that holds it has arrived.
  var wantedTractate = null;

  // Sets the filters the address names. A link without them (from the other apps) leaves them as they are.
  // The visitor's own remembered book is not changed by opening a link.
  function applyHashFilters() {
    var params = new URLSearchParams(location.hash.slice(1));
    wantedTractate = null;
    if (!params.has("before")) return;
    setBefore(Number(params.get("before")) || 5);
    setAfter(Number(params.get("after")) || 5);
    var book = params.get("book");
    if (book && book !== selectedBook && (!lastBooks || !lastBooks.length || bookById(book))) {
      selectedBook = book;
      bookSelect.value = book;
      populateTractateSelect({ tractates: [] });
      syncTractateAllLabel();
      loadTractates();
    }
    wantedTractate = params.get("tractate") || "";
    selectWantedTractate();
  }

  function selectWantedTractate() {
    if (wantedTractate === null) return;
    tractateSelect.value = wantedTractate;
    if (tractateSelect.value === wantedTractate) wantedTractate = null;
    else tractateSelect.value = "";
  }

  // Results stay up when a filter changes; this says they no longer match it.
  var staleNotice = null;

  function syncStaleNotice() {
    var stale = !!lastSearchData && !!lastSnapshot && !searchShowingSaved &&
      (lastSnapshot.before !== before || lastSnapshot.after !== after ||
        lastSnapshot.tractate !== tractateSelect.value || lastSnapshot.book !== selectedBook);
    if (staleNotice) staleNotice.remove();
    staleNotice = null;
    if (!stale) return;
    staleNotice = el("p", "stale-results", t(locale, "search.stale"));
    staleNotice.setAttribute("role", "status");
    results.prepend(staleNotice);
  }

  tractateSelect.addEventListener("change", function () {
    wantedTractate = null;
    syncStaleNotice();
  });

  // --- Calendar: Daf Yomi and Mishna Yomi --------------------------------------
  // A month of one of the worldwide cycles: the Bavli's daf a day, or the Mishnah's two mishnayot
  // a day, whichever is chosen. A Daf Yomi day shows as done once both sides of its daf are marked
  // in the progress kept by the reader's done button.
  var dafyomiEl = document.getElementById("dafyomi");
  var dafyomiTitleEl = document.getElementById("dafyomi-title");
  var dafyomiGridEl = document.getElementById("dafyomi-grid");
  var calendarCycleEl = document.getElementById("calendar-cycle");
  var calendarKindEl = document.getElementById("calendar-kind");
  var dafyomiData = null; // the last month's response, kept to redraw on a language switch
  var dafyomiRequest = 0; // a newer month or book asked for makes an older answer stale
  var calendarAnchor = new Date(); // any day in the month on screen
  var dafyomiSpan = null; // the first and last day of that month, as the data on screen was asked for
  var CALENDARS = {
    bavli: { cacheKey: "shas-radar:dafyomi-months", path: "/api/dafyomi", book: "bavli" },
    mishnah: { cacheKey: "shas-radar:mishnayomi-months", path: "/api/mishnayomi", book: "mishnah" },
    yerushalmi: { cacheKey: "shas-radar:yerushalmiyomi-months", path: "/api/yerushalmiyomi", book: "yerushalmi" },
    avot: { cacheKey: "shas-radar:avot-months", path: "/api/avot", book: "mishnah", label: "calendar.avot", chapters: true },
    dafweekly: { cacheKey: "shas-radar:dafweekly-months", path: "/api/dafweekly", book: "bavli", label: "calendar.dafWeekly" },
    amudyomi: { cacheKey: "shas-radar:amudyomi-months", path: "/api/amudyomi", book: "bavli", label: "calendar.amudYomi" },
    perekyomi: { cacheKey: "shas-radar:perekyomi-months", path: "/api/perekyomi", book: "mishnah", label: "calendar.perekYomi", chapters: true },
  };
  // Its days hold several parts, and its months are worked out here (static/talmud-reviews.js), not asked for.
  CALENDARS.reviews = { book: "bavli", label: "calendar.reviews", months: window.TalmudReviews.month };
  // The cycles in the order the picker lists them.
  var CALENDAR_CYCLES = ["bavli", "reviews", "dafweekly", "amudyomi", "mishnah", "perekyomi", "avot", "yerushalmi"];
  CALENDARS.bavli.label = "calendar.dafYomi";
  CALENDARS.mishnah.label = "calendar.mishnaYomi";
  CALENDARS.yerushalmi.label = "calendar.yerushalmiYomi";
  var CALENDAR_BOOK_KEY = "shas-radar:calendar-book";
  var CALENDAR_KIND_KEY = "shas-radar:calendar-kind";
  var CALENDAR_DONE_KEY = "shas-radar:calendar-done";
  var calendarSelected = null; // the date of the day whose actions are shown above the grid
  var CALENDAR_CACHE_MONTHS = 14; // how many months of each cycle are kept on the device
  var CALENDAR_PREFETCH = [-1, 1, 2, 3]; // months around the one shown, fetched for the next launch

  // "Gemara with reviews" is offered only to who asks for it in the settings.
  var REVIEWS_CYCLE_KEY = "shas-radar:reviews-cycle";

  function reviewsCycleOn() {
    try {
      return localStorage.getItem(REVIEWS_CYCLE_KEY) === "1";
    } catch (err) {
      return false; // storage blocked: the default stands
    }
  }

  function cycleOffered(key) {
    return key !== "reviews" || reviewsCycleOn();
  }

  // The cycle last chosen; before a choice, the book last read.
  function loadCalendarBook() {
    try {
      var stored = localStorage.getItem(CALENDAR_BOOK_KEY);
      if (CALENDARS[stored] && cycleOffered(stored)) return stored;
    } catch (err) {
      /* private browsing: the book last read decides */
    }
    return isMishnahPosition(loadReaderPosition()) ? "mishnah" : "bavli";
  }

  var calendarBook = loadCalendarBook();

  // Which months the grid is made of: the Gregorian ones, or the Hebrew ones (a Hebrew month
  // spans two Gregorian months, so a page of it is made of two months of the cycle).
  function loadCalendarKind() {
    try {
      var stored = localStorage.getItem(CALENDAR_KIND_KEY);
      if (stored === "hebrew" || stored === "gregorian") return stored;
    } catch (err) {
      /* private browsing: the Gregorian months */
    }
    return "gregorian";
  }

  var calendarKind = loadCalendarKind();

  function dayBefore(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  }

  function dayAfter(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  }

  // The first and last day of the month on screen.
  function calendarSpan() {
    if (calendarKind === "gregorian") {
      return {
        first: new Date(calendarAnchor.getFullYear(), calendarAnchor.getMonth(), 1),
        last: new Date(calendarAnchor.getFullYear(), calendarAnchor.getMonth() + 1, 0),
      };
    }
    var first = calendarAnchor;
    while (hebrewDateParts(first).day !== 1) first = dayBefore(first);
    var last = calendarAnchor;
    while (hebrewDateParts(dayAfter(last)).day !== 1) last = dayAfter(last);
    return { first: first, last: last };
  }

  // The Gregorian months of the cycle that cover a span.
  function spanMonthKeys(span) {
    var first = dafyomiMonthKey(span.first.getFullYear(), span.first.getMonth());
    var last = dafyomiMonthKey(span.last.getFullYear(), span.last.getMonth());
    return first === last ? [first] : [first, last];
  }

  function dafyomiIso(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
  }

  function dafyomiLocale() {
    return locale === "he" ? "he-IL" : locale;
  }

  // Months already fetched, kept on the device: a cycle is fixed, so a kept month is never stale.
  function readCalendarCache(book) {
    if (CALENDARS[book].months) return {};
    try {
      var stored = JSON.parse(localStorage.getItem(CALENDARS[book].cacheKey));
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (err) {
      return {}; // private browsing, or a value that is not JSON: nothing is kept
    }
  }

  function keepCalendarMonth(book, month, data) {
    var cache = readCalendarCache(book);
    cache[month] = data;
    Object.keys(cache).sort().slice(0, -CALENDAR_CACHE_MONTHS).forEach(function (old) { delete cache[old]; });
    try {
      localStorage.setItem(CALENDARS[book].cacheKey, JSON.stringify(cache));
    } catch (err) {
      /* the month shows now but is fetched again next time */
    }
  }

  function dafyomiMonthKey(year, monthFromZero) {
    return year + "-" + String(monthFromZero + 1).padStart(2, "0");
  }

  // The months shipped with the page (scripts/build_calendar.py), the same as the API answers: they
  // paint at once, with the server asleep or not, and are asked for only once per visit.
  var calendarFiles = {};

  function loadCalendarFile(book) {
    if (!calendarFiles[book]) {
      calendarFiles[book] = fetch("calendar-" + book + ".json")
        .then(function (response) {
          if (!response.ok) throw new Error("calendar file " + response.status);
          return response.json();
        })
        .catch(function () {
          return {}; // not shipped or not reachable: the API answers instead
        });
    }
    return calendarFiles[book];
  }

  function fetchCalendarMonth(book, month) {
    if (CALENDARS[book].months) return Promise.resolve(CALENDARS[book].months(month));
    return loadCalendarFile(book).then(function (file) {
      if (file[month]) return file[month];
      return apiFetch(CALENDARS[book].path + "?month=" + month)
        .then(function (response) {
          if (!response.ok) throw new Error("calendar " + response.status);
          return response.json();
        })
        .then(function (data) {
          keepCalendarMonth(book, month, data);
          return data;
        });
    });
  }

  // The months around the one shown, so a later launch finds them without waiting on the server.
  function prefetchCalendarMonths(span) {
    var book = calendarBook;
    if (CALENDARS[book].months) return;
    var kept = readCalendarCache(book);
    var asked = {};
    [span.first, span.last].forEach(function (edge) {
      CALENDAR_PREFETCH.forEach(function (offset) {
        var moved = new Date(edge.getFullYear(), edge.getMonth() + offset, 1);
        var key = dafyomiMonthKey(moved.getFullYear(), moved.getMonth());
        if (kept[key] || asked[key]) return;
        asked[key] = true;
        fetchCalendarMonth(book, key).catch(function () { /* the next launch tries again */ });
      });
    });
  }

  // A date on the Hebrew calendar, from the browser's own calendar data: no server, works offline.
  function hebrewDateParts(date) {
    var tag = locale + "-u-ca-hebrew";
    var parts = {};
    new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", year: "numeric" })
      .formatToParts(date).forEach(function (part) { parts[part.type] = part.value; });
    return { day: Number(parts.day), month: parts.month, year: Number(parts.relatedYear || parts.year) };
  }

  function hebrewDayLabel(day) {
    return locale === "he" ? hebrewNumeral(day) : String(day);
  }

  function hebrewYearLabel(year) {
    return locale === "he" ? hebrewNumeral(year % 1000) : String(year);
  }

  // "כסלו – טבת תשפ״ז": the Hebrew months a Gregorian month spans.
  function hebrewMonthSpan(year, monthFromZero) {
    var first = hebrewDateParts(new Date(year, monthFromZero, 1));
    var last = hebrewDateParts(new Date(year, monthFromZero + 1, 0));
    var months = first.month === last.month ? first.month : first.month + " – " + last.month;
    return months + " " + hebrewYearLabel(last.year);
  }

  // The number of a day in the calendar of the month on screen, with the other calendar's date
  // beside it. The first of a month in either calendar names that month.
  function dayNumber(isoDate) {
    var date = new Date(isoDate + "T00:00:00");
    var hebrew = hebrewDateParts(date);
    var hebrewText = hebrewDayLabel(hebrew.day) + (hebrew.day === 1 ? " " + hebrew.month : "");
    var gregorianText = String(date.getDate()) +
      (date.getDate() === 1 ? " " + date.toLocaleDateString(dafyomiLocale(), { month: "short" }) : "");
    var hebrewLeads = calendarKind === "hebrew";
    var number = el("span", "dafyomi-num", hebrewLeads ? hebrewText : String(date.getDate()));
    // The two dates sit on separate lines on a phone and side by side on a wide screen (see the CSS).
    number.appendChild(el("span", "dafyomi-hebrew", hebrewLeads ? gregorianText : hebrewText));
    if (learnedOn(isoDate).length) {
      var dot = el("span", "dafyomi-logged", "•");
      dot.title = t(locale, "calendar.learnedOnDay");
      number.appendChild(dot);
    }
    return number;
  }

  // Days marked as learned from the calendar, per cycle: {"bavli|2026-11-28": when, ...}. For the
  // Bavli the mark also sets both sides of the daf in the reader's done marks, and a day also
  // counts as learned when the reader has both sides marked. A Mishna Yomi day is two mishnayot,
  // not a whole chapter, so it is marked only here.
  function readCalendarDone() {
    try {
      var stored = JSON.parse(localStorage.getItem(CALENDAR_DONE_KEY));
      return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (err) {
      return {}; // private browsing, or a value that is not JSON: nothing is marked
    }
  }

  // The Daf Yomi names a day by one daf, but on two days the next tractate begins on the same printed daf
  // and is learned too: Kinnim 22 with Meilah 22, and Tamid 25b with Kinnim 25.
  var ALSO_ON_DAF = {
    "Meilah|22": { tractate: "קנים", daf: 22, amud: "a" },
    "Kinnim|25": { tractate: "תמיד", daf: 25, amud: "b" },
  };

  function secondDayPosition(book, day) {
    return (book === "bavli" && ALSO_ON_DAF[day.tractate.en + "|" + day.daf]) || null;
  }

  function bavliSides(day) {
    return ["a", "b"].map(function (side) { return day.tractate.he + "|" + day.daf + side; });
  }

  function dayIsDone(day, readerDone) {
    if (readCalendarDone()[calendarBook + "|" + day.date]) return true;
    return calendarBook === "bavli" && bavliSides(day).every(function (key) { return readerDone[key]; });
  }

  // The calendar's own mark for a day of one cycle: true when it was written.
  function markCalendarDay(book, date, learned) {
    var marks = readCalendarDone();
    if (learned) marks[book + "|" + date] = new Date().toISOString();
    else delete marks[book + "|" + date];
    try {
      localStorage.setItem(CALENDAR_DONE_KEY, JSON.stringify(marks));
      if (drive) drive.changed();
      return true;
    } catch (err) {
      return false;
    }
  }

  // A calendar day that is part of a chapter: the day, and in the Mishnah its mishnayot too.
  function markPartialDay(book, date, position, learned) {
    var marked = markCalendarDay(book, date, learned);
    return (book !== "mishnah" || setDayMishnayot(position, learned)) && marked;
  }

  function setDayDone(day, learned) {
    var when = new Date().toISOString();
    var readerDone = readDone();
    if (calendarBook === "bavli") {
      bavliSides(day).forEach(function (key) {
        if (learned && !readerDone[key]) {
          readerDone[key] = when;
          forgetDoneTimes(key);
        } else if (!learned) {
          delete readerDone[key];
          forgetDoneTimes(key);
        }
      });
    }
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(readerDone));
      if (drive) drive.changed();
    } catch (err) {
      flashFailed(document.getElementById("calendar-day-done"), "reader.saveFailed", renderCalendarDay);
      return;
    }
    var marked = calendarBook === "mishnah"
      ? markPartialDay(calendarBook, day.date, mishnahDayPosition(day), learned)
      : markCalendarDay(calendarBook, day.date, learned);
    if (!marked) {
      flashFailed(document.getElementById("calendar-day-done"), "reader.saveFailed", renderCalendarDay);
    }
  }

  function selectCalendarDay(day) {
    calendarSelected = day.date;
    renderDafyomi();
  }

  function dafyomiDayCell(day, done, today) {
    var cell = el("button", "dafyomi-day");
    cell.type = "button";
    if (day.date === today) cell.classList.add("today");
    if (day.date === calendarSelected) cell.classList.add("selected");
    var isDone = dayIsDone(day, done);
    if (isDone) cell.classList.add("done");
    var number = dayNumber(day.date);
    if (isDone) number.appendChild(el("span", "dafyomi-done", " ✓"));
    cell.appendChild(number);
    var name = locale === "he" ? day.tractate.he : day.tractate.en;
    cell.appendChild(hebrewSpan("span", "dafyomi-daf", name + " " + dafLabel(day.daf) + amudSuffix(day)));
    cell.addEventListener("click", function () { selectCalendarDay(day); });
    return cell;
  }

  // Dirshu's Amud Yomi names the side of the daf: " א" or " ב" (a day of any other cycle has none).
  function amudSuffix(day) {
    if (!day.side) return "";
    return locale === "he" ? (day.side === "a" ? " ע״א" : " ע״ב") : day.side;
  }

  // Perek Yomi: the tractate and the chapter, in the same shape as a Mishna Yomi day's cell.
  function perekDayCell(day, done, today) {
    var cell = el("button", "dafyomi-day");
    cell.type = "button";
    if (day.date === today) cell.classList.add("today");
    if (day.date === calendarSelected) cell.classList.add("selected");
    var isDone = dayIsDone(day, done);
    if (isDone) cell.classList.add("done");
    var number = dayNumber(day.date);
    if (isDone) number.appendChild(el("span", "dafyomi-done", " ✓"));
    cell.appendChild(number);
    var label = hebrewSpan("span", "dafyomi-daf", null);
    label.appendChild(el("span", "dafyomi-line", perekParts(day).name));
    label.appendChild(el("span", "dafyomi-line dafyomi-ref", perekParts(day).chapter));
    cell.appendChild(label);
    cell.addEventListener("click", function () { selectCalendarDay(day); });
    return cell;
  }

  // A day of "Gemara with reviews": the tractate over each run of dapim, named again only where it changes.
  function reviewsDayCell(day, done, today) {
    var cell = el("button", "dafyomi-day");
    cell.type = "button";
    if (day.date === today) cell.classList.add("today");
    if (day.date === calendarSelected) cell.classList.add("selected");
    var isDone = dayIsDone(day, done);
    if (isDone) cell.classList.add("done");
    var number = dayNumber(day.date);
    if (isDone) number.appendChild(el("span", "dafyomi-done", " ✓"));
    cell.appendChild(number);
    var label = el("span", "dafyomi-daf");
    day.dapim.forEach(function (run, i) {
      if (!i || run.tractate.he !== day.dapim[i - 1].tractate.he) label.appendChild(el("span", "dafyomi-line", runTractate(run)));
      var line = el("span", "dafyomi-line dafyomi-range");
      runNumerals(run).forEach(function (text) { line.appendChild(el("span", "dafyomi-ref", text)); });
      label.appendChild(line);
    });
    cell.appendChild(label);
    cell.addEventListener("click", function () { selectCalendarDay(day); });
    return cell;
  }

  function runTractate(run) {
    return locale === "he" ? run.tractate.he : run.tractate.en;
  }

  // "נ״א", or "מ״ז–" and "נ״א": a narrow cell can break a range only after its dash.
  function runNumerals(run) {
    return run.from === run.to ? [dafLabel(run.from)] : [dafLabel(run.from) + "–", dafLabel(run.to)];
  }

  // "סנהדרין קי״ב–קי״ג, פ״ב–פ״ו": a tractate is named once for the runs that follow it.
  function dapimLabel(dapim, named) {
    return dapim.map(function (run) {
      var name = run.tractate.he === named ? "" : runTractate(run) + " ";
      named = run.tractate.he;
      return name + runNumerals(run).join("");
    }).join(", ");
  }

  var REVIEW_PART_LABELS = {
    previous: ["calendar.partPrevious", "calendar.partPreviousMany"],
    "new": ["calendar.partNew"],
    again: ["calendar.partAgain"],
    review: ["calendar.partReview"],
    weekNew: ["calendar.partAgain", "calendar.partWeekNew"],
    week: ["calendar.partWeek"],
  };

  function reviewPartLabel(part) {
    var one = part.dapim.length === 1 && part.dapim[0].from === part.dapim[0].to;
    var labels = REVIEW_PART_LABELS[part.role];
    return t(locale, one ? labels[0] : labels[labels.length - 1]);
  }

  // The parts of the selected day, each run of dapim on a row with a button that opens it. The day's own study
  // stands out from what is gone over beside it.
  function renderReviewParts(day) {
    var list = document.getElementById("calendar-day-parts");
    list.textContent = "";
    list.hidden = !day.parts;
    (day.parts || []).forEach(function (part) {
      var own = part.role === "new" || part.role === "review";
      part.dapim.forEach(function (run) {
        var row = el("li", "cal-part" + (own ? " cal-part-own" : ""));
        row.appendChild(el("span", "cal-part-name", reviewPartLabel(part)));
        row.appendChild(el("b", "cal-part-ref", dapimLabel([run], day.dapim[0].tractate.he)));
        var open = el("button", "copy", t(locale, "calendar.openPart"));
        open.type = "button";
        open.setAttribute("aria-label", t(locale, "calendar.openPart") + ": " + dapimLabel([run]));
        open.addEventListener("click", function () { openReviewRun(run); });
        row.appendChild(open);
        list.appendChild(row);
      });
    });
  }

  // One part is not the whole day, so the page is opened as any other: its "learned" button is the page's own.
  function openReviewRun(run) {
    readerDay = null;
    var position = { tractate: run.tractate.he, daf: run.from, amud: "a" };
    if (run.to > run.from) position.toDaf = run.to;
    openLastRead(position, true);
  }

  function perekParts(day) {
    var name = locale === "he" ? day.tractate.he.replace(/^משנה /, "") : day.tractate.en.replace(/^Mishnah /, "");
    function numeral(n) { return locale === "he" ? hebrewNumeral(n) : String(n); }
    var chapter = numeral(day.chapter) + (day.lastChapter > day.chapter ? "–" + numeral(day.lastChapter) : "");
    return { name: name, chapter: chapter };
  }

  // The tractate, then where the two mishnayot are: "א:א–ב", or "ד:יא–" over "ה:א" where they
  // are in different chapters. Each line stays whole, so a reference never breaks in the middle.
  function mishnayotParts(day) {
    var first = day.mishnayot[0];
    var last = day.mishnayot[day.mishnayot.length - 1];
    var name = locale === "he" ? first.tractate.he.replace(/^משנה /, "") : first.tractate.en.replace(/^Mishnah /, "");
    function numeral(n) { return locale === "he" ? hebrewNumeral(n) : String(n); }
    var from = numeral(first.chapter) + ":" + numeral(first.mishnah);
    var lines = first.chapter === last.chapter
      ? [from + "–" + numeral(last.mishnah)]
      : [from + "–", numeral(last.chapter) + ":" + numeral(last.mishnah)];
    return { name: name, lines: lines };
  }

  // Where a Mishna Yomi day opens: its first mishna, marked through its last. A day that runs into the
  // next tractate is marked to the end of the first one.
  function mishnahDayPosition(day) {
    var first = day.mishnayot[0];
    var last = day.mishnayot[day.mishnayot.length - 1];
    var sameTractate = last.tractate.he === first.tractate.he;
    return {
      tractate: first.tractate.he,
      chapter: first.chapter,
      mishnah: first.mishnah,
      to: sameTractate ? { chapter: last.chapter, mishnah: last.mishnah } : { chapter: 999, mishnah: 999 },
    };
  }

  function mishnayotLabel(day) {
    var parts = mishnayotParts(day);
    var label = hebrewSpan("span", "dafyomi-daf", null);
    label.appendChild(el("span", "dafyomi-line", parts.name));
    parts.lines.forEach(function (line) { label.appendChild(el("span", "dafyomi-line dafyomi-ref", line)); });
    return label;
  }

  function mishnahDayCell(day, done, today) {
    var cell = el("button", "dafyomi-day");
    cell.type = "button";
    if (day.date === today) cell.classList.add("today");
    if (day.date === calendarSelected) cell.classList.add("selected");
    var isDone = dayIsDone(day, done);
    if (isDone) cell.classList.add("done");
    var number = dayNumber(day.date);
    if (isDone) number.appendChild(el("span", "dafyomi-done", " ✓"));
    cell.appendChild(number);
    cell.appendChild(mishnayotLabel(day));
    cell.addEventListener("click", function () { selectCalendarDay(day); });
    return cell;
  }

  // What the selected day asks for, as one line: "ערכין י״א", or "נגעים ד:ג–ד".
  // What was marked learned on one calendar date, from the marks the reader and the calendar already keep
  // (each remembers when it was made): nothing extra is stored, so unmarking removes the entry here too.
  // An entry is {key} for a page of the reader, {run} for mishnayot, or {cycle, date} for a day marked in the calendar.
  var learnedLogCache = { raw: null, byDate: {} };
  var DONE_KEY_SHAPE = /^[^|]{1,60}\|[1-9]\d{0,2}[ab]?$/;
  var CALENDAR_MARK_SHAPE = /^([a-z]+)\|(\d{4}-\d{2}-\d{2})$/;

  function localIsoDate(when) {
    if (typeof when !== "string") return null;
    var date = new Date(when);
    if (isNaN(date.getTime())) return null;
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function learnedLogByDate() {
    var byDate = {};
    function add(when, entry) {
      var day = localIsoDate(when);
      if (day) (byDate[day] = byDate[day] || []).push(entry);
    }
    var done = readDone();
    Object.keys(done).forEach(function (key) {
      if (DONE_KEY_SHAPE.test(key)) add(done[key], { key: key });
    });
    var mishnayot = readLearnedMishnayot();
    Object.keys(mishnayot).forEach(function (key) {
      var run = LearnedMishnayot.parse(key);
      if (run) add(mishnayot[key], { run: run });
    });
    var marks = readCalendarDone();
    Object.keys(marks).forEach(function (mark) {
      var parts = CALENDAR_MARK_SHAPE.exec(mark);
      // A Bavli day is already there through the two sides of its daf.
      if (parts && CALENDARS[parts[1]] && parts[1] !== "bavli") add(marks[mark], { cycle: parts[1], date: parts[2] });
    });
    return byDate;
  }

  function learnedOn(date) {
    var raw;
    try {
      raw = localStorage.getItem(DONE_STORAGE_KEY) + "\n" + localStorage.getItem(CALENDAR_DONE_KEY) + "\n" + localStorage.getItem(MISHNAYOT_KEY);
    } catch (err) {
      return []; // private browsing: nothing is logged
    }
    if (raw !== learnedLogCache.raw) learnedLogCache = { raw: raw, byDate: learnedLogByDate() };
    return learnedLogCache.byDate[date] || [];
  }

  function loggedTractateName(he) {
    if (locale === "he") return he;
    var info = readerTractateInfo(he) || readerMishnahInfo(he);
    return (info && info.en) || he;
  }

  // "ברכות|2a" is a daf side, "ברכות|4" a chapter of the Mishnah.
  function doneKeyLabel(key) {
    var cut = key.indexOf("|");
    var name = loggedTractateName(key.slice(0, cut));
    var rest = key.slice(cut + 1);
    var side = /^(\d+)([ab])$/.exec(rest);
    if (side) return name + " " + dafLabel(Number(side[1])) + amudSuffix({ side: side[2] });
    return name + " " + chapterLabel(Number(rest));
  }

  // "ברכות א:ב–ד"; a run to the chapter's end that starts it is just the chapter.
  function mishnayotRunLabel(run) {
    var chapter = loggedTractateName(run.tractate) + " " + chapterLabel(run.chapter);
    if (run.last === Infinity && run.first === 1) return chapter;
    if (run.last === run.first) return chapter + ":" + chapterLabel(run.first);
    return chapter + ":" + chapterLabel(run.first) + "–" + (run.last === Infinity ? "" : chapterLabel(run.last));
  }

  function learnedEntryLabel(entry, shownDate) {
    if (entry.run) return mishnayotRunLabel(entry.run);
    if (entry.key) return doneKeyLabel(entry.key);
    var name = t(locale, CALENDARS[entry.cycle].label);
    if (entry.date === shownDate) return name;
    return name + " (" + new Date(entry.date + "T00:00:00").toLocaleDateString(dafyomiLocale(), { day: "numeric", month: "short" }) + ")";
  }

  function calendarDayLearning(day) {
    if (calendarBook === "mishnah") {
      var parts = mishnayotParts(day);
      return parts.name + " " + parts.lines.join(" ");
    }
    if (CALENDARS[calendarBook].chapters) return perekParts(day).name + " " + perekParts(day).chapter;
    if (day.parts) return dapimLabel(day.dapim);
    return (locale === "he" ? day.tractate.he : day.tractate.en) + " " + dafLabel(day.daf) + amudSuffix(day);
  }

  // The actions for the selected day: open it in the reader, and mark it learned.
  function renderCalendarDay() {
    var panel = document.getElementById("calendar-day");
    var selected = dafyomiData && dafyomiData.days.filter(function (day) { return day.date === calendarSelected; })[0];
    panel.hidden = !selected;
    if (!selected) return;
    var date = new Date(selected.date + "T00:00:00");
    var hebrew = hebrewDateParts(date);
    var when = hebrewDayLabel(hebrew.day) + " " + hebrew.month + " · " +
      date.toLocaleDateString(dafyomiLocale(), { weekday: "long", day: "numeric", month: "long" });
    document.getElementById("calendar-day-title").textContent = calendarDayLearning(selected) + " — " + when;
    renderReviewParts(selected);
    document.getElementById("calendar-day-open").hidden = Boolean(selected.parts);
    document.getElementById("calendar-day-open").textContent = t(locale, "calendar.open");
    var second = secondDayPosition(calendarBook, selected);
    var openSecond = document.getElementById("calendar-day-open-second");
    openSecond.hidden = !second;
    openSecond.textContent = second ? t(locale, "calendar.openSecond", { name: doneKeyLabel(positionKey(second)) }) : "";
    var learned = dayIsDone(selected, readDone());
    var mark = document.getElementById("calendar-day-done");
    mark.setAttribute("aria-pressed", learned ? "true" : "false");
    mark.textContent = t(locale, learned ? "calendar.unmark" : "calendar.markDone");
    var logged = document.getElementById("calendar-day-learned");
    var entries = learnedOn(selected.date);
    logged.hidden = entries.length === 0;
    logged.textContent = entries.length
      ? t(locale, "calendar.learnedOnDay") + ": " + entries.map(function (entry) { return learnedEntryLabel(entry, selected.date); }).join(" · ")
      : "";
  }

  // The picker of cycles, named in the language on screen.
  function syncCalendarCycles() {
    calendarCycleEl.textContent = "";
    CALENDAR_CYCLES.filter(cycleOffered).forEach(function (key) {
      var option = document.createElement("option");
      option.value = key;
      option.textContent = t(locale, CALENDARS[key].label);
      calendarCycleEl.appendChild(option);
    });
    calendarCycleEl.value = calendarBook;
  }

  function syncCalendarBookButtons() {
    syncCalendarCycles();
    calendarKindEl.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.dataset.kind === calendarKind ? "true" : "false");
    });
  }

  // The title: the month in the calendar that leads, and the months of the other beside it.
  function renderCalendarTitle(span) {
    var main;
    var sub;
    if (calendarKind === "hebrew") {
      var hebrew = hebrewDateParts(span.first);
      main = hebrew.month + " " + hebrewYearLabel(hebrew.year);
      var from = span.first.toLocaleDateString(dafyomiLocale(), { month: "long" });
      var to = span.last.toLocaleDateString(dafyomiLocale(), { month: "long" });
      var sameYear = span.first.getFullYear() === span.last.getFullYear();
      sub = from + (sameYear ? "" : " " + span.first.getFullYear()) + " – " + to + " " + span.last.getFullYear();
      if (from === to && sameYear) sub = from + " " + span.first.getFullYear();
    } else {
      main = span.first.toLocaleDateString(dafyomiLocale(), { month: "long", year: "numeric" });
      sub = hebrewMonthSpan(span.first.getFullYear(), span.first.getMonth());
    }
    dafyomiTitleEl.textContent = "";
    dafyomiTitleEl.appendChild(el("span", "cal-title-main", main));
    dafyomiTitleEl.appendChild(el("span", "cal-title-hebrew", sub));
  }

  function renderDafyomi() {
    syncCalendarBookButtons();
    if (!dafyomiData || !dafyomiSpan) return;
    var first = dafyomiSpan.first;
    renderCalendarTitle(dafyomiSpan);
    dafyomiGridEl.textContent = "";
    for (var weekday = 0; weekday < 7; weekday++) {
      // 2023-01-01 was a Sunday; the grid runs Sunday to Saturday.
      var label = new Date(2023, 0, 1 + weekday).toLocaleDateString(dafyomiLocale(), { weekday: "short" });
      dafyomiGridEl.appendChild(el("span", "dafyomi-weekday", label));
    }
    for (var blank = 0; blank < first.getDay(); blank++) dafyomiGridEl.appendChild(el("span"));
    var byDate = {};
    dafyomiData.days.forEach(function (day) { byDate[day.date] = day; });
    var done = readDone();
    var today = dafyomiIso(new Date());
    for (var date = first; date <= dafyomiSpan.last; date = dayAfter(date)) {
      var day = byDate[dafyomiIso(date)];
      if (!day) continue;
      if (!calendarSelected && dafyomiIso(date) === today) calendarSelected = today;
      var cell = calendarBook === "mishnah" ? mishnahDayCell
        : CALENDARS[calendarBook].chapters ? perekDayCell
        : day.parts ? reviewsDayCell : dafyomiDayCell;
      dafyomiGridEl.appendChild(cell(day, done, today));
    }
    if (!dafyomiData.days.length) dafyomiGridEl.appendChild(el("p", "dafyomi-none", t(locale, "calendar.noneThisMonth")));
    renderCalendarDay();
  }

  function showDafyomi() {
    var request = ++dafyomiRequest;
    var book = calendarBook;
    var span = calendarSpan();
    var keys = spanMonthKeys(span);
    var cache = readCalendarCache(book);
    var kept = keys.every(function (key) { return cache[key]; });
    dafyomiSpan = span;
    dafyomiData = kept ? { days: [].concat.apply([], keys.map(function (key) { return cache[key].days; })) } : null;
    dafyomiGridEl.textContent = "";
    syncCalendarBookButtons();
    // Months kept on the device are shown at once; the server is asked only for ones that are not.
    if (kept) {
      renderDafyomi();
      prefetchCalendarMonths(span);
      return;
    }
    var disarm = armWaking(); // says the server is waking if the month takes more than a moment
    Promise.all(keys.map(function (key) {
      return cache[key] ? Promise.resolve(cache[key]) : fetchCalendarMonth(book, key);
    }))
      .then(function (months) {
        if (request !== dafyomiRequest) return;
        dafyomiData = { days: [].concat.apply([], months.map(function (month) { return month.days; })) };
        renderDafyomi();
        prefetchCalendarMonths(span);
      })
      .catch(function () {
        if (request !== dafyomiRequest) return;
        dafyomiTitleEl.textContent = "";
        dafyomiGridEl.appendChild(notice(t(locale, "error.title"), t(locale, "dafyomi.error"), "error"));
      })
      .then(disarm);
  }

  function openDafyomi(pushHash) {
    showView("dafyomi");
    if (pushHash && !PageRouter.isDafyomiPath(location.pathname)) history.pushState(null, "", "/dafyomi");
    showDafyomi();
  }

  // One month on or back, in the calendar that leads.
  function shiftDafyomiMonth(direction) {
    calendarSelected = null;
    var span = calendarSpan();
    calendarAnchor = calendarKind === "hebrew"
      ? (direction > 0 ? dayAfter(span.last) : dayBefore(span.first))
      : new Date(span.first.getFullYear(), span.first.getMonth() + direction, 1);
    showDafyomi();
  }

  document.getElementById("dafyomi-prev").addEventListener("click", function () { shiftDafyomiMonth(-1); });
  document.getElementById("dafyomi-next").addEventListener("click", function () { shiftDafyomiMonth(1); });
  document.getElementById("dafyomi-today").addEventListener("click", function () {
    calendarAnchor = new Date();
    calendarSelected = null;
    showDafyomi();
  });
  // The Yerushalmi day opens at its halakhah in the reader; where the server has no Yerushalmi,
  // or the tractate is not in it, the stretch opens on Sefaria.
  // Where a Yerushalmi day opens in the reader; null where this edition lacks the tractate.
  function yerushalmiDayPosition(day) {
    var start = /(\d+):(\d+)/.exec(day.ref);
    var name = CHAPTER_BOOKS[0].prefix + day.tractate.he;
    var inReader = readerMishnah && readerMishnah.tractates.some(function (tractate) { return tractate.he === name; });
    return start && inReader ? { tractate: name, chapter: Number(start[1]), mishnah: Number(start[2]) } : null;
  }

  function openYerushalmiDay(day) {
    var position = yerushalmiDayPosition(day);
    startReaderDay("yerushalmi", day, position);
    if (position) {
      openLastRead(position, true);
      return;
    }
    var url = httpsUrl(day.sefariaUrl);
    if (url !== "#") window.open(url, "_blank", "noopener,noreferrer");
  }


  function icsText(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  }

  // --- The daily reminder: times, days and how to be reminded ------------------------------------
  // The reminder is set in a card below the calendar: one or more reminders, each a time of day with its own weekdays (none: every
  // day) and a few more options. It can be added to the device's calendar (a file, or a Google Calendar
  // link) or shown by this app as a notification while it is open.
  var REMINDER_STORAGE_KEY = "shas-radar:reminder-time";
  var MAX_REMINDERS = 6;
  var REMINDER_EVENT_MINUTES = 15;
  var REMINDER_ALARMS = [0, 10, 15, 30, 60];
  var RRULE_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  var dailyReminderAppBtn = document.getElementById("daily-reminder-app");
  var dailyReminderState = document.getElementById("daily-reminder-state");
  var reminderItemsEl = document.getElementById("reminder-items");
  var reminderGoogleEl = document.getElementById("reminder-google");
  var reminderTitleInput = document.getElementById("reminder-title");
  var reminderFirstInput = document.getElementById("reminder-first");
  var reminderEndType = document.getElementById("reminder-end-type");
  var reminderUntilInput = document.getElementById("reminder-until");
  var reminderCountInput = document.getElementById("reminder-count");
  var reminderAlarmSelect = document.getElementById("reminder-alarm");
  var reminderDetailsInput = document.getElementById("reminder-details");
  // The Android app reminds with the app closed (mobile/src/native.js). A web page cannot, so there the calendar does.
  var appCanRemind = window.SCHEDULES_REMINDERS === true;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function dayStamp(date) {
    return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate());
  }

  function localStamp(date) {
    return dayStamp(date) + "T" + pad2(date.getHours()) + pad2(date.getMinutes()) + "00";
  }

  function dateFromInput(value) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return parts ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])) : null;
  }

  function timeParts(time) {
    var parts = /^(\d{2}):(\d{2})$/.exec(time);
    if (!parts) throw new Error("reminder time must look like HH:MM");
    return [Number(parts[1]), Number(parts[2])];
  }

  // The first day on or after `from` that is one of `days` (every day when none are chosen).
  // The first day on or after `from` that is one of `days` (every day when none are chosen).
  function firstReminderDay(from, days) {
    var day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    for (var step = 0; step < 7 && days.length && days.indexOf(day.getDay()) === -1; step++) day.setDate(day.getDate() + 1);
    return day;
  }

  function reminderRule(options, days) {
    var rule = days.length
      ? "FREQ=WEEKLY;BYDAY=" + days.map(function (day) { return RRULE_DAYS[day]; }).join(",")
      : "FREQ=DAILY";
    if (options.endType === "until") rule += ";UNTIL=" + dayStamp(options.until) + "T235959";
    else if (options.endType === "count") rule += ";COUNT=" + options.count;
    return rule;
  }

  function reminderDescription(options) {
    return options.details ? options.details + "\n" + options.url : options.url;
  }

  // One repeating event per time of day, at a local clock time ("floating", so it follows the phone's zone).
  // One repeating event per reminder, at a local clock time ("floating", so it follows the phone's zone).
  function dailyReminderIcs(options, now) {
    var stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//shas-radar//daily//EN"];
    options.items.forEach(function (item, index) {
      var clock = timeParts(item.time);
      var start = firstReminderDay(options.first, item.days);
      lines.push(
        "BEGIN:VEVENT",
        "UID:daily-" + index + "-" + dayStamp(start) + pad2(clock[0]) + pad2(clock[1]) + "@" + location.host,
        "DTSTAMP:" + stamp,
        "DTSTART:" + dayStamp(start) + "T" + pad2(clock[0]) + pad2(clock[1]) + "00",
        "DURATION:PT" + REMINDER_EVENT_MINUTES + "M",
        "RRULE:" + reminderRule(options, item.days),
        "SUMMARY:" + icsText(options.title),
        "URL:" + options.url,
        "DESCRIPTION:" + icsText(reminderDescription(options))
      );
      if (options.alarm !== null) {
        lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(options.title), "TRIGGER:" + (options.alarm ? "-PT" + options.alarm + "M" : "PT0M"), "END:VALARM");
      }
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR", "");
    return lines.join("\r\n");
  }

  // A Google Calendar link carries one event, so each time of day gets its own.
  // A Google Calendar link carries one event, so each reminder gets its own.
  function googleReminderUrl(options, item) {
    var clock = timeParts(item.time);
    var begin = firstReminderDay(options.first, item.days);
    begin.setHours(clock[0], clock[1], 0, 0);
    var end = new Date(begin.getTime() + REMINDER_EVENT_MINUTES * 60 * 1000);
    var params = new URLSearchParams({
      action: "TEMPLATE",
      text: options.title,
      dates: localStamp(begin) + "/" + localStamp(end),
      details: reminderDescription(options),
      recur: "RRULE:" + reminderRule(options, item.days)
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  function defaultReminderTitle() {
    return t(locale, "daily.reminderTitle", { cycle: t(locale, CALENDARS[calendarBook].label) });
  }



  var CLOCK_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  function clampDigits(text, max) {
    var kept = text.replace(/\D/g, "").slice(0, 2);
    return kept !== "" && Number(kept) > max ? String(max) : kept;
  }

  // The hour and minutes are plain number fields: a browser's own time field follows the phone's
  // locale and shows "8 PM" in a Hebrew page. The clock button opens the phone's picker to fill them.
  function buildTimeField(time) {
    var parts = time.split(":");
    var field = el("span", "time-field");
    field.dir = "ltr";
    var hour = el("input");
    var minute = el("input");
    hour.className = "time-hour";
    minute.className = "time-minute";
    [hour, minute].forEach(function (input) {
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.maxLength = 2;
    });
    hour.value = parts[0];
    minute.value = parts[1];
    hour.setAttribute("aria-label", t(locale, "daily.reminderHour"));
    minute.setAttribute("aria-label", t(locale, "daily.reminderMinute"));
    hour.addEventListener("input", function () { hour.value = clampDigits(hour.value, 23); });
    minute.addEventListener("input", function () { minute.value = clampDigits(minute.value, 59); });
    [hour, minute].forEach(function (input) {
      input.addEventListener("blur", function () {
        input.value = pad2(Number(input.value) || 0);
        refreshReminder();
      });
    });
    var native = el("input", "time-native");
    native.type = "time";
    native.tabIndex = -1;
    native.setAttribute("aria-hidden", "true");
    native.value = time;
    native.addEventListener("change", function () {
      var picked = native.value.split(":");
      if (picked.length !== 2) return;
      hour.value = picked[0];
      minute.value = picked[1];
      refreshReminder();
    });
    var clock = el("button", "time-clock");
    clock.type = "button";
    clock.innerHTML = CLOCK_ICON;
    clock.setAttribute("aria-label", t(locale, "daily.reminderClock"));
    clock.addEventListener("click", function () {
      native.value = pad2(Number(hour.value) || 0) + ":" + pad2(Number(minute.value) || 0);
      if (typeof native.showPicker === "function") native.showPicker();
      else native.focus();
    });
    field.appendChild(hour);
    field.appendChild(el("span", "", ":"));
    field.appendChild(minute);
    field.appendChild(clock);
    field.appendChild(native);
    return field;
  }

  function buildDayChips(days) {
    var group = el("div", "reminder-days");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t(locale, "daily.reminderDays"));
    var all = el("button", "day-toggle day-all", t(locale, "daily.reminderAllDays"));
    all.type = "button";
    all.setAttribute("aria-pressed", String(days.length === 0));
    group.appendChild(all);
    for (var day = 0; day < 7; day++) {
      var button = el("button", "day-toggle", weekdayName(day, true));
      button.type = "button";
      button.dataset.day = String(day);
      button.setAttribute("aria-pressed", String(days.indexOf(day) !== -1));
      group.appendChild(button);
    }
    return group;
  }

  function buildReminderItem(item, removable) {
    var row = el("div", "reminder-item");
    var when = el("div", "reminder-item-time");
    when.appendChild(el("span", "reminder-field-label", t(locale, "daily.reminderTime")));
    when.appendChild(buildTimeField(item.time));
    if (removable) {
      var remove = el("button", "copy reminder-remove", t(locale, "daily.reminderRemove"));
      remove.type = "button";
      when.appendChild(remove);
    }
    row.appendChild(when);
    row.appendChild(buildDayChips(item.days));
    return row;
  }

  function readReminderItem(row) {
    var hour = row.querySelector(".time-hour").value;
    var minute = row.querySelector(".time-minute").value;
    var days = Array.prototype.filter.call(row.querySelectorAll(".day-toggle[data-day]"), function (button) {
      return button.getAttribute("aria-pressed") === "true";
    }).map(function (button) { return Number(button.dataset.day); });
    return { time: pad2(Number(hour) || 0) + ":" + pad2(Number(minute) || 0), days: days };
  }

  function chosenReminderItems() {
    return Array.prototype.map.call(reminderItemsEl.children, readReminderItem);
  }

  function renderReminderItems(items) {
    reminderItemsEl.textContent = "";
    items.forEach(function (item, index) { reminderItemsEl.appendChild(buildReminderItem(item, index > 0)); });
    document.getElementById("reminder-add-time").hidden = items.length >= MAX_REMINDERS;
  }

  // A new reminder starts an hour after the last one, with the same days, wrapping past midnight.
  function nextReminderItem(items) {
    var last = items[items.length - 1];
    var clock = timeParts(last.time);
    return { time: pad2((clock[0] + 1) % 24) + ":" + pad2(clock[1]), days: last.days.slice() };
  }

  function readReminderOptions() {
    var first = dateFromInput(reminderFirstInput.value) || new Date();
    return {
      title: reminderTitleInput.value.trim() || defaultReminderTitle(),
      details: reminderDetailsInput.value.trim(),
      url: pageUrl("/"),
      items: chosenReminderItems(),
      first: first,
      endType: reminderEndType.value,
      until: dateFromInput(reminderUntilInput.value) || first,
      count: Math.max(1, Math.floor(Number(reminderCountInput.value)) || 1),
      alarm: reminderAlarmSelect.value === "none" ? null : Number(reminderAlarmSelect.value)
    };
  }



  // Row 0 keeps the ids the page and its tests know the first time by; the others can be removed.

  // A new time starts an hour after the last one, wrapping past midnight.

  var HEBREW_DAY_LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];

  // The chips use one letter in Hebrew so all seven days and "every day" fit on a phone line.
  function weekdayName(day, brief) {
    if (brief && locale === "he") return HEBREW_DAY_LETTERS[day];
    return new Date(2023, 0, 1 + day).toLocaleDateString(locale, { weekday: "short" });
  }

  function renderReminderTexts() {
    var chosen = reminderAlarmSelect.value || "0";
    reminderAlarmSelect.textContent = "";
    reminderAlarmSelect.appendChild(new Option(t(locale, "daily.reminderAlarmNone"), "none"));
    reminderAlarmSelect.appendChild(new Option(t(locale, "daily.reminderAlarmStart"), "0"));
    REMINDER_ALARMS.slice(1).forEach(function (minutes) {
      reminderAlarmSelect.appendChild(new Option(t(locale, "daily.reminderAlarmMinutes", { n: minutes }), String(minutes)));
    });
    reminderAlarmSelect.value = chosen;
    reminderTitleInput.placeholder = defaultReminderTitle();
    refreshReminder();
  }

  function syncReminderEnd() {
    reminderUntilInput.hidden = reminderEndType.value !== "until";
    reminderCountInput.hidden = reminderEndType.value !== "count";
  }

  function validDays(days) {
    return Array.isArray(days) ? days.filter(function (day) { return day >= 0 && day <= 6; }) : [];
  }

  // Older versions kept "HH:MM", then {times, days}; both are read as reminders with their own days.
  function readStoredReminder() {
    try {
      var raw = localStorage.getItem(REMINDER_STORAGE_KEY);
      if (!raw) return null;
      var isTime = function (time) { return typeof time === "string" && /^\d{2}:\d{2}$/.test(time); };
      if (isTime(raw)) return { items: [{ time: raw, days: [] }] };
      var stored = JSON.parse(raw);
      var items = stored && Array.isArray(stored.items)
        ? stored.items.filter(function (item) { return item && isTime(item.time); }).map(function (item) { return { time: item.time, days: validDays(item.days) }; })
        : stored && Array.isArray(stored.times)
          ? stored.times.filter(isTime).map(function (time) { return { time: time, days: validDays(stored.days) }; })
          : [];
      return items.length ? { items: items.slice(0, MAX_REMINDERS) } : null;
    } catch (err) {
      return null;
    }
  }

  function describeItem(item) {
    var days = item.days.length ? item.days.map(function (day) { return weekdayName(day); }).join(" ") : t(locale, "daily.reminderEveryDay");
    return item.time + " · " + days;
  }

  function describeReminder(reminder) {
    return reminder.items.map(describeItem).join("; ");
  }

  function renderReminderState() {
    dailyReminderAppBtn.hidden = !appCanRemind;
    if (!appCanRemind) return;
    var stored = readStoredReminder();
    dailyReminderAppBtn.setAttribute("aria-pressed", String(Boolean(stored)));
    dailyReminderAppBtn.textContent = t(locale, stored ? "daily.reminderAppOff" : "daily.reminderApp");
    dailyReminderState.textContent = stored ? t(locale, "daily.reminderAppOn", { when: describeReminder(stored) }) : "";
  }

  // The Google Calendar links follow the form, so a tap opens the event as it is set now.
  function refreshReminder() {
    var options = readReminderOptions();
    reminderGoogleEl.textContent = "";
    options.items.forEach(function (item) {
      var label = t(locale, "daily.reminderGoogle") + (options.items.length > 1 ? " · " + item.time : "");
      var link = el("a", "copy reminder-google-link", label);
      link.href = googleReminderUrl(options, item);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      reminderGoogleEl.appendChild(link);
    });
  }

  // On the web the card only remembers its hours for the next visit. In the Android app what is saved
  // is what reminds, so there only its button saves.
  function keepReminderHours() {
    if (appCanRemind) return;
    try { localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify({ items: chosenReminderItems() })); } catch (err) { /* not remembered */ }
  }

  function reminderEdited() {
    refreshReminder();
    keepReminderHours();
  }

  // The Android app schedules the saved reminders with the system (mobile/src/native.js).
  function announceReminderChange() {
    document.dispatchEvent(new CustomEvent("reminder-changed"));
  }

  dailyReminderAppBtn.addEventListener("click", function () {
    if (readStoredReminder()) {
      try { localStorage.removeItem(REMINDER_STORAGE_KEY); } catch (err) { /* stays on until the next visit */ }
      announceReminderChange();
      renderReminderState();
      return;
    }
    Notification.requestPermission().then(function (permission) {
      if (permission !== "granted") {
        toast(t(locale, "daily.reminderAppDenied"), 5000);
        return;
      }
      var reminder = { items: chosenReminderItems() };
      try { localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(reminder)); } catch (err) {
        toast(t(locale, "daily.reminderAppFailed"), 5000);
        return;
      }
      announceReminderChange();
      renderReminderState();
      toast(t(locale, "daily.reminderAppSet", { when: describeReminder(reminder) }), 4000);
    });
  });

  // The file is saved the way the Az Kavanu app does; the link is attached so every browser keeps its name.
  function saveReminderFile(text) {
    // The Android app has no downloads (mobile/src/native.js).
    if (window.SHARE_FILE) {
      window.SHARE_FILE("daily-reminder.ics", text);
      return;
    }
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    link.download = "daily-reminder.ics";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 5000);
  }

  document.getElementById("daily-reminder-save").addEventListener("click", function () {
    saveReminderFile(dailyReminderIcs(readReminderOptions(), new Date()));
    toast(t(locale, "daily.reminderToast"), 4000);
  });

  document.getElementById("reminder-add-time").addEventListener("click", function () {
    var items = chosenReminderItems();
    renderReminderItems(items.concat(nextReminderItem(items)));
    reminderEdited();
  });
  // Tapping "every day" clears the days; choosing all seven means the same, so it is shown that way.
  reminderItemsEl.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    var row = button.closest(".reminder-item");
    if (button.classList.contains("reminder-remove")) {
      row.remove();
      document.getElementById("reminder-add-time").hidden = false;
    } else if (button.classList.contains("day-toggle")) {
      if (!button.classList.contains("day-all")) button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
      var chosen = readReminderItem(row).days;
      var days = button.classList.contains("day-all") || chosen.length === 7 ? [] : chosen;
      row.replaceChild(buildDayChips(days), row.querySelector(".reminder-days"));
    } else {
      return;
    }
    reminderEdited();
  });
  document.getElementById("daily-reminder-card").addEventListener("change", function () {
    syncReminderEnd();
    reminderEdited();
  });
  document.getElementById("daily-reminder-card").addEventListener("input", function (event) {
    if (event.target.matches("input, textarea")) reminderEdited();
  });

  (function restoreReminder() {
    var stored = readStoredReminder();
    renderReminderItems(stored ? stored.items : [{ time: "08:00", days: [] }]);
    renderReminderTexts();
    var today = new Date();
    reminderFirstInput.value = today.getFullYear() + "-" + pad2(today.getMonth() + 1) + "-" + pad2(today.getDate());
    syncReminderEnd();
    refreshReminder();
    renderReminderState();
    window.addEventListener(LOCALE_CHANGED_EVENT, function () {
      renderReminderItems(chosenReminderItems());
      renderReminderTexts();
      renderReminderState();
    });
  })();

  document.getElementById("calendar-day-open").addEventListener("click", function () {
    var day = dafyomiData.days.filter(function (candidate) { return candidate.date === calendarSelected; })[0];
    if (!day) return;
    if (calendarBook === "yerushalmi") {
      // Whether the tractate is in the reader is known only once its list is loaded.
      ensureReaderTractates().catch(function () { /* no list: the day opens on Sefaria */ }).then(function () { openYerushalmiDay(day); });
      return;
    }
    var position = calendarDayPosition(calendarBook, day);
    startReaderDay(calendarBook, day, position);
    openLastRead(position, true);
  });

  document.getElementById("calendar-day-open-second").addEventListener("click", function () {
    var day = dafyomiData.days.filter(function (candidate) { return candidate.date === calendarSelected; })[0];
    if (day) openLastRead(secondDayPosition(calendarBook, day), true);
  });

  // --- Repeat the day before ---------------------------------------------------
  // A page opened from the calendar offers one button: the study of the day before, and then back to
  // the day that was opened. Mishnah days are two mishnayot, so each day is opened by its own range.
  var PREVIOUS_DAY_SEARCH = 7; // days to look back for one that has a page in the reader
  var readerDay = null; // { book, days: [opened, before], showing: 0 | 1, seen }
  var readerDayBtn = document.getElementById("reader-day-switch");
  var readerDayLabel = document.getElementById("reader-day-switch-label");

  function calendarDayPosition(book, day) {
    if (book === "mishnah") return mishnahDayPosition(day);
    if (CALENDARS[book].chapters) return { tractate: day.tractate.he, chapter: day.chapter, mishnah: 1, to: { chapter: day.lastChapter, mishnah: 999 } };
    if (book === "yerushalmi") return yerushalmiDayPosition(day);
    return { tractate: day.tractate.he, daf: day.daf, amud: day.side || "a" };
  }

  // The nearest earlier day of the cycle that has a page; null when the server cannot say.
  function previousCalendarDay(book, date) {
    var cursor = new Date(date + "T00:00:00");
    function look(step) {
      cursor = dayBefore(cursor);
      if (step > PREVIOUS_DAY_SEARCH) return Promise.resolve(null);
      var iso = dafyomiIso(cursor);
      return fetchCalendarMonth(book, dafyomiMonthKey(cursor.getFullYear(), cursor.getMonth())).then(function (month) {
        var found = month.days.filter(function (candidate) { return candidate.date === iso; })[0];
        return found && calendarDayPosition(book, found) ? { date: iso, position: calendarDayPosition(book, found) } : look(step + 1);
      });
    }
    return look(1).catch(function () { return null; });
  }

  // Which day the page on screen is, for the note above a day's mishnayot: "yesterday (Monday, 14
  // December)", or just the date for a day that is neither today nor yesterday. Null outside a day
  // opened from the calendar.
  function readerDayPhrase(short) {
    var shown = readerDay && readerDay.days[readerDay.showing];
    if (!shown) return null;
    var date = new Date(shown.date + "T00:00:00");
    var hebrew = hebrewDateParts(date);
    // Non-breaking spaces keep the date on one line: it wraps to the next line whole, never in the middle.
    var full = [
      date.toLocaleDateString(dafyomiLocale(), { weekday: "long" }),
      hebrewDayLabel(hebrew.day) + " " + hebrew.month,
      date.toLocaleDateString(dafyomiLocale(), { day: "numeric", month: "long" }),
    ].join(", ").replace(/ /g, "\u00a0");
    var today = new Date();
    var relative = shown.date === dafyomiIso(today) ? "reader.dayToday" : shown.date === dafyomiIso(dayBefore(today)) ? "reader.dayYesterday" : null;
    if (relative && short) return t(locale, relative);
    return relative ? t(locale, relative) + " (" + full + ")" : full;
  }

  function startReaderDay(book, day, position) {
    if (!position) {
      readerDay = null;
      return syncReaderDayButton();
    }
    var current = { book: book, days: [{ date: day.date, position: position }], showing: 0, seen: false };
    readerDay = current;
    previousCalendarDay(book, day.date).then(function (before) {
      if (readerDay !== current || !before) return;
      current.days.push(before);
      syncReaderDayButton();
    });
  }

  // The calendar day the reader is on, or null once the visitor has moved to another page.
  function activeReaderDay() {
    var shown = readerDay && readerDay.days[readerDay.showing];
    return shown && readerPosition && positionKey(readerPosition) === positionKey(shown.position) ? shown : null;
  }

  // Shown while the reader is on one of the two days; leaving them (another tractate or page) ends it.
  function syncReaderDayButton() {
    if (!readerDayBtn) return;
    var shown = readerDay && readerDay.days[readerDay.showing];
    var onDay = Boolean(shown && readerPosition && positionKey(readerPosition) === positionKey(shown.position));
    if (onDay) readerDay.seen = true;
    else if (readerDay && readerDay.seen) readerDay = null;
    readerDayBtn.hidden = !(onDay && readerDay.days.length === 2);
    if (readerDayBtn.hidden) return;
    var opened = readerDay.days[0].date === dafyomiIso(new Date());
    var key = readerDay.showing === 0 ? (opened ? "reader.dayPrev" : "reader.dayPrevOther") : (opened ? "reader.dayBack" : "reader.dayBackOther");
    readerDayLabel.textContent = t(locale, key);
  }

  readerDayBtn.addEventListener("click", function () {
    if (!readerDay || readerDay.days.length < 2) return;
    readerDay.showing = 1 - readerDay.showing;
    readerDay.seen = false; // the reader is on the old page until the new one is drawn
    openLastRead(readerDay.days[readerDay.showing].position, true);
  });
  document.getElementById("calendar-day-done").addEventListener("click", function () {
    var day = dafyomiData.days.filter(function (candidate) { return candidate.date === calendarSelected; })[0];
    if (!day) return;
    setDayDone(day, !dayIsDone(day, readDone()));
    renderDafyomi();
  });
  calendarKindEl.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button || button.dataset.kind === calendarKind) return;
    calendarKind = button.dataset.kind;
    try {
      localStorage.setItem(CALENDAR_KIND_KEY, calendarKind);
    } catch (err) {
      /* the choice holds until the page is reloaded */
    }
    showDafyomi();
  });
  function chooseCalendarCycle(key) {
    calendarBook = key;
    try {
      localStorage.setItem(CALENDAR_BOOK_KEY, calendarBook);
    } catch (err) {
      /* the choice holds until the page is reloaded */
    }
    showDafyomi();
  }

  calendarCycleEl.addEventListener("change", function () { chooseCalendarCycle(calendarCycleEl.value); });

  // The switch in the settings. Turned off, the calendar goes back to Daf Yomi; the days marked stay marked.
  (function () {
    var box = document.getElementById("show-reviews-cycle");
    box.checked = reviewsCycleOn();
    box.addEventListener("change", function () {
      try {
        localStorage.setItem(REVIEWS_CYCLE_KEY, box.checked ? "1" : "0");
      } catch (err) {
        box.checked = false; // nothing is remembered here, so the cycle cannot be offered
      }
      if (cycleOffered(calendarBook)) syncCalendarCycles();
      else chooseCalendarCycle("bavli");
    });
  })();

  // Followed as a link, the skip link's "#main" would be read as a route below and send a
  // reader on a page back to search, so it only moves focus.
  document.querySelector(".skip-link").addEventListener("click", function (event) {
    event.preventDefault();
    document.getElementById("main").focus();
  });

  window.addEventListener("popstate", function () {
    var position = readerPositionFromAddress();
    if (position) {
      // With no list of tractates (no connection) the page can still be one kept on the device.
      if (readerTractates) openReader(position, false, true);
      else openLastRead(position, false);
      return;
    }
    if (PageRouter.isDafyomiPath(location.pathname)) {
      openDafyomi(false);
      return;
    }
    showView("search");
    var query = fromHash();
    if (query) {
      applyHashFilters();
      runSearch(query, false);
    }
  });

  // Populate the tractate filter, grouped by seder. Re-callable so a
  // language switch can relabel the options (tractate/seder names switch
  // with the locale) without a new network request, while keeping whatever
  // was selected -- option values are always the Hebrew name, unaffected
  // by locale.
  function populateTractateSelect(data) {
    lastTractates = data;
    var previousValue = tractateSelect.value;

    tractateSelect.querySelectorAll("optgroup").forEach(function (group) {
      group.remove();
    });

    var bySeder = {};
    var order = [];
    data.tractates.forEach(function (tr) {
      var seder = localizedName(tr.sederHe, tr.sederEn);
      if (!bySeder[seder]) {
        bySeder[seder] = [];
        order.push(seder);
      }
      bySeder[seder].push(tr);
    });
    order.forEach(function (seder) {
      var group = document.createElement("optgroup");
      group.label = seder;
      // The whole seder first (the Bavli only: another book's tractates are searched one at a time).
      // Its value is the seder's Hebrew name, which the search takes as a scope.
      if (!selectedBook || selectedBook === bookDefault) {
        var whole = document.createElement("option");
        whole.value = bySeder[seder][0].sederHe;
        whole.textContent = t(locale, "tractate.wholeSeder", { seder: seder });
        group.appendChild(whole);
      }
      bySeder[seder].forEach(function (tr) {
        var option = document.createElement("option");
        option.value = tr.he;
        option.textContent = localizedName(tr.he, tr.en);
        group.appendChild(option);
      });
      tractateSelect.appendChild(group);
    });

    tractateSelect.value = previousValue;
    selectWantedTractate();
  }

  function bookById(id) {
    if (!lastBooks) return null;
    for (var i = 0; i < lastBooks.length; i++) {
      if (lastBooks[i].id === id) return lastBooks[i];
    }
    return null;
  }

  // The footer credits whichever book is selected, from the license and
  // source the API reports for it. Until /api/books answers, the static text
  // for the default book stands.
  function renderFooterAttribution() {
    var node = document.getElementById("footer-attribution");
    var book = bookById(selectedBook);
    if (!book) {
      node.innerHTML = t(locale, "footer.attributionHtml");
      return;
    }
    node.textContent = "";
    node.appendChild(document.createTextNode(localizedName(book.he, book.en) + ": "));
    node.appendChild(el("strong", null, book.textSource));
    node.appendChild(document.createTextNode(" — " + t(locale, "footer.attribution.from") + " "));
    if (/^https:\/\//.test(book.source)) {
      var link = el("a", null, "Sefaria");
      link.href = book.source;
      link.rel = "noopener noreferrer";
      link.target = "_blank";
      node.appendChild(link);
    } else {
      node.appendChild(document.createTextNode("Sefaria"));
    }
    node.appendChild(document.createTextNode(", " + book.license + "."));
  }

  // "All of Shas" is only true of the Bavli; the other books are not Shas.
  function syncTractateAllLabel() {
    var key = selectedBook && selectedBook !== bookDefault ? "tractate.allInBook" : "tractate.all";
    tractateSelect.options[0].textContent = t(locale, key);
  }

  // The picker only appears when there is a real choice, so a deployment
  // with a single book looks exactly as it did before books existed.
  function populateBookSelect() {
    bookSelect.textContent = "";
    lastBooks.forEach(function (book) {
      var option = document.createElement("option");
      option.value = book.id;
      option.textContent = localizedName(book.he, book.en);
      bookSelect.appendChild(option);
    });
    bookSelect.value = selectedBook;
    bookField.hidden = lastBooks.length < 2;
    renderFooterAttribution();
    syncTractateAllLabel();
  }

  function onBooksLoaded(data) {
    lastBooks = data.books;
    bookDefault = data.default;
    if (!bookById(selectedBook)) selectedBook = bookDefault;
    populateBookSelect();
    syncSearchLang();
    syncReaderCommentaries();
    if (readerData) renderReaderPage(readerData);
    // The tractate list was requested before the book list was known; refetch
    // it if the stored choice turned out to be a different (or no longer
    // available) book.
    if ((tractatesBook || bookDefault) !== selectedBook) loadTractates();
  }

  function loadTractates() {
    var requested = selectedBook;
    tractatesBook = requested;
    var path = "/api/tractates" + (requested ? "?book=" + encodeURIComponent(requested) : "");
    var disarm = armWaking();
    apiFetch(path)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (tractatesBook !== requested) return; // a newer request has replaced this one
        populateTractateSelect(data);
      })
      .catch(function () { /* the filter just stays at "all tractates" */ })
      .then(disarm);
  }

  bookSelect.addEventListener("change", function () {
    selectedBook = bookSelect.value;
    saveBook(selectedBook);
    tractateSelect.value = "";
    populateTractateSelect({ tractates: [] });
    syncSearchLang();
    renderFooterAttribution();
    syncTractateAllLabel();
    wantedTractate = null;
    loadTractates();
    syncStaleNotice();
  });

  loadTractates();

  var disarmBooksWaking = armWaking();
  loadBooks()
    .then(onBooksLoaded)
    .catch(function () { /* no picker; the default book keeps working */ })
    .then(disarmBooksWaking);

  applyStaticTranslations();

  var disarmHealthWaking = armWaking();

  // --- Saving for use with no network: the settings and the reader ----------------
  // Nothing is saved without the visitor's tap. The settings list each kind of content on a row of
  // its own, with its size: the Mishnah, each of its commentaries, the Yerushalmi and the Tosefta
  // whole, and the Bavli's text, Rashi, Tosafot, Steinsaltz and English for the whole Shas or by
  // seder and tractate. The ones ticked are saved by one button. The reader's "save on this
  // device" opens the same rows for the tractate it shows. The first visit points to the settings once.
  var OFFLINE_OFFER_KEY = "shas-radar:offline-offer";
  var OFFLINE_SIZES_FILE = "/offline/sizes.json";
  var OFFLINE_MISHNAH_PARTS = ["mishnah", "bartenura", "rambam", "tosafot-yom-tov"];
  var OFFLINE_YERUSHALMI_PARTS = ["yerushalmi", "tosefta"];
  var OFFLINE_BAVLI_PARTS = ["bavli-text", "bavli-rashi", "bavli-tosafot", "bavli-steinsaltz", "bavli-english"];
  var offlineSection = document.getElementById("offline-section");
  var offlineUsed = document.getElementById("offline-used");
  var offlineDeleteAll = document.getElementById("offline-delete-all");
  var offlineDeleteStatus = document.getElementById("offline-delete-status");
  var offlineOffer = document.getElementById("offline-offer");
  var offlineProgress = document.getElementById("offline-progress");
  var offlineDialog = document.getElementById("offline-dialog");
  var offlineDialogProgress = document.getElementById("offline-dialog-progress");
  var readerOfflineBtn = document.getElementById("reader-offline");
  var offlineLists = {}; // book id -> GET /api/tractates, once loaded
  var offlineSizes = null; // static/offline/sizes.json (scripts/build_offline_sizes.py), once loaded
  var offlineDialogTractate = null; // {book, he, label} while the reader's window is open

  function offlineTractates(book) {
    if (offlineLists[book]) return Promise.resolve(offlineLists[book]);
    return networkFetch("/api/tractates?book=" + encodeURIComponent(book), {}).then(function (response) {
      if (!response.ok) throw new Error("tractates " + response.status);
      return response.json();
    }).then(function (list) { return (offlineLists[book] = book === READER_BOOK ? withPrintedDafim(list) : list); });
  }

  function loadOfflineSizes() {
    if (offlineSizes) return Promise.resolve(offlineSizes);
    return fetch(OFFLINE_SIZES_FILE).then(function (response) {
      if (!response.ok) throw new Error("sizes " + response.status);
      return response.json();
    }).then(function (sizes) { offlineSizes = sizes; return sizes; });
  }

  function aboutSize(bytes) {
    return bytes ? t(locale, "offline.about", { size: OfflineStore.formatMb(bytes) }) : "";
  }

  function tractateLabel(tractate) {
    return locale === "he" ? tractate.he : tractate.en || tractate.he;
  }

  function offlinePartName(part) { return t(locale, "offline.part." + part); }

  function offlinePartBook(part) {
    if (offlineSizes && offlineSizes.parts[part]) return offlineSizes.parts[part].book;
    return part.indexOf("bavli-") === 0 ? READER_BOOK : part === "yerushalmi" || part === "tosefta" ? part : "mishnah";
  }

  // What a part takes: whole, or for one tractate.
  function offlinePartSize(part, tractateHe) {
    var sized = offlineSizes && offlineSizes.parts[part];
    if (!sized) return 0;
    return tractateHe ? sized.tractates[tractateHe] || 0 : sized.bytes;
  }

  // A saved part is a unit: "part:<part>" whole, "<part>|<tractate>" for one tractate.
  function offlineUnit(part, tractateHe) { return tractateHe ? part + "|" + tractateHe : "part:" + part; }

  function offlinePartFromId(id) {
    var cut = id.indexOf("|");
    return cut === -1 ? { part: id.replace(/^part:/, ""), tractate: null } : { part: id.slice(0, cut), tractate: id.slice(cut + 1) };
  }

  // Every page of a Bavli tractate, from its first to its last, both sides.
  function bavliPages(range) {
    var pages = [];
    if (!range) return pages;
    for (var daf = range.first.daf; daf <= range.last.daf; daf++) {
      ["a", "b"].forEach(function (amud) {
        if (daf === range.first.daf && amud < range.first.amud) return;
        if (daf === range.last.daf && amud > range.last.amud) return;
        pages.push({ daf: daf, amud: amud });
      });
    }
    return pages;
  }

  // The API answers a part needs for one tractate: one a page in the Bavli, one a chapter elsewhere.
  function offlinePartPaths(part, tractate) {
    var paths = [];
    if (part.indexOf("bavli-") === 0) {
      var kind = part.slice("bavli-".length);
      bavliPages(tractate.pageRange).forEach(function (page) {
        var base = { book: READER_BOOK, tractate: tractate.he, daf: String(page.daf), amud: page.amud };
        if (kind === "text") {
          paths.push("/api/daf?" + new URLSearchParams(base));
          // Kinnim's and Middot's commentaries have no row of their own by daf, so they go with the text.
          (tractate.commentaries || []).forEach(function (commentary) {
            paths.push("/api/commentary?" + new URLSearchParams(Object.assign({}, base, { commentary: commentary.id })));
          });
        } else if (kind === "english") paths.push("/api/daf/translation?" + new URLSearchParams({ tractate: tractate.he, daf: String(page.daf), amud: page.amud }));
        else paths.push("/api/commentary?" + new URLSearchParams(Object.assign(base, { commentary: kind })));
      });
      return paths;
    }
    for (var chapter = 1; chapter <= (tractate.chapters || 0); chapter++) {
      if (part === "mishnah" || part === "yerushalmi" || part === "tosefta") {
        paths.push("/api/mishnah?" + new URLSearchParams({ book: part, tractate: tractate.he, chapter: String(chapter) }));
      } else {
        paths.push("/api/mishnah-commentary?" + new URLSearchParams({ tractate: tractate.he, chapter: String(chapter), commentary: part }));
      }
    }
    return paths;
  }

  // Save one choice: a part for one tractate, or for every tractate it covers.
  function saveOfflinePart(id, onProgress) {
    var choice = offlinePartFromId(id);
    var book = offlinePartBook(choice.part);
    return Promise.all([offlineTractates(book), loadOfflineSizes().catch(function () { return null; })]).then(function (loaded) {
      var covered = loaded[1] && loaded[1].parts[choice.part] ? loaded[1].parts[choice.part].tractates : null;
      var paths = ["/api/books", "/api/tractates?book=" + encodeURIComponent(book)];
      loaded[0].tractates.forEach(function (tractate) {
        if (choice.tractate ? tractate.he !== choice.tractate : covered && !covered[tractate.he]) return;
        paths = paths.concat(offlinePartPaths(choice.part, tractate));
      });
      return offlineStore.save(offlineUnit(choice.part, choice.tractate), paths, { onProgress: onProgress }).then(function (saved) {
        if (showPassageTitles()) loadSavedTractatesTitles();
        return saved;
      });
    });
  }

  function deleteOfflinePart(id) {
    return offlineStore.remove(id).then(refreshOfflineSettings);
  }

  // The browser goes on counting what was removed until the page is opened again, so from a removal on
  // the size is not shown.
  var offlineUsedStale = false;

  function renderOfflineUsed() {
    if (offlineUsedStale) return;
    offlineStore.used().then(function (bytes) {
      if (bytes === null) return;
      offlineUsed.hidden = false;
      offlineUsed.textContent = t(locale, "offline.used", { size: OfflineStore.formatMb(bytes) });
    });
  }

  var offlineSaving = 0; // downloads the visitor asked for that have not ended yet

  // Save what was ticked, one after another, with the progress shown under the button.
  function runOfflineSave(items, progress) {
    offlineSaving++;
    offlineDeleteStatus.hidden = true;
    offlineSettingsChooser.busy(true);
    offlineDialogChooser.busy(true);
    progress.hidden = false;
    var queue = items.map(function (item) {
      return { id: item.id, label: item.label, save: function (onProgress) { return saveOfflinePart(item.id, onProgress); } };
    });
    return OfflineStore.saveEach(queue, function (i, count, item, done, total) {
      progress.textContent = t(locale, "offline.savingEach", { name: item.label, n: i + 1, count: count })
        + (total ? " " + Math.round((done / total) * 100) + "%" : "");
    }).then(function (result) {
      offlineSaving--;
      offlineSettingsChooser.busy(false);
      offlineDialogChooser.busy(false);
      progress.textContent = result.failed
        ? t(locale, "offline.savedSome", { saved: result.saved, count: queue.length })
        : t(locale, "offline.savedEach", { count: result.saved });
      return refreshOfflineSettings();
    });
  }

  // A download tapped on a connection the browser names and that is not Wi-Fi asks first. Where
  // the browser doesn't tell (most but Chrome on Android), it goes ahead. Rejects on "cancel".
  function confirmWithoutWifi(items) {
    var type = OfflineStore.connectionType();
    if (!type || type === "unknown" || type === "none" || OfflineStore.onWifi()) return Promise.resolve();
    var dialog = document.getElementById("offline-wifi-confirm");
    var bytes = items.reduce(function (sum, item) { return sum + (item.bytes || 0); }, 0);
    document.getElementById("offline-wifi-confirm-text").textContent = t(locale, "offline.noWifiConfirm", { size: OfflineStore.formatMb(bytes) });
    return new Promise(function (resolve, reject) {
      function answer(yes) {
        dialog.querySelector("#offline-wifi-confirm-yes").onclick = null;
        dialog.querySelector("#offline-wifi-confirm-no").onclick = null;
        if (dialog.close) dialog.close(); else dialog.removeAttribute("open");
        if (yes) resolve(); else reject(new Error("cancelled"));
      }
      dialog.querySelector("#offline-wifi-confirm-yes").onclick = function () { answer(true); };
      dialog.querySelector("#offline-wifi-confirm-no").onclick = function () { answer(false); };
      dialog.oncancel = function (event) { event.preventDefault(); answer(false); };
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    });
  }

  function offlineChooser(prefix, progress) {
    return OfflineStore.chooser({
      summary: document.getElementById(prefix + "-selected"),
      button: document.getElementById(prefix + "-save"),
      text: function (key, vars) { return t(locale, key, vars); },
      format: function (bytes) { return aboutSize(bytes) || OfflineStore.formatMb(0); },
      formatSaved: OfflineStore.formatMb,
      onSave: function (items) {
        return confirmWithoutWifi(items).then(function () { return runOfflineSave(items, progress); });
      },
      onDelete: deleteOfflinePart,
    });
  }
  var offlineSettingsChooser = window.OfflineStore && offlineChooser("offline", offlineProgress);
  var offlineDialogChooser = window.OfflineStore && offlineChooser("offline-dialog", offlineDialogProgress);

  // A part's choice for a row: saved for this tractate, saved whole, or one to tick.
  function offlineChoice(units, part, tractateHe, label) {
    var whole = units[offlineUnit(part)];
    var own = tractateHe ? units[offlineUnit(part, tractateHe)] : null;
    if (tractateHe && whole && !own) {
      var wholeLabel = label + " (" + t(locale, "offline.whole") + ")";
      return { id: offlineUnit(part), label: wholeLabel, bytes: 0, saved: whole.bytes };
    }
    var saved = tractateHe ? own : whole;
    return { id: offlineUnit(part, tractateHe), label: label, bytes: offlinePartSize(part, tractateHe), saved: saved ? saved.bytes : null };
  }

  function offlineKindName(part) { return t(locale, "offline.kind." + part.slice("bavli-".length)); }

  // The settings: three groups that open. The Mishnah and its commentaries, the Yerushalmi and the
  // Tosefta, and the Bavli: each kind for the whole Shas, then each seder's tractates by kind.
  function renderOfflineSettings(units) {
    function row(part, label) { return { name: label, parts: [offlineChoice(units, part, null, label)] }; }
    offlineSettingsChooser.render(document.getElementById("offline-mishnah-parts"), OFFLINE_MISHNAH_PARTS.map(function (part) { return row(part, offlinePartName(part)); }));
    offlineSettingsChooser.render(document.getElementById("offline-yerushalmi-parts"), OFFLINE_YERUSHALMI_PARTS.map(function (part) { return row(part, offlinePartName(part)); }));
    offlineSettingsChooser.render(document.getElementById("offline-bavli-whole"), OFFLINE_BAVLI_PARTS.map(function (part) { return row(part, offlineKindName(part)); }));
    var seders = document.getElementById("offline-seders");
    if (!offlineSizes) return;
    if (seders.children.length !== offlineSizes.seders.length) {
      seders.textContent = "";
      offlineSizes.seders.forEach(function (seder) {
        var details = el("details", "offline-books-box");
        details.appendChild(el("summary", "", seder[0]));
        details.appendChild(el("ul", "offline-books"));
        seders.appendChild(details);
      });
    }
    var labels = {};
    (offlineLists[READER_BOOK] ? offlineLists[READER_BOOK].tractates : []).forEach(function (tractate) { labels[tractate.he] = tractateLabel(tractate); });
    offlineSizes.seders.forEach(function (seder, i) {
      offlineSettingsChooser.render(seders.children[i].querySelector("ul"), seder[1].map(function (he) {
        return {
          name: labels[he] || he,
          parts: OFFLINE_BAVLI_PARTS.filter(function (part) { return offlinePartSize(part, he); }).map(function (part) {
            return offlineChoice(units, part, he, offlineKindName(part));
          }),
        };
      }));
    });
  }

  // The reader's window: the parts of the tractate it shows, each with that tractate's size.
  function renderOfflineDialog(units) {
    if (!offlineDialogTractate) return;
    var he = offlineDialogTractate.he;
    var book = offlineDialogTractate.book;
    document.getElementById("offline-dialog-title").textContent = t(locale, "offline.dialogTitle", { name: offlineDialogTractate.label });
    var parts = book === READER_BOOK ? OFFLINE_BAVLI_PARTS : book === "mishnah" ? ["mishnah", "bartenura", "rambam", "tosafot-yom-tov"] : [book];
    offlineDialogChooser.render(document.getElementById("offline-dialog-parts"), parts.filter(function (part) {
      return !offlineSizes || offlinePartSize(part, he);
    }).map(function (part) {
      var label = book === READER_BOOK ? offlineKindName(part) : offlinePartName(part);
      var choice = offlineChoice(units, part, he, label);
      return { name: choice.label, parts: [choice] };
    }));
  }

  var offlineSearchSection = document.getElementById("offline-search");
  var offlineSearchProgress = document.getElementById("offline-search-progress");
  var offlineSearchChooser = window.OfflineStore && OfflineStore.chooser({
    summary: document.getElementById("offline-search-selected"),
    button: document.getElementById("offline-search-save"),
    text: function (key, vars) { return t(locale, key, vars); },
    format: OfflineStore.formatMb,
    formatSaved: OfflineStore.formatMb,
    onSave: function (items) {
      return confirmWithoutWifi(items).then(function () { return saveSearchBooks(items); });
    },
    onDelete: function (id) {
      return loadSavedSearch().then(function (search) { return search.remove(id); }).then(refreshOfflineSettings);
    },
  });

  function searchBookName(id) { return t(locale, "offline.searchBook." + id); }

  function saveSearchBooks(items) {
    offlineSaving++;
    offlineSearchChooser.busy(true);
    offlineSearchProgress.hidden = false;
    var queue = items.map(function (item) {
      return { id: item.id, label: item.label, save: function () { return loadSavedSearch().then(function (search) { return search.save(item.id); }); } };
    });
    return OfflineStore.saveEach(queue, function (i, count, item) {
      offlineSearchProgress.textContent = t(locale, "offline.savingEach", { name: item.label, n: i + 1, count: count });
    }).then(function (result) {
      offlineSaving--;
      offlineSearchChooser.busy(false);
      offlineSearchProgress.textContent = result.failed
        ? t(locale, "offline.savedSome", { saved: result.saved, count: queue.length })
        : t(locale, "offline.savedEach", { count: result.saved });
      return refreshOfflineSettings();
    });
  }

  function renderOfflineSearch() {
    if (!canSaveSearch) return Promise.resolve();
    return loadSavedSearch().then(function (search) {
      return search.saved().then(function (saved) {
        offlineSearchSection.hidden = false;
        offlineSearchChooser.render(document.getElementById("offline-search-parts"), Object.keys(search.sizes).map(function (id) {
          var name = searchBookName(id);
          var bytes = search.sizes[id];
          return { name: name, parts: [{ id: id, label: name, bytes: bytes, saved: saved.indexOf(id) === -1 ? null : bytes }] };
        }));
      });
    }).catch(function () { /* the group stays hidden */ });
  }

  function refreshOfflineSettings() {
    renderOfflineUsed();
    renderOfflineSearch();
    return Promise.all([
      offlineStore.units(),
      loadOfflineSizes().catch(function () { return null; }),
      offlineTractates(READER_BOOK).catch(function () { return null; }),
    ]).then(function (loaded) {
      renderOfflineSettings(loaded[0]);
      renderOfflineDialog(loaded[0]);
      document.getElementById("offline-keep-ahead-hint").textContent = (offlineSizes ? aboutSize(offlineSizes.ahead) + ". " : "")
        + t(locale, "offline.keepAheadHint");
    });
  }

  function openOfflineDialog() {
    if (!readerData || !readerData.tractate) return;
    var he = readerData.tractate.he;
    offlineDialogTractate = { book: isMishnahData(readerData) ? chapterBookOf(he) : READER_BOOK, he: he, label: tractateLabel(readerData.tractate) };
    offlineDialogProgress.hidden = true;
    offlineDialogChooser.clear();
    refreshOfflineSettings();
    if (offlineDialog.showModal) offlineDialog.showModal();
    else offlineDialog.setAttribute("open", "");
  }

  function closeOfflineDialog() {
    offlineDialogTractate = null;
    if (offlineDialog.close) offlineDialog.close();
    else offlineDialog.removeAttribute("open");
  }

  // Once, a bar points to the settings; answered or not, it is never shown again. Not on the day of the
  // first visit, which has the guide to offer: that day's date is kept until then.
  function maybeOfferOffline() {
    var today = new Date().toDateString();
    var kept = localStorage.getItem(OFFLINE_OFFER_KEY);
    if (!kept) localStorage.setItem(OFFLINE_OFFER_KEY, today);
    if (!navigator.onLine || !kept || kept === today || kept === "done") return;
    localStorage.setItem(OFFLINE_OFFER_KEY, "done");
    offlineStore.units().then(function (units) {
      if (!Object.keys(units).length) offlineOffer.hidden = false;
    });
  }

  if (offlineStore && offlineStore.supported) {
    offlineSection.hidden = false;
    readerOfflineBtn.hidden = false;
    refreshOfflineSettings();
    readerOfflineBtn.addEventListener("click", openOfflineDialog);
    document.getElementById("offline-dialog-close").addEventListener("click", closeOfflineDialog);
    offlineDialog.addEventListener("close", function () { offlineDialogTractate = null; });
    window.addEventListener(LOCALE_CHANGED_EVENT, refreshOfflineSettings);
    var showOfflineDeleted = function () {
      offlineUsedStale = true;
      offlineUsed.hidden = true;
      offlineProgress.hidden = true;
      offlineDeleteStatus.hidden = false;
      offlineDeleteStatus.textContent = t(locale, "offline.deleted");
      return refreshOfflineSettings();
    };
    offlineDeleteAll.addEventListener("click", function () {
      if (!window.confirm(t(locale, "offline.deleteConfirm"))) return;
      Promise.all([
        offlineStore.removeAll(),
        canSaveSearch ? loadSavedSearch().then(function (search) { return search.removeAll(); }) : null,
      ]).then(showOfflineDeleted);
    });
    document.getElementById("offline-offer-open").addEventListener("click", function () {
      offlineOffer.hidden = true;
      localStorage.setItem(OFFLINE_OFFER_KEY, "done");
      openAiSettings();
      offlineSection.scrollIntoView({ block: "start" });
    });
    document.getElementById("offline-offer-later").addEventListener("click", function () {
      offlineOffer.hidden = true;
      localStorage.setItem(OFFLINE_OFFER_KEY, "done");
    });
    try { maybeOfferOffline(); } catch (err) { /* no localStorage: no offer */ }
  }

  apiFetch("/api/health")
    .catch(function () {})
    .then(disarmHealthWaking);

  // Once the page has settled, keep the coming days' pages ready on the device.
  // The coming days are kept ready only when the visitor turns it on in the settings
  // ("shas-radar:keep-ahead"), because it downloads without a tap each time the page opens, and
  // by default only on Wi-Fi ("shas-radar:keep-ahead-wifi"), where the browser can tell.
  if (window.OfflineStore) {
    var keepAheadSetting = OfflineStore.keepAheadSetting({
      key: "shas-radar:keep-ahead",
      toggle: document.getElementById("offline-keep-ahead"),
      wifi: document.getElementById("offline-keep-ahead-wifi"),
      note: document.getElementById("offline-wifi-note"),
      text: function (key) { return t(locale, key); },
      run: function () { keepAheadReady(0); },
    });
    window.addEventListener(LOCALE_CHANGED_EVENT, keepAheadSetting.sync);
  }

  var initialPosition = readerPositionFromAddress();
  var initial = fromHash();
  if (initialPosition) {
    applyViewFromAddress();
    // A tab opened again has its page in the address: it goes back to the line too, unless one was linked to.
    if (!initialPosition.mishnah || initialPosition.to) bookmarks.arrive();
    openLastRead(initialPosition);
  } else if (PageRouter.isDafyomiPath(location.pathname)) openDafyomi(false);
  else if (initial) {
    applyHashFilters();
    runSearch(initial, false);
  }
  // No link and no search: open where the visitor left off, or at the first page of the Bavli.
  else {
    bookmarks.arrive();
    if (!openBookmarkFromAfar()) openLastRead();
  }
  // --- A new version while the app stayed open ----------------------------------------------------------

  var RESUME_KEY = "shas-radar:resume"; // sessionStorage: where the page was when it loaded itself again
  var GOOGLE_WINDOW_MS = 2 * 60 * 1000;

  // Something would be lost, or stopped in the middle, if the page were loaded again now.
  function pageInUse() {
    var focused = document.activeElement;
    return !!(document.querySelector("dialog[open]")
      || (focused && focused.matches("input, textarea, select"))
      || Date.now() - googleAskedAt < GOOGLE_WINDOW_MS
      || drive.state().phase === "syncing"
      || savingNow || savingSearch || offlineSaving || wakingRefs
      || activeReaderDay() // the calendar's day this page was opened for
      || searchAnswer || results.querySelector("input:checked")
      || (input.value.trim() && !lastSearchData));
  }

  function textOf(response) {
    if (!response.ok) throw new Error("not served");
    return response.text();
  }

  function watchForNewVersion() {
    if (!navigator.serviceWorker || !window.caches) return;
    var own = Array.from(document.querySelectorAll("script[src], link[rel=stylesheet]"), function (node) { return node.src || node.href; });
    var copy = window.FreshCopy.create({
      files: own.filter(function (address) { return address.indexOf(location.origin + "/") === 0 && address.indexOf("/_vercel/") === -1; }),
      saved: function (address) {
        return caches.match(address, { ignoreVary: true }).then(function (hit) { return hit ? hit.text() : null; }).catch(function () { return null; });
      },
      served: function (address) { return fetch(address, { cache: "no-cache" }).then(textOf); },
      busy: pageInUse,
      reload: function () {
        try {
          sessionStorage.setItem(RESUME_KEY, JSON.stringify({ path: location.pathname, top: window.scrollY }));
        } catch (err) {
          /* it opens at the line it remembers */
        }
        location.reload();
      },
      now: Date.now,
    });
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (name) {
      window.addEventListener(name, copy.touched, { capture: true, passive: true });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") copy.returned();
      else copy.left();
    });
  }
  window.addEventListener("load", watchForNewVersion);

  // After such a reload the text stands where it stood.
  function resumePlace() {
    var kept = null;
    try {
      kept = JSON.parse(sessionStorage.getItem(RESUME_KEY));
      sessionStorage.removeItem(RESUME_KEY);
    } catch (err) {
      return;
    }
    if (!kept || kept.path !== location.pathname) return;
    var left = 50;
    var timer = setInterval(function () {
      window.scrollTo({ top: kept.top, behavior: "instant" });
      if (!--left) clearInterval(timer);
    }, 100);
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (name) {
      window.addEventListener(name, function () { clearInterval(timer); }, { capture: true, once: true, passive: true });
    });
  }
  resumePlace();

  // --- The short guide: offered once on the first visit, and again from the settings ---------------
  // What the lessons (static/guide-lessons.js, shared by the three apps) need to know about this one.

  // A result as it looks, for a visitor who has not searched yet.
  var GUIDE_RESULT = {
    query: "קורין את שמע",
    result: {
      book: READER_BOOK, lang: "he", kind: "exact", tractate: { he: "ברכות", en: "Berakhot" }, citation: "ברכות ב׳ א", daf: 2, amud: "a",
      before: "מאימתי", match: "קורין את שמע", after: "בערבין משעה שהכהנים נכנסים",
      fullParagraph: "מאימתי קורין את שמע בערבין משעה שהכהנים נכנסים לאכול בתרומתן",
    },
  };

  function guideView(name) {
    var before = viewTabs.querySelector(".view-tab.active").dataset.view;
    var meta = pageMeta;
    if (before === name) return function () {};
    showView(name);
    if (name === "dafyomi") showDafyomi();
    return function () {
      showView(before);
      setPageMeta(meta);
    };
  }

  function guideResult() {
    if (results.querySelector(".card")) return null; // the visitor's own
    var kept = Array.from(results.childNodes);
    var typed = input.value;
    input.value = GUIDE_RESULT.query;
    results.replaceChildren(resultCard(GUIDE_RESULT.result, GUIDE_RESULT.query, { isSelected: function () { return false; } }));
    return function () {
      input.value = typed;
      results.replaceChildren.apply(results, kept);
    };
  }

  // The lessons on the reader show a page of it: where the visitor left off, loaded out of sight when they came
  // to another part of the app. It is not a page they read, and a server that sleeps is not waited for.
  var GUIDE_WAIT_MS = 5000;

  function guidePage() {
    if (readerData) return Promise.resolve();
    var meta = pageMeta;
    var before = viewTabs.querySelector(".view-tab.active").dataset.view;
    if (before !== "read") {
      guideLoading = true;
      bookmarks.arrive(false);
      openReader(null, false, false, true);
      showView(before);
      setPageMeta(meta);
    }
    var started = Date.now();
    return new Promise(function (resolve) {
      (function look() {
        if (!readerData && Date.now() - started < GUIDE_WAIT_MS) {
          setTimeout(look, 100);
          return;
        }
        if (before !== "read") setPageMeta(meta);
        resolve();
      })();
    });
  }

  // The count of times as it looks once a page is marked; the marks themselves stay as they are.
  function guideTimes() {
    if (!readerTimesEl.hidden) return null; // the visitor's own
    readerDoneBtn.setAttribute("aria-pressed", "true");
    readerDoneLabel.textContent = t(locale, "reader.doneMarked");
    readerTimesEl.hidden = false;
    drawDoneTimes(2);
    return syncDoneButton;
  }

  // The visitor's own list; with nothing saved in it yet, a saved page to show for example. The next drawing of
  // the list, from what is really kept, drops it.
  function guideSaved() {
    readerSavedEl.open = true;
    var heading = t(locale, "reader.savedHeading");
    var first = readerSavedPanel.querySelector(".reader-saved-heading");
    if (!first || first.textContent !== heading) {
      if (!readerSavedPanel.querySelector(".reader-saved-row")) readerSavedPanel.textContent = "";
      var row = el("div", "reader-saved-row");
      row.appendChild(savedTitleButton({ title: GUIDE_RESULT.result.citation + " (" + t(locale, "guide.example") + ")" }));
      row.appendChild(el("button", "reader-saved-remove", "✕"));
      readerSavedPanel.prepend(el("p", "reader-saved-heading", heading), row);
    }
    return function () {
      readerSavedEl.open = false;
      renderSavedList();
    };
  }

  // Nothing in it takes the focus, or a phone would open its keyboard under the guide.
  function guideWindow(dialog, open) {
    dialog.inert = true;
    open();
    return function () {
      dialog.close();
      dialog.inert = false;
    };
  }

  // The guide can be reached from the settings that the chat opened: the chat makes room for it, with what was
  // written in it, and comes back when the guide ends.
  var chatWaits = false;

  function putChatAway() {
    if (!chatDialog.open) return null;
    chatWaits = true;
    chatDialog.close();
    return function () {
      chatWaits = false;
      showChatDialog(true);
    };
  }

  window.GuideLessons.create({
    page: guidePage,
    putAway: putChatAway,
    view: guideView,
    showTimes: guideTimes,
    showResult: guideResult,
    showSaved: guideSaved,
    hasKey: function () { return savedKeyCount() > 0; },
    showDownloads: function () { return guideWindow(offlineDialog, openOfflineDialog); },
    showChat: function () {
      var unit = readerPageEl.querySelector(READER_UNIT);
      return guideWindow(chatDialog, function () {
        if (chatWaits) showChatDialog(true); // a new chat would take the place of the one that waits
        else openFreeChat(unit ? aiPassage(unit) : "");
      });
    },
    storage: function () { return localStorage; },
    // "tour-seen" is from the first of these guides: who saw one is not asked again.
    keys: { seen: "shas-radar:tour-seen", tried: "shas-radar:guide-tried", stopped: "shas-radar:guide-stopped" },
    text: function (key, vars) { return t(locale, key, vars); },
    unitSelector: READER_UNIT,
    calendar: {
      view: "dafyomi",
      day: function () { return document.getElementById("calendar-day"); },
      cycle: function () { return calendarCycleEl; },
      reminder: document.getElementById("daily-reminder-card"),
    },
    tabs: readerViewGroup,
    pageForm: "guide.settings.pageForm",
    install: {
      get hidden() { return ["inside", "installed"].indexOf(installOffer.state()) >= 0; },
      text: isIOS() ? "guide.install.ios" : "guide.install.generic",
    },
    menuPicture: readerMenu.picture,
    noteLabel: "reader.noteTitle",
    // Not a link to a page, nor a way back from Az Kavanu.
    atHome: function () { return (!location.hash || location.hash === "#") && !location.search && location.pathname === "/"; },
  });

})();
