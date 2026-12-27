import type { CharmDef } from '../core';

/** Every charm. */
export const CHARMS: CharmDef[] = [
  { id: 'love', name: '인연부', luck: 'love', effect: '이웃한 줄의 귀신이 2턴 멈춰요' },
  { id: 'wealth', name: '재수부', luck: 'wealth', effect: '엽전 2개를 얻어요' },
  { id: 'study', name: '합격부', luck: 'study', effect: '다음 손패 3개를 미리 봐요' },
  { id: 'health', name: '송학부', luck: 'health', effect: '대문 보호막을 1칸 채워요' },
  { id: 'ward', name: '삼재부', luck: 'ward', effect: '다른 줄과 함께 지우면 맞닿은 귀신도 쫓아요' },
];
