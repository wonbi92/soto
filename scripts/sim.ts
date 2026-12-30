/** `npm run sim [plays]`: what every level asks for, how the ways of playing fare on it, and which pairs of lucks fire. */
import { LEVELS, PAIR_NAMES } from '../src/content';
import { createGame, roomsOf, seeded, shortage, step, toBurn } from '../src/core';
import { anyOrder, board, casual, CASUAL, play } from './bot';
import type { Board } from './fast';
import { average, chains, many, measure } from './measure';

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

/** While all three lanes still have something, how many of the heads can do something at once. */
function useful(b: Board): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < 200; i++) {
    let p = b.start;
    for (const lane of play(b, casual(CASUAL.middle), seeded(i + 1)).order) {
      const heads = b.moves(p);
      if (heads.length === 3) {
        n++;
        sum += heads.filter((l) => b.reaches(p, b.head(p, l)!.kind)).length;
      }
      p = b.tap(p, lane);
    }
  }
  return sum / n;
}

console.log(`\nWins (${plays} plays)`);
head(['level', 'casual shy', 'casual middle', 'casual eager', 'random', 'just sending', 'after first chain of 3, sending', 'works out 3 ahead', 'taps that keep it winnable', 'tightest tap of a play', 'tightest ever', 'lost this many taps early', 'positions called lost without proof']);
const rows = LEVELS.map((l) => ({ l, m: measure(l, plays), b: board(l) }));
for (const { l, m } of rows) {
  const { slack: k } = m;
  line([l.id, pct(m.shy.win), pct(m.middle.win), pct(m.eager.win), pct(m.random.win), pct(m.sender.win), `${pct(average(m.after.plays).win)} of ${m.after.plays.length}/${m.after.tried}`, pct(m.owner.win), pct(k.mean), pct(k.tightest), pct(k.least), k.early, k.unsure]);
}
for (const l of LEVELS.slice(0, 3)) {
  const x = anyOrder(board(l));
  console.log(`level ${l.id}: ${x.losable ? 'CAN BE LOST' : 'any order wins'}, at least ${x.minFires} fires`);
}

console.log('\nChains, per play of the middle casual bot; and how the longest one of the eager bot varies');
head(['level', 'longest', 'chains of 3+', 'pairs', 'one tap clears at most (median)', 'taps', 'eager: longest', 'spread', '10% / half / 90% of plays']);
for (const { l, m } of rows) line([l.id, m.chains.longest.toFixed(1), m.chains.threes.toFixed(1), m.middle.pairs.toFixed(1), pct(m.chains.most), m.middle.taps.toFixed(1), m.eagerChains.longest.toFixed(1), m.eagerChains.spread.toFixed(1), `${m.eagerChains.from} / ${m.eagerChains.middle} / ${m.eagerChains.to}`]);

console.log('\nThe same on these levels under the variants of the rule (400 plays)');
head(['level', ...(['last', 'any'] as const).flatMap((j) => [`${j}: wins`, 'longest', 'eager spread', 'one tap clears'])]);
for (const { l } of rows.slice(2))
  line([l.id, ...(['last', 'any'] as const).flatMap((j) => {
    const v = board(l, j);
    const p = many(v, casual(CASUAL.middle), 400);
    const c = chains(v, p);
    return [pct(average(p).win), c.longest.toFixed(1), chains(v, many(v, casual(CASUAL.eager), 400)).spread.toFixed(1), pct(c.most)];
  })]);

console.log('\nPer play of the middle casual bot');
head(['level', 'taps', 'fires', 'pairs', 'burned', 'to burn / burned', 'losses with full slots', 'heads with something to do']);
for (const { l, m, b } of rows) line([l.id, m.middle.taps.toFixed(1), m.middle.fires.toFixed(1), m.middle.pairs.toFixed(1), m.middle.burnt.toFixed(0), l.id > 3 ? (toBurn(createGame(l)) / m.middle.burnt).toFixed(2) : '-', pct(m.middle.win < 1 ? m.middle.full / (1 - m.middle.win) : 0), useful(b).toFixed(2)]);

console.log('\nWhere the shortage is: tags of short colours / tags, room by room');
for (const l of LEVELS.slice(3)) {
  const short = shortage(createGame(l));
  const room = roomsOf(l);
  const cells = l.rows.join('');
  const all = [...new Set(room.filter((r) => r >= 0))].map((r) => [...cells].filter((_, c) => room[c] === r));
  console.log(`level ${l.id}: ${all.map((x) => `${x.filter((k) => short[Number(k)]).length}/${x.length}`).join('  ')}`);
}

console.log('\nPairs per play of the middle casual bot');
head(['pair', ...LEVELS.map((l) => String(l.id))]);
const count = new Map<string, number[]>();
for (const { l, b } of rows)
  for (let i = 0; i < 200; i++) {
    let s = createGame(l);
    for (const lane of play(b, casual(CASUAL.middle), seeded(i + 1)).order) {
      const r = step(s, { type: 'tap', lane });
      for (const e of r.events)
        if (e.type === 'ignite' && e.shapes.length > 1) {
          const key = [...e.shapes].sort().join('');
          const row = count.get(key) ?? count.set(key, LEVELS.map(() => 0)).get(key)!;
          row[l.id - 1]! += 1 / 200;
        }
      s = r.state;
    }
  }
for (const [key, name] of Object.entries(PAIR_NAMES)) line([name, ...(count.get(key) ?? LEVELS.map(() => 0)).map((n) => (n ? n.toFixed(1) : '·'))]);
