import type { CharmDef, CharmId } from '../core/types';

export const CHARMS: readonly CharmDef[] = [
  { id: 'tie', name: '인연부', kind: 0, text: '연애 기운이 멈춘 자리에 맞닿은 덩이들이 통째로 떨어져요' },
  { id: 'twin', name: '짝꿍부', kind: 0, text: '연애 조각이 떨어지면 거울처럼 반대편 조각도 떨어져요' },
  { id: 'crush', name: '첫눈부', kind: 0, every: 8, text: '연애 조각 8개를 떼면 가장 큰 덩이가 통째로 떨어져요' },
  { id: 'coin', name: '돈벼락부', kind: 1, every: 7, text: '재물 조각 7개를 떼면 엽전이 가장 긴 세로줄을 뚫어요' },
  { id: 'roll', name: '굴렁쇠부', kind: 1, every: 7, text: '재물 조각 7개를 떼면 엽전이 가장 긴 가로줄을 쓸어요' },
  { id: 'gild', name: '금칠부', kind: 1, text: '기운이 남으면 다른 조각도 4개까지 재물로 바꿔 떼요' },
  { id: 'streak', name: '장원부', kind: 2, text: '공부 기운 다음에 보내는 기운은 두 배로 떼요' },
  { id: 'grow', name: '책갈피부', kind: 2, every: 4, text: '공부 조각 4개를 떼면 맨 앞 기운이 모두 2씩 커져요' },
  { id: 'pals', name: '글동무부', kind: 2, text: '공부 기운을 보내면 옆줄 맨 앞 기운도 함께 나가요' },
  { id: 'post', name: '장승부', kind: 3, every: 7, text: '건강 조각 7개를 떼면 귀신이 한 걸음 물러나요' },
  { id: 'vine', name: '덩굴부', kind: 3, text: '건강 조각이 떨어지면 바로 위아래 조각도 떨어져요' },
  { id: 'rest', name: '쉼표부', kind: 3, text: '건강 기운을 보내면 귀신이 걷지 않아요' },
  { id: 'burst', name: '폭죽부', kind: 4, text: '액막이 기운이 멈춘 자리가 크게 터져 둘레를 날려요' },
  { id: 'spark', name: '불씨부', kind: 4, every: 5, text: '액막이 조각 5개를 떼면 그 자리가 크게 터져요' },
  { id: 'kite', name: '연줄부', kind: 4, text: '몸통에서 끊긴 조각은 통째로 날아가요' },
];
export const CHARM_BY_ID = Object.fromEntries(CHARMS.map((c) => [c.id, c])) as Record<CharmId, CharmDef>;

/** Charms of which one sets the other off. */
export const PAIRS: readonly (readonly [CharmId, CharmId])[] = [
  ['coin', 'kite'], ['roll', 'kite'], ['crush', 'kite'], ['twin', 'kite'], ['burst', 'kite'], ['spark', 'kite'],
  ['coin', 'gild'], ['roll', 'gild'], ['coin', 'roll'], ['coin', 'spark'], ['roll', 'spark'], ['burst', 'spark'],
  ['coin', 'burst'], ['roll', 'burst'], ['streak', 'pals'], ['grow', 'pals'], ['pals', 'rest'], ['post', 'vine'], ['tie', 'crush'], ['twin', 'crush'],
];
export const matesOf = (id: CharmId): CharmId[] => PAIRS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
