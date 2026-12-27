import { CHARM_BY_ID } from '../content';
import { MAX_CHARMS, levelsOf, tied, type Breakdown, type CharmState, type Fire } from '../core';
import { h } from './dom';
import { S } from './strings';

export const fireLabel = (f: Fire): string => (f.op === 'again' ? S.again(f.value) : S.op[f.op](f.value));

/** A charm's sentence at a level, with the numbers that grow set in bold. */
export function sentence(id: string, level: number): HTMLElement {
  const parts = CHARM_BY_ID[id]!.text(level).split(/[[\]]/);
  return h('span.text', null, ...parts.map((part, i) => (i % 2 ? h('b', null, part) : part)));
}
export const plainText = (id: string, level: number): string => CHARM_BY_ID[id]!.text(level).replace(/[[\]]/g, '');

/** A paper slip as shown in the row, on cards and on end screens. */
export function slipFace(id: string, value?: number, level = 1): HTMLElement {
  const def = CHARM_BY_ID[id]!;
  return h(
    'div.face',
    { 'data-kind': def.kind },
    h('strong', null, def.seal),
    h('span', null, def.name),
    h('u', level > 1 ? null : { hidden: true }, S.level(level)),
    def.shows && value !== undefined && h('em', null, S.op[def.shows](value)),
  );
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
  private readonly cords: HTMLElement[] = [];
  private charms: readonly CharmState[] = [];

  constructor(private readonly hooks: Hooks) {
    for (let i = 0; i < MAX_CHARMS; i++) this.el.append(h('div.slot', { style: `--i:${i}` }, S.emptySlot));
    for (let i = 0; i < MAX_CHARMS - 1; i++) {
      const cord = h('div.cord', { style: `--i:${i}`, hidden: true }, S.linkMark);
      this.cords.push(cord);
      this.el.append(cord);
    }
  }

  show(charms: readonly CharmState[]): void {
    this.charms = charms;
    for (const [id, el] of this.slips) {
      if (charms.some((c) => c.id === id)) continue;
      el.remove();
      this.slips.delete(id);
    }
    const levels = levelsOf(charms);
    charms.forEach((c, slot) => {
      let el = this.slips.get(c.id);
      if (!el) {
        el = h('button.slip', { type: 'button', 'data-id': c.id }, slipFace(c.id, c.value), h('div.tag'));
        this.slips.set(c.id, el);
        this.grab(el, c.id);
        this.el.append(el);
      }
      el.style.setProperty('--i', String(slot));
      const level = levels[slot]!;
      const badge = el.querySelector('u')!;
      badge.hidden = level < 2;
      badge.textContent = S.level(level);
      badge.classList.toggle('lifted', level > c.level);
      el.setAttribute('aria-label', S.slip(CHARM_BY_ID[c.id]!.name, plainText(c.id, level)));
      this.setValue(slot, c.value);
    });
    this.cords.forEach((cord, i) => {
      cord.hidden = !tied(charms, i);
      if (!cord.hidden) cord.dataset.kind = String(CHARM_BY_ID[charms[i]!.id]!.kind);
    });
  }

  cord(slot: number): HTMLElement {
    return this.cords[slot]!;
  }

  setValue(slot: number, value: number): void {
    const { id } = this.charms[slot]!;
    const shows = CHARM_BY_ID[id]!.shows;
    const em = this.at(slot).querySelector('em');
    if (!em || !shows) return;
    const text = S.op[shows](value);
    if (em.textContent === text) return;
    em.textContent = text;
    em.animate([{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }

  at(slot: number): HTMLElement {
    return this.slips.get(this.charms[slot]!.id)!;
  }

  mark(cls: string, slots: readonly number[]): void {
    this.charms.forEach((_, slot) => this.at(slot).classList.toggle(cls, slots.includes(slot)));
  }

  /** Shows on each slip what it will do for the path being drawn. */
  preview(b: Breakdown | null): void {
    this.el.classList.toggle('previewing', b !== null);
    this.charms.forEach((_, slot) => {
      const mine = b?.fires.filter((f) => f.slot === slot) ?? [];
      const el = this.at(slot);
      el.classList.toggle('lit', mine.length > 0);
      const labels = mine.map(fireLabel);
      el.querySelector('.tag')!.textContent = labels.length > 2 ? `${labels[0]} ⋯${labels.length}` : labels.join(' ');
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
      this.el.classList.remove('sorting');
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
      this.el.classList.add('sorting');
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
