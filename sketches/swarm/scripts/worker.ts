/** One process of the pool: reads lists of arguments, writes the answers. */
import { text } from 'node:stream/consumers';
import * as players from './players';

const job = (players as unknown as Record<string, (...a: unknown[]) => unknown>)[process.argv[2]!]!;
const args = JSON.parse(await text(process.stdin)) as unknown[][];
process.stdout.write(JSON.stringify(args.map((a) => job(...a))));
