import {
  canVisit, finishers, isHere, isOpen, KEEPERS, nameOf, petOf, sealed, SLOTS, thingOf, totals, YEARS,
  type El, type Foe, type Gift, type Keeper, type Offer, type Record_, type Table, type Tool, type Trip, type Way,
} from '../core';
import { elIcon, JOB, JOBS, picture, SIGNS, smudge } from './art';
import { button, h } from './dom';
import { HOUSE } from './house';
import { figure, geometry, skillDemo, TABLE, WHO } from './keepers';
import { DOES_EL, DOES_JOB, num, traits, WAY } from './strings';

/** A gift, drawn larger when it is larger. */
export const mini = (gift: Gift): HTMLElement => {
  const t = thingOf(gift);
  return h(`i.mini.s${t.tool ? t.lv : t.elv}`, { svg: picture(t) });
};
export const offered = (offers: readonly Offer[], picked?: number): HTMLElement =>
  h(`span.offers${offers.length > 2 ? '.many' : ''}${picked === undefined ? '' : '.past'}`, null, ...offers.map((o, i) => h(`span${i === picked ? '.picked' : ''}`, null, ...o.gifts.map(mini))));

/** How big an 액 looks, here and in the sky: by the logarithm of its health, so that the last one dwarfs the first and still fits. */
export const bulk = (foe: Foe): number => 0.62 + 0.5 * Math.log10(foe.hp / 27);

export const stamp = (way: Way | null, label = true): HTMLElement =>
  h(`span.seal${way ? '' : '.blank'}`, null, h('i', { svg: way === 'time' ? SIGNS.sun : way ? elIcon(way) : '' }), label && way ? h('b', null, WAY[way]) : null);
/** The seals a keeper has made in a year, and the empty places of those still possible. */
export const seals = (rec: Record_, year: number, keeper: Keeper, label = true): HTMLElement => {
  const have = sealed(rec, year, keeper);
  return h('div.seals', null, ...[...have, ...YEARS[year]!.ways.filter((w) => !have.includes(w))].map((w) => {
    const node = stamp(w, label);
    if (!have.includes(w)) node.classList.add('blank');
    return node;
  }));
};

/** The table as it lies, very small, with what is left on the shelf beside it. */
function small(table: Table): HTMLElement {
  const rest = table.things.filter((t) => table.at[t.id] === undefined);
  return h('div.small', null,
    h('div.nine', null, ...Array.from({ length: SLOTS }, (_, i) => {
      const t = table.things.find((x) => table.at[x.id] === i);
      return h('i', t ? { svg: picture(t) } : null);
    })),
    rest.length ? h('div.rest', null, ...rest.slice(0, 12).map((t) => h('i', { svg: picture(t) }))) : null,
  );
}

export interface Acts {
  home(): void;
  back(): void;
  mute: HTMLElement;
  visit(night: number): void;
  take(pick: number): void;
  show(offer: Offer): void;
  about(foe: Foe): void;
  again(): void;
  open(year: number): void;
  book(): void;
  pair(tool: Tool, el: El): void;
  /** To the choice of a keeper for the year on the calendar. */
  ask(): void;
  choose(keeper: Keeper): void;
}
const top = (acts: Acts, title: string | HTMLElement, left: string, go: () => void): HTMLElement => h('header', null, button('side', left, go), typeof title === 'string' ? h('h1', null, title) : title, acts.mute);

/** The whole year, and under it what is held out tonight. */
export function calendar(trip: Trip, rec: Record_, acts: Acts): HTMLElement {
  const year = YEARS[trip.year]!;
  const rows = year.nights.map((n, i) => {
    const stop = trip.past[i];
    const now = i === trip.night && !trip.done;
    const behind = canVisit(trip, i) && i <= trip.night && !(now && trip.choosing);
    const ahead = !behind && !now && (trip.ahead?.past[i] !== undefined || trip.ahead?.night === i);
    const big = bulk(n.foe);
    const reached = stop && (i < trip.night || trip.done) ? totals({ ...trip.run, ...stop.after, foe: n.foe }).harm : null;
    const row = button(`night${now ? '.now' : ''}${i < trip.night || trip.done ? '.won' : ''}`, null, () => {
      if (canVisit(trip, i) && !(now && trip.choosing)) acts.visit(i);
      else acts.about(n.foe);
    }, { 'data-night': i, 'aria-label': `${n.name}, ${n.foe.name}` });
    row.append(...[
      h('b.name', null, n.name, behind ? h('small', null, now ? '다시 고르기' : '돌아가기') : trip.ahead?.night === i ? h('small.on', null, '되돌아오기') : null),
      h('i.aek', { svg: smudge(n.foe), style: `--big:${(big * 0.62).toFixed(2)}` }),
      h('span.what', null,
        h('b', null, String(n.foe.hp)),
        reached === null ? h('span', null, ...traits(n.foe).map((t) => h('i', { svg: elIcon(t.look) }))) : h('span.did', null, h('i', { svg: JOBS.hurt }), num(reached))),
      offered(n.offers, stop?.pick ?? (ahead ? trip.ahead!.past[i]?.pick : undefined)),
    ]);
    return row;
  });
  const low = h('section.choose');
  if (trip.choosing) {
    const { offers, name } = year.nights[trip.night]!;
    low.append(
      h('div.mine', null, h('p', null, h('b', null, offers.length > 1 ? `${name}, 무엇을 받을까요?` : `${name}이에요`), h('small', null, trip.again ? '그때로 돌아왔어요. 상도 그대로예요' : offers.length > 1 ? '안 받은 것은 올해 안 와요' : '첫 선물을 받아요')), trip.run.things.length ? small(trip.run) : null),
      h(`div.hands${offers.length > 2 ? '.three' : ''}`, null, ...offers.map((o, i) => h(`div.offer${trip.again?.pick === i ? '.before' : ''}`, { 'data-offer': i },
        button('look', h('span', null, h('b.from', null, o.from), ...o.gifts.map(gift), h('i.play', { svg: PLAY })), () => acts.show(o), { 'aria-label': `${o.from} 보기` }),
        button('take', trip.again?.pick === i ? '그때 것' : '받을래요', () => acts.take(i)),
      ))),
    );
  } else if (trip.done) {
    low.append(h('div.over', null, h('p', null, h('b', null, '이 해를 넘겼어요')), seals(rec, trip.year, trip.run.keeper!), h('p', null, '지난 밤을 누르면 거기서 다시 해요'), h('div.pair', null, button('plain', '설부터 다시', acts.again), button('go', '마을로', acts.home))));
  } else {
    low.append(h('div.over', null, small(trip.run), h('p', null, '지난 밤을 누르면 그때로 돌아가요'), button('go', '상으로', acts.back)));
  }
  return h('div.view.year', null, top(acts, button('who', h('span', null, h('i', { svg: figure(trip.run.keeper!) }), h('b', null, year.name), h('small', null, '바꾸기')), acts.ask, { 'aria-label': `${WHO[trip.run.keeper!]}, 지킴이 바꾸기` }), '마을', acts.home), h('section.nights', null, ...rows), low);
}
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4l13 8-13 8z"/></svg>';
/** One gift on a card: its picture, its name, and what it is for. */
function gift(g: Gift): HTMLElement {
  const t = thingOf(g);
  const job = t.tool && JOB[t.tool];
  return h('span.thing', null, h('i', { svg: picture(t) }), h('span', null, h('b', null, nameOf(t)), job ? h(`small.${job}`, null, h('i', { svg: JOBS[job] }), DOES_JOB[job]) : h('small', null, DOES_EL[t.el!])));
}

/** Three keepers, each with its table and its skill. `going`: the year as it stands, if it has been begun. */
export function choice(year: number, chosen: Keeper, going: Trip | undefined, rec: Record_, acts: Acts, pick: (k: Keeper) => void, leave: () => void): HTMLElement {
  const same = going?.run.keeper === chosen;
  return h('div.view.keepers', null,
    top(acts, `${YEARS[year]!.name}, 누가 지킬까요?`, going || finishers(rec, 0).length ? '돌아가기' : '', leave),
    h('section.three', null, ...KEEPERS.map((k) => {
      const here = isHere(rec, k);
      const card = button(`keep${k === chosen ? '.on' : ''}${here ? '' : '.shut'}`, null, () => here && pick(k), { 'data-keeper': k, 'aria-label': here ? WHO[k] : '아직 안 왔어요' });
      if (here) card.append(h('div.who', null, h('i.figure', { svg: figure(k) }), h('b', null, WHO[k])), h('div.does', null, h('div.pics', null, geometry(k), skillDemo(k).node), h('p', null, TABLE[k])));
      else card.append(h('div.who', null, h('i.figure', { svg: figure(k) }), h('b', null, '?')), h('p', null, k === 'magpie' ? '한 해를 넘기면 찾아와요' : '한 해를 더 넘기면 찾아와요'));
      return card;
    })),
    h('footer', null, going && !same ? h('small', null, '바꾸면 설부터 다시 해요') : null, button('go', same ? '이어 하기' : `${WHO[chosen]}와 시작하기`, () => acts.choose(chosen))),
  );
}

/** A house for each year: it is lit once the year has been finished. */
export function village(trips: Record<number, Trip>, rec: Record_, acts: Acts): HTMLElement {
  const made = rec.book.length;
  return h('div.view.village', null,
    h('header', null, h('span.side'), h('h1', null, '우리 마을'), acts.mute),
    h('section.homes', null, ...YEARS.map((y, i) => {
      const open = isOpen(rec, i);
      const lit = finishers(rec, i).length > 0;
      const trip = trips[i];
      return h(`div.home${lit ? '.lit' : ''}${open ? '' : '.shut'}`, { 'data-year': i },
        h('i.house', { svg: HOUSE }),
        h('div', null,
          h('b', null, y.name), h('small', null, open ? `${y.nights[0]!.name}부터 ${y.nights.at(-1)!.name}까지, ${y.nights.length}밤` : '앞 해를 넘기면 열려요'),
          open ? h('div.byWhom', null, ...KEEPERS.filter((k) => isHere(rec, k)).map((k) => h(`div${sealed(rec, i, k).length ? '.has' : ''}`, { 'data-keeper': k }, h('i.face', { svg: figure(k) }), seals(rec, i, k, false)))) : null,
          open ? button('go', trip?.done ? '달력 보기' : trip && (trip.night || !trip.choosing) ? '이어 하기' : lit ? '다시 하기' : '시작하기', () => acts.open(i)) : null));
    })),
    button('plain.tobook', h('span', null, '조합 책 ', h('b', null, `${made}/20`)), acts.book),
  );
}

const TOOLS: Tool[] = ['arrow', 'salt', 'fan', 'bell', 'kite'];
const ELS: El[] = ['fire', 'water', 'wind', 'bolt'];
/** Every tool with every element: a shadow until it has been made once. */
export function book(rec: Record_, acts: Acts): HTMLElement {
  return h('div.view.bookview', null, top(acts, `조합 책 ${rec.book.length}/20`, '마을', acts.home),
    h('section.pairs', null, ...TOOLS.flatMap((tool) => ELS.map((e) => {
      const t = { tool, el: e, lv: 1, elv: 1 };
      const made = rec.book.includes(`${e} ${tool}`);
      const pet = petOf(t);
      const cell = button(`cell${made ? '' : '.dark'}${pet ? '.pet' : ''}`, null, () => made && acts.pair(tool, e), { 'aria-label': made ? nameOf(t) : '아직 몰라요' });
      cell.append(h('i', { svg: picture(t) }), h('b', null, made ? (pet ?? nameOf(t)) : '?'), made && pet ? h('small', null, nameOf(t)) : '');
      return cell;
    }))),
    h('p.foot', null, '담아 보면 그림이 살아나요'));
}
