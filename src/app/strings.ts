const KINDS = ['연애', '재물', '공부', '건강', '액막이'] as const;
const ROOMS = ['첫째 방', '둘째 방', '셋째 방', '넷째 방', '다섯째 방'];
/** Room names in a row; every one ends in 방. */
const rooms = (list: readonly number[], many: boolean): string => (many ? list.map((r) => ROOMS[r]).join(', ').replace(/, ([^,]*)$/, '과 $1') : '집');

export const S = {
  kinds: KINDS,
  room: (r: number, many: boolean) => rooms([r], many),
  level: (n: number) => `${n}판`,
  goal: '불로 태울 액',
  goalNote: '부적만으로는 모자라요. 모자란 만큼 불로 태워요',
  skip: '집을 누르면 빨리 넘어가요',
  short: '부적이 모자란 액',
  enough: '이제 부적이 모자라지 않아요',
  fresh: '새 조합',
  count: (n: number) => `${n}개`,
  book: '조합 수첩',
  bookNote: (n: number) => `${n}/10`,
  unknown: '아직 몰라요',
  chain: (n: number) => `${n}연쇄`,
  first: '불씨',
  light: '불 붙이기',
  onGate: '대문에 올림',
  spent: '다 씀',
  empty: '부적부터 올려요',
  fullLine: '한 줄에 네 장까지예요',
  /** Why a line stops, or does not start. */
  buried: (k: number) => `${KINDS[k]} 액이 아직 안쪽에 있어요`,
  noneHere: (k: number) => `이 방에는 ${KINDS[k]} 액이 없어요`,
  undo: (n: number) => `마지막 줄 되돌리기, ${n}번 남음`,
  undoLong: '마지막 줄 되돌리기',
  undoNote: (n: number) => `${n}번 남았어요`,
  noUndo: '되돌리기를 다 썼어요',
  log: '지금까지 붙인 줄',
  logEmpty: '아직 붙인 줄이 없어요',
  logHead: ['뗀 액', '태운 액'],
  waste: (n: number) => `몫 ${n} 남김`,
  broke: (k: number) => `${KINDS[k]}에서 끊김`,
  weakest: '불이 가장 약했던 줄',
  next: '다음 판',
  won: ['창이 밝아졌어요', '문 앞 등을 켰어요', '방마다 불이 들어왔어요', '위쪽 창도 밝아졌어요', '처마까지 불이 이어져요', '온 집이 환해요'],
  strongest: '가장 센 줄',
  saved: (n: number, best: number) => (n ? `부적 ${n}장이 남았어요${best > n ? ` · 최고 ${best}장` : ''}` : ''),
  left: (n: number, kind: number | null) => `${kind === null ? '' : `${KINDS[kind]} `}액 ${n}개가 남았어요`,
  /** Where the talismans of the colour went that is missing now. */
  lost: (k: number, n: number, at: readonly number[], spent: { cards: number; rooms: readonly number[]; wasted: number }, many: boolean) => {
    const name = KINDS[k];
    if (!spent.cards) return `${rooms(at, many)}에 ${name} 액 ${n}개가 남았는데, ${name} 부적은 처음부터 없어요. 불로만 없앨 수 있어요.`;
    const where = many ? `${rooms(spent.rooms, many)}에서 ` : '';
    return spent.wasted
      ? `${name} 부적 ${spent.cards}장은 ${where}다 썼고, 몫 ${spent.wasted}${josa(spent.wasted)} 남은 채 사라졌어요.${n > spent.wasted ? ` 그래도 모자란 ${n - spent.wasted}개는 불로 태웠어야 해요.` : ''}`
      : `${name} 부적 ${spent.cards}장은 ${where}남김없이 다 썼어요. ${name} 액 ${n}개는 불로 태웠어야 해요.`;
  },
  sealed: (k: number, cards: number, by: number) => `${KINDS[k]} 부적은 ${cards}장 있지만, ${KINDS[k]} 액이 ${KINDS[by]} 액 뒤에 갇혔어요.`,
  retry: '처음부터 다시',
  magpie: '다음엔 까치가 부적 하나를 물어다 줘요',
  brought: '까치가 부적을 가져왔어요',
  settings: '설정',
  sound: '소리',
  soundOn: '소리 켜짐',
  soundOff: '소리 꺼짐',
  restart: '이 판 처음부터',
  pick: '판 고르기',
  wipe: '모두 지우고 1판부터',
  wipeSure: '한 번 더 누르면 지워요',
  close: '닫기',
  finale: '집 한 채를 다 밝혔어요',
  finaleNote: '액은 연에 실려 멀리 날아갔어요',
};
/** 이 or 가 after a number, by how its last digit is read. */
function josa(n: number): string {
  return [2, 4, 5, 9].includes(n % 10) ? '가' : '이';
}
