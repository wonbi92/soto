import type { ActionError, CharmId, FailReason, Rules } from '../core';

/** Every text the player sees. */
export const WATCH_NAMES = ['초경', '이경', '삼경'];

/** One letter per charm for the narrow paper slips, by kind of luck. */
export const CHARM_MARK: Record<CharmId, string> = { love: '연', wealth: '재', study: '공', health: '건', ward: '액' };

export const S = {
  title: '액땜게임',
  subtitle: '줄을 채워 귀신을 쫓고, 닭이 울 때까지 대문을 지켜요.',
  close: '닫기',
  back: '뒤로',

  list: {
    heading: '밤 고르기',
    resume: (night: string) => `${night} 이어서 하기`,
    summary: (watches: number, target: number, charms: number) =>
      `고비 ${watches}개 · 귀신 ${target}마리${charms > 0 ? ` · 부적 ${charms}장` : ''}`,
    cleared: '넘긴 밤',
    help: '노는 방법',
    lab: '실험 패널',
    labOn: (count: number) => `실험 패널 (${count}개 바꿈)`,
  },

  prep: {
    watches: '고비마다 쫓을 귀신',
    target: (count: number) => `${count}마리`,
    spirits: '오는 귀신',
    speed: (period: number) => (period === 1 ? '매 턴 한 칸' : `${period}턴에 한 칸`),
    charms: '나올 수 있는 부적',
    noCharms: '이 밤에는 부적이 나오지 않아요.',
    oneWatch: '고비가 하나뿐이라 부적을 고를 일이 없어요.',
    charmCount: (count: number, times: string) => `부적 ${count}장을 골라요: ${times}`,
    atStart: '시작할 때',
    after: (watch: string) => `${watch} 뒤`,
    standing: (kinds: string) => `시작할 때 판에 이미 ${kinds}가 서 있어요.`,
    standingKind: (name: string, count: number) => `${name} ${count}마리`,
    board: (rows: number, cols: number) => `판 크기: 가로 ${cols}칸, 세로 ${rows}칸`,
    lab: (count: number) => `실험 패널에서 바꾼 규칙 ${count}개가 적용돼요.`,
    replaces: (night: string) => `시작하면 하던 판(${night})은 사라져요.`,
    start: '밤 시작',
  },

  hud: {
    menu: '메뉴',
    coins: '엽전',
    undo: '되돌리기',
    gauge: '액땜',
    next: '다음 손패',
    noFit: '자리 없음',
    turns: (n: number) => `${n}턴`,
    frozen: (n: number) => `멈춤${n}`,
    owned: '가진 부적',
    more: (n: number) => `+${n}`,
    banishMark: '쫓음',
  },

  gate: {
    name: '대문',
    shield: (n: number) => `보호막 ${n}칸`,
    noShield: '보호막 없음',
    danger: '다음 수에 귀신이 대문을 넘어요!',
    dangerShield: '다음 수에 보호막이 막아요',
  },

  float: {
    trap: '덫!',
    gauge: '액땜!',
    broken: '블록 부서짐',
    shieldUp: '보호막 +1',
    shieldUsed: '보호막이 막았어요',
    coins: (n: number) => `엽전 +${n}`,
    combo: (n: number) => `${n}줄!`,
    delayed: '한 턴 늦게 와요',
    gaugeFull: '액땜 준비!',
    push: '귀신을 밀어냈어요',
    linked: '함께 발동!',
    sweep: (n: number) => `한꺼번에 ${n}마리!`,
    gauge3: (n: number) => `액땜 +${n}`,
  },

  combo: {
    heading: '부적 조합',
    inPlay: '이 밤의 부적 조합',
    single: '이 밤에는 부적을 1장만 받아서, 아래 조합은 아직 쓸 일이 없어요.',
    sweep: '한 줄만 지워도 멈춘 귀신까지 쫓음',
    gauge: '액땜 +3',
    card: (other: string, gain: string) => `${other}와 함께면 ${gain}`,
    linked: (names: string) => `${names}와 이어져 함께 발동`,
    legend: (marks: string) => `초록 화살표는 이미 붙인 부적(${marks})과 이어지는 줄이에요.`,
    nowLinked: (names: string) => `지금 ${names}와 이어져 있어요.`,
  },

  preview: {
    fires: '발동',
    freeze: (n: number) => `멈춤 ${n}마리`,
    banish: (n: number) => `쫓음 ${n}마리`,
    gauge: (n: number) => `액땜 +${n}`,
  },

  line: {
    gaugeTitle: '비울 줄의 화살표를 눌러요',
    gaugeHint: '그 줄의 블록과 귀신이 모두 사라져요. 턴은 지나지 않아요.',
    cancel: '취소',
    charmTitle: (charm: string) => `${charm}, 어느 줄에 붙일까요?`,
    charmHint: '줄 끝의 화살표를 눌러요. 그 줄을 지울 때마다 발동해요.',
    chosen: (axis: 'row' | 'col', n: number) => (axis === 'row' ? `위에서 ${n}번째 가로줄` : `왼쪽에서 ${n}번째 세로줄`),
    attach: '여기에 붙이기',
    other: '다른 부적',
  },

  pick: {
    passed: (watch: string) => `${watch}을 넘겼어요`,
    next: (watch: string, target: number) => `이제 ${watch}: 귀신 ${target}마리`,
    opening: '밤을 시작하기 전에',
    choose: '부적 한 장을 골라요',
    nth: (n: number, all: number) => `${all}장 중 ${n}번째`,
    reroll: (cost: number) => `다시 뽑기 (엽전 ${cost})`,
    coins: (n: number) => `엽전 ${n}개`,
    whenLine: '붙인 줄을 지우면',
    whenAny: '아무 줄이나 지우면',
  },

  watchStart: (watch: string, target: number) => `${watch} 시작 · 귀신 ${target}마리`,

  fail: {
    title: { gate: '귀신이 대문을 넘었어요', stuck: '놓을 자리가 없어요' } satisfies Record<FailReason, string>,
    body: {
      gate: '맨 아랫줄 귀신이 한 칸 더 내려왔어요.',
      stuck: '남은 조각이 들어갈 자리가 없어요.',
    } satisfies Record<FailReason, string>,
    left: (watch: string, n: number) => `${watch} 목표까지 ${n}마리`,
    leftAll: (n: number) => `닭이 울 때까지 ${n}마리`,
    continue: '광고 보고 이어하기',
    continueNote: '(아직 광고 없이 바로 이어져요)',
    gives: {
      gate: '대문 앞 귀신을 위로 밀어내요.',
      stuck: '가장 많이 찬 줄 2개를 비워요.',
    } satisfies Record<FailReason, string>,
    givesGauge: '액땜도 가득 채워요.',
    retry: '이 밤 처음부터',
  },

  win: {
    title: '꼬끼오! 닭이 울었어요',
    body: (night: string) => `${night} · 대문을 끝까지 지켰어요.`,
    banished: '쫓은 귀신',
    turns: '놓은 조각',
    continues: '이어한 횟수',
    charms: '붙인 부적',
    none: '없음',
    count: (n: number) => `${n}마리`,
    pieces: (n: number) => `${n}개`,
    times: (n: number) => `${n}번`,
    next: '다음 밤으로',
    again: '이 밤 다시 하기',
    list: '밤 목록',
  },

  menu: {
    title: '메뉴',
    resume: '계속하기',
    restart: '이 밤 처음부터',
    list: '밤 목록으로',
    help: '노는 방법',
    lab: '실험 패널',
  },

  help: {
    title: '노는 방법',
    ok: '알겠어요',
    items: [
      ['piece', '아래 조각을 판으로 끌어다 놓아요. 하나 놓을 때마다 1턴이 지나고, 셋을 다 놓으면 새로 받아요.'],
      ['line', '가로줄이나 세로줄이 꽉 차면 지워져요. 귀신이 있는 칸도 채워진 칸이라, 나머지만 메우면 그 귀신이 쫓겨나요.'],
      ['spirit', '귀신의 빨간 숫자는 몇 턴 뒤 한 칸 내려오는지예요. 1이면 이번 수 뒤에 내려와요.'],
      ['gate', '귀신이 맨 아래 대문을 넘으면 져요. 조각을 놓을 자리가 없어도 져요.'],
      ['charm', '고비를 넘기면 부적을 골라 줄 하나에 붙여요. 그 줄을 지울 때마다 부적이 발동해요.'],
      ['gauge', '귀신이 블록을 부수면 액땜이 차요. 가득 차면 원하는 줄 하나를 그냥 비울 수 있어요.'],
    ] as [string, string][],
  },

  lab: {
    title: '실험 패널',
    intro: '바꾼 값은 밤을 새로 시작할 때 적용돼요. 밤마다 따로 정해 둔 규칙도 있는데, 여기서 바꾸면 그 값 대신 쓰여요.',
    nightSets: (list: string) => `밤 설정: ${list}`,
    thisNight: (value: string) => `이 밤이 정한 값: ${value}`,
    varies: '밤마다',
    changed: '바꿈',
    revert: '원래대로',
    reset: '모두 되돌리기',
    restart: '새로 시작',
    running: '지금 판에 적용된 규칙',
    on: '켬',
    off: '끔',
    more: '늘리기',
    less: '줄이기',
  },

  resumed: '하던 판을 이어서 열었어요',
  undone: '한 수 되돌렸어요',
  crashed: '저장된 판을 열 수 없어 목록으로 돌아왔어요',
};

export const RULE_LABEL: Record<keyof Rules, string> = {
  charmMode: '부적 방식',
  spiritVsBlock: '귀신이 블록을 만나면',
  trap: '덫 (귀신이 채운 줄도 지움)',
  gauge: '액땜 게이지',
  gaugeMax: '액땜이 가득 차는 칸 수',
  rows: '판 세로 칸',
  cols: '판 가로 칸',
  speedBonus: '귀신 속도 (+면 느려짐)',
  targetScale: '목표 귀신 수 배율',
  freeUndos: '무료 되돌리기',
  shieldMax: '보호막 최대',
};

export const RULE_OPTION: { charmMode: Record<Rules['charmMode'], string>; spiritVsBlock: Record<Rules['spiritVsBlock'], string> } = {
  charmMode: { line: '줄에 붙이기', equipped: '아무 줄이나 발동' },
  spiritVsBlock: { break: '부수고 내려옴', wait: '기다림', sidestep: '옆으로 돌아감' },
};

export const ERROR_TEXT: Partial<Record<ActionError, string>> = {
  cannot_place: '여기에는 놓을 수 없어요',
  not_enough_coins: '엽전이 모자라요',
  gauge_not_full: '액땜이 아직 덜 찼어요',
  line_empty: '이미 빈 줄이에요',
  line_taken: '이미 부적이 붙은 줄이에요',
  nothing_to_undo: '되돌릴 수가 없어요',
  no_undos_left: '되돌리기를 다 썼어요',
};
