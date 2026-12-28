/**
 * Plays the built page in a real browser: `npm run smoke`.
 * Everything a player does is done with touch, and the page's state is compared with the engine's after every action.
 * Screenshots go to SMOKE_SHOTS (default: a new folder under the system temp directory).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';
import { createGame, scorePlay, step, type Action, type GameEvent, type GameState, type Kind, type Mode } from '../src/core';
import { STRATEGIES, arrange, choose, swaps } from './bot';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });

const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);
const { reader } = STRATEGIES;

interface Point { x: number; y: number }

class Phone {
  private constructor(readonly page: any, readonly cdp: any, readonly tag: string, readonly context: any) {}

  static async open(browser: any, url: string, width: number, height: number, tag: string): Promise<Phone> {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${tag}: ${m.text()}`));
    page.on('pageerror', (e: Error) => problems.push(`${tag}: ${e.message}`));
    page.on('request', (r: any) => !r.url().startsWith(new URL('.', url).href) && problems.push(`${tag}: request ${r.url()}`));
    await page.goto(url);
    return new Phone(page, await context.newCDPSession(page), tag, context);
  }

  shot = (name: string) => this.page.screenshot({ path: join(SHOTS, `${this.tag}-${name}.png`) });
  state = (): Promise<GameState> => this.page.evaluate('window.__soto.state');
  load = (s: GameState) => this.page.evaluate((x: GameState) => (window as any).__soto.load(x), s);
  idle = () => this.page.waitForFunction('!window.__soto.busy');
  touch = (type: string, p?: Point) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });

  async centre(selector: string, nth = 0): Promise<Point> {
    const box = await this.page.locator(selector).nth(nth).boundingBox();
    assert(box, `${selector} is on screen`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  async tap(selector: string, nth = 0): Promise<void> {
    const p = await this.centre(selector, nth);
    await this.touch('touchStart', p);
    await this.touch('touchEnd');
    await this.page.waitForTimeout(30);
  }
  async slide(points: Point[], steps = 3): Promise<void> {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!];
      for (let k = 1; k <= steps; k++) {
        await this.touch('touchMove', { x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps });
        // A quick finger crosses an orb in about 30 ms; anything faster and the browser itself merges touches away.
        await this.page.waitForTimeout(10);
      }
    }
  }
  async result(): Promise<number> {
    return Number((await this.page.locator('.result b').textContent()).replaceAll(',', ''));
  }

  /** Performs an action by touch and checks the page against the engine. */
  async play(s: GameState, a: Action, skip = false): Promise<GameState> {
    const want = step(s, a);
    assert.equal(want.error, undefined);
    if (a.type === 'play') {
      const string = `.string[data-kind="${a.kind}"]`;
      const { total } = scorePlay(s, a.kind)!;
      assert.equal(await this.page.locator(`${string} .foot span`).textContent(), total.toLocaleString('en-US'), 'the string tells the exact result');
      await this.tap(string);
      assert.equal(await this.result(), total, 'the preview is exact');
      await this.tap(string);
      if (skip) await this.tap('.stage');
    } else if (a.type === 'take') {
      await this.tap('.cards > *', a.index);
      if (a.slot !== undefined) {
        await this.page.waitForSelector('.choosing');
        await this.tapCell(a.slot);
        await this.tap('.panel .btn.main');
      }
      await this.page.waitForTimeout(60);
    } else if (a.type === 'swap') {
      // Half of them by dragging, half by two taps.
      if (a.from % 2) {
        const from = await this.cell(a.from);
        await this.touch('touchStart', from);
        await this.slide([from, await this.cell(a.to)], 6);
        await this.touch('touchEnd');
      } else {
        await this.tapCell(a.from);
        await this.tapCell(a.to);
      }
      await this.page.waitForTimeout(170);
    } else await this.tap(`[data-act="${a.type}"]`);
    await this.idle();
    assert.deepEqual(await this.state(), want.state, `the page agrees after ${JSON.stringify(a)}`);
    return want.state;
  }
  /** Presses 시작 and looks on, until the spirit is gone or at the gate. */
  async watch(s: GameState, skip = false): Promise<GameState> {
    const spirit = s.spirit;
    while (s.status === 'play' && s.spirit === spirit) s = step(s, { type: 'next' }).state;
    await this.tap('.go');
    while (skip && (await this.page.evaluate('window.__soto.busy'))) await this.tap('.stage');
    await this.idle();
    assert.deepEqual(await this.state(), s, 'the page agrees after a fight');
    return s;
  }
  /** Nothing in a stall card sticks out of it, and no picture runs into its number. */
  async fits(): Promise<void> {
    const bad = await this.page.evaluate(`[...document.querySelectorAll('button.card')].flatMap((card) => {
      const c = card.getBoundingClientRect();
      const out = [...card.querySelectorAll(':scope > *')].filter((el) => !el.hidden && el.getBoundingClientRect().bottom > c.bottom + 1).map((el) => 'sticks out: ' + card.textContent + ' / ' + el.className);
      const pic = card.querySelector('.pic'), last = pic.lastElementChild.getBoundingClientRect(), first = pic.firstElementChild.getBoundingClientRect(), amt = card.querySelector('.amt').getBoundingClientRect();
      return last.right > amt.left + 2 || first.left < c.left ? [...out, 'picture: ' + card.textContent] : out;
    })`);
    for (const line of bad as string[]) MISFITS.add(line);
  }
  cell = (slot: number): Promise<Point> => this.centre('.slot', slot);
  async tapCell(slot: number): Promise<void> {
    await this.touch('touchStart', await this.cell(slot));
    await this.touch('touchEnd');
    await this.page.waitForTimeout(40);
  }
}

const MISFITS = new Set<string>();
const MODES: Mode[] = ['hand', 'watch'];
const plan = (s: GameState): Action => (s.status === 'stall' ? reader.shop(s, () => 0) : s.mode === 'watch' ? { type: 'next' } : { type: 'play', kind: choose(s) });

/** Finds a seed whose night is won, with an upgrade, a bought charm and one sent away from a full box. */
function winningSeed(mode: Mode): number {
  for (let seed = 1; seed < 200; seed++) {
    let s = createGame(seed, mode);
    const events: GameEvent[] = [];
    while (s.status === 'play' || s.status === 'stall') {
      const a = plan(s);
      if (a.type === 'leave') for (const o of swaps(s, arrange(s.box, s))) s = step(s, o).state;
      const r = step(s, a);
      events.push(...r.events);
      s = r.state;
    }
    const took = events.filter((e) => e.type === 'took');
    if (s.status === 'won' && took.some((e) => e.upgraded) && took.some((e) => e.cost) && took.some((e) => e.sentAway)) return seed;
  }
  throw new Error('no winning seed');
}
const SEEDS = { hand: winningSeed('hand'), watch: winningSeed('watch') };

/** A box with every kind of position charm, on the last step. */
const slips = (list: string): GameState['box'] =>
  list.split(' ').map((text) => (text === '.' ? null : { id: text.split(':')[0]!, level: Number(text.split(':')[1] ?? 1), value: 0 }));
const middle = (mode: Mode): GameState => ({
  ...step(createGame(5, mode), { type: 'leave' }).state,
  spirit: 4, left: 9000, steps: mode === 'watch' ? 5 : 2, moves: 9, coins: 9, prevKind: 0,
  ...(mode === 'hand' ? { hand: [0, 0, 0, 3, 3, 4] as Kind[], queue: [2, 0, 1] as Kind[] } : {}),
  box: slips('tie:2 patience touch shadow . brink many gap stair'),
});

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' });
const url = `${server.resolvedUrls!.local[0]}`;
const browser = await chromium.launch();
try {
  for (const [width, height] of [[390, 844], [360, 640]] as const) {
    for (const mode of MODES) {
      const phone = await Phone.open(browser, url, width, height, `${width}-${mode}`);
      const { page } = phone;
      await phone.shot('01-start');
      await phone.tap(`.mode[data-mode="${mode}"]`);
      await page.waitForTimeout(200);
      await phone.shot('02-opening-stall');
      await phone.tap('.card', 1);
      await page.waitForTimeout(400);
      assert.equal((await phone.state()).box.filter(Boolean).length, 1, 'the first charm is taken before the first move');
      await phone.tap('[data-act="leave"]');
      await page.waitForTimeout(700);
      await phone.shot('03-first-move');
      assert.equal(await page.evaluate('document.scrollingElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth'), true, 'nothing scrolls');
      for (const el of await page.locator(mode === 'hand' ? '.string' : '.go').all()) {
        const box = await el.boundingBox();
        assert(box.width >= 44 && box.height >= 38 && box.y + box.height <= height, `big enough and on screen: ${JSON.stringify(box)}`);
      }

      // The middle of a night: what a chosen luck would do, why slips stay quiet, and the cells a charm looks at.
      let s = middle(mode);
      await phone.load(s);
      await page.waitForTimeout(150);
      await phone.shot('04-ready');
      if (mode === 'hand') {
        await phone.tap('.string[data-kind="0"]');
        await page.waitForTimeout(200);
        await phone.shot('05-chosen');
        const tags = (await page.locator('.slip .tag').allTextContents()).map((t: string) => t.replace('\n', ' '));
        for (const t of ['배수+12', '배수+6', '배수+4', '점수+10', '한 걸음 앞일 때', '5개 필요 지금 3', '가리킨 곳 발동 안 함']) assert(tags.includes(t), `${t} in ${tags}`);
        assert.deepEqual(await phone.state(), s, 'looking changes nothing');
      }
      await phone.tapCell(2);
      await page.waitForTimeout(150);
      await phone.shot('06-picked');
      assert.equal(await page.locator('.ring.on').count(), 2, 'the cells it looks at light up');
      const from = await phone.cell(2);
      await phone.touch('touchStart', from);
      await phone.slide([from, await phone.cell(4)], 8);
      await page.waitForTimeout(180);
      await phone.shot('07-arranging');
      assert.equal(await page.locator('.ring.on').count(), 4);
      await phone.touch('touchEnd');
      s = step(s, { type: 'swap', from: 2, to: 4 }).state;
      assert.deepEqual(await phone.state(), s);
      await page.waitForTimeout(150);

      // One move or one fight, and its breakdown.
      if (mode === 'hand') s = await phone.play(s, { type: 'play', kind: 0 });
      else {
        s = { ...s, left: 1e6 };
        await phone.load(s);
        await phone.tap('.go');
        await page.waitForFunction('window.__soto.state.steps === 3', undefined, { timeout: 20000 });
        await page.waitForTimeout(900);
        await phone.shot('08-mid-fight');
        assert.equal(await page.evaluate('window.__soto.busy'), true);
        await phone.tapCell(0);
        await phone.idle();
        await page.waitForTimeout(100);
        s = await phone.state();
        assert.equal(s.status, 'lost');
        await page.evaluate("document.querySelector('.overlay').hidden = true");
      }
      await page.waitForTimeout(400);
      await phone.tap('.box.result');
      if (mode === 'watch') await phone.tap('.pager .icon', 0);
      await phone.shot('09-breakdown');
      await phone.tap('.overlay .btn.main');
      if (mode === 'hand') {
        await phone.tapCell(0);
        await phone.tapCell(0);
        assert.match(await page.locator('.overlay').textContent(), /연애 구슬 1개당/);
        await phone.shot('10-slip-info');
        await phone.tap('.overlay .btn.main');
      }

      // A whole night by touch, winning. Only the time the page takes is counted.
      s = createGame(SEEDS[mode], mode);
      await phone.load(s);
      let replaced = 0;
      let busy = 0;
      const seen = new Set<string>();
      const once = async (name: string, when: boolean): Promise<void> => {
        if (!when || seen.has(name)) return;
        seen.add(name);
        await page.waitForTimeout(1200);
        await phone.shot(name);
      };
      while (s.status === 'play' || s.status === 'stall') {
        const a = plan(s);
        if (s.stall) {
          await phone.fits();
          const owned = (id: string | null): boolean => s.box.some((c) => c?.id === id);
          await once('11-stall-early', s.spirit === 1);
          await once('11-stall-upgrade', s.spirit > 2 && s.stall.offer.some(owned));
        }
        if (a.type === 'take' && a.slot !== undefined && !replaced++) {
          await phone.tap('.cards > *', a.index);
          await phone.tapCell(a.slot);
          await page.waitForTimeout(100);
          await phone.shot('12-replace');
          await phone.tap('.panel .btn');
        }
        if (a.type === 'leave') for (const o of swaps(s, arrange(s.box, s))) s = await phone.play(s, o);
        await once('13-late', s.status === 'play' && s.spirit === 7);
        const began = Date.now();
        s = a.type === 'next' ? await phone.watch(s, width === 360) : await phone.play(s, a, width === 360);
        if (a.type === 'next' || a.type === 'play') busy += Date.now() - began;
      }
      assert.equal(s.status, 'won');
      assert(replaced > 0);
      await page.waitForTimeout(700);
      await phone.shot('14-won');
      assert.equal(await page.evaluate("(() => { const r = document.querySelector('.sheet').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()"), true, 'the end sheet fits');
      ok(`${width}×${height} ${mode}: won a night by touch in ${s.moves} moves, best move ${s.best!.total}, ${replaced} charm(s) sent away, ${(busy / 1000).toFixed(0)} s of moves${width === 360 ? ' (skipping)' : ''}`);
      await phone.tap('.overlay .btn.main');
      assert.deepEqual([(await phone.state()).status, (await phone.state()).mode], ['stall', mode]);

      // Losing: no charms.
      s = createGame(3, mode);
      await phone.load(s);
      while (s.status === 'play' || s.status === 'stall') {
        if (s.status === 'stall') s = await phone.play(s, { type: 'leave' });
        else s = mode === 'watch' ? await phone.watch(s, true) : await phone.play(s, { type: 'play', kind: s.hand[0]! }, true);
      }
      assert.equal(s.status, 'lost');
      await page.waitForTimeout(200);
      await phone.shot('15-lost');
      await phone.tap('.overlay .btn:not(.main)');
      assert.deepEqual(await phone.state(), createGame(3, mode), 'the same night starts over');

      // Help, mute, and the way over to the other mode.
      await phone.tap('.icon', 0);
      await phone.tap('.icon', 1);
      await phone.shot('16-help');
      await phone.tap('.overlay .switch');
      assert.notEqual((await phone.state()).mode, mode);
      ok(`${width}×${height} ${mode}: loses, retries, explains charms, changes over`);
      await phone.context.close();
    }
  }

  assert.deepEqual([...MISFITS], [], 'stall cards fit');

  // The long sequence, frame by frame.
  const phone = await Phone.open(browser, url, 390, 844, 'late');
  const late: GameState = {
    ...middle('hand'), spirit: 7, left: 50000, steps: 1, moves: 20, hand: [0, 0, 0, 0, 3, 4],
    box: slips('tie:2 touch:2 patience:2 devoted shadow . line brink:2 stair'),
  };
  await phone.load(late);
  const expected = scorePlay(late, 0)!;
  await phone.tap('.string[data-kind="0"]');
  await phone.page.waitForTimeout(150);
  await phone.shot('00-chosen');
  const frames: { data: string; at: number }[] = [];
  phone.cdp.on('Page.screencastFrame', (f: any) => {
    frames.push({ data: f.data, at: f.metadata.timestamp * 1000 });
    void phone.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId });
  });
  await phone.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 390, maxHeight: 844 });
  await phone.tap('.string[data-kind="0"]');
  const start = Date.now();
  await phone.idle();
  const took = Date.now() - start;
  await phone.cdp.send('Page.stopScreencast');
  // The next stall still knows the move, and shows what each charm would have made of it.
  await phone.page.waitForTimeout(600);
  await phone.shot('01-stall');
  if ((await phone.state()).status === 'stall') await phone.tap('.recall');
  else await phone.page.evaluate("document.querySelector('.overlay').hidden = true").then(() => phone.tap('.box.result'));
  assert.equal(await phone.page.locator('.steps-list li').count(), 1 + expected.fires.length);
  await phone.shot('02-breakdown');
  // Contact sheets: 12 frames each, about 90 ms apart.
  const kept: typeof frames = [];
  for (const f of frames) if (!kept.length || f.at - kept.at(-1)!.at >= 90) kept.push(f);
  const sheet = await browser.newPage({ viewport: { width: 1200, height: 1340 } });
  for (let i = 0; i < kept.length; i += 12) {
    await sheet.setContent(
      `<body style="margin:0;background:#000;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(6,200px)">${kept
        .slice(i, i + 12)
        .map((f) => `<div>${Math.round(f.at - kept[0]!.at)} ms<img width="198" src="data:image/jpeg;base64,${f.data}"></div>`)
        .join('')}</body>`,
    );
    await sheet.screenshot({ path: join(SHOTS, `late-sheet-${1 + i / 12}.png`), clip: { x: 0, y: 0, width: 1200, height: 900 } });
  }
  ok(`a ${expected.total}-point move with ${expected.fires.length} firings takes ${took} ms (${frames.length} frames)`);
  await phone.context.close();

  // Mouse on a wide window, and the single file straight from disk.
  const wide = await browser.newPage({ viewport: { width: 1280, height: 960 } });
  await wide.goto(url);
  await wide.locator('.mode').first().click();
  await wide.locator('.card').first().click();
  await wide.waitForTimeout(500);
  await wide.locator('[data-act="leave"]').click();
  await wide.waitForTimeout(500);
  await wide.screenshot({ path: join(SHOTS, 'wide.png') });
  for (const mode of MODES) {
    const file = await Phone.open(browser, pathToFileURL(resolve('dist/artifact/index.html')).href, 390, 844, 'file');
    await file.tap(`.mode[data-mode="${mode}"]`);
    await file.tap('.card', 0);
    await file.page.waitForTimeout(100);
    await file.tap('[data-act="leave"]');
    const s = await file.state();
    if (mode === 'hand') await file.play(s, { type: 'play', kind: choose(s) });
    else await file.watch(s, true);
  }
  ok('the single file plays both modes from disk');

  assert.deepEqual(problems, []);
  console.log(`smoke passed · screenshots in ${SHOTS}`);
} finally {
  await browser.close();
  await server.close();
}
