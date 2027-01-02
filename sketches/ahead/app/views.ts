import {
  BAG, bossOf, callBlock, called, calledPacks, canShake, canVisit, chiefHealth, completes, EVO, EVO_LIST, EVOS, gone, inside, KINDS, nameOf, NIGHTS, left, offer, petOf, PIECES, SLOTS, taken, tonight, stockOf, TASTES, TOKENS, WAYS, wordOf,
  type El, type Evo, type Foe, type Nature, type Pack, type Record_, type Table, type Taste, type Tool, type Trip, type Way,
} from '../core';
import { bitPicture, boss, GAP, SEATS, elIcon, evolved, kindPicture, picture, POUCH, puff, SIGNS, smudge } from './art';
import { button, h } from './dom';
import { HOUSE } from './house';
import { DOES_EVO, countText, DOES_KIND, ELS, pieceGives, pieceTells, TASTE, traits, WAY, WHO } from './strings';

export const natureOf = ({ icy, burning, fog, shell, heavy }: Pack): Nature => ({ ...(heavy ? { heavy } : {}), ...(icy ? { icy } : {}), ...(burning ? { burning } : {}), ...(fog ? { fog } : {}), ...(shell ? { shell } : {}) });
/** One sort of a night's crowd: its picture, how many, and what it is made of. */
export const sort = (p: Pack, words = false): HTMLElement => p.piece !== undefined ? h('span.sort.piece', { 'aria-label': `${PIECES[p.piece]!.name} 조각` }, h('i', { svg: bitPicture(p.piece) }), words ? h('b', null, `${PIECES[p.piece]!.name} 조각`) : null) : p.pieces ? h('span.sort.chief.old', { 'aria-label': WHO.chief }, h('i', { svg: boss(p.pieces) }), words ? h('b', null, WHO.chief) : null) : h(`span.sort.${p.who}`, { 'aria-label': `${WHO[p.who]} ${p.n}` },
  h('i', { svg: p.who === 'chief' ? smudge(natureOf(p)) : puff(natureOf(p), p.who) }), h('b', null, p.who === 'chief' ? (words ? WHO.chief : '') : `×${p.n}`), ...traits(p).flatMap((t) => (t.look ? [h('i.nature', { svg: elIcon(t.look) })] : [])));
export const sorts = (foe: Foe, words = false): HTMLElement[] => foe.packs.map((p) => sort(p, words));

export const stamp = (way: Way | null, label = true): HTMLElement =>
  h(`span.seal${way ? '' : '.blank'}`, null, h('i', { svg: way === 'time' ? SIGNS.kite : way ? elIcon(way) : '' }), label && way ? h('b', null, WAY[way]) : null);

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
  shake(): void;
  bag(): void;
  about(foe: Foe): void;
  chief(): void;
  /** To the choice between the two kinds of year, and a new year of the chosen kind. */
  again(): void;
  begin(taste: Taste): void;
  play(): void;
  book(): void;
}
const top = (acts: Acts, title: string | HTMLElement, left: string, go: () => void): HTMLElement => h('header', null, button('side', left, go), typeof title === 'string' ? h('h1', null, title) : title, acts.mute);

/** What is left of each kind, always on the pouch. `evos`: kinds that would complete an evolution now carry its picture. */
function strip(trip: Trip, size: number): HTMLElement {
  const left = inside(gone(trip));
  const s = stockOf(trip.run.things);
  return h('div.strip', null, ...KINDS.map((k) => {
    const evo = left[k] ? completes(s, k, size)[0] : undefined;
    return h(`span${left[k] ? '' : '.none'}${evo ? '.makes' : ''}`, { 'data-kind': k }, h('i', { svg: kindPicture(k) }), h('b', null, String(left[k])), evo ? h('i.evo', { svg: evolved(evo) }) : null);
  }));
}

/** The whole year, and under it the pouch with what has come out of it tonight. `drawing`: the gifts are just coming out. */
export function calendar(trip: Trip, acts: Acts, drawing: boolean): HTMLElement {
  const now_ = (i: number): Foe => (i === trip.night && !trip.done ? tonight(trip) : i === NIGHTS.length - 1 ? bossOf(trip.taste, left(trip)) : NIGHTS[i]!.foe);
  const off = taken(trip);
  const rows = NIGHTS.map((n, i) => {
    const end = i === NIGHTS.length - 1;
    const foe = now_(i);
    const took = trip.spent.includes(i) ? [] : trip.past[i]?.took ?? [];
    const stop = trip.past[i];
    const now = i === trip.night && !trip.done;
    const won = i < trip.night || trip.done;
    const row = button(`night${end ? '.last' : ''}${now ? '.now' : ''}${won ? '.won' : ''}`, null, () => {
      if (canVisit(trip, i) && !(now && trip.choosing)) acts.visit(i);
      else if (end) acts.chief();
      else acts.about(foe);
    }, { 'data-night': i, 'aria-label': `${n.name}, ${n.foe.name}` });
    const back = canVisit(trip, i) && !(now && trip.choosing) ? (trip.ahead?.night === i && i > trip.night ? '되돌아오기' : now ? '다시 고르기' : '돌아가기') : '';
    row.append(
      h('b.name', null, n.name, back ? h('small', null, back) : null),
      end ? h('span.who', null, h('i.old', { svg: boss(left(trip)) }), h('span.told', null, h('b', null, '묵은해 우두머리'), h('small', null, countText(off.length)))) : h('span.who', null, ...sorts(foe), took.length ? h('span.took', { 'aria-label': `조각 ${took.length}개 떼어 냄` }, ...took.map((p) => h('i', { svg: bitPicture(p) }))) : null),
      h('span.gets', null, ...n.gift.map((k) => h('i', { svg: kindPicture(k) })), stop && (won || !trip.choosing || i < trip.night) ? h('span.picked', null, ...stop.picks.map((t) => h('i', { svg: kindPicture(TOKENS[t]!, n.size) }))) : h('span.hole', null, '?')),
    );
    return row;
  });
  const low = h('section.choose');
  const night = NIGHTS[trip.night]!;
  if (trip.choosing) {
    const size = night.size;
    const s = stockOf(trip.run.things);
    const again = trip.again?.picks[0];
    low.append(
      h('div.mine', null, h('p', null, h('b', null, trip.choosing === 'extra' ? '덤이에요. 하나 골라요' : `${night.name}, 하나 골라요`), h('small', null, trip.again ? '그때 나온 그대로예요' : trip.choosing === 'extra' ? '두 번 졌으니 하나 더 드려요' : '안 고른 것은 주머니로 돌아가요')), small(trip.run)),
      h(`div.hands${drawing ? '.drawing' : ''}`, null, ...offer(trip).map((t, i) => {
        const k = TOKENS[t]!;
        const evo = completes(s, k, size);
        return h(`div.offer${evo.length ? '.makes' : ''}${again === t ? '.before' : ''}`, { 'data-offer': i },
          h('i.pic', { svg: kindPicture(k, size) }), h('b', null, nameOf(k in EL ? { el: k as El, lv: 1, elv: size } : { tool: k as Tool, lv: size, elv: 1 })),
          evo.length ? h('small.evo', null, h('i', { svg: evolved(evo[0]!) }), `${EVO[evo[0]!]} 완성`) : h('small', null, DOES_KIND[k]),
          button('take', again === t ? '그때 것' : '받기', () => acts.take(i)));
      })),
      h('div.pouch', null,
        h('div.cord', null,
          button('bagbutton', h('span', null, h('i', { svg: POUCH }), '주머니 보기'), acts.bag),
          trip.choosing === 'gift' ? (() => {
            const b = button('shake', canShake(trip) ? '다시 뽑기' : '다시 뽑았어요', acts.shake);
            b.disabled = !canShake(trip);
            return b;
          })() : null),
        strip(trip, size)),
    );
  } else if (trip.done) {
    low.append(h('div.over', null, h('p', null, h('b', null, '이 해를 넘겼어요')), h('p', null, '지난 밤을 누르면 거기서 다시 해요'), h('div.pair', null, button('plain', '마을로', acts.home), button('go', '새해 시작', acts.again))));
  } else {
    low.append(h('div.over', null, small(trip.run), h('p', null, '지난 밤을 누르면 그때로 돌아가요'), button('go', '상으로', acts.back), h('div.pouch', null, h('div.cord', null, button('bagbutton', h('span', null, h('i', { svg: POUCH }), '주머니 보기'), acts.bag)), strip(trip, NIGHTS[trip.night + 1]?.size ?? night.size))));
  }
  return h('div.view.year', null, top(acts, TASTE[trip.taste].name, '마을', acts.home), h('section.nights', null, ...rows), low);
}
const EL = { fire: 1, water: 1, wind: 1, bolt: 1 };

/** The open pouch: every single piece that is still in it, and the places of those that are out. */
export function bagView(trip: Trip, size: number, close: () => void): HTMLElement {
  const left = inside(gone(trip));
  const s = stockOf(trip.run.things);
  const total = KINDS.reduce((n, k) => n + left[k], 0);
  return h('div.cloth', null,
    h('div.head', null, h('i', { svg: POUCH }), h('b', null, `주머니에 ${total}개`), button('side', '닫기', close)),
    h('div.kinds', null, ...KINDS.map((k) => {
      const evo = left[k] ? completes(s, k, size) : [];
      return h(`div.kind${left[k] ? '' : '.none'}${evo.length ? '.makes' : ''}`, { 'data-kind': k },
        h('b', null, wordOf(k)),
        h('span.pieces', null, ...Array.from({ length: BAG[k] }, (_, i) => h(`i${i < left[k] ? '' : '.out'}`, { svg: kindPicture(k) }))),
        h('small', null, evo.length ? `${EVO[evo[0]!]} 완성` : DOES_KIND[k]));
    })),
    h('p', null, '올해 안에 더 들어오는 것은 없어요'),
  );
}

/** Every recipe as a picture: what goes together, what has to stand beside it, what comes of it. */
export function recipe(evo: Evo): HTMLElement {
  const { tool, holds, beside } = EVOS[evo];
  return h('div.recipe', { 'data-evo': evo },
    h('span.part', null, h('i', { svg: kindPicture(tool, 2) }), h('small', null, `왕${wordOf(tool)}`)), h('em', null, '+'),
    h('span.part', null, h('span.or', null, ...holds.map((e) => h('i', { svg: kindPicture(e) }))), h('small', null, holds.map(wordOf).join('·'))), h('em.next', null, '옆에'),
    h('span.part', null, h('i', { svg: kindPicture(beside) }), h('small', null, wordOf(beside))), h('em', null, '='),
    h('span.part.made', null, h('i', { svg: evolved(evo) }), h('small', null, EVO[evo])),
    h('p', null, DOES_EVO[evo]));
}
const TOOLS: Tool[] = ['arrow', 'salt', 'fan', 'bell', 'kite'];
/** The three evolutions, known from the start, and every tool with every element: a shadow until it has been made once. */
export function book(rec: Record_, acts: Acts): HTMLElement {
  return h('div.view.bookview', null, top(acts, '조합 책', '마을', acts.home),
    h('section.recipes', null, ...EVO_LIST.map((e) => {
      const node = recipe(e);
      if (rec.evos.includes(e)) node.classList.add('seen');
      return node;
    })),
    h('section.pairs', null, ...TOOLS.flatMap((tool) => ELS.map((e) => {
      const t = { tool, el: e, lv: 1, elv: 1 };
      const made = rec.book.includes(`${e} ${tool}`);
      const pet = petOf(t);
      return h(`div.cell${made ? '' : '.dark'}${pet ? '.pet' : ''}`, { 'aria-label': made ? nameOf(t) : '아직 몰라요' }, h('i', { svg: picture(t) }), h('b', null, made ? (pet ?? nameOf(t)) : '?'));
    }))),
    h('p.foot', null, `담아 보면 그림이 살아나요 ${rec.book.length}/20`));
}

/** Before a year begins: which kind it is to be. Both look alike; nothing is to be had for either. */
export function newYear(acts: Acts): HTMLElement {
  let taste: Taste = 'mild';
  const show = (): void => cards.forEach((c, i) => c.setAttribute('aria-checked', String(TASTES[i] === taste)));
  const cards = TASTES.map((t) => button('taste', h('span', null, h('b', null, TASTE[t].name), h('small', null, TASTE[t].tells), h('em', null, `묵은해 우두머리 힘 ${chiefHealth(t, PIECES.length)}`)), () => {
    taste = t;
    show();
  }, { role: 'radio', 'data-taste': t }));
  show();
  return h('div.view.newyear', null, top(acts, '새해', '마을', acts.home),
    h('section.tastes', null, h('i.old', { svg: boss(PIECES.map((_, i) => i)) }), h('p', null, '어떤 해를 보낼까요?'), h('div.pick', { role: 'radiogroup' }, ...cards), h('p.foot', null, '한 해가 끝날 때까지 바뀌지 않아요')),
    button('go', '새해 시작', () => acts.begin(taste)));
}

/** A house for each way of finishing a year: it is lit once a year has been finished that way. */
export function village(trip: Trip | null, rec: Record_, acts: Acts): HTMLElement {
  const going = trip && !trip.done && (trip.night > 0 || !trip.choosing || !!trip.ahead);
  return h('div.view.village', null,
    h('header', null, h('span.side'), h('h1', null, '우리 마을'), acts.mute),
    h('section.homes', null, ...WAYS.map((w) => h(`div.home${rec.seals.includes(w) ? '.lit' : ''}`, { 'data-way': w }, h('i.house', { svg: HOUSE }), stamp(w), h('small', null, `${WAY[w]} 넘긴 해`)))),
    h('p.count', null, rec.years ? `지금까지 ${rec.years}해를 넘겼어요` : '한 해를 넘기면 집에 불이 켜져요'),
    h('div.pair', null, button('plain.tobook', '조합 책', acts.book), button('go', going ? '이어 하기' : '새해 시작', () => (going ? acts.play() : acts.again()))),
    going ? button('restart', '새해부터 다시 시작', acts.again) : null,
  );
}

/**
 * The old year's chief, big, every piece a button around it: tapping one calls it over for tonight, or sends it back. Where a piece is gone there is a hole.
 * `tap` gets the piece; `calls`: pieces can be called from here (at the table), otherwise they are only looked at.
 */
export function chiefView(trip: Trip, calls: boolean, about: number | null, tap: (piece: number) => void, close: () => void): HTMLElement {
  const on = left(trip);
  const over = called(trip);
  const why = callBlock(trip);
  const night = Math.min(trip.night, NIGHTS.length - 2);
  const size = chiefHealth(trip.taste, on.length);
  const seats = PIECES.map((p, i) => {
    const [x, y] = SEATS[i]!;
    const style = `left:${x * 100}%;top:${y * 100}%`;
    if (!on.includes(i)) return h('span.seat.gone', { style, 'aria-label': `${p.name} 조각, 떼어 냄` }, h('i', { svg: GAP }));
    const packs = calledPacks(trip.taste, night, [i]);
    return button(`seat${over.includes(i) ? '.on' : ''}${about === i ? '.about' : ''}`, h('span', null, h('i', { svg: bitPicture(i) }), h('b', null, why === 'last' ? p.name : String(packs[0]!.hp))), () => tap(i), { style, 'data-piece': i, 'aria-label': `${p.name} 조각` });
  });
  const told = about !== null && on.includes(about)
    ? [h('b', null, `${PIECES[about]!.name} 조각${why === 'last' ? '' : `, 오늘은 힘 ${calledPacks(trip.taste, night, [about])[0]!.hp} · ${pieceTells(about, calledPacks(trip.taste, night, [about]))}`}`), h('small', null, pieceGives(about, trip.taste))]
    : why === 'lost' ? [h('b', null, '오늘은 더 못 불러요'), h('small', null, '부른 싸움에 져서 조각이 돌아갔어요')]
    : why === 'extra' ? [h('b', null, '오늘은 못 불러요'), h('small', null, '덤을 받은 밤에는 조각이 안 와요')]
    : why === 'last' ? [h('b', null, on.length ? '남은 조각을 달고 왔어요' : '조각을 모두 떼어 냈어요'), h('small', null, `우두머리 힘 ${size}`)]
    : !calls ? [h('b', null, '섣달그믐에 이 모습으로 와요'), h('small', null, `지금 힘 ${size}. 조각은 상에서 불러요`)]
    : [h('b', null, '조각을 눌러 오늘 밤에 불러요'), h('small', null, '이기면 아주 떼어 내고, 지면 오늘은 더 못 불러요')];
  return h(`div.sheet${calls && !why ? '' : '.still'}`, null,
    h('div.head', null, h('b', null, '미리 액땜'), h('small', null, countText(PIECES.length - on.length)), button('side', '닫기', close)),
    h('div.chiefbox', null, h('i.core', { svg: boss([], {}, false) }), ...seats),
    h('p.told', null, ...told),
    calls && !why ? button('go', over.length ? `${over.length}개 불러오기` : '오늘은 안 불러요', close) : null);
}
