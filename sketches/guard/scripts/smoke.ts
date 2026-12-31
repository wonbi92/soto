/**
 * Plays the built page with touch at two sizes: one run to a win, one to a loss, a drag, a reload, a retry.
 * `npx tsx sketches/guard/scripts/smoke.ts`; screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isPair, links, newRun, step, type Run } from '../src/core';
import { seeded } from '../src/core/rng';
import { careful, colour, play, random, type Bot } from './bots';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'guard-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
const PAGE = pathToFileURL(FILE).href;
const KEY = 'aekmagi-guard-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

/** A seed and dice with which a bot ends the way that is wanted. */
function find(bot: Bot, status: Run['status'], from = 1): { seed: number; dice: number } {
  for (let seed = from; ; seed++) for (let dice = 1; dice < 4; dice++) if (play(bot, seed, dice).status === status) return { seed, dice };
}

const browser = await chromium.launch();
for (const [width, height] of [[360, 640], [390, 844]] as const) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${width}: ${m.text()}`));
  page.on('pageerror', (e: Error) => problems.push(`${width}: ${e.message}`));
  page.on('request', (r: any) => r.url() !== PAGE && !r.url().startsWith('data:') && problems.push(`${width}: request ${r.url()}`));
  const shot = (name: string) => page.screenshot({ path: join(SHOTS, `${width}-${name}.png`) });
  const wait = (ms: number) => page.waitForTimeout(ms);
  const state = (): Promise<Run> => page.evaluate('window.__guard.run');
  const mode = (): Promise<string> => page.evaluate('window.__guard.mode');
  const touch = (type: string, x?: number, y?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  const centre = async (selector: string) => {
    const b = await page.locator(selector).first().boundingBox();
    assert(b, `${selector} is on screen`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const tap = async (selector: string) => {
    const { x, y } = await centre(selector);
    await touch('touchStart', x, y);
    await touch('touchEnd');
    await wait(40);
  };
  const place = (p: number) => `[data-place='${p}']`;
  const load = async (seed: number) => {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k!, v!), [KEY, JSON.stringify({ run: newRun(seed), sound: true })]);
    await page.reload();
    await wait(200);
  };
  const fits = async () => {
    const bad = await page.evaluate(`(() => {
      const out = [];
      for (const el of document.querySelectorAll('.card, .panel p, .panel button, .hud > *, .heap, .guards, .rope b, .paper')) {
        const b = el.getBoundingClientRect();
        if (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1) out.push(el.className + ' ' + el.textContent);
      }
      const panel = document.querySelector('.panel');
      if (panel.scrollHeight > panel.clientHeight + 1) out.push('panel overflows');
      for (const h of document.querySelectorAll('.lane')) if (h.scrollHeight > h.clientHeight + 1) out.push('lane overflows');
      return out;
    })()`);
    assert.deepEqual(bad, [], `${width}: everything is on screen`);
  };

  /** Plays a bot's run by hand; `see` is called at the moments worth a picture. */
  const follow = async (bot: Bot, dice: number, see: (moment: string, run: Run) => Promise<unknown>) => {
    const rng = seeded(dice);
    let run = await state();
    while (run.status === 'day') {
      const want = bot(run, rng);
      await fits();
      await see('day', run);
      const free = want.grid.findIndex((c, i) => c?.id === run.night && !run.grid[i]);
      await tap(`[data-offer='${want.picked}']`);
      await see('chosen', run);
      const to = free >= 0 ? free : run.grid.findIndex((c) => !c);
      await tap(place(to));
      run = await state();
      assert.equal(run.grid[to]?.id, run.night, 'the pick is on the house');
      await wait(180);
      await see('placed', run);
      for (let i = 0; i < 9; i++) {
        if (!want.grid[i] || run.grid[i]?.id === want.grid[i]!.id) continue;
        await tap(place(run.grid.findIndex((c) => c?.id === want.grid[i]!.id)));
        await tap(place(i));
        run = await state();
      }
      assert.deepEqual(run.grid, want.grid, 'the house stands as planned');
      const expected = step(run, { type: 'night' })!;
      const began = Date.now();
      await tap('.panel .main');
      assert.equal(await mode(), 'night');
      await see('night', run);
      if (run.night > 2 || width > 360) for (let i = 0; i < 2; i++) await tap('.house');
      await page.waitForFunction('window.__guard.mode !== "night"', undefined, { timeout: 40000 });
      if (run.night === 2 && width === 360) console.log(`night 2 at normal speed: ${((Date.now() - began) / 1000).toFixed(1)} s`);
      const now = await state();
      const slim = (r: Run) => JSON.stringify({ ...r, reports: r.reports.map((x) => ({ ...x, beats: [] })) });
      assert.equal(slim(now), slim(expected), 'the page agrees with the rules');
      run = now;
      await wait(150);
      await fits();
      if (run.status === 'day') {
        await see('after', run);
        await tap('.panel .main');
      }
    }
    return run;
  };

  await page.goto(PAGE);
  await wait(300);
  await shot('01-first-day');
  // One pick by dragging, put back on the house elsewhere by a second drag.
  const card = await centre(`[data-offer='1']`);
  const slot = await centre(place(4));
  await touch('touchStart', card.x, card.y);
  for (let i = 1; i <= 6; i++) await touch('touchMove', card.x + ((slot.x - card.x) * i) / 6, card.y + ((slot.y + 24 - card.y) * i) / 6);
  await wait(60);
  await shot('02-drag');
  await touch('touchEnd');
  assert.equal((await state()).grid[4]?.id, 1, 'a drag sticks a talisman');
  await page.reload();
  await wait(200);
  assert.equal((await state()).grid[4]?.id, 1, 'a reload keeps the day');

  const good = find(careful, 'won', 52);
  await load(good.seed);
  const won = await follow(careful, good.dice, async (moment, run) => {
    if (moment === 'day' && [2, 4, 7].includes(run.night)) await shot(`03-day-${run.night}`);
    if (moment === 'chosen' && [2, 5].includes(run.night)) await shot(`04-chosen-${run.night}`);
    if (moment === 'placed' && links(run.grid).some(isPair) && run.night < 5) await shot(`05-pair-${run.night}`);
    if (moment === 'night' && run.night >= 5) for (const i of [1, 2, 3]) {
      await page.waitForFunction(`document.getAnimations().some((a) => a.animationName === 'fire')`, undefined, { timeout: 8000 }).catch(() => {});
      await wait(100);
      await shot(`06-night-${run.night}-${i}`);
      await wait(900);
    }
    if (moment === 'after' && [1, 4].includes(run.night)) await shot(`07-after-${run.night}`);
  });
  assert.equal(won.status, 'won');
  await wait(2300);
  await shot('08-won');

  const bad = find(colour, 'lost', 20);
  await load(bad.seed);
  const lost = await follow(colour, bad.dice, async (moment, run) => {
    if (moment === 'after' && run.reports.at(-1)!.broken.length) await shot('09-after-broken');
  });
  assert.equal(lost.status, 'lost');
  await wait(400);
  await shot('10-lost');
  console.log(`${width}: lost, and it says: ${await page.locator('.why').allTextContents()}`);
  await tap('.panel .main');
  const again = await state();
  assert.deepEqual(again, newRun(bad.seed), 'the same nights again');
  for (const s of [40, 41, 42]) {
    const other = find(random, 'lost', s * 10);
    await load(other.seed);
    await follow(random, other.dice, async () => {});
    await shot(`11-lost-${s}`);
    console.log(`${width}: ${(await page.locator('.why').allTextContents()).join(' / ')}`);
  }
  await tap('.panel .soft');
  assert.notEqual((await state()).seed, find(random, 'lost', 420).seed, 'a new run has new nights');
  await context.close();
}
await browser.close();
assert.deepEqual(problems, [], 'no console errors, no requests');
console.log(`ok, screenshots in ${SHOTS}`);
