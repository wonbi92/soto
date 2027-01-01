import type { Kind, Night, Pack, Who } from './types';

const pack = (who: Who, n: number, hp: number, far: number, from: number, gap: number, more: Partial<Pack> = {}): Pack => ({ who, n, hp, far, from, gap, ...more });
const night = (name: string, size: number, gift: Kind[], title: string, ...packs: Pack[]): Night => ({ name, size, gift, foe: { name: title, packs } });

/** Every crowd of the year, and what each day brings by itself. All of it is on the calendar from the first night. */
export const NIGHTS: readonly Night[] = [
  night('설', 1, ['arrow', 'salt'], '조무래기 떼', pack('small', 14, 3, 50, 0, 3)),
  night('대보름', 1, ['fire', 'kite'], '얼음 조무래기 떼', pack('small', 24, 6, 50, 0, 2, { icy: true })),
  night('단오', 1, ['fan'], '불 떼', pack('small', 16, 8, 50, 0, 3), pack('thick', 5, 60, 55, 10, 8, { burning: true })),
  night('칠석', 2, ['water'], '안개 우두머리', pack('small', 20, 8, 50, 0, 2), pack('chief', 1, 430, 85, 15, 0, { fog: 3 })),
  night('추석', 2, ['bell'], '껍질 떼', pack('small', 22, 13, 48, 0, 2.4), pack('thick', 9, 86, 55, 8, 6, { shell: 2 })),
  night('섣달그믐', 2, ['wind'], '묵은해 우두머리', pack('small', 36, 17, 48, 0, 1.5), pack('chief', 1, 820, 85, 15, 0, { shell: 4 })),
];
/** What lies in the pouch when the year begins. */
export const BAG: Readonly<Record<Kind, number>> = { arrow: 3, salt: 3, fan: 2, bell: 2, kite: 3, fire: 3, water: 2, wind: 3, bolt: 3 };
