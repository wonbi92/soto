import { describe, expect, it } from 'vitest';
import {
  bagOf, beginYear, choose, discover, endYear, fight, fought, goOn, gustsOf, isOpen, layOut, newProfile, nextYear, offer, ruled, startYear, tokensOf, visit, YEAR_IDS,
  type Foe, type Plan, type Profile, type Tool, type Trip, type Year,
} from '../core';
import { newSave, readSave, type Save } from '../app/store';

const year = (id: Year['id'], lap: 0 | 1 = 0): Year => ({ id, lap });
const table = (o: Record<number, Plan[number]>): Plan => Array.from({ length: 9 }, (_, i) => o[i] ?? null);
const open: Profile = { ...newProfile(), tools: ['sieve', 'bean'], finished: ['rat', 'ox'] };
/** Plays a year as the page does: every fight is told to the 도감, every night is won. */
function play(profile: Profile, y: Year, bring?: readonly Tool[]): { profile: Profile; tool: Tool | null; heavy: boolean; found: string[] } {
  let p = profile;
  let t = beginYear(p, y, 11, bring)!;
  while (!t.done) {
    t = choose(t, 0)!;
    const run = { ...t.run, at: Object.fromEntries(t.run.things.slice(0, 9).map((x, i) => [x.id, i])) };
    const e = { type: 'fight' as const, year: y, night: t.night, run, result: { ...fight(run), won: true }, called: [] };
    p = { ...p, found: [...p.found, ...discover(p.found, e)] };
    t = goOn(fought(t, true));
  }
  const end = endYear(p, t)!;
  return { ...end, found: end.profile.found.slice(profile.found.length) };
}

describe('what comes along', () => {
  const loads: Tool[][] = [[], ['sieve'], ['bean'], ['sieve', 'bean']];
  it('is everything that is open, unless the player leaves something', () => {
    expect(beginYear(open, year('tiger'), 1)!.tools).toEqual(['sieve', 'bean']);
    for (const l of loads) expect(beginYear(open, year('tiger'), 1, l)!.tools).toEqual(l);
    // In whichever order it was said, and said twice or not: the same year.
    expect(beginYear(open, year('tiger'), 1, ['bean', 'sieve', 'bean'])).toEqual(beginYear(open, year('tiger'), 1));
  });
  it('cannot be something that has not been opened, nor open a locked year', () => {
    expect(beginYear(newProfile(), year('rat'), 1, ['sieve'])).toBeNull();
    expect(beginYear({ ...open, tools: ['sieve'] }, year('ox'), 1, ['sieve', 'bean'])).toBeNull();
    expect(beginYear(open, year('rat', 1), 1, [])).toBeNull();
  });
  it('alone changes the pouch: what was left at home takes nothing away', () => {
    const count = (t: Trip): Record<string, number> => tokensOf(t.tools).reduce<Record<string, number>>((n, k) => ({ ...n, [k]: (n[k] ?? 0) + 1 }), {});
    const pouch = (l: Tool[]): Record<string, number> => count(beginYear(open, year('tiger'), 1, l)!);
    expect(pouch([])).toEqual(count(startYear(1)));
    expect(pouch([])).not.toHaveProperty('sieve');
    expect(pouch(['sieve'])).toMatchObject({ sieve: 2, bell: 1, fan: 1, kite: 3, water: 2 });
    expect(pouch(['bean'])).toMatchObject({ bean: 2, bell: 2, fan: 2, kite: 2, water: 1 });
    for (const l of loads) expect(Object.values(bagOf(l)).reduce((a, b) => a + b)).toBe(24);
  });
  it('left at home, it is the same year as before anything was opened', () => {
    const [a, b] = [beginYear(open, year('rat'), 7, [])!, beginYear(newProfile(), year('rat'), 7)!];
    expect(a).toEqual(b);
    expect(offer(a)).toEqual(offer(b));
  });
  it('is kept to the end of the year: on, back and through the save', () => {
    let t = beginYear(open, year('tiger'), 3, ['bean'])!;
    for (let i = 0; i < 2; i++) t = goOn(choose(t, 0)!);
    const back = visit(t, 0)!;
    for (const x of [t, back, JSON.parse(JSON.stringify(t)) as Trip]) expect(x.tools).toEqual(['bean']);
    // It changes nothing in the profile: next year both can come again.
    expect(beginYear(open, year('tiger'), 4)!.tools).toEqual(['sieve', 'bean']);
  });
});

it('three years and then the same three with 매운 바퀴, one opening the next, the 도감 filling on the way', () => {
  let p = newProfile();
  const said: unknown[] = [];
  for (const lap of [0, 1] as const) for (const id of YEAR_IDS) {
    expect(nextYear(p)).toEqual(year(id, lap));
    const r = play(p, year(id, lap), lap ? [] : undefined);
    said.push([r.tool, r.heavy]);
    expect(r.found.includes(`year ${id}`)).toBe(!lap);
    p = r.profile;
    // What was written down stays readable.
    expect(readSave(JSON.stringify({ ...newSave(), profile: p })).profile).toEqual(p);
  }
  expect(said).toEqual([['sieve', false], ['bean', false], [null, true], [null, false], [null, false], [null, false]]);
  expect(nextYear(p)).toBeNull();
  expect(YEAR_IDS.every((id) => isOpen(p, year(id)) && isOpen(p, year(id, 1)))).toBe(true);
  expect([p.finished, p.finishedHeavy]).toEqual([YEAR_IDS, YEAR_IDS]);
  expect(new Set(p.found).size).toBe(p.found.length);
  expect(p.found).toEqual(expect.arrayContaining(['tool arrow', 'tool salt']));
});

describe('the rule of the year in a lost night', () => {
  const arrow = layOut(table({ 4: { tool: 'arrow', lv: 1, elv: 1 } }), { name: '', packs: [] });
  const told = (foe: Foe, run = arrow) => {
    const r = { ...run, foe };
    return ruled(r, fight(r, { luck: 5 }), { luck: 5 });
  };
  it('소: counts the hits that landed half, and plays the fight without the hardness', () => {
    const one = (hp: number, hide?: true): Foe => ({ name: '', packs: [{ who: 'thick', n: 1, hp, far: 40, from: 0, gap: 0, ...(hide && { hide }) }] });
    const hp = Array.from({ length: 200 }, (_, i) => i + 1).find((n) => !fight({ ...arrow, foe: one(n, true) }, { luck: 5 }).won && fight({ ...arrow, foe: one(n) }, { luck: 5 }).won)!;
    const r = told(one(hp, true))!;
    expect(r).toMatchObject({ type: 'hard', won: true });
    if (r.type === 'hard') expect(r.halved > 0 && r.halved <= r.hits).toBe(true);
    expect(told(one(5000, true))).toMatchObject({ type: 'hard', won: false });
    expect(told(one(5000))).toBeNull();
  });
  it('호랑이: says which gust stood at the roof, and how many of it', () => {
    const t = beginYear(open, year('tiger'), 1)!;
    expect(gustsOf(t.run.foe).length).toBe(2);
    expect(gustsOf(beginYear(open, year('rat'), 1)!.run.foe)).toEqual([]);
    expect(told(t.run.foe)).toMatchObject({ type: 'gust', gust: 1, n: 7 });
    const r = told(t.run.foe);
    if (r?.type === 'gust') expect(r.left > 0 && r.left <= r.n).toBe(true);
  });
});

describe('the save', () => {
  const some = (): Save => ({ ...newSave(), profile: { ...open, found: ['tool arrow'] }, trip: beginYear(open, year('ox'), 3, ['sieve']), away: false, fresh: ['tool arrow'], had: 0, sound: false });
  const read = (x: unknown): Save => readSave(JSON.stringify(x));
  it('comes back as it was, before and after a choice, a night and a way back', () => {
    const s = some();
    expect(read(s)).toEqual(s);
    let t = goOn(choose(s.trip!, 0)!);
    for (const trip of [t, (t = choose(t, 1)!), visit(goOn(t), 0)!]) expect(read({ ...s, trip })).toEqual({ ...s, trip });
  });
  it('that is missing, broken or older is a new profile, without an error', () => {
    for (const raw of [null, '', '{', 'null', '7', '[]', '"x"', '{}', '{"trip":{"night":9},"profile":{"tools":"?"}}', '{"profile":null}', '{"profile":{"tools":[3]}}']) expect(readSave(raw), String(raw)).toEqual(newSave());
    // As the first version of this page wrote it: a year and a book, no profile.
    expect(read({ trip: startYear(3), record: { met: [], made: [], seals: [] }, sound: true })).toEqual(newSave());
  });
  it('keeps the profile when only the year cannot be read', () => {
    const s = some();
    const bad: unknown[] = [{}, 4, { ...s.trip, tools: ['bean', 'bell'] }, { ...s.trip, year: year('rat', 1) }, { ...s.trip, year: { id: 'hare', lap: 0 } }, { ...s.trip, run: null }, { ...s.trip, night: 40 }, { ...s.trip, done: true }];
    for (const trip of bad) expect(read({ ...s, trip }), JSON.stringify(trip).slice(0, 80)).toMatchObject({ trip: null, away: true, profile: s.profile });
    expect(read({ ...s, ended: { year: 3 }, fresh: 'no', had: null })).toMatchObject({ ended: null, fresh: [], profile: s.profile });
  });
});
