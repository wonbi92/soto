import { luckName, SPECS, type Active, type Foe, type Item } from '../core';

export const sec = (tenths: number): string => String(Math.round(tenths) / 10);

/** What an item does, in one line, with the help it gets where it lies now. */
export function tells(item: Item, now?: Active): string {
  const { effect } = SPECS[item.kind];
  const at = item.lv - 1;
  const n = now?.n ?? ('n' in effect ? effect.n[at]! : 0);
  const every = 'every' in effect ? sec(now?.every ?? effect.every) : '';
  switch (effect.type) {
    case 'hit':
      return `${every}초마다 액을 ${n}${effect.shots ? '씩 세 번' : ''} 때려요.${effect.grow ? ` 때릴 때마다 ${effect.grow[at]} 세져요.` : ''}${effect.pierce ? ' 껍질도 뚫어요.' : ''}`;
    case 'shield':
      return `${every}초마다 등불에 방패를 ${n} 둘러요.`;
    case 'counter':
      return `액이 칠 때마다 ${n} 되받아쳐요.`;
    case 'stun':
      return `${every}초마다 액을 ${sec(effect.n[at]!)}초 멈춰요.`;
    case 'slow':
      return `액이 ${effect.n[at]}% 느리게 쳐요.`;
    case 'weaken':
      return `액의 공격이 ${effect.n[at]} 약해져요.`;
    case 'help':
      return `화살표가 닿은 물건이 ${[effect.speed && `${effect.speed[at]}% 빨라`, effect.power && `${effect.power[at]} 세`].filter(Boolean).join('지고 ')}져요.`;
  }
}
export function traits(foe: Foe): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [];
  if (foe.shell) out.push({ key: 'shield', text: `껍질 ${foe.shell}: 더 작은 공격은 튕겨요` });
  if (foe.cap) out.push({ key: 'slow', text: `한 번에 ${foe.cap}까지만 닿아요` });
  if (foe.grow) out.push({ key: 'power', text: `칠 때마다 ${foe.grow}씩 세져요` });
  if (foe.immune !== undefined) out.push({ key: 'luck', text: `${luckName(foe.immune)} 물건은 안 통해요` });
  return out;
}
export const TIPS: Record<number, string> = {
  0: '똑같은 팥을 겹쳐 보세요',
  1: '쑥을 넣으면 등불을 지켜요',
  2: '물건을 누르면 설명이 나와요',
  3: '화살표가 닿은 물건이 세져요',
  4: '방울을 팥 위에 놓아 보세요',
};
