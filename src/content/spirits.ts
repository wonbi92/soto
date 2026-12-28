import type { SpiritDef } from '../core/types';

export const WATCHES = ['초경', '이경', '삼경'];
export const PER_WATCH = 3;
export const isLeader = (spirit: number): boolean => spirit % PER_WATCH === PER_WATCH - 1;

/** The third spirit of each watch is its leader. Tuned with `npm run sim`, separately for each mode. */
export const SPIRITS: readonly SpiritDef[] = [
  { name: '졸음귀', steps: 5, luck: { hand: 100, watch: 100 } },
  { name: '신발귀', steps: 5, luck: { hand: 200, watch: 220 } },
  { name: '어둑시니', steps: 6, luck: { hand: 550, watch: 600 } },
  { name: '달걀귀', steps: 5, luck: { hand: 1600, watch: 1700 } },
  { name: '바람귀', steps: 5, luck: { hand: 4500, watch: 5000 } },
  { name: '그슨대', steps: 6, luck: { hand: 14000, watch: 15000 } },
  { name: '물귀', steps: 5, luck: { hand: 40000, watch: 40000 } },
  { name: '천둥귀', steps: 5, luck: { hand: 120000, watch: 110000 } },
  { name: '두억시니', steps: 6, luck: { hand: 400000, watch: 350000 } },
];
