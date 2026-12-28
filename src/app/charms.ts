import { CHARM_BY_ID } from '../content';
import { CELLS, SIDE, amountOf, reach, type Box, type Breakdown, type CharmDef, type CharmState } from '../core';
import { h } from './dom';
import { FOOT, GATE, KIND_ICONS, spiritSvg } from './icons';
import { S } from './strings';

/** A small orb, looking just like the ones on the strings; without a luck it stands for any orb. */
export const miniOrb = (kind: number | null, cls = ''): HTMLElement =>
  h(`i.mini${cls}`, { 'data-kind': kind ?? 'any', svg: kind === null ? undefined : KIND_ICONS[kind] });

/** The box in small, seen from the middle cell: the dark one is the charm itself, the marked ones are those it looks at. */
const cellMark = ({ trigger }: CharmDef): HTMLElement => {
  const at = trigger.on === 'line' ? SIDE : 4;
  const seen = reach(trigger, at);
  return h('i.cellmark', { 'data-on': trigger.on }, ...Array.from({ length: CELLS }, (_, i) => h(`u${i === at ? '.self' : seen.includes(i) ? '.seen' : ''}`)));
};

/** The trigger as a picture of the thing on the screen that sets the charm off, with two or three words. */
function pictogram(def: CharmDef): HTMLElement {
  const { trigger } = def;
  const t = S.trigger;
  const draw = (caption: string, ...parts: HTMLElement[]): HTMLElement => h('div.trig', { 'data-on': trigger.on }, h('div.pic', null, ...parts), h('small', null, caption));
  switch (trigger.on) {
    case 'orbs': return draw(t.each, miniOrb(trigger.kind));
    case 'luck': return draw(t.goes, miniOrb(trigger.kind, '.back'), miniOrb(trigger.kind));
    case 'every': return draw(t.each, miniOrb(null));
    case 'count': return draw(t.atLeast, h('i.length', null, `${trigger.min}개`));
    case 'same': return draw(t.same, miniOrb(null), h('b', null, '='), miniOrb(null));
    case 'coins': return draw(t.each, h('i.coin'));
    case 'rich': return draw(t.have, h('i.coin'), h('b', null, `${trigger.min}+`));
    case 'last': return draw(t.last, h('i.foot.red', { svg: FOOT }), h('i.gatemark', { svg: GATE }));
    case 'steps': return draw(t.step, h('i.ghost', { svg: spiritSvg(false) }), h('i.foot', { svg: FOOT }));
    case 'bridge': return draw(t.bridge, miniOrb(3), h('b', null, '+'), miniOrb(null));
    default: return draw(t[trigger.on], cellMark(def));
  }
}

/** The number a charm changes: which box, then + or × and how much. */
function amountTag(def: CharmDef, amount: number): HTMLElement {
  return h('div.amt', { 'data-op': def.op }, S.box[def.op] ? h('small', null, def.grow ? S.growing(S.box[def.op]) : S.box[def.op]) : null, h('b', null, S.amount(def.op, amount)));
}

/** The whole rule on one slip: what sets it off, what it does. */
export function slipFace(charm: CharmState): HTMLElement {
  const def = CHARM_BY_ID[charm.id]!;
  return h('div.face', null, pictogram(def), amountTag(def, amountOf(charm)), h('span.slipname', null, def.name));
}

interface Hooks {
  canDrag: () => boolean;
  tap: (slot: number) => void;
  swap: (from: number, to: number) => void;
  /** The charm from cell `from` is being held over another cell. */
  over: (from: number) => void;
}

/** The charm box: nine cells. Slips are absolutely placed so they can slide past each other. */
export class CharmBox {
  readonly el = h('div.charms');
  private readonly cells: HTMLElement[];
  /** Rings above the slips that show which cells a position charm looks at. */
  private readonly rings: HTMLElement[];
  private slips = new Map<string, HTMLElement>();
  private box: Box = [];

  constructor(private readonly hooks: Hooks) {
    const place = (i: number): string => `--x:${i % SIDE};--y:${Math.floor(i / SIDE)}`;
    this.cells = Array.from({ length: CELLS }, (_, i) => h('button.slot', { type: 'button', style: place(i), 'aria-label': S.emptyCell(i + 1), onclick: () => hooks.tap(i) }, h('small', null, String(i + 1))));
    this.rings = Array.from({ length: CELLS }, (_, i) => h('i.ring', { style: place(i) }));
    this.el.append(...this.cells, ...this.rings);
  }

  private put(el: HTMLElement, slot: number): void {
    el.style.setProperty('--x', String(slot % SIDE));
    el.style.setProperty('--y', String(Math.floor(slot / SIDE)));
  }

  show(box: Box): void {
    this.box = box;
    for (const [id, el] of this.slips) {
      if (box.some((c) => c?.id === id)) continue;
      el.remove();
      this.slips.delete(id);
    }
    box.forEach((c, slot) => {
      if (!c) return;
      const def = CHARM_BY_ID[c.id]!;
      let el = this.slips.get(c.id);
      if (!el) {
        el = h('button.slip', { type: 'button', 'data-id': c.id, 'data-on': def.trigger.on }, slipFace(c));
        el.querySelector('.amt')!.append(h('div.tag'));
        this.slips.set(c.id, el);
        this.grab(el, c.id);
        this.rings[0]!.before(el);
      }
      this.put(el, slot);
      const amount = amountOf(c);
      el.setAttribute('aria-label', S.slip(def.name, def.text(amount)));
      const number = el.querySelector('.amt b')!;
      const text = S.amount(def.op, amount);
      if (number.textContent === text) return;
      number.textContent = text;
      number.animate([{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    });
  }

  /** The slip in a cell, or the bare cell. */
  at(slot: number): HTMLElement {
    const c = this.box[slot];
    return c ? this.slips.get(c.id)! : this.cells[slot]!;
  }

  mark(cls: string, slots: readonly number[]): void {
    this.cells.forEach((cell, i) => {
      cell.classList.toggle(cls, slots.includes(i));
      if (this.box[i]) this.at(i).classList.toggle(cls, slots.includes(i));
    });
  }

  /** Lights the cells that the charm `id` looks at from `slot`. */
  light(id: string | null, slot: number): void {
    const trigger = id ? CHARM_BY_ID[id]!.trigger : null;
    const seen = trigger ? reach(trigger, slot) : [];
    // While it is held elsewhere, the charm it changes places with sits in its old cell.
    const from = this.box.findIndex((c) => c?.id === id);
    const holds = (i: number): boolean => Boolean(i === from ? this.box[slot] && from !== slot : this.box[i]);
    this.rings.forEach((ring, i) => {
      ring.classList.toggle('on', seen.includes(i));
      ring.classList.toggle('counts', seen.includes(i) && (trigger!.on === 'gaps' ? !holds(i) : holds(i)));
    });
  }

  /** Shows on each slip what it will do for the chosen orbs, or why it will do nothing. */
  preview(b: Breakdown | null): void {
    this.el.classList.toggle('previewing', b !== null);
    this.box.forEach((c, slot) => {
      if (!c) return;
      const mine = b?.fires.filter((f) => f.slot === slot) ?? [];
      const el = this.at(slot);
      const tag = el.querySelector<HTMLElement>('.tag')!;
      const miss = b?.misses[slot];
      el.classList.toggle('lit', mine.length > 0);
      tag.dataset.op = mine[0]?.op ?? 'none';
      tag.textContent = '';
      const first = mine[0];
      if (first) tag.append(h('small', null, mine.length > 1 ? S.repeat(mine.length) : S.box[first.op]), h('b', null, S.amount(first.op, first.value)));
      else if (miss) tag.textContent = S.miss(miss);
    });
  }

  private grab(el: HTMLElement, id: string): void {
    let start: { x: number; y: number; id: number } | null = null;
    let dragging = false;
    let target = 0;
    const slotOf = (): number => this.box.findIndex((c) => c?.id === id);
    const settle = (): void => this.box.forEach((c, i) => c && this.put(this.slips.get(c.id)!, i));
    const end = (commit: boolean): void => {
      if (!start) return;
      start = null;
      el.style.removeProperty('--dx');
      el.style.removeProperty('--dy');
      el.classList.remove('held');
      const from = slotOf();
      settle();
      if (dragging) this.light(null, 0);
      if (!commit) return;
      if (!dragging) this.hooks.tap(from);
      else if (target !== from) this.hooks.swap(from, target);
    };
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || start) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = false;
      target = slotOf();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // A synthetic pointer cannot be captured.
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!dragging && (Math.hypot(dx, dy) < 8 || !this.hooks.canDrag())) return;
      const from = slotOf();
      const clamp = (v: number): number => Math.max(0, Math.min(SIDE - 1, Math.round(v)));
      const over = clamp((from % SIDE) + dx / (this.el.clientWidth / SIDE)) + SIDE * clamp(Math.floor(from / SIDE) + dy / (this.el.clientHeight / SIDE));
      el.style.setProperty('--dx', `${dx}px`);
      el.style.setProperty('--dy', `${dy}px`);
      if (dragging && over === target) return;
      dragging = true;
      target = over;
      el.classList.add('held');
      settle();
      const other = this.box[over];
      if (other && over !== from) this.put(this.slips.get(other.id)!, from);
      this.hooks.over(from);
      this.light(id, over);
    });
    el.addEventListener('pointerup', () => end(true));
    el.addEventListener('pointercancel', () => end(false));
    // Keyboard users tap with Enter; pointer taps are handled above.
    el.addEventListener('click', (e) => e.detail === 0 && this.hooks.tap(slotOf()));
  }
}
