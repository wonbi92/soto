import type { GameState, Kind, Talisman } from '../core';
import { h } from './dom';
import { HAND, KIND_ICONS, MAGPIE, pictogram } from './icons';
import { S } from './strings';

/** A talisman as it is drawn everywhere: the fire it makes, its luck, and how many tags it takes off. */
export function talisman(kind: Kind, share: number, shapes: readonly Kind[] = [kind], extra = ''): HTMLElement {
  return h(`div.talisman${extra}`, { 'data-kind': kind }, h('span.pic', { svg: pictogram(shapes) }), h('span.foot', null, h('span.seal', { svg: KIND_ICONS[kind] }), h('b', null, share)));
}

/** Points at the next thing to do; only on the very first line. */
export const hand = (): HTMLElement => h('div.hint', null, h('span', { svg: HAND }));

/** Every talisman of the level, side by side and grouped by luck. Each keeps its place, also when it is on the gate or spent. */
export class Tray {
  readonly el = h('div.tray');

  constructor(private readonly tapped: (id: number) => void) {}

  /** `all` is what the level started with, `line` what lies on the gate. */
  show(state: GameState, all: readonly Talisman[], line: readonly number[], hint: number | null): void {
    const order = [...all].sort((a, b) => a.kind - b.kind || a.share - b.share || a.id - b.id);
    this.el.replaceChildren(
      ...order.map((t) => {
        const laid = line.includes(t.id);
        const here = !laid && state.tray.some((x) => x.id === t.id);
        const name = `${S.kinds[t.kind]} ${t.share}`;
        if (!here) return h(`div.place${laid ? '.laid' : ''}`, { 'data-kind': t.kind, 'data-id': t.id, 'aria-label': `${name} ${laid ? S.onGate : S.spent}` });
        const el = h('button.place', { type: 'button', 'data-id': t.id, 'aria-label': name }, talisman(t.kind, t.share), state.gift && t.id === all.length - 1 ? h('span.magpie', { svg: MAGPIE }) : null, hint === t.id ? hand() : null);
        // Pointer-down, so fast tapping is never eaten; a click without a pointer is a keyboard.
        el.addEventListener('pointerdown', (e) => e.button === 0 && this.tapped(t.id));
        el.addEventListener('click', (e) => e.detail === 0 && this.tapped(t.id));
        return el;
      }),
    );
  }

  at(id: number): DOMRect {
    return this.el.querySelector(`[data-id="${id}"]`)!.getBoundingClientRect();
  }
}
