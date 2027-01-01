import { describe, expect, it } from 'vitest';
import {
  active, combine, explain, fight, find, join, links, nameOf, place, shelve, split, takeOut, tally, totals, DOUSE, EXTRA, type El, type Foe, type Run, type Thing, type Tool,
} from '../core';
import { climb, dice, owned, randomBoard } from '../scripts/search';

/** The ten 액 of the first sketch; the rules are still measured against them. */
const FOES: Foe[] = [
  { name: '얼음 액', hp: 27, far: 60, icy: true },
  { name: '불 액', hp: 65, far: 50, burning: true },
  { name: '얼음 액', hp: 65, far: 50, icy: true },
  { name: '안개 액', hp: 104, far: 50, fog: 2 },
  { name: '껍질 액', hp: 180, far: 50, shell: 2 },
  { name: '큰 얼음 액', hp: 380, far: 50, icy: true },
  { name: '짙은 안개 액', hp: 450, far: 50, fog: 4 },
  { name: '두꺼운 껍질 액', hp: 680, far: 50, shell: 4 },
  { name: '안개 낀 불 액', hp: 900, far: 50, burning: true, fog: 3 },
  { name: '껍질 쓴 얼음 액', hp: 900, far: 50, icy: true, shell: 3 },
];
const newRun = (): Run => ({ things: [{ id: 1, tool: 'arrow', lv: 1, elv: 1 }, { id: 2, el: 'fire', lv: 1, elv: 1 }], at: { 1: 4 }, nextId: 3, foe: FOES[0]! });
/** Everything a player may own at the end of the second year. */
const all = (foe = 9): Run => ({ ...owned(1, [1, 0, 1, 0, 0, 0]), foe: FOES[foe]! });

/** A board written out: slot → [tool, element, size of tool, size of element]. */
function lay(round: number, put: Record<number, [Tool | null, (El | null)?, number?, number?]>): Run {
  const run: Run = { foe: FOES[round]!, things: [], at: {}, nextId: 1 };
  for (const [slot, [tool, el, lv = 1, elv = 1]] of Object.entries(put)) {
    const t: Thing = { id: run.nextId++, lv, elv, ...(tool ? { tool } : {}), ...(el ? { el } : {}) };
    run.things.push(t);
    run.at[t.id] = Number(slot);
  }
  return run;
}
const on = (run: Run, slot: number) => active(run).find((a) => a.slot === slot)!;
const count = (run: Run): string => {
  const n: Record<string, number> = {};
  for (const t of run.things) {
    if (t.tool) n[t.tool] = (n[t.tool] ?? 0) + 2 ** (t.lv - 1);
    if (t.el) n[t.el] = (n[t.el] ?? 0) + 2 ** (t.elv - 1);
  }
  return JSON.stringify(Object.entries(n).sort());
};

describe('putting together and taking apart', () => {
  it('puts an element into a tool either way round and takes it out again', () => {
    const run = newRun();
    const [arrow, fire] = run.things as [Thing, Thing];
    expect(nameOf(join(fire, arrow)!.thing)).toBe('불화살');
    expect(nameOf(join(arrow, fire)!.thing)).toBe('불화살');
    const made = combine(run, fire.id, arrow.id)!;
    expect(made.things).toHaveLength(1);
    expect(made.at).toEqual({ [arrow.id]: 4 });
    const back = takeOut(made, arrow.id)!;
    expect(count(back)).toBe(count(run));
    expect(find(back, arrow.id)!.el).toBeUndefined();
  });
  it('merges same with same and splits again', () => {
    const run = lay(5, { 0: ['arrow', 'fire'], 1: ['arrow'], 2: [null, 'fire'], 3: [null, 'fire'], 4: ['fan'] });
    const big = combine(run, 2, 1)!;
    expect(nameOf(find(big, 1)!)).toBe('불 왕화살');
    expect(on(big, 0).n).toBeGreaterThan(2 * on(run, 0).n);
    expect(count(split(big, 1)!)).toBe(count(run));
    const fires = combine(run, 3, 4)!;
    expect(nameOf(find(fires, 4)!)).toBe('큰 불');
    expect(split(fires, 4)!.things).toHaveLength(5);
    expect(nameOf(find(combine(run, 3, 1)!, 1)!)).toBe('큰불 화살');
    expect(join(run.things[1]!, run.things[4]!)).toBeNull();
    expect(join(find(big, 1)!, run.things[1]!)).toBeNull();
  });
  it('merges on to a third size, and no further', () => {
    const run = lay(5, { 0: ['arrow', 'fire', 2], 1: ['arrow', null, 2], 2: [null, 'wind', 1, 2], 3: [null, 'wind', 1, 2] });
    const big = combine(combine(run, 1, 2)!, 3, 4)!;
    expect(nameOf(find(big, 2)!)).toBe('불 대왕화살');
    expect(nameOf(find(big, 4)!)).toBe('거센 바람');
    expect(join(find(big, 2)!, { id: 9, tool: 'arrow', lv: 3, elv: 1 })).toBeNull();
    expect(on(big, 1).n).toBeGreaterThan(2 * on(run, 1).n);
    expect(count(split(split(big, 2)!, 4)!)).toBe(count(run));
  });
  it('puts an element that has to make room on the shelf', () => {
    const run = lay(1, { 0: ['arrow', 'fire'], 1: [null, 'water'] });
    const next = combine(run, 2, 1)!;
    expect(nameOf(find(next, 1)!)).toBe('물화살');
    expect(next.things).toHaveLength(2);
    expect(next.at).toEqual({ 1: 0 });
    expect(count(next)).toBe(count(run));
  });
  it('changes places, and never loses anything', () => {
    const run = lay(1, { 0: ['arrow'], 1: ['salt'] });
    expect(place(run, 1, 1)!.at).toEqual({ 1: 1, 2: 0 });
    expect(shelve(run, 1).at).toEqual({ 2: 1 });
    expect(place(shelve(run, 1), 1, 1)!.at).toEqual({ 1: 1 });
    const d = dice(4);
    for (let i = 0; i < 40; i++) expect(count(climb(all(), d, 60).run)).toBe(count(all()));
  });
  it('names every pairing by the same rule', () => {
    expect(nameOf({ tool: 'fan', el: 'fire', lv: 1, elv: 1 })).toBe('불부채');
    expect(nameOf({ tool: 'arrow', el: 'water', lv: 1, elv: 1 }, true)).toBe('얼음화살');
    expect(nameOf({ tool: 'salt', el: 'bolt', lv: 2, elv: 2 })).toBe('큰벼락 왕소금');
  });
});

describe('neighbours', () => {
  it('wind makes fire bigger, and only beside it', () => {
    const base = EXTRA.fire.arrow[0];
    expect(on(lay(5, { 0: ['arrow', 'fire'], 1: [null, 'wind'] }), 0)).toMatchObject({ extra: base * 3, times: 3 });
    expect(on(lay(5, { 0: ['arrow', 'fire'], 1: ['salt', 'wind', 1, 2] }), 0)).toMatchObject({ extra: base * 5 });
    expect(on(lay(5, { 0: ['arrow', 'fire'], 4: [null, 'wind'] }), 0)).toMatchObject({ extra: base, times: 1 });
    expect(on(lay(5, { 2: ['arrow', 'fire'], 3: [null, 'wind'] }), 2)).toMatchObject({ extra: base });
  });
  it('water puts fire out, whatever the wind does', () => {
    const run = lay(5, { 0: ['arrow', 'fire'], 1: [null, 'wind'], 3: ['salt', 'water'] });
    expect(on(run, 0)).toMatchObject({ extra: 0, out: true });
    expect(links(run).map((l) => l.what).sort()).toEqual(['blaze', 'out']);
  });
  it('water makes lightning bigger; wind turns water to ice', () => {
    expect(on(lay(5, { 0: ['arrow', 'bolt'], 1: [null, 'water'] }), 0).extra).toBe(EXTRA.bolt.arrow[0] * 3);
    const run = lay(5, { 0: ['arrow', 'water'], 1: [null, 'wind'] });
    expect(on(run, 0)).toMatchObject({ ice: true, extra: EXTRA.water.arrow[0] * 3 });
    expect(links(run)).toEqual([{ a: 1, b: 2, what: 'ice' }]);
  });
  it('a bell hurries its neighbours, a wind bell more', () => {
    const plain = on(lay(5, { 0: ['arrow'], 8: ['bell'] }), 0).every;
    const near = on(lay(5, { 0: ['arrow'], 1: ['bell'] }), 0).every;
    const wind = on(lay(5, { 0: ['arrow'], 1: ['bell', 'wind'] }), 0).every;
    expect(near).toBeLessThan(plain);
    expect(wind).toBeLessThan(near);
  });
});

describe('natures', () => {
  const acts = (run: Run) => fight(run).beats.flatMap((b) => (b.type === 'act' ? [b] : []));
  it('fire hurts an icy one twice; water does nothing to it', () => {
    const icy = fight(lay(5, { 0: ['arrow', 'fire'] })).beats.find((b) => b.type === 'burn')!;
    expect(icy).toMatchObject({ double: true });
    expect(acts(lay(5, { 0: ['arrow', 'water'] }))[0]!.water).toMatchObject({ how: 'none' });
  });
  it('fire does nothing to a burning one; water hurts it', () => {
    expect(acts(lay(1, { 0: ['arrow', 'fire'] }))[0]!.fire).toMatchObject({ how: 'none' });
    expect(acts(lay(1, { 0: ['arrow', 'water'] }))[0]!.water).toMatchObject({ how: 'ok', hurt: EXTRA.water.arrow[0] * DOUSE });
  });
  it('fog makes everything miss until wind clears it', () => {
    expect(fight(lay(3, { 0: ['arrow', 'fire', 2, 2] })).hp).toBe(FOES[3]!.hp);
    const r = fight(lay(3, { 0: ['arrow'], 1: ['salt', 'wind'] }));
    expect(r.fog).toBe(0);
    expect(r.hp).toBeLessThan(FOES[3]!.hp);
  });
  it('small hits bounce off a shell until lightning has broken it; big ones do not', () => {
    expect(fight(lay(4, { 0: ['arrow'], 1: ['salt'] })).hp).toBe(FOES[4]!.hp);
    expect(fight(lay(4, { 0: ['arrow', null, 2] })).hp).toBeLessThan(FOES[4]!.hp);
    const r = fight(lay(4, { 0: ['arrow', 'bolt'], 1: ['salt'] }));
    expect(r.shell).toBe(0);
    expect(r.shares.find((s) => s.id === 2)!.harm).toBeGreaterThan(0);
  });
  it('fan, water and kite buy time', () => {
    const time = (put: Parameters<typeof lay>[1]): number => fight(lay(9, put)).time;
    const alone = time({ 0: ['arrow'] });
    expect(time({ 0: ['arrow'], 8: ['fan'] })).toBeGreaterThan(alone);
    expect(time({ 0: ['arrow'], 8: ['kite'] })).toBe(alone + 8);
    expect(fight(lay(6, { 0: ['fan', 'water'], 1: [null, 'wind'] })).time).toBeGreaterThan(alone);
  });
});

describe('the fight', () => {
  it('always goes the same way', () => {
    const run = climb({ ...all(), foe: { ...FOES[9]!, hp: 300 } }, dice(3), 20000).run;
    expect(fight(run)).toEqual(fight(JSON.parse(JSON.stringify(run)) as Run));
    expect(fight(run).hp).toBe(fight(run, false).hp);
  });
  it('cannot be lost in round 1', () => {
    expect(fight(newRun()).won).toBe(true);
    expect(fight(combine(newRun(), 2, 1)!).won).toBe(true);
  });
  it('says why it was lost', () => {
    expect(explain(lay(1, { 0: ['arrow', 'fire'] })).lines[1]).toBe('불 액한테 불화살은 통하지 않았어요.');
    expect(explain(lay(5, { 0: ['arrow', 'fire'], 1: ['salt', 'wind'], 3: ['fan', 'water'] })).cause).toBe('wasted');
    const put = explain(lay(2, { 0: ['arrow', 'fire'], 1: ['salt', 'water'] }));
    expect(put).toMatchObject({ cause: 'out', marked: [1, 2] });
    expect(put.lines[1]).toBe('불화살 옆에 물소금이 있어서 불이 꺼져 있었어요.');
    expect(explain(lay(3, { 0: ['arrow'] })).cause).toBe('fog');
    expect(explain(lay(4, { 0: ['arrow'] })).cause).toBe('shell');
  });
});

describe('the two totals', () => {
  const of = (run: Run, id: number) => totals(run).each.find((p) => p.id === id)!;
  it('are the sum of the things on the table, and bare tools of the time-buying kind hurt nobody', () => {
    const t = totals(lay(3, { 0: ['arrow'], 2: ['salt'], 6: ['fan'], 8: ['kite'] }));
    expect(t.each.map((p) => [p.hit, p.gain])).toEqual([[9, 0], [8, 0], [0, 3], [0, 8]]);
    expect(t.harm).toBeCloseTo(5.6 + 6.7);
    expect(t.time).toBeCloseTo(8.3 + 8);
    expect(totals(lay(3, {}))).toEqual({ harm: 0, time: 0, each: [] });
  });
  it('fire in a fan makes it hurt as well', () => {
    expect(of(lay(3, { 0: ['fan', 'fire'] }), 1)).toMatchObject({ hit: 5, gain: 3 });
    expect(of(lay(3, { 0: ['kite', 'bolt'] }), 1)).toMatchObject({ hit: 8, gain: 8 });
  });
  it('count the nature of the 액', () => {
    expect(of(lay(3, { 0: ['arrow', 'fire'] }), 1).hit).toBe(14);
    expect(of(lay(5, { 0: ['arrow', 'fire'] }), 1).hit).toBe(19);
    expect(of(lay(1, { 0: ['arrow', 'fire'] }), 1)).toMatchObject({ hit: 9, zero: 'burning' });
    expect(of(lay(1, { 0: ['arrow', 'water'] }), 1)).toMatchObject({ hit: 9 + 2 * DOUSE, gain: 2 });
    expect(of(lay(5, { 0: ['arrow', 'water'] }), 1)).toMatchObject({ hit: 9, gain: 0, zero: 'icy' });
    expect(of(lay(4, { 0: ['salt'], 2: ['salt', 'bolt'] }), 1).bounces).toBe(true);
    expect(of(lay(4, { 0: ['arrow', null, 2] }), 1).bounces).toBe(false);
  });
  it('grow with 활활 and with a bell, and drop with 피식', () => {
    const alone = totals(lay(3, { 0: ['arrow', 'fire'], 8: [null, 'wind'] })).harm;
    expect(totals(lay(3, { 0: ['arrow', 'fire'], 1: [null, 'wind'] })).harm).toBeGreaterThan(alone * 1.5);
    expect(totals(lay(3, { 0: ['arrow', 'fire'], 1: ['bell'] })).harm).toBeGreaterThan(alone);
    const out = lay(3, { 0: ['arrow', 'fire'], 1: [null, 'water'] });
    expect(totals(out).harm).toBeLessThan(alone);
    expect(of(out, 1)).toMatchObject({ hit: 9, zero: 'out' });
  });
  it('do not know about layers', () => {
    const put = { 0: ['arrow'], 1: ['salt'] } as Parameters<typeof lay>[1];
    expect(totals(lay(3, put)).harm).toBe(totals(lay(4, put)).harm);
  });
  it('agree with what one action does in a fight', () => {
    // Against an 액 without layers, each tool alone, with each element: the plate is what the first blow does.
    for (const round of [1, 5]) for (const tool of ['arrow', 'salt', 'fan', 'bell'] as Tool[]) for (const el of [null, 'fire', 'water', 'wind', 'bolt'] as (El | null)[]) {
      const run = lay(round, { 4: [tool, el] });
      const p = of(run, 1);
      const { every } = on(run, 4);
      const f = fight(run);
      const acts = Math.floor(f.time / every);
      const burning = el === 'fire' && round === 5 ? 1 : 0; // The last fire may still have been burning when the fight ended.
      expect(f.shares[0]!.harm, `${tool} ${el} ${round}`).toBeLessThanOrEqual(Math.min(p.hit * acts, FOES[round]!.hp));
      expect(f.shares[0]!.harm, `${tool} ${el} ${round}`).toBeGreaterThanOrEqual(Math.min(p.hit * (acts - burning), FOES[round]!.hp));
    }
  });
});

describe('what each tool did', () => {
  it('a bare fan hurts nobody and buys time', () => {
    const run = lay(3, { 0: ['fan'], 8: ['arrow'] });
    const t = tally(run, fight(run));
    expect(t.each[0]).toMatchObject({ harm: 0 });
    expect(t.each[0]!.bought).toBeGreaterThan(5);
    expect(t.each[1]!.harm).toBeGreaterThan(0);
  });
  it('the shares add up to the health lost and to the seconds gained', () => {
    const d = dice(11);
    let arrived = 0;
    for (let i = 0; i < 300; i++) {
      const run = randomBoard(all(i % 10), d);
      const { foe } = run;
      const f = fight(run, false);
      const t = tally(run, f);
      expect(t.each.reduce((s, x) => s + x.harm, 0)).toBe(foe.hp - f.hp);
      if (f.won || f.dawn) continue;
      arrived++;
      // It arrived as many tenths late as were bought (half tenths round up, and it knocks a tick after touching down).
      expect(Math.abs(f.time - 1 - foe.far - t.time)).toBeLessThanOrEqual(0.5);
    }
    expect(arrived).toBeGreaterThan(50);
  });
  it('a bell is credited with the extra actions of its neighbours', () => {
    const run = lay(5, { 0: ['salt'], 1: ['bell'] });
    expect(tally(run, fight(run)).each.find((x) => x.id === 2)).toMatchObject({ harm: 0, bought: 0, helped: 1 });
  });
  it('water in a kite slows nothing: the 액 has arrived already', () => {
    const run = lay(4, { 0: ['kite', 'water'] });
    expect(totals(run).each[0]).toMatchObject({ gain: 8, zero: 'roof' });
    expect(fight(run).time).toBe(fight(lay(4, { 0: ['kite'] })).time);
  });
});
