import { loss, tally, type Loss } from '../core/explain';
import { COLS, DAWN, DEEP, OFFERS, RATE, START, WIDEST, newGame, offer, pick, throwBeans, tick } from '../core/game';
import { DOES, LUCKS, nameOf, particle } from '../core/names';
import { pace } from '../core/pace';
import { mix } from '../core/rng';
import { isPair, keyOf, sideKey } from '../core/specs';
import type { Event, Game, Key, Luck, Slots } from '../core/types';
import { HOUSE, KITE, RESTART, SOUND, icon, pictogram, sky } from './art';
import { Sound, buzz } from './audio';
import { button, h } from './dom';
import { Sky } from './render';
import { load, store } from './store';
import './style.css';

const save = load();
let game: Game = save.game ?? newGame(save.seed);
const sound = new Sound();
sound.muted = !save.sound;
const view = new Sky();

// ---- The page
const app = document.getElementById('app')!;
const pips = h('div.pips', null, ...Array.from({ length: DAWN }, (_, i) => h(OFFERS.includes(i + 1) ? 'i.gift' : 'i')));
const mute = button('icon', null, () => { save.sound = !save.sound; sound.muted = !save.sound; sound.unlock(); app.classList.toggle('mute', !save.sound); keep(); }, { svg: SOUND, 'aria-label': '소리' });
const again = button('icon', null, () => begin(game.seed), { svg: RESTART, 'aria-label': '처음부터' });
const dawn = h('div.dawn');
const house = h('div.house', { svg: HOUSE });
const slotEls = [0, 1, 2, 3].map((i) => h(`button.slot`, { type: 'button', 'data-slot': i }));
const plaques = [h('div.plaque'), h('div.plaque')];
house.append(...[0, 1].map((s) => h(`div.pair.p${s}`, null, plaques[s], h('div.two', null, slotEls[s * 2], h('b.knot'), slotEls[s * 2 + 1]))));
const hint = h('p.hint');
const cry = h('div.cry');
const layer = h('div.layer');
const kite = h('div.kite', { svg: KITE, hidden: true });
const ghost = h('div.ghost', { hidden: true });
app.append(h('div.stars'), dawn, house, view.canvas, h('header', null, pips, mute, again), cry, hint, kite, layer, ghost);
app.classList.toggle('mute', !save.sound);

function layout(): void {
  const { clientWidth: w, clientHeight: H } = app;
  const css = getComputedStyle(app);
  const top = 44 + parseFloat(css.paddingTop);
  const free = H - top - parseFloat(css.paddingBottom);
  const cell = Math.min(w / COLS, free / 11.2);
  const wide = Math.min(w, cell * 8.2);
  const tall = (wide * 200) / 360;
  const spare = Math.max(0, free - cell * 7.35 - tall);
  const fieldTop = top + cell * 0.55 + spare * 0.4;
  view.size(w, H, cell, (w - cell * COLS) / 2, fieldTop);
  const roof = fieldTop + cell * 6.78;
  app.style.setProperty('--roof', `${roof}px`);
  app.style.setProperty('--wide', `${wide}px`);
  app.style.setProperty('--tall', `${tall}px`);
  app.style.setProperty('--u', `${wide / 360}px`);
  app.style.setProperty('--head', `${top}px`);
}

/** What hangs on the house. While a talisman is being chosen it is the draft that is shown. */
function hang(slots: Slots): void {
  slotEls.forEach((el, i) => {
    const k = slots[i];
    const was = el.dataset.luck;
    const now = k === null || k === undefined ? '' : String(k);
    if (was === now) return;
    el.dataset.luck = now;
    el.innerHTML = now ? icon(Number(now)) : '';
    el.setAttribute('aria-label', now ? `${LUCKS[Number(now)]} 부적` : '빈 자리');
  });
  for (const s of [0, 1] as const) {
    const key = sideKey(slots, s);
    plaques[s]!.textContent = key.length === 2 ? nameOf(key) : '';
    plaques[s]!.parentElement!.classList.toggle('joined', isPair(key));
  }
}
function show(): void {
  hang(draft?.slots ?? game.slots);
  [...pips.children].forEach((el, i) => { el.classList.toggle('done', i < game.throws); el.classList.toggle('now', i === game.throws); });
  const late = game.phase === 'won' ? 1 : (game.throws / DAWN) * 0.45;
  dawn.style.opacity = String(late);
  app.style.setProperty('--lit', String(game.phase === 'won' ? 1 : game.phase === 'lost' ? 0 : 0.12 + 0.75 * (game.cleared / game.total)));
  app.dataset.phase = game.phase;
  say(game.phase === 'aim' && game.throws < 2 ? '끌어서 겨누고, 놓으면 뿌려요' : '');
}
const say = (text: string) => { if (hint.textContent !== text) hint.textContent = text; };
const keep = () => { save.seed = game.seed; save.game = game.phase === 'aim' || game.phase === 'offer' ? game : null; store(save); };

function begin(seed: number): void {
  clearTimeout(waiting);
  draft = null;
  game = newGame(seed);
  view.reset();
  layer.replaceChildren();
  kite.hidden = true;
  aim = null;
  sound.tap();
  keep();
  show();
}

// ---- Throwing
let aim: number | null = null;
let hurry = false;
let waiting = 0;
const point = (e: PointerEvent): number => {
  const box = app.getBoundingClientRect();
  const [x, y] = view.at(e.clientX - box.left, e.clientY - box.top);
  const up = Math.max(0.15, START.y - y);
  return Math.max(-WIDEST, Math.min(WIDEST, Math.round((Math.atan2(x - START.x, up) * 1800) / Math.PI)));
};
view.canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (game.phase === 'fly') { hurry = true; save.told.hurry = true; say(''); return; }
  if (game.phase !== 'aim' || waiting) return;
  try { view.canvas.setPointerCapture(e.pointerId); } catch { /* A made-up pointer. */ }
  aim = point(e);
});
view.canvas.addEventListener('pointermove', (e) => { if (aim !== null) aim = point(e); });
view.canvas.addEventListener('pointercancel', () => { aim = null; });
view.canvas.addEventListener('pointerup', (e) => {
  if (aim === null) return;
  const to = point(e);
  aim = null;
  if (game.phase !== 'aim') return;
  throwBeans(game, to);
  hurry = false;
  owed = 0;
  sound.scatter();
  buzz(12);
  show();
});

let last = 0;
let owed = 0;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (game.phase === 'fly') {
    owed += dt * RATE * pace(game.flight!.tick) * (hurry ? 2.5 : 1);
    const events: Event[] = [];
    let cleared = 0;
    let worn = 0;
    while (owed >= 1 && game.flight) {
      cleared = game.flight.cleared;
      worn = game.flight.worn;
      tick(game, events);
      owed--;
    }
    view.take(game, events);
    for (const e of events) {
      if (e.e === 'fx') sound.effect(e.name);
      else if (e.e === 'hit') {
        if (e.left <= 0) { sound.clear(++cleared); buzz(8); } else sound.hit(worn += e.hp, e.strong);
      }
    }
    if (events.length) for (const s of [0, 1] as const) if (events.some((e) => e.e === 'fx' && e.side === s)) pulse(s);
    if (game.flight && game.flight.tick === 3 * RATE && !save.told.hurry) say('톡 치면 빨라져요');
    if (cleared !== shouted) shout(cleared);
    if (!game.flight) landed(cleared);
    else app.style.setProperty('--lit', String(0.12 + 0.75 * (game.cleared / game.total)));
  }
  view.draw(game, dt, game.phase === 'aim' ? aim : null);
  requestAnimationFrame(frame);
}
function pulse(side: 0 | 1): void {
  const el = plaques[side]!.parentElement!;
  if (el.getAnimations().length) return;
  el.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(1.09)', filter: 'brightness(1.6)' }, { transform: 'none', filter: 'brightness(1)' }], 260);
}
let shouted = 0;
/** A word for a big throw; the count itself is never shown. */
function shout(cleared: number): void {
  const step = (n: number) => (n >= 16 ? 3 : n >= 10 ? 2 : n >= 6 ? 1 : 0);
  if (step(cleared) > step(shouted)) {
    cry.textContent = ['', '우수수!', '와르르!', '싹 쓸었어요!'][step(cleared)]!;
    cry.dataset.big = String(step(cleared));
    cry.getAnimations().forEach((a) => a.cancel());
    cry.animate([{ opacity: 0, transform: 'scale(.5) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1.12) rotate(-2deg)', offset: 0.18 }, { opacity: 1, transform: 'scale(1) rotate(-2deg)', offset: 0.7 }, { opacity: 0, transform: 'scale(1.05) translateY(-16px)' }], 1100);
    view.jolt(0.3 * step(cleared));
    buzz(30);
  }
  shouted = cleared;
}
function landed(_cleared: number): void {
  shouted = 0;
  sound.sink();
  keep();
  show();
  const next = (ms: number, then: () => void) => { waiting = window.setTimeout(() => { waiting = 0; then(); }, ms); };
  if (game.phase === 'offer') next(650, choose);
  else if (game.phase === 'lost') { view.jolt(1); view.bad = game.reached; sound.lost(); buzz(120); next(1500, ended); }
  else if (game.phase === 'won') { sound.won(); kite.hidden = false; next(2600, ended); }
  else next(260, () => {});
}

// ---- Choosing a talisman
interface Draft { slots: Slots; luck: Luck | null; at: number; side: 0 | 1 }
let draft: Draft | null = null;
let from = -1;
const demo = h('div.demo');
const go = button('go', '이대로 뿌릴게요', () => {
  if (!draft || draft.luck === null || !pick(game, draft.luck, draft.slots)) return;
  draft = null;
  layer.replaceChildren();
  sound.tap();
  keep();
  show();
});

function choose(): void {
  const cards = offer(game)!;
  draft = { slots: [...game.slots], luck: null, at: -1, side: 0 };
  const card = (luck: Luck) => h('button.card', { type: 'button', 'data-card': luck, 'data-luck': luck, 'aria-label': `${LUCKS[luck]} 부적` },
    h('i.face', { svg: icon(luck) }), h('b', null, LUCKS[luck]), h('i.does', { svg: pictogram(String(luck)) }), h('span', null, DOES[String(luck)]));
  const next = game.coming.slice(0, 3).reverse();
  layer.replaceChildren(h('section.offer', null,
    h('div.next', null, h('span', null, next.length ? '곧 내려와요' : '남은 액이에요'), h('i', { svg: sky(next.length ? next : [0, 1, 2, 3, 4, 5].map((y) => game.grid.slice(y * COLS, (y + 1) * COLS))) })),
    h('div.cards', null, ...cards.map(card)), demo, go));
  redraw();
}
function redraw(): void {
  if (!draft) return;
  hang(draft.slots);
  const { luck, at, side } = draft;
  layer.querySelectorAll<HTMLElement>('.card').forEach((el) => el.classList.toggle('on', el.dataset.card === String(luck)));
  slotEls.forEach((el, i) => { el.classList.toggle('new', i === at); el.classList.toggle('ask', luck !== null && at < 0); el.classList.toggle('held', i === from); });
  go.hidden = at < 0;
  const key = sideKey(draft.slots, side);
  demo.replaceChildren(...(at < 0
    ? [h('p', null, luck === null ? (save.told.match ? '하나 골라요' : '같은 색 액을 훨씬 세게 닦아요') : '집에 걸 자리를 골라요')]
    : [h('i', { svg: pictogram(key) }), h('p', null, h('b', null, nameOf(key)), DOES[key])]));
  demo.classList.toggle('pairing', at >= 0 && isPair(key));
}
function take(luck: Luck): void {
  if (!draft) return;
  if (draft.luck === luck) { if (draft.at < 0) return; draft = { ...draft, slots: [...game.slots], at: -1 }; }
  else if (draft.at >= 0) { draft.slots[draft.at] = luck; draft.luck = luck; joined(); }
  else draft.luck = luck;
  sound.tap();
  redraw();
}
const joined = () => { if (draft && isPair(keyOf(draft.slots[draft.side * 2], draft.slots[draft.side * 2 + 1]))) { sound.pair(); buzz(25); } else sound.hang(); };
function put(i: number): void {
  if (!draft) return;
  if (draft.luck !== null && draft.at < 0) {
    draft.slots[i] = draft.luck;
    draft.at = i;
    save.told.match = true;
  } else if (from < 0) {
    if (draft.slots[i] === null) return;
    from = i;
    sound.tap();
    redraw();
    return;
  } else {
    [draft.slots[from], draft.slots[i]] = [draft.slots[i]!, draft.slots[from]!];
    if (draft.at === from) draft.at = i; else if (draft.at === i) draft.at = from;
    from = -1;
  }
  draft.side = i < 2 ? 0 : 1;
  joined();
  redraw();
}
// A card can be tapped and then put down with a second tap, or dragged there in one go.
let dragging: { card: Luck | null; slot: number; x: number; y: number; moved: boolean } | null = null;
app.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-card], [data-slot]');
  if (!draft || !el) return;
  try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* It was not held. */ }
  dragging = { card: el.dataset.card ? (Number(el.dataset.card) as Luck) : null, slot: el.dataset.slot ? Number(el.dataset.slot) : -1, x: e.clientX, y: e.clientY, moved: false };
});
window.addEventListener('pointermove', (e) => {
  if (!dragging || !draft) return;
  if (!dragging.moved && Math.hypot(e.clientX - dragging.x, e.clientY - dragging.y) > 12) {
    const luck = dragging.card ?? draft.slots[dragging.slot] ?? null;
    if (luck === null) { dragging = null; return; }
    dragging.moved = true;
    if (dragging.card !== null) { draft = { ...draft, slots: [...game.slots], at: -1, luck: dragging.card }; from = -1; }
    else from = dragging.slot;
    ghost.dataset.luck = String(luck);
    ghost.innerHTML = icon(luck);
    ghost.hidden = false;
    redraw();
  }
  if (dragging.moved) {
    const box = app.getBoundingClientRect();
    ghost.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top}px)`;
  }
});
window.addEventListener('pointerup', (e) => {
  const d = dragging;
  dragging = null;
  ghost.hidden = true;
  if (!d || !draft) return;
  if (!d.moved) { if (d.card !== null) take(d.card); else put(d.slot); return; }
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-slot]');
  if (over && Number(over.dataset.slot) !== d.slot) put(Number(over.dataset.slot));
  else { from = -1; redraw(); }
});
window.addEventListener('pointercancel', () => { dragging = null; ghost.hidden = true; from = -1; redraw(); });

// ---- The end
const place = (x: number): string => (x === 0 ? '왼쪽 끝' : x === COLS - 1 ? '오른쪽 끝' : x === 3 ? '한가운데' : x < 3 ? `왼쪽에서 ${x + 1}번째` : `오른쪽에서 ${COLS - x}번째`);
function because({ luck, reason }: Loss): string {
  switch (reason.why) {
    case 'missed': return '콩이 한 번도 안 닿은 액이에요.';
    case 'colour': return `집에 ${LUCKS[luck]} 부적이 없어서 약하게만 닦였어요.`;
    case 'far': return `${particle(nameOf(reason.key), '이', '가')} 이쪽에는 거의 안 닿았어요.`;
    case 'thick': return { pillar: '기둥처럼 두꺼워서, 넓게 퍼지는 콩으로는 모자랐어요.', wide: '넓게 깔려 와서, 다 닦기 전에 내려왔어요.', lump: '크게 뭉쳐 와서, 다 닦기 전에 내려왔어요.', loose: '띄엄띄엄 떨어져서, 콩이 골고루 못 닿았어요.' }[reason.shape];
  }
}
const faces = (key: Key) => h('span.faces', null, ...(key ? [...key].map((k) => h('i', { 'data-luck': k, svg: icon(Number(k)) })) : [h('i.bare')]));
/** One bar per talisman or pair: a block for every throw it was in, as wide as what it wore down each time. */
function bars(): HTMLElement {
  const list = tally(game).slice(0, 6);
  const most = Math.max(1, ...list.map((b) => b.worn));
  return h('div.bars', null, ...list.map((b) => h(`div.bar${b.least ? '.least' : ''}`, { 'data-key': b.key }, faces(b.key), h('span.name', null, nameOf(b.key)),
    h('span.track', null, h('span.blocks', { style: `width:${Math.max(3, (64 * b.worn) / most)}%`, 'data-a': b.key[0] ?? 'x', 'data-b': b.key[1] ?? b.key[0] ?? 'x' }, ...Array.from({ length: b.throws }, () => h('i'))), b.least ? h('em', null, '한 번에 제일 적게') : null))));
}
function ended(): void {
  const lost = loss(game);
  const best = tally(game)[0]!;
  const rows = [0, 1, 2, 3, 4, 5, 6].map((y) => game.grid.slice(y * COLS, (y + 1) * COLS));
  layer.replaceChildren(h(`section.end${lost ? '.lost' : '.won'}`, null,
    lost
      ? h('div.why', null, h('i.map', { svg: sky(rows, game.reached, true) }), h('div', null,
        h('h2', null, '액이 들어왔어요'),
        h('p', null, h('b', null, `${place(game.reached[0]!)} ${LUCKS[lost.luck]} 액`), `이 집에 닿았어요${game.reached.length > 1 ? ' (다른 줄도요)' : ''}. `, because(lost))))
      : h('div.why', null, h('div', null, h('h2', null, '아침이 왔어요'), h('p', null, `${particle(nameOf(best.key), '이', '가')} 액을 가장 많이 닦았어요.`))),
    h('p.cap', null, '부적이 닦아 낸 양 (한 칸이 한 번)'), bars(),
    h('div.buttons', null, button('go.same', lost ? '같은 밤 다시' : '다른 부적으로 다시', () => begin(game.seed)), button('go.other', '새 판', () => begin(mix(game.seed, 99) & 0xffff)))));
}

addEventListener('resize', layout);
layout();
show();
if (game.phase === 'offer') choose();
requestAnimationFrame(frame);
// For the smoke test.
Object.assign(window, { __beans: { get game() { return game; }, get waiting() { return waiting; }, DEEP } });
