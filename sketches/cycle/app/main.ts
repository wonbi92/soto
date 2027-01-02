import './style.css';
import {
  active, begin, call, callBlock, called, choose, combine, discover, endYear, EVO, extraWaits, find, fight, fought, goOn, gone, inSlot, inside, join, josa, judge, lacking, left, links, nameOf, near, NIGHTS, note, odds, openExtra, PATHS, petOf, place, power, recipes, seal, shake as shakeBag, shelve, SLOTS, split, startYear, takeOut, taken, tally, totals, visit, waiting, waysOf, wordOf,
  type Active, type Evo, type Join, type Reaction, type Result, type Run, type Thing, type Trip, type Way,
} from '../core';
import { bitPicture, boss, elIcon, evolved, JOBS, kindPicture, lookOf, picture, POUCH, REACT, SIGNS, TINT, type Look } from './art';
import { buzz } from './audio';
import { battle, clearSky, didBoxes, gatherCrowd, playFight, tear, useSkill, type Did } from './battle';
import { dogFigure, PAW } from './dog';
import { button, h } from './dom';
import { HOUSE, KITE } from './house';
import { app, boxOf, burst, drawThing, EDGE, el, local, measure, pace, plateBox, SIDE, size, sound, spot, toast } from './stage';
import { PIECES, TOKENS, YEAR } from './now';
import { loadSave, writeSave } from './store';
import { countText, lackText, nearText, num, plates, sec, takenText, tells, tipOf, traits, verdictText, WHO } from './strings';
import { bagView, book, calendar, chiefView, recipe, sorts, stamp, village, type Acts } from './views';

/** The village, the calendar and the book are pages over the table; the rest happens at the table. */
type Mode = 'village' | 'book' | 'year' | 'lay' | 'fight' | 'won' | 'lost' | 'end';
const save = loadSave();
/** The app gives a year its seed; from then on everything follows from it. */
const newSeed = (): number => {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0]! >>> 1;
  } catch {
    return Date.now() % 2147483647;
  }
};
/** The old screens play the first year, without what has been opened: its pictures and pages are still to come. */
const newTrip = (): Trip => startYear(newSeed(), YEAR);
let trip: Trip = save.trip ?? newTrip();
/** The table of the trip, while it is being played on. */
let run: Run = trip.run;
let mode: Mode = save.away ? 'village' : trip.choosing || trip.done ? 'year' : 'lay';
let picked: number | 'foe' | 'evo' | null = null;
/** After a fight: what each tool did, shown on the dishes instead of the plates. */
let took: Map<number, Did> | null = null;
let fresh: number[] = [];
let drawing = trip.choosing !== null;
const QUICK = 2.5;
sound.muted = !save.sound;

const muteButton = (): HTMLButtonElement => button('mute', h('i', { svg: el.muteSign }), () => {
  sound.muted = !sound.muted;
  persist();
  sound.tap();
  mutes.forEach((m) => m.classList.toggle('off', sound.muted));
}, { 'aria-label': '소리' });
const mutes = [muteButton(), muteButton()];
mutes.forEach((m) => m.classList.toggle('off', sound.muted));
const steps = button('steps', null, () => (mode === 'lay' || mode === 'lost') && !drag && page('year'), { 'aria-label': '달력' });
const go = button('go', '싸움 시작', start);
const bagButton = button('tobag', h('span', null, h('i', { svg: POUCH }), h('b')), openBag, { 'aria-label': '주머니 보기' });
/** The old year's chief as it is now, and how many of its pieces come over tonight. */
const chiefButton = button('tochief', h('span', null, h('i'), h('small', null, '미리 액땜'), h('b')), () => openChief(), { 'aria-label': '미리 액땜' });
const extra = button('extra', '덤 하나', takeExtra);
const fast = button('fast', '빨리', hurry, { 'aria-label': '빨리 보기' });
/** In the fight it takes the place of the start button. It answers the finger at once, not when it is lifted. */
const skill = h('button.skill', { type: 'button', onpointerdown: bark, onclick: (e: Event) => (e as MouseEvent).detail === 0 && bark() }, h('i', { svg: dogFigure(true) }), h('span', null, h('b', null, '멍멍!'), h('small'))) as HTMLButtonElement;
el.low.append(el.shelf, h('footer', null, bagButton, chiefButton, extra, go, fast, skill));
app.append(h('header', null, steps, h('span', null, mutes[0]!)), el.sky, el.sum, h('section.table', null, el.grid), el.low, el.panel, el.card, el.fx, el.hand, el.page, el.bag, el.chief, el.toast);

function persist(): void {
  trip = { ...trip, run };
  save.trip = trip;
  save.away = mode === 'village' || mode === 'book';
  save.record = note(save.record, run);
  save.sound = !sound.muted;
  writeSave(save);
}

// ---------- the pages between the nights ----------
const acts: Acts = {
  mute: mutes[1]!,
  home: () => page('village'),
  book: () => page('book'),
  back: () => page('lay'),
  play: () => page(trip.choosing || trip.done ? 'year' : 'lay'),
  again: () => turn(newTrip(), true),
  visit: (night) => {
    persist();
    const next = visit(trip, night);
    if (next) turn(next, true);
  },
  take,
  shake: () => {
    const next = shakeBag(trip);
    if (!next) return;
    trip = next;
    sound.rustle();
    drawing = true;
    persist();
    render();
  },
  bag: openBag,
  chief: () => openChief(),
  about: (foe) => toast(foe.packs.flatMap((p) => traits(p).map((t) => t.text)).join('\n') || foe.packs.map((p) => `${WHO[p.who]} ${p.n}`).join(', ')),
};
function take(pick: number): void {
  const before = trip.run.nextId;
  const same = trip.again?.picks[0] !== undefined;
  const next = choose(trip, pick);
  if (!next) return;
  const back = same && next.past.at(-1)!.after === trip.again!.after;
  trip = next;
  run = trip.run;
  fresh = back ? [] : run.things.filter((t) => t.id >= before && run.at[t.id] === undefined).map((t) => t.id);
  sound.merge(2);
  page('lay');
  if (back) toast('상도 그때 그대로예요');
}
function takeExtra(): void {
  persist();
  const next = openExtra(trip);
  if (next) turn(next, true);
}
/** Turns to another trip, or another night of this one. */
function turn(next: Trip, draws = false): void {
  trip = next;
  run = trip.run;
  drawing = draws && !!trip.choosing;
  if (drawing) sound.rustle();
  page(trip.choosing || trip.done ? 'year' : 'lay');
}
function page(to: 'village' | 'book' | 'year' | 'lay'): void {
  took = null;
  picked = null;
  looking = null;
  el.panel.hidden = true;
  closeBag();
  el.chief.hidden = true;
  document.querySelector('.finale')?.remove();
  clearSky();
  mode = to;
  persist();
  sound.tap();
  render();
}
function openBag(): void {
  if (mode !== 'lay' && mode !== 'year') return;
  sound.rustle();
  el.bag.replaceChildren(bagView({ ...trip, run }, mode === 'year' && trip.choosing ? NIGHTS[trip.night]!.size : (NIGHTS[trip.night + 1] ?? NIGHTS[trip.night]!).size, closeBag));
  el.bag.hidden = false;
}
function closeBag(): void {
  el.bag.hidden = true;
}
/** The piece that was tapped last, to tell about it. */
let about: number | null = null;
/** The chief with its pieces, under the sky and the three figures, so that both can be seen while pieces are called. */
function openChief(): void {
  if (mode !== 'lay' && mode !== 'year') return;
  sound.tap();
  picked = null;
  card();
  save.met = true;
  persist();
  about = null;
  showChief();
}
function showChief(): void {
  const now = { ...trip, run };
  const top = Math.round(local(el.sum).y + local(el.sum).h / 2) + 5;
  el.chief.style.top = `${top}px`;
  el.chief.replaceChildren(chiefView(now, mode === 'lay', about, (piece) => {
    about = piece;
    const next = mode === 'lay' ? call(now, piece) : null;
    if (next) {
      const on = next.call.length > trip.call.length;
      trip = next;
      run = trip.run;
      if (on) sound.lift();
      else sound.thud();
      buzz(on ? [10, 20, 20] : 8);
      persist();
      render();
    } else {
      sound.tap();
      if (mode === 'lay' && !callBlock(now) && left(now).includes(piece)) toast(waiting(now).includes(piece) ? '하룻밤에 셋까지 불러요' : `${NIGHTS[PIECES[piece]!.out]!.name}부터 부를 수 있어요`);
    }
    showChief();
  }, closeChief));
  el.chief.hidden = false;
}
function closeChief(): void {
  el.chief.hidden = true;
  sound.tap();
  render();
}
function paper(): void {
  const make = mode === 'village' ? village(trip, save.record, acts) : mode === 'book' ? book(save.record, acts) : mode === 'year' ? calendar(trip, acts, drawing) : null;
  el.page.hidden = !make;
  el.page.replaceChildren(...(make ? [make] : []));
  drawing = false;
}

// ---------- drawing ----------
const loose = (thing: Thing): Active => active({ things: [thing], at: { [thing.id]: 4 }, nextId: 0 })[0]!;
const most = (all: Did[]): { harm: number; bought: number; helped: number } => ({ harm: Math.max(1, ...all.map((d) => d.harm)), bought: Math.max(1, ...all.map((d) => d.bought)), helped: Math.max(1, ...all.map((d) => d.helped ?? 0)) });
/** What stands beside a tool: its numbers, or after a fight what it did. */
function beside(a: Active): HTMLElement[] {
  if (!a.thing.tool) return [];
  const d = took?.get(a.thing.id);
  if (d) return didBoxes(a, d, most([...took!.values()]));
  const list = plates(a, power(a)).map(plateBox);
  if (a.times > 1) list.find((n) => n.classList.contains(a.thing.el === 'water' ? 'time' : 'hurt'))?.classList.add('up');
  return list;
}
const draw = (thing: Thing, now = loose(thing)): HTMLElement => drawThing(thing, now, beside(now));

/** Draws the board of any run: the real one, or the one there would be if the finger let go now. */
const seat = (slot: number): { x: number; y: number } => ({ x: (slot % SIDE) * size.cw + EDGE + size.pic / 2, y: (Math.floor(slot / SIDE) + 0.5) * size.cell });
/** The links from dish to dish, always there; those with a reaction on them light up in its colour. */
function strings(view: Run): HTMLElement {
  const lit = new Map<string, Look>();
  for (const l of links(view)) lit.set([view.at[l.a]!, view.at[l.b]!].sort((p, q) => p - q).join(), REACT[l.what].look);
  const d = (x: number, y: number): string => `M${seat(x).x} ${seat(x).y}L${seat(y).x} ${seat(y).y}`;
  return h('i.strings', { svg: `<svg width="${size.cw * SIDE}" height="${size.cell * SIDE}" aria-hidden="true">${PATHS.map(([x, y]) => `<path class="bed" d="${d(x, y)}"/>`).join('')}${PATHS.map(([x, y]) => `<path d="${d(x, y)}"/>`).join('')}${PATHS.flatMap(([x, y]) => (lit.has(`${x},${y}`) ? [`<path class="lit" stroke="${TINT[lit.get(`${x},${y}`)!][0]}" d="${d(x, y)}"/>`] : [])).join('')}</svg>` });
}
let linkWas = new Set<string>();
let evoWas = new Set<Evo>();
function table(view: Run, ghostly: number | null = null): void {
  const crew = new Map(active(view).map((a) => [a.thing.id, a]));
  el.grid.replaceChildren(strings(view), ...Array.from({ length: SLOTS }, (_, i) => h('div.dish', { 'data-slot': i })));
  for (const thing of view.things) {
    const at = view.at[thing.id];
    if (at === undefined) continue;
    const a = crew.get(thing.id)!;
    const box = draw(thing, a);
    box.style.left = `${(at % SIDE) * size.cw}px`;
    box.style.top = `${Math.floor(at / SIDE) * size.cell}px`;
    if (thing.id === ghostly) {
      box.classList.add('soon');
      name(a.evo ? EVO[a.evo] : nameOf(a.thing, a.ice));
    }
    el.grid.append(box);
  }
  // Marks on the edges between neighbours: a reaction, a bell that hurries the thing beside it, or two equal tools.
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
    const slant = !side && y - x !== SIDE;
    const tight = crossing(x, y);
    const react = what && REACT[what];
    const mark = h(`b.link.${side ? 'side' : 'flat'}.${react ? `${react.look}.${what}` : pack ? 'pack' : 'bells'}${linkWas.has(key) ? '' : '.new'}`, null,
      pack ? h('i.paw', { svg: PAW }) : null, bell ? h('i.hurry', { svg: SIGNS.bell }) : null, react ? h('i', { svg: elIcon(react.look) }) : null, react && !tight ? h('span', null, react.word) : null);
    const [p, q] = [seat(x), seat(y)];
    mark.style.left = `${side ? (y % SIDE) * size.cw : slant ? (p.x + q.x) / 2 + (tight ? (y - x === 4 ? -15 : 15) : 0) : p.x}px`;
    mark.style.top = `${side ? p.y : Math.floor(y / SIDE) * size.cell}px`;
    el.grid.append(mark);
    if (what && !linkWas.has(key)) sing(what);
    else if (pack && !linkWas.has(key)) sound.fuse();
  }
  linkWas = seen;
  const evos = new Set([...crew.values()].flatMap((a) => a.evo ?? []));
  if (mode === 'lay' && [...evos].some((e) => !evoWas.has(e))) sound.evolve();
  evoWas = evos;
  strength(view);
}
/** What is being made, or a hint, over the roof. */
function name(text: string): void {
  el.tip.textContent = text;
  el.tip.classList.add('name');
}
function sing(what: Reaction): void {
  if (what === 'out') sound.fizz();
  else if (what === 'blaze') sound.fire(true);
  else if (what === 'spark') sound.bolt(false);
  else sound.water(true);
}

// ---------- the strip: how strong the table is ----------
let was: { night: number; one: number; many: number; time: number } | null = null;
let calling = 0;
/** The totals of a table, and by how much they differ from those of the table as it lies (or lay). */
function strength(view: Run): void {
  if (mode !== 'lay') return;
  const now = totals(view);
  const base = was?.night === trip.night ? was : { ...now };
  const told = (node: HTMLElement, by: number, text: string): void => {
    node.textContent = Math.abs(by) < 0.05 ? '' : `${by > 0 ? '+' : '\u2212'}${text}`;
    node.classList.toggle('down', by < 0);
  };
  el.one.textContent = num(now.one);
  el.many.textContent = num(now.many);
  el.time.textContent = `${sec(now.time)}초`;
  told(el.oneBy, now.one - base.one, num(Math.abs(now.one - base.one)));
  told(el.manyBy, now.many - base.many, num(Math.abs(now.many - base.many)));
  told(el.timeBy, now.time - base.time, sec(Math.abs(now.time - base.time)));
  clearTimeout(calling);
  if (drag) return;
  was = { night: trip.night, one: now.one, many: now.many, time: now.time };
  calling = window.setTimeout(() => [el.oneBy, el.manyBy, el.timeBy].forEach((n) => (n.textContent = '')), 1600);
}

/** Evolutions that stand on the table, could stand there, or want one more gift. */
function hints(): void {
  const next = NIGHTS[trip.night + 1];
  const bag = inside(gone(trip), trip.tools);
  const waits = extraWaits(trip);
  el.hints.replaceChildren(...(mode !== 'lay' ? [] : recipes(run, (next ?? NIGHTS[trip.night]!).size).flatMap((r) => {
    const show = (sign: string, text: string, more = ''): HTMLElement => button(`hint${more}`, h('span', null, h('i', { svg: sign }), text), () => {
      picked = picked === 'evo' ? null : 'evo';
      looked = r.evo;
      sound.tap();
      card();
    }, { 'data-evo': r.evo });
    if (r.state === 'on') return [show(evolved(r.evo), EVO[r.evo], '.on')];
    if (r.state === 'ready') return [show(evolved(r.evo), `${EVO[r.evo]}, 지금 만들 수 있어요`, '.ready')];
    // Without another gift to come there is nothing to wait for.
    if (r.state !== 'near' || (!next && !waits)) return [];
    const n = nearText(r, bag);
    return n.left ? [show(kindPicture(n.kind), n.text)] : [];
  })));
}
let looked: Evo = 'bonfire';

function render(): void {
  measure();
  app.dataset.mode = mode;
  paper();
  const { foe } = run;
  steps.replaceChildren(el.calendar, h('b', null, NIGHTS[trip.night]!.name), h('span', null, ...NIGHTS.map((_, i) => h(`i${i < trip.night || trip.done ? '.done' : i === trip.night ? '.now' : ''}`))));
  el.facts.replaceChildren(h('b', null, foe.name), ...sorts(foe));
  hints();
  if (mode === 'lay') gatherCrowd(foe);
  table(run);
  const rest = run.things.filter((t) => run.at[t.id] === undefined);
  const cols = Math.max(6, Math.ceil(rest.length / 2));
  const two = rest.length > cols;
  el.shelf.classList.toggle('tight', two);
  el.shelf.style.setProperty('--cols', String(cols));
  el.shelf.style.setProperty('--rows', two ? '2' : '1');
  el.shelf.style.setProperty('--s', `${Math.min((app.clientWidth - 20) / cols - 3, two ? 25 : 46)}px`);
  el.shelf.replaceChildren(...rest.map((t) => h(`div.slot${fresh.includes(t.id) ? '.fresh' : ''}`, { 'data-shelf': t.id }, draw(t))));
  if (!rest.length) el.shelf.append(h('p', null, '모두 상에 올렸어요'));
  bagButton.querySelector('b')!.textContent = String(TOKENS.length - gone(trip).length);
  extra.hidden = !extraWaits({ ...trip, run });
  const over = called({ ...trip, run });
  chiefButton.querySelector('i')!.innerHTML = boss(left(trip));
  chiefButton.querySelector('small')!.textContent = over.length ? `${over.length}개 불러옴` : callBlock({ ...trip, run }) === 'lost' ? '오늘은 끝' : '미리 액땜';
  chiefButton.classList.toggle('on', over.length > 0);
  chiefButton.classList.toggle('call', !save.met && mode === 'lay' && trip.night < NIGHTS.length - 1 && (trip.night > 0 || learnt()));
  go.disabled = !run.things.some((t) => t.tool && run.at[t.id] !== undefined);
  const taught = learnt();
  el.tip.classList.remove('name');
  el.tip.textContent = mode === 'lay' ? tipOf(trip, taught, !save.record.years) : '';
  go.classList.toggle('call', taught);
  point(taught || mode !== 'lay' ? null : lesson());
  card();
}
/** What the hand teaches in the first nights of the first year. */
function learnt(): boolean {
  if (save.record.years) return false;
  const on = run.things.filter((t) => t.tool && run.at[t.id] !== undefined);
  return trip.night === 0 ? on.length > 1 : trip.night === 1 ? on.some((t) => t.el === 'fire') : false;
}
function lesson(): [Element, Element] | null {
  if (save.record.years || trip.night > 1) return null;
  const from = run.things.find((t) => run.at[t.id] === undefined && (trip.night ? t.el === 'fire' && !t.tool : t.tool));
  const a = from && boxOf(from.id);
  const host = run.things.find((t) => t.tool && t.tool !== 'kite' && !t.el && run.at[t.id] !== undefined);
  const free = near(4).find((s) => !inSlot(run, s));
  const b = trip.night ? host && boxOf(host.id) : free !== undefined && el.grid.querySelector(`.dish[data-slot='${free}']`);
  return a && b ? [a, b] : null;
}
let pointing: Animation | null = null;
function point(pair: [Element, Element] | null): void {
  pointing?.cancel();
  el.hand.hidden = true;
  if (!pair) return;
  const [p, q] = [spot(pair[0]), pair[1].matches('.dish') ? { x: local(pair[1]).x - 20, y: local(pair[1]).y } : spot(pair[1])];
  el.hand.hidden = false;
  const at = (s: { x: number; y: number }, scale = 1): string => `translate(${s.x - 8}px, ${s.y + 2}px) scale(${scale})`;
  pointing = el.hand.animate(
    [{ transform: at(p, 1.15), opacity: 0 }, { transform: at(p), opacity: 1, offset: 0.2 }, { transform: at(q), opacity: 1, offset: 0.7 }, { transform: at(q), opacity: 1, offset: 0.85 }, { transform: at(q, 1.15), opacity: 0 }],
    { duration: 1900, iterations: Infinity, easing: 'ease-in-out' },
  );
}

/** What the tapped thing does and how to take it apart; the crowd of the night; or a recipe. */
function card(): void {
  app.querySelectorAll('.item.picked').forEach((n) => n.classList.remove('picked'));
  const thing = typeof picked === 'number' && mode === 'lay' ? find(run, picked) : undefined;
  el.card.hidden = mode !== 'lay' || (!thing && typeof picked !== 'string');
  if (el.card.hidden) return el.card.replaceChildren();
  if (picked === 'evo') return el.card.replaceChildren(recipe(looked));
  if (!thing) {
    el.card.replaceChildren(h('div.words', null, h('div.head', null, h('b', null, run.foe.name)), ...run.foe.packs.map((p, i) => h('p.trait', null, sorts(run.foe, true)[i]!, h('span', null, `힘 ${p.hp}`), ...traits(p).map((t) => h('span.nature', null, t.text))))));
    return;
  }
  boxOf(thing.id)?.classList.add('picked');
  const now = active(run).find((a) => a.thing.id === thing.id) ?? loose(thing);
  const undo = (label: string, act: (r: Run, id: number) => Run | null): HTMLElement => button('apart', label, () => {
    run = act(run, thing.id)!;
    picked = null;
    sound.thud();
    change();
  });
  const pet = petOf(now.thing);
  el.card.replaceChildren(
    h('div.show.alone', { svg: picture(now.thing, now) }),
    h('div.words', null,
      h('div.head', null, h('b', null, now.evo ? EVO[now.evo] : nameOf(now.thing, now.ice)), pet && !now.ice ? h('small', null, `${pet}이에요`) : null),
      ...tells(now).map((t) => h('p', null, t)),
      now.mates ? h('p', null, '똑같은 도구와 붙어서 커졌어요.') : null,
      h('div.undo', null, thing.tool && thing.el ? undo('기운 빼기', takeOut) : null, (thing.tool ? thing.lv : thing.elv) > 1 ? undo('둘로 나누기', split) : null)),
  );
}
function change(): void {
  const known = save.record.book.length;
  persist();
  if (save.record.book.length > known) toast(`${save.record.book.slice(known).map((k) => nameOf({ tool: k.split(' ')[1] as never, el: k.split(' ')[0] as never, lv: 1, elv: 1 })).join(', ')}, 책에 적었어요`);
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
  const target = e.target as Element;
  if (!el.bag.hidden) {
    if (!target.closest('.cloth')) closeBag();
    return;
  }
  if (!el.chief.hidden) {
    if (!target.closest('.chiefview')) closeChief();
    return;
  }
  if (!el.page.hidden) return;
  if (mode === 'fight') {
    if (target.closest('.sky')) hurry();
    return;
  }
  if (mode !== 'lay' || drag || !e.isPrimary) return;
  if (target.closest('.card, button, .sum')) return;
  if (target.closest('.facts, .aekin')) {
    picked = picked === 'foe' ? null : 'foe';
    sound.tap();
    return card();
  }
  if (target.closest('.keeper')) {
    sound.bark();
    return toast('싸움 중에 한 번 부르면\n모두 절반쯤 되돌아가요');
  }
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
  const cx = Math.floor((x - g.x + g.w / 2) / size.cw);
  const cy = Math.floor((y - g.y + g.h / 2) / size.cell);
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
  const y = fy - (drag.touch ? size.cell * 0.55 : 0);
  drag.ghost.style.transform = `translate(${x - size.pic / 2}px, ${y - size.pic / 2}px)`;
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
  if (next) run = next;
  else if (to?.type === 'shelf') run = shelve(run, d.thing.id);
  if (to?.type === 'join') {
    const { how, back } = to.made;
    if (how === 'merge') sound.merge(2);
    else sound.fuse();
    buzz(how === 'merge' ? 20 : [15, 25, 40]);
    if (back) toast('있던 기운은 선반에 뒀어요');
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

// ---------- the fight ----------
function hurry(): void {
  if (mode !== 'fight') return;
  pace.speed = pace.speed === 1 ? QUICK : 1;
  sound.rate = pace.speed;
  fast.textContent = pace.speed > 1 ? '천천히' : '빨리';
}
function bark(): void {
  if (mode !== 'fight' || skill.disabled) return;
  useSkill(skill);
  buzz([30, 30, 60]);
}
/** The seed of the fight that is going on, or was just lost. */
let luck = 0;
/** The pieces that came over for it, and those that were on the chief before. */
let pieces: number[] = [];
let before: number[] = [];
function start(): void {
  if (mode !== 'lay' || go.disabled) return;
  picked = null;
  fresh = [];
  mode = 'fight';
  pace.speed = 1;
  sound.rate = 1;
  closeBag();
  luck = trip.luck;
  pieces = called({ ...trip, run });
  before = left(trip);
  // The next fight has other luck, also if this one is left in the middle; and a call left in the middle is lost.
  trip = begin(trip);
  persist();
  render();
  sound.tap();
  fast.textContent = '빨리';
  skill.disabled = false;
  if (!save.record.years && trip.night < 2) el.tip.textContent = '가까이 왔을 때 삽살개를 불러요';
  playFight(run, luck, skill, finish);
}
/** The search for what would have won, a little in every pause of the page. */
let looking: object | null = null;
function finish(result: Result, evos: Evo[]): void {
  el.fx.replaceChildren();
  el.tip.textContent = '';
  sound.rate = pace.speed = 1;
  save.record = { ...save.record, evos: [...new Set([...save.record.evos, ...evos])] };
  save.profile = { ...save.profile, found: [...save.profile.found, ...discover(save.profile.found, { type: 'fight', year: trip.year, night: trip.night, run, result, called: pieces })] };
  const met = run;
  trip = fought({ ...trip, run }, result.won, pieces);
  took = new Map(tally(run, result).map((t) => [t.id, t]));
  el.panel.hidden = false;
  if (result.won) return victory(result);
  mode = 'lost';
  app.dataset.mode = mode;
  sound.lose();
  persist();
  table(run);
  // From here on it is the night's own crowd again.
  run = { ...run, foe: trip.run.foe };
  persist();
  const lack = lacking(met, result, { luck, skillAt: result.skill?.at });
  const first = h('h2.why', null, lackText(lack, result, run.things.some((t) => t.tool === lack.tool && run.at[t.id] === undefined)));
  const last = trip.night === NIGHTS.length - 1;
  const fate = h('p.fate', null, pieces.length ? `조각 ${pieces.length}개는 우두머리에게 돌아갔어요` : last ? takenText(taken(trip).length) : '');
  const second = h('p.why.wait', null, '다른 길이 있었는지 살펴보는 중');
  const third = h('p.odds');
  const more = extraWaits(trip) ? button('plain.more', h('span', null, h('i', { svg: POUCH }), '덤 하나 꺼내기'), takeExtra) : button('plain', '달력', () => page('year'));
  el.panel.replaceChildren(first, second, third, ...(fate.textContent ? [fate] : []), h('div.pair', null, more, button('go', '다시 놓아 보기', () => page('lay'))));
  const mine = (looking = {});
  const search = judge({ ...trip, run }, met, luck, !!result.skill, pieces);
  const step = (): void => {
    if (looking !== mine) return;
    const until = performance.now() + 9;
    let r = search.next();
    while (!r.done && performance.now() < until) r = search.next();
    if (!r.done) return void window.setTimeout(step, 4);
    const got = took ? [...took.values()].reduce((n, t) => n + t.crits, 0) : 0;
    const due = expected(met, result);
    const { type } = r.value;
    const lines = verdictText(r.value, odds(type === 'bark' || type === 'luck' ? met : run), !!result.skill, got, due, pieces.length);
    second.classList.remove('wait');
    // Only a table that could have been laid better is told what it lacked as well: otherwise one reason is the whole story.
    const fine = type !== 'table' && type !== 'none';
    if (fine) first.textContent = lines.shift()!;
    second.textContent = lines[0] ?? '';
    third.textContent = lines[1] ?? '';
    el.panel.dataset.verdict = type;
  };
  window.setTimeout(step, 60);
}
/** Critical hits that were to be expected in a fight of this length. */
function expected(met: Run, result: Result): number {
  const log = fight(met, { luck, skillAt: result.skill?.at, log: true });
  const chance = new Map(active(met).map((a) => [a.thing.id, a.crit / 100]));
  return log.beats.reduce((n, b) => n + (b.type === 'act' ? b.blows.filter((x) => x.n > 0).length * (chance.get(b.id) ?? 0) : 0), 0);
}
function victory(result: Result): void {
  if (!pieces.length) {
    sound.win();
    buzz([20, 40, 60]);
  }
  const last = trip.night === NIGHTS.length - 1;
  const ways = waysOf(run, result);
  mode = 'won';
  app.dataset.mode = mode;
  table(run);
  persist();
  const won = trip;
  // Won is won, even if the page is closed now.
  if (!last) {
    save.trip = goOn(won);
    writeSave(save);
  }
  const close = took ? [...took.values()].reduce((n, t) => n + t.crits, 0) : 0;
  if (pieces.length) {
    // The best moment of the night has the page for itself.
    el.panel.hidden = true;
    void tear(before, pieces, countText(taken(won).length)).then(() => {
      if (trip !== won || mode !== 'won') return;
      el.panel.hidden = false;
      el.sky.querySelector('.torn')?.classList.add('told');
    });
  }
  fill(el.panel,
    h('h2', null, last ? '한 해의 마지막 액을 쫓아냈어요!' : pieces.length ? '모두 쫓아내고 액땜까지 했어요!' : '모두 쫓아냈어요!'),
    pieces.length ? h('p.bits', null, ...pieces.map((p) => h('i', { svg: bitPicture(p) })), h('span', null, '떼어 냈어요')) : null,
    close ? h('p.crits', null, `크리티컬 ${close}번`) : h('p.crits'),
    button('go', last ? '새해 맞기' : '다음 밤으로', () => {
      if (!last) return turn(goOn(won), true);
      save.record = seal(save.record, ways);
      trip = goOn(won);
      save.profile = endYear(save.profile, trip)?.profile ?? save.profile;
      run = trip.run;
      el.panel.hidden = true;
      took = null;
      clearSky();
      mode = 'end';
      persist();
      finale(ways, result);
    }),
  );
}

/** Children, without those that are not there. */
const fill = (node: HTMLElement, ...children: (HTMLElement | null)[]): void => node.replaceChildren(...children.filter((c) => c !== null));
/** The year is over: how it was won, and how the table grew. */
function finale(ways: Way[], result: Result): void {
  app.dataset.mode = 'end';
  const grew = trip.past.map((s) => totals(s.after).many);
  const top = Math.max(...grew);
  const bought = result.shares.reduce((s, x) => s + x.bought, result.skill?.bought ?? 0);
  const marks = ways.map((w) => stamp(w));
  marks[0]!.classList.add('big');
  const way = ways[0]!;
  app.append(
    h('div.finale', null,
      h('i.kite', { svg: KITE }),
      h('h1', null, '한 해를 넘겼어요'),
      h('p', null, '집에 불이 환하게 켜졌어요'),
      h('div.sealrow', null, h('i.house.lit', { svg: HOUSE }), h('i.by', { svg: dogFigure() }), ...marks),
      h('p.how', null, way === 'time' ? '도구만으로 버텨 냈어요' : `마지막 밤, ${josa(wordOf(way), '을', '를')} 담은 도구가 가장 많이 때렸어요`),
      ways.length > 1 ? h('p', null, `게다가 액을 ${sec(bought)}초나 붙잡았어요`) : null,
      taken(trip).length ? h('p.ahead', null, h('i', { svg: boss(left(trip)) }), `조각 ${PIECES.length}개 중 ${taken(trip).length}개를 미리 액땜했어요`) : null,
      h('div.grew', null, h('small', null, h('i', { svg: JOBS.hurt }), '여럿에게, 1초에'), h('div', null, ...grew.map((g, i) => h('span', null, h('b', null, num(g)), h('u', { style: `height:${Math.max(3, (52 * g) / top)}px` }), h('small', null, NIGHTS[i]!.name))))),
      h('div.pair', null, button('plain', '달력 보기', () => page('year')), button('go', '마을로', () => page('village'))),
    ),
  );
  sound.kite();
}

let shape = '';
new ResizeObserver(() => {
  const now = `${app.clientWidth}x${app.clientHeight}`;
  if (now === shape) return;
  shape = now;
  if (!['fight', 'won', 'lost', 'end'].includes(mode) && !drag) render();
}).observe(app);
persist();
render();

// For the smoke test.
Object.assign(window, { __year: { get fight() { return battle && { t: battle.t, skill: battle.result.skill, time: battle.result.time }; }, get luck() { return luck; }, get trip() { return trip; }, get record() { return save.record; }, get run() { return run; }, get mode() { return mode; }, get cell() { return size.cell; } } });
