import { reaches, type GameState, type Kind, type Unit } from '../core';
import { h } from './dom';
import { HAND, KIND_ICONS, SMOKE } from './icons';
import { talisman } from './stage';
import { S } from './strings';

/** So many behind the head are shown one by one; of the rest only how many. */
const SHOWN = 6;

/** The three lanes of talismans, in the open but for the far end. Only the head answers a tap. */
export class Lanes {
  readonly el = h('div.lanes');

  /** What lies in the lanes on screen. During a chain the engine is ahead: talismans go one by one, as fire calls them. */
  private view: Unit[][] = [];
  private state!: GameState;

  /** Whether this lane, or any, is still going to change by itself. */
  pending(lane?: number): boolean {
    return this.view.some((l, i) => (lane === undefined || lane === i) && l.length !== this.state.lanes[i]!.length);
  }
  /** Fire calls the head of a lane away. Returns where it lay. */
  take(lane: number): DOMRect {
    const from = this.at(lane);
    this.view[lane]!.shift();
    this.draw(lane, null);
    return from;
  }
  at(lane: number): DOMRect {
    const el = this.el.children[lane]!;
    return (el.querySelector('.talisman') ?? el.firstElementChild!).getBoundingClientRect();
  }

  /** Lets a talisman go that nobody needs any more. `still`: it lies in its lane until now. */
  release(lane: number, paper: HTMLElement, still: boolean): void {
    const from = still ? this.take(lane) : this.at(lane);
    // Beside the lanes, not in them: the next tap redraws those.
    const layer = this.el.parentElement!;
    const home = layer.getBoundingClientRect();
    paper.classList.add('spare');
    paper.style.left = `${from.left - home.left + from.width / 2 - 31}px`;
    paper.style.top = `${from.top - home.top + 8}px`;
    layer.append(paper);
    const side = lane - 1 || (Math.random() < 0.5 ? -0.6 : 0.6);
    paper.animate(
      [
        { transform: 'scale(1.08)', opacity: 1 },
        { transform: `translate(${side * 14}px,-34px) rotate(${side * 9}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${side * -8}px,-74px) rotate(${side * -12}deg)`, opacity: 0.85, offset: 0.7 },
        { transform: `translate(${side * 22}px,-120px) rotate(${side * 14}deg) scale(.8)`, opacity: 0 },
      ],
      { duration: 780, easing: 'ease-out', fill: 'forwards' },
    ).onfinish = () => paper.remove();
  }

  constructor(private readonly tapped: (lane: number, from: DOMRect) => void) {}

  /** A state as it is, everything at rest. */
  show(state: GameState, hint: number | null): void {
    this.state = state;
    this.view = state.lanes.map((l) => [...l]);
    this.draw(null, hint);
  }
  /** One was tapped. With `chain` only that one goes now; the rest of what the tap did to the lanes follows in its time. */
  tap(state: GameState, lane: number, chain: boolean): void {
    if (!chain) this.show(state, null);
    this.state = state;
    if (chain) this.view[lane]!.shift();
    this.draw(lane, null);
  }

  private draw(moved: number | null, hint: number | null): void {
    const { state } = this;
    // As tall as the level's longest lane needs from the first tap to the last, so nothing moves while playing.
    this.el.style.setProperty('--q', String(Math.min(SHOWN + 1, Math.max(...state.def.lanes.map((l) => l.split(' ').length)) - 1 + (state.gift ? 1 : 0))));
    this.el.replaceChildren(
      ...this.view.map((lane, i) => {
        const [head, ...all] = lane;
        const rest = all.slice(0, all.length > SHOWN + 1 ? SHOWN : SHOWN + 1);
        const more = all.length - rest.length;
        const gone = (kind: Kind) => !state.tags.includes(kind);
        if (!head) return h('div.lane', null, h('div.head.none'));
        const wait = !this.pending() && !gone(head.kind) && !reaches(state, head.kind);
        const paper = talisman(head.kind, head.share);
        const button = h('button.head', { type: 'button', 'data-lane': i, 'aria-label': `${S.kinds[head.kind]} ${head.share}` }, paper, wait ? h('span.wisp', { svg: SMOKE }) : null);
        const go = (): void => this.tapped(i, paper.getBoundingClientRect());
        // Pointer-down, so fast tapping is never eaten; a click without a pointer is a keyboard.
        button.addEventListener('pointerdown', (e) => e.button === 0 && go());
        button.addEventListener('click', (e) => e.detail === 0 && go());
        return h(
          `div.lane${moved === i ? '.moved' : ''}`,
          null,
          button,
          h('div.queue', null, ...rest.map((u) => h(`span.next${!this.pending() && gone(u.kind) ? '.spent' : ''}`, { 'data-kind': u.kind }, h('i', { svg: KIND_ICONS[u.kind] }), h('b', null, u.share))), more ? h('span.more', { 'data-more': more }, `+${more}`) : null),
          hint === i ? h('div.hint', null, h('span', { svg: HAND }), h('em', null, S.tapHere)) : null,
        );
      }),
    );
  }
}
