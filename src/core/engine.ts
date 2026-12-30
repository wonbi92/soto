import { CHARM_BY_ID, LAST, spiritAt } from '../content';
import { dealOffer, dealSpirit } from './deal';
import { around, bodies, isOpen, longest, mirror, patches, pieceCount } from './shape';
import { HEALTH, LOVE, STUDY, WARD, WEALTH, type Action, type CharmId, type GameEvent, type GameState, type Hit, type Kind, type StepResult } from './types';

export const GROWTH = 2;
export const GOLD = 4;

/** A night. Without the guide it begins at the first charm offer. */
export function createGame(seed: number, guide = true): GameState {
  const state: GameState = {
    seed, status: 'play', spirit: 0, ...dealSpirit(seed, 0),
    charms: [], offer: [], offered: 0, lastKind: null, moves: 0, best: 0, spare: [],
  };
  return guide ? state : meet(state, 1);
}

/** The next spirit stands there in full before the charms are laid out. */
function meet(state: GameState, spirit: number): GameState {
  const next: GameState = { ...state, ...dealSpirit(state.seed, spirit), spirit, status: 'offer', lastKind: null };
  return { ...next, offer: dealOffer(next), offered: state.offered + 1 };
}

const fail = (state: GameState, error: StepResult['error']): StepResult => ({ state, events: [], error });

export function step(state: GameState, action: Action): StepResult {
  if (action.type === 'take') {
    const id = state.offer[action.index];
    if (state.status !== 'offer') return fail(state, 'not-now');
    if (!id) return fail(state, 'no-such-charm');
    return { state: { ...state, status: 'play', offer: [], charms: [...state.charms, { id, count: 0 }] }, events: [{ type: 'took', id }] };
  }
  if (state.status !== 'play') return fail(state, 'not-now');
  if (!state.lanes[action.lane]?.length) return fail(state, 'empty-lane');
  return new Move(state, action.lane).run();
}

/** A charm that is about to act, with the pieces that set it off. */
interface Job {
  id: CharmId;
  from: number[];
}

/** One luck sent out, and everything the charms make of it. */
class Move {
  private readonly s: GameState;
  private readonly events: GameEvent[] = [];
  private readonly jobs: Job[] = [];
  private fallen = 0;

  constructor(state: GameState, private readonly lane: number) {
    this.s = { ...state, cells: [...state.cells], lanes: state.lanes.map((l) => l.map((u) => ({ ...u }))), charms: state.charms.map((c) => ({ ...c })) };
  }

  private has = (id: CharmId): boolean => this.s.charms.some((c) => c.id === id);

  run(): StepResult {
    const { s, events } = this;
    const twice = this.has('streak') && s.lastKind === STUDY ? 2 : 1;
    const kind = s.lanes[this.lane]![0]!.kind;
    this.send(this.lane, twice, null);
    let rested = kind === HEALTH;
    if (kind === STUDY && this.has('pals'))
      for (const lane of [this.lane - 1, this.lane + 1]) {
        if (!s.lanes[lane]?.length) continue;
        rested ||= s.lanes[lane][0]!.kind === HEALTH;
        this.send(lane, twice, 'pals');
      }

    s.lastKind = kind;
    s.moves++;
    s.best = Math.max(s.best, this.fallen);
    if (!pieceCount(s.cells)) return this.banish();
    if (rested && this.has('rest')) {
      s.steps = Math.min(s.steps, spiritAt(s.spirit).steps);
      events.push({ type: 'rested', by: 'rest' });
    } else {
      // Pushed back at its very start, the spirit just stays where it is.
      s.steps = Math.min(s.steps - 1, spiritAt(s.spirit).steps);
      events.push({ type: 'stepped', steps: s.steps });
    }
    // With nothing left to send, the spirit walks on to the gate.
    if (s.steps > 0 && !s.lanes.some((l) => l.length)) events.push({ type: 'stepped', steps: (s.steps = 0) });
    if (s.steps <= 0) {
      s.status = 'lost';
      events.push({ type: 'lost' });
    }
    return { state: s, events };
  }

  /** One luck leaves its lane and takes its pieces; then the charms have their turn. */
  private send(lane: number, twice: number, by: CharmId | null): void {
    const { s, events } = this;
    const unit = s.lanes[lane]!.shift()!;
    const n = unit.n * twice;
    events.push({ type: 'sent', lane, unit, n, by });
    const hits = this.take(unit.kind, n);
    events.push({ type: 'hit', by: null, hits, from: [] });
    this.fell(hits);
    const last = hits.at(-1)?.cell;
    if (last !== undefined) {
      if (unit.kind === LOVE && this.has('tie')) this.jobs.push({ id: 'tie', from: [last] });
      if (unit.kind === WARD && this.has('burst')) this.jobs.push({ id: 'burst', from: [last] });
    }
    // What finds nothing more of its own colour turns a few other pieces to wealth and takes those.
    if (this.has('gild')) {
      const gilt = this.take(null, Math.min(GOLD, n - hits.length), last);
      if (gilt.length) {
        events.push({ type: 'hit', by: 'gild', hits: gilt, from: last === undefined ? [] : [last] });
        this.fell(gilt);
      }
    }
    this.settle();
  }

  private banish(): StepResult {
    const { s, events } = this;
    s.spare = [...s.spare, s.steps - 1];
    events.push({ type: 'banished', spirit: s.spirit });
    if (s.spirit === LAST) {
      events.push({ type: 'won' });
      return { state: { ...s, status: 'won' }, events };
    }
    events.push({ type: 'offered' });
    return { state: meet(s, s.spirit + 1), events };
  }

  /** The luck works its way from the gate side on, always to the nearest open piece of its colour (null: any, as wealth). */
  private take(kind: Kind | null, n: number, start?: number): Hit[] {
    const { s } = this;
    const { width } = s;
    const hits: Hit[] = [];
    let row = start === undefined ? s.cells.length / width : Math.floor(start / width);
    let col = start === undefined ? (width - 1) / 2 : start % width;
    for (; n > 0; n--) {
      let best = -1;
      let near = Infinity;
      s.cells.forEach((p, c) => {
        if (!p || (kind !== null && p.kind !== kind) || !isOpen(s, c)) return;
        const d = (Math.floor(c / width) - row) ** 2 + ((c % width) - col) ** 2;
        if (d <= near) [best, near] = [c, d];
      });
      if (best < 0) break;
      if (kind === null) s.cells[best] = { ...s.cells[best]!, kind: WEALTH };
      hits.push(this.hit(best));
      row = Math.floor(best / width);
      col = best % width;
    }
    return hits;
  }

  private hit(cell: number, whole = false): Hit {
    const p = this.s.cells[cell]!;
    const fell = whole || p.hp <= 1;
    this.s.cells[cell] = fell ? null : { ...p, hp: p.hp - 1 };
    if (fell) this.fallen++;
    return { cell, kind: p.kind, fell };
  }

  /** Lets every charm that waits for falling pieces see the ones that just fell. */
  private fell(hits: Hit[]): void {
    const of = (kind: Kind): number[] => hits.filter((h) => h.fell && h.kind === kind).map((h) => h.cell);
    for (const charm of this.s.charms) {
      const def = CHARM_BY_ID[charm.id];
      const from = of(def.kind);
      if (!from.length) continue;
      if (charm.id === 'twin' || charm.id === 'vine') this.jobs.push({ id: charm.id, from });
      if (def.every) {
        for (const cell of from)
          if (++charm.count >= def.every) {
            charm.count = 0;
            this.jobs.push({ id: charm.id, from: [cell] });
          }
        this.events.push({ type: 'gathered', by: charm.id, count: charm.count });
      }
    }
  }

  /** Charms act one after another until nothing sets anything off any more. */
  private settle(): void {
    for (;;) {
      const job = this.jobs.shift();
      if (job) {
        this.act(job);
        continue;
      }
      if (!this.has('kite')) return;
      const loose = bodies(this.s).slice(1).flat();
      if (!loose.length) return;
      this.strike('kite', loose, [], true);
    }
  }

  private act({ id, from }: Job): void {
    const { s, events } = this;
    const present = (cells: number[]): number[] => [...new Set(cells)].filter((c) => s.cells[c]);
    switch (id) {
      case 'tie':
        return this.strike(id, patches(s, around(s, from[0]!)).flat(), from);
      case 'twin':
        return this.strike(id, present(from.map((c) => mirror(s.width, c))), from);
      case 'vine':
        return this.strike(id, present(from.flatMap((c) => [c - s.width, c + s.width])), from);
      case 'coin':
        return this.strike(id, longest(s, false), from);
      case 'roll':
        return this.strike(id, longest(s, true), from);
      case 'burst':
      case 'spark':
        return this.strike(id, present(around(s, from[0]!, 2)), from);
      case 'crush':
        return this.strike(id, patches(s, [...s.cells.keys()])[0] ?? [], from);
      case 'grow':
        s.lanes.forEach((l) => l[0] && (l[0].n += GROWTH));
        events.push({ type: 'grown', by: id, amount: GROWTH });
        return;
      case 'post':
        s.steps++;
        events.push({ type: 'pushed', by: id });
    }
  }

  private strike(by: CharmId, cells: number[], from: number[], whole = false): void {
    if (!cells.length) return;
    const hits = cells.filter((c) => this.s.cells[c]).map((c) => this.hit(c, whole));
    this.events.push({ type: 'hit', by, hits, from });
    this.fell(hits);
  }
}
