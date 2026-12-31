/**
 * Plays the built page with touch at two sizes: chapter one by dragging, a round lost on purpose, the pouch mended, the last round won.
 * `npx tsx sketches/pouch/scripts/smoke.ts` after a build; screenshots go to SMOKE_SHOTS (default: a new temporary folder).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { board, cover, explain, fight, find, ROUNDS, SPECS, together, type Item, type Kind, type Run } from '../core';
import { climb, dice, fusions, owned } from './search';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'pouch-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const FILE = resolve(import.meta.dirname, '../dist/index.html');
const PAGE = pathToFileURL(FILE).href;
const KEY = 'aekmagi-pouch-1';
const problems: string[] = [];
assert(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(FILE, 'utf8')), 'the page names no address');

/** A winning pouch for a round, found by the program. */
function answer(round: number, seed: number): Run {
  const d = dice(seed);
  for (;;) {
    const c = climb(round, d, 8000);
    if (c.score > 0 && (round < 5 || fusions(c.run))) return c.run;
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
  const shot = (name: string) => page.screenshot({ path: join(SHOTS, `${width}-${name}.png`) });
  const wait = (ms: number) => page.waitForTimeout(ms);
  const state = (): Promise<Run> => page.evaluate('window.__pouch.run');
  const mode = (): Promise<string> => page.evaluate('window.__pouch.mode');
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
  /** Drags an item so that its lifted picture is centred on a point; stops there while `look` runs. */
  const drag = async (item: Item, to: { x: number; y: number }, raw = false, look?: () => Promise<unknown>) => {
    const from = await centre(`.item[data-id='${item.id}'] .art`);
    // An L has an empty corner: take hold of a cell it has.
    const shape = SPECS[item.kind].shape;
    const box = (await page.locator(`.item[data-id='${item.id}'] .art`).boundingBox())!;
    const h = Math.max(...shape.map((c) => c[1])) + 1;
    from.x = box.x + 8;
    from.y = box.y + box.height - 8;
    const lift = raw ? 0 : (h * (await page.evaluate('window.__pouch.cell'))) / 2 + 16;
    await touch('touchStart', from.x, from.y);
    for (let i = 1; i <= 5; i++) await touch('touchMove', from.x + ((to.x - from.x) * i) / 5, from.y + ((to.y + lift - from.y) * i) / 5);
    if (look) {
      await wait(350);
      await look();
    }
    await touch('touchEnd');
    await wait(30);
  };
  const cellPoint = async (kind: Kind, at: number) => {
    const c = await page.evaluate('window.__pouch.cell');
    const b = await page.locator('.grid').boundingBox();
    const shape = SPECS[kind].shape;
    const w = Math.max(...shape.map((s) => s[0])) + 1;
    const h = Math.max(...shape.map((s) => s[1])) + 1;
    return { x: b.x + ((at % 4) + w / 2) * c, y: b.y + (Math.floor(at / 4) + h / 2) * c };
  };
  const join2 = async (a: Item, b: Item, look?: () => Promise<unknown>) => {
    const now = await state();
    const want = together(now, a, b)!;
    const at = now.at[b.id];
    if (at === undefined) await drag(a, await centre(`[data-slot='${b.id}']`), true, look);
    else await drag(a, await cellPoint(b.kind, at), false, look);
    const next = await state();
    const made = next.items.find((i) => i.id === next.nextId - 1)!;
    assert(next.nextId === now.nextId + 1 && made.kind === want.kind && made.lv === want.lv, `${a.kind} on ${b.kind} makes ${want.kind}`);
    return made;
  };
  const put = async (item: Item, at: number, look?: () => Promise<unknown>) => {
    await drag(item, await cellPoint(item.kind, at), false, look);
    assert.equal((await state()).at[item.id], at, `${item.kind} lies on ${at}`);
  };
  const fits = async () => {
    const bad = await page.evaluate(`(() => {
      const out = [];
      for (const el of document.querySelectorAll('.facts span, .health *, .slot, .cell, footer > *, .card, .card *, .panel > *, .lantern, .tip')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)) out.push(el.className + ' ' + el.textContent);
      }
      const p = document.querySelector('.panel');
      if (!p.hidden && p.scrollHeight > p.clientHeight + 1) out.push('panel overflows');
      const f = document.querySelector('.facts').getBoundingClientRect(), e = document.querySelector('.porch').getBoundingClientRect();
      if (f.bottom > e.top + 1) out.push('facts under the eaves');
      return out;
    })()`);
    assert.deepEqual(bad, [], `${width}: everything is on screen`);
  };
  const battle = async (hurry: boolean, look?: () => Promise<unknown>) => {
    const expected = fight(await state());
    const began = Date.now();
    await wait(300);
    await tap('footer .go');
    await wait(100);
    assert.equal(await mode(), 'fight');
    if (look) await look();
    if (hurry) await tap('.sky');
    await page.waitForFunction('window.__pouch.mode !== "fight"', undefined, { timeout: 30000 });
    if (!hurry) console.log(`${width}: round ${(await state()).round + 1} on screen ${((Date.now() - began) / 1000).toFixed(1)} s`);
    await wait(350);
    assert.equal((await mode()) === 'lost', !expected.won, 'the page agrees with the rules');
    if ((await mode()) !== 'end') await fits();
    return expected;
  };
  /** Rebuilds a pouch found by the program with touches alone. */
  const pack = async (goal: Run) => {
    let now = await state();
    for (const id of Object.keys(now.at).map(Number)) {
      const b = await page.locator('.shelf').boundingBox();
      await drag(find(now, id)!, { x: b.x + 6, y: b.y + b.height + 30 }, true);
      now = await state();
      assert.equal(now.at[id], undefined, 'off to the shelf');
    }
    for (let made = now.items.find((i) => i.parts); made; made = now.items.find((i) => i.parts)) {
      await tap(`[data-slot='${made.id}']`);
      await tap('.apart');
      now = await state();
    }
    const make = async (want: Item): Promise<Item> => {
      if (!want.parts) return (await state()).items.find((i) => i.kind === want.kind && !i.parts && !used.has(i.id))!;
      const a = await make(want.parts[0]);
      used.add(a.id);
      const b = await make(want.parts[1]);
      used.add(b.id);
      const made = await join2(b, a);
      return made;
    };
    const used = new Set<number>();
    for (const want of goal.items.filter((i) => goal.at[i.id] !== undefined)) {
      const item = await make(want);
      used.add(item.id);
      await put(item, goal.at[want.id]!);
    }
    assert(fight(await state()).won, 'the pouch as planned');
  };
  const load = async (run: Run) => {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k!, v!), [KEY, JSON.stringify({ run, sound: true })]);
    await page.reload();
    await wait(300);
  };

  await page.goto(PAGE);
  await wait(900);
  await shot('01-round-1');
  await fits();
  const start = await state();
  const strong = await join2(start.items[0]!, start.items[1]!, () => shot('02-merge'));
  await shot('03-merged');
  await tap(`.item[data-id='${strong.id}']`);
  await fits();
  await shot('04-card');
  await tap('.apart');
  assert.equal((await state()).items.length, 2, 'taken apart again');
  await join2((await state()).items[0]!, (await state()).items[1]!);
  await battle(false, async () => { await wait(1800); await shot('05-fight-1'); });
  await shot('06-won-1');
  await tap('.panel .go');
  for (let round = 1; round < 5; round++) {
    assert.equal((await state()).round, round);
    await wait(700);
    await fits();
    await shot(`07-round-${round + 1}`);
    if (round === 4) {
      const now = await state();
      const bell = now.items.find((i) => i.kind === 'bell')!;
      const bean = now.items.find((i) => i.kind === 'bean')!;
      await join2(bell, bean, () => shot('08-fusion'));
      await wait(120);
      await shot('09-fused');
    }
    await pack(answer(round, round + 3));
    await battle(true);
    await tap('.panel .go');
  }
  // A reload keeps the pouch.
  const kept = await state();
  assert.equal(kept.round, 5);
  await page.reload();
  await wait(300);
  assert.deepEqual(await state(), kept, 'a reload keeps everything');

  // Lose on purpose: against the shell, small beans and a bell with nobody beside it.
  const weak = owned(5);
  const beans = weak.items.filter((i) => i.kind === 'bean');
  weak.at = { [beans[0]!.id]: 4, [beans[1]!.id]: 5, [beans[2]!.id]: 6, [weak.items.find((i) => i.kind === 'brush')!.id]: 11, [weak.items.find((i) => i.kind === 'bell')!.id]: 12, [weak.items.find((i) => i.kind === 'mugwort')!.id]: 8 };
  await load(weak);
  await shot('10-round-6');
  const lost = await battle(false, async () => { await wait(4300); await shot('11-fight-shell'); });
  assert(!lost.won);
  await shot('12-lost');
  const said = await page.locator('.why').allTextContents();
  assert.deepEqual(said, explain(weak).lines);
  console.log(`${width}: ${said.join(' ')}`);
  await tap('.panel .go');
  assert.deepEqual((await state()).at, weak.at, 'back at the pouch as it was');
  await shot('13-back');
  await pack(answer(5, 11));
  await battle(true);
  assert.equal(await mode(), 'won', 'the mended pouch wins');

  for (const round of [6, 7, 8]) {
    await load({ ...owned(round), at: {} });
    await fits();
    await load(answer(round, 5));
    await fits();
    await shot(`14-round-${round + 1}`);
  }
  await load({ ...owned(9), at: {} });
  await fits();
  await shot('15-all-on-the-shelf');
  await pack(answer(9, 2));
  await wait(200);
  await shot('16-full-pouch');
  await battle(false, async () => { await wait(5200); await shot('17-fight-last'); });
  await wait(3600);
  await shot('18-won');
  await tap('.finale .go');
  assert.equal((await state()).round, 0, 'a new run');
  const again = await state();
  assert.equal(board(again).filter((x) => x !== undefined).length, 2);
  assert(cover(0, 'bean', 5) && ROUNDS.length === 10);
  await context.close();
}
await browser.close();
assert.deepEqual(problems, [], 'no console errors, no requests');
console.log(`ok, screenshots in ${SHOTS}`);
