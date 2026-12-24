// Books the website keeps for searching with no connection: the visitor saves one, and the search of
// static/device-search.mjs then answers for it whenever the server can't be reached.
import { createDeviceAnswer } from "./device-answer.mjs";

const CACHE = "shas-radar-search-v1"; // static/sw.js keeps it

/** What can be saved, by book id, with the bytes its download takes. */
export const SAVABLE = {
  "bavli": 5322222,
  "mishnah": 561325,
  "yerushalmi": 2396438,
  "tosefta": 632235,
};

const listFile = (id) => `/offline-api/tractates-${id}.json`;
const bookFile = (id) => `/books/${id}.gzdata`;
const BOOKS_FILE = "/offline-api/books.json";

/**
 * @param {(path: string) => Promise<Response>} fetchFromApi Asks the server, with no offline fallback.
 * @param {CacheStorage} storage
 */
export function createSavedSearch(fetchFromApi, storage = globalThis.caches) {
  const open = () => storage.open(CACHE);
  const read = async (file) => (await (await open()).match(file)) ?? new Response(null, { status: 404 });
  let device = createDeviceAnswer(read);

  async function keep(path, file) {
    const response = await fetchFromApi(path);
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    await (await open()).put(file, response);
  }

  return {
    /** The saved answer to an API path, or null. */
    async answer(path, options) {
      const url = new URL(path, "https://localhost");
      const id = url.searchParams.get("book") ?? "bavli";
      // A book's own file is written last, so its presence means the whole of it was saved.
      if (url.pathname !== "/api/books" && !(await (await open()).match(bookFile(id)))) return null;
      const response = await device(path, options);
      return response?.ok ? response : null;
    },
    async save(id) {
      if (!Object.hasOwn(SAVABLE, id)) throw new Error(`no such book to save: ${id}`);
      await keep("/api/books", BOOKS_FILE);
      await keep(`/api/tractates?book=${id}`, listFile(id));
      await keep(`/api/books/${id}/dataset`, bookFile(id));
    },
    async remove(id) {
      const cache = await open();
      await Promise.all([cache.delete(bookFile(id)), cache.delete(listFile(id))]);
      device = createDeviceAnswer(read); // drop the copy held in memory
    },
    async removeAll() {
      await storage.delete(CACHE);
      device = createDeviceAnswer(read);
    },
    /** The ids of the books saved. */
    async saved() {
      const cache = await open();
      const found = await Promise.all(Object.keys(SAVABLE).map(async (id) => ((await cache.match(bookFile(id))) ? id : null)));
      return found.filter(Boolean);
    },
  };
}
