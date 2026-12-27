import type { PieceDef } from '../core';
import { h } from './dom';

/** Width and height of a piece in cells. */
export function pieceSize(def: PieceDef): { rows: number; cols: number } {
  return {
    rows: Math.max(...def.cells.map((c) => c[0])) + 1,
    cols: Math.max(...def.cells.map((c) => c[1])) + 1,
  };
}

/** Draws a piece with cells of `cell` pixels (gap included). */
export function pieceEl(def: PieceDef, cell: number): HTMLElement {
  const { rows, cols } = pieceSize(def);
  const el = h('div.piece', { style: `width:${cols * cell}px;height:${rows * cell}px;--p:${cell}px` });
  for (const [r, c] of def.cells) el.append(h('i.block', { style: `--r:${r};--c:${c}` }));
  return el;
}
