import type { Foe, Kind, Nature, Night, Pack, Who } from './types';

const pack = (who: Who, n: number, hp: number, far: number, from: number, gap: number, more: Partial<Pack> = {}): Pack => ({ who, n, hp, far, from, gap, ...more });
const night = (name: string, size: number, gift: Kind[], title: string, ...packs: Pack[]): Night => ({ name, size, gift, foe: { name: title, packs } });

/** One piece of the old year's chief: an 액 of its own when it is called over, and a part of the chief as long as it is left. */
export interface Piece {
  name: string;
  /** What it is made of, as an 액 of its own. Layers grow with the year: this is how many it has by night. */
  own: Nature;
  fog?: readonly number[];
  shell?: readonly number[];
  /** Its health beside that of the others. */
  tough: number;
  /** Tenths of a second it needs to the door. */
  far: number;
  /** How many small ones it brings along, by night. */
  brings?: readonly number[];
  /** What the chief has of it as long as it is left. */
  gives: Nature & { far?: number; small?: number };
}
/** The pieces, each with one thing that makes the chief hard. */
export const PIECES: readonly Piece[] = [
  { name: '얼음', own: { icy: true }, tough: 1.1, far: 62, gives: { icy: true } },
  { name: '불', own: { burning: true }, tough: 1, far: 62, gives: { burning: true } },
  { name: '안개', own: {}, fog: [1, 2, 2, 3, 3], tough: 0.75, far: 62, gives: { fog: 3 } },
  { name: '껍질', own: {}, shell: [2, 3, 4, 4, 4], tough: 0.9, far: 62, gives: { shell: 4 } },
  { name: '바위', own: { heavy: true }, tough: 1.2, far: 64, gives: { heavy: true } },
  { name: '바람', own: {}, tough: 0.85, far: 44, gives: { far: 56 } },
  { name: '떼', own: {}, tough: 0.7, far: 62, brings: [3, 6, 7, 8, 9], gives: { small: 12 } },
];
/** The two kinds of year: everything is the same in both but how heavy the old chief and its pieces are. Chosen when a year begins, and kept in it. */
export type Taste = 'mild' | 'hot';
export const TASTES: readonly Taste[] = ['mild', 'hot'];
/** `grown`: the health of a piece by the night on which it is called, as what is old grows with the year. `core`: the chief's health when every piece is gone; `chunk`: how much each piece adds. */
export interface Weight { grown: readonly number[]; core: number; chunk: number }
export const WEIGHTS: Readonly<Record<Taste, Weight>> = {
  mild: { grown: [25, 50, 90, 150, 220], core: 400, chunk: 400 },
  hot: { grown: [170, 220, 340, 520, 650], core: 700, chunk: 650 },
};
export const chiefHealth = (taste: Taste, pieces: number): number => WEIGHTS[taste].core + WEIGHTS[taste].chunk * pieces;
/** No more pieces than this in one night. */
export const CALL = 3;
const ALL = PIECES.map((_, i) => i);

/** The pieces as they come on a night, one after the other behind the first of the crowd. */
export const calledPacks = (taste: Taste, at: number, pieces: readonly number[]): Pack[] => pieces.flatMap((id, k) => {
  const { own, fog, shell, tough, far, brings } = PIECES[id]!;
  const from = 4 + 2 * k;
  const nature: Nature = { ...own, ...(fog ? { fog: fog[at]! } : {}), ...(shell ? { shell: shell[at]! } : {}) };
  return [pack('piece', 1, Math.round((WEIGHTS[taste].grown[at]! * tough) / 5) * 5, far, from, 0, { ...nature, piece: id }), ...(brings ? [pack('small', brings[at]!, [3, 6, 8, 8, 13][at]!, 50, from, 2)] : [])];
});
/** The last night with the chief as these pieces make it. */
export function bossOf(taste: Taste, left: readonly number[]): Foe {
  const nature: Nature = {};
  let far = 72;
  let small = 24;
  for (const id of left) {
    const { far: quick, small: more, ...rest } = PIECES[id]!.gives;
    Object.assign(nature, rest);
    far = quick ?? far;
    small += more ?? 0;
  }
  return { name: '묵은해 우두머리', packs: [pack('small', small, 17, 48, 0, 1.5), pack('chief', 1, chiefHealth(taste, left.length), far, 10, 0, { ...nature, pieces: [...left] })] };
}

const LAST = bossOf('hot', ALL);
/** Every crowd of the year, and what each day brings by itself. All of it is on the calendar from the first night; the last one with the chief still whole, as heavy as it can be (who really comes is told by `foeOn`). */
export const NIGHTS: readonly Night[] = [
  night('설', 1, ['arrow', 'salt'], '조무래기 떼', pack('small', 14, 3, 50, 0, 3)),
  night('대보름', 1, ['fire', 'kite'], '얼음 조무래기 떼', pack('small', 24, 6, 50, 0, 2, { icy: true })),
  night('단오', 1, ['fan'], '불 떼', pack('small', 16, 8, 50, 0, 3), pack('thick', 5, 60, 55, 10, 8, { burning: true })),
  night('칠석', 2, ['water'], '안개 우두머리', pack('small', 20, 8, 50, 0, 2), pack('chief', 1, 430, 85, 15, 0, { fog: 3 })),
  night('추석', 2, ['bell'], '껍질 떼', pack('small', 22, 13, 48, 0, 2.4), pack('thick', 9, 86, 55, 8, 6, { shell: 2 })),
  night('섣달그믐', 2, ['wind'], LAST.name, ...LAST.packs),
];
/** Who comes on a night: its own crowd with the pieces called over, or on the last night the chief with the pieces that are left. */
export function foeOn(taste: Taste, at: number, left: readonly number[], called: readonly number[] = []): Foe {
  if (at === NIGHTS.length - 1) return bossOf(taste, left);
  const { foe } = NIGHTS[at]!;
  return called.length ? { ...foe, packs: [...foe.packs, ...calledPacks(taste, at, called)] } : foe;
}
/** What lies in the pouch when the year begins. */
export const BAG: Readonly<Record<Kind, number>> = { arrow: 3, salt: 3, fan: 2, bell: 2, kite: 3, fire: 3, water: 2, wind: 3, bolt: 3 };
