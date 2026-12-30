import type { Kind } from '../core/types';

/** What two lucks burning together are called. Keys are the two kinds, lower first. */
export const PAIR_NAMES: Readonly<Record<string, string>> = {
  '01': '복덩이', '02': '꽃편지', '03': '별꽃불', '04': '불꽃놀이', '12': '십자불',
  '13': '금덩굴', '14': '돈벼락', '23': '쑥쑥불', '24': '장원급제', '34': '장수복',
};
export const pairName = (kinds: readonly Kind[]): string => PAIR_NAMES[[...kinds].sort().join('')]!;
