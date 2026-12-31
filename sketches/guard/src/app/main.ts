import './style.css';
import {
  CHARGE, DOOR, LANTERNS, NIGHTS, PAIR_NAMES, explainLoss, isPair, links, newRun, nightDef, pairName, reach, step, sweep, touches,
  type Action, type Grid, type Kind, type Lane, type Link, type Loss, type NightReport, type Run,
} from '../core';
import { HOUSE, KITE, LANTERN, SOUND, icon, local, shape, smudge } from './art';
import { Sound, buzz } from './audio';
import { button, h } from './dom';
import { NightView } from './night';
import { loadSave, writeSave } from './store';
import { S } from './strings';

/** The first run anyone sees: an even one, whose second night shows a pair at work. */
const FIRST_SEED = 52;
type Pick = { offer: number } | { place: number } | null;
type Mode = 'day' | 'night' | 'after' | 'end';

const save = loadSave();
const sound = new Sound();
sound.muted = !save.sound;
let run: Run = save.run ?? newRun(FIRST_SEED);
let mode: Mode = run.status === 'day' ? 'day' : 'end';
let chosen: Pick = null;
/** What the hint line says instead of its usual text. */
let said = '';
/** Places lit up, and by whose reach. */
let lit: { cells: readonly number[]; kinds: readonly Kind[] } | null = null;
let litTimer = 0;
let lamps = run.lanterns;

const LANES: Lane[] = [0, 1, 2];
const lanterns = h('div.lanterns');
const nights = h('div.nights');
const coming = h('div.coming');
const papers = h('div.papers');
const ropes = h('div.ropes');
const marks = h('div.marks');
const home = h('div.home', null, h('div.house', { svg: HOUSE }), h('div.grid', null, marks, ropes, papers));
const canvas = h('canvas.fx') as HTMLCanvasElement;
const kite = h('div.kite', { svg: KITE, hidden: true });
const play = h('div.play', null, coming, home, kite, canvas);
const panel = h('div.panel');
const mute = button('mute', h('i', { svg: SOUND }), () => {
  save.sound = !save.sound;
  sound.muted = !save.sound;
  mute.classList.toggle('off', sound.muted);
  sound.unlock();
  store();
}, { 'aria-label': S.sound });
mute.classList.toggle('off', sound.muted);
const app = document.getElementById('app')!;
app.append(h('div.hud', null, nights, lanterns, mute), play, panel);
const view = new NightView(canvas);

const store = (): void => {
  // The beats of a night are only needed while it plays.
  writeSave({ ...save, run: { ...run, reports: run.reports.map((r) => ({ ...r, beats: [] })) } });
};
const shown = (): Grid => (mode === 'day' ? run.grid : run.reports.at(-1)!.grid);
const def = () => nightDef(run.seed, run.night);
const at = (place: number): string => `--x:${place % 3};--y:${Math.floor(place / 3)}`;

function light(cells: readonly number[], kinds: readonly Kind[], ms = 1500): void {
  lit = { cells, kinds };
  clearTimeout(litTimer);
  if (ms) litTimer = window.setTimeout(() => ((lit = null), drawHouse()), ms);
}

/** The pairs a luck would make on an empty place. */
const wouldBe = (place: number, kind: Kind): Link[] => {
  // Today's earlier pick would leave its place, and so would the talisman that is being moved.
  const grid = run.grid.map((c, i) => (c && 'offer' in (chosen ?? {}) && c.id === run.night ? null : chosen && 'place' in chosen && chosen.place === i ? null : c));
  grid[place] = { id: 99, kind };
  return links(grid).filter((l) => l.a === place || l.b === place);
};
const held = (): Kind | null => (!chosen ? null : 'offer' in chosen ? def().offer[chosen.offer]! : run.grid[chosen.place]!.kind);

function drawHud(): void {
  nights.replaceChildren(h('b', null, S.day(run.night)), h('span', null, ...Array.from({ length: NIGHTS }, (_, i) => h(`i${i + 1 < run.night || run.status === 'won' ? '.done' : i + 1 === run.night ? '.now' : ''}`))));
  lanterns.replaceChildren(...Array.from({ length: LANTERNS }, (_, i) => h(`div.lantern${i < lamps ? '.lit' : ''}`, { svg: LANTERN })));
  app.style.setProperty('--glow', String(run.status === 'won' && mode === 'end' ? 1 : (lamps / LANTERNS) * 0.55));
}

/** By day the 액 of the coming night over their lanes; afterwards what came through. */
function drawComing(): void {
  const report = mode === 'after' || mode === 'end' ? run.reports.at(-1)! : null;
  const list = report
    ? LANES.map((l) => report.leaks[l]!.flatMap((n, k) => Array(n).fill({ kind: k as Kind, big: false }) as { kind: Kind; big: boolean }[]))
    : LANES.map((l) => def().wisps.filter((w) => w.lane === l).map((w, i) => ({ kind: w.kind, big: w.hp > 5, i })).sort((a, b) => a.kind - b.kind));
  coming.className = `coming${mode === 'night' ? ' gone' : ''}${report ? ' past' : ''}`;
  coming.replaceChildren(...LANES.map((lane) => {
    const kinds = [...new Set(list[lane]!.map((w) => w.kind))];
    return h(`div.lane${report?.broken.includes(lane) ? '.broken' : ''}`, null,
      h(`div.heap${list[lane]!.length > 10 ? '.many' : ''}`, null, ...list[lane]!.map((w) => h(`i${w.big ? '.big' : ''}`, { svg: smudge(w.kind, w.big) }))),
      !report && h('div.guards', null, ...kinds.map((k) => {
        const n = run.grid.filter((c, p) => c?.kind === k && touches(p, k, lane)).length;
        return h(`span${n ? '' : list[lane]!.length > DOOR ? '.none' : '.calm'}`, { 'data-kind': k, 'aria-label': S.guards(k, n) }, h('i', { svg: icon(k) }), ...Array.from({ length: Math.max(1, Math.min(4, n)) }, () => h('u')));
      })));
  }));
}

function drawHouse(loss: Loss | null = null): void {
  const grid = shown();
  const kind = mode === 'day' ? held() : null;
  papers.replaceChildren(...grid.map((c, place) => {
    const mine = chosen && 'place' in chosen && chosen.place === place;
    const open = kind !== null && !mine && (!c || (chosen && 'offer' in chosen && c.id === run.night));
    const names = open && !c ? wouldBe(place, kind).map((l) => h(`em${isPair(l) ? '' : '.same'}`, null, isPair(l) ? pairName(l.kinds) : '두 배')) : [];
    const on = lit?.cells.includes(place);
    return h(`div.place${open ? '.open' : ''}${on ? '.lit' : ''}`, { 'data-place': place, style: `${at(place)}${on ? `;--k:var(--k${lit!.kinds[0]});--j:var(--k${lit!.kinds.at(-1)})` : ''}` },
      c && h(`div.paper${mine ? '.up' : ''}${mode === 'day' && c.id === run.night ? '.today' : ''}${loss?.weakest.places.includes(place) ? '.idle' : ''}`, { 'data-kind': c.kind },
        h('i', { svg: icon(c.kind) }), h('s', { svg: local(place, c.kind) }), loss?.weakest.places[0] === place && h('strong', null, S.idle)),
      ...names);
  }));
  ropes.replaceChildren(...links(grid).map((l) => h(`div.rope${isPair(l) ? '' : '.same'}${l.b - l.a === 1 ? '' : '.down'}`, {
    'data-link': `${l.a}-${l.b}`, style: `${at(l.a)};--k:var(--k${l.kinds[0]});--j:var(--k${l.kinds[1]})`,
  }, h('b', null, isPair(l) ? pairName(l.kinds) : '두 배'))));
  marks.replaceChildren(...(mode === 'after' || mode === 'end' ? run.reports.at(-1)!.broken : []).map((lane) =>
    h(`div.breach${loss?.lane === lane ? '.worst' : ''}`, { style: `--x:${lane}` }, loss?.lane === lane && h('strong', null, S.through))));
}

function drawPanel(loss: Loss | null = null): void {
  if (mode === 'night') return panel.replaceChildren(h('p.hint.low', null, S.faster));
  if (mode === 'after') {
    const report = run.reports.at(-1)!;
    return panel.replaceChildren(h(`p.line${report.broken.length ? '.bad' : ''}`, null, S.after(report)), h('p.hint', null, S.afterNote(report)), button('main', S.next, nextDay));
  }
  if (mode === 'end') {
    const again = h('div.row', null, button('main', S.retry, () => begin(run.seed)), button('soft', S.fresh, () => begin(1 + Math.floor(Math.random() * 1e6))));
    if (loss) return panel.replaceChildren(h('p.line.bad', null, S.lost), ...S.loss(loss).map((t) => h('p.why', null, t)), again);
    const count: Record<string, number> = {};
    for (const r of run.reports) for (const [k, n] of Object.entries(r.bursts)) count[k] = (count[k] ?? 0) + n;
    const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    return panel.replaceChildren(h('p.line', null, S.won), h('p.why', null, S.wonNote(best ? PAIR_NAMES[best[0]]! : null, best?.[1] ?? 0)), again);
  }
  const usual = chosen && 'offer' in chosen ? S.put : run.picked !== null ? S.ready : S.hints[run.night - 1] ?? S.choose;
  panel.replaceChildren(
    h(`p.hint${said ? '.said' : ''}`, null, said || usual),
    h('div.cards', null, ...def().offer.map((k, i) => {
      const on = chosen && 'offer' in chosen && chosen.offer === i;
      return h(`div.card${on ? '.on' : ''}${run.picked === i ? '.used' : ''}`, { 'data-offer': i, 'data-kind': k, role: 'button', 'aria-label': S.offer(k) }, h('i', { svg: icon(k) }), h('s', { svg: shape(k) }), h('b', null, S.offer(k).split(' ')[0]!));
    })),
    button('main', S.start, () => void night(), { disabled: run.picked === null }),
  );
}

function draw(): void {
  const loss = mode === 'end' && run.status === 'lost' ? explainLoss(run) : null;
  app.dataset.mode = mode;
  drawHud();
  drawComing();
  drawHouse(loss);
  drawPanel(loss);
  kite.hidden = !(mode === 'end' && run.status === 'won');
}

/** Does a daytime action; a pair it makes shows itself. */
function act(action: Action, place: number): boolean {
  const next = step(run, action);
  if (!next) return false;
  const key = (l: Link, g: Grid): string => [g[l.a]!.id, g[l.b]!.id].sort().join();
  const had = new Set(links(run.grid).map((l) => `${key(l, run.grid)}`));
  // The earlier pick of a day has the same id as the later one: compare lucks too.
  if (action.type === 'pick') for (const k of [...had]) if (k.split(',').includes(String(run.night))) had.delete(k);
  run = next;
  chosen = null;
  const made = links(run.grid).filter((l) => !had.has(key(l, run.grid)));
  const pair = made.find(isPair);
  const charm = run.grid[place]!;
  sound.thud();
  buzz(12);
  view.stamp(place, charm.kind);
  if (pair) {
    const a = middle(pair.a);
    const b = middle(pair.b);
    for (const l of made.filter(isPair)) view.showPair(l.kinds, sweep(l), (a.x + b.x) / 2, (a.y + b.y) / 2);
    light(sweep(pair), pair.kinds, 1800);
    said = S.pair(pair.kinds);
    sound.merge();
  } else {
    light(reach(place, charm.kind), [charm.kind]);
    said = made.length ? S.double(charm.kind) : S.one(charm.kind);
  }
  store();
  draw();
  for (const l of made) ropes.querySelector(`[data-link='${l.a}-${l.b}']`)?.classList.add('new');
  return true;
}

function choose(next: Pick): void {
  chosen = next;
  said = '';
  lit = null;
  sound.tap();
  if (chosen && 'place' in chosen) light(reach(chosen.place, run.grid[chosen.place]!.kind), [run.grid[chosen.place]!.kind], 0);
  draw();
}

function tapPlace(place: number): void {
  if (chosen && 'offer' in chosen && act({ type: 'pick', offer: chosen.offer, to: place }, place)) return;
  if (chosen && 'place' in chosen) {
    if (chosen.place === place) return choose(null);
    if (act({ type: 'move', from: chosen.place, to: place }, place)) return;
  }
  if (run.grid[place]) choose({ place });
}

function nextDay(): void {
  mode = run.status === 'day' ? 'day' : 'end';
  if (run.status === 'won') {
    sound.light();
    sound.kite();
  } else if (run.status === 'lost') sound.full();
  said = '';
  draw();
}
function begin(seed: number): void {
  run = newRun(seed);
  lamps = run.lanterns;
  mode = 'day';
  chosen = null;
  said = '';
  store();
  draw();
}

async function night(): Promise<void> {
  const { wisps } = def();
  const next = step(run, { type: 'night' });
  if (!next || mode !== 'day') return;
  const report: NightReport = next.reports.at(-1)!;
  const nightNow = run.night;
  run = next;
  store();
  chosen = lit = null;
  clearTimeout(litTimer);
  mode = 'night';
  app.dataset.mode = mode;
  drawHouse();
  drawPanel();
  coming.classList.add('gone');
  measure();
  sound.dusk();

  // How full each pair is: the same count as in the rules, for the eye only.
  const full = new Map(links(report.grid).filter(isPair).map((l) => [l, CHARGE - 1]));
  const rope = (l: Link): HTMLElement => ropes.querySelector<HTMLElement>(`[data-link='${l.a}-${l.b}']`)!;
  const fill = (place: number, except?: Link): void => {
    for (const [l, n] of full) {
      if (l === except || (l.a !== place && l.b !== place)) continue;
      full.set(l, n + 1);
      rope(l).style.setProperty('--full', String(Math.min(1, (n + 1) / CHARGE)));
    }
  };
  for (const l of full.keys()) rope(l).style.setProperty('--full', String((CHARGE - 1) / CHARGE));
  const pulse = (el: Element | null, name: string): void => {
    if (!el) return;
    el.classList.remove(name);
    void (el as HTMLElement).offsetWidth;
    el.classList.add(name);
  };
  const paper = (place: number): Element | null => papers.children[place]!.querySelector('.paper');
  let hits = 0;
  const through = [0, 0, 0];
  await view.play(report, wisps, {
    hit(e) {
      sound.rate = view.speed;
      sound.hit(e.own, hits++);
      pulse(paper(e.from), 'act');
      if (e.own) fill(e.from);
    },
    burst(e) {
      const link = [...full.keys()].find((l) => l.a === e.a && l.b === e.b)!;
      sound.ignite(e.chain);
      if (e.chain > 1) buzz(18);
      full.set(link, 0);
      rope(link).style.setProperty('--full', '0');
      pulse(rope(link), 'fire');
      fill(e.a, link);
      fill(e.b, link);
      if (e.hits.length > 2) pulse(home, 'shake');
    },
    leak(e) {
      through[e.lane]!++;
      if (through[e.lane]! <= DOOR) return sound.thud();
      if (!e.broke) return;
      lamps = Math.max(0, lamps - 1);
      drawHud();
      nights.querySelector('b')!.textContent = S.day(nightNow);
      sound.smoulder();
      buzz([30, 40, 60]);
      pulse(home, 'shake');
      marks.append(h('div.breach', { style: `--x:${e.lane}` }));
    },
  });
  sound.rate = 1;
  lamps = run.lanterns;
  if (run.status === 'day') {
    mode = 'after';
    if (!report.broken.length) sound.light();
    draw();
    nights.querySelector('b')!.textContent = S.day(nightNow);
  } else nextDay();
}

/** The middle of a place on the canvas. */
function middle(place: number): { x: number; y: number } {
  const box = play.getBoundingClientRect();
  const cell = papers.children[place]!.getBoundingClientRect();
  return { x: cell.left + cell.width / 2 - box.left, y: cell.top + cell.height / 2 - box.top };
}
function measure(): void {
  if (!papers.children.length) return;
  const box = play.getBoundingClientRect();
  view.resize({ width: box.width, height: box.height, places: run.grid.map((_, i) => middle(i)), row: papers.children[0]!.getBoundingClientRect().height });
}

/* ---- Touch: a tap chooses and a second tap puts; or it is dragged in one go. ---- */
let drag: { id: number; x: number; y: number; from: Exclude<Pick, null>; ghost: HTMLElement | null; over: number } | null = null;
const placeAt = (x: number, y: number): number => {
  for (const el of papers.children) {
    const b = el.getBoundingClientRect();
    if (x >= b.left && x < b.right && y >= b.top && y < b.bottom) return Number((el as HTMLElement).dataset.place);
  }
  return -1;
};
app.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (mode === 'night') {
    view.speed = view.speed >= 5 ? 5 : view.speed * 2.200;
    return;
  }
  if (mode !== 'day' || drag) return;
  const el = (e.target as Element).closest<HTMLElement>('[data-offer], [data-place]');
  if (!el) return;
  const place = el.dataset.place === undefined ? -1 : Number(el.dataset.place);
  if (place >= 0 && !run.grid[place]) return tapPlace(place);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: place >= 0 ? { place } : { offer: Number(el.dataset.offer) }, ghost: null, over: -1 };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    choose(drag.from);
    const kind = held()!;
    drag.ghost = h('div.paper.ghost', { 'data-kind': kind }, h('i', { svg: icon(kind) }));
    app.append(drag.ghost);
  }
  const box = app.getBoundingClientRect();
  drag.ghost.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top - 34}px)`;
  // The paper is held a little above the finger, and so is the place it aims at.
  const over = placeAt(e.clientX, e.clientY - 24);
  if (over === drag.over) return;
  drag.over = over;
  lit = null;
  if (over >= 0) light(reach(over, held()!), [held()!], 0);
  drawHouse();
});
const drop = (e: PointerEvent): void => {
  if (!drag || e.pointerId !== drag.id) return;
  const { from, ghost, over } = drag;
  drag = null;
  if (ghost) {
    ghost.remove();
    if (e.type === 'pointercancel' || over < 0) return choose(null);
    if ('place' in from && from.place === over) return choose(null);
    if (!act('offer' in from ? { type: 'pick', offer: from.offer, to: over } : { type: 'move', from: from.place, to: over }, over)) choose(null);
    return;
  }
  if (e.type === 'pointercancel') return;
  if ('place' in from) return tapPlace(from.place);
  choose(chosen && 'offer' in chosen && chosen.offer === from.offer ? null : from);
};
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
window.addEventListener('contextmenu', (e) => e.preventDefault());

draw();
measure();
new ResizeObserver(measure).observe(play);

/** For the smoke test. */
Object.assign(window, { __guard: { get run() { return run; }, get mode() { return mode; } } });
