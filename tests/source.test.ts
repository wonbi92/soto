import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARMS, CHARM_BY_ID, PAIRS, SPIRITS } from '../src/content';

const SRC = join(import.meta.dirname, '../src');
const files = (dir: string) =>
  readdirSync(join(SRC, dir), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name));

const offenders = (list: string[], pattern: RegExp) =>
  list.filter((file) => pattern.test(file) || pattern.test(readFileSync(file, 'utf8')));

describe('source rules', () => {
  it('rules and content use no clock, page or built-in randomness', () => {
    const pure = [...files('core'), ...files('content')];
    expect(pure.length).toBeGreaterThan(5);
    expect(offenders(pure, /Math\.random|\bDate\b|\bdocument\b|\bwindow\b/)).toEqual([]);
  });

  it('src/core imports nothing but itself and the content data', () => {
    const outside = /^\s*(import|export)\s(?!type\b)[^;]*?from\s+'(?!\.\/|\.\.\/content')/m;
    expect(offenders(files('core'), outside)).toEqual([]);
  });

  it('src contains no banned word', () => {
    expect(offenders(files('.'), /demon|curse|ritual/i)).toEqual([]);
  });
});

describe('content', () => {
  it('charms follow the writing rules at every level', () => {
    expect(new Set(CHARMS.map((c) => c.id)).size).toBe(CHARMS.length);
    for (const c of CHARMS) {
      expect(c.name).toMatch(/부$/);
      for (const level of [1, 2, 3, 9]) {
        const amount = c.base + c.up * (level - 1);
        expect(c.text(amount)).not.toMatch(/확률|가끔|[.,%]/);
        // Whatever a level adds can be read in the line.
        if (c.up) expect(c.text(amount)).toContain(String(amount));
      }
    }
  });
  it('pairs name charms that exist, and there are enough opening charms for a reroll', () => {
    for (const p of PAIRS) expect(p.every((id) => CHARM_BY_ID[id])).toBe(true);
    expect(new Set(PAIRS.map((p) => [...p].sort().join())).size).toBe(PAIRS.length);
    expect(CHARMS.filter((c) => c.opener).length).toBeGreaterThanOrEqual(6);
  });
  it('nine spirits, each harder than the last', () => {
    expect(SPIRITS).toHaveLength(9);
    SPIRITS.slice(1).forEach((s, i) => (['hand', 'watch'] as const).forEach((mode) => expect(s.luck[mode]).toBeGreaterThan(SPIRITS[i]!.luck[mode])));
  });
});
