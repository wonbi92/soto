import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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
    expect(offenders(files('.'), /demon|curse|ritual|exorcis/i)).toEqual([]);
  });
});
