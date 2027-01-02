import { boss, bitPicture, BOOK, elIcon, emblem, evolved, GAP, kindPicture, LOCK, REACT } from './art';
import { ENTRIES, isOpen, nextYear, NIGHTS, wordOf, YEAR_IDS, YEARS, type Entry, type Evo, type Kind, type Profile, type Reaction, type Sort, type Tool, type Trip, type Year, type YearId } from '../core';
import { dogFigure } from './dog';
import { button, h } from './dom';
import type { Ended } from './store';
import { DOES_KIND, foundText, openedBy, swapText, yearName } from './strings';
import { recipe, top } from './views';

// ---------- the choice of a year ----------
export interface HomeActs {
  mute: HTMLElement;
  /** A year is picked, to be begun from its first night. */
  pick(year: Year): void;
  resume(): void;
  lap(to: 0 | 1): void;
  book(): void;
}
export const doneWith = (p: Profile, { id, lap }: Year): boolean => (lap ? p.finishedHeavy : p.finished).includes(id);
/** The three years in their order. `trip`: the one that is being played, if there is one. `lap`: which of the two laps is shown. */
export function home(profile: Profile, trip: Trip | null, lap: 0 | 1, fresh: number, acts: HomeActs): HTMLElement {
  const next = nextYear(profile);
  const cards = YEAR_IDS.map((id) => {
    const year: Year = { id, lap };
    const { rule, chief } = YEARS[id];
    const [open, done] = [isOpen(profile, year), doneWith(profile, year)];
    const going = trip?.year.id === id && trip.year.lap === lap;
    const first = going || (!trip && next?.id === id && next.lap === lap);
    const low = going ? h('div.pair', null, button('plain.anew', '처음부터', () => acts.pick(year)), button('go', `이어서 하기 · ${NIGHTS[trip.night]!.name}`, acts.resume))
      : open ? button(first ? 'go' : 'plain', done ? '다시 하기' : '시작', () => acts.pick(year), { 'data-pick': id })
      : h('p.shut', null, h('i', { svg: LOCK }), openedBy(id, lap));
    return h(`div.yearcard${first ? '.first' : ''}${open ? '' : '.locked'}${done ? '.done' : ''}`, { 'data-year': id },
      h('div.what', null,
        h('i.emblem', { svg: emblem(id) }),
        h('div.words', null, h('b', null, yearName(year), done ? h('em', null, '넘긴 해') : null), h('span', null, rule), h('small', null, `우두머리는 ${chief.name}`)),
        h('i.chief', { svg: boss([], {}, false, id) })),
      low);
  });
  const way = profile.finished.length ? ENTRIES.find((e) => e.sort === 'way' && !profile.found.includes(e.id) && !e.id.startsWith('bare')) : undefined;
  return h('div.view.home', null,
    h('header', null, h('span.side'), h('h1', null, '열두 해'), acts.mute),
    profile.heavy ? h('div.laps', { role: 'tablist' }, ...([0, 1] as const).map((l) => button(`lap${l === lap ? '.on' : ''}`, l ? '매운 바퀴' : '첫 바퀴', () => acts.lap(l), { role: 'tab', 'aria-selected': String(l === lap) }))) : null,
    h('section.years', null, ...cards),
    way ? button('nudge', h('span', null, h('b', null, '이렇게도 이겨 볼까요?'), h('small', null, way.hint)), acts.book) : h('p.nudge', null, '밤마다 몰려오는 액을 아홉 칸 상으로 쫓아내요'),
    h('div.foot', null, button('plain.tobook', h('span', null, h('i', { svg: BOOK }), '도감', fresh ? h('em', null, `새로 ${fresh}`) : null), acts.book)));
}

// ---------- the small sheets over it ----------
/** Another year is being played: it is dropped only if the player says so. */
export function askSheet(trip: Trip, year: Year, drop: () => void, resume: () => void): HTMLElement {
  const same = trip.year.id === year.id && trip.year.lap === year.lap;
  return h('div.slip', { role: 'dialog' },
    h('h2', null, `${yearName(trip.year)}, ${NIGHTS[trip.night]!.name}까지 왔어요`),
    h('p', null, `${same ? '처음부터 다시' : `${yearName(year)}를 새로`} 시작하면 지금 차린 상은 없어져요. 도감은 그대로 남아요.`),
    button('go', `${yearName(trip.year)} 이어서 하기`, resume), button('plain.drop', same ? '처음부터 다시 시작' : `그만두고 ${yearName(year)} 시작`, drop));
}
/** Which of the opened tools come along. Everything may stay at home: nothing is lost by it. */
export function bringSheet(year: Year, tools: readonly Tool[], bring: readonly Tool[], turn: (tool: Tool) => void, start: () => void, close: () => void): HTMLElement {
  return h('div.slip', { role: 'dialog' },
    h('div.head', null, h('h2', null, `${yearName(year)}에 가져갈 도구`), button('side', '닫기', close)),
    ...tools.map((t) => {
      const on = bring.includes(t);
      return h(`div.bring${on ? '.on' : ''}`, { 'data-tool': t },
        h('i', { svg: kindPicture(t) }),
        h('div.words', null, h('b', null, wordOf(t)), h('span', null, DOES_KIND[t]), h('small', null, swapText(t))),
        button('switch', h('span', null, on ? '가져가요' : '두고 가요'), () => turn(t), { role: 'switch', 'aria-checked': String(on), 'aria-label': `${wordOf(t)} 가져가기` }));
    }),
    h('p', null, bring.length ? '두고 가도 다음 해에 다시 고를 수 있어요' : '처음 주머니 그대로 시작해요'),
    button('go', '시작', start));
}

// ---------- the end of a year ----------
export function ending(e: Ended, profile: Profile, acts: { next(): void; book(): void }): HTMLElement {
  const next = nextYear(profile);
  const blanks = ENTRIES.length - profile.found.length;
  return h('div.view.ending', null,
    h('i.emblem', { svg: emblem(e.year.id) }),
    h('h1', null, `${yearName(e.year)}를 넘겼어요`),
    e.tool ? h('div.opened', null, h('i', { svg: kindPicture(e.tool) }), h('div.words', null, h('small', null, '새 도구가 열렸어요'), h('b', null, wordOf(e.tool)), h('span', null, `${DOES_KIND[e.tool]}. 해마다 가져갈지 골라요`))) : null,
    e.heavy ? h('div.opened', null, h('i', { svg: boss([], {}, false, 'tiger') }), h('div.words', null, h('small', null, '새 길이 열렸어요'), h('b', null, '매운 바퀴'), h('span', null, '같은 세 해가 더 튼튼해져서 다시 와요'))) : null,
    next ? h('div.teaser', null, h('i', { svg: emblem(next.id) }), h('p', null, h('small', null, '다음 해'), h('b', null, yearName(next)), h('span', null, YEARS[next.id].rule))) : h('p.teaser', null, '모든 해를 넘겼어요. 이제 다른 상을 차려 볼까요?'),
    h('p.counts', null, h('span', null, '새로 알게 된 것 ', h('b', null, String(e.news))), h('span', null, '도감의 빈칸 ', h('b', null, String(blanks)))),
    button('go', next ? '다음 해 고르기' : '해 고르기', acts.next),
    button('plain', '도감 보기', acts.book));
}

// ---------- the 도감 ----------
/** Its pages in their order: the ways of winning first, they are what makes one try another table. */
const PAGES: readonly (readonly [Sort, string, string])[] = [
  ['way', '이기는 방법', '다른 상으로 이기면 적혀요'], ['tool', '도구', ''], ['element', '기운', ''], ['reaction', '반응', '기운끼리 붙으면 일어나요'],
  ['evolution', '진화', '큰 도구에 기운을 담고 짝을 옆에 놓아요'], ['piece', '조각', '불러와서 떼어 내면 적혀요'], ['year', '해', ''],
];
const GRID = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="9" fill="#a5642f"/><g fill="#f4efe4">' + [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${11 + (i % 3) * 13}" cy="${11 + Math.floor(i / 3) * 13}" r="5"/>`).join('') + '</g><g fill="none" stroke="#f4efe4" stroke-dasharray="3 3">' + [0, 1, 2].map((i) => `<circle cx="${11 + i * 13}" cy="37" r="4.500"/>`).join('') + '</g></svg>';
const WAY_MARKS: Record<string, string> = { 'no-salt': kindPicture('salt'), 'no-wall': kindPicture('fan'), 'held-ox': kindPicture('kite', 2), three: bitPicture(0, 'ox'), 'quiet-dog': dogFigure(), 'two-evos': evolved('carry'), 'small-table': GRID };
function markOf(e: Entry): string {
  const [, a, b] = e.id.split(' ') as [string, string, string?];
  switch (e.sort) {
    case 'tool': case 'element': return kindPicture(a as Kind);
    case 'reaction': return elIcon(REACT[a as Reaction].look);
    case 'evolution': return evolved(a as Evo);
    case 'piece': return bitPicture(Number(b), a as YearId);
    case 'year': return emblem(a as YearId);
    case 'way': return WAY_MARKS[a] ?? boss([], {}, false, a as YearId);
  }
}
function entry(e: Entry, found: boolean, fresh: boolean): HTMLElement {
  const without = e.id === 'way no-salt' || e.id === 'way no-wall' || e.id === 'way quiet-dog';
  const body = found && e.sort === 'evolution' ? recipe(e.id.split(' ')[1] as Evo) : null;
  return h(`div.entry${found ? '.found' : '.blank'}${fresh ? '.new' : ''}${body ? '.drawn' : ''}`, { 'data-entry': e.id },
    ...(body ? [body] : [
      h(`i.mark${found && without ? '.without' : ''}`, found ? { svg: markOf(e) } : e.sort === 'piece' ? { svg: GAP } : null, found || e.sort === 'piece' ? null : '?'),
      h('div.words', null, found || e.sort === 'way' ? h('b', null, e.sort === 'piece' ? e.name.replace(/^.*의 /, '') : e.name) : null, h('small', null, found ? foundText(e) : e.hint))]),
    fresh ? h('em.fresh', null, '새로') : null);
}
/** `seen` gets every new entry that has come into view. */
export function book(profile: Profile, fresh: readonly string[], mute: HTMLElement, back: () => void, seen: (id: string) => void): HTMLElement {
  const has = new Set(profile.found);
  const list = h('div.entries');
  const sections = PAGES.map(([sort, title, more]) => {
    const all = ENTRIES.filter((e) => e.sort === sort);
    const show = (es: readonly Entry[]): HTMLElement => h('div.grid2', null, ...es.map((e) => entry(e, has.has(e.id), fresh.includes(e.id))));
    return h(`section.sort-${sort}`, null,
      h('h2', null, title, more ? h('small', null, more) : null),
      ...(sort === 'piece' ? YEAR_IDS.flatMap((y) => [h('h3', null, h('i', { svg: boss([], {}, false, y) }), `${YEARS[y].name}, ${YEARS[y].chief.name}`), show(all.filter((e) => e.id.startsWith(`piece ${y} `)))]) : [show(all)]));
  });
  list.append(...sections);
  const chips = PAGES.map(([sort, title], i) => button('chip', h('span', null, sort === 'way' ? '방법' : title, ENTRIES.some((e) => e.sort === sort && fresh.includes(e.id)) ? h('i.dot') : null), () => (list.scrollTop = sections[i]!.offsetTop - list.offsetTop), { 'data-chip': sort }));
  const watch = new IntersectionObserver((all) => all.forEach((x) => x.isIntersecting && seen((x.target as HTMLElement).dataset.entry!)), { root: list, threshold: 0.6 });
  list.querySelectorAll('.entry.new').forEach((n) => watch.observe(n));
  return h('div.view.bookview', null, top(mute, '도감', '뒤로', back), h('nav.chips', null, ...chips), list);
}
