import { active, type Without } from './board';
import { DOUSE, NIGHT, ROUNDS, SHELL, TOOLS, TOUCH } from './specs';
import type { Act, Active, Beat, How, Result, Run, Share, Step } from './types';

/** Plays the fight. The same board always gives the same fight. */
export function fight(run: Run, log = true, ban: Without = {}): Result {
  const { foe } = ROUNDS[run.round]!;
  const crew = active(run, ban).filter((a) => a.thing.tool);
  const shares = new Map<number, Share>(crew.map((a) => [a.thing.id, { id: a.thing.id, harm: 0, delay: 0, bought: 0, wasted: 0, missed: 0 }]));
  const beats: Beat[] = [];
  const steps: Step[] = [];
  /** Harm from fire still to come, by the tick it falls on. */
  const embers: { n: number; by: number }[][] = [];
  const kites = crew.filter((a) => a.thing.tool === 'kite').map((a) => ({ a, left: a.n }));
  let hp = foe.hp;
  let fog = foe.fog ?? 0;
  let shell = foe.shell ?? 0;
  // Half steps, so that a wet 액 can go at half speed.
  let dist = foe.far * 2;
  let slow = 0;
  let stop = 0;
  /** Whose slowing and whose ice is being used up, first come first served. Only for the shares; the fight itself never looks at them. */
  const slows: { by: number; left: number }[] = [];
  const stops: { by: number; left: number }[] = [];
  const spend = (from: typeof slows, tenths: number): void => {
    const first = from[0]!;
    shares.get(first.by)!.bought += tenths;
    if (--first.left === 0) from.shift();
  };
  let t = 0;
  let home = false;

  const hurt = (id: number, n: number): number => {
    const dealt = Math.min(n, hp);
    hp -= dealt;
    shares.get(id)!.harm += dealt;
    return dealt;
  };
  const act = (a: Active): void => {
    const { thing, extra } = a;
    const spec = TOOLS[thing.tool!];
    const share = shares.get(thing.id)!;
    const beat: Act = { type: 'act', t, id: thing.id, hits: [] };
    const airy = thing.el === 'wind' || thing.tool === 'fan';
    if (fog > 0 && airy) {
      fog--;
      beat.cleared = true;
      share.harm += 0.001; // It did something, even without harm.
    }
    /** Whether something of this size gets to the 액 now. */
    const through = (n: number): How => (fog > 0 ? 'miss' : shell > 0 && n < SHELL ? 'bounce' : 'ok');
    if (thing.tool === 'fan') {
      const before = dist;
      dist = Math.min(foe.far * 2, dist + a.n * 2);
      beat.push = (dist - before) / 2;
      share.delay += beat.push;
      share.bought += beat.push;
    }
    if (thing.el === 'bolt' && extra) {
      if (fog > 0) {
        beat.bolt = { n: 0, how: 'miss' };
        share.missed++;
      } else {
        if (shell > 0) {
          shell--;
          beat.cracked = true;
        }
        beat.bolt = { n: hurt(thing.id, extra), how: 'ok' };
      }
    }
    for (let i = 0; i < spec.hits; i++) {
      const how = through(a.n);
      if (how !== 'ok') share.missed++;
      beat.hits.push({ n: how === 'ok' ? hurt(thing.id, a.n) : 0, how });
    }
    const reach = through(spec.hits ? a.n : 0);
    if (thing.el === 'fire' && extra) {
      const how: How = reach !== 'ok' ? reach : foe.burning ? 'none' : 'ok';
      beat.fire = { n: how === 'ok' ? extra : 0, how };
      if (how === 'none') share.wasted++;
      else if (how !== 'ok') share.missed++;
      else for (let i = 0; i < 3; i++) (embers[t + 4 * (i + 1)] ??= []).push({ n: (Math.floor((extra * (i + 1)) / 3) - Math.floor((extra * i) / 3)) * (foe.icy ? 2 : 1), by: thing.id });
    }
    if (thing.el === 'water' && extra) {
      const how: How = reach !== 'ok' ? reach : foe.icy ? 'none' : 'ok';
      beat.water = { n: how === 'ok' ? extra : 0, how, hurt: 0 };
      if (how === 'none') share.wasted++;
      else if (how !== 'ok') share.missed++;
      else {
        if (a.ice) stop += extra;
        else slow += extra * 2;
        (a.ice ? stops : slows).push({ by: thing.id, left: a.ice ? extra : extra * 2 });
        share.delay += extra;
        if (foe.burning) beat.water.hurt = hurt(thing.id, extra * DOUSE);
      }
    }
    if (log) beats.push({ ...beat, hp, fog, shell });
  };

  while (hp > 0 && !home && t < NIGHT) {
    t++;
    const due = embers[t];
    if (due) {
      let n = 0;
      for (const e of due) n += hurt(e.by, e.n);
      if (log) beats.push({ type: 'burn', t, n, double: !!foe.icy, hp, fog, shell });
    }
    for (const a of crew) if (a.every && t % a.every === 0 && hp > 0) act(a);
    if (hp <= 0) break;
    let state: Step['state'] = '';
    if (stop > 0) {
      stop--;
      spend(stops, 1);
      state = 'stop';
    } else if (dist > 0) {
      if (slow > 0) {
        slow--;
        spend(slows, 0.5);
        dist--;
        state = 'slow';
      } else dist -= 2;
    } else {
      const kite = kites.find((k) => k.left > 0);
      if (!kite) home = true;
      else {
        if (kite.left === kite.a.n && log) beats.push({ type: 'hold', t, id: kite.a.thing.id, n: kite.a.n, hp, fog, shell });
        kite.left--;
        shares.get(kite.a.thing.id)!.delay++;
        shares.get(kite.a.thing.id)!.bought++;
        state = 'held';
        if ((kite.a.n - kite.left) % TOUCH === 0 && kite.a.thing.el) act(kite.a);
      }
    }
    if (log) steps[t] = { dist: Math.max(0, dist) / (foe.far * 2), state };
  }
  const won = hp <= 0;
  if (log) beats.push({ type: 'end', t, won, hp, fog, shell });
  return { won, time: t, hp, fog, shell, dawn: !won && !home, beats, steps, shares: [...shares.values()] };
}
