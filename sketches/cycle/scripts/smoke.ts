/**
 * Plays the built page through a whole 쥐의 해 on the old screens: every gift is taken with a tap, a good table (found by the search) is put into the saved year, a piece is called over on the first nights, and every fight is watched to its end.
 * Checks that nothing breaks and that the finished year is written into the profile. The new screens get their own test in the second phase.
 * `npx tsx sketches/cycle/scripts/smoke.ts` after a build; needs Playwright (NODE_PATH=$(npm root -g) if it is global). Screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { call, callBlock, NIGHTS, odds, layOut, Search, stockOf, waiting, type Profile, type Trip } from '../core';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'cycle-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const html = readFileSync(resolve(import.meta.dirname, '../dist/index.html'), 'utf8');
const KEY = 'aekmagi-cycle-1';
const problems: string[] = [];

/** The same things in another order on the table, strong enough, with a piece or two if it carries them. */
function lay(trip: Trip): Trip {
  for (const n of trip.night < 5 ? [2, 1, 0] : [0]) {
    let t = trip;
    if (!callBlock(t)) for (const p of waiting(t).slice(0, n)) t = call(t, p) ?? t;
    const s = new Search(stockOf(t.run.things), t.run.foe, 7, undefined, 1.2);
    s.step(2500);
    const run = { ...layOut(s.best, t.run.foe), nextId: 100 * (t.night + 2) };
    if (n === 0 || odds(run) >= 0.95) return { ...t, run };
  }
  return trip;
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
page.on('pageerror', (e: Error) => problems.push(String(e)));
page.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && problems.push(m.text()));
await page.route('**/*', (r: { fulfill(x: object): void }) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto('https://sketch.test/');
assert.equal(await page.title(), '열두 해');
const read = (): Promise<{ trip: Trip; profile: Profile }> => page.evaluate((k: string) => JSON.parse(localStorage.getItem(k)!), KEY);
let fights = 0;
for (let guard = 0; guard < 30; guard++) {
  const { trip } = await read();
  if (trip.done) break;
  if (trip.choosing) {
    await page.locator('.offer .take').first().tap({ force: true });
    continue;
  }
  const next = lay(trip);
  await page.evaluate(([k, t]: [string, Trip]) => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), trip: t })), [KEY, next] as [string, Trip]);
  await page.reload();
  await page.screenshot({ path: join(SHOTS, `${trip.night + 1}-lay.png`) });
  await page.locator('footer .go').tap({ force: true });
  await page.locator('footer .fast').tap({ force: true });
  await page.locator('.panel .go').waitFor({ timeout: 40000 });
  fights++;
  await page.screenshot({ path: join(SHOTS, `${trip.night + 1}-after-${fights}.png`) });
  await page.waitForTimeout(900);
  await page.locator('.panel .go').tap({ force: true });
  await page.waitForTimeout(400);
}
const { trip, profile } = await read();
await page.screenshot({ path: join(SHOTS, 'end.png') });
await browser.close();
assert.deepEqual(problems, []);
assert(trip.done, `the year came to its end (night ${NIGHTS[trip.night]!.name})`);
assert.deepEqual([profile.finished, profile.tools], [['rat'], ['sieve']]);
assert(profile.found.length > 8);
console.log(`a year in ${fights} fights, ${profile.found.length} entries found; pictures in ${SHOTS}`);
