// Answers the page's searches from book datasets held on the device: inside the Android app, or saved by the website.
import { indexBook, parseQueries, search } from "./device-search.mjs";

/** The books the app carries, by the id the server gives them, and their dataset files. */
export const DEVICE_BOOKS = { bavli: "shas", mishnah: "mishnah", yerushalmi: "yerushalmi", tosefta: "tosefta" };

async function readDataset(response) {
  if (!response.ok) throw new Error(`the book answered ${response.status}`);
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
}

/**
 * @param {typeof fetch} fetchFn Reads the app's own files.
 * @returns {(path: string, options?: { signal?: AbortSignal }) => Promise<Response> | null}
 *   null for what only the server answers.
 */
export function createDeviceAnswer(fetchFn) {
  // One book at a time: a phone has no room to hold them all, and a visitor searches one at a time.
  let held = { id: null, corpus: null };
  const load = (id) => {
    if (held.id !== id) {
      const corpus = fetchFn(`/books/${id}.gzdata`).then(readDataset).then(indexBook);
      held = { id, corpus };
      corpus.catch(() => {
        held = { id: null, corpus: null };
      });
    }
    return held.corpus;
  };

  return (path, options = {}) => {
    const url = new URL(path, "https://localhost");
    const params = url.searchParams;
    const id = params.get("book") ?? "bavli";
    if (url.pathname === "/api/books") return fetchFn("/offline-api/books.json");
    if (!Object.hasOwn(DEVICE_BOOKS, id)) return null;
    if (url.pathname === "/api/tractates") return fetchFn(`/offline-api/tractates-${id}.json`);
    if (url.pathname !== "/api/search" || params.get("lang") === "en") return null;
    const queries = parseQueries(params.get("q") ?? "");
    if (!queries) return null;
    const number = (name) => (params.has(name) ? Number(params.get(name)) : undefined);
    return load(id).then((corpus) => {
      options.signal?.throwIfAborted();
      const tractate = params.get("tractate");
      const body = search(corpus, queries, {
        tractate,
        before: number("before"),
        after: number("after"),
        limit: number("limit"),
        offset: number("offset"),
      });
      return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    });
  };
}
