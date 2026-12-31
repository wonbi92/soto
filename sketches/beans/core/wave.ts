import { mix, seeded } from './rng';
import type { Luck, Row, Shape } from './types';

export const COLS = 7;
/** Rows of sky. A 액 that sinks into row 6 is in the house. */
export const DEEP = 6;
/** Rows on screen at the start, and rows that still come: one after each of the first throws. */
export const FIRST = 3;
export const COMING = 8;
/** By then even the last row has either gone or got in. */
export const DAWN = COMING + DEEP;
/** The game pauses for a talisman after these throws. */
export const OFFERS = [2, 3, 5, 6, 8];
export const THICKEST = 100;

export const SHAPES: readonly Shape[] = ['pillar', 'wide', 'lump', 'loose'];

/** Wear one row takes in all, by the throw after which it comes. */
const BUDGET = [0, 14, 36, 160, 280, 375, 435, 490, 545];

/** What a row of each shape carries, so that none is the easy one. */
const HEFT: Record<Shape, number> = { pillar: 0.9, wide: 0.8, lump: 1, loose: 1 };

function row(shape: Shape, budget: number, at: number, step: number, rnd: (n: number) => number, luck: () => Luck): Row {
  const cells: Row = Array.from({ length: COLS }, () => null);
  const put = (c: number, hp: number) => { cells[c] = { luck: luck(), hp: Math.max(1, Math.min(THICKEST, Math.round(hp))), shape }; };
  budget *= HEFT[shape];
  if (shape === 'pillar') {
    const other = (at + 3 + (at % 2)) % COLS;
    for (let c = 0; c < COLS; c++) if (rnd(4) === 0) put(c, 1);
    put(at, budget * 0.44);
    put(other, budget * 0.36);
  } else if (shape === 'wide') {
    for (let c = 0; c < COLS; c++) put(c, budget / COLS + (rnd(3) - 1) * 0.6);
  } else if (shape === 'lump') {
    const a = (at + (step >> 1) * 2) % (COLS - 2);
    for (let i = 0; i < 3; i++) put(a + i, budget * (i === 1 ? 0.36 : 0.26));
  } else {
    for (let c = (step + at) % 2; c < COLS; c += 2) put(c, budget / 4 + rnd(2));
  }
  return cells;
}

export interface Wave { first: Row[]; coming: Row[]; offers: Luck[][] }

export function makeWave(seed: number): Wave {
  const rnd = seeded(mix(seed, 1));
  const any = (): Luck => rnd(5) as Luck;
  // Two waves of three rows, each with a shape and two lucks that lead.
  const shapes = [...SHAPES];
  const s1 = shapes.splice(rnd(shapes.length), 1)[0]!;
  const s2 = shapes.splice(rnd(shapes.length), 1)[0]!;
  const lead1 = [any(), any()];
  const lead2 = [any(), any()];
  const from = (lead: Luck[]) => (): Luck => (rnd(6) === 0 ? any() : lead[rnd(2)]!);
  const first: Row[] = [5, 7, 5].map((n) =>
    Array.from({ length: COLS }, (_, c) => (n === 7 || (c > 0 && c < COLS - 1) ? { luck: from(lead1)(), hp: 1, shape: 'loose' as Shape } : null)));
  const at1 = rnd(COLS);
  const at2 = (at1 + 2 + rnd(3)) % COLS;
  const coming: Row[] = [];
  for (let i = 1; i <= COMING; i++) {
    const [shape, at, lead] = i <= 2 ? (['loose', at1, lead1] as const) : i <= 5 ? ([s1, at1, lead1] as const) : ([s2, at2, lead2] as const);
    coming.push(row(shape, BUDGET[i]!, at, i, rnd, from([...lead])));
  }
  // Three different lucks each time, one of them a luck that leads in what comes next.
  const offers = OFFERS.map((after) => {
    const lead = (after < 5 ? lead1 : lead2)[rnd(2)]!;
    const rest = ([0, 1, 2, 3, 4] as Luck[]).filter((k) => k !== lead);
    const three = [lead, rest.splice(rnd(4), 1)[0]!, rest.splice(rnd(3), 1)[0]!];
    return [three.splice(rnd(3), 1)[0]!, three.splice(rnd(2), 1)[0]!, three[0]!];
  });
  return { first, coming, offers };
}
