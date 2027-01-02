import { CRIT, DOUSE, EVO, josa, NIGHTS, TOOLS, wordOf, type Active, type El, type Evo, type Hint, type Kind, type Lack, type Nature, type Pack, type Power, type Result, type Tool, type Trip, type Verdict, type Way, type Who } from '../core';
import type { Job, Look } from './art';
import { PIECES, SPEC } from './now';

export const sec = (n: number): string => (n / 10).toFixed(1);
/** A number for a plate: whole when it is big or whole, else one decimal. */
export const num = (n: number): string => (n >= 10 || Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const LEFT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
/** How many get it. */
const REACH = ['', '한 놈', '둘에', '셋에', '넷에'];

/** One number with its unit in words. */
export interface Plate {
  job: Job | 'zero' | 'evo' | 'crit';
  word: string;
  text: string;
}
/** Short enough for a plate. */
export const EVO_SHORT: Record<Evo, string> = { bonfire: '달집불', whirl: '회오리', carry: '액막이', fine: '고운체', porridge: '팥죽' };
/** The plates of a tool: what it has become, its numbers, its chance of a critical hit. */
export function plates(a: Active, p: Power): Plate[] {
  const { tool, el } = a.thing;
  if (!tool) return [];
  const out: Plate[] = [];
  const hit: Plate | null = p.hit ? { job: 'hurt', word: REACH[p.reach]!, text: num(p.hit) } : null;
  if (a.evo) out.push({ job: 'evo', word: '', text: EVO_SHORT[a.evo] });
  if (hit && TOOLS[tool].hits) out.push(hit);
  if (p.gain) out.push({ job: 'time', word: tool === 'fan' ? '밀기' : tool === 'kite' ? '막기' : a.ice ? '얼림' : '늦춤', text: `${sec(p.gain)}초` });
  if (p.help) out.push({ job: 'help', word: '옆', text: `${p.help}%` });
  if (hit && !TOOLS[tool].hits) out.push(hit);
  if (a.out && el === 'fire') out.push({ job: 'zero', word: '물 옆', text: '불 0' });
  if (a.crit) out.push({ job: 'crit', word: '', text: `크리${a.crit}%` });
  return out;
}
const DOES: Record<Tool, (n: number) => string> = {
  arrow: (n) => `맨 앞 한 놈을 ${n}만큼 맞혀요.`,
  salt: (n) => `앞의 넷에게 ${n}씩 뿌려요.`,
  fan: (n) => `모두를 ${sec(n)}초 뒤로 밀어요.`,
  bell: (n) => `옆 도구를 ${n}% 자주 움직이게 해요.`,
  kite: (n) => `지붕에서 모두를 ${sec(n)}초 막아요.`,
  sieve: (n) => `가장 센 놈이 ${sec(n)}초 동안 구멍을 세요. 그동안 크리티컬이 더 잘 터져요.`,
  bean: (n) => `여섯에게 ${n}씩 흩뿌리고 안개와 껍질을 벗겨요.`,
};
export const DOES_KIND: Record<Kind, string> = { arrow: '앞 한 놈을 세게', salt: '넷에게 조금씩', fan: '모두 뒤로', bell: '옆을 도와요', kite: '지붕에서 막아요', sieve: '센 놈을 붙잡아요', bean: '안개와 껍질을 벗겨요', fire: '더 태워요', water: '늦춰요', wind: '더 자주요', bolt: '껍질을 깨요' };
export const DOES_EVO: Record<Evo, string> = { bonfire: '쓰러지면 옆으로 불이 옮겨붙어요', whirl: '흩어진 무리를 한데 모아요', carry: '붙잡은 액을 아프게 날려 보내요', fine: '센 놈 셋을 한꺼번에 붙잡아요', porridge: '안개와 껍질을 모두 벗기고 늦춰요' };
/** One to three short sentences on what a thing does as it stands. */
export function tells(a: Active): string[] {
  const { tool, el } = a.thing;
  const out: string[] = [];
  if (tool) out.push(`${a.every ? `${sec(a.every)}초마다 ` : ''}${DOES[tool](a.n)}`);
  if (a.evo) out.push(`${DOES_EVO[a.evo]}.`);
  if (a.out) out.push('옆에 물이 있어서 불이 꺼졌어요.');
  else if (el === 'fire') out.push(tool ? `불이 붙어 ${a.extra} 더 태워요.` : '도구에 담으면 불을 붙여요.');
  else if (el === 'water') out.push(tool ? `${sec(a.extra)}초 ${a.ice ? '얼려요' : '늦춰요'}.` : '도구에 담으면 액을 늦춰요.');
  else if (el === 'bolt') out.push(tool ? `벼락이 ${a.extra}만큼 치고 껍질을 다 깨요.` : '도구에 담으면 껍질을 깨요. 크리티컬도 더 자주 터져요.');
  else if (el === 'wind') out.push(!tool ? '도구에 담으면 더 자주 움직여요.' : tool === 'kite' ? '바람을 타고 더 오래 버텨요.' : '바람을 타고 더 자주 움직여요.');
  if (a.crit && tool) out.push(`크리티컬 ${a.crit}%, ${CRIT.times}배로 아파요.`);
  return out;
}

export const WHO: Record<Who, string> = { small: '조무래기', thick: '덩치', chief: '우두머리', piece: '조각' };
export function traits(n: Nature): { look?: Exclude<Look, 'plain'>; text: string }[] {
  const out: { look?: Exclude<Look, 'plain'>; text: string }[] = [];
  if (n.fog) out.push({ look: 'wind', text: `안개 ${n.fog}겹, 바람이 걷어요` });
  if (n.shell) out.push({ look: 'bolt', text: `껍질 ${n.shell}겹, 벼락이 깨요` });
  if (n.icy && n.burning) out.push({ text: '불도 물도 안 통해요' });
  else if (n.icy) out.push({ look: 'fire', text: '불에 두 배로 녹아요' });
  else if (n.burning) out.push({ look: 'water', text: `물에 ${DOUSE}배로 아파요, 불은 안 통해요` });
  if (n.heavy) out.push({ text: '부채에 안 밀려요' });
  if (n.hide) out.push({ text: '단단해서 크리티컬이 아니면 절반만 아파요' });
  return out;
}
/** What a piece is like when it comes over tonight: its one trait, in words. `packs`: those it brings into the night. */
export function pieceTells(piece: number, packs: readonly Pack[]): string {
  const [own, more] = packs as [Pack, Pack?];
  const trait = PIECES[piece]!.trait;
  if (more && (trait === 'swarm' || trait === 'tail')) return `조무래기 ${more.n}마리를 데려와요`;
  return own.fog ? `안개 ${own.fog}겹` : own.shell ? `껍질 ${own.shell}겹` : PIECES[piece]!.gives.far ? '남들보다 빨리 와요' : own.burning ? `물에 ${DOUSE}배, 불은 안 통해요` : traits(own)[0]!.text;
}
/** What the chief loses with it, besides health. */
export function pieceGives(piece: number): string {
  const { gives } = PIECES[piece]!;
  const what = gives.fog ? `안개 ${gives.fog}겹이 걷혀요` : gives.shell ? `껍질 ${gives.shell}겹이 벗겨져요` : gives.icy ? '물이 통해요' : gives.burning ? '불이 통해요' : gives.heavy ? '부채에 밀려요' : gives.far ? '걸음이 느려져요' : `조무래기가 ${gives.small ?? gives.tail}마리 줄어요`;
  return `떼어 내면 ${SPEC.chief.name} 힘이 줄고, ${what}`;
}
export const countText = (off: number): string => `조각 ${PIECES.length}개 중 ${off}개 떼어 냄`;
/** On a lost last night: how much was taken off before. */
export const takenText = (off: number): string => off >= PIECES.length ? '' : off ? `조각 ${LEFT[PIECES.length]} 중 ${LEFT[off]}만 떼어 냈어요` : '떼어 낸 조각이 하나도 없었어요';

/** What is one piece away: "바람 하나면 달집불 · 주머니에 셋". The piece of which most is left is named. */
export function nearText(h: Hint, bag: Record<Kind, number>): { kind: Kind; text: string; left: number } {
  const kind = h.by.reduce((a, b) => (bag[b] > bag[a] ? b : a));
  const left = bag[kind];
  return { kind, left, text: `${wordOf(kind)} 하나면 ${EVO[h.evo]} · ${left ? `주머니에 ${LEFT[left]}` : '주머니엔 없어요'}` };
}

const times = (odds: number): string => `열 번에 ${COUNT[Math.max(1, Math.round(odds * 10))]} 번`;
const often = (odds: number): string => {
  const n = Math.round(odds * 10);
  return n <= 0 ? '이 상으로는 거의 못 이겨요' : n >= 10 ? '이 상은 거의 늘 이겨요' : `이 상은 열 번에 ${COUNT[n]} 번 이겨요`;
};
const PURPOSE: Record<Tool, string> = { arrow: '잡을', salt: '쓸어 낼', fan: '밀어낼', bell: '쫓을', kite: '막을', sieve: '붙잡을', bean: '벗겨 낼' };
/** The first line after a lost night: what one more tool would have changed most. One that lay on the shelf all along is named as that. */
export const lackText = (l: Lack, r: Result, shelved: boolean): string => shelved ? `${josa(wordOf(l.tool), '을', '를')} 선반에 두고 싸웠어요` : `${r.at ? '' : '날이 밝도록 '}${josa(WHO[l.who], '을', '를')} ${l.who !== 'small' && l.tool === 'salt' ? '잡을' : PURPOSE[l.tool]} ${josa(wordOf(l.tool), '이', '가')} 모자랐어요`;
/** The second line, in up to two parts. Each of them has been played out. `odds`: of the table as it lay; `hits`: critical hits that came and that were to be expected. */
export function verdictText(v: Verdict, odds: number, used: boolean, hits: number, due: number, pieces = 0): string[] {
  const now = (pieces ? '조각 없이도 ' : '') + often(odds);
  switch (v.type) {
    case 'bark': return [used ? '삽살개를 다른 때 불렀다면 이겼어요' : '삽살개를 불렀으면 이겼어요', often(odds)];
    case 'call': return [`조각 ${josa(LEFT[v.pieces]!, '을', '를')} 부른 게 벅찼어요`, `조각 없이는 ${times(v.without)} 이겨요`, v.less ? `조각 ${LEFT[v.less.n]}만 부르면 ${times(v.less.odds)} 이겨요` : ''];
    case 'carried': return [`${NIGHTS[v.night]!.name}에 ${PIECES[v.piece]!.name} 조각도 떼어 낼 수 있었어요`, now];
    case 'luck': return [often(odds), hits < due ? '이번엔 크리티컬이 덜 터졌어요' : '이번엔 운이 안 따랐어요'];
    case 'table': return ['같은 물건으로도 이길 수 있어요', now];
    case 'passed': return [`오늘 나온 ${josa(wordOf(v.kind), '이었으면', '였으면')} 이길 수 있었어요`, now];
    case 'draw': return [`이번엔 ${josa(wordOf(v.kind), '이', '가')} 안 나왔어요. 주머니에 ${LEFT[v.left]} 남았어요`, now];
    case 'none': return [now];
  }
}
/** Hints over the roof in the first year, by night. */
export function tipOf(trip: Trip, learnt: boolean, first: boolean): string {
  if (!first) return '';
  return [learnt ? '좋아요! 이제 싸워 봐요' : '소금도 상에 올려 보세요', learnt ? '힘이 남으면 조각을 불러 보세요' : '불을 도구에 담아 보세요', '부채는 모두를 밀어내요', '같은 도구끼리 붙으면 커져요', '방울은 때리는 도구 옆에 놓아요', ''][trip.night]!;
}
export const WAY: Record<Way, string> = { fire: '불로', water: '물로', wind: '바람으로', bolt: '벼락으로', time: '버텨서' };
export const ELS: readonly El[] = ['fire', 'water', 'wind', 'bolt'];
