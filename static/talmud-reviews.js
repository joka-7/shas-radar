/*
 * "Gemara with reviews": the Talmud, a daf on every weekday, with its reviews built in. The schedule is a
 * formula, so no server and no file of months is needed.
 *
 * Twenty dapim are learned over four weeks and reviewed over the weekdays of the fifth. On a weekday the dapim
 * of the weekday before are gone over first. Friday and Shabbat go over what the week held. What is left at the
 * end of a tractate joins the 20 dapim before it, and their review starts on the next weekday.
 *
 * It is the order Az Kavanu shows (packages/core/src/talmudReviews.ts there): a rule changed in one app has to
 * be changed in the other, or the two show different dapim for the same day.
 *
 * Pure functions with no browser dependency, so they run under Node (`node --test tests/static/*.test.js`).
 */
(function (root) {
  "use strict";

  var BLOCK_DAPIM = 20;
  var WEEKDAYS = 5;
  var DAY_MS = 86400000;
  // The order many study together: Sanhedrin 2 was on this Sunday.
  var ORDER_START = "2026-10-11";
  var FIRST_TRACTATE = "Sanhedrin";

  // The tractates in the order they are studied, each with its first and last daf, as app/dafyomi.py has them.
  var TRACTATES = [
    ["ברכות", "Berakhot", 2, 64], ["שבת", "Shabbat", 2, 157], ["עירובין", "Eruvin", 2, 105],
    ["פסחים", "Pesachim", 2, 121], ["שקלים", "Shekalim", 2, 22], ["יומא", "Yoma", 2, 88],
    ["סוכה", "Sukkah", 2, 56], ["ביצה", "Beitzah", 2, 40], ["ראש השנה", "Rosh Hashanah", 2, 35],
    ["תענית", "Taanit", 2, 31], ["מגילה", "Megillah", 2, 32], ["מועד קטן", "Moed Katan", 2, 29],
    ["חגיגה", "Chagigah", 2, 27], ["יבמות", "Yevamot", 2, 122], ["כתובות", "Ketubot", 2, 112],
    ["נדרים", "Nedarim", 2, 91], ["נזיר", "Nazir", 2, 66], ["סוטה", "Sotah", 2, 49],
    ["גיטין", "Gittin", 2, 90], ["קידושין", "Kiddushin", 2, 82], ["בבא קמא", "Bava Kamma", 2, 119],
    ["בבא מציעא", "Bava Metzia", 2, 119], ["בבא בתרא", "Bava Batra", 2, 176], ["סנהדרין", "Sanhedrin", 2, 113],
    ["מכות", "Makkot", 2, 24], ["שבועות", "Shevuot", 2, 49], ["עבודה זרה", "Avodah Zarah", 2, 76],
    ["הוריות", "Horayot", 2, 14], ["זבחים", "Zevachim", 2, 120], ["מנחות", "Menachot", 2, 110],
    ["חולין", "Chullin", 2, 142], ["בכורות", "Bekhorot", 2, 61], ["ערכין", "Arakhin", 2, 34],
    ["תמורה", "Temurah", 2, 34], ["כריתות", "Keritot", 2, 28], ["מעילה", "Meilah", 2, 22],
    ["קנים", "Kinnim", 23, 25], ["תמיד", "Tamid", 26, 33], ["מידות", "Middot", 34, 37],
    ["נדה", "Niddah", 2, 73],
  ].map(function (row) {
    return { he: row[0], en: row[1], first: row[2], count: row[3] - row[2] + 1 };
  });

  // Tractates studied as one: one shorter than a block joins the one before it.
  var VOLUMES = TRACTATES.reduce(function (volumes, tractate) {
    if (volumes.length && tractate.count < BLOCK_DAPIM) volumes[volumes.length - 1].push(tractate);
    else volumes.push([tractate]);
    return volumes;
  }, []);

  function volumeSize(volume) {
    return volume.reduce(function (sum, tractate) { return sum + tractate.count; }, 0);
  }

  // --- The days of a volume. A run is {from, to}, in dapim counted from the volume's first, which is 1. ---

  function runSize(run) {
    return run.to - run.from + 1;
  }

  // A run in whole dapim over `days`, as evenly as it goes, the larger parts first.
  function split(run, days) {
    var small = Math.floor(runSize(run) / days);
    var larger = runSize(run) % days;
    var parts = [];
    for (var from = run.from, i = 0; i < days; i++) {
      var size = small + (i < larger ? 1 : 0);
      parts.push({ from: from, to: from + size - 1 });
      from += size;
    }
    return parts;
  }

  // The weekdays the last block is reviewed over when `left` dapim joined it: the rest of the week it ends in
  // and one more week, or two where one would take more than four dapim a day.
  function closingReviewDays(left) {
    var oneMoreWeek = (WEEKDAYS - (left % WEEKDAYS)) % WEEKDAYS + WEEKDAYS;
    return left <= 8 && BLOCK_DAPIM + left <= 4 * oneMoreWeek ? oneMoreWeek : oneMoreWeek + WEEKDAYS;
  }

  // The dapim of a role on a week's days, which always follow one another, as one run; null when it has none.
  function weekRun(week, role) {
    var days = week.filter(function (day) { return day.role === role; });
    return days.length ? { from: days[0].run.from, to: days[days.length - 1].run.to } : null;
  }

  // What Friday and Shabbat go over: both the week's dapim; in a week of review, half of the reviewed ones each,
  // after any new ones, which both go over.
  function weekendDays(week) {
    var fresh = weekRun(week, "new");
    var reviewed = weekRun(week, "review");
    var halves = reviewed ? split(reviewed, 2) : [null, null];
    return halves.map(function (half) { return { role: "week", fresh: fresh, reviewed: half }; });
  }

  // Every day of a volume, from a Sunday, in whole weeks: {role: "new" or "review", run, previous}, or the
  // weekend's {role: "week", fresh, reviewed}.
  function buildDays(count) {
    var left = count % BLOCK_DAPIM;
    var blocks = Math.max(1, Math.floor(count / BLOCK_DAPIM));
    var days = [];
    var previous = null;
    for (var block = 0; block < blocks; block++) {
      var closing = block === blocks - 1 && left > 0;
      var dapim = { from: block * BLOCK_DAPIM + 1, to: closing ? count : (block + 1) * BLOCK_DAPIM };
      var weekdays = split(dapim, runSize(dapim)).map(function (run) { return { role: "new", run: run }; })
        .concat(split(dapim, closing ? closingReviewDays(left) : WEEKDAYS).map(function (run) { return { role: "review", run: run }; }));
      weekdays.forEach(function (day) {
        day.previous = previous;
        previous = day.run;
      });
      for (var i = 0; i < weekdays.length; i += WEEKDAYS) {
        var week = weekdays.slice(i, i + WEEKDAYS);
        days = days.concat(week, weekendDays(week));
      }
    }
    return days;
  }

  var daysByCount = {};
  function volumeDays(volume) {
    var count = volumeSize(volume);
    if (!daysByCount[count]) daysByCount[count] = buildDays(count);
    return daysByCount[count];
  }

  // --- A date in the order ---

  function dayNumber(iso) {
    return Math.round(Date.parse(iso + "T00:00:00Z") / DAY_MS);
  }

  // A run of a volume as dapim to open: [{tractate: {he, en}, from, to}], one for each tractate it touches.
  function toDapim(volume, run) {
    var before = 0;
    var dapim = [];
    volume.forEach(function (tractate) {
      var from = Math.max(run.from - before, 1);
      var to = Math.min(run.to - before, tractate.count);
      if (from <= to) {
        dapim.push({ tractate: { he: tractate.he, en: tractate.en }, from: tractate.first + from - 1, to: tractate.first + to - 1 });
      }
      before += tractate.count;
    });
    return dapim;
  }

  function place(date) {
    var at = VOLUMES.findIndex(function (volume) { return volume[0].en === FIRST_TRACTATE; });
    var index = dayNumber(date) - dayNumber(ORDER_START);
    if (!(index >= 0)) return null;
    var before = null;
    for (;;) {
      var days = volumeDays(VOLUMES[at]);
      if (index < days.length) return { volume: VOLUMES[at], index: index, day: days[index], before: before };
      index -= days.length;
      before = VOLUMES[at];
      at = (at + 1) % VOLUMES.length; // after Niddah, Berakhot again
    }
  }

  // The dapim of the weekday before; on a volume's first day, those of the last Thursday of the volume before it.
  function previousDapim(placed) {
    if (placed.day.previous) return toDapim(placed.volume, placed.day.previous);
    if (!placed.before) return [];
    var days = volumeDays(placed.before);
    return toDapim(placed.before, days[days.length - 3].run);
  }

  /*
   * What a date holds, or null before the order began:
   *   dapim: what names the day, [{tractate: {he, en}, from, to}]
   *   parts: what is studied, in order, [{role, dapim}]. `previous`: the dapim of the weekday before. `new` and
   *   `again`: the new daf, and going over it. `review`: a review day's own. `weekNew`: the week's new dapim, in a
   *   week that has reviewed ones too. `week`: the week's dapim.
   */
  function dayOn(date) {
    var placed = place(date);
    if (!placed) return null;
    var day = placed.day;
    var parts = [];
    function add(role, dapim) {
      if (dapim.length) parts.push({ role: role, dapim: dapim });
    }
    if (day.role === "week") {
      if (day.fresh) add(day.reviewed ? "weekNew" : "week", toDapim(placed.volume, day.fresh));
      if (day.reviewed) add("week", toDapim(placed.volume, day.reviewed));
      return { date: date, dapim: parts.reduce(function (all, part) { return all.concat(part.dapim); }, []), parts: parts };
    }
    var own = toDapim(placed.volume, day.run);
    add("previous", previousDapim(placed));
    add(day.role, own);
    if (day.role === "new") add("again", own);
    return { date: date, dapim: own, parts: parts };
  }

  // A month ("2027-01") as the calendar's other cycles give it: {month, days}.
  function month(key) {
    var days = [];
    for (var time = Date.parse(key + "-01T00:00:00Z"); new Date(time).toISOString().slice(0, 7) === key; time += DAY_MS) {
      var day = dayOn(new Date(time).toISOString().slice(0, 10));
      if (day) days.push(day);
    }
    return { month: key, days: days };
  }

  var api = { dayOn: dayOn, month: month, tractates: TRACTATES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TalmudReviews = api;
})(typeof window !== "undefined" ? window : globalThis);
