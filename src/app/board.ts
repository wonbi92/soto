import {
  isEmpty,
  lineCells,
  upcomingSpawns,
  type Cell,
  type GameState,
  type Line,
  type OwnedCharm,
  type Spirit,
} from '../core';
import { h, pulse } from './dom';
import { CHARM_MARK, S } from './strings';

/** Space around the grid, in pixels. */
const LEFT = 24;
const RIGHT = 10;
const MARKERS = 28;
const STRIP = 20;
const GATE = 24;

/** What placing the dragged piece would do. */
export interface Preview {
  cells: Cell[];
  valid: boolean;
  lines: Line[];
  /** Spirits that would be banished. */
  spirits: number[];
  /** Charms (by index) that would fire. */
  charms: number[];
}

const at = (row: number, col: number) => `--r:${row};--c:${col}`;
const lineKey = (line: Line) => `${line.axis}${line.index}`;

/** A spirit's body. */
export function spiritEl(kind: string): HTMLElement {
  return h('span.body', { 'data-kind': kind });
}

/** Draws the board and keeps its elements in step with what the player should currently see. */
export class BoardView {
  readonly el = h('div.board');
  /** Pixels from one cell to the next. */
  pitch = 40;
  private rows = 0;
  private cols = 0;
  private readonly markers = h('div.markers');
  private readonly grid = h('div.grid');
  private readonly slips = h('div.slips');
  private readonly handles = h('div.handles');
  private readonly gate = h('div.gate');
  private readonly cells = h('div.layer');
  private readonly blocks = h('div.layer');
  private readonly marks = h('div.layer');
  private readonly spirits = h('div.layer');
  private readonly fx = h('div.layer.fx');
  private readonly spiritEls = new Map<number, HTMLElement>();
  private readonly blockEls = new Map<string, HTMLElement>();
  private picking: { onMove: (e: PointerEvent) => void } | null = null;

  constructor(private readonly onSlipTap: (charm: OwnedCharm) => void) {
    this.grid.append(this.cells, this.blocks, this.marks, this.spirits, this.fx);
    this.el.append(this.markers, this.slips, this.grid, this.gate, this.handles);
  }

  /** Fits the board into the given space. */
  fit(state: GameState, width: number, height: number): void {
    this.rows = state.rules.rows;
    this.cols = state.rules.cols;
    const byWidth = (width - LEFT - RIGHT) / this.cols;
    const byHeight = (height - MARKERS - STRIP - GATE - 4) / this.rows;
    this.pitch = Math.max(16, Math.min(64, Math.floor(Math.min(byWidth, byHeight))));
    const w = this.pitch * this.cols;
    const g = this.pitch * this.rows;
    const set = (el: HTMLElement, left: number, top: number, wide: number, high: number) =>
      (el.style.cssText = `left:${left}px;top:${top}px;width:${wide}px;height:${high}px`);
    // A new size must not send the spirits gliding across the board.
    this.el.classList.add('still');
    requestAnimationFrame(() => requestAnimationFrame(() => this.el.classList.remove('still')));
    this.el.style.cssText = `width:${LEFT + w + RIGHT}px;height:${MARKERS + STRIP + g + GATE + 4}px;--p:${this.pitch}px;--left:${LEFT}px;--top:${MARKERS + STRIP}px;--strip:${STRIP}px`;
    set(this.markers, LEFT, 0, w, MARKERS);
    set(this.grid, LEFT, MARKERS + STRIP, w, g);
    set(this.gate, LEFT, MARKERS + STRIP + g + 3, w - 2, GATE - 2);
    if (this.cells.childElementCount !== this.rows * this.cols) {
      this.cells.replaceChildren();
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.cells.append(h('i.cell', { style: at(r, c) }));
    }
  }

  /** Makes everything match the state, without animation. */
  sync(state: GameState): void {
    const wanted = new Set<string>();
    state.blocks.forEach((row, r) =>
      row.forEach((block, c) => {
        if (block === null) return;
        wanted.add(`${r},${c}`);
        this.addBlock(r, c);
      }),
    );
    for (const [key, el] of this.blockEls) {
      if (wanted.has(key)) continue;
      el.remove();
      this.blockEls.delete(key);
    }
    for (const [id, el] of this.spiritEls) {
      if (state.spirits.some((s) => s.id === id)) continue;
      el.remove();
      this.spiritEls.delete(id);
    }
    for (const s of state.spirits) {
      this.addSpirit(s.id, s.kind, s.row, s.col);
      this.moveSpirit(s.id, s.row, s.col);
      this.setTimer(state, s);
    }
    this.syncMarkers(state);
    this.syncSlips(state.charms);
    this.syncGate(state, state.shield);
  }

  // ---- Blocks and spirits ----

  addBlock(row: number, col: number, cls = ''): void {
    const key = `${row},${col}`;
    if (this.blockEls.has(key)) return;
    const el = h('i.block', { style: at(row, col) });
    if (cls) el.classList.add(cls);
    this.blockEls.set(key, el);
    this.blocks.append(el);
  }

  /** Takes a block away with a leaving animation. */
  dropBlock(row: number, col: number, cls: 'pop' | 'crumble'): void {
    const key = `${row},${col}`;
    const el = this.blockEls.get(key);
    if (!el) return;
    this.blockEls.delete(key);
    el.classList.add(cls);
    setTimeout(() => el.remove(), 320);
  }

  addSpirit(id: number, kind: string, row: number, col: number, cls = ''): void {
    if (this.spiritEls.has(id)) return;
    const el = h('div.spirit', { style: at(row, col), 'data-id': id }, spiritEl(kind), h('b.badge'));
    if (cls) el.classList.add(cls);
    this.spiritEls.set(id, el);
    this.spirits.append(el);
  }

  hasSpirit(id: number): boolean {
    return this.spiritEls.has(id);
  }

  moveSpirit(id: number, row: number, col: number): void {
    const el = this.spiritEls.get(id);
    el?.style.setProperty('--r', String(row));
    el?.style.setProperty('--c', String(col));
  }

  dropSpirit(id: number): void {
    const el = this.spiritEls.get(id);
    if (!el) return;
    this.spiritEls.delete(id);
    el.classList.add('gone');
    setTimeout(() => el.remove(), 420);
  }

  /** Shows a spirit's countdown, or how long it stays frozen. */
  setTimer(state: GameState, s: Spirit): void {
    const el = this.spiritEls.get(s.id);
    if (!el) return;
    const frozen = s.frozen > 0;
    this.showBadge(el, frozen ? S.hud.frozen(s.frozen) : String(s.timer), frozen);
    el.classList.toggle('soon', !frozen && s.timer === 1);
    el.classList.toggle('escaping', !frozen && s.timer === 1 && s.row === state.rules.rows - 1);
  }

  freeze(id: number, turns: number): void {
    const el = this.spiritEls.get(id);
    if (!el) return;
    this.showBadge(el, S.hud.frozen(turns), true);
    pulse(el, 'chill', 400);
  }

  /** Walks a spirit through the gate. */
  escape(id: number): void {
    const el = this.spiritEls.get(id);
    el?.classList.add('escaped');
    pulse(this.gate, 'shake', 500);
    this.gate.classList.add('breached');
  }

  private showBadge(el: HTMLElement, text: string, frozen: boolean): void {
    const badge = el.querySelector('.badge')!;
    if (badge.textContent !== text) {
      badge.textContent = text;
      pulse(badge, 'tick', 250);
    }
    el.classList.toggle('frozen', frozen);
  }

  // ---- Edges ----

  private syncMarkers(state: GameState): void {
    this.markers.replaceChildren();
    if (state.status === 'won') return;
    const byCol = new Map<number, HTMLElement>();
    for (const s of upcomingSpawns(state, 3)) {
      const same = byCol.get(s.col);
      if (same) {
        const b = same.querySelector('b')!;
        // Two numbers are all that fits above a column.
        if (b.textContent!.includes('·')) continue;
        b.textContent = `${b.textContent!.replace(S.hud.turns(0).slice(1), '')}·${s.inTurns}`;
        continue;
      }
      const el = h('div.marker', { style: `--c:${s.col}` }, spiritEl(s.kind), h('b', null, S.hud.turns(s.inTurns)));
      if (s.inTurns === 1) el.classList.add('soon');
      byCol.set(s.col, el);
      this.markers.append(el);
    }
  }

  private syncSlips(charms: OwnedCharm[]): void {
    this.slips.replaceChildren();
    charms.forEach((charm, i) => {
      if (!charm.line) return;
      this.slips.append(
        h(
          `button.slip.${charm.line.axis}`,
          { type: 'button', style: `--i:${charm.line.index}`, 'data-charm': i, onclick: () => this.onSlipTap(charm) },
          CHARM_MARK[charm.id],
        ),
      );
    });
  }

  slip(index: number): Element | null {
    return this.slips.querySelector(`[data-charm="${index}"]`);
  }

  /** Attaches a newly picked charm with a stamp. */
  addSlip(charms: OwnedCharm[], index: number): void {
    this.syncSlips(charms);
    pulse(this.slip(index), 'stamp', 450);
  }

  syncGate(state: GameState, shield: number): void {
    const escaping =
      state.status === 'playing' &&
      state.spirits.some((s) => s.row === state.rules.rows - 1 && s.timer === 1 && s.frozen === 0);
    const canShield = shield > 0 || state.charms.some((c) => c.id === 'health');
    const text = escaping
      ? shield > 0
        ? S.gate.dangerShield
        : S.gate.danger
      : canShield
        ? `${S.gate.name} · ${shield > 0 ? S.gate.shield(shield) : S.gate.noShield}`
        : S.gate.name;
    this.gate.textContent = text;
    this.gate.classList.toggle('shielded', shield > 0);
    this.gate.classList.toggle('danger', escaping && shield === 0);
    this.gate.classList.toggle('breached', state.status === 'failed' && state.failReason === 'gate');
  }

  bumpGate(): void {
    pulse(this.gate, 'bump', 400);
  }

  // ---- Highlights ----

  /** Shows where the dragged piece would land and what it would do. */
  setPreview(preview: Preview | null): void {
    this.marks.replaceChildren();
    this.spirits.querySelectorAll('.doomed').forEach((el) => el.classList.remove('doomed'));
    this.slips.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
    if (!preview) return;
    for (const line of preview.lines) this.marks.append(this.lineEl(line, 'will'));
    for (const c of preview.cells) this.marks.append(h(preview.valid ? 'i.land' : 'i.land.bad', { style: at(c.row, c.col) }));
    for (const id of preview.spirits) this.spiritEls.get(id)?.classList.add('doomed');
    for (const i of preview.charms) this.slip(i)?.classList.add('lit');
  }

  private lineEl(line: Line, cls: string): HTMLElement {
    return h(`i.line.${line.axis}.${cls}`, { style: `--i:${line.index}` });
  }

  flashLines(lines: Line[]): void {
    for (const line of lines) {
      const el = this.lineEl(line, 'flash');
      this.fx.append(el);
      setTimeout(() => el.remove(), 420);
    }
  }

  /** A short text that rises from a cell and fades. */
  float(text: string, row: number, col: number, cls = ''): void {
    const c = Math.min(this.cols - 1.8, Math.max(0.8, col));
    const el = h('span.float', { style: at(Math.min(this.rows - 1, Math.max(0.6, row)), c) }, text);
    if (cls) el.classList.add(cls);
    this.fx.append(el);
    setTimeout(() => el.remove(), 1000);
  }

  // ---- Choosing a line ----

  /**
   * Shows a handle at the end of every allowed line. Sliding a finger over handles highlights
   * their lines; lifting it on one chooses it. Tapping a cell chooses its row, and tapping again its column.
   */
  chooseLine(state: GameState, lines: Line[], mode: 'gauge' | 'charm', onChoose: (line: Line) => void): void {
    this.stopChoosing();
    this.el.classList.add('choosing');
    const allowed = new Map(lines.map((line) => [lineKey(line), line]));
    for (const line of lines) {
      this.handles.append(
        h(
          `button.handle.${line.axis}.${mode}`,
          {
            type: 'button',
            style: `--i:${line.index}`,
            'data-line': lineKey(line),
            'aria-label': S.line.chosen(line.axis, line.index + 1),
          },
          line.axis === 'row' ? '▶' : '▼',
        ),
      );
    }
    const under = (e: PointerEvent): Line | undefined => {
      const key = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.handle')?.dataset.line;
      return key ? allowed.get(key) : undefined;
    };
    let last: Line | null = null;
    const show = (line: Line | null) => {
      last = line;
      this.showChoice(state, line, mode);
    };
    let down = false;
    const onMove = (e: PointerEvent) => {
      if (e.type === 'pointerdown') down = true;
      if (!down) return;
      if (e.type === 'pointercancel') {
        down = false;
        return;
      }
      const line = under(e);
      if (line) show(line);
      if (e.type !== 'pointerup') return;
      down = false;
      if (line) onChoose(line);
      else if (mode === 'gauge') show(null);
      else {
        const box = this.grid.getBoundingClientRect();
        const row = Math.floor((e.clientY - box.top) / this.pitch);
        const col = Math.floor((e.clientX - box.left) / this.pitch);
        if (row < 0 || col < 0 || row >= this.rows || col >= this.cols) return;
        const options = [allowed.get(`row${row}`), allowed.get(`col${col}`)];
        const pick = (last && options[0] && lineKey(last) === `row${row}` ? options[1] : options[0]) ?? options[1];
        if (!pick) return;
        show(pick);
        onChoose(pick);
      }
    };
    this.picking = { onMove };
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) {
      this.el.addEventListener(type, onMove);
    }
  }

  private showChoice(state: GameState, line: Line | null, mode: 'gauge' | 'charm'): void {
    this.handles.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
    this.setPreview(null);
    if (!line) return;
    this.handles.querySelector(`[data-line="${lineKey(line)}"]`)?.classList.add('on');
    this.marks.append(this.lineEl(line, mode === 'gauge' ? 'will' : 'chosen'));
    if (mode === 'gauge') {
      for (const s of state.spirits) if (s[line.axis] === line.index) this.spiritEls.get(s.id)?.classList.add('doomed');
    }
  }

  stopChoosing(): void {
    if (this.picking) {
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) {
        this.el.removeEventListener(type, this.picking.onMove);
      }
    }
    this.picking = null;
    this.handles.replaceChildren();
    this.el.classList.remove('choosing');
    this.setPreview(null);
  }

  /** Where the grid is on the page. */
  gridBox(): DOMRect {
    return this.grid.getBoundingClientRect();
  }
}

/** Lines that hold at least one block or spirit. */
export function filledLines(state: GameState): Line[] {
  const { rows, cols } = state.rules;
  const lines = [
    ...Array.from({ length: rows }, (_, index): Line => ({ axis: 'row', index })),
    ...Array.from({ length: cols }, (_, index): Line => ({ axis: 'col', index })),
  ];
  return lines.filter((line) => lineCells(state, line).some((c) => !isEmpty(state, c.row, c.col)));
}
