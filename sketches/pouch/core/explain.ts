import { active, fight } from './fight';
import { board, find, isOpen } from './pouch';
import { ROUNDS, SIZE, SPECS } from './specs';
import type { Result, Run } from './types';

const LUCKS = ['연애', '재물', '공부', '건강', '액막이'] as const;
export const luckName = (l: number): string => LUCKS[l]!;
const closed = (word: string): boolean => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
export const topic = (word: string): string => word + (closed(word) ? '은' : '는');

export interface Why {
  /** One or two plain sentences. */
  lines: string[];
  /** The items the sentences are about. */
  marked: number[];
}

/** Why a round was lost: how close it was, and what in the pouch did the least. */
export function explain(run: Run, result: Result = fight(run)): Why {
  const { foe } = ROUNDS[run.round]!;
  const how = result.lantern <= 0 ? `등불이 ${(result.time / 10).toFixed(0)}초 만에 꺼졌어요. 액은 ${result.hp} 남았어요.` : `달이 질 때까지 액이 ${result.hp} 남았어요.`;
  const crew = active(run);
  const share = (id: number) => result.shares.find((s) => s.id === id)!;
  const name = (id: number): string => SPECS[find(run, id)!.kind].name;
  const same = (ids: number[]): number[] => ids.filter((id) => name(id) === name(ids[0]!));
  const about = (ids: number[], tell: (name: string) => string): Why => {
    const marked = same(ids);
    return { lines: [how, tell(topic(name(marked[0]!)))], marked };
  };
  const pick = (test: (a: (typeof crew)[number]) => boolean): number[] => crew.filter(test).map((a) => a.item.id);

  const immune = pick((a) => share(a.item.id).immune > 0);
  if (immune.length) return about(immune, (n) => `${n} ${luckName(foe.immune!)} 물건이라 이 액에 하나도 안 통했어요.`);
  const bounced = pick((a) => share(a.item.id).bounced > 0 && share(a.item.id).harm === 0);
  if (bounced.length) return about(bounced, (n) => `${n} ${foe.shell}보다 약해서 껍질에 모두 튕겼어요.`);
  const lonely = pick((a) => SPECS[a.item.kind].effect.type === 'help' && share(a.item.id).helped === 0);
  if (lonely.length) return about(lonely, (n) => `${n} 화살표 옆에 도울 물건이 없어서 한 번도 못 도왔어요.`);
  if (!crew.some((a) => ['hit', 'counter'].includes(SPECS[a.item.kind].effect.type))) return { lines: [how, '액을 때리는 물건이 주머니에 없었어요.'], marked: [] };
  const guards = pick((a) => ['shield', 'weaken', 'slow', 'stun'].includes(SPECS[a.item.kind].effect.type));
  if (result.lantern <= 0 && !guards.length) return { lines: [how, '등불을 지켜 줄 물건이 주머니에 없었어요.'], marked: [] };
  const now = board(run);
  let empty = 0;
  for (let c = 0; c < SIZE * SIZE; c++) if (isOpen(run.round, c % SIZE, Math.floor(c / SIZE)) && now[c] === undefined) empty++;
  if (empty > 1 && run.items.some((i) => run.at[i.id] === undefined)) return { lines: [how, `주머니가 ${empty}칸 비어 있었어요.`], marked: [] };
  const idle = pick((a) => share(a.item.id).harm + share(a.item.id).guard < 0.5);
  if (idle.length) return about(idle, (n) => `${n} 이번 싸움에서 한 일이 없어요.`);
  const wasted = foe.cap === undefined ? [] : pick((a) => SPECS[a.item.kind].effect.type === 'hit' && a.n >= foe.cap! * 2);
  if (wasted.length) return about(wasted, (n) => `${n} 세게 때려도 한 번에 ${foe.cap}까지만 닿았어요.`);
  if (result.lantern >= 20 && guards.length > 1) return { lines: [how, `등불은 ${result.lantern} 남았어요. 지키는 물건이 많고 때리는 물건이 모자랐어요.`], marked: guards };
  // Per cell, so that a small item is not blamed for being small.
  const worth = (id: number): number => (share(id).harm + share(id).guard) / SPECS[find(run, id)!.kind].shape.length;
  const least = crew.map((a) => a.item.id).sort((a, b) => worth(a) - worth(b))[0]!;
  const s = share(least);
  return about([least], (n) => `${n} 자리에 비해 제일 적게 했어요. ${s.harm >= s.guard ? `때린 건 ${Math.round(s.harm)}` : `막은 건 ${Math.round(s.guard)}`}뿐이에요.`);
}
