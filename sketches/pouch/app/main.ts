import './style.css';
import {
  active, advance, board, CHAPTER, combine, cover, explain, fight, find, foeNow, FUSE_FROM, isOpen, LANTERN as LIGHT, luckName, newRun, NIGHT, place,
  RECIPES, ROUNDS, shelve, SIZE, SPECS, split, together, touched, type Active, type Beat, type Dir, type Item, type Kind, type Result, type Run,
} from '../core';
import { EAVES, extent, HAND, icon, LANTERN, SIGNS, smudge, SOUND, tile } from './art';
import { buzz, Sound } from './audio';
import { button, h } from './dom';
import { HOUSE, KITE } from './house';
import { loadSave, writeSave } from './store';
import { sec, tells, TIPS, traits } from './strings';
import { svg } from './svg';

type Mode = 'pack' | 'fight' | 'won' | 'lost' | 'end';
const save = loadSave();
let run: Run = save.run ?? newRun();
let mode: Mode = run.done ? 'end' : 'pack';
/** Items named by the last loss; they stay marked until the next fight. */
let marked: number[] = [];
let picked: number | null = null;
let fresh: number[] = [];
let speed = 1;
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
  again: button('again', '처음부터', restart),
  sky: h('section.sky'),
  moon: h('i.moon', { svg: SIGNS.moon }),
  left: h('small.left'),
  foe: h('div.foe'),
  name: h('b'),
  hp: h('u'),
  hpText: h('em'),
  facts: h('div.facts'),
  lantern: h('i.lantern', { svg: LANTERN }),
  light: h('u'),
  guard: h('s'),
  lightText: h('em'),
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
el.sky.append(el.moon, el.left, h('div.health', null, el.name, h('span.bar.red', null, el.hp, el.hpText)), el.foe, el.facts);
el.low.append(el.shelf, h('footer', null, el.next, el.go), el.panel);
app.append(
  h('header', null, el.steps, h('span', null, el.again, el.mute)),
  el.sky,
  h('div.porch', null, h('div.eaves', { svg: EAVES }), el.lantern, h('span.bar.gold', null, el.light, el.guard, el.lightText)),
  h('section.bag', null, h('div.neck', null, h('i'), h('i')), el.grid),
  el.tip,
  el.low,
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
  toastTimer = window.setTimeout(() => (el.toast.hidden = true), 1900);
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
  mode = 'pack';
  document.querySelector('.finale')?.remove();
  persist();
  render();
}

// ---------- drawing ----------
let cell = 56;
function measure(): void {
  // The rest of the page needs about 420 px; the pouch gets what is left.
  cell = Math.max(44, Math.min(76, Math.floor((app.clientHeight - 420) / SIZE), Math.floor((app.clientWidth - 48) / SIZE)));
  app.style.setProperty('--c', `${cell}px`);
}

/** The small plate with the item's sign and number. */
function plate(item: Item, now?: Active): HTMLElement {
  const { effect, lucks } = SPECS[item.kind];
  const foe = ROUNDS[run.round]!.foe;
  const n = now?.n ?? ('n' in effect ? effect.n[item.lv - 1]! : 0);
  const helped = now ? now.help.some((x) => x.power) : false;
  const quick = now ? now.help.some((x) => x.speed) : false;
  const strikes = effect.type === 'hit' || effect.type === 'counter';
  const useless = strikes && ((foe.immune !== undefined && lucks.includes(foe.immune)) || (foe.shell !== undefined && n < foe.shell && !(effect.type === 'hit' && (effect.pierce || effect.grow))));
  const text =
    effect.type === 'hit' ? `${n}${effect.shots ? `×${effect.shots}` : ''}` :
    effect.type === 'slow' ? `${n}%` :
    effect.type === 'stun' ? `${sec(n)}초` :
    effect.type === 'weaken' ? `−${n}` :
    effect.type === 'help' ? (effect.power ? `+${effect.power[item.lv - 1]}` : `${effect.speed![item.lv - 1]}%`) : String(n);
  const sign = effect.type === 'help' ? (effect.power ? 'power' : 'speed') : effect.type;
  return h(
    `span.plate.${sign}${helped ? '.up' : ''}${useless ? '.useless' : ''}`,
    null,
    h('i', { svg: SIGNS[sign] }),
    text,
    quick || (effect.type === 'help' && effect.power && effect.speed) ? h('i.quick', { svg: SIGNS.speed }) : null,
  );
}
function draw(item: Item, now?: Active): HTMLElement {
  const [w, hh] = extent(item.kind);
  const box = h(`div.item.lv${item.lv}`, { 'data-id': item.id, 'data-kind': item.kind, style: `--w:${w};--h:${hh}` }, h('div.art', { svg: tile(item.kind, item.lv) }), plate(item, now));
  if (item.lv > 1) box.append(h('b.stars', null, '★'.repeat(item.lv)));
  // The plate sits on the bottom row, on a cell the item really has.
  const xs = SPECS[item.kind].shape.filter(([, y]) => y === hh - 1).map(([x]) => x);
  box.style.setProperty('--px', String((Math.min(...xs) + Math.max(...xs) + 1) / 2));
  return box;
}
const mini = (kind: Kind, lv = 1): HTMLElement => {
  const [w, hh] = extent(kind);
  return h('i.mini', { svg: tile(kind, lv), style: `--w:${w};--h:${hh}` });
};

function render(): void {
  measure();
  app.dataset.mode = mode;
  const { foe } = ROUNDS[run.round]!;
  const crew = active(run);
  const seen = new Map(crew.map((a) => [a.item.id, a]));

  el.steps.replaceChildren(
    h('b', null, `${run.round < CHAPTER ? '첫째' : '둘째'} 마당`),
    h('span', null, ...Array.from({ length: CHAPTER }, (_, i) => {
      const at = Math.floor(run.round / CHAPTER) * CHAPTER + i;
      return h(`i${at < run.round || run.done ? '.done' : at === run.round ? '.now' : ''}`);
    })),
  );
  el.foe.innerHTML = smudge(foe.immune === 4 ? '#c2425a' : foe.cap ? '#8fa3c7' : foe.shell && foe.grow ? '#7a3bd0' : foe.shell ? '#5f7396' : foe.every < 10 ? '#3fa38f' : '#7d5bb5', { shell: !!foe.shell, cap: !!foe.cap, grow: !!foe.grow });
  el.foe.style.setProperty('--big', String(0.7 + Math.min(run.round, 9) * 0.034));
  el.name.textContent = foe.name;
  facts();
  bars(foe.hp, LIGHT, 0);
  el.moon.style.left = '3%';
  el.left.textContent = `${NIGHT / 10}초`;

  // The pouch.
  el.grid.replaceChildren();
  const now = board(run);
  for (let c = 0; c < SIZE * SIZE; c++) el.grid.append(h(`div.cell${isOpen(run.round, c % SIZE, Math.floor(c / SIZE)) ? '' : '.shut'}`, { 'data-cell': c }));
  for (const item of run.items) {
    const at = run.at[item.id];
    if (at === undefined) continue;
    const box = draw(item, seen.get(item.id));
    box.style.left = `${(at % SIZE) * cell}px`;
    box.style.top = `${Math.floor(at / SIZE) * cell}px`;
    const { effect } = SPECS[item.kind];
    if (effect.type === 'help') {
      const hit = new Set(touched(run, item, now).map((i) => i.id));
      const step: Record<Dir, [number, number]> = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
      for (const dir of effect.arrows) {
        const x = (at % SIZE) + step[dir][0];
        const y = Math.floor(at / SIZE) + step[dir][1];
        const id = x < 0 || y < 0 || x >= SIZE || y >= SIZE ? undefined : now[y * SIZE + x];
        box.append(h(`i.arrow.${dir}${id !== undefined && hit.has(id) ? '.on' : ''}`));
      }
    }
    if (marked.includes(item.id)) box.append(h('b.mark', null, '!'));
    el.grid.append(box);
  }

  // The shelf.
  const rest = run.items.filter((i) => run.at[i.id] === undefined);
  const rows = rest.length > 14 ? 3 : 2;
  const cols = Math.max(6, Math.ceil(rest.length / rows));
  el.shelf.style.setProperty('--cols', String(cols));
  el.shelf.style.setProperty('--rows', String(rows));
  el.shelf.replaceChildren(
    ...rest.map((item) => {
      const slot = h(`div.slot${fresh.includes(item.id) ? '.fresh' : ''}`, { 'data-slot': item.id }, draw(item));
      const [w, hh] = extent(item.kind);
      const room = Math.min((app.clientWidth - 16) / cols, 96 / rows) - 5;
      slot.style.setProperty('--c', `${Math.min(room / Math.max(w, hh), 38)}px`);
      return slot;
    }),
  );
  if (!rest.length) el.shelf.append(h('p', null, '모두 주머니에 들어갔어요'));

  const later = ROUNDS[run.round + 1]?.gifts ?? [];
  el.next.replaceChildren(...(later.length ? [h('small', null, '다음 판에 와요'), h('span', null, ...later.map((k) => mini(k)))] : [h('small', null, '마지막 액이에요')]));
  el.go.disabled = !crew.length;
  const tip = mode === 'pack' ? TIPS[run.round] : undefined;
  const taught = (run.round === 0 && run.items.length < 2) || (run.round === 4 && run.items.some((i) => SPECS[i.kind].lucks.length > 1));
  el.tip.textContent = taught ? (run.round === 0 ? '세졌어요! 이제 싸워 봐요' : '새 물건이 됐어요! 눌러 보세요') : (tip ?? '');
  el.go.classList.toggle('call', run.round === 0 && taught);
  point(mode === 'pack' && !taught ? (run.round === 0 ? ['bean', 'bean'] : run.round === 4 ? ['bell', 'bean'] : null) : null);
  card();
}

/** The 액's blow as it will be, with fans and salt in the pouch. */
function facts(): void {
  const { foe } = ROUNDS[run.round]!;
  const { every, less } = foeNow(run);
  const eased = every !== foe.every || less > 0;
  el.facts.replaceChildren(
    h(`span${eased ? '.eased' : ''}`, null, h('i', { svg: SIGNS.hit }), `${sec(every)}초마다 `, h('b', null, String(Math.max(1, foe.hit - less)))),
    ...traits(foe).map((t) => h('span.trait', null, t.key === 'luck' ? h('i', { svg: icon(foe.immune!) }) : h('i', { svg: SIGNS[t.key as 'shield'] }), t.text)),
  );
}
function bars(hp: number, lantern: number, shield: number): void {
  const { foe } = ROUNDS[run.round]!;
  el.hp.style.transform = `scaleX(${hp / foe.hp})`;
  el.hpText.textContent = String(hp);
  el.light.style.transform = `scaleX(${lantern / LIGHT})`;
  el.guard.style.transform = `scaleX(${Math.min(1, shield / LIGHT)})`;
  el.lightText.textContent = shield ? `${lantern} +${shield}` : String(lantern);
  app.style.setProperty('--glow', String(0.25 + (0.75 * lantern) / LIGHT));
  el.lantern.classList.toggle('out', lantern <= 0);
}

const boxOf = (id: number): HTMLElement | null => app.querySelector(`.item[data-id='${id}']`);
const local = (node: Element): { x: number; y: number; w: number; h: number } => {
  const a = app.getBoundingClientRect();
  const b = node.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height };
};

/** The pointing hand slides from one item to another it can be put on. */
let pointing: Animation | null = null;
function point(pair: [Kind, Kind] | null): void {
  pointing?.cancel();
  el.hand.hidden = true;
  if (!pair) return;
  const sorted = [...run.items].sort((a, b) => Number(run.at[b.id] !== undefined) - Number(run.at[a.id] !== undefined));
  const from = sorted.find((i) => i.kind === pair[0]);
  const to = sorted.find((i) => i.kind === pair[1] && i !== from);
  const a = from && boxOf(from.id);
  const b = to && boxOf(to.id);
  if (!a || !b) return;
  const p = local(a);
  const q = local(b);
  el.hand.hidden = false;
  const at = (s: { x: number; y: number }, scale = 1): string => `translate(${s.x - 8}px, ${s.y + 2}px) scale(${scale})`;
  pointing = el.hand.animate(
    [{ transform: at(p, 1.15), opacity: 0 }, { transform: at(p), opacity: 1, offset: 0.2 }, { transform: at(q), opacity: 1, offset: 0.7 }, { transform: at(q), opacity: 1, offset: 0.85 }, { transform: at(q, 1.15), opacity: 0 }],
    { duration: 1900, iterations: Infinity, easing: 'ease-in-out' },
  );
}

/** What the tapped item does, what it can become, and how to take it apart. */
function card(): void {
  const item = picked === null || mode !== 'pack' ? undefined : find(run, picked);
  el.card.hidden = !item;
  app.querySelectorAll('.item.picked').forEach((n) => n.classList.remove('picked'));
  if (!item) return;
  boxOf(item.id)?.classList.add('picked');
  const spec = SPECS[item.kind];
  const now = active(run).find((a) => a.item.id === item.id);
  const turns = run.round < FUSE_FROM ? [] : RECIPES.filter(([a, b]) => a === item.kind || b === item.kind);
  el.card.replaceChildren(
    h('div.head', null, h('b', null, spec.name), ...spec.lucks.map((l) => h('span', null, h('i', { svg: icon(l) }), luckName(l))),
      item.parts ? button('apart', '나누기', () => {
        run = split(run, item.id)!;
        picked = null;
        sound.thud();
        change();
      }) : null),
    h('p', null, tells(item, now)),
    ...[now?.help.length ? h('p.helped', null, `${[...new Set(now.help.map((x) => SPECS[find(run, x.by)!.kind].name))].join(', ')} 덕분에 세졌어요.`) : null,
    turns.length ? h('div.turns', null, ...turns.map(([a, b, to]) => h('span', null, '+', mini(a === item.kind ? b : a), '→', mini(to)))) : null].filter((x) => x !== null),
  );
}

function change(): void {
  persist();
  render();
}

// ---------- dragging ----------
interface Drag {
  item: Item;
  source: HTMLElement;
  ghost: HTMLElement;
  touch: boolean;
  x0: number;
  y0: number;
  moved: boolean;
  drop: { type: 'join'; id: number } | { type: 'cell'; at: number } | { type: 'shelf' } | { type: 'no' } | null;
}
let drag: Drag | null = null;

app.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (mode === 'fight') {
    speed = speed === 1 ? 3 : 1;
    sound.rate = speed;
    app.classList.toggle('quick', speed > 1);
    el.go.textContent = speed > 1 ? '천천히' : '빨리 보기';
    return;
  }
  if (mode !== 'pack' || drag || !e.isPrimary) return;
  const target = e.target as Element;
  if (target.closest('.card, button')) return;
  const source = target.closest<HTMLElement>('.item') ?? target.closest('.slot')?.querySelector<HTMLElement>('.item') ?? null;
  const item = source && find(run, Number(source.dataset.id));
  if (!item) {
    picked = null;
    card();
    return;
  }
  // The finger's events go to the page even if it slides off the item.
  target.releasePointerCapture?.(e.pointerId);
  drag = { item, source, ghost: draw(item, active(run).find((a) => a.item.id === item.id)), touch: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, moved: false, drop: null };
});

function lift(d: Drag): void {
  d.moved = true;
  picked = null;
  card();
  pointing?.cancel();
  el.hand.hidden = true;
  d.source.classList.add('lifted');
  d.ghost.classList.add('ghost');
  app.append(d.ghost);
  app.classList.add('holding');
  sound.lift();
  for (const other of run.items) {
    const to = together(run, d.item, other);
    const box = to && boxOf(other.id);
    if (!box) continue;
    box.classList.add('mate');
    (box.closest('.slot') ?? box).classList.add('mateslot');
    if (to.kind !== other.kind) box.append(h('span.becomes', null, mini(to.kind, to.lv)));
    else box.append(h('span.becomes.same', null, '★'.repeat(to.lv)));
  }
}

/** Where the held item would go from here. */
function aim(d: Drag, x: number, y: number): Drag['drop'] {
  const g = local(el.grid);
  const left = g.x - g.w / 2;
  const top = g.y - g.h / 2;
  const rect = app.getBoundingClientRect();
  // On the shelf the finger itself points; over the pouch the lifted item does.
  for (const slot of el.shelf.querySelectorAll('.mateslot')) {
    const b = slot.getBoundingClientRect();
    const px = x + rect.left;
    const py = d.touch ? d.y0 : y + rect.top;
    if (px > b.left + 4 && px < b.right - 4 && py > b.top + 3 && py < b.bottom - 3) return { type: 'join', id: Number((slot as HTMLElement).dataset.slot) };
  }
  let near: { id: number; far: number } | null = null;
  for (const mate of el.grid.querySelectorAll<HTMLElement>('.mate')) {
    const id = Number(mate.dataset.id);
    const other = find(run, id)!;
    const at = run.at[id]!;
    const [w, hh] = extent(other.kind);
    const spots = [...cover(run.round, other.kind, at)!.map((c) => [(c % SIZE) + 0.5, Math.floor(c / SIZE) + 0.5]), [(at % SIZE) + w / 2, Math.floor(at / SIZE) + hh / 2]];
    for (const [sx, sy] of spots) {
      const far = Math.hypot(left + sx! * cell - x, top + sy! * cell - y) / cell;
      if (far < 0.62 && (!near || far < near.far)) near = { id, far };
    }
  }
  if (near) return { type: 'join', id: near.id };
  const [w, hh] = extent(d.item.kind);
  let best: { at: number; far: number } | null = null;
  for (let at = 0; at < SIZE * SIZE; at++) {
    if (!cover(run.round, d.item.kind, at)) continue;
    const far = Math.hypot(left + ((at % SIZE) + w / 2) * cell - x, top + (Math.floor(at / SIZE) + hh / 2) * cell - y) / cell;
    if (far < 0.8 && (!best || far < best.far)) best = { at, far };
  }
  if (best) return { type: 'cell', at: best.at };
  if (x > left && x < left + g.w && y > top && y < top + g.h) return { type: 'no' };
  return y > top + g.h ? { type: 'shelf' } : null;
}

function show(d: Drag): void {
  app.querySelectorAll('.cell.land, .cell.bad, .item.bump, .item.join').forEach((n) => n.classList.remove('land', 'bad', 'bump', 'join'));
  d.ghost.classList.toggle('wrong', d.drop?.type === 'no');
  el.shelf.classList.toggle('open', d.drop?.type === 'shelf');
  d.ghost.querySelector('.becomes')?.remove();
  if (d.drop?.type === 'join') {
    const box = boxOf(d.drop.id);
    box?.classList.add('join');
    const result = box?.querySelector('.becomes')?.cloneNode(true);
    if (result) d.ghost.append(result);
  }
  if (d.drop?.type === 'cell') {
    for (const c of cover(run.round, d.item.kind, d.drop.at)!) el.grid.querySelector(`[data-cell='${c}']`)!.classList.add('land');
    for (const id of place(run, d.item.id, d.drop.at)!.moved) boxOf(id)?.classList.add('bump');
  }
}

document.addEventListener('pointermove', (e) => {
  if (!drag || !e.isPrimary) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
    lift(drag);
  }
  const rect = app.getBoundingClientRect();
  const [w, hh] = extent(drag.item.kind);
  const x = e.clientX - rect.left;
  // On a phone the item floats above the finger, so that it can be seen.
  const y = e.clientY - rect.top - (drag.touch ? (hh * cell) / 2 + 16 : 0);
  drag.ghost.style.transform = `translate(${x - (w * cell) / 2}px, ${y - (hh * cell) / 2}px)`;
  drag.y0 = e.clientY;
  drag.drop = aim(drag, x, y);
  show(drag);
});

function drop(cancelled: boolean): void {
  const d = drag;
  drag = null;
  if (!d) return;
  if (!d.moved) {
    if (cancelled) return;
    picked = picked === d.item.id ? null : d.item.id;
    sound.tap();
    card();
    return;
  }
  d.ghost.remove();
  app.classList.remove('holding');
  el.shelf.classList.remove('open');
  const to = cancelled ? null : d.drop;
  let popped = 0;
  let big = false;
  if (to?.type === 'join') {
    const what = together(run, d.item, find(run, to.id)!)!;
    const was = run.at[to.id] !== undefined || run.at[d.item.id] !== undefined;
    run = combine(run, d.item.id, to.id)!;
    popped = run.nextId - 1;
    big = !what.merge;
    if (what.merge) sound.merge(what.lv);
    else sound.fuse();
    buzz(what.merge ? 20 : [20, 30, 50]);
    if (was && run.at[popped] === undefined) toast('자리가 모자라서 선반에 뒀어요');
    else if (!what.merge) toast(`${SPECS[what.kind].name}!`);
  } else if (to?.type === 'cell') {
    run = place(run, d.item.id, to.at)!.run;
    sound.thud();
    buzz(8);
  } else if (to?.type === 'shelf') {
    run = shelve(run, d.item.id);
    sound.thud();
  } else if (to?.type === 'no') sound.no();
  fresh = [];
  change();
  if (popped) {
    const box = boxOf(popped);
    box?.classList.add('born', ...(big ? ['wow'] : []));
    if (box) burst(local(box), big ? 16 : 9, big ? '#ffd98a' : '#fff');
  }
}
document.addEventListener('pointerup', (e) => e.isPrimary && drop(false));
document.addEventListener('pointercancel', (e) => e.isPrimary && drop(true));
document.addEventListener('contextmenu', (e) => e.preventDefault());

function burst(at: { x: number; y: number }, n: number, colour: string): void {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const s = h('i.spark', { style: `background:${colour}` });
    el.fx.append(s);
    const a = (i / n) * Math.PI * 2;
    const far = 34 + (i % 3) * 12;
    s.animate([{ transform: `translate(${at.x}px,${at.y}px) scale(1)` }, { transform: `translate(${at.x + Math.cos(a) * far}px,${at.y + Math.sin(a) * far}px) scale(0)` }], { duration: 480, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

// ---------- the fight ----------
function start(): void {
  if (mode !== 'pack' || !active(run).length) return;
  picked = null;
  marked = [];
  fresh = [];
  mode = 'fight';
  speed = 1;
  sound.rate = 1;
  app.classList.remove('quick');
  render();
  el.go.textContent = '빨리 보기';
  sound.tap();
  [hpNow, lightNow, shieldNow, turn] = [ROUNDS[run.round]!.foe.hp, LIGHT, 0, 0];
  const result = fight(run);
  const crew = active(run).map((a) => ({ a, box: boxOf(a.item.id)!, gauge: h('u.gauge') }));
  for (const c of crew) if (c.a.every) c.box.append(c.gauge);
  const helpers = new Map(crew.map(({ a }) => [a.item.id, a.help.map((x) => x.by)]));
  let t = -4; // A breath before the first beat.
  let next = 0;
  let last = performance.now();
  const tick = (now: number): void => {
    t += Math.min(now - last, 60) * 0.01 * speed;
    last = now;
    while (next < result.beats.length && result.beats[next]!.t <= t) play(result.beats[next++]!, helpers);
    for (const { a, gauge } of crew) if (a.every) gauge.style.transform = `scaleX(${Math.max(0, t % a.every) / a.every})`;
    el.moon.style.left = `${3 + 87 * Math.max(0, Math.min(1, t / NIGHT))}%`;
    el.left.textContent = `${Math.ceil(Math.max(0, Math.min(NIGHT, NIGHT - t)) / 10)}초`;
    if (next < result.beats.length) requestAnimationFrame(tick);
    else window.setTimeout(() => finish(result), 900);
  };
  requestAnimationFrame(tick);
}
function pulse(id: number): void {
  boxOf(id)?.querySelector('.art')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.17)', filter: 'brightness(1.35)' }, { transform: 'scale(1)' }], { duration: 260 / Math.sqrt(speed) });
}
function fly(from: Element, to: Element, look: string, body: string, done: () => void, spread = 0): void {
  const a = local(from);
  const b = local(to);
  const orb = h(`b.orb.${look}`, null, body);
  el.fx.append(orb);
  const x = b.x + spread;
  orb.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.7)` }, { transform: `translate(${(a.x + x) / 2}px,${Math.min(a.y, b.y) + Math.abs(a.y - b.y) * 0.35}px) scale(1.15)`, offset: 0.5 }, { transform: `translate(${x}px,${b.y}px) scale(1)` }], { duration: 300 / Math.sqrt(speed), easing: 'ease-in' }).onfinish = () => {
    orb.remove();
    done();
  };
}
function pop(at: Element, text: string, look: string, dx = 0): void {
  const p = local(at);
  const n = h(`b.pop.${look}`, null, text);
  el.fx.append(n);
  n.animate([{ transform: `translate(${p.x + dx}px,${p.y - 6}px) scale(.6)`, opacity: 1 }, { transform: `translate(${p.x + dx}px,${p.y - 26}px) scale(1.15)`, opacity: 1, offset: 0.35 }, { transform: `translate(${p.x + dx * 1.3}px,${p.y - 44}px) scale(1)`, opacity: 0 }], { duration: 700 / Math.sqrt(speed) }).onfinish = () => n.remove();
}
let hpNow = 0;
let lightNow = LIGHT;
let shieldNow = 0;
let turn = 0;
function play(beat: Beat, helpers: Map<number, number[]>): void {
  turn++;
  const paint = (): void => bars(hpNow, lightNow, shieldNow);
  const dx = ((turn * 37) % 60) - 30;
  if (beat.type === 'end') {
    window.setTimeout(() => (beat.won ? el.foe : el.sky).classList.add(beat.won ? 'gone' : 'dark'), 320);
    return;
  }
  if (beat.type === 'blow') {
    [lightNow, shieldNow] = [beat.lantern, beat.shield];
    const through = beat.n - beat.blocked;
    el.foe.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(12px) scale(1.12)' }, { transform: 'translateY(0) scale(1)' }], { duration: 260 / Math.sqrt(speed) });
    fly(el.foe, el.lantern, 'soot', String(beat.n), () => {
      paint();
      sound.blow(through > 0);
      pop(el.lantern, through ? `−${through}` : '막음', through ? 'hurt' : 'held', 14);
      if (through) {
        el.lantern.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(0)' }], { duration: 320 });
        if (speed === 1) buzz(15);
      }
    });
    return;
  }
  pulse(beat.id);
  for (const by of helpers.get(beat.id) ?? []) pulse(by);
  const box = boxOf(beat.id)!;
  if (beat.type === 'shield') {
    shieldNow = beat.shield;
    fly(box, el.lantern, 'cover', String(beat.n), () => {
      paint();
      sound.shield();
    });
  } else if (beat.type === 'stun') {
    fly(box, el.foe, 'halt', '', () => {
      pop(el.foe, '멈춤', 'held', dx);
      el.foe.animate([{ filter: 'grayscale(1) brightness(1.8)' }, { filter: 'none' }], { duration: 700 / speed });
    });
  } else {
    hpNow = beat.hp;
    const ok = beat.how === 'ok' || beat.how === 'capped';
    fly(box, el.foe, ok ? 'blow' : 'weak', ok ? String(beat.n) : '', () => {
      paint();
      if (ok) sound.hit(beat.n);
      else sound.dull();
      pop(el.foe, beat.how === 'bounce' ? '튕김' : beat.how === 'immune' ? '안 통함' : `−${beat.n}`, ok ? 'dealt' : 'none', dx);
      if (ok) el.foe.querySelector('svg')?.animate([{ filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 140 });
    }, dx * 0.6);
  }
}

function finish(result: Result): void {
  el.fx.replaceChildren();
  app.querySelectorAll('.gauge').forEach((n) => n.remove());
  el.go.textContent = '싸움 시작';
  sound.rate = 1;
  speed = 1;
  app.classList.remove('quick');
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
    const wider = next.cells.join('') !== ROUNDS[run.round]!.cells.join('');
    el.panel.replaceChildren(
      h('h2', null, '액을 쫓아냈어요!'),
      h('div.gifts', null, h('small', null, wider ? '새 물건이 오고 주머니도 넓어져요' : '새 물건이 와요'), h('span', null, ...next.gifts.map((k) => mini(k)))),
      button('go', run.round + 1 === CHAPTER ? '둘째 마당으로' : '다음 판', () => {
        const from = run.nextId;
        run = advance(run);
        fresh = run.items.filter((i) => i.id >= from).map((i) => i.id);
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
  const top = Math.max(1, ...result.shares.map((s) => s.harm + s.guard));
  for (const s of result.shares) {
    const box = boxOf(s.id)!;
    const sum = s.harm + s.guard;
    box.append(h('span.did', null, h('i', { style: `width:${(100 * s.harm) / top}%` }), h('s', { style: `width:${(100 * s.guard) / top}%` }), h('em', null, String(Math.round(sum)))));
    if (marked.includes(s.id)) box.append(h('b.mark', null, '!'));
  }
  el.panel.replaceChildren(
    ...why.lines.map((l, i) => h(i ? 'p.why' : 'h2.why', null, l)),
    h('div.legend', null, h('span', null, h('i'), '때린 양'), h('span', null, h('s'), '막은 양')),
    button('go', '다시 싸기', leave),
  );
}
function leave(): void {
  el.panel.hidden = true;
  el.foe.classList.remove('gone');
  el.sky.classList.remove('dark');
  mode = 'pack';
  sound.tap();
  change();
}

function finale(): void {
  measure();
  app.dataset.mode = 'end';
  el.foe.classList.remove('gone');
  app.append(
    h('div.finale', null,
      h('i.kite', { svg: KITE }),
      h('i.string', { svg: svg('<path d="M100 0C90 60 30 80 4 160" fill="none" stroke="#f3ecdc" stroke-width="1.200"/>', '0 0 104 160', ' preserveAspectRatio="none"') }),
      h('i.house', { svg: HOUSE }),
      h('h1', null, '액을 모두 날려 보냈어요'),
      h('p', null, '집에 불이 환하게 켜졌어요.'),
      button('go', '처음부터', restart),
    ),
  );
  sound.kite();
}

new ResizeObserver(() => {
  if (mode === 'pack' && !drag) render();
}).observe(app);
render();
if (mode === 'end') finale();

// For the smoke test.
Object.assign(window, { __pouch: { get run() { return run; }, get mode() { return mode; }, get cell() { return cell; } } });

