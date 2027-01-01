import { active, find, links } from './board';
import { fight } from './fight';
import { near } from './keepers';
import { NIGHT } from './specs';
import { EL, josa, nameOf } from './names';
import type { Active, Keeper, Result, Run } from './types';

const BY: Record<Keeper, { not: string; would: string; idle: string }> = {
  dog: { not: '삽살개가 안 짖었어요', would: '짖었으면', idle: '너무 일찍 짖어서 액이 그대로였어요' },
  magpie: { not: '까치가 안 울었어요', would: '울었으면', idle: '까치가 울 때는 다 빗나가거나 튕겼어요' },
  tiger: { not: '호랑이가 안 울었어요', would: '울었으면', idle: '호랑이가 우는 동안 맞은 게 없었어요' },
};
/** After a loss: whether the skill was left unused or did nothing, and whether another moment would have won. Null if there is nothing to say. */
export function skillLine(run: Run, result: Result): string | null {
  if (!run.keeper || result.won) return null;
  const { not, would, idle } = BY[run.keeper];
  const used = result.skill;
  let best: number | null = null;
  const from = used?.at ?? 1;
  // The winning moment closest to the one that was chosen.
  for (let t = 1; t <= NIGHT; t++) if ((best === null || Math.abs(t - from) < Math.abs(best - from)) && fight(run, false, {}, t).won) best = t;
  if (!used) return best === null ? `${not}.` : `${not}. ${would} 이겼어요!`;
  const other = best === null ? '' : ` 더 ${best > used.at ? '늦게' : '일찍'} ${would} 이겼어요!`;
  return used.idle ? `${idle}.${other}` : other ? other.trim() : null;
}

/** Why the fight was lost: how close it was, then the one cause that weighed most, with the things to mark. */
export function explain(run: Run, result: Result = fight(run)): { lines: string[]; marked: number[]; cause: string } {
  const by = run.keeper === 'magpie' ? '같은 줄에' : '옆에';
  const { foe } = run;
  const crew = active(run);
  const name = (a: Active): string => nameOf(a.thing, a.ice);
  const share = (a: Active) => result.shares.find((s) => s.id === a.thing.id);
  const part = result.hp / foe.hp;
  const close = part <= 0.15 ? '아주 조금 모자랐어요. ' : part <= 0.4 ? '꽤 가까웠어요. ' : '';
  const first = `${close}액이 ${result.hp} 남은 채 ${result.dawn ? '날이 밝았어요' : '집에 닿았어요'}.`;
  const say = (cause: string, line: string, marked: number[]) => ({ lines: [first, line], marked, cause });

  const doused = crew.filter((a) => a.out && (a.thing.tool || a.thing.elv));
  const quench = () => {
    const a = doused.find((x) => x.thing.tool && x.from === undefined) ?? doused.find((x) => x.from === undefined)!;
    const water = crew.find((x) => x.thing.el === 'water' && near(run.keeper, a.slot).includes(x.slot))!;
    return say('out', `${name(a)} ${by} ${josa(water.thing.tool ? name(water) : water.ice ? '얼음' : '물', '이', '가')} 있어서 불이 꺼져 있었어요.`, [a.thing.id, water.thing.id]);
  };
  if (doused.length && fight(run, false, { bad: true }, result.skill?.at).won) return quench();

  if (result.fog > 0) {
    const blown = crew.filter((a) => a.thing.tool && (a.thing.el === 'wind' || a.thing.tool === 'fan'));
    return blown.length
      ? say('fog', `안개가 ${result.fog}겹 남아서 공격이 빗나갔어요. ${josa(name(blown[0]!), '은', '는')} 너무 느렸어요.`, blown.map((a) => a.thing.id))
      : say('fog', '안개 때문에 모두 빗나갔어요. 안개는 바람만 걷어 내요.', crew.map((a) => a.thing.id));
  }
  if (result.shell > 0) {
    const bolts = crew.filter((a) => a.thing.tool && a.thing.el === 'bolt');
    const bounced = crew.filter((a) => share(a)?.missed);
    return bolts.length
      ? say('shell', `껍질이 ${result.shell}겹 남아서 작은 공격이 튕겼어요. ${josa(name(bolts[0]!), '이', '가')} 다 깨지 못했어요.`, bolts.map((a) => a.thing.id))
      : say('shell', '껍질이 그대로라 작은 공격이 튕겼어요. 껍질은 벼락만 깨요.', bounced.map((a) => a.thing.id));
  }
  // Water that feeds the lightning beside it is not wasted, whatever the 액 is made of.
  const sparks = links(run).filter((l) => l.what === 'spark').flatMap((l) => [l.a, l.b]);
  const wasted = crew.filter((a) => share(a)?.wasted && !(a.thing.el === 'water' && sparks.includes(a.thing.id)));
  if (wasted.length) return say('wasted', `${foe.burning ? '불' : '얼음'} 액한테 ${josa(name(wasted[0]!), '은', '는')} 통하지 않았어요.`, wasted.map((a) => a.thing.id));
  if (doused.length) return quench();
  if (result.dawn) {
    const held = crew.filter((a) => a.thing.tool && (share(a)?.delay ?? 0) > 5);
    return say('dawn', '시간은 넉넉히 벌었는데, 때리는 힘이 모자랐어요.', held.map((a) => a.thing.id));
  }

  const bare = crew.filter((a) => a.thing.tool && !a.thing.el);
  const spare = run.things.some((t) => !t.tool && run.at[t.id] === undefined);
  if (bare.length && spare) return say('bare', `${josa(name(bare[0]!), '은', '는')} 기운 없이 싸웠어요. 선반에 남은 기운이 있어요.`, bare.map((a) => a.thing.id));
  // A strong element that stood alone.
  const lonely = crew.filter((a) => a.thing.tool && a.extra && a.times === 1).sort((a, b) => b.extra - a.extra)[0];
  const friend = lonely && (lonely.thing.el === 'bolt' ? 'water' : 'wind');
  if (lonely && friend && run.things.some((t) => t.el === friend)) return say('lonely', `${name(lonely)} ${by} ${josa(EL[friend], '이', '가')} 없어서 ${josa(lonely.ice ? '얼음' : EL[lonely.thing.el!], '이', '가')} 작았어요.`, [lonely.thing.id]);
  const idle = crew.filter((a) => !a.thing.tool && !links(run).some((l) => l.a === a.thing.id || l.b === a.thing.id) && !crew.some((b) => b.from === a.thing.id));
  if (idle.length) return say('idle', `${josa(name(idle[0]!), '은', '는')} ${by} 어울리는 기운이 없어서 아무 일도 못 했어요.`, idle.map((a) => a.thing.id));
  const weak = [...result.shares].map((s) => ({ s, a: crew.find((a) => a.thing.id === s.id)! })).filter(({ a }) => a.thing.tool !== 'bell').sort((x, y) => x.s.harm + x.s.delay * 5 - y.s.harm - y.s.delay * 5)[0];
  if (!weak) return say('weak', '방울만으로는 액을 쫓을 수 없어요.', crew.map((a) => a.thing.id));
  return say('weak', `${josa(name(weak.a), '이', '가')} 가장 힘을 못 썼어요.`, find(run, weak.s.id) ? [weak.s.id] : []);
}
