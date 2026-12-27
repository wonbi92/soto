/** Independent random streams. Drawing from one never affects the other. */
export type StreamName = 'piece' | 'charm';

function mix(value: number): number {
  let h = value | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return h ^ (h >>> 16);
}

/** The `index`-th unsigned 32-bit value of a stream. Depends only on its arguments. */
export function randomUint(seed: number, stream: StreamName, index: number): number {
  let name = 0x811c9dc5;
  for (let i = 0; i < stream.length; i++) name = Math.imul(name ^ stream.charCodeAt(i), 0x01000193);
  const key = mix(mix(seed) ^ name);
  return mix(key + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
}

/** The `index`-th value of a stream, reduced to an integer in `[0, size)`. */
export function randomInt(seed: number, stream: StreamName, index: number, size: number): number {
  return randomUint(seed, stream, index) % size;
}
