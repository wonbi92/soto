import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARMS, PAIRS, SPIRITS } from '../src/content';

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
  it('fifteen charms, three for every luck, each one sentence without chance', () => {
    expect(new Set(CHARMS.map((c) => c.id)).size).toBe(15);
    for (const kind of [0, 1, 2, 3, 4]) expect(CHARMS.filter((c) => c.kind === kind)).toHaveLength(3);
    for (const c of CHARMS) {
      expect(c.name).toMatch(/부$/);
      expect(c.text).toMatch(/요$/);
      expect(c.text).not.toMatch(/확률|가끔|[.,%]/);
      expect(c.text.length, c.name).toBeLessThanOrEqual(34);
      // The number it gathers is the number it says.
      if (c.every) expect(c.text).toContain(` ${c.every}개를`);
    }
  });
  it('pairs name two different charms, once', () => {
    expect(new Set(PAIRS.map((p) => [...p].sort().join())).size).toBe(PAIRS.length);
    for (const c of CHARMS) expect(PAIRS.some((p) => p.includes(c.id)), c.name).toBe(true);
  });
  it('each spirit is larger than the last, drawn in full rows, with eyes on pieces', () => {
    const size = SPIRITS.map((s) => s.shape.join('').replaceAll('.', '').length);
    expect(size).toEqual([...size].sort((a, b) => a - b));
    for (const s of SPIRITS) {
      expect(new Set(s.shape.map((r) => r.length)).size).toBe(1);
      for (const [r, c] of s.eyes) expect(s.shape[r]![c]).toBe('#');
      expect(s.units).toBeGreaterThan(s.steps);
      expect(s.units).toBeLessThanOrEqual(18);
    }
  });
});
