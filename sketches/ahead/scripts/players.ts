import { bossOf, CALL, chance, CRIT, dice, fight, foeOn, hands, layOut, NIGHTS, nothing, odds, scatter, Search, PIECES, SLOTS, TOKENS, totals, WEIGHTS, type Cell, type El, type Foe, type Plan, type Run, type Stock, type Taste, type Tool } from '../core';

/**
 * People who play a year. None of them is a person: they are rules, written down here. The careful one stands between the middling and the strong: it takes gifts like the middling one,
 * begins with its favourite table, and then tries out only so many changes of it in its head; pieces it calls by how its table does in the same way.
 */
export type Who = 'strong' | 'careful' | 'middling' | 'random';
export const THOUGHT = 60;
export const TRIES = 3;

export const add = (stock: Stock, night: number, token?: number): Stock => {
  const out = { ...stock };
  const { gift, size } = NIGHTS[night]!;
  if (token === undefined) for (const g of gift) out[g]++;
  else out[TOKENS[token]!] += 2 ** (size - 1);
  return out;
};

/**
 * The strongest table found for a night, and by how much the crowd could be healthier and still be beaten with even luck (0 if no table was found that beats half of it).
 * `most`: no more is asked than this.
 */
export function strongest(stock: Stock, foe: Foe, seed: number, tries = 1200, most = 9, start?: Plan): { run: Run; plan: Plan; more: number } {
  let top: Plan | undefined = start;
  let more = 0;
  for (const [k, from, by] of [[0, 0.5, 1.25], [1, 0.5, 1.07]] as const) {
    const s = new Search(stock, foe, seed + k, top, Math.min(most, more ? more * 1.05 : from));
    while (more < most && s.step(tries)) {
      more = s.more;
      top = s.best;
      s.raise(Math.min(by, Math.max(1.0001, most / more)));
    }
    top ??= s.best;
  }
  return { run: layOut(top!, foe), plan: top!, more };
}

const MIGHT: Tool[] = ['arrow', 'salt', 'fan', 'kite', 'bell'];
/**
 * The favourite layout of the middling player: everything of a kind is merged as far as it goes; the biggest bell stands in the middle, the other tools around it, sides before corners,
 * hitting tools first; fire, lightning, wind and water go, in this order and the big ones first, into the tools in the order in which they stand; what is left lies bare on the free dishes.
 * No look at who comes, at what puts out what, or at the recipes. Five other arrangements of the same things are tried out and the one with the highest figures over the table is fought; after a loss, the best of eleven new ones.
 */
export function favourite(stock: Stock): Plan {
  const pieces = (n: number): number[] => {
    const out: number[] = [];
    for (const size of [3, 2, 1]) while (n >= 2 ** (size - 1)) {
      out.push(size);
      n -= 2 ** (size - 1);
    }
    return out;
  };
  const tools: Cell[] = MIGHT.flatMap((tool) => pieces(stock[tool]).map((lv) => ({ tool, lv, elv: 1 })));
  const els: Cell[] = (['fire', 'bolt', 'wind', 'water'] as El[]).flatMap((el) => pieces(stock[el]).map((elv) => ({ el, lv: 1, elv })));
  const plan: Plan = Array.from({ length: SLOTS }, () => null);
  const bell = tools.findIndex((t) => t.tool === 'bell');
  if (bell >= 0) plan[4] = tools.splice(bell, 1)[0]!;
  tools.sort((a, b) => b.lv - a.lv || MIGHT.indexOf(a.tool!) - MIGHT.indexOf(b.tool!));
  for (const slot of [1, 3, 5, 7, 0, 2, 6, 8, 4]) {
    if (plan[slot]) continue;
    const t = tools.shift();
    if (t) {
      const e = els.shift();
      plan[slot] = e ? { ...t, el: e.el!, elv: e.elv } : t;
    } else plan[slot] = els.shift() ?? null;
  }
  return plan;
}
/** `calls`: pieces are to be called; they are single and tough, so that "one" counts for more. */
const worth = (plan: Plan, calls = false): number => {
  const t = totals(layOut(plan, NIGHTS[0]!.foe));
  return t.one * (calls ? 3 : 1) + t.many + t.time / 2;
};
const shuffledList = <T>(l: readonly T[], roll: (n: number) => number): T[] => {
  const out = [...l];
  for (let i = out.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
const shuffled = (plan: Plan, roll: (n: number) => number): Plan => {
  const out = [...plan];
  for (let i = SLOTS - 1; i > 0; i--) {
    const j = roll(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
export interface Night_ {
  /** Won, and at which try. */
  won: number;
  /** How often the first table wins. */
  odds: number;
  /** Its strength, for the strong player. */
  more: number;
  plan: Plan;
  stock: Stock;
  shook: boolean;
  token: number;
  hand: number[];
  offered: number[];
  before: Stock;
  /** The pieces that were still on the chief, those called over, how often the table laid for them wins, and whether it did. */
  left: number[];
  called: number[];
  callOdds: number;
  took: boolean;
  /** The strong player's choices: the best set found of each size and how often it wins. */
  sets: Call[];
  /** How many of all the sets that were looked at win between 30% and 80%. */
  close: number;
  /** How long the fight that won the night went on, in tenths of a second. */
  time: number;
}
/** What may be changed, to ask what would be different. */
export interface Rules {
  /** Seed of the critical hits. */
  luck?: number;
  tries?: number;
  /** One extra gift after this many lost fights in a night. */
  relief?: number;
  /** No redraw. */
  still?: boolean;
  /** Use this player's gifts but lay tables like that one. */
  lays?: Who;
  /** How far the strong player's strength is measured. */
  most?: number;
  /** Other chances for critical hits: the base, and what lightning adds by size. */
  crit?: [number, number, number, number];
  /** How pieces are called, if not in this player's own way: none, one every night, as many as allowed every night. */
  calls?: 'none' | 'one' | 'most';
  /** Two fights are lost on purpose for the extra gift: every night before anything is called, for asking whether that has to be forbidden; or on the first two nights, which then go without a call, as the rules are. */
  grind?: 'open' | 'early';
  /** Which kind of year; the heavy one if nothing is said. */
  taste?: Taste;
  /** Other numbers for it. */
  grown?: number[];
  boss?: [number, number];
  /** Other constants for the middling player's rule. */
  header?: [number, number, number];
}
export interface Call {
  set: number[];
  plan: Plan;
  odds: number;
}

/** A table against a crowd that is a little healthier than the real one, and how often it wins against the real one. */
function tableFor(stock: Stock, foe: Foe, seed: number, tries: number, set: number[], start: Plan): Call & { score: number } {
  const s = new Search(stock, foe, seed, start.length ? start : undefined, 1.05);
  s.step(tries);
  return { set, plan: s.best, odds: odds(s.table, 3), score: s.won ? 1 : s.part };
}
/** The strong player weighs which pieces to call: for each number of them the set whose best table wins most often. Every single piece is tried, then more are added to the three best. */
export function reach(taste: Taste, stock: Stock, night: number, rest: readonly number[], seed: number, start?: Plan, tries = 300): (Call & { close: number })[] {
  const out: (Call & { close: number })[] = [];
  let from: (Call & { score: number })[] = [{ set: [], plan: start ?? [], odds: 1, score: 1 }];
  for (let k = 1; k <= Math.min(CALL, rest.length); k++) {
    const sets = new Map<string, { set: number[]; plan: Plan }>();
    for (const f of from) for (const p of rest) if (!f.set.includes(p)) {
      const set = [...f.set, p].sort((a, b) => a - b);
      if (!sets.has(set.join())) sets.set(set.join(), { set, plan: f.plan });
    }
    const all = [...sets.values()].map(({ set, plan }) => tableFor(stock, foeOn(taste, night, rest, set), seed + k, tries, set, plan)).sort((a, b) => b.odds - a.odds || b.score - a.score);
    // The best one is looked at once more, harder.
    const top = all[0]!;
    const more = tableFor(stock, foeOn(taste, night, rest, top.set), seed + 50 + k, tries * 3, top.set, top.plan);
    const best = more.odds > top.odds ? more : top;
    out.push({ set: best.set, plan: best.plan, odds: best.odds, close: all.filter((c) => c.odds >= 0.3 && c.odds <= 0.8).length });
    if (best.odds < 0.1) break;
    from = [best, ...all.slice(1, 3)];
  }
  return out;
}
/**
 * The middling player's rule, from the figures over the table alone: what "one" can do in a few seconds, less the health of tonight's thick ones and chief, is there for pieces.
 * The smallest ones are called first, as many as fit.
 */
export const HEADER: Record<Taste, { seconds: number; own: number; least: number }> = { mild: { seconds: 5, own: 0.3, least: 1 }, hot: { seconds: 3, own: 0.3, least: 1 } };
export function byHeader(taste: Taste, plan: Plan, night: number, rest: readonly number[]): number[] {
  const { seconds, own, least } = HEADER[taste];
  const t = totals(layOut(plan, NIGHTS[0]!.foe));
  const size = (p: number): number => foeOn(taste, night, rest, [p]).packs.reduce((n, x) => n + (x.who === 'piece' ? x.hp : 0), 0);
  let room = t.one * seconds - NIGHTS[night]!.foe.packs.reduce((n, p) => n + (p.who === 'small' ? 0 : p.hp * p.n), 0) * own;
  const out: number[] = [];
  for (const p of [...rest].sort((a, b) => size(a) - size(b))) {
    room -= size(p);
    if ((room < 0 && out.length >= least) || out.length >= CALL) break;
    out.push(p);
  }
  return out;
}

export function play(who: Who, seed: number, rules: Rules = {}): Night_[] {
  const { luck = seed * 31 + 7, relief = 0, still = false, lays = who, taste = 'hot' } = rules;
  if (rules.crit) Object.assign(CRIT, { base: rules.crit[0], bolt: rules.crit.slice(1) });
  if (rules.grown) Object.assign(WEIGHTS[taste], { grown: rules.grown });
  if (rules.boss) Object.assign(WEIGHTS[taste], { core: rules.boss[0], chunk: rules.boss[1] });
  if (rules.header) Object.assign(HEADER[taste], { seconds: rules.header[0], own: rules.header[1], least: rules.header[2] });
  const most = rules.tries ?? TRIES;
  const roll = dice(seed * 101 + 13);
  const out: Night_[] = [];
  let stock = nothing();
  const gone: number[] = [];
  let fightSeed = luck;
  let left = PIECES.map((_, i) => i);
  const last = NIGHTS.length - 1;
  for (let night = 0; night <= last; night++) {
    const foe = foeOn(taste, night, left);
    stock = add(stock, night);
    const before = stock;
    const all = hands(seed, night, gone);
    const late = who === 'middling' ? 8 : who === 'careful' ? 5 : 3;
    /** What a hand is worth to this player, piece by piece. */
    const judge = (token: number): { token: number; value: number; safe: boolean; plan?: Plan; more: number } => {
      const next = add(stock, night, token);
      if (who === 'random') return { token, value: roll(1000), safe: true, more: 0 };
      if (who !== 'strong') return { token, value: worth(favourite(next)) - worth(favourite(stock)), safe: true, more: 0 };
      const now = strongest(next, foe, seed + night, 700, rules.most ?? 2.5);
      // Tonight first; once that is safe, what it has to spare for pieces, and what the table would be worth two nights on. The chief is thought of as it may be by then.
      const later = night === last ? 0 : strongest(next, night + 2 >= last ? bossOf(taste, left.slice(0, 2)) : NIGHTS[night + 2]!.foe, seed + night, 500, 3).more;
      return { token, value: Math.min(now.more, 1.3) * 10 + (night === last ? 0 : Math.min(now.more, 2.5)) + later, safe: now.more >= 1.15, plan: now.plan, more: now.more };
    };
    let offered = all[0]!;
    let judged = offered.map(judge);
    let shook = false;
    const top = (): (typeof judged)[number] => judged.reduce((a, b) => (b.value > a.value ? b : a));
    // The strong one shakes the pouch again if nothing in the hand makes tonight safe; the middling one if the best of it adds less than a tenth; the random one now and then.
    if (!still && all[1] && (who === 'strong' ? !top().safe : who !== 'random' ? top().value < 0.12 * worth(favourite(stock)) : roll(3) === 0)) {
      shook = true;
      offered = all[1];
      judged = offered.map(judge);
    }
    const best = top();
    const { token } = best;
    gone.push(token);
    stock = add(stock, night, token);
    let won = 0;
    let plan: Plan = [];
    let first = 0;
    let firstPlan: Plan = [];
    const loses = rules.grind === 'open' ? night < last : rules.grind === 'early' && night < 2;
    if (loses) {
      const more = hands(seed, night, gone)[0]!.map(judge).reduce((a, b) => (b.value > a.value ? b : a)).token;
      gone.push(more);
      stock = add(stock, night, more);
    }
    const rest = left;
    let time = 0;
    let sets: (Call & { close?: number })[] = [];
    let call: Call = { set: [], plan: [], odds: 0 };
    let took = false;
    const meet = (run: Run): boolean => {
      fightSeed = (fightSeed * 48271 + 11) % 2147483647;
      const bare = fight(run, { luck: fightSeed });
      const r = bare.won || who === 'random' ? bare : fight(run, { luck: fightSeed, skillAt: Math.max(1, bare.time - late) });
      time = r.time;
      return r.won;
    };
    // First the call, if there is one. It is fought once; if it is lost, the night's own crowd is met as on any other night.
    if (night < last && left.length && rules.calls !== 'none' && !(loses && rules.grind === 'early')) {
      const fit = (set: number[]): Call => {
        const plans = lays === 'strong' ? [strongest(stock, foeOn(taste, night, left, set), seed + night, 1200, 1.3, best.plan).plan] : lays === 'middling' ? [favourite(stock), ...Array.from({ length: 5 }, () => shuffled(favourite(stock), roll))] : [scatter(stock, roll)];
        const plan = plans.reduce((a, b) => (worth(b, true) > worth(a, true) ? b : a));
        return { set, plan, odds: 0 };
      };
      if (who === 'strong' || who === 'careful') {
        sets = who === 'strong' ? reach(taste, stock, night, left, seed + night, best.plan) : reach(taste, stock, night, left, seed + night, favourite(stock), THOUGHT);
        // The most pieces to be expected: two that come off every second time are as good as one that always does.
        call = sets.reduce((a, b) => (b.odds * b.set.length > a.odds * a.set.length + 0.05 ? b : a), call);
        if (rules.calls === 'one') call = sets[0]!;
        if (rules.calls === 'most') call = sets[Math.min(CALL, left.length) - 1] ?? { set: [...new Set([...sets.at(-1)!.set, ...left])].slice(0, CALL), plan: sets.at(-1)!.plan, odds: 0 };
      } else if (who === 'middling') {
        const own = fit([]);
        const set = rules.calls ? [...left].slice(0, rules.calls === 'one' ? 1 : CALL) : byHeader(taste, own.plan, night, left);
        call = lays === 'middling' ? { ...own, set } : fit(set);
      } else call = fit(shuffledList(left, roll).slice(0, rules.calls ? (rules.calls === 'one' ? 1 : CALL) : roll(CALL + 1)));
      if (call.set.length) {
        const run = layOut(call.plan, foeOn(taste, night, left, call.set));
        if (who === 'middling' || who === 'random') call.odds = odds(run, late);
        took = meet(run);
        if (took) {
          const off = call.set;
          left = left.filter((p) => !off.includes(p));
          won = 1;
          first = call.odds;
          firstPlan = call.plan;
        }
      }
    }
    for (let k = 1; k <= most && !took; k++) {
      if (lays === 'strong') {
        if (k === 1 || relief) plan = [best.plan, strongest(stock, foe, seed + night + k, 1200, 1.6).plan].flatMap((x) => (x ? [{ x, o: odds(layOut(x, foe), late) }] : [])).reduce((a, b) => (b.o > a.o ? b : a)).x;
      } else if (lays === 'careful') {
        const s = new Search(stock, foe, seed + night * 10 + k, favourite(stock), 1.05);
        s.step(THOUGHT);
        plan = s.best;
      } else if (lays === 'middling') plan = [favourite(stock), ...Array.from({ length: k === 1 ? 5 : 11 }, () => shuffled(favourite(stock), roll))].slice(k === 1 ? 0 : 1).reduce((a, b) => (worth(b) > worth(a) ? b : a));
      else plan = scatter(stock, roll);
      const run = layOut(plan, foe);
      if (k === 1) {
        first = who === 'random' ? chance(run, 10) : odds(run, late);
        firstPlan = plan;
      }
      if (meet(run)) {
        won = k;
        break;
      }
      if (k === relief) {
        const more = hands(seed, night, gone)[0];
        if (more?.length) {
          const pick = more.map(judge).reduce((a, b) => (b.value > a.value ? b : a)).token;
          gone.push(pick);
          stock = add(stock, night, pick);
        }
      }
    }
    out.push({ won, odds: first, more: best.more, plan: firstPlan, stock, shook, token, hand: all[0]!, offered, before, left: rest, called: call.set, callOdds: call.odds, took, sets, close: sets.reduce((n, c) => n + (c.close ?? 0), 0), time });
    if (!won) break;
  }
  return out;
}
export const finished = (y: Night_[]): boolean => y.length === NIGHTS.length && y.at(-1)!.won > 0;

/** How strong the best table of a stock is on a night, at most `most`, looked for hard; with one piece more out of the pouch if asked. `left`: the pieces on the chief, `over`: those called over. */
export const peak = (taste: Taste, stock: Stock, night: number, seed: number, most = 1.5, left: number[] = [], over: number[] = [], token?: number): number => strongest(token === undefined ? stock : add(stock, night, token), foeOn(taste, night, left, over), seed, 2000, most).more;
