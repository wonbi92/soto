import { CHARM_BY_ID } from '../content';
import { MAX_CHARMS, amountOf, type Breakdown, type CharmDef, type CharmState } from '../core';
import { h } from './dom';
import { FOOT, GATE, KIND_ICONS, spiritSvg } from './icons';
import { S } from './strings';

/** A small orb, looking just like the ones on the board; without a luck it stands for any orb. */
export const miniOrb = (kind: number | null, cls = ''): HTMLElement =>
  h(`i.mini${cls}`, { 'data-kind': kind ?? 'any', svg: kind === null ? undefined : KIND_ICONS[kind] });
const slipMark = (cls = ''): HTMLElement => h(`i.slipmark${cls}`);

/** The trigger as a picture of the thing on the screen that sets the charm off, with two or three words. */
function pictogram({ trigger }: CharmDef): HTMLElement {
  const t = S.trigger;
  const draw = (caption: string, ...parts: HTMLElement[]): HTMLElement => h('div.trig', { 'data-on': trigger.on }, h('div.pic', null, ...parts), h('small', null, caption));
  switch (trigger.on) {
    case 'orbs': return draw(t.each, miniOrb(trigger.kind));
    case 'luck': return draw(t.link, miniOrb(trigger.kind, '.back'), miniOrb(trigger.kind, '.back'), miniOrb(trigger.kind));
    case 'every': return draw(t.each, miniOrb(null));
    case 'length': return draw(t.atLeast, h('i.length', null, `${trigger.min}개`));
    case 'same': return draw(t.same, miniOrb(null), h('b', null, '='), miniOrb(null));
    case 'coins': return draw(t.each, h('i.coin'));
    case 'rich': return draw(t.have, h('i.coin'), h('b', null, `${trigger.min}+`));
    case 'last': return draw(t.last, h('i.foot.red', { svg: FOOT }), h('i.gatemark', { svg: GATE }));
    case 'steps': return draw(t.step, h('i.ghost', { svg: spiritSvg(false) }), h('i.foot', { svg: FOOT }));
    case 'left': return draw(t.slip, slipMark(), h('b', null, '◀'), slipMark('.self'));
    case 'right': return draw(t.right, slipMark('.self'), h('b', null, '▶'), slipMark());
    case 'first': return draw(t.first, slipMark(), h('b', null, '◀⋯'), slipMark('.self'));
    case 'bridge': return draw(t.bridge, miniOrb(3, '.wild'));
  }
}

/** The number a charm changes: which box, then + or × and how much. */
export function amountTag(def: CharmDef, amount: number): HTMLElement {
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
  order: (from: number, to: number) => void;
}

/** The five charm slots. Slips are absolutely placed so they can slide past each other. */
export class CharmRow {
  readonly el = h('div.charms');
  private slips = new Map<string, HTMLElement>();
  private charms: readonly CharmState[] = [];

  constructor(private readonly hooks: Hooks) {
    for (let i = 0; i < MAX_CHARMS; i++) this.el.append(h('div.slot', { style: `--i:${i}` }, S.emptySlot));
  }

  show(charms: readonly CharmState[]): void {
    this.charms = charms;
    for (const [id, el] of this.slips) {
      if (charms.some((c) => c.id === id)) continue;
      el.remove();
      this.slips.delete(id);
    }
    charms.forEach((c, slot) => {
      const def = CHARM_BY_ID[c.id]!;
      let el = this.slips.get(c.id);
      if (!el) {
        el = h('button.slip', { type: 'button', 'data-id': c.id }, slipFace(c));
        el.querySelector('.amt')!.append(h('div.tag'));
        this.slips.set(c.id, el);
        this.grab(el, c.id);
        this.el.append(el);
      }
      el.style.setProperty('--i', String(slot));
      const amount = amountOf(c);
      el.setAttribute('aria-label', S.slip(def.name, def.text(amount)));
      const number = el.querySelector('.amt b')!;
      const text = S.amount(def.op, amount);
      if (number.textContent === text) return;
      number.textContent = text;
      number.animate([{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    });
  }

  at(slot: number): HTMLElement {
    return this.slips.get(this.charms[slot]!.id)!;
  }

  mark(cls: string, slots: readonly number[]): void {
    this.charms.forEach((_, slot) => this.at(slot).classList.toggle(cls, slots.includes(slot)));
  }

  /** Shows on each slip what it will do for the path being drawn, or why it will do nothing. */
  preview(b: Breakdown | null): void {
    this.el.classList.toggle('previewing', b !== null);
    this.charms.forEach((_, slot) => {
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
    let start: { x: number; id: number } | null = null;
    let dragging = false;
    let target = 0;
    const slotOf = (): number => this.charms.findIndex((c) => c.id === id);
    const end = (commit: boolean): void => {
      if (!start) return;
      start = null;
      el.style.removeProperty('--dx');
      el.classList.remove('held');
      const from = slotOf();
      this.charms.forEach((c, i) => this.slips.get(c.id)!.style.setProperty('--i', String(i)));
      if (!commit) return;
      if (!dragging) this.hooks.tap(from);
      else if (target !== from) this.hooks.order(from, target);
    };
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || start) return;
      start = { x: e.clientX, id: e.pointerId };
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
      if (!dragging && (Math.abs(dx) < 8 || !this.hooks.canDrag())) return;
      dragging = true;
      el.classList.add('held');
      el.style.setProperty('--dx', `${dx}px`);
      const from = slotOf();
      target = Math.max(0, Math.min(this.charms.length - 1, Math.round(from + dx / (this.el.clientWidth / MAX_CHARMS))));
      const order = this.charms.map((c) => c.id);
      order.splice(target, 0, ...order.splice(from, 1));
      order.forEach((other, i) => other !== id && this.slips.get(other)!.style.setProperty('--i', String(i)));
    });
    el.addEventListener('pointerup', () => end(true));
    el.addEventListener('pointercancel', () => end(false));
    // Keyboard users tap with Enter; pointer taps are handled above.
    el.addEventListener('click', (e) => e.detail === 0 && this.hooks.tap(slotOf()));
  }
}
