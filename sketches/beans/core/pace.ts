import { RATE } from './game';

/** How fast a throw is shown after so many steps: a little slow at first, to be seen, then it hurries by itself. */
export const pace = (tick: number): number => Math.min(3, 0.7 + Math.max(0, tick - 1.6 * RATE) / (1.3 * RATE));
/** Seconds a throw of so many steps takes on screen, untouched. */
export function wallTime(ticks: number): number {
  let s = 0;
  for (let i = 0; i < ticks; i++) s += 1 / RATE / pace(i);
  return s;
}
