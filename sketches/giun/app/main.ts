import './style.css';
import {
  active, advance, CHAPTER, combine, DOUSE, explain, fight, find, inSlot, join, links, nameOf, newRun, NIGHT, petOf, place, ROUNDS, SHELL, shelve, SIDE, SLOTS, split, takeOut,
  type Act, type Active, type Beat, type El, type Join, type Reaction, type Result, type Run, type Thing, type Tool,
} from '../core';
import { bareTool, elIcon, flames, FRONT_HOUSE, gust, HAND, LANTERN, lookOf, picture, REACT, SIGNS, smudge, SOUND, strike, TINT, type Look } from './art';
import { buzz, Sound } from './audio';
import { button, h } from './dom';
import { HOUSE, KITE } from './house';
import { loadSave, writeSave } from './store';
import { LEARNT, sec, tells, TIPS, traits } from './strings';

type Mode = 'lay' | 'fight' | 'won' | 'lost' | 'end';
const save = loadSave();
let run: Run = save.run ?? newRun();
let mode: Mode = run.done ? 'end' : 'lay';
/** Things named by the last loss; they stay marked until the next fight. */
let marked: number[] = [];
let picked: number | null = null;
let fresh: number[] = [];
let speed = 1;
const QUICK = 2.5;
const sound = new Sound();
sound.muted = !save.sound;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = document.getElementById('app')!;
const el = {
  steps: h('div.steps'),
  mute: button('mute', h('i', { svg: SOUND }), () => {
    sound.muted = !sound.muted;
    persist();
    sound.tap();
    el.mute.classList.toggle('off', sound.muted);
  }, { 'aria-label': '소리' }),
  sky: h('section.sky'),
  moon: h('i.moon', { svg: SIGNS.moon }),
  facts: h('div.facts'),
  path: h('i.path'),
  foe: h('div.foe'),
  body: h('div.body'),
  hp: h('u'),
  hpText: h('em'),
  far: h('span.far'),
  lantern: h('i.lantern', { svg: LANTERN }),
  grid: h('div.grid'),
  tip: h('p.tip'),
  shelf: h('section.shelf'),
  next: h('div.next'),
  go: button('go', '싸움 시작', start),
  low: h('div.low'),
  card: h('div.card', { hidden: true }),
  panel: h('div.panel', { hidden: true }),
  fx: h('div.fx'),
  toast: h('div.toast', { hidden: true }),
  hand: h('i.hand', { svg: HAND, hidden: true }),
};
el.mute.classList.toggle('off', sound.muted);
el.foe.append(el.body, h('i.blazes', { svg: flames }), h('i.frost'), h('span.bar', null, el.hp, el.hpText), el.far);
el.sky.append(el.moon, el.path, h('div.house', { svg: FRONT_HOUSE }), el.lantern, el.foe, el.facts);
el.low.append(el.shelf, h('footer', null, el.next, el.go));
app.append(
  h('header', null, el.steps, h('span', null, button('again', '처음부터', restart), el.mute)),
  el.sky,
  h('section.table', null, el.grid),
  el.tip,
  el.low,
  el.panel,
  el.card,
  el.fx,
  el.hand,
  el.toast,
);

function persist(): void {
  save.run = run;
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
let sure = 0;
function restart(): void {
  if (mode === 'fight') return;
  if (mode !== 'end' && Date.now() - sure > 2500) {
    sure = Date.now();
    toast('한 번 더 누르면 처음부터 해요');
    return;
  }
  sure = 0;
  run = newRun();
  fresh = [];
  marked = [];
  picked = null;
  el.panel.hidden = true;
  document.querySelector('.finale')?.remove();
  calmDown();
  mode = 'lay';
  persist();
  render();
}

// ---------- drawing ----------
let cell = 76;
function measure(): void {
  // Everything but the board and the sky needs about 285 px; the sky gets at least 130.
  cell = Math.max(66, Math.min(104, Math.floor((app.clientHeight - 414) / SIDE), Math.floor((app.clientWidth - 40) / SIDE)));
  app.style.setProperty('--c', `${cell}px`);
}
const loose = (thing: Thing): Active => active({ ...run, things: [thing], at: { [thing.id]: 4 } })[0]!;

/** The small plates: what the tool does, and what its element adds, each as one number. */
function plates(a: Active): HTMLElement {
  const { foe } = ROUNDS[run.round]!;
  const { tool, el: e } = a.thing;
  const box = h('span.plates');
  if (tool) {
    const text = tool === 'arrow' ? String(a.n) : tool === 'salt' ? `${a.n}×4` : tool === 'bell' ? `${a.n}%` : `${sec(a.n)}초`;
    const bounces = !!foe.shell && (tool === 'arrow' || tool === 'salt') && a.n < SHELL;
    box.append(h(`b.tool${bounces ? '.weak' : ''}`, null, tool === 'arrow' || tool === 'salt' ? null : h('i', { svg: SIGNS[tool] }), text, a.bells.length || e === 'wind' ? h('i.quick', { svg: SIGNS.bell }) : null));
  }
  if (e && tool && e !== 'wind') {
    const useless = (e === 'fire' && foe.burning) || (e === 'water' && foe.icy);
    const text = e === 'water' ? (foe.burning ? String(a.extra * DOUSE) : `${sec(a.extra)}초`) : String(a.extra * (e === 'fire' && foe.icy ? 2 : 1));
    box.append(h(`b.el.${lookOf(a.thing, a.ice)}${a.out ? '.out' : ''}${useless ? '.useless' : ''}${a.times > 1 ? '.up' : ''}`, null, text));
  }
  if (box.textContent!.length > 8) box.classList.add('long');
  return box;
}
function draw(thing: Thing, now?: Active): HTMLElement {
  const box = h(`div.item${thing.tool ? '' : '.bare'}`, { 'data-id': thing.id }, h('div.art', { svg: picture(thing, now) }));
  // On the shelf the plate would only be noise for a bare element.
  if (thing.tool) box.append(plates(now ?? loose(thing)));
  else if (thing.elv === 2) box.append(h('span.plates', null, h(`b.el.${lookOf(thing)}`, null, '큰')));
  return box;
}

/** Draws the board of any run: the real one, or the one there would be if the finger let go now. */
let linkWas = new Set<string>();
function table(view: Run, ghostly: number | null = null): void {
  const crew = new Map(active(view).map((a) => [a.thing.id, a]));
  el.grid.replaceChildren(...Array.from({ length: SLOTS }, (_, i) => h('div.dish', { 'data-slot': i })));
  for (const thing of view.things) {
    const at = view.at[thing.id];
    if (at === undefined) continue;
    const a = crew.get(thing.id)!;
    const box = draw(thing, a);
    box.style.left = `${(at % SIDE) * cell}px`;
    box.style.top = `${Math.floor(at / SIDE) * cell}px`;
    if (marked.includes(thing.id)) box.append(h('b.mark', null, '!'));
    if (thing.id === ghostly) {
      box.classList.add('soon');
      box.append(h('span.name', null, nameOf(thing, a.ice)));
    }
    el.grid.append(box);
  }
  const seen = new Set<string>();
  for (const l of links(view)) {
    const [x, y] = [view.at[l.a]!, view.at[l.b]!];
    const key = `${x}-${y}-${l.what}`;
    seen.add(key);
    const { word, look } = REACT[l.what];
    const badge = h(`b.link.${look}.${l.what}${linkWas.has(key) ? '' : '.new'}`, null, h('i', { svg: elIcon(look) }), word);
    badge.style.left = `${(((x % SIDE) + (y % SIDE)) / 2 + 0.5) * cell}px`;
    // One above the other: a little lower, clear of the numbers of the upper one.
    badge.style.top = `${((Math.floor(x / SIDE) + Math.floor(y / SIDE)) / 2 + 0.5) * cell + (y - x === SIDE ? 13 : 0)}px`;
    el.grid.append(badge);
    if (!linkWas.has(key)) sing(l.what);
  }
  linkWas = seen;
}
function sing(what: Reaction): void {
  if (what === 'out') sound.fizz();
  else if (what === 'blaze') sound.fire(true);
  else if (what === 'spark') sound.bolt(false);
  else sound.water(true);
}

function render(): void {
  measure();
  app.dataset.mode = mode;
  const { foe } = ROUNDS[run.round]!;
  el.steps.replaceChildren(
    h('b', null, `${run.round < CHAPTER ? '첫째' : '둘째'} 마당`),
    h('span', null, ...Array.from({ length: CHAPTER }, (_, i) => {
      const at = Math.floor(run.round / CHAPTER) * CHAPTER + i;
      return h(`i${at < run.round || run.done ? '.done' : at === run.round ? '.now' : ''}`);
    })),
  );
  el.body.innerHTML = smudge(foe);
  el.facts.replaceChildren(h('b', null, foe.name), ...traits(foe).map((t) => h('span', null, h('i', { svg: elIcon(t.look) }), t.text)));
  health(foe.hp);
  settle(1);

  table(run);
  const rest = run.things.filter((t) => run.at[t.id] === undefined);
  const cols = Math.max(6, Math.ceil(rest.length / 2));
  el.shelf.style.setProperty('--cols', String(cols));
  el.shelf.style.setProperty('--rows', rest.length > cols ? '2' : '1');
  el.shelf.style.setProperty('--s', `${Math.min((app.clientWidth - 20) / cols - 3, rest.length > cols ? 42 : 66)}px`);
  el.shelf.replaceChildren(...rest.map((t) => h(`div.slot${fresh.includes(t.id) ? '.fresh' : ''}`, { 'data-shelf': t.id }, draw(t))));
  if (!rest.length) el.shelf.append(h('p', null, '모두 상에 올렸어요'));

  const later = ROUNDS[run.round + 1]?.gifts ?? [];
  el.next.replaceChildren(...(later.length ? [h('small', null, '다음 판에 와요'), h('span', null, ...later.map(mini))] : [h('small', null, '마지막 액이에요')]));
  el.go.disabled = !run.things.some((t) => t.tool && run.at[t.id] !== undefined);
  const taught = learnt();
  el.tip.textContent = mode !== 'lay' ? '' : ((taught ? LEARNT[run.round] : TIPS[run.round]) ?? '');
  el.go.classList.toggle('call', taught && run.round < 3);
  point(taught || mode !== 'lay' ? null : lesson());
  card();
}
const mini = (k: Tool | El): HTMLElement => h('i.mini', { svg: picture(k in REAL ? { el: k as El, lv: 1, elv: 1 } : { tool: k as Tool, lv: 1, elv: 1 }) });
const REAL: Record<El, true> = { fire: true, water: true, wind: true, bolt: true };

function learnt(): boolean {
  const on = run.things.filter((t) => run.at[t.id] !== undefined && t.tool);
  if (run.round === 0) return on.some((t) => t.el === 'fire');
  if (run.round === 1) return on.some((t) => t.el === 'water');
  if (run.round === 2) return active(run).some((a) => a.thing.tool && a.thing.el === 'fire' && a.times > 1 && !a.out);
  if (run.round === 3) return on.some((t) => t.lv === 2);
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
  if (run.round === 0) return put(bare('fire'), tool('arrow'));
  if (run.round === 1) return put(bare('water'), tool('arrow'));
  if (run.round === 2) {
    const fire = run.things.find((t) => t.tool && t.el === 'fire' && run.at[t.id] !== undefined);
    if (!fire) return put(bare('fire'), run.things.find((t) => t.tool && run.at[t.id] !== undefined));
    const at = run.at[fire.id]!;
    const free = [at % SIDE < 2 ? at + 1 : -1, at % SIDE > 0 ? at - 1 : -1, at - SIDE, at + SIDE].find((s) => s >= 0 && s < SLOTS && !inSlot(run, s));
    const wind = bare('wind');
    const from = wind && boxOf(wind.id);
    return from && free !== undefined ? [from, el.grid.querySelector(`[data-slot='${free}']`)!] : null;
  }
  if (run.round === 3) {
    const b = tool('arrow');
    return put(tool('arrow', b), b);
  }
  return null;
}

function health(hp: number): void {
  const { foe } = ROUNDS[run.round]!;
  el.hp.style.transform = `scaleX(${hp / foe.hp})`;
  el.hpText.textContent = String(hp);
  el.foe.style.setProperty('--big', String((0.7 + 0.3 * (hp / foe.hp)) * (0.8 + Math.min(run.round, 9) * 0.03)));
}
/** Puts the 액 between the top of the sky (1) and the lantern (0). */
let height = 1;
function settle(dist: number): void {
  height = dist;
  const { foe } = ROUNDS[run.round]!;
  const top = el.facts.offsetHeight + 6;
  const end = Math.max(top + 14, el.sky.clientHeight - 110);
  const y = top + (1 - dist) * (end - top);
  el.foe.style.translate = `-50% ${y}px`;
  el.path.style.top = `${y + 60}px`;
  const left = `${sec(Math.max(0, dist * foe.far))}초`;
  el.far.replaceChildren(...(mode === 'fight' ? [h('b', null, left)] : ['집까지 ', h('b', null, left), run.round > 2 ? h('small', null, `밤은 ${NIGHT / 10}초`) : '']));
}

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
  const [p, q] = [local(pair[0]), local(pair[1])];
  el.hand.hidden = false;
  const at = (s: { x: number; y: number }, scale = 1): string => `translate(${s.x - 8}px, ${s.y + 2}px) scale(${scale})`;
  pointing = el.hand.animate(
    [{ transform: at(p, 1.15), opacity: 0 }, { transform: at(p), opacity: 1, offset: 0.2 }, { transform: at(q), opacity: 1, offset: 0.7 }, { transform: at(q), opacity: 1, offset: 0.85 }, { transform: at(q, 1.15), opacity: 0 }],
    { duration: 1900, iterations: Infinity, easing: 'ease-in-out' },
  );
}

/** What the tapped thing does, and how to take it apart. */
function card(): void {
  const thing = picked === null || mode !== 'lay' ? undefined : find(run, picked);
  el.card.hidden = !thing;
  app.querySelectorAll('.item.picked').forEach((n) => n.classList.remove('picked'));
  if (!thing) return;
  boxOf(thing.id)?.classList.add('picked');
  const now = active(run).find((a) => a.thing.id === thing.id) ?? loose(thing);
  const undo = (label: string, act: (r: Run, id: number) => Run | null) => button('apart', label, () => {
    run = act(run, thing.id)!;
    picked = null;
    sound.thud();
    change();
  });
  const pet = petOf(thing);
  el.card.replaceChildren(
    h('div.head', null, h('b', null, nameOf(thing, now.ice)), pet && !now.ice ? h('small', null, `${pet}이에요`) : null),
    ...tells(now, ROUNDS[run.round]!.foe).map((t) => h('p', null, t)),
    h('div.undo', null, thing.tool && thing.el ? undo('기운 빼기', takeOut) : null, (thing.tool ? thing.lv : thing.elv) === 2 ? undo('둘로 나누기', split) : null),
  );
}
function change(): void {
  persist();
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
  if (mode === 'fight') {
    speed = speed === 1 ? QUICK : 1;
    sound.rate = speed;
    el.go.textContent = speed > 1 ? '천천히' : '빨리 보기';
    return;
  }
  if (mode !== 'lay' || drag || !e.isPrimary) return;
  const target = e.target as Element;
  if (target.closest('.card, button')) return;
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
  const cx = Math.floor((x - g.x + g.w / 2) / cell);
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
  drag.ghost.style.transform = `translate(${x - cell / 2}px, ${y - cell / 2}px)`;
  drag.drop = aim(drag, x, y, fy);
  const to = drag.drop;
  const key = JSON.stringify(to && [to.type, 'id' in to ? to.id : 'at' in to ? to.at : 0]);
  if (key === drag.key) return;
  drag.key = key;
  const next = after(drag, to);
  const id = to?.type === 'join' ? to.id : drag.thing.id;
  const shown = next && next.at[id] !== undefined;
  // What lies under the finger is drawn as it would be; the neighbours answer at once.
  if (shown) table(next, id);
  else lifted(drag);
  drag.ghost.querySelector('.name')?.remove();
  el.shelf.querySelectorAll('.join').forEach((n) => n.classList.remove('join'));
  if (to?.type === 'join' && !shown) {
    boxOf(to.id)?.classList.add('join');
    drag.ghost.append(h('span.name', null, nameOf(to.made.thing)));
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
    if (pet && how !== 'merge') toast(`${nameOf(thing)}, ${pet}이에요!`);
    else if (back) toast('있던 기운은 선반에 뒀어요');
  } else if (to) {
    sound.thud();
    buzz(8);
  }
  change();
  if (to?.type === 'join') {
    const box = boxOf(to.id);
    box?.classList.add('born');
    if (box) burst(local(box), 14, TINT[lookOf(to.made.thing)][0]);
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
let crewNow = new Map<number, Active>();
function start(): void {
  if (mode !== 'lay' || el.go.disabled) return;
  picked = null;
  marked = [];
  fresh = [];
  mode = 'fight';
  speed = 1;
  sound.rate = 1;
  render();
  el.go.textContent = '빨리 보기';
  sound.tap();
  const result = fight(run);
  crewNow = new Map(active(run).map((a) => [a.thing.id, a]));
  const gauges = [...crewNow.values()].filter((a) => a.every).map((a) => {
    const g = h('u.gauge');
    boxOf(a.thing.id)!.append(g);
    return { every: a.every, g };
  });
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
    while (next < result.beats.length && result.beats[next]!.t <= t) play(result.beats[next++]!);
    const step = result.steps[Math.min(result.steps.length - 1, Math.max(1, Math.floor(t)))];
    if (step) {
      const want = t < 1 ? 1 : step.dist;
      dist += (want - dist) * Math.min(1, dt / 90);
      settle(dist);
      const state = t < 1 ? '' : step.state;
      if (el.foe.dataset.state !== state) el.foe.dataset.state = state;
    }
    for (const { every, g } of gauges) g.style.transform = `scaleX(${Math.max(0, t % every) / every})`;
    el.moon.style.left = `${4 + 88 * Math.max(0, Math.min(1, t / NIGHT))}%`;
    if (next < result.beats.length) requestAnimationFrame(tick);
    else window.setTimeout(() => finish(result), 1000);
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
function shout(word: string, look: Look, by?: number): void {
  const now = performance.now();
  if (now - (said.get(word) ?? -9999) < 1500 / speed) return;
  said.set(word, now);
  const p = local(el.body);
  const n = h(`b.shout.${look}`, null, word);
  el.fx.append(n);
  const x = Math.max(70, Math.min(app.clientWidth - 70, p.x + (said.size % 2 ? -88 : 88)));
  n.animate([{ transform: `translate(${x}px,${p.y + 10}px) translate(-50%,-50%) scale(.3) rotate(-8deg)`, opacity: 0 }, { transform: `translate(${x}px,${p.y}px) translate(-50%,-50%) scale(1.25) rotate(-6deg)`, opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${p.y - 4}px) translate(-50%,-50%) scale(1.05) rotate(-6deg)`, opacity: 1, offset: 0.75 }, { transform: `translate(${x}px,${p.y - 20}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: quick(1000) }).onfinish = () => n.remove();
  // The badges between the neighbours that made it light up too.
  if (by !== undefined) el.grid.querySelectorAll<HTMLElement>(`.link.${look}`).forEach((b) => b.animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], { duration: quick(420) }));
}
function shake(big: number): void {
  if (!calm) app.animate([{ transform: 'none' }, { transform: `translate(${big}px,${-big}px)` }, { transform: `translate(${-big}px,${big * 0.6}px)` }, { transform: 'none' }], { duration: quick(200) });
}
function flash(): void {
  el.body.animate([{ filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: quick(180) });
}
function layers(kind: 'fog' | 'shell', left: number): void {
  el.body.querySelectorAll<SVGElement>(`.layer.${kind}`).forEach((n) => n.classList.toggle('off', Number(n.dataset.n) >= left));
}
const WORD = { miss: '빗나감', bounce: '튕김', none: '안 통함', ok: '' };

function play(beat: Beat): void {
  const paint = (): void => {
    health(beat.hp);
    layers('fog', beat.fog);
    layers('shell', beat.shell);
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
  if (beat.type === 'burn') {
    paint();
    if (beat.n) pop(`${beat.n}`, 'fire.small', ((beat.t * 37) % 70) - 35, 14);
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
    const kite = h('i.bigkite', { svg: bareTool('kite', a.out ? 'plain' : look) });
    el.sky.append(kite);
    const from = local(box);
    const to = local(kite);
    kite.animate([{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(.5)` }, { transform: 'none' }], { duration: quick(240), easing: 'ease-out' });
    sound.fan();
    sound.shield();
    shout('막았다!', 'plain');
    window.setTimeout(() => {
      kite.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) rotate(50deg)', opacity: 0 }], { duration: 300 }).onfinish = () => kite.remove();
    }, (beat.n * 100) / speed);
    return;
  }
  act(beat, a, box, a.out ? 'plain' : look, paint);
}
let litTimer = 0;

/** Each tool moves in its own way; the element decides the colour and what happens on arrival. */
function act(beat: Act, a: Active, box: HTMLElement, look: Look, paint: () => void): void {
  const tool = a.thing.tool!;
  const from = local(box);
  const big = a.thing.lv === 2;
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
    fly(from, n, 300, () => {
      if (beat.hits[0]!.how === 'ok') {
        el.body.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.08,.92)' }, { transform: 'none' }], { duration: quick(200) });
        if (big) shake(3);
      }
      land();
    }, { turn, from: 0.9 });
  } else if (tool === 'salt') {
    art.animate([{ transform: 'none' }, { transform: 'rotate(-26deg) translateY(-6px)', offset: 0.35 }, { transform: 'rotate(14deg)' }, { transform: 'none' }], { duration: quick(340) });
    sound.salt();
    const n = big ? 18 : 12;
    const bounced = beat.hits.some((x) => x.how === 'bounce');
    for (let i = 0; i < n; i++) {
      const dx = (((i * 53) % 100) - 50) * 0.9;
      const dy = ((i * 29) % 44) - 22;
      const grain = h(`i.grain.${look}`);
      fly(from, grain, 300 + (i % 4) * 25, () => {
        if (i === 0) land();
        if (!bounced || calm) return;
        // Grains that could not get through jump off again.
        const p = local(el.body);
        const g = h(`i.grain.${look}`);
        el.fx.append(g);
        g.animate([{ transform: `translate(${p.x + dx}px,${p.y + dy}px)` }, { transform: `translate(${p.x + dx * 2.6}px,${p.y + dy - 20}px)`, offset: 0.4 }, { transform: `translate(${p.x + dx * 3}px,${p.y + 70}px)`, opacity: 0 }], { duration: quick(420) }).onfinish = () => g.remove();
      }, { dx, dy, arc: dx * 1.6, delay: (i % 4) * 45, from: 0.6, to: 1 });
    }
  } else if (tool === 'fan') {
    art.animate([{ transform: 'rotate(-34deg)' }, { transform: 'rotate(34deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'none' }], { duration: quick(420) });
    sound.fan();
    for (let i = 0; i < 3; i++) fly(from, h('i.gust', { svg: gust(look) }), 420, () => {
      if (i) return;
      el.body.animate([{ transform: 'none' }, { transform: `translateY(${big ? -26 : -16}px) rotate(-14deg) scale(.86,1.12)` }, { transform: 'none' }], { duration: quick(420), easing: 'ease-out' });
      land();
      pop(`${sec(beat.push ?? 0)}초 밀림`, 'wind.small', 0, 46);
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
function arrive(beat: Act, a: Active): void {
  const sum = beat.hits.reduce((s, x) => s + x.n, 0);
  const dx = ((beat.id * 31 + beat.t * 7) % 64) - 32;
  const boosted = a.times > 1;
  if (beat.cleared) {
    shout('휘잉!', 'wind');
    sound.fan();
  }
  if (beat.hits.length) {
    if (sum) {
      flash();
      sound.hit(sum);
      pop(String(sum), 'dealt', dx);
    } else {
      sound.dull();
      pop(WORD[beat.hits[0]!.how], 'none', dx, -20);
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
      shout('쩌적!', 'plain');
      burst(p, 10, '#c9a878', 56);
    }
  }
}

function calmDown(): void {
  el.foe.classList.remove('gone', 'lit');
  delete el.foe.dataset.state;
  el.sky.classList.remove('dark');
  app.querySelectorAll('.bigkite').forEach((n) => n.remove());
  el.moon.style.left = '4%';
}
function finish(result: Result): void {
  el.fx.replaceChildren();
  app.querySelectorAll('.gauge, .bigkite').forEach((n) => n.remove());
  app.querySelectorAll('.away').forEach((n) => n.classList.remove('away'));
  el.go.textContent = '싸움 시작';
  sound.rate = 1;
  speed = 1;
  el.panel.hidden = false;
  if (result.won) {
    sound.win();
    buzz([20, 40, 60]);
    if (run.round === ROUNDS.length - 1) {
      run = advance(run);
      persist();
      mode = 'end';
      el.panel.hidden = true;
      return finale();
    }
    mode = 'won';
    app.dataset.mode = mode;
    const next = ROUNDS[run.round + 1]!;
    el.panel.replaceChildren(
      h('h2', null, '액을 쫓아냈어요!'),
      h('div.gifts', null, h('small', null, '새로 받았어요'), h('span', null, ...next.gifts.map(mini))),
      button('go', run.round + 1 === CHAPTER ? '둘째 마당으로' : '다음 판', () => {
        const from = run.nextId;
        run = advance(run);
        fresh = run.things.filter((t) => t.id >= from).map((t) => t.id);
        leave();
      }),
    );
    return;
  }
  mode = 'lost';
  app.dataset.mode = mode;
  sound.lose();
  const why = explain(run, result);
  marked = why.marked;
  for (const id of marked) boxOf(id)?.append(h('b.mark', null, '!'));
  el.panel.replaceChildren(h('h2.why', null, why.lines[0]!), h('p.why', null, why.lines[1]!), button('go', '다시 놓아 보기', leave));
}
function leave(): void {
  el.panel.hidden = true;
  calmDown();
  mode = 'lay';
  sound.tap();
  change();
}

function finale(): void {
  measure();
  app.dataset.mode = 'end';
  app.append(
    h('div.finale', null,
      h('i.kite', { svg: KITE }),
      h('i.string', { svg: '<svg viewBox="0 0 104 160" preserveAspectRatio="none"><path d="M100 0C90 60 30 80 4 160" fill="none" stroke="#f3ecdc" stroke-width="1.2"/></svg>' }),
      h('i.house', { svg: HOUSE }),
      h('h1', null, '액을 모두 날려 보냈어요'),
      h('p', null, '집에 불이 환하게 켜졌어요.'),
      button('go', '처음부터', restart),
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
  if (mode === 'lay' && !drag) render();
}).observe(app);
render();
if (mode === 'end') finale();

// For the smoke test.
Object.assign(window, { __giun: { get run() { return run; }, get mode() { return mode; }, get cell() { return cell; } } });
