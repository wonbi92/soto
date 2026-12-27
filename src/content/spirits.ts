import type { SpiritDef } from '../core/types';

export const WATCHES = ['초경', '이경', '삼경'];
export const PER_WATCH = 3;
export const isLeader = (spirit: number): boolean => spirit % PER_WATCH === PER_WATCH - 1;

/** The third spirit of each watch is its leader. Tuned with `npm run sim`. */
export const SPIRITS: readonly SpiritDef[] = [
  { name: '졸음귀', luck: 110, steps: 5 },
  { name: '신발귀', luck: 200, steps: 5 },
  { name: '어둑시니', luck: 450, steps: 6 },
  { name: '달걀귀', luck: 1200, steps: 5 },
  { name: '바람귀', luck: 3300, steps: 5 },
  { name: '그슨대', luck: 8000, steps: 6 },
  { name: '물귀', luck: 17000, steps: 5 },
  { name: '천둥귀', luck: 38000, steps: 5 },
  { name: '두억시니', luck: 110000, steps: 6 },
];
