import type { CharmDef, Kind } from '../core/types';

const LOVE: Kind = 0;
const WEALTH: Kind = 1;
const STUDY: Kind = 2;
const HEALTH: Kind = 3;
const WARD: Kind = 4;

/** One trigger, one effect, one short line. Every trigger can be seen on the screen. */
export const CHARMS: readonly CharmDef[] = [
  // Orbs that go out
  { id: 'tie', name: '인연부', trigger: { on: 'orbs', kind: LOVE }, op: 'mult', base: 2, up: 2, opener: true, text: (n) => `연애 구슬 1개당 배수 +${n}` },
  { id: 'vigor', name: '무병부', trigger: { on: 'orbs', kind: HEALTH }, op: 'points', base: 20, up: 20, opener: true, text: (n) => `건강 구슬 1개당 점수 +${n}` },
  { id: 'purse', name: '돈줄부', trigger: { on: 'orbs', kind: WEALTH }, op: 'coins', base: 1, up: 1, text: (n) => `재물 구슬 1개당 엽전 +${n}` },
  { id: 'scholar', name: '장원부', trigger: { on: 'luck', kind: STUDY }, op: 'mult', base: 4, up: 4, grow: 2, opener: true, text: (n) => `공부가 나가면 배수 +${n}` },
  { id: 'shield', name: '액막이부', trigger: { on: 'luck', kind: WARD }, op: 'times', base: 3, up: 1, opener: true, text: (n) => `액막이가 나가면 배수 ×${n}` },
  { id: 'every', name: '모둠부', trigger: { on: 'every' }, op: 'mult', base: 1, up: 1, opener: true, text: (n) => `아무 구슬 1개당 배수 +${n}` },
  { id: 'many', name: '장수부', trigger: { on: 'count', min: 5 }, op: 'times', base: 5, up: 2, text: (n) => `5개 이상 나가면 배수 ×${n}` },
  { id: 'devoted', name: '단심부', trigger: { on: 'same' }, op: 'times', base: 2, up: 1, text: (n) => `직전과 같은 기운이면 배수 ×${n}` },
  { id: 'bridge', name: '다리부', trigger: { on: 'bridge' }, op: 'bridge', base: 1, up: 0, mode: 'hand', text: () => '건강은 어느 기운과도 함께 나가요' },
  // Coins
  { id: 'fortune', name: '복전부', trigger: { on: 'coins' }, op: 'points', base: 5, up: 5, opener: true, text: (n) => `가진 엽전 1개당 점수 +${n}` },
  { id: 'granary', name: '만석부', trigger: { on: 'rich', min: 15 }, op: 'times', base: 3, up: 1, text: (n) => `엽전 15개 이상이면 배수 ×${n}` },
  // The spirit's path
  { id: 'brink', name: '벼랑부', trigger: { on: 'last' }, op: 'times', base: 3, up: 1, text: (n) => `한 걸음 앞이면 배수 ×${n}` },
  { id: 'nerve', name: '배짱부', trigger: { on: 'last' }, op: 'times', base: 2, up: 1, grow: 1, text: (n) => `한 걸음 앞이면 배수 ×${n}` },
  { id: 'patience', name: '기다림부', trigger: { on: 'steps' }, op: 'mult', base: 2, up: 2, text: (n) => `귀신이 온 걸음마다 배수 +${n}` },
  // Cells of the box
  { id: 'echo', name: '메아리부', trigger: { on: 'right' }, op: 'again', base: 1, up: 0, text: () => '오른쪽 부적이 한 번 더 발동' },
  { id: 'shadow', name: '그림자부', trigger: { on: 'below' }, op: 'again', base: 1, up: 0, text: () => '아래 부적이 한 번 더 발동' },
  { id: 'stair', name: '디딤부', trigger: { on: 'above' }, op: 'times', base: 2, up: 1, text: (n) => `위 부적이 발동했으면 배수 ×${n}` },
  { id: 'touch', name: '어깨부', trigger: { on: 'touch' }, op: 'mult', base: 2, up: 2, text: (n) => `맞닿은 부적 1장당 배수 +${n}` },
  { id: 'gap', name: '여백부', trigger: { on: 'gaps' }, op: 'points', base: 10, up: 10, opener: true, text: (n) => `맞닿은 빈칸 1칸당 점수 +${n}` },
  { id: 'line', name: '한줄부', trigger: { on: 'line' }, op: 'times', base: 2, up: 1, text: (n) => `가로줄 3칸이 다 차면 배수 ×${n}` },
];

export const CHARM_BY_ID: Readonly<Record<string, CharmDef>> = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

/** Charms that make something outsized together. No rule of their own: the stall points them out, and they are cheered when they first fire together. */
export const PAIRS: readonly (readonly [string, string])[] = [
  ['brink', 'echo'],
  ['brink', 'shadow'],
  ['brink', 'patience'],
  ['brink', 'stair'],
  ['nerve', 'echo'],
  ['nerve', 'shadow'],
  ['nerve', 'stair'],
  ['tie', 'devoted'],
  ['tie', 'echo'],
  ['scholar', 'echo'],
  ['scholar', 'shadow'],
  ['scholar', 'devoted'],
  ['shield', 'echo'],
  ['shield', 'shadow'],
  ['shield', 'stair'],
  ['bridge', 'many'],
  ['bridge', 'vigor'],
  ['every', 'many'],
  ['many', 'echo'],
  ['purse', 'granary'],
  ['purse', 'fortune'],
  ['fortune', 'granary'],
  ['touch', 'line'],
  ['touch', 'shadow'],
];
export const matesOf = (id: string): string[] => PAIRS.filter((p) => p.includes(id)).map((p) => (p[0] === id ? p[1] : p[0]));
