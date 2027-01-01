/**
 * Plays the built page with touch at two sizes: the first year through; in the second a choice, a night lost on purpose, two nights back, another choice, and the end; a reload in between; the village and the book.
 * `npx tsx sketches/year/scripts/smoke.ts` after a build; screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join as path, resolve } from 'node:path';
import { choose, explain, fight, find, goOn, join, nameOf, startYear, tally, totals, waysOf, YEARS, type El, type Record_, type Run, type Thing, type Tool, type Trip } from '../core';
import { climb, dice, hardest, mergedBoard, owned } from './search';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(path(tmpdir(), 'year-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
/** Answered here, not by the network. From a file address Chromium now and then starts a reloaded page with empty storage. */
const PAGE = 'https://sketch.test/';
const KEY = 'aekmagi-year-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

/** A winning table found by the program; the first one, or a strong one. */
function answer(year: number, picks: number[], strong = false): Run {
  const d = dice(5);
  const all = owned(year, picks);
  if (strong) {
    const { run } = hardest(all, d, 3);
    return { ...run, foe: all.foe };
  }
  for (;;) {
    const c = climb(all, d, 20000);
    if (c.score > 0) return c.run;
  }
}
/** A trip that stands in a night, with a table of our own. */
function at(year: number, picks: number[], table: (all: Run) => Run): Trip {
  let t = startYear(year);
  for (const [i, p] of picks.entries()) {
    t = choose(i ? goOn(t) : t, p)!;
    const all = owned(year, picks.slice(0, i + 1));
    t = { ...t, run: i === picks.length - 1 ? table(all) : answer(year, picks.slice(0, i + 1)) };
  }
  return t;
}

const browser = await chromium.launch();
for (const [width, height] of [[360, 640], [390, 844]] as const) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await context.route(PAGE, (r: any) => r.fulfill({ contentType: 'text/html', body: readFileSync(FILE, 'utf8') }));
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${width}: ${m.text()}`));
  page.on('pageerror', (e: Error) => problems.push(`${width}: ${e.message}`));
  page.on('request', (r: any) => r.url() !== PAGE && !r.url().startsWith('data:') && problems.push(`${width}: request ${r.url()}`));
  const shot = (name: string) => page.screenshot({ path: path(SHOTS, `${width}-${name}.png`) });
  const wait = (ms: number) => page.waitForTimeout(ms);
  const state = (): Promise<Run> => page.evaluate('window.__year.run');
  const mode = (): Promise<string> => page.evaluate('window.__year.mode');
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
    await wait(60);
  };
  /** Drags a thing until its picture (or, over the shelf, the finger) is on a point. */
  const drag = async (id: number, to: { x: number; y: number }, raw = false, look?: () => Promise<unknown>) => {
    const from = await centre(`.item[data-id='${id}']`);
    const lift = raw ? 0 : (await page.evaluate('window.__year.cell')) * 0.55;
    await touch('touchStart', from.x, from.y);
    for (let i = 1; i <= 6; i++) await touch('touchMove', from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y + lift - from.y) * i) / 6);
    if (look) {
      await wait(450);
      await look();
    }
    await touch('touchEnd');
    await wait(30);
  };
  const dish = (slot: number) => centre(`.dish[data-slot='${slot}']`);
  const put = async (id: number, slot: number, look?: () => Promise<unknown>) => {
    await drag(id, await dish(slot), false, look);
    if ((await state()).at[id] !== slot) await shot('99-failed');
    assert.equal((await state()).at[id], slot, `${nameOf(find(await state(), id) ?? { lv: 1, elv: 1 })} ${id} lies on ${slot}`);
  };
  const joinUp = async (a: number, b: number, look?: () => Promise<unknown>) => {
    const now = await state();
    const want = join(find(now, a)!, find(now, b)!)!;
    const at = now.at[b];
    if (at === undefined) await drag(a, await centre(`[data-shelf='${b}']`), true, look);
    else await drag(a, await dish(at), false, look);
    assert.deepEqual(find(await state(), b), want.thing, `makes ${nameOf(want.thing)}`);
  };
  const off = async (id: number) => {
    const b = await page.locator('footer').boundingBox();
    await drag(id, { x: width / 2, y: b.y + 20 }, true);
    assert.equal((await state()).at[id], undefined, 'off to the shelf');
  };
  const fits = async () => {
    const bad = await page.evaluate(`(() => {
      const out = [];
      for (const el of document.querySelectorAll('.facts *, .foe:not(.gone) .bar, .slot, .dish, .table, .sum, .sum p > *, .track, .sun, footer > *, .card, .card .words *, .show, .panel > *, .panel .gift, .tip, .plates')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)) out.push(el.className + ' ' + el.textContent);
      }
      const h = document.querySelector('.foe .bar').getBoundingClientRect(), t = document.querySelector('.table').getBoundingClientRect();
      if (!document.querySelector('.foe.gone') && h.bottom > t.top) out.push('health under the table');
      const p = document.querySelector('.panel');
      if (!p.hidden && p.getBoundingClientRect().top < t.bottom) out.push('panel hides the board');
      const s = document.querySelector('.sum').getBoundingClientRect();
      if (s.bottom > t.top) out.push('strip over the table');
      const harm = document.querySelector('.sum .harm').getBoundingClientRect();
      for (const n of document.querySelectorAll('.sum .harm p > *')) if (n.getBoundingClientRect().right > harm.right + 1) out.push('harm figure spills');
      return out;
    })()`);
    assert.deepEqual(bad, [], `${width}: everything is on screen`);
  };
  /** No plate, mark or badge on the table lies on a picture, on another plate or on another mark, and every plate shows its whole text. */
  const clear = async (what: string) => {
    const bad = await page.evaluate(`(() => {
      const out = [], box = (n) => { const b = n.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, n: n.className + ' ' + n.textContent }; };
      const all = (q) => [...document.querySelectorAll(q)].filter((n) => n.getBoundingClientRect().width).map(box);
      const over = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > .5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > .5;
      const pics = all('.grid .art'), tags = all('.grid .plate, .grid .link, .grid .mark');
      tags.forEach((a, i) => {
        for (const p of pics) if (over(a, p)) out.push(a.n + ' on a picture');
        for (const b of tags.slice(i + 1)) if (over(a, b)) out.push(a.n + ' on ' + b.n);
      });
      const slots = all('.slot .art');
      for (const a of all('.slot .plate')) for (const p of slots) if (over(a, p)) out.push(a.n + ' on a picture on the shelf');
      for (const n of document.querySelectorAll('.grid .plate em, .grid .plate small')) if (n.scrollWidth > n.clientWidth + 1) out.push('cut off: ' + n.textContent);
      return { out, plates: document.querySelectorAll('.grid .plate').length, marks: document.querySelectorAll('.grid .link').length };
    })()`);
    assert.deepEqual(bad.out, [], `${width}: ${what}: nothing covers anything`);
    console.log(`${width}: ${what}: ${bad.plates} plates and ${bad.marks} marks, none over a picture or another`);
  };
  const text = (q: string): Promise<string> => page.locator(q).first().textContent();
  const trip = (): Promise<Trip> => page.evaluate('window.__year.trip');
  const record = (): Promise<Record_> => page.evaluate('window.__year.record');
  const inScene = (): Promise<boolean> => page.evaluate('window.__year.scene');
  const skipScenes = async () => {
    await wait(80);
    for (let n = 0; await inScene(); n++) {
      assert(n < 9 && !problems.length, `scenes go on: ${problems}`);
      await tap('.scene .stage');
    }
  };
  /** A page between the nights: everything on screen, nothing cut off, nothing over its neighbour. */
  const pageFits = async (what: string) => {
    const bad = await page.evaluate(`(() => {
      const out = [], view = document.querySelector('.finale') ?? document.querySelector('.view');
      for (const n of view.querySelectorAll('button, b, small, p, h1, .offers > span, .seal, .nine, .rest, .offer, .cell, .thing, .grew')) {
        const b = n.getBoundingClientRect();
        if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)) out.push('off screen: ' + n.className + ' ' + n.textContent);
      }
      for (const n of view.querySelectorAll('.look')) if (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1) out.push('card too full: ' + n.textContent);
      const over = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.width && q.width && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1; };
      for (const r of view.querySelectorAll('.night')) if ([...r.querySelectorAll('.offers > span')].some((s) => over(s, r.querySelector('.what b')) || [...r.querySelectorAll('.what i')].some((i) => over(i, s)))) out.push('row too full: ' + r.textContent);
      const flow = [...view.children].filter((n) => getComputedStyle(n).position !== 'absolute');
      for (const a of flow) for (const b of flow) if (a !== b && over(a, b)) out.push(a.className + ' over ' + b.className);
      const s = view.querySelectorAll('.seals .seal b'); s.forEach((a, i) => { if (s[i + 1] && over(a, s[i + 1])) out.push('seal words touch'); });
      return out;
    })()`);
    assert.deepEqual(bad, [], `${width}: ${what}`);
  };
  const near = (shown: string, value: number) => assert(Math.abs(Number.parseFloat(shown) - value) <= 0.5, `${shown} is ${value}`);
  const take = async (pick: number) => {
    await wait(450);
    await tap(`[data-offer='${pick}'] .take`);
    await skipScenes();
    assert.equal(await mode(), 'lay');
    assert.equal((await trip()).past.at(-1)!.pick, pick);
    await wait(650);
    await fits();
  };
  const battle = async (look?: () => Promise<unknown>) => {
    const before = await trip();
    const expected = fight(before.run);
    await wait(100);
    await tap('footer .go');
    assert.equal(await mode(), 'fight');
    if (look) await look();
    else await tap('.sky');
    await page.waitForFunction('window.__year.mode !== "fight"', undefined, { timeout: 30000 });
    await wait(420);
    assert.equal(await mode(), expected.won ? 'won' : 'lost', 'the page agrees with the rules');
    await fits();
    near(await text('.harm b'), tally(before.run, expected).harm);
    await clear(`year ${before.year + 1}, after night ${before.night + 1}`);
    return expected;
  };
  const press = async (id: number, label: string) => {
    await tap((await state()).at[id] === undefined ? `[data-shelf='${id}']` : `.grid .item[data-id='${id}']`);
    const b = await page.locator('.card .apart', { hasText: label }).first().boundingBox();
    assert(b, label);
    await touch('touchStart', b.x + b.width / 2, b.y + b.height / 2);
    await touch('touchEnd');
    await wait(50);
  };
  /** Lays a table found by the program with touches alone. */
  const build = async (goal: Run) => {
    for (const id of Object.keys((await state()).at)) await off(Number(id));
    for (const t of (await state()).things) if (t.tool && t.el) await press(t.id, '기운 빼기');
    const used = new Set<number>();
    const make = async (k: Tool | El, size: number): Promise<number> => {
      const is = (t: Thing) => !used.has(t.id) && (t.tool ?? t.el) === k;
      const big = (t: Thing) => (t.tool ? t.lv : t.elv);
      for (;;) {
        const l = (await state()).things.filter(is);
        const t = l.find((x) => big(x) === size);
        if (t) {
          used.add(t.id);
          return t.id;
        }
        const more = l.filter((x) => big(x) > size).sort((a, b) => big(a) - big(b))[0];
        if (more) await press(more.id, '둘로 나누기');
        else {
          const a = await make(k, size - 1);
          const b = await make(k, size - 1);
          await joinUp(b, a);
          return a;
        }
      }
    };
    const wanted = goal.things.filter((t) => goal.at[t.id] !== undefined).sort((a, b) => b.lv + b.elv - a.lv - a.elv);
    for (const want of wanted) {
      const id = await make(want.tool ?? want.el!, want.tool ? want.lv : want.elv);
      if (want.tool && want.el) await joinUp(await make(want.el, want.elv), id);
      await put(id, goal.at[want.id]!);
    }
    assert.equal(fight(await state()).hp, fight(goal).hp, 'the table as planned');
  };
  /** Takes a gift, lays a winning table, wins and goes on. */
  const night = async (pick: number) => {
    await take(pick);
    const t = await trip();
    await build(answer(t.year, t.past.map((s) => s.pick)));
    assert((await battle()).won);
    await tap('.panel .go');
    await wait(300);
  };
  const load = async (trips: Record<number, Trip>, open: number | null, rec: Partial<Record_> = {}) => {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k!, v!), [KEY, JSON.stringify({ trips, open, record: { seals: {}, book: [], ...rec }, sound: true, seen: ['arrow', 'salt', 'fan', 'bell', 'kite', 'icy', 'burning', 'fog', 'shell', 'bolt'] })]);
    await page.reload();
    await wait(600);
  };

  await page.goto(PAGE);
  if (!process.env.SMOKE_LATE) {
  // ---------- the first year ----------
  await wait(500);
  assert.equal(await mode(), 'year');
  await pageFits('the calendar at the very start');
  await shot('01-first-calendar');
  await take(0);
  await wait(700);
  await shot('02-first-table');
  await joinUp((await state()).things.find((t) => t.el === 'fire')!.id, (await state()).things.find((t) => t.tool === 'arrow')!.id);
  assert.deepEqual((await record()).book, ['fire arrow']);
  assert((await battle()).won);
  await tap('.panel .go');
  await wait(500);
  await pageFits('the first real choice');
  await tap(`[data-offer='0'] .look`);
  assert(await inScene(), 'a tap on a gift shows it at work');
  await wait(900);
  await shot('03-gift-scene');
  await skipScenes();
  assert.equal(await mode(), 'year', 'looking takes nothing');
  await night(1);
  await night(1);
  await take(0);
  // The calendar from the table and back again, and a reload in the middle.
  await tap('.steps');
  assert.equal(await mode(), 'year');
  await pageFits('the calendar from the table');
  await tap('.over .go');
  assert.equal(await mode(), 'lay');
  const kept = await trip();
  await page.reload();
  await wait(400);
  assert.equal(await mode(), 'lay');
  assert.deepEqual(await trip(), kept, 'a reload keeps the year');
  await build(answer(0, kept.past.map((s) => s.pick)));
  assert((await battle()).won);
  await page.reload();
  await wait(400);
  assert.equal((await trip()).night, 4, 'won stays won, even if the page is closed on the spot');
  await take(0);
  await build(answer(0, [0, 1, 1, 0, 0]));
  const ways = waysOf(await state(), await battle());
  await tap('.panel .go');
  await wait(1900);
  assert.equal(await mode(), 'end');
  await pageFits('the year is over');
  await shot('04-first-year-over');
  assert.deepEqual((await record()).seals, { 0: ways });
  assert((await text('.opened')).includes('벼락'), 'lightning is announced');
  await tap('.finale .go');
  await wait(300);
  assert.equal(await mode(), 'village');
  await pageFits('the village');
  await shot('05-village');
  assert.equal(await page.locator('.home.lit').count(), 1);
  await tap('.tobook');
  await pageFits('the book');
  assert.equal(await page.locator('.cell:not(.dark)').count(), (await record()).book.length);
  await tap('.cell:not(.dark)');
  assert(await inScene(), 'a pairing in the book shows itself');
  await skipScenes();
  await page.reload();
  await wait(400);
  assert.equal(await mode(), 'village');
  assert.deepEqual((await record()).seals, { 0: ways }, 'seals survive a reload');

  // ---------- the second year: lose, go back two nights, choose differently, finish ----------
  await tap(`[data-year='1'] .go`);
  await wait(500);
  await pageFits('the second calendar');
  await shot('10-calendar-start');
  await tap(`[data-night='5']`);
  assert(await page.locator('.toast').isVisible(), 'a night to come tells its nature');
  await wait(1600);
  await night(0);
  await night(0);
  await shot('11-gift-choice');
  await pageFits('a choice with a table');
  await night(0);
  await take(0);
  const tried = await trip();
  await shot('12-play');
  // Only the kite on the table: that cannot win.
  for (const id of Object.keys((await state()).at)) if (find(await state(), Number(id))?.tool !== 'kite') await off(Number(id));
  if (!Object.keys((await state()).at).length) await put((await state()).things.find((t) => t.tool === 'kite')!.id, 4);
  assert(!(await battle()).won);
  assert.deepEqual(await page.locator('.why').allTextContents(), explain(await state()).lines);
  await shot('13-lost');
  await tap('.panel .plain');
  await wait(300);
  assert.equal(await mode(), 'year');
  await tap(`[data-night='1']`);
  await wait(500);
  const back = await trip();
  assert(back.night === 1 && back.choosing);
  assert.deepEqual(back.run.things, tried.past[1]!.before.things, 'the things as they were then');
  assert.deepEqual(back.run.at, tried.past[1]!.before.at, 'the table as it was then');
  await pageFits('after going back');
  await shot('14-gone-back');
  // Forward again, and back once more: nothing was lost.
  await wait(1700);
  await tap(`[data-night='3']`);
  await wait(200);
  assert.equal((await trip()).night, 3);
  assert.equal(await mode(), 'lay');
  await tap('.steps');
  await wait(200);
  await tap(`[data-night='1']`);
  await wait(200);
  assert.equal((await trip()).night, 1);
  for (const pick of [1, 1, 1, 0]) await night(pick);
  await wait(400);
  await pageFits('three gifts held out');
  await shot('15-three-gifts');
  await take(0);
  await build(answer(1, [0, 1, 1, 1, 0, 0]));
  await shot('16-last-table');
  assert((await battle()).won);
  await tap('.panel .go');
  await wait(1900);
  await shot('17-second-year-over');
  await pageFits('the second year is over');
  await tap('.finale .go');
  await wait(300);
  await pageFits('the village with two lights');
  await shot('18-village');
  await tap('.tobook');
  await wait(300);
  await pageFits('the book, half full');
  await shot('19-book');

  }
  // ---------- the third year, late: big numbers, crowded tables ----------
  const picks = [0, 1, 1, 0, 0, 0];
  await load({ 2: at(2, picks, () => answer(2, picks, true)) }, 2, { seals: { 0: ['fire'], 1: ['bolt'] } });
  await fits();
  await clear('a late table');
  near(await text('.harm b'), totals(await state()).harm);
  await shot('20-late-table');
  await battle(async () => { await wait(1500); await shot('21-last-foe'); for (let i = 0; i < 5; i++) { await wait(450); await shot(`22-last-fight-${i}`); } });
  await tap('.panel .go');
  await wait(1900);
  await pageFits('the third year is over');
  await shot('23-third-year-over');
  await tap('.finale .plain');
  await wait(300);
  await pageFits('a finished calendar');
  await shot('24-finished-calendar');
  for (const [i, last] of [0, 1, 2, 0, 1, 2].entries()) {
    const p = [i % 2, (i >> 1) % 2, i % 2, (i >> 1) % 2, 1, last];
    await load({ 2: at(2, p, (all) => mergedBoard(all, dice(i))) }, 2, { seals: { 0: ['fire'], 1: ['bolt'] } });
    await fits();
    await clear(`a crowded table ${i}`);
    await load({ 2: at(2, p, (all) => all) }, 2, { seals: { 0: ['fire'], 1: ['bolt'] } });
    await fits();
    await clear(`everything on the shelf ${i}`);
    if (!i) await shot('25-full-shelf');
  }
  await context.close();
}
await browser.close();
assert.deepEqual(problems, [], 'no console errors, no requests');
console.log(`ok, ${YEARS.length} years, screenshots in ${SHOTS}`);
