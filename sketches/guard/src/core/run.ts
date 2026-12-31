import { resolveNight } from './night';
import { LANTERNS, NIGHTS } from './rules';
import { nightDef } from './seed';
import type { Action, Run } from './types';

export const newRun = (seed: number): Run => ({
  seed, night: 1, lanterns: LANTERNS, grid: Array(9).fill(null), picked: null, status: 'day', reports: [],
});

/** The next state, or null where the action is not possible. */
export function step(run: Run, action: Action): Run | null {
  if (run.status !== 'day') return null;
  const grid = [...run.grid];
  if (action.type === 'pick') {
    const kind = nightDef(run.seed, run.night).offer[action.offer];
    const old = grid.findIndex((c) => c?.id === run.night);
    if (old >= 0) grid[old] = null;
    if (kind === undefined || !(action.to in grid) || grid[action.to]) return null;
    grid[action.to] = { id: run.night, kind };
    return { ...run, grid, picked: action.offer };
  }
  if (action.type === 'move') {
    const { from, to } = action;
    if (from === to || !grid[from] || !(to in grid)) return null;
    [grid[from], grid[to]] = [grid[to]!, grid[from]!];
    return { ...run, grid };
  }
  if (run.picked === null) return null;
  const report = resolveNight(run.night, grid, nightDef(run.seed, run.night).wisps);
  const lanterns = Math.max(0, run.lanterns - report.broken.length);
  const status = !lanterns ? 'lost' : run.night === NIGHTS ? 'won' : 'day';
  return {
    ...run, lanterns, status, reports: [...run.reports, report],
    night: status === 'day' ? run.night + 1 : run.night,
    picked: status === 'day' ? null : run.picked,
  };
}
