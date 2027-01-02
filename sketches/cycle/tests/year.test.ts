import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  active, allPieces, BAG, begin, bossOf, CALL, call, callBlock, called, canVisit, choose, combine, dice, extraWaits, facing, fight, foeOn, fought, goOn, gone, HAND, hands, inside, judge, KINDS, layOut, lacking, left, newRecord, NIGHTS, note, odds, offer, openExtra, outBy, piecesOf, place, recipes, RELIEF, scatter, seal, Search, shake, startYear, stockOf, taken, tokensOf, tonight, visit, waiting, YEAR_IDS, YEARS, type Kind, type Trip, type Verdict, type Year,
} from '../core';

const TOKENS = tokensOf([]);
const OX: Year = { id: 'ox', lap: 0 };
const kinds = (t: Trip): Kind[] => offer(t).map((i) => TOKENS[i]!);
/** Goes on to a night, always taking the same of the three. */
function upTo(seed: number, night: number, pick = 0, year: Year = { id: 'rat', lap: 0 }): Trip {
  let t = startYear(seed, year);
  for (let i = 0; i < night; i++) t = goOn(choose(t, pick)!);
  return t;
}
const lose = (t: Trip, n: number): Trip => (n ? lose(fought(t, false), n - 1) : t);

describe('the pouch', () => {
  it('shows three different kinds, and only what is still in it', () => {
    for (let seed = 1; seed < 60; seed++) {
      let t = startYear(seed);
      for (let night = 0; night < NIGHTS.length; night++) {
        expect(new Set(kinds(t)).size).toBe(HAND);
        for (const i of offer(t)) expect(gone(t)).not.toContain(i);
        t = choose(t, seed % 3)!;
        if (night < NIGHTS.length - 1) t = goOn(t);
      }
      const left = inside(gone(t), []);
      expect(KINDS.reduce((n, k) => n + left[k], 0)).toBe(TOKENS.length - NIGHTS.length);
      expect(KINDS.every((k) => left[k] >= 0 && left[k] <= BAG[k])).toBe(true);
    }
  });
  it('is settled by the seed: the same year twice, another seed another year', () => {
    expect(hands(7, 2, [1, 2], TOKENS)).toEqual(hands(7, 2, [1, 2], TOKENS));
    expect(new Set(Array.from({ length: 30 }, (_, s) => hands(s, 0, [], TOKENS)[0]!.join())).size).toBeGreaterThan(20);
  });
  it('can be shaken once a night', () => {
    const t = startYear(3);
    const s = shake(t)!;
    expect(offer(s)).not.toEqual(offer(t));
    expect(shake(s)).toBeNull();
    expect(shake(goOn(choose(s, 0)!))).not.toBeNull();
  });
  it('lends one thing a night after the second lost fight, and not before', () => {
    const t = choose(startYear(3), 0)!;
    expect(extraWaits(lose(t, RELIEF - 1))).toBe(false);
    const more = openExtra(lose(t, RELIEF))!;
    const got = choose(more, 1)!;
    expect(got.run.things).toHaveLength(t.run.things.length + 1);
    expect(extraWaits(got)).toBe(false);
    expect(extraWaits(lose(got, 9))).toBe(false);
    expect(gone(got)).toHaveLength(2);
  });
  it('the loan goes back into the pouch in the morning: nothing of it is left on the table, whatever it was made into', () => {
    for (let seed = 1; seed < 80; seed++) for (const night of [1, 3, 4]) {
      const t = choose(upTo(seed, night, seed % 3), 0)!;
      const own = stockOf(t.run.things);
      let got = choose(openExtra(lose(t, RELIEF))!, seed % 3)!;
      expect(stockOf(got.run.things)).not.toEqual(own);
      // Everything that can be merged is merged, and laid out anyhow.
      for (let again = true; again;) {
        again = false;
        for (const a of got.run.things) for (const b of got.run.things) {
          const made: Trip['run'] | false | null = !again && combine(got.run, a.id, b.id);
          if (made) [got, again] = [{ ...got, run: made }, made.things.length < got.run.things.length];
        }
      }
      got.run.things.slice(0, 9).forEach((x, i) => (got = { ...got, run: place(got.run, x.id, i)! }));
      const next = goOn(got);
      const gift = stockOf(next.run.things);
      for (const k of NIGHTS[night + 1]!.gift) gift[k]--;
      expect(gift).toEqual(own);
      expect(gone(next)).toEqual(gone(t));
      expect(new Set(next.run.things.map((x) => x.id)).size).toBe(next.run.things.length);
      for (const id of Object.keys(next.run.at)) expect(next.run.things.some((x) => x.id === Number(id))).toBe(true);
      // Going back to that night does not bring it back either.
      expect(stockOf(visit(next, night)!.again!.after.things)).toEqual(own);
      expect(callBlock(got)).toBe('extra');
    }
  });
});

describe('going back', () => {
  it('finds the same draw, shaken or not, whatever is tried', () => {
    let t = upTo(11, 1);
    t = shake(t)!;
    const shown = offer(t);
    t = goOn(choose(t, 2)!);
    const back = visit(t, 1)!;
    expect(offer(back)).toEqual(shown);
    expect(shake(back)).toBeNull();
    expect(offer(visit(goOn(choose(back, 0)!), 1)!)).toEqual(shown);
  });
  it('the same gift brings the same table and the same draws after it; the way forward stays open', () => {
    let t = upTo(5, 2);
    t = choose(t, 1)!;
    t = { ...t, run: place(t.run, t.run.things.at(-1)!.id, 0)! };
    t = goOn(t);
    const back = visit(t, 2)!;
    const again = choose(back, 1)!;
    expect(again.run.at).toEqual(t.past[2]!.after.at);
    expect(offer(goOn(again))).toEqual(offer(t));
    expect(canVisit(back, 3)).toBe(true);
    expect(visit(back, 3)).toMatchObject({ night: 3, run: t.run, past: t.past });
    // Another gift leaves the later draw as it was, as far as its pieces are still there.
    const other = goOn(choose(back, 0)!);
    expect(offer(other).filter((i) => offer(t).includes(i)).length).toBeGreaterThanOrEqual(2);
  });
  it('never gives back a fight: its luck is new every time', () => {
    const t = choose(startYear(9), 0)!;
    const lost = fought(t, false);
    expect(lost.luck).not.toBe(t.luck);
    expect(visit(lost, 0)!.luck).toBe(lost.luck);
  });
  it('a year is plain JSON', () => {
    const t = visit(upTo(5, 4), 2)!;
    expect(JSON.parse(JSON.stringify(t))).toEqual(t);
  });
});

describe('the pieces of the chief', () => {
  const all = allPieces(OX);
  const calls = (t: Trip, ...pieces: number[]): Trip => pieces.reduce((x, p) => call(x, p)!, t);
  /** A fight with what is called, ended as said, as the page does it. */
  const end = (t: Trip, won: boolean): Trip => fought(begin(t), won, called(t));
  const ready = (seed: number, night: number): Trip => choose(upTo(seed, night, 0, OX), 0)!;
  const own = (night: number) => foeOn(OX, night, all);

  it('come over on top of the crowd of the night, three at most, and can be sent back', () => {
    const t = ready(4, 1);
    expect(t.run.foe).toBe(own(1));
    const on = calls(t, 0, 3, 1);
    expect(on.run.foe.packs.slice(0, 1)).toEqual(own(1).packs);
    expect(on.run.foe.packs.flatMap((p) => p.piece ?? [])).toEqual([0, 3, 1]);
    expect(CALL).toBe(3);
    expect(call(on, 2)).toBeNull();
    expect(call(on, 3)!.call).toEqual([0, 1]);
    expect(calls(on, 0, 3, 1).run.foe).toEqual(own(1));
    expect(call(upTo(4, 1, 0, OX), 0)).toBeNull();
  });
  it('come out in the course of the year: on every night from 단오 to 추석 some can be called, however many were beaten as soon as they came', () => {
    for (const id of YEAR_IDS) {
      const year: Year = { id, lap: 0 };
      let t = startYear(4, year);
      for (let night = 0; night < 5; night++) {
        t = choose(t, 0)!;
        expect(waiting(t).length, `${id} ${night}`).toBeGreaterThan(0);
        const early = left(t).find((p) => !outBy(year, night).includes(p));
        if (early !== undefined) expect(call(t, early)).toBeNull();
        for (const p of waiting(t).slice(0, CALL)) t = call(t, p)!;
        t = goOn(end(t, true));
      }
    }
  });
  it('are off for good after a win, and cannot be called again', () => {
    const won = end(calls(ready(4, 1), 1, 3), true);
    expect(taken(won)).toEqual([1, 3]);
    const next = choose(goOn(won), 0)!;
    expect(left(next)).toEqual(all.filter((p) => p !== 1 && p !== 3));
    expect(call(next, 3)).toBeNull();
    expect(next.call).toEqual([]);
    expect(next.run.foe).toEqual(own(2));
  });
  it('are back on the chief after a loss; that night nothing more can be called, and its own crowd is still there', () => {
    const t = calls(ready(4, 2), 2);
    const lost = end(t, false);
    expect(taken(lost)).toEqual([]);
    expect(callBlock(lost)).toBe('lost');
    expect(call(lost, 3)).toBeNull();
    expect(lost.run.foe).toEqual(own(2));
    expect(lost.run.things).toEqual(t.run.things);
    // A lost call is not one of the two lost fights that bring a loan.
    expect(extraWaits(lose(lost, RELIEF - 1))).toBe(false);
    expect(extraWaits(lose(lost, RELIEF))).toBe(true);
    expect(callBlock(choose(goOn(fought(lost, true)), 0)!)).toBeNull();
  });
  it('a call left in the middle of the fight is a lost one', () => {
    const again = facing(JSON.parse(JSON.stringify(begin(calls(ready(4, 2), 2, 1)))) as Trip);
    expect(callBlock(again)).toBe('lost');
    expect(again.call).toEqual([]);
    expect(again.run.foe).toEqual(own(2));
  });
  it('do not come over on a night with a loan', () => {
    const got = choose(openExtra(calls(lose(ready(4, 2), RELIEF), 2))!, 0)!;
    expect(callBlock(got)).toBe('extra');
    expect(got.run.foe).toEqual(own(2));
  });
  it('going back puts those of that night and later on the chief again; the way forward keeps them', () => {
    let t = goOn(end(calls(ready(4, 0), 1), true));
    t = goOn(end(calls(choose(t, 0)!, 0, 2), true));
    t = goOn(end(calls(choose(t, 0)!, 4), true));
    expect(taken(t)).toEqual([1, 0, 2, 4]);
    const back = visit(t, 1)!;
    expect(taken(back)).toEqual([1]);
    expect(taken(visit(back, 3)!)).toEqual([1, 0, 2, 4]);
    const anew = choose(back, 0)!;
    expect(callBlock(anew)).toBeNull();
    expect(taken(goOn(end(calls(anew, 0), true)))).toEqual([1, 0]);
  });
  it('a lost call cannot be dodged by going back, forward or closing the page', () => {
    const lost = end(calls(ready(4, 2), 2), false);
    expect(callBlock(choose(visit(lost, 2)!, 1)!)).toBe('lost');
    const round = choose(goOn(choose(visit(lost, 1)!, 0)!), 0)!;
    expect([round.night, callBlock(round)]).toEqual([2, 'lost']);
    expect(callBlock(JSON.parse(JSON.stringify(lost)) as Trip)).toBe('lost');
    expect(visit(visit(goOn(fought(lost, true)), 1)!, 3)!.spent).toEqual([2]);
  });
  it('one cannot take the safe pieces first and then go back to try for more without risk', () => {
    const safe = goOn(end(calls(ready(4, 1), 0), true));
    const greedy = end(calls(choose(visit(safe, 1)!, 0)!, 0, 2, 1), false);
    expect(taken(greedy)).toEqual([]);
    expect(left(visit(greedy, 2)!)).toEqual(all);
  });
  it.each(YEAR_IDS)('the chief of %s is made of what is left: every piece takes health and one trait with it', (id) => {
    const year: Year = { id, lap: 0 };
    const pieces = allPieces(year);
    expect(pieces.length).toBeGreaterThanOrEqual(5);
    expect(pieces.length).toBeLessThanOrEqual(7);
    const look = (on: number[]) => {
      const { packs } = bossOf(year, on);
      const { hp, pieces: _, ...rest } = packs.find((p) => p.who === 'chief')!;
      return { hp, rest: JSON.stringify([rest, packs.filter((p) => p.who !== 'chief')]) };
    };
    for (const p of pieces) {
      const without = pieces.filter((x) => x !== p);
      expect(look(pieces).hp).toBeGreaterThan(look(without).hp);
      // The lump is health and nothing else.
      if (piecesOf(year)[p]!.trait !== 'lump') expect(look(without).rest, piecesOf(year)[p]!.name).not.toBe(look(pieces).rest);
    }
    expect(look([]).hp).toBe(YEARS[id].chief.heavy[0]);
  });
  it('on the last night what is left comes, and nothing can be called', () => {
    const t = goOn(end(calls(ready(4, 4), 0, 3), true));
    expect(t.run.foe).toEqual(bossOf(OX, [1, 2, 4, 5, 6]));
    expect(t.run.foe).toEqual(tonight(t));
    expect(callBlock(choose(t, 0)!)).toBe('last');
  });
  it('a fan does not move what is heavy', () => {
    const run = { things: [{ id: 1, tool: 'fan' as const, lv: 3, elv: 1 }], at: { 1: 4 }, nextId: 2, foe: { name: '', packs: [{ who: 'piece' as const, n: 1, hp: 50, far: 60, from: 0, gap: 0 }] } };
    const heavy = { ...run, foe: { name: '', packs: [{ ...run.foe.packs[0]!, heavy: true as const }] } };
    expect(fight(heavy, {}).time).toBeLessThan(fight(run, {}).time);
    expect(fight(heavy, {})).toMatchObject({ at: 'piece', left: { piece: 1 } });
  });
  it('the same seed gives the same year and the same fight, pieces and all', () => {
    const go = (): unknown => {
      const t = calls(ready(8, 3), 1, 2);
      return [t, fight({ ...t.run, at: { 1: 4, 2: 1 } }, { luck: t.luck, log: true }), end(t, true)];
    };
    expect(go()).toEqual(go());
  });
});

describe('what the player is told', () => {
  const end = (trip: Trip, used = false): Verdict => {
    const s = judge(trip, trip.run, trip.luck, used);
    for (;;) {
      const r = s.next();
      if (r.done) return r.value;
    }
  };
  it('why a night was lost is played out, not guessed', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const base = choose(upTo(seed, 1 + (seed % 5)), seed % 3)!;
      const d = new Search(stockOf(base.run.things), base.run.foe, seed);
      d.step(5);
      const trip = { ...base, run: layOut(d.best, base.run.foe) };
      if (fight(trip.run, { luck: trip.luck }).won) continue;
      const v = end(trip);
      seen.add(v.type);
      if (v.type === 'luck') expect(odds(trip.run)).toBeGreaterThanOrEqual(0.5);
      if (v.type === 'table') {
        const [had, used] = [stockOf(trip.run.things), stockOf(v.run.things)];
        for (const k of KINDS) expect(used[k]).toBeLessThanOrEqual(had[k]);
        expect(odds(v.run)).toBeGreaterThanOrEqual(0.8);
      }
      if (v.type === 'passed') expect(hands(trip.seed, trip.night, gone({ ...trip, past: trip.past.slice(0, -1) }), TOKENS)[0]!.map((i) => TOKENS[i])).toContain(v.kind);
      if (v.type === 'draw') expect(v.left).toBe(inside(gone(trip), [])[v.kind]);
      const r = fight(trip.run, { luck: trip.luck });
      expect(['arrow', 'salt', 'fan', 'kite']).toContain(lacking(trip.run, r, { luck: trip.luck }).tool);
    }
    expect(seen.size).toBeGreaterThan(2);
  }, 60000);
  it('a lost call is told from the fight without the pieces', () => {
    let found = 0;
    for (let seed = 1; seed < 60 && found < 3; seed++) {
      let t = choose(upTo(seed, 2, 0, OX), 0)!;
      const s = new Search(stockOf(t.run.things), t.run.foe, seed, undefined, 1.1);
      if (!s.step(600)) continue;
      t = { ...t, run: layOut(s.best, t.run.foe) };
      for (const p of [1, 3, 2]) t = call(t, p)!;
      const pieces = called(t);
      if (fight(t.run, { luck: t.luck }).won) continue;
      const after = fought(begin(t), false, pieces);
      const look = judge({ ...after, run: { ...after.run } }, t.run, t.luck, true, pieces);
      let v = look.next();
      while (!v.done) v = look.next();
      if (v.value.type !== 'call') continue;
      found++;
      expect(v.value.pieces).toBe(3);
      expect(v.value.without).toBe(odds({ ...t.run, foe: foeOn(OX, 2, left(t)) }));
      expect(v.value.without).toBeGreaterThanOrEqual(0.5);
      expect(odds(t.run)).toBeLessThan(0.5);
    }
    expect(found).toBe(3);
  }, 60000);
  it.each(YEAR_IDS)('in %s, on a lost last night, a night that could have carried one more is named only if it really could, with the pieces of that year', (id) => {
    const year: Year = { id, lap: 0 };
    let found = 0;
    for (let seed = 1; seed < 40 && found < 2; seed++) {
      let t = startYear(seed, year);
      for (let i = 0; i < 5; i++) {
        t = choose(t, 0)!;
        const s = new Search(stockOf(t.run.things), t.run.foe, seed, undefined, 1.5);
        s.step(300);
        t = goOn({ ...t, run: { ...layOut(s.best, t.run.foe), nextId: 100 * (i + 2) } });
      }
      t = choose(t, 0)!;
      const v = end(t, true);
      if (v.type !== 'carried') continue;
      found++;
      const stop = t.past[v.night]!;
      expect(left(t)).toContain(v.piece);
      expect(outBy(year, v.night)).toContain(v.piece);
      expect(odds({ ...stop.after, foe: foeOn(year, v.night, left(t), [v.piece]) })).toBe(v.odds);
      expect(v.odds).toBeGreaterThanOrEqual(0.8);
    }
    expect(found).toBe(2);
  }, 60000);
  it('an evolution one gift away is named with what it wants', () => {
    const table = { things: [{ id: 1, tool: 'arrow' as const, lv: 1, elv: 1 }, { id: 2, lv: 1, el: 'fire' as const, elv: 1 }, { id: 3, lv: 1, el: 'wind' as const, elv: 1 }], at: {}, nextId: 4 };
    expect(recipes(table, 1).find((r) => r.evo === 'bonfire')).toMatchObject({ state: 'near', by: ['arrow'] });
    expect(recipes({ ...table, things: [...table.things, { id: 4, tool: 'arrow', lv: 1, elv: 1 }] }, 1)[0]!.state).toBe('ready');
    expect(recipes(table, 1).find((r) => r.evo === 'whirl')!.state).toBe('far');
  });
  it('the book and the seals keep what was done', () => {
    const run = { ...startYear(1).run, things: [{ id: 1, tool: 'arrow' as const, lv: 1, el: 'fire' as const, elv: 1 }] };
    const r = note(newRecord(), run);
    expect(r.book).toEqual(['fire arrow']);
    expect(note(r, run)).toBe(r);
    expect(seal(seal(r, ['fire']), ['fire', 'time'])).toMatchObject({ seals: ['fire', 'time'], years: 2 });
  });
});

describe('the year', () => {
  it('a plan uses no more than there is', () => {
    const stock = { arrow: 3, salt: 2, fan: 1, bell: 1, kite: 2, sieve: 1, bean: 1, fire: 1, water: 1, wind: 2, bolt: 1 };
    for (let k = 0; k < 50; k++) {
      const used = stockOf(layOut(scatter(stock, dice(k)), foeOn(OX, 0, [])).things);
      for (const kind of KINDS) expect(used[kind]).toBeLessThanOrEqual(stock[kind]);
    }
  });
  it('can be finished with some care, if pieces are taken off on the way', () => {
    let t = startYear(2);
    for (let night = 0; night < NIGHTS.length; night++) {
      // Every gift is tried, with two pieces called over, with one and with none; what carries the most is taken.
      const best = [0, 1, 2].flatMap((p) => [2, 1, 0].map((n) => {
        let next = choose(t, p)!;
        for (const x of waiting(next).slice(0, n)) next = call(next, x) ?? next;
        // A few searches from different beginnings; the last night is looked at longer.
        let run = next.run;
        let more = 0;
        for (let from = 0; from < 3 && !more; from++) {
          const s = new Search(stockOf(next.run.things), next.run.foe, night + from * 10, undefined, 1);
          while (more < 1.3 && s.step(night < 5 ? 600 : 2500)) {
            more = s.more;
            s.raise(1.15);
          }
          run = layOut(s.best, next.run.foe);
        }
        return { next, run, more, worth: more && called(next).length + more / 10 };
      })).reduce((a, b) => (b.worth > a.worth ? b : a));
      expect(best.more, NIGHTS[night]!.name).toBeGreaterThanOrEqual(1);
      expect(active(best.run).length).toBeGreaterThan(0);
      t = { ...best.next, run: { ...best.run, nextId: 500 + night * 20 } };
      t = fought(begin(t), true, called(t));
      if (night < NIGHTS.length - 1) t = goOn(t);
    }
    expect(goOn(t).done).toBe(true);
  }, 60000);
});

it('the rules know nothing of the page, the clock or chance', () => {
  const dir = resolve(import.meta.dirname, '../core');
  for (const f of readdirSync(dir)) expect(readFileSync(resolve(dir, f), 'utf8'), f).not.toMatch(/Math\.random|Date|document|window|performance|localStorage/);
});
