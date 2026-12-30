/** The rules again, without events and on flat arrays, for searching: tests/rules.test.ts holds it to the real engine. */
import { BEAM, burnCells, isExposed, neighbours, roomsOf, SLOTS, type GameState, type Kind, type LevelDef } from '../src/core';

/**
 * Which lane heads a fire pulls in. `chain` is the rule of the game: those whose colour some fire of this tap has uncovered.
 * `last`: only what the talisman that burned last uncovered. `any`: whose colour lies open at all once something has burned.
 */
export type Join = 'none' | 'last' | 'chain' | 'any';

export interface Pos {
  tags: Int8Array;
  exposed: Uint8Array;
  lane: [number, number, number];
  /** Waiting talismans, longest first, as kind * 32 + left. */
  held: number[];
  left: number;
  /** Share still to come or waiting, by colour, and tags standing, by colour. */
  share: number[];
  stand: number[];
  status: 0 | 1 | -1;
  pairs: number;
  fires: number;
  burnt: number;
  /** Taps with a chain of three or more, the longest chain, and the most tags one tap has taken. */
  threes: number;
  longest: number;
  most: number;
  /** Totals of the last tap. */
  tapPairs: number;
  tapFires: number;
}

export class Board {
  readonly units: { kind: Kind; share: number }[][];
  private readonly near: number[][];
  private readonly cellsOf: number[][] = [[], [], [], [], []];
  private readonly burn: number[][] = [];
  private readonly cols: number;
  readonly start: Pos;

  constructor(def: LevelDef, game: GameState, private readonly join: Join = 'chain') {
    this.units = game.lanes.map((l) => l.map((u) => ({ ...u })));
    this.cols = game.cols;
    const n = game.tags.length;
    const room = roomsOf(def);
    this.near = game.tags.map((_, c) => neighbours(c, game.cols, n).filter((m) => game.tags[m] !== null && game.tags[m] !== BEAM));
    game.tags.forEach((t, c) => {
      const tag = t !== null && t !== BEAM;
      if (tag) this.cellsOf[t]!.push(c);
      for (let k = 0; k < 5; k++) this.burn.push(tag ? burnCells(c, [k as Kind], game.cols, n).filter((m) => room[m] === room[c]) : []);
    });
    const count = (f: (k: number) => number) => [0, 1, 2, 3, 4].map(f);
    this.start = {
      tags: Int8Array.from(game.tags, (t) => (t === null || t === BEAM ? -1 : t)),
      exposed: Uint8Array.from(game.tags, (_, c) => Number(isExposed(game, c))),
      lane: [0, 0, 0], held: [], status: 0, pairs: 0, fires: 0, burnt: 0, threes: 0, longest: 0, most: 0, tapPairs: 0, tapFires: 0,
      left: game.tags.filter((t) => t !== null && t !== BEAM).length,
      share: count((k) => this.units.flat().reduce((a, u) => a + (u.kind === k ? u.share : 0), 0)),
      stand: count((k) => this.cellsOf[k]!.length),
    };
  }

  head(p: Pos, lane: number): { kind: Kind; share: number } | undefined {
    return this.units[lane]![p.lane[lane]!];
  }
  reaches(p: Pos, kind: number): boolean {
    for (const c of this.cellsOf[kind]!) if (p.tags[c] === kind && p.exposed[c]) return true;
    return false;
  }
  /** How many tags of a colour lie open. */
  open(p: Pos, kind: number): number {
    let n = 0;
    for (const c of this.cellsOf[kind]!) if (p.tags[c] === kind && p.exposed[c]) n++;
    return n;
  }
  short(p: Pos): number {
    let n = 0;
    for (let k = 0; k < 5; k++) n += Math.max(0, p.stand[k]! - p.share[k]!);
    return n;
  }
  /** The next tag of a colour among the open ones; `ready` may still name some that are gone. */
  private next(p: Pos, ready: number[], last: number): number {
    let best = -1;
    let score = Infinity;
    const { cols } = this;
    const row = (last / cols) | 0;
    const col = last % cols;
    for (const c of ready) {
      if (p.tags[c]! < 0) continue;
      const y = (c / cols) | 0;
      const s = last < 0 ? -y : (y - row) ** 2 + ((c % cols) - col) ** 2;
      if (s < score || (s === score && c < best)) {
        score = s;
        best = c;
      }
    }
    return best;
  }

  tap(before: Pos, lane: number): Pos {
    const p: Pos = {
      ...before, tags: before.tags.slice(), exposed: before.exposed.slice(), lane: [...before.lane], share: before.share.slice(), stand: before.stand.slice(), tapPairs: 0, tapFires: 0, held: [],
    };
    const unit = this.head(before, lane)!;
    p.lane[lane]!++;
    const live = before.held.map((h) => ({ kind: h >> 5, left: h & 31, lit: false }));
    const me = { kind: unit.kind as number, left: unit.share, lit: false };
    live.push(me);
    type T = typeof me;
    const ready = this.cellsOf.map((cells) => cells.filter((c) => p.tags[c]! >= 0 && p.exposed[c]));
    const can = (kind: number): boolean => ready[kind]!.some((c) => p.tags[c]! >= 0);
    const opened: number[] = [];
    const by: T[] = [];
    const hot: boolean[] = [];
    const remove = (c: number, who: T, fire: boolean): void => {
      p.stand[p.tags[c]!]!--;
      p.tags[c] = -1;
      p.left--;
      for (const n of this.near[c]!)
        if (p.tags[n]! >= 0 && !p.exposed[n]) {
          p.exposed[n] = 1;
          ready[p.tags[n]!]!.push(n);
          opened.push(n);
          by.push(who);
          hot.push(fire);
        }
    };
    const run = (t: T, a: number, b: number, at = -1): void => {
      let last = at;
      while (t.left > 0) {
        const c = this.next(p, ready[t.kind]!, last);
        if (c < 0) return;
        remove(c, t, a >= 0);
        t.left--;
        p.share[t.kind]!--;
        for (const k of [a, b])
          if (k >= 0)
            for (const n of this.burn[c * 5 + k]!)
              if (p.tags[n]! >= 0) {
                remove(n, t, true);
                p.burnt++;
              }
        last = c;
      }
    };
    const sweep = (): void => {
      for (let i = live.length - 1; i >= 0; i--) {
        const t = live[i]!;
        if (t.left === 0 || !p.stand[t.kind]) {
          p.share[t.kind]! -= t.left;
          live.splice(i, 1);
        }
      }
    };
    run(me, -1, -1);
    sweep();
    let since = 0;
    let burner: T | null = null;
    /** A tag still up that fire uncovered, for the head of a lane to come to. */
    const lure = (kind: number): number => {
      if (this.join === 'any') return this.next(p, ready[kind]!, -1);
      for (let i = this.join === 'last' ? since : 0; i < opened.length; i++) if (p.tags[opened[i]!] === kind && hot[i] && (this.join === 'chain' || by[i] === burner)) return opened[i]!;
      return -1;
    };
    for (;;) {
      let t = live.find((w) => can(w.kind));
      let at = -1;
      let from = -1;
      if (t) {
        const i = opened.findIndex((c) => p.tags[c] === t!.kind);
        from = i >= 0 && by[i]!.lit ? by[i]!.kind : -1;
      } else if (burner && this.join !== 'none' && live.length < SLOTS - 1) {
        for (let l = 0; l < 3 && !t; l++) {
          const u = this.head(p, l);
          if (!u || (at = lure(u.kind)) < 0) continue;
          p.lane[l]!++;
          t = { kind: u.kind, left: u.share, lit: false };
          live.push(t);
          const i = opened.indexOf(at);
          from = i >= 0 && by[i]!.lit ? by[i]!.kind : (burner as T).kind;
        }
      }
      if (!t) break;
      const pair = from >= 0 && from !== t.kind;
      p.fires++;
      p.tapFires++;
      if (pair) {
        p.pairs++;
        p.tapPairs++;
      }
      t.lit = true;
      since = opened.length;
      burner = t;
      run(t, t.kind, pair ? from : -1, at);
      sweep();
    }
    p.longest = Math.max(p.longest, p.tapFires);
    if (p.tapFires > 2) p.threes++;
    p.most = Math.max(p.most, before.left - p.left);
    for (let i = 0; i < 3; i++)
      for (let u = this.head(p, i); u && !p.stand[u.kind]; u = this.head(p, i)) {
        p.share[u.kind]! -= u.share;
        p.lane[i]!++;
      }
    p.held = live.map((t) => t.kind * 32 + t.left);
    p.status = p.left === 0 ? 1 : live.length >= SLOTS || this.units.every((l, i) => p.lane[i]! >= l.length) ? -1 : 0;
    return p;
  }

  moves(p: Pos): number[] {
    return p.status ? [] : [0, 1, 2].filter((l) => p.lane[l]! < this.units[l]!.length);
  }
  key(p: Pos): string {
    let k = `${p.lane}|${p.held}|`;
    // Six cells to a character: which tags are still up says everything else.
    for (let c = 0; c < p.tags.length; c += 6) {
      let bits = 0;
      for (let i = 0; i < 6; i++) bits = bits * 2 + (p.tags[c + i]! >= 0 ? 1 : 0);
      k += String.fromCharCode(48 + bits);
    }
    return k;
  }
}
