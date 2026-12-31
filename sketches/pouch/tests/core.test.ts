import { afterEach, describe, expect, it } from 'vitest';
import { active, advance, combine, explain, fight, foeNow, newRun, place, ROUNDS, shelve, split, touched, type Foe, type Kind, type Run } from '../core';
import { climb, dice, fill, fusions, owned } from '../scripts/search';

/** A run with just these items, at these cells (null: on the shelf), against the foe of a round with some numbers changed. */
function pouch(things: [Kind, number | null, number?][], round = 9): Run {
  const run: Run = { round, items: things.map(([kind, , lv = 1], i) => ({ id: i + 1, kind, lv })), at: {}, nextId: things.length + 1, done: false };
  things.forEach(([, at], i) => at !== null && (run.at[i + 1] = at));
  return run;
}
const kept = structuredClone(ROUNDS);
const against = (foe: Partial<Foe>): void => {
  const f = ROUNDS[9]!.foe as Foe;
  for (const k of Object.keys(f)) delete (f as unknown as Record<string, unknown>)[k];
  Object.assign(f, { name: '시험', hp: 1000, hit: 1, every: 20, ...foe });
};
afterEach(() => Object.assign(ROUNDS[9]!.foe, { shell: undefined, cap: undefined, grow: undefined, immune: undefined }, kept[9]!.foe));
const harm = (run: Run): number => ROUNDS[run.round]!.foe.hp - fight(run).hp;

describe('the pouch', () => {
  it('takes shapes only on open cells, and pushes what is in the way to the shelf', () => {
    const run = newRun();
    expect(place(run, 1, 0)).toBeNull();
    const pushed = place(run, 1, 6)!;
    expect(pushed.moved).toEqual([2]);
    expect(pushed.run.at).toEqual({ 1: 6 });
    expect(pushed.run.items).toHaveLength(2);
    const wide = pouch([['mugwort', null], ['fan', null]]);
    expect(place(wide, 1, 3)).toBeNull();
    expect(place(wide, 1, 2)).not.toBeNull();
    expect(place(wide, 2, 12)).toBeNull();
    expect(shelve(run, 1).at).toEqual({ 2: 6 });
  });
  it('merges the same twice and takes it apart again', () => {
    const made = combine(newRun(), 1, 2)!;
    expect(made.items).toMatchObject([{ kind: 'bean', lv: 2 }]);
    expect(made.at).toEqual({ 3: 6 });
    const back = split(made, 3)!;
    expect(back.items.map((i) => [i.id, i.kind, i.lv]).sort()).toEqual([[1, 'bean', 1], [2, 'bean', 1]]);
    expect(Object.keys(back.at)).toHaveLength(2);
    expect(combine(pouch([['bean', 0], ['bean', 1, 2]]), 1, 2)).toBeNull();
  });
  it('fuses by recipe from round five on, keeps the higher strength, and undoes it', () => {
    const run = pouch([['bell', 0], ['bean', 1, 2]]);
    const made = combine(run, 1, 2)!;
    expect(made.items).toMatchObject([{ kind: 'firework', lv: 2 }]);
    expect(split(made, 3)!.items).toEqual(expect.arrayContaining(run.items));
    expect(combine({ ...run, round: 3 }, 1, 2)).toBeNull();
    expect(combine(pouch([['fan', 0], ['bean', 3]]), 1, 2)).toBeNull();
  });
  it('carries everything into the next round and adds its gifts', () => {
    const next = advance(newRun());
    expect(next.at).toEqual({ 1: 5, 2: 6 });
    expect(next.items.map((i) => i.kind)).toEqual(['bean', 'bean', 'mugwort', 'bean']);
    expect(advance({ ...next, round: 9 }).done).toBe(true);
  });
});

describe('neighbours', () => {
  it('helps only where an arrow points', () => {
    const run = pouch([['bell', 5], ['bean', 6], ['bean', 9], ['coin', 13]]);
    expect(touched(run, run.items[0]!).map((i) => i.id)).toEqual([2]);
    const [, fast, strong] = active(run);
    expect(fast).toMatchObject({ n: 2, every: 7 });
    expect(strong).toMatchObject({ n: 4, every: 10 });
  });
});

describe('the fight', () => {
  it('goes the same way every time and leaves the run alone', () => {
    const run = fill(owned(9), dice(3));
    const before = JSON.stringify(run);
    expect(fight(run)).toEqual(fight(run));
    expect(fight(run).hp).toBe(fight(run, false).hp);
    expect(JSON.stringify(run)).toBe(before);
  });
  it('credits all harm to somebody', () => {
    const r = fight(climb(9, dice(4), 6000).run);
    expect(r.shares.reduce((s, x) => s + x.harm, 0)).toBeCloseTo(ROUNDS[9]!.foe.hp - r.hp);
  });
  it('round one is won with either bean, merged or not', () => {
    const run = newRun();
    for (const r of [run, shelve(run, 1), shelve(run, 2), combine(run, 1, 2)!]) expect(fight(r).won).toBe(true);
  });
  it('shell: small hits bounce, helped ones and 장원급제 do not', () => {
    against({ shell: 4 });
    expect(harm(pouch([['bean', 5]]))).toBe(0);
    expect(harm(pouch([['bean', 5], ['coin', 9]]))).toBe(40);
    against({ shell: 40 });
    expect(harm(pouch([['honours', 0]]))).toBe(70);
  });
  it('cap: a big hit does no more than the limit', () => {
    against({ cap: 5 });
    expect(harm(pouch([['brush', 0]]))).toBe(25);
  });
  it('immune: items of that luck do nothing', () => {
    against({ immune: 4 });
    expect(harm(pouch([['bean', 0], ['firework', 1], ['brush', 2]]))).toBe(40);
  });
  it('grow: every blow is stronger', () => {
    against({ hit: 1, grow: 2 });
    expect(fight(pouch([['bean', 0]])).lantern).toBe(40 - (1 + 3 + 5 + 7 + 9));
  });
  it('fast: shield, salt, fan and 별꽃불 each spare the lantern, 장수복 strikes back', () => {
    against({ hit: 3, every: 10 });
    expect(fight(pouch([['bean', 0]])).lantern).toBe(10);
    expect(fight(pouch([['mugwort', 0]])).lantern).toBeGreaterThan(20);
    expect(fight(pouch([['salt', 0]])).lantern).toBe(20);
    expect(foeNow(pouch([['fan', 0]])).every).toBe(14);
    expect(fight(pouch([['starflower', 0]])).lantern).toBeGreaterThan(10);
    expect(harm(pouch([['longevity', 0]]))).toBe(60);
  });
  it('is lost when the lantern is out or the moon has set, and says why', () => {
    against({ hit: 50 });
    expect(fight(pouch([['bean', 0]]))).toMatchObject({ won: false, lantern: 0, time: 20 });
    against({});
    expect(fight(pouch([['bean', 0]]))).toMatchObject({ won: false, time: 100, hp: 980 });
    const lonely = explain(pouch([['bean', 0], ['bell', 15]]));
    expect(lonely).toEqual({ lines: ['달이 질 때까지 액이 980 남았어요.', '방울은 화살표 옆에 도울 물건이 없어서 한 번도 못 도왔어요.'], marked: [2] });
    against({ shell: 5 });
    expect(explain(pouch([['bean', 0]])).lines[1]).toBe('팥은 5보다 약해서 껍질에 모두 튕겼어요.');
  });
});

describe('the rounds', () => {
  it('can each be won with what is owned by then', () => {
    ROUNDS.forEach((_, round) => {
      const d = dice(round + 1);
      let best = -1;
      for (let i = 0; i < 8 && best < 0; i++) best = Math.max(best, climb(round, d, 6000).score);
      expect(best, `round ${round + 1}`).toBeGreaterThan(0);
    });
  }, 30000);
  it('the last one was won with a fusion', () => {
    const d = dice(8);
    for (let i = 0; i < 6; i++) {
      const c = climb(9, d, 6000);
      if (c.score > 0) expect(fusions(c.run)).not.toBe('');
    }
  }, 30000);
});
