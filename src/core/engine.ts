import { burnCells } from './shapes';
import type { Action, GameEvent, GameState, Kind, LevelDef, Mode, StepResult, Stuck, Unit } from './types';

export const SLOTS = 4;
export const REWIND = 3;
/** Everybody's fire in plain mode: the four direct neighbours. */
const PLAIN: Kind = 3;

/** Talismans that never had to be played. Meaningful once the level is won. */
export const saved = (s: GameState): number => s.def.lanes.join(' ').split(' ').filter(Boolean).length - s.taps.length;

const parseLane = (lane: string): Unit[] =>
  lane.split(' ').filter(Boolean).map((u) => {
    const [kind, share] = u.split(':').map(Number);
    return { kind: kind as Kind, share: share! };
  });

export function createGame(def: LevelDef, options: { mode?: Mode; slots?: number; rewound?: boolean } = {}): GameState {
  return {
    def,
    mode: options.mode ?? 'shape',
    cols: def.rows[0]!.length,
    tags: [...def.rows.join('')].map((c) => (c === '.' ? null : (Number(c) as Kind))),
    lanes: def.lanes.map(parseLane),
    slots: Array.from({ length: options.slots ?? SLOTS }, () => null),
    taps: [],
    rewound: options.rewound ?? false,
    status: 'playing',
  };
}

export function neighbours(cell: number, cols: number, count: number): number[] {
  const x = cell % cols;
  const out: number[] = [];
  if (cell >= cols) out.push(cell - cols);
  if (x > 0) out.push(cell - 1);
  if (x < cols - 1) out.push(cell + 1);
  if (cell + cols < count) out.push(cell + cols);
  return out;
}

/**
 * A tag is exposed when open air touches one of its sides. A hole burnt in the middle of the house counts as
 * open air like any other: what can be seen to be bare is bare.
 */
export function isExposed(state: Pick<GameState, 'tags' | 'cols'>, cell: number): boolean {
  if (state.tags[cell] == null) return false;
  const near = neighbours(cell, state.cols, state.tags.length);
  return near.length < 4 || near.some((n) => state.tags[n] === null);
}

/** The next tag for a talisman: the lowest exposed one of its colour first, after that the one closest to the last. */
function nextTag(state: GameState, kind: Kind, last: number | null): number | null {
  const { tags, cols } = state;
  let best: number | null = null;
  let score = Infinity;
  for (let c = 0; c < tags.length; c++) {
    if (tags[c] !== kind || !isExposed(state, c)) continue;
    const row = Math.floor(c / cols);
    const s = last === null ? -row : (row - Math.floor(last / cols)) ** 2 + ((c % cols) - (last % cols)) ** 2;
    if (s < score) {
      score = s;
      best = c;
    }
  }
  return best;
}

/** Whether a talisman of this colour would have something to do right now. */
export const reaches = (state: GameState, kind: Kind): boolean => nextTag(state, kind, null) !== null;

function tap(before: GameState, lane: number): StepResult {
  if (before.status !== 'playing') return { state: before, events: [], error: 'over' };
  const unit = before.lanes[lane]?.[0];
  if (!unit) return { state: before, events: [], error: 'empty' };

  const s: GameState = {
    ...before,
    tags: [...before.tags],
    lanes: before.lanes.map((l, i) => (i === lane ? l.slice(1) : l)),
    slots: before.slots.map((x) => x && { ...x }),
    taps: [...before.taps, lane],
  };
  const events: GameEvent[] = [];
  const slot = s.slots.indexOf(null);
  const played: Stuck = { ...unit, id: before.taps.length, left: unit.share };
  s.slots[slot] = played;
  events.push({ type: 'stick', who: played.id, lane, slot, kind: unit.kind, share: unit.share });

  const lit = new Map<number, Kind>();
  /** Which talisman's removal uncovered a cell in this tap, in the order it happened. */
  const opened = new Map<number, number>();
  const remove = (cell: number, who: number): void => {
    s.tags[cell] = null;
    for (const n of neighbours(cell, s.cols, s.tags.length)) if (s.tags[n] !== null && !opened.has(n) && !isExposed(before, n)) opened.set(n, who);
  };

  /** Takes tags off until the share is spent or nothing is in reach. On fire, whatever touches a removed tag burns, at no cost. */
  const run = (t: Stuck, chain: number, shapes: Kind[]): void => {
    let last: number | null = null;
    while (t.left > 0) {
      const cell = nextTag(s, t.kind, last);
      if (cell === null) return;
      remove(cell, t.id);
      t.left--;
      events.push({ type: 'hit', who: t.id, cell, left: t.left, chain });
      if (chain)
        for (const n of burnCells(cell, shapes, s.cols, s.tags.length))
          if (s.tags[n] !== null) {
            remove(n, t.id);
            events.push({ type: 'burn', who: t.id, cell: n, from: cell, chain });
          }
      last = cell;
    }
  };
  const sweep = (): void => {
    for (const [i, t] of s.slots.entries())
      if (t && (t.left === 0 || !s.tags.includes(t.kind))) {
        s.slots[i] = null;
        events.push({ type: 'leave', who: t.id, spare: t.left });
      }
  };
  const waiting = (): Stuck[] => s.slots.filter((t) => t !== null).sort((a, b) => a.id - b.id);

  run(played, 0, []);
  sweep();
  if (s.slots[slot] === played) events.push({ type: 'wait', who: played.id });

  // One talisman runs at a time, the longest-waiting first, until nobody can move.
  for (let chain = 1; ; chain++) {
    const t = waiting().find((w) => reaches(s, w.kind));
    if (!t) break;
    if (s.mode === 'off') {
      events.push({ type: 'resume', who: t.id });
      run(t, 0, []);
    } else {
      // What uncovered its colour first decides who lit it. Only a talisman that was itself on fire passes its own shape on.
      const cell = [...opened.keys()].find((c) => s.tags[c] === t.kind);
      const by = cell === undefined ? null : opened.get(cell)!;
      const from = by === null ? undefined : lit.get(by);
      const shapes: Kind[] = s.mode === 'plain' ? [PLAIN] : from === undefined || from === t.kind ? [t.kind] : [t.kind, from];
      events.push({ type: 'ignite', who: t.id, chain, shapes, by: from === undefined ? null : by });
      lit.set(t.id, t.kind);
      run(t, chain, shapes);
    }
    sweep();
    if (s.slots.includes(t)) events.push({ type: 'wait', who: t.id });
  }

  // A talisman nobody needs any more never costs a tap.
  s.lanes = s.lanes.map((units, i) => {
    let rest = units;
    while (rest[0] && !s.tags.includes(rest[0].kind)) {
      events.push({ type: 'discard', lane: i, kind: rest[0].kind, share: rest[0].share });
      rest = rest.slice(1);
    }
    return rest;
  });

  if (s.tags.every((t) => t === null)) {
    s.status = 'won';
    events.push({ type: 'win' });
  } else if (s.slots.every((t) => t !== null)) {
    s.status = 'lost';
    events.push({ type: 'lose' });
  }
  return { state: s, events };
}

export function replay(start: GameState, taps: readonly number[]): GameState {
  return taps.reduce((s, lane) => tap(s, lane).state, start);
}

function rewind(state: GameState): StepResult {
  if (state.status !== 'lost' || state.rewound) return { state, events: [], error: 'no-rewind' };
  const start = createGame(state.def, { mode: state.mode, slots: state.slots.length, rewound: true });
  const taps = state.taps.slice(0, -REWIND);
  return { state: replay(start, taps), events: [{ type: 'rewind', taps: state.taps.length - taps.length }] };
}

/** The only way to change a game. The result depends on the state and the action alone. */
export const step = (state: GameState, action: Action): StepResult =>
  action.type === 'tap' ? tap(state, action.lane) : rewind(state);
