import { allPieces, bossOf, CALL, chance, CRIT, dice, fight, foeOn, hands, LAST_NIGHT, layOut, NIGHTS, nothing, odds, outBy, scatter, Search, SLOTS, tokensOf, totals, YEARS, type Cell, type El, type Foe, type Kind, type Plan, type Run, type Stock, type Tool, type Year, type YearId } from '../core';

/** Other numbers to try out, over those of core/year.ts and core/specs.ts: TUNE='{"ox":{"chief":{"core":900}}}'. */
const patch = (to: Record<string, unknown>, from: Record<string, unknown>): void => {
  for (const [k, v] of Object.entries(from)) if (v && typeof v === 'object' && to[k] && typeof to[k] === 'object') patch(to[k] as Record<string, unknown>, v as Record<string, unknown>); else to[k] = v;
};
if (process.env.TUNE) {
  const { crit, ...rest } = JSON.parse(process.env.TUNE) as Record<string, Record<string, unknown>>;
  patch(YEARS, rest);
  if (crit) patch(CRIT, crit);
}

/**
 * People who play a year. None of them is a person: they are rules, written down here. The careful one stands between the middling and the strong: it takes gifts like the middling one,
 * begins with its favourite table, and then tries out only so many changes of it in its head; pieces it calls by how its table does in the same way.
 */
export type Who = 'strong' | 'careful' | 'middling' | 'random' | 'habit';
/**
 * What the middling player goes by in a year: which tools come first, which elements go into them first, and how much the three totals over the table count.
 * `seconds`: a piece is called as long as "one" covers it in so many seconds, after `own` of the health of the night's own big ones. The habit player goes by those of the year before.
 */
export interface Taste { might: Tool[]; els: El[]; one: number; many: number; time: number; seconds: number; own: number }
export const TASTE: Record<YearId, Taste> = {
  rat: { might: ['salt', 'kite', 'arrow', 'fan', 'sieve', 'bean', 'bell'], els: ['bolt', 'wind', 'fire', 'water'], one: 0.3, many: 0.8, time: 0.5, seconds: 5.5, own: 0.3 },
  ox: { might: ['arrow', 'salt', 'fan', 'kite', 'sieve', 'bean', 'bell'], els: ['bolt', 'water', 'wind', 'fire'], one: 4, many: 0.2, time: 0.3, seconds: 8, own: 0.4 },
  tiger: { might: ['arrow', 'kite', 'fan', 'salt', 'bean', 'sieve', 'bell'], els: ['fire', 'wind', 'bolt', 'water'], one: 0.5, many: 1, time: 1, seconds: 8, own: 0.3 },
};
if (process.env.TASTE) patch(TASTE, JSON.parse(process.env.TASTE) as Record<string, unknown>);
const BEFORE: Record<YearId, YearId> = { rat: 'rat', ox: 'rat', tiger: 'ox' };
export const THOUGHT = 60;
export const TRIES = 3;

export const add = (stock: Stock, night: number, token?: Kind): Stock => {
  const out = { ...stock };
  const { gift, size } = NIGHTS[night]!;
  if (token === undefined) for (const g of gift) out[g]++;
  else out[token] += 2 ** (size - 1);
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

/**
 * The favourite layout of the middling player: everything of a kind is merged as far as it goes; the biggest bell stands in the middle, the other tools around it, sides before corners,
 * in the order of its taste; the elements go, in the order of its taste and the big ones first, into the tools in the order in which they stand; what is left lies bare on the free dishes.
 * No look at who comes, at what puts out what, or at the recipes. Five other arrangements of the same things are tried out and the one with the highest figures over the table is fought; after a loss, the best of eleven new ones.
 */
export function favourite(stock: Stock, { might: MIGHT, els: order }: Taste): Plan {
  const pieces = (n: number): number[] => {
    const out: number[] = [];
    for (const size of [3, 2, 1]) while (n >= 2 ** (size - 1)) {
      out.push(size);
      n -= 2 ** (size - 1);
    }
    return out;
  };
  const tools: Cell[] = MIGHT.flatMap((tool) => pieces(stock[tool]).map((lv) => ({ tool, lv, elv: 1 })));
  const els: Cell[] = order.flatMap((el) => pieces(stock[el]).map((elv) => ({ el, lv: 1, elv })));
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
const worth = (plan: Plan, taste: Taste, foe: Foe): number => {
  const t = totals(layOut(plan, foe));
  return t.one * taste.one + t.many * taste.many + t.time * taste.time;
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
  /** Those of them that had come out. */
  can: number[];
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
  /** Something is lent for the night after this many lost fights in it. */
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
  /** Two fights are lost on purpose for the loan, before anything else: on the first two nights, or on every night. Such a night goes without a call, as the rules are. */
  grind?: 'early' | 'all';
  /** Which year; the first if nothing is said. */
  year?: YearId;
  lap?: 0 | 1;
  /** Tools that have been opened. */
  tools?: Tool[];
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
export function reach(year: Year, stock: Stock, night: number, rest: readonly number[], can: readonly number[], seed: number, start?: Plan, tries = 300): (Call & { close: number })[] {
  const out: (Call & { close: number })[] = [];
  let from: (Call & { score: number })[] = [{ set: [], plan: start ?? [], odds: 1, score: 1 }];
  for (let k = 1; k <= Math.min(CALL, can.length); k++) {
    const sets = new Map<string, { set: number[]; plan: Plan }>();
    for (const f of from) for (const p of can) if (!f.set.includes(p)) {
      const set = [...f.set, p].sort((a, b) => a - b);
      if (!sets.has(set.join())) sets.set(set.join(), { set, plan: f.plan });
    }
    const all = [...sets.values()].map(({ set, plan }) => tableFor(stock, foeOn(year, night, rest, set), seed + k, tries, set, plan)).sort((a, b) => b.odds - a.odds || b.score - a.score);
    // The best one is looked at once more, harder.
    const top = all[0]!;
    const more = tableFor(stock, foeOn(year, night, rest, top.set), seed + 50 + k, tries * 3, top.set, top.plan);
    const best = more.odds > top.odds ? more : top;
    out.push({ set: best.set, plan: best.plan, odds: best.odds, close: all.filter((c) => c.odds >= 0.3 && c.odds <= 0.8).length });
    if (best.odds < 0.1) break;
    from = [best, ...all.slice(1, 3)];
  }
  return out;
}
/**
 * The middling player's rule, from the figures over the table alone: what "one" can do in a few seconds, less a part of the health of tonight's thick ones and chief, is there for pieces.
 * The smallest ones are called first, as many as fit; the first one always, if it is half covered.
 */
export function byHeader(year: Year, taste: Taste, plan: Plan, night: number, rest: readonly number[]): number[] {
  const own = foeOn(year, night, rest);
  const t = totals(layOut(plan, own));
  const size = (p: number): number => foeOn(year, night, rest, [p]).packs.slice(own.packs.length).reduce((n, x) => n + x.hp * x.n * (x.who === 'small' ? 0.6 : x.hide ? 1.4 : 1), 0);
  let room = t.one * taste.seconds - own.packs.reduce((n, p) => n + (p.who === 'small' ? 0 : p.hp * p.n * (p.hide ? 1.4 : 1)), 0) * taste.own;
  const out: number[] = [];
  for (const p of [...rest].sort((a, b) => size(a) - size(b))) {
    room -= size(p);
    if (room < (out.length ? 0 : -size(p) / 2) || out.length >= CALL) break;
    out.push(p);
  }
  return out;
}

export function play(who: Who, seed: number, rules: Rules = {}): Night_[] {
  const { luck = seed * 31 + 7, relief = 0, still = false, year: id = 'rat', lap = 0, tools = [] } = rules;
  const year: Year = { id, lap };
  const taste = TASTE[who === 'habit' ? BEFORE[id] : id];
  const bag = tokensOf(tools);
  if (who === 'habit') who = 'middling';
  const lays = rules.lays ?? who;
  if (rules.crit) Object.assign(CRIT, { base: rules.crit[0], bolt: rules.crit.slice(1) });
  const most = rules.tries ?? TRIES;
  const roll = dice(seed * 101 + 13);
  const out: Night_[] = [];
  let stock = nothing();
  const gone: number[] = [];
  let fightSeed = luck;
  let left = allPieces(year);
  const last = LAST_NIGHT;
  for (let night = 0; night <= last; night++) {
    const foe = foeOn(year, night, left);
    stock = add(stock, night);
    const before = stock;
    const all = hands(seed, night, gone, bag);
    const late = who === 'middling' ? 8 : who === 'careful' ? 5 : 3;
    /** What a hand is worth to this player, piece by piece. */
    const judge = (token: number): { token: number; value: number; safe: boolean; plan?: Plan; more: number } => {
      const next = add(stock, night, bag[token]);
      if (who === 'random') return { token, value: roll(1000), safe: true, more: 0 };
      if (who !== 'strong') return { token, value: worth(favourite(next, taste), taste, foe) - worth(favourite(stock, taste), taste, foe), safe: true, more: 0 };
      const now = strongest(next, foe, seed + night, 700, rules.most ?? 2.5);
      // Tonight first; once that is safe, what it has to spare for pieces, and what the table would be worth two nights on. The chief is thought of as it may be by then.
      const later = night === last ? 0 : strongest(next, night + 2 >= last ? bossOf(year, left.slice(0, 1)) : foeOn(year, night + 2, left), seed + night, 500, 3).more;
      return { token, value: Math.min(now.more, 1.3) * 10 + (night === last ? 0 : Math.min(now.more, 2.5)) + later, safe: now.more >= 1.15, plan: now.plan, more: now.more };
    };
    let offered = all[0]!;
    let judged = offered.map(judge);
    let shook = false;
    const top = (): (typeof judged)[number] => judged.reduce((a, b) => (b.value > a.value ? b : a));
    // The strong one shakes the pouch again if nothing in the hand makes tonight safe; the middling one if the best of it adds less than a tenth; the random one now and then.
    if (!still && all[1] && (who === 'strong' ? !top().safe : who !== 'random' ? top().value < 0.12 * worth(favourite(stock, taste), taste, foe) : roll(3) === 0)) {
      shook = true;
      offered = all[1];
      judged = offered.map(judge);
    }
    const best = top();
    const { token } = best;
    gone.push(token);
    stock = add(stock, night, bag[token]);
    /** What lasts beyond this night. */
    const own = stock;
    let won = 0;
    let plan: Plan = [];
    let first = 0;
    let firstPlan: Plan = [];
    const loses = rules.grind === 'all' || (rules.grind === 'early' && night < 2);
    /** Something lent for the rest of the night. */
    const borrow = (): void => {
      const more = hands(seed, night, gone, bag)[0];
      if (more?.length) stock = add(stock, night, bag[more.map(judge).reduce((a, b) => (b.value > a.value ? b : a)).token]);
    };
    if (loses) borrow();
    const can = left.filter((p) => outBy(year, night).includes(p));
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
    if (can.length && night < last && rules.calls !== 'none' && !loses) {
      const fit = (set: number[]): Call => {
        const plans = lays === 'strong' ? [strongest(stock, foeOn(year, night, left, set), seed + night, 1200, 1.3, best.plan).plan] : lays === 'middling' ? [favourite(stock, taste), ...Array.from({ length: 5 }, () => shuffled(favourite(stock, taste), roll))] : [scatter(stock, roll)];
        const eye = { ...taste, one: taste.one * 2 };
        const plan = plans.reduce((a, b) => (worth(b, eye, foe) > worth(a, eye, foe) ? b : a));
        return { set, plan, odds: 0 };
      };
      if (who === 'strong' || who === 'careful') {
        sets = who === 'strong' ? reach(year, stock, night, left, can, seed + night, best.plan) : reach(year, stock, night, left, can, seed + night, favourite(stock, taste), THOUGHT);
        // The most pieces to be expected: two that come off every second time are as good as one that always does.
        call = sets.reduce((a, b) => (b.odds * b.set.length > a.odds * a.set.length + 0.05 ? b : a), call);
        if (rules.calls === 'one') call = sets[0]!;
        if (rules.calls === 'most') call = sets[Math.min(CALL, can.length) - 1] ?? { set: [...new Set([...sets.at(-1)!.set, ...can])].slice(0, CALL), plan: sets.at(-1)!.plan, odds: 0 };
      } else if (who === 'middling') {
        const mine = fit([]);
        const set = rules.calls ? [...can].slice(0, rules.calls === 'one' ? 1 : CALL) : byHeader(year, taste, mine.plan, night, can);
        call = lays === 'middling' ? { ...mine, set } : fit(set);
      } else call = fit(shuffledList(can, roll).slice(0, rules.calls ? (rules.calls === 'one' ? 1 : CALL) : roll(CALL + 1)));
      if (call.set.length) {
        const run = layOut(call.plan, foeOn(year, night, left, call.set));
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
        const s = new Search(stock, foe, seed + night * 10 + k, favourite(stock, taste), 1.05);
        s.step(THOUGHT);
        plan = s.best;
      } else if (lays === 'middling') plan = [favourite(stock, taste), ...Array.from({ length: k === 1 ? 5 : 11 }, () => shuffled(favourite(stock, taste), roll))].slice(k === 1 ? 0 : 1).reduce((a, b) => (worth(b, taste, foe) > worth(a, taste, foe) ? b : a));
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
      if (k === relief && !loses) borrow();
    }
    out.push({ won, odds: first, more: best.more, plan: firstPlan, stock: own, shook, token, hand: all[0]!, offered, before, left: rest, can, called: call.set, callOdds: call.odds, took, sets, close: sets.reduce((n, c) => n + (c.close ?? 0), 0), time });
    if (!won) break;
    stock = own;
  }
  return out;
}
export const finished = (y: Night_[]): boolean => y.length === NIGHTS.length && y.at(-1)!.won > 0;

/** How strong the best table of a stock is on a night, at most `most`, looked for hard; with one piece more out of the pouch if asked. `left`: the pieces on the chief, `over`: those called over. */
export const peak = (year: Year, stock: Stock, night: number, seed: number, most = 1.5, left: number[] = [], over: number[] = [], token?: Kind): number => strongest(token === undefined ? stock : add(stock, night, token), foeOn(year, night, left, over), seed, 2000, most).more;
