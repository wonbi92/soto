import { PER_WATCH, SPIRITS, WATCHES, isLeader } from '../content';
import type { GameState } from '../core';
import { h } from './dom';
import { GATE, spiritSvg } from './icons';
import { S } from './strings';

/** The scene on top: the spirit, its 액, and the path to the gate. */
export class Stage {
  readonly el = h('div.stage');
  readonly spirit = h('div.spirit');
  readonly gate = h('div.gate', { svg: GATE });
  private readonly name = h('b.name');
  private readonly number = h('span.luck');
  private readonly bar = h('div.bar', null, h('i.trail'), h('i.fill'), h('i.cut'));
  private readonly path = h('div.path');
  private readonly steps = h('span.steps');
  private readonly next = h('span.next');
  private max = 1;
  private shown = '';

  constructor() {
    this.el.append(
      h('div.moon'),
      h('div.top', null, this.name, this.next),
      h('div.barline', null, this.bar, this.number),
      h('div.road', null, this.path, this.spirit, this.gate),
      this.steps,
    );
  }

  show(state: GameState): void {
    const def = SPIRITS[state.spirit]!;
    const next = SPIRITS[state.spirit + 1];
    const key = `${state.mode}${state.spirit}`;
    this.el.dataset.watch = String(Math.floor(state.spirit / PER_WATCH));
    if (this.shown !== key) {
      this.shown = key;
      this.max = def.luck[state.mode];
      this.el.style.setProperty('--n', String(def.steps + 1));
      this.path.replaceChildren(...Array.from({ length: def.steps }, () => h('i')));
      this.spirit.innerHTML = spiritSvg(isLeader(state.spirit));
      this.spirit.classList.toggle('leader', isLeader(state.spirit));
      this.name.replaceChildren(def.name, ...(isLeader(state.spirit) ? [h('em', null, S.leader)] : []));
      this.next.textContent = next ? S.next(next.name, next.luck[state.mode]) : S.noNext;
      this.spirit.getAnimations().forEach((a) => a.cancel());
    }
    this.setLuck(state.left);
    this.preview(null);
    this.setSteps(state.steps);
  }

  /** The tiles the spirit has left behind. */
  stepsTaken(): Element[] {
    return [...this.path.querySelectorAll('.gone')];
  }

  setSteps(steps: number): void {
    const total = this.path.children.length;
    this.el.style.setProperty('--at', String(total - steps));
    this.el.classList.toggle('alarm', steps === 1);
    this.steps.textContent = steps === 1 ? S.lastStep : S.steps(steps);
    [...this.path.children].forEach((tile, i) => tile.classList.toggle('gone', i < total - steps));
  }

  setLuck(left: number): void {
    this.number.textContent = `${S.luck} ${S.number(left)}`;
    this.bar.style.setProperty('--left', String(left / this.max));
  }

  /** Marks the part of the bar a move would take away. */
  preview(left: number | null): void {
    this.bar.classList.toggle('previewing', left !== null);
    this.bar.classList.toggle('kills', left === 0);
    this.bar.style.setProperty('--after', String((left ?? 0) / this.max));
  }
}

/** Which watch, and which spirit of nine. */
export function progress(state: GameState): HTMLElement {
  return h(
    'div.progress',
    { 'aria-label': `${state.spirit + 1}/${SPIRITS.length}` },
    ...WATCHES.map((name, w) =>
      h(
        `div.watch${Math.floor(state.spirit / PER_WATCH) === w ? '.now' : ''}`,
        null,
        h('span', null, name),
        ...Array.from({ length: PER_WATCH }, (_, i) => {
          const at = w * PER_WATCH + i;
          const done = at < state.spirit || state.status === 'won';
          return h(`i${done ? '.done' : at === state.spirit ? '.now' : ''}${isLeader(at) ? '.boss' : ''}`);
        }),
      ),
    ),
  );
}
