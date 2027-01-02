import { svg } from './svg';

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
