#!/usr/bin/env node
/**
 * Build data/hebcal-calendars.json: three more worldwide cycles, as @hebcal/learning answers them.
 *
 * Perek Yomi (a chapter of the Mishnah a day), Pirkei Avot (the chapters read on the Shabbatot of
 * summer), Daf-a-Week (one daf of the Bavli for each week)
 * and Dirshu's Amud Yomi (one amud of the Bavli a day) are kept exactly as the library gives
 * them, with its tractate names; app/hebcalcycles.py maps those onto this app's tractates.
 *
 *     npm install --no-save @hebcal/learning
 *     node scripts/build_hebcal_calendars.mjs
 */
import { calculateDirshuAmud, dafWeekly, perekYomi, pirkeiAvot } from '@hebcal/learning';
import { HDate } from '@hebcal/hdate';
import { writeFileSync } from 'node:fs';

const FIRST_DAY = '2025-01-01';
const LAST_DAY = '2031-12-31';

const perek = {};
const week = {};
const amud = {};
const avot = {};
const first = Date.parse(`${FIRST_DAY}T12:00:00Z`);
const last = Date.parse(`${LAST_DAY}T12:00:00Z`);
for (let time = first; time <= last; time += 86_400_000) {
  const iso = new Date(time).toISOString().slice(0, 10);
  const hdate = new HDate(new Date(time));
  const chapter = perekYomi(hdate);
  const daf = dafWeekly(hdate);
  const half = calculateDirshuAmud(hdate);
  if (chapter) perek[iso] = [chapter.k, chapter.v];
  if (daf) week[iso] = [daf.name, daf.blatt];
  if (half) amud[iso] = [half.name, half.amud, half.side];
  const summer = pirkeiAvot(hdate);
  if (summer) avot[iso] = summer;
}

const file = new URL('../data/hebcal-calendars.json', import.meta.url);
const cycles = { perekYomi: perek, dafWeekly: week, amudYomi: amud, avot };
writeFileSync(file, JSON.stringify({ firstDay: FIRST_DAY, lastDay: LAST_DAY, cycles }) + '\n');
for (const [name, days] of Object.entries(cycles)) console.log(`${name.padEnd(10)} ${Object.keys(days).length} days`);
