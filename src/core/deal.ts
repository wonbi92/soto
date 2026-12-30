import { CHARMS, GUIDE, SPIRITS, matesOf } from '../content';
import { randomInt } from './rng';
import { isOpen, sides } from './shape';
import type { CharmId, GameState, Kind, Piece, SpiritDef, Unit } from './types';

type Rand = (size: number) => number;
/** Numbers from one stream, in order, separate for every spirit. */
const stream = (seed: number, name: 'patch' | 'unit' | 'lane' | 'offer', part: number): Rand => {
  let i = part * 10000;
  return (size) => randomInt(seed, name, i++, size);
};

/** Sews the silhouette together from patches of one colour each. */
function sew(def: SpiritDef, rand: Rand): Pick<GameState, 'cells' | 'width'> {
  const width = def.shape[0]!.length;
  const flat = def.shape.join('');
  const places = [...flat].flatMap((c, i) => (c === '.' ? [] : [i]));
  const patchOf = new Map<number, number>();
  const board = { width, cells: [...flat].map((c): Piece | null => (c === '.' ? null : { kind: 0, hp: 1 })) };
  // Starting points far from each other, then every patch grows by one place in turn.
  const count = Math.round(places.length / def.patch);
  const starts = [places[rand(places.length)]!];
  const gap = (a: number, b: number): number => Math.abs((a % width) - (b % width)) + Math.abs(Math.floor(a / width) - Math.floor(b / width));
  while (starts.length < count) {
    const tries = Array.from({ length: 5 }, () => places[rand(places.length)]!);
    const room = (p: number): number => Math.min(...starts.map((s) => gap(p, s)));
    starts.push(tries.reduce((a, b) => (room(b) > room(a) ? b : a)));
  }
  const edges = starts.map((s) => [s]);
  while (edges.some((e) => e.length))
    edges.forEach((edge, patch) => {
      while (edge.length) {
        const place = edge.splice(rand(edge.length), 1)[0]!;
        if (patchOf.has(place)) continue;
        patchOf.set(place, patch);
        edge.push(...sides(board, place).filter((c) => board.cells[c] && !patchOf.has(c)));
        return;
      }
    });

  const lucks = [0, 1, 2, 3, 4] as Kind[];
  while (lucks.length > def.colours) lucks.splice(rand(lucks.length), 1);
  const used = lucks.map(() => 0);
  const colours: number[] = [];
  for (let patch = 0; patch < count; patch++) {
    const near = new Set(places.filter((p) => patchOf.get(p) === patch).flatMap((p) => sides(board, p).map((c) => colours[patchOf.get(c)!])));
    const size = places.filter((p) => patchOf.get(p) === patch).length;
    // The colour used least so far that no neighbour has, so that all lucks take part.
    const order = lucks.map((_, i) => i).sort((a, b) => Number(near.has(a)) - Number(near.has(b)) || used[a]! - used[b]! || a - b);
    colours.push(order[0]!);
    used[order[0]!]! += size;
  }
  const doubles = new Set<number>();
  while (doubles.size < def.double) doubles.add(rand(count));
  for (const p of places) {
    const patch = patchOf.get(p)!;
    board.cells[p] = { kind: lucks[colours[patch]!]!, hp: doubles.has(patch) ? 2 : 1 };
  }
  return board;
}

/** Takes up to `n` layers of one colour off the outside; the deal uses it to know what will be needed when. */
function peel(board: Pick<GameState, 'cells' | 'width'>, kind: Kind, n: number): void {
  for (; n > 0; n--) {
    const at = board.cells.findIndex((p, c) => p?.kind === kind && isOpen(board, c));
    if (at < 0) return;
    const p = board.cells[at]!;
    board.cells[at] = p.hp > 1 ? { ...p, hp: p.hp - 1 } : null;
  }
}

/** Lucks in the order in which the spirit opens up, spread over three lanes. */
function fill(def: SpiritDef, whole: Pick<GameState, 'cells' | 'width'>, rand: Rand): Unit[][] {
  const board = { width: whole.width, cells: [...whole.cells] };
  const [low, high] = def.numbers;
  const lanes: Unit[][] = [[], [], []];
  const depth = Math.ceil(def.units / 3);
  const all = whole.cells.flatMap((p) => (p ? [p.kind] : []));
  for (let i = 0; i < def.units; i++) {
    const open = board.cells.flatMap((p, c) => (p && isOpen(board, c) ? [p.kind] : []));
    const from = open.length ? open : all;
    const free = lanes.filter((l) => l.length < depth && l.length <= Math.floor(i / 3) + 1);
    // Heads that come up side by side should differ, so that there is something to choose.
    let kind = from[rand(from.length)]!;
    let room = free;
    for (let tries = 0; tries < 4; tries++) {
      room = free.filter((l) => !lanes.some((o) => o !== l && o[l.length]?.kind === kind) && l.at(-1)?.kind !== kind);
      if (room.length) break;
      kind = from[rand(from.length)]!;
    }
    if (!room.length) room = free;
    const n = low + rand(high - low + 1);
    peel(board, kind, n);
    room[rand(room.length)]!.push({ kind, n });
  }
  return lanes;
}

/** Everything about a spirit that is laid open before the first move against it. */
export function dealSpirit(seed: number, spirit: number): Pick<GameState, 'cells' | 'width' | 'lanes' | 'steps'> {
  if (spirit === 0)
    return {
      width: GUIDE.pieces[0]!.length,
      cells: [...GUIDE.pieces.join('')].map((c) => (c === '.' ? null : { kind: Number(c) as Kind, hp: 1 })),
      lanes: GUIDE.lanes.map((l) => l.map((u) => ({ ...u }))),
      steps: GUIDE.steps,
    };
  const def = SPIRITS[spirit - 1]!;
  const board = sew(def, stream(seed, 'patch', spirit));
  return { ...board, lanes: fill(def, board, stream(seed, 'unit', spirit)), steps: def.steps };
}

/** Three charms not yet owned; one of them goes with a charm already on the shelf, when there is one. */
export function dealOffer(state: GameState): CharmId[] {
  const rand = stream(state.seed, 'offer', state.offered);
  const lucks = new Set(state.cells.map((p) => p?.kind));
  const owned = state.charms.map((c) => c.id);
  const pool = CHARMS.filter((c) => !owned.includes(c.id) && lucks.has(c.kind)).map((c) => c.id);
  const out: CharmId[] = [];
  const mates = pool.filter((id) => matesOf(id).some((m) => owned.includes(m)));
  if (mates.length) out.push(mates[rand(mates.length)]!);
  while (out.length < 3) {
    const left = pool.filter((id) => !out.includes(id));
    if (!left.length) break;
    out.splice(rand(out.length + 1), 0, left[rand(left.length)]!);
  }
  return out;
}
