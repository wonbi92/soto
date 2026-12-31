import { DOUSE, SHELL, TOOLS, type Active, type Foe, type Tool } from '../core';
import type { Look } from './art';

export const sec = (n: number): string => (n / 10).toFixed(1);
const DOES: Record<Tool, (n: number) => string> = {
  arrow: (n) => `액을 ${n}만큼 세게 맞혀요.`,
  salt: (n) => `${n}씩 ${TOOLS.salt.hits}번 뿌려요.`,
  fan: (n) => `액을 ${sec(n)}초 뒤로 밀어요.`,
  bell: (n) => `옆 도구를 ${n}% 자주 움직이게 해요.`,
  kite: (n) => `집 앞에서 액을 ${sec(n)}초 막아요.`,
};
/** One or two short sentences on what a thing does as it stands. */
export function tells(a: Active, foe: Foe): string[] {
  const { tool, el } = a.thing;
  const out: string[] = [];
  if (tool) out.push(`${a.every ? `${sec(a.every)}초마다 ` : ''}${DOES[tool](a.n)}`);
  if (a.out) out.push('옆에 물이 있어서 불이 꺼졌어요.');
  else if (el === 'fire') out.push(!tool ? '도구에 담으면 불을 붙여요.' : foe.burning ? '불 액한테는 안 통해요.' : `맞은 뒤에 불이 붙어 ${a.extra * (foe.icy ? 2 : 1)} 더 태워요.`);
  else if (el === 'water') out.push(!tool ? '도구에 담으면 액을 느리게 해요.' : foe.icy ? '얼음 액한테는 안 통해요.' : `액을 ${sec(a.extra)}초 ${a.ice ? '얼려요' : '늦춰요'}.${foe.burning ? ` 불 액이라 ${a.extra * DOUSE}만큼 아파요.` : ''}`);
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
export const TIPS: Partial<Record<number, string>> = {
  0: '불을 화살에 담아 보세요',
  1: '불 액이에요. 이번에는 물을 담아 보세요',
  2: '바람을 불 옆에 놓아 보세요',
  3: '똑같은 화살을 겹치면 커져요',
  4: `${SHELL}보다 작은 공격은 껍질에 튕겨요`,
  5: '겹치고, 담고, 이웃을 맞춰 보세요',
};
export const LEARNT: Partial<Record<number, string>> = { 0: '불화살이에요! 이제 싸워 봐요', 1: '물이 담겼어요! 불 액을 꺼 봐요', 2: '활활! 불이 세 배로 커졌어요', 3: '왕화살이에요!' };
