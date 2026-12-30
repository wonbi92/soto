import './style.css';
import { LEVELS, STRONG } from '../content';
import { createGame, replay, saved, SLOTS, step, type GameEvent, type GameState, type Mode } from '../core';
import { Sound } from './audio';
import { button, h } from './dom';
import { Fx } from './fx';
import { FLAME, GEAR, KITE, MAGPIE, MUTED, RESTART, SPEAKER } from './icons';
import { Lanes } from './lanes';
import { Stage } from './stage';
import { fresh, loadSave, writeSave } from './store';
import { S } from './strings';

/** Losses on one level after which the magpie lends a slot. */
const HELP = 3;

const root = document.getElementById('app')!;
const sound = new Sound();
const fx = new Fx();
const lanes = new Lanes(tap);
const stage = new Stage(root, fx, sound, (lane, paper) => lanes.release(lane, paper));
const panel = h('div.panel', { hidden: true });
const sheet = h('div.sheet', { hidden: true });
const hud = h('header.hud');
const banner = h('div.banner', { hidden: true });
const kite = h('div.kite', { svg: KITE, hidden: true });
const controls = h('div.controls', null, lanes.el, panel);
root.append(h('div.world', null, hud, stage.scene, stage.gate, controls), stage.flash, kite, fx.el, stage.callout, banner, sheet);

let save = loadSave();
let state: GameState;
/** Ignitions of this attempt, for the line after a win. */
let fires = { n: 0, best: 0 };
sound.muted = !save.sound;

/** Losses, the rewind and the best are kept per mode and level. */
const here = (): string => `${save.mode}-${save.level}`;
const helped = (): boolean => (save.losses[here()] ?? 0) >= HELP;
const lights = (): number => Math.max(0, ...save.cleared);
const store = (): void => {
  save.taps = state.taps;
  if (state.rewound && state.status !== 'won') save.rewound[here()] = true;
  writeSave(save);
};

/** Opens a level: from the start, or where the taps say. */
function open(level: number, taps: number[] = [], enter = true): void {
  save.level = level;
  const start = createGame(LEVELS[level - 1]!, { mode: save.mode, slots: helped() ? SLOTS + 1 : SLOTS, rewound: save.rewound[here()] ?? false });
  state = replay(start, taps);
  fires = { n: 0, best: 0 };
  store();
  panel.hidden = true;
  sheet.hidden = true;
  kite.hidden = true;
  controls.classList.remove('covered');
  show(enter);
  if (enter && STRONG.has(level) && !taps.length) announce();
  if (state.status === 'lost') lost(false);
}

function show(enter: boolean, moved: number | null = null): void {
  drawHud();
  lanes.show(state, moved, state.def.id === 1 && !state.taps.length && !save.cleared.includes(1) ? 0 : null);
  stage.show(state, Math.min(lights(), state.def.id <= lights() ? state.def.id - 1 : 12), enter);
}

function announce(): void {
  banner.replaceChildren(h('b', null, S.strong), h('span', null, S.strongNote));
  banner.hidden = false;
  banner.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'none', offset: 0.82 }, { opacity: 0, transform: 'none' }], { duration: 1700 }).onfinish = () => (banner.hidden = true);
}

function tap(lane: number, from: DOMRect): void {
  sound.unlock();
  const result = step(state, { type: 'tap', lane });
  if (result.error) return;
  state = result.state;
  const lit = result.events.filter((e) => e.type === 'ignite').length;
  fires = { n: fires.n + lit, best: Math.max(fires.best, lit) };
  if (state.status === 'won') {
    // Settled now, not when the last tag has landed: closing the page mid-animation loses nothing.
    if (!save.cleared.includes(state.def.id)) save.cleared.push(state.def.id);
    delete save.losses[here()];
    delete save.rewound[here()];
    save.best[here()] = Math.max(save.best[here()] ?? 0, saved(state));
    if (state.def.id === LEVELS.length) save.card = true;
  } else if (state.status === 'lost') save.losses[here()] = (save.losses[here()] ?? 0) + 1;
  store();
  lanes.show(state, lane, null);
  play(result.events, from);
}

function play(events: GameEvent[], from: DOMRect): void {
  stage.play(state, events, from, (outcome) => {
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
    save.mode !== 'off' && save.best[here()] ? h('p.saved', null, S.saved(saved(state), save.best[here()]!)) : null,
    button('go', STRONG.has(n + 1) ? S.nextStrong : S.next, () => open(n + 1)),
  );
}

const dots = (n: number): HTMLElement => h('div.dots', null, ...LEVELS.map((l) => h(`i${l.id <= n ? '.on' : ''}${l.id === n ? '.new' : ''}`)));

function lost(fanfare: boolean): void {
  if (fanfare) stage.lose();
  const help = helped() && state.slots.length === SLOTS;
  cover(
    h('h2', null, S.lost),
    help ? h('p.help', null, h('i', { svg: MAGPIE }), S.magpie) : h('p', null, state.slots.length > SLOTS ? S.lostNote5 : S.lostNote),
    state.rewound ? null : button('go.soft', h('span', null, S.rewind, h('small', null, S.rewindNote)), rewind),
    button(`go${state.rewound || help ? '' : '.plain'}`, S.retry, () => {
      open(state.def.id);
    }),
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
    cover(dots(12), h('h2', null, S.finale), h('p', null, S.finaleNote), save.best[here()] ? h('p.saved', null, S.saved(saved(state), save.best[here()]!)) : null, button('go', S.pick, openSheet));
  }, 4300);
}
const buzz2 = (): void => void navigator.vibrate?.([15, 60, 15, 60, 40]);

function drawHud(): void {
  const id = state.def.id;
  const icon = (svg: string, label: string, act: () => void) => button('icon', h('i', { svg }), act, { 'aria-label': label });
  hud.replaceChildren(
    h('b.level', null, S.level(id)),
    ...(STRONG.has(id) ? [h('span.strong', null, S.strong)] : []),
    h('span.space'),
    button(`mode${save.mode === 'off' ? '' : '.lit'}`, h('span', null, h('i', { svg: FLAME }), S.modes[save.mode]), openSheet, { 'aria-label': S.fireRule }),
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

function setMode(mode: Mode): void {
  if (mode === save.mode) return;
  save.mode = mode;
  open(state.def.id);
}

function openSheet(): void {
  const choice = (mode: Mode) => button(`choice${save.mode === mode ? '.chosen' : ''}`, S.modes[mode], () => setMode(mode), { 'data-mode': mode, 'aria-pressed': String(save.mode === mode) });
  const reach = Math.min(LEVELS.length, lights() + 1);
  let sure = false;
  const wipe = button('quiet', S.wipe, () => {
    if (!sure) {
      sure = true;
      wipe.textContent = S.wipeSure;
      return;
    }
    save = { ...fresh(), sound: save.sound, mode: save.mode };
    open(1);
  });
  const close = (): void => void (sheet.hidden = true);
  sheet.replaceChildren(
    h('div.shade', { onclick: close }),
    h(
      'div.box',
      null,
      h('h2', null, S.fireRule),
      h('div.choices', null, choice('off'), choice('plain'), choice('shape')),
      h('p', null, S.modeNotes[save.mode]),
      h('p.note', null, S.switchNote),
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

window.addEventListener('resize', () => stage.layout());
for (const type of ['pointerup', 'click'] as const) window.addEventListener(type, () => sound.unlock(), { passive: true });
document.addEventListener('contextmenu', (e) => e.preventDefault());

const resume = save.level >= 1 && save.level <= LEVELS.length ? save : fresh();
{
  open(resume.level, resume.taps);
  // Closed between winning and the next level: go on from there.
  if (state!.status === 'won') open(Math.min(LEVELS.length, resume.level + 1));
}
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
