import { DOUSE, SHELL, TOOLS, type Active, type El, type Foe, type Power, type Tool, type Way, type Zero } from '../core';
import { JOB, type Job, type Look } from './art';

export const sec = (n: number): string => (n / 10).toFixed(1);
const DOES: Record<Tool, (n: number) => string> = {
  arrow: (n) => `액을 ${n}만큼 세게 맞혀요.`,
  salt: (n) => `${n}씩 ${TOOLS.salt.hits}번 뿌려요.`,
  fan: (n) => `액을 ${sec(n)}초 뒤로 밀어요.`,
  bell: (n) => `옆 도구를 ${n}% 자주 움직이게 해요.`,
  kite: (n) => `집 앞에서 액을 ${sec(n)}초 막아요.`,
};
/** A number for a plate: whole when it is big or whole, else one decimal. */
export const num = (n: number): string => (n >= 10 || Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));

/** One number with its unit in words. `why`: it counts for nothing, and `word` is the reason. */
export interface Plate {
  job: Job | 'zero';
  word: string;
  text: string;
  bounces?: boolean;
}
/** A tool's part of the two totals; added up they are the strip over the table. */
export const parts = (p: Power, foe: Foe): Plate[] => [
  ...(p.harm ? [{ job: 'hurt', word: '1초에', text: num(p.harm) } as const] : []),
  ...(p.time ? [{ job: 'time', word: `${foe.far / 10}초에`, text: `${sec(p.time)}초` } as const] : []),
];
const NONE: Record<Zero, [string, string]> = { out: ['물 옆', '불 0'], burning: ['불엔', '불 0'], icy: ['얼음엔', '물 0'], roof: ['집 앞', '물 0'] };
/** The plates of a tool, its own job first. The same everywhere: dish, shelf, card, scene. */
export function plates(a: Active, p: Power): Plate[] {
  const { tool, el } = a.thing;
  if (!tool) return [];
  const slows = el === 'water' && p.gain > 0;
  const word = tool === 'fan' ? (slows ? '벌기' : '밀기') : tool === 'kite' ? (slows && a.ice ? '벌기' : '막기') : a.ice ? '얼림' : '늦춤';
  const out: Plate[] = [];
  if (p.hit) out.push({ job: 'hurt', word: '피해', text: num(p.hit), bounces: p.bounces });
  if (p.gain) out.push({ job: 'time', word, text: `${sec(p.gain)}초` });
  if (p.help) out.push({ job: 'help', word: '옆', text: `${p.help}%` });
  if (p.zero) out.push({ job: 'zero', word: NONE[p.zero][0], text: NONE[p.zero][1] });
  return out.sort((x, y) => Number(y.job === JOB[tool]) - Number(x.job === JOB[tool]));
}
export const DOES_JOB: Record<Job, string> = { hurt: '액을 때려요', time: '시간을 벌어요', help: '옆을 도와요' };

export type Nature = 'icy' | 'burning' | 'fog' | 'shell';
export const natures = (foe: Foe): Nature[] => (['icy', 'burning', 'fog', 'shell'] as const).filter((n) => foe[n]);
/** The one line under a scene. */
export const CAPTION: Record<Tool | El | Nature, string> = {
  fire: '불은 맞은 뒤에 더 태워요',
  water: '물은 액을 늦춰요',
  wind: '바람은 도구를 더 자주 움직여요',
  bolt: '벼락은 바로 내리쳐요',
  arrow: '화살은 한 번 세게 맞혀요',
  salt: '소금은 자주 뿌려요',
  fan: '부채는 액을 뒤로 밀어요',
  bell: '방울은 옆 도구를 재촉해요',
  kite: '방패연은 집 앞에서 붙잡아요',
  icy: '얼음은 불에 두 배로 아파요',
  burning: '불 액은 물에 아파요',
  fog: '안개는 바람이 한 겹씩 걷어요',
  shell: '껍질은 벼락이 한 겹씩 깨요',
};

/** One or two short sentences on what a thing does as it stands. */
export function tells(a: Active, foe: Foe): string[] {
  const { tool, el } = a.thing;
  const out: string[] = [];
  if (tool) out.push(`${a.every ? `${sec(a.every)}초마다 ` : ''}${DOES[tool](a.n)}`);
  if (a.out) out.push('옆에 물이 있어서 불이 꺼졌어요.');
  else if (el === 'fire') out.push(!tool ? '도구에 담으면 불을 붙여요.' : foe.burning ? '불 액한테는 안 통해요.' : `맞은 뒤에 불이 붙어 ${a.extra * (foe.icy ? 2 : 1)} 더 태워요.`);
  else if (el === 'water') out.push(!tool ? '도구에 담으면 액을 느리게 해요.' : foe.icy ? '얼음 액한테는 안 통해요.' : tool === 'kite' && !a.ice ? (foe.burning ? `불 액이라 닿을 때마다 ${a.extra * DOUSE}만큼 아파요.` : '집 앞에서는 더 늦추지 못해요.') : `액을 ${sec(a.extra)}초 ${a.ice ? '얼려요' : '늦춰요'}.${foe.burning ? ` 불 액이라 ${a.extra * DOUSE}만큼 아파요.` : ''}`);
  else if (el === 'bolt') out.push(!tool ? '도구에 담으면 벼락이 쳐요.' : `벼락이 ${a.extra}만큼 치고 껍질을 깨요.`);
  else if (el === 'wind') out.push(!tool ? '도구에 담으면 더 자주 움직여요.' : tool === 'kite' ? '바람을 타고 더 오래 버텨요.' : tool === 'bell' ? '바람에 더 자주 울려요.' : '바람을 타고 더 자주 움직여요.');
  return out;
}
export function traits(foe: Foe): { look: Exclude<Look, 'plain'>; text: string }[] {
  const out: { look: Exclude<Look, 'plain'>; text: string }[] = [];
  if (foe.fog) out.push({ look: 'wind', text: `안개 ${foe.fog}겹, 바람이 걷어요` });
  if (foe.shell) out.push({ look: 'bolt', text: `껍질 ${foe.shell}겹, 벼락이 깨요` });
  if (foe.icy) out.push({ look: 'fire', text: '불에 두 배로 녹아요' });
  if (foe.burning) out.push({ look: 'water', text: '물에 꺼져요, 불은 안 통해요' });
  return out;
}
/** What the hand teaches in the first year, by night. */
export const LESSONS = ['pour', 'blaze', 'water', 'merge'] as const;
/** Hints over the roof, by year and night. */
export const TIPS: Partial<Record<string, string>> = {
  '0 0': '불을 화살에 담아 보세요',
  '0 1': '바람을 불 옆에 놓아 보세요',
  '0 2': '불 액이에요. 이번에는 물을 담아 보세요',
  '0 3': '똑같은 것끼리 겹치면 커져요',
  '0 4': '불 옆에 바람이 많을수록 커져요',
  '1 2': '벼락은 물 옆에서 세 배로 커져요',
  '1 4': `${SHELL}보다 작은 공격은 껍질에 튕겨요`,
  '2 0': '이웃을 맞추면 세 배가 돼요',
};
export const LEARNT = ['불화살이에요! 이제 싸워 봐요', '활활! 불이 세 배로 커졌어요', '물이 담겼어요! 불 액을 꺼 봐요', '커졌어요!'] as const;
export const DOES_EL: Record<El, string> = { fire: '더 태워요', water: '늦춰요', wind: '더 자주요', bolt: '내리쳐요' };
export const WAY: Record<Way, string> = { fire: '불로', water: '물로', wind: '바람으로', bolt: '벼락으로', time: '버텨서' };
