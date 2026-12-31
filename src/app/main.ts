import './style.css';
import { FIRST_LINE, LEVELS, PAIR_NAMES, pairName } from '../content';
import { burned, createGame, explain, firstRoom, LINE, peeled, reaches, replay, roomCount, roomsOf, shapesOf, standing, step, toBurn, weakestLine, type GameState, type Kind, type Lit } from '../core';
import { Sound } from './audio';
import { button, h } from './dom';
import { Fx } from './fx';
import { BACK, FLAME, GEAR, HAND, KITE, LOG, MAGPIE, pictogram, RESTART } from './icons';
import { Stage, type Laid } from './stage';
import { fresh, loadSave, writeSave } from './store';
import { S } from './strings';
import { luck } from './strip';
import { hand, Tray } from './tray';

/** Losses on one level after which the magpie brings a talisman. */
const HELP = 3;
/** Every level lights this many of the twelve lights of the house. */
const LIGHTS = 12 / LEVELS.length;
/** The first level where talismans alone are not enough. */
const FIRST_GOAL = 3;

const root = document.getElementById('app')!;
const sound = new Sound();
const fx = new Fx();
const tray = new Tray(lay);
const stage = new Stage(root, fx, sound, takeBack, showGoal);
const panel = h('div.panel', { hidden: true });
const sheet = h('div.sheet', { hidden: true });
const hud = h('header.hud');
const banner = h('div.banner', { hidden: true });
/** Said once, right under the goal. */
const note = h('p.note', { hidden: true });
const skip = h('div.skip', { hidden: true }, h('span', { svg: HAND }), S.skip);
const kite = h('div.kite', { svg: KITE, hidden: true });
const lamp = button('light', null, light);
const undo = button('tool.undo', null, takeBackLine);
const log = button('tool.log', null, openLog, { 'aria-label': S.log });
stage.gate.append(lamp);
const lower = h('div.lower', null, h('div.band', null, undo, stage.strip.el, log), stage.gate, tray.el, panel);
root.append(h('div.world', null, hud, stage.scene, lower), stage.flash, kite, fx.el, note, skip, banner, sheet);

let save = loadSave();
let state: GameState;
/** The line on the gate, and the room it is for. */
let line: number[] = [];
let room = 0;
/** What the player did while a line was still burning: it is hurried along, and this follows. */
let waiting: (() => void)[] = [];
sound.muted = !save.sound;

const many = (): boolean => roomCount(state.def) > 1;
const all = () => createGame(state.def, { gift: state.gift }).tray;
const helped = (): boolean => (save.losses[save.level] ?? 0) >= HELP;
const lights = (): number => Math.max(0, ...save.cleared);
const store = (): void => {
  save.lines = state.lines.map(({ room, ids }) => ({ room, ids }));
  save.undos = state.undos;
  save.gift = state.gift;
  writeSave(save);
};

/** Opens a level from the start, or goes on with the one that was saved. */
function open(level: number, resume = false): void {
  save.level = level;
  const start = createGame(LEVELS[level - 1]!, { gift: resume ? save.gift : helped() });
  state = resume ? { ...replay(start, save.lines), undos: save.undos } : start;
  store();
  sheet.hidden = kite.hidden = skip.hidden = true;
  note.hidden = save.told.goal === true || state.lines.length > 0 || level !== FIRST_GOAL;
  // The house makes room for it, and stays where it is once the line has gone.
  stage.scene.classList.toggle('noted', !note.hidden);
  note.textContent = S.goalNote;
  show(!state.lines.length);
  if (!state.lines.length && state.gift) announce(S.brought);
  if (state.status === 'lost') lost(false);
}

/** Puts the whole state on the page, at rest. */
function show(enter: boolean, onGate: number[] = [], at = firstRoom(state)): void {
  waiting = [];
  line = onGate;
  room = at;
  panel.hidden = true;
  lower.classList.remove('covered', 'told');
  drawHud();
  stage.show(state, Math.min(lights(), state.def.id - 1) * LIGHTS, enter);
  draw();
}

const kindOf = (id: number): Kind => all().find((t) => t.id === id)!.kind;
/** The next step of the very first line, for the hand to point at. */
function guide(): number | 'light' | null {
  if (state.def.id !== 1 || state.lines.length || save.cleared.includes(1)) return null;
  return line.every((id, i) => id === FIRST_LINE[i]) ? (FIRST_LINE[line.length] ?? 'light') : cold() ? null : 'light';
}
/** Why the line cannot be lit; null when it can. */
const cold = (): string | null => {
  if (!line.length) return S.empty;
  const kind = kindOf(line[0]!);
  if (reaches(state, room, kind)) return null;
  return state.tags.some((t, c) => t === kind && roomsOf(state.def)[c] === room) ? S.buried(kind) : S.noneHere(kind);
};

/** Everything the player composes: the tray, the line on the gate, the room, the light. `from` is where the newest talisman lay. */
function draw(from: DOMRect | null = null, keep = false): void {
  const step = guide();
  const kinds = line.map(kindOf);
  const shapes = shapesOf(kinds);
  const cards: Laid[] = line.map((id, i) => {
    const pair = shapes[i]!.length > 1;
    const known = pair && save.seen[[...shapes[i]!].sort().join('')];
    return { ...all().find((t) => t.id === id)!, shapes: shapes[i]!, label: !i ? S.first : !pair ? S.kinds[kinds[i]!]! : known ? pairName(shapes[i]!) : S.fresh };
  });
  tray.show(state, all(), line, typeof step === 'number' ? step : null);
  stage.select(room);
  stage.lay(cards, from);
  const why = cold();
  lamp.replaceChildren(h('i', { svg: FLAME }), h('span', null, S.light), ...(step === 'light' ? [hand()] : []));
  lamp.classList.toggle('ready', why === null);
  lamp.setAttribute('aria-disabled', String(why !== null));
  if (line.length && why) stage.strip.say(kindOf(line[0]!), why);
  else if (!keep) stage.strip.clear();
  undo.replaceChildren(h('i', { svg: BACK }), h('b', null, state.undos));
  undo.disabled = !state.undos || !state.lines.length;
  undo.setAttribute('aria-label', S.undo(state.undos));
  log.replaceChildren(h('i', { svg: LOG }), h('b', null, state.lines.length));
}

function announce(title: string): void {
  banner.replaceChildren(h('b', null, title));
  banner.hidden = false;
  banner.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'none', offset: 0.82 }, { opacity: 0, transform: 'none' }], { duration: 1700 }).onfinish = () => (banner.hidden = true);
}

/** Now, or as soon as the line that is burning has been hurried to its end. */
function soon(act: () => void): void {
  sound.unlock();
  if (!stage.busy) return act();
  waiting.push(act);
  stage.hurry();
}

function lay(id: number): void {
  const from = tray.at(id);
  soon(() => {
    if (state.status !== 'playing' || line.includes(id) || !state.tray.some((t) => t.id === id)) return;
    if (line.length === LINE) {
      stage.strip.say(null, S.fullLine);
      sound.smoulder();
      return;
    }
    line = [...line, id];
    sound.tap();
    stage.point([]);
    hideNote();
    draw(from);
  });
}
function takeBack(id: number): void {
  soon(() => {
    line = line.filter((x) => x !== id);
    sound.tap();
    draw();
  });
}
function choose(at: number): void {
  if (at === room || !standing(state, at) || state.status !== 'playing') return;
  room = at;
  sound.tap();
  stage.point([]);
  draw();
}
function hideNote(): void {
  if (note.hidden) return;
  note.hidden = true;
  save.told.goal = true;
}

function light(): void {
  soon(() => {
    if (state.status !== 'playing') return;
    const why = cold();
    if (why) {
      stage.strip.say(line.length ? kindOf(line[0]!) : null, why);
      sound.smoulder();
      return;
    }
    const result = step(state, { type: 'light', room, ids: line });
    state = result.state;
    lamp.classList.remove('ready');
    lamp.querySelector('.hint')?.remove();
    const id = state.def.id;
    if (state.status === 'won') {
      // Settled now, not when the last tag has landed: closing the page mid-animation loses nothing.
      if (!save.cleared.includes(id)) save.cleared.push(id);
      delete save.losses[id];
      save.best[id] = Math.max(save.best[id] ?? 0, state.tray.length);
    } else if (state.status === 'lost') save.losses[id] = (save.losses[id] ?? 0) + 1;
    if (line.length > 1 && !save.told.skip) {
      save.told.skip = true;
      hintSkip();
    }
    const of = state;
    stage.play(state, result.events, sight, () => {
      if (of !== state) return;
      line = [];
      if (!standing(state, room)) room = firstRoom(state);
      // What the strip says about the line stays there until the next touch.
      draw(null, true);
      if (state.status === 'lost') lost(true);
      else if (state.status === 'won') {
        stage.win(LIGHTS);
        setTimeout(id === LEVELS.length ? finale : won, 650, state);
      }
      const next = waiting;
      waiting = [];
      next.forEach((act) => act());
    });
    store();
  });
}
/** The line just undone lies on the gate again, to be changed. */
function takeBackLine(): void {
  soon(() => {
    const last = state.lines.at(-1);
    const result = step(state, { type: 'undo' });
    if (!last || result.error) return;
    state = result.state;
    store();
    sound.back();
    show(false, last.ids, last.room);
    stage.board.animate([{ filter: 'brightness(1.9) saturate(.3)' }, { filter: 'none' }], { duration: 420 });
  });
}

/** While the first chain ever is playing: it need not be sat through. */
function hintSkip(): void {
  const wait = setInterval(() => {
    if (stage.chaining) skip.hidden = false;
    else if (!skip.hidden || !stage.busy) {
      skip.hidden = true;
      clearInterval(wait);
    }
  }, 60);
}

/** How often this fire has been seen before now. A pair seen once is in the notebook. */
function sight(shapes: Kind[]): number {
  const key = [...shapes].sort().join('');
  const n = save.seen[key] ?? 0;
  save.seen[key] = n + 1;
  return n;
}

function cover(...children: (HTMLElement | null)[]): void {
  panel.replaceChildren(...children.filter((c) => c !== null));
  panel.hidden = false;
  lower.classList.add('covered');
}

/** One line of the history: room, talismans in order, pairs by name, what it peeled and burned, what it lost. */
function row(l: Lit, mark: Kind | null, weak: boolean): HTMLElement {
  const names = l.links.flatMap((k) => (k.shapes.length > 1 ? [pairName(k.shapes)] : []));
  return h(
    `div.lit${mark !== null && l.links.some((k) => k.kind === mark) ? '.marked' : ''}`,
    { 'aria-label': S.room(l.room, many()) },
    many() ? h('b.no', null, l.room + 1) : null,
    h('span.who', null, ...l.links.map((k) => {
      const spare = k.share - k.peeled;
      return h(`span.one${k.kind === mark ? '.hot' : ''}`, null, luck(k.kind), spare ? h('em', null, `-${spare}`) : null);
    })),
    h('span.names', null, ...(weak ? [h('b.weak', null, S.weakest)] : []), names.join(' · '), l.broke === null ? null : h('span.cut', null, S.broke(l.broke))),
    h('span.did', null, h('span', { 'aria-label': S.logHead[0] }, h('i', { svg: HAND }), peeled(l)), h('span.hot', { 'aria-label': S.logHead[1] }, h('i', { svg: FLAME }), burned(l))),
  );
}

function openLog(): void {
  const weak = weakestLine(state.lines);
  page(
    h('h2', null, S.log),
    state.lines.length ? h('div.rows', null, ...state.lines.map((l, i) => row(l, null, i === weak))) : h('p', null, S.logEmpty),
    button('go.small', S.close, () => void (sheet.hidden = true)),
  );
}

function won(of: GameState): void {
  if (of !== state) return;
  const n = state.def.id;
  cover(dots(n), h('h2', null, S.won[n - 1]!), ...praise(), button('go', S.next, () => open(n + 1)));
}
/** The strongest line of the level, and the talismans that were not needed. */
function praise(): HTMLElement[] {
  const top = state.lines.reduce((a, b) => (burned(b) > burned(a) ? b : a));
  const n = state.tray.length;
  return [
    ...(burned(top) ? [h('p', null, S.strongest), h('div.rows', null, row(top, null, false))] : []),
    ...(n ? [h('p.saved', null, S.saved(n, save.best[state.def.id] ?? 0))] : []),
  ];
}

const dots = (n: number): HTMLElement => h('div.dots', null, ...LEVELS.map((l) => h(`i${l.id <= n ? '.on' : ''}${l.id === n ? '.new' : ''}`)));

/** What is left, why nothing can take it, and where the talismans for it went. */
function lost(fanfare: boolean): void {
  if (fanfare) stage.lose();
  const why = explain(state);
  const total = why.left.reduce((n, l) => n + l.count, 0);
  stage.strip.clear();
  stage.point(state.tags.flatMap((t, c) => (t === why.kind ? [c] : [])));
  const comes = helped() && !state.gift;
  const retry = button(`go${state.undos ? '.plain' : ''}`, S.retry, () => open(state.def.id));
  cover(
    h('h2', null, S.left(total, why.left.length === 1 ? why.kind : null)),
    why.left.length > 1 ? h('div.rest', null, ...why.left.map((l) => h(`span${l.kind === why.kind ? '.hot' : ''}`, null, luck(l.kind), h('b', null, l.count)))) : null,
    h('p.why', null, S.lost(why.kind, why.count, why.rooms, why.spent, many()), ...why.sealed.slice(0, 1).map((x) => ` ${S.sealed(x.kind, x.cards, x.by)}`)),
    h('div.rows', null, ...state.lines.map((l, i) => row(l, why.kind, i === why.weakest))),
    comes ? h('p.help', null, h('i', { svg: MAGPIE }), S.magpie) : null,
    h('div.both', null, state.undos ? button('go', h('span', null, S.undoLong, h('small', null, S.undoNote(state.undos))), takeBackLine) : null, retry),
  );
  lower.classList.add('told');
  stage.layout();
  // The line that lost share of the colour in question, if there is one, is the one to look at.
  (panel.querySelector('.marked .hot em')?.closest('.lit') ?? panel.querySelector('.marked'))?.scrollIntoView({ block: 'center' });
}

/** The kite takes the bad luck away. */
function finale(of: GameState): void {
  if (of !== state) return;
  kite.hidden = false;
  kite.classList.remove('cut');
  void kite.offsetWidth;
  setTimeout(() => {
    kite.classList.add('cut');
    sound.kite();
  }, 1300);
  setTimeout(() => {
    if (of !== state) return;
    kite.hidden = true;
    cover(dots(LEVELS.length), h('h2', null, S.finale), h('p', null, S.finaleNote), ...praise(), button('go', S.pick, openSheet));
  }, 4300);
}

const goal = h('div.goal', { hidden: true });
/** 불로 태울 액: how many tags still have to burn, as seen on screen. */
function showGoal(left: number): void {
  const had = goal.dataset.left;
  goal.hidden = toBurn(createGame(state.def, { gift: state.gift })) === 0;
  if (had === String(left)) return;
  goal.dataset.left = String(left);
  goal.classList.toggle('met', left === 0);
  goal.replaceChildren(h('i', { svg: FLAME }), h('span', null, S.goal), h('b', null, left || '✓'));
  // It goes up when a talisman leaves with some of its share unused.
  const up = had !== undefined && left > Number(had);
  if (had !== undefined) goal.lastElementChild!.animate([{ transform: `scale(${up ? 1.7 : 1.25})`, color: up ? '#ff6a4a' : '#fff3c4' }, { transform: 'none' }], { duration: up ? 700 : 180 });
}

function drawHud(): void {
  const id = state.def.id;
  const icon = (svg: string, label: string, act: () => void) => button('icon', h('i', { svg }), act, { 'aria-label': label });
  hud.replaceChildren(h('b.level', null, S.level(id)), h('span.space', null, goal), icon(RESTART, S.restart, () => open(id)), icon(GEAR, S.settings, openSheet));
}

/** 조합 수첩: the ten pairs; the ones not seen yet are only shadows. */
function book(): HTMLElement[] {
  const keys = Object.keys(PAIR_NAMES);
  const known = keys.filter((k) => save.seen[k]);
  return [
    h('h2', null, S.book, h('small', null, S.bookNote(known.length))),
    h(
      'div.book',
      null,
      ...keys.map((key) => {
        const [a, b] = [...key].map(Number) as [Kind, Kind];
        const seen = known.includes(key);
        return h(`div.entry${seen ? '' : '.dark'}`, { 'data-pair': key, 'aria-label': seen ? PAIR_NAMES[key] : S.unknown }, h('span.two', null, luck(a), luck(b)), h('span.pic', { svg: pictogram([a, b]) }), h('b', null, seen ? PAIR_NAMES[key] : '?'));
      }),
    ),
  ];
}

function page(...children: (HTMLElement | null)[]): void {
  sheet.replaceChildren(h('div.shade', { onclick: () => (sheet.hidden = true) }), h('div.box', null, ...children));
  sheet.hidden = false;
}

function openSheet(): void {
  const reach = Math.min(LEVELS.length, lights() + 1);
  let sure = false;
  const wipe = button('quiet', S.wipe, () => {
    if (!sure) {
      sure = true;
      wipe.textContent = S.wipeSure;
      return;
    }
    save = { ...fresh(), sound: save.sound };
    open(1);
  });
  const noise = button('quiet.sound', save.sound ? S.soundOn : S.soundOff, () => {
    save.sound = !save.sound;
    sound.muted = !save.sound;
    sound.unlock();
    sound.tap();
    writeSave(save);
    noise.textContent = save.sound ? S.soundOn : S.soundOff;
  });
  page(
    ...book(),
    h('h2', null, S.pick),
    h('div.levels', null, ...LEVELS.map((l) => button(`pick${save.cleared.includes(l.id) ? '.done' : ''}${l.id === state.def.id ? '.now' : ''}`, l.id, () => open(l.id), { 'data-level': l.id, disabled: l.id > reach }))),
    h('div.row', null, wipe, noise, button('go.small', S.close, () => void (sheet.hidden = true))),
  );
}

// Tapping the house hurries a line along; with nothing burning it picks a room.
stage.scene.addEventListener('pointerdown', (e) => {
  if (stage.busy) return stage.hurry();
  const at = stage.roomAt(e.clientX, e.clientY);
  if (at !== null) choose(at);
});
window.addEventListener('resize', () => stage.layout());
for (const type of ['pointerup', 'click'] as const) window.addEventListener(type, () => sound.unlock(), { passive: true });
document.addEventListener('contextmenu', (e) => e.preventDefault());

if (!LEVELS[save.level - 1]) save = fresh();
open(save.level, true);
// Closed between winning and the next level: go on from there.
if (state!.status === 'won') open(Math.min(LEVELS.length, save.level + 1));
requestAnimationFrame(() => stage.layout());

declare global {
  interface Window {
    /** For the smoke test. */
    __soto: { readonly state: GameState; readonly busy: boolean; readonly line: readonly number[]; readonly room: number };
  }
}
window.__soto = {
  get state() { return state; },
  get busy() { return stage.busy; },
  get line() { return line; },
  get room() { return room; },
};
