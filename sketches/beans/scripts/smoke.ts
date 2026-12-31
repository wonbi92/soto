/** Plays the built page with touch at two sizes, one run to a win and one to a loss: `npx tsx sketches/beans/scripts/smoke.ts [folder for pictures]` */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { COLS, newGame, copy } from '../core/game';
import { sideKey } from '../core/specs';
import type { Game, Key, Luck, Slots } from '../core/types';
import { fit, goodAim } from './bots';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.argv[2] ?? '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const PAGE = pathToFileURL(resolve(import.meta.dirname, '../dist/index.html')).href;
const problems: string[] = [];
const ok = (t: string) => console.log(`ok · ${t}`);

class Phone {
  constructor(readonly page: any, readonly cdp: any, readonly w: number, readonly h: number) {}
  static async open(browser: any, w: number, h: number, save?: object): Promise<Phone> {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${w}: ${m.text()}`));
    page.on('pageerror', (e: Error) => problems.push(`${w}: ${e.message}`));
    page.on('request', (r: any) => r.url() !== PAGE && problems.push(`${w}: request ${r.url()}`));
    if (save) await page.addInitScript((s: string) => { if (!localStorage.getItem('aekmagi-beans-1')) localStorage.setItem('aekmagi-beans-1', s); }, JSON.stringify(save));
    await page.goto(PAGE);
    const p = new Phone(page, await context.newCDPSession(page), w, h);
    await page.waitForTimeout(400);
    return p;
  }
  touch = (type: string, x?: number, y?: number) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  game = (): Promise<Game> => this.page.evaluate('JSON.parse(JSON.stringify(window.__beans.game))');
  shot = async (name: string) => { if (SHOTS) await this.page.screenshot({ path: join(SHOTS, `${this.w}-${name}.png`) }); };
  wait = (ms: number) => this.page.waitForTimeout(ms);
  async middle(selector: string): Promise<[number, number]> {
    const b = await this.page.locator(selector).first().boundingBox();
    assert(b, `${selector} is on screen`);
    return [b.x + b.width / 2, b.y + b.height / 2];
  }
  async tap(selector: string): Promise<void> {
    const [x, y] = await this.middle(selector);
    await this.touch('touchStart', x, y);
    await this.touch('touchEnd');
    await this.wait(60);
  }
  async drag(a: string, b: string): Promise<void> {
    const [x, y] = await this.middle(a);
    const [x2, y2] = await this.middle(b);
    await this.touch('touchStart', x, y);
    for (let i = 1; i <= 6; i++) await this.touch('touchMove', x + ((x2 - x) * i) / 6, y + ((y2 - y) * i) / 6);
    await this.touch('touchEnd');
    await this.wait(60);
  }
  /** Aims by dragging from the side to the point the angle leads to, then lets go. */
  async throw(aim: number, hold?: () => Promise<void>): Promise<void> {
    const roof = await this.page.evaluate('parseFloat(getComputedStyle(document.getElementById("app")).getPropertyValue("--roof"))');
    const a = (aim * Math.PI) / 1800;
    const far = Math.min((roof - 60) / Math.cos(a), (this.w / 2 - 8) / Math.max(0.01, Math.abs(Math.sin(a))));
    const [x, y] = [this.w / 2 + Math.sin(a) * far, roof - Math.cos(a) * far];
    await this.touch('touchStart', this.w / 2, roof - 80);
    for (let i = 1; i <= 5; i++) await this.touch('touchMove', this.w / 2 + ((x - this.w / 2) * i) / 5, roof - 80 + ((y - roof + 80) * i) / 5);
    if (hold) await hold();
    await this.touch('touchEnd');
  }
  landed = (n: number) => this.page.waitForFunction(`window.__beans.game.throws >= ${n} && !window.__beans.waiting`, null, { timeout: 30000 });
  /** Nothing hangs over the edge, and no text is cut. */
  async fits(where: string): Promise<void> {
    const bad: string[] = await this.page.evaluate(`[...document.querySelectorAll('section, section *, .slot, .plaque, header *')].filter((e) => {
      if (e.closest('svg') || !e.getClientRects().length) return false; const r = e.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline');
    }).map((e) => e.className || e.tagName)`);
    assert.deepEqual(bad, [], `${this.w} ${where}`);
  }
}

/** Gets from what hangs there to the wanted slots with cards and slots alone. */
async function choose(p: Phone, g: Game, want: { luck: Luck; slots: Slots }, dragged: boolean): Promise<void> {
  // The same pairs, moved as little as possible.
  const free = g.slots.indexOf(null);
  let at = free;
  if (at < 0) {
    const left = [...want.slots];
    left.splice(left.indexOf(want.luck), 1);
    at = g.slots.findIndex((_k, i) => { const rest = g.slots.filter((_, j) => j !== i);
      return String([...rest].sort()) === String([...left].sort()); });
  }
  if (dragged) await p.drag(`[data-card="${want.luck}"]`, `[data-slot="${at}"]`);
  else { await p.tap(`[data-card="${want.luck}"]`); await p.tap(`[data-slot="${at}"]`); }
  const now = [...g.slots];
  now[at] = want.luck;
  const keys = (s: Slots): Key => [sideKey(s, 0), sideKey(s, 1)].sort().join('|');
  if (keys(now) !== keys(want.slots)) {
    for (const [i, j] of [[1, 2], [0, 2], [1, 3], [0, 3]] as const) {
      const s = [...now];
      [s[i], s[j]] = [s[j]!, s[i]!];
      if (keys(s) !== keys(want.slots)) continue;
      const [a, b] = now[i] === null ? [j, i] : [i, j];
      await p.tap(`[data-slot="${a}"]`);
      await p.tap(`[data-slot="${b}"]`);
      break;
    }
  }
}

/** Frame times while `ms` go by. */
const frames = (p: Phone, ms: number): Promise<number[]> => p.page.evaluate(`new Promise((done) => { const t = []; let last = performance.now(); const end = last + ${ms};
  const f = (n) => { t.push(n - last); last = n; n < end ? requestAnimationFrame(f) : done(t.slice(1)); }; requestAnimationFrame(f); })`);

async function run(p: Phone, win: boolean): Promise<void> {
  const started = Date.now();
  let n = 0;
  for (;;) {
    const g = await p.game();
    if (g.phase === 'won' || g.phase === 'lost') break;
    if (g.phase === 'offer') {
      await p.page.waitForSelector('.offer');
      await p.wait(300);
      const want = win ? fit(g, 'fit') : fit(g, 'anti');
      await p.fits('offer');
      if (n === 2) { await p.shot('offer-first'); }
      await choose(p, g, want, n % 2 === 1);
      await p.fits('offer with a pair');
      await p.shot(`offer-${n}`);
      await p.tap('.go');
      await p.page.waitForFunction('window.__beans.game.phase === "aim"', null, { timeout: 3000 }).catch(() => {});
      const after = await p.game();
      assert.equal(after.phase, 'aim');
      assert.equal(after.picks.at(-1)!.luck, want.luck);
    }
    const now = await p.game();
    await p.throw(win ? goodAim(copy(now), 21) : 640, win && n < 1 ? async () => { await p.wait(120); await p.shot('aim'); } : undefined);
    if (win && (n === 0 || n === 7)) { await p.wait(650); await p.shot(`throw-${n}`); }
    if (!win || n % 2) { await p.wait(200); await p.touch('touchStart', 60, 200); await p.touch('touchEnd'); }
    await p.landed(++n);
  }
  const g = await p.game();
  assert.equal(g.phase, win ? 'won' : 'lost');
  await p.page.waitForSelector('.end');
  await p.wait(400);
  await p.fits(g.phase);
  await p.shot(g.phase);
  ok(`${p.w}×${p.h}: ${g.phase} after ${g.throws} throws with ${sideKey(g.slots, 0)} and ${sideKey(g.slots, 1)}, only by touch, in ${Math.round((Date.now() - started) / 1000)} s`);
  await p.tap('.same');
  const next = await p.game();
  assert.deepEqual(next, newGame(g.seed), 'the same night again');
}

const browser = await chromium.launch();
try {
  for (const [w, h] of [[360, 640], [390, 844]] as const) {
    let p = await Phone.open(browser, w, h);
    await run(p, true);
    await run(p, false);
    await p.throw(0);
    await p.landed(1);
    const before = await p.game();
    await p.page.reload();
    await p.wait(300);
    assert.deepEqual(await p.game(), before, 'a run goes on after closing the page');
    await p.page.context().close();

    // The heaviest sky: two pairs that make many beans.
    const g = heavy();
    p = await Phone.open(browser, w, h, { seed: g.seed, game: g, sound: true, told: {} });
    await p.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); // about a mid-range phone
    await p.throw(150);
    const t = (await frames(p, 2500)).sort((a, b) => a - b);
    ok(`${w}×${h}: frames with many beans, processor slowed 4×: median ${t[t.length >> 1]!.toFixed(1)} ms, 95% ${t[Math.floor(t.length * 0.95)]!.toFixed(1)} ms, worst ${t.at(-1)!.toFixed(1)} ms`);
    assert(t[t.length >> 1]! < 34, 'the picture stays smooth');
    await p.page.context().close();
  }
} finally {
  await browser.close();
}
function heavy(): Game {
  const g = newGame(3);
  g.slots = [1, 1, 0, 4];
  g.grid = g.grid.map((_, i) => (i < COLS * 5 ? { id: i, luck: (i % 5) as Luck, hp: 40, shape: 'wide', got: {} } : null));
  return g;
}
assert.deepEqual(problems, []);
ok('no errors, no warnings, no requests');
