import {
  canPlace,
  charmsSetOff,
  pieceCells,
  previewClear,
  step,
  type Action,
  type Cell,
  type GameState,
  type Line,
} from '../core';
import type { BoardView, Preview } from './board';
import { pieceEl, pieceSize } from './pieces';

/** Gap between the pointer and the bottom of the lifted piece, in pixels. */
const LIFT_TOUCH = 58;
const LIFT_MOUSE = 10;
/** How far (in cells) a piece may be from a free spot and still snap to it. */
const SNAP = 0.95;

type Slot = 0 | 1 | 2;

interface Drag {
  slot: Slot;
  pointer: number;
  source: HTMLElement;
  ghost: HTMLElement;
  lift: number;
  target: Cell | null;
  key: string;
}

/** What clearing `lines` with an action does to spirits, charms and gauge, up to the spirits' own turn. */
export function clearEffects(state: GameState, action: Action, lines: Line[]): Pick<Preview, 'spirits' | 'frozen' | 'charms' | 'gauge'> {
  const effects = { spirits: [] as number[], frozen: [] as number[], charms: charmsSetOff(state, lines), gauge: 0 };
  if (lines.length === 0) return effects;
  // The engine plays the move on a copy, so charms' and combinations' effects are exact.
  let cleared = false;
  for (const e of step(state, action).events) {
    if (e.type === 'spiritMoved' || e.type === 'blockBroken' || (e.type === 'linesCleared' && cleared)) break;
    if (e.type === 'linesCleared') cleared = true;
    if (e.type === 'spiritBanished' && e.reason !== 'shield') effects.spirits.push(e.id);
    if (e.type === 'spiritFrozen') effects.frozen.push(e.id);
    if (e.type === 'gaugeChanged' && cleared) effects.gauge += e.to - e.from;
  }
  // A spirit frozen first and banished after is simply gone.
  effects.frozen = effects.frozen.filter((id) => !effects.spirits.includes(id));
  return effects;
}

/** What a placement would do. */
export function previewPlacement(state: GameState, slot: Slot, row: number, col: number): Preview {
  const valid = canPlace(state, slot, row, col);
  const cells = pieceCells(state, state.hand[slot]!, row, col).filter(
    (c) => c.row >= 0 && c.col >= 0 && c.row < state.rules.rows && c.col < state.rules.cols,
  );
  const lines = previewClear(state, slot, row, col);
  return { cells, valid, lines, ...clearEffects(state, { type: 'place', slot, row, col }, lines) };
}

/** Lets the player drag pieces from the hand to the board. */
export class DragControl {
  private drag: Drag | null = null;
  /** A press that came while input was locked; it becomes a drag as soon as input opens. */
  private waiting: { slot: Slot; source: HTMLElement; e: PointerEvent } | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly board: BoardView,
    private readonly getState: () => GameState,
    private readonly canStart: () => boolean,
    private readonly onPlace: (action: Action & { type: 'place' }) => void,
    /** Told what the piece would do where it is held now, or null. */
    private readonly onPreview: (preview: Preview | null) => void,
  ) {
    root.addEventListener('pointermove', (e) => this.move(e));
    root.addEventListener('pointerup', (e) => this.end(e, true));
    root.addEventListener('pointercancel', (e) => this.end(e, false));
  }

  press(slot: Slot, source: HTMLElement, e: PointerEvent): void {
    if (this.drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    if (this.canStart()) this.start(slot, source, e);
    else this.waiting = { slot, source, e };
  }

  /** Call when input opens again. */
  resume(): void {
    const w = this.waiting;
    this.waiting = null;
    if (w && !this.drag && this.canStart() && w.source.isConnected) this.start(w.slot, w.source, w.e);
  }

  private start(slot: Slot, source: HTMLElement, e: PointerEvent): void {
    const state = this.getState();
    const piece = state.hand[slot];
    if (!piece || source.classList.contains('unfit')) return;
    const ghost = pieceEl(state.defs.pieces[piece], this.board.pitch);
    ghost.classList.add('ghost');
    this.root.append(ghost);
    source.classList.add('lifted');
    const lift = e.pointerType === 'mouse' ? LIFT_MOUSE : LIFT_TOUCH;
    this.drag = { slot, pointer: e.pointerId, source, ghost, lift, target: null, key: '' };
    try {
      this.root.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already up; the pointerup event cleans up.
    }
    this.update(e);
  }

  private move(e: PointerEvent): void {
    if (this.waiting?.e.pointerId === e.pointerId) this.waiting.e = e;
    if (this.drag?.pointer === e.pointerId) this.update(e);
  }

  private update(e: PointerEvent): void {
    const d = this.drag!;
    const state = this.getState();
    const p = this.board.pitch;
    const { rows, cols } = pieceSize(state.defs.pieces[state.hand[d.slot]!]);
    const left = e.clientX - (cols * p) / 2;
    const top = e.clientY - d.lift - rows * p;
    const root = this.root.getBoundingClientRect();
    d.ghost.style.translate = `${left - root.left}px ${top - root.top}px`;

    const grid = this.board.gridBox();
    const x = (left - grid.left) / p;
    const y = (top - grid.top) / p;
    const row = Math.round(y);
    const col = Math.round(x);
    let best: Cell | null = null;
    let bestDistance = SNAP;
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        const distance = Math.hypot(r - y, c - x);
        if (distance < bestDistance && canPlace(state, d.slot, r, c)) {
          best = { row: r, col: c };
          bestDistance = distance;
        }
      }
    }
    d.target = best;
    const over = x > -cols + 0.5 && x < state.rules.cols - 0.5 && y > -rows + 0.5 && y < state.rules.rows - 0.5;
    const spot = best ?? (over ? { row, col } : null);
    const key = spot ? `${!!best},${spot.row},${spot.col}` : '';
    if (key === d.key) return;
    d.key = key;
    d.ghost.classList.toggle('bad', over && !best);
    this.show(spot && previewPlacement(state, d.slot, spot.row, spot.col));
  }

  private show(preview: Preview | null): void {
    this.board.setPreview(preview);
    this.onPreview(preview);
  }

  private end(e: PointerEvent, drop: boolean): void {
    if (this.waiting?.e.pointerId === e.pointerId) this.waiting = null;
    const d = this.drag;
    if (!d || d.pointer !== e.pointerId) return;
    if (drop && d.target) {
      this.finish();
      this.onPlace({ type: 'place', slot: d.slot, ...d.target });
    } else {
      this.cancel();
    }
  }

  /** Sends the piece back to the hand. */
  cancel(): void {
    this.waiting = null;
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.show(null);
    const from = d.source.getBoundingClientRect();
    const root = this.root.getBoundingClientRect();
    const w = d.ghost.offsetWidth;
    const hgt = d.ghost.offsetHeight;
    d.ghost.classList.add('back');
    d.ghost.style.translate = `${from.left + from.width / 2 - w / 2 - root.left}px ${from.top + from.height / 2 - hgt / 2 - root.top}px`;
    setTimeout(() => {
      d.ghost.remove();
      d.source.classList.remove('lifted');
    }, 150);
  }

  private finish(): void {
    const d = this.drag!;
    this.drag = null;
    d.ghost.remove();
    this.show(null);
  }

  /** Where the pointer must be for a touch drag to land at (row, col). For automated checks. */
  touchPoint(slot: Slot, row: number, col: number): { x: number; y: number } {
    const state = this.getState();
    const { rows, cols } = pieceSize(state.defs.pieces[state.hand[slot]!]);
    const grid = this.board.gridBox();
    const p = this.board.pitch;
    return { x: grid.left + (col + cols / 2) * p, y: grid.top + (row + rows) * p + LIFT_TOUCH };
  }
}
