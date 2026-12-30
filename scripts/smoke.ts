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
import { createGame, seeded, step, toBurn, type GameEvent, type GameState, type Kind } from '../src/core';
import { board, CASUAL, casual, play, sender } from './bot';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const PAGE = pathToFileURL(resolve('dist/artifact/index.html')).href;
const KEY = 'aekmagi-fire-5';
const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);
const game = (id: number, options = {}) => createGame(LEVELS[id - 1]!, options);

const pairsOf = (events: GameEvent[]): Kind[][] => events.flatMap((e) => (e.type === 'ignite' && e.shapes.length > 1 ? [e.shapes] : []));
/** An order of taps that wins. */
const wise = (id: number): number[] => {
  const b = board(LEVELS[id - 1]!);
  for (let seed = 1; ; seed++) {
    const p = play(b, casual(CASUAL.eager), seeded(seed));
    if (p.won) return p.order;
  }
};
/** Of three hundred casual plays, the best won one by some measure of what its taps set off. */
function showy(id: number, worth: (taps: GameEvent[][]) => number): number[] {
  const b = board(LEVELS[id - 1]!);
  let best: number[] = [];
  let top = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const p = play(b, casual(CASUAL.eager), seeded(seed));
    if (!p.won) continue;
    let s = game(id);
    const n = worth(p.order.map((lane) => {
      const r = step(s, { type: 'tap', lane });
      s = r.state;
      return r.events;
    }));
    if (n > top) [top, best] = [n, p.order];
  }
  assert(top, `level ${id} has such a play`);
  return best;
}
const lit = (e: GameEvent[]) => e.filter((x) => x.type === 'ignite').length;
/** A way to fill every slot. */
function jam(id: number): number[] {
  const b = board(LEVELS[id - 1]!);
  const seen = new Set<string>();
  const go = (p: typeof b.start, order: number[]): number[] | null => {
    if (p.held.length === 4) return order;
    if (p.status || seen.has(b.key(p))) return null;
    seen.add(b.key(p));
    for (const [l, q] of b.moves(p).map((l) => [l, b.tap(p, l)] as const).sort((x, y) => y[1].held.length - x[1].held.length)) {
      const found = go(q, [...order, l]);
      if (found) return found;
    }
    return null;
  };
  const order = go(b.start, []);
  assert(order, `level ${id} can fill every slot`);
  return order;
}
/** Just sending until the talismans run out. */
function runOut(id: number): number[] {
  const b = board(LEVELS[id - 1]!);
  for (let seed = 1; ; seed++) {
    const p = play(b, sender, seeded(seed));
    if (!p.won && !p.full) return p.order;
  }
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
  /** A busy browser takes a moment to pass on what the page has just stored. */
  async reload(): Promise<void> {
    await this.wait(300);
    await this.page.reload();
  }
  async tap(selector: string): Promise<void> {
    let box = await this.page.locator(selector).first().boundingBox();
    // The lanes are drawn anew while a chain draws on them; ask again if it was just then.
    for (let i = 0; !box && i < 5; i++) box = await this.page.locator(selector).first().boundingBox();
    assert(box, `${selector} is on screen`);
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async start(id: number, more = {}): Promise<void> {
    const save = { level: id, taps: [], cleared: Array.from({ length: id - 1 }, (_, i) => i + 1), ...more };
    await this.page.evaluate(([k, s]: string[]) => localStorage.setItem(k!, s!), [KEY, JSON.stringify(save)]);
    await this.reload();
    await this.wait(700);
  }
  /** Taps lanes in order; the page must agree with the engine straight after each tap, whatever is still playing. */
  async play(s: GameState, lanes: number[], pause = 60): Promise<{ state: GameState; events: GameEvent[] }> {
    let events: GameEvent[] = [];
    for (const lane of lanes) {
      // A lane that fire is still going to call from: the tap only hurries that along.
      const shown = (): Promise<number> => this.page.evaluate(`(() => { const l = document.querySelector('.lane:nth-child(${lane + 1})'); return l.querySelectorAll('.head:not(.none), .next').length + Number(l.querySelector('.more')?.dataset.more ?? 0); })()`);
      const before = s;
      ({ state: s, events } = step(s, { type: 'tap', lane }));
      for (let n = 0; (await shown()) !== before.lanes[lane]!.length; n++) {
        assert(n < 100, 'the lane catches up');
        await this.tap(`.lane:nth-child(${lane + 1}) .head`);
        const now = await this.state();
        // It may have caught up in the very moment of the tap, which then counts.
        if (now.taps.length === before.taps.length) assert.deepEqual(now, before, 'a head about to be called is not played');
        else break;
        await this.wait(60);
      }
      if ((await this.state()).taps.length === before.taps.length) await this.tap(`[data-lane="${lane}"]`);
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
    assert.deepEqual(cells, s.tags.flatMap((t, c) => (t === null || t === -1 ? [] : [c])), 'the tags on screen');
    const deep: number = await this.page.locator('.tag.deep').count();
    const inner = (c: number) => c >= s.cols && c < s.tags.length - s.cols && c % s.cols > 0 && c % s.cols < s.cols - 1;
    const covered = s.tags.filter((t, c) => t !== null && t !== -1 && inner(c) && [c - 1, c + 1, c - s.cols, c + s.cols].every((n) => s.tags[n] !== null)).length;
    assert.equal(deep, covered, 'covered tags are dim, the others are not');
    const stuck: string[] = await this.page.evaluate('[...document.querySelectorAll(".stuck.waiting b")].map((b) => b.textContent)');
    assert.deepEqual(stuck.map(Number).sort(), s.slots.filter((t) => t !== null).map((t) => t.left).sort(), 'the waiting talismans on screen');
    if (toBurn(createGame(s.def))) assert.equal(await this.page.locator('.goal b').textContent(), String(toBurn(s) || '✓'), 'what still has to burn');
  }
  async fits(where: string): Promise<void> {
    const bad: string[] = await this.page.evaluate(`[...document.querySelectorAll('.note, .skip, .tag, .head, .next, .stuck, .go, .box, .pick, .icon, .goal, .luck, .entry, .panel h2, .panel p')].filter((el) => el.offsetParent).flatMap((el) => {
      const r = el.getBoundingClientRect();
      return r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 6 && el.clientWidth ? [el.className + ' ' + el.textContent] : [];
    })`);
    assert.deepEqual(bad, [], `${this.tag} ${where}: everything is on screen`);
    const [house, strip] = await this.page.evaluate('[document.querySelector(".tags").getBoundingClientRect().bottom, document.querySelector(".strip").getBoundingClientRect().top]');
    assert(house <= strip, `${this.tag} ${where}: the house stands clear of the strip`);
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
  let won = await phone.play(game(1), wise(1), 120);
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

  // The first pair somebody who looks ahead makes on level 4, beat by beat.
  {
    await phone.start(4);
    await phone.fits('level 4');
    assert.equal(await phone.page.locator('.note:not([hidden])').count(), 1, 'what the goal means');
    await phone.shot('04-level4');
    let s = game(4);
    let first = true;
    // One where a plain fire comes first and a pair later.
    const plan = showy(4, (taps) => {
      const pair = taps.findIndex((e) => pairsOf(e).length);
      const plain = taps.findIndex((e) => lit(e));
      return pair > plain && plain >= 0 ? 1 : 0;
    });
    let seen = false;
    for (const lane of plan) {
      const { state: next, events } = step(s, { type: 'tap', lane });
      const [pair] = pairsOf(events);
      if (!pair) {
        s = (await phone.play(s, [lane], 0)).state;
        assert.equal(await phone.page.locator('.note:not([hidden])').count(), 0, 'said once');
        if (first && events.some((e) => e.type === 'ignite')) {
          first = false;
          await phone.page.waitForSelector('.skip:not([hidden])');
          await phone.wait(250);
          await phone.shot('04-skip-hint');
        }
        await phone.idle();
        continue;
      }
      await phone.settled(s);
      await phone.shot('05-before-pair');
      const beats: string[] = [];
      const t0 = Date.now();
      const note = (what: string) => beats.push(`${what} ${Date.now() - t0}`);
      const frames = await phone.film(async () => {
        await phone.play(s, [lane], 0);
        await phone.page.waitForSelector('.line.pair');
        note('pair and name');
        assert.equal(await phone.page.locator('.line.pair b').textContent(), pairName(pair));
        assert.equal(await phone.page.locator('.line.pair .pic').count(), 3);
        await phone.page.waitForFunction('!document.querySelector("#app").classList.contains("hush")');
        note('burning');
        await phone.page.waitForSelector('.line.recap');
        note('recap');
        await phone.wait(300);
      });
      await sheet(browser, frames, `${width}-06-pair-sheet.png`, 24);
      await phone.shot('07-recap');
      const burnt = events.filter((e) => e.type === 'burn').length;
      const text = await phone.page.locator('.line.recap').textContent();
      assert(text.includes(pairName(pair)) && text.includes(`${burnt}개`), text);
      await phone.settled(next);
      await phone.page.waitForSelector('.line.need', { timeout: 4000 });
      ok(`${width}: ${pairName(pair)} on level 4: ${beats.join(', ')} ms; then the recap, then what is short again`);

      // The same again: known by now, so quicker; and a tap on the house makes short work of it.
      await phone.page.evaluate(([k, taps]: string[]) => { const x = JSON.parse(localStorage.getItem(k!)!); x.taps = JSON.parse(taps!); localStorage.setItem(k!, JSON.stringify(x)); }, [KEY, JSON.stringify(s.taps)]);
      await phone.reload();
      await phone.wait(500);
      assert.deepEqual(await phone.state(), s, 'back before the pair');
      let t = Date.now();
      await phone.play(s, [lane], 0);
      await phone.page.waitForSelector('.line.recap');
      const again = Date.now() - t;
      assert(again < Number(beats.at(-1)!.split(' ').at(-1)), 'the second time is quicker');
      await phone.reload();
      await phone.page.evaluate(([k, taps]: string[]) => { const x = JSON.parse(localStorage.getItem(k!)!); x.taps = JSON.parse(taps!); localStorage.setItem(k!, JSON.stringify(x)); }, [KEY, JSON.stringify(s.taps)]);
      await phone.reload();
      await phone.wait(500);
      t = Date.now();
      await phone.play(s, [lane], 0);
      await phone.page.waitForSelector('.line.wake');
      await phone.tap('.scene');
      await phone.page.waitForSelector('.line.recap');
      const hurried = Date.now() - t;
      assert(hurried < again, 'a tap on the house hurries it along');
      assert.equal(await phone.page.locator('.skip:not([hidden]), .note:not([hidden])').count(), 0, 'neither line comes back');
      await phone.settled(next);
      ok(`${width}: the second time ${again} ms, hurried ${hurried} ms`);

      // The notebook knows this one now.
      await phone.tap('[aria-label="설정"]');
      await phone.wait(300);
      await phone.fits('settings');
      assert.equal(await phone.page.locator('.entry').count(), 10);
      const known: string[] = await phone.page.locator('.entry:not(.dark) b').allTextContents();
      assert(known.includes(pairName(pair)));
      await phone.shot('08-notebook');
      seen = true;
      ok(`${width}: the notebook shows ${known.join(', ')} and ${10 - known.length} shadows`);
      break;
    }
    assert(seen, 'a pair was shown');
  }

  // Lanes stay open during a chain: the engine is ahead, the page catches up.
  await phone.start(3);
  await phone.play(game(3), wise(3), 150);
  await phone.page.waitForSelector('.panel .go');
  ok(`${width}: level 3 won, tapping on through its fire`);

  await phone.start(6);
  await phone.fits('level 6');
  await phone.shot('09-level6');

  // A chain of six on level 12, or as near as it gets, filmed.
  {
    const order = showy(12, (taps) => Math.max(...taps.map((e) => (lit(e) > 6 ? 1 : lit(e) * 10 + e.filter((x) => x.type === 'join').length))));
    let s = game(12);
    let best = { n: 0, at: 0 };
    order.forEach((lane, i) => {
      const r = step(s, { type: 'tap', lane });
      const n = lit(r.events);
      if (n > best.n && n < 7) best = { n, at: i };
      s = r.state;
    });
    await phone.start(12);
    await phone.fits('level 12');
    await phone.shot('09-level12');
    const before = await phone.play(game(12), order.slice(0, best.at), 40);
    await phone.settled(before.state);
    let after!: { state: GameState; events: GameEvent[] };
    const frames = await phone.film(async () => {
      after = await phone.play(before.state, [order[best.at]!], 0);
      const links = lit(step(before.state, { type: 'tap', lane: order[best.at]! }).events);
      for (let n = 2; n <= links; n++) await phone.page.waitForSelector(`.links[data-n="${n}"]`, { timeout: 15000 });
      await phone.page.waitForSelector('.line.recap');
      await phone.wait(200);
    });
    await sheet(browser, frames, `${width}-10-chain-sheet.png`, 24);
    await phone.shot('11-chain-recap');
    const n = after.events.filter((e) => e.type === 'ignite').length;
    if (after.state.status === 'playing') await phone.settled(after.state);
    const first = Math.round(frames.at(-1)!.at - frames[0]!.at) - 200;
    assert(n >= 5, 'long enough to be worth filming');
    // Once more from the same place, hurried along from the second link on.
    await phone.start(12, { taps: before.state.taps });
    assert.deepEqual(await phone.state(), before.state);
    const t = Date.now();
    await phone.play(before.state, [order[best.at]!], 0);
    await phone.page.waitForSelector('.links');
    await phone.tap('.scene');
    await phone.page.waitForSelector('.line.recap');
    const text = await phone.page.locator('.line.recap').textContent();
    assert(text.includes(`${n}연쇄`), text);
    assert.equal(await phone.page.locator('.recap .luck').count(), n, 'every link is in the recap');
    assert.equal(await phone.page.locator('.links').count(), 0, 'the counter goes when the recap comes');
    ok(`${width}: a chain of ${n} on level 12, ${after.events.filter((e) => e.type === 'join').length} called from the lanes: ${first} ms, hurried ${Date.now() - t} ms, screen and engine agree`);
  }

  // Running out of talismans: the second way to lose.
  {
    await phone.start(5, { losses: { 5: 2 } });
    const order = runOut(5);
    const lost = await phone.play(game(5), order, 60);
    await phone.page.waitForSelector('.panel .go.soft');
    await phone.wait(400);
    await phone.settled(lost.state);
    await phone.fits('out of talismans');
    assert.match(await phone.page.locator('.panel').textContent(), new RegExp(`부적이 다 떨어졌어요.*액 ${toBurn(lost.state)}개를.*까치가 부적 하나를`));
    await phone.shot('12-ran-out');
    await phone.tap('.panel .go.soft');
    await phone.wait(300);
    const back = step(lost.state, { type: 'rewind' }).state;
    assert.deepEqual(await phone.state(), back);
    await phone.settled(back);
    await phone.play(back, order.slice(-3), 60);
    await phone.page.waitForSelector('.panel .go');
    await phone.wait(400);
    await phone.tap('.panel .go');
    await phone.wait(500);
    assert.deepEqual(await phone.state(), game(5, { gift: true, rewound: true }));
    await phone.fits('one talisman more');
    await phone.shot('13-magpie-talisman');
    await phone.reload();
    await phone.wait(400);
    assert.deepEqual(await phone.state(), game(5, { gift: true, rewound: true }), 'the talisman is still there after closing the page');
    ok(`${width}: ran out, rewound, ran out again, the magpie brought a talisman`);
  }

  // Losing, the rewind, losing again, the magpie.
  await phone.start(10);
  await phone.shot('14-strong');
  const lose = jam(10);
  let lost = await phone.play(game(10), lose, 250);
  assert.equal(lost.state.status, 'lost');
  await phone.page.waitForSelector('.panel .go.soft');
  await phone.wait(350);
  await phone.settled(lost.state);
  await phone.fits('loss');
  await phone.shot('15-full');
  await phone.tap('.panel .go.soft');
  await phone.wait(300);
  const back = step(lost.state, { type: 'rewind' }).state;
  assert.deepEqual(await phone.state(), back);
  await phone.settled(back);
  await phone.shot('16-rewound');
  await phone.reload();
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
  await phone.shot('17-magpie-offer');
  await phone.tap('.panel .go');
  await phone.wait(700);
  assert.equal((await phone.state()).slots.length, 5);
  await phone.fits('five slots');
  await phone.shot('18-magpie-slot');
  ok(`${width}: lost, rewound three taps, survived a reload, lost, same layout, magpie after the third loss`);

  // A win that left talismans over.
  for (let id = 4; id <= 12; id++) {
    const order = wise(id);
    const { state: end } = order.reduce((a, lane) => step(a.state, { type: 'tap', lane }), { state: game(id) } as { state: GameState });
    if (end.def.lanes.join(' ').split(' ').length === end.played) continue;
    await phone.start(id);
    await phone.play(game(id), order.slice(0, -1), 30);
    await phone.idle();
    await phone.play(await phone.state(), order.slice(-1), 0);
    await phone.page.waitForSelector('.panel .saved');
    assert.match(await phone.page.locator('.panel .saved').textContent(), /부적 \d+장 아꼈어요/);
    await phone.wait(700);
    await phone.fits('win with savings');
    await phone.shot('20-saved');
    ok(`${width}: talismans left over on level ${id} are counted`);
    break;
  }

  await phone.start(12);
  await phone.play(game(12), wise(12), 60);

  // The end of level 12: the kite and the card.
  await phone.page.waitForSelector('.kite:not([hidden])', { timeout: 60000 });
  await phone.wait(1000);
  await phone.shot('21-kite');
  await phone.wait(1700);
  await phone.shot('22-kite-away');
  await phone.page.waitForSelector('.papers .card');
  await phone.wait(600);
  await phone.fits('the end');
  await phone.shot('23-end');
  await phone.tap('.panel .go');
  await phone.wait(300);
  await phone.fits('replay');
  assert.equal(await phone.page.locator('.pick:not([disabled])').count(), 12);
  await phone.shot('24-replay');
  ok(`${width}: the house is lit, the kite flies, the card is on the gate, every level can be replayed`);
}

// A save from the version before: the first two levels are still the same, the third starts.
const old = await Phone.open(browser, 390, 844);
await old.page.evaluate(`localStorage.clear(); localStorage.setItem('aekmagi-fire-4', JSON.stringify({ level: 9, taps: [0, 1], cleared: [1, 2, 3, 4, 5, 6, 7, 8], losses: {}, seen: { '02': 1 }, sound: true, card: false }))`);
await old.reload();
await old.wait(500);
assert.deepEqual(await old.state(), game(3));
await old.tap('[aria-label="설정"]');
assert.deepEqual(await old.page.locator('.entry:not(.dark) b').allTextContents(), ['꽃편지'], 'and so does the notebook');
ok('an old save moves over, notebook included');

// A host that forbids storage.
const sealed = await Phone.open(browser, 390, 844, `Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } })`);
await sealed.wait(500);
await sealed.play(game(1), [0, 1]);
ok('plays without storage');

await browser.close();
assert.deepEqual(problems, []);
console.log(`no errors, no requests · screenshots in ${SHOTS}`);
