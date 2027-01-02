import type { Foe, Kind, Nature, Night, Pack, Tool, Who } from './types';

/** The animals of the years that can be played, in their order. The animal is only the name of the year. */
export type YearId = 'rat' | 'ox' | 'tiger';
export const YEAR_IDS: readonly YearId[] = ['rat', 'ox', 'tiger'];
/** A year as it is played: which animal, and on which lap. The second lap is the same with heavier numbers. */
export interface Year {
  id: YearId;
  lap: 0 | 1;
}
/** What a piece looks like and is about. */
export type Trait = 'swarm' | 'tail' | 'ice' | 'fire' | 'fog' | 'shell' | 'rock' | 'wind' | 'thick' | 'lump';
/** One piece of the year's chief: an 액 of its own when it is called over, and a part of the chief as long as it is left. */
export interface Piece {
  name: string;
  trait: Trait;
  /** The first night on which it can be called. */
  out: number;
  /** What it is made of, as an 액 of its own. */
  own: Nature;
  /** Its health beside that of the others. */
  tough: number;
  /** Tenths of a second it needs to the door. */
  far: number;
  /** Who comes along with it, by night. */
  brings?: { who: Who; n: readonly number[]; hp: readonly number[] };
  /** What the chief has of it as long as it is left. Layers add up; `far` is its way to the door, `small` so many more small ones, `smallFar` their way, `smallFog` their fog, `tail` small ones that come late, `thick` thick ones, `more` health of its own. */
  gives: Nature & { far?: number; small?: number; smallFar?: number; smallFog?: number; tail?: number; thick?: number; more?: number };
}
export interface Chief {
  name: string;
  pieces: readonly Piece[];
  /** Health of a piece by the night on which it is called: what waits grows. */
  grown: readonly number[];
  /** The chief's health by how many pieces are left on it, from none on. It rises faster and faster: those that are left hold on to each other. */
  heavy: readonly number[];
  far: number;
  own: Nature;
  /** Those who come with it: small ones, and how healthy a thick one would be. */
  small: { n: number; hp: number; far: number; gap: number };
  thick: number;
}
export interface YearSpec {
  /** "쥐의 해". */
  name: string;
  /** The one rule of the year, in a line. */
  rule: string;
  /** Wind beside fire or water counts for so many steps more. */
  gust: number;
  /** The crowds of the first five nights. */
  crowds: readonly Foe[];
  chief: Chief;
}

const pack = (who: Who, n: number, hp: number, far: number, from: number, gap: number, more: Partial<Pack> = {}): Pack => ({ who, n, hp, far, from, gap, ...more });
const foe = (name: string, ...packs: Pack[]): Foe => ({ name, packs });
/** So many gusts of small ones, each all at once. */
const gusts = (k: number, n: number, hp: number, far: number, from: number, gap: number, more: Partial<Pack> = {}): Pack[] => Array.from({ length: k }, (_, i) => pack('small', n, hp, far, from + i * gap, 0.5, more));

/** The calendar: the same six nights every year, with what each day brings by itself and the size of what comes out of the pouch. */
export const NIGHTS: readonly Night[] = [
  { name: '설', size: 1, gift: ['arrow', 'salt'] },
  { name: '대보름', size: 1, gift: ['fire', 'kite'] },
  { name: '단오', size: 1, gift: ['fan'] },
  { name: '칠석', size: 2, gift: ['water'] },
  { name: '추석', size: 2, gift: ['bell'] },
  { name: '섣달그믐', size: 2, gift: ['wind'] },
];
export const LAST_NIGHT = NIGHTS.length - 1;

const H = { hide: true } as const;
/** In the year of the many every piece has some small ones with it. */
const FEW = { who: 'small', n: [3, 4, 5, 6, 7], hp: [3, 5, 7, 8, 10] } as const;
export const YEARS: Record<YearId, YearSpec> = {
  rat: {
    name: '쥐의 해',
    rule: '떼가 많아요',
    gust: 0,
    crowds: [
      foe('조무래기 떼', pack('small', 18, 3, 50, 0, 2.2)),
      foe('얼음 조무래기 떼', pack('small', 30, 5, 50, 0, 1.4, { icy: true })),
      foe('불 떼', pack('small', 28, 6, 50, 0, 1.3), pack('thick', 2, 32, 55, 8, 8, { burning: true })),
      foe('안개 떼', pack('small', 34, 7, 50, 0, 1, { fog: 1 }), pack('thick', 2, 55, 58, 8, 8, { fog: 2 })),
      foe('껍질 떼', pack('small', 28, 8, 46, 0, 1, { shell: 1 }), pack('thick', 2, 70, 55, 6, 8, { shell: 2 })),
    ],
    chief: {
      name: '우글이',
      pieces: [
        { name: '떼', trait: 'swarm', out: 1, own: H, tough: 0.6, far: 56, brings: { who: 'small', n: [4, 6, 8, 10, 12], hp: [3, 5, 8, 9, 13] }, gives: { small: 14 } },
        { name: '바람', trait: 'wind', out: 0, own: H, tough: 1.3, far: 46, brings: FEW, gives: { far: 56 } },
        { name: '얼음', trait: 'ice', out: 0, own: { ...H, icy: true }, tough: 0.9, far: 56, brings: FEW, gives: { icy: true } },
        { name: '안개', trait: 'fog', out: 2, own: { ...H, fog: 2 }, tough: 1.6, far: 56, brings: FEW, gives: { fog: 2 } },
        { name: '불', trait: 'fire', out: 1, own: { ...H, burning: true }, tough: 0.8, far: 56, brings: FEW, gives: { burning: true } },
        { name: '꼬리', trait: 'tail', out: 3, own: H, tough: 0.9, far: 56, brings: { who: 'small', n: [4, 6, 8, 10, 12], hp: [3, 5, 8, 9, 13] }, gives: { tail: 16 } },
        { name: '껍질', trait: 'shell', out: 4, own: { ...H, shell: 3 }, tough: 1.3, far: 56, brings: FEW, gives: { shell: 3 } },
      ],
      grown: [24, 43, 125, 300, 430], heavy: [330, 375, 420, 470, 530, 720, 1550, 3500], far: 68, own: H, small: { n: 32, hp: 13, far: 50, gap: 1.2 }, thick: 120,
    },
  },
  ox: {
    name: '소의 해',
    rule: '느리고 단단해요',
    gust: 0,
    crowds: [
      foe('단단한 덩치', pack('thick', 2, 20, 66, 0, 16, H)),
      foe('얼음 덩치', pack('thick', 3, 40, 66, 0, 12, { ...H, icy: true })),
      foe('불 덩치', pack('thick', 5, 53, 66, 0, 8, { ...H, burning: true })),
      foe('단단한 우두머리', pack('small', 6, 9, 60, 0, 6), pack('chief', 1, 360, 62, 2, 0, H)),
      foe('껍질 덩치', pack('thick', 6, 98, 66, 0, 7, { ...H, shell: 2 })),
    ],
    chief: {
      name: '꿈쩍이',
      pieces: [
        { name: '얼음', trait: 'ice', out: 0, own: { ...H, icy: true }, tough: 0.7, far: 68, gives: { icy: true } },
        { name: '바위', trait: 'rock', out: 0, own: { ...H, heavy: true }, tough: 1.4, far: 70, gives: { heavy: true } },
        { name: '껍질', trait: 'shell', out: 1, own: { ...H, shell: 3 }, tough: 0.8, far: 68, gives: { shell: 4 } },
        { name: '불', trait: 'fire', out: 1, own: { ...H, burning: true }, tough: 1.4, far: 68, gives: { burning: true } },
        { name: '덩치', trait: 'thick', out: 2, own: H, tough: 0.6, far: 68, brings: { who: 'thick', n: [1, 1, 1, 1, 1], hp: [12, 20, 35, 60, 80] }, gives: { thick: 2 } },
        { name: '혹', trait: 'lump', out: 3, own: H, tough: 1.6, far: 72, gives: { more: 250 } },
        { name: '안개', trait: 'fog', out: 4, own: { ...H, fog: 2 }, tough: 0.9, far: 68, gives: { fog: 3 } },
      ],
      grown: [32, 64, 135, 260, 430], heavy: [700, 900, 1250, 1750, 2400, 3150, 3950, 4800], far: 78, own: H, small: { n: 12, hp: 15, far: 60, gap: 6 }, thick: 130,
    },
  },
  tiger: {
    name: '호랑이의 해',
    rule: '바람이 세요',
    gust: 1,
    crowds: [
      foe('바람 탄 떼', ...gusts(2, 7, 3, 40, 0, 24)),
      foe('얼음 바람 떼', ...gusts(3, 8, 5, 38, 0, 22, { icy: true })),
      foe('불 바람 떼', ...gusts(3, 7, 10, 38, 0, 16), pack('thick', 2, 40, 42, 6, 14, { burning: true })),
      foe('안개 바람 떼', ...gusts(3, 8, 13, 38, 0, 16, { fog: 1 }), pack('thick', 2, 90, 44, 6, 14, { fog: 2 })),
      foe('껍질 바람 떼', ...gusts(3, 9, 18, 38, 0, 16, { shell: 1 }), pack('thick', 3, 115, 44, 6, 12, { shell: 2 })),
    ],
    chief: {
      name: '쌩쌩이',
      pieces: [
        { name: '바람', trait: 'wind', out: 0, own: H, tough: 0.6, far: 34, gives: { far: 44 } },
        { name: '불', trait: 'fire', out: 0, own: { ...H, burning: true }, tough: 1.3, far: 46, gives: { burning: true } },
        { name: '떼', trait: 'swarm', out: 1, own: H, tough: 0.8, far: 46, brings: { who: 'small', n: [4, 5, 6, 7, 8], hp: [4, 7, 12, 16, 22] }, gives: { small: 10 } },
        { name: '안개', trait: 'fog', out: 1, own: { ...H, fog: 2 }, tough: 1.5, far: 46, gives: { fog: 3 } },
        { name: '돌풍', trait: 'tail', out: 2, own: H, tough: 0.9, far: 38, brings: { who: 'small', n: [3, 4, 5, 6, 7], hp: [4, 7, 12, 16, 22] }, gives: { smallFar: 32 } },
        { name: '껍질', trait: 'shell', out: 3, own: { ...H, shell: 3 }, tough: 0.8, far: 46, gives: { shell: 4 } },
        { name: '먹구름', trait: 'fog', out: 4, own: { ...H, fog: 2 }, tough: 1.1, far: 46, gives: { smallFog: 2 } },
      ],
      grown: [24, 46, 150, 255, 480], heavy: [430, 500, 640, 880, 1200, 1700, 2500, 3400], far: 58, own: H, small: { n: 24, hp: 22, far: 40, gap: 0.5 }, thick: 130,
    },
  },
};
/** The second lap, 매운 바퀴: health by so much, of the crowds, of the pieces and of the chief. */
export const HEAVY_LAP = { crowd: 1.12, piece: 1.3, chief: 1.3 };

export const piecesOf = (year: Year): readonly Piece[] => YEARS[year.id].chief.pieces;
export const allPieces = (year: Year): number[] => piecesOf(year).map((_, i) => i);
/** The pieces that can have come out by a night. */
export const outBy = (year: Year, night: number): number[] => piecesOf(year).flatMap((p, i) => (p.out <= night ? [i] : []));
const lapped = (year: Year, what: keyof typeof HEAVY_LAP, n: number): number => (year.lap ? Math.ceil(n * HEAVY_LAP[what]) : n);
export function chiefHealth(year: Year, on: readonly number[]): number {
  const { pieces, heavy } = YEARS[year.id].chief;
  return lapped(year, 'chief', on.reduce((n, i) => n + (pieces[i]!.gives.more ?? 0), heavy[on.length]!));
}
/** No more pieces than this in one night. */
export const CALL = 3;

/** The pieces as they come on a night, one after the other behind the first of the crowd. */
export const calledPacks = (year: Year, at: number, pieces: readonly number[]): Pack[] => pieces.flatMap((id, k) => {
  const { chief } = YEARS[year.id];
  const { own, tough, far, brings } = chief.pieces[id]!;
  const from = 4 + 2 * k;
  return [
    pack('piece', 1, Math.round(lapped(year, 'piece', chief.grown[at]! * tough) / 5) * 5, far, from, 0, { ...own, piece: id }),
    ...(brings ? [pack(brings.who, brings.n[at]!, lapped(year, 'crowd', brings.hp[at]!), brings.who === 'thick' ? far : chief.small.far, from, 2, brings.who === 'thick' ? own : {})] : []),
  ];
});
const layers = (a: number | undefined, b: number | undefined): number => (a ?? 0) + (b ?? 0);
/** The last night with the chief as these pieces make it. */
export function bossOf(year: Year, left: readonly number[]): Foe {
  const { gust, chief } = YEARS[year.id];
  const nature: Nature = { ...chief.own };
  let { far } = chief;
  let { n, far: smallFar } = chief.small;
  let [fog, tail, thick] = [0, 0, 0];
  for (const id of left) {
    const { far: quick, small, smallFar: rush, smallFog, tail: late, thick: big, more: _, fog: f, shell, ...rest } = chief.pieces[id]!.gives;
    Object.assign(nature, rest);
    if (f) nature.fog = layers(nature.fog, f);
    if (shell) nature.shell = layers(nature.shell, shell);
    far = quick ?? far;
    smallFar = rush ?? smallFar;
    n += small ?? 0;
    fog += smallFog ?? 0;
    tail += late ?? 0;
    thick += big ?? 0;
  }
  const hp = lapped(year, 'crowd', chief.small.hp);
  const more = fog ? { fog } : {};
  return {
    name: chief.name, ...(gust ? { gust } : {}),
    packs: [
      pack('small', n, hp, smallFar, 0, chief.small.gap, more),
      ...(tail ? [pack('small', tail, hp, smallFar, 40, chief.small.gap, more)] : []),
      ...(thick ? [pack('thick', thick, lapped(year, 'crowd', chief.thick), 66, 6, 14, chief.own)] : []),
      pack('chief', 1, chiefHealth(year, left), far, 10, 0, { ...nature, pieces: [...left] }),
    ],
  };
}
const CROWDS = new Map<string, Foe>();
/** The night's own crowd. */
function crowdOf(year: Year, at: number): Foe {
  const key = `${year.id}${year.lap}${at}`;
  let out = CROWDS.get(key);
  if (!out) {
    const { crowds, gust } = YEARS[year.id];
    const own = crowds[at]!;
    out = { ...own, ...(gust ? { gust } : {}), packs: own.packs.map((p) => ({ ...p, hp: lapped(year, 'crowd', p.hp) })) };
    CROWDS.set(key, out);
  }
  return out;
}
/** Who comes on a night: its own crowd with the pieces called over, or on the last night the chief with the pieces that are left. */
export function foeOn(year: Year, at: number, left: readonly number[], called: readonly number[] = []): Foe {
  if (at >= LAST_NIGHT) return bossOf(year, left);
  const own = crowdOf(year, at);
  return called.length ? { ...own, packs: [...own.packs, ...calledPacks(year, at, called)] } : own;
}

/** What lies in the pouch when nothing has been opened yet: 24 pieces. */
export const BAG: Readonly<Record<Kind, number>> = { arrow: 3, salt: 3, fan: 2, bell: 2, kite: 3, sieve: 0, bean: 0, fire: 3, water: 2, wind: 3, bolt: 3 };
/** The tool that finishing a year opens, and what it replaces in the pouch if it is brought along. There are always 24 pieces. */
export const OPENS: Partial<Record<YearId, Tool>> = { rat: 'sieve', ox: 'bean' };
export const SWAPS: Partial<Record<Tool, Partial<Record<Kind, number>>>> = { sieve: { sieve: 2, bell: -1, fan: -1 }, bean: { bean: 2, kite: -1, water: -1 } };
/** What the pouch holds when these tools are brought along. */
export function bagOf(tools: readonly Tool[]): Record<Kind, number> {
  const out = { ...BAG };
  for (const t of tools) for (const [k, n] of Object.entries(SWAPS[t] ?? {})) out[k as Kind] += n;
  return out;
}
