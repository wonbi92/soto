import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PIECES } from '../src/content';

const SRC = join(import.meta.dirname, '../src');
const files = (dir: string) =>
  readdirSync(join(SRC, dir), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name));

const offenders = (list: string[], pattern: RegExp) =>
  list.filter((file) => pattern.test(file) || pattern.test(readFileSync(file, 'utf8')));

describe('source rules', () => {
  it('src/core uses no clock, page or built-in randomness', () => {
    expect(files('core').length).toBeGreaterThan(3);
    expect(offenders(files('core'), /Math\.random|\bDate\b|\bdocument\b|\bwindow\b/)).toEqual([]);
  });

  it('src/core imports nothing at run time from outside itself', () => {
    const outside = /^\s*(import|export)\s(?!type\b)[^;]*?from\s+'(?!\.\/)/m;
    expect(offenders(files('core'), outside)).toEqual([]);
  });

  it('src contains no banned word', () => {
    expect(offenders(files('.'), /demon|curse|ritual/i)).toEqual([]);
  });
});

describe('pieces', () => {
  it('have unique ids and shapes, 1 to 5 cells, starting at the top-left', () => {
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
    expect(new Set(PIECES.map((p) => JSON.stringify(p.cells))).size).toBe(PIECES.length);
    for (const { cells } of PIECES) {
      expect(cells.length).toBeGreaterThanOrEqual(1);
      expect(cells.length).toBeLessThanOrEqual(5);
      expect(Math.min(...cells.map((c) => c[0]))).toBe(0);
      expect(Math.min(...cells.map((c) => c[1]))).toBe(0);
    }
  });
});
