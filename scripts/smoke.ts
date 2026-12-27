/**
 * Plays the built app in a real browser: `npm run smoke`.
 * Move lists are searched for with the engine here, then performed on the page with touch drags,
 * and the page's state is compared with the engine's after every action.
 * Screenshots go to SMOKE_SHOTS (default: a new folder under the system temp directory).
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { CONTENT, NIGHTS } from '../src/content';
import {
  createGame,
  isGaugeReady,
  openCharmLines,
  step,
  validPlacements,
  type Action,
  type GameEvent,
  type GameState,
  type Night,
  type Rules,
} from '../src/core';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SMOKE_SHOTS ?? mkdtempSync(join(tmpdir(), 'soto-smoke-'));
mkdirSync(SHOTS, { recursive: true });

// ---- Finding games to play ----

let seed = 1;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

function value(s: GameState): number {
  if (s.status === 'won') return 1e6;
  if (s.status === 'failed') return -1e6;
  const { rows, cols } = s.rules;
  let score = s.banishedTotal * 60;
  for (const sp of s.spirits) score -= (sp.row + 1) ** 2 * 0.8;
  const full = (r: number, c: number) => s.blocks[r][c] !== null || s.spirits.some((x) => x.row === r && x.col === c);
  for (let r = 0; r < rows; r++) {
    const n = Array.from({ length: cols }, (_, c) => full(r, c)).filter(Boolean).length;
    score += (n * n) / 6 - n * 0.9;
  }
  return score - validPlacements(s).filter((v, i) => s.hand[i] && v.length === 0).length * 40;
}

function choose(s: GameState, bad: boolean): Action {
  if (s.status === 'picking') {
    // Next to an owned charm when possible, so that links come up.
    const rows = openCharmLines(s).filter((l) => l.axis === 'row' && l.index >= 3 && l.index <= 7);
    const near = rows.filter((l) => s.charms.some((c) => c.line?.axis === 'row' && Math.abs(c.line.index - l.index) === 1));
    const lines = near.length > 0 ? near : rows;
    return { type: 'pickCharm', offer: Math.floor(random() * s.offers.length), line: lines[Math.floor(random() * lines.length)] };
  }
  const options: Action[] = [];
  if (isGaugeReady(s)) {
    for (const sp of s.spirits) options.push({ type: 'useGauge', axis: 'row', index: sp.row });
    if (options.length === 0) for (let i = 0; i < s.rules.rows; i++) if (s.blocks[i].some((b) => b)) options.push({ type: 'useGauge', axis: 'row', index: i });
  }
  validPlacements(s).forEach((cells, slot) => cells.forEach((c) => options.push({ type: 'place', slot: slot as 0 | 1 | 2, ...c })));
  const score = (a: Action) => (bad ? -1 : 1) * value(step(s, a).state) + random() * 6;
  return options.map((a) => ({ a, v: score(a) })).sort((x, y) => y.v - x.v)[0].a;
}

interface Plan {
  night: Night;
  rules: Partial<Rules>;
  actions: Action[];
  events: GameEvent[];
}

/** Searches for a game that ends as wanted. */
function plan(night: Night, rules: Partial<Rules>, bad: boolean, good: (end: GameState, events: GameEvent[]) => boolean, tries = 60): Plan | null {
  for (let i = 0; i < tries; i++) {
    let s = createGame(night, rules, CONTENT);
    const actions: Action[] = [];
    const events: GameEvent[] = [];
    while ((s.status === 'playing' || s.status === 'picking') && actions.length < 120) {
      const a = choose(s, bad);
      const r = step(s, a);
      assert.equal(r.error, undefined);
      actions.push(a);
      events.push(...r.events);
      s = r.state;
    }
    if (good(s, events)) return { night, rules, actions, events };
  }
  return null;
}

const linkedFire = (events: GameEvent[]) => events.some((e) => e.type === 'charmFired' && e.linked);
/** A linked fire in the clear that a placement itself makes, not in a trap later that turn. */
const linkedByPlacing = (events: GameEvent[]) =>
  events.some((e, i) => {
    if (e.type !== 'linesCleared' || e.source !== 'place') return false;
    const end = events.findIndex((x, j) => j > i && !['spiritBanished', 'charmFired', 'spiritFrozen', 'coinsChanged', 'gaugeChanged', 'shieldChanged', 'peekChanged'].includes(x.type));
    return linkedFire(events.slice(i, end < 0 ? undefined : end));
  });

// ---- Driving the page ----

const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch();
const problems: string[] = [];
let shots = 0;

async function open(options: { width?: number; height?: number; touch?: boolean; init?: string } = {}) {
  const { width = 390, height = 844, touch = true, init } = options;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2 });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('pageerror', (e: Error) => problems.push(`page error: ${e.message}`));
  page.on('console', (m: any) => ['error', 'warning'].includes(m.type()) && problems.push(`console ${m.type()}: ${m.text()}`));
  page.on('request', (r: any) => !r.url().startsWith(url) && !r.url().startsWith('data:') && problems.push(`outside request: ${r.url()}`));
  await page.goto(url);
  const cdp = await context.newCDPSession(page);
  const touchTo = (type: string, x?: number, y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  const tap = async (selector: string, times = 1) => {
    for (let i = 0; i < times; i++) await page.locator(selector).first().tap();
  };
  const shot = async (name: string) => {
    await page.waitForTimeout(220); // Let overlays fade in.
    await page.screenshot({ path: join(SHOTS, `${String(++shots).padStart(2, '0')}-${name}.png`) });
  };
  const state = (): Promise<GameState> => page.evaluate('window.__soto.state');
  const idle = () => page.waitForFunction('!window.__soto.busy');

  /** Drags a piece by touch and stops above the board, before letting go. */
  const hold = async (a: Action & { type: 'place' }) => {
    // Read in one go: the hand is redrawn right after the first layout.
    const box = await page.evaluate(`document.querySelector('.slot[data-slot="${a.slot}"]').getBoundingClientRect().toJSON()`);
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const to = await page.evaluate(`window.__soto.touchPoint(${a.slot},${a.row},${a.col})`);
    await touchTo('touchStart', from.x, from.y);
    for (let i = 1; i <= 4; i++) await touchTo('touchMove', from.x + ((to.x - from.x) * i) / 4, from.y + ((to.y - from.y) * i) / 4);
  };
  const perform = async (a: Action) => {
    if (a.type === 'place') {
      await hold(a);
      await touchTo('touchEnd');
    } else if (a.type === 'useGauge') {
      await tap('.tool.gauge');
      await tap(`[data-line="${a.axis}${a.index}"]`);
    } else if (a.type === 'pickCharm') {
      await tap(`[data-offer="${a.offer}"]`);
      if (a.line && (await page.locator('.handle').count())) {
        await tap(`[data-line="${a.line.axis}${a.line.index}"]`);
        await tap('.prompt .btn.main');
      }
    } else if (a.type === 'continue') await tap('.continue');
    else if (a.type === 'undo') await tap('.tool.undo');
    else await tap('.reroll');
  };
  return { page, context, touchTo, tap, shot, state, idle, hold, perform };
}
type Tab = Awaited<ReturnType<typeof open>>;

/** Set by a `before` hook that already made the move itself. */
let performed = false;

/** Performs actions by touch and checks the page agrees with the engine each time. */
async function follow(tab: Tab, start: GameState, actions: Action[], before?: (a: Action, s: GameState, i: number) => Promise<void>, played = 0) {
  let s = start;
  for (const [i, a] of actions.entries()) {
    await before?.(a, s, i);
    if (performed) performed = false;
    else await tab.perform(a);
    s = step(s, a).state;
    await tab.page.waitForFunction(`window.__soto.session?.actions.length >= ${i + 1 + played}`, null, { timeout: 5000 });
    await tab.idle();
    assert.deepEqual(await tab.state(), JSON.parse(JSON.stringify(s)), `state after ${JSON.stringify(a)}`);
  }
  return s;
}

/** Nothing on screen may be cut off or need scrolling. */
async function checkFit(tab: Tab, label: string) {
  const bad: string[] = await tab.page.evaluate(`(() => {
    const app = document.querySelector('#app').getBoundingClientRect();
    const out = [];
    for (const el of document.querySelectorAll('.hud > *, .pill, .tool, .next, .slot, .cell, .gate, .marker, .slip, .box, .box .btn, .prompt')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < app.left - 1 || r.right > app.right + 1 || r.top < app.top - 1 || r.bottom > app.bottom + 1)) out.push(el.className);
    }
    const stage = document.querySelector('.stage')?.getBoundingClientRect(), board = document.querySelector('.board')?.getBoundingClientRect();
    if (stage && (board.top < stage.top - 1 || board.bottom > stage.bottom + 1)) out.push('board taller than its space');
    if (document.documentElement.scrollHeight > innerHeight) out.push('page scrolls');
    return out;
  })()`);
  assert.deepEqual(bad, [], `${label}: cut off`);
}

const ok = (text: string) => console.log(`  ok  ${text}`);

try {
  const longNight = NIGHTS.find((n) => n.watches.length === 3 && n.charms.length > 0) ?? NIGHTS[NIGHTS.length - 1];

  // 1. First launch, list, prep, a whole night by touch.
  let win: Plan | null = null;
  for (const rules of [{}, { targetScale: 0.75 }, { targetScale: 0.5 }] as Partial<Rules>[]) {
    win ??= plan(longNight, rules, false, (end, ev) => end.status === 'won' && linkedByPlacing(ev) && ev.some((e) => e.type === 'linesCleared' && e.source === 'gauge'));
  }
  assert.ok(win, 'found no winning game to play');
  const tab = await open();
  await tab.shot('first-launch-help');
  await tab.tap('.help .btn.main');
  await tab.shot('list');
  if (Object.keys(win.rules).length) await tab.page.evaluate(`localStorage.setItem('soto.prefs', '${JSON.stringify({ rules: win.rules, helpSeen: true })}')`).then(() => tab.page.reload());
  assert.equal(await tab.page.locator('.night').count(), NIGHTS.length);
  await tab.tap(`[data-night="${win.night.id}"]`);
  await tab.shot('prep');
  await tab.tap('.start');
  const first = createGame(win.night, win.rules, CONTENT);
  assert.deepEqual(await tab.state(), first);
  await checkFit(tab, '390x844');

  // The night opens with a pick, over a board that shows what is standing there.
  assert.equal(first.status, 'picking');
  assert.equal(await tab.page.locator('.spirit').count(), first.spirits.length);
  assert.ok(first.spirits.length > 0);
  await tab.shot('opening-pick');
  const opening = win.actions[0] as Action & { type: 'pickCharm' };
  await tab.tap(`[data-offer="${opening.offer}"]`);
  await tab.shot('opening-line');
  await checkFit(tab, 'opening line');
  await tab.tap('.prompt .btn');
  await tab.perform(opening);
  const opened = step(first, opening).state;
  await tab.idle();
  assert.deepEqual(await tab.state(), JSON.parse(JSON.stringify(opened)));
  ok('opening pick with the starting board in view');

  // A drop outside the board, or where nothing fits, changes nothing.
  await tab.touchTo('touchStart', 70, 780);
  await tab.touchTo('touchMove', 200, 700);
  await tab.touchTo('touchMove', 200, 30);
  await tab.touchTo('touchEnd');
  await tab.page.waitForTimeout(250);
  assert.deepEqual(await tab.state(), JSON.parse(JSON.stringify(opened)));
  assert.equal(await tab.page.locator('.ghost').count(), 0);
  ok('a drop outside the board returns the piece');

  const seen = new Set<string>();
  const once = async (name: string, take: () => Promise<unknown>) => {
    if (seen.has(name)) return;
    seen.add(name);
    await take();
  };
  const half = Math.floor(win.actions.length / 2);
  await follow(tab, opened, win.actions.slice(1), async (a, s, i) => {
    if (i === 6) await tab.shot('mid-game');
    if (i === half) {
      await tab.page.reload();
      assert.deepEqual(await tab.state(), JSON.parse(JSON.stringify(s)), 'state after reload');
      if (await tab.page.locator('.help').count()) assert.fail('help shown again');
      await tab.shot('resumed');
      ok('reload in mid-game resumes');
    }
    if (a.type === 'pickCharm') {
      await once('pick', async () => {
        await tab.shot('charm-pick');
        await checkFit(tab, 'charm pick');
        await tab.tap(`[data-offer="${a.offer}"]`);
        assert.ok((await tab.page.locator('.handle.linked').count()) > 0, 'lines that link are marked');
        await tab.shot('charm-line');
        await tab.tap(`[data-line="${a.line!.axis}${a.line!.index}"]`);
        await tab.shot('charm-line-chosen');
        await checkFit(tab, 'charm line');
        await tab.tap('.prompt .btn');
      });
    }
    if (a.type === 'useGauge') {
      await once('gauge', async () => {
        await tab.shot('gauge-ready');
        await tab.tap('.tool.gauge');
        await tab.shot('gauge-choose');
        await tab.tap('.prompt .btn');
        assert.equal(await tab.page.locator('.handle').count(), 0, 'gauge mode can be cancelled');
      });
    }
    if (a.type === 'place') {
      const { events } = step(s, a);
      if (linkedByPlacing(events)) {
        await once('linked', async () => {
          assert.ok((await tab.page.locator('.tie').count()) > 0, 'linked charms are tied together');
          await tab.hold(a);
          assert.ok((await tab.page.locator('.slip.lit.linked').count()) > 0, 'linked charms light up in the preview');
          await tab.shot('drag-preview-linked');
          await tab.touchTo('touchCancel');
          await tab.page.waitForTimeout(250);
          // A spark must travel along the link while the move plays.
          await tab.page.evaluate(`new MutationObserver((list) => {
            for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('spark')) window.__spark = true;
          }).observe(document.querySelector('.slips'), { childList: true })`);
          await tab.perform(a);
          for (let n = 1; n <= 8; n++) {
            await tab.page.waitForTimeout(60);
            await tab.page.screenshot({ path: join(SHOTS, `linked-fire-${n}.png`) });
          }
          await tab.idle();
          assert.ok(await tab.page.evaluate('window.__spark === true'), 'a linked fire plays as a chain');
          performed = true;
        });
      }
      if (performed) return;
      const clears = events[1]?.type === 'linesCleared' && events[2]?.type === 'spiritBanished';
      if (clears) {
        await once('clear', async () => {
          await tab.hold(a);
          assert.ok((await tab.page.locator('.line.will').count()) > 0, 'clearing lines are highlighted');
          assert.ok((await tab.page.locator('.doomed').count()) > 0, 'banished spirits are marked');
          await tab.shot('drag-preview-clear');
          await tab.touchTo('touchCancel');
          await tab.page.waitForTimeout(250);
          assert.deepEqual(await tab.state(), JSON.parse(JSON.stringify(s)), 'a cancelled touch changes nothing');
        });
      }
    }
  }, 1);
  assert.ok(seen.has('linked') && seen.has('clear') && seen.has('pick') && seen.has('gauge'), `seen: ${[...seen]}`);
  await tab.shot('win');
  await checkFit(tab, 'win');
  ok(`won ${win.night.name} with ${win.actions.length} touch actions${win.rules.targetScale ? ` at ${win.rules.targetScale}× targets` : ""} (clear with a spirit, linked charms, gauge)`);
  await tab.tap('.win .row .btn');
  assert.equal(await tab.page.locator('.night em').count(), 1);
  assert.equal(await tab.page.locator('.resume').count(), 0);
  await tab.context.close();

  // 2. Losing at the gate, reloading on the fail screen, continuing, undoing.
  const lastNight = NIGHTS[NIGHTS.length - 1];
  const lose = plan(lastNight, {}, true, (end) => end.failReason === 'gate')!;
  assert.ok(lose, 'found no losing game');
  const small = await open({ width: 360, height: 640 });
  await small.tap('.help .btn.main');
  await small.tap(`[data-night="${lose.night.id}"]`);
  await small.shot('prep-360x640');
  await small.tap('.start');
  await checkFit(small, '360x640');
  await small.shot('opening-pick-360x640');
  await small.tap('[data-offer="0"]');
  await small.shot('opening-line-360x640');
  await checkFit(small, 'opening line 360x640');
  await small.tap('.prompt .btn');
  let s = await follow(small, createGame(lose.night, {}, CONTENT), lose.actions.slice(0, 3));
  await small.perform({ type: 'undo' });
  s = step(s, { type: 'undo' }).state;
  await small.idle();
  assert.deepEqual(await small.state(), JSON.parse(JSON.stringify(s)));
  ok('undo');
  await small.page.evaluate('window.__soto.setTempo(0)');
  let steps = 0;
  for (; s.status !== 'failed' && steps < 150; steps++) {
    const a = choose(s, true);
    await small.perform(a);
    s = step(s, a).state;
    await small.page.waitForFunction(`window.__soto.session.actions.length === ${steps + 5}`);
    await small.idle();
  }
  assert.equal(s.status, 'failed');
  await small.page.waitForTimeout(400);
  await small.shot('fail-360x640');
  await checkFit(small, 'fail 360x640');
  assert.ok(
    await small.page.evaluate(`document.querySelector('.gate').getBoundingClientRect().bottom <= document.querySelector('.fail').getBoundingClientRect().top`),
    'the whole board stays in view on the fail overlay',
  );
  await small.page.reload();
  assert.equal(await small.page.locator('.fail').count(), 1, 'a failed game resumes on the fail overlay');
  await small.perform({ type: 'continue' });
  s = step(s, { type: 'continue' }).state;
  await small.idle();
  assert.deepEqual(await small.state(), JSON.parse(JSON.stringify(s)));
  await small.page.waitForTimeout(400);
  await small.shot('continued-360x640');
  ok(`lost ${lastNight.name}`);
  ok('lose, reload on the fail overlay, continue');
  await small.context.close();

  // 3. The experiment panel, equipped charms, no storage, the host's reload hook.
  const none = await open({
    // A string, because compiled functions refer to helpers the page does not have.
    init: `
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
      window.claude = { hot: { ready: (f) => f({}), snapshot: (f) => { window.__take = f; } } };
    `,
  });
  await none.tap('.help .btn.main');
  await none.tap('.row .btn:last-child');
  await none.page.locator('[data-rule="charmMode"] select').selectOption('equipped');
  for (let i = 0; i < 3; i++) await none.tap('[data-rule="targetScale"] .icon:last-child ~ .icon, [data-rule="targetScale"] .icon:first-child');
  await none.tap('[data-rule="gaugeMax"] .icon:first-child', 8);
  await none.shot('lab');
  await checkFit(none, 'lab');
  await none.tap('.lab .row .btn:last-child');
  const rules: Partial<Rules> = { charmMode: 'equipped', targetScale: 0.25, gaugeMax: 2 };
  const equipped = plan(longNight, rules, false, (end) => end.status === 'won')!;
  await none.tap(`[data-night="${longNight.id}"]`);
  await none.shot('prep-with-overrides');
  await none.tap('.start');
  const picked = equipped.actions.findIndex((a, i) => i > 0 && a.type === 'pickCharm');
  const mid = await follow(none, createGame(longNight, rules, CONTENT), equipped.actions.slice(0, picked + 1));
  assert.equal(await none.page.locator('.owned .chip').count(), 2);
  await none.shot('equipped');
  const kept = await none.page.evaluate('window.__take()');
  assert.deepEqual(kept.save.state, JSON.parse(JSON.stringify(mid)));
  ok('experiment panel, one-tap charms, blocked storage, reload hook');
  await none.tap('.icon.menu');
  await none.shot('menu');
  await none.tap('.menusheet .btn:nth-of-type(4)');
  assert.equal(await none.page.locator('.help .combos li').count(), 2, 'help lists the combinations that apply');
  await none.shot('help-in-game');
  await none.context.close();

  const kidnap = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await kidnap.addInitScript(`window.claude = { hot: { ready: (f) => f(${JSON.stringify(kept)}), snapshot() {} } }`);
  const wide = await kidnap.newPage();
  await wide.goto(url);
  assert.deepEqual(await wide.evaluate('window.__soto.state'), kept.save.state, 'resumes from the host snapshot');
  // One placement with the mouse.
  const slot = await wide.locator('.slot .piece').first().boundingBox();
  await wide.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2);
  await wide.mouse.down();
  const cells = validPlacements(mid)[mid.hand.findIndex((p, i) => p && validPlacements(mid)[i].length > 0)];
  const target = await wide.locator('.cell').nth(cells[0].row * mid.rules.cols + cells[0].col).boundingBox();
  await wide.mouse.move(target.x + 30, target.y + 60, { steps: 6 });
  await wide.screenshot({ path: join(SHOTS, `${++shots}-desktop-mouse-drag.png`) });
  await wide.mouse.up();
  await wide.waitForFunction('!window.__soto.busy');
  ok('desktop window resumes from the host snapshot');

  assert.deepEqual(problems, []);
  console.log(`smoke passed · screenshots in ${SHOTS}`);
} finally {
  await browser.close();
  await server.close();
}
