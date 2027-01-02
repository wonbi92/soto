import { active, links } from './board';
import { EL_KINDS, EVO_LIST, EVOS, TOOL_KINDS } from './specs';
import { EL, EVO, wordOf } from './names';
import type { El, Evo, Reaction, Result, Run, Tool } from './types';
import { LAST_NIGHT, NIGHTS, OPENS, piecesOf, YEAR_IDS, YEARS, type Year, type YearId } from './year';

/** The sorts of entries in the 도감, in the order of its pages. */
export type Sort = 'tool' | 'element' | 'reaction' | 'evolution' | 'piece' | 'year' | 'way';
export interface Entry {
  id: string;
  sort: Sort;
  name: string;
  /** What is said as long as it has not been found: a part of how to get there, never all of it. */
  hint: string;
}
/** Something that has happened, as much of it as the book has to know. */
export type Event_ =
  /** A fight is over. `night` from 0; `called`: the pieces that had come over for it. */
  | { type: 'fight'; year: Year; night: number; run: Run; result: Result; called: readonly number[] }
  /** A year has been finished; `taken`: the pieces that were off its chief by then. */
  | { type: 'year'; year: Year; taken: readonly number[] };
type Fight = Extract<Event_, { type: 'fight' }>;

const REACTIONS: Record<Reaction, { name: string; of: [El, El] }> = { blaze: { name: '활활', of: ['fire', 'wind'] }, spark: { name: '찌릿', of: ['bolt', 'water'] }, ice: { name: '꽁꽁', of: ['water', 'wind'] }, out: { name: '피식', of: ['fire', 'water'] } };
const toolsOf = ({ run }: Fight): Tool[] => run.things.flatMap((t) => (t.tool && run.at[t.id] !== undefined ? [t.tool] : []));
const elsOf = ({ run }: Fight): El[] => run.things.flatMap((t) => (t.el && run.at[t.id] !== undefined ? [t.el] : []));
const evosOf = ({ run }: Fight): Evo[] => active(run).flatMap((a) => a.evo ?? []);

/** Ways of winning a night that ask for another table than the usual one. Each counts only for a fight that was won. */
const WAYS_: readonly { id: string; name: string; hint: string; is: (f: Fight) => boolean }[] = [
  { id: 'no-salt', name: '싱거운 밤', hint: '단오부터 어느 밤이든, 상에 ?이 없어도', is: (f) => f.night >= 2 && !toolsOf(f).includes('salt') },
  { id: 'no-wall', name: '막지 않는 집', hint: '단오부터 어느 밤이든, 부채도 ?도 없이', is: (f) => f.night >= 2 && !toolsOf(f).some((t) => t === 'fan' || t === 'kite' || t === 'sieve') },
  { id: 'held-ox', name: '연 앞에 선 덩치', hint: '소의 해, 큰 놈을 지붕에서 ?으로 붙잡으면', is: (f) => f.year.id === 'ox' && f.result.caught.some((w) => w !== 'small') },
  { id: 'three', name: '한꺼번에 셋', hint: '한 밤에 조각을 ?개', is: (f) => f.called.length >= 3 },
  { id: 'quiet-dog', name: '삽살개도 쉬는 밤', hint: '섣달그믐에 ? 없이', is: (f) => f.night === LAST_NIGHT && !f.result.skill },
  { id: 'two-evos', name: '큰일 둘', hint: '달라진 도구를 한 상에 ?', is: (f) => new Set(evosOf(f)).size >= 2 },
  { id: 'small-table', name: '단출한 상', hint: '추석부터, 아홉 칸 중 ?칸만 차리고', is: (f) => f.night >= 4 && Object.keys(f.run.at).length <= 6 },
];
/** Taking every piece off a year's chief is a way too. */
const bare = (id: YearId): string => `bare ${id}`;
export const pieceId = (id: YearId, piece: number): string => `piece ${id} ${piece}`;

/** Everything there is to find, in the order of the book. */
export const ENTRIES: readonly Entry[] = [
  ...TOOL_KINDS.map((t): Entry => {
    const from = YEAR_IDS.find((y) => OPENS[y] === t);
    return { id: `tool ${t}`, sort: 'tool', name: wordOf(t), hint: from ? `${YEARS[from].name}를 넘기면 주머니에` : '주머니에서 꺼내 상에' };
  }),
  ...EL_KINDS.map((e): Entry => ({ id: `element ${e}`, sort: 'element', name: EL[e], hint: '주머니에서 꺼내 상에' })),
  ...(Object.keys(REACTIONS) as Reaction[]).map((r): Entry => ({ id: `reaction ${r}`, sort: 'reaction', name: REACTIONS[r].name, hint: `${EL[REACTIONS[r].of[0]]} 옆에 ?` })),
  ...EVO_LIST.map((e): Entry => ({ id: `evolution ${e}`, sort: 'evolution', name: EVO[e], hint: `큰 ${wordOf(EVOS[e].tool)} + ?, 옆에 ${wordOf(EVOS[e].beside)}` })),
  ...YEAR_IDS.flatMap((y) => YEARS[y].chief.pieces.map((p, i): Entry => ({ id: pieceId(y, i), sort: 'piece', name: `${YEARS[y].chief.name}의 ${p.name}`, hint: `${NIGHTS[p.out]!.name}부터, ? 조각` }))),
  ...YEAR_IDS.map((y): Entry => ({ id: `year ${y}`, sort: 'year', name: YEARS[y].name, hint: `${YEARS[y].name}, ?를 쫓아내면` })),
  ...WAYS_.map(({ id, name, hint }): Entry => ({ id: `way ${id}`, sort: 'way', name, hint })),
  ...YEAR_IDS.map((y): Entry => ({ id: bare(y), sort: 'way', name: `빈손으로 온 ${YEARS[y].chief.name}`, hint: `${YEARS[y].name}, 섣달그믐 전에 조각을 ?` })),
];
const ORDER = new Map(ENTRIES.map((e, i) => [e.id, i]));

/** The entries that this brings and that were not known before, in the order of the book. */
export function discover(known: readonly string[], e: Event_): string[] {
  const out = new Set<string>();
  if (e.type === 'year') {
    out.add(`year ${e.year.id}`);
    if (new Set(e.taken).size >= piecesOf(e.year).length) out.add(bare(e.year.id));
  } else {
    // What lay on the table is known from any fight; the rest has to be won.
    for (const t of toolsOf(e)) out.add(`tool ${t}`);
    for (const x of elsOf(e)) out.add(`element ${x}`);
    for (const l of links(e.run)) out.add(`reaction ${l.what}`);
    for (const x of evosOf(e)) out.add(`evolution ${x}`);
    if (e.result.won) {
      for (const p of e.called) out.add(pieceId(e.year.id, p));
      for (const w of WAYS_) if (w.is(e)) out.add(`way ${w.id}`);
    }
  }
  return [...out].filter((id) => ORDER.has(id) && !known.includes(id)).sort((a, b) => ORDER.get(a)! - ORDER.get(b)!);
}
