import type { CharmDef, Kind } from '../core/types';

const LOVE: Kind = 0;
const WEALTH: Kind = 1;
const STUDY: Kind = 2;
const HEALTH: Kind = 3;
const WARD: Kind = 4;

const charm = (draft: Omit<CharmDef, 'start'> & { start?: number }): CharmDef => ({ start: 0, ...draft });

/** The number with the object particle its Korean reading takes: 2를, 3을. */
const times = (n: number): string => `[${n}]${[2, 4, 5, 9].includes(n % 10) ? '를' : '을'}`;

/** `l` is the working level everywhere: 1 for a fresh charm standing alone. */
export const CHARMS: readonly CharmDef[] = [
  // Love: stay with one luck.
  charm({
    id: 'tie', name: '인연부', seal: '연', kind: LOVE, opener: true,
    text: (l) => `연애 구슬 1개당 배수를 [${2 * l}] 더해요.`,
    effect: { op: 'mult', value: (c) => (c.kind === LOVE ? 2 * c.level * c.count : 0) },
  }),
  charm({
    id: 'devoted', name: '단심부', seal: '심', kind: LOVE,
    text: (l) => `직전 수와 같은 기운을 이으면 배수에 ${times(1 + l)} 곱해요.`,
    effect: { op: 'times', value: (c) => (c.kind === c.prevKind ? 1 + c.level : 1) },
  }),
  charm({
    id: 'dye', name: '물들임부', seal: '물', kind: LOVE,
    text: (l) => `새로 내려오는 구슬 [${1 + l}개]가 방금 이은 기운으로 물들어요.`,
    effect: { op: 'dye', value: (c) => 1 + c.level },
  }),
  charm({
    id: 'kin', name: '동색부', seal: '동', kind: LOVE, opener: true,
    text: (l) => `배수에 이은 구슬과 기운이 같은 부적 장수의 [${1 + l}배]를 곱해요.`,
    effect: { op: 'times', value: (c) => Math.max(1, (1 + c.level) * c.charmKinds.filter((k) => k === c.kind).length) },
  }),
  // Wealth: earn, hoard or spend.
  charm({
    id: 'purse', name: '돈줄부', seal: '돈', kind: WEALTH,
    text: (l) => `재물 구슬을 이으면 엽전을 [${1 + l}개] 얻어요.`,
    effect: { op: 'coins', value: (c) => (c.kind === WEALTH ? 1 + c.level : 0) },
  }),
  charm({
    id: 'fortune', name: '복전부', seal: '복', kind: WEALTH, opener: true,
    text: (l) => `가진 엽전 1개당 점수를 [${5 * l}] 더해요.`,
    effect: { op: 'points', value: (c) => 5 * c.level * c.coins },
  }),
  charm({
    id: 'granary', name: '만석부', seal: '만', kind: WEALTH,
    text: (l) => `엽전이 15개면 배수에 ${times(1 + l)} 곱하고, 15개 늘 때마다 [${l}]씩 더 크게 곱해요.`,
    effect: { op: 'times', value: (c) => 1 + c.level * Math.floor(c.coins / 15) },
  }),
  charm({
    id: 'spender', name: '통큰부', seal: '통', kind: WEALTH,
    text: (l) => `이 밤에 쓴 엽전 1개당 배수를 [${l}] 더해요.`,
    effect: { op: 'mult', value: (c) => c.level * c.spent },
  }),
  // Study: make other charms fire again, and gain from it.
  charm({
    id: 'echo', name: '메아리부', seal: '메', kind: STUDY,
    text: (l) => `오른쪽 부적을 한 번 더 발동하고, 배수를 [${2 * l}] 더해요.`,
    effect: { op: 'again', mult: (level) => 2 * level, target: (slot) => slot + 1 },
  }),
  charm({
    id: 'shadow', name: '그림자부', seal: '그', kind: STUDY,
    text: (l) => `맨 왼쪽 부적을 한 번 더 발동하고, 배수를 [${2 * l}] 더해요.`,
    effect: { op: 'again', mult: (level) => 2 * level, target: () => 0 },
  }),
  charm({
    id: 'scholar', name: '장원부', seal: '장', kind: STUDY, opener: true, shows: 'mult',
    text: (l) => `공부 구슬을 이을 때마다 [${3 * l}]씩 자라고, 자란 만큼 배수를 더해요.`,
    grow: (c) => (c.kind === STUDY ? 3 * c.level : 0),
    effect: { op: 'mult', value: (c) => c.value },
  }),
  charm({
    id: 'snowball', name: '눈덩이부', seal: '눈', kind: STUDY,
    text: (l) => `이번 수에 앞서 부적이 발동한 횟수 1번당 배수를 [${3 * l}] 더해요.`,
    effect: { op: 'mult', value: (c) => 3 * c.level * c.fired },
  }),
  // Health: long chains.
  charm({
    id: 'long', name: '장수부', seal: '수', kind: HEALTH,
    text: (l) => `구슬을 7개 이상 이으면 배수에 ${times(2 + l)} 곱해요.`,
    effect: { op: 'times', value: (c) => (c.count >= 7 ? 2 + c.level : 1) },
  }),
  charm({
    id: 'beyond', name: '뒷심부', seal: '뒷', kind: HEALTH, opener: true,
    text: (l) => `3개를 넘겨 이은 구슬 1개당 배수를 [${3 * l}] 더해요.`,
    effect: { op: 'mult', value: (c) => 3 * c.level * (c.count - 3) },
  }),
  charm({
    id: 'bridge', name: '다리부', seal: '다', kind: HEALTH, opener: true, bridges: true,
    text: (l) => `건강 구슬이 모든 기운과 이어지고, 건강 구슬 1개당 점수를 [${10 * l}] 더해요.`,
    effect: { op: 'points', value: (c) => 10 * c.level * c.health },
  }),
  // Ward: let the spirit come close.
  charm({
    id: 'brink', name: '벼랑부', seal: '벼', kind: WARD,
    text: (l) => `귀신이 대문 한 걸음 앞이면 배수에 ${times(3 + l)} 곱해요.`,
    effect: { op: 'times', value: (c) => (c.steps === 1 ? 3 + c.level : 1) },
  }),
  charm({
    id: 'patience', name: '기다림부', seal: '기', kind: WARD,
    text: (l) => `귀신이 다가온 걸음 하나당 배수를 [${3 * l}] 더해요.`,
    effect: { op: 'mult', value: (c) => 3 * c.level * c.taken },
  }),
  charm({
    id: 'nerve', name: '배짱부', seal: '배', kind: WARD, start: 2, growOnLastStep: true, shows: 'times',
    text: (l) => `한 걸음 앞에서 귀신을 쫓을 때마다 [${l}]씩 자라고, 자란 만큼 배수에 곱해요.`,
    effect: { op: 'times', value: (c) => c.value },
  }),
];

export const CHARM_BY_ID: Readonly<Record<string, CharmDef>> = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

/** Pairs that make something outsized together. They have no rule of their own: they are pointed out at the stall and cheered when they first fire together. */
export const PAIRS: readonly { ids: readonly [string, string]; name: string }[] = [
  { ids: ['brink', 'echo'], name: '벼랑 끝 메아리' },
  { ids: ['brink', 'shadow'], name: '벼랑 끝 그림자' },
  { ids: ['brink', 'patience'], name: '기다린 한 방' },
  { ids: ['brink', 'nerve'], name: '배짱 승부' },
  { ids: ['nerve', 'shadow'], name: '두 배짱' },
  { ids: ['devoted', 'dye'], name: '물든 마음' },
  { ids: ['tie', 'kin'], name: '천생연분' },
  { ids: ['devoted', 'echo'], name: '메아리치는 마음' },
  { ids: ['bridge', 'long'], name: '긴 다리' },
  { ids: ['bridge', 'beyond'], name: '끝없는 다리' },
  { ids: ['long', 'echo'], name: '길게 울림' },
  { ids: ['purse', 'granary'], name: '만석꾼' },
  { ids: ['fortune', 'granary'], name: '돈벼락' },
  { ids: ['purse', 'spender'], name: '큰손' },
  { ids: ['granary', 'echo'], name: '돈 울림' },
  { ids: ['scholar', 'echo'], name: '글 읽는 소리' },
  { ids: ['snowball', 'shadow'], name: '구르는 눈덩이' },
  { ids: ['snowball', 'echo'], name: '눈사태' },
];
export const matesOf = (id: string): string[] => PAIRS.filter((p) => p.ids.includes(id)).map((p) => p.ids[p.ids[0] === id ? 1 : 0]);
