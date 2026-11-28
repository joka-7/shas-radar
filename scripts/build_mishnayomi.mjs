#!/usr/bin/env node
/**
 * Build data/mishnayomi.json: the Mishna Yomi cycle as a table, for app/mishnayomi.py.
 *
 * The cycle is two mishnayot a day for 2,096 days (4,192 mishnayot), and it counts the
 * mishnayot of each chapter a little differently from Sefaria's Mishnah text, so the table is
 * taken from the cycle itself: @hebcal/learning's MishnaYomiIndex, read over one whole cycle
 * (every mishna of it, in order), keeping each tractate's mishnayot per chapter.
 *
 *     npm install --no-save @hebcal/learning
 *     node scripts/build_mishnayomi.mjs
 */
import { MishnaYomiIndex } from '@hebcal/learning';
import { writeFileSync } from 'node:fs';

const CYCLE_START = '2021-12-25'; // Berakhot 1:1
const CYCLE_DAYS = 2096;
const index = new MishnaYomiIndex();
const start = Date.parse(`${CYCLE_START}T00:00:00Z`);

const tractates = [];
for (let day = 0; day < CYCLE_DAYS; day++) {
  for (const { k, v } of index.lookup(new Date(start + day * 86_400_000))) {
    const [chapter, mishnah] = v.split(':').map(Number);
    if (tractates.at(-1)?.en !== k) tractates.push({ en: k, chapters: [] });
    const chapters = tractates.at(-1).chapters;
    chapters[chapter - 1] = Math.max(chapters[chapter - 1] ?? 0, mishnah);
  }
}

const mishnayot = tractates.flatMap((t) => t.chapters).reduce((a, b) => a + b, 0);
if (mishnayot !== CYCLE_DAYS * 2) throw new Error(`expected ${CYCLE_DAYS * 2} mishnayot, got ${mishnayot}`);
const out = new URL('../data/mishnayomi.json', import.meta.url);
writeFileSync(out, JSON.stringify({ cycleStart: CYCLE_START, cycleDays: CYCLE_DAYS, tractates }) + '\n');
console.log(`wrote ${out.pathname}: ${tractates.length} tractates, ${mishnayot} mishnayot`);
