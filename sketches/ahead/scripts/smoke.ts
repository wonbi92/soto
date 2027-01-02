/**
 * Plays the built page with touch at two sizes. First the choice between the two kinds of year and a whole mild year from the first night: pieces of the chief called over and beaten, a call that is lost and a second one refused, a redraw,
 * a night lost twice with a poor table, the extra gift and no call after it, going back (the pieces are on the chief again) and forward (they are off), reloads, a last night lost with pieces left
 * and then won, the end, the village, the book. Then a year of the heavy kind is chosen, kept over a reload, and one fight with a piece is fought in it. Then prepared states for what one year does not show: every kind of loss line, a call left in the middle of its fight, the whole chief,
 * every evolution's first moment, a critical hit. What the page shows is compared with what the rules say.
 * `npx tsx sketches/ahead/scripts/smoke.ts` after a build; screenshots go to SMOKE_SHOTS (default: a new temporary folder). SMOKE_LATE=1: only the prepared part. SMOKE_SEED=n: begins to look for a fitting year there.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join as path, resolve } from 'node:path';
import {
  active, begin, bossOf, call, callBlock, called, choose, combine, crowd, dice, EVO_LIST, extraWaits, fight, fought, goOn, gone, inside, judge, layOut, left, NIGHTS, offer, openExtra, PIECES, place, recipes, receive, Search, shake, SLOTS, startYear, stockOf, taken, tally, TOKENS, totals,
  type Evo, type Result, type Run, type Taste, type Trip, type Verdict,
} from '../core';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(path(tmpdir(), 'ahead-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
/** Answered here, not by the network. */
const PAGE = 'https://sketch.test/';
const KEY = 'aekmagi-ahead-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

// ---------- what to play: worked out before the page is opened ----------
type Move = { join: [number, number] } | { put: [number, number] };
const done = (run: Run, m: Move): Run | null => ('join' in m ? combine(run, ...m.join) : place(run, ...m.put));
const strength = (run: Run): number => {
  let sum = 0;
  for (const more of [0.8, 1, 1.15]) {
    const r = fight(run, { more });
    sum += r.won ? 1.5 : 1 - r.part;
  }
  return sum + 0.25 * active(run).filter((a) => a.evo).length;
};
/** Moves a finger can make that lead from the table as it lies to a better one. */
function improve(run: Run, seed: number, tries = 2500): { run: Run; moves: Move[] } {
  const d = dice(seed);
  const moves: Move[] = [];
  let best = strength(run);
  for (let n = 0; n < tries; n++) {
    let next: Run | null = run;
    const way: Move[] = [];
    for (let k = d(3); k >= 0 && next; k--) {
      const t: Run['things'][number] = next.things[d(next.things.length)]!;
      const m: Move = d(2) ? { join: [t.id, next.things[d(next.things.length)]!.id] } : { put: [t.id, d(SLOTS)] };
      // The finger cannot lay a thing where it would be joined.
      const there: Run['things'][number] | undefined = 'put' in m ? next.things.find((x) => next!.at[x.id] === m.put[1] && x.id !== t.id) : undefined;
      if (there && combine(next, t.id, there.id)) next = null;
      else if ('put' in m && next.at[t.id] === m.put[1]) next = null;
      else {
        next = done(next, m);
        way.push(m);
      }
    }
    if (!next) continue;
    const s = strength(next);
    if (s > best) {
      best = s;
      run = next;
      moves.push(...way);
    }
  }
  return { run, moves };
}
/** What a fight does to the trip, as the page does it. */
const after = (t: Trip, won: boolean): Trip => fought(begin(t), won, called(t));
const calls = (t: Trip, pieces: readonly number[]): Trip => pieces.reduce((x, p) => call(x, p)!, t);
/** The pieces in the order in which they are tried here. */
const EASY = [6, 5, 2, 3, 0, 1, 4];
const GREEDY = [0, 1, 4];
interface Step { pick: number; shake?: true; moves: Move[]; run: Run; call: number[] }
/** A year that can be played with a finger: pieces are beaten on the first, fourth and fifth night, a call is lost on the second, two fights on the third, one on the last. */
function script(): { seed: number; steps: Step[] } {
  for (let seed = Number(process.env.SMOKE_SEED ?? 2); seed < 400; seed++) {
    let trip = startYear(seed);
    const steps: Step[] = [];
    for (let night = 0; night < NIGHTS.length; night++) {
      if (night === 1) trip = shake(trip)!;
      const last = night === NIGHTS.length - 1;
      let best: { step: Step; t: Trip; worth: number } | null = null;
      for (const pick of offer(trip).keys()) {
        let t = choose(trip, pick)!;
        // On the third night the page is made to lose twice first, and gets one more.
        if (night === 2) t = choose(openExtra(after(after(t, false), false))!, 0)!;
        if (last) t = after(t, false);
        // On the second all three that come over are too much for the table as the first night left it.
        if (night === 1) {
          const greedy = calls(t, GREEDY);
          if (fight(greedy.run, { luck: greedy.luck }).won) continue;
          t = after(greedy, false);
        }
        for (const n of callBlock(t) || night === 1 ? [0] : [2, 1, 0]) {
          const set = EASY.filter((p) => left(t).includes(p)).slice(0, n);
          const on = calls(t, set);
          const { run, moves } = improve(on.run, seed + night, last ? 4000 : 700);
          const now = { ...on, run };
          if (!fight(now.run, { luck: now.luck }).won) continue;
          const worth = set.length * 3 + strength(run);
          if (!best || worth > best.worth) best = { worth, t: now, step: { pick, moves, run, call: night === 1 ? GREEDY : set, ...(night === 1 ? { shake: true } : {}) } };
          break;
        }
      }
      if (!best || (!night && !best.step.call.length)) break;
      steps.push(best.step);
      trip = goOn(after(best.t, true));
    }
    console.log(`seed ${seed}: ${steps.length} nights, pieces ${taken(trip).length}`);
    if (steps.length === NIGHTS.length && taken(trip).length > 2 && left(trip).length) return { seed, steps };
  }
  throw new Error('no such year');
}
const plan = process.env.SMOKE_LATE ? null : script();
if (plan) console.log(`the year of seed ${plan.seed}: ${plan.steps.reduce((n, s) => n + s.moves.length, 0)} moves`);

/** A trip that stands in a night with this table, everything else in order. */
function standing(seed: number, night: number, table: (run: Run) => Run, taste: Taste = 'mild'): Trip {
  let t = startYear(seed, taste);
  for (let i = 0; i < night; i++) t = goOn(choose(t, 0)!);
  t = choose(t, 0)!;
  return { ...t, run: table(t.run) };
}
function verdict(trip: Trip, used = false): Verdict {
  const pieces = called(trip);
  const t = pieces.length ? fought(begin(trip), false, pieces) : trip;
  const search = judge(t, trip.run, trip.luck, used, pieces);
  for (;;) {
    const r = search.next();
    if (r.done) return r.value;
  }
}
/** Lost nights, one for each thing the loss screen can say. */
function losses(): Map<string, Trip> {
  const out = new Map<string, Trip>();
  const d = dice(77);
  const want = ['bark', 'luck', 'call', 'table', 'passed', 'draw', 'none'];
  for (let n = 0; n < 4000 && out.size < want.length; n++) {
    const night = 1 + d(5);
    const seed = 1 + d(5000);
    const base = standing(seed, night, (r) => r);
    const s = new Search(stockOf(base.run.things), base.run.foe, n);
    s.step(d(3) ? 30 : 400);
    let trip: Trip = { ...base, run: { ...layOut(s.best, base.run.foe), nextId: 900 }, luck: d(1e9) };
    if (night < 5 && d(3) === 0) trip = calls(trip, [d(3), 3 + d(4)]);
    if (fight(trip.run, { luck: trip.luck }).won || !Object.keys(trip.run.at).length) continue;
    // The bark is used at once in the page, so that the other lines come up as well.
    const v = verdict(trip);
    if (!out.has(v.type)) out.set(v.type, trip);
  }
  // A last night before which a table could have carried more.
  for (let seed = 1; seed < 60 && !out.has('carried'); seed++) {
    let t = startYear(seed);
    for (let night = 0; night < NIGHTS.length; night++) {
      t = choose(t, 0)!;
      const s = new Search(stockOf(t.run.things), t.run.foe, seed, undefined, night < 5 ? 1.5 : 1.06);
      s.step(300);
      t = { ...t, run: { ...layOut(s.best, t.run.foe), nextId: 100 * (night + 2) } };
      if (night < NIGHTS.length - 1) t = goOn(t);
    }
    if (!fight(t.run, { luck: t.luck }).won && verdict(t).type === 'carried') out.set('carried', t);
  }
  assert.equal(out.size, want.length + 1, `loss lines found: ${[...out.keys()].join(' ')}`);
  return out;
}
/** A winning table late in the year with this evolution on it that really does its deed. */
function withEvo(evo: Evo): { trip: Trip; at: number } {
  for (let seed = 1; seed < 3000; seed++) {
    const night = 3 + (seed % 2);
    const base = standing(seed, night, (r) => (evo === 'whirl' ? receive(r, ['bell', 'fan', 'wind']) : evo === 'carry' ? receive(r, ['kite', 'fan', 'wind']) : receive(r, ['arrow', 'fire', 'wind'])));
    const s = new Search(stockOf(base.run.things), base.run.foe, seed, undefined, 0.9);
    if (!s.step(500)) continue;
    const run = { ...layOut(s.best, base.run.foe), nextId: 900 };
    const ids = active(run).filter((a) => a.evo === evo).map((a) => a.thing.id);
    if (!ids.length) continue;
    const r = fight(run, { luck: base.luck, log: true });
    const beat = r.beats.find((b) => 'id' in b && ids.includes(b.id) && (evo !== 'whirl' || (b.type === 'act' && b.gather)));
    if (beat) return { trip: { ...base, run }, at: beat.t };
  }
  throw new Error(`no ${evo}`);
}

const browser = await chromium.launch();
for (const [width, height] of [[360, 640], [390, 844]] as const) {
  const open = async (save?: object) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await context.route(PAGE, (r: any) => r.fulfill({ contentType: 'text/html', body: readFileSync(FILE, 'utf8') }));
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${width}: ${m.text()}`));
    page.on('pageerror', (e: Error) => problems.push(`${width}: ${e.message}`));
    page.on('request', (r: any) => r.url() !== PAGE && !r.url().startsWith('data:') && problems.push(`${width}: request ${r.url()}`));
    await page.goto(PAGE);
    if (save) {
      await page.evaluate(`localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(save))})`);
      await page.reload();
    }
    await page.waitForTimeout(150);
    return hands(context, page, cdp);
  };
  const hands = (context: any, page: any, cdp: any) => {
    const shot = (name: string) => page.screenshot({ path: path(SHOTS, `${width}-${name}.png`) });
    const wait = (ms: number) => page.waitForTimeout(ms);
    const state = (): Promise<Run> => page.evaluate('window.__year.run');
    const trip = (): Promise<Trip> => page.evaluate('window.__year.trip');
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
      await wait(70);
    };
    const drag = async (id: number, to: { x: number; y: number }, raw = false, look?: () => Promise<unknown>) => {
      const from = await centre(`.item[data-id='${id}']`);
      const lift = raw ? 0 : (await page.evaluate('window.__year.cell')) * 0.55;
      await touch('touchStart', from.x, from.y);
      for (let i = 1; i <= 5; i++) await touch('touchMove', from.x + ((to.x - from.x) * i) / 5, from.y + ((to.y + lift - from.y) * i) / 5);
      if (look) {
        await wait(400);
        await look();
      }
      await touch('touchEnd');
      await wait(25);
    };
    const dish = (slot: number) => centre(`.dish[data-slot='${slot}']`);
    const move = async (m: Move, look?: () => Promise<unknown>) => {
      const now = await state();
      const want = done(now, m)!;
      if ('put' in m) await drag(m.put[0], await dish(m.put[1]), false, look);
      else {
        const at = now.at[m.join[1]];
        if (at === undefined) await drag(m.join[0], await centre(`[data-shelf='${m.join[1]}']`), true, look);
        else await drag(m.join[0], await dish(at), false, look);
      }
      const got = await state();
      if (JSON.stringify(got.at) !== JSON.stringify(want.at)) await shot('99-failed');
      assert.deepEqual([got.things, got.at], [want.things, want.at], `the finger did ${JSON.stringify(m)}`);
    };
    /** Everything is on the screen; the parts of the page do not lie over each other; no text is cut off. */
    const fits = async (what: string) => {
      const bad = await page.evaluate(`(() => {
        const out = [], seen = (n) => { const b = n.getBoundingClientRect(); return b.width && b.height && getComputedStyle(n).visibility !== 'hidden'; };
        const root = document.querySelector('.finale') ?? (document.querySelector('.chiefview').hidden ? null : document.querySelector('.chiefview')) ?? (document.querySelector('.bagview').hidden ? null : document.querySelector('.bagview')) ?? (document.querySelector('.page').hidden ? document.querySelector('#app') : document.querySelector('.page'));
        for (const n of root.querySelectorAll('button, b, small, p, h1, h2, em, .item, .dish, .table, .sum, .sort, .strip > span, .offer, .kind, .pieces, .cell, .recipe, .part, .home, .night, .gets, .seal, .panel, .card, .hint, .tip, .keeper, .nightbar, .grew, .small, .seat, .told, .fate, .taste, .taste small, .taste em, .pick, .tastes, .bits, .ahead, .sheet')) {
          if (!seen(n) || n.closest('.fx, .aekin, .kite')) continue;
          const b = n.getBoundingClientRect();
          if (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1) out.push('off screen: ' + n.className + ' ' + n.textContent);
          if (n.matches('button, b, small, p, h1, h2, em') && n.children.length === 0 && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') out.push('cut off: ' + n.className + ' ' + n.textContent);
          const shell = n.parentElement.closest('button, .offer, .kind, .cell, .recipe, .night, .card, .panel, .plate, .sum > div, .strip > span');
          if (shell) { const s = shell.getBoundingClientRect(); if (b.left < s.left - 2 || b.right > s.right + 2 || b.top < s.top - 2 || b.bottom > s.bottom + 2) out.push('spills: ' + n.className + ' ' + n.textContent + ' out of ' + shell.className); }
        }
        const over = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1; };
        const apart = (list) => list.filter(seen).forEach((a, i, all) => all.slice(i + 1).forEach((b) => over(a, b) && out.push(a.className + ' ' + a.textContent.slice(0, 20) + ' over ' + b.className + ' ' + b.textContent.slice(0, 20))));
        const all = (q) => [...root.querySelectorAll(q)];
        for (const v of all('.view')) apart([...v.children]);
        for (const q of ['.choose', '.over', '.hands', '.strip', '.cord', '.kinds', '.cloth', '.homes', '.pairs', '.recipes', '.nights', '.sheet', '.chiefbox', 'footer', '.tastes', '.pick']) for (const v of all(q)) apart([...v.children].filter((n) => !n.matches('.core')));
        for (const v of all('.night')) apart([...v.children, ...v.querySelectorAll('.sort')].filter((n) => !n.matches('.who')));
        for (const n of all('.seat, .tochief, .sheet .go, .taste, .newyear .go')) if (seen(n)) { const b = n.getBoundingClientRect(); if (b.width < 43.5 || b.height < 43.5) out.push('small to touch: ' + n.className + ' ' + b.width + 'x' + b.height); }
        if (root.id === 'app') {
          apart(all('.sum, .table, .panel, .shelf, footer, header'));
          apart(all('footer > *'));
          apart([...all('.sort'), ...all('.facts > b')]);
          apart([...all('.hint'), ...all('.tip:not(:empty)'), ...all('.facts'), ...all('.keeper')]);
          const pics = all('.grid .art').filter(seen), tags = all('.grid .plate, .grid .link').filter(seen);
          tags.forEach((a, i) => { for (const p of pics) if (over(a, p)) out.push(a.className + ' ' + a.textContent + ' on a picture'); for (const b of tags.slice(i + 1)) if (over(a, b)) out.push(a.className + ' ' + a.textContent + ' on ' + b.className + ' ' + b.textContent); });
          for (const n of all('.grid .plate em, .grid .plate small')) if (n.scrollWidth > n.clientWidth + 1) out.push('plate cut off: ' + n.textContent);
        }
        return [...new Set(out)];
      })()`);
      if (bad.length) await shot(`99-${what.replace(/\W+/g, '-')}`);
      assert.deepEqual(bad, [], `${width}: ${what}`);
    };
    const text = (q: string): Promise<string> => page.locator(q).first().textContent();
    /** Fights with the table as it lies and compares the end with the rules. `at`: moments to look at. */
    const battle = async (looks: [number, () => Promise<unknown>][] = [], bark?: number): Promise<Result> => {
      const before = await trip();
      await wait(60);
      await tap('footer .go');
      assert.equal(await mode(), 'fight');
      for (const [t, look] of looks) {
        await page.waitForFunction(`!window.__year.fight || window.__year.fight.t >= ${t}`, undefined, { timeout: 40000, polling: 'raf' });
        await look();
      }
      let used: number | undefined;
      if (bark !== undefined) {
        await page.waitForFunction(`!window.__year.fight || window.__year.fight.t >= ${bark}`, undefined, { timeout: 40000, polling: 'raf' });
        const p = await centre('.skill');
        await touch('touchStart', p.x, p.y);
        await touch('touchEnd');
        used = (await page.evaluate('window.__year.fight'))?.skill?.at;
        assert(used, 'the dog answers the finger');
      }
      if (!looks.length) await tap('.fast');
      const expected = fight(before.run, { luck: before.luck, skillAt: used, log: true });
      await page.waitForFunction('window.__year.mode !== "fight"', undefined, { timeout: 60000 });
      await wait(450);
      const over = called(before);
      if (expected.won && over.length) {
        // The pieces break off before the panel comes.
        assert(await page.evaluate('document.querySelector(".panel").hidden'), 'the moment has the page for itself');
        await shot(`30-tear-${before.night + 1}-a`);
        await wait(750);
        await shot(`30-tear-${before.night + 1}-b`);
        await wait(420);
        await shot(`30-tear-${before.night + 1}-c`);
        await page.waitForFunction('!document.querySelector(".panel").hidden', undefined, { timeout: 8000 });
        await wait(300);
      }
      assert.deepEqual(taken(await trip()), expected.won ? [...taken(before), ...over] : taken(before), 'what is off the chief');
      assert.equal(await mode(), expected.won ? 'won' : 'lost', 'the page agrees with the rules');
      const gone_ = crowd(before.run.foe).length - expected.left.piece - expected.left.small - expected.left.thick - expected.left.chief;
      assert.equal(await text('.war b'), `${gone_}/${crowd(before.run.foe).length}`, 'the count of those driven off');
      for (const s of tally(before.run, expected)) if (s.harm) assert((await text(`.grid .item[data-id='${s.id}'] .plates`)).includes(String(s.harm)), 'each tool says what it did');
      return expected;
    };
    /** Calls pieces over with the finger and compares the crowd with the rules. */
    const callOver = async (pieces: readonly number[], name?: string): Promise<void> => {
      const was = await trip();
      await tap('.tochief');
      await wait(250);
      await fits('the chief');
      for (const p of pieces) await tap(`[data-piece='${p}']`);
      const now = await trip();
      assert.deepEqual(now.call, pieces, 'called');
      assert.deepEqual(now.run.foe, calls(was, pieces).run.foe, 'the crowd of tonight has them');
      assert.equal(await page.locator('.facts .sort').count(), now.run.foe.packs.length, 'and the line says so at once');
      await wait(200);
      await fits('the chief with pieces called');
      if (name) await shot(name);
      await tap('.sheet .go');
      await wait(200);
      await fits('the table with pieces called');
    };
    /** Nothing can be called now, whatever is tapped. */
    const refused = async (why: string, name?: string): Promise<void> => {
      const was = await trip();
      assert.equal(callBlock(was), why);
      await tap('.tochief');
      await wait(250);
      assert.equal(await page.locator('.sheet .go').count(), 0);
      await tap(`[data-piece='${left(was)[0]}']`);
      assert.deepEqual((await trip()).call, [], 'refused');
      await tap('.sheet .side');
      await tap('.tochief');
      await wait(200);
      await fits(`no call: ${why}`);
      if (name) await shot(name);
      await tap('.sheet .side');
      await wait(100);
    };
    /** The seed of the next year that is begun here. */
    const nextSeed = (seed: number): Promise<unknown> => page.evaluate(`(() => { const old = crypto.getRandomValues; crypto.getRandomValues = (a) => { crypto.getRandomValues = old; a[0] = ${seed * 2}; return a; }; })()`);
    const verdictShown = async (): Promise<string> => {
      await page.waitForFunction('document.querySelector(".panel").dataset.verdict && !document.querySelector(".panel .wait")', undefined, { timeout: 60000 });
      return page.evaluate('document.querySelector(".panel").dataset.verdict');
    };
    return { context, page, shot, wait, state, trip, mode, tap, drag, dish, move, fits, text, battle, callOver, refused, nextSeed, verdictShown, touch, centre };
  };

  if (plan) {
    const p = await open();
    await p.fits('the choice of a year');
    await p.shot('00-choice-of-a-year');
    assert.equal(await p.page.locator('.taste[aria-checked="true"]').getAttribute('data-taste'), 'mild', 'the mild one is chosen already');
    await p.page.reload();
    await p.wait(200);
    assert.equal(await p.mode(), 'new', 'not chosen yet, not begun yet');
    await p.nextSeed(plan.seed);
    await p.tap('.newyear .go');
    assert.deepEqual((await p.trip()).seed, plan.seed);
    assert.equal(await p.text('.year h1'), '순한 해');
    for (const [night, step] of plan.steps.entries()) {
      if (!night) await p.shot('01-pouch-drawing');
      await p.wait(900);
      await p.fits(`the calendar of night ${night + 1}`);
      if (step.shake) {
        await p.shot('02-pouch-before-redraw');
        const was = await p.text('.hands');
        await p.tap('.shake');
        await p.wait(260);
        await p.shot('02-pouch-redrawing');
        await p.wait(700);
        assert.notEqual(await p.text('.hands'), was, 'three other gifts');
        assert(await p.page.locator('.shake').isDisabled(), 'only once');
        await p.fits('after the redraw');
        await p.shot('02-pouch-redrawn');
      }
      const now = await p.trip();
      const shown: string[] = await p.page.locator('.strip b').allTextContents();
      assert.deepEqual(shown.map(Number), Object.values(inside(gone(now))), 'the pouch tells what is left');
      if (night === 3) {
        await p.shot('03-pouch-with-a-hint');
        await p.tap('.bagbutton');
        await p.wait(250);
        await p.fits('the open pouch');
        await p.shot('04-what-is-in-the-pouch');
        await p.tap('.cloth .side');
      }
      await p.tap(`[data-offer='${step.pick}'] .take`);
      assert.equal(await p.mode(), 'lay');
      await p.wait(650);
      await p.fits(`the table of night ${night + 1}`);
      if (!night) await p.shot('05-first-table');
      if (night === 2) {
        // A poor table: lose twice, get one more, and go on with everything in its place again.
        const all = await p.state();
        const placed = all.things.filter((t) => all.at[t.id] !== undefined);
        const footer = async () => ({ x: width / 2, y: (await p.centre('footer')).y });
        for (const t of placed.slice(1)) {
          await p.drag(t.id, await footer(), true);
          assert.equal((await p.state()).at[t.id], undefined, 'off to the shelf');
        }
        for (const round of [1, 2]) {
          const lost = await p.battle();
          assert(!lost.won);
          if (round === 1) await p.shot('06-lost-looking');
          const type = await p.verdictShown();
          console.log(`${width}: lost (${type}): ${await p.text('.panel h2')} / ${await p.text('.panel .why:not(h2)')} / ${await p.text('.panel .odds')}`);
          await p.fits('the lost night');
          if (round === 1) {
            await p.shot('06-lost');
            await p.tap('.panel .go');
          }
        }
        assert(extraWaits(await p.trip()), 'an extra gift waits');
        await p.shot('07-lost-twice-extra-gift');
        await p.tap('.panel .more');
        await p.wait(900);
        await p.fits('the extra gift');
        await p.shot('07-extra-gift');
        assert.deepEqual(offer(await p.trip()), offer(openExtra({ ...(await p.trip()), choosing: null })!), 'the page offers what the rules say');
        await p.tap(`[data-offer='0'] .take`);
        // Going back to the same night finds the same three, and the same gift brings the table back.
        for (const t of placed.slice(1)) await p.move({ put: [t.id, all.at[t.id]!] });
        await p.refused('extra', '07-no-call-after-the-extra-gift');
      }
      if (night === 5) {
        // The last night lost with pieces still on the chief.
        const all = await p.state();
        assert.deepEqual(all.foe, bossOf('mild', left(await p.trip())), 'the chief is made of what is left');
        await p.refused('last', '17-the-chief-on-the-last-night');
        const placed = all.things.filter((t) => all.at[t.id] !== undefined);
        for (const t of placed.slice(1)) await p.drag(t.id, { x: width / 2, y: (await p.centre('footer')).y }, true);
        assert(!(await p.battle()).won);
        console.log(`${width}: last night lost (${await p.verdictShown()}): ${await p.text('.panel h2')} / ${await p.text('.panel .why:not(h2)')} / ${await p.text('.panel .odds')} / ${await p.text('.panel .fate')}`);
        await p.fits('the lost last night');
        await p.shot('18-last-night-lost');
        await p.tap('.panel .go');
        for (const t of placed.slice(1)) await p.move({ put: [t.id, all.at[t.id]!] });
      }
      if (night === 1) {
        await p.callOver(step.call, '31-called-night-2');
        // Too much was called: the pieces go back, nothing more can be called, also after a reload, and the night itself is still to be won.
        assert(!(await p.battle([[40, () => p.shot('32-fight-with-three')]])).won);
        console.log(`${width}: lost call (${await p.verdictShown()}): ${await p.text('.panel h2')} / ${await p.text('.panel .why:not(h2)')} / ${await p.text('.panel .odds')} / ${await p.text('.panel .fate')}`);
        await p.fits('the lost call');
        await p.shot('33-lost-call');
        await p.tap('.panel .go');
        await p.refused('lost', '34-no-second-call');
        await p.page.reload();
        await p.wait(300);
        await p.refused('lost');
        assert.deepEqual((await p.state()).foe, NIGHTS[1]!.foe, "the night's own crowd");
      }
      for (const [i, m] of step.moves.entries()) await p.move(m, night === 3 && i === 0 ? () => p.shot('08-dragging') : undefined);
      await p.wait(100);
      await p.fits(`the finished table of night ${night + 1}`);
      const run = await p.state();
      const t = totals(run);
      assert(Math.abs(Number.parseFloat(await p.text('.sum .many b')) - t.many) <= 0.5, 'the strip tells the strength');
      for (const r of recipes(run, NIGHTS[night + 1]?.size ?? 1)) if (r.state === 'on') assert(await p.page.locator(`.hint.on[data-evo='${r.evo}']`).count(), 'an evolution on the table is named');
      await p.shot(`09-table-night-${night + 1}`);
      if (night === 1) {
        await p.tap('.facts');
        await p.wait(100);
        await p.fits('the card of the crowd');
        await p.shot('10-crowd-card');
        await p.tap(`.grid .item`);
        await p.wait(100);
        await p.fits('the card of a tool');
        await p.shot('10-tool-card');
        await p.tap('.keeper');
      }
      if (step.call.length && night !== 1) await p.callOver(step.call, `31-called-night-${night + 1}`);
      if (step.call.length && night !== 1) await p.shot(`31-table-with-call-night-${night + 1}`);
      const r = await p.battle(night === 0 || night === 5 ? [[night ? 45 : 25, () => p.shot(`11-fight-night-${night + 1}`)], ...(night ? [[75, () => p.shot('11-fight-late')] as [number, () => Promise<unknown>]] : [])] : [], night === 0 ? 30 : undefined);
      assert(r.won, `night ${night + 1} is won`);
      await p.fits(`night ${night + 1} is won`);
      if (night > 3) await p.shot(`12-won-night-${night + 1}`);
      await p.tap('.panel .go');
      if (night === 2) {
        // Back to the second night and forward again; then the page is closed and opened.
        const here = await p.trip();
        await p.wait(700);
        await p.tap(`[data-night='1']`);
        await p.wait(700);
        await p.fits('a night gone back to');
        await p.shot('13-gone-back');
        assert.deepEqual(offer(await p.trip()).map((i) => TOKENS[i]), offer(shake({ ...(await p.trip()), shaken: [] })!).map((i) => TOKENS[i]), 'the draw is the same one');
        // The lost call stays lost; the night before it, the pieces won there are on the chief again.
        assert((await p.trip()).spent.includes(1));
        await p.tap(`[data-night='0']`);
        await p.wait(700);
        assert.deepEqual(left(await p.trip()), PIECES.map((_, i) => i), 'all pieces are back');
        await p.fits('the first night gone back to');
        await p.shot('13-gone-back-to-the-first');
        await p.tap(`[data-night='3']`);
        assert.deepEqual(taken(await p.trip()), taken(here), 'forward again they are off');
        assert.deepEqual((await p.trip()).run, here.run, 'forward again, nothing lost');
        await p.page.reload();
        await p.wait(200);
        assert.deepEqual((await p.trip()).run, here.run, 'kept over a reload');
        assert.equal((await p.trip()).taste, 'mild', 'and the kind of year');
      }
    }
    await p.wait(1600);
    assert.equal(await p.mode(), 'end');
    await p.fits('the end of the year');
    await p.shot('14-end');
    await p.tap('.finale .go');
    await p.wait(300);
    await p.fits('the village');
    await p.shot('15-village');
    await p.tap('.tobook');
    await p.wait(300);
    await p.fits('the book');
    await p.shot('16-book');
    await p.tap('.view .side');
    await p.tap('.village .go');
    await p.wait(200);
    assert.equal(await p.page.locator('.taste[aria-checked="true"]').getAttribute('data-taste'), 'mild', 'asked again');
    await p.tap('.newyear .go');
    await p.wait(900);
    assert.notEqual((await p.trip()).seed, plan.seed, 'a new year has a new pouch');
    await p.context.close();
    console.log(`${width}: a whole year by touch, every fight as the rules say`);
  }

  {
    // The heavy kind: chosen, kept over a reload, one fight with a piece; then a year from before there were two kinds.
    const p = await open();
    await p.tap('[data-taste="hot"]');
    await p.wait(100);
    await p.fits('the heavy year chosen');
    await p.shot('40-heavy-year-chosen');
    await p.nextSeed(21);
    await p.tap('.newyear .go');
    await p.wait(900);
    await p.page.reload();
    await p.wait(300);
    const t = await p.trip();
    assert.deepEqual([t.taste, t.seed, await p.mode(), await p.text('.year h1')], ['hot', 21, 'year', '매운 해']);
    await p.fits('the calendar of a heavy year');
    await p.shot('41-heavy-calendar');
    await p.tap(`[data-offer='0'] .take`);
    await p.wait(650);
    const { moves } = improve(calls(await p.trip(), [6]).run, 3, 900);
    for (const m of moves) await p.move(m);
    await p.callOver([6], '42-heavy-calling-sheet');
    assert.equal((await p.state()).foe.packs.find((x) => x.piece === 6)!.hp, 120);
    const r = await p.battle();
    console.log(`${width}: heavy year, one piece called on the first night: ${r.won ? 'won' : 'lost'}`);
    await p.shot('43-heavy-after-the-fight');
    await p.context.close();
    const { taste: _, ...old } = choose(startYear(3, 'hot'), 0)!;
    const q = await open({ trip: old });
    assert.deepEqual([(await q.trip()).taste, await q.mode()], ['hot', 'lay'], 'an old save goes on as it was');
    await q.context.close();
  }
  const record = { seals: ['fire'], years: 1, book: [], evos: [] };
  for (const [type, trip] of losses()) {
    const p = await open({ trip, record });
    await p.fits(`the table that loses by ${type}`);
    await p.battle();
    assert.equal(await p.verdictShown(), type);
    await p.fits(`lost: ${type}`);
    await p.shot(`20-lost-${type}`);
    console.log(`${width}: lost (${type}): ${await p.text('.panel h2')} / ${await p.text('.panel .why:not(h2)')} / ${await p.text('.panel .odds')}`);
    await p.context.close();
  }
  {
    // A call that is left in the middle of its fight.
    const p = await open({ trip: standing(3, 1, (r) => r), record });
    await p.callOver([2, 3]);
    await p.tap('footer .go');
    await p.wait(700);
    assert.equal(await p.mode(), 'fight');
    await p.page.reload();
    await p.wait(300);
    assert.equal(await p.mode(), 'lay');
    await p.refused('lost');
    await p.context.close();
    // The whole chief against a good table.
    const base = standing(9, 5, (r) => receive(r, ['arrow', 'salt', 'kite', 'bell'], 2), 'hot');
    const s = new Search(stockOf(base.run.things), NIGHTS[4]!.foe, 5, undefined, 1.5);
    s.step(600);
    const q = await open({ trip: { ...base, run: { ...layOut(s.best, base.run.foe), nextId: 900 } }, record });
    await q.shot('25-whole-chief-table');
    await q.fits('the table before the whole chief');
    await q.battle([[30, () => q.shot('25-whole-chief-a')], [70, () => q.shot('25-whole-chief-b')]]);
    await q.verdictShown();
    await q.fits('lost to the whole chief');
    await q.shot('25-whole-chief-lost');
    await q.context.close();
  }
  for (const evo of EVO_LIST) {
    const { trip, at } = withEvo(evo);
    const p = await open({ trip, record });
    await p.fits(`a table with ${evo}`);
    await p.shot(`21-table-${evo}`);
    await p.battle([[at - 0.05, async () => {
      await p.wait(420);
      await p.shot(`22-first-moment-${evo}`);
      await p.wait(900);
      await p.shot(`22-after-${evo}`);
    }]]);
    await p.shot(`23-tally-${evo}`);
    await p.fits(`after the fight with ${evo}`);
    await p.context.close();
  }
  {
    // The first big critical hit of a fight.
    const { trip } = withEvo('bonfire');
    const r = fight(trip.run, { luck: trip.luck, log: true });
    const beat = r.beats.find((b) => b.type === 'act' && b.t > 20 && b.blows.some((x) => x.crit && x.n > 20))!;
    const p = await open({ trip, record });
    await p.battle([[beat.t, async () => {
      await p.wait(330);
      await p.shot('24-critical');
    }]]);
    await p.context.close();
  }
  console.log(`${width}: prepared states done`);
}
await browser.close();
assert.deepEqual(problems, []);
console.log(`screenshots in ${SHOTS}`);
