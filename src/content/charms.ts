import type { CharmDef, Kind } from '../core/types';

const LOVE: Kind = 0;
const WEALTH: Kind = 1;
const STUDY: Kind = 2;
const HEALTH: Kind = 3;
const WARD: Kind = 4;

/** One trigger, one effect, one short line. Every trigger can be seen on the screen. */
export const CHARMS: readonly CharmDef[] = [
  // Linked orbs
  { id: 'tie', name: '인연부', trigger: { on: 'orbs', kind: LOVE }, op: 'mult', base: 2, up: 2, opener: true, text: (n) => `연애 구슬 1개당 배수 +${n}` },
  { id: 'vigor', name: '무병부', trigger: { on: 'orbs', kind: HEALTH }, op: 'points', base: 20, up: 20, opener: true, text: (n) => `건강 구슬 1개당 점수 +${n}` },
  { id: 'purse', name: '돈줄부', trigger: { on: 'orbs', kind: WEALTH }, op: 'coins', base: 1, up: 1, text: (n) => `재물 구슬 1개당 엽전 +${n}` },
  { id: 'scholar', name: '장원부', trigger: { on: 'luck', kind: STUDY }, op: 'mult', base: 8, up: 8, grow: 12, opener: true, text: (n) => `공부를 이으면 배수 +${n}` },
  { id: 'shield', name: '액막이부', trigger: { on: 'luck', kind: WARD }, op: 'times', base: 3, up: 1, opener: true, text: (n) => `액막이를 이으면 배수 ×${n}` },
  { id: 'every', name: '모둠부', trigger: { on: 'every' }, op: 'mult', base: 1, up: 1, opener: true, text: (n) => `아무 구슬 1개당 배수 +${n}` },
  { id: 'long', name: '장수부', trigger: { on: 'length', min: 6 }, op: 'times', base: 3, up: 1, text: (n) => `6개 이상 이으면 배수 ×${n}` },
  { id: 'devoted', name: '단심부', trigger: { on: 'same' }, op: 'times', base: 2, up: 1, text: (n) => `직전과 같은 기운이면 배수 ×${n}` },
  { id: 'bridge', name: '다리부', trigger: { on: 'bridge' }, op: 'bridge', base: 1, up: 0, text: () => '건강 구슬이 모든 기운과 이어져요' },
  // Coins
  { id: 'fortune', name: '복전부', trigger: { on: 'coins' }, op: 'points', base: 5, up: 5, opener: true, text: (n) => `가진 엽전 1개당 점수 +${n}` },
  { id: 'granary', name: '만석부', trigger: { on: 'rich', min: 20 }, op: 'times', base: 3, up: 1, text: (n) => `엽전 20개 이상이면 배수 ×${n}` },
  // The spirit's path
  { id: 'brink', name: '벼랑부', trigger: { on: 'last' }, op: 'times', base: 3, up: 1, text: (n) => `한 걸음 앞이면 배수 ×${n}` },
  { id: 'nerve', name: '배짱부', trigger: { on: 'last' }, op: 'times', base: 2, up: 1, grow: 1, text: (n) => `한 걸음 앞이면 배수 ×${n}` },
  { id: 'patience', name: '기다림부', trigger: { on: 'steps' }, op: 'mult', base: 3, up: 3, text: (n) => `귀신이 온 걸음마다 배수 +${n}` },
  // Neighbours
  { id: 'echo', name: '메아리부', trigger: { on: 'right' }, op: 'again', base: 1, up: 0, text: () => '오른쪽 부적이 한 번 더 발동' },
  { id: 'shadow', name: '그림자부', trigger: { on: 'first' }, op: 'again', base: 1, up: 0, text: () => '맨 왼쪽 부적이 한 번 더 발동' },
  { id: 'line', name: '줄줄이부', trigger: { on: 'left' }, op: 'mult', base: 3, up: 3, text: (n) => `왼쪽 부적 1장당 배수 +${n}` },
];

export const CHARM_BY_ID: Readonly<Record<string, CharmDef>> = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

/** Charms that make something outsized together. No rule of their own: the stall points them out, and they are cheered when they first fire together. */
export const PAIRS: readonly (readonly [string, string])[] = [
  ['brink', 'echo'],
  ['brink', 'shadow'],
  ['brink', 'patience'],
  ['brink', 'nerve'],
  ['nerve', 'echo'],
  ['nerve', 'shadow'],
  ['tie', 'devoted'],
  ['tie', 'echo'],
  ['scholar', 'echo'],
  ['scholar', 'shadow'],
  ['scholar', 'devoted'],
  ['shield', 'echo'],
  ['shield', 'shadow'],
  ['bridge', 'long'],
  ['bridge', 'every'],
  ['every', 'long'],
  ['long', 'echo'],
  ['purse', 'granary'],
  ['purse', 'fortune'],
  ['fortune', 'granary'],
  ['line', 'shadow'],
];
export const matesOf = (id: string): string[] => PAIRS.filter((p) => p.includes(id)).map((p) => (p[0] === id ? p[1] : p[0]));
