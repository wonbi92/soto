import { afterEach, describe, expect, it, vi } from 'vitest';
import { fresh, loadSave, writeSave } from '../src/app/store';

const keep = (items: Record<string, string>): void =>
  void vi.stubGlobal('localStorage', { getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => void (items[k] = v) });
afterEach(() => vi.unstubAllGlobals());

describe('saves', () => {
  it('come back as they were', () => {
    keep({});
    const save = { ...fresh(), level: 5, lines: [{ room: 1, ids: [2, 0] }], undos: 1, gift: true, seen: { '02': 3 } };
    writeSave(save);
    expect(loadSave()).toEqual(save);
  });
  it('from the games before start at the first level, with the notebook and the settings', () => {
    for (const key of ['aekmagi-fire-1', 'aekmagi-fire-2', 'aekmagi-fire-3', 'aekmagi-fire-4', 'aekmagi-fire-5']) {
      keep({ [key]: JSON.stringify({ level: 9, taps: [0, 1], cleared: [1, 2, 3], seen: { '02': 3 }, told: { skip: true, goal: true }, losses: { '9': 2 }, best: { '3': 2 }, sound: false, card: true }) });
      expect(loadSave()).toEqual({ ...fresh(), seen: { '02': 3 }, told: { skip: true }, sound: false });
    }
  });
  it('that cannot be read start over', () => {
    keep({ 'aekmagi-line-1': '{' });
    expect(loadSave()).toEqual(fresh());
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); } });
    expect(loadSave()).toEqual(fresh());
  });
});
