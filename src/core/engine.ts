import { burnCells } from './shapes';
import { BEAM, type Action, type Cell, type GameEvent, type GameState, type Kind, type LevelDef, type Link, type Lit, type StepResult, type Talisman } from './types';

/** The most talismans in one line. */
export const LINE = 4;
export const UNDOS = 3;
/** At most this much share on the talisman the magpie brings. */
export const GIFT = 8;

export const isTag = (cell: Cell | undefined): cell is Kind => cell !== null && cell !== undefined && cell !== BEAM;

export const parseTray = (tray: string): Talisman[] =>
  tray.split(' ').filter(Boolean).map((t, id) => {
    const [kind, share] = t.split(':').map(Number);
    return { id, kind: kind as Kind, share: share! };
  });

/** For every colour: tags less the share still in the tray. Fire brings it down; share that is lost unused brings it up. */
export function balance(s: Pick<GameState, 'tags' | 'tray'>): number[] {
  const short = [0, 0, 0, 0, 0];
  for (const t of s.tags) if (isTag(t)) short[t]!++;
  for (const t of s.tray) short[t.kind]! -= t.share;
  return short;
}
/** How many tags of every colour no talisman is left for: these have to burn. */
export const shortage = (s: Pick<GameState, 'tags' | 'tray'>): number[] => balance(s).map((n) => Math.max(0, n));
/** 불로 태울 액: the goal of the level. */
export const toBurn = (s: Pick<GameState, 'tags' | 'tray'>): number => shortage(s).reduce((a, b) => a + b);

export function createGame(def: LevelDef, options: { gift?: boolean } = {}): GameState {
  const s: GameState = {
    def,
    cols: def.rows[0]!.length,
    tags: [...def.rows.join('')].map((c) => (c === '.' ? null : c === '#' ? BEAM : (Number(c) as Kind))),
    tray: parseTray(def.tray),
    lines: [],
    undos: UNDOS,
    gift: false,
    status: 'playing',
  };
  if (options.gift) {
    const short = shortage(s);
    const most = Math.max(...short);
    if (most) {
      s.tray.push({ id: s.tray.length, kind: short.indexOf(most) as Kind, share: Math.min(GIFT, most) });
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
  if (!isTag(state.tags[cell])) return false;
  const near = neighbours(cell, state.cols, state.tags.length);
  return near.length < 4 || near.some((n) => state.tags[n] === null);
}

const known = new WeakMap<LevelDef, number[]>();
/** Which room each cell belongs to, -1 for none: tags that touch at the start of the level, side by side, share one. */
export function roomsOf(def: LevelDef): number[] {
  const had = known.get(def);
  if (had) return had;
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
  known.set(def, room);
  return room;
}
export const roomCount = (def: LevelDef): number => Math.max(...roomsOf(def)) + 1;
/** Tags still up in a room. */
export const standing = (s: Pick<GameState, 'def' | 'tags'>, room: number): number => {
  const rooms = roomsOf(s.def);
  return s.tags.filter((t, c) => rooms[c] === room && isTag(t)).length;
};
/** The room to go on with when nobody has picked one; the last room once the house is clear. */
export function firstRoom(s: Pick<GameState, 'def' | 'tags'>): number {
  const n = roomCount(s.def);
  for (let r = 0; r < n; r++) if (standing(s, r)) return r;
  return n - 1;
}

const distance = (a: number, b: number, cols: number): number => (Math.floor(a / cols) - Math.floor(b / cols)) ** 2 + ((a % cols) - (b % cols)) ** 2;

/** The next tag for a talisman: the lowest exposed one of its colour in the room first, after that the one closest to the last. */
function nextTag(s: Pick<GameState, 'tags' | 'cols' | 'def'>, room: number, kind: Kind, last: number | null): number | null {
  const rooms = roomsOf(s.def);
  let best: number | null = null;
  let score = Infinity;
  for (let c = 0; c < s.tags.length; c++) {
    if (rooms[c] !== room || s.tags[c] !== kind || !isExposed(s, c)) continue;
    const far = last === null ? -Math.floor(c / s.cols) : distance(c, last, s.cols);
    if (far < score) {
      score = far;
      best = c;
    }
  }
  return best;
}
/** Whether a talisman of this colour would have something to take off in this room right now. */
export const reaches = (s: Pick<GameState, 'tags' | 'cols' | 'def'>, room: number, kind: Kind): boolean => nextTag(s, room, kind, null) !== null;

/** The buried tag of this colour that is closest to open air. */
export function nearestBuried(s: Pick<GameState, 'tags' | 'cols' | 'def'>, room: number, kind: Kind): number | null {
  const rooms = roomsOf(s.def);
  const outer = s.tags.flatMap((_, c) => (rooms[c] === room && isExposed(s, c) ? [c] : []));
  let best: number | null = null;
  let score = Infinity;
  s.tags.forEach((t, c) => {
    if (t !== kind || rooms[c] !== room) return;
    const far = Math.min(...outer.map((o) => distance(c, o, s.cols)));
    if (far < score) {
      score = far;
      best = c;
    }
  });
  return best;
}

/** Whose fire the talismans of a line burn with, link by link. */
export const shapesOf = (kinds: readonly Kind[]): Kind[][] => kinds.map((k, i) => (i === 0 ? [] : kinds[i - 1] === k ? [k] : [k, kinds[i - 1]!]));

function light(before: GameState, room: number, ids: readonly number[]): StepResult {
  const refuse = (error: StepResult['error']): StepResult => ({ state: before, events: [], error });
  if (before.status !== 'playing') return refuse('over');
  const line = ids.map((id) => before.tray.find((t) => t.id === id));
  if (!ids.length || ids.length > LINE || new Set(ids).size !== ids.length || line.some((t) => !t)) return refuse('line');
  if (!reaches(before, room, line[0]!.kind)) return refuse('cold');

  const s: GameState = { ...before, tags: [...before.tags] };
  const rooms = roomsOf(s.def);
  const shapes = shapesOf(line.map((t) => t!.kind));
  const events: GameEvent[] = [];
  const lit: Lit = { room, ids: [...ids], links: [], broke: null };

  for (const [i, t] of (line as Talisman[]).entries()) {
    let cell = nextTag(s, room, t.kind, null);
    if (cell === null) {
      lit.broke = t.kind;
      events.push({ type: 'break', who: t.id, link: i, kind: t.kind, cell: nearestBuried(s, room, t.kind), back: ids.slice(i) });
      break;
    }
    const link: Link = { ...t, shapes: shapes[i]!, peeled: 0, burned: 0 };
    events.push({ type: 'link', who: t.id, link: i, kind: t.kind, shapes: link.shapes });
    while (cell !== null && link.peeled < t.share) {
      s.tags[cell] = null;
      link.peeled++;
      events.push({ type: 'hit', who: t.id, cell, left: t.share - link.peeled, link: i });
      for (const n of burnCells(cell, link.shapes, s.cols, s.tags.length))
        if (rooms[n] === room && isTag(s.tags[n])) {
          s.tags[n] = null;
          link.burned++;
          events.push({ type: 'burn', who: t.id, cell: n, from: cell, link: i });
        }
      cell = nextTag(s, room, t.kind, cell);
    }
    lit.links.push(link);
    events.push({ type: 'leave', who: t.id, spare: t.share - link.peeled });
  }
  const spent = new Set(lit.links.map((l) => l.id));
  s.tray = before.tray.filter((t) => !spent.has(t.id));
  s.lines = [...before.lines, lit];
  if (!s.tags.some(isTag)) {
    s.status = 'won';
    events.push({ type: 'win' });
  } else if (!s.tray.some((t) => s.tags.some((k, c) => k === t.kind && isExposed(s, c)))) {
    s.status = 'lost';
    events.push({ type: 'lose' });
  }
  return { state: s, events };
}

/** Lights lines one after the other from the start of a level. */
export function replay(start: GameState, lines: readonly { room: number; ids: readonly number[] }[]): GameState {
  return lines.reduce((s, l) => light(s, l.room, l.ids).state, start);
}

function undo(state: GameState): StepResult {
  if (state.status === 'won' || !state.lines.length || !state.undos) return { state, events: [], error: 'no-undo' };
  const back = replay(createGame(state.def, { gift: state.gift }), state.lines.slice(0, -1));
  return { state: { ...back, undos: state.undos - 1 }, events: [{ type: 'undo' }] };
}

/** The only way to change a game. The result depends on the state and the action alone. */
export const step = (state: GameState, action: Action): StepResult => (action.type === 'light' ? light(state, action.room, action.ids) : undo(state));
