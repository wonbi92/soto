import { HEALTH, KINDS, hasBridge, scorePlay, stepsTaken, type Breakdown, type GameState, type Kind } from '../core';
import { miniOrb } from './charms';
import { h } from './dom';
import { calm } from './fx';
import { KIND_ICONS } from './icons';
import { S } from './strings';

const bead = (kind: Kind): HTMLElement => h('i.bead', { 'data-kind': kind, svg: KIND_ICONS[kind] });

interface Hooks {
  tap: (kind: Kind) => void;
  start: () => void;
}

/**
 * The orbs of a move, as beads on strings. In `hand` there is one string for each luck, always in the same place;
 * in `watch` one for each step, in the order they go out.
 */
export class Strings {
  readonly el = h('div.orbs');
  /** The luck of the move before, which some charms look at. */
  readonly prev = h('div.prev');
  private readonly head = h('div.orbs-head');
  private readonly next = h('div.queue');
  private readonly row = h('div.strings');
  private readonly go = h('button.btn.main.go', { type: 'button', onclick: () => this.hooks.start() }, S.watch.start);
  private columns: HTMLElement[] = [];
  private totals: number[] = [];

  constructor(private readonly hooks: Hooks) {
    this.el.append(this.head, this.row, this.go);
  }

  /** Draws the orbs as they are, with nothing in motion. `chosen` is the luck the player is looking at. */
  show(state: GameState, chosen: Kind | null = null): void {
    this.el.dataset.mode = state.mode;
    this.el.classList.remove('scoring');
    this.prev.replaceChildren(h('small', null, S.prev), state.prevKind === null ? h('i.mini', { 'data-kind': 'none' }) : miniOrb(state.prevKind));
    if (state.mode === 'hand') this.showHand(state, chosen);
    else this.showPlan(state);
    this.row.replaceChildren(...this.columns);
    this.row.style.setProperty('--n', String(this.columns.length));
  }

  private showHand(state: GameState, chosen: Kind | null): void {
    this.go.hidden = true;
    this.next.replaceChildren(h('small', null, S.nextOrbs), ...state.queue.map((k) => miniOrb(k)));
    this.head.replaceChildren(this.prev, this.next);
    const bridged = chosen !== null && chosen !== HEALTH && hasBridge(state.box);
    this.columns = KINDS.map((_, i) => {
      const kind = i as Kind;
      const own = state.hand.filter((k) => k === kind);
      const b = scorePlay(state, kind);
      const goes = chosen === kind || (bridged && kind === HEALTH && own.length > 0);
      const foot = b
        ? h('b.foot', { style: `--len:${Math.max(5, S.number(b.total).length)}` }, h('span', null, S.number(b.total)), h('small', null, chosen === kind ? S.play : b.total >= state.left ? S.banishes : ''))
        : h('b.foot', null, '');
      return h(
        `button.string${goes ? '.goes' : ''}${chosen === kind ? '.chosen' : ''}${b && b.total >= state.left ? '.kills' : ''}`,
        { type: 'button', 'data-kind': kind, disabled: !b, onclick: () => this.hooks.tap(kind), 'aria-label': b ? S.cluster(S.kinds[kind]!, b.count, b.total) : S.kinds[kind] },
        h('span.what', null, b ? S.linking(own.length, S.kinds[kind]!) : S.kinds[kind]!),
        h('div.beads', null, ...own.map(bead)),
        foot,
      );
    });
  }

  private showPlan(state: GameState): void {
    const at = stepsTaken(state);
    if (!at) this.totals = [];
    this.go.hidden = at > 0 || state.status !== 'play';
    this.head.replaceChildren(this.prev, h('span.title', null, at ? S.watch.running(at + 1) : S.watch.order));
    this.columns = state.plan.map((g, i) =>
      h(
        `div.string${i < at ? '.gone' : i === at ? '.now' : ''}`,
        { 'data-kind': g.kind },
        h('span.what', null, S.linking(g.count, S.kinds[g.kind]!)),
        h('div.beads', null, ...Array.from({ length: g.count }, (_, k) => bead(k < g.count - g.health ? g.kind : HEALTH))),
        h('b.foot', { style: `--len:${Math.max(5, S.number(this.totals[i] ?? 0).length)}` }, i < at && this.totals[i] !== undefined ? S.number(this.totals[i]!) : h('small', null, S.watch.nth(i + 1))),
      ),
    );
  }

  /** The beads that go out in this move, marked for as long as the charms look at them. */
  begin(state: GameState, b: Breakdown): HTMLElement[] {
    this.el.classList.add('scoring');
    this.go.hidden = true;
    const goes = state.mode === 'watch' ? [stepsTaken(state)] : b.kind !== HEALTH && b.health ? [b.kind, HEALTH] : [b.kind];
    if (state.mode === 'watch') this.totals[goes[0]!] = b.total;
    this.columns.forEach((c, i) => c.classList.toggle('goes', goes.includes(i as Kind)));
    return goes.flatMap((i) => [...this.columns[i]!.querySelectorAll<HTMLElement>('.bead')]);
  }

  /** New orbs slide from the row of coming ones onto their strings. */
  refill(state: GameState, orbs: readonly Kind[]): void {
    const from = [...this.next.querySelectorAll('.mini')].map((el) => el.getBoundingClientRect());
    this.show(state);
    if (calm) return;
    const added: Record<number, number> = {};
    [...orbs].reverse().forEach((kind, back) => {
      const beads = [...this.columns[kind]!.querySelectorAll('.bead')];
      const el = beads[beads.length - 1 - (added[kind] ?? 0)];
      added[kind] = (added[kind] ?? 0) + 1;
      if (!el) return;
      const i = orbs.length - 1 - back;
      const start = from[Math.min(i, from.length - 1)]!;
      const to = el.getBoundingClientRect();
      el.animate(
        [{ transform: `translate(${start.left - to.left}px, ${start.top - to.top}px) scale(.7)` }, { transform: 'none' }],
        { duration: 260, delay: i * 45, easing: 'cubic-bezier(.3,.7,.3,1.1)', fill: 'backwards' },
      );
    });
  }
}

export const beat = (el: HTMLElement, scale: number, ms: number): void => {
  el.animate([{ transform: 'none' }, { transform: `scale(${scale})`, offset: 0.35 }, { transform: 'none' }], { duration: ms });
};

/** Bursts one bead. It stays hidden until the next `show`. */
export const pop = (el: HTMLElement): void => {
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: 0.35 }, { transform: 'scale(0)' }], { duration: calm ? 1 : 130, fill: 'forwards' });
};
