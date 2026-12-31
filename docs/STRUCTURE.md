# Repository structure

Every file in this repo and what is inside it. The tree below is **generated** —
run `python scripts/gen_tree.py --project . --output docs/STRUCTURE.md` to
refresh it, and never edit between the markers by hand.

<!-- BEGIN GENERATED TREE (depth=all entries=all) -->
```text
shas-radar/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug.yml
│   │   └── feature.yml
│   ├── workflows/
│   │   ├── android.yml
│   │   ├── ci.yml
│   │   ├── security.yml
│   │   └── shared-files.yml
│   ├── copilot-instructions.md
│   └── dependabot.yml
├── app/
│   ├── access_log.py          # Keeps what identifies a visitor out of the server's access log.
│   ├── ai.py                  # AI-assisted analysis: the prompt for finding connections across search results.
│   ├── archive_corpus.py      # A book kept as one zip, a member per tractate, indexed one tractate at a time.
│   ├── body_limit.py          # A cap on the size of a request's body, checked before anything parses it.
│   ├── books.py               # The books the app can search, which are enabled, and which are loaded.
│   ├── citation.py            # Where a passage sits in its book, and how that location is cited.
│   ├── client_errors.py       # Errors that visitors' browsers report, written to the server log.
│   ├── commentary.py          # A commentary's comments on one page of the book it is keyed to.
│   ├── commentary_store.py    # Commentaries shown beside a page but never searched: Steinsaltz and Tosafot.
│   ├── corpus.py              # Loading and indexing the Talmud corpus.
│   ├── dafyomi.py             # The Daf Yomi calendar: which daf of the Bavli the worldwide cycle reaches on a date.
│   ├── feedback.py            # User feedback: validate a report and file it as an issue in the app's GitHub repository.
│   ├── gemara_search.py       # Search in the English of the Gemara, through an index kept in a file on disk.
│   ├── gemara_translation.py  # The English translation of the Gemara, read a tractate at a time.
│   ├── health.py              # The memory report behind ``/api/health``: what is resident and how the caches have fared.
│   ├── hebcalcycles.py        # Three more worldwide cycles: Perek Yomi, Daf-a-Week and Dirshu's Amud Yomi.
│   ├── hebrew.py              # Hebrew/Aramaic text normalization primitives.
│   ├── lru.py                 # A small thread-safe LRU cache with a size bound, pinned keys and counters.
│   ├── main.py                # FastAPI application.
│   ├── memory_guard.py        # Keep the process under a memory budget by dropping cached data before loading more.
│   ├── mishnah_commentary.py  # Commentaries shown under each mishna but never searched: Bartenura, Rambam, Tosafot Yom Tov.
│   ├── mishnayomi.py          # The Mishna Yomi calendar: the two mishnayot the worldwide cycle reaches on a date.
│   ├── operator_token.py      # The secret that unlocks the operator-only health figures.
│   ├── page_meta.py           # The head of the app's page for one reader address, as a search engine first reads it.
│   ├── printed_dafim.py       # The dafim of the printed Shas that are not the Bavli's: Shekalim, Kinnim and Middot.
│   ├── rate_limit.py          # Per-client request limits for the API: a token bucket per client address.
│   ├── reader.py              # Reading one page of the Bavli, or one chapter of the Mishnah: its text and its neighbours.
│   ├── search.py              # Talmud search: exact word, attached-prefix, exact phrase, and KWIC context.
│   └── yerushalmiyomi.py      # The Yerushalmi Yomi calendar: the daf the cycle reaches on a date, and where it lies in the text.
├── data/
│   ├── bartenura.zip
│   ├── gemara-en.zip
│   ├── hebcal-calendars.json
│   ├── mishnah.json.gz
│   ├── mishnayomi.json
│   ├── printed-dafim.json.gz
│   ├── rambam.zip
│   ├── rashi.zip
│   ├── shas.json.gz
│   ├── steinsaltz.zip
│   ├── tosafot-yom-tov.zip
│   ├── tosafot.zip
│   ├── tosefta.json.gz
│   ├── yerushalmi-yomi.json
│   └── yerushalmi.json.gz
├── docs/
│   ├── HLD.md
│   ├── LLD.md
│   └── STRUCTURE.md
├── frontend/
│   ├── src/
│   │   ├── FreeChat.tsx
│   │   ├── browserAi.ts
│   │   ├── failureCause.ts
│   │   ├── main.tsx
│   │   ├── modelDiscovery.ts
│   │   ├── modelName.ts
│   │   └── names.ts
│   ├── .gitignore
│   ├── .prettierrc
│   ├── README.md          # frontend/
│   ├── eslint.config.js
│   ├── package-lock.json
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── mobile/
│   ├── android/
│   │   ├── app/
│   │   │   ├── src/
│   │   │   │   └── main/
│   │   │   │       ├── java/
│   │   │   │       │   └── io/
│   │   │   │       │       └── github/
│   │   │   │       │           └── joka7/
│   │   │   │       │               └── shasradar/
│   │   │   │       │                   └── MainActivity.java
│   │   │   │       ├── res/
│   │   │   │       │   ├── drawable/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-land-hdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-land-mdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-land-xhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-land-xxhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-land-xxxhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-port-hdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-port-mdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-port-xhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-port-xxhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── drawable-port-xxxhdpi/
│   │   │   │       │   │   └── splash.png
│   │   │   │       │   ├── layout/
│   │   │   │       │   │   └── activity_main.xml
│   │   │   │       │   ├── mipmap-anydpi-v26/
│   │   │   │       │   │   ├── ic_launcher.xml
│   │   │   │       │   │   └── ic_launcher_round.xml
│   │   │   │       │   ├── mipmap-hdpi/
│   │   │   │       │   │   ├── ic_launcher.png
│   │   │   │       │   │   ├── ic_launcher_foreground.png
│   │   │   │       │   │   └── ic_launcher_round.png
│   │   │   │       │   ├── mipmap-mdpi/
│   │   │   │       │   │   ├── ic_launcher.png
│   │   │   │       │   │   ├── ic_launcher_foreground.png
│   │   │   │       │   │   └── ic_launcher_round.png
│   │   │   │       │   ├── mipmap-xhdpi/
│   │   │   │       │   │   ├── ic_launcher.png
│   │   │   │       │   │   ├── ic_launcher_foreground.png
│   │   │   │       │   │   └── ic_launcher_round.png
│   │   │   │       │   ├── mipmap-xxhdpi/
│   │   │   │       │   │   ├── ic_launcher.png
│   │   │   │       │   │   ├── ic_launcher_foreground.png
│   │   │   │       │   │   └── ic_launcher_round.png
│   │   │   │       │   ├── mipmap-xxxhdpi/
│   │   │   │       │   │   ├── ic_launcher.png
│   │   │   │       │   │   ├── ic_launcher_foreground.png
│   │   │   │       │   │   └── ic_launcher_round.png
│   │   │   │       │   ├── values/
│   │   │   │       │   │   ├── ic_launcher_background.xml
│   │   │   │       │   │   ├── strings.xml
│   │   │   │       │   │   └── styles.xml
│   │   │   │       │   └── xml/
│   │   │   │       │       └── file_paths.xml
│   │   │   │       └── AndroidManifest.xml
│   │   │   ├── .gitignore
│   │   │   ├── build.gradle
│   │   │   ├── capacitor.build.gradle
│   │   │   └── proguard-rules.pro
│   │   ├── gradle/
│   │   │   └── wrapper/
│   │   │       ├── gradle-wrapper.jar
│   │   │       └── gradle-wrapper.properties
│   │   ├── .gitignore
│   │   ├── build.gradle
│   │   ├── capacitor.settings.gradle
│   │   ├── gradle.properties
│   │   ├── gradlew
│   │   ├── gradlew.bat
│   │   ├── settings.gradle
│   │   └── variables.gradle
│   ├── offline-api/
│   │   ├── books.json
│   │   ├── tractates-bavli.json
│   │   ├── tractates-mishnah.json
│   │   ├── tractates-tosefta.json
│   │   └── tractates-yerushalmi.json
│   ├── scripts/
│   │   ├── build-icons.py  # Writes the Android launcher icons and splash screens from static/icons/icon-512.png.
│   │   └── build-web.mjs
│   ├── src/
│   │   ├── app-link.js
│   │   ├── google-shim.js
│   │   ├── native.js
│   │   ├── reminders.js
│   │   ├── share-file.js
│   │   ├── update-section.js
│   │   └── update.js
│   ├── tests/
│   │   ├── app-link.test.js
│   │   ├── device-answer.test.js
│   │   ├── google-shim.test.js
│   │   ├── reminders.test.js
│   │   ├── run-device-search.mjs
│   │   ├── share-file.test.js
│   │   └── update.test.js
│   ├── .gitignore
│   ├── capacitor.config.json
│   ├── package-lock.json
│   └── package.json
├── scripts/
│   ├── build_calendar.py              # Write the calendar months the page can show without asking the server.
│   ├── build_dataset.py               # Build the local datasets used by the app.
│   ├── build_gemara_english.py        # Build the English translation of the Gemara the reader lays over the Hebrew.
│   ├── build_hebcal_calendars.mjs
│   ├── build_mishnah_commentaries.py  # Build the commentaries the reader shows under each mishna but never searches.
│   ├── build_mishnayomi.mjs
│   ├── build_offline_api.py           # Write the answers the Android app gives for the book and tractate lists with no server.
│   ├── build_offline_sizes.py         # Write ``static/offline/sizes.json``: how much each thing the settings offer to save weighs.
│   ├── build_pages.py                 # Write the pages the page keeps ready, as files served with it, so they need no server.
│   ├── build_printed_dafim.py         # Write ``data/printed-dafim.json.gz``: the dafim of the printed Shas that hold no Bavli.
│   ├── build_sitemap.py               # Write ``static/sitemap.xml``: the home page, the Daf Yomi calendar and every page of the Bavli.
│   ├── build_yerushalmi_yomi.py       # Write ``data/yerushalmi-yomi.json``: the daf of the Yerushalmi Yomi cycle for every day.
│   ├── check_shared_files.py          # Check the files these sibling apps copy from one another for drift.
│   ├── gen_tree.py                    # Generate or check the annotated repository tree used in the docs.
│   └── load_test.py                   # Drive a running server with concurrent visitors and report whether memory and latency hold.
├── static/
│   ├── .well-known/
│   │   └── assetlinks.json
│   ├── fonts/
│   │   ├── 145bb454ae2ecea6.woff2
│   │   ├── 47fd31b9f82c47e7.woff2
│   │   ├── 49521b7424b7bf05.woff2
│   │   ├── 5de3cdf83e9e77e4.woff2
│   │   ├── OFL-frankruhllibre.txt
│   │   ├── OFL-heebo.txt
│   │   ├── c865f41c1449a848.woff2
│   │   ├── dfc65b566deaa578.woff2
│   │   ├── e48ed53ba920bb79.woff2
│   │   ├── ee611cb35f14bb2f.woff2
│   │   └── fonts.css
│   ├── gemara-titles/
│   │   ├── Berakhot.json
│   │   ├── Keritot.json
│   │   ├── Meilah.json
│   │   ├── Niddah.json
│   │   ├── Sanhedrin.json
│   │   ├── Shabbat.json
│   │   ├── Tamid.json
│   │   └── Temurah.json
│   ├── icons/
│   │   ├── app-icon.png
│   │   ├── app-icon.svg
│   │   ├── apple-touch-icon.png
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── web-192.png
│   │   └── web-512.png
│   ├── offline/
│   │   └── sizes.json
│   ├── pages/
│   │   ├── Berakhot.json
│   │   ├── Keritot.json
│   │   ├── Kinnim.json
│   │   ├── Meilah.json
│   │   ├── Middot.json
│   │   ├── Niddah.json
│   │   ├── Seder_Kodashim.json
│   │   ├── Seder_Moed.json
│   │   ├── Seder_Nashim.json
│   │   ├── Seder_Nezikin.json
│   │   ├── Seder_Tahorot.json
│   │   ├── Seder_Zeraim.json
│   │   ├── Shabbat.json
│   │   ├── Tamid.json
│   │   ├── Temurah.json
│   │   └── index.json
│   ├── vendor/
│   │   ├── daf-renderer/
│   │   │   ├── LICENSE-daf-renderer
│   │   │   ├── Mekorot-Rashi.ttf
│   │   │   ├── Mekorot-Vilna.ttf
│   │   │   ├── OFL-mekorot.txt
│   │   │   ├── README.md             # daf-renderer (vendored)
│   │   │   └── daf-renderer.umd.js
│   │   └── model-picker/
│   │       ├── browser-ai.js
│   │       ├── chunk-config.js
│   │       ├── main.css
│   │       └── main.js
│   ├── 404.html
│   ├── app.js
│   ├── bookmarks.js
│   ├── calendar-amudyomi.json
│   ├── calendar-avot.json
│   ├── calendar-bavli.json
│   ├── calendar-dafweekly.json
│   ├── calendar-mishnah.json
│   ├── calendar-perekyomi.json
│   ├── calendar-yerushalmi.json
│   ├── config.js
│   ├── device-answer.mjs
│   ├── device-search.mjs
│   ├── drive-sync.js
│   ├── fresh-copy.js
│   ├── guide-lessons.js
│   ├── guide.js
│   ├── i18n.js
│   ├── index.html
│   ├── install-offer.js
│   ├── learned-mishnayot.js
│   ├── manifest.json
│   ├── mishnah-titles.json
│   ├── offline-store.js
│   ├── privacy.html
│   ├── reader-menu.js
│   ├── reader-steps.js
│   ├── robots.txt
│   ├── router.js
│   ├── saved-first.js
│   ├── saved-search.mjs
│   ├── sitemap.xml
│   ├── styles.css
│   ├── sw.js
│   ├── talmud-reviews.js
│   ├── telemetry.js
│   └── theme.js
├── tests/
│   ├── static/
│   │   ├── bookmarks.test.js
│   │   ├── drive-sync.test.js
│   │   ├── failure-cause.test.js
│   │   ├── fresh-copy.test.js
│   │   ├── guide-lessons.test.js
│   │   ├── guide.test.js
│   │   ├── install-offer.test.js
│   │   ├── learned-mishnayot.test.js
│   │   ├── model-name.test.js
│   │   ├── offline-store.test.js
│   │   ├── reader-menu.test.js
│   │   ├── reader-steps.test.js
│   │   ├── router.test.js
│   │   ├── saved-first.test.js
│   │   ├── saved-search.test.js
│   │   ├── sw.test.js
│   │   ├── talmud-reviews.test.js
│   │   └── telemetry.test.js
│   ├── conftest.py                    # Test configuration: every book and commentary is enabled, so the API tests can reach them.
│   ├── test_access_log.py             # Tests for app/access_log.py: visitors' details stay out of the access log.
│   ├── test_ai.py                     # Tests for app/ai.py and POST /api/analyze/prompt -- the optional AI feature.
│   ├── test_archive_corpus.py         # Tests for app/archive_corpus.py: a book indexed one tractate at a time from a zip.
│   ├── test_body_limit.py             # Tests for app/body_limit.py: the cap on a request's body.
│   ├── test_books.py                  # Tests for app/books.py: the book registry, configuration, and lazy loading.
│   ├── test_build_calendar.py         # Tests for scripts/build_calendar.py: the calendar months shipped with the page.
│   ├── test_build_dataset.py          # Tests for scripts/build_dataset.py: the pure helpers, not the network fetches.
│   ├── test_build_gemara_english.py   # Tests for scripts/build_gemara_english.py, on synthetic data (no network).
│   ├── test_build_pages.py            # Tests for scripts/build_pages.py: the Mishnah and the coming dafim shipped with the page.
│   ├── test_build_printed_dafim.py    # Tests for scripts/build_printed_dafim.py: laying a text out by the print's pages.
│   ├── test_build_sitemap.py          # Tests for scripts/build_sitemap.py: the sitemap shipped with the page.
│   ├── test_build_yerushalmi_yomi.py  # Tests for scripts/build_yerushalmi_yomi.py: reading a day of Sefaria's calendar.
│   ├── test_check_shared_files.py     # Tests for scripts/check_shared_files.py: drift between the files the sibling apps share.
│   ├── test_citation.py               # Tests for app/citation.py: ref packing and the folio citation scheme.
│   ├── test_client_errors.py          # Tests for app/client_errors.py: the log line written for a browser's error report.
│   ├── test_commentary.py             # Tests for app/commentary.py: a commentary's comments on one page, on the real data.
│   ├── test_commentary_store.py       # Tests for app/commentary_store.py: display-only commentaries, read a tractate at a time.
│   ├── test_corpus.py                 # Tests for app/corpus.py: the compact word index.
│   ├── test_cors.py                   # Which origins other than the API's own may call it from a browser.
│   ├── test_dafyomi.py                # Tests for app/dafyomi.py and /api/dafyomi: the Daf Yomi calendar.
│   ├── test_device_search.py          # The search that runs on the device (static/device-search.mjs) answers as the server does.
│   ├── test_feedback.py               # Tests for app/feedback.py and POST /api/feedback.
│   ├── test_gemara_search.py          # Tests for app/gemara_search.py and /api/search?lang=en, on a small archive and the real one.
│   ├── test_gemara_titles.py          # Tests for static/gemara-titles: the titles above the subjects on a page of Gemara.
│   ├── test_gemara_translation.py     # Tests for app/gemara_translation.py and /api/daf/translation, on the real archive.
│   ├── test_health.py                 # Tests for app/health.py and the health routes that report memory.
│   ├── test_hebcalcycles.py           # Tests for app/hebcalcycles.py and its endpoints: Perek Yomi, Daf-a-Week and Amud Yomi.
│   ├── test_hebrew.py                 # Tests for the Hebrew/Aramaic normalization primitives.
│   ├── test_load_test.py              # Tests for scripts/load_test.py: whether a run passes or fails.
│   ├── test_lru.py                    # Tests for app/lru.py: the bounded LRU cache.
│   ├── test_manifest.py               # Tests for static/manifest.json: what the installed app is allowed to do.
│   ├── test_memory_guard.py           # Tests for app/memory_guard.py: the RSS watchdog that evicts before a load.
│   ├── test_mishnah_commentary.py     # Tests for app/mishnah_commentary.py and /api/mishnah-commentary, on the real archives.
│   ├── test_mishnah_titles.py         # Tests for static/mishnah-titles.json: the titles above the mishnayot of a chapter.
│   ├── test_mishnayomi.py             # Tests for app/mishnayomi.py and /api/mishnayomi: the Mishna Yomi calendar.
│   ├── test_offline_sizes.py          # The sizes the settings show before anything is saved (scripts/build_offline_sizes.py).
│   ├── test_operator_token.py         # Tests for app/operator_token.py.
│   ├── test_pages.py                  # Tests for the addresses of the reader's pages (app/main.py serves the app at them).
│   ├── test_printed_dafim.py          # Tests for app/printed_dafim.py and its data: Shekalim, Kinnim and Middot read by daf.
│   ├── test_privacy_page.py           # Tests for static/privacy.html: it names every kind of data the app keeps in the browser.
│   ├── test_rate_limit.py             # Tests for app/rate_limit.py: per-client token buckets for the API.
│   ├── test_reader.py                 # Tests for app/reader.py: reading one page of the Bavli, on the real data.
│   ├── test_search.py                 # Tests for the corpus, matching logic, and API -- against the real committed corpus rather than a fixture, the same way פסוק לשם's tests do.
│   ├── test_static_page.py            # Tests for the page's stylesheet and strings: a readable header, a message for each failure.
│   └── test_yerushalmiyomi.py         # Tests for app/yerushalmiyomi.py and /api/yerushalmiyomi: the Yerushalmi Yomi calendar.
├── .ai
├── .ai-sync-state.json
├── .env.example
├── .gitignore
├── .gitmodules
├── AGENTS.md
├── CLAUDE.md
├── Dockerfile
├── GEMINI.md
├── LICENSE
├── README.md             # Shas Radar — search the Talmud for words, names, and phrases
├── SECURITY.md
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
