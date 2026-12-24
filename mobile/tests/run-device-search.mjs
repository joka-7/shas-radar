// Run by tests/test_device_search.py: searches a dataset with the phone's engine and prints the answers.
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { indexBook, parseQueries, search } from "../../static/device-search.mjs";

const [path, cases] = process.argv.slice(2);
const corpus = indexBook(JSON.parse(gunzipSync(await readFile(path))));
const answers = JSON.parse(cases).map(([q, options]) => search(corpus, parseQueries(q), options));
process.stdout.write(JSON.stringify(answers));
