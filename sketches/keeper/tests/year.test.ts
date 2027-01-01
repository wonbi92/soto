import { describe, expect, it } from 'vitest';
import { canVisit, choose, combine, fight, finishers, goOn, isHere, isOpen, KEEPERS, newRecord, note, place, seal, sealed, startYear, totals, visit, waysOf, YEARS, type Record_, type Trip } from '../core';
import { choices, climb, dice, owned } from '../scripts/search';

const tools = (t: Trip): string[] => t.run.things.map((x) => `${x.tool ?? ''}${x.el ?? ''}`).sort();
/** A second year played into its third night, with something joined and moved in every night. */
function third(): Trip {
  let t = choose(startYear(1, 'dog'), 1)!; // arrow, bolt
  t = { ...t, run: combine(t.run, 2, 1)! };
  t = choose(goOn(t), 0)!; // kite, wind, salt
  t = { ...t, run: place(t.run, 5, 0)! };
  return choose(goOn(t), 1)!; // water, water
}

describe('a year', () => {
  it('begins with a choice and an empty table', () => {
    const t = startYear(1, 'dog');
    expect(t.run.things).toEqual([]);
    expect(t.choosing).toBe(true);
    expect(tools(choose(t, 0)!)).toEqual(['arrow', 'fire']);
    expect(tools(choose(t, 1)!)).toEqual(['arrow', 'bolt']);
    expect(choose(t, 2)).toBeNull();
    expect(choose(choose(t, 0)!, 0)).toBeNull();
  });
  it('gives only what was chosen, on top of what there was', () => {
    const t = third();
    expect(tools(t)).toEqual(['arrowbolt', 'kite', 'salt', 'water', 'water', 'wind']);
    expect(t.run.foe).toBe(YEARS[1]!.nights[2]!.foe);
  });
  it('goes back to a night with the table as it was then', () => {
    const t = third();
    const back = visit(t, 1)!;
    expect(back).toMatchObject({ night: 1, choosing: true });
    expect(back.run.things).toEqual([{ id: 1, tool: 'arrow', lv: 1, el: 'bolt', elv: 1 }]);
    expect(back.run.at).toEqual({ 1: 4 });
    expect(back.run.foe).toBe(YEARS[1]!.nights[1]!.foe);
    // Something else this time.
    expect(tools(choose(back, 1)!)).toEqual(['arrowbolt', 'fire', 'fire', 'salt']);
    // The same again gives the table as it was arranged.
    expect(choose(back, 0)!.run.at).toEqual({ 1: 4, 5: 0 });
    // All the way, and the gift of this very night too.
    expect(visit(t, 0)!.run.things).toEqual([]);
    expect(visit(t, 2)!.run.things).toHaveLength(4);
  });
  it('lets the player return to where they came from, until the new way has come as far', () => {
    const t = third();
    const back = visit(t, 0)!;
    expect(canVisit(back, 2)).toBe(true);
    expect(visit(back, 2)!.run).toEqual(t.run);
    const other = choose(back, 0)!;
    expect(visit(other, 2)!.run).toEqual(t.run);
    const level = choose(goOn(choose(goOn(other), 0)!), 0)!;
    expect(level.ahead).toBeUndefined();
    // Going back twice does not pile up.
    expect(visit(visit(t, 1)!, 2)!.ahead).toBeUndefined();
  });
  it('keeps its keeper, whichever night it goes back to', () => {
    const t = choose(goOn(choose(startYear(1, 'tiger'), 1)!), 0)!;
    expect(visit(t, 0)!.run.keeper).toBe('tiger');
    expect(choose(visit(t, 1)!, 1)!.run.keeper).toBe('tiger');
  });
  it('is plain data', () => {
    const t = visit(third(), 1)!;
    expect(JSON.parse(JSON.stringify(t))).toEqual(JSON.parse(JSON.stringify(t)));
    expect(choose(JSON.parse(JSON.stringify(t)) as Trip, 0)!.run.at).toEqual(choose(t, 0)!.run.at);
  });
  it('ends after its last night and can still be gone back into', () => {
    let t = startYear(0, 'dog');
    for (let i = 0; i < YEARS[0]!.nights.length; i++) t = goOn(choose(t, 0)!);
    expect(t.done).toBe(true);
    expect(visit(t, 4)).toMatchObject({ night: 4, done: false, choosing: true });
  });
});

describe('what lasts', () => {
  it('a seal says what did the most on the last night', () => {
    const d = dice(4);
    const won = climb(owned(0, [0, 1, 0, 0, 0]), d, 20000).run;
    const result = fight(won);
    expect(result.won).toBe(true);
    const ways = waysOf(won, result);
    const harm = (el: string): number => result.shares.filter((s) => won.things.find((t) => t.id === s.id)?.el === el).reduce((n, s) => n + s.harm, 0);
    for (const el of ['fire', 'water', 'wind', 'bolt']) expect(harm(ways[0]!)).toBeGreaterThanOrEqual(harm(el));
    let rec = seal(newRecord(), 0, 'dog', ways);
    expect(sealed(rec, 0, 'dog')).toEqual(ways);
    rec = seal(rec, 0, 'dog', ways);
    expect(sealed(rec, 0, 'dog')).toEqual(ways);
    expect(new Set(sealed(seal(rec, 0, 'dog', ['wind']), 0, 'dog')).size).toBe(new Set([...ways, 'wind']).size);
  });
  it('holding out is a seal of its own', () => {
    const d = dice(4);
    // Any win that took twice as long as the 액 needs to come down.
    for (let i = 0; i < 60; i++) {
      const { run, score } = climb(owned(1, [1, 0, 0, 0, 0, 1], 'dog'), d, 8000);
      const r = fight(run, false);
      if (score > 0) expect(waysOf(run, r).includes('time')).toBe(r.shares.reduce((s, x) => s + x.bought, 0) >= run.foe.far);
    }
  });
  it('finishing a year opens the next, and lightning is kept for the second', () => {
    expect([0, 1, 2, 3].map((y) => isOpen(newRecord(), y))).toEqual([true, false, false, false]);
    const rec = seal(newRecord(), 0, 'dog', ['fire']);
    expect([0, 1, 2, 3].map((y) => isOpen(rec, y))).toEqual([true, true, false, false]);
    const gifts = (y: number): string => YEARS[y]!.nights.flatMap((n) => n.offers.flatMap((o) => o.gifts)).join(' ');
    expect(gifts(0)).not.toContain('bolt');
    expect(YEARS[1]!.nights[0]!.offers.some((o) => o.gifts.includes('bolt'))).toBe(true);
  });
  it('keeps seals apart by keeper, and a keeper comes for every year finished', () => {
    const here = (r: Record_): string[] => KEEPERS.filter((k) => isHere(r, k));
    let rec = newRecord();
    expect(here(rec)).toEqual(['dog']);
    rec = seal(rec, 0, 'dog', ['fire']);
    expect(here(rec)).toEqual(['dog', 'magpie']);
    expect(here(seal(rec, 0, 'dog', ['wind']))).toEqual(['dog', 'magpie']);
    rec = seal(rec, 0, 'magpie', ['wind', 'time']);
    expect(here(rec)).toEqual(['dog', 'magpie', 'tiger']);
    expect([sealed(rec, 0, 'dog'), sealed(rec, 0, 'magpie'), sealed(rec, 0, 'tiger')]).toEqual([['fire'], ['wind', 'time'], []]);
    expect(finishers(rec, 0)).toEqual(['dog', 'magpie']);
  });
  it('the book keeps every pairing once', () => {
    const t = third();
    const rec = note(newRecord(), t.run);
    expect(rec.book).toEqual(['bolt arrow']);
    expect(note(rec, t.run)).toBe(rec);
    expect(note(rec, combine(t.run, 6, 3)!).book).toEqual(['bolt arrow', 'water kite']);
  });
});

describe('no dead ends', () => {
  it.each([0, 1, 2].flatMap((y) => KEEPERS.map((k) => [y, k] as const)))('whatever was chosen, every night of year %i can be won with the %s, without its skill', (y, keeper) => {
    YEARS[y]!.nights.forEach((_, night) => {
      for (const picks of choices(y, night)) {
        const d = dice(night * 7 + 3);
        let won = false;
        for (let k = 0; k < 20 && !won; k++) won = climb(owned(y, picks, keeper), d, 8000).score > 0;
        expect(won, `night ${night + 1} after ${picks.join('')}`).toBe(true);
      }
    });
  });
  it('the 액 grows every night, and so can the table', () => {
    for (const y of YEARS) {
      const hp = y.nights.map((n) => n.foe.hp);
      expect([...hp].sort((a, b) => a - b)).toEqual(hp);
      expect(hp.at(-1)! / hp[0]!).toBeGreaterThan(9);
    }
    const win = climb(owned(2, [1, 0, 0, 0, 0, 1]), dice(1), 8000).run;
    expect(totals(win).harm).toBeGreaterThan(150);
  });
});
