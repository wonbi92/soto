import { SHAPES, type Kind } from '../core';

const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

/** One glyph per luck, so colours also differ by shape. */
export const KIND_ICONS: readonly string[] = [
  svg('<path d="M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z"/>'),
  svg('<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z"/>'),
  svg('<path d="M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z"/>'),
  svg('<path d="M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z"/>'),
  svg('<path d="M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z"/>'),
];

export const HAND = svg('<path d="M9 11V4.500a1.700 1.700 0 0 1 3.400 0V10l5.200 1c1.500.3 2.400 1.500 2.200 3l-.8 5c-.3 1.800-1.500 3-3.300 3h-3.500c-1.200 0-2.200-.5-3-1.400L4.600 15.600c-.6-.8-.5-1.800.2-2.400.7-.6 1.700-.5 2.300.1L9 15z" fill="#fff" stroke="#1c1a2e" stroke-width="1.300"/>');
export const SPEAKER = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const MUTED = svg('<path d="M4 9v6h4l5 4.500v-15L8 9z"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const RESTART = svg('<path d="M5.500 8.500A8 8 0 1 1 4 13" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/><path d="M4.500 3.500v6h6z"/>');
export const GEAR = svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/><circle cx="16" cy="7" r="2.700" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="8" cy="17" r="2.700" fill="none" stroke="currentColor" stroke-width="2.200"/>');
export const FLAME = svg('<path d="M12.500 1.500c1 4-4.500 6.500-5.800 11C5.500 17.500 8.500 22 12.300 22c4 0 7-3 6.700-7.200-.2-2.800-2-4.300-2.500-6.300-1 .8-1.600 1.700-1.700 3-2.300-2.500-1-6.500-2.300-10z"/>');
/** Three wisps: this talisman would have to wait. */
export const SMOKE = svg('<path d="M6 21c-3-3 2.500-5 0-8.500S7 7 5.500 4M12 21c-3-3.500 2.500-6 0-10s1.500-5 .5-8M18.500 21c-3-3 2.500-5 0-8.500S19.500 7 18 4" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>');
/** An invented brush flourish: a roof stroke over a drop. Not a copy of any real talisman. */
export const BRUSH = svg('<path d="M4 7c6-4 26-4 32 0M20 4v7M12 11c3 2 13 2 16 0" fill="none" stroke="#b3261e" stroke-width="2.600" stroke-linecap="round"/>', '0 0 40 14');

const COLOURS = ['#d6447a', '#c9720c', '#2a6fd0', '#4f8f1c', '#7a48cc'];
/** Where a fire reaches, on a 5×5 field around the tag it takes off. Two lucks are drawn in their own colours. */
export const pictogram = (kinds: readonly Kind[]): string => {
  const box = (x: number, y: number, fill: string, r = 1.1) => `<rect x="${10.4 + x * 5}" y="${10.4 + y * 5}" width="4.300" height="4.300" rx="${r}" fill="${fill}"/>`;
  return svg(kinds.flatMap((k) => SHAPES[k].map(([x, y]) => box(x, y, COLOURS[k]!))).join('') + box(0, 0, '#5a1410', 2.2), '0 0 25 25');
};

export const MAGPIE = svg(
  '<path d="M4 30c10-2 18-6 24-14l7 5C30 31 18 35 4 30z" fill="#1d2b55"/><path d="M24 17c2-9 9-14 17-12 6 1.500 9 6 8 12-1.500 9-9 14-17 13-6-.8-9-6-8-13z" fill="#15182b"/><path d="M30 20c5-2 12-1 17 1-2 7-8 11-14 9-4-1-5-6-3-10z" fill="#f4f1e8"/><circle cx="43" cy="10.500" r="1.700" fill="#fff"/><path d="M49 10l9 2-9 3.500z" fill="#3a3f5c"/><path d="M34 30v6M40 29v7" stroke="#3a3f5c" stroke-width="2" stroke-linecap="round"/>',
  '0 0 60 38',
);

/** A shield kite: paper rectangle, round hole, coloured brow. */
export const KITE = svg(
  '<path d="M6 4h48v64H6z" fill="#f7f0dd"/><path d="M6 4h48v13c-16-8-32-8-48 0z" fill="#cf3a30"/><path d="M6 68h48V57c-16 7-32 7-48 0z" fill="#2f62b5"/><circle cx="30" cy="36" r="10" fill="none" stroke="#1c1a2e" stroke-width="3"/><path d="M6 4l48 64M54 4L6 68M30 4v64" stroke="#8a7a55" stroke-width="1"/><circle cx="30" cy="36" r="8.500" fill="#2a2752"/><path d="M8 68c-3 10 2 16-2 26M52 68c3 10-2 16 2 26" stroke="#cf3a30" stroke-width="2.500" fill="none"/>',
  '0 0 60 96',
);

const lattice = (x: number, y: number, w: number, h: number, n: number, m: number): string => {
  let d = '';
  for (let i = 1; i < n; i++) d += `M${(x + (w * i) / n).toFixed(1)} ${y}v${h}`;
  for (let i = 1; i < m; i++) d += `M${x} ${(y + (h * i) / m).toFixed(1)}h${w}`;
  return `<path d="${d}" stroke="#4b2f24" stroke-width="1" fill="none"/>`;
};
/** A papered window: dark until its light is on. */
const pane = (light: number, x: number, y: number, w: number, h: number, n: number, m: number): string =>
  `<g data-light="${light}"><rect class="halo" x="${x - 12}" y="${y - 12}" width="${w + 24}" height="${h + 24}"/><rect class="paper" x="${x}" y="${y}" width="${w}" height="${h}"/>${lattice(x, y, w, h, n, m)}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#5d3a2b" stroke-width="2"/></g>`;
const lantern = (light: number, x: number): string =>
  `<g data-light="${light}"><circle class="halo" cx="${x}" cy="54" r="22"/><path d="M${x} 37v8" stroke="#6d5140" stroke-width="1"/><rect x="${x - 3}" y="44" width="6" height="2.500" fill="#6d5140"/><ellipse class="paper red" cx="${x}" cy="54" rx="6" ry="8"/><path d="M${x} 46v16" stroke="#5a1c1c" stroke-width=".7"/><rect x="${x - 3}" y="61.500" width="6" height="2.500" fill="#6d5140"/><path d="M${x} 64v7" stroke="#c8402f" stroke-width="1.200"/></g>`;
const beads = (light: number, xs: number[]): string =>
  `<g data-light="${light}">${xs.map((x) => `<circle class="halo" cx="${x}" cy="41" r="7"/><circle class="paper" cx="${x}" cy="41" r="2"/>`).join('')}</g>`;

let tiles = '';
for (let x = 6; x <= 114; x += 6) tiles += `M${(60 + (x - 60) * 0.6).toFixed(1)} 7Q${(60 + (x - 60) * 0.74).toFixed(1)} 22 ${x} 35`;

/** The whole house on a 120×110 field; the tags of a level cover the same field. */
export const HOUSE = `<svg viewBox="-8 -6 136 122" aria-hidden="true" preserveAspectRatio="none">
  <defs><radialGradient id="halo"><stop offset=".3" stop-color="#ffb950" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="60" cy="112" rx="66" ry="5" fill="#0c0b1c"/>
  <g class="shade"><rect x="5" y="103" width="110" height="9" rx="1.500" fill="#4a4766"/><path d="M5 107.500h110M22 103v4.500M50 103v4.500M80 103v4.500M36 107.500v4.500M66 107.500v4.500M96 107.500v4.500" stroke="#383553" stroke-width="1"/>
  <rect x="10" y="34" width="100" height="70" fill="#75665f"/>
  <path d="M10 42h100M10 50h100M10 86h34M76 86h34" stroke="#4b2f24" stroke-width="3"/>
  <path d="M12 36v67M43 36v67M77 36v67M108 36v67" stroke="#5d3a2b" stroke-width="5"/></g>
  ${pane(7, 17, 53, 22, 6, 4, 1)}${pane(8, 81, 53, 22, 6, 4, 1)}
  ${pane(1, 17, 62, 22, 20, 4, 4)}${pane(2, 81, 62, 22, 20, 4, 4)}
  ${pane(5, 46.500, 53, 13, 48, 2, 6)}${pane(6, 60.500, 53, 13, 48, 2, 6)}
  <g class="shade"><path d="M27 0H93Q99 21 126 29Q127 33 122 36Q60 42-2 36Q-7 33-6 29Q21 21 27 0Z" fill="#343357"/>
  <path d="${tiles}" stroke="#25243f" stroke-width="1.600" fill="none"/>
  <path d="M-6 30Q60 40 126 30Q127 34 122 37Q60 43-2 37Q-7 34-6 30Z" fill="#565684"/>
  <path d="M24-3Q60 2 96-3L95 4Q60 8 25 4Z" fill="#6a6a9b"/></g>
  ${beads(9, [14, 24, 34, 44, 54])}${beads(10, [66, 76, 86, 96, 106])}
  ${lantern(3, 0.500)}${lantern(4, 119.500)}
  <g data-light="11"><ellipse class="halo" cx="60" cy="111" rx="62" ry="6"/><ellipse class="paper thin" cx="60" cy="112" rx="60" ry="2.500"/></g>
  <g data-light="12"><path class="halo line" d="M27-2Q60 3 93-2"/><path class="paper line" d="M26-4Q60 1 94-4"/></g>
</svg>`;
