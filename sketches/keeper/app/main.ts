import './style.css';
import {
  active, callsAt, choose, combine, explain, fight, find, goOn, inSlot, isHere, isOpen, join, josa, KEEPERS, links, nameOf, near, NIGHT, note, paths, petOf, place, power, seal, shelve, SIDE, skillLine, SLOTS, split, startYear, takeOut, tally, thingOf, totals, visit, waysOf, YEARS,
  type Act, type Active, type Beat, type Deed, type El, type Foe, type Join, type Keeper, type Reaction, type Result, type Run, type Skilled, type Thing, type Tool, type Took, type Trip, type Way,
} from '../core';
import { bareTool, elIcon, flames, FRONT_HOUSE, gust, CALENDAR, HAND, JOB, JOBS, LANTERN, lookOf, picture, REACT, SIGNS, smudge, SOUND, strike, TINT, type Look } from './art';
import { buzz, Sound } from './audio';
import { demo, plateBox } from './demo';
import { button, h } from './dom';
import { HOUSE, KITE } from './house';
import { CRY, figure, linkPath, PAW, skillDemo, SKILL, TABLE, WHEN, WHO } from './keepers';
import { book, bulk, calendar, choice, offered, seals, stamp, village, type Acts } from './views';
import { loadSave, writeSave } from './store';
import { CAPTION, DOES_JOB, LEARNT, LESSONS, natures, num, parts, plates, sec, tells, TIPS, traits, WAY, type Nature, type Plate } from './strings';

/** The village, the calendar and the book are pages over the table; the rest happens at the table. */
type Mode = 'keeper' | 'village' | 'book' | 'year' | 'lay' | 'fight' | 'won' | 'lost' | 'end';
const save = loadSave();
let trip: Trip = save.trips[save.open ?? 0] ?? startYear(save.open ?? 0, save.keeper);
/** The table of the trip, while it is being played on. */
let run: Run = trip.run;
let mode: Mode = save.asking !== null ? 'keeper' : save.open === null ? 'village' : trip.choosing || trip.done ? 'year' : 'lay';
/** Things named by the last loss; they stay marked until the next fight. */
let marked: number[] = [];
let picked: number | 'foe' | null = null;
/** While the strip over the table is tapped, each thing shows its part of the two totals. */
let adding = false;
/** After a fight: what each tool did, shown on the dishes instead of the plates. */
let took: Map<number, Took> | null = null;
let fresh: number[] = [];
let speed = 1;
const QUICK = 2.5;
const sound = new Sound();
sound.muted = !save.sound;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = document.getElementById('app')!;
const el = {
  steps: button('steps', null, () => {
    if ((mode === 'lay' || mode === 'lost') && !drag) page('year');
  }, { 'aria-label': '달력' }),
  page: h('div.page', { hidden: true }),
  mute: button('mute', h('i', { svg: SOUND }), () => {
    sound.muted = !sound.muted;
    persist();
    sound.tap();
    el.mute.classList.toggle('off', sound.muted);
  }, { 'aria-label': '소리' }),
  sky: h('section.sky'),
  facts: h('div.facts'),
  path: h('i.path'),
  foe: h('div.foe'),
  body: h('div.body'),
  hp: h('u'),
  hpText: h('em'),
  far: h('span.far', null, h('b'), h('small')),
  pips: h('span.pips'),
  lantern: h('i.lantern', { svg: LANTERN }),
  keeper: h('div.keeper', null, h('i.sits'), h('i.cries')),
  flock: h('div.flock'),
  sum: h('section.sum'),
  harm: h('b'),
  harmBy: h('i.delta'),
  harmOf: h('span'),
  time: h('b'),
  timeBy: h('i.delta'),
  timeOf: h('span'),
  track: h('div.track'),
  grid: h('div.grid'),
  tip: h('p.tip'),
  shelf: h('section.shelf'),
  next: h('div.next'),
  go: button('go', '싸움 시작', start),
  /** In the fight it takes the place of the start button. It answers the finger at once, not when it is lifted. */
  skill: h('button.skill', { type: 'button', onpointerdown: () => useSkill(), onclick: (e: Event) => (e as MouseEvent).detail === 0 && useSkill() }, h('i'), h('span', null, h('b'), h('small'))) as HTMLButtonElement,
  fast: button('fast', '빨리', hurry, { 'aria-label': '빨리 보기' }),
  low: h('div.low'),
  card: h('div.card', { hidden: true }),
  panel: h('div.panel', { hidden: true }),
  fx: h('div.fx'),
  scene: h('div.scene', { hidden: true }),
  toast: h('div.toast', { hidden: true }),
  hand: h('i.hand', { svg: HAND, hidden: true }),
};
el.mute.classList.toggle('off', sound.muted);
el.foe.append(el.body, h('i.blazes', { svg: flames }), h('i.frost'), h('span.bar', null, el.hp, el.hpText), el.far, el.pips);
el.sky.append(el.path, h('div.house', { svg: FRONT_HOUSE }), el.lantern, el.flock, el.keeper, el.foe, el.facts, el.tip);
el.track.append(h('u.base', null, h('em')), h('u.gain'), h('i.sun', { svg: SIGNS.sun }), h('i.home', { svg: SIGNS.home }), h('i.now'));
el.sum.append(
  h('div.harm', null, h('small', null, h('i', { svg: JOBS.hurt }), el.harmOf), h('p', null, el.harm, el.harmBy)),
  h('div.time', null, h('p', null, h('small', null, h('i', { svg: JOBS.time }), el.timeOf), el.time, el.timeBy), el.track),
);
el.low.append(el.shelf, h('footer', null, el.next, el.go, el.fast, el.skill));
app.append(
  h('header', null, el.steps, h('span', null, el.mute)),
  el.sky,
  el.sum,
  h('section.table', null, el.grid),
  el.low,
  el.panel,
  el.card,
  el.fx,
  el.hand,
  el.page,
  el.scene,
  el.toast,
);

function persist(): void {
  trip = { ...trip, run };
  // A year nobody has chosen a keeper for has not begun.
  if (mode !== 'keeper' || save.trips[trip.year]) save.trips[trip.year] = trip;
  save.record = note(save.record, run);
  save.sound = !sound.muted;
  writeSave(save);
}
let toastTimer = 0;
function toast(text: string): void {
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.toast.hidden = true), 1500);
}

// ---------- the pages between the nights ----------
const acts: Acts = {
  mute: button('mute', h('i', { svg: SOUND }), () => {
    sound.muted = !sound.muted;
    persist();
    sound.tap();
    for (const m of [acts.mute, el.mute]) m.classList.toggle('off', sound.muted);
  }, { 'aria-label': '소리' }),
  home: () => page('village'),
  book: () => page('book'),
  back: () => page('lay'),
  again: () => go(startYear(trip.year, run.keeper!)),
  open: (year) => {
    const going = save.trips[year];
    if (going && (going.done || going.night || !going.choosing)) go(going);
    else ask(year);
  },
  ask: () => ask(trip.year),
  choose: (keeper) => {
    const year = save.asking!;
    const going = save.trips[year];
    save.asking = null;
    save.keeper = keeper;
    go(going?.run.keeper === keeper ? going : startYear(year, keeper));
  },
  visit: (night) => {
    persist();
    const next = visit(trip, night);
    if (next) go(next);
  },
  take: (pick) => {
    const same = trip.again?.pick === pick;
    const before = trip.run.nextId;
    trip = choose(trip, pick)!;
    run = trip.run;
    fresh = same ? [] : run.things.filter((t) => t.id >= before && run.at[t.id] === undefined).map((t) => t.id);
    marked = [];
    sound.merge(2);
    page('lay');
    if (same) toast('상도 그때 그대로예요');
    arrivals(YEARS[trip.year]!.nights[trip.night]!.offers[pick]!.gifts.map((g) => thingOf(g)).flatMap((t) => (t.tool ? [t.tool] : t.el === 'bolt' ? [t.el] : [])));
  },
  show: (offer) => scenes(offer.gifts.map((g) => thingOf(g)).map((t) => t.tool ?? t.el!).filter((k, i, l) => l.indexOf(k) === i)),
  about: (foe) => toast(traits(foe).map((t) => t.text).join('\n') || '성질이 없는 액이에요'),
  pair: (tool, e) => scenes([tool], (() => {
    const a = loose({ id: 0, tool, el: e, lv: 1, elv: 1 });
    return { a, look: e, plates: plates(a, power(a, PLAIN)) };
  })()),
};
const PLAIN: Foe = { name: '', hp: 1, far: 50 };
acts.mute.classList.toggle('off', sound.muted);
/** Which keeper for this year? Another one than before means beginning the year again. */
let wanted: Keeper = save.keeper;
function ask(year: number): void {
  const now = save.trips[year]?.run.keeper ?? save.keeper;
  wanted = isHere(save.record, now) ? now : 'dog';
  save.asking = year;
  page('keeper');
}
function asking(): HTMLElement {
  const year = save.asking!;
  const going = save.trips[year];
  return choice(year, wanted, going, save.record, acts, (k) => {
    if (k !== wanted) cry(k);
    wanted = k;
    render();
  }, () => {
    if (going) {
      save.asking = null;
      go(going);
    } else if (KEEPERS.some((k) => k !== 'dog' && isHere(save.record, k))) page('village');
  });
}
const cry = (k: Keeper): void => (k === 'dog' ? sound.bark() : k === 'magpie' ? sound.caw() : sound.roar());
/** Turns to another trip, or another night of this one. */
function go(next: Trip): void {
  trip = next;
  run = trip.run;
  page(trip.choosing || trip.done ? 'year' : 'lay');
}
function page(to: 'keeper' | 'village' | 'book' | 'year' | 'lay'): void {
  took = null;
  picked = null;
  adding = false;
  el.panel.hidden = true;
  document.querySelector('.finale')?.remove();
  calmDown();
  mode = to;
  app.dataset.mode = mode;
  if (to !== 'keeper') {
    save.asking = null;
    save.open = to === 'village' || to === 'book' ? null : trip.year;
  }
  persist();
  sound.tap();
  render();
}
function paper(): void {
  const pages: Partial<Record<Mode, () => HTMLElement>> = { keeper: asking, village: () => village(save.trips, save.record, acts), book: () => book(save.record, acts), year: () => calendar(trip, save.record, acts) };
  const make = pages[mode];
  el.page.hidden = !make;
  el.page.replaceChildren(...(make ? [make()] : []));
}

// ---------- drawing ----------
/** A place on the table: the picture to the left, its number plates beside it, and room on every edge for the marks between neighbours. */
const EDGE = 9;
let cw = 111;
let cell = 72;
let pic = 53;
function measure(): void {
  const pad = getComputedStyle(app);
  const [tall, wide] = [app.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom), app.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight)];
  // Everything but the board and the sky needs about 246 px; the sky gets 178.
  cell = Math.max(66, Math.min(104, Math.floor((tall - 424) / SIDE)));
  cw = Math.min(132, Math.floor((wide - 26) / SIDE));
  pic = Math.min(cell - 16, cw - 58);
  for (const [k, v] of [['cw', cw], ['ch', cell], ['pic', pic]] as const) app.style.setProperty(`--${k}`, `${v}px`);
}
const loose = (thing: Thing): Active => active({ ...run, things: [thing], at: { [thing.id]: 4 } })[0]!;

/** What stands beside a tool: its numbers, or its part of the totals, or after a fight what it did. */
function beside(a: Active): HTMLElement {
  const { foe } = run;
  const p = power(a, foe);
  const did = took?.get(a.thing.id);
  const list = did ? outcome(did, a) : (adding && !p.help ? parts(p, foe) : plates(a, p)).map(plateBox);
  if (!did && !adding && a.times > 1) list.find((n) => n.classList.contains(a.thing.el === 'water' ? 'time' : 'hurt'))?.classList.add('up');
  return h(`span.plates${list.length > 2 ? '.three' : ''}`, null, ...list);
}
/** Small bars: harm done and time bought, a nought as well, because that answers a question too. */
const outcome = (did: Took, a: Active): HTMLElement[] => shares(did, JOB[a.thing.tool!]);
function shares(did: Took, job: Plate['job'] = run.keeper === 'dog' ? 'time' : 'hurt'): HTMLElement[] {
  const all = [...took!.values()];
  const bar = (job: Plate['job'], word: string, text: string, n: number, most: number): HTMLElement => {
    const box = plateBox({ job, word, text });
    box.classList.add('did');
    box.classList.toggle('none', n <= 0);
    box.append(h('u', { style: `width:${most ? Math.max(n > 0 ? 6 : 0, (100 * n) / most) : 0}%` }));
    return box;
  };
  const harm = bar('hurt', '피해', String(did.harm), did.harm, Math.max(...all.map((x) => x.harm)));
  const time = bar('time', '번 시간', `${sec(did.bought)}초`, did.bought, Math.max(...all.map((x) => x.bought)));
  const help = bar('help', '옆', `+${Math.round(did.helped)}번`, did.helped, Math.max(...all.map((x) => x.helped)));
  if (job === 'help') return [help, did.harm ? harm : null, did.bought ? time : null].filter((x) => x !== null);
  return job === 'hurt' ? [harm, time] : [time, harm];
}
function draw(thing: Thing, now?: Active): HTMLElement {
  // On the table a tool may be bigger than by itself, or wear an element that is not its own.
  const box = h(`div.item${thing.tool ? '' : '.bare'}${now?.from === undefined ? '' : '.worn'}`, { 'data-id': thing.id }, thing.tool ? h(`i.rim.${JOB[thing.tool]}`) : null, h('div.art', { svg: picture(now?.thing ?? thing, now) }));
  if (thing.tool) box.append(beside(now ?? loose(thing)));
  else if (thing.elv > 1) box.append(h('span.plates', null, h('b.plate.two', null, h('em', null, thing.elv > 2 ? '거센' : '큰'))));
  return box;
}

/** Draws the board of any run: the real one, or the one there would be if the finger let go now. */
const seat = (slot: number): { x: number; y: number } => ({ x: (slot % SIDE) * cw + EDGE + pic / 2, y: (Math.floor(slot / SIDE) + 0.5) * cell });
/** The links of this keeper from dish to dish, always there; those with a reaction on them, or an element passing along, light up in its colour. */
function strings(view: Run, crew: Map<number, Active>): HTMLElement {
  const lit = new Map<string, Look>();
  const key = (x: number, y: number): string => [x, y].sort((p, q) => p - q).join();
  for (const l of links(view)) lit.set(key(view.at[l.a]!, view.at[l.b]!), REACT[l.what].look);
  for (const a of crew.values()) if (a.from !== undefined) lit.set(key(a.slot, view.at[a.from]!), a.out ? 'plain' : lookOf(a.thing, a.ice));
  const d = (x: number, y: number): string => linkPath(x, y, seat, cell * 0.58);
  const all = paths(view.keeper);
  return h('i.strings', { svg: `<svg width="${cw * SIDE}" height="${cell * SIDE}" aria-hidden="true">${all.map(([x, y]) => `<path class="bed" d="${d(x, y)}"/>`).join('')}${all.map(([x, y]) => `<path d="${d(x, y)}"/>`).join('')}${all.flatMap(([x, y]) => (lit.has(key(x, y)) ? [`<path class="lit" stroke="${TINT[lit.get(key(x, y))!][0]}" d="${d(x, y)}"/>`] : [])).join('')}</svg>` });
}
let linkWas = new Set<string>();
function table(view: Run, ghostly: number | null = null): void {
  const crew = new Map(active(view).map((a) => [a.thing.id, a]));
  el.grid.replaceChildren(strings(view, crew), ...Array.from({ length: SLOTS }, (_, i) => h('div.dish', { 'data-slot': i })));
  for (const thing of view.things) {
    const at = view.at[thing.id];
    if (at === undefined) continue;
    const a = crew.get(thing.id)!;
    const box = draw(thing, a);
    box.style.left = `${(at % SIDE) * cw}px`;
    box.style.top = `${Math.floor(at / SIDE) * cell}px`;
    if (marked.includes(thing.id)) box.append(h('b.mark', null, '!'));
    if (thing.id === ghostly) {
      box.classList.add('soon');
      name(nameOf(a.thing, a.ice));
    }
    el.grid.append(box);
  }
  // Marks on the edges between neighbours: a reaction, or a bell that hurries the thing beside it.
  const edges = new Map<string, { x: number; y: number; what?: Reaction; bell?: true; pack?: true }>();
  for (const l of links(view)) {
    const [x, y] = [view.at[l.a]!, view.at[l.b]!];
    edges.set(`${x}-${y}`, { x, y, what: l.what });
  }
  for (const a of crew.values())
    for (const [ids, more] of [[a.bells, { bell: true }], [a.mates ?? [], { pack: true }]] as const) for (const id of ids) {
      const [x, y] = [a.slot, view.at[id]!].sort((p, q) => p - q) as [number, number];
      edges.set(`${x}-${y}`, { ...edges.get(`${x}-${y}`), x, y, ...more });
    }
  // Two marks that cross in the corner between four dishes stand side by side, without their words.
  const crossing = (x: number, y: number): boolean => y - x === 4 || (y - x === 2 && x % SIDE > 0) ? edges.has(y - x === 4 ? `${x + 1}-${y - 1}` : `${x - 1}-${y + 1}`) : false;
  const seen = new Set<string>();
  for (const { x, y, what, bell, pack } of edges.values()) {
    const key = `${x}-${y}-${what ?? (pack ? 'pack' : '')}`;
    seen.add(key);
    const side = y - x === 1;
    const over = y - x === 2 && y % SIDE === 2 && x % SIDE === 0;
    const slant = !side && !over && y - x !== SIDE;
    const tight = crossing(x, y);
    const react = what && REACT[what];
    const mark = h(`b.link.${side ? 'side' : 'flat'}.${react ? `${react.look}.${what}` : pack ? 'pack' : 'bells'}${linkWas.has(key) ? '' : '.new'}`, null,
      pack ? h('i.paw', { svg: PAW }) : null, bell ? h('i.hurry', { svg: SIGNS.bell }) : null, react ? h('i', { svg: elIcon(react.look) }) : null, react && !tight ? h('span', null, react.word) : null);
    const [p, q] = [seat(x), seat(y)];
    mark.style.left = `${side ? (y % SIDE) * cw : slant ? (p.x + q.x) / 2 + (tight ? (y - x === 4 ? -15 : 15) : 0) : over ? cw + EDGE + pic / 2 : p.x}px`;
    mark.style.top = `${side ? p.y : over ? p.y - cell / 2 : Math.floor(y / SIDE) * cell}px`;
    el.grid.append(mark);
    if (what && !linkWas.has(key)) sing(what);
    else if (pack && !linkWas.has(key)) sound.fuse();
  }
  linkWas = seen;
  strength(view);
}
/** What is being made, or a hint, over the roof. */
function name(text: string): void {
  el.tip.textContent = text;
  el.tip.classList.add('name');
}

// ---------- the strip: how strong the table is ----------
let was = { foe: PLAIN, harm: 0, time: 0 };
let calling = 0;
/** The two totals of a table, and by how much they differ from those of the table as it lies (or lay). */
function strength(view: Run): void {
  if (took || mode === 'fight') return;
  const { foe } = run;
  const now = totals(view);
  const told = (node: HTMLElement, by: number, text: string): void => {
    node.textContent = Math.abs(by) < 0.05 ? '' : `${by > 0 ? '+' : '\u2212'}${text}`;
    node.classList.toggle('down', by < 0);
    if (node.textContent) node.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'none' }], { duration: 320 });
  };
  figures(now.harm, now.time);
  el.harmOf.textContent = `1초에 피해${foe.fog ? ' · 안개 걷힌 뒤' : foe.shell ? ' · 껍질 깬 뒤' : ''}`;
  el.timeOf.textContent = '버는 시간';
  const base = was.foe === run.foe ? was : { ...now };
  told(el.harmBy, now.harm - base.harm, num(Math.abs(now.harm - base.harm)));
  told(el.timeBy, now.time - base.time, `${sec(Math.abs(now.time - base.time))}`);
  clearTimeout(calling);
  if (drag) return;
  was = { foe: run.foe, harm: now.harm, time: now.time };
  calling = window.setTimeout(() => {
    el.harmBy.textContent = '';
    el.timeBy.textContent = '';
  }, 1600);
}
function figures(harm: number, time: number): void {
  el.harm.textContent = num(harm);
  el.time.textContent = `+${sec(time)}초`;
  track(0, run.foe.far + time);
}
/** The one picture of time: from the sky to the house, lengthened by what is bought, at most up to the morning. `at` and `end` are tenths of a second since the start. */
function track(at: number, end: number): void {
  const { far } = run.foe;
  const part = (n: number): string => `${(100 * Math.max(0, Math.min(NIGHT, n))) / NIGHT}%`;
  const set = (k: string, v: string): void => el.track.style.setProperty(k, v);
  set('--far', part(far));
  set('--end', part(end));
  set('--at', part(at));
  el.track.classList.toggle('full', end >= NIGHT);
  el.track.querySelector('.base em')!.textContent = `${far / 10}초`;
}
el.sum.addEventListener('pointerup', () => {
  if (mode !== 'lay' || drag) return;
  adding = !adding;
  sound.tap();
  render();
});
function sing(what: Reaction): void {
  if (what === 'out') sound.fizz();
  else if (what === 'blaze') sound.fire(true);
  else if (what === 'spark') sound.bolt(false);
  else sound.water(true);
}

function render(): void {
  measure();
  app.dataset.mode = mode;
  paper();
  const { foe } = run;
  const { name: title, nights } = YEARS[trip.year]!;
  el.steps.replaceChildren(
    h('i.cal', { svg: CALENDAR }),
    h('b', null, `${title} · ${nights[trip.night]!.name}`),
    h('span', null, ...nights.map((_, i) => h(`i${i < trip.night || trip.done ? '.done' : i === trip.night ? '.now' : ''}`))),
  );
  el.keeper.firstElementChild!.innerHTML = figure(run.keeper!);
  el.keeper.lastElementChild!.innerHTML = figure(run.keeper!, true);
  el.body.innerHTML = smudge(foe);
  el.facts.replaceChildren(h('b', null, foe.name), ...traits(foe).map((t) => h('span', null, h('i', { svg: elIcon(t.look) }), t.text)));
  health(foe.hp);
  settle(1);

  table(run);
  const rest = run.things.filter((t) => run.at[t.id] === undefined);
  const cols = Math.max(6, Math.ceil(rest.length / 2));
  el.shelf.classList.toggle('tight', rest.length > cols);
  el.shelf.style.setProperty('--cols', String(cols));
  el.shelf.style.setProperty('--rows', rest.length > cols ? '2' : '1');
  el.shelf.style.setProperty('--s', `${Math.min((app.clientWidth - 20) / cols - 3, rest.length > cols ? 25 : 50)}px`);
  el.shelf.replaceChildren(...rest.map((t) => h(`div.slot${fresh.includes(t.id) ? '.fresh' : ''}`, { 'data-shelf': t.id }, draw(t))));
  if (!rest.length) el.shelf.append(h('p', null, '모두 상에 올렸어요'));

  const later = nights[trip.night + 1];
  el.next.replaceChildren(...(later ? [h('small', null, `다음은 ${later.name}`), offered(later.offers)] : [h('small', null, '마지막 밤이에요')]));
  el.go.disabled = !run.things.some((t) => t.tool && run.at[t.id] !== undefined);
  const taught = learnt();
  el.tip.classList.remove('name');
  el.tip.textContent = mode !== 'lay' ? '' : adding ? '모두 더하면 이 숫자예요' : ((taught ? LEARNT[trip.night] : trip.night === 1 && trip.year ? TABLE[run.keeper!] : packing() ? '똑같은 도구를 옆에 붙여 보세요' : TIPS[`${trip.year} ${trip.night}`]) ?? '');
  el.sum.classList.toggle('adding', adding);
  el.go.classList.toggle('call', taught);
  point(taught || mode !== 'lay' || scene ? null : lesson());
  card();
}
/** What the hand teaches tonight; only in the first year. */
const teaching = (): (typeof LESSONS)[number] | undefined => (trip.year === 0 ? LESSONS[trip.night] : undefined);
/** With the dog, equal tools need only lie side by side: then that is the lesson about growing. */
const packing = (): boolean => run.keeper === 'dog' && teaching() === 'merge' && run.things.some((a) => a.tool && run.things.some((b) => b !== a && b.tool === a.tool && b.lv === a.lv));
function learnt(): boolean {
  const on = active(run).flatMap((a) => (a.thing.tool ? [a.thing] : []));
  const what = teaching();
  if (what === 'pour') return on.some((t) => t.el === 'fire');
  if (what === 'water') return on.some((t) => t.el === 'water');
  if (what === 'blaze') return active(run).some((a) => a.thing.tool && a.thing.el === 'fire' && a.times > 1 && !a.out);
  if (what === 'merge') return on.some((t) => t.lv > 1 || t.elv > 1);
  return false;
}
/** What the pointing hand shows: from one thing to another, or to a place. */
function lesson(): [Element, Element] | null {
  const bare = (e: El) => run.things.find((t) => !t.tool && t.el === e);
  const put = (a: Thing | undefined, b: Thing | undefined): [Element, Element] | null => {
    const [x, y] = [a && boxOf(a.id), b && boxOf(b.id)];
    return x && y ? [x, y] : null;
  };
  const tool = (t: Tool, not?: Thing) => run.things.find((x) => x.tool === t && x !== not && run.at[x.id] !== undefined) ?? run.things.find((x) => x.tool === t && x !== not);
  const what = teaching();
  if (what === 'pour') return put(bare('fire'), tool('arrow'));
  if (what === 'water') return put(bare('water'), run.things.find((t) => t.tool && !t.el) ?? tool('arrow'));
  if (what === 'blaze') {
    const fire = run.things.find((t) => t.tool && t.el === 'fire' && run.at[t.id] !== undefined);
    if (!fire) return put(bare('fire'), run.things.find((t) => t.tool && run.at[t.id] !== undefined));
    const free = near(run.keeper, active(run).find((a) => a.thing.id === fire.id)!.slot).find((s) => !inSlot(run, s));
    const wind = bare('wind');
    const from = wind && boxOf(wind.id);
    return from && free !== undefined ? [from, el.grid.querySelector(`[data-slot='${free}']`)!] : null;
  }
  if (what === 'merge') {
    if (packing()) for (const a of run.things) for (const b of run.things) {
      if (a === b || !a.tool || run.at[a.id] !== undefined || run.at[b.id] === undefined || b.tool !== a.tool || b.lv !== a.lv) continue;
      const free = near('dog', run.at[b.id]!).find((s) => !inSlot(run, s));
      const from = boxOf(a.id);
      return from && free !== undefined ? [from, el.grid.querySelector(`[data-slot='${free}']`)!] : null;
    }
    // Two of the same size, the second one on the table if possible.
    for (const a of run.things) for (const b of run.things) if (run.at[a.id] === undefined && !(a.tool && a.el) && join(a, b)?.how === 'merge') return put(a, b);
  }
  return null;
}

function health(hp: number): void {
  const { foe } = run;
  el.hp.style.transform = `scaleX(${hp / foe.hp})`;
  el.hpText.textContent = String(hp);
  el.foe.style.setProperty('--big', String((0.75 + 0.25 * (hp / foe.hp)) * bulk(foe)));
}
/** Puts the 액 between the top of the sky (1) and the lantern (0). */
let height = 1;
function settle(dist: number): void {
  height = dist;
  const { foe } = run;
  const top = el.facts.offsetHeight + 6;
  const end = Math.max(top + 14, el.sky.clientHeight - 110);
  const y = top + (1 - dist) * (end - top);
  el.foe.style.translate = `-50% ${y}px`;
  el.path.style.top = `${y + 60}px`;
  if (mode === 'fight') el.far.firstElementChild!.textContent = `${sec(Math.max(0, dist * foe.far - flying))}초`;
}
/** Tenths of a second pushed back but still on their way: to the 액 (the gust is in the air), and to the countdown. */
let coming = 0;
let flying = 0;

/** The middle of a thing's picture. */
const spot = (box: Element): { x: number; y: number } => {
  const p = local(box);
  return box.closest('.grid') ? { x: p.x - p.w / 2 + EDGE + pic / 2, y: p.y } : p;
};
const boxOf = (id: number): HTMLElement | null => app.querySelector(`.item[data-id='${id}']:not(.ghost)`);
const local = (node: Element): { x: number; y: number; w: number; h: number } => {
  const a = app.getBoundingClientRect();
  const b = node.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height };
};

let pointing: Animation | null = null;
function point(pair: [Element, Element] | null): void {
  pointing?.cancel();
  el.hand.hidden = true;
  if (!pair) return;
  const [p, q] = [spot(pair[0]), spot(pair[1])];
  el.hand.hidden = false;
  const at = (s: { x: number; y: number }, scale = 1): string => `translate(${s.x - 8}px, ${s.y + 2}px) scale(${scale})`;
  pointing = el.hand.animate(
    [{ transform: at(p, 1.15), opacity: 0 }, { transform: at(p), opacity: 1, offset: 0.2 }, { transform: at(q), opacity: 1, offset: 0.7 }, { transform: at(q), opacity: 1, offset: 0.85 }, { transform: at(q, 1.15), opacity: 0 }],
    { duration: 1900, iterations: Infinity, easing: 'ease-in-out' },
  );
}

/** What the tapped thing does, shown first and told second, and how to take it apart. */
function card(): void {
  const { foe } = run;
  app.querySelectorAll('.item.picked').forEach((n) => n.classList.remove('picked'));
  const thing = typeof picked !== 'number' || mode !== 'lay' ? undefined : find(run, picked);
  el.card.hidden = !thing && !(picked === 'foe' && mode === 'lay' && natures(foe).length);
  if (el.card.hidden) return el.card.replaceChildren();
  if (!thing) {
    const kinds = natures(foe);
    el.card.replaceChildren(
      h('div.shows', null, ...kinds.map((k) => button('show', demo(k).node, () => scenes([k]), { 'aria-label': '크게 보기' }))),
      h('div.words', null, h('div.head', null, h('b', null, foe.name)), ...traits(foe).map((t) => h('p.trait', null, h('i', { svg: elIcon(t.look) }), t.text))),
    );
    return;
  }
  boxOf(thing.id)?.classList.add('picked');
  const now = active(run).find((a) => a.thing.id === thing.id) ?? loose(thing);
  const undo = (label: string, act: (r: Run, id: number) => Run | null) => button('apart', label, () => {
    run = act(run, thing.id)!;
    picked = null;
    sound.thud();
    change();
  });
  const shown = now.thing;
  const pet = petOf(shown);
  const job = thing.tool && JOB[thing.tool];
  const lender = now.from === undefined ? undefined : find(run, now.from);
  const worn = { a: now, look: now.out ? 'plain' : lookOf(shown, now.ice), plates: plates(now, power(now, foe)) } as const;
  el.card.replaceChildren(
    h('div.shows', null, thing.tool ? button('show', demo(thing.tool, worn).node, () => scenes([thing.tool!], worn), { 'aria-label': '크게 보기' }) : h('div.show.alone', { svg: picture(thing, now) })),
    h('div.words', null,
      h('div.head', null, h('b', null, nameOf(shown, now.ice)), pet && !now.ice ? h('small', null, `${pet}이에요`) : null),
      job ? h(`b.sign.${job}`, null, h('i', { svg: JOBS[job] }), h('span', null, DOES_JOB[job])) : null,
      ...tells(now, foe).map((t) => h('p', null, t)),
      lender ? h('p', null, `기운은 ${nameOf(lender)}에서 나눠 받았어요.`) : null,
      now.mates ? h('p', null, '똑같은 도구와 붙어 있어서 커졌어요.') : null,
      h('div.undo', null, thing.tool && thing.el ? undo('기운 빼기', takeOut) : null, (thing.tool ? thing.lv : thing.elv) > 1 ? undo('둘로 나누기', split) : null),
    ),
  );
}

// ---------- the first time something arrives ----------
type Kind = Tool | El | Nature | Keeper;
const isKeeper = (k: Kind): k is Keeper => (KEEPERS as readonly Kind[]).includes(k);
let scene: { rest: Kind[]; timers: number[] } | null = null;
/** Shows a tool or a nature at work, one after the other; a tap goes on to the next. */
function scenes(kinds: Kind[], worn?: Parameters<typeof demo>[1]): void {
  scene?.timers.forEach(clearTimeout);
  const kind = kinds[0];
  if (!kind) {
    scene = null;
    el.scene.hidden = true;
    el.scene.replaceChildren();
    if (mode === 'lay') render();
    return;
  }
  if (!save.seen.includes(kind)) {
    save.seen = [...save.seen, kind];
    persist();
  }
  const alone = kind === 'fire' || kind === 'water' || kind === 'wind' || kind === 'bolt' ? kind : null;
  if ((kind in JOB || alone) && !worn) {
    // The tool as it comes, or the element in an arrow, against an 액 of no particular nature.
    const a = loose({ id: 0, tool: alone ? 'arrow' : (kind as Tool), ...(alone ? { el: alone } : {}), lv: 1, elv: 1 });
    worn = { a, look: alone ?? 'plain', plates: plates(a, power(a, PLAIN)) };
  }
  const d = isKeeper(kind) ? skillDemo(kind) : demo(alone ? 'arrow' : (kind as Tool | Nature), worn);
  const job = kind in JOB ? JOB[kind as Tool] : null;
  el.scene.hidden = false;
  el.scene.replaceChildren(d.node, h(`p.caption${job ? `.${job}` : ''}`, null, job ? h('i', { svg: JOBS[job] }) : null, isKeeper(kind) ? SKILL[kind] : CAPTION[kind]), h('i.skip', { svg: SIGNS.bell }));
  el.hand.hidden = true;
  const at = (part: number, play: () => void): number => window.setTimeout(play, d.ms * part);
  const noise: Record<Kind, [number, () => void][]> = {
    fire: [[0.28, () => sound.arrow()], [0.42, () => sound.fire(false)]],
    water: [[0.28, () => sound.arrow()], [0.42, () => sound.water(false)]],
    wind: [[0.28, () => sound.arrow()], [0.42, () => sound.hit(9)]],
    bolt: [[0.28, () => sound.arrow()], [0.42, () => sound.bolt(false)]],
    arrow: [[0.28, () => sound.arrow()], [0.42, () => sound.hit(9)]],
    salt: [[0.22, () => sound.salt()], [0.38, () => sound.hit(8)], [0.56, () => sound.salt()], [0.72, () => sound.hit(8)]],
    fan: [[0.22, () => sound.fan()], [0.46, () => sound.gain()]],
    bell: [[0.12, () => sound.bell(false)], [0.42, () => sound.hit(9)], [0.6, () => sound.hit(9)], [0.78, () => sound.hit(9)]],
    kite: [[0.18, () => sound.fan()], [0.34, () => sound.shield()]],
    icy: [[0.2, () => sound.dull()], [0.62, () => sound.fire(true)]],
    burning: [[0.2, () => sound.dull()], [0.62, () => sound.water(false)]],
    fog: [[0.1, () => sound.whiff()], [0.36, () => sound.fan()], [0.54, () => sound.fan()], [0.74, () => sound.hit(9)]],
    dog: [[0.42, () => sound.bark()]],
    magpie: [[0.42, () => sound.caw()], [0.6, () => sound.hit(9)], [0.7, () => sound.hit(9)], [0.8, () => sound.hit(9)]],
    tiger: [[0.22, () => sound.hit(9)], [0.42, () => sound.roar()], [0.62, () => sound.hit(30)], [0.8, () => sound.hit(30)]],
    shell: [[0.13, () => sound.ting()], [0.4, () => sound.crack()], [0.58, () => sound.crack()], [0.74, () => sound.hit(9)]],
  };
  scene = { rest: kinds.slice(1), timers: [...noise[kind].map(([p, play]) => at(p, play)), at(1, () => scenes(kinds.slice(1)))] };
}
/** The gifts and natures of this night that have not been met before. */
function arrivals(gifts: Kind[] = []): void {
  if (mode === 'lay') scenes([...(save.seen.includes(run.keeper!) ? [] : [run.keeper!]), ...gifts, ...natures(run.foe)].filter((k) => !save.seen.includes(k)));
}
function change(): void {
  const known = save.record.book.length;
  persist();
  if (save.record.book.length > known) toast(`${save.record.book.slice(known).map((k) => nameOf({ tool: k.split(' ')[1] as Tool, el: k.split(' ')[0] as El, lv: 1, elv: 1 })).join(', ')}, 책에 적었어요`);
  render();
}

// ---------- dragging ----------
type Drop = { type: 'join'; id: number; made: Join } | { type: 'slot'; at: number } | { type: 'shelf' } | null;
interface Drag {
  thing: Thing;
  ghost: HTMLElement;
  touch: boolean;
  x0: number;
  y0: number;
  moved: boolean;
  drop: Drop;
  key: string;
}
let drag: Drag | null = null;

app.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (scene) return scenes(scene.rest);
  if (!el.page.hidden) return;
  if (mode === 'fight') {
    if ((e.target as Element).closest('.sky')) hurry();
    return;
  }
  if (mode !== 'lay' || drag || !e.isPrimary) return;
  const target = e.target as Element;
  if (target.closest('.card, button, .sum')) return;
  if (target.closest('.foe, .facts')) {
    picked = picked === 'foe' ? null : 'foe';
    sound.tap();
    return card();
  }
  if (target.closest('.keeper')) return scenes([run.keeper!]);
  const source = target.closest<HTMLElement>('.item') ?? target.closest('.slot')?.querySelector<HTMLElement>('.item') ?? null;
  const thing = source && find(run, Number(source.dataset.id));
  if (!thing) {
    picked = null;
    card();
    return;
  }
  // The finger's events go to the page even if the thing under it is drawn again.
  target.releasePointerCapture?.(e.pointerId);
  drag = { thing, ghost: draw(thing, active(run).find((a) => a.thing.id === thing.id)), touch: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, moved: false, drop: null, key: '' };
});

/** The board with the held thing lifted off it, and small pictures of what it would become on each thing that takes it. */
function lifted(d: Drag): void {
  table(shelve(run, d.thing.id));
  for (const other of run.things) {
    const made = join(d.thing, other);
    const box = boxOf(other.id);
    if (!box) continue;
    if (made) {
      box.classList.add('mate');
      box.closest('.slot')?.classList.add('mateslot');
      box.append(h('span.becomes', { svg: picture(made.thing) }));
    } else if (box.closest('.slot')) box.classList.add('dim');
  }
}
function lift(d: Drag): void {
  d.moved = true;
  picked = null;
  card();
  pointing?.cancel();
  el.hand.hidden = true;
  boxOf(d.thing.id)?.classList.add('lifted');
  d.ghost.classList.add('ghost');
  app.append(d.ghost);
  app.classList.add('holding');
  sound.lift();
  lifted(d);
}

/** Where the held thing would go from here: x and y are its middle, fy the finger. */
function aim(d: Drag, x: number, y: number, fy: number): Drop {
  for (const slot of el.shelf.querySelectorAll<HTMLElement>('.mateslot')) {
    const b = local(slot);
    if (Math.abs(x - b.x) < b.w / 2 && Math.abs(fy - b.y) < b.h / 2 + 2) {
      const id = Number(slot.dataset.shelf);
      return { type: 'join', id, made: join(d.thing, find(run, id)!)! };
    }
  }
  const g = local(el.grid);
  const cx = Math.floor((x - g.x + g.w / 2) / cw);
  const cy = Math.floor((y - g.y + g.h / 2) / cell);
  if (cx >= 0 && cy >= 0 && cx < SIDE && cy < SIDE) {
    const at = cy * SIDE + cx;
    const there = inSlot(run, at);
    const made = there && join(d.thing, there);
    return made ? { type: 'join', id: there.id, made } : { type: 'slot', at };
  }
  return y > g.y + g.h / 2 ? { type: 'shelf' } : null;
}
const after = (d: Drag, to: Drop): Run | null => (to?.type === 'join' ? combine(run, d.thing.id, to.id) : to?.type === 'slot' ? place(run, d.thing.id, to.at) : null);

document.addEventListener('pointermove', (e) => {
  if (!drag || !e.isPrimary) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
    lift(drag);
  }
  const rect = app.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const fy = e.clientY - rect.top;
  // On a phone the thing floats above the finger, so that it can be seen.
  const y = fy - (drag.touch ? cell * 0.55 : 0);
  drag.ghost.style.transform = `translate(${x - pic / 2}px, ${y - pic / 2}px)`;
  drag.drop = aim(drag, x, y, fy);
  const to = drag.drop;
  const key = JSON.stringify(to && [to.type, 'id' in to ? to.id : 'at' in to ? to.at : 0]);
  if (key === drag.key) return;
  drag.key = key;
  const next = after(drag, to);
  const id = to?.type === 'join' ? to.id : drag.thing.id;
  const shown = next && next.at[id] !== undefined;
  // What lies under the finger is drawn as it would be; the neighbours answer at once.
  el.tip.textContent = '';
  if (shown) table(next, id);
  else lifted(drag);
  el.shelf.querySelectorAll('.join').forEach((n) => n.classList.remove('join'));
  if (to?.type === 'join' && !shown) {
    boxOf(to.id)?.classList.add('join');
    name(nameOf(to.made.thing));
  }
  drag.ghost.classList.toggle('set', !!shown);
  drag.ghost.classList.toggle('home', to?.type === 'shelf' || !to);
  el.shelf.classList.toggle('open', to?.type === 'shelf' && run.at[drag.thing.id] !== undefined);
});

function drop(cancelled: boolean): void {
  const d = drag;
  drag = null;
  if (!d) return;
  if (!d.moved) {
    if (cancelled) return;
    picked = picked === d.thing.id ? null : d.thing.id;
    sound.tap();
    card();
    return;
  }
  d.ghost.remove();
  app.classList.remove('holding');
  el.shelf.classList.remove('open');
  const to = cancelled ? null : d.drop;
  const next = after(d, to);
  fresh = [];
  if (next || to) marked = [];
  if (next) run = next;
  else if (to?.type === 'shelf') run = shelve(run, d.thing.id);
  if (to?.type === 'join') {
    const { how, thing, back } = to.made;
    if (how === 'merge') sound.merge(2);
    else sound.fuse();
    buzz(how === 'merge' ? 20 : [15, 25, 40]);
    const pet = petOf(thing);
    if (back) toast('있던 기운은 선반에 뒀어요');
    if (pet && how !== 'merge' && save.record.book.includes(`${thing.el} ${thing.tool}`)) toast(`${nameOf(thing)}, ${pet}이에요!`);
  } else if (to) {
    sound.thud();
    buzz(8);
  }
  change();
  if (to?.type === 'join') {
    const box = boxOf(to.id);
    box?.classList.add('born');
    if (box) burst(spot(box), 14, TINT[lookOf(to.made.thing)][0]);
  }
}
document.addEventListener('pointerup', (e) => e.isPrimary && drop(false));
document.addEventListener('pointercancel', (e) => e.isPrimary && drop(true));
document.addEventListener('contextmenu', (e) => e.preventDefault());

function burst(at: { x: number; y: number }, n: number, colour: string, reach = 34): void {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const s = h('i.mote', { style: `background:${colour}` });
    el.fx.append(s);
    const a = (i / n) * Math.PI * 2;
    const far = reach + (i % 3) * reach * 0.4;
    s.animate([{ transform: `translate(${at.x}px,${at.y}px) scale(1)` }, { transform: `translate(${at.x + Math.cos(a) * far}px,${at.y + Math.sin(a) * far}px) scale(0)` }], { duration: 480, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

// ---------- the fight ----------
function hurry(): void {
  if (mode !== 'fight') return;
  speed = speed === 1 ? QUICK : 1;
  sound.rate = speed;
  el.fast.textContent = speed > 1 ? '천천히' : '빨리';
}
/** The fight on screen: how it goes as things stand, and where it has got to. Using the skill changes only what is still to come. */
let now_: { result: Result; t: number; worth: Skilled[] } | null = null;
function useSkill(): void {
  if (mode !== 'fight' || !now_ || now_.result.skill) return;
  const at = Math.max(1, Math.floor(now_.t) + 1);
  if (at > now_.result.time) return;
  now_.result = fight(run, true, {}, at);
  if (!save.seen.includes(`used ${run.keeper}`)) save.seen = [...save.seen, `used ${run.keeper}`];
  el.tip.textContent = '';
  el.skill.disabled = true;
  el.skill.querySelector('small')!.textContent = '썼어요';
  buzz([30, 30, 60]);
}
/** What the skill would bring at this very moment, on its button; for the magpie, as many birds on the roof as calls. */
function offer(t: number, dist: number): void {
  if (!now_ || now_.result.skill) return;
  const at = now_.worth[Math.max(1, Math.floor(t) + 1)];
  const time = run.keeper === 'dog' || (!!at && !at.harm && at.bought > 0);
  el.skill.querySelector('small')!.textContent = time ? `지금 +${sec(at?.bought ?? 0)}초` : `지금 피해 +${Math.round(at?.harm ?? 0)}`;
  el.skill.classList.toggle('idle', !at || at.idle);
  if (run.keeper === 'magpie') flock(callsAt(dist));
}
function flock(n: number): void {
  while (el.flock.childElementCount > n - 1) el.flock.lastElementChild!.remove();
  while (el.flock.childElementCount < n - 1) el.flock.append(h('i', { svg: figure('magpie') }));
}
/** The keeper does its thing. */
function deed(beat: Deed): void {
  const keeper = run.keeper!;
  const from = local(el.keeper);
  cry(keeper);
  shout(CRY[keeper], 'cry');
  el.keeper.classList.add('loud');
  window.setTimeout(() => el.keeper.classList.remove('loud'), quick(keeper === 'tiger' ? 1100 : 700));
  el.keeper.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(1.5)', offset: 0.25 }, { transform: 'translateY(0) scale(1.35)', offset: 0.6 }, { transform: 'none' }], { duration: quick(700) });
  if (keeper === 'dog') {
    const push = beat.push ?? 0;
    coming += push;
    flying += push;
    for (let i = 0; i < 3; i++) fly({ x: from.x + 14, y: from.y - 6 }, h('i.ring.bark'), 260, () => {
      if (i) return;
      shake(5);
      el.body.animate([{ transform: 'none' }, { transform: 'translateY(-50px) rotate(16deg) scale(.8,1.2)', offset: 0.4 }, { transform: 'none' }], { duration: quick(620), easing: 'ease-out' });
      coming = Math.max(0, coming - push);
      if (push) gained(push);
      else pop('그대로예요', 'none', 40, 0);
    }, { delay: i * 80, from: 0.3, to: 1.7 });
  } else if (keeper === 'magpie') {
    // The flock sweeps along the table; the things act as it passes.
    const birds = beat.calls ?? 1;
    flock(1);
    for (let i = 0; i < birds; i++) {
      const bird = h('i.bird', { svg: figure('magpie', true) });
      el.fx.append(bird);
      const g = local(el.grid);
      const y = g.y - g.h / 2 + cell * (i + 0.5);
      bird.animate([{ transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.7)` }, { transform: `translate(10px,${y}px) translate(-50%,-50%) scale(1)`, offset: 0.25 }, { transform: `translate(${app.clientWidth + 40}px,${y - 14}px) translate(-50%,-50%) scale(1)` }], { duration: quick(780), delay: quick(i * 120), fill: 'backwards', easing: 'ease-in-out' }).onfinish = () => bird.remove();
    }
  } else {
    shake(9);
    roaring = beat.t + (beat.lasts ?? 0);
    el.sky.classList.add('roar');
    for (let i = 0; i < 3; i++) {
      const ring = h('i.ring.bark');
      el.fx.append(ring);
      ring.animate([{ transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.4)`, opacity: 1 }, { transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(6)`, opacity: 0 }], { duration: quick(700), delay: quick(i * 130), fill: 'backwards' }).onfinish = () => ring.remove();
    }
  }
}
let roaring = 0;
let crewNow = new Map<number, Active>();
function start(): void {
  if (mode !== 'lay' || el.go.disabled) return;
  picked = null;
  marked = [];
  fresh = [];
  adding = false;
  coming = flying = 0;
  mode = 'fight';
  speed = 1;
  sound.rate = 1;
  render();
  sound.tap();
  const first = fight(run);
  now_ = { result: first, t: 0, worth: Array.from({ length: first.time + 1 }, (_, t) => fight(run, false, {}, t).skill!) };
  const playing = now_;
  roaring = 0;
  el.fast.textContent = '빨리';
  el.skill.disabled = false;
  el.skill.firstElementChild!.innerHTML = figure(run.keeper!, true);
  el.skill.querySelector('b')!.textContent = CRY[run.keeper!];
  offer(0, 1);
  if (!save.seen.includes(`used ${run.keeper}`)) el.tip.textContent = WHEN[run.keeper!];
  const { foe } = run;
  crewNow = new Map(active(run).map((a) => [a.thing.id, a]));
  // The coloured rim of a dish fills up until its tool acts.
  const rims = [...crewNow.values()].filter((a) => a.every).map((a) => ({ every: a.every, rim: boxOf(a.thing.id)!.querySelector<HTMLElement>('.rim')! }));
  pips(foe.fog ?? 0, foe.shell ?? 0);
  el.timeOf.textContent = '번 시간';
  el.harmBy.textContent = el.timeBy.textContent = '';
  let ticked = 0;
  said.clear();
  let t = -7; // A breath while the sky opens.
  let next = 0;
  let last = performance.now();
  let dist = 1;
  const tick = (now: number): void => {
    if (mode !== 'fight') return;
    const dt = Math.min(now - last, 60) * speed;
    t += dt * 0.01;
    last = now;
    playing.t = t;
    const { result } = playing;
    while (next < result.beats.length && result.beats[next]!.t <= t) play(result.beats[next++]!);
    if (roaring && t > roaring) {
      roaring = 0;
      el.sky.classList.remove('roar');
    }
    while (ticked < t) if (result.steps[++ticked]?.state === 'held') holding();
    const step = result.steps[Math.min(result.steps.length - 1, Math.max(1, Math.floor(t)))];
    if (step) {
      const want = t < 1 ? 1 : step.dist;
      dist += (want - dist) * Math.min(1, dt / 90);
      offer(t, want);
      settle(Math.max(0, dist - coming / foe.far));
      // Counted from the step itself, not from the drawn 액, which glides a little behind.
      const k = Math.max(0, Math.min(Math.floor(t), result.time));
      const end = Math.max(foe.far, (k ? k + step.dist * foe.far : foe.far) - flying);
      track(Math.max(0, Math.min(t, result.time)), end);
      el.time.textContent = `+${sec(end - foe.far)}초`;
      const state = t < 1 ? '' : step.state;
      if (el.foe.dataset.state !== state) {
        el.foe.dataset.state = state;
        el.far.lastElementChild!.textContent = { stop: '멈춤', slow: '느려짐', held: '', '': '' }[state];
      }
    }
    for (const { every, rim } of rims) rim.style.setProperty('--p', String(Math.max(0, t % every) / every));
    if (next < result.beats.length) requestAnimationFrame(tick);
    else {
      el.skill.disabled = true;
      window.setTimeout(() => finish(result), 1000);
    }
  };
  requestAnimationFrame(tick);
}

const quick = (ms: number): number => ms / Math.sqrt(speed);
/** Something flies from one place to another and does its thing on landing. */
function fly(from: { x: number; y: number }, node: HTMLElement, ms: number, done: () => void, more: { turn?: number; dx?: number; dy?: number; arc?: number; delay?: number; from?: number; to?: number } = {}): void {
  const b = local(el.body);
  const { turn = 0, dx = 0, dy = 0, arc = 0, delay = 0 } = more;
  el.fx.append(node);
  const at = (x: number, y: number, s: number): string => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${turn}deg) scale(${s})`;
  const [x, y] = [b.x + dx, b.y + dy];
  node.animate([{ transform: at(from.x, from.y, more.from ?? 0.7) }, { transform: at((from.x + x) / 2 + arc, (from.y + y) / 2, 1), offset: 0.5 }, { transform: at(x, y, more.to ?? 1) }], { duration: quick(ms), delay: quick(delay), easing: 'ease-in', fill: 'backwards' }).onfinish = () => {
    node.remove();
    done();
  };
}
function pop(text: string, look: string, dx = 0, dy = 0): void {
  const p = local(el.body);
  const n = h(`b.pop.${look}`, null, text);
  el.fx.append(n);
  const at = (y: number, s: number): string => `translate(${p.x + dx}px,${p.y + dy + y}px) translate(-50%,-50%) scale(${s})`;
  n.animate([{ transform: at(0, 0.6), opacity: 1 }, { transform: at(-20, 1.15), opacity: 1, offset: 0.35 }, { transform: at(-40, 1), opacity: 0 }], { duration: quick(800) }).onfinish = () => n.remove();
}
/** The big word of a reaction. Each is shouted at most once a second or so. */
const said = new Map<string, number>();
function shout(word: string, look: Look | 'crack' | 'cry', by?: number): void {
  const now = performance.now();
  if (now - (said.get(word) ?? -9999) < 1500 / speed) return;
  said.set(word, now);
  const p = local(el.body);
  const n = h(`b.shout.${look}`, null, word);
  el.fx.append(n);
  // Beside and above the 액: its countdown and its layers stay in sight.
  const half = word.length > 4 ? 94 : 72;
  const x = Math.max(half, Math.min(app.clientWidth - half, p.x + (said.size % 2 ? -88 : 88)));
  p.y = Math.max(58, p.y - 54);
  n.animate([{ transform: `translate(${x}px,${p.y + 10}px) translate(-50%,-50%) scale(.3) rotate(-8deg)`, opacity: 0 }, { transform: `translate(${x}px,${p.y}px) translate(-50%,-50%) scale(1.25) rotate(-6deg)`, opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${p.y - 4}px) translate(-50%,-50%) scale(1.05) rotate(-6deg)`, opacity: 1, offset: 0.75 }, { transform: `translate(${x}px,${p.y - 20}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: quick(1000) }).onfinish = () => n.remove();
  // The badges between the neighbours that made it light up too.
  if (by !== undefined) el.grid.querySelectorAll<HTMLElement>(`.link.${look}`).forEach((b) => b.animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], { duration: quick(420) }));
}
function shake(big: number): void {
  if (!calm) app.animate([{ transform: 'none' }, { transform: `translate(${big}px,${-big}px)` }, { transform: `translate(${-big}px,${big * 0.6}px)` }, { transform: 'none' }], { duration: quick(200) });
}
/** Time gained: the seconds fly into the countdown, which takes them in as they arrive. */
function gained(tenths: number): void {
  const from = local(el.body);
  const to = local(el.far);
  const n = h('b.pop.time', null, `+${sec(tenths)}초`);
  el.fx.append(n);
  const at = (x: number, y: number, k: number): string => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k})`;
  n.animate([{ transform: at(from.x + 20, from.y + 30, 0.6) }, { transform: at(from.x + 46, from.y + 6, 1.5), offset: 0.35 }, { transform: at(from.x + 52, from.y + 2, 1.4), offset: 0.6 }, { transform: at(to.x, to.y, 0.9) }], { duration: quick(520), easing: 'ease-in' }).onfinish = () => {
    n.remove();
    flying = Math.max(0, flying - tenths);
    sound.gain();
    for (const node of [el.far, el.time]) node.animate([{ scale: 1, filter: 'brightness(1)' }, { scale: 1.45, filter: 'brightness(1.6)' }, { scale: 1, filter: 'brightness(1)' }], { duration: quick(360) });
  };
}
/** How many layers are left, beside the 액, one plate for each. */
let layersNow = 0;
function pips(fog: number, shell: number): void {
  const n = fog + shell;
  // The shell is gone: what used to bounce hurts from now on, and its plate says so.
  if (!shell && mode === 'fight') el.grid.querySelectorAll('.plate.bounces').forEach((p) => p.classList.remove('bounces'));
  if (n === layersNow && el.pips.childElementCount === n) return;
  if (n < layersNow) el.pips.animate([{ scale: 1 }, { scale: 1.4 }, { scale: 1 }], { duration: quick(300) });
  layersNow = n;
  el.pips.replaceChildren(...Array.from({ length: n }, (_, i) => h(`i.${i < shell ? 'shell' : 'fog'}`, { svg: i < shell ? SIGNS.shell : elIcon('wind') })), ...(n ? [h('b', null, `${n}겹`)] : []));
}
/** The kite that holds the 액 now, and the tenths of a second it has left. */
let hold: { node: HTMLElement; label: HTMLElement; left: number } | null = null;
function holding(): void {
  if (!hold) return;
  hold.left--;
  hold.label.textContent = `${sec(hold.left)}초`;
  if (hold.left > 0) return;
  const { node } = hold;
  hold = null;
  node.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) rotate(50deg)', opacity: 0 }], { duration: quick(300) }).onfinish = () => node.remove();
}
function flash(): void {
  el.body.animate([{ filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: quick(180) });
}
function layers(kind: 'fog' | 'shell', left: number): void {
  el.body.querySelectorAll<SVGElement>(`.layer.${kind}`).forEach((n) => n.classList.toggle('off', Number(n.dataset.n) >= left));
}
const WORD = { miss: '빗나감', bounce: '팅', none: '안 통함', ok: '' };

function play(beat: Beat): void {
  const paint = (): void => {
    health(beat.hp);
    layers('fog', beat.fog);
    layers('shell', beat.shell);
    pips(beat.fog, beat.shell);
  };
  if (beat.type === 'end') {
    window.setTimeout(() => {
      paint();
      if (beat.won) {
        burst(local(el.body), 22, '#fff6d8', 70);
        el.foe.classList.add('gone');
      } else el.sky.classList.add('dark');
    }, quick(420));
    return;
  }
  if (beat.type === 'skill') return deed(beat);
  if (beat.type === 'burn') {
    paint();
    if (beat.n) pop(`${beat.n}${beat.roared ? '!' : ''}`, `fire${beat.roared ? '' : '.small'}`, ((beat.t * 37) % 70) - 35, 14);
    if (beat.double) shout('사르르!', 'fire');
    el.foe.classList.add('lit');
    el.foe.style.setProperty('--fire', String(Math.min(1.5, 0.75 + beat.n / 60)));
    clearTimeout(litTimer);
    litTimer = window.setTimeout(() => el.foe.classList.remove('lit'), 650 / speed);
    return;
  }
  const a = crewNow.get(beat.id)!;
  const box = boxOf(beat.id)!;
  const look = lookOf(a.thing, a.ice);
  if (beat.type === 'hold') {
    // The kite leaves the table and stands over the house.
    box.classList.add('away');
    const label = h('b', null, `${sec(beat.n)}초`);
    const kite = h('div.bigkite', null, h('i', { svg: bareTool('kite', a.out ? 'plain' : look) }), h('span', null, h('i', { svg: JOBS.time }), '막는 중 ', label));
    el.sky.append(kite);
    const from = spot(box);
    const to = local(kite);
    kite.animate([{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(.5)` }, { transform: 'none' }], { duration: quick(200), easing: 'ease-out' });
    sound.fan();
    sound.shield();
    shout('붙잡았다!', 'plain');
    hold = { node: kite, label, left: beat.n };
    return;
  }
  act(beat, a, box, a.out ? 'plain' : look, paint);
}
let litTimer = 0;

/** Each tool moves in its own way; the element decides the colour and what happens on arrival. */
function act(beat: Act & { fog: number; shell: number }, a: Active, box: HTMLElement, look: Look, paint: () => void): void {
  const tool = a.thing.tool!;
  const from = spot(box);
  const big = a.thing.lv > 1;
  const art = box.querySelector('.art')!;
  const land = (): void => {
    paint();
    arrive(beat, a);
  };
  for (const id of a.bells) boxOf(id)?.querySelector('.art')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: quick(260) });
  if (tool === 'arrow') {
    art.animate([{ transform: 'none' }, { transform: 'translateY(12px) scale(.9)', offset: 0.3 }, { transform: 'translateY(-10px) scale(1.1)' }, { transform: 'none' }], { duration: quick(300) });
    sound.arrow();
    const b = local(el.body);
    const turn = (Math.atan2(b.x - from.x, from.y - b.y) * 180) / Math.PI;
    const n = h(`i.shot.${look}${big ? '.big' : ''}`, null, h('i.trail'), h('i.shaft', { svg: bareTool('arrow', look) }));
    const { how } = beat.hits[0]!;
    const side = beat.t % 2 ? 1 : -1;
    // In the fog it goes past; from a shell it jumps off again.
    fly(from, n, 300, () => {
      if (how !== 'ok' && !calm) {
        const p = local(el.body);
        const x = p.x + (how === 'miss' ? side * 58 : 0);
        const lost = h(`i.shot.lost${how === 'bounce' ? '.grey' : `.${look}`}`, null, h('i.shaft', { svg: bareTool('arrow', how === 'bounce' ? 'plain' : look) }));
        el.fx.append(lost);
        const at = (dx: number, y: number, turned: number, k: number): string => `translate(${x + dx}px,${p.y + y}px) translate(-50%,-50%) rotate(${turned}deg) scale(${k})`;
        const way = how === 'miss' ? [{ transform: at(0, 0, turn, 1), opacity: 1 }, { transform: at(side * 26, -110, turn, 0.8), opacity: 0 }] : [{ transform: at(0, 24, turn, 0.8), opacity: 1 }, { transform: at(side * 60, -14, side * 150, 0.7), opacity: 1, offset: 0.4 }, { transform: at(side * 100, 120, side * 330, 0.6), opacity: 0 }];
        lost.animate(way, { duration: quick(how === 'miss' ? 260 : 620), easing: 'ease-out' }).onfinish = () => lost.remove();
      }
      if (beat.hits[0]!.how === 'ok') {
        el.body.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.08,.92)' }, { transform: 'none' }], { duration: quick(200) });
        if (big) shake(3);
      }
      land();
    }, { turn, from: 0.9, dx: how === 'miss' ? side * 58 : 0 });
  } else if (tool === 'salt') {
    art.animate([{ transform: 'none' }, { transform: 'rotate(-26deg) translateY(-6px)', offset: 0.35 }, { transform: 'rotate(14deg)' }, { transform: 'none' }], { duration: quick(340) });
    sound.salt();
    const n = big ? 18 : 12;
    const bounced = beat.hits.some((x) => x.how === 'bounce');
    const wide = beat.hits[0]!.how === 'miss' ? 2.4 : 1;
    for (let i = 0; i < n; i++) {
      const dx = (((i * 53) % 100) - 50) * 0.9 * wide;
      const dy = ((i * 29) % 44) - 22;
      const grain = h(`i.grain.${look}`);
      fly(from, grain, 300 + (i % 4) * 25, () => {
        if (i === 0) land();
        if (!bounced || calm) return;
        // Grains that could not get through jump off again.
        const p = local(el.body);
        const g = h('i.grain.grey');
        el.fx.append(g);
        g.animate([{ transform: `translate(${p.x + dx}px,${p.y + dy}px)` }, { transform: `translate(${p.x + dx * 2.6}px,${p.y + dy - 20}px)`, offset: 0.4 }, { transform: `translate(${p.x + dx * 3}px,${p.y + 70}px)`, opacity: 0 }], { duration: quick(420) }).onfinish = () => g.remove();
      }, { dx, dy, arc: dx * 1.6, delay: (i % 4) * 45, from: 0.6, to: 1 });
    }
  } else if (tool === 'fan') {
    art.animate([{ transform: 'rotate(-34deg)' }, { transform: 'rotate(34deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'none' }], { duration: quick(420) });
    sound.fan();
    coming += beat.push ?? 0;
    flying += beat.push ?? 0;
    for (let i = 0; i < 3; i++) fly(from, h('i.gust', { svg: gust(look) }), 300, () => {
      if (i) return;
      // It jumps up the sky, further than its place really moves, and the seconds fly into the countdown in the same moment.
      el.body.animate([{ transform: 'none' }, { transform: `translateY(${big ? -46 : -34}px) rotate(-14deg) scale(.86,1.14)`, offset: 0.4 }, { transform: 'none' }], { duration: quick(560), easing: 'ease-out' });
      coming = Math.max(0, coming - (beat.push ?? 0));
      land();
      if (beat.push) gained(beat.push);
    }, { delay: i * 90, from: 0.35, to: big ? 1.7 : 1.3, dy: 24 });
  } else if (tool === 'bell') {
    art.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(24deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }], { duration: quick(520) });
    sound.bell(look === 'wind');
    for (let i = 0; i < 2; i++) {
      const ring = h(`i.ring.${look}`);
      el.fx.append(ring);
      ring.animate([{ transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.3)`, opacity: 1 }, { transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(${big ? 2.6 : 2.1})`, opacity: 0 }], { duration: quick(620), delay: quick(i * 150), fill: 'backwards' }).onfinish = () => ring.remove();
    }
    for (const [id, other] of crewNow) if (other.bells.includes(beat.id)) boxOf(id)?.animate([{ filter: 'none' }, { filter: 'brightness(1.5) drop-shadow(0 0 6px #fff)' }, { filter: 'none' }], { duration: quick(420) });
    if (a.thing.el) fly(from, h(`i.ring.${look}.sent`), 380, land, { from: 0.4, to: 1.3 });
    else paint();
  } else {
    flash();
    land();
  }
}

/** What the 액 suffers when a blow lands. */
function arrive(beat: Act & { fog: number; shell: number }, a: Active): void {
  const sum = beat.hits.reduce((s, x) => s + x.n, 0);
  const dx = ((beat.id * 31 + beat.t * 7) % 64) - 32;
  const boosted = a.times > 1;
  if (beat.cleared) {
    shout(beat.fog ? '휘잉!' : '걷혔다!', 'wind');
    sound.fan();
  }
  if (beat.hits.length) {
    if (sum) {
      flash();
      sound.hit(sum);
      pop(roaring ? `${sum}!` : String(sum), roaring ? 'dealt.roared' : 'dealt', dx);
    } else {
      const { how } = beat.hits[0]!;
      if (how === 'bounce') sound.ting();
      else sound.whiff();
      pop(WORD[how], 'none', dx < 0 ? -58 : 58, -20);
    }
  }
  const failed = [beat.fire, beat.water, beat.bolt].find((x) => x && x.how !== 'ok');
  if (failed && (failed.how === 'none' || !beat.hits.length)) pop(failed.how === 'none' ? `${beat.fire ? '불' : '물'} 안 통함` : WORD[failed.how], 'none', -dx, 16);
  if (beat.fire?.how === 'ok') {
    sound.fire(boosted);
    el.foe.classList.add('lit');
    burst(local(el.body), boosted ? 16 : 7, '#ff8a1f', boosted ? 60 : 30);
    if (boosted) {
      shout('활활!', 'fire', beat.id);
      shake(3);
    }
  }
  if (beat.water?.how === 'ok') {
    sound.water(a.ice);
    burst(local(el.body), a.ice ? 12 : 8, a.ice ? '#d8f8ff' : '#58aefc', 44);
    if (a.ice) shout('꽁꽁!', 'ice', beat.id);
    else if (beat.water.hurt) shout('치익!', 'water');
    if (a.thing.tool !== 'kite' || a.ice) pop(`${sec(beat.water.n)}초 ${a.ice ? '얼림' : '늦춤'}`, 'time.small', dx, 40);
    if (beat.water.hurt) pop(String(beat.water.hurt), 'water', -dx, 12);
  }
  if (beat.bolt?.how === 'ok') {
    sound.bolt(boosted);
    const p = local(el.body);
    const sky = local(el.sky);
    const top = sky.y - sky.h / 2 - 20;
    for (let i = 0; i < (boosted ? 3 : 1); i++) {
      const s = h(`i.strike${boosted ? '.big' : ''}`, { svg: strike, style: `left:${p.x + (i === 1 ? -44 : i === 2 ? 40 : -4)}px;top:${top}px;height:${Math.max(60, p.y - top + 10)}px` });
      el.fx.append(s);
      s.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.3, offset: 0.3 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: quick(420), delay: quick(i * 50), fill: 'backwards' }).onfinish = () => s.remove();
    }
    flash();
    pop(String(beat.bolt.n), 'bolt', -dx, -14);
    if (boosted) {
      shout('찌릿!', 'bolt', beat.id);
      shake(5);
    }
    if (beat.cracked) {
      // Every layer that goes is called out, however quickly they follow.
      said.delete('쩌적!');
      shout(beat.shell ? '쩌적!' : '다 깨졌다!', 'crack');
      sound.crack();
      burst(p, 12, '#c9a878', 62);
    }
  }
}

function calmDown(): void {
  el.foe.classList.remove('gone', 'lit');
  delete el.foe.dataset.state;
  el.sky.classList.remove('dark', 'roar');
  el.keeper.querySelector('.plates')?.remove();
  el.keeper.classList.remove('loud');
  flock(1);
  app.querySelectorAll('.bigkite').forEach((n) => n.remove());
  hold = null;
  pips(0, 0);
}
function finish(result: Result): void {
  el.fx.replaceChildren();
  now_ = null;
  roaring = 0;
  el.sky.classList.remove('roar');
  el.tip.textContent = '';
  flock(1);
  app.querySelectorAll('.bigkite').forEach((n) => n.remove());
  hold = null;
  pips(0, 0);
  sound.rate = 1;
  speed = 1;
  el.panel.hidden = false;
  if (result.won) {
    sound.win();
    buzz([20, 40, 60]);
    const ways = waysOf(run, result);
    const before = KEEPERS.filter((k) => isHere(save.record, k));
    const last = trip.night === YEARS[trip.year]!.nights.length - 1;
    mode = 'won';
    app.dataset.mode = mode;
    report(result);
    if (!last) {
      // Won is won, even if the page is closed now.
      persist();
      save.trips[trip.year] = goOn(trip);
      writeSave(save);
    }
    el.panel.replaceChildren(
      h('h2', null, last ? '한 해의 마지막 액을 쫓아냈어요!' : '쫓아냈어요!'),
      button('go', last ? '새해 맞기' : '다음 밤으로', () => {
        persist();
        const fresher = last && !isOpen(save.record, trip.year + 1);
        if (last) save.record = seal(save.record, trip.year, run.keeper!, ways);
        trip = goOn(trip);
        run = trip.run;
        if (!last) return page('year');
        el.panel.hidden = true;
        took = null;
        calmDown();
        mode = 'end';
        persist();
        finale(ways, result, fresher && isOpen(save.record, trip.year + 1), KEEPERS.find((k) => isHere(save.record, k) && !before.includes(k)));
      }),
    );
    return;
  }
  mode = 'lost';
  app.dataset.mode = mode;
  sound.lose();
  const why = explain(run, result);
  const unused = skillLine(run, result);
  marked = why.marked;
  report(result);
  el.panel.replaceChildren(...[h('h2.why', null, why.lines[0]!), h('p.why', null, why.lines[1]!), unused ? h('p.unused', null, h('i', { svg: figure(run.keeper!) }), unused) : null, h('div.pair', null, button('plain', '달력', () => page('year')), button('go', '다시 놓아 보기', leave))].filter((x) => x !== null));
}
/** The two figures as they turned out, over the table and dish by dish. */
function report(result: Result): void {
  const t = tally(run, result);
  const mine: Took = { id: 0, harm: Math.floor(t.skill?.harm ?? 0), bought: t.skill?.bought ?? 0, helped: 0 };
  took = new Map([...t.each, mine].map((x) => [x.id, x]));
  // The keeper has its share like any tool, beside it.
  el.keeper.querySelector('.plates')?.remove();
  el.keeper.append(h('span.plates', null, ...(result.skill ? shares(mine) : [plateBox({ job: 'zero', word: CRY[run.keeper!], text: '안 씀' })])));
  const { harm } = totals(run);
  figures(t.harm, t.time);
  el.harmOf.textContent = `1초에 준 피해 · 싸움 전 ${num(harm)}`;
  el.timeOf.textContent = '번 시간';
  el.harmBy.textContent = el.timeBy.textContent = '';
  track(result.time, run.foe.far + t.time);
  table(run);
}
function leave(): void {
  took = null;
  el.panel.hidden = true;
  calmDown();
  mode = 'lay';
  sound.tap();
  change();
}

/** The year is over: how it was won, and how the table grew. */
function finale(ways: Way[], result: Result, opened: boolean, came?: Keeper): void {
  measure();
  app.dataset.mode = 'end';
  const { nights, name: title } = YEARS[trip.year]!;
  const grew = trip.past.map((s, i) => totals({ ...run, ...s.after, foe: nights[i]!.foe }).harm);
  const most = Math.max(...grew);
  const bought = result.shares.reduce((s, x) => s + x.bought, result.skill?.bought ?? 0);
  const marks = ways.map((w) => stamp(w));
  marks[0]!.classList.add('big');
  const way = ways[0]!;
  app.append(
    h('div.finale', null,
      h('i.kite', { svg: KITE }),
      h('h1', null, `${title}를 넘겼어요`),
      h('p', null, '집에 불이 환하게 켜졌어요'),
      h('div.sealrow', null, h('i.house.lit', { svg: HOUSE }), h('i.by', { svg: figure(run.keeper!) }), ...marks),
      h('p.how', null, way === 'time' ? '도구만으로 버텨 냈어요' : `마지막 밤, ${WAY[way].replace(/(으)?로$/, '')} 담은 도구가 가장 많이 때렸어요`),
      ways.length > 1 ? h('p', null, `게다가 액을 ${sec(bought)}초나 붙잡았어요`) : null,
      h('div.grew', null, h('small', null, h('i', { svg: JOBS.hurt }), '1초에 피해'), h('div', null, ...grew.map((g, i) => h('span', null, h('b', null, num(g)), h('u', { style: `height:${Math.max(3, (52 * g) / most)}px` }), h('small', null, nights[i]!.name))))),
      opened && trip.year === 0 ? h('p.opened', null, h('i', { svg: elIcon('bolt') }), '둘째 해에는 벼락이 와요') : opened ? h('p.opened', null, h('i', { svg: SIGNS.home }), '셋째 해가 열렸어요') : null,
      came ? h('p.opened', null, h('i', { svg: figure(came) }), `${josa(WHO[came], '이', '가')} 찾아왔어요`) : null,
      seals(save.record, trip.year, run.keeper!),
      h('div.pair', null, button('plain', '달력 보기', () => page('year')), button('go', '마을로', () => page('village'))),
    ),
  );
  sound.kite();
}

new ResizeObserver(() => settle(height)).observe(el.sky);
let size = '';
new ResizeObserver(() => {
  const now = `${app.clientWidth}x${app.clientHeight}`;
  if (now === size) return;
  size = now;
  if (mode !== 'fight' && mode !== 'won' && mode !== 'lost' && mode !== 'end' && !drag) render();
}).observe(app);
persist();
render();

// For the smoke test.
Object.assign(window, { __year: { get fight() { return now_ && { t: now_.t, skill: now_.result.skill, time: now_.result.time }; }, get asking() { return save.asking; }, get trip() { return trip; }, get record() { return save.record; }, get run() { return run; }, get mode() { return mode; }, get cell() { return cell; }, get scene() { return !!scene; } } });
