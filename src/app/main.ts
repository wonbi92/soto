import './style.css';
import { LEVELS, PAIR_NAMES, STRONG } from '../content';
import { createGame, lossOf, replay, saved, SLOTS, step, toBurn, type GameEvent, type GameState, type Kind } from '../core';
import { Sound } from './audio';
import { button, h } from './dom';
import { Fx } from './fx';
import { FLAME, GEAR, HAND, KITE, MAGPIE, MUTED, pictogram, RESTART, SPEAKER } from './icons';
import { Lanes } from './lanes';
import { Stage } from './stage';
import { fresh, loadSave, writeSave } from './store';
import { S } from './strings';
import { luck } from './strip';

/** Losses on one level after which the magpie helps: with a slot when they were full, with a talisman when those ran out. */
const HELP = 3;

const root = document.getElementById('app')!;
const sound = new Sound();
const fx = new Fx();
const lanes = new Lanes(tap);
const stage = new Stage(root, fx, sound, { at: (l) => lanes.at(l), take: (l) => lanes.take(l), release: (l, paper, still) => lanes.release(l, paper, still) }, showGoal);
const panel = h('div.panel', { hidden: true });
const sheet = h('div.sheet', { hidden: true });
const hud = h('header.hud');
const banner = h('div.banner', { hidden: true });
/** The first level where talismans alone are not enough. */
const FIRST_GOAL = 4;
/** Said once, right under the goal. */
const note = h('p.note', { hidden: true });
const skip = h('div.skip', { hidden: true }, h('span', { svg: HAND }), S.skip);
const kite = h('div.kite', { svg: KITE, hidden: true });
const controls = h('div.controls', null, lanes.el, panel);
root.append(h('div.world', null, hud, stage.scene, stage.strip.el, stage.gate, controls), stage.flash, kite, fx.el, note, skip, banner, sheet);

let save = loadSave();
let state: GameState;
/** Ignitions of this attempt, for the line after a win. */
let fires = { n: 0, best: 0 };
sound.muted = !save.sound;

const help = () => ((save.losses[save.level] ?? 0) >= HELP ? save.why[save.level] : undefined);
const lights = (): number => Math.max(0, ...save.cleared);
const store = (): void => {
  save.taps = state.taps;
  save.slots = state.slots.length;
  save.gift = state.gift;
  if (state.rewound && state.status !== 'won') save.rewound[save.level] = true;
  writeSave(save);
};

/** Opens a level from the start, or goes on with the one that was saved. */
function open(level: number, resume = false): void {
  save.level = level;
  const { taps, slots, gift } = save;
  const start = createGame(LEVELS[level - 1]!, { rewound: save.rewound[level] ?? false, ...(resume ? { slots, gift } : { slots: help() === 'full' ? SLOTS + 1 : SLOTS, gift: help() === 'out' }) });
  state = resume ? replay(start, taps) : start;
  fires = { n: 0, best: 0 };
  store();
  panel.hidden = true;
  sheet.hidden = true;
  kite.hidden = true;
  controls.classList.remove('covered');
  skip.hidden = true;
  note.hidden = save.told.goal === true || state.taps.length > 0 || level !== FIRST_GOAL;
  // The house makes room for it, and stays where it is once the line has gone.
  stage.scene.classList.toggle('noted', !note.hidden);
  show(!state.taps.length);
  note.textContent = S.goalNote;
  if (!state.taps.length && state.gift) announce(S.brought, null);
  else if (!state.taps.length && STRONG.has(level)) announce(S.strong, S.strongNote);
  if (state.status === 'lost') lost(false);
}

function show(enter: boolean): void {
  drawHud();
  lanes.show(state, state.def.id === 1 && !state.taps.length && !save.cleared.includes(1) ? 0 : null);
  stage.show(state, Math.min(lights(), state.def.id <= lights() ? state.def.id - 1 : 12), enter);
}

function announce(title: string, note: string | null): void {
  banner.replaceChildren(h(note ? 'b' : 'b.long', null, title), note ? h('span', null, note) : '');
  banner.hidden = false;
  banner.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'none', offset: 0.82 }, { opacity: 0, transform: 'none' }], { duration: 1700 }).onfinish = () => (banner.hidden = true);
}

function tap(lane: number, from: DOMRect): void {
  sound.unlock();
  // The one tapped is about to be called by the fire anyway: no need to wait for it.
  if (lanes.pending(lane) || state.status !== 'playing') return stage.hurry();
  const result = step(state, { type: 'tap', lane });
  if (result.error) return;
  state = result.state;
  if (!note.hidden) {
    note.hidden = true;
    save.told.goal = true;
  }
  const lit = result.events.filter((e) => e.type === 'ignite').length;
  fires = { n: fires.n + lit, best: Math.max(fires.best, lit) };
  if (state.status === 'won') {
    // Settled now, not when the last tag has landed: closing the page mid-animation loses nothing.
    if (!save.cleared.includes(state.def.id)) save.cleared.push(state.def.id);
    delete save.losses[save.level];
    delete save.why[save.level];
    delete save.rewound[save.level];
    save.best[save.level] = Math.max(save.best[save.level] ?? 0, saved(state));
    if (state.def.id === LEVELS.length) save.card = true;
  } else if (state.status === 'lost') {
    save.losses[save.level] = (save.losses[save.level] ?? 0) + 1;
    save.why[save.level] = lossOf(state);
  }
  const chain = lanes.pending() || result.events.some((e) => e.type === 'join');
  lanes.tap(state, lane, chain);
  if (lit && !save.told.skip) {
    save.told.skip = true;
    hintSkip();
  }
  play(result.events, from, chain);
  store();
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

function play(events: GameEvent[], from: DOMRect, chain: boolean): void {
  stage.play(state, events, from, chain, sight, (outcome) => {
    if (outcome === 'lost') lost(true);
    else {
      stage.win();
      setTimeout(state.def.id === LEVELS.length ? finale : won, 650, state);
    }
  });
}

function cover(...children: (HTMLElement | null)[]): void {
  panel.replaceChildren(...children.filter((c) => c !== null));
  panel.hidden = false;
  controls.classList.add('covered');
}

function won(of: GameState): void {
  if (of !== state) return;
  const n = state.def.id;
  cover(
    dots(n),
    h('h2', null, S.won[n - 1]),
    fires.n ? h('p.fires', null, h('i', { svg: FLAME }), S.fires(fires.n, fires.best)) : null,
    save.best[save.level] ? h('p.saved', null, S.saved(saved(state), save.best[save.level]!)) : null,
    button('go', STRONG.has(n + 1) ? S.nextStrong : S.next, () => open(n + 1)),
  );
}

const dots = (n: number): HTMLElement => h('div.dots', null, ...LEVELS.map((l) => h(`i${l.id <= n ? '.on' : ''}${l.id === n ? '.new' : ''}`)));

function lost(fanfare: boolean): void {
  if (fanfare) stage.lose();
  const why = lossOf(state);
  // What the next try comes with; nothing new to say when it is the help just used.
  const comes = help() && (why === 'full' ? state.slots.length === SLOTS : !state.gift);
  cover(
    h('h2', null, S.lost[why]),
    h('p', null, why === 'out' ? S.lostOut(toBurn(state)) : state.slots.length > SLOTS ? S.lostNote5 : S.lostNote),
    comes ? h('p.help', null, h('i', { svg: MAGPIE }), S.magpie[why]) : null,
    h(
      'div.both',
      null,
      state.rewound ? null : button('go.soft', h('span', null, S.rewind, h('small', null, S.rewindNote)), rewind),
      button(`go${state.rewound || comes ? '' : '.plain'}`, S.retry, () => open(state.def.id)),
    ),
  );
}

function rewind(): void {
  const result = step(state, { type: 'rewind' });
  if (result.error) return;
  state = result.state;
  store();
  sound.back();
  panel.hidden = true;
  controls.classList.remove('covered');
  show(false);
  stage.board.animate([{ filter: 'brightness(1.9) saturate(.3)' }, { filter: 'none' }], { duration: 420 });
}

const card = (): HTMLElement =>
  h('div.card', null, h('span', { svg: KITE }), h('b', null, S.card));

/** The kite takes the bad luck away; one fixed card is left on the gate. */
function finale(of: GameState): void {
  if (of !== state) return;
  kite.hidden = false;
  kite.classList.remove('cut');
  void kite.offsetWidth;
  setTimeout(() => {
    kite.classList.add('cut');
    sound.kite();
    buzz2();
  }, 1300);
  setTimeout(() => {
    if (of !== state) return;
    kite.hidden = true;
    stage.slots.replaceChildren();
    stage.papers.replaceChildren(card());
    sound.thud();
    cover(dots(12), h('h2', null, S.finale), h('p', null, S.finaleNote), save.best[save.level] ? h('p.saved', null, S.saved(saved(state), save.best[save.level]!)) : null, button('go', S.pick, openSheet));
  }, 4300);
}
const buzz2 = (): void => void navigator.vibrate?.([15, 60, 15, 60, 40]);

const goal = h('div.goal', { hidden: true });
/** 불로 태울 액: how many tags still have to burn, as seen on screen. */
function showGoal(left: number): void {
  const had = goal.dataset.left;
  if (had === String(left)) return;
  goal.dataset.left = String(left);
  goal.hidden = toBurn(createGame(state.def, { gift: state.gift })) === 0;
  goal.classList.toggle('met', left === 0);
  goal.replaceChildren(h('i', { svg: FLAME }), h('span', null, S.goal), h('b', null, left || '✓'));
  if (had !== undefined) goal.lastElementChild!.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 180 });
}

function drawHud(): void {
  const id = state.def.id;
  const icon = (svg: string, label: string, act: () => void) => button('icon', h('i', { svg }), act, { 'aria-label': label });
  hud.replaceChildren(
    h(`b.level${STRONG.has(id) ? '.strong' : ''}`, null, S.level(id)),
    h('span.space', null, goal),
    icon(RESTART, S.restart, () => open(state.def.id)),
    icon(save.sound ? SPEAKER : MUTED, S.sound, () => setSound(!save.sound)),
    icon(GEAR, S.settings, openSheet),
  );
}

function setSound(on: boolean): void {
  save.sound = on;
  sound.muted = !on;
  sound.unlock();
  sound.tap();
  writeSave(save);
  drawHud();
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
  const close = (): void => void (sheet.hidden = true);
  sheet.replaceChildren(
    h('div.shade', { onclick: close }),
    h(
      'div.box',
      null,
      ...book(),
      h('h2', null, S.pick),
      h(
        'div.levels',
        null,
        ...LEVELS.map((l) =>
          button(`pick${save.cleared.includes(l.id) ? '.done' : ''}${l.id === state.def.id ? '.now' : ''}${STRONG.has(l.id) ? '.hard' : ''}`, l.id, () => open(l.id), { 'data-level': l.id, disabled: l.id > reach }),
        ),
      ),
      save.card ? h('div.kept', null, card(), h('span', null, S.cardNote)) : null,
      h('div.row', null, wipe, button('go.small', S.close, close)),
    ),
  );
  sheet.hidden = false;
}

// Tapping the house hurries a chain along.
stage.scene.addEventListener('pointerdown', () => stage.hurry());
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
    __soto: { readonly state: GameState; readonly busy: boolean };
  }
}
window.__soto = {
  get state() { return state; },
  get busy() { return stage.busy; },
};
