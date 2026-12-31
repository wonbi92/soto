import { board, cover } from './pouch';
import { LANTERN, NIGHT, ROUNDS, SIZE, SPECS } from './specs';
import type { Beat, Dir, Item, Levels, Result, Run, Share } from './types';

const STEP: Record<Dir, readonly [number, number]> = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
const of = (n: Levels | undefined, lv: number): number => n?.[lv - 1] ?? 0;

export interface Help {
  by: number;
  power: number;
  speed: number;
}
/** An item in the pouch with the help its neighbours give it. */
export interface Active {
  item: Item;
  /** Its number (hit, shield, strike back) with help; for the others the plain number. */
  n: number;
  own: number;
  /** Tenths of a second between beats with help; 0 where it has no beat. */
  every: number;
  help: Help[];
}

export const canPower = (i: Item): boolean => ['hit', 'shield', 'counter'].includes(SPECS[i.kind].effect.type);
export const canSpeed = (i: Item): boolean => 'every' in SPECS[i.kind].effect;

/** The items the arrows of a helper point at. */
export function touched(run: Run, item: Item, now = board(run)): Item[] {
  const at = run.at[item.id];
  const { effect } = SPECS[item.kind];
  if (at === undefined || effect.type !== 'help') return [];
  const ids = new Set<number>();
  for (const dir of effect.arrows) {
    const x = (at % SIZE) + STEP[dir][0];
    const y = Math.floor(at / SIZE) + STEP[dir][1];
    const id = x < 0 || y < 0 || x >= SIZE || y >= SIZE ? undefined : now[y * SIZE + x];
    if (id !== undefined) ids.add(id);
  }
  return run.items.filter((i) => ids.has(i.id) && ((effect.power && canPower(i)) || (effect.speed && canSpeed(i))));
}

/** Everything in the pouch, in reading order, with neighbour bonuses worked out. */
export function active(run: Run): Active[] {
  const now = board(run);
  const inside = run.items.filter((i) => run.at[i.id] !== undefined && cover(run.round, i.kind, run.at[i.id]!)).sort((a, b) => run.at[a.id]! - run.at[b.id]!);
  const help = new Map<number, Help[]>(inside.map((i) => [i.id, []]));
  for (const h of inside) {
    const { effect } = SPECS[h.kind];
    if (effect.type !== 'help') continue;
    for (const t of touched(run, h, now)) help.get(t.id)!.push({ by: h.id, power: canPower(t) ? of(effect.power, h.lv) : 0, speed: canSpeed(t) ? of(effect.speed, h.lv) : 0 });
  }
  return inside.map((item) => {
    const { effect } = SPECS[item.kind];
    const got = help.get(item.id)!;
    const own = effect.type === 'help' ? of(effect.power ?? effect.speed, item.lv) : of(effect.n, item.lv);
    const speed = got.reduce((s, g) => s + g.speed, 0);
    return { item, own, n: own + got.reduce((s, g) => s + g.power, 0), every: 'every' in effect ? Math.ceil((effect.every * 100) / (100 + speed)) : 0, help: got };
  });
}

/** How often the 액 strikes and how hard at first, with fans and salt in the pouch. */
export function foeNow(run: Run, crew = active(run)): { every: number; less: number } {
  let slow = 0;
  let less = 0;
  for (const { item, own } of crew) {
    if (SPECS[item.kind].effect.type === 'slow') slow += own;
    if (SPECS[item.kind].effect.type === 'weaken') less += own;
  }
  return { every: Math.round((ROUNDS[run.round]!.foe.every * (100 + slow)) / 100), less };
}

/** Plays the fight. The same pouch always gives the same fight. */
export function fight(run: Run, log = true): Result {
  const { foe } = ROUNDS[run.round]!;
  const crew = active(run);
  const { every, less } = foeNow(run, crew);
  const beats: Beat[] = [];
  const shares = new Map<number, Share>(crew.map(({ item }) => [item.id, { id: item.id, harm: 0, guard: 0, bounced: 0, immune: 0, helped: 0 }]));
  for (const { help } of crew) for (const h of help) shares.get(h.by)!.helped++;
  /** Shares out what an item did between itself and those that helped it. */
  const credit = (a: Active, base: number, what: 'harm' | 'guard', amount: number): void => {
    const power = a.help.reduce((s, h) => s + h.power, 0);
    const speed = a.help.reduce((s, h) => s + h.speed, 0);
    let rest = amount;
    for (const h of a.help) {
      const part = amount * ((h.speed / (100 + speed)) + (100 / (100 + speed)) * (h.power / (base + power)));
      shares.get(h.by)![what] += part;
      rest -= part;
    }
    shares.get(a.item.id)![what] += rest;
  };

  let hp = foe.hp;
  let lantern = LANTERN;
  const pool: { a: Active; n: number }[] = [];
  let blows = 0;
  let nextBlow = every;
  let t = 0;
  const shieldSum = (): number => pool.reduce((s, p) => s + p.n, 0);

  const strike = (a: Active, n: number, base: number, pierce: boolean): void => {
    let how: 'ok' | 'bounce' | 'immune' | 'capped' = 'ok';
    let dealt = n;
    if (foe.immune !== undefined && SPECS[a.item.kind].lucks.includes(foe.immune)) [how, dealt] = ['immune', 0];
    else if (foe.shell !== undefined && n < foe.shell && !pierce) [how, dealt] = ['bounce', 0];
    else if (foe.cap !== undefined && n > foe.cap) [how, dealt] = ['capped', foe.cap];
    dealt = Math.min(dealt, hp);
    hp -= dealt;
    if (how === 'immune') shares.get(a.item.id)!.immune++;
    if (how === 'bounce') shares.get(a.item.id)!.bounced++;
    credit(a, base, 'harm', dealt);
    if (log) beats.push({ t, type: 'hit', id: a.item.id, n: dealt, how, hp });
  };

  while (hp > 0 && lantern > 0 && t < NIGHT) {
    t++;
    for (const a of crew) {
      if (!a.every || t % a.every || hp <= 0) continue;
      const { effect } = SPECS[a.item.kind];
      if (effect.type === 'hit') {
        const grown = of(effect.grow, a.item.lv) * (t / a.every - 1);
        for (let s = 0; s < (effect.shots ?? 1) && hp > 0; s++) strike(a, a.n + grown, a.own + grown, effect.pierce ?? false);
      } else if (effect.type === 'shield') {
        pool.push({ a, n: a.n });
        if (log) beats.push({ t, type: 'shield', id: a.item.id, n: a.n, shield: shieldSum() });
      } else if (effect.type === 'stun') {
        nextBlow += a.own;
        if (log) beats.push({ t, type: 'stun', id: a.item.id });
        shares.get(a.item.id)!.guard += ((foe.hit + (foe.grow ?? 0) * blows) * a.own) / foe.every;
      }
    }
    if (hp <= 0 || t < nextBlow) continue;
    nextBlow = t + every;
    const full = foe.hit + (foe.grow ?? 0) * blows++;
    const n = Math.max(1, full - less);
    let left = n;
    while (left > 0 && pool.length) {
      const first = pool[0]!;
      const used = Math.min(first.n, left);
      first.n -= used;
      left -= used;
      credit(first.a, first.a.own, 'guard', used);
      if (!first.n) pool.shift();
    }
    lantern = Math.max(0, lantern - left);
    if (log) beats.push({ t, type: 'blow', n, blocked: n - left, lantern, shield: shieldSum() });
    for (const { item, own } of crew) {
      const type = SPECS[item.kind].effect.type;
      if (type === 'weaken') shares.get(item.id)!.guard += ((full - n) * own) / less;
      // A slower 액 lands fewer blows: this one stood in for `every / foe.every` of them.
      if (type === 'slow') shares.get(item.id)!.guard += (full * own) / 100;
    }
    if (lantern > 0) for (const a of crew) if (SPECS[a.item.kind].effect.type === 'counter' && hp > 0) strike(a, a.n, a.own, false);
  }
  const won = hp <= 0;
  if (log) beats.push({ t, type: 'end', won });
  return { won, time: t, hp, lantern, beats, shares: [...shares.values()] };
}
