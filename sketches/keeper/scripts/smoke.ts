/**
 * Plays the built page with touch at two sizes: the choice of a keeper; the first year through with the dog, using its skill; the second with the magpie
 * that came for it: a night lost without the skill, the line about it, the same table won with it, nights gone back, a reload, the end; the village with
 * seals by keeper; then, from prepared states, the same gifts under each keeper, each skill, late crowded tables.
 * `npx tsx sketches/keeper/scripts/smoke.ts` after a build; screenshots go to SMOKE_SHOTS (default: a new temporary folder). SMOKE_LATE=1: only the prepared part.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join as path, resolve } from 'node:path';
import { choose, fight, find, goOn, join, KEEPERS, nameOf, skillLine, startYear, tally, totals, waysOf, YEARS, type El, type Keeper, type Record_, type Run, type Thing, type Tool, type Trip } from '../core';
import { climb, dice, hardest, mergedBoard, owned, randomBoard } from './search';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(path(tmpdir(), 'keeper-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
/** Answered here, not by the network. From a file address Chromium now and then starts a reloaded page with empty storage. */
const PAGE = 'https://sketch.test/';
const KEY = 'aekmagi-keeper-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

/** A winning table found by the program; the first one, or a strong one. */
function answer(year: number, picks: number[], keeper: Keeper, strong = false): Run {
  const d = dice(5);
  const all = owned(year, picks, keeper);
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
function at(year: number, picks: number[], keeper: Keeper, table: (all: Run) => Run): Trip {
  let t = startYear(year, keeper);
  for (const [i, p] of picks.entries()) {
    t = choose(i ? goOn(t) : t, p)!;
    const all = owned(year, picks.slice(0, i + 1), keeper);
    t = { ...t, run: i === picks.length - 1 ? table(all) : answer(year, picks.slice(0, i + 1), keeper) };
  }
  return t;
}

/** A table that loses by itself and wins if the skill is used at any moment of a stretch long enough to hit with a finger. */
function rescued(all: Run): { run: Run; from: number; to: number } {
  const d = dice(21);
  for (let n = 0; n < 200000; n++) {
    const run = randomBoard(all, d);
    const bare = fight(run, false);
    if (bare.won || n % 2 === 0 && !Object.keys(run.at).length) continue;
    for (let t = 2, from = 0; t <= bare.time; t++) {
      if (!fight(run, false, {}, t).won) from = 0;
      else if (!from) from = t;
      else if (t - from > 9) return { run, from, to: t };
    }
  }
  throw new Error('no table that the skill rescues');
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
      for (const el of document.querySelectorAll('.keeper, .keeper .plate, .flock *, .skill, .fast, .facts *, .foe:not(.gone) .bar, .slot, .dish, .table, .sum, .sum p > *, .track, .sun, footer > *, .card, .card .words *, .show, .panel, .panel > *, .panel .gift, .tip, .plates')) {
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
      for (const n of view.querySelectorAll('button, b, small, p:not(.opened), h1, .figure, .pics > *, .face, .offers > span, .seal, .nine, .rest, .offer, .cell, .thing, .grew')) {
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
  const inFight = (): Promise<{ t: number; time: number; skill?: { at: number; harm: number; bought: number } } | null> => page.evaluate('window.__year.fight');
  /** Waits for a moment of the fight and taps the keeper's button. */
  const callAt = async (t: number, look?: () => Promise<unknown>) => {
    await page.waitForFunction(`window.__year.fight && window.__year.fight.t >= ${t - 1}`, undefined, { timeout: 15000 });
    const { x, y } = await centre('.skill');
    await touch('touchStart', x, y);
    await touch('touchEnd');
    const used = (await inFight())?.skill;
    assert(used, 'the skill answers the finger');
    // A second tap does nothing.
    await touch('touchStart', x, y);
    await touch('touchEnd');
    if (look) await look();
    return used.at;
  };
  const battle = async (look?: () => Promise<unknown>, skill?: { at: number; look?: () => Promise<unknown> }) => {
    const before = await trip();
    await wait(100);
    await tap('footer .go');
    assert.equal(await mode(), 'fight');
    if (look) await look();
    let used: number | undefined;
    if (skill) used = await callAt(skill.at, skill.look);
    if (!look) await tap('.fast');
    const expected = fight(before.run, true, {}, used);
    await page.waitForFunction('window.__year.mode !== "fight"', undefined, { timeout: 30000 });
    await wait(420);
    assert.equal(await mode(), expected.won ? 'won' : 'lost', 'the page agrees with the rules');
    await fits();
    near(await text('.harm b'), tally(before.run, expected).harm);
    const shown = await page.locator('.keeper .plates').textContent();
    if (!used) assert(shown.includes('안 씀'), 'the keeper says it was not used');
    else assert(shown.includes(String(Math.floor(expected.skill!.harm))) && shown.includes((expected.skill!.bought / 10).toFixed(1)), `its share is shown: ${shown}`);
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
  const night = async (pick: number, skill = 0) => {
    await take(pick);
    const t = await trip();
    await build(answer(t.year, t.past.map((s) => s.pick), t.run.keeper!));
    assert((await battle(undefined, skill ? { at: skill } : undefined)).won);
    await tap('.panel .go');
    await wait(300);
  };
  const load = async (trips: Record<number, Trip>, open: number | null, rec: Partial<Record_> = {}) => {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k!, v!), [KEY, JSON.stringify({ trips, open, asking: null, keeper: 'dog', record: { seals: {}, book: [], ...rec }, sound: true, seen: ['arrow', 'salt', 'fan', 'bell', 'kite', 'icy', 'burning', 'fog', 'shell', 'bolt', ...KEEPERS] })]);
    await page.reload();
    await wait(600);
  };

  await page.goto(PAGE);
  if (!process.env.SMOKE_LATE) {
  // ---------- the first year, with the dog ----------
  await wait(500);
  assert.equal(await mode(), 'keeper');
  await pageFits('the choice of a keeper, the first time');
  await shot('01-keeper-first');
  await tap(`[data-keeper='tiger']`);
  assert((await text('.keepers footer .go')).includes('삽살개'), 'a keeper who has not come cannot be chosen');
  await tap('.keepers footer .go');
  await wait(400);
  assert.equal(await mode(), 'year');
  await pageFits('the calendar at the very start');
  await shot('02-first-calendar');
  await tap(`[data-offer='0'] .take`);
  await wait(700);
  assert(await inScene(), 'the keeper introduces itself');
  await shot('03-keeper-scene');
  await skipScenes();
  await wait(300);
  await shot('04-first-table');
  await joinUp((await state()).things.find((t) => t.el === 'fire')!.id, (await state()).things.find((t) => t.tool === 'arrow')!.id);
  assert.deepEqual((await record()).book, ['fire arrow']);
  assert((await battle(async () => { await wait(900); await shot('05-first-fight'); }, { at: 24, look: async () => { await wait(170); await shot('06-dog-barks'); } })).won);
  await shot('07-after-first-fight');
  await tap('.panel .go');
  await wait(500);
  await pageFits('the first real choice');
  await night(1, 25);
  await night(1, 25);
  await take(0);
  const kept = await trip();
  await page.reload();
  await wait(400);
  assert.equal(await mode(), 'lay');
  assert.deepEqual(await trip(), kept, 'a reload keeps the year and its keeper');
  await build(answer(0, kept.past.map((s) => s.pick), 'dog'));
  assert((await battle(undefined, { at: 30 })).won);
  await page.reload();
  await wait(400);
  assert.equal((await trip()).night, 4, 'won stays won, even if the page is closed on the spot');
  await take(0);
  await build(answer(0, [0, 1, 1, 0, 0], 'dog'));
  const ended = await battle(undefined, { at: 25 });
  const ways = waysOf(await state(), ended);
  await tap('.panel .go');
  await wait(1900);
  assert.equal(await mode(), 'end');
  await pageFits('the year is over');
  await shot('08-first-year-over');
  assert.deepEqual((await record()).seals, { 0: { dog: ways } });
  assert((await page.locator('.opened').allTextContents()).join().includes('까치가 찾아왔어요'), 'the next keeper is announced');
  await tap('.finale .go');
  await wait(300);
  assert.equal(await mode(), 'village');
  await pageFits('the village');
  await tap('.tobook');
  await pageFits('the book');
  await page.reload();
  await wait(400);
  assert.deepEqual((await record()).seals, { 0: { dog: ways } }, 'seals survive a reload');

  // ---------- the second year, with the magpie, which came by play ----------
  await tap(`[data-year='1'] .go`);
  await wait(300);
  assert.equal(await mode(), 'keeper');
  await tap(`[data-keeper='magpie']`);
  await wait(900);
  await pageFits('two keepers to choose from');
  await shot('10-keeper-two');
  await tap('.keepers footer .go');
  await wait(300);
  assert.equal((await trip()).run.keeper, 'magpie');
  await pageFits('the second calendar');
  await shot('11-calendar-magpie');
  await night(0);
  await night(0);
  await night(0);
  await take(0);
  const plan = rescued(owned(1, [0, 0, 0, 0], 'magpie'));
  await build(plan.run);
  const lost = await battle();
  assert(!lost.won);
  const line = skillLine(await state(), lost)!;
  assert(line.startsWith('까치가 안 울었어요'), line);
  assert.equal((await text('.unused')).trim(), line, 'the line about the skill');
  await shot('12-lost-unused');
  await tap('.panel .go');
  await wait(200);
  assert.equal(await mode(), 'lay');
  const saved = await battle(async () => {}, { at: plan.from + 2, look: async () => { await wait(300); await shot('13-magpie-calls'); } });
  assert(saved.won, 'the same table wins with the skill');
  await shot('14-won-with-skill');
  await page.reload();
  await wait(400);
  assert.deepEqual([(await trip()).night, (await trip()).run.keeper], [4, 'magpie'], 'a reload in the middle of the year');
  // Two nights back and forward again, as in the year sketch.
  await tap(`[data-night='1']`);
  await wait(300);
  assert((await trip()).night === 1 && (await trip()).choosing && (await trip()).run.keeper === 'magpie');
  await tap(`[data-night='4']`);
  await wait(300);
  assert.equal((await trip()).night, 4);
  // The choice of keeper is one tap away, and looking changes nothing.
  await tap('header .who');
  await wait(300);
  await pageFits('changing the keeper');
  await tap(`[data-keeper='dog']`);
  await wait(200);
  assert((await text('.keepers footer small')).includes('설부터 다시'), 'it says what changing means');
  await shot('15-change-keeper');
  await tap('.keepers header .side');
  await wait(300);
  assert.deepEqual([(await trip()).night, (await trip()).run.keeper], [4, 'magpie']);
  await night(0, 20);
  await take(0);
  await build(answer(1, [0, 0, 0, 0, 0, 0], 'magpie'));
  const second = await battle();
  const how = waysOf(await state(), second);
  await tap('.panel .go');
  await wait(1900);
  await pageFits('the second year is over');
  await shot('16-second-year-over');
  await tap('.finale .go');
  await wait(300);
  assert.deepEqual((await record()).seals, { 0: { dog: ways }, 1: { magpie: how } });
  await pageFits('the village with seals of two keepers');
  await shot('17-village');
  }

  // ---------- from here on prepared states ----------
  const rec = { seals: { 0: { dog: ['fire', 'wind'], magpie: ['fire'] }, 1: { dog: ['bolt', 'time'], tiger: ['fire', 'bolt'] }, 2: { magpie: ['water'] } } } satisfies Partial<Record_>;
  await load({}, null, rec);
  await wait(300);
  await pageFits('a village with many seals');
  await shot('20-village-many-seals');
  await tap(`[data-year='2'] .go`);
  await wait(1500);
  await pageFits('three keepers to choose from');
  await shot('21-keeper-three');
  const gifts = [0, 0, 0, 0, 1];
  for (const keeper of KEEPERS) {
    await load({ 1: at(1, [0], keeper, (all) => ({ ...all, at: {} })) }, 1, rec);
    await shot(`22-empty-${keeper}`);
    await load({ 1: at(1, gifts, keeper, () => answer(1, gifts, keeper, true)) }, 1, rec);
    await fits();
    await clear(`the same gifts, ${keeper}`);
    near(await text('.harm b'), totals(await state()).harm);
    await shot(`23-same-gifts-${keeper}`);
    const bare = fight(await state(), false);
    // The skill late in the fight for the dog and the magpie, once the layers are gone for the tiger.
    const r = await battle(async () => { await wait(1300); await shot(`24-button-${keeper}`); }, { at: Math.max(2, Math.min(bare.time - 6, 32)), look: async () => { for (const i of [0, 1, 2]) { await wait(130); await shot(`25-skill-${keeper}-${i}`); } } });
    assert(r.skill && r.won && bare.won, 'the same gifts win with every keeper');
    await shot(`26-after-${keeper}`);
  }
  for (const [i, last] of [0, 1, 2, 0, 1, 2].entries()) {
    const p = [i % 2, (i >> 1) % 2, i % 2, (i >> 1) % 2, 1, last];
    for (const keeper of KEEPERS) {
      await load({ 2: at(2, p, keeper, (all) => (i % 2 ? mergedBoard : randomBoard)(all, dice(i))) }, 2, rec);
      await fits();
      await clear(`a crowded table ${i}, ${keeper}`);
      if (i < 2) await shot(`30-crowded-${keeper}-${i}`);
    }
  }
  await context.close();
}
await browser.close();
assert.deepEqual(problems, [], 'no console errors, no requests');
console.log(`ok, ${YEARS.length} years, screenshots in ${SHOTS}`);
