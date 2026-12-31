import type { Key } from './types';

export const LUCKS = ['연애', '재물', '공부', '건강', '액막이'] as const;
const PAIRS: Readonly<Record<Key, string>> = {
  '01': '복덩이', '02': '꽃편지', '03': '별꽃불', '04': '불꽃놀이', '12': '십자불',
  '13': '금덩굴', '14': '돈벼락', '23': '쑥쑥불', '24': '장원급제', '34': '장수복',
};
export const nameOf = (key: Key): string =>
  key === '' ? '맨콩' : PAIRS[key] ?? (key.length === 2 ? `${LUCKS[Number(key[0])]!} 둘` : LUCKS[Number(key)]!);

/** A few words on what the beans do. */
export const DOES: Readonly<Record<Key, string>> = {
  '': '그냥 튀어요', '0': '불똥이 튀어요', '1': '둘로 갈라져요', '2': '곧게 뚫어요', '3': '지붕에서 또 튀어요', '4': '둥글게 터져요',
  '00': '불똥이 더 튀어요', '11': '또 갈라져요', '22': '더 많이 뚫어요', '33': '자꾸 튀어요', '44': '두 번 터져요',
  '01': '커다랗게 뭉쳐요', '02': '액을 찾아가요', '03': '별처럼 이어져요', '04': '사방으로 터져요', '12': '가로세로로 뻗어요',
  '13': '덩굴이 기어가요', '14': '기둥에 떨어져요', '23': '뚫으며 커져요', '24': '꼭대기에서 터져요', '34': '튀며 또 터져요',
};

/** The Korean particle that fits the last syllable: `이/가`, `을/를`. */
export const particle = (word: string, closed: string, open: string): string =>
  word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? closed : open);
