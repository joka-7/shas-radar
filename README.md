<img src="static/icons/icon-192.png" alt="" width="88">

# Shas Radar — search the Talmud for words, names, and phrases

A mobile-first Hebrew/Aramaic web app for searching the entire Babylonian
Talmud (ש״ס) for a word, name, or phrase, and reading it in **context** — a
configurable number of words before and after each match, with the option to
expand to the full surrounding paragraph. Every result carries an authoritative
citation (tractate, daf, amud) and a direct link to that page on Sefaria.

Same architecture as [פסוק לשם](https://github.com/joka-7/ot-va-ot), its sister
project for Tanakh verses: one small FastAPI service, API and UI on the same
origin, the whole corpus bundled locally so the running app never touches the
network.

```
┌── static/ ────────────┐        ┌── app/ ──────────────────┐
│  index.html           │  same  │  main.py    HTTP API      │
│  styles.css           │◄──────►│  search.py  matching, KWIC│
│  app.js, i18n.js       │ origin │  corpus.py  index         │
└───────────────────────┘        │  hebrew.py  normalization │
                                 └──────────┬────────────────┘
                                            │ loaded once at boot
                                 ┌──────────▼────────────────┐
                                 │ data/shas.json.gz   5.1MB │
                                 │ ~1.86M words, 37 tractates│
                                 └───────────────────────────┘
```

## Quick start

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open <http://127.0.0.1:8000>. That's the whole setup — the corpus is already
in the repository, and running the app needs no Node at all: the committed
`static/vendor/model-picker/` bundle is checked in like any other static
asset (see "Frontend build step" below for the one piece that *is* built).

### On your phone, over the local network

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Find your machine's LAN address and open `http://<that-address>:8000` on the
phone, with both devices on the same Wi-Fi:

```bash
hostname -I | awk '{print $1}'          # Linux
ipconfig getifaddr en0                  # macOS
```

## How the Talmud is packaged and loaded

| | |
| --- | --- |
| **Text** | The William Davidson Edition (Vilna pagination), niqqud-vocalized |
| **Source** | [Sefaria's public export](https://github.com/Sefaria/Sefaria-Export) |
| **License** | CC-BY-NC — credit required, non-commercial use only (Sefaria records Menachot and Chullin as "unknown") |
| **Size** | 37 tractates (all of Shas with Gemara), ~1.86M words, 5.1 MB gzipped |
| **Packaging** | One gzipped JSON at `data/shas.json.gz`, committed to the repo |
| **Loading** | Read and indexed once at process start, then held in memory |

`scripts/build_dataset.py` is what produced that file. It's a **build-time**
tool, not part of the running app — run it only to refresh the corpus:

```bash
python scripts/build_dataset.py
```

Because the data is committed, the running application never makes a network
call and a fresh clone works offline.

### Rashi under each Bavli result

When `rashi` is enabled, every Bavli result gets a "Rashi on this page"
section. Opening it fetches Rashi's comments on the result's page (daf and
amud) from `/api/commentary` and links to that page's Rashi on Sefaria. It
shows all of the page's comments, not only the one on the matched sentence.

### Steinsaltz beside a page

Steinsaltz's Hebrew commentary on every Bavli tractate (the William Davidson
edition's, from Sefaria, CC-BY-NC, the same license as the Gemara text) is shown
beside the page in the reader. Unlike Rashi it is **not searchable**, so it has no
word index and is cheap to hold: it ships as `data/steinsaltz.zip` (12 MB), one
member per tractate, and `app/commentary_store.py` reads a tractate when a page of
it is first asked for and keeps the last four. Measured on the real server process,
it adds about 26 MB on top of all five books (392 MB to 418 MB). Enable it with
`ENABLED_COMMENTARIES=steinsaltz,tosafot` (unset means none); `GET /api/commentary` takes
`commentary=steinsaltz`, and `GET /api/books` lists each book's `commentaries`.

Its paragraphs are numbered like the Gemara's, and it bolds the Gemara words it
quotes (`<b>`), which the reader shows. On 98.2% of pages (5,252 of 5,349) it has
exactly as many paragraph slots as the Gemara. On the other 97, each off by one,
the response says `aligned: false` and the reader shows its comments as one
"on the whole page" button rather than under paragraphs that may be the wrong
ones. That check was made when this was built, against the whole of Sefaria's
export; the 98.2% is not kept as a test. Rebuild the file with
`python scripts/build_dataset.py --book steinsaltz`.

### Tosafot beside a page

Tosafot on 36 Bavli tractates (every one but Tamid), from Sefaria's Vilna edition:
Public Domain, except Sanhedrin, whose only Hebrew text is typed in on Wikisource
(CC-BY-SA, credited on that tractate). It is held the same way as Steinsaltz:
`data/tosafot.zip` (5 MB), a tractate at a time, not searchable. Tosafot is numbered
like Rashi, by the Gemara line a comment follows, so it goes under that paragraph.
No comment's line is past the last paragraph of its page (checked across all 5,150
pages with Tosafot when this was built; not kept as a test). The source marks the
opening words (the "dibbur hamatchil") bold in some places only, so the reader
bolds the words before the first dash (within the first 90 characters) of a comment
that has no bold at all; it does not check that they really are the opening words. With both commentaries
enabled and every tractate of both read, the server process reached about 425 MB.
Rebuild the file with `python scripts/build_dataset.py --book tosafot`.

### The Gemara in English

When the page is not in Hebrew, the reader offers a **Hebrew | English** switch above the text (kept in
`localStorage`, reset when the interface language changes) and, when English is chosen, lays the William
Davidson Edition's English (Koren, CC-BY-NC) over each paragraph of a Gemara page, instead of the Hebrew.
A search result carries `segment`, the paragraph's index on its page, so in English the card shows that
paragraph's English under the Hebrew match. It ships as `data/gemara-en.zip` (all 37
tractates, 11 MB), a member per page whose list has one string for each Hebrew paragraph of that page
(`python -m scripts.build_gemara_english`; `tests/test_gemara_translation.py` checks every page
lines up with `data/shas.json.gz`). `GET /api/daf/translation` reads one page of it and keeps
nothing in memory, as the server runs close to its limit. The commentaries (Steinsaltz, Rashi,
Tosafot) stay Hebrew: Sefaria's English for them is a few percent of the text. Outside the Hebrew interface the search can look in the English too: a "Search in" switch (Hebrew | English, Bavli only) sends `lang=en` to `/api/search`. `app/gemara_search.py` builds, on first use, one SQLite FTS5 file (about 24 MB, in the system's temporary directory, rebuilt when `data/gemara-en.zip` changes) and each query reads it from disk, so it holds no memory (porter stemming, so "love" also finds "loves"; several words are a phrase; comma separates terms). A result is the English paragraph with its words around the match, plus the Hebrew paragraph and citation, and carries `"lang": "en"`.

### The Mishnah in the reader

The tractate list in the Read tab has two groups of sedarim: **בבלי** and **משנה** (where the server has
the Mishnah). Choosing a Mishnah tractate turns the second picker from daf into **chapter**, hides the
side buttons, the page layout and the printed scan (a mishnah has none), and shows the chapter's
mishnayot, numbered, with the same save, download and done buttons. The chapter is in the address
as `/mishnah/<tractate>/<chapter>` and is kept as the last place read like a daf. It comes from
`GET /api/mishnah` (`chapter_text` in `app/reader.py`).

The **פירושים** menu in Mishnah mode lists three commentaries, shown as a note under each mishna they
explain: **Bartenura** (on at first), **Rambam** and **Tosafot Yom Tov** (`app/mishnah_commentary.py`,
`GET /api/mishnah-commentary`; built by `scripts/build_mishnah_commentaries.py`, one zip each under
`data/`). Sefaria indexes these by chapter, mishna and comment, so they line up with the Mishnah text
exactly. Bartenura is CC-BY-NC (its only Hebrew version on Sefaria, credited on the page); the other two
are Public Domain. Bartenura lacks Pirkei Avot and Mikvaot, which have no version under an allowed
license. Yachin and Boaz are left out: Sefaria indexes them by chapter and comment number only, so they
cannot be placed under a mishna. The Mishnah's ticks are kept apart from the Bavli's. `ENABLED_MISHNAH_COMMENTARIES`
(comma-separated ids) chooses which are served; unset means all three.

### Reading a page

The **Read** tab opens one page of the Bavli (a daf side) to read straight
through: pick a tractate, daf and side, or step with the previous/next page
buttons, the left and right arrow keys (toward the button: with Hebrew, left is next), or a swipe (as a
book turns: with Hebrew, swiping right is next; not while typing, choosing, with a dialog open, or selecting text, and not over the page layout, where a sideways drag scrolls the page). A "פירושים" dropdown ticks the commentaries to show: Rashi (on by
default), Steinsaltz and Tosafot, each when enabled. While the server is waking, the
pickers read "Loading…" and the page shows a placeholder instead of empty boxes. The page is in the URL path (`/daf/<tractate>/<daf>/<a|b>`, `/mishnah/…`, `/dafyomi`; old `#/daf/…` links are rewritten to it on load by `static/router.js`; the share button adds `?view=<tab>`, which applies to that visit only),
so it can be linked to and the back button steps between pages. The last page
read is kept in `localStorage`, and the Read tab reopens it. Opening the site with no link or search lands there too:
on the last page read, or Berakhot 2a for a first visit. The copy of the page kept on the
device is drawn at once, also when the address already names it, so a sleeping server does
not leave a blank page; the live page replaces it when the server answers. Each Bavli search
result has an "Open in reader" link to its page. The text comes from
`GET /api/daf`; the other books are not numbered by daf, so they have no reader
yet.

Four tabs above the page, in this order (the choice of view is remembered): with niqqud, Steinsaltz, no niqqud,
and "צורת הדף", the printed page. The settings choose what the last one opens (`shas-radar:printed-page`, on this
device): the scan, shown in the reader (the default), or HebrewBooks' PDF of the page, in a new tab. A page that
has only one of the two opens that one (`syncPrintedPageTab` in `static/app.js`).


- **With niqqud** (default): the vocalized text a paragraph at a time. A
  paragraph that has Rashi gets a "Rashi (n)" button that opens his comments on
  it, and one that has Steinsaltz or Tosafot gets a button for it, for each ticked
  commentary. Where Steinsaltz does not line up with the paragraphs, its comments are
  one block at the top of the page, with a line saying why. Rashi's line number is taken as the paragraph number. That was checked
  against the data once, when this was built (it is not kept as a test): of the
  comments whose opening words can be found on the page, nearly all (about 98%)
  are in the paragraph their line names, so a comment can occasionally sit under
  a neighbouring paragraph.
- **Steinsaltz**: Steinsaltz's commentary alone, a paragraph at a time with the
  Gemara words he quotes in bold; the Gemara text itself is not repeated, and the
  dropdown is hidden. Its tab appears only where the server has Steinsaltz.
- **צורת הדף**, as an image (the scan): the page as the Romm press printed it in Vilna (1880–86), as an image from
  `manuscripts.sefaria.org/vilna-romm/` (the National Library of Israel's scan, which it records as
  public domain, served by Sefaria; the address is built in `scanUrl` in `static/app.js`). Tapping
  the image opens it full size; the dropdown is hidden. Niddah has no scan, so its
  tab opens the PDF; Kinnim and Middot are shown from the Bomberg print (`manuscripts.sefaria.org/bomberg/`); a page whose image is missing shows a message with a link to the PDF. The image is the one place the page loads from a
  host other than this app's.
- **ללא ניקוד** (the page layout, צורת הדף): the Gemara
  without niqqud as one running text in the middle, with Rashi and, if ticked, Tosafot wrapped
  around it the way the Vilna print sets them, drawn by the vendored
  [daf-renderer](static/vendor/daf-renderer/README.md) (MIT; its Mekorot fonts are OFL).
  The page is as wide as the reader, between 600 and 900 px; on a narrow phone it is wider than
  the screen, so it scrolls sideways and a hint suggests turning the phone. On amud a Rashi is
  to the right of the Gemara and Tosafot to its left; on amud b the other way round.
  All three columns have no niqqud and none of the modern punctuation of
  the William Davidson edition (comma, period, semicolon, `?`, `!`, dashes, and the quotation
  marks round a quoted verse or phrase); the colon, geresh and gershayim inside an
  abbreviation (as in ע״ג) stay, because the print uses them. Rashi's opening words
  are not bold as in the print, since the data does not mark them, so they run on
  into the explanation. Steinsaltz is not shown in this view (it is a modern
  explanation, not part of the printed page).

### Coming from Az Kavanu

Az Kavanu's link to a day's daf carries `?kavanu=<track>&day=<date>`. The page keeps that for the
tab only (`sessionStorage`) and drops it from the address; while it is kept the reader shows a
"Done · back to Az Kavanu" button. It marks only what the day held: its mishnayot, each with a check mark beside its number that a press clears (`static/learned-mishnayot.js`; the chapter itself is never marked, by its "learned" button either), both sides of its daf, or one side when the link says so (`&side=1`, Amud Yomi). It then opens
`window.KAVANU_BASE` (`static/config.js`, a fixed address, never one taken from a link) with
`#done=<track>&day=<date>`. A link whose track or day is not well formed is ignored. The way back is offered only on the page (or the dapim its link names) Az Kavanu sent the visitor to. Learned marks are synced by Google Drive when it is connected. Under every page, a folded "עוד ללימוד באפליקציות ובאתרים" lists apps and sites that go further with the same text, as external links that open in a new tab (fixed in `static/app.js`, `STUDY_LINKS`): for a Mishnah chapter the Kehati and Steinsaltz Mishnah/Tanakh apps, for a daf the two Daf Yomi app and site links; both also list Sefaria's site and app. The settings dialog also lists the author's other apps (Ot va-Ot and Az Kavanu) as links that open in a new tab; their addresses are in `static/index.html`. Above a search's results, "Search the Tanakh too" and "Search halakhah and thought too" open Ot va-Ot (`#t=<term>`) and Helech va-Ruach (`#q=<term>`) in a new tab, which run the search on arrival (addresses: `OT_VA_OT_BASE`, `HELECH_BASE` in `static/config.js`); only the first of several comma-separated terms is carried over. In a search's results the count of matches with a prefix letter is a button: it opens those matches below the exact ones (they come after every exact match, often past the first page), as a list with its own "show more", and the main list stops short of them. A grid button in the header opens a menu of the author's other apps, copied from the settings dialog's list (`#settings-apps`) each time it opens.

### Shekalim, Kinnim and Middot, and Nazir 33b

The Daf Yomi reads three tractates that have no Bavli: Shekalim (Yerushalmi), and Kinnim and Middot (Mishnah
alone). The printed Shas gives them dafim, so the reader's tractate list has them too, each after the tractate it
follows in print. Their pages are in `data/printed-dafim.json.gz`, which `python -m scripts.build_printed_dafim`
lays out from the Yerushalmi's and the Mishnah's datasets (the script says where the division into pages is from).
A page that begins inside a mishnah or a segment shows it whole, so it is on both pages. Kinnim and Middot
have the Mishnah's commentaries and titles; Shekalim has text only, and no scan. A search finds
their words in the Mishnah and the Yerushalmi, where the same text is, and not in the Bavli.

Nazir 33b is all Tosafot in the Vilna print. It opens as a page that says so, with a button to 34a.

### The calendar: Daf Yomi, Mishna Yomi, Yerushalmi Yomi and three more cycles

The **לוח שנה** tab shows a month of one of the worldwide cycles, chosen with a **גמרא | משנה | ירושלמי** toggle
(the choice is kept; before one, it follows the book last read). A second toggle, **לועזי | עברי**, chooses
which months the grid is made of: the Gregorian ones (each day shows its Hebrew date beside it), or the Hebrew
ones, such as כסלו תשפ״ז (each day shows its Gregorian date beside it, and the arrows step a Hebrew month).
A Hebrew month spans two Gregorian ones, so its page is made of two months of the cycle. The Hebrew dates and
month names come from the browser's own calendar data, so they need no server.

- **Gemara, Daf Yomi** (`app/dafyomi.py`, `GET /api/dafyomi`): one daf a day from the cycle's fixed
  start date, checked against `@hebcal/learning` over a whole cycle. A day shows done once both sides
  of its daf are marked with the reader's done button. The cycle also reads Shekalim, Kinnim and
  Middot, which have no Bavli; they open by daf like the rest (see "Shekalim, Kinnim and Middot" above).
- **Mishnah, Mishna Yomi** (`app/mishnayomi.py`, `GET /api/mishnayomi`): two mishnayot a day for 2,096
  days, from Berakhot 1:1 on 2021-12-25, the same cycle since at least 2017. Its table
  (`data/mishnayomi.json`) is the cycle's own: it counts some chapters' mishnayot differently from the
  Mishnah text here (4,192 against 4,187), so a day's refs are the cycle's, and a tap opens that
  chapter in the reader. Rebuild the table with `npm install --no-save @hebcal/learning` and
  `node scripts/build_mishnayomi.mjs`. A Mishna Yomi day is two mishnayot, not a whole chapter, so it is marked only in the calendar (below). Opening one in the reader (from the calendar, or a link such as `/mishnah/<tractate>/<chapter>/<mishna>-<chapter>:<mishna>`) marks those mishnayot and hides the rest of the chapter behind a "show the whole chapter" button; a day that runs into the next tractate is marked to the end of the first. A day opened from the calendar (Bavli, Mishnah or Yerushalmi; a Yerushalmi day on Sefaria has none) also shows a button "Review yesterday's study" (`#reader-day-switch`, `static/app.js`, `startReaderDay`): it opens the nearest earlier day of the same cycle that has a page, and then reads "Back to today's study"; the button goes away once the reader leaves the two days' pages. On a screen 1000 px or wider the selected day's card sits beside the month (`static/styles.css`) instead of below it. A link that names several dafim (`/daf/<tractate>/<daf>/<a|b>-<last daf>`, from an Az Kavanu session of more than one daf) opens the first and says at the top which dafim today covers, for as long as the visitor steps within them.

- **Yerushalmi Yomi** (`app/yerushalmiyomi.py`, `GET /api/yerushalmiyomi`): one daf a day of the Jerusalem
  Talmud. The schedule is not a formula, so its days are copied from Sefaria's calendar into
  `data/yerushalmi-yomi.json` (2022-02-01 to 2030-12-31; Tisha B'Av and the other days the cycle rests are
  `null`) with `python -m scripts.build_yerushalmi_yomi`, which only fetches the days missing from the
  file. Each day names the tractate and daf and gives its stretch of text as `chapter:halakhah:segment`,
  the shape of this app's Yerushalmi text. The day's button opens that halakhah in the reader (on
  Sefaria where the server has no Yerushalmi); "learned" is marked in the calendar only.
- **Perek Yomi, Pirkei Avot, Daf-a-Week and Dirshu's Amud Yomi** (`app/hebcalcycles.py`, `GET /api/perekyomi`,
  `/api/avot`, `/api/dafweekly`, `/api/amudyomi`): a chapter of the Mishnah a day; the chapters of Pirkei Avot on the
  Shabbatot between Pesach and Rosh Hashana; one daf of the Bavli a week (every day
  of the week shows that week's daf); one amud of the Bavli a day. They are copied as `@hebcal/learning`
  answers them into `data/hebcal-calendars.json` (2025-01-01 to 2031-12-31) with
  `node scripts/build_hebcal_calendars.mjs` (`npm install --no-save @hebcal/learning` first). The
  calendar picks its cycle from one list (`#calendar-cycle`), as the other apps do; a day opens at its page in the reader (an amud day on its amud), and "learned" is
  marked in the calendar only. Their months ship as `static/calendar-dafweekly.json`,
  `calendar-amudyomi.json`, `calendar-perekyomi.json` and `calendar-avot.json`; they are not in the service worker's install
  list, so they are kept for offline use once they have been opened.
- **Gemara with reviews** (`static/talmud-reviews.js`): a daf on every weekday with its reviews built in, in the order
  Az Kavanu shows (Sanhedrin 2 on 2026-10-11). It is in the list only when it is switched on in the settings
  (`shas-radar:reviews-cycle`, off by default). The page works its days out itself, so it needs neither the API nor a
  file of months. A day has several parts (the previous dapim, the new daf, going over it), each on a row of its own
  with a button that opens it (`#calendar-day-parts`), and one "learned" mark, kept in the calendar only.

**Saved for use with no network, on the visitor's tap.** The settings' "שימוש בלי אינטרנט"
section lists each kind of content on a row of its own, with its size before it is tapped
(`static/offline/sizes.json`, from `python -m scripts.build_offline_sizes`;
`tests/test_offline_sizes.py` checks it is current): the Mishnah, Bartenura, the Rambam, Tosafot Yom
Tov, the Yerushalmi and the Tosefta whole, and the Bavli's Gemara, Rashi, Tosafot, Steinsaltz and
English for the whole Shas or by seder and tractate. The ones ticked are saved by one button, as
the API answers each page or chapter; switches that only change behaviour sit apart under
"download settings". The reader's "save on this device" opens the same rows for the tractate it
shows, and a bar points to the settings once, on a later day than the first visit. Nothing is
saved without a tap. `static/offline-store.js` (shared with helech-va-ruach and ot-va-ot) does the
saving: six requests a second, a 404 skipped, a 429 or gateway error retried; the answers go into
the `shas-radar-offline-v1` cache under the request with its query sorted, which the service worker
never clears, and the browser is asked to keep it. A saved answer opens at once and the server is asked for it
again behind it, to refresh the copy for the next time; what is on screen stays. A search in a saved
book is answered by the device when the server fails or takes over four seconds
(`static/saved-first.js`, shared by the three apps). Each row shows its size once saved, with a delete; the section shows what the
site uses on the device and a delete-all.

**Shipped with the page.** Both calendars' months for 2021 to 2031 are files served with the page,
`static/calendar-bavli.json`, `static/calendar-mishnah.json` and `static/calendar-yerushalmi.json` (and the three above), each
mapping `YYYY-MM` to exactly what the API answers for it, so the calendar paints on a first visit
while the server is asleep or unreachable. Only a month outside them asks `/api/dafyomi` or
`/api/mishnayomi`, and those answers are kept in `localStorage` as before. Rebuild them with
`python -m scripts.build_calendar` (`tests/test_build_calendar.py` checks they equal the API).

**Ready on the device.** When the visitor turns on "הורדה אוטומטית של הימים הקרובים" in the settings (`shas-radar:keep-ahead`, off by default; with "רק כשיש Wi-Fi", `shas-radar:keep-ahead-wifi`, on by default, it runs only where the browser reports Wi-Fi or ethernet, which only Chrome on Android does, so on an iPhone it does not run until that box is cleared), three seconds after the page loads the pages of the next seven days (both sides of each Daf Yomi daf, and the chapter of each Mishna Yomi mishna; up to 40) are fetched in the background, one at a time, and kept in IndexedDB as `ahead` items, apart from the recent pages and from saved ones (pages no longer in those days are dropped, and Data Saver skips it) The pages themselves are also files served with the page, `static/pages/` (`index.json` and 13 bundles, about 8 MB, 2.5 MB gzipped), each page the same as `/api/mishnah` or `/api/daf` answers: every chapter of the Mishnah, one bundle a seder, and the dafim the Daf Yomi cycle reaches in the 240 days after the build, one bundle a tractate. The run reads them first and asks the API only for a page they lack, so after one visit the coming days are on the device even if the server never wakes. The Bavli is too big to ship whole, so build again to move the window on: `python -m scripts.build_pages` (`tests/test_build_pages.py` checks the files equal the API). If the server is still waking and the requests fail, the run is tried again after 15 s, 30 s, 1 min, 1 min, 2 min and 2 min while the page stays open.. A day's "open in the reader" draws that copy at once, so it opens even while the server sleeps. The first time it stores anything, the page also asks the browser once to keep this site's storage (`navigator.storage.persist()`) so it is not cleared when space runs short; the browser may refuse.

Tapping a day selects it (today is selected at first) and a bar above the grid says what it asks for, with two
buttons: **open in the reader**, and **I finished learning**, which puts a ✓ on the day (kept per cycle in
`localStorage`, as `bavli|<date>` or `mishnah|<date>`). For the Bavli the mark also sets both sides of the
daf in the reader's done marks, and a day the reader has both sides of counts as learned; a Mishna Yomi day is
marked only in the calendar.

**What was learned on a day.** Every page marked learned in the reader keeps the moment it was marked, so the
calendar lists, in the day's bar (`#calendar-day-learned`), the pages marked on that date, and a dot sits on
the day's cell. Nothing extra is stored: the list is read from the reader's done marks and from the calendar's
marks of the other cycles (`learnedOn` in `static/app.js`), so unmarking removes it from the calendar too; a
cycle's day is listed by the cycle's name, with its date when it is not the day shown. Keys that are not of the
expected shape are ignored. The same mark is repeated below the
text (`#reader-done-bottom`, with its own counter), and the two follow each other. Coming back from Az Kavanu
marks what the day held and never adds to the count: learning a page again is counted only with the plus.

While the network is slow the service worker (`static/sw.js`) shows the saved copy after
`NETWORK_WAIT_MS`, and for the next `SLOW_MODE_MS` it answers from the saved copies at once instead of waiting
that long for every file again. A page that cannot be fetched opens from the copy kept on the device (a saved one, or one
read lately); without a copy the reader says there is no connection.

The month shown and the ones around it are kept on the device, so the tab opens at once even while the
server sleeps.

### The "⋯" menu above the text

Beside the page's name there is one button, "⋯", and under it "mark as learned". Saving, sharing, a
note, the AI, downloads and the saved list open from the menu, each with its name. What is in use stays
on the page: the ribbon of a saved page, a note that was written, the AI while it is on. The small arrow
beside the page's name shows all the buttons on the page in place of "⋯", and hides them again; so does the
switch in the settings. The hidden buttons keep their room in the line, so nothing in it moves. A name that
would take more than two lines beside them is written smaller. The choice is remembered on the device. The menu is
`static/reader-menu.js` (shared by the three apps).

"Previous" and "next" stand above the text and at its end, in the same size, and each says where it goes.
A long name is written smaller, so the buttons do not grow (`static/reader-steps.js`, shared by the three apps).

### Coming back to where you stopped

The reader remembers the line at the top of the screen as it is scrolled, one for each tractate.
Opening the reader, or choosing that tractate, or its book (Bavli, Mishnah and so on), in the
pickers, goes back to the line and tints it for a moment. A tap on the number of a line, or "I
stopped here" in the row that opens with a tap on its text, chooses the line as well: one on a page,
any number in a book. The chosen lines are listed in one row above the page until they are removed.
Both travel with the Google Drive sync (at most once a minute while reading, and when the app is
left), so the page read last on one device opens on the other. The storage and the scrolling are
`static/bookmarks.js` (shared by the three apps); what a place is belongs to `static/app.js`
(`bookmarkPlace`, `openBookmark`). A passage of Gemara has no number, so there a line is chosen from
that row; the page-layout, scan and Steinsaltz views have no lines and remember the page.

### Position line

Under the title of an open page the reader shows a quiet line (`positionNote` in `static/app.js`, `.reader-position`): for a daf, "Daf n of N · p% · W words" (the daf's place among the tractate's dafim, and the percentage by side of a daf, both from `/api/tractates`' `pageRange`; the words of `plainSegments`); for a chapter of the Mishnah, "Chapter n of N · M mishnayot · W words". Once any daf of the tractate is marked learned, the line also gives "n of N learned" (a daf counts once whichever side was marked). The "הצג מספרים" checkbox in the settings (`shas-radar:show-numbers`, off by default) shows it. Without the tractate list (a saved copy opened offline before it loaded) only the words show. Outside Hebrew the header title is set smaller (`html:not([lang="he"]) .title`) so it keeps clear of the buttons on both sides. The line also shows a learning streak ("n-day streak", from the dates of the learned marks, once it is two days or more); a thin bar at the top of the screen (`.reader-progress`) shows how far down the page the visitor has come. It follows the same checkbox.

In the reader a search box (`#reader-search-form`) has three reaches, chosen on the button beside it (`#reader-scope-button`, a small menu): "this side" and "this daf" look in the text on screen, ignoring niqqud and cantillation, mark every match and step through them with Enter (a count and two arrows appear inside the box once a search has found something, and the book and chapter line stays fixed at the top once the title has scrolled away (`updateCiteBar` in `static/app.js`; a tap goes back up; it clears the phone's status bar with `env(safe-area-inset-top)`) while the search row sticks just below it only during a find, so the arrows stay under the finger while the page scrolls to each match, and the match stays marked when the page turns (the new page is searched for the same words); for the daf, the other amud is only counted, with a button that opens it and marks the matches there; a match inside one text node only); "tractate" runs the ordinary search with the tractate filter set. Over a chapter of the Mishnah, Yerushalmi or Tosefta only the first reach is offered.

An ⓘ button in the reader (`#reader-info`, `renderReaderInfo` in `static/app.js`) opens a dialog with the numbers of what is on screen: the open tractate (seder, dafim, words) and Shas as a whole by seder with each tractate's count of dafim, all from `/api/tractates`. It is hidden while the "הצג מספרים" checkbox is off, and that checkbox is the first setting in the dialog, with an explanation (`settings.showNumbersHelp`).

The reader reads four books: the Bavli by daf, and the Mishnah, the Tosefta and the Jerusalem Talmud by chapter (`GET /api/mishnah?book=`, `chapter_text` in `app/reader.py`). A book picker (`#reader-book`) above the tractate list chooses the book, so the list holds one book's tractates and not all of them; it shows the books the server has (`ENABLED_BOOKS`). A chapter book's tractate names begin with the book's name (`CHAPTER_BOOKS` in `static/app.js`), which is how a position knows its book. In the Yerushalmi a section is a halakhah, whose segments are read together, one to a line. A Yerushalmi Yomi day in the calendar opens at its halakhah in the reader.

### Titles in the Mishnah and the Gemara

With "כותרות במשנה ובגמרא" on in the settings (`shas-radar:mishnah-titles`, off by default) the reader puts a short Hebrew title above each mishnah (`drawPassageTitles` in `static/app.js`, `.passage-title`). The titles were written for the app from the mishnah's text and the commentaries in the app, and are kept in `static/mishnah-titles.json`: a tractate's English name, then a chapter, then a mishnah's number and its title. A title names the subject and takes no side where there is a dispute. Every mishnah of the six orders has one (`tests/test_mishnah_titles.py`). The page fetches the file (about 85 KB) only while the setting is on. The service worker keeps the copy it fetched, so from then on the titles show with no connection too. They are not part of a copy, a share or a search in the chapter.

The same setting puts a title above each subject on a page of Gemara (`drawGemaraTitles`), in the "עם ניקוד" and "שטיינזלץ" views; the page layout and the scan stay as printed. Each tractate has a file, `static/gemara-titles/<English name>.json`: a page (`2a`), then the number of the paragraph a subject begins at and its title. The tractates that have one are listed in `TITLED_GEMARA`; the page fetches a tractate's file when it is opened, or when the tractate is saved for reading with no connection. They were written with AI, and a line under the page says so (`reader.titlesByAi`). A page that opens in the middle of a subject begins with "המשך:" and the title from the page before. They are left out over the English translation, and in the Steinsaltz view of a page where his paragraphs do not line up with the Gemara's (34b in Berakhot, for one).

### Saving, recent pages, saved searches and download

The Read tab's card has three icon buttons in its header, beside the page's title
(`reader-head` in `static/index.html`, the "Saved pages" part of `static/app.js`): a
**bookmark** to save it (it fills when saved), a **download** arrow, and a **list** of saved
items with a count of the ones saved. The buttons have no text, so each carries an
`aria-label` and a tooltip in the page's language; a failed save or download turns its
button red for a few seconds. The icons are drawn as soon as the page loads, not when the server
answers, so a saved page can be opened while a sleeping server is still waking (up to a
minute); a page opened that way is not replaced when the server answers.

- **Save** keeps the page on screen in this browser's IndexedDB (database `shas-radar`,
  store `saved`), with the commentaries ticked for it that loaded. Nothing is sent anywhere.
  A saved page opens from the list with no connection, with a note that it is a copy kept on
  the device; saving again un-saves it. It opens in whichever view is chosen at the time.
- **Notes**: under the actions of every page a "הערה" chip opens its notes, as many as the visitor adds with "+ הוספת הערה" (up to 2,000 characters each). A page with notes shows a filled chip with their number and its notes open, as tinted cards; a first, empty field appears when the chip is opened on a page with none (it is not focused, so a phone's keyboard stays down). Notes are kept in this browser's `localStorage` (`shas-radar:notes`), apart from the saved and recent pages, so they outlive the recent list's limit and need no save. The saved list ends with a "הערות" group of the pages that have notes, each with the start of the first and "· ועוד N"; its ✕ deletes them all (after asking, if there are several). A note can be about one paragraph: while the note box is open, each paragraph of the text has a small pencil, and tapping it adds a note to the box that names the paragraph by its opening words (the note keeps its paragraph's place, `part`, and those words, `label`, in the same record; notes without `part` are the whole page's, as before). The pencils are not there when the box is closed or on the page layout, which has no paragraphs. Notes are not synced between devices.
- **Recent**: each page read is also remembered, the last 10 by default (5, 10, 20 or 50, or, under "אחר", any whole number from 1 to 500, chosen in the settings; the explanation under each setting waits behind one switch at the top of the dialog), listed under "נקראו לאחרונה",
  unless it was saved. The read and the write of one record are a single transaction, so a
  save made while a recent copy is being updated is never undone.
- **Load test**: `HEALTH_TOKEN=... python scripts/load_test.py --base-url http://localhost:8000 --users 20 --duration 60` drives a running server (start it with `RATE_LIMIT_PER_MINUTE=0`, since every simulated visitor comes from one address, which the rate limit would otherwise throttle, and with the same `HEALTH_TOKEN`, which the memory figures need) with concurrent visitors (page reads with commentary, searches and proximity searches across the enabled books; `--default-share` sets how much of the search goes to the Bavli) and prints status counts, latency percentiles and the peak memory from `/api/health/memory`. It exits 1 if the peak passes `--max-rss-mb`, any response is a 5xx other than the guard's 503, or more than `--max-refused-share` (default 1%) of requests got that 503. It stops before the run, with exit code 2, if the token is missing or the server does not answer `/api/health/memory` with it.
- **Long lists**: each list (saved, recent, notes) shows its newest 10; the rest wait behind a "הצג עוד N" button that opens them, and "הצג פחות" folds them again.
- **Download** writes the page as it is shown, every note open, into one self-contained
  `.html` file (`Berakhot_2a.html`), styled with the app's stylesheet.
- With no connection `apiFetch` fails at once instead of retrying as if for a sleeping
  server, so the reader shows its error and the saved list stays usable. If IndexedDB is not
  available the three controls are hidden.

Checked by driving a browser (save, list, download, then the connection cut and a saved page
opened); the front end has no unit tests.

The **Search** tab has the same three icons above the results, beside the query
(`search-head`). A search
is kept as the response it got, with the AI answer if one was asked for, so it shows again
with no connection (the "show more" buttons still need one); recent searches are kept as well
(the same number of searches and of pages are counted apart), and the file is
`search_<date><time>.html`. The two tabs have separate lists. A saved search's answer opens
with its "continue chatting" button, which needs a connection and the visitor's own key.

With PDF chosen in the settings, the "צורת הדף ↗" tab opens the scanned printed page on HebrewBooks
(`app/reader.py`, `print_scan_url`). It is a PDF, so it opens outside the app, and
Tamid has no link because its pages do not open on the site. The address
format and the tractate numbers were taken from addresses copied from the site;
Berakhot (1), Sukkah (7), Sanhedrin (24) and Niddah (37) are confirmed, the rest
follow the printed order between them, and the project has no way to fetch the
site to check them.

### Other books

The Bavli is the default; more books can be enabled with `ENABLED_BOOKS`
(comma-separated ids, see `render.yaml`). Each is its own dataset, loaded the
first time someone selects it, and cited in its own numbering. A book picker
appears whenever more than one is enabled.

| Book (id) | Text | License | Size | Citation | Rebuild |
| --- | --- | --- | --- | --- | --- |
| Babylonian Talmud (`bavli`) | William Davidson Edition | CC-BY-NC | 37 tractates, ~1.86M words | `ברכות ב.` (daf, amud) | `python scripts/build_dataset.py` |
| Jerusalem Talmud (`yerushalmi`) | Guggenheimer edition (De Gruyter) | CC-BY — credit required | 39 tractates, ~0.81M words | `תלמוד ירושלמי ברכות א:א` (chapter:halakhah) | `--book yerushalmi` |
| Mishnah (`mishnah`) | Torat Emet | Public Domain | 63 tractates, ~0.19M words | `משנה ברכות א:א` (chapter:mishnah) | `--book mishnah` |
| Tosefta (`tosefta`) | Mechon Mamre, Vilna edition | Public Domain | 61 tractates, ~0.29M words | `תוספתא ברכות א:א` (chapter:halakhah) | `--book tosefta` |
| Rashi on the Bavli (`rashi`) | Vilna edition (Rosh Hashanah: Wikisource) | Public Domain (Sanhedrin: CC-BY-SA) | 36 tractates, ~2.22M words | `רש"י על ברכות ב.` (daf, amud; the link goes to the comment) | `--book rashi` |

The licenses come from Sefaria's own version records. The build fetches one
specific version per tractate and stops if its license is not on the book's
allowed list, because Sefaria's "merged" text can blend in a second version
with a different or unknown license. Rashi on Sanhedrin is the one exception:
Sefaria records its only Hebrew text (typed in on Wikisource) as CC-BY-SA
(share-alike), so that tractate alone carries `"license": "CC-BY-SA"` in the
dataset, the `/api/commentary` response reports it, and the app credits it
under the comments. Any other tractate with a license outside the list is
still left out and listed under `omitted`. Share-alike applies to that
tractate's text, not to the rest of the code or data.

**Memory, measured on the real server.** The Bavli alone: about 168 MB. Plus
Yerushalmi, Mishnah and Tosefta: about 247 MB. Rashi used to add about 137 MB more
(all five reached about **384 MB** of a 512 MB limit); it is now read a tractate at a
time from `data/rashi.zip` and searched within one tractate, which removes that (see
`docs/HLD.md`). `render.yaml` enables all five books, which the Read tab's Rashi needs.

### The text turned out to be vocalized, not plain print

Standard printed editions of the Talmud carry no niqqud, so that was the
initial assumption going in — wrong, and caught by inspecting the actual
fetched data rather than trusting the assumption. Sefaria's "merged" version
here is fully vocalized (vowel points; no cantillation trope, since the Bavli
isn't chanted with Torah trope). The app keeps that: `tokenize()` in
`app/hebrew.py` produces a **raw** form (niqqud kept, exactly as printed) for
display and a **normalized** form (niqqud stripped, finals folded) for
matching — the same raw/normalized split פסוק לשם uses, for the same reason.

## Hebrew/Aramaic normalization

`app/hebrew.py` holds the primitives, all pure functions:

- **Niqqud** is stripped from the normalized form only; the raw/display form
  keeps it, so text reads exactly as printed.
- **Maqaf** (`־`) is deliberately *not* treated as a mark to strip — it joins
  two words, so it's a word separator instead. `אֲשֶׁר־אָמַר` tokenizes as two
  words, `אשר` and `אמר`, not one fused word — the same distinction that
  matters in פסוק לשם, and the same class of bug when gotten wrong (a mark
  range that happens to include U+05BE silently fuses maqaf-joined pairs).
- **Final letters** (אותיות מנצפ״ך) fold to their regular forms, so `שלום`
  and `שלומ` compare equal regardless of a neighboring word's final letter.
- Tokenizing works off runs of **letters plus their attached niqqud**, not off
  whitespace or bare letters — a bare-letters regex fragments a vocalized word
  at every vowel point (`מֵאֵימָתַי` would split into five pieces instead of
  staying one token).

## Matching

Three ways a query can match a word in the corpus:

| Mode | Rule | Example |
| --- | --- | --- |
| **Exact** | the query, normalized, equals the word | `אביי` matches `אביי` |
| **With an attached prefix** | the word *ends with* the query | `אביי` also finds `דאביי`, `לאביי`, `ואביי` |
| **Exact phrase** | a multi-word query matches that consecutive sequence | `אמר רבא` matches only that order, adjacent |
| **Phrase, prefixed first word** | same, but the phrase's *first* word also gets the attached-prefix treatment | `אמר רבא` also finds `ואמר רבא`, `דאמר רבא` |

The "prefix" search is named for the grammar being matched (Hebrew/Aramaic
clitics — ו/ה/ב/כ/ל/מ/ש, and combinations — attach to the *front* of a word),
not the string operation used: a word matches when it *ends with* the query,
so `find_with_prefix` is really a suffix scan. A multi-word query gets this
treatment too, but only on its first word — a clitic attaches to whichever
word actually starts the sentence, so the words after it in the phrase still
have to match exactly (`find_phrase_with_prefix` in `app/search.py`). Exact
and attached-prefix matches are reported separately (`exactTotal`/
`prefixTotal` per group, phrase or not) and never overlap.

A comma (or semicolon) separates independent queries, OR'd together and each
reported as its own result group — up to 5 at once. There's no letter-matching
custom here the way פסוק לשם has for Tanakh verses; the Talmud has no
equivalent tradition, so this is a plain concordance/KWIC search.

Tapping a word in a result's text (`searchTappedWord` in `static/app.js`) searches for that word as printed, with its niqqud and without its cantillation, the same as in the Tanakh app.

**Proximity** (bonus, `/api/proximity`) — two words occurring within N tokens
of each other, either order, same tractate.

## KWIC context

Every result is shaped as **Keyword-In-Context**: the matched word(s), plus a
configurable number of words before and after (default 5, range 1–50,
`before`/`after` query params — clamped to that range rather than rejected, so
a client can pass anything and get a sane result back). Each result also
carries the full paragraph it came from (`fullParagraph`), for a "show full
paragraph" expansion the UI reveals on demand rather than rendering by
default — the KWIC window is the point, not a wall of running Gemara text.

Context is computed as a slice of the tractate's flat token stream, which is
deliberately continuous across segment (paragraph) boundaries — a request for
20 words before a match at the start of a paragraph reaches back into the
previous one, since that's still the surrounding text, not a hard barrier.

## Citations

Every result carries the traditional printed reference — tractate, daf
(page), amud (side) — computed from the Vilna pagination baked into the
source data, formatted with Hebrew numerals (`he_number()` in `app/hebrew.py`,
special-casing 15/16 as ט״ו/ט״ז to avoid the divine name) and the standard
`.`/`:` suffix for amud א/ב, e.g. `ברכות ב.` (Berakhot 2a) or `שבת ל:`
(Shabbat 30b). Each result also links directly to that daf on Sefaria.

## API

The UI is a client of this API; nothing is private to it.

```http
GET /api/search?q=אביי,רבא&before=5&after=5&limit=50&tractate=ברכות&book=bavli
GET /api/proximity?a=אביי&b=רבא&within=6
GET /api/books       -- the enabled books and their license/source, without loading any
GET /api/tractates?book=bavli   -- also each tractate's first and last page (`pageRange`; `null` outside the Bavli)
GET /api/daf?book=bavli&tractate=ברכות&daf=2&amud=a   -- the text of that page, and the pages before and after it
GET /api/daf/translation?tractate=ברכות&daf=2&amud=a   -- that page's English, a string for each Hebrew paragraph (empty where there is none)
GET /api/commentary?book=bavli&tractate=ברכות&daf=2&amud=a   -- Rashi's comments on that page
GET /api/health   -- liveness and what is loaded; with `Authorization: Bearer $HEALTH_TOKEN`, also `memory`
GET /api/health/memory   -- the memory report alone; 404 without that header
POST /api/analyze/prompt   {"groups": [...], "locale": "he", "history": [...]}   -- the AI prompt, for the browser to send with the visitor's own key; see "AI connections" below
POST /api/chat/prompt      {"history": [...], "page": {"citation", "text"}?, "selection": "..."?, "locale": "he"}   -- the prompt for a free chat about the open page; see "AI connections" below
```

`q` accepts one term, a phrase, or several comma/semicolon-separated terms
(up to 5). `tractate` (optional) restricts to one tractate by its Hebrew name.
Errors come back as `{"error": "…", "code": "…"}` — `error` is a Hebrew message
ready to display as-is; `code` (`empty` | `too_many` | `invalid_query`) is a
stable string for the frontend.

```jsonc
{
  "before": 5, "after": 5,          // the clamped values actually used
  "groups": [
    {
      "query": "אביי", "isPhrase": false,
      "total": 2431, "exactTotal": 2103, "prefixTotal": 328,
      "results": [
        {
          "kind": "exact",                       // "exact" | "withPrefix"
          "before": "אמר רב יוסף אמר", "match": "אביי", "after": "אמר מאי טעמא",
          "tractate": { "he": "ברכות", "en": "Berakhot" },
          "seder": { "he": "זרעים", "en": "Zeraim" },
          "daf": 3, "amud": "b",
          "citation": "ברכות ג:", "citationEn": "Berakhot 3b",
          "sefariaUrl": "https://www.sefaria.org/Berakhot.3b",
          "fullParagraph": "…"
        }
      ]
    }
  ]
}
```

## AI connections (optional)

**"Find connections between results"**, shown above the results (not
scrolled past below them) whenever a search turns up at least 2 individual
matches, sends a language model whichever results the visitor has actually
checked and asks it to find what connects them. Every visible result card
carries its own checkbox (none checked by default -- it's opt-in, not an
automatic "send everything"); only cards currently on screen can be
selected, and the button itself only enables once at least 2 are checked
(a single row has nothing to connect to), capped at 15 total across every
group at once. That's meaningful in two shapes:

- **One search term with several occurrences** — look for a pattern across
  them: a recurring context, a halachic theme, a particular group of sages
  who use it a specific way, a shift in meaning across tractates.
- **A comma-separated search (up to 5 terms)**, already putting several
  result groups side by side — look for what links the *terms*: a shared
  sugya, a recurring dispute, amoraim who appear together, a plausible
  reason to search these together.

Answers in the UI's current language (Hebrew/English/French); the Talmud
text quoted in the prompt stays Hebrew/Aramaic, same as everywhere else in
this app.

The answer's own **"continue chatting"** button opens a modal dialog (the
same native `<dialog>` shell as AI settings) to ask follow-up questions
about it. The conversation lives only in the browser tab for as long as the
dialog is open -- there is no server-side session -- so each follow-up
resends the whole exchange so far (`history`) alongside the original
`groups`; see `ChatTurn`/`AnalyzeBody.history` in `app/main.py`.

The server never calls an AI model and holds no AI key. The browser asks
`POST /api/analyze/prompt` for the exact prompt (`ai.build_prompt`, pure),
then sends it to the vendor itself with the visitor's own key, using
`modeldispatcher-browser-agent` (`frontend/src/browserAi.ts`). The chat button in the header, beside the apps menu,
opens the same dialog without a search first (with no key saved it says so before the first question, with a button to the keys in the settings, which open over the chat; a question that failed keeps that button, and "Try again" resends it): `POST /api/chat/prompt`
(`ai.build_chat_prompt`, pure) puts the open page, and any passage the visitor
selected, in the prompt as background. A line of the answer that starts with
`SEARCH:` becomes a button that runs that search. A conversation can be kept with "שמירת השיחה" in the chat dialog: it is stored in the same IndexedDB `saved` store as a `chat` item (`data`: `turns`, `groups`, `page`, `selection`), updated after every later reply, listed under "שיחות שמורות" in the dialog as a row per chat (its first question, date and length; the open chat is marked; as many rows as the "rows to show" setting says, then "show more"; ✕ needs a second tap to delete; the save button only says "נשמר ✓" once kept), and synced to Drive like the other kinds (`validSyncedChat` rebuilds it). A tap on a message offers copy, share (the OS share sheet, or a copy where there is none) and "select more"; "בחירה" picks several messages or all of them; "AI חיצוני ↗" sends the picked messages, or the whole chat, to an outside AI app with no key (the saved favourite opens with the text copied, otherwise the list of apps shows) (a single message is copied as it is, several carry who said what). So neither

Reading copy and share: a tap on a passage (verse, segment, mishnah) shows copy and share for it, the share button also offers the text of the whole page, and selected text gets a bar at the bottom (static/app.js, "Copy and share the text being read"); every copy ends with its source and keeps the vocalization as shown.
the key nor the model's answer passes through the server. If every provider fails because its model has been retired, the browser asks the vendor's own model list (with the visitor's key; `frontend/src/modelDiscovery.ts`), picks its newest fast model, saves it and retries once, so the saved model does not go stale. A visitor without
a key gets the **"ask an external AI"** links instead (see "No key at all"
below). The app's runtime stays fully offline: everything else runs off the
bundled corpus (see "How the Talmud is packaged and loaded" above).

### Bring your own key (per visitor)

**⚙ AI settings** (in the footer, and next to the connections button once
it's shown) opens the same `<ModelPicker>` settings screen every app on
[ModelDispatcher](https://github.com/joka-7/ModelDispatcher) uses, mounted
as a small React island (see "Frontend build step" below) -- a visitor can
add their own key for Gemini, OpenAI, Anthropic or Groq (several per vendor
if they like, tried in order), point it at a local Ollama, and pick a
favorite free AI app as their no-key fallback (`frontend/src/FreeChat.tsx`): in a
box above the steps while there is no key, and under the keys once there is one,
when the steps are folded. Models are listed by readable names
(`frontend/src/names.ts`); their ids are what is saved.

A key a visitor adds:

- Is stored **only** in that browser's `localStorage` (`shas-radar:ai-config`).
- Is sent **only** to the AI vendor, straight from the browser
  (`frontend/src/browserAi.ts`); the current client never sends it to this
  server. As a backstop, `POST /api/analyze/prompt` rejects a body carrying
  any field it doesn't know (`extra="forbid"` on `AnalyzeBody` in
  `app/main.py`), so a stale tab still sending keys gets a 422 and the key
  is never used or stored.
- If every one of the visitor's own providers fails, the app says why as far as
  the providers' own words tell (`frontend/src/failureCause.ts`: the key was
  refused, its questions ran out, the service is busy or was not reached) and
  points to AI settings and the external-AI links.

A local Ollama works the same way, since it's the browser calling it; Ollama
has to be started with `OLLAMA_ORIGINS` allowing this site.

### No key at all

Every failure mode that means "no usable key here" (`no_credential`, the
visitor's own key failing, any other provider error) surfaces a nudge toward **⚙ AI settings**, plus **"ask an external
AI"** links to ChatGPT, Claude, and Google's AI-mode search — the same
question, copied to the clipboard and opened pre-filled in a new tab where
the target supports it. No key, no backend call: just a deep link into a
product the visitor can already use for free.

### Frontend build step (AI settings only)

The rest of `static/` stays plain ES2020 with no build step (see Quick
start above); the one exception is the AI settings dialog's provider/model/key
picker, which is [`frontend/`](frontend/) — a small Vite + React + TypeScript
project whose only output is `static/vendor/model-picker/` (`main.js`,
`main.css`, `browser-ai.js` and a shared `chunk-config.js`), committed like
any other static asset. `static/app.js` never
statically imports it and knows nothing about React; the two sides only agree
on the `shas-radar:ai-config` `localStorage` key and a
`shas-radar:locale-changed` event (see the comments at the top of
`frontend/src/main.tsx`). The picker (`main.js`) is lazy-loaded on first open
of the settings dialog, not shipped with the rest of the page, since it
bundles React itself (~57KB gzipped) for a panel most visitors never open.
A second entry, `browser-ai.js` (no React, ~3KB gzipped), is what
`requestAnalysis` in `app.js` imports on demand to run an analysis on the
visitor's own key.

Editing it:

```bash
cd frontend
npm ci
npm run build   # writes ../static/vendor/model-picker/
```

CI's "Frontend bundle is current" job runs the same build and fails if the
committed output doesn't match — the same drift check this repo already
runs for `docs/STRUCTURE.md`, applied to a generated bundle instead of a
generated tree.

## UI

Mobile-first, available in Hebrew, English and French (`static/i18n.js`, the
same plain string-table pattern as פסוק לשם — `{token}` interpolation and
one/two/other pluralization, Hebrew's dual form included), RTL for Hebrew and
LTR for English/French.

- One search field, comma hint, and example chips.
- Stepper controls for words-before/words-after (±1, clamped 1–50) rather than
  a bare number input, since the range fits comfortably on a phone as
  tap-targets.
- An optional tractate/seder filter.
- Each result: tractate + citation badges, the KWIC line with the match
  highlighted, a "show full paragraph" disclosure, a copy-quote button
  (`"...before match after..." (citation)`, clipboard API with a
  `document.execCommand` fallback for older mobile Safari), and a direct
  Sefaria link.
- A "waking the server" notice if a request is still pending after 2.5s
  (`armWaking`/`disarmWaking` in `static/app.js`) — see **Deploying** below.

### Appearance

The settings dialog has a light / dark / device choice (`#theme-switch`; the device's own is the default). The choice is kept in `localStorage` (key `shas-radar:theme`, set in `static/theme.js`, loaded in the `<head>` right after the stylesheet so the page is drawn once). The stylesheet's dark colours are `@media (prefers-color-scheme: dark)` rules: `theme.js` makes them always apply or never apply, and sets `color-scheme` for the browser's own controls and the `theme-color` meta tags; with no choice it touches nothing.

### Language

Two things never translate, on purpose, the same as in פסוק לשם: **the
Talmud text** (the KWIC context, the expanded paragraph) and **its
citation** (e.g. `ברכות ה.`) — always the original Hebrew/Aramaic, gematria
included, regardless of the UI language. The search field only ever accepts
Hebrew/Aramaic input too, so the example chips and the placeholder's example
text stay Hebrew in every locale as well.

Tractate and seder names *do* switch with the locale, using the English name
already carried on every match and in `/api/tractates` — but only for
Hebrew/English. There's no separate set of French tractate names to source,
so the French UI falls back to the English name (`localizedName()` in
`static/app.js`) rather than leave just that one label in Hebrew. The tractate filter's `<option>` *value* is always the Hebrew name
regardless of locale, since that's what the API filters on — only the
displayed label changes. Each seder also has an "all of seder …" option at the head of its group of the Bavli's list, whose value is the seder's Hebrew name (e.g. `סדר נזיקין`): `/api/search`'s `tractate` takes a tractate's name or a seder's (`Corpus.tractates_in_scope`), in Hebrew and in English search alike.

Switching language re-renders the current results from the last response
already in hand, with no new request to the server — the same as פסוק לשם.
A group's own "show more" progress resets to its first page on a language
switch, the same simplification פסוק לשם makes for its own "show more".

The chosen language persists in `localStorage` and defaults to Hebrew.
- Search state lives in the URL hash (`#q=אביי`), so a result is shareable and
  back/forward works.

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```

72 tests, run against the real committed corpus rather than a fixture — the
point of most of them is that the actual Talmud gives the expected answer:
`אביי` and `רבא` each turn up thousands of times, `אמר רבא` matches hundreds
of consecutive occurrences, and Berakhot really does end at the traditional
64a. Includes explicit regression tests for the two bugs that only showed up
against real data: niqqud fragmenting a vocalized word into several tokens,
and a mark range wide enough to accidentally swallow maqaf. The AI
connections feature's server side is only the prompt (`tests/test_ai.py`),
so the suite never makes a network call or needs an API key.

## Shared files

shas-radar, helech-va-ruach and ot-va-ot copy some files from one another byte for
byte: the Drive sync (`static/drive-sync.js`), the model picker's logic
(`frontend/src/modelDiscovery.ts`), the rate limiter
(`app/rate_limit.py`) and others. `shared-files.sha256` lists them with their SHA-256.
To change one, make the same change in every app that lists it, then run
`python scripts/check_shared_files.py --write` in each and commit the list with the
change. CI fails a pull request whose shared file no longer matches the list, and
`.github/workflows/shared-files.yml` compares the three apps' lists after every merge
and weekly, failing while a shared change has reached some apps and not others. Files
Dependabot edits (`requirements*.txt`, the workflows) stay off the list, since it bumps
each repository on its own.

## Deploying

`static/*.js`, `*.css` and `/` are served with `Cache-Control: no-cache`
(`app/main.py`), so every deploy takes effect immediately — a browser always
revalidates before using a cached copy, rather than a stale `app.js` outliving
a deploy because its URL never changes.

Every response, page and API alike, also carries a Content-Security-Policy and
`X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy` headers
(`SECURITY_HEADERS` in `app/main.py`). Scripts may come only from this origin and
Google's sign-in, and no other site may frame the page: the browser holds the
visitor's AI keys and Drive token, so an injected script is the one thing that must
not run. `vercel.json` sends the same headers for the copy on Vercel, and
`tests/test_search.py` fails if the two differ. A new third-party script, font or
frame source has to be added to both.

**Render (the API)** — `render.yaml` is a blueprint; point Render at the repo
and it builds and starts with a `/api/health` health check. The blueprint uses the
paid Starter plan, which stays awake; on the free plan
the service sleeps after 15 idle minutes, so the first request after a while
pays a cold start (up to ~a minute); the UI accounts for this itself with the
"waking the server" notice described above.

**Vercel (the frontend)** — `vercel.json` publishes `static/` as-is (no build
step), and rewrites `/api/*` to the Render service.

That rewrite is the whole trick. The obvious arrangement — page on Vercel,
calling Render directly — is a *cross-origin* request, and so subject to CORS.
That is exactly where it broke in practice: the browser refused the request and
the app only saw `TypeError: Failed to fetch`, with the reason left in the
console. Worse, the reason could be any of several things (an allowlist entry
that does not match the deployment's hostname, a stale one after the frontend
moves, or the spin-up response, which carries no CORS headers at all because the
app that would add them is not running yet).

Proxying does not configure CORS correctly — it removes CORS from the path. The
browser only ever talks to the origin it loaded the page from; Vercel's edge
makes the hop to Render server-side, where no such check exists. Nothing to
allowlist, no preflight, and nothing to re-point when the frontend's hostname
changes.

Both deployments therefore serve the same `static/` directory *and* are
same-origin with the API, so `static/config.js` simply resolves the API base to
`""`. To exercise a genuinely split setup locally, set `localStorage.apiBase` to
the API's URL.

This split exists because of the cold start. Served from Render, the *page*
waits on the wake too, so a visitor gets a blank "starting" screen for a minute
and the app looks broken rather than slow. Served from Vercel there is nothing
to wake: the page paints immediately, and its own boot fetches start Render
waking right then — so the wake runs while the visitor is reading the page and
typing a term. Installed as a PWA it is better still, because the service
worker's cached shell opens straight from the icon.

The edge will not hold a request open for the full wake, so `apiFetch` in
`static/app.js` retries on a gateway error or a dropped connection, backing off
for up to ~90s. That is what turns the wake into the wait it appears to be: the
"waking the server" notice stays up and the search completes on its own. Only
GETs get the full budget — `POST /api/analyze/prompt` retries once, like any POST.

`app/main.py` still carries a CORS allowlist (`ALLOWED_ORIGINS`). It is no
longer on the path the frontend uses and is not needed for these deployments;
it only keeps the API usable directly from another origin.

**Docker** — the corpus is baked into the image, so the container needs no
network access to run the core search (only the optional AI connections
feature above ever calls out, and only once a provider key is set). It runs as an
unprivileged user (`app`, uid 10001) that writes only its search index, under `/tmp`:

```bash
docker build -t shas-radar .
docker run -p 8000:8000 shas-radar
```

**Anywhere else** — it's one ASGI app with two dependencies:
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Fly.io, Railway and Deta
all take it as-is. Vercel is a poor fit for *this* half: its Python runtime is
serverless, so the corpus load would run on every cold start — which is exactly
why only the static frontend goes there.

**Usage and errors** — Vercel Web Analytics is on for the Vercel project:
`static/index.html` loads `/_vercel/insights/script.js`, which counts page views
with no cookies; the numbers are in the project's Analytics tab on Vercel. The
copy of the page served by Render has no such address, so nothing is counted there.
Uncaught errors in the browser are sent by `static/telemetry.js` to
`POST /api/client-error`, which writes each one to the server log as a
`client error (...)` line (`app/client_errors.py`): search Render's logs for
`client error`. The message is scrubbed first (`scrub`): e-mail addresses, page addresses,
IP addresses, long numbers, long tokens and quoted text that is not a plain name are replaced.

The same file reloads a page that broke as it opened, once. After a deploy a browser can hold the
page of one version and a script of the other, and then the app does not start (`shouldReload`).

## Android app

`mobile/` packages `static/` as an Android app with Capacitor. The page's files are in the app;
the API is still the Render service (`https://shas-radar.onrender.com`), which allows the app's
origin `https://localhost` -- if `ALLOWED_ORIGINS` is set in Render, add it there too.
`mobile/src/native.js` replaces what a WebView lacks: Google sign-in for Drive sync, and the daily
reminder, scheduled with Android so it fires with the app closed (it may be a few minutes late).

The "Android" workflow runs only by hand, from the Actions tab, and builds a debug APK (download the
`shas-radar-debug-apk` artifact). Drive sync needs the signed APK
(`shas-radar-signed-apk`, made on `main` once the `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_B64_2` and
`ANDROID_KEY_PASSWORD` secrets are set) and an Android OAuth client for `io.github.joka7.shasradar` with
the key's SHA-1. The `.ics` reminder file opens Android's share sheet. Downloading results does not work inside the
app yet.

Nothing is published: visitors add the site to the home screen and are not asked to download an APK. The releases
made before that are still on GitHub, and an app installed from them no longer finds a newer one. Android's cloud backup of the app is off.

The app searches the Bavli, Mishnah, Yerushalmi and Tosefta on the phone, with no network: it carries their datasets and
`static/device-search.mjs`, a port of `app/search.py` that `tests/test_device_search.py` compares with the server.
Reading a page (unless it was saved), the English search, searching Rashi and the AI still need the server.

The website searches a book with no network once the visitor saves it in the settings ("search without internet").

A link to <https://shas-radar.vercel.app> opens the signed app when it is installed (Android App Links):
`static/.well-known/assetlinks.json` holds the signing key's fingerprint, so a new key means a new file.

The same run signs an app bundle for Google Play with the same key, kept as the run's `shas-radar-play-aab` artifact.

```bash
cd mobile && npm ci && npm test && npm run sync   # then ./gradlew assembleDebug in mobile/android
python mobile/scripts/build-icons.py             # after changing static/icons/icon-512.png
```

## Repository layout

The full annotated tree is [`docs/STRUCTURE.md`](docs/STRUCTURE.md) — generated
and drift-checked in CI, so it never goes stale. Architecture and per-module
detail live in [`docs/HLD.md`](docs/HLD.md) and [`docs/LLD.md`](docs/LLD.md).

<!-- BEGIN GENERATED TREE (depth=1 entries=all) -->
```text
shas-radar/
├── .github/
├── app/
├── data/
├── docs/
├── frontend/    # Frontend/
├── mobile/
├── scripts/
├── static/
├── tests/
├── .ai
├── .ai-sync-state.json
├── .env.example
├── .gitignore
├── .gitmodules
├── AGENTS.md    # AGENTS.md
├── CLAUDE.md    # AGENTS.md
├── Dockerfile
├── GEMINI.md    # AGENTS.md
├── LICENSE
├── README.md    # Shas Radar — search the Talmud for words, names, and phrases
├── SECURITY.md  # Security Policy
├── ai-config.toml
├── pyproject.toml
├── pytest.ini
├── render.yaml
├── requirements-dev.txt
├── requirements.txt
├── shared-files.sha256
└── vercel.json
```
<!-- END GENERATED TREE -->

## Notes

- The Talmud text is CC-BY-NC (William Davidson Edition, via Sefaria): credit
  required, no commercial use. The other books' licenses are in the table above.
  The code is available under the MIT license.
- The Sefaria deep-link format (`sefaria.org/<Title>.<daf><amud>`) matches
  their documented convention but couldn't be verified live from this build
  environment (network-restricted) — worth a spot-check once deployed.

## Page addresses and search engines

- Pages have clean paths (`/daf/<tractate>/<daf>/<a|b>`, `/mishnah/<tractate>/<chapter>[/<mishnah>]`, `/dafyomi`). `app/main.py` serves `static/index.html` at them with that page's canonical link, title and description already written into it (`app/page_meta.py`; 404 for malformed addresses and unknown tractates), so a search engine reads them before any script runs. `vercel.json` sends the same shapes to the Render service, so these addresses need it to be up. Search stays at `/#q=…`.
- The page sets `document.title`, the meta description, `<link rel="canonical">` and the Open Graph tags per page (`applyPageMeta` in `static/app.js`; texts in `static/i18n.js`, `meta.*`). The text is drawn in the browser from `/api`, so `robots.txt` deliberately does not disallow `/api`.
- `static/sitemap.xml` is generated: `python -m scripts.build_sitemap` (CI fails if it drifts). `static/robots.txt` points at it. The site address is `SITE_URL` there and `window.SITE_BASE` in `static/config.js` (a test keeps them equal).
- Google Search Console: add the property, then paste the verification `<meta>` tag at the marked place in `static/index.html`.
- Router tests: `node --test tests/static/*.test.js`.
