import { KINDS, NIGHTS, pairName, worstLeak, type Kind, type Loss, type NightReport } from '../core';

const LANES = ['왼쪽', '가운데', '오른쪽'];
/** The lanes with their particles: subject, object, direction. */
const LANE_IS = ['왼쪽이', '가운데가', '오른쪽이'];
const LANE_OF = ['왼쪽을', '가운데를', '오른쪽을'];
const LANE_TO = ['왼쪽으로', '가운데로', '오른쪽으로'];
const LUCK_OF = ['연애를', '재물을', '공부를', '건강을', '액막이를'];
const DAYS = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '마지막'];
const ROWS = ['처마', '창', '문'];
export const where = (place: number): string => `${LANES[place % 3]} ${ROWS[Math.floor(place / 3)]}`;
const names = (kinds: readonly Kind[]): string => kinds.map((k) => KINDS[k]).join(', ');

export const S = {
  day: (n: number) => (n === NIGHTS ? '마지막 밤' : `${DAYS[n - 1]} 밤`),
  guards: (kind: Kind, n: number) => `${KINDS[kind]} 부적 ${n}장이 닿아요`,
  start: '밤 시작',
  hints: ['부적을 한 장 골라 집에 붙여요', '붙인 부적 바로 옆에 붙이면 짝이 돼요', '붙여 둔 부적도 마음대로 옮길 수 있어요'],
  choose: '한 장을 골라 붙여요',
  put: '빛나는 자리에 붙여요',
  ready: '더 옮겨도 되고, 바로 밤을 시작해도 돼요',
  pair: (kinds: readonly Kind[]) => `${pairName(kinds)}! ${KINDS[kinds[0]!]}·${KINDS[kinds[1]!]} 액을 한꺼번에 쓸어요`,
  double: (kind: Kind) => `${KINDS[kind]} 두 배! 둘 다 두 배로 세져요`,
  one: (kind: Kind) => `빛나는 칸의 ${KINDS[kind]} 액을 막아요`,
  faster: '집을 누르면 빨라져요',
  chain: (n: number) => `${n}연쇄`,
  next: '다음 날',
  /** The one line after a night. */
  after: (r: NightReport): string => {
    const leak = worstLeak(r);
    if (!leak) return '하나도 못 들어왔어요!';
    if (!r.broken.length) return '조금 새어 들었지만 문이 버텼어요';
    const lanes = r.broken.map((l, i) => (i === r.broken.length - 1 ? LANE_IS[l] : LANES[l])).join('·');
    return `${lanes} 뚫려 등불 ${r.broken.length}개가 꺼졌어요`;
  },
  afterNote: (r: NightReport): string => {
    const leak = worstLeak(r);
    return leak && r.broken.length ? `가장 많이 들어온 건 ${LANES[leak.lane]}의 ${KINDS[leak.kind]} 액 ${leak.count}개예요` : `문은 길마다 둘까지 막아 줘요`;
  },
  lost: '등불이 모두 꺼졌어요',
  /** Two short lines: where, what and who was guarding; then what was idle and what would have held. */
  loss: (e: Loss): string[] => {
    const luck = KINDS[e.kind];
    const others = e.guards.filter((k) => k !== e.kind);
    const missing = `${luck} 부적은 ${e.elsewhere ? '다른 쪽만 지켰어요' : '한 장도 없었어요'}`;
    const guard = e.own
      ? `${LANE_OF[e.lane]} 지킨 ${luck} 부적 ${e.own}장으로는 모자랐어요.`
      : others.length ? `${LANE_OF[e.lane]} 지킨 건 ${names(others)} 부적뿐이고, ${missing}.` : `${LANE_OF[e.lane]} 지킨 부적이 없었어요.`;
    const weak = e.weakest.places.length > 1
      ? `${pairName(e.weakest.kinds)} 짝은 한 번도 못 터졌어요.`
      : `가장 한가했던 건 ${where(e.weakest.places[0]!)}의 ${KINDS[e.weakest.kinds[0]!]} 부적이에요.`;
    const fix = !e.fix
      ? '이 부적들로는 어려웠어요. 다른 짝을 모아 봐요.'
      : e.fix.type === 'one'
        ? `${where(e.fix.from)}의 ${KINDS[e.fix.kind]} 부적을 ${where(e.fix.to)}으로 옮겼다면 이 밤은 막을 수 있었어요.`.replace('처마으로', '처마로')
      : e.fix.type === 'move'
        ? '같은 부적도 짝을 바꿔 붙였다면 이 밤은 막을 수 있었어요.'
        : `${DAYS[e.fix.night - 1]} 날 ${KINDS[e.fix.had]} 대신 ${LUCK_OF[e.fix.take]} 골랐다면 이 밤은 막을 수 있었어요.`;
    return [`${LANE_TO[e.lane]} ${luck} 액 ${e.count}개가 들어왔어요. ${guard}`, `${weak} ${fix}`];
  },
  through: '여기로 들어왔어요',
  idle: '가장 한가',
  won: '일곱 밤을 다 지켰어요',
  wonNote: (best: string | null, n: number) => (best ? `액은 연에 실려 날아갔어요. 가장 많이 터진 짝은 ${best}, ${n}번이에요.` : '액은 연에 실려 날아갔어요.'),
  retry: '같은 밤 다시',
  fresh: '새 판',
  sound: '소리',
  offer: (kind: Kind) => `${KINDS[kind]} 부적`,
};
