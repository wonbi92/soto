import type { GameState } from '../core';
import { h } from './dom';
import { HAND, KIND_ICONS } from './icons';
import { S } from './strings';

/** The three queues of lucks. All of every queue can be seen; only its head can be sent. */
export class Lanes {
  readonly el = h('div.lanes');

  constructor(private readonly tapped: (lane: number) => void) {}

  show(state: GameState, chosen: number | null, wasted: boolean[], hint: number | null): void {
    this.el.replaceChildren(
      ...state.lanes.map((lane, i) => {
        const [head, ...rest] = lane;
        const count = (n: number) => h('b', null, n);
        return h(
          'div.lane',
          null,
          head
            ? h(
                `button.head${chosen === i ? '.chosen' : ''}${wasted[i] ? '.wasted' : ''}`,
                { type: 'button', 'data-lane': i, 'data-kind': head.kind, 'aria-label': `${S.kinds[head.kind]} ${head.n}`, onclick: () => this.tapped(i) },
                h('span.glyph', { svg: KIND_ICONS[head.kind] }),
                count(head.n),
                h('small', null, chosen === i ? S.send : wasted[i] ? S.none : S.kinds[head.kind]),
                hint === i ? h('span.finger', { svg: HAND }) : null,
              )
            : h('div.head.empty', null, S.empty),
          h('div.queue', null, ...rest.map((u) => h('i.unit', { 'data-kind': u.kind }, h('span', { svg: KIND_ICONS[u.kind] }), count(u.n)))),
        );
      }),
    );
  }
  head = (lane: number): HTMLElement => (this.el.children[lane]!.firstElementChild ?? this.el) as HTMLElement;
}
