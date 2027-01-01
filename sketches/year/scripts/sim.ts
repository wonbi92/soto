/**
 * The measurements. `npx tsx sketches/year/scripts/sim.ts [year 1-3, default all] [boards per choice] [quick]`.
 * "quick" only checks that every choice can win every night.
 */
import { fight, links, nameOf, totals, waysOf, YEARS, type Result, type Run, type Way } from '../core';
import { choices, climb, dice, hardest, idea, mergedBoard, owned, randomBoard } from './search';

const pct = (n: number): string => `${(100 * n).toFixed(1)}%`;
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const letters = (picks: number[]): string => picks.map((p) => 'ABC'[p]).join('');
const draw = (run: Run): string => run.things.filter((t) => run.at[t.id] !== undefined).sort((a, b) => run.at[a.id]! - run.at[b.id]!).map((t) => `${run.at[t.id]! + 1} ${nameOf(t)}`).join(', ');
/** Seconds on screen around a fight: the breath before, the pause after. */
const AROUND = 1.7;
const THINK = 30;
/** Looking at two gifts, taking one, reading the result. */
const CHOOSE = 9;

/** A table that wins in a given way, if the search finds one. */
function wins(all: Run, way: Way, seed: number): Run | null {
  const d = dice(seed);
  const value = (run: Run, r: Result): number => {
    if (r.won && waysOf(run, r).includes(way)) return 1e6;
    const near = r.won ? 1 : 1 - r.hp / run.foe.hp;
    const sum = r.shares.reduce((s, x) => s + x.harm, 0) || 1;
    const mine = way === 'time' ? Math.min(1, r.shares.reduce((s, x) => s + x.bought, 0) / run.foe.far) : r.shares.filter((s) => run.things.find((t) => t.id === s.id)?.el === way).reduce((s, x) => s + x.harm, 0) / sum;
    return 100 * near * (0.3 + mine);
  };
  for (let k = 0; k < 4; k++) {
    const top = hardest(all, d, 1, 5000, value, all.foe.hp);
    if (top.harm >= 1e6) return top.run;
  }
  return null;
}

const want = Number(process.argv[2] ?? 0);
const N = Number(process.argv[3] ?? 300);
const quick = process.argv[4] === 'quick';
YEARS.forEach((year, y) => {
  if (want && want !== y + 1) return;
  console.log(`\n===== ${year.name}: ${year.nights.map((n) => n.name).join(', ')}`);
  let began = performance.now();
  const answers = new Map<string, Run>();
  let missing = 0;
  year.nights.forEach((_, night) => {
    for (const picks of choices(y, night)) {
      const d = dice(night * 7 + 3);
      let c = { run: owned(y, picks), score: -1 };
      for (let k = 0; k < 20 && c.score <= 0; k++) c = climb(owned(y, picks), d, 8000);
      if (c.score > 0) answers.set(letters(picks), c.run);
      else {
        missing++;
        console.log(`  NO WIN FOUND: night ${night + 1} after ${letters(picks)}, best leaves ${pct(-c.score * 1.5)}`);
      }
    }
  });
  const total = year.nights.reduce((s, _, n) => s + choices(y, n).length, 0);
  console.log(`every choice can win every night: ${missing ? 'NO' : 'yes'}, ${total - missing}/${total} nights with their choices, checked in ${((performance.now() - began) / 1000).toFixed(1)} s`);
  if (quick) return;

  let yearFights = 0;
  year.nights.forEach((n, night) => {
    const list = choices(y, night);
    const rows = list.map((picks) => {
      const d = dice(11);
      const all = owned(y, picks);
      const share = (make: typeof randomBoard): number => Array.from({ length: N }, () => fight(make(all, d), false).won).filter(Boolean).length / N;
      const top = hardest(all, d, 2, 2500, (run) => totals(run).harm);
      return { picks, random: share(randomBoard), merged: share(mergedBoard), harm: top.harm, last: answers.has(letters(picks)) ? fight(answers.get(letters(picks))!, false).time / 10 : 9 };
    }).sort((a, b) => a.random - b.random);
    const harms = rows.map((r) => r.harm).sort((a, b) => a - b);
    const secs = mean(rows.map((r) => r.last));
    yearFights += secs + AROUND;
    console.log(`${night + 1} ${n.name} ${n.foe.name} hp ${n.foe.hp}, ${n.foe.far / 10} s: random tables win ${pct(mean(rows.map((r) => r.random)))} (hardest choice ${letters(rows[0]!.picks)} ${pct(rows[0]!.random)}, easiest ${letters(rows.at(-1)!.picks)} ${pct(rows.at(-1)!.random)}); merge-and-fill wins ${pct(mean(rows.map((r) => r.merged)))}; best harm a second ${harms[0]!.toFixed(0)} / ${harms[harms.length >> 1]!.toFixed(0)} / ${harms.at(-1)!.toFixed(0)} (worst, middle, best choice); fight on screen ${(secs + AROUND).toFixed(1)} s`);
  });
  console.log(`a year on screen: fights ${yearFights.toFixed(0)} s, with ${THINK} s of thought and ${CHOOSE} s of choosing a night ${((yearFights + year.nights.length * (THINK + CHOOSE)) / 60).toFixed(1)} min`);

  // The player who takes the first gift every time, merges everything and fills the table.
  const first = year.nights.map((_, night) => {
    const d = dice(5);
    const all = owned(y, Array(night + 1).fill(0) as number[]);
    return Array.from({ length: 1000 }, () => fight(mergedBoard(all, d), false).won).filter(Boolean).length / 1000;
  });
  console.log(`first gift, merge, fill: wins ${first.map((p, i) => `${i + 1}: ${pct(p)}`).join('  ')}; gets through the whole year on first tries ${pct(first.reduce((a, b) => a * b, 1))}`);

  // Ways to finish.
  began = performance.now();
  const ends = choices(y, year.nights.length - 1);
  const ideas = new Set([...answers].filter(([k]) => k.length === year.nights.length).map(([, r]) => idea(r)));
  const natural: Record<string, number> = {};
  for (const picks of ends) {
    const d = dice(99);
    for (let k = 0; k < 6; k++) {
      const c = climb(owned(y, picks), d, 8000);
      if (c.score > 0) for (const w of waysOf(c.run, fight(c.run, false))) natural[w] = (natural[w] ?? 0) + 1;
    }
  }
  console.log(`winning tables of the last night, ${ends.length} choices: ${ideas.size} different sets of element and tool; won by ${JSON.stringify(natural)}`);
  for (const way of ['fire', 'water', 'wind', 'bolt', 'time'] as const) {
    const got = ends.map((p) => [p, wins(owned(y, p), way, 17)] as const).filter((x) => x[1]);
    const shown = got[got.length >> 1];
    console.log(`  seal ${way}${year.ways.includes(way) ? '' : ' (not offered)'}: ${got.length}/${ends.length} choices${shown ? `, e.g. ${letters(shown[0])}: ${draw(shown[1]!)} [${links(shown[1]!).map((l) => l.what).sort().join(' ')}]` : ''}`);
  }
  console.log(`  (${((performance.now() - began) / 1000).toFixed(0)} s)`);
});
