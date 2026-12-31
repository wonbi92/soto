import { seeded } from './rng';
import { OWN } from './rules';
import type { Kind, Lane, NightDef, Wisp } from './types';

type Rng = (size: number) => number;
const shuffle = <T>(list: readonly T[], rng: Rng): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

/** How many 액 come down the three lanes, heaviest first; how many of them are big; over how many beats. */
export const PLAN: readonly { lanes: [number, number, number]; big: number; beats: number }[] = [
  { lanes: [2, 2, 1], big: 0, beats: 6 },
  { lanes: [3, 2, 2], big: 0, beats: 8 },
  { lanes: [5, 3, 2], big: 0, beats: 9 },
  { lanes: [6, 4, 3], big: 0, beats: 10 },
  { lanes: [8, 6, 5], big: 5, beats: 11 },
  { lanes: [11, 9, 8], big: 12, beats: 12 },
  { lanes: [16, 14, 12], big: 20, beats: 12 },
];

/** Night `night` of the run `seed`, with the offer of the day before it. The same numbers give the same night. */
export function nightDef(seed: number, night: number): NightDef {
  // The run leans on two of the five lucks and a little on a third, so that a house can be built for it.
  const lean = shuffle([0, 1, 2, 3, 4] as Kind[], seeded(seed));
  const rng = seeded(Math.imul(seed, 31) + night * 7919);
  const colour = (): Kind => lean[[0, 0, 0, 0, 1, 1, 1, 2, 2, 3][rng(10)]!]!;
  const plan = PLAN[night - 1]!;
  const lanes = shuffle([0, 1, 2] as Lane[], rng);
  const wisps: Wisp[] = [];
  plan.lanes.forEach((count, i) => {
    const main = colour();
    let side = colour();
    if (side === main) side = colour();
    // They come in clumps, so that sweeping several at once is worth something.
    for (let n = 0; n < count; n++) {
      const at = Math.floor(((n - (n % 2)) * plan.beats) / count);
      wisps.push({ lane: lanes[i]!, kind: n % 3 === 2 ? side : main, hp: OWN, at });
    }
  });
  for (let i = 0; i < plan.big; i++) wisps[rng(wisps.length)]!.hp = 2 * OWN;
  wisps.sort((a, b) => a.at - b.at || a.lane - b.lane);

  // One of the three always answers a colour of the coming night.
  const coming = wisps[rng(wisps.length)]!.kind;
  const others = shuffle(([0, 1, 2, 3, 4] as Kind[]).filter((k) => k !== coming), rng);
  return { wisps, offer: shuffle([coming, others[0]!, others[1]!], rng) as [Kind, Kind, Kind] };
}
