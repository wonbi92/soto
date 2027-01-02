import { active } from './board';
import { dice } from './draw';
import { BARK, BUSY, CARRY, CRIT, DAWN, DOUSE, FINE, GATHER, HEAVY, HIDE, LEAP, NIGHT, PEEL, RETURN, STICK, TOOLS, TOUCH } from './specs';
import type { Act, Active, Beat, Blow, Foe, Result, Run, Share, Step, Who } from './types';

interface Ember {
  t: number;
  n: number;
  by: number;
  /** The whole fire it belongs to, if that fire leaps on when its bearer dies. */
  leap: number;
}
interface Unit {
  i: number;
  who: Who;
  hp: number;
  /** Half steps to the door, so that a wet one can go at half speed. */
  d: number;
  far: number;
  from: number;
  icy: boolean;
  burning: boolean;
  fog: number;
  shell: number;
  heavy: boolean;
  hide: boolean;
  piece?: number | undefined;
  slow: number;
  stop: number;
  /** Until when it counts the holes of a sieve, and how many more critical hits it takes meanwhile. */
  busy: number;
  eased: number;
  embers: Ember[];
}
/** The whole crowd of a night in the order it comes. `more`: health by this much, for measuring. */
export function crowd(foe: Foe, more = 1): Unit[] {
  const out: Unit[] = [];
  for (const p of foe.packs)
    for (let k = 0; k < p.n; k++) out.push({ i: 0, who: p.who, hp: Math.max(1, Math.round(p.hp * more)), d: p.far * 2, far: p.far * 2, from: p.from + k * p.gap, icy: !!p.icy, burning: !!p.burning, fog: p.fog ?? 0, shell: p.shell ?? 0, heavy: !!p.heavy, hide: !!p.hide, piece: p.piece, slow: 0, stop: 0, busy: 0, eased: 0, embers: [] });
  out.sort((a, b) => a.from - b.from);
  out.forEach((u, i) => (u.i = i));
  return out;
}
export interface Terms {
  /** The seed of the critical hits, the one thing in a fight that is luck. Without it they come as regularly as their chance says: even luck, for comparing tables. */
  luck?: number | undefined;
  /** The tenth of a second at which the dog barks. */
  skillAt?: number | undefined;
  /** Keep the record of what happened, to show it. */
  log?: boolean;
  /** The crowd's health by this much, for measuring. */
  more?: number;
  /** Tools that stand beside the table and touch nothing: for asking what was missing. */
  extra?: readonly Active[];
}

/** Plays the fight. The same table with the same seed, and the skill used at the same moment (or not at all), always gives the same fight. */
export function fight(run: Run, { luck, skillAt, log = false, more = 1, extra = [] }: Terms = {}): Result {
  const crew = [...active(run).filter((a) => a.thing.tool), ...extra];
  const shares = new Map<number, Share>(crew.map((a) => [a.thing.id, { id: a.thing.id, harm: 0, kills: 0, bought: 0, crits: 0 }]));
  const kites = crew.filter((a) => a.thing.tool === 'kite').map((a) => ({ a, left: a.n, back: 0 }));
  const all = crowd(run.foe, more);
  const total = all.reduce((s, u) => s + u.hp, 0);
  const beats: Beat[] = [];
  const steps: Step[] = [];
  const roll = luck === undefined ? null : dice(luck);
  const due = new Map<number, number>();
  const lucky = (a: Active, more = 0): boolean => {
    if (roll) return roll(100) < a.crit + more;
    const sum = (due.get(a.thing.id) ?? 50) + a.crit + more;
    due.set(a.thing.id, sum % 100);
    return sum >= 100;
  };
  /** Those on their way and alive. */
  let live: Unit[] = [];
  let coming = 0;
  let gathered = false;
  let barked = 0;
  let t = 0;
  let home: Who | undefined;
  const caught = new Set<Who>();

  /** The `k` who are nearest to the door, the foremost first. */
  const front = (k: number): Unit[] => {
    const out: Unit[] = [];
    for (const u of live) {
      if (u.hp <= 0) continue;
      let j = out.length;
      while (j > 0 && out[j - 1]!.d > u.d) j--;
      if (j >= k) continue;
      out.splice(j, 0, u);
      if (out.length > k) out.pop();
    }
    return out;
  };
  const ignite = (u: Unit, n: number, by: number, leap: number, quick = false): void => {
    const own = Math.ceil((u.icy ? n * 2 : n) * (u.hide ? HIDE : 1));
    for (let i = 0; i < 3; i++) {
      const part = Math.floor((own * (i + 1)) / 3) - Math.floor((own * i) / 3);
      if (part) u.embers.push({ t: t + (quick ? 2 : 4) * (i + 1), n: part, by, leap });
    }
  };
  const hurt = (u: Unit, n: number, by: number): number => {
    const dealt = Math.min(n, u.hp);
    u.hp -= dealt;
    const share = shares.get(by)!;
    share.harm += dealt;
    if (u.hp <= 0) {
      share.kills++;
      if (log) beats.push({ type: 'fall', t, u: u.i, by });
      // A bonfire leaps on from the one that dies.
      const fire = u.embers.find((e) => e.leap && e.t >= t);
      if (fire) {
        for (const next of front(LEAP.reach).filter((x) => !x.burning && !x.embers.some((e) => e.leap)).slice(0, LEAP.to)) {
          ignite(next, fire.leap, fire.by, fire.leap, true);
          if (log) beats.push({ type: 'jump', t, id: fire.by, from: u.i, to: next.i });
        }
      }
      u.embers = [];
    }
    return dealt;
  };
  const act = (a: Active, at?: Unit[]): void => {
    if (!live.some((u) => u.hp > 0)) return;
    const { thing, extra: more, n } = a;
    const { el, id } = thing;
    const tool = thing.tool!;
    const spec = TOOLS[tool];
    const share = shares.get(id)!;
    const beat: Act = { type: 'act', t, id, blows: [] };
    if (log) beats.push(beat);
    if (tool === 'fan') {
      const first = front(1)[0]!;
      const was = first.d;
      if (t < DAWN) for (const u of live) u.d = Math.min(u.far, u.d + Math.round(n * 2 * (u.heavy ? 0 : u.who === 'chief' ? HEAVY : 1)));
      beat.push = (first.d - was) / 2;
      share.bought += beat.push;
      for (const u of live) if (u.fog > 0) {
        u.fog--;
        if (log) beat.blows.push({ u: u.i, n: 0, how: 'ok', cleared: true });
      }
      if (a.evo === 'whirl') {
        // Everyone but the chief and what is too heavy is drawn together, a little behind the foremost.
        const light = live.filter((u) => u.who !== 'chief' && !u.heavy && u.hp > 0);
        if (light.length > 1) {
          const mid = Math.round((Math.min(...light.map((u) => u.d)) + light.reduce((s, u) => s + u.d, 0) / light.length) / 2);
          if (t < DAWN) for (const u of light) u.d = Math.min(u.far, mid);
          gathered = true;
          beat.gather = true;
        }
      }
    }
    if (tool === 'sieve') {
      // It stops the healthiest ones that are not counting already, the nearest first among equals.
      const big = live.filter((u) => u.hp > 0 && u.stop <= 0).sort((p, q) => q.hp - p.hp || p.d - q.d).slice(0, a.evo === 'fine' ? FINE : 1);
      if (t < DAWN) {
        for (const u of big) {
          u.stop = Math.round(n * (u.who === 'chief' ? HEAVY : 1));
          // Who counts holes does not look out: critical hits land more often.
          [u.busy, u.eased] = [t + u.stop, BUSY[thing.lv - 1]!];
        }
        if (big[0]) share.bought += big[0].stop;
        beat.held = big.map((u) => u.i);
      }
      at = big;
    }
    if (!spec.hits && !more && !(tool === 'sieve' && el === 'wind')) return;
    const wide = gathered && spec.hits > 0;
    if (wide) {
      gathered = false;
      beat.wide = true;
    }
    (at ?? front(spec.reach + (wide ? GATHER : 0))).forEach((u, k) => {
      if (u.hp <= 0) return;
      const blow: Blow = { u: u.i, n: 0, how: 'ok' };
      if (log) beat.blows.push(blow);
      if (el === 'wind' && u.fog > 0) {
        u.fog--;
        blow.cleared = true;
      }
      if (el === 'bolt' && more && u.shell > 0) {
        u.shell = 0;
        blow.cracked = true;
      }
      if (tool === 'bean' && (u.shell > 0 || u.fog > 0)) {
        const was = u.shell;
        u.shell = Math.max(0, u.shell - (a.evo === 'porridge' ? u.shell : PEEL.shell));
        u.fog = Math.max(0, u.fog - (a.evo === 'porridge' ? u.fog : PEEL.fog));
        if (was && !u.shell) blow.cracked = true;
        blow.cleared = true;
      }
      if (u.shell > 0) {
        u.shell--;
        blow.how = 'bounce';
        return;
      }
      if (a.evo === 'porridge' && t < DAWN) u.slow += STICK * 2;
      const soft = (x: number): number => (u.fog > 0 ? Math.ceil(x / 2) : x);
      if (u.fog > 0) blow.how = 'half';
      if (el === 'fire' && more) {
        if (u.burning) blow.how = 'none';
        else {
          ignite(u, soft(more), id, a.evo === 'bonfire' ? more : 0);
          blow.lit = more;
        }
      }
      if (el === 'water' && more) {
        if (u.icy) blow.how = 'none';
        else {
          if (t < DAWN) {
            if (a.ice) u.stop += more;
            else u.slow += more * 2;
            blow.chill = more;
            if (k === 0) share.bought += more;
          }
          if (u.burning) blow.n += hurt(u, soft(Math.ceil(more * DOUSE * (u.hide ? HIDE : 1))), id);
        }
      }
      const hit = (spec.hits ? n : 0) + (el === 'bolt' ? more : 0);
      if (!hit || u.hp <= 0) return;
      const crit = lucky(a, a.crit && t < u.busy ? u.eased : 0);
      if (crit) {
        share.crits++;
        blow.crit = true;
      }
      blow.n += hurt(u, soft(crit ? hit * CRIT.times : u.hide ? Math.ceil(hit * HIDE) : hit), id);
    });
  };

  while (!home && t < NIGHT) {
    t++;
    while (coming < all.length && all[coming]!.from < t) live.push(all[coming++]!);
    if (t === skillAt) {
      const first = front(1)[0];
      for (const u of live) {
        const back = Math.floor((u.far - u.d) * BARK);
        u.d += back;
        if (u === first) barked = back / 2;
      }
      if (log) beats.push({ type: 'skill', t, push: barked });
    }
    let burnt: { u: number; n: number; by: number }[] | undefined;
    for (const u of live) {
      if (!u.embers.length || u.hp <= 0) continue;
      for (const e of u.embers) if (e.t === t && u.hp > 0) {
        if (log && !burnt) beats.push({ type: 'burn', t, blows: (burnt = []) });
        const n = hurt(u, e.n, e.by);
        burnt?.push({ u: u.i, n, by: e.by });
      }
      if (u.embers.some((e) => e.t <= t)) u.embers = u.embers.filter((e) => e.t > t);
    }
    for (const a of crew) if (a.every && t % a.every === 0) act(a);
    live = live.filter((u) => u.hp > 0);
    let door: Unit[] | undefined;
    for (const u of live) {
      if (t >= DAWN && u.d > 0) u.d = Math.max(0, u.d - 4);
      else if (u.stop > 0 && t < DAWN) u.stop--;
      else if (u.d > 0) {
        if (u.slow > 0) {
          u.slow--;
          u.d--;
        } else u.d -= 2;
        if (u.d < 0) u.d = 0;
      } else (door ??= []).push(u);
    }
    if (door) {
      for (const k of kites) if (k.back && t >= k.back) {
        k.left = k.a.n;
        k.back = 0;
      }
      const kite = kites.find((k) => k.left > 0);
      if (!kite) home = (door.find((u) => u.who === 'chief') ?? door.find((u) => u.who === 'piece') ?? door[0]!).who;
      else {
        const { a } = kite;
        const { id, lv } = a.thing;
        if (kite.left === a.n && log) beats.push({ type: 'hold', t, id, n: a.n });
        kite.left--;
        for (const u of door) caught.add(u.who);
        shares.get(id)!.bought++;
        if ((a.n - kite.left) % TOUCH === 0 && a.extra) act(a, door.slice(0, TOOLS.kite.reach));
        if (!kite.left && a.evo === 'carry') {
          kite.back = t + RETURN;
          const blows: { u: number; n: number }[] = [];
          if (log) beats.push({ type: 'carry', t, id, blows });
          for (const u of door) if (u.hp > 0) blows.push({ u: u.i, n: hurt(u, CARRY[lv - 1]!, id) });
        }
        live = live.filter((u) => u.hp > 0);
      }
    }
    if (log) {
      const step: Step = { at: all.map(() => -1), hp: all.map((u) => u.hp), held: !!door && !home };
      for (const u of live) step.at[u.i] = u.d / u.far;
      steps[t] = step;
    }
    if (!live.length && coming === all.length) break;
  }
  const left = { small: 0, thick: 0, chief: 0, piece: 0 };
  let hp = 0;
  for (const u of all) if (u.hp > 0) {
    left[u.who]++;
    hp += u.hp;
  }
  const won = hp <= 0;
  if (log) beats.push({ type: 'end', t, won });
  return {
    won, time: t, hp, part: hp / total, left, dawn: !won && !home, beats, steps, shares: [...shares.values()], caught: [...caught],
    ...(home ? { at: home } : {}),
    ...(skillAt !== undefined && skillAt <= t ? { skill: { at: skillAt, bought: barked } } : {}),
  };
}
/** How often a table wins out of so many fights that differ only by their luck. */
export function chance(run: Run, times = 20, more = 1): number {
  let n = 0;
  for (let k = 0; k < times; k++) if (fight(run, { luck: k * 7919 + 1, more }).won) n++;
  return n / times;
}
