import { CELLS, SIDE, type Trigger } from './types';

const near = (slot: number, dx: number, dy: number): number[] => {
  const x = (slot % SIDE) + dx;
  const y = Math.floor(slot / SIDE) + dy;
  return x < 0 || y < 0 || x >= SIDE || y >= SIDE ? [] : [y * SIDE + x];
};

/** The cells a position charm looks at from `slot`; none for every other charm. */
export function reach(trigger: Trigger, slot: number): number[] {
  switch (trigger.on) {
    case 'right':
      return near(slot, 1, 0);
    case 'below':
      return near(slot, 0, 1);
    case 'above':
      return near(slot, 0, -1);
    case 'touch':
    case 'gaps':
      return [...near(slot, 0, -1), ...near(slot, -1, 0), ...near(slot, 1, 0), ...near(slot, 0, 1)];
    case 'line':
      return Array.from({ length: SIDE }, (_, i) => Math.floor(slot / SIDE) * SIDE + i).filter((c) => c !== slot);
    default:
      return [];
  }
}

export const isCell = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < CELLS;
