import { burnCells } from './shapes';
import { BEAM, type Action, type GameEvent, type GameState, type Kind, type LevelDef, type Loss, type StepResult, type Stuck, type Unit } from './types';

export const SLOTS = 4;
export const REWIND = 3;
/** At most this much share on the talisman the magpie brings. */
export const GIFT = 8;

/** Talismans that never had to be used. Meaningful once the level is won. */
export const saved = (s: GameState): number => s.def.lanes.join(' ').split(' ').filter(Boolean).length + Number(s.gift) - s.played;

const parseLane = (lane: string): Unit[] =>
  lane.split(' ').filter(Boolean).map((u) => {
    const [kind, share] = u.split(':').map(Number);
    return { kind: kind as Kind, share: share! };
  });

/** For every colour: the tags on the house less the share still to come or waiting. Below nought there is share to spare. */
export function balance(s: Pick<GameState, 'tags' | 'lanes' | 'slots'>): number[] {
  const short = [0, 0, 0, 0, 0];
  for (const t of s.tags) if (t !== null && t !== BEAM) short[t]!++;
  for (const u of s.lanes.flat()) short[u.kind]! -= u.share;
  for (const t of s.slots) if (t) short[t.kind]! -= t.left;
  return short;
}
/**
 * How many tags of every colour the talismans cannot take: these have to burn.
 * It never grows, and once it is nought the talismans alone are enough.
 */
export const shortage = (s: Pick<GameState, 'tags' | 'lanes' | 'slots'>): number[] => balance(s).map((n) => Math.max(0, n));
/** 불로 태울 액: the goal of the level, counted down as fire takes what no talisman is left for. */
export const toBurn = (s: Pick<GameState, 'tags' | 'lanes' | 'slots'>): number => shortage(s).reduce((a, b) => a + b);

export function createGame(def: LevelDef, options: { slots?: number; rewound?: boolean; gift?: boolean } = {}): GameState {
  const s: GameState = {
    def,
    cols: def.rows[0]!.length,
    tags: [...def.rows.join('')].map((c) => (c === '.' ? null : c === '#' ? BEAM : (Number(c) as Kind))),
    lanes: def.lanes.map(parseLane),
    slots: Array.from({ length: options.slots ?? SLOTS }, () => null),
    taps: [],
    played: 0,
    rewound: options.rewound ?? false,
    gift: false,
    status: 'playing',
  };
  if (options.gift) {
    // Of the colour that is shortest, at the end of the shortest lane.
    const short = shortage(s);
    const most = Math.max(...short);
    if (most) {
      const lane = s.lanes.reduce((a, l) => (l.length < a.length ? l : a));
      lane.push({ kind: short.indexOf(most) as Kind, share: Math.min(GIFT, most) });
      s.gift = true;
    }
  }
  return s;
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
  if (state.tags[cell] === null || state.tags[cell] === BEAM) return false;
  const near = neighbours(cell, state.cols, state.tags.length);
  return near.length < 4 || near.some((n) => state.tags[n] === null);
}

const rooms = new WeakMap<LevelDef, number[]>();
/** Which room each cell belongs to: tags that touch at the start of the level, side by side, share one. Fire stays in its room. */
export function roomsOf(def: LevelDef): number[] {
  const known = rooms.get(def);
  if (known) return known;
  const cells = def.rows.join('');
  const cols = def.rows[0]!.length;
  const room = [...cells].map(() => -1);
  let n = 0;
  for (let c = 0; c < cells.length; c++) {
    if (room[c] !== -1 || !/\d/.test(cells[c]!)) continue;
    const todo = [c];
    room[c] = n;
    for (let at = todo.pop(); at !== undefined; at = todo.pop())
      for (const m of neighbours(at, cols, cells.length))
        if (room[m] === -1 && /\d/.test(cells[m]!)) {
          room[m] = n;
          todo.push(m);
        }
    n++;
  }
  rooms.set(def, room);
  return room;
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
    played: before.played + 1,
  };
  const events: GameEvent[] = [];
  /** Where everyone who burns in this tap has been stuck. */
  const seat = new Map(before.slots.flatMap((t, i) => (t ? [[t.id, i] as const] : [])));
  const slot = s.slots.indexOf(null);
  const played: Stuck = { ...unit, id: before.played, left: unit.share };
  s.slots[slot] = played;
  seat.set(played.id, slot);
  events.push({ type: 'stick', who: played.id, lane, slot, kind: unit.kind, share: unit.share });

  const lit = new Map<number, Kind>();
  /** Which talisman's removal uncovered a cell in this tap, in the order it happened. */
  const opened = new Map<number, number>();
  /** The same for what fire uncovered: these glow for as long as the chain lasts, and call the head of a lane. */
  const glowing = new Map<number, number>();
  const room = roomsOf(s.def);
  const isTag = (c: number): boolean => s.tags[c] !== null && s.tags[c] !== BEAM;
  const remove = (cell: number, who: number, hot: boolean): void => {
    s.tags[cell] = null;
    for (const n of neighbours(cell, s.cols, s.tags.length))
      if (isTag(n) && !opened.has(n) && !isExposed(before, n)) {
        opened.set(n, who);
        if (hot) glowing.set(n, who);
      }
  };

  /** Takes tags off until the share is spent or nothing is in reach. On fire, whatever touches a removed tag burns, at no cost. */
  const run = (t: Stuck, chain: number, shapes: Kind[], from: number | null = null): void => {
    let last = from;
    while (t.left > 0) {
      const cell = nextTag(s, t.kind, last);
      if (cell === null) return;
      remove(cell, t.id, chain > 0);
      t.left--;
      events.push({ type: 'hit', who: t.id, cell, left: t.left, chain });
      if (chain)
        for (const n of burnCells(cell, shapes, s.cols, s.tags.length))
          if (isTag(n) && room[n] === room[cell]) {
            remove(n, t.id, true);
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

  /**
   * The leftmost lane whose head has the colour of a glowing tag. It needs a slot, and one more must stay free after it:
   * a chain never fills the gate.
   */
  const called = (): { lane: number; cell: number } | null => {
    if (s.slots.filter((t) => t === null).length < 2) return null;
    for (const [lane, [head]] of s.lanes.entries()) {
      const cell = head && [...glowing.keys()].find((c) => s.tags[c] === head.kind);
      if (cell !== undefined) return { lane, cell };
    }
    return null;
  };
  const join = (lane: number, cell: number): Stuck => {
    const [head, ...rest] = s.lanes[lane]!;
    const by = glowing.get(cell)!;
    // Along the gate from the one that called it, so that fire is seen to move.
    const after = seat.get(by)!;
    const slot = s.slots.map((_, i) => (after + 1 + i) % s.slots.length).find((i) => s.slots[i] === null)!;
    const t: Stuck = { ...head!, id: s.played++, left: head!.share };
    s.lanes[lane] = rest;
    s.slots[slot] = t;
    seat.set(t.id, slot);
    events.push({ type: 'join', who: t.id, lane, slot, kind: t.kind, share: t.share, cell, by });
    return t;
  };

  // One talisman burns at a time: the longest-waiting one that can move, else a lane head called by a glowing tag, until there is neither.
  for (let chain = 1; ; chain++) {
    let t = waiting().find((w) => reaches(s, w.kind));
    let cell: number | undefined;
    let start: number | null = null;
    if (t) {
      const { kind } = t;
      // What uncovered its colour first decides who lit it. Only a talisman that was itself on fire passes its own shape on.
      cell = [...opened.keys()].find((c) => s.tags[c] === kind);
    } else {
      const call = called();
      if (!call) break;
      t = join(call.lane, call.cell);
      cell = start = call.cell;
    }
    const by = cell === undefined ? null : opened.get(cell)!;
    const from = by === null ? undefined : lit.get(by);
    const shapes: Kind[] = from === undefined || from === t.kind ? [t.kind] : [t.kind, from];
    events.push({ type: 'ignite', who: t.id, chain, shapes, by: from === undefined ? null : by });
    lit.set(t.id, t.kind);
    run(t, chain, shapes, start);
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

  const lose = (why: Loss): void => {
    s.status = 'lost';
    events.push({ type: 'lose', why });
  };
  if (!s.tags.some((_, c) => isTag(c))) {
    s.status = 'won';
    events.push({ type: 'win' });
  } else if (s.slots.every((t) => t !== null)) lose('full');
  else if (s.lanes.every((l) => !l.length)) lose('out');
  return { state: s, events };
}

/** Why a lost game was lost. */
export const lossOf = (s: GameState): Loss => (s.slots.every((t) => t !== null) ? 'full' : 'out');

export function replay(start: GameState, taps: readonly number[]): GameState {
  return taps.reduce((s, lane) => tap(s, lane).state, start);
}

function rewind(state: GameState): StepResult {
  if (state.status !== 'lost' || state.rewound) return { state, events: [], error: 'no-rewind' };
  const start = createGame(state.def, { slots: state.slots.length, rewound: true, gift: state.gift });
  const taps = state.taps.slice(0, -REWIND);
  return { state: replay(start, taps), events: [{ type: 'rewind', taps: state.taps.length - taps.length }] };
}

/** The only way to change a game. The result depends on the state and the action alone. */
export const step = (state: GameState, action: Action): StepResult =>
  action.type === 'tap' ? tap(state, action.lane) : rewind(state);
