import type { ActionError, Miss, Op } from '../core';

const n = (value: number): string => value.toLocaleString('en-US');
const KINDS = ['연애', '재물', '공부', '건강', '액막이'];
/** 을 or 를, by the last syllable. */
const object = (word: string): string => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를');
const amount = (op: Op, v: number): string => (op === 'again' ? '한 번 더' : op === 'bridge' ? '함께' : `${op === 'times' ? '×' : '+'}${n(v)}`);
const BOX: Record<Op, string> = { points: '점수', mult: '배수', times: '배수', coins: '엽전', again: '', bridge: '' };
const effect = (op: Op, v: number): string => `${BOX[op]} ${amount(op, v)}`.trim();

/** Every text the player sees, apart from charm and spirit names in `content/`. */
export const S = {
  number: n,
  title: '액땜 부적함',
  subtitle: '부적함 아홉 칸을 엮어서 한 수에 크게 터뜨려요.',
  kinds: KINDS,
  /** The two ways to play; everything but the orbs is the same. */
  modes: {
    hand: { name: '손에 든 기운 내기', line: '기운을 골라 내요. 지금 낼지, 모아서 낼지 정해요.' },
    watch: { name: '지켜보기', line: '나갈 순서를 보고 부적을 놓은 뒤 지켜봐요.' },
  },
  pickMode: '두 가지로 놀 수 있어요',
  otherMode: (name: string) => `${name}로 새 밤`,
  how: {
    hand: [
      '기운 하나를 누르면 결과가 보여요. 한 번 더 누르면 그 기운을 모두 내요.',
      '안 낸 구슬은 남아요. 모아 내면 세지만 귀신이 한 걸음씩 와요.',
    ],
    watch: [
      '나갈 구슬과 순서가 다 보여요. 부적함을 맞게 놓고 시작을 눌러요.',
      '시작하면 귀신이 갈 때까지 지켜봐요.',
    ],
    both: [
      '부적은 윗줄 왼쪽부터 하나씩 발동해요. 끌어서 자리를 바꿔요.',
      '점수 × 배수만큼 귀신의 액이 깎여요. 대문에 닿기 전에 다 깎아요.',
      '귀신을 쫓으면 새 부적을 골라요. 또 받으면 숫자가 커져요.',
    ],
  },
  close: '닫기',
  help: '노는 방법 보기',
  mute: '소리 끄기',
  unmute: '소리 켜기',
  coins: '엽전',

  steps: (left: number) => `대문까지 ${left}걸음`,
  lastStep: '이번 수가 마지막!',
  luck: '액',
  next: (name: string, luck: number) => `다음 ${name} ${n(luck)}`,
  noNext: '이 귀신만 쫓으면 닭이 울어요',
  leader: '우두머리',

  points: '점수',
  mult: '배수',
  result: '결과',
  emptyCell: (nth: number) => `빈칸 ${nth}`,
  hintPlay: '기운을 눌러 보고, 한 번 더 눌러 내요',
  hintOrder: '부적은 윗줄 왼쪽부터 발동해요',
  hintMove: '옮길 칸을 눌러요 · 또 누르면 자세히',
  nextOrbs: '다음',
  play: '내기',
  banishes: '쫓음!',
  cluster: (kind: string, count: number, total: number) => `${kind} ${count}개, ${n(total)}`,
  watch: {
    start: '시작',
    order: '이 순서로 나가요. 부적함을 맞춰요',
    running: (nth: number) => `${nth}걸음째`,
    nth: (nth: number) => `${nth}걸음`,
    next: '나갈 순서',
    ready: '자리 잡으러 가기',
  },
  linking: (count: number, kind: string) => `${kind} ${count}개`,
  willBanish: '내면 쫓아내요!',
  willLeave: (left: number) => `내면 남은 액 ${n(left)}`,
  willLose: '이대로 내면 대문에 닿아요!',

  amount,
  effect,
  box: BOX,
  growing: (box: string) => `${box} ▲`,
  /** Puts the effect at the end of a sentence on its own line, for narrow cards. */
  split: (text: string) => text.replace(/ (\S+ [+×][\d,]+)$/, '\n$1'),
  /** Short captions under the pictograms on a slip. */
  trigger: {
    each: '1개당', goes: '나가면', atLeast: '이상이면', same: '같은 기운', have: '있으면', last: '한 걸음 앞',
    step: '1걸음당', bridge: '함께 나감', right: '오른쪽을', below: '아래를', above: '위가 발동', touch: '옆 1장당', gaps: '옆 빈칸당', line: '3칸 차면',
  },
  prev: '직전',
  /** Why a slip stays quiet for the chosen luck. */
  miss: (m: Miss): string => {
    switch (m.why) {
      case 'luck': return `${KINDS[m.kind]} 아님`;
      case 'count': return `${m.need}개 필요\n지금 ${m.have}`;
      case 'coins': return m.have ? `엽전 ${m.need}개\n지금 ${m.have}` : '엽전 없음';
      case 'same': return m.prev === null ? '직전 수 없음' : `직전은 ${KINDS[m.prev]}`;
      case 'last': return '한 걸음\n앞일 때';
      case 'steps': return '아직\n안 걸었음';
      case 'right': return '오른쪽에\n부적 없음';
      case 'below': return '아래에\n부적 없음';
      case 'above': return '위에\n부적 없음';
      case 'quiet': return '가리킨 곳\n발동 안 함';
      case 'touch': return '맞닿은\n부적 없음';
      case 'gaps': return '맞닿은\n빈칸 없음';
      case 'line': return `3칸 필요\n지금 ${m.have}`;
      case 'bridge': return '함께 나갈\n건강 없음';
    }
  },
  /** The arithmetic of one firing, left of the equals sign first. */
  why: {
    orbs: (kind: number, units: number, a: number, to: string) => `${KINDS[kind]} ${units}개 × ${n(a)} = ${to}`,
    luck: (kind: number, to: string) => `${KINDS[kind]} 나감 → ${to}`,
    every: (units: number, a: number, to: string) => `구슬 ${units}개 × ${n(a)} = ${to}`,
    count: (count: number, min: number, to: string) => `${count}개 나감 (${min}개 이상) → ${to}`,
    same: (kind: number, to: string) => `직전도 ${KINDS[kind]} → ${to}`,
    coins: (units: number, a: number, to: string) => `엽전 ${units}개 × ${n(a)} = ${to}`,
    rich: (have: number, min: number, to: string) => `엽전 ${have}개 (${min}개 이상) → ${to}`,
    last: (to: string) => `대문 한 걸음 앞 → ${to}`,
    steps: (units: number, a: number, to: string) => `귀신이 온 걸음 ${units} × ${n(a)} = ${to}`,
    right: (name: string) => `오른쪽 ${object(name)} 한 번 더!`,
    below: (name: string) => `아래 ${object(name)} 한 번 더!`,
    above: (name: string, to: string) => `위 ${name} 발동 → ${to}`,
    touch: (units: number, a: number, to: string) => `맞닿은 부적 ${units}장 × ${n(a)} = ${to}`,
    gaps: (units: number, a: number, to: string) => `맞닿은 빈칸 ${units}칸 × ${n(a)} = ${to}`,
    line: (to: string) => `가로줄 3칸 다 참 → ${to}`,
    bridge: (units: number) => `건강 ${units}개가 함께 나가요`,
    via: (name: string, text: string) => `↻ ${name}: ${text}`,
  },
  example: {
    orbs: (kind: number, units: number, to: string) => `${KINDS[kind]} ${units}개를 내면 ${to}`,
    every: (units: number, to: string) => `구슬 ${units}개를 내면 ${to}`,
    coins: (units: number, to: string) => `엽전이 ${units}개면 ${to}`,
    steps: (units: number, to: string) => `${units}걸음 왔으면 ${to}`,
    touch: (units: number, to: string) => `${units}장과 맞닿으면 ${to}`,
    gaps: (units: number, to: string) => `빈칸 ${units}칸과 맞닿으면 ${to}`,
    times: (a: number) => `배수 5 → ${n(5 * a)}`,
    sum: (a: number) => `배수 5 → ${n(5 + a)}`,
    again: '×3이면 ×3을 두 번',
    bridge: '연애 2 + 건강 2 = 4개',
  },
  grows: (by: number) => `쓸 때마다 +${by} 커져요`,
  info: {
    now: '지금 숫자',
    base: '처음',
    level: (l: number) => `또 받아서 ${l}단`,
    grown: '쓰면서 자람',
  },
  explain: {
    title: '방금 수 풀이',
    recall: (total: number) => `방금 수 ${n(total)} · 풀이 보기 ›`,
    step: (nth: number, of: number) => `${nth} / ${of}`,
    earlier: '앞 수',
    later: '다음 수',
    base: (count: number) => `기본: 구슬 ${count}개 × 10`,
    quiet: '쉰 부적',
  },
  repeat: (times: number) => `${times}번 발동`,
  pairFired: (a: string, b: string) => `찰떡! ${a} + ${b}`,
  grew: (op: Op, from: number, to: number) => `${amount(op, from)} → ${amount(op, to)}`,
  hits: (count: number) => `${count}연타`,
  banished: '쫓아냈어요!',
  over: (times: number) => `액의 ${n(times)}배!`,
  gotCoins: (v: number) => `엽전 +${v}`,
  levelUp: (op: Op, from: number, to: number) => `${effect(op, from)} → ${amount(op, to)}`,

  stall: {
    opening: '밤을 함께할 첫 부적을 골라요',
    free: '부적 좌판 · 한 장은 공짜예요',
    more: (price: number) => `더 가져가려면 한 장에 엽전 ${price}개`,
    empty: '좌판이 비었어요',
    freeTag: '공짜',
    price: (v: number) => `엽전 ${v}`,
    taken: '가져감',
    upgrade: (from: string, to: string) => `또! ${from} → ${to}`,
    mates: (names: string[]) => `${names.join(', ')}와 찰떡`,
    impact: (from: number, to: number, reorder: boolean) => `방금 수라면${reorder ? ' 최대' : ''}\n${n(from)} → ${n(to)}`,
    replace: (name: string) => `${name} 대신 내보낼 부적을 위에서 눌러요`,
    confirm: (out: string, into: string) => `${out}를 내보내고 ${into} 넣기`,
    back: '다시 고르기',
    reroll: (cost: number) => `다시 펼치기 · 엽전 ${cost}`,
    leave: '귀신 맞으러 가기',
    leaveFree: (coins: number) => `안 받고 가기 · 엽전 +${coins}`,
  },
  slip: (name: string, text: string) => `${name}. ${text}`,

  lostTitle: '대문이 열렸어요',
  lostText: (watch: string, nth: number, name: string) => `${watch}, ${nth}번째 귀신 ${name}`,
  lostLeft: (left: number) => `남은 액 ${n(left)}`,
  wonTitle: '꼬끼오! 닭이 울었어요',
  wonText: '아홉 귀신을 모두 쫓고 아침을 맞았어요.',
  best: '가장 크게 터진 수',
  bestDetail: (kind: string, count: number, points: number, mult: number) => `${kind} ${count}개 · ${n(points)} × ${n(mult)}`,
  finalRow: '마지막 부적함',
  newNight: '새로운 밤',
  sameNight: '같은 밤 다시',

  errors: {
    'not-now': '지금은 할 수 없어요',
    'no-orbs': '그 기운 구슬이 없어요',
    'bad-slot': '내보낼 부적을 먼저 골라요',
    'no-coins': '엽전이 모자라요',
  } satisfies Record<ActionError, string>,
};
