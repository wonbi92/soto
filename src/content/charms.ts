import type { CharmDef, ComboId } from '../core';

/** Every charm. */
export const CHARMS: CharmDef[] = [
  { id: 'love', name: '인연부', luck: 'love', effect: '이웃한 줄의 귀신이 2턴 멈춰요' },
  { id: 'wealth', name: '재수부', luck: 'wealth', effect: '엽전 2개를 얻어요' },
  { id: 'study', name: '합격부', luck: 'study', effect: '다음 손패 3개를 미리 봐요' },
  { id: 'health', name: '송학부', luck: 'health', effect: '대문 보호막을 1칸 채워요' },
  { id: 'ward', name: '삼재부', luck: 'ward', effect: '다른 줄과 함께 지우면 맞닿은 귀신도 쫓아요' },
];

/** The combination rules as players read them, one sentence each. A night lists the ones in force in `combos`. */
export const COMBO_TEXT: Record<ComboId, string> = {
  link: '나란히 붙은 옆 줄의 부적은 하나가 발동하면 함께 발동해요',
  wardSweep: '삼재부가 다른 부적과 함께 발동하면, 한 줄만 지워도 맞닿은 귀신과 멈춘 귀신을 모두 쫓아요',
  wealthGauge: '재수부가 다른 부적과 함께 발동하면 액땜이 3칸 차요',
};
