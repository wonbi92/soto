import { type Active, type Run, type Thing, type Tool } from '../core';
import { HAND, JOB, JOBS, LANTERN, FRONT_HOUSE, MOON, picture, SIGNS, SOUND, CALENDAR, DOTS, POUCH } from './art';
import { Sound } from './audio';
import { h } from './dom';
import { dogFigure } from './dog';
import { type Plate } from './strings';

/** What both the table and the fight draw on: the elements of the page, its measures, and small effects. */
export const app = document.getElementById('app')!;
export const sound = new Sound();
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const el = {
  steps: h('div'),
  calendar: h('i.cal', { svg: CALENDAR }),
  muteSign: SOUND,
  page: h('div.page', { hidden: true }),
  sky: h('section.sky'),
  facts: h('div.facts'),
  crowd: h('div.crowd'),
  dog: h('div.keeper', null, h('i.sits', { svg: dogFigure() }), h('i.cries', { svg: dogFigure(true) })),
  hints: h('div.hints'),
  tip: h('p.tip'),
  sum: h('section.sum'),
  one: h('b'), oneBy: h('i.delta'),
  many: h('b'), manyBy: h('i.delta'),
  time: h('b'), timeBy: h('i.delta'),
  war: h('div.war'),
  kills: h('b'),
  night: h('div.nightbar', null, h('i.moon', { svg: MOON }), h('u'), h('i.sun', { svg: SIGNS.sun })),
  grid: h('div.grid'),
  shelf: h('section.shelf'),
  low: h('div.low'),
  card: h('div.card', { hidden: true }),
  panel: h('div.panel', { hidden: true }),
  fx: h('div.fx'),
  bag: h('div.bagview', { hidden: true }),
  chief: h('div.chiefview', { hidden: true }),
  slip: h('div.slipview', { hidden: true }),
  toast: h('div.toast', { hidden: true }),
  hand: h('i.hand', { svg: HAND, hidden: true }),
  pouch: POUCH,
};
el.sky.append(h('div.house', { svg: FRONT_HOUSE }), h('i.lantern', { svg: LANTERN }), el.crowd, el.dog, el.facts, el.hints, el.tip);
el.war.append(h('p', null, h('small', null, '쫓은 액'), el.kills), el.night);
const figure = (k: string, sign: string, word: string, n: HTMLElement, by: HTMLElement): HTMLElement => h(`div.${k}`, null, h('small', null, h('i', { svg: sign }), word), h('p', null, n, by));
el.sum.append(figure('one', DOTS.one, '한 놈에게', el.one, el.oneBy), figure('many', DOTS.many, '여럿에게', el.many, el.manyBy), figure('time', JOBS.time, '버는 시간', el.time, el.timeBy), el.war);

/** A place on the table: the picture to the left, its number plates beside it, and room on every edge for the marks between neighbours. */
export const EDGE = 9;
export const SIDE = 3;
export const size = { cw: 111, cell: 72, pic: 53 };
export function measure(): void {
  const pad = getComputedStyle(app);
  const [tall, wide] = [app.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom), app.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight)];
  // Everything but the table and the sky needs about 256 px; the sky gets 178.
  size.cell = Math.max(66, Math.min(104, Math.floor((tall - 434) / SIDE)));
  size.cw = Math.min(132, Math.floor((wide - 26) / SIDE));
  size.pic = Math.min(size.cell - 16, size.cw - 58);
  for (const [k, v] of [['cw', size.cw], ['ch', size.cell], ['pic', size.pic]] as const) app.style.setProperty(`--${k}`, `${v}px`);
}

/** How fast the fight is played. */
export const pace = { speed: 1 };
export const quick = (ms: number): number => ms / Math.sqrt(pace.speed);

export interface Spot { x: number; y: number }
export const local = (node: Element): Spot & { w: number; h: number } => {
  const a = app.getBoundingClientRect();
  const b = node.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height };
};
export const boxOf = (id: number): HTMLElement | null => app.querySelector(`.item[data-id='${id}']:not(.ghost)`);
/** The middle of a thing's picture. */
export const spot = (box: Element): Spot => {
  const p = local(box);
  return box.closest('.grid') ? { x: p.x - p.w / 2 + EDGE + size.pic / 2, y: p.y } : p;
};

export const plateBox = (p: Plate): HTMLElement => h(`b.plate.${p.job}`, null, p.word ? h('small', null, p.word) : null, h('em', null, p.text));
export const columnOf = (list: HTMLElement[]): HTMLElement => h(`span.plates${list.filter((n) => !n.matches('.crit, .evo')).length * 2 + list.filter((n) => n.matches('.crit, .evo')).length > 4 ? '.three' : ''}`, null, ...list);
export function drawThing(thing: Thing, now: Active, list: HTMLElement[]): HTMLElement {
  const box = h(`div.item${thing.tool ? '' : '.bare'}${now.evo ? '.evolved' : ''}`, { 'data-id': thing.id }, thing.tool ? h(`i.rim.${JOB[thing.tool]}`) : null, h('div.art', { svg: picture(now.thing, now) }));
  if (thing.tool) box.append(columnOf(list));
  else if (thing.elv > 1) box.append(h('span.plates', null, h('b.plate.two', null, h('em', null, thing.elv > 2 ? '거센' : '큰'))));
  return box;
}
export const toolOf = (run: Run, id: number): Tool | undefined => run.things.find((t) => t.id === id)?.tool;

export function burst(at: Spot, n: number, colour: string, reach = 34): void {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const s = h('i.mote', { style: `background:${colour}` });
    el.fx.append(s);
    const a = (i / n) * Math.PI * 2 + n;
    const far = reach + (i % 3) * reach * 0.4;
    s.animate([{ transform: `translate(${at.x}px,${at.y}px) scale(1)` }, { transform: `translate(${at.x + Math.cos(a) * far}px,${at.y + Math.sin(a) * far}px) scale(0)` }], { duration: 480, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
export function shake(big: number): void {
  if (!calm) app.animate([{ transform: 'none' }, { transform: `translate(${big}px,${-big}px)` }, { transform: `translate(${-big}px,${big * 0.6}px)` }, { transform: 'none' }], { duration: quick(200) });
}
let toastTimer = 0;
export function toast(text: string): void {
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.toast.hidden = true), 1700);
}
