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
import { CHARM_BY_ID } from '../src/content';
import { COLS, createGame, longestPaths, scoreMove, step, type Action, type GameEvent, type GameState, type Kind } from '../src/core';
import { STRATEGIES, arrange, bestMove } from './bot';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });

const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);
const reader = STRATEGIES.reader;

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
  state = (): Promise<GameState> => this.page.evaluate('window.__chain.state');
  load = (s: GameState) => this.page.evaluate((x: GameState) => (window as any).__chain.load(x), s);
  idle = () => this.page.waitForFunction('!window.__chain.busy');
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
  async cells(path: number[]): Promise<Point[]> {
    const box = await this.page.locator('.board').boundingBox();
    const s = box.width / COLS;
    return path.map((c) => ({ x: box.x + ((c % COLS) + 0.5) * s, y: box.y + (Math.floor(c / COLS) + 0.5) * s }));
  }
  /** Draws a path; `hold` keeps the finger down. */
  async draw(path: number[], hold = false): Promise<void> {
    const points = await this.cells(path);
    await this.touch('touchStart', points[0]);
    await this.slide(points, 2);
    if (!hold) await this.touch('touchEnd');
  }
  /** Waits until exactly these orbs are on the path. The browser hands out touch moves once per frame. */
  async linked(path: number[]): Promise<void> {
    const want = [...path].sort((a, b) => a - b).join();
    const on = () => [...document.querySelectorAll('.orb')].flatMap((o, i) => (o.classList.contains('on') ? [i] : [])).join();
    for (let i = 0; i < 20 && (await this.page.evaluate(on)) !== want; i++) await this.page.waitForTimeout(25);
    assert.equal(await this.page.evaluate(on), want, `the finger links ${path.join()}`);
  }
  async result(): Promise<number> {
    return Number((await this.page.locator('.result b').textContent()).replaceAll(',', ''));
  }

  /** Performs an action by touch and checks the page against the engine. */
  async play(s: GameState, a: Action, skip = false): Promise<GameState> {
    const want = step(s, a);
    assert.equal(want.error, undefined);
    if (a.type === 'move') {
      await this.draw(a.path, true);
      await this.linked(a.path);
      assert.equal(await this.result(), scoreMove(s, a.path)!.total, 'the preview is exact');
      await this.touch('touchEnd');
      if (skip) await this.tap('.stage');
    } else if (a.type === 'take') {
      await this.tap('.cards > *', a.index);
      if (a.replace !== undefined) {
        await this.page.waitForSelector('.choosing');
        await this.touch('touchStart', await this.slip(s, a.replace));
        await this.touch('touchEnd');
        await this.tap('.panel .btn.main');
      }
      await this.page.waitForTimeout(60);
    } else if (a.type === 'order') {
      const from = await this.slip(s, a.from);
      await this.touch('touchStart', from);
      await this.slide([from, await this.slip(s, a.to)], 5);
      await this.touch('touchEnd');
      await this.page.waitForTimeout(200);
    } else await this.tap(`[data-act="${a.type}"]`);
    await this.idle();
    assert.deepEqual(await this.state(), want.state, `the page agrees after ${JSON.stringify(a)}`);
    return want.state;
  }
  slip(s: GameState, slot: number): Promise<Point> {
    return this.centre(`.slip[aria-label^="${CHARM_BY_ID[s.charms[slot]!.id]!.name}."]`);
  }
}

function plan(s: GameState): Action {
  return s.status === 'stall' ? reader.shop(s, () => 0) : { type: 'move', path: bestMove(s) };
}
function ordering(s: GameState): Action[] {
  const want = arrange(s.charms, s).map((c) => c.id);
  const actions: Action[] = [];
  for (let to = 0; to < want.length; to++) {
    const from = s.charms.findIndex((c) => c.id === want[to]);
    if (from === to) continue;
    actions.push({ type: 'order', from, to });
    s = step(s, actions.at(-1)!).state;
  }
  return actions;
}
/** Finds a seed whose night is won, with an upgrade, a bought charm and one sent away from a full row. */
function winningSeed(): number {
  for (let seed = 1; seed < 400; seed++) {
    let s = createGame(seed);
    const events: GameEvent[] = [];
    while (s.status === 'play' || s.status === 'stall') {
      const a = plan(s);
      if (a.type === 'leave') for (const o of ordering(s)) s = step(s, o).state;
      const r = step(s, a);
      events.push(...r.events);
      s = r.state;
    }
    const took = events.filter((e) => e.type === 'took');
    if (s.status === 'won' && took.some((e) => e.upgraded) && took.some((e) => e.cost) && took.some((e) => e.sentAway)) return seed;
  }
  throw new Error('no winning seed');
}
const SEED = winningSeed();

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' });
const url = `${server.resolvedUrls!.local[0]}`;
const browser = await chromium.launch();
try {
  for (const [width, height] of [[390, 844], [360, 640]] as const) {
    const phone = await Phone.open(browser, url, width, height, `${width}`);
    await phone.shot('01-start');
    await phone.tap('.overlay .btn.main');
    await phone.page.waitForTimeout(200);
    await phone.shot('02-opening-stall');
    await phone.tap('.card', 1);
    await phone.page.waitForTimeout(400);
    assert.equal((await phone.state()).charms.length, 1, 'the first charm is taken before the first move');
    await phone.tap('[data-act="leave"]');
    await phone.page.waitForTimeout(700);
    await phone.shot('02-first-move');
    assert.equal(await phone.page.evaluate('document.scrollingElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth'), true, 'nothing scrolls');
    const orb = await phone.page.locator('.orb').first().boundingBox();
    assert(orb.width >= 44, `orbs are big enough: ${orb.width}`);

    // Undo by going back over the previous orb, and cancel by letting go of a short path.
    let s = await phone.state();
    const long = longestPaths(s.board).sort((a, b) => b.length - a.length)[0]!;
    const points = await phone.cells(long);
    await phone.draw(long.slice(0, 4), true);
    if (long.length >= 4) {
      await phone.page.waitForTimeout(50);
      assert.equal(await phone.page.locator('.orb.on').count(), 4);
      await phone.slide([points[3]!, points[2]!, points[1]!]);
    }
    await phone.page.waitForTimeout(50);
    assert.equal(await phone.page.locator('.orb.on').count(), 2, 'dragging back undoes');
    await phone.touch('touchEnd');
    assert.deepEqual(await phone.state(), s, 'a short path does nothing');

    // A plain move without charms is quick.
    await phone.load({ ...s, charms: [], left: 1000 });
    const began = Date.now();
    await phone.draw(long.slice(0, 3));
    const released = Date.now();
    await phone.idle();
    ok(`${width}×${height}: a plain move takes ${Date.now() - released} ms (drawn in ${released - began} ms)`);

    // A whole night by touch, winning.
    s = createGame(SEED);
    await phone.load(s);
    let replaced = 0;
    const seen = new Set<string>();
    const once = async (name: string, when: boolean): Promise<void> => {
      if (!when || seen.has(name)) return;
      seen.add(name);
      await phone.page.waitForTimeout(500);
      await phone.shot(name);
    };
    while (s.status === 'play' || s.status === 'stall') {
      const a = plan(s);
      if (s.stall) {
        const owned = (id: string | null): boolean => s.charms.some((c) => c.id === id);
        await once('03-stall-early', s.spirit === 1);
        await once('03-stall-duplicate', s.spirit > 2 && s.stall.offer.some(owned));
        await once('03-stall-buying', s.spirit > 3 && !s.stall.free);
      }
      if (a.type === 'take' && a.replace !== undefined && !replaced++) {
        await phone.tap('.cards > *', a.index);
        await phone.touch('touchStart', await phone.slip(s, a.replace));
        await phone.touch('touchEnd');
        await phone.page.waitForTimeout(100);
        await phone.shot('04-replace');
        await phone.tap('.panel .btn');
      }
      if (a.type === 'move' && s.spirit === 7) {
        await phone.draw(a.path, true);
        await phone.linked(a.path);
        await phone.shot('05-drag-late');
        await phone.touch('touchEnd');
        await phone.idle();
        s = step(s, a).state;
        continue;
      }
      if (a.type === 'leave') for (const o of ordering(s)) s = await phone.play(s, o);
      s = await phone.play(s, a, s.moves % 3 === 1);
    }
    assert.equal(s.status, 'won');
    assert(replaced > 0);
    await phone.page.waitForTimeout(700);
    await phone.shot('06-won');
    ok(`${width}×${height}: won a night by touch in ${s.moves} moves, best move ${s.best!.total}, ${replaced} charm(s) sent away`);
    await phone.tap('.overlay .btn.main');
    assert.equal((await phone.state()).status, 'stall');

    // Losing: no charms.
    s = createGame(3);
    await phone.load(s);
    while (s.status === 'play' || s.status === 'stall') {
      if (s.steps === 1 && s.status === 'play') await phone.shot('07-last-step');
      s = await phone.play(s, s.status === 'stall' ? { type: 'leave' } : { type: 'move', path: bestMove(s).slice(0, 3) });
    }
    assert.equal(s.status, 'lost');
    await phone.page.waitForTimeout(200);
    await phone.shot('08-lost');
    await phone.tap('.overlay .btn:not(.main)');
    assert.deepEqual(await phone.state(), createGame(3), 'the same night starts over');

    // While the finger is down every slip says what it will do or why not.
    const five = [13, 14, 21, 22, 27];
    const night = step(createGame(5), { type: 'leave' }).state;
    const learn: GameState = {
      ...night, spirit: 4, left: 3000, steps: 3, coins: 9, moves: 9, prevKind: 4,
      board: night.board.map((k, i) => (five.includes(i) ? 0 : k === 0 ? 4 : k)) as Kind[],
      charms: ['tie', 'long', 'granary', 'patience', 'brink'].map((id) => ({ id, level: 1, value: 0 })),
    };
    await phone.load(learn);
    await phone.shot('09-row');
    await phone.draw(five, true);
    await phone.linked(five);
    await phone.page.waitForTimeout(150);
    await phone.shot('09-drag-reasons');
    const tags = await phone.page.locator('.slip .tag').allTextContents();
    assert.deepEqual(tags.map((t: string) => t.replace('\n', ' ')), ['배수+10', '6개 필요 지금 5', '엽전 20개 지금 9', '배수+6', '한 걸음 앞일 때']);
    await phone.touch('touchEnd');
    await phone.idle();

    // The result opens the breakdown of the last move.
    await phone.page.waitForTimeout(400);
    await phone.tap('.box.result');
    assert.equal(await phone.page.locator('.steps-list li').count(), 3, 'one line for the orbs and one for each firing');
    await phone.shot('10-breakdown');
    await phone.tap('.overlay .btn.main');

    // Tapping a slip explains it, and moves it; help and mute.
    await phone.tap('.slip', 0);
    assert.match(await phone.page.locator('.overlay').textContent(), /인연부/);
    await phone.shot('11-slip-info');
    await phone.tap('.info .buttons .btn', 1);
    assert.equal((await phone.state()).charms[1]!.id, 'tie');
    await phone.tap('.overlay > .sheet > .btn.main');
    await phone.tap('.icon', 0);
    await phone.tap('.icon', 1);
    await phone.shot('12-help');
    await phone.tap('.overlay .btn.main');
    ok(`${width}×${height}: loses, retries, explains charms`);
    await phone.context.close();
  }

  // The long sequence, frame by frame.
  const phone = await Phone.open(browser, url, 390, 844, 'late');
  const path = [13, 14, 21, 22, 27];
  const board = createGame(11).board.map((k, i) => (path.includes(i) ? 0 : k === 0 ? 4 : k)) as Kind[];
  const late: GameState = {
    ...step(createGame(11), { type: 'leave' }).state, board, spirit: 7, left: 38000, steps: 1, coins: 9, prevKind: 0, moves: 20,
    charms: [['tie', 2], ['devoted', 1], ['patience', 2], ['echo', 1], ['brink', 2]].map(([id, level]) => ({ id: String(id), level: Number(level), value: 0 })),
  };
  await phone.load(late);
  const total = scoreMove(late, path)!.total;
  await phone.draw(path, true);
  await phone.shot('00-drag');
  const frames: { data: string; at: number }[] = [];
  phone.cdp.on('Page.screencastFrame', (f: any) => {
    frames.push({ data: f.data, at: f.metadata.timestamp * 1000 });
    void phone.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId });
  });
  await phone.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 390, maxHeight: 844 });
  await phone.touch('touchEnd');
  const start = Date.now();
  await phone.idle();
  const took = Date.now() - start;
  await phone.cdp.send('Page.stopScreencast');
  // The next stall still knows the move, and shows what each charm would have made of it.
  await phone.page.waitForTimeout(600);
  await phone.shot('01-stall');
  await phone.tap('.recall');
  assert.equal(await phone.page.locator('.steps-list li').count(), 1 + scoreMove(late, path)!.fires.length);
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
  ok(`a ${total}-point move with ${scoreMove(late, path)!.fires.length} firings takes ${took} ms (${frames.length} frames)`);
  await phone.context.close();

  // Mouse on a wide window, and the single file straight from disk.
  const wide = await browser.newPage({ viewport: { width: 1280, height: 960 } });
  await wide.goto(url);
  await wide.locator('.overlay .btn.main').click();
  await wide.locator('.card').first().click();
  await wide.waitForTimeout(500);
  await wide.screenshot({ path: join(SHOTS, 'wide.png') });
  const file = await Phone.open(browser, pathToFileURL(resolve('dist/artifact/index.html')).href, 390, 844, 'file');
  await file.tap('.overlay .btn.main');
  await file.tap('.card', 0);
  await file.page.waitForTimeout(100);
  await file.tap('[data-act="leave"]');
  const s = await file.state();
  await file.play(s, { type: 'move', path: bestMove(s) });
  ok('the single file plays from disk');

  assert.deepEqual(problems, []);
  console.log(`smoke passed · screenshots in ${SHOTS}`);
} finally {
  await browser.close();
  await server.close();
}
