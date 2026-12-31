/**
 * Plays the built page in a real browser with touch: `npm run smoke`. After every action the page is compared with the engine.
 * Screenshots go to SMOKE_SHOTS (default: a new folder under the system temp directory).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FIRST_LINE, LEVELS, pairName } from '../src/content';
import { burned, createGame, explain, firstRoom, reaches, roomCount, seeded, step, toBurn, wasted, type GameEvent, type GameState } from '../src/core';
import { burner, play, random } from './bot';
import { Board } from './fast';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });
const PAGE = pathToFileURL(resolve('dist/artifact/index.html')).href;
const KEY = 'aekmagi-line-1';
const problems: string[] = [];
const ok = (text: string) => console.log(`ok · ${text}`);
const game = (id: number, options = {}) => createGame(LEVELS[id - 1]!, options);
interface Plan { room: number; ids: number[] }

/** A plan that wins or loses, and that `fits`. */
function plan(id: number, won: boolean, fits: (s: GameState) => boolean = () => true): Plan[] {
  const b = new Board(LEVELS[id - 1]!);
  for (let seed = 1; seed < 3000; seed++) {
    const p = play(b, won && id > 2 ? burner : random, seeded(seed));
    if (p.won !== won) continue;
    const lines = p.lines.map((l) => ({ room: l.room, ids: l.line.map((t) => t.id) }));
    if (fits(lines.reduce((s, l) => step(s, { type: 'light', ...l }).state, game(id)))) return lines;
  }
  throw new Error(`level ${id} has no such plan`);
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
  line = (): Promise<number[]> => this.page.evaluate('[...window.__soto.line]');
  idle = () => this.page.waitForFunction('!window.__soto.busy');
  wait = (ms: number) => this.page.waitForTimeout(ms);
  count = (selector: string): Promise<number> => this.page.locator(selector).count();
  text = (selector: string): Promise<string> => this.page.locator(selector).first().textContent();
  /** A busy browser takes a moment to pass on what the page has just stored. */
  async reload(): Promise<void> {
    await this.wait(300);
    await this.page.reload();
    await this.wait(500);
  }
  async tap(selector: string): Promise<void> {
    let box = await this.page.locator(selector).first().boundingBox();
    // Tray and gate are drawn anew after every touch; ask again if it was just then.
    for (let i = 0; !box && i < 5; i++) box = await this.page.locator(selector).first().boundingBox();
    assert(box, `${selector} is on screen`);
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await this.wait(30);
  }
  async start(id: number, more = {}): Promise<void> {
    const save = { level: id, lines: [], cleared: Array.from({ length: id - 1 }, (_, i) => i + 1), told: { goal: true, skip: true }, ...more };
    await this.page.evaluate(([k, s]: string[]) => localStorage.setItem(k!, s!), [KEY, JSON.stringify(save)]);
    await this.reload();
    await this.wait(400);
  }
  /** Picks the room, lays the line, lights it. While another still burns the touches hurry that one along and then count. */
  async light(s: GameState, { room, ids }: Plan): Promise<{ state: GameState; events: GameEvent[] }> {
    const at = (): Promise<number> => this.page.evaluate('window.__soto.room');
    if (roomCount(s.def) > 1) {
      await this.idle();
      if ((await at()) !== room) await this.tap(`[data-room="${room}"]`);
      assert.equal(await at(), room, 'the room is picked');
    }
    const busy = await this.page.evaluate('window.__soto.busy');
    for (const id of ids) await this.tap(`button[data-id="${id}"]`);
    if (!busy) assert.deepEqual(await this.line(), ids, 'the line on the gate');
    await this.tap('.light');
    await this.page.waitForFunction(`window.__soto.state.lines.length === ${s.lines.length + 1}`);
    const r = step(s, { type: 'light', room, ids });
    assert.deepEqual(await this.state(), r.state, `level ${s.def.id}: the page agrees`);
    return r;
  }
  /** What is left on screen once everything has played is what the engine says. */
  async settled(s: GameState): Promise<void> {
    await this.idle();
    await this.wait(550);
    const cells: number[] = await this.page.evaluate('[...document.querySelectorAll(".tag")].map((t) => Number(t.dataset.cell)).sort((a, b) => a - b)');
    assert.deepEqual(cells, s.tags.flatMap((t, c) => (t === null || t === -1 ? [] : [c])), 'the tags on screen');
    const deep = await this.count('.tag.deep');
    const inner = (c: number) => c >= s.cols && c < s.tags.length - s.cols && c % s.cols > 0 && c % s.cols < s.cols - 1;
    const covered = s.tags.filter((t, c) => t !== null && t !== -1 && inner(c) && [c - 1, c + 1, c - s.cols, c + s.cols].every((n) => s.tags[n] !== null)).length;
    assert.equal(deep, covered, 'covered tags are dim, the others are not');
    const there: number[] = await this.page.evaluate('[...document.querySelectorAll("button.place, .place.laid")].map((b) => Number(b.dataset.id)).sort((a, b) => a - b)');
    assert.deepEqual(there, s.tray.map((t) => t.id), 'the talismans on screen');
    if (toBurn(createGame(s.def))) assert.equal(await this.text('.goal b'), String(toBurn(s) || '✓'), 'what still has to burn');
  }
  async fits(where: string): Promise<void> {
    const bad: string[] = await this.page.evaluate(`[...document.querySelectorAll('.note, .skip, .tag, .place, .stuck, .label, .light, .tool, .line, .go, .box, .pick, .icon, .goal, .luck, .entry, .lit, .panel h2, .panel p')].filter((el) => el.offsetParent && !(el.closest('.rows') && el.closest('.rows').scrollHeight > el.closest('.rows').clientHeight + 1)).flatMap((el) => {
      const r = el.getBoundingClientRect();
      return r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 6 && el.clientWidth && !el.matches('.line, .place') ? [el.className + ' ' + el.textContent] : [];
    })`);
    assert.deepEqual(bad, [], `${this.tag} ${where}: everything is on screen`);
    // A loss makes the house smaller, to show it whole beside the explanation.
    const low = (await this.count('.told')) ? '.panel' : '.strip';
    const [house, strip, cell] = await this.page.evaluate(`[document.querySelector(".tags").getBoundingClientRect().bottom, document.querySelector("${low}").getBoundingClientRect().top, document.querySelector(".tag")?.parentElement.parentElement.style.getPropertyValue("--c")]`);
    assert(house <= strip, `${this.tag} ${where}: the house stands clear of the strip`);
    if (cell && low === '.strip') assert(parseFloat(cell) >= 24, `${this.tag} ${where}: a tag is ${cell}`);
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

async function sheet(browser: any, frames: Frame[], name: string, count = 24): Promise<void> {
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

  // The first line, following the hand.
  {
    let s = game(1);
    assert.equal(await phone.count('.hint'), 1);
    await phone.fits('level 1');
    await phone.shot('01-open');
    for (const id of FIRST_LINE) {
      assert.equal(await phone.count(`[data-id="${id}"] .hint`), 1, 'the hand points at the next talisman');
      await phone.tap(`button[data-id="${id}"]`);
    }
    assert.equal(await phone.count('.light.ready .hint'), 1, 'then at the light');
    await phone.wait(250);
    await phone.shot('02-line');
    // Taking the first back turns the second into the first.
    await phone.tap('.stuck');
    assert.deepEqual(await phone.line(), [FIRST_LINE[1]]);
    assert.equal(await phone.count('.stuck.first'), 1);
    await phone.tap('.stuck');
    assert.deepEqual(await phone.line(), []);
    assert.equal(await phone.count('.light.ready'), 0);
    await phone.tap('.light');
    assert.deepEqual(await phone.state(), s, 'nothing to light');
    const { state, events } = await phone.light(s, { room: 0, ids: [...FIRST_LINE] });
    await phone.page.waitForSelector('.line.pair');
    const link = state.lines[0]!.links[1]!;
    assert.equal(await phone.text('.line.pair b'), pairName(link.shapes));
    assert.equal(await phone.count('.line.pair .pic'), 3);
    await phone.shot('03-pair');
    await phone.page.waitForSelector('.line.recap');
    const text = await phone.text('.line.recap');
    assert(text.includes(pairName(link.shapes)) && text.includes(`${events.filter((e) => e.type === 'burn').length}개`), text);
    await phone.shot('04-recap');
    await phone.settled(state);
    s = state;
    // The rest of the level, one talisman after the other, laying on while the last one still works.
    while (s.status === 'playing') s = (await phone.light(s, { room: 0, ids: [s.tray.find((t) => reaches(s, 0, t.kind))!.id] })).state;
    assert.equal(s.status, 'won');
    await phone.page.waitForSelector('.panel .go');
    await phone.settled(s);
    await phone.fits('win');
    await phone.shot('05-won');
    await phone.tap('.panel .go');
    await phone.wait(400);
    assert.equal((await phone.state()).def.id, 2);
    ok(`${width}: lay, take back, light; ${pairName(link.shapes)} on level 1; won, level 2 opens`);
  }

  // Every opening.
  for (let id = 1; id <= LEVELS.length; id++) {
    await phone.start(id);
    await phone.fits(`level ${id}`);
    await phone.shot(`open-${id}`);
  }
  await phone.start(3, { told: {} });
  assert.equal(await phone.count('.note:not([hidden])'), 1, 'what the goal means');
  await phone.fits('level 3 with its note');
  await phone.shot('06-note');
  ok(`${width}: all six openings fit, a tag is 24 px or more`);

  // Four links, filmed, on a level where they burn a lot; then known, then hurried.
  {
    const lines = plan(5, true, (s) => s.lines.some((l) => l.links.length === 4));
    const at = lines.findIndex((l) => l.ids.length === 4);
    const before = lines.slice(0, at).reduce((s, l) => step(s, { type: 'light', ...l }).state, game(5));
    await phone.start(5, { lines: lines.slice(0, at) });
    assert.deepEqual(await phone.state(), before, 'a level in progress comes back');
    const times: number[] = [];
    let t = Date.now();
    const frames = await phone.film(async () => {
      await phone.light(before, lines[at]!);
      t = Date.now();
      await phone.page.waitForSelector('.line.recap', { timeout: 20_000 });
      times.push(Date.now() - t);
      await phone.wait(250);
    });
    await sheet(browser, frames, `${width}-07-four-links.png`);
    await phone.shot('08-four-recap');
    for (const hurry of [false, true]) {
      const seen = JSON.parse(await phone.page.evaluate(`localStorage.getItem('${KEY}')`)).seen;
      await phone.start(5, { lines: lines.slice(0, at), seen });
      await phone.light(before, lines[at]!);
      t = Date.now();
      if (hurry) {
        await phone.wait(300);
        await phone.tap('.scene');
      }
      await phone.page.waitForSelector('.line.recap', { timeout: 20_000 });
      times.push(Date.now() - t);
    }
    const after = step(before, { type: 'light', ...lines[at]! }).state;
    await phone.settled(after);
    assert(times[0]! < 9000 && times[1]! < times[0]! && times[2]! < 2500, times.join());
    ok(`${width}: a line of four burning ${burned(after.lines.at(-1)!)}: ${times[0]} ms the first time, ${times[1]} ms known, ${times[2]} ms hurried`);
  }

  // A line that breaks at a buried colour.
  {
    const id = 4;
    let s = game(id);
    const broken = ((): Plan => {
      for (let room = 0; room < roomCount(s.def); room++)
        for (const a of s.tray) for (const b of s.tray) for (const c of s.tray) {
          if (new Set([a.id, b.id, c.id]).size < 3) continue;
          const r = step(s, { type: 'light', room, ids: [a.id, b.id, c.id] });
          if (r.events.some((e) => e.type === 'break' && e.link === 1 && e.cell !== null)) return { room, ids: [a.id, b.id, c.id] };
        }
      throw new Error('nothing breaks');
    })();
    await phone.start(id);
    const r = await phone.light(s, broken);
    s = r.state;
    const stop = r.events.find((e) => e.type === 'break')!;
    await phone.page.waitForSelector('.line.say');
    assert.match(await phone.text('.line.say'), /아직 안쪽에 있어요/);
    assert.equal(await phone.count('.tag.ask'), 1);
    assert(stop.type === 'break' && stop.cell === Number(await phone.page.locator('.tag.ask').getAttribute('data-cell')), 'the tag it points at');
    await phone.wait(350);
    await phone.fits('broken line');
    await phone.shot('09-broken');
    await phone.settled(s);
    assert.equal(s.tray.length, game(id).tray.length - 1);
    // The history, and taking the line back: it lies on the gate again.
    await phone.tap('.log');
    await phone.wait(250);
    assert.equal(await phone.count('.sheet .lit'), 1);
    assert.match(await phone.text('.sheet .lit'), /끊김/);
    await phone.fits('history');
    await phone.shot('10-log');
    await phone.tap('.sheet .go');
    await phone.tap('.undo');
    await phone.wait(100);
    assert.deepEqual(await phone.state(), { ...game(id), undos: 2 });
    assert.deepEqual(await phone.line(), broken.ids);
    await phone.reload();
    assert.deepEqual(await phone.state(), { ...game(id), undos: 2 }, 'the undo is not given back by reloading');
    // One that cannot start says why.
    const buried = game(id).tray.find((t) => !reaches(game(id), 0, t.kind))!;
    await phone.tap(`button[data-id="${buried.id}"]`);
    assert.equal(await phone.count('.light.ready'), 0);
    assert.equal(await phone.count('.line.say'), 1, 'why it cannot be lit');
    await phone.shot('11-cold');
    ok(`${width}: a line breaks, says why and points at the tag; the history; undo; a line that cannot start`);
  }

  // Losing: what is left, why, and where the talismans went.
  {
    const id = 5;
    const lines = plan(id, false, (s) => {
      const why = explain(s);
      return why.spent.wasted > 1 && s.lines.length > 3 && why.left.reduce((n, l) => n + l.count, 0) < 14;
    });
    await phone.start(id, { losses: { [id]: 2 } });
    let s = game(id);
    for (const l of lines) s = (await phone.light(s, l)).state;
    assert.equal(s.status, 'lost');
    await phone.page.waitForSelector('.panel .why');
    await phone.settled(s);
    const why = explain(s);
    const text = await phone.text('.panel .why');
    assert.match(text, new RegExp(`부적 ${why.spent.cards}장은 .*몫 ${why.spent.wasted}`));
    assert.equal(await phone.count('.panel .lit.marked'), why.lines.length);
    assert.equal(await phone.count('.panel .weak'), why.weakest === null ? 0 : 1);
    assert.equal(await phone.count('.tag.ask'), why.count);
    assert(s.lines.some((l) => wasted(l)));
    await phone.fits('lost');
    assert(await phone.page.evaluate('[...document.querySelectorAll(".tag.ask")].every((t) => t.getBoundingClientRect().bottom < document.querySelector(".panel").getBoundingClientRect().top)'), 'every tag it is about can be seen');
    await phone.shot('12-lost');
    // Undo from the loss, lose again the same way, start over: the magpie comes.
    await phone.tap('.both .go');
    await phone.wait(100);
    assert.equal((await phone.state()).status, 'playing');
    assert.deepEqual(await phone.line(), lines.at(-1)!.ids);
    await phone.tap('.light');
    await phone.page.waitForSelector('.panel .help');
    await phone.wait(900);
    await phone.fits('lost again');
    await phone.shot('13-lost-help');
    await phone.tap('.both .go:last-child');
    await phone.wait(500);
    assert.deepEqual(await phone.state(), game(id, { gift: true }));
    assert.equal(await phone.count('.place .magpie'), 1);
    await phone.fits('magpie');
    await phone.wait(1500);
    await phone.shot('14-magpie');
    await phone.reload();
    assert.deepEqual(await phone.state(), game(id, { gift: true }), 'the gift stays');
    ok(`${width}: lost: “${text}” Undo, lost again, the magpie brings one`);
  }

  // The notebook, and the last level to the end.
  await phone.tap('[aria-label="설정"]');
  await phone.wait(300);
  await phone.fits('settings');
  assert.equal(await phone.count('.entry'), 10);
  const known = await phone.count('.entry:not(.dark)');
  assert(known > 0 && known < 10);
  await phone.shot('15-notebook');
  await phone.start(LEVELS.length);
  {
    let s = game(LEVELS.length);
    for (const l of plan(LEVELS.length, true)) s = (await phone.light(s, l)).state;
    assert.equal(s.status, 'won');
    await phone.page.waitForSelector('.panel .go', { timeout: 30_000 });
    await phone.wait(700);
    await phone.fits('the end');
    await phone.shot('16-end');
    assert.equal(firstRoom(s), roomCount(s.def) - 1);
  }
  ok(`${width}: the notebook knows ${known} pairs; the last level won`);
  await phone.page.close();
}

// Where nothing can be stored, and with a save of the game before.
{
  const phone = await Phone.open(browser, 360, 640, `Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });`);
  await phone.wait(500);
  await phone.light(game(1), { room: 0, ids: [...FIRST_LINE] });
  await phone.page.close();
  const old = await Phone.open(browser, 360, 640);
  await old.page.evaluate(`localStorage.clear(); localStorage.setItem('aekmagi-fire-5', JSON.stringify({ level: 9, taps: [1], cleared: [1, 2, 3], seen: { '02': 3 }, sound: false }))`);
  await old.reload();
  assert.deepEqual(await old.state(), game(1));
  await old.tap('[aria-label="설정"]');
  assert.equal(await old.count('.entry:not(.dark)'), 1);
  await old.page.close();
  ok('plays without storage; an old save starts at level 1 with its notebook');
}
await browser.close();
assert.deepEqual(problems, [], 'no errors, warnings or requests');
console.log(`screenshots: ${SHOTS}`);
