import { afterEach, describe, expect, it, vi } from 'vitest';
import { fresh, loadSave, writeSave } from '../src/app/store';

const keep = (items: Record<string, string>): void =>
  void vi.stubGlobal('localStorage', { getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => void (items[k] = v) });
afterEach(() => vi.unstubAllGlobals());

describe('saves', () => {
  it('come back as they were', () => {
    keep({});
    const save = { ...fresh(), level: 5, taps: [1, 2], gift: true, seen: { '02': 3 } };
    writeSave(save);
    expect(loadSave()).toEqual(save);
  });
  it('from before keep the levels that are still the same and start the new ones at the third', () => {
    for (const key of ['aekmagi-fire-1', 'aekmagi-fire-2', 'aekmagi-fire-3', 'aekmagi-fire-4']) {
      keep({ [key]: JSON.stringify({ level: 9, taps: [0, 1], mode: 'off', cleared: [1, 2, 3, 4, 5, 6, 7, 8], seen: { '02': 3 }, told: { skip: true }, losses: { 'shape-9': 2 }, best: { 'shape-3': 2 }, sound: false, card: true }) });
      expect(loadSave()).toEqual({ ...fresh(), level: 3, cleared: [1, 2], seen: { '02': 3 }, told: { skip: true }, sound: false });
    }
    keep({ 'aekmagi-fire-2': JSON.stringify({ level: 2, cleared: [1] }) });
    expect(loadSave()).toEqual({ ...fresh(), level: 2, cleared: [1] });
  });
  it('that cannot be read start over', () => {
    keep({ 'aekmagi-fire-5': '{' });
    expect(loadSave()).toEqual(fresh());
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); } });
    expect(loadSave()).toEqual(fresh());
  });
});
