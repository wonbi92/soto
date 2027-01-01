/**
 * The measurements. `npx tsx sketches/keeper/scripts/sim.ts [part] [year 1-3, default all]`, part: ends (every choice can win every night, without
 * the skill), shape (how the best tables differ between keepers), skill (what the skill is worth), seals, time; default all of them.
 */
import { active, beside, fight, KEEPERS, links, nameOf, SLOTS, waysOf, YEARS, type Keeper, type Result, type Run, type Way } from '../core';
import { change, choices, climb, dice, hardest, HUGE, mergedBoard, owned, randomBoard } from './search';

const pct = (n: number): string => `${(100 * n).toFixed(0)}%`;
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const letters = (picks: number[]): string => picks.map((p) => 'ABC'[p]).join('');
const on = (run: Run) => run.things.filter((t) => run.at[t.id] !== undefined).sort((a, b) => run.at[a.id]! - run.at[b.id]!);
const draw = (run: Run): string => on(run).map((t) => `${run.at[t.id]! + 1} ${nameOf(t)}`).join(', ');
const some = <T>(l: T[], most: number): T[] => (l.length <= most ? l : l.filter((_, i) => i % Math.ceil(l.length / most) === 0));
/** Seconds on screen around a fight: the breath before, the pause after. */
const AROUND = 1.7;
const THINK = 30;
/** Looking at two gifts, taking one, reading the result. */
const CHOOSE = 9;
const WAYS = ['fire', 'water', 'wind', 'bolt', 'time'] as const;
const part = process.argv[2] ?? 'all';
const only = Number(process.argv[3] ?? 0);
const years = YEARS.map((_, i) => i).filter((y) => !only || only === y + 1);
const doing = (p: string): boolean => part === 'all' || part === p;

// ---------- every choice can win every night, and the time on screen ----------
if (doing('ends') || doing('time')) {
  console.log('\n== Without the skill: nights with their choices that can be won, and seconds of the fights found');
  for (const y of years) for (const keeper of KEEPERS) {
    const began = performance.now();
    let [total, won] = [0, 0];
    const secs = YEARS[y]!.nights.map((_, night) => mean(choices(y, night).map((picks) => {
      total++;
      const d = dice(night * 7 + 3);
      let c = climb(owned(y, picks, keeper), d, 8000);
      for (let k = 0; k < 19 && c.score <= 0; k++) c = climb(owned(y, picks, keeper), d, 8000);
      if (c.score > 0) won++;
      else console.log(`  NO WIN FOUND: ${keeper}, night ${night + 1} after ${letters(picks)}`);
      return fight(c.run, false).time / 10;
    })));
    const fights = secs.reduce((a, b) => a + b + AROUND, 0);
    console.log(`year ${y + 1} ${keeper}: ${won}/${total} in ${((performance.now() - began) / 1000).toFixed(1)} s; fights ${secs.map((s) => (s + AROUND).toFixed(1)).join(' ')} = ${fights.toFixed(0)} s; a year with ${THINK} s of thought and ${CHOOSE} s of choosing a night ${((fights + secs.length * (THINK + CHOOSE)) / 60).toFixed(1)} min`);
  }
}

// ---------- the shape of the best tables ----------
/** The eight ways to turn or mirror the table: what is the same table to the eye. */
const TURNS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => Array.from({ length: SLOTS }, (_, s) => {
  let [x, y] = [s % 3, Math.floor(s / 3)];
  if (k & 4) x = 2 - x;
  for (let i = 0; i < (k & 3); i++) [x, y] = [2 - y, x];
  return y * 3 + x;
}));
/** Harm of a table under another keeper, turned the way that suits that keeper best. */
const moved = (run: Run, keeper: Keeper | undefined): number => Math.max(...TURNS.map((turn) => {
  const { keeper: _, ...bare } = run;
  return HUGE - fight({ ...bare, ...(keeper ? { keeper } : {}), at: Object.fromEntries(Object.entries(run.at).map(([id, s]) => [id, turn[s]!])) }, false).hp;
}));
if (doing('shape')) {
  console.log('\n== The tables that do the most harm in a fight, for the same gifts (no skill; last two nights of each year)');
  const crew = [undefined, ...KEEPERS];
  for (const y of years) for (const night of [YEARS[y]!.nights.length - 2, YEARS[y]!.nights.length - 1]) {
    const use = some(choices(y, night), 12);
    console.log(`\nyear ${y + 1} night ${night + 1}, ${use.length} choices`);
    const best = use.map((picks) => crew.map((k) => hardest(owned(y, picks, k), dice(7), 6, 5000)));
    crew.forEach((k, i) => {
      const rows = best.map((b) => b[i]!);
      const facts = rows.map(({ run, harm }, c) => {
        const shares = [...fight(run, false).shares].sort((a, b) => b.harm - a.harm);
        const sum = shares.reduce((s, x) => s + x.harm, 0) || 1;
        const all = links(run);
        const team = active(run);
        const hero = team.find((a) => a.thing.id === shares[0]!.id)!;
        return {
          top: shares[0]!.harm / sum, second: (shares[1]?.harm ?? 0) / sum, at: hero.slot, bell: hero.bells.length > 0, used: Object.values(run.at), ratio: harm / best[c]![0]!.harm,
          links: all.length, mine: all.filter((l) => !beside(run.at[l.a]!, run.at[l.b]!)).length,
          worn: team.filter((a) => a.from !== undefined).length, far: team.filter((a) => a.from !== undefined && !beside(a.slot, run.at[a.from]!)).length,
          bells: team.reduce((n, a) => n + a.bells.filter((b) => !beside(a.slot, run.at[b]!)).length, 0),
          mid: run.things.find((t) => run.at[t.id] === 4),
        };
      });
      const share = (test: (f: (typeof facts)[number]) => boolean): string => pct(facts.filter(test).length / facts.length);
      const r = facts.map((f) => f.ratio).sort((a, b) => a - b);
      console.log(`${(k ?? 'plain').padEnd(6)} top tool ${pct(mean(facts.map((f) => f.top)))}, second ${pct(mean(facts.map((f) => f.second)))}, top has a bell ${share((f) => f.bell)}; top tool in the middle ${share((f) => f.at === 4)}, side ${share((f) => f.at % 2 === 1)}, corner ${share((f) => f.at !== 4 && f.at % 2 === 0)}; dishes used ${mean(facts.map((f) => f.used.length)).toFixed(1)} [${Array.from({ length: SLOTS }, (_, s) => pct(facts.filter((f) => f.used.includes(s)).length / facts.length)).join(' ')}]; reactions ${mean(facts.map((f) => f.links)).toFixed(1)}, of them on links the plain table lacks ${mean(facts.map((f) => f.mine)).toFixed(1)}, bells heard over such links ${mean(facts.map((f) => f.bells)).toFixed(1)}; tools wearing a shared element ${mean(facts.map((f) => f.worn)).toFixed(1)} (${mean(facts.map((f) => f.far)).toFixed(1)} over such links); harm against plain x${r[0]!.toFixed(2)} / ${r[r.length >> 1]!.toFixed(2)} / ${r.at(-1)!.toFixed(2)} (worst, middle, best)`);
      console.log(`       its tables under the others keep ${crew.map((o, j) => (i === j ? '' : `${o ?? 'plain'} ${pct(mean(rows.map(({ run }, c) => Math.min(1, moved(run, o) / best[c]![j]!.harm))))}`)).filter(Boolean).join(', ')} of what those do best`);
    });
    const c = use.length >> 1;
    crew.forEach((k, i) => console.log(`   ${letters(use[c]!)} ${k ?? 'plain'}: ${draw(best[c]![i]!.run)} (harm ${best[c]![i]!.harm.toFixed(0)})`));
  }
}

// ---------- what the skill is worth ----------
if (doing('skill')) {
  console.log('\n== Tables laid without a plan that win: no skill, skill at once, skill at its best moment (what it brings then)');
  for (const y of years) YEARS[y]!.nights.forEach((n, night) => {
    const list = choices(y, night);
    const each = Math.ceil(2400 / list.length);
    console.log(`year ${y + 1} night ${night + 1} ${n.foe.hp}: ` + KEEPERS.map((keeper) => [randomBoard, mergedBoard].map((make) => {
      const d = dice(11);
      let [all, none, early, best] = [0, 0, 0, 0];
      const spans: number[] = [];
      for (const picks of list) for (let i = 0; i < each; i++) {
        all++;
        const run = make(owned(y, picks, keeper), d);
        const f = fight(run, false);
        if (f.won) { none++; early++; best++; continue; }
        if (fight(run, false, {}, 1).won) early++;
        let moments = 0;
        for (let t = 1; t <= f.time; t++) if (fight(run, false, {}, t).won) moments++;
        if (moments) { best++; spans.push(moments / 10); }
      }
      spans.sort((a, b) => a - b);
      return `${pct(none / all)} ${pct(early / all)} ${pct(best / all)}${make === randomBoard ? ` (window ${(spans[spans.length >> 1] ?? 0).toFixed(1)} s)` : ''}`;
    }).join(' | merged ')).map((s, i) => `${KEEPERS[i]} ${s}`).join(';  '));
  });
}

// ---------- which seals can be earned ----------
/** A table, and if allowed a moment for the skill, that wins in a given way. */
function wins(all: Run, way: Way, seed: number, skilled: boolean): { run: Run; at?: number } | null {
  const d = dice(seed);
  const value = (run: Run, r: Result): number => {
    if (r.won && waysOf(run, r).includes(way)) return 1e6;
    const close = r.won ? 1 : 1 - r.hp / run.foe.hp;
    const worn = new Map(active(run).map((a) => [a.thing.id, a.thing.el]));
    const sum = r.shares.reduce((s, x) => s + x.harm, 0) + (r.skill?.harm ?? 0) || 1;
    const mine = way === 'time' ? Math.min(1, r.shares.reduce((s, x) => s + x.bought, r.skill?.bought ?? 0) / run.foe.far) : (r.shares.filter((s) => worn.get(s.id) === way).reduce((s, x) => s + x.harm, 0) + (r.skill?.by[way] ?? 0)) / sum;
    return 100 * close * (0.3 + mine);
  };
  for (let k = 0; k < 4; k++) {
    let run = randomBoard(all, d);
    let at = skilled ? 1 + d(80) : undefined;
    let s = value(run, fight(run, false, {}, at));
    for (let i = 0, heat = 0.15; i < 5000; i++, heat *= 0.9993) {
      let next: Run = run;
      const then = skilled && d(4) === 0 ? 1 + d(85) : at;
      for (let j = 1 + d(3); j > 0; j--) next = change(next, d) ?? next;
      const v = value(next, fight(next, false, {}, then));
      if (v >= s || d(1000) / 1000 < Math.exp((Math.log(v + 5) - Math.log(s + 5)) / heat)) [run, s, at] = [next, v, then];
      if (s >= 1e6) return { run, ...(at ? { at } : {}) };
    }
  }
  return null;
}
if (doing('seals')) {
  console.log('\n== Seals: choices of a whole year after which each can be earned on the last night, without and with the skill');
  for (const y of years) for (const keeper of KEEPERS) {
    const ends = some(choices(y, YEARS[y]!.nights.length - 1), 24);
    console.log(`year ${y + 1} ${keeper} (${ends.length} choices): ` + WAYS.map((way) => {
      const n = [false, true].map((skilled) => ends.filter((p) => wins(owned(y, p, keeper), way, 17, skilled)).length);
      return `${way}${YEARS[y]!.ways.includes(way) ? '' : ' (not offered)'} ${n[0]} -> ${n[1]}`;
    }).join(', '));
  }
}
