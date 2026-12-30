import { CHARM_BY_ID, LAST } from '../content';
import type { CharmId, CharmState, Kind } from '../core';
import { h } from './dom';
import { GHOST, KIND_ICONS } from './icons';
import { S } from './strings';

/**
 * Small pictures of what a charm does. A grid of pieces: `T` sets it off (in the charm's luck), `X` falls because of it,
 * `L` falls and has the charm's luck, `g` stays, `.` is empty.
 */
const GRIDS: Partial<Record<CharmId, string[]>> = {
  tie: ['ggXX', 'TTXX', 'gLLg', 'ggLg'],
  twin: ['TggX', 'TTXX', 'gggg'],
  crush: ['TgXX', 'TgXX', 'TgXX'],
  coin: ['gXgg', 'gXTT', 'gXTg', 'gXgg'],
  roll: ['gTTg', 'XXXX', 'ggTg'],
  gild: ['LLLL', 'gggg', 'gggg'],
  vine: ['gXgX', 'gTgT', 'gXgX'],
  burst: ['gXXXg', 'XXTXX', 'gXXXg'],
  spark: ['TXXXg', 'TXTXX', 'TXXXg'],
  kite: ['gg.X', 'gg.X', 'gg.X'],
};
export const chip = (kind: Kind, text = ''): HTMLElement => h('i.chip', { 'data-kind': kind }, text ? h('b', null, text) : h('span', { svg: KIND_ICONS[kind] }));

function drawing(id: CharmId): HTMLElement {
  const { kind } = CHARM_BY_ID[id];
  const grid = GRIDS[id];
  if (grid) {
    const cells = [...grid.join('')].map((c) => h(`u.${{ T: 'cause', X: 'falls', L: 'falls.own', g: 'stays', '.': 'gap' }[c]}`));
    return h('div.grid', { style: `--cols:${grid[0]!.length}` }, ...cells);
  }
  const arrow = (text: string) => h('em', null, text);
  const ghost = () => h('span.ghost', { svg: GHOST });
  if (id === 'streak') return h('div.line', null, chip(kind), arrow('▸'), h('i.chip.any', null, h('b', null, '×2')));
  if (id === 'grow') return h('div.line', null, ...[0, 1, 2].map(() => h('i.chip.any', null, h('b', null, '+2'))));
  if (id === 'pals') return h('div.line', null, h('i.chip.any'), arrow('◂'), chip(kind), arrow('▸'), h('i.chip.any'));
  if (id === 'post') return h('div.line', null, ghost(), arrow('▲'));
  return h('div.line', null, chip(kind), ghost(), arrow('z z'));
}
export const picture = (id: CharmId): HTMLElement => h('div.pic', { 'data-kind': CHARM_BY_ID[id].kind }, drawing(id));

/** The charms of this night. They have no order and no places to mind. */
export class Shelf {
  readonly el = h('div.shelf');
  private slips = new Map<CharmId, HTMLElement>();

  constructor(private readonly tapped: (id: CharmId) => void) {}

  show(charms: CharmState[]): void {
    this.slips = new Map(
      charms.map(({ id, count }) => {
        const def = CHARM_BY_ID[id];
        const slip = h(
          'button.slip',
          { type: 'button', 'data-id': id, 'data-kind': def.kind, 'aria-label': `${def.name}: ${def.text}`, onclick: () => this.tapped(id) },
          picture(id),
          h('b.name', null, def.name),
          def.every ? h('span.count', null, `${count}/${def.every}`) : null,
        );
        return [id, slip];
      }),
    );
    this.el.replaceChildren(...this.slips.values(), ...Array.from({ length: Math.max(0, LAST - charms.length) }, () => h('div.hole')));
  }
  at = (id: CharmId): HTMLElement => this.slips.get(id) ?? this.el;

  count(id: CharmId, n: number): void {
    const el = this.at(id).querySelector('.count');
    if (el) el.textContent = `${n}/${CHARM_BY_ID[id].every}`;
  }
  /** Lights the charms that will go off with the luck that is being looked at. */
  ready(ids: Set<CharmId>): void {
    for (const [id, el] of this.slips) el.classList.toggle('ready', ids.has(id));
  }
}

export function card(id: CharmId, mate: CharmId | undefined, chosen: boolean, onclick: () => void): HTMLElement {
  const def = CHARM_BY_ID[id];
  return h(
    `button.card${chosen ? '.chosen' : ''}`,
    { type: 'button', 'data-id': id, 'data-kind': def.kind, onclick },
    picture(id),
    h('b.name', null, h('span.luck', { svg: KIND_ICONS[def.kind] }), def.name),
    h('span.text', null, def.text),
    h('span.foot', null, chosen ? S.take : mate ? S.mate(CHARM_BY_ID[mate].name) : ''),
  );
}
