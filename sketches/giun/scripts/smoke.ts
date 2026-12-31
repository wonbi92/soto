/**
 * Plays the built page with touch at two sizes: chapter one by dragging, a round lost on purpose and mended, the hard rounds, the last win.
 * `npx tsx sketches/giun/scripts/smoke.ts` after a build; screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join as path, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { active, explain, fight, find, inSlot, join, links, nameOf, ROUNDS, tally, totals, type El, type Run, type Thing, type Tool } from '../core';
import { climb, dice, mergedBoard, owned } from './search';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(path(tmpdir(), 'giun-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
const PAGE = pathToFileURL(FILE).href;
const KEY = 'aekmagi-giun-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

/** A winning board found by the program, with some reactions to look at. */
function answer(round: number, seed: number): Run {
  const d = dice(seed);
  for (;;) {
    const c = climb(round, d, 20000);
    if (c.score > 0 && (round < 6 || (Object.keys(c.run.at).length > 7 && links(c.run).filter((l) => l.what !== 'out').length > 2))) return c.run;
  }
}

const browser = await chromium.launch();
for (const [width, height] of [[360, 640], [390, 844]] as const) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${width}: ${m.text()}`));
  page.on('pageerror', (e: Error) => problems.push(`${width}: ${e.message}`));
  page.on('request', (r: any) => r.url() !== PAGE && !r.url().startsWith('data:') && problems.push(`${width}: request ${r.url()}`));
  const shot = (name: string) => page.screenshot({ path: path(SHOTS, `${width}-${name}.png`) });
  const wait = (ms: number) => page.waitForTimeout(ms);
  const state = (): Promise<Run> => page.evaluate('window.__giun.run');
  const mode = (): Promise<string> => page.evaluate('window.__giun.mode');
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
    const lift = raw ? 0 : (await page.evaluate('window.__giun.cell')) * 0.55;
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
  const bare = async (e: El) => (await state()).things.find((t) => !t.tool && t.el === e)!.id;
  const tool = async (k: Tool) => (await state()).things.find((t) => t.tool === k)!.id;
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
  const inScene = (): Promise<boolean> => page.evaluate('window.__giun.scene');
  /** Goes through the first scenes of a round by tapping; returns what they said. */
  const skipScenes = async (look?: (caption: string) => Promise<unknown>) => {
    const told: string[] = [];
    while (await inScene()) {
      const caption = await text('.scene .caption');
      told.push(caption);
      assert(told.length < 9 && !problems.length, `scenes go on: ${problems}`);
      if (look) await look(caption);
      if ((await inScene()) && (await text('.scene .caption')) === caption) await tap('.scene .stage');
      await wait(60);
    }
    return told;
  };
  const near = (shown: string, value: number) => assert(Math.abs(Number.parseFloat(shown) - value) <= 0.5, `${shown} is ${value}`);
  /** The strip says what the rules say. */
  const strip = async () => {
    const t = totals(await state());
    near(await text('.harm b'), t.harm);
    near(await text('.time b'), t.time / 10);
  };
  const battle = async (hurry: boolean, look?: () => Promise<unknown>) => {
    const expected = fight(await state());
    const began = Date.now();
    await wait(200);
    await tap('footer .go');
    assert.equal(await mode(), 'fight');
    if (look) await look();
    if (hurry) await tap('.sky');
    await page.waitForFunction('window.__giun.mode !== "fight"', undefined, { timeout: 30000 });
    if (!hurry) console.log(`${width}: round ${(await state()).round + 1} on screen ${((Date.now() - began) / 1000).toFixed(1)} s, of it the fight ${expected.time / 10} s`);
    await wait(420);
    assert.equal((await mode()) === 'lost', !expected.won, 'the page agrees with the rules');
    if ((await mode()) !== 'end') {
      await fits();
      const t = tally(await state(), expected);
      near(await text('.harm b'), t.harm);
      near(await text('.time b'), t.time / 10);
      for (const x of t.each) {
        const said = await text(`.grid .item[data-id='${x.id}'] .plates`);
        if (find(await state(), x.id)!.tool !== 'bell') assert(said.includes(`피해${x.harm}`) && said.includes(`번 시간${(x.bought / 10).toFixed(1)}초`), `share of ${x.id}: ${said}`);
      }
      await clear(`after round ${(await state()).round + 1}`);
    }
    return expected;
  };
  const next = async (look?: (caption: string) => Promise<unknown>) => {
    await tap('.panel .go');
    await skipScenes(look);
    await wait(650);
    await fits();
  };
  const load = async (run: Run, unseen: string[] = []) => {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k!, v!), [KEY, JSON.stringify({ run, sound: true, seen: ['arrow', 'salt', 'fan', 'bell', 'kite', 'icy', 'burning', 'fog', 'shell'].filter((k) => !unseen.includes(k)) })]);
    await page.reload();
    await wait(300);
    await fits();
  };
  /** Rebuilds a board found by the program with touches alone, from everything apart on the shelf. */
  const build = async (goal: Run) => {
    const used = new Set<number>();
    const take = async (test: (t: Thing) => boolean) => {
      const t = (await state()).things.find((x) => !used.has(x.id) && test(x))!;
      used.add(t.id);
      return t.id;
    };
    const element = async (el: El, lv: number) => {
      const a = await take((t) => !t.tool && t.el === el);
      if (lv === 2) await joinUp(await take((t) => !t.tool && t.el === el), a);
      return a;
    };
    for (const want of goal.things.filter((t) => goal.at[t.id] !== undefined)) {
      let id: number;
      if (want.tool) {
        id = await take((t) => t.tool === want.tool);
        if (want.lv === 2) await joinUp(await take((t) => t.tool === want.tool), id);
        if (want.el) await joinUp(await element(want.el, want.elv), id);
      } else id = await element(want.el!, want.elv);
      await put(id, goal.at[want.id]!);
    }
    assert.equal(fight(await state()).hp, fight(goal).hp, 'the board as planned');
  };

  await page.goto(PAGE);
  // The first scenes play by themselves and end by themselves, or on a tap.
  assert(await inScene(), 'a scene at the first arrival');
  await wait(1250);
  await shot('00-scene-arrow');
  assert.equal(await text('.scene .caption'), '화살은 한 번 세게 맞혀요');
  await wait(1500);
  assert.equal(await text('.scene .caption'), '얼음은 불에 두 배로 아파요');
  await shot('00-scene-ice');
  await tap('.scene .stage');
  assert(!(await inScene()), 'a tap ends the last scene');
  await wait(1100);
  await shot('01-hand');
  await fits();
  // Round 1: fire into the arrow, out again, and in again.
  await joinUp(await bare('fire'), await tool('arrow'), () => shot('02-holding'));
  await wait(500);
  await shot('03-fire-arrow');
  await tap(`.item[data-id='${await tool('arrow')}']`);
  await fits();
  await shot('04-card');
  await tap('.show');
  assert(await inScene(), 'the scene can be seen again from the card');
  await skipScenes();
  await tap('.apart');
  assert.equal((await state()).things.length, 2, 'taken out again');
  await joinUp(await bare('fire'), await tool('arrow'));
  await battle(false, async () => { await wait(2580); await shot('05a-fight'); await wait(330); await shot('05b-fight'); await wait(300); await shot('05c-fight'); });
  await shot('06-won');
  await next();
  // Round 2: lose with fire against fire, read why, put water in instead.
  await shot('07-round-2');
  assert(!(await battle(true)).won);
  await shot('08-lost-fire');
  assert.deepEqual(await page.locator('.why').allTextContents(), explain(await state()).lines);
  const before = await state();
  await tap('.panel .go');
  assert.deepEqual(await state(), before, 'the board is as it was');
  await wait(450);
  await joinUp(await bare('water'), await tool('arrow'));
  await put(await tool('salt'), 1);
  await battle(false, async () => { await wait(2050); await shot('09-fight-water'); });
  await next();
  // Round 3: wind beside fire; first a bad neighbour, then a good one.
  await joinUp(await bare('fire'), await tool('salt'));
  await wait(300);
  assert(links(await state()).some((l) => l.what === 'out'));
  await shot('10-bad-neighbour');
  await strip();
  const doused = totals(await state()).harm;
  const out = await battle(true);
  assert(!out.won);
  await shot('11-lost-out');
  console.log(`${width}: ${(await page.locator('.why').allTextContents()).join(' ')}`);
  assert.equal(explain(await state()).cause, 'out');
  await tap('.panel .go');
  await wait(450);
  await put(await tool('arrow'), 6);
  await strip();
  assert(totals(await state()).harm > doused, 'the total grew when 피식 was broken');
  // Fire and water side by side again, only held there: the strip answers at once, and goes back when the finger does.
  const calm = await text('.harm b');
  await drag(await tool('arrow'), await dish(4), false, async () => {
    assert((await text('.harm .delta')).startsWith('\u2212'), 'a drop is called out');
    await shot('10b-strip-pisik');
    const f = await dish(6);
    await touch('touchMove', f.x, f.y + (await page.evaluate('window.__giun.cell')) * 0.55);
    await wait(60);
  });
  assert.equal(await text('.harm b'), calm, 'back where it was');
  await put(await bare('wind'), 2, async () => {
    assert((await text('.harm .delta')).startsWith('+'), 'a gain is called out while the finger is down');
    await shot('12-holding-wind');
  });
  await strip();
  await clear('round 3');
  await wait(500);
  await shot('13-reaction');
  assert(active(await state()).some((a) => a.times === 3));
  await battle(false, async () => { await wait(2150); await shot('14-fight-blaze'); });
  await next(async (caption) => {
    await wait(caption.startsWith('부채') ? 1300 : 1050);
    await shot(caption.startsWith('부채') ? '15-scene-fan' : '15-scene-fog');
  });
  // The three jobs side by side; then fire goes into the fan and a second plate appears.
  await load((() => {
    const r = owned(5);
    const id = (k: Tool | El) => r.things.find((t) => (t.tool ?? t.el) === k)!.id;
    return { ...r, at: { [id('arrow')]: 0, [id('bell')]: 1, [id('fan')]: 2, [id('kite')]: 4, [id('salt')]: 6 } };
  })());
  await clear('three jobs');
  await strip();
  await shot('30-three-jobs');
  assert.equal(await text(`.grid .item[data-id='${await tool('fan')}'] .plates`), '밀기0.3초');
  await joinUp(await bare('fire'), await tool('fan'), () => shot('31-fan-takes-fire'));
  await wait(1900);
  assert.equal(await text(`.grid .item[data-id='${await tool('fan')}'] .plates`), '밀기0.3초피해10');
  await shot('32-fan-with-fire');
  await tap(`.item[data-id='${await tool('fan')}']`);
  await wait(1150);
  await fits();
  await shot('33-fan-card');
  await tap('.sum');
  await tap('.sum');
  await tap('.facts');
  await wait(300);
  await fits();
  await shot('34-nature-card');
  await tap('.sum');
  await wait(100);
  await clear('the parts of the totals');
  await shot('35-parts');
  // A bare fan and kite in a lost fight: no harm, and time.
  await load((() => {
    const r = owned(5);
    const id = (k: Tool | El) => r.things.find((t) => (t.tool ?? t.el) === k)!.id;
    return { ...r, at: { [id('arrow')]: 0, [id('bell')]: 1, [id('fan')]: 2, [id('kite')]: 4, [id('salt')]: 6 } };
  })());
  await battle(false, async () => { await wait(2440); for (let i = 0; i < 6; i++) { await shot(`36-push-${i}`); await wait(40); } await page.waitForSelector('.bigkite'); await wait(230); await shot('38-kite'); });
  await shot('37-shares-lost');
  await load(owned(3), ['bell', 'shell']);
  // Round 4: two arrows make a big one. Round 5: lightning against the shell.
  await shot('15-round-4');
  const arrows = (await state()).things.filter((t) => t.tool === 'arrow');
  await joinUp(arrows[1]!.id, arrows[0]!.id, () => shot('16-holding-merge'));
  for (const t of (await state()).things.filter((x) => (x.tool || x.el) && x.id)) if ((await state()).at[t.id] !== undefined) await off(t.id);
  const loosen = async () => {
    for (;;) {
      const t = (await state()).things.find((x) => (x.tool && (x.el || x.lv === 2)) || (!x.tool && x.elv === 2));
      if (!t) return;
      await tap(`[data-shelf='${t.id}']`);
      await tap('.apart');
    }
  };
  await loosen();
  await build(answer(3, 5));
  await battle(true);
  await next(async (caption) => {
    await wait(caption.startsWith('껍질') ? 1500 : 1000);
    await shot(caption.startsWith('껍질') ? '17-scene-shell' : '17-scene-bell');
  });
  await shot('17-round-5');
  for (const id of Object.keys((await state()).at)) await off(Number(id));
  await loosen();
  await build(answer(4, 5));
  await battle(true);
  await next();
  const kept = await state();
  assert.equal(kept.round, 5);
  await page.reload();
  await wait(300);
  assert.deepEqual(await state(), kept, 'a reload keeps everything');
  await shot('18-round-6');

  // Hits that bounce, and lightning that breaks the shell.
  await load((() => {
    const r = owned(7);
    const l = (k: Tool | El, n = 0) => r.things.filter((t) => (t.tool ?? t.el) === k)[n]!.id;
    const bolted = join(find(r, l('bolt'))!, find(r, l('fan'))!)!.thing;
    return { ...r, things: r.things.filter((t) => t.id !== l('bolt')).map((t) => (t.id === bolted.id ? bolted : t)), at: { [l('arrow')]: 0, [l('arrow', 1)]: 2, [bolted.id]: 4, [l('salt')]: 6, [l('kite')]: 7 } };
  })());
  await clear('against the shell');
  await shot('40-shell-table');
  await battle(false, async () => { await wait(1950); for (let i = 0; i < 26; i++) { await shot(`41-shell-${String(i).padStart(2, '0')}`); await wait(60); } });
  await shot('42-shell-shares');
  for (const round of [6, 7, 8]) {
    await load(owned(round));
    await clear(`the shelf of round ${round + 1}`);
    await load(answer(round, 5));
    await shot(`19-round-${round + 1}`);
    await clear(`round ${round + 1}`);
    await battle(round !== 7, async () => { if (round !== 7) return; await wait(2400); for (let i = 0; i < 5; i++) { await wait(330); await shot(`20-fight-8-${i}`); } });
  }
  for (let seed = 20; seed < 32; seed++) {
    await load(mergedBoard(seed % 2 ? 9 : 8, dice(seed)));
    await clear(`a crowded table ${seed}`);
  }
  await load(owned(9));
  await shot('21-all-on-the-shelf');
  await build(answer(9, 2));
  await wait(400);
  await shot('22-full-board');
  await clear('the full table of round 10');
  await strip();
  await battle(false, async () => { await wait(2300); for (let i = 0; i < 6; i++) { await wait(420); await shot(`23-fight-last-${i}`); } });
  assert.equal(await mode(), 'end');
  await wait(3600);
  await shot('24-end');
  await tap('.finale .go');
  assert(!(await inScene()), 'what was seen is not shown again');
  const again = await state();
  assert(again.round === 0 && inSlot(again, 4)?.tool === 'arrow' && ROUNDS.length === 10, 'a new run');
  await context.close();
}
await browser.close();
assert.deepEqual(problems, [], 'no console errors, no requests');
console.log(`ok, screenshots in ${SHOTS}`);
