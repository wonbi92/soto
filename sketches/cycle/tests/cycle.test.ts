import { describe, expect, it } from 'vitest';
import {
  active, allPieces, bagOf, beginYear, call, choose, crowd, DAWN, discover, endYear, ENTRIES, EVO_LIST, EVOS, fight, fought, foeOn, goOn, isOpen, KINDS, layOut, LAST_NIGHT, newProfile, nextYear, NIGHTS, odds, openYears, pieceId, piecesOf, startYear, stockOf, tokensOf, visit, YEAR_IDS, YEARS,
  type El, type Pack, type Plan, type Profile, type Tool, type Trip, type Year, type YearId,
} from '../core';

const year = (id: YearId, lap: 0 | 1 = 0): Year => ({ id, lap });
const health = (y: Year, night: number): number => crowd(foeOn(y, night, allPieces(y))).reduce((n, u) => n + u.hp, 0);
/** Runs through a year without a look at the fights. */
function finish(trip: Trip, took: readonly number[] = []): Trip {
  let t = trip;
  while (!t.done) {
    t = choose(t, 0)!;
    if (t.night === 0 && took.length) t = { ...t, past: [{ ...t.past[0]!, took: [...took] }] };
    t = goOn(fought(t, true));
  }
  return t;
}
const after = (p: Profile, ...years: Year[]): Profile => years.reduce((x, y) => endYear(x, finish(beginYear(x, y, 5)!))!.profile, p);

describe('each year has one rule', () => {
  const nights = Array.from({ length: LAST_NIGHT }, (_, i) => i);
  const packs = (id: YearId, i: number): readonly Pack[] => foeOn(year(id), i, []).packs;
  const count = (id: YearId, i: number): number => packs(id, i).reduce((n, p) => n + p.n, 0);

  it('the rat brings many, the ox few that are slow and hard', () => {
    for (const i of nights) {
      expect(count('rat', i)).toBeGreaterThan(count('ox', i) * 2);
      expect(packs('ox', i).filter((p) => p.who !== 'small').every((p) => p.hide)).toBe(true);
      expect(Math.min(...packs('ox', i).map((p) => p.far))).toBeGreaterThan(Math.max(...packs('rat', i).filter((p) => p.who === 'small').map((p) => p.far)));
    }
  });
  it('what is hard takes half of a hit, and all of a critical one', () => {
    const at = (hide: boolean) => [1, 2, 3, 4, 5, 6].flatMap((luck) => fight({ things: [{ id: 1, tool: 'arrow', lv: 1, elv: 1 }], at: { 1: 4 }, nextId: 2, foe: { name: '', packs: [{ who: 'thick', n: 1, hp: 500, far: 90, from: 0, gap: 0, ...(hide ? { hide: true as const } : {}) }] } }, { luck, log: true }).beats.flatMap((b) => (b.type === 'act' ? b.blows : [])));
    expect(at(false).filter((b) => !b.crit).every((b) => b.n === 10)).toBe(true);
    expect(at(true).filter((b) => !b.crit).every((b) => b.n === 5)).toBe(true);
    expect(at(true).filter((b) => b.crit).every((b) => b.n === 30)).toBe(true);
    expect(at(true).some((b) => b.crit)).toBe(true);
  });
  it('the tiger brings wind: they come faster, and wind beside fire or water does more', () => {
    for (const i of nights) expect(Math.max(...packs('tiger', i).filter((p) => p.who === 'small').map((p) => p.far))).toBeLessThan(50);
    const plan: Plan = [{ tool: 'arrow', lv: 1, el: 'fire', elv: 1 }, { el: 'wind', lv: 1, elv: 1 }, null, null, null, null, null, null, null];
    const burns = (id: YearId): number => active(layOut(plan, foeOn(year(id), 0, [])))[0]!.extra;
    expect(burns('tiger')).toBeGreaterThan(burns('rat'));
    expect(burns('ox')).toBe(burns('rat'));
    // Other reactions are as they were.
    const spark: Plan = [{ tool: 'arrow', lv: 1, el: 'bolt', elv: 1 }, { el: 'water', lv: 1, elv: 1 }, ...plan.slice(2)];
    expect(active(layOut(spark, foeOn(year('tiger'), 0, [])))[0]!.extra).toBe(active(layOut(spark, foeOn(year('rat'), 0, [])))[0]!.extra);
  });
  it('every rule is one short line, and every chief has a name and 5 to 7 pieces of its own', () => {
    for (const id of YEAR_IDS) expect(YEARS[id].rule.length).toBeLessThan(14);
    expect(new Set(YEAR_IDS.map((id) => YEARS[id].chief.name)).size).toBe(3);
    expect(new Set(YEAR_IDS.map((id) => piecesOf(year(id)).map((p) => p.name).join())).size).toBe(3);
  });
  it('the heavy lap has the same crowds and pieces, only healthier', () => {
    for (const id of YEAR_IDS) for (const i of [...nights, LAST_NIGHT]) {
      const bare = (lap: 0 | 1) => foeOn(year(id, lap), i, allPieces(year(id))).packs.map(({ hp: _, ...p }) => p);
      expect(bare(1)).toEqual(bare(0));
      expect(health(year(id, 1), i)).toBeGreaterThan(health(year(id), i));
    }
  });
});

describe('the profile', () => {
  it('opens the years one after the other, and the heavy lap after the third', () => {
    let p = newProfile();
    expect(openYears(p)).toEqual([year('rat')]);
    expect(beginYear(p, year('ox'), 1)).toBeNull();
    expect(endYear(p, finish(startYear(1, year('ox'))))).toBeNull();
    p = after(p, year('rat'));
    expect([p.tools, p.finished, p.heavy]).toEqual([['sieve'], ['rat'], false]);
    expect(nextYear(p)).toEqual(year('ox'));
    p = after(p, year('ox'));
    expect(p.tools).toEqual(['sieve', 'bean']);
    expect(isOpen(p, year('rat', 1))).toBe(false);
    p = after(p, year('tiger'));
    expect([p.tools, p.heavy]).toEqual([['sieve', 'bean'], true]);
    expect(openYears(p)).toEqual([...YEAR_IDS.map((id) => year(id)), year('rat', 1)]);
    p = after(p, year('rat', 1));
    expect(isOpen(p, year('ox', 1))).toBe(true);
    expect([p.finished, p.finishedHeavy]).toEqual([['rat', 'ox', 'tiger'], ['rat']]);
  });
  it('says what was opened just now, and only once', () => {
    const p = newProfile();
    const first = endYear(p, finish(beginYear(p, year('rat'), 5)!))!;
    expect(first).toMatchObject({ tool: 'sieve', heavy: false });
    const again = endYear(first.profile, finish(beginYear(first.profile, year('rat'), 6)!))!;
    expect(again).toMatchObject({ tool: null, heavy: false, found: [] });
    expect(again.profile).toEqual(first.profile);
  });
  it('a finished year can be played again, with everything that is open', () => {
    const p = after(newProfile(), year('rat'), year('ox'));
    const t = beginYear(p, year('rat'), 9)!;
    expect(t.tools).toEqual(['sieve', 'bean']);
    expect(t.run.foe).toBe(foeOn(year('rat'), 0, []));
    expect(beginYear(newProfile(), year('rat'), 9)!.tools).toEqual([]);
  });
  it('a year does not end before its last night', () => {
    expect(endYear(newProfile(), startYear(1))).toBeNull();
  });
  it('profile and year are plain JSON, and a year keeps what it is: on, back and forward', () => {
    const p = after(newProfile(), year('rat'));
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
    let t = goOn(choose(beginYear(p, year('ox'), 4)!, 1)!);
    t = goOn(choose(t, 0)!);
    const back = visit(t, 1)!;
    for (const x of [t, back, visit(JSON.parse(JSON.stringify(back)) as Trip, 2)!]) expect([x.year, x.tools]).toEqual([year('ox'), ['sieve']]);
    expect(JSON.parse(JSON.stringify(back))).toEqual(back);
  });
});

describe('the new tools', () => {
  const fightWith = (plan: Record<number, Plan[number]>, ...packs: Partial<Pack>[]) => fight(layOut(Array.from({ length: 9 }, (_, i) => plan[i] ?? null), { name: '', packs: packs.map((p) => ({ who: 'thick', n: 1, hp: 60, far: 70, from: 0, gap: 0, ...p })) }), { log: true });
  const acts = (r: ReturnType<typeof fight>, id: number) => r.beats.flatMap((b) => (b.type === 'act' && b.id === id ? [b] : []));
  const sieve = (el?: El, lv = 1) => ({ tool: 'sieve' as Tool, lv, elv: 1, ...(el ? { el } : {}) });
  const bean = (el?: El, lv = 1) => ({ tool: 'bean' as Tool, lv, elv: 1, ...(el ? { el } : {}) });

  it('there are always 24 pieces in the pouch: the new ones take the place of others, and no kind is gone', () => {
    for (const tools of [[], ['sieve'], ['sieve', 'bean']] as Tool[][]) {
      const bag = bagOf(tools);
      expect(tokensOf(tools)).toHaveLength(24);
      for (const k of KINDS) expect(bag[k] > 0, k).toBe((k !== 'sieve' && k !== 'bean') || tools.includes(k));
    }
  });
  it('the sieve holds the healthiest one, wherever it is, and nobody else; a bigger one for longer', () => {
    const r = fightWith({ 4: sieve() }, { who: 'small', hp: 5, far: 50 }, { hp: 60 });
    expect(acts(r, 5)[0]!.held).toEqual([1]);
    const t = acts(r, 5)[0]!.t;
    expect(r.steps[t + 5]!.at[1]).toBe(r.steps[t]!.at[1]);
    expect(r.steps[t + 5]!.at[0]).toBeLessThan(r.steps[t]!.at[0]!);
    expect(fightWith({ 4: sieve(undefined, 3) }, {}).time).toBeGreaterThan(fightWith({ 4: sieve() }, {}).time);
    expect(acts(fightWith({ 4: sieve() }, {}), 5).every((a) => a.t < DAWN + 60)).toBe(true);
  });
  it('the sieve takes every element: fire burns the one it holds, lightning hits it, water slows it, wind clears its fog', () => {
    expect(fightWith({ 4: sieve('fire') }, {}).shares[0]!.harm).toBeGreaterThan(0);
    expect(acts(fightWith({ 4: sieve('bolt') }, {}), 5)[0]!.blows[0]!.n).toBeGreaterThan(0);
    expect(acts(fightWith({ 4: sieve('water') }, {}), 5)[0]!.blows[0]!.chill).toBeGreaterThan(0);
    expect(acts(fightWith({ 4: sieve('wind') }, { fog: 1 }), 5)[0]!.blows[0]!.cleared).toBe(true);
    expect(acts(fightWith({ 4: sieve('wind') }, {}), 5)[0]!.t).toBeLessThan(acts(fightWith({ 4: sieve() }, {}), 5)[0]!.t);
  });
  it('who counts the holes of a sieve takes more critical hits', () => {
    const crits = (lv: number | undefined): number => [1, 2, 3, 4, 5, 6, 7, 8].reduce((n, luck) => {
      const plan: Plan = [{ tool: 'salt', lv: 1, elv: 1 }, null, null, null, null, null, null, null, lv ? sieve(undefined, lv) : null];
      const r = fight(layOut(plan, { name: '', packs: [{ who: 'thick', n: 1, hp: 90, far: 70, from: 0, gap: 0 }] }), { luck, log: true });
      const blows = r.beats.flatMap((b) => (b.type === 'act' ? b.blows : []));
      return n + blows.filter((b) => b.crit).length / blows.length / 8;
    }, 0);
    expect(crits(3)).toBeGreaterThan(crits(undefined) + 0.15);
  });
  it('the fine sieve holds three at once', () => {
    const beside = EVOS.fine.beside as Tool;
    const r = fightWith({ 4: sieve(EVOS.fine.holds[0], 2), 5: { tool: beside, lv: 1, elv: 1 } }, {}, {}, {}, {});
    expect(acts(r, 5)[0]!.held).toHaveLength(3);
  });
  it('beans fall on six, hurt little, and take two layers of shell or one of fog each', () => {
    const r = fightWith({ 4: bean() }, { n: 8, shell: 4 });
    expect(acts(r, 5)[0]!.blows).toHaveLength(6);
    expect(acts(r, 5).slice(0, 3).map((a) => a.blows[0]!.how)).toEqual(['bounce', 'bounce', 'ok']);
    expect(acts(fightWith({ 4: bean() }, { fog: 2 }), 5).slice(0, 2).map((a) => a.blows[0]!.how)).toEqual(['half', 'ok']);
  });
  it('the porridge takes every layer at once, and sticks', () => {
    const beside = EVOS.porridge.beside as Tool;
    const big = { 4: bean(EVOS.porridge.holds[0], 2), 5: { tool: beside, lv: 1, elv: 1 } };
    const r = fightWith(big, { shell: 4, fog: 3, hp: 400 });
    expect(acts(r, 5)[0]!.blows[0]).toMatchObject({ how: 'ok' });
  });
});

describe('the 도감', () => {
  const win = (trip: Trip, plan: Plan, called: readonly number[] = [], extra: object = {}) => {
    const run = layOut(plan, trip.run.foe);
    return { type: 'fight' as const, year: trip.year, night: trip.night, run, result: { ...fight(run), won: true, ...extra }, called };
  };
  const at = (night: number, id: YearId = 'rat'): Trip => {
    let t = startYear(3, year(id));
    while (t.night < night) t = goOn(choose(t, 0)!);
    return choose(t, 0)!;
  };
  const empty: Plan = Array.from({ length: 9 }, () => null);
  const plan = (o: Record<number, Plan[number]>): Plan => empty.map((_, i) => o[i] ?? null);

  it('has every tool, element, reaction, evolution, piece and year once, 6 to 10 ways, and a hint for each that leaves something out', () => {
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length);
    const n = (sort: string): number => ENTRIES.filter((e) => e.sort === sort).length;
    expect([n('tool'), n('element'), n('reaction'), n('evolution'), n('year')]).toEqual([7, 4, 4, EVO_LIST.length, 3]);
    expect(n('piece')).toBe(YEAR_IDS.reduce((s, id) => s + YEARS[id].chief.pieces.length, 0));
    expect(n('way')).toBeGreaterThanOrEqual(6);
    expect(n('way')).toBeLessThanOrEqual(10);
    for (const e of ENTRIES) if (!['tool', 'element'].includes(e.sort)) expect(e.hint, e.id).toContain('?');
  });
  it('a fight shows what lay on the table, also when it is lost; pieces and ways want a win', () => {
    const t = at(2);
    const p = plan({ 0: { tool: 'arrow', lv: 2, el: 'fire', elv: 1 }, 1: { el: 'wind', lv: 1, elv: 1 } });
    const e = win(t, p, [1]);
    const won = discover([], e);
    expect(won).toEqual(expect.arrayContaining(['tool arrow', 'element fire', 'element wind', 'reaction blaze', 'evolution bonfire', pieceId('rat', 1), 'way no-salt', 'way no-wall']));
    const lost = discover([], { ...e, result: { ...e.result, won: false } });
    expect(lost).toContain('evolution bonfire');
    expect(lost.some((x) => x.startsWith('piece') || x.startsWith('way'))).toBe(false);
    // Nothing is found twice, and what lies on the shelf does not count.
    expect(discover(won, e)).toEqual([]);
    expect(discover([], { ...e, run: { ...e.run, at: {} } }).some((x) => x.startsWith('tool'))).toBe(false);
  });
  it('the ways of winning ask for what they say', () => {
    const way = (e: Parameters<typeof discover>[1]): string[] => discover([], e).filter((x) => x.startsWith('way'));
    const salt = plan({ 0: { tool: 'salt', lv: 1, elv: 1 }, 1: { tool: 'kite', lv: 1, elv: 1 } });
    expect(way(win(at(1), plan({ 0: { tool: 'arrow', lv: 1, elv: 1 } })))).toEqual([]);
    expect(way(win(at(3), salt))).toEqual([]);
    expect(way(win(at(3, 'ox'), salt, [], { caught: ['chief'] }))).toEqual(['way held-ox']);
    expect(way(win(at(3), salt, [], { caught: ['chief'] }))).toEqual([]);
    expect(way(win(at(3), salt, [0, 1, 2]))).toEqual(['way three']);
    expect(way(win(at(4), salt))).toEqual(['way small-table']);
    expect(way(win(at(5), plan(Object.fromEntries(empty.map((_, i) => [i, { tool: i ? 'salt' : 'fan', lv: 1, elv: 1 }])))))).toEqual(['way quiet-dog']);
  });
  it('a finished year is an entry, and taking every piece off its chief another', () => {
    const y = year('tiger');
    expect(discover([], { type: 'year', year: y, taken: [0] })).toEqual(['year tiger']);
    expect(discover(['year tiger'], { type: 'year', year: y, taken: allPieces(y) })).toEqual(['bare tiger']);
    const p = newProfile();
    expect(endYear(p, finish(beginYear(p, year('rat'), 5)!, allPieces(year('rat'))))!.found).toEqual(['year rat', 'bare rat']);
  });
  it('the kite that held a big one is told by the fight', () => {
    const foe = { name: '', packs: [{ who: 'thick' as const, n: 1, hp: 500, far: 20, from: 0, gap: 0 }] };
    expect(fight(layOut(plan({ 4: { tool: 'kite', lv: 1, elv: 1 } }), foe)).caught).toEqual(['thick']);
    expect(fight(layOut(plan({ 4: { tool: 'salt', lv: 1, elv: 1 } }), foe)).caught).toEqual([]);
  });
});

describe('losing on purpose', () => {
  it('leaves nothing for the next night, and shuts the chief out of this one', () => {
    for (let seed = 1; seed < 30; seed++) {
      const t = choose(startYear(seed, year('ox')), 0)!;
      const honest = goOn(t);
      const lost = { ...t, lost: { 0: 2 } };
      const more = choose({ ...lost, choosing: 'extra' }, 0)!;
      expect(call(more, 0)).toBeNull();
      expect(stockOf(goOn(more).run.things)).toEqual(stockOf(honest.run.things));
      expect(odds(goOn(more).run)).toBe(odds(honest.run));
    }
  });
});
it('the calendar is the same in every year', () => {
  expect(NIGHTS.map((n) => n.name)).toEqual(['설', '대보름', '단오', '칠석', '추석', '섣달그믐']);
});
