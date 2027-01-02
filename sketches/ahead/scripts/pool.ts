import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import type { Night_, Rules, Who } from './players';

/** Plays many years at once, one process for each processor. */
export async function years(who: Who, n: number, from = 1, rules: Rules = {}): Promise<Night_[][]> {
  return pool<Night_[]>('play', Array.from({ length: n }, (_, i) => [who, from + i, rules]));
}
/** Runs `job` (see worker.ts) for every list of arguments, in order. */
export async function pool<T>(job: string, args: unknown[][]): Promise<T[]> {
  const cores = Math.min(availableParallelism(), args.length);
  const parts = await Promise.all(Array.from({ length: cores }, (_, c) => new Promise<T[]>((done, fail) => {
    const mine = args.filter((_, i) => i % cores === c);
    const child = execFile(process.execPath, ['--import', 'tsx', `${import.meta.dirname}/worker.ts`, job], { maxBuffer: 1 << 30 }, (e, out, err) => (e ? fail(new Error(err)) : done(JSON.parse(out) as T[])));
    child.stdin!.end(JSON.stringify(mine));
  })));
  return args.map((_, i) => parts[i % cores]![Math.floor(i / cores)]!);
}
