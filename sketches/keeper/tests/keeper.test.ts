import { describe, expect, it } from 'vitest';
import {
  active, CALLS, explain, fight, KEEPERS, links, paths, ROAR, skillLine, tally, totals, waysOf, EXTRA, TOOLS, type El, type Foe, type Keeper, type Run, type Thing, type Tool,
} from '../core';
import { dice, owned, randomBoard } from '../scripts/search';

const PLAIN: Foe = { name: '', hp: 5000, far: 50 };
/** A board written out: slot → [tool, element, size of tool, size of element]; ids are slot + 1. */
function lay(keeper: Keeper | undefined, put: Record<number, [Tool | null, (El | null)?, number?, number?]>, foe: Foe = PLAIN): Run {
  const run: Run = { foe, things: [], at: {}, nextId: 10, ...(keeper ? { keeper } : {}) };
  for (const [slot, [tool, el, lv = 1, elv = 1]] of Object.entries(put)) {
    const t: Thing = { id: Number(slot) + 1, lv, elv, ...(tool ? { tool } : {}), ...(el ? { el } : {}) };
    run.things.push(t);
    run.at[t.id] = Number(slot);
  }
  return run;
}
const on = (run: Run, slot: number) => active(run).find((a) => a.slot === slot)!;
const who = (test: (k: Keeper | undefined) => boolean): string => [undefined, ...KEEPERS].filter(test).map((k) => k ?? 'plain').join(' ');

describe('who is a neighbour', () => {
  const reacts = (a: number, b: number): string => who((k) => links(lay(k, { [a]: ['arrow', 'fire'], [b]: [null, 'wind'] })).length === 1 && on(lay(k, { [a]: ['arrow', 'fire'], [b]: [null, 'wind'] }), a).times === 3);
  it('differs by keeper', () => {
    expect(reacts(4, 5)).toBe('plain dog magpie tiger');
    expect(reacts(1, 4)).toBe('plain dog tiger');
    expect(reacts(0, 4)).toBe('dog tiger');
    expect(reacts(1, 3)).toBe('dog');
    expect(reacts(0, 2)).toBe('magpie');
    expect(reacts(0, 1)).toBe('plain dog magpie');
    expect(reacts(0, 3)).toBe('plain dog');
    expect(reacts(0, 8)).toBe('');
  });
  it('holds for bells and for water on fire as well', () => {
    expect(who((k) => on(lay(k, { 0: ['arrow'], 2: ['bell'] }), 0).bells.length > 0)).toBe('magpie');
    expect(who((k) => on(lay(k, { 1: ['arrow', 'fire'], 3: [null, 'water'] }), 1).out)).toBe('dog');
  });
  it('is the same as the links that are drawn', () => {
    expect([undefined, ...KEEPERS].map((k) => paths(k).length)).toEqual([12, 20, 9, 8]);
  });
  it('no set of reactions draws a cross with bent arms', () => {
    // Cross from the middle, and every second edge of the rim: search for elements that light exactly these links (either way round).
    for (const keeper of KEEPERS) for (const way of [0, 1]) {
      const rim = [0, 1, 2, 5, 8, 7, 6, 3];
      const lit = new Set([1, 3, 5, 7].map((s) => [4, s].sort().join()));
      const dark = new Set<string>([0, 2, 6, 8].map((s) => [4, s].sort().join()));
      rim.forEach((a, i) => (i % 2 === way ? lit : dark).add([a, rim[(i + 1) % 8]!].sort().join()));
      const ok = (grid: (El | null)[], upto: number): boolean => paths(keeper).every(([a, b]) => {
        if (a > upto || b > upto) return true;
        const on = links(lay(undefined, { 0: [null, grid[a]], 1: [null, grid[b]] })).length > 0 && !!grid[a] && !!grid[b];
        const key = [a, b].sort().join();
        return lit.has(key) ? on : dark.has(key) ? !on : true;
      });
      const possible = (grid: (El | null)[]): boolean => grid.length === 9 || [null, 'fire', 'water', 'wind', 'bolt'].some((e) => ok([...grid, e as El | null], grid.length) && possible([...grid, e as El | null]));
      const drawn = new Set(paths(keeper).map((p) => p.join()));
      expect([...lit].every((k) => drawn.has(k)) && possible([]), `${keeper}`).toBe(false);
    }
  });
});

describe('what else the table does', () => {
  it('equal tools side by side grow for the dog, and only for the dog', () => {
    const put = { 0: ['arrow'], 4: ['arrow'], 8: ['salt'] } as Parameters<typeof lay>[1];
    expect(who((k) => on(lay(k, put), 0).n === TOOLS.arrow.n[1])).toBe('dog');
    expect(on(lay('dog', put), 4)).toMatchObject({ mates: [1], n: TOOLS.arrow.n[1] });
    expect(on(lay('dog', put), 8).n).toBe(TOOLS.salt.n[0]);
    expect(on(lay('dog', { 0: ['arrow'], 2: ['arrow'] }), 0).n).toBe(TOOLS.arrow.n[0]);
    expect(on(lay('dog', { 0: ['arrow'], 1: ['arrow', null, 2] }), 0).n).toBe(TOOLS.arrow.n[0]);
    expect(on(lay('dog', { 0: ['arrow', null, 3], 1: ['arrow', null, 3] }), 0).n).toBe(TOOLS.arrow.n[2]);
  });
  it('a row shares its element for the magpie, the middle shares it for the tiger', () => {
    const put = { 3: ['arrow'], 4: [null, 'fire'], 5: ['salt'], 1: ['fan'] } as Parameters<typeof lay>[1];
    const worn = (k?: Keeper) => active(lay(k, put)).filter((a) => a.from === 5).map((a) => a.slot);
    expect(worn()).toEqual([]);
    expect(worn('dog')).toEqual([]);
    expect(worn('magpie')).toEqual([3, 5]);
    expect(worn('tiger')).toEqual([1, 3, 5]);
    expect(on(lay('magpie', put), 3)).toMatchObject({ extra: EXTRA.fire.arrow[0], thing: { el: 'fire' } });
    // Nothing flows from the rim to the rim, or to a tool that has an element of its own.
    expect(on(lay('tiger', { 0: ['arrow', 'fire'], 1: ['salt'] }), 1).thing.el).toBeUndefined();
    expect(on(lay('tiger', { 0: ['arrow', 'fire'], 4: [null, 'bolt'] }), 0).thing.el).toBe('fire');
  });
  it('a shared element is as big, or as dead, as it is where it lies', () => {
    expect(on(lay('tiger', { 4: [null, 'fire', 1, 2], 0: [null, 'wind'], 8: ['arrow'] }), 8).extra).toBe(EXTRA.fire.arrow[1] * 3);
    expect(on(lay('tiger', { 4: [null, 'fire'], 0: [null, 'water'], 8: ['arrow'] }), 8)).toMatchObject({ extra: 0, out: true });
    // In a row the biggest element is the one that is worn; wind only if there is nothing else of its size.
    expect(on(lay('magpie', { 0: [null, 'wind'], 1: ['arrow'], 2: [null, 'fire'] }), 1).thing.el).toBe('fire');
  });
});

describe('the skill', () => {
  const arrows = { 0: ['arrow'], 2: ['arrow', 'fire'] } as Parameters<typeof lay>[1];
  it('changes nothing before it is used, happens once, and always the same way', () => {
    const d = dice(8);
    for (const k of KEEPERS) for (let i = 0; i < 60; i++) {
      const run = randomBoard(owned(1, [1, 0, 1, 0, 0, i % 3], k), d);
      const bare = fight(run);
      const at = 1 + d(bare.time);
      const used = fight(run, true, {}, at);
      const early = (r: typeof bare) => r.beats.filter((b) => b.t < at);
      expect(early(used)).toEqual(early(bare));
      expect(used.steps.slice(0, at)).toEqual(bare.steps.slice(0, at));
      expect(used.beats.filter((b) => b.type === 'skill')).toHaveLength(1);
      expect(fight(run, true, {}, at)).toEqual(used);
      expect(fight(run, false, {}, at)).toMatchObject({ hp: used.hp, time: used.time, won: used.won });
      // The shares of the tools and of the skill together are the health lost.
      const t = tally(run, used);
      expect(t.each.reduce((s, x) => s + x.harm, t.skill!.harm)).toBe(run.foe.hp - used.hp);
      if (!used.won && !used.dawn) expect(Math.abs(used.time - 1 - run.foe.far - t.time)).toBeLessThanOrEqual(0.5);
      // Nothing is used after the end, and nobody has a skill without a keeper.
      expect(fight(run, false, {}, bare.time + 1).skill).toBeUndefined();
      const { keeper: _, ...alone } = run;
      expect(fight(alone, false, {}, 1).skill).toBeUndefined();
    }
  });
  it('the dog drives the 액 half the way back: nothing at the start, most at the door', () => {
    const at = (t: number) => fight(lay('dog', arrows), false, {}, t);
    const bare = fight(lay('dog', arrows), false);
    expect(at(1).skill).toMatchObject({ bought: 0, idle: true });
    expect(at(1).time).toBe(bare.time);
    expect(at(25).skill!.bought).toBe(12);
    expect(at(51).skill!.bought).toBe(25);
    expect(at(51).time).toBe(bare.time + 25);
  });
  it('the magpie makes everything act at once, up to three times the nearer the 액 is', () => {
    const calls = (t: number) => fight(lay('magpie', arrows), true, {}, t).beats.filter((b) => b.type === 'act' && b.called && b.id === 1).length;
    expect([calls(1), calls(25), calls(45)]).toEqual([1, 2, CALLS]);
    expect(fight(lay('magpie', { 0: ['arrow'] }), false, {}, 45).skill).toMatchObject({ harm: CALLS * TOOLS.arrow.n[0], idle: false });
    const foggy = lay('magpie', { 0: ['arrow'] }, { ...PLAIN, fog: 2 });
    expect(fight(foggy, false, {}, 45).skill).toMatchObject({ harm: 0, idle: true });
  });
  it('the tiger doubles the harm for a while', () => {
    const run = lay('tiger', { 0: ['arrow'] });
    const hits = Math.floor((15 + ROAR) / TOOLS.arrow.every);
    expect(fight(run, false, {}, 16).skill!.harm).toBe(hits * TOOLS.arrow.n[0]);
    expect(fight(lay('tiger', { 0: ['arrow'] }, { ...PLAIN, shell: 2 }), false, {}, 16).skill).toMatchObject({ harm: 0, idle: true });
  });
  it('counts for the seals', () => {
    const run = lay('dog', { 0: ['arrow', 'fire'] }, { ...PLAIN, hp: 40 });
    const won = fight(run, false);
    const skill = { at: 1, harm: 0, by: {}, idle: false };
    expect(waysOf(run, won)).toEqual(['fire']);
    expect(waysOf(run, { ...won, skill: { ...skill, bought: run.foe.far - 1 } })).toEqual(['fire']);
    expect(waysOf(run, { ...won, skill: { ...skill, bought: run.foe.far } })).toEqual(['fire', 'time']);
    expect(waysOf(run, { ...won, skill: { ...skill, bought: 0, by: { bolt: 99 } } })).toEqual(['bolt']);
    const roar = fight(lay('tiger', { 0: ['arrow', 'bolt'] }), false, {}, 1);
    expect(roar.skill!.by.bolt).toBe(roar.skill!.harm);
  });
});

describe('after a loss', () => {
  it('says so in one line if the skill was not used, or did nothing', () => {
    const weak = lay('dog', { 0: ['arrow'] });
    expect(skillLine(weak, fight(weak, false))).toBe('삽살개가 안 짖었어요.');
    expect(skillLine(weak, fight(weak, false, {}, 1))).toBe('너무 일찍 짖어서 액이 그대로였어요.');
    expect(skillLine(weak, fight(weak, false, {}, 40))).toBeNull();
    // Three arrows are not enough, the fourth comes in the time the dog gains.
    const close = lay('dog', { 0: ['arrow'] }, { ...PLAIN, hp: 36 });
    expect(skillLine(close, fight(close, false))).toBe('삽살개가 안 짖었어요. 짖었으면 이겼어요!');
    expect(skillLine(close, fight(close, false, {}, 1))).toBe('너무 일찍 짖어서 액이 그대로였어요. 더 늦게 짖었으면 이겼어요!');
    expect(fight(close, false, {}, 48).won).toBe(true);
    const shell = lay('tiger', { 0: ['arrow'] }, { ...PLAIN, shell: 1 });
    expect(skillLine(shell, fight(shell, false, {}, 9))).toContain('맞은 게 없었어요');
  });
  it('names the water that reaches a shared fire', () => {
    const run = lay('tiger', { 4: [null, 'fire'], 0: [null, 'water'], 8: ['arrow'] }, { ...PLAIN, hp: 60, icy: true });
    expect(explain(run)).toMatchObject({ cause: 'out', marked: [5, 1] });
  });
  it('totals count shared elements', () => {
    expect(totals(lay('tiger', { 4: [null, 'fire'], 0: ['arrow'], 2: ['arrow'] })).harm).toBeGreaterThan(totals(lay('dog', { 4: [null, 'fire'], 0: ['arrow'], 2: ['arrow'] })).harm);
  });
});
