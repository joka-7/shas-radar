// The Hebrew text search of app/search.py, run on the phone over the same datasets, so the app
// searches with no network. tests/test_device_search.py runs both on the same queries and fails
// when they part. Each function follows its Python namesake.
//
// A tractate is kept as its paragraphs plus one string of its normalized words, " w w w ": finding a
// word, a word's ending or a phrase is then a substring search, with no index to build or hold.

const WORD_RUN = /[א-ת\u0591-\u05BD\u05BF-\u05C5\u05C7]+/g;
const MARKS = /[\u0591-\u05BD\u05BF-\u05C5\u05C7]/g;
const HEBREW_LETTER = /[א-ת]/;
const FINALS = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const SEPARATORS = /[,،;]/;
const MAX_QUERIES = 5;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const DEFAULT_CONTEXT = 5;
const MAX_CONTEXT = 50;

const normalizeFinals = (text) => text.replace(/[ךםןףץ]/g, (letter) => FINALS[letter]);
const pointedForm = (word) => normalizeFinals(word.normalize("NFC"));
const hasMarks = (word) => word.search(MARKS) !== -1;

/** (raw, normalized) words in reading order: app/hebrew.py's tokenize. */
function tokenize(text) {
  const tokens = [];
  for (const [raw] of text.matchAll(WORD_RUN)) {
    const word = normalizeFinals(raw.replace(MARKS, ""));
    if (word) tokens.push({ raw, word });
  }
  return tokens;
}

const GEMATRIA = [[400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"], [90, "צ"], [80, "פ"], [70, "ע"],
  [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"], [9, "ט"], [8, "ח"], [7, "ז"],
  [6, "ו"], [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"]];

function heNumber(value) {
  if (value <= 0) return String(value);
  let text = "";
  let rest = value;
  while (rest > 0) {
    if (rest === 15 || rest === 16) {
      text += rest === 15 ? "טו" : "טז";
      break;
    }
    const [number, letter] = GEMATRIA.find(([n]) => rest >= n);
    text += letter;
    rest -= number;
  }
  return text.length === 1 ? text : `${text.slice(0, -1)}״${text.slice(-1)}`;
}

/** app/citation.py: how a location is cited and linked, by the dataset's scheme. */
function cite(scheme, tractate, ref) {
  const slug = tractate.sefariaTitle.replaceAll(" ", "_");
  if (scheme === "daf") {
    const [daf, side] = ref;
    const amud = side === 0 ? "a" : "b";
    return {
      fields: { daf, amud },
      citation: `${tractate.he} ${heNumber(daf)}${amud === "a" ? "." : ":"}`,
      citationEn: `${tractate.en} ${daf}${amud}`,
      sefariaUrl: `https://www.sefaria.org/${slug}.${daf}${amud}`,
    };
  }
  const names = ["chapter", "section", "segment"];
  return {
    fields: Object.fromEntries(ref.map((part, i) => [names[i], part])),
    citation: `${tractate.he} ${heNumber(ref[0])}:${heNumber(ref[1])}`,
    citationEn: `${tractate.en} ${ref[0]}:${ref[1]}`,
    sefariaUrl: `https://www.sefaria.org/${slug}.${ref.join(".")}`,
  };
}

function indexTractate(entry) {
  const texts = [];
  const refs = [];
  const starts = [];
  const offsets = []; // where each word starts in `words`
  const parts = [" "];
  let length = 1;
  for (const section of entry.sections) {
    for (const text of section.segments) {
      const tokens = tokenize(text);
      if (!tokens.length) continue;
      texts.push(text);
      refs.push(section.ref);
      starts.push(offsets.length);
      for (const { word } of tokens) {
        offsets.push(length);
        parts.push(`${word} `);
        length += word.length + 1;
      }
    }
  }
  return { he: entry.he, en: entry.en, seder: entry.seder, sederHe: entry.sederHe, sefariaTitle: entry.sefariaTitle,
    texts, refs, starts: Uint32Array.from(starts), offsets: Uint32Array.from(offsets), words: parts.join("") };
}

/** A dataset written by scripts/build_dataset.py, ready to search. */
export function indexBook(dataset) {
  return { book: dataset.book, scheme: dataset.citationScheme, tractates: dataset.tractates.map(indexTractate) };
}

// The index of the last value in the ascending `values` that is <= target.
function lastAtMost(values, target) {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (values[middle] <= target) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

function segmentTokens(tractate, index) {
  return tokenize(tractate.texts[index]).map((token) => token.raw);
}

/** The printed words [from, to) of the tractate's stream. */
function rawWords(tractate, from, to) {
  const end = Math.min(to, tractate.offsets.length);
  const out = [];
  for (let at = from; at < end; ) {
    const segment = lastAtMost(tractate.starts, at);
    const words = segmentTokens(tractate, segment).slice(at - tractate.starts[segment], end - tractate.starts[segment]);
    out.push(...words);
    at += words.length;
  }
  return out;
}

function pointingAgrees(tractate, start, pointed, firstIsExact) {
  if (!pointed.some(Boolean)) return true;
  const printed = rawWords(tractate, start, start + pointed.length).map(pointedForm);
  return pointed.every((wanted, i) => {
    if (wanted === null) return true;
    return i === 0 && !firstIsExact ? printed[i].endsWith(wanted) : printed[i] === wanted;
  });
}

/**
 * One tractate's matches of a word or phrase: the exact ones by position, then those whose first word
 * carries a prefix, by that word's first appearance and then by position (find_with_prefix).
 */
function matchesIn(tractate, query) {
  const needle = `${query.words.join(" ")} `;
  const { words, offsets } = tractate;
  const exact = [];
  const prefixed = [];
  for (let at = words.indexOf(needle); at !== -1; at = words.indexOf(needle, at + 1)) {
    const wordStart = words.lastIndexOf(" ", at) + 1;
    const start = lastAtMost(offsets, wordStart);
    const isExact = wordStart === at;
    if (!pointingAgrees(tractate, start, query.pointed, isExact)) continue;
    if (isExact) exact.push({ tractate, start, kind: "exact" });
    else prefixed.push({ tractate, start, kind: "withPrefix", first: words.slice(wordStart, at + query.words[0].length) });
  }
  const seen = new Map();
  const firstSeen = (word) => {
    if (!seen.has(word)) seen.set(word, words.indexOf(` ${word} `));
    return seen.get(word);
  };
  prefixed.sort((a, b) => firstSeen(a.first) - firstSeen(b.first) || a.start - b.start);
  return { exact, prefixed };
}

function serializeMatch(corpus, match, length, before, after) {
  const { tractate, start } = match;
  const segment = lastAtMost(tractate.starts, start);
  const ref = tractate.refs[segment];
  let first = segment;
  while (first > 0 && String(tractate.refs[first - 1]) === String(ref)) first -= 1;
  const { fields, citation, citationEn, sefariaUrl } = cite(corpus.scheme, tractate, ref);
  return {
    book: corpus.book,
    kind: match.kind,
    before: rawWords(tractate, Math.max(0, start - before), start).join(" "),
    match: rawWords(tractate, start, start + length).join(" "),
    after: rawWords(tractate, start + length, start + length + after).join(" "),
    tractate: { he: tractate.he, en: tractate.en },
    seder: { he: tractate.sederHe, en: tractate.seder },
    ref: [...ref],
    ...fields,
    citation,
    citationEn,
    sefariaUrl,
    segment: segment - first,
    fullParagraph: tractate.texts[segment],
  };
}

/**
 * The terms of a search box's text, or null when the server should answer it (it words the refusal).
 *
 * @param {string} raw
 */
export function parseQueries(raw) {
  const parts = raw.split(SEPARATORS).map((part) => part.trim()).filter(Boolean);
  if (!parts.length || parts.length > MAX_QUERIES) return null;
  const queries = parts.map((part) => {
    const tokens = HEBREW_LETTER.test(part) ? tokenize(part) : [];
    return {
      raw: part,
      words: tokens.map((token) => token.word),
      pointed: tokens.map((token) => (hasMarks(token.raw) ? pointedForm(token.raw) : null)),
    };
  });
  return queries.every((query) => query.words.length) ? queries : null;
}

const clamp = (value, fallback, low, high) => Math.max(low, Math.min(Number.isInteger(value) ? value : fallback, high));

/**
 * What GET /api/search answers for a book (search in app/search.py).
 *
 * @param {ReturnType<typeof indexBook>} corpus
 * @param {NonNullable<ReturnType<typeof parseQueries>>} queries
 * @param {{ before?: number, after?: number, limit?: number, offset?: number, tractate?: string | null }} [options]
 */
export function search(corpus, queries, options = {}) {
  const before = clamp(options.before, DEFAULT_CONTEXT, 1, MAX_CONTEXT);
  const after = clamp(options.after, DEFAULT_CONTEXT, 1, MAX_CONTEXT);
  const limit = clamp(options.limit, DEFAULT_LIMIT, 1, MAX_LIMIT);
  const offset = Math.max(0, options.offset || 0);
  const scope = options.tractate
    ? corpus.tractates.filter((t) => t.he === options.tractate || t.sederHe === options.tractate)
    : corpus.tractates;
  const groups = queries.map((query) => {
    const found = scope.map((tractate) => matchesIn(tractate, query));
    const exact = found.flatMap((f) => f.exact);
    const all = [...exact, ...found.flatMap((f) => f.prefixed)];
    return {
      query: query.raw,
      isPhrase: query.words.length > 1,
      total: all.length,
      exactTotal: exact.length,
      prefixTotal: all.length - exact.length,
      results: all.slice(offset, offset + limit).map((m) => serializeMatch(corpus, m, query.words.length, before, after)),
    };
  });
  return { before, after, groups };
}
