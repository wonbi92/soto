/** `npm run sim [plays]`: what every level asks for, how the ways of playing fare on it, and which pairs of lucks fire. */
import { LEVELS, PAIR_NAMES } from '../src/content';
import { createGame, roomsOf, seeded, step, toBurn } from '../src/core';
import { anyOrder, board, fewestPairs, owner, play, solve } from './bot';
import { average, measure } from './measure';

const plays = Number(process.argv[2] ?? 1000);
const pct = (x: number) => `${(100 * x).toFixed(x > 0 && x < 0.01 ? 1 : 0)}%`;
const line = (cells: (string | number)[]) => console.log(`| ${cells.join(' | ')} |`);
const head = (cells: string[]) => (line(cells), line(cells.map(() => '---')));

console.log('What a level asks for');
head(['level', 'board', 'rooms', 'colours', 'tags', 'talismans', 'share', 'to burn', 'by colour', 'lanes']);
for (const l of LEVELS) {
  const s = createGame(l);
  const tags = l.rows.join('').replace(/[.#]/g, '').length;
  const units = s.lanes.flat();
  const share = units.reduce((n, u) => n + u.share, 0);
  const by = [0, 1, 2, 3, 4].map((k) => l.rows.join('').split(String(k)).length - 1 - units.reduce((n, u) => n + (u.kind === k ? u.share : 0), 0));
  line([l.id, `${s.cols}×${l.rows.length}`, new Set(roomsOf(l).filter((r) => r >= 0)).size, new Set(units.map((u) => u.kind)).size, tags, units.length, share, toBurn(s), by.map((n, k) => (n ? `${'연재공건액'[k]}${n}` : '')).filter(Boolean).join(' ') || '-', s.lanes.map((x) => x.length).join('+')]);
}

console.log(`\nWins (${plays} plays for the quick ones)`);
head(['level', 'random', 'just sending', 'owner looks 2 ahead', '3 ahead', '5 ahead', 'after first pair, sending (owner start)', '(random start)', 'fewest pairs', 'parks ≤2']);
const rows = LEVELS.map((l) => ({ l, m: measure(l, plays), b: board(l) }));
for (const { l, m, b } of rows) {
  const after = ({ plays: p, tried }: typeof m.after) => `${pct(average(p).win)} of ${p.length}/${tried}`;
  line([l.id, pct(m.random.win), pct(m.sender.win), pct(m.owner2.win), pct(m.owner3.win), pct(m.owner5.win), after(m.after), after(m.afterRandom), fewestPairs(b) ?? '?', solve(b, { parked: 2 }).order ? 'wins' : 'NO']);
}
for (const l of LEVELS.slice(0, 3)) {
  const x = anyOrder(board(l));
  console.log(`level ${l.id}: ${x.losable ? 'CAN BE LOST' : 'any order wins'}, at least ${x.minFires} fires`);
}

console.log('\nPer play: taps, fires, pairs, tags burned');
head(['level', 'random', 'owner 3 ahead', 'owner 5 ahead', 'to burn / burned by owner 5']);
for (const { l, m } of rows) {
  const f = (r: typeof m.random) => `${r.taps.toFixed(1)} · ${r.fires.toFixed(1)} · ${r.pairs.toFixed(1)} · ${r.burnt.toFixed(0)}`;
  line([l.id, f(m.random), f(m.owner3), f(m.owner5), l.id > 3 ? (toBurn(createGame(l)) / m.owner5.burnt).toFixed(2) : '-']);
}

console.log('\nPairs per owner play (3 ahead)');
head(['pair', ...LEVELS.map((l) => String(l.id))]);
const count = new Map<string, number[]>();
for (const { l, b } of rows)
  for (let i = 0; i < 40; i++) {
    let s = createGame(l);
    for (const lane of play(b, owner(2), seeded(i + 1)).order) {
      const r = step(s, { type: 'tap', lane });
      for (const e of r.events)
        if (e.type === 'ignite' && e.shapes.length > 1) {
          const key = [...e.shapes].sort().join('');
          const row = count.get(key) ?? count.set(key, LEVELS.map(() => 0)).get(key)!;
          row[l.id - 1]! += 1 / 40;
        }
      s = r.state;
    }
  }
for (const [key, name] of Object.entries(PAIR_NAMES)) line([name, ...(count.get(key) ?? LEVELS.map(() => 0)).map((n) => (n ? n.toFixed(1) : '·'))]);
