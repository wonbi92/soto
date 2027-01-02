import type { El, Evo, Kind, Thing, Tool } from './types';

export const TOOL: Record<Tool, string> = { arrow: '화살', salt: '소금', fan: '부채', bell: '방울', kite: '방패연', sieve: '체', bean: '팥' };
export const EL: Record<El, string> = { fire: '불', water: '물', wind: '바람', bolt: '벼락' };
export const wordOf = (k: Kind): string => (TOOL as Record<string, string>)[k] ?? EL[k as El];
export const EVO: Record<Evo, string> = { bonfire: '달집불', whirl: '회오리 부채', carry: '액막이연', fine: '고운체', porridge: '팥죽' };
const SIZE = ['', '큰', '거센'] as const;
const KING = ['', '왕', '대왕'] as const;
/** The one name rule: [큰·거센][기운][왕·대왕][도구]. */
export function nameOf(t: Pick<Thing, 'tool' | 'lv' | 'el' | 'elv'>, ice = false): string {
  const el = t.el ? `${SIZE[t.elv - 1]}${ice ? '얼음' : EL[t.el]}` : '';
  if (!t.tool) return t.elv > 1 ? `${SIZE[t.elv - 1]} ${ice ? '얼음' : EL[t.el!]}` : el;
  return `${el}${el && (t.elv > 1 || t.lv > 1) ? ' ' : ''}${KING[t.lv - 1]}${TOOL[t.tool]}`;
}
/** Words Korean already has for a pairing; shown beside the plain name. */
export const PET: Partial<Record<string, string>> = { 'wind bell': '풍경', 'fire salt': '구운 소금', 'water salt': '소금물', 'water bell': '물방울' };
export const petOf = (t: Pick<Thing, 'tool' | 'el'>): string | undefined => PET[`${t.el} ${t.tool}`];

/** Picks the particle by the last sound: josa('불', '은', '는') is '불은'. */
export function josa(word: string, closed: string, open: string): string {
  const end = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (end >= 0 && end % 28 ? closed : open);
}
