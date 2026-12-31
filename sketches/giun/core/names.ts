import type { El, Thing, Tool } from './types';

export const TOOL: Record<Tool, string> = { arrow: '화살', salt: '소금', fan: '부채', bell: '방울', kite: '방패연' };
export const EL: Record<El, string> = { fire: '불', water: '물', wind: '바람', bolt: '벼락' };
/** The one name rule: [큰][기운][왕][도구]. */
export function nameOf(t: Pick<Thing, 'tool' | 'lv' | 'el' | 'elv'>, ice = false): string {
  const el = t.el ? `${t.elv === 2 ? '큰' : ''}${ice ? '얼음' : EL[t.el]}` : '';
  if (!t.tool) return t.elv === 2 ? `큰 ${ice ? '얼음' : EL[t.el!]}` : el;
  return `${el}${el && (t.elv === 2 || t.lv === 2) ? ' ' : ''}${t.lv === 2 ? '왕' : ''}${TOOL[t.tool]}`;
}
/** Words Korean already has for a pairing; shown beside the plain name. */
export const PET: Partial<Record<string, string>> = { 'wind bell': '풍경', 'fire salt': '구운 소금', 'water salt': '소금물', 'water bell': '물방울' };
export const petOf = (t: Pick<Thing, 'tool' | 'el'>): string | undefined => PET[`${t.el} ${t.tool}`];

/** Picks the particle by the last sound: josa('불', '은', '는') is '불은'. */
export function josa(word: string, closed: string, open: string): string {
  const end = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (end >= 0 && end % 28 ? closed : open);
}
