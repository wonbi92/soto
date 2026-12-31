/** A picture strip of every pair in the air, with the clock held still for each picture: `npx tsx sketches/beans/scripts/pairs.ts <folder>` */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { COLS, newGame } from '../core/game';
import { nameOf } from '../core/names';
import type { Game, Luck } from '../core/types';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.argv[2]!;
mkdirSync(OUT, { recursive: true });
const AT = [350, 550, 800, 1100, 1500];
/** One pair alone, plain beans on the other side taken away by an empty throw, against a sky of 액 of no matching luck. */
function scene(key: string): Game {
  const g = newGame(5);
  const [a, b] = [...key].map(Number) as [Luck, Luck];
  const other = ([0, 1, 2, 3, 4] as Luck[]).filter((k) => k !== a && k !== b);
  g.slots = [a, b, a, b];
  g.grid = g.grid.map((_, i) => {
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    return y < 4 && (x + y * 2) % 5 !== 1 ? { id: i, luck: other[(x + y) % 3]!, hp: 6 + ((x * 3 + y) % 4) * 5, shape: 'wide', got: {} } : null;
  });
  return g;
}
const browser = await chromium.launch();
const strips: string[] = [];
for (const key of ['01', '02', '03', '04', '12', '13', '14', '23', '24', '34']) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true })).newPage();
  await page.clock.install({ time: 0 });
  await page.addInitScript((s: string) => localStorage.setItem('aekmagi-beans-1', s), JSON.stringify({ seed: 5, game: scene(key), sound: false, told: { hurry: true } }));
  await page.goto(pathToFileURL(resolve(import.meta.dirname, '../dist/index.html')).href);
  await page.clock.runFor(700);
  await page.mouse.move(185, 200);
  await page.mouse.down();
  await page.mouse.up();
  let now = 0;
  let row = '';
  for (const t of AT) {
    await page.clock.runFor(t - now);
    now = t;
    const png = await page.screenshot({ clip: { x: 0, y: 40, width: 360, height: 400 } });
    row += `<figure><img src="data:image/png;base64,${png.toString('base64')}"><figcaption>${(t / 1000).toFixed(2)}초</figcaption></figure>`;
  }
  strips.push(`<h2>${nameOf(key)}</h2><div>${row}</div>`);
  await page.context().close();
}
for (const [i, part] of [strips.slice(0, 5), strips.slice(5)].entries()) {
  const page = await browser.newPage({ viewport: { width: 1290, height: 800 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body{margin:6px;background:#111;color:#fff;font:15px sans-serif}div{display:flex;gap:5px}h2{margin:5px 0 2px;font-size:18px}figure{margin:0;position:relative}img{width:250px;display:block}figcaption{position:absolute;right:5px;bottom:4px;background:#000a;padding:0 5px}</style>${part.join('')}`);
  await page.screenshot({ path: join(OUT, `pairs-${i + 1}.png`), fullPage: true });
}
await browser.close();
