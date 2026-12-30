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
import { createGame, step, type Action, type GameEvent, type GameState } from '../src/core';
import { careful, decide, lanesOf } from './bot';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });

const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);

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
  wait = (ms: number) => this.page.waitForTimeout(ms);
  touch = (type: string, p?: Point) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });

  async tap(selector: string, nth = 0): Promise<void> {
    const box = await this.page.locator(selector).nth(nth).boundingBox();
    assert(box, `${selector} is on screen`);
    await this.touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await this.touch('touchEnd');
    await this.wait(30);
  }

  /** Performs an action by touch and checks the page against the engine. */
  async play(s: GameState, a: Action, skip = false): Promise<GameState> {
    const want = step(s, a);
    assert.equal(want.error, undefined);
    const target = a.type === 'send' ? `[data-lane="${a.lane}"]` : `.card[data-id="${s.offer[a.index]}"]`;
    await this.tap(target);
    assert.deepEqual(await this.state(), s, 'looking changes nothing');
    if (a.type === 'send') {
      // Every piece that will fall or crack is marked beforehand, and no other.
      const cells = new Set(want.events.flatMap((e: GameEvent) => (e.type === 'hit' ? e.hits.map((x) => x.cell) : [])));
      assert.equal(await this.page.locator('.piece.own, .piece.chained').count(), cells.size, 'the preview is exact');
    }
    await this.tap(target);
    while (skip && (await this.page.evaluate('window.__soto.busy'))) await this.tap('.scene');
    await this.idle();
    assert.deepEqual(await this.state(), want.state, `the page agrees after ${JSON.stringify(a)}`);
    return want.state;
  }
  /** No text runs out of its box, and nothing out of the window. */
  async fits(): Promise<void> {
    const bad: string[] = await this.page.evaluate(`(() => {
      const out = [];
      for (const el of document.querySelectorAll('.card, .slip, .head, .note, .sheet')) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) out.push('off screen: ' + el.className + ' ' + el.textContent);
        for (const c of el.querySelectorAll('b, small, .text, .foot, .pic, .line'))
          if (c.scrollWidth > c.clientWidth + 1 && c.clientWidth) out.push('wide: ' + el.className + ' ' + c.textContent);
        const text = el.querySelector('.text');
        if (text && text.scrollHeight > text.clientHeight + 1) out.push('tall: ' + text.textContent);
      }
      if (document.scrollingElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth) out.push('the page scrolls');
      return out;
    })()`);
    for (const line of bad) misfits.add(`${this.tag}: ${line}`);
  }
}
const misfits = new Set<string>();
const plan = (s: GameState): Action => decide(s, careful, 3);

/** A night the careful player wins, and the move in any won night that sets most in motion. */
function search(): { seed: number; state: GameState; action: Action } {
  let seed = 0;
  let most = { score: 0, state: createGame(1), action: { type: 'send', lane: 0 } as Action };
  for (let i = 1; i < 60; i++) {
    let s = createGame(i, false);
    let best = most;
    while (s.status === 'play' || s.status === 'offer') {
      for (const lane of s.status === 'play' ? lanesOf(s) : []) {
        const { events, state } = step(s, { type: 'send', lane });
        const kinds = new Set(events.flatMap((e) => ('by' in e && e.by && e.type === 'hit' ? [e.by] : [])));
        const fell = events.reduce((n, e) => n + (e.type === 'hit' ? e.hits.length : 0), 0);
        const waves = events.filter((e) => e.type === 'hit').length;
        const score = kinds.size * 20 + fell + (waves < 11 ? waves : -100) + (state.spirit === s.spirit ? 0 : 5);
        if (score > best.score) best = { score, state: s, action: { type: 'send', lane } };
      }
      s = step(s, plan(s)).state;
    }
    if (s.status !== 'won') continue;
    seed ||= i;
    if (best.score > most.score) most = best;
  }
  assert(seed, 'a night can be won');
  return { seed, ...most };
}
const found = search();

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const url = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch();
try {
  for (const [width, height] of [[390, 844], [360, 640]] as const) {
    const phone = await Phone.open(browser, url, width, height, String(width));
    const { page } = phone;
    const quick = width === 360;

    // The guided first spirit, as someone sees it who opens the page for the first time.
    let s = await phone.state();
    assert.equal(s.spirit, 0);
    await phone.wait(200);
    await phone.shot('01-guide');
    await phone.fits();
    assert.equal(await page.locator('.finger').count(), 1);
    await phone.tap('.head');
    await phone.wait(150);
    await phone.shot('02-guide-chosen');
    await phone.tap('.scene');
    assert.equal(await page.locator('.head.chosen').count(), 0, 'a tap elsewhere looks away');
    s = await phone.play(s, { type: 'send', lane: 0 });
    await phone.wait(100);
    await phone.shot('03-guide-walked');
    while (s.spirit === 0) s = await phone.play(s, plan(s));
    await phone.wait(500);
    assert.equal(s.status, 'offer');
    await phone.shot('04-first-offer');
    await phone.fits();
    ok(`${width}×${height}: the first spirit falls`);

    // A whole night by touch.
    s = createGame(found.seed, false);
    await phone.load(s);
    let time = 0;
    const seen = new Set<string>();
    while (s.status === 'play' || s.status === 'offer') {
      const key = `${s.status}${s.spirit}`;
      if (!seen.has(key)) {
        seen.add(key);
        await phone.wait(450);
        await phone.shot(`05-${s.spirit}-${s.status}`);
        await phone.fits();
        const gap = await page.evaluate("document.querySelector('.marks i:last-child').getBoundingClientRect().top - document.querySelector('.body').getBoundingClientRect().bottom");
        assert(Math.abs(gap) < width / 8, `the steps begin at the feet of the spirit (${gap})`);
        if (s.status === 'offer') {
          await phone.tap('.card', 1);
          await phone.wait(100);
          await phone.shot(`05-${s.spirit}-offer-chosen`);
          await phone.fits();
          await phone.tap('.moon');
          await page.evaluate('window.__soto.load(window.__soto.state)');
        }
      }
      const began = Date.now();
      s = await phone.play(s, plan(s), quick);
      time += Date.now() - began;
    }
    assert.equal(s.status, 'won');
    await phone.wait(900);
    await phone.shot('06-won');
    await phone.fits();
    ok(`${width}×${height}: won a night in ${s.moves} moves, ${(time / 1000).toFixed(0)} s of taps and motion${quick ? ' (skipping)' : ''}; steps left ${s.spare.join(' ')}; best move ${s.best} pieces`);
    await phone.tap('.overlay .btn.main');
    assert.equal((await phone.state()).status, 'offer');

    // Losing: the first charm offered, and the first lane that has something.
    s = createGame(3, false);
    await phone.load(s);
    while (s.status === 'play' || s.status === 'offer') s = await phone.play(s, s.status === 'offer' ? { type: 'take', index: 0 } : { type: 'send', lane: lanesOf(s)[0]! }, true);
    assert.equal(s.status, 'lost');
    await phone.wait(200);
    await phone.shot('07-lost');
    await phone.fits();
    await phone.tap('.overlay .btn:not(.main)');
    assert.deepEqual(await phone.state(), createGame(3, false), 'the same night starts over');

    // A luck with nothing to take says so; a charm on the shelf tells its rule; help and sound.
    s = createGame(1);
    await phone.load(s);
    await phone.tap('[data-lane="1"]');
    assert.match(await page.locator('.note').textContent(), /헛걸음/);
    await phone.shot('08-wasted');
    await phone.load(found.state);
    await phone.tap('.slip');
    assert.match(await page.locator('.note').textContent(), /요$/);
    await phone.tap('.icon', 0);
    await phone.tap('.icon', 1);
    await phone.shot('09-help');
    await phone.fits();
    await phone.tap('.overlay .btn');
    ok(`${width}×${height}: loses, retries, explains`);
    await phone.context.close();
  }

  // The move that sets most in motion, frame by frame.
  const phone = await Phone.open(browser, url, 390, 844, 'cascade');
  await phone.load(found.state);
  await phone.shot('00-before');
  const lane = `[data-lane="${(found.action as { lane: number }).lane}"]`;
  await phone.tap(lane);
  await phone.wait(150);
  await phone.shot('01-preview');
  const frames: { data: string; at: number }[] = [];
  phone.cdp.on('Page.screencastFrame', (f: any) => {
    frames.push({ data: f.data, at: f.metadata.timestamp * 1000 });
    void phone.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId });
  });
  await phone.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 390, maxHeight: 844 });
  const start = Date.now();
  await phone.tap(lane);
  await phone.idle();
  const took = Date.now() - start;
  await phone.cdp.send('Page.stopScreencast');
  // Contact sheets: 12 frames each, about 110 ms apart.
  const kept: typeof frames = [];
  for (const f of frames) if (!kept.length || f.at - kept.at(-1)!.at >= 110) kept.push(f);
  const sheet = await browser.newPage({ viewport: { width: 1560, height: 1180 } });
  for (let i = 0; i < kept.length; i += 12) {
    await sheet.setContent(
      `<body style="margin:0;background:#000;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(6,260px)">${kept
        .slice(i, i + 12)
        .map((f) => `<div>${Math.round(f.at - kept[0]!.at)} ms<img width="256" src="data:image/jpeg;base64,${f.data}"></div>`)
        .join('')}</body>`,
    );
    await sheet.screenshot({ path: join(SHOTS, `cascade-sheet-${1 + i / 12}.png`) });
  }
  const { events } = step(found.state, found.action);
  ok(`a move of ${events.reduce((n, e) => n + (e.type === 'hit' ? e.hits.filter((x) => x.fell).length : 0), 0)} pieces through ${[...new Set(events.flatMap((e) => ('by' in e && e.by && e.type !== 'gathered' ? [e.by] : [])))].join(', ')} takes ${took} ms (${frames.length} frames)`);
  await phone.context.close();

  // Mouse on a wide window, and the single file straight from disk.
  const wide = await browser.newPage({ viewport: { width: 1280, height: 960 } });
  await wide.goto(url);
  await wide.locator('.head').first().click();
  await wide.waitForTimeout(200);
  await wide.screenshot({ path: join(SHOTS, 'wide.png') });
  const file = await Phone.open(browser, pathToFileURL(resolve('dist/artifact/index.html')).href, 390, 844, 'file');
  let s = await file.state();
  while (s.spirit < 2) s = await file.play(s, plan(s), true);
  ok('the single file plays from disk');

  assert.deepEqual([...misfits], [], 'everything fits');
  assert.deepEqual(problems, []);
  console.log(`smoke passed · screenshots in ${SHOTS}`);
} finally {
  await browser.close();
  await server.close();
}
