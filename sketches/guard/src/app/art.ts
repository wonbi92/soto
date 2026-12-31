import { SHAPES, reach, type Kind } from '../core';

const svg = (body: string, box = '0 0 24 24', more = ''): string => `<svg viewBox="${box}" aria-hidden="true"${more}>${body}</svg>`;

/** One glyph per luck, so that lucks also differ by shape: heart, coin, book, leaf, shield. */
export const GLYPHS: readonly string[] = [
  'M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z',
  'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z',
  'M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z',
  'M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z',
  'M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z',
];
export const icon = (k: Kind): string => svg(`<path fill-rule="evenodd" d="${GLYPHS[k]}"/>`);
export const COLOURS = ['#f2779f', '#f19a26', '#4f97f0', '#82c341', '#a97df0'] as const;
export const DEEP = ['#d6447a', '#c9720c', '#2a6fd0', '#4f8f1c', '#7a48cc'] as const;

const dot = (x: number, y: number, fill: string, r = 1.900): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** The reach of a luck on open ground, around a dark dot for its own place. */
export const shape = (k: Kind): string => {
  let out = '';
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const on = SHAPES[k].some(([a, b]) => a === x && b === y);
      out += x || y ? dot(12.500 + x * 5, 12.500 + y * 5, on ? DEEP[k] : 'rgb(90 60 20 / .2)', on ? 2.100 : 0.900) : `<rect x="10" y="10" width="5" height="5" rx="1" fill="#4a1c14"/>`;
    }
  return svg(out, '0 0 25 25');
};
/** The reach of a talisman where it hangs now: the nine places of the house. */
export const local = (place: number, k: Kind): string =>
  svg(Array.from({ length: 9 }, (_, i) => dot(3 + (i % 3) * 6, 3 + Math.floor(i / 3) * 6, reach(place, k).includes(i) ? DEEP[k] : 'rgb(90 60 20 / .25)', reach(place, k).includes(i) ? 2.400 : 1.300)).join(''), '0 0 18 18');

/** A wisp of 액: dark smoke with the glow of its luck. */
export const smudge = (k: Kind, big: boolean): string =>
  svg(`<path d="M12 1c3 3 1 4 4 6 5 2 6 7 4 11-2 4-13 5-16 1C1 15 3 9 7 8c3-1 2-4 5-7z" fill="#17142b" stroke="${COLOURS[k]}" stroke-width="${big ? 2.600 : 1.700}"/><g transform="translate(6.500 9) scale(.46)"><path fill="${COLOURS[k]}" fill-rule="evenodd" d="${GLYPHS[k]}"/></g>`, '0 0 24 24');

export const LANTERN = svg('<circle class="halo" cx="20" cy="26" r="20"/><path d="M20 0v11" stroke="#6d5140" stroke-width="1.500"/><rect x="14" y="10" width="12" height="4" rx="1" fill="#6d5140"/><ellipse class="pane" cx="20" cy="25" rx="13" ry="12.500"/><path d="M20 13v24M12 15.500c-3 6-3 13 0 19M28 15.500c3 6 3 13 0 19" stroke="#5a1c1c" stroke-width="1" fill="none"/><rect x="14" y="36" width="12" height="3.500" rx="1" fill="#6d5140"/><path class="tail" d="M20 39.500v8" stroke-width="2"/>', '0 0 40 48');
export const SOUND = svg('<path d="M4 9h4l5-4.500v15L8 15H4z"/><path class="on" d="M16 8.500c2 2 2 5 0 7M18.500 6c3.500 3.500 3.500 8.500 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');

/** A shield kite: paper rectangle, round hole, coloured brow. */
export const KITE = svg(
  '<path d="M6 4h48v64H6z" fill="#f7f0dd"/><path d="M6 4h48v13c-16-8-32-8-48 0z" fill="#cf3a30"/><path d="M6 68h48V57c-16 7-32 7-48 0z" fill="#2f62b5"/><circle cx="30" cy="36" r="10" fill="none" stroke="#1c1a2e" stroke-width="3"/><path d="M6 4l48 64M54 4L6 68M30 4v64" stroke="#8a7a55" stroke-width="1"/><circle cx="30" cy="36" r="8.500" fill="#2a2752"/><path d="M8 68c-3 10 2 16-2 26M52 68c3 10-2 16 2 26" stroke="#cf3a30" stroke-width="2.500" fill="none"/>',
  '0 0 60 96',
);

/** The house on a 300×300 field. The nine places cover x 12–288, y 60–282, in rows of 74. */
const bay = (x: number): string => {
  const window = [0, 1, 2, 3, 4].map((i) => `M${x + 14 + i * 16} 143v54`).join('') + [0, 1, 2].map((i) => `M${x + 6} ${152 + i * 18}h80`).join('');
  const door = [0, 1, 2].map((i) => `M${x + 14 + i * 10} 216v44M${x + 58 + i * 10} 216v44`).join('') + [0, 1, 2, 3].map((i) => `M${x + 6} ${222 + i * 11}h37M${x + 49} ${222 + i * 11}h37`).join('');
  return `<rect class="pane" x="${x + 6}" y="142" width="80" height="55"/><path d="${window}" stroke="#4b2f24" stroke-width="1.500"/><rect x="${x + 6}" y="142" width="80" height="55" fill="none" stroke="#5d3a2b" stroke-width="3"/>
  <rect class="pane" x="${x + 6}" y="214" width="37" height="48"/><rect class="pane" x="${x + 49}" y="214" width="37" height="48"/><path d="${door}" stroke="#4b2f24" stroke-width="1.300"/>
  <path d="M${x + 6} 213h37v66h-37zM${x + 49} 213h37v66h-37zM${x + 6} 262h37M${x + 49} 262h37" fill="none" stroke="#5d3a2b" stroke-width="3"/><path d="M${x + 7.500} 263.500h34v14h-34zM${x + 50.500} 263.500h34v14h-34z" fill="#6d4836"/>`;
};
let tiles = '';
for (let x = -4; x <= 304; x += 14) tiles += `M${(150 + (x - 150) * 0.66).toFixed(1)} 8Q${(150 + (x - 150) * 0.78).toFixed(1)} 40 ${x} 62`;
let rafters = '';
for (let x = 20; x <= 284; x += 12) rafters += `<circle cx="${x}" cy="73" r="4" fill="#8a5a3c" stroke="#3c221a" stroke-width="1.500"/>`;
export const HOUSE = `<svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
  <path d="M2 284h296v16H2z" fill="#4a4766"/><path d="M2 291h296M40 284v7M120 284v7M210 284v7M80 291v9M170 291v9M255 291v9" stroke="#383553" stroke-width="1.500"/>
  <rect x="10" y="60" width="280" height="224" fill="#5e4a45"/>
  <path d="M10 82h280v52H10z" fill="#7a665c"/><path d="M10 86h280M10 134h280M10 206h280" stroke="#4b2f24" stroke-width="5"/>
  ${bay(12)}${bay(104)}${bay(196)}${rafters}
  <path d="M12 66v218M104 66v218M196 66v218M288 66v218" stroke="#5d3a2b" stroke-width="9"/><path d="M10 66v218M102 66v218M194 66v218M286 66v218" stroke="#7c503b" stroke-width="2"/>
  <path d="M52 4H248Q262 42 306 56Q308 64 298 68Q150 78 2 68Q-8 64-6 56Q38 42 52 4Z" fill="#343357"/>
  <path d="${tiles}" stroke="#25243f" stroke-width="3" fill="none"/>
  <path d="M-6 56Q150 74 306 56Q308 65 298 69Q150 80 2 69Q-8 65-6 56Z" fill="#565684"/>
  <path d="M46 0Q150 8 254 0L252 11Q150 18 48 11Z" fill="#6a6a9b"/>
</svg>`;
