/**
 * Plays the built page with a finger, at two sizes: from an empty save through a whole 쥐의 해 to its end, the 도감, the choice of tools for 소의 해, a night of it with two lost fights and a loan, then from written saves a night of 호랑이의 해 and the beginning of a 매운 바퀴.
 * One thing is really dragged into a place and one really onto another; the other tables are found by the search and put into the saved year. On every screen it checks that nothing is wider than the page, that every button can be hit on 44 px, and that nothing was reported to the console.
 * `npx tsx sketches/cycle/scripts/smoke.ts` after a build; needs Playwright (NODE_PATH=$(npm root -g) if it is global). Screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { call, callBlock, ENTRIES, facing, find, join as joined, layOut, newProfile, odds, Search, stockOf, waiting, type Profile, type Run, type Trip } from '../core';
import { newSave, type Save } from '../app/store';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'cycle-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const html = readFileSync(resolve(import.meta.dirname, '../dist/index.html'), 'utf8');
const KEY = 'aekmagi-cycle-1';
const URL_ = 'https://sketch.test/';

/** A table that is strong enough for tonight and, before the last night, for up to `n` pieces; `called`: put the call into the saved year as well. */
function lay(trip: Trip, most: number, over: boolean): Trip {
  for (let n = trip.night < 5 ? most : 0; n >= 0; n--) {
    let t = trip;
    if (!callBlock(t)) for (const p of waiting(t).slice(0, n)) t = call(t, p) ?? t;
    const s = new Search(stockOf(t.run.things), t.run.foe, 7, undefined, 1.2);
    s.step(2500);
    const run = { ...layOut(s.best, t.run.foe), nextId: 100 * (t.night + 2) };
    if (n === 0 || odds(run) >= 0.95) return over ? { ...t, run } : facing({ ...t, call: [], run });
  }
  return trip;
}
/** A table that cannot win: one fan. */
const weak = (trip: Trip): Trip => ({ ...trip, run: { ...trip.run, things: [...trip.run.things, { id: 990, tool: 'fan', lv: 1, elv: 1 }], at: { 990: 4 }, nextId: 991 } });

const browser = await chromium.launch();
async function play(width: number, height: number): Promise<string> {
  const problems: string[] = [];
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('pageerror', (e: Error) => problems.push(String(e)));
  page.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && problems.push(m.text()));
  await page.route('**/*', (r: { fulfill(x: object): void }) => r.fulfill({ contentType: 'text/html', body: html }));
  // tsx wraps named functions in a helper that the page does not have.
  await page.addInitScript({ content: 'globalThis.__name = (f) => f;' });
  // Every year of the test has the same seed.
  await page.addInitScript(() => (crypto.getRandomValues = ((a: Uint32Array) => a.fill(2 * 12)) as never));
  await page.goto(URL_);
  const cdp = await context.newCDPSession(page);
  const read = (): Promise<Save> => page.evaluate((k: string) => JSON.parse(localStorage.getItem(k)!), KEY);
  const write = async (change: (s: Save) => Save): Promise<void> => {
    const s = change(await read());
    await page.evaluate(([k, x]: [string, Save]) => localStorage.setItem(k, JSON.stringify(x)), [KEY, s] as [string, Save]);
    await page.reload();
  };
  const state = (): Promise<{ run: Run; mode: string; trip: Trip }> => page.evaluate(() => { const y = (window as never as { __year: { run: unknown; mode: unknown; trip: unknown } }).__year; return { run: y.run, mode: y.mode, trip: y.trip }; }) as never;
  const tap = async (what: string): Promise<void> => {
    // The gifts are still on their way out of the pouch for a moment.
    if (what === '.offer') await page.waitForTimeout(950);
    await page.locator(what).first().tap({ force: true });
    await page.waitForTimeout(60);
  };
  let shots = 0;
  const shot = async (name: string, settle = 700): Promise<void> => {
    await page.waitForTimeout(settle);
    await page.screenshot({ path: join(SHOTS, `${width}-${String(++shots).padStart(2, '0')}-${name}.png`) });
    const wrong: string[] = await page.evaluate(() => {
      const app = document.getElementById('app')!;
      const box = app.getBoundingClientRect();
      const out: string[] = [];
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth || app.scrollHeight > app.clientHeight + 1) out.push(`the page is bigger than its frame: ${app.scrollHeight}`);
      const shown = (e: Element): boolean => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      for (const e of app.querySelectorAll<HTMLElement>('*')) {
        if (e.closest('svg, .crowd, .fx, .squall, .item, .entries') || !shown(e) || e.children.length || !e.textContent) continue;
        const r = e.getBoundingClientRect();
        const p = e.parentElement!.closest('button, .panel, .offer, .seat, .slip, .night')?.getBoundingClientRect();
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1) out.push(`outside the page: ${e.textContent}`);
        else if (p && !e.closest('.seat') && (r.left < p.left - 1 || r.right > p.right + 1 || r.bottom > p.bottom + 2)) out.push(`outside its box: ${e.textContent}`);
      }
      for (const b of app.querySelectorAll<HTMLButtonElement>('button')) {
        if (!shown(b) || b.disabled || b.closest('.entries')) continue;
        const r = b.getBoundingClientRect();
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
        const hit = document.elementFromPoint(x, y);
        if (!hit || !b.contains(hit)) continue; // Something lies over it on purpose.
        for (const [dx, dy] of [[-21, 0], [21, 0], [0, -21], [0, 21]] as const) {
          // Nothing there at all: a fight shakes the page by a pixel or two, over the edge of the screen.
          const there = document.elementFromPoint(x + dx, y + dy);
          if (there && !b.contains(there)) out.push(`hard to hit: ${b.textContent || b.getAttribute('aria-label')} ${Math.round(r.width)}×${Math.round(r.height)}, ${there.className} lies over it`);
        }
      }
      return [...new Set(out)];
    });
    problems.push(...wrong.map((w) => `${width} ${name}: ${w}`));
  };
  const drag = async (from: string, to: string): Promise<void> => {
    const mid = async (s: string): Promise<{ x: number; y: number }> => { const b = (await page.locator(s).first().boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const a = await mid(from);
    const b = await mid(to);
    // The held thing floats above the finger by 0.55 of a place.
    const lift = 0.55 * (await page.evaluate(() => (window as never as { __year: { cell: number } }).__year.cell));
    const at = (x: number, y: number): object => ({ touchPoints: [{ x, y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', ...at(a.x, a.y) });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', ...at(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y + lift - a.y) * i) / 8) });
    await shot('dragging', 60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(100);
  };
  /** From the table to the panel after the fight. */
  const fightOn = async (name?: string): Promise<void> => {
    await tap('footer .go');
    if (name) {
      await shot(`${name}-begins`, 700);
      await shot(`${name}-fight`, 1700);
    }
    await tap('footer .fast');
    await page.locator('.panel .go').waitFor({ timeout: 40000 });
    await page.waitForTimeout(900);
  };
  const night = async (name: string | undefined, most = 2): Promise<void> => {
    for (let k = 0; k < 6; k++) {
      await write((s) => ({ ...s, trip: lay(s.trip!, k ? 0 : most, true) }));
      await fightOn(k ? undefined : name);
      if ((await state()).mode === 'won') return;
      await shot('lost-on-the-way', 2500);
      await tap('.panel .go');
    }
    assert.fail('the night was not won');
  };

  // ---------- an empty save, and a broken one ----------
  assert.equal(await page.title(), '열두 해');
  assert.equal((await state()).mode, 'home');
  await shot('home-first');
  assert.equal(await page.locator('.yearcard.locked').count(), 2);
  await page.evaluate((k: string) => localStorage.setItem(k, '{"trip":{"night":9},"profile":{"tools":"?"}'), KEY);
  await page.reload();
  assert.equal(await page.locator('.yearcard.locked').count(), 2);

  // ---------- a whole 쥐의 해 ----------
  await tap('[data-pick=rat]');
  await shot('calendar');
  await tap('.offer');
  await shot('table-first');
  await tap('.titled, .steps');
  await tap('.view .go');
  const first = await state();
  const loose = first.run.things.find((t) => t.tool === 'salt' && first.run.at[t.id] === undefined)!;
  await drag(`.slot .item[data-id='${loose.id}']`, `.dish[data-slot='3']`);
  assert.equal((await state()).run.at[loose.id], 3, 'dragged into a place');
  let merged = false;
  let calls = 0;
  for (let guard = 0; guard < 40; guard++) {
    const { trip, ended } = await read();
    if (ended) break;
    if (trip!.choosing) {
      if (trip!.night === 2) {
        await tap('.bagbutton');
        await shot('bag', 300);
        await tap('.cloth .side');
        await tap('.shake');
      }
      // Something that is there already is taken rather than another thing, so that two can be put together.
      const names: string[] = await page.locator('.offer > b').allTextContents();
      const twin = merged ? 0 : Math.max(0, names.findIndex((n) => ['화살', '소금', '불', '방패연', '부채'].includes(n)));
      await page.waitForTimeout(950);
      await page.locator('.offer').nth(twin).tap({ force: true });
      await page.waitForTimeout(80);
      continue;
    }
    if (!merged) {
      const { run } = await state();
      const pair = run.things.flatMap((a) => run.things.flatMap((b) => (a.id !== b.id && run.at[a.id] === undefined && joined(a, b)?.how === 'merge' ? [[a.id, b.id] as const] : [])))[0];
      if (pair) {
        if (run.at[pair[1]] === undefined) await drag(`.slot .item[data-id='${pair[1]}']`, `.dish[data-slot='7']`);
        await drag(`.slot .item[data-id='${pair[0]}']`, `.grid .item[data-id='${pair[1]}'] .art`);
        const now = (await state()).run;
        assert.equal(find(now, pair[0]), undefined, 'dragged onto its like');
        merged = true;
        await shot('merged', 300);
      }
    }
    if (trip!.night === 1 && !calls) {
      // A piece is called with the finger.
      await write((s) => ({ ...s, trip: lay(s.trip!, 1, false) }));
      const want = lay((await read()).trip!, 1, true).call[0] ?? waiting(trip!)[0]!;
      await tap('.tochief');
      await shot('call-sheet', 300);
      await tap('.seat.early');
      await shot('call-later', 200);
      await tap(`[data-piece='${want}']`);
      assert.deepEqual((await state()).trip.call, [want]);
      await shot('call-one', 300);
      await tap('.sheet .go');
      calls++;
      await fightOn();
      assert.equal((await state()).mode, 'won');
      await shot('won-with-piece', 1600);
    } else {
      await night(['rat', undefined, undefined, 'rat-thick', undefined, 'rat-last'][trip!.night]);
      await shot(`night-${trip!.night + 1}-after`);
    }
    await tap('.panel .go');
  }
  assert(merged && calls, 'merged and called');
  await shot('rat-end', 1200);
  assert.match(await page.locator('.ending').innerText(), /쥐의 해를 넘겼어요[\s\S]*체[\s\S]*소의 해/);
  const done = (await read()).profile;
  assert.deepEqual([done.finished, done.tools], [['rat'], ['sieve']]);
  await page.reload();
  await tap('.ending .plain');
  await shot('book');
  assert.equal(await page.locator('.entry.found').count(), done.found.length);
  assert.equal(await page.locator('.entry.blank').count(), ENTRIES.length - done.found.length);
  for (const c of ['tool', 'reaction', 'evolution', 'piece']) {
    await tap(`[data-chip=${c}]`);
    await shot(`book-${c}`, 400);
  }
  await tap('.bookview .side');
  await tap('.ending .go');
  await shot('home-next');
  assert.equal(await page.locator('.yearcard.first').getAttribute('data-year'), 'ox');

  // ---------- 소의 해: the tools, two lost fights, the loan ----------
  await tap('[data-pick=ox]');
  await shot('bring', 400);
  await tap('.switch');
  assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'false');
  await shot('bring-none', 200);
  await tap('.switch');
  await tap('.slip > .go');
  assert.deepEqual((await state()).trip.tools, ['sieve']);
  await shot('ox-calendar');
  await tap('.titled');
  await shot('ox-rule', 200);
  await tap('.offer');
  await night('ox');
  await shot('ox-after');
  await tap('.panel .go');
  await tap('.offer');
  await tap('.tochief');
  await shot('ox-call', 300);
  await tap('.sheet .side');
  const before = (await read()).trip!;
  for (let k = 0; k < 2; k++) {
    await write((s) => ({ ...s, trip: { ...weak(before), lost: s.trip!.lost, luck: s.trip!.luck } }));
    await fightOn();
  }
  await write((s) => ({ ...s, trip: { ...s.trip!, run: before.run } }));
  await shot('loan-waits');
  await tap('.extra');
  await shot('loan');
  await tap('.offer');
  await tap('.sky .facts');
  await shot('crowd-card', 300);
  await night(undefined, 0);
  await shot('ox-after-loan');
  await tap('.panel .go');
  await shot('loan-back', 1500);
  assert.match(await page.locator('.mine').innerText(), /빌린 .* 주머니로 돌아갔어요/);
  await tap('.view.year .side');
  await shot('home-going');
  await tap('[data-pick=rat]');
  await shot('ask', 400);
  await tap('.slip .go');
  assert.equal((await state()).mode, 'year');

  // ---------- written saves: 호랑이의 해, 매운 바퀴 ----------
  const from = (profile: Partial<Profile>): Promise<void> => write(() => ({ ...newSave(), profile: { ...newProfile(), found: done.found, ...profile } }));
  await from({ finished: ['rat', 'ox'], tools: ['sieve', 'bean'] });
  await tap('[data-pick=tiger]');
  await shot('bring-two', 400);
  await tap('.slip > .go');
  await shot('tiger-calendar');
  await tap('.offer');
  await tap('.tochief');
  await shot('tiger-call', 300);
  await tap('.sheet .side');
  await write((s) => ({ ...s, trip: weak(s.trip!) }));
  await fightOn();
  await shot('tiger-lost', 2500);
  await tap('.panel .go');
  const own = (await read()).trip!;
  await write((s) => ({ ...s, trip: { ...own, run: { ...own.run, things: own.run.things.filter((t) => t.id !== 990), at: {} } } }));
  await night('tiger');
  await shot('tiger-after');
  await tap('.panel .go');
  assert.equal((await state()).trip.night, 1);

  await from({ finished: ['rat', 'ox', 'tiger'], tools: ['sieve', 'bean'], heavy: true });
  await shot('home-heavy');
  await tap('.lap:first-child');
  await shot('home-all-done', 300);
  await tap('.lap:last-child');
  await tap('[data-pick=rat]');
  await tap('.slip > .go');
  await shot('heavy-calendar');
  assert.deepEqual((await state()).trip.year, { id: 'rat', lap: 1 });
  await context.close();
  assert.deepEqual(problems, []);
  return `${width}×${height}: ${shots} pictures, ${done.found.length} entries found in the first year`;
}
/** The page in a frame that may keep nothing and ask nothing. */
async function framed(): Promise<void> {
  const problems: string[] = [];
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true });
  page.on('pageerror', (e: Error) => problems.push(String(e)));
  await page.route('**/*', (r: { request(): { url(): string }; fulfill(x: object): void }) => r.fulfill({ contentType: 'text/html', body: r.request().url().endsWith('/inner') ? html : '<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts" src="/inner" style="border:0;width:360px;height:640px"></iframe>' }));
  await page.goto(URL_);
  const frame = page.frameLocator('iframe');
  await frame.locator('[data-pick=rat]').tap({ force: true });
  await frame.locator('.offer').first().waitFor();
  assert.deepEqual(problems, []);
  await page.close();
}
await framed();
const said = await Promise.all([play(360, 640), play(390, 844)]);
await browser.close();
console.log([...said, `pictures in ${SHOTS}`].join('\n'));
