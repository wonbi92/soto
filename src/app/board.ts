import { COLS, CELLS, MIN_PATH, ROWS, colOf, joins, pathKind, rowOf, touching, type Kind } from '../core';
import { h } from './dom';
import { calm } from './fx';
import { KIND_ICONS } from './icons';

interface Hooks {
  /** A new touch; return false to refuse it. */
  begin: () => boolean;
  /** The path changed. `grew` tells whether an orb was added. */
  change: (path: number[], grew: boolean) => void;
  release: (path: number[]) => void;
}

/** The orb board: draws orbs and turns one finger into a path. */
export class BoardView {
  readonly el = h('div.board');
  readonly orbs: HTMLElement[] = [];
  size = 50;
  /** Whether health orbs link with every luck. */
  bridges = false;
  private readonly count = h('div.count.length', { hidden: true });
  private readonly line: SVGSVGElement;
  private board: Kind[] = [];
  private path: number[] = [];
  private pointer: number | null = null;
  private last = { x: 0, y: 0 };

  constructor(private readonly hooks: Hooks) {
    for (let cell = 0; cell < CELLS; cell++) {
      const orb = h('div.orb', { style: `--c:${colOf(cell)};--r:${rowOf(cell)}` }, h('i'));
      this.orbs.push(orb);
      this.el.append(orb);
    }
    const holder = h('div.lineholder', { svg: `<svg viewBox="0 0 ${COLS} ${ROWS}"><polyline class="glow"/><polyline class="core"/></svg>` });
    this.line = holder.firstElementChild as SVGSVGElement;
    this.el.append(holder, this.count);

    this.el.addEventListener('pointerdown', (e) => this.down(e));
    this.el.addEventListener('pointermove', (e) => this.move(e));
    this.el.addEventListener('pointerup', (e) => this.up(e, true));
    this.el.addEventListener('pointercancel', (e) => this.up(e, false));
  }

  layout(width: number, height: number): void {
    this.size = Math.floor(Math.min(width / COLS, height / ROWS, 72));
    this.el.style.setProperty('--s', `${this.size}px`);
  }

  show(board: Kind[], falls?: number[]): void {
    this.board = board;
    this.el.classList.toggle('bridging', this.bridges);
    this.el.classList.remove('scoring');
    this.orbs.forEach((orb, cell) => {
      const kind = board[cell]!;
      orb.getAnimations().forEach((a) => a.cancel());
      orb.classList.remove('charged');
      if (orb.dataset.kind !== String(kind)) {
        orb.dataset.kind = String(kind);
        orb.firstElementChild!.innerHTML = KIND_ICONS[kind]!;
      }
      const fall = falls?.[cell] ?? 0;
      if (fall > 0) {
        orb.animate(
          [
            { transform: `translateY(${-fall * this.size}px)`, easing: 'cubic-bezier(.5,0,.9,.7)' },
            { transform: 'translateY(0)', offset: 0.75 },
            { transform: 'translateY(-5%) scale(1.04,.96)', offset: 0.87 },
            { transform: 'translateY(0)' },
          ],
          { duration: 170 + fall * 34, delay: colOf(cell) * 8, fill: 'backwards' },
        );
      }
    });
  }

  shuffle(board: Kind[]): void {
    this.show(board);
    this.orbs.forEach((orb) => orb.animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }));
  }

  /** Counts one orb of the path. It stays lit while the charms look at it. */
  charge(cell: number): void {
    this.el.classList.add('scoring');
    this.orbs[cell]!.classList.add('charged');
    this.beat(cell, 1.22, 130);
  }

  beat(cell: number, scale: number, ms: number): void {
    this.orbs[cell]!.animate([{ transform: 'none' }, { transform: `scale(${scale})`, offset: 0.35 }, { transform: 'none' }], { duration: ms });
  }

  /** Bursts one orb of the path. It stays hidden until the next `show`. */
  pop(cell: number): void {
    this.orbs[cell]!.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: 0.35 }, { transform: 'scale(0)' }], {
      duration: calm ? 1 : 130,
      fill: 'forwards',
    });
  }

  centre(cell: number): { x: number; y: number } {
    return { x: (colOf(cell) + 0.5) * this.size, y: (rowOf(cell) + 0.5) * this.size };
  }

  /** Points out one playable path, for the very first move. */
  hint(path: number[]): void {
    this.orbs.forEach((o) => o.classList.remove('hint'));
    path.forEach((cell, i) => {
      this.orbs[cell]!.classList.add('hint');
      this.orbs[cell]!.style.setProperty('--i', String(i));
    });
  }

  cancel(): void {
    this.pointer = null;
    this.path = [];
    this.draw();
  }

  private at(e: PointerEvent): { x: number; y: number } {
    const box = this.el.getBoundingClientRect();
    return { x: (e.clientX - box.left) / this.size, y: (e.clientY - box.top) / this.size };
  }

  private down(e: PointerEvent): void {
    if (this.pointer !== null || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!this.hooks.begin()) return;
    const { x, y } = this.at(e);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    this.pointer = e.pointerId;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // A synthetic pointer cannot be captured.
    }
    this.last = { x, y };
    this.path = [Math.floor(y) * COLS + Math.floor(x)];
    this.draw();
    this.hooks.change([...this.path], true);
  }

  /** The luck of the path being drawn. */
  kindOf(path: number[]): Kind {
    return pathKind(this.board, path, this.bridges);
  }

  private move(e: PointerEvent): void {
    if (e.pointerId !== this.pointer) return;
    // The browser bundles the touches of one frame; without the ones in between, a quick turn would cut its corner.
    const between = e.type === 'pointermove' ? (e.getCoalescedEvents?.() ?? []) : [];
    for (const point of between.length ? between : [e]) this.follow(this.at(point));
  }

  private follow(to: { x: number; y: number }): void {
    // Walk along the segment, so a fast flick does not jump over orbs.
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - this.last.x, to.y - this.last.y) / 0.15));
    const from = this.last;
    for (let i = 1; i <= steps; i++) this.visit(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    this.last = to;
  }

  private visit(x: number, y: number): void {
    const col = Math.floor(x);
    const row = Math.floor(y);
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
    // Corners are dead, so a diagonal does not catch the orbs beside it.
    if (Math.hypot(x - col - 0.5, y - row - 0.5) > 0.43) return;
    const cell = row * COLS + col;
    const { path } = this;
    if (cell === path[path.length - 2]) {
      path.pop();
      this.draw();
      this.hooks.change([...path], false);
    } else if (!path.includes(cell) && joins(this.board[cell]!, pathKind(this.board, path, this.bridges), this.bridges) && touching(cell, path[path.length - 1]!)) {
      path.push(cell);
      this.draw();
      this.hooks.change([...path], true);
    }
  }

  private up(e: PointerEvent, commit: boolean): void {
    if (e.pointerId !== this.pointer) return;
    if (commit) this.move(e);
    const path = commit ? this.path : [];
    this.cancel();
    this.hooks.release(path);
  }

  private draw(): void {
    const { path } = this;
    const kind = path.length ? pathKind(this.board, path, this.bridges) : null;
    this.el.classList.toggle('drawing', path.length > 0);
    this.el.classList.toggle('ready', path.length >= MIN_PATH);
    this.el.dataset.kind = kind === null ? '' : String(kind);
    this.orbs.forEach((orb, cell) => {
      orb.classList.toggle('on', path.includes(cell));
      orb.classList.toggle('tip', path.length > 0 && cell === path[path.length - 1]);
      orb.classList.toggle('same', kind !== null && joins(this.board[cell]!, kind, this.bridges));
    });
    const tip = path[path.length - 1];
    this.count.hidden = tip === undefined;
    if (tip !== undefined) {
      this.count.textContent = `${path.length}개`;
      // Beside the finger, never under it.
      this.count.style.left = `${(colOf(tip) + (colOf(tip) < COLS / 2 ? 1.75 : -0.75)) * this.size}px`;
      this.count.style.top = `${Math.max(0.35, rowOf(tip) - 0.35) * this.size}px`;
    }
    const points = path.map((c) => `${colOf(c) + 0.5},${rowOf(c) + 0.5}`).join(' ');
    for (const line of this.line.children) line.setAttribute('points', points);
  }
}
