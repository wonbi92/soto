import { reaches, type GameState, type Kind } from '../core';
import { h } from './dom';
import { HAND, KIND_ICONS, SMOKE } from './icons';
import { talisman } from './stage';
import { S } from './strings';

/** The three lanes of talismans, all of them in the open. Only the head answers a tap. */
export class Lanes {
  readonly el = h('div.lanes');

  /** Lets a talisman go that nobody needs any more. */
  release(lane: number, paper: HTMLElement): void {
    const from = this.el.children[lane]?.firstElementChild?.getBoundingClientRect();
    if (!from) return;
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

  show(state: GameState, moved: number | null, hint: number | null): void {
    // As tall as the level's longest lane from the first tap to the last, so nothing moves while playing.
    this.el.style.setProperty('--q', String(Math.max(...state.def.lanes.map((l) => l.split(' ').length)) - 1 + (state.gift ? 1 : 0)));
    const open = state.status === 'playing';
    this.el.replaceChildren(
      ...state.lanes.map((lane, i) => {
        const [head, ...rest] = lane;
        const gone = (kind: Kind) => !state.tags.includes(kind);
        if (!head) return h('div.lane', null, h('div.head.none'));
        const wait = !gone(head.kind) && !reaches(state, head.kind);
        const paper = talisman(head.kind, head.share);
        const button = h('button.head', { type: 'button', 'data-lane': i, 'aria-label': `${S.kinds[head.kind]} ${head.share}` }, paper, wait ? h('span.wisp', { svg: SMOKE }) : null);
        const go = (): void => this.tapped(i, paper.getBoundingClientRect());
        if (open) {
          // Pointer-down, so fast tapping is never eaten; a click without a pointer is a keyboard.
          button.addEventListener('pointerdown', (e) => e.button === 0 && go());
          button.addEventListener('click', (e) => e.detail === 0 && go());
        }
        return h(
          `div.lane${moved === i ? '.moved' : ''}`,
          null,
          button,
          h('div.queue', null, ...rest.map((u) => h(`span.next${gone(u.kind) ? '.spent' : ''}`, { 'data-kind': u.kind }, h('i', { svg: KIND_ICONS[u.kind] }), h('b', null, u.share)))),
          hint === i ? h('div.hint', null, h('span', { svg: HAND }), h('em', null, S.tapHere)) : null,
        );
      }),
    );
  }
}
