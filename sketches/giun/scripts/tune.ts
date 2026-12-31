/** The highest health a round's 액 can have and still be beaten, with and without the neighbours; the spread for random and merged boards. */
import { fight, ROUNDS, type Foe, type Without } from '../core';
import { change, climb, dice, mergedBoard, randomBoard } from './search';

const only = process.argv[2]?.split(',').map((n) => Number(n) - 1);
const HUGE = 100000;
ROUNDS.forEach((r, round) => {
  if (only && !only.includes(round)) return;
  const foe = r.foe as Foe;
  const real = foe.hp;
  foe.hp = HUGE;
  const d = dice(round + 1);
  const spread = (make: typeof randomBoard): string => {
    const l = Array.from({ length: 4000 }, () => HUGE - fight(make(round, d), false).hp).sort((a, b) => b - a);
    return [0, 0.01, 0.03, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1].map((q) => `${q * 100}%:${l[Math.min(3999, Math.floor(q * 4000))]}`).join(' ');
  };
  const best = (ban: Without): number => {
    let top = 0;
    for (let k = 0; k < 14; k++) {
      let run = randomBoard(round, d);
      let s = HUGE - fight(run, false, ban).hp;
      for (let i = 0, heat = 25; i < 6000; i++, heat *= 0.9992) {
        let next = change(run, d);
        if (next && d(2)) next = change(next, d);
        if (!next) continue;
        const v = HUGE - fight(next, false, ban).hp;
        if (v >= s || d(1000) / 1000 < Math.exp((v - s) / heat)) [run, s] = [next, v];
        top = Math.max(top, s);
      }
    }
    return top;
  };
  console.log(`${round + 1} ${foe.name} hp ${real} far ${foe.far} fog ${foe.fog ?? 0} shell ${foe.shell ?? 0}: best ${best({})}, no reaction ${best({ good: true })}, no bells ${best({ bells: true })}`);
  console.log(`   random ${spread(randomBoard)}\n   merged ${spread(mergedBoard)}`);
  foe.hp = real;
});
void climb;
