/**
 * Plays the built page in a real browser with touch: `npm run smoke`. After every tap the page is compared with the engine.
 * Screenshots go to SMOKE_SHOTS (default: a new folder under the system temp directory).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LEVELS, pairName } from '../src/content';
import { createGame, step, type GameEvent, type GameState } from '../src/core';
import { bold, duo, movesOf, pairsOf, solve } from './bot';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const PAGE = pathToFileURL(resolve('dist/artifact/index.html')).href;
const KEY = 'aekmagi-fire-2';
const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);
const game = (id: number, options = {}) => createGame(LEVELS[id - 1]!, options);

/** The quickest way to lose a level, if there is one. */
function jam(s: GameState): number[] | null {
  if (s.status === 'lost') return s.taps;
  for (const m of movesOf(s).sort((a, b) => b.state.slots.filter(Boolean).length - a.state.slots.filter(Boolean).length)) {
    const found = jam(m.state);
    if (found) return found;
  }
  return null;
}

interface Frame { at: number; data: string }

class Phone {
  private constructor(readonly page: any, readonly cdp: any, readonly tag: string) {}
  static async open(browser: any, width: number, height: number, inject = ''): Promise<Phone> {
    const tag = `${width}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`${tag}: ${m.text()}`));
    page.on('pageerror', (e: Error) => problems.push(`${tag}: ${e.message}`));
    page.on('request', (r: any) => r.url() !== PAGE && !r.url().startsWith('data:') && problems.push(`${tag}: request ${r.url()}`));
    if (inject) await page.addInitScript(inject);
    await page.goto(PAGE);
    return new Phone(page, await context.newCDPSession(page), tag);
  }
  shot = (name: string) => this.page.screenshot({ path: join(SHOTS, `${this.tag}-${name}.png`) });
  state = (): Promise<GameState> => this.page.evaluate('window.__soto.state');
  idle = () => this.page.waitForFunction('!window.__soto.busy');
  wait = (ms: number) => this.page.waitForTimeout(ms);
  async tap(selector: string): Promise<void> {
    const box = await this.page.locator(selector).first().boundingBox();
    assert(box, `${selector} is on screen`);
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async start(id: number, more = {}): Promise<void> {
    const save = { level: id, taps: [], cleared: Array.from({ length: id - 1 }, (_, i) => i + 1), ...more };
    await this.page.evaluate(([k, s]: string[]) => localStorage.setItem(k!, s!), [KEY, JSON.stringify(save)]);
    await this.page.reload();
    await this.wait(700);
  }
  /** Taps lanes in order; the page must agree with the engine straight after each tap, whatever is still playing. */
  async play(s: GameState, lanes: number[], pause = 60): Promise<{ state: GameState; events: GameEvent[] }> {
    let events: GameEvent[] = [];
    for (const lane of lanes) {
      ({ state: s, events } = step(s, { type: 'tap', lane }));
      await this.tap(`[data-lane="${lane}"]`);
      assert.deepEqual(await this.state(), s, `level ${s.def.id}: the page agrees after tapping lane ${lane}`);
      await this.wait(pause);
    }
    return { state: s, events };
  }
  /** What is left on screen once everything has played is what the engine says. */
  async settled(s: GameState): Promise<void> {
    await this.idle();
    await this.wait(550);
    const cells: number[] = await this.page.evaluate('[...document.querySelectorAll(".tag")].map((t) => Number(t.dataset.cell)).sort((a, b) => a - b)');
    assert.deepEqual(cells, s.tags.flatMap((t, c) => (t === null ? [] : [c])), 'the tags on screen');
    const deep: number = await this.page.locator('.tag.deep').count();
    const inner = (c: number) => c >= s.cols && c < s.tags.length - s.cols && c % s.cols > 0 && c % s.cols < s.cols - 1;
    const covered = s.tags.filter((t, c) => t !== null && inner(c) && [c - 1, c + 1, c - s.cols, c + s.cols].every((n) => s.tags[n] !== null)).length;
    assert.equal(deep, covered, 'covered tags are dim, the others are not');
    const stuck: string[] = await this.page.evaluate('[...document.querySelectorAll(".stuck.waiting b")].map((b) => b.textContent)');
    assert.deepEqual(stuck.map(Number).sort(), s.slots.filter((t) => t !== null).map((t) => t.left).sort(), 'the waiting talismans on screen');
  }
  async fits(where: string): Promise<void> {
    const bad: string[] = await this.page.evaluate(`[...document.querySelectorAll('.tag, .head, .next, .stuck, .go, .box, .pick, .icon, .mode, .panel h2, .panel p')].filter((el) => el.offsetParent).flatMap((el) => {
      const r = el.getBoundingClientRect();
      return r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 6 && el.clientWidth ? [el.className + ' ' + el.textContent] : [];
    })`);
    assert.deepEqual(bad, [], `${this.tag} ${where}: everything is on screen`);
    const [board, gate] = await this.page.evaluate('[document.querySelector(".tags").getBoundingClientRect().bottom, document.querySelector(".gate").getBoundingClientRect().top]');
    assert(board <= gate, `${this.tag} ${where}: the house stands clear of the gate`);
  }
  /** Every painted frame, with its time in milliseconds, while `act` runs. */
  async film(act: () => Promise<void>): Promise<Frame[]> {
    const frames: Frame[] = [];
    const take = (f: any): void => {
      frames.push({ at: f.metadata.timestamp * 1000, data: f.data });
      this.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    };
    this.cdp.on('Page.screencastFrame', take);
    await this.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
    await act();
    await this.cdp.send('Page.stopScreencast');
    this.cdp.off('Page.screencastFrame', take);
    return frames;
  }
}

async function sheet(browser: any, frames: Frame[], name: string, count = 16): Promise<void> {
  const t0 = frames[0]!.at;
  const span = frames.at(-1)!.at - t0;
  const picks = Array.from({ length: count }, (_, i) => {
    const off = (f: Frame) => Math.abs(f.at - t0 - (span * i) / (count - 1));
    return frames.reduce((a, b) => (off(b) < off(a) ? b : a));
  });
  const page = await browser.newPage({ viewport: { width: 8 * 250, height: 600 } });
  await page.setContent(`<body style="margin:0;background:#000;color:#fff;font:16px sans-serif;display:grid;grid-template-columns:repeat(8,250px)">${picks.map((f) => `<div>${Math.round(f.at - t0)}ms<img style="width:246px;display:block" src="data:image/jpeg;base64,${f.data}"></div>`).join('')}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(SHOTS, name), fullPage: true });
  await page.close();
}

const browser = await chromium.launch();
for (const [width, height] of [[390, 844], [360, 640]] as const) {
  const phone = await Phone.open(browser, width, height);
  await phone.wait(700);
  assert.equal((await phone.state()).def.id, 1);
  assert.equal(await phone.page.locator('.hint').count(), 1);
  await phone.fits('level 1');
  await phone.shot('01-open');

  // A whole level, tapping faster than the animation.
  let won = await phone.play(game(1), solve(game(1))!, 120);
  assert.equal(won.state.status, 'won');
  await phone.shot('02-fast-taps');
  await phone.page.waitForSelector('.panel .go');
  await phone.wait(900);
  await phone.settled(won.state);
  await phone.fits('win');
  await phone.shot('03-won');
  await phone.tap('.panel .go');
  await phone.wait(500);
  assert.equal((await phone.state()).def.id, 2);
  ok(`${width}: level 1 won with overlapping taps, level 2 opens with one tap`);

  // The first pair a careful player can plan: two parked on level 4, one lights the other.
  {
    await phone.start(4);
    let s = game(4);
    for (const lane of duo(s).order) {
      const r = step(s, { type: 'tap', lane });
      const [pair] = pairsOf(r.events);
      if (!pair) {
        s = (await phone.play(s, [lane], 40)).state;
        continue;
      }
      await phone.settled(s);
      await phone.shot('06-before-pair');
      const frames = await phone.film(async () => {
        await phone.play(s, [lane], 0);
        await phone.page.waitForSelector('.pair');
        await phone.wait(450);
        assert.equal(await phone.page.locator('.pair b').textContent(), pairName(pair));
        await phone.idle();
        await phone.wait(400);
      });
      await sheet(browser, frames, `${width}-07-pair-sheet.png`);
      ok(`${width}: ${pairName(pair)} on level 4 (${Math.round(frames.at(-1)!.at - frames[0]!.at)} ms)`);
      break;
    }
  }

  await phone.start(3);
  await phone.shot('04-level3');
  won = await phone.play(game(3), bold(game(3)).order, 700);
  await phone.page.waitForSelector('.panel .go');
  ok(`${width}: level 3 won with fire`);

  // The richest chain of level 12, filmed.
  {
    const { order } = bold(game(12));
    let s = game(12);
    let best = { n: 0, at: 0 };
    order.forEach((lane, i) => {
      const r = step(s, { type: 'tap', lane });
      const n = r.events.filter((e) => e.type === 'ignite').length;
      if (n > best.n) best = { n, at: i };
      s = r.state;
    });
    await phone.start(12);
    await phone.fits('level 12');
    await phone.shot('05-level12');
    const before = await phone.play(game(12), order.slice(0, best.at), 40);
    await phone.settled(before.state);
    await phone.shot('18-before-chain');
    let after!: { state: GameState; events: GameEvent[] };
    const frames = await phone.film(async () => {
      after = await phone.play(before.state, [order[best.at]!], 0);
      await phone.idle();
      await phone.wait(250);
    });
    assert(after.events.some((e) => e.type === 'burn'));
    await sheet(browser, frames, `${width}-18-chain-sheet.png`);
    console.log(`     chain of ${best.n}: ${Math.round(frames.at(-1)!.at - frames[0]!.at)} ms, ${frames.length} frames`);
    if (after.state.status === 'playing') await phone.settled(after.state);
    ok(`${width}: a chain of ${best.n} on level 12, screen and engine agree`);
  }

  // Losing, the rewind, losing again, the magpie.
  await phone.start(10);
  await phone.shot('08-strong');
  const lose = jam(game(10))!;
  let lost = await phone.play(game(10), lose, 250);
  assert.equal(lost.state.status, 'lost');
  await phone.page.waitForSelector('.panel .go.soft');
  await phone.wait(350);
  await phone.settled(lost.state);
  await phone.fits('loss');
  await phone.shot('09-lost');
  await phone.tap('.panel .go.soft');
  await phone.wait(300);
  const back = step(lost.state, { type: 'rewind' }).state;
  assert.deepEqual(await phone.state(), back);
  await phone.settled(back);
  await phone.shot('10-rewound');
  await phone.page.reload();
  await phone.wait(600);
  assert.deepEqual(await phone.state(), back, 'closing the page loses nothing');
  lost = await phone.play(back, lose.slice(-3), 100);
  await phone.page.waitForSelector('.panel .go');
  assert.equal(await phone.page.locator('.panel .go.soft').count(), 0, 'one rewind for a level');
  await phone.wait(300);
  await phone.tap('.panel .go');
  await phone.wait(300);
  assert.deepEqual(await phone.state(), game(10, { rewound: true }), 'the same layout again');
  await phone.play(game(10, { rewound: true }), lose, 100);
  await phone.page.waitForSelector('.panel .help');
  await phone.wait(350);
  await phone.shot('11-magpie-offer');
  await phone.tap('.panel .go');
  await phone.wait(700);
  assert.equal((await phone.state()).slots.length, 5);
  await phone.fits('five slots');
  await phone.shot('12-magpie-slot');
  ok(`${width}: lost, rewound three taps, survived a reload, lost, same layout, magpie after the third loss`);

  // The three-way switch; the other modes know nothing of the losses in this one.
  for (const [mode, label] of [['plain', '불 켬'], ['off', '불 끔'], ['shape', '불 모양 켬']] as const) {
    await phone.tap('.mode');
    await phone.wait(300);
    await phone.fits('settings');
    if (mode === 'plain') await phone.shot('13-settings');
    await phone.tap(`[data-mode="${mode}"]`);
    await phone.wait(500);
    const now = await phone.state();
    assert.equal(now.mode, mode);
    assert.equal(now.slots.length, mode === 'shape' ? 5 : 4);
    assert.equal(now.rewound, mode === 'shape');
    assert.equal((await phone.page.locator('.mode').textContent()).trim(), label);
    assert.equal((await phone.page.locator('.head .pic').count()) > 0, mode === 'shape');
  }
  await phone.start(12, { mode: 'plain' });
  await phone.play(game(12, { mode: 'plain' }), duo(game(12, { mode: 'plain' })).order.slice(0, 8), 200);
  await phone.shot('13-plain');
  await phone.start(12, { mode: 'off' });
  const plain = await phone.play(game(12, { mode: 'off' }), solve(game(12, { mode: 'off' }))!, 90);
  assert.equal(await phone.page.locator('.stuck.fire').count(), 0);
  assert.equal(plain.state.status, 'won');
  ok(`${width}: three modes, each with its own losses and rewind`);

  // A win that left talismans over, and the best of the mode.
  await phone.start(9);
  const thrifty = duo(game(9)).order;
  await phone.play(game(9), thrifty.slice(0, -1), 40);
  await phone.idle();
  await phone.play(await phone.state(), thrifty.slice(-1), 0);
  await phone.page.waitForSelector('.spare');
  await phone.wait(260);
  await phone.shot('19-spare');
  await phone.page.waitForSelector('.panel .saved');
  assert.match(await phone.page.locator('.panel .saved').textContent(), /부적 \d+장 아꼈어요/);
  await phone.wait(700);
  await phone.fits('win with savings');
  await phone.shot('20-saved');
  ok(`${width}: unneeded talismans leave by themselves and are counted`);

  await phone.start(12);
  await phone.play(game(12), duo(game(12)).order, 90);

  // The end of level 12: the kite and the card.
  await phone.page.waitForSelector('.kite:not([hidden])');
  await phone.wait(1000);
  await phone.shot('14-kite');
  await phone.wait(1700);
  await phone.shot('15-kite-away');
  await phone.page.waitForSelector('.papers .card');
  await phone.wait(600);
  await phone.fits('the end');
  await phone.shot('16-end');
  await phone.tap('.panel .go');
  await phone.wait(300);
  await phone.fits('replay');
  assert.equal(await phone.page.locator('.pick:not([disabled])').count(), 12);
  await phone.shot('17-replay');
  ok(`${width}: the house is lit, the kite flies, the card is on the gate, every level can be replayed`);
}

// A save from the version before: it keeps what was cleared, starts the level over and gets the new mode.
const old = await Phone.open(browser, 390, 844);
await old.page.evaluate(`localStorage.clear(); localStorage.setItem('aekmagi-fire-1', JSON.stringify({ level: 6, taps: [0, 1], rewound: false, cleared: [1, 2, 3, 4, 5], losses: {}, fire: false, sound: true, card: false }))`);
await old.page.reload();
await old.wait(500);
assert.deepEqual(await old.state(), game(6));
ok('an old save moves over');

// A host that forbids storage.
const sealed = await Phone.open(browser, 390, 844, `Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } })`);
await sealed.wait(500);
await sealed.play(game(1), [0, 1]);
ok('plays without storage');

await browser.close();
assert.deepEqual(problems, []);
console.log(`no errors, no requests · screenshots in ${SHOTS}`);
