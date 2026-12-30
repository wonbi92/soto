import { pairName } from '../content';
import type { Kind } from '../core';
import { h } from './dom';
import { FLAME, KIND_ICONS, pictogram } from './icons';
import { S } from './strings';

/** One talisman that caught fire: whose fire it burns with, and who lit it. */
export interface Fire { who: number; by: number | null; kind: Kind; shapes: Kind[]; lighter: Kind | null }

export const luck = (kind: Kind): HTMLElement => h('i.luck', { 'data-kind': kind, svg: KIND_ICONS[kind] });

/** The band between the house and the gate: what is short, then what is joining, then what it did. */
export class Strip {
  readonly el = h('div.strip', { 'aria-live': 'polite' });
  private short: readonly number[] = [];
  private quiet = 0;
  /** How long the chain on screen is so far; stays up until the recap. */
  private links = 0;
  /** Whether anything has to burn on this level at all. */
  asks = false;

  /** How many tags of each colour have no talisman coming for them. Shown whenever nothing else is. */
  need(short: readonly number[], now = false): void {
    this.short = short;
    if (now) this.rest();
  }
  private rest(): void {
    this.links = 0;
    clearTimeout(this.quiet);
    const some = this.short.some((n) => n > 0);
    this.show('need', some ? [h('span', null, S.short), ...this.short.flatMap((n, k) => (n ? [h('span.lack', null, luck(k as Kind), h('b', null, n))] : []))] : this.asks ? [h('span', null, S.enough)] : []);
  }
  private show(name: string, children: Node[]): HTMLElement {
    const line = h(`div.line.${name}`, null, ...children);
    const count = this.links > 1 ? h('b.links', { 'data-n': this.links }, S.chain(this.links)) : null;
    this.el.classList.toggle('counting', count !== null);
    this.el.replaceChildren(...(count ? [count, line] : [line]));
    const wide = line.scrollWidth;
    const room = this.el.clientWidth - 12 - (count ? count.offsetWidth + 8 : 0);
    if (wide > room && room > 0) line.style.transform = `scale(${(room / wide).toFixed(3)})`;
    return line;
  }

  /** The moment a talisman catches fire, everything at once: who with whom, the shape it makes, its name. */
  wake(fire: Fire, chain: number, fresh: boolean): void {
    clearTimeout(this.quiet);
    this.links = chain;
    if (fire.shapes.length < 2) {
      this.show('wake', [luck(fire.kind), h('span.pic', { svg: pictogram(fire.shapes) })]);
      this.beat();
      return;
    }
    const pic = (kinds: Kind[]) => h('span.pic', { svg: pictogram(kinds) });
    const line = this.show('wake.pair', [pic([fire.lighter!]), h('em', null, '+'), pic([fire.kind]), h('em', null, '='), pic(fire.shapes), h('b', null, pairName(fire.shapes)), ...(fresh ? [h('small.fresh', null, S.fresh)] : [])]);
    this.beat();
    line.firstElementChild!.parentElement!.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 90 });
  }

  private beat(): void {
    this.el.querySelector('.links')?.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }

  /** The chain in order, how many tags burned, and below it the names of the pairs in it. */
  recap(fires: readonly Fire[], burnt: number): void {
    this.links = 0;
    const row: Node[] = fires.length > 1 ? [h('strong', null, S.chain(fires.length))] : [];
    fires.forEach((f, i) => {
      if (i) row.push(h('em', null, '›'));
      row.push(luck(f.kind));
    });
    row.push(h('span.count', null, h('i', { svg: FLAME }), S.count(burnt)));
    const names = [...new Set(fires.filter((f) => f.shapes.length > 1).map((f) => pairName(f.shapes)))];
    this.show('recap', [h('div', null, ...row), ...(names.length ? [h('div.names', null, names.join(' · '))] : [])]);
    clearTimeout(this.quiet);
    this.quiet = window.setTimeout(() => this.rest(), fires.length > 3 ? 4200 : 2600);
  }
  /** The next tap puts the recap away. */
  clear(): void {
    if (this.el.querySelector('.recap')) this.rest();
  }
}
