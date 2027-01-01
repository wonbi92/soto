import { barked, chance, CRIT, dice, fight, hands, layOut, NIGHTS, nothing, odds, scatter, Search, SLOTS, TOKENS, totals, type Cell, type El, type Foe, type Plan, type Run, type Stock, type Tool } from '../core';

/** Three people who play a year. None of them is a person: they are rules, written down here. */
export type Who = 'strong' | 'middling' | 'random';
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
const worth = (plan: Plan): number => {
  const t = totals(layOut(plan, NIGHTS[0]!.foe));
  return t.one + t.many + t.time / 2;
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
}
/** What may be changed, to ask what would be different. */
export interface Rules {
  /** Seed of the critical hits. */
  luck?: number;
  tries?: number;
  /** One extra gift after this many lost fights in a night. */
  relief?: number;
  /** One gift not taken may wait until the next night. */
  hold?: boolean;
  /** No redraw. */
  still?: boolean;
  /** Use this player's gifts but lay tables like that one. */
  lays?: Who;
  /** How far the strong player's strength is measured. */
  most?: number;
  /** Other chances for critical hits: the base, and what lightning adds by size. */
  crit?: [number, number, number, number];
}

export function play(who: Who, seed: number, rules: Rules = {}): Night_[] {
  const { luck = seed * 31 + 7, relief = 0, hold = false, still = false, lays = who } = rules;
  if (rules.crit) Object.assign(CRIT, { base: rules.crit[0], bolt: rules.crit.slice(1) });
  const most = rules.tries ?? TRIES;
  const roll = dice(seed * 101 + 13);
  const out: Night_[] = [];
  let stock = nothing();
  const gone: number[] = [];
  let kept: number | undefined;
  let fightSeed = luck;
  const last = NIGHTS.length - 1;
  for (let night = 0; night <= last; night++) {
    const { foe } = NIGHTS[night]!;
    stock = add(stock, night);
    const before = stock;
    const all = hands(seed, night, kept === undefined ? gone : [...gone, kept]);
    const late = who === 'middling' ? 8 : 3;
    /** What a hand is worth to this player, piece by piece. */
    const judge = (token: number): { token: number; value: number; safe: boolean; plan?: Plan; more: number } => {
      const next = add(stock, night, token);
      if (who === 'random') return { token, value: roll(1000), safe: true, more: 0 };
      if (who === 'middling') return { token, value: worth(favourite(next)) - worth(favourite(stock)), safe: true, more: 0 };
      const now = strongest(next, foe, seed + night, 700, rules.most ?? 1.5);
      // Tonight first; once that is safe, what the table would be worth on the last night.
      const later = night === last ? 0 : strongest(next, NIGHTS[Math.min(last, night + 2)]!.foe, seed + night, 500, 3).more;
      return { token, value: Math.min(now.more, 1.3) * 10 + later, safe: now.more >= 1.15, plan: now.plan, more: now.more };
    };
    const extra = kept === undefined ? [] : [kept];
    let offered = [...all[0]!, ...extra];
    let judged = offered.map(judge);
    let shook = false;
    const top = (): (typeof judged)[number] => judged.reduce((a, b) => (b.value > a.value ? b : a));
    // The strong one shakes the pouch again if nothing in the hand makes tonight safe; the middling one if the best of it adds less than a tenth; the random one now and then.
    if (!still && all[1] && (who === 'strong' ? !top().safe : who === 'middling' ? top().value < 0.12 * worth(favourite(stock)) : roll(3) === 0)) {
      shook = true;
      offered = [...all[1], ...extra];
      judged = offered.map(judge);
    }
    const best = top();
    const { token } = best;
    gone.push(token);
    kept = undefined;
    if (hold) {
      const rest = judged.filter((j) => j !== best).sort((a, b) => b.value - a.value)[0];
      kept = rest?.token;
    }
    stock = add(stock, night, token);
    let won = 0;
    let plan: Plan = [];
    let first = 0;
    let firstPlan: Plan = [];
    for (let k = 1; k <= most; k++) {
      if (lays === 'strong') {
        if (k === 1 || relief) plan = [best.plan, strongest(stock, foe, seed + night + k, 1200, 1.6).plan].flatMap((x) => (x ? [{ x, o: odds(layOut(x, foe), late) }] : [])).reduce((a, b) => (b.o > a.o ? b : a)).x;
      } else if (lays === 'middling') plan = [favourite(stock), ...Array.from({ length: k === 1 ? 5 : 11 }, () => shuffled(favourite(stock), roll))].slice(k === 1 ? 0 : 1).reduce((a, b) => (worth(b) > worth(a) ? b : a));
      else plan = scatter(stock, roll);
      const run = layOut(plan, foe);
      if (k === 1) {
        first = who === 'random' ? chance(run, 10) : odds(run, late);
        firstPlan = plan;
      }
      fightSeed = (fightSeed * 48271 + 11) % 2147483647;
      if (who === 'random' ? fight(run, { luck: fightSeed }).won : barked(run, fightSeed, late)) {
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
    out.push({ won, odds: first, more: best.more, plan: firstPlan, stock, shook, token, hand: all[0]!, offered, before });
    if (!won) break;
  }
  return out;
}
export const finished = (y: Night_[]): boolean => y.length === NIGHTS.length && y.at(-1)!.won > 0;

/** For the lucky saves: how strong the best table of a stock is on a night, at most `most`, looked for hard; with one piece more out of the pouch if asked. */
export const peak = (stock: Stock, night: number, seed: number, most = 1.5, token?: number): number => strongest(token === undefined ? stock : add(stock, night, token), NIGHTS[night]!.foe, seed, 2000, most).more;

/**
 * Whether any way through a year was found, looking much wider than the strong player: every night all six pieces of both hands are tried from the eight best states so far.
 * Returns the night at which nothing was left (from 1), or 0 if the year can be finished. A table counts if it wins at least 7 of 10 fights. `relief`: a night that fails may take one extra gift.
 */
export function wide(seed: number, relief = false): number {
  let states: { stock: Stock; gone: number[] }[] = [{ stock: nothing(), gone: [] }];
  for (let night = 0; night < NIGHTS.length; night++) {
    const { foe } = NIGHTS[night]!;
    const next: { stock: Stock; gone: number[]; value: number; ok: boolean }[] = [];
    const known = new Set<string>();
    const tryOut = (stock: Stock, gone: number[]): void => {
      const key = JSON.stringify(stock);
      if (known.has(key)) return;
      known.add(key);
      const now = strongest(stock, foe, seed, 2500, 1.4);
      const later = night + 1 < NIGHTS.length ? strongest(stock, NIGHTS[NIGHTS.length - 1]!.foe, seed, 300, 3).more : 0;
      next.push({ stock, gone, value: now.more + later, ok: now.more >= 0.95 && odds(now.run) >= 0.7 });
    };
    for (const s of states) for (const token of hands(seed, night, s.gone).slice(0, 2).flat()) tryOut(add(add(s.stock, night), night, token), [...s.gone, token]);
    for (let k = 0; relief && k < 1 && !next.some((s) => s.ok); k++)
      for (const s of [...next]) for (const token of hands(seed, night, s.gone)[0] ?? []) tryOut(add(s.stock, night, token), [...s.gone, token]);
    states = next.filter((s) => s.ok).sort((a, b) => b.value - a.value).slice(0, 8);
    if (!states.length) return night + 1;
  }
  return 0;
}
