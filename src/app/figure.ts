import { spiritAt } from '../content';
import { isOpen, type GameState, type Hit, type Kind } from '../core';
import { h } from './dom';
import { calm } from './fx';
import { GATE, KIND_ICONS } from './icons';
import { S } from './strings';

export interface Point { x: number; y: number }

/** The spirit in pieces, on its way down to the gate. */
export class Figure {
  readonly body = h('div.body');
  readonly gate = h('div.gate', { svg: GATE });
  readonly scene: HTMLElement;
  private readonly count = h('b.number');
  private readonly name = h('b.who');
  private readonly steps = h('span.steps');
  private readonly marks = h('div.marks');
  private pieces: (HTMLElement | null)[] = [];
  private width = 1;
  private size = 20;
  private all = 1;
  private travel = 0;
  private left = 0;

  constructor() {
    this.scene = h(
      'div.scene', null, h('div.moon'), this.marks, this.gate, this.body,
      h('div.info', null, this.name, this.steps), h('div.count', null, h('small', null, S.left), this.count),
    );
  }

  show(state: GameState): void {
    const def = spiritAt(state.spirit);
    const { cells, width } = state;
    const rows = cells.length / width;
    this.width = width;
    this.all = def.steps;
    const { clientWidth: w, clientHeight: height } = this.scene;
    const gate = this.gate.clientHeight;
    const top = height > 400 ? 50 : 34;
    const room = height - gate - top;
    this.travel = Math.max(room * 0.24, 44);
    this.size = Math.floor(Math.min((w - 40) / width, (room - this.travel) / rows, 30));
    // A small spirit has further to go, so that every one ends right at the gate.
    this.travel = room - this.size * rows;
    this.scene.style.setProperty('--size', `${this.size}px`);
    this.scene.style.setProperty('--top', `${top}px`);
    this.scene.dataset.part = String(state.spirit);
    this.body.style.width = `${this.size * width}px`;
    this.body.style.height = `${this.size * rows}px`;
    this.body.style.opacity = '';
    const eyes = new Set(def.eyes.map(([r, c]) => r * width + c));
    this.pieces = cells.map((p, cell) => {
      if (!p) return null;
      const el = h('i.piece', { 'data-kind': p.kind, style: `left:${(cell % width) * this.size}px;top:${Math.floor(cell / width) * this.size}px` }, h('span', { svg: KIND_ICONS[p.kind] }));
      if (eyes.has(cell)) el.append(h('s'));
      el.classList.toggle('double', p.hp > 1);
      return el;
    });
    this.body.replaceChildren(...this.pieces.filter((p) => p !== null));
    this.marks.replaceChildren(...Array.from({ length: def.steps }, (_, i) => h('i', { style: `bottom:${gate + (this.travel * i) / def.steps}px` })));
    this.name.textContent = def.name;
    this.refresh(state);
    this.setSteps(state.steps);
    this.gate.classList.remove('open');
  }

  /** Marks which pieces are open and counts what is there. */
  refresh(board: Pick<GameState, 'cells' | 'width'>): void {
    this.left = 0;
    board.cells.forEach((p, c) => {
      if (!p) return;
      this.left++;
      this.pieces[c]?.classList.toggle('deep', !isOpen(board, c));
    });
    this.setCount(this.left);
  }
  private setCount(n: number): void {
    this.count.textContent = String(n);
  }

  setSteps(steps: number): void {
    const y = (this.travel * (this.all - steps)) / this.all;
    this.body.style.transform = `translate(-50%, ${y}px)`;
    this.scene.classList.toggle('alarm', steps === 1);
    this.scene.classList.toggle('near', steps <= 3);
    this.steps.textContent = steps === 1 ? S.lastStep : S.steps(steps);
    [...this.marks.children].forEach((m, i) => {
      m.classList.toggle('gone', i >= steps);
      m.classList.toggle('next', i === steps - 1);
    });
  }

  at(cell: number): Point {
    const box = this.body.getBoundingClientRect();
    return { x: box.left + ((cell % this.width) + 0.5) * this.size, y: box.top + (Math.floor(cell / this.width) + 0.5) * this.size };
  }
  middle(cells: number[]): Point {
    const points = cells.map((c) => this.at(c));
    return { x: points.reduce((n, p) => n + p.x, 0) / points.length, y: points.reduce((n, p) => n + p.y, 0) / points.length };
  }
  get cellSize(): number {
    return this.size;
  }

  /** Outlines what the luck would take, and more faintly what the charms would add. */
  preview(own: Set<number>, chained: Set<number>): void {
    this.body.classList.toggle('previewing', own.size + chained.size > 0);
    this.pieces.forEach((el, c) => {
      el?.classList.toggle('own', own.has(c));
      el?.classList.toggle('chained', chained.has(c) && !own.has(c));
    });
  }
  /** Points out all pieces of one luck. */
  point(kind: Kind | null): void {
    this.body.dataset.point = kind === null ? '' : String(kind);
  }

  /** One piece is hit: it flies off, or loses its outer layer. */
  strike({ cell, fell }: Hit, gold = false): void {
    const el = this.pieces[cell];
    if (!el) return;
    el.classList.remove('double', 'own', 'chained', 'deep');
    if (gold) el.dataset.kind = '1';
    if (!fell) {
      el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' });
      return;
    }
    this.pieces[cell] = null;
    this.setCount(--this.left);
    el.classList.add('off');
    const rows = this.pieces.length / this.width;
    const dx = ((cell % this.width) - (this.width - 1) / 2) / this.width;
    const dy = Math.floor(cell / this.width) / rows - 0.5;
    const spin = (dx || 0.2) * 520;
    el.animate(
      calm
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { transform: 'scale(1)', opacity: 1 },
            { transform: `translate(${dx * 90}px, ${dy * 50 - 42}px) rotate(${spin * 0.4}deg) scale(1.3)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
            { transform: `translate(${dx * 210}px, ${dy * 60 + 90}px) rotate(${spin}deg) scale(0.6)`, opacity: 0 },
          ],
      { duration: calm ? 160 : 560, easing: 'ease-out' },
    ).finished.finally(() => el.remove());
  }
}
