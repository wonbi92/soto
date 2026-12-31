import { describe, expect, it } from 'vitest';
import {
  active, advance, combine, explain, fight, find, join, links, nameOf, newRun, place, ROUNDS, shelve, split, takeOut, DOUSE, EXTRA, type El, type Run, type Thing, type Tool,
} from '../core';
import { climb, dice, owned } from '../scripts/search';

/** A board written out: slot → [tool, element, size of tool, size of element]. */
function lay(round: number, put: Record<number, [Tool | null, (El | null)?, number?, number?]>): Run {
  const run: Run = { round, things: [], at: {}, nextId: 1, done: false };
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
    if (t.tool) n[t.tool] = (n[t.tool] ?? 0) + t.lv;
    if (t.el) n[t.el] = (n[t.el] ?? 0) + t.elv;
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
    for (let i = 0; i < 40; i++) expect(count(climb(9, d, 60).run)).toBe(count(owned(9)));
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
    expect(fight(lay(3, { 0: ['arrow', 'fire', 2, 2] })).hp).toBe(ROUNDS[3]!.foe.hp);
    const r = fight(lay(3, { 0: ['arrow'], 1: ['salt', 'wind'] }));
    expect(r.fog).toBe(0);
    expect(r.hp).toBeLessThan(ROUNDS[3]!.foe.hp);
  });
  it('small hits bounce off a shell until lightning has broken it; big ones do not', () => {
    expect(fight(lay(4, { 0: ['arrow'], 1: ['salt'] })).hp).toBe(ROUNDS[4]!.foe.hp);
    expect(fight(lay(4, { 0: ['arrow', null, 2] })).hp).toBeLessThan(ROUNDS[4]!.foe.hp);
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
    const run = climb(9, dice(3), 20000).run;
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
  it('every round can be won with what is owned by then', () => {
    ROUNDS.forEach((_, round) => {
      const d = dice(round + 7);
      let won = false;
      for (let i = 0; i < 12 && !won; i++) won = climb(round, d, 20000).score > 0;
      expect(won, `round ${round + 1}`).toBe(true);
    });
    let run = newRun();
    for (let i = 0; i < ROUNDS.length; i++) run = advance(run);
    expect(run.done).toBe(true);
  });
});
