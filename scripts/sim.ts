/** Measures of the six levels: `npm run sim`. Nothing here is shown to a player. */
import { LEVELS, pairName } from '../src/content';
import { createGame, seeded, toBurn, type Kind } from '../src/core';
import { burner, every, longest, losable, pairs, plain, plainBurner, planKey, play, random, spread } from './bot';
import { Board } from './fast';

const N = Number(process.argv[2] ?? 4000);
const pc = (n: number): string => `${Math.round(n * 100)}%`;
const table = (head: string[], rows: (string | number)[][]): void => {
  const all = [head, ...rows.map((r) => r.map(String))];
  const wide = head.map((_, i) => Math.max(...all.map((r) => r[i]!.length)));
  for (const r of all) console.log(r.map((c, i) => c.padEnd(wide[i]!)).join('  '));
  console.log('');
};

const wins: (string | number)[][] = [];
const rooms: (string | number)[][] = [];
for (const def of LEVELS) {
  const b = new Board(def);
  const rate = (who: typeof random, n: number): { won: number; plans: Set<string>; lengths: number[] } => {
    const pick = seeded(def.id * 1000 + n);
    const plans = new Set<string>();
    const lengths: number[] = [];
    let won = 0;
    for (let i = 0; i < n; i++) {
      const p = play(b, who, pick);
      lengths.push(...p.lines.map((l) => l.line.length));
      if (!p.won) continue;
      won++;
      plans.add(planKey(p));
    }
    return { won: won / n, plans, lengths };
  };
  const any = rate(random, N);
  const long = rate(longest, N);
  const top = rate(burner, Math.max(20, N / 40));
  const tags = b.rooms.reduce((n, r) => n + r.size, 0);
  const small = (l: number[]): string => (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1);
  wins.push([
    def.id, tags, b.rooms.length, b.tray.length, toBurn(createGame(def)), pc(any.won), pc(long.won), pc(top.won), pc(rate(pairs, Math.max(20, N / 40)).won),
    pc(Math.max(rate(plain, N).won, rate(plainBurner, N / 10).won)), new Set([...any.plans, ...long.plans, ...top.plans]).size, small(top.lengths), def.id < 3 ? ({ true: 'yes', false: 'never', null: '?' })[String(losable(b, 3e6)) as 'true'] : '',
  ]);
  b.rooms.forEach((r, i) => {
    const s = spread(b, i);
    const four: number[] = [];
    every({ board: b, tags: b.rooms.map((x) => x.start), tray: b.tray }, i, 4, (line, burned) => line.length === 4 && four.push(burned));
    four.sort((x, y) => y - x);
    const kinds = [...new Set(s.line.map((t) => t.kind))] as Kind[];
    rooms.push([def.id, i + 1, r.size, `${s.best}/${s.median}/${s.worst}`, (s.best / Math.max(1, s.median)).toFixed(1), `${kinds.length > 1 ? pairName(kinds) : 'one luck'} ${s.line.map((t) => `${t.kind}:${t.share}`).join('>')}`, four.length ? `${four[0]}/${four[Math.floor(four.length / 2)]}/${four.at(-1)}` : '-']);
  });
}
console.log(`random: any room, 1-4 talismans that each find something. A: always as long as it goes, colours at random. B: tries every line, lays the one that burns most.\nB of 2: the same with at most two. same: one or two of the same colour, the better of at random and by trying. plans: different winning sets of lines met.\n`);
table(['level', 'tags', 'rooms', 'talismans', 'to burn', 'random', 'A', 'B', 'B of 2', 'same', 'plans', 'B length', 'can be lost'], wins);
console.log('Burned in a fresh room, best/middle/worst: by every line of two, and by every line of four.');
table(['level', 'room', 'tags', 'two', 'best:middle', 'best two', 'four'], rooms);
