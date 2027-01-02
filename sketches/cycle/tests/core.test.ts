import { describe, expect, it } from 'vitest';
import { active, CARRY, combine, crowd, DAWN, EVOS, fight, links, PATHS, place, power, SLOTS, tally, totals, type El, type Pack, type Run, type Thing, type Tool } from '../core';

type Put = [Tool | null, El?, number?, number?];
const pack = (over: Partial<Pack> = {}): Pack => ({ who: 'small', n: 10, hp: 5, far: 50, from: 0, gap: 2, ...over });
function lay(at: Record<number, Put>, ...packs: Pack[]): Run {
  const things: Thing[] = [];
  const spots: Run['at'] = {};
  for (const [slot, [tool, el, lv = 1, elv = 1]] of Object.entries(at)) {
    things.push({ id: things.length + 1, lv, elv, ...(tool ? { tool } : {}), ...(el ? { el } : {}) });
    spots[things.length] = Number(slot);
  }
  return { things, at: spots, nextId: 99, foe: { name: '', packs: packs.length ? packs : [pack()] } };
}
const acts = (r: ReturnType<typeof fight>, id: number) => r.beats.flatMap((b) => (b.type === 'act' && b.id === id ? [b] : []));

describe('the tools against a crowd', () => {
  it('an arrow hits only the foremost, and what is too much is wasted', () => {
    const r = fight(lay({ 4: ['arrow'] }), { log: true });
    for (const a of acts(r, 1)) expect(a.blows).toHaveLength(1);
    expect(acts(r, 1)[0]!.blows[0]!.n).toBe(5);
  });
  it('salt falls on four different ones', () => {
    const r = fight(lay({ 4: ['salt'] }, pack({ hp: 50, gap: 0 })), { log: true });
    expect(new Set(acts(r, 1)[0]!.blows.map((b) => b.u)).size).toBe(4);
  });
  it('the fan pushes everybody, the chief half as far', () => {
    const run = lay({ 4: ['fan'] }, pack({ n: 1, hp: 9 }), pack({ who: 'chief', n: 1, hp: 9 }));
    const r = fight(run, { log: true });
    const [a, b] = [r.steps[17]!, r.steps[18]!];
    expect((b.at[0]! - a.at[0]!) * 50).toBeCloseTo(2);
    expect((b.at[1]! - a.at[1]!) * 50).toBeCloseTo(0.5);
  });
  it('a kite holds all of them on the roof for its time, and one that gets by is the loss', () => {
    const bare = fight(lay({ 4: ['bell'] }));
    const held = fight(lay({ 4: ['kite'] }));
    expect(bare).toMatchObject({ won: false, at: 'small', dawn: false });
    expect(held.time - bare.time).toBe(12);
  });
  it('ends by itself soon after daybreak', () => {
    const wall = lay({ 0: ['fan', 'wind', 3, 3], 1: ['fan', 'wind', 3, 3], 3: ['bell', 'wind', 3, 3] }, pack({ hp: 9999 }));
    const r = fight(wall);
    expect(r.won).toBe(false);
    expect(r.time).toBeGreaterThan(DAWN);
    expect(r.time).toBeLessThan(DAWN + 40);
  });
});

describe('what they are made of', () => {
  const first = (at: Record<number, Put>, p: Partial<Pack>) => fight(lay(at, pack({ n: 1, hp: 200, ...p })), { log: true });
  it('fire hurts ice twice and burning ones not at all', () => {
    const burnt = (p: Partial<Pack>) => first({ 4: ['arrow', 'fire'] }, p).beats.reduce((s, b) => s + (b.type === 'burn' ? b.blows[0]!.n : 0), 0);
    expect(burnt({ icy: true })).toBe(2 * burnt({}));
    expect(burnt({ burning: true })).toBe(0);
  });
  it('water hurts burning ones and leaves ice alone', () => {
    expect(acts(first({ 4: ['fan', 'water'] }, { burning: true }), 1)[0]!.blows[0]!.n).toBeGreaterThan(0);
    expect(acts(first({ 4: ['fan', 'water'] }, { icy: true }), 1)[0]!.blows[0]!.how).toBe('none');
  });
  it('a shell swallows one hit for each layer; lightning takes it off at once', () => {
    expect(acts(first({ 4: ['arrow'] }, { shell: 2 }), 1).map((a) => a.blows[0]!.how).slice(0, 3)).toEqual(['bounce', 'bounce', 'ok']);
    expect(acts(first({ 4: ['arrow', 'bolt'] }, { shell: 4 }), 1)[0]!.blows[0]).toMatchObject({ cracked: true, how: 'ok' });
  });
  it('fog halves every blow until it is fanned away', () => {
    expect(acts(first({ 4: ['arrow'] }, { fog: 1 }), 1)[0]!.blows[0]).toMatchObject({ n: 5, how: 'half' });
    expect(acts(first({ 4: ['arrow', 'wind'] }, { fog: 1 }), 1)[0]!.blows[0]!.cleared).toBe(true);
  });
});

describe('evolutions', () => {
  const made = (at: Record<number, Put>) => active(lay(at)).find((a) => a.slot === 4)!.evo;
  it('need a big tool, the element in it and the neighbour', () => {
    expect(made({ 4: ['arrow', 'fire', 2], 5: [null, 'wind'] })).toBe('bonfire');
    expect(made({ 4: ['arrow', 'fire', 2], 5: ['salt', 'wind'] })).toBe('bonfire');
    expect(made({ 4: ['arrow', 'fire', 1], 5: [null, 'wind'] })).toBeUndefined();
    expect(made({ 4: ['arrow', 'fire', 2] })).toBeUndefined();
    expect(made({ 4: ['arrow', 'fire', 2], 5: [null, 'wind'], 3: [null, 'water'] }), 'a fire that is out').toBeUndefined();
    expect(made({ 4: ['fan', 'wind', 2], 0: ['bell'] })).toBe('whirl');
    for (const e of EVOS.carry.holds) expect(made({ 4: ['kite', e, 2], 8: ['fan'] })).toBe('carry');
  });
  it('two equal tools side by side count as big for it', () => {
    expect(made({ 4: ['arrow', 'fire'], 3: ['arrow'], 5: [null, 'wind'] })).toBe('bonfire');
  });
  it('the bonfire leaps from one that dies to another', () => {
    const r = fight(lay({ 4: ['arrow', 'fire', 2], 5: [null, 'wind'] }, pack({ n: 20, hp: 12, gap: 0 })), { log: true });
    expect(r.beats.some((b) => b.type === 'jump' && b.from !== b.to)).toBe(true);
    expect(r.shares[0]!.kills).toBeGreaterThan(acts(r, 1).length);
  });
  it('the whirl gathers them, and the next blow reaches more', () => {
    const r = fight(lay({ 4: ['fan', 'wind', 2], 0: ['bell'], 8: ['arrow'] }, pack({ n: 20, hp: 30 })), { log: true });
    const i = r.beats.findIndex((b) => b.type === 'act' && b.gather);
    const next = r.beats.slice(i).find((b) => b.type === 'act' && b.wide)!;
    expect(next).toMatchObject({ id: 3 });
    expect('blows' in next && next.blows.length).toBe(7);
  });
  it('the kite flies off with everything it held, and comes back', () => {
    const r = fight(lay({ 4: ['kite', 'wind', 2], 5: ['fan'], 6: ['kite', undefined, 3] }, pack({ n: 6, hp: 400 })), { log: true });
    const t = r.beats.filter((b) => b.type === 'hold' && b.id === 1);
    expect(r.beats.filter((b) => b.type === 'carry')[0]).toMatchObject({ blows: expect.arrayContaining([{ u: 0, n: CARRY[1] }]) });
    expect(t.length).toBeGreaterThan(1);
  });
});

describe('luck', () => {
  const run = lay({ 0: ['arrow', undefined, 2], 4: ['salt', 'bolt'] }, pack({ n: 30, hp: 20 }));
  it('the same seed gives the same fight, another one another', () => {
    expect(fight(run, { luck: 5, log: true })).toEqual(fight(run, { luck: 5, log: true }));
    expect(new Set(Array.from({ length: 9 }, (_, k) => fight(run, { luck: k }).hp)).size).toBeGreaterThan(3);
  });
  it('comes as often as the plate says, makes the blow three times as hard, and lightning raises it', () => {
    const [arrow, salt] = active(run);
    expect([arrow!.crit, salt!.crit]).toEqual([15, 25]);
    let hits = 0;
    let crits = 0;
    for (let k = 0; k < 400; k++) for (const b of acts(fight(lay({ 4: ['arrow'] }, pack({ n: 1, hp: 999 })), { luck: k, log: true }), 1)) {
      hits++;
      if (b.blows[0]!.crit) crits++;
      expect(b.blows[0]!.n).toBe(b.blows[0]!.crit ? 30 : 10);
    }
    expect(crits / hits).toBeGreaterThan(0.11);
    expect(crits / hits).toBeLessThan(0.19);
  });
  it('a bark changes nothing that came before it', () => {
    const [a, b] = [fight(run, { luck: 3, log: true }), fight(run, { luck: 3, log: true, skillAt: 40 })];
    expect(b.beats.filter((x) => x.t < 40)).toEqual(a.beats.filter((x) => x.t < 40));
    expect(b.skill!.bought).toBeGreaterThan(0);
  });
});

describe('the books balance', () => {
  it('harm and deaths add up to the crowd', () => {
    const run = lay({ 0: ['arrow', 'fire', 2], 1: [null, 'wind'], 4: ['salt', 'bolt', 2], 5: ['bell'], 8: ['kite', 'fire'] }, pack({ n: 20, hp: 9 }), pack({ who: 'thick', n: 3, hp: 60, shell: 2 }));
    const r = fight(run, { luck: 8, log: true });
    const total = crowd(run.foe).reduce((s, u) => s + u.hp, 0);
    expect(r.shares.reduce((s, x) => s + x.harm, 0) + r.hp).toBe(total);
    expect(r.shares.reduce((s, x) => s + x.kills, 0) + r.left.small + r.left.thick + r.left.chief).toBe(23);
    expect(r.beats.filter((b) => b.type === 'fall')).toHaveLength(r.shares.reduce((s, x) => s + x.kills, 0));
    expect(tally(run, r).find((t) => t.id === 4)!.helped).toBeGreaterThan(0);
  });
  it('the two totals tell one target from many', () => {
    const arrow = totals(lay({ 4: ['arrow'] }));
    const salt = totals(lay({ 4: ['salt'] }));
    expect(arrow.one).toBe(arrow.many);
    expect(salt.many).toBeGreaterThan(salt.one * 3.9);
    expect(arrow.one).toBeGreaterThan(salt.one);
    expect(power(active(lay({ 4: ['fan'] }))[0]!)).toMatchObject({ one: 0, gain: 3 });
  });
  it('joining and laying down lose nothing', () => {
    const run = lay({ 0: ['arrow', 'fire'], 1: ['arrow', 'water'] });
    const made = combine(run, 1, 2)!;
    expect(made.things).toEqual([{ id: 2, tool: 'arrow', lv: 2, el: 'water', elv: 1 }, { id: 99, lv: 1, el: 'fire', elv: 1 }]);
    expect(place(run, 1, 1)!.at).toEqual({ 1: 1, 2: 0 });
  });
});

it('no set of reactions draws a cross with bent arms', () => {
  // A cross from the middle and every second edge of the rim: search for elements that light exactly these links, either way round.
  const on = (a: El | null, b: El | null): boolean => !!a && !!b && links(lay({ 0: [null, a], 1: [null, b] })).length > 0;
  for (const way of [0, 1]) {
    const rim = [0, 1, 2, 5, 8, 7, 6, 3];
    const key = (a: number, b: number): string => [a, b].sort().join();
    const lit = new Set([1, 3, 5, 7].map((s) => key(4, s)));
    const dark = new Set([0, 2, 6, 8].map((s) => key(4, s)));
    rim.forEach((a, i) => (i % 2 === way ? lit : dark).add(key(a, rim[(i + 1) % 8]!)));
    const possible = (grid: (El | null)[]): boolean =>
      PATHS.every(([a, b]) => a >= grid.length || b >= grid.length || (lit.has(key(a, b)) ? on(grid[a]!, grid[b]!) : !dark.has(key(a, b)) || !on(grid[a]!, grid[b]!))) &&
      (grid.length === SLOTS || [null, 'fire', 'water', 'wind', 'bolt'].some((e) => possible([...grid, e as El | null])));
    expect(possible([])).toBe(false);
  }
});
