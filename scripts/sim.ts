/** Plays many nights: `npm run sim -- [nights] [part of a label]`. */
import { CHARM_BY_ID, LAST, SPIRITS } from '../src/content';
import { createGame, step, type GameState } from '../src/core';
import { ALL, careful, FAMILIES, PICKS, decide, family, type Pick } from './bot';

const nights = Number(process.argv[2] ?? 100);
const only = process.argv[3] ?? '';

/** Not the game's own numbers: these only drive the players that choose blindly. */
const dice = (seed: number) => {
  let x = seed * 7919 + 1;
  return (n: number) => (x = (x * 48271) % 2147483647) % n;
};
interface Night { state: GameState; biggest: number[] }
function play(seed: number, pick: Pick | null, depth: number): Night {
  const rand = dice(seed);
  let s = createGame(seed, false);
  const biggest: number[] = [];
  while (s.status === 'play' || s.status === 'offer') {
    if (s.status === 'offer' && !pick) s = { ...s, status: 'play', offer: [] };
    else {
      const r = step(s, decide(s, pick ?? PICKS.random!, depth, rand));
      if (r.error) throw new Error(r.error);
      if (s.status === 'play') biggest.push(r.events.reduce((n, e) => n + (e.type === 'hit' ? e.hits.filter((h) => h.fell).length : 0), 0));
      s = r.state;
    }
  }
  return { state: s, biggest };
}
const pct = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`.padStart(4);
const median = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

function row(label: string, pick: Pick | null, depth: number): void {
  if (!label.includes(only)) return;
  const all = Array.from({ length: nights }, (_, i) => play(i + 1, pick, depth));
  const won = all.filter((n) => n.state.status === 'won');
  const past = SPIRITS.map((_, i) => pct(all.filter((n) => n.state.status === 'won' || n.state.spirit > i + 1).length, nights)).join('');
  // How near the gate the spirits came, over the ones from the third on that were driven off.
  const spare = all.flatMap((n) => n.state.spare.slice(2));
  const final = won.map((n) => n.state.spare.at(-1)!);
  console.log(
    `${label.padEnd(34)} win${pct(won.length, nights)} | past 1-${LAST}${past} | spirits 3+ gone with 0/1/2 steps left${[0, 1, 2].map((k) => pct(spare.filter((x) => x === k).length, spare.length)).join('')} | final ≤1 left ${pct(final.filter((x) => x <= 1).length, final.length)} | moves ${median(all.map((n) => n.state.moves))} | pieces a move ${(all.flatMap((n) => n.biggest).reduce((a, b) => a + b, 0) / all.flatMap((n) => n.biggest).length).toFixed(1)} | biggest ${median(all.map((n) => n.state.best))}`,
  );
}

console.log(SPIRITS.map((d) => `${d.name} ${d.shape.join('').replaceAll('.', '').length}/${d.steps}`).join(' · '), `· ${nights} nights`);
row('no charms', null, 3);
row('random charms', PICKS.random!, 3);
row('charms that do not touch', PICKS.apart!, 3);
for (const [name, ids] of Object.entries(FAMILIES)) row(`family: ${name}`, family(ids), 3);
row('joined charms', PICKS.joined!, 3);
row('charms thought through', careful, 3);
row('charms thought through, one ahead', careful, 1);
row('joined charms, one move ahead', PICKS.joined!, 1);
row('random charms, one move ahead', PICKS.random!, 1);

if (only === 'charms') {
  // How often a night with a charm in it is won, with blind choices.
  const all = Array.from({ length: nights }, (_, i) => play(i + 1, PICKS.random!, 2));
  for (const id of ALL) {
    const having = all.filter((n) => n.state.charms.some((c) => c.id === id));
    const mean = having.reduce((a, n) => a + n.state.spare.length, 0) / having.length;
    console.log(CHARM_BY_ID[id].name.padEnd(8), pct(having.filter((n) => n.state.status === 'won').length, having.length), mean.toFixed(2), having.length);
  }
}
