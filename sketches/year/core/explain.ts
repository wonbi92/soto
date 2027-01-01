import { active, beside, find, links } from './board';
import { fight } from './fight';
import { EL, josa, nameOf } from './names';
import type { Active, Result, Run } from './types';

/** Why the fight was lost: how close it was, then the one cause that weighed most, with the things to mark. */
export function explain(run: Run, result: Result = fight(run)): { lines: string[]; marked: number[]; cause: string } {
  const { foe } = run;
  const crew = active(run);
  const name = (a: Active): string => nameOf(a.thing, a.ice);
  const share = (a: Active) => result.shares.find((s) => s.id === a.thing.id);
  const part = result.hp / foe.hp;
  const near = part <= 0.15 ? '아주 조금 모자랐어요. ' : part <= 0.4 ? '꽤 가까웠어요. ' : '';
  const first = `${near}액이 ${result.hp} 남은 채 ${result.dawn ? '날이 밝았어요' : '집에 닿았어요'}.`;
  const say = (cause: string, line: string, marked: number[]) => ({ lines: [first, line], marked, cause });

  const doused = crew.filter((a) => a.out && (a.thing.tool || a.thing.elv));
  const quench = () => {
    const a = doused.find((x) => x.thing.tool) ?? doused[0]!;
    const water = crew.find((x) => x.thing.el === 'water' && beside(x.slot, a.slot))!;
    return say('out', `${name(a)} 옆에 ${josa(water.thing.tool ? name(water) : water.ice ? '얼음' : '물', '이', '가')} 있어서 불이 꺼져 있었어요.`, [a.thing.id, water.thing.id]);
  };
  if (doused.length && fight(run, false, { bad: true }).won) return quench();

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
  if (lonely && friend && run.things.some((t) => t.el === friend)) return say('lonely', `${name(lonely)} 옆에 ${josa(EL[friend], '이', '가')} 없어서 ${josa(lonely.ice ? '얼음' : EL[lonely.thing.el!], '이', '가')} 작았어요.`, [lonely.thing.id]);
  const idle = crew.filter((a) => !a.thing.tool && !links(run).some((l) => l.a === a.thing.id || l.b === a.thing.id));
  if (idle.length) return say('idle', `${josa(name(idle[0]!), '은', '는')} 옆에 어울리는 기운이 없어서 아무 일도 못 했어요.`, idle.map((a) => a.thing.id));
  const weak = [...result.shares].map((s) => ({ s, a: crew.find((a) => a.thing.id === s.id)! })).filter(({ a }) => a.thing.tool !== 'bell').sort((x, y) => x.s.harm + x.s.delay * 5 - y.s.harm - y.s.delay * 5)[0];
  if (!weak) return say('weak', '방울만으로는 액을 쫓을 수 없어요.', crew.map((a) => a.thing.id));
  return say('weak', `${josa(name(weak.a), '이', '가')} 가장 힘을 못 썼어요.`, find(run, weak.s.id) ? [weak.s.id] : []);
}
