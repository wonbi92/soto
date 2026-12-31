/** Integer-seeded random numbers. The state is one integer, so it can live inside plain JSON. */
export const mix = (seed: number, n: number): number => {
  let t = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n + 1, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  return (t ^ (t >>> 13)) | 0;
};

export function seeded(seed: number): (size: number) => number {
  let a = seed | 0;
  return (size) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % size;
  };
}

/** Sine from plain arithmetic, so that every browser gets the same throw. Tenths of a degree, within ±180°. */
export function sin(tenths: number): number {
  let a = tenths;
  while (a > 1800) a -= 3600;
  while (a < -1800) a += 3600;
  if (a > 900) a = 1800 - a;
  if (a < -900) a = -1800 - a;
  const x = (a * 3.141592653589793) / 1800;
  const q = x * x;
  return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}
export const cos = (tenths: number): number => sin(tenths + 900);
