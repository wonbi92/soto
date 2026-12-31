import { SPECS, type Kind, type Luck } from '../core';
import { svg } from './svg';

/** One glyph per luck, so that lucks also differ by shape: heart, coin, book, leaf, shield. */
export const GLYPHS: readonly string[] = [
  'M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z',
  'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z',
  'M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z',
  'M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z',
  'M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z',
];
export const icon = (l: Luck): string => svg(`<path fill="${COLOURS[l]}" fill-rule="evenodd" d="${GLYPHS[l]}"/>`);
export const COLOURS = ['#ff86ad', '#ffab3d', '#62a8ff', '#8fd04c', '#b78cff'] as const;
const PAPER = ['#ffe3ec', '#ffeccb', '#dcebff', '#e4f5cf', '#ebe0ff'] as const;

const beans = [[17, 19, -25], [32, 22, 30], [22, 33, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="8.500" ry="6.300" fill="#b3242c"/><ellipse cx="-2" cy="-2.500" rx="3" ry="1.500" fill="#e8737a"/><path d="M-3.500 2.500h7" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/></g>`).join('');
const leaf = (x: number, y: number, r: number, fill: string): string => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C6-8 18-9 26 0 18 9 6 8 0 0z" fill="${fill}" stroke="#2f6b1c" stroke-width="1"/>`;
const coin = (x: number, y: number, r: number): string => `<g transform="translate(${x} ${y}) scale(${r / 15})"><circle r="15" fill="#e2a12c" stroke="#8a5a10" stroke-width="2"/><circle r="11" fill="none" stroke="#fbd77c" stroke-width="1.500"/><path d="M-4.500-4.500h9v9h-9z" fill="#5a3a10"/></g>`;
const petals = (n: number, r: number, w: number, fill: string): string => Array.from({ length: n }, (_, i) => `<ellipse transform="rotate(${(360 / n) * i}) translate(0 ${-r})" rx="${w}" ry="${r * 0.75}" fill="${fill}"/>`).join('');
const rays = (n: number, a: number, b: number, colours: readonly string[]): string => Array.from({ length: n }, (_, i) => `<path transform="rotate(${(360 / n) * i})" d="M0 ${-a}V${-b}" stroke="${colours[i % colours.length]}" stroke-width="3.500" stroke-linecap="round"/><circle transform="rotate(${(360 / n) * i}) translate(0 ${-b - 4})" r="2.300" fill="${colours[i % colours.length]}"/>`).join('');

/** Pictograms, drawn on the item's own shape with 48 units to a cell. Our own simple drawings. */
const PICTURES: Record<Kind, string> = {
  bean: beans,
  mugwort: `${leaf(46, 24, -28, '#6fae3f')}${leaf(46, 24, 28, '#6fae3f')}${leaf(48, 24, 0, '#8ccb52')}${leaf(60, 16, -18, '#8ccb52')}${leaf(60, 32, 18, '#5c9a33')}<path d="M14 18l32 4v5l-32 4z" fill="#7a9a4a"/><path d="M36 17v15M41 17v15" stroke="#cf3a30" stroke-width="3.500" stroke-linecap="round"/>`,
  brush: '<path d="M20 8h8v46h-8z" fill="#a5713f"/><path d="M20 8h3v46h-3z" fill="#c99058"/><path d="M18.500 50h11v9h-11z" fill="#2a6fd0"/><path d="M17 59h14c2 9-3 15-7 24-4-9-9-15-7-24z" fill="#f4efe2"/><path d="M19 70c1 5 3 8 5 13 2-5 4-8 5-13-3 2-7 2-10 0z" fill="#1c1a2e"/><path d="M24 8V3" stroke="#cf3a30" stroke-width="2.500"/>',
  bell: '<path d="M24 13c-7-9-15-6-13-1 1 4 8 4 13 1 5 3 12 3 13-1 2-5-6-8-13 1z" fill="#e8487f"/><circle cx="24" cy="28" r="12.500" fill="#f2c14a" stroke="#946312" stroke-width="2"/><path d="M12 27h24" stroke="#946312" stroke-width="2"/><path d="M24 31v8" stroke="#5a3a10" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="2.600" fill="#5a3a10"/><path d="M17 21c1-2 3-3 5-3" stroke="#fff3c4" stroke-width="2" fill="none" stroke-linecap="round"/>',
  coin: coin(24, 24, 15),
  salt: '<path d="M9 25c4-3 8-13 15-13s11 10 15 13z" fill="#fff" stroke="#b9c3cf" stroke-width="1.200"/><path d="M18 20h.1M24 17h.1M28 21h.1M22 22h.1" stroke="#9fb0c4" stroke-width="2.500" stroke-linecap="round"/><path d="M6 25h36c0 9-6 14-12 14H18C12 39 6 34 6 25z" fill="#8a5a3c"/><path d="M6 25h36v3H6z" fill="#b07a52"/>',
  fan: `<path d="M22 74L22 24A50 50 0 0 1 72 74z" fill="#f2779f"/><path d="M22 74L22 24A50 50 0 0 1 41 28zM22 74L57 39A50 50 0 0 1 68 55z" fill="#ffd3e0"/><path d="M22 74V24M22 74l19-46M22 74l35-35M22 74l46-19M22 74h50" stroke="#8a3f5a" stroke-width="1.800"/><circle cx="22" cy="74" r="5" fill="#8a3f5a"/><path d="M22 78c-4 4 2 7-2 12" stroke="#cf3a30" stroke-width="2.500" fill="none"/>`,
  strainer: '<path d="M44 8h8v28h-8z" fill="#a87a36"/><path d="M48 26c14 4 32 20 34 40-8 18-60 18-68 0 2-20 20-36 34-40z" fill="#e5bd6a" stroke="#8f6424" stroke-width="3"/><path d="M48 28v51M38 32c-6 12-9 28-7 45M58 32c6 12 9 28 7 45M28 40c-5 9-7 20-6 32M68 40c5 9 7 20 6 32M24 46c14 6 34 6 48 0M18 56c18 8 42 8 60 0M15 66c20 9 46 9 66 0" stroke="#a87a36" stroke-width="2" fill="none"/><path d="M42 30h12" stroke="#cf3a30" stroke-width="4" stroke-linecap="round"/>',
  firework: `<g transform="translate(24 32)">${rays(9, 6, 14, ['#ff5f8f', '#ffb52e', '#a06bff'])}<circle r="4" fill="#fff3c4"/></g><path d="M24 54c-3 8 3 10 0 18" stroke="#ffb52e" stroke-width="2.500" fill="none" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M19 74h10v14H19z" fill="#cf3a30"/>`,
  moneybolt: `${coin(17, 20, 11)}${coin(32, 34, 11)}<path d="M29 40L13 64h9l-5 22 18-28h-10z" fill="#ffd23e" stroke="#8a5a10" stroke-width="2" stroke-linejoin="round"/>`,
  honours: '<path d="M26 62C24 40 14 26 22 8M30 62C34 44 26 28 34 16" stroke="#4f8f1c" stroke-width="2.500" fill="none"/><g fill="#ff7aa5"><circle cx="22" cy="9" r="5"/><circle cx="17" cy="26" r="5"/><circle cx="35" cy="17" r="4.500"/></g><g fill="#ffb52e"><circle cx="28" cy="34" r="4.500"/><circle cx="22" cy="44" r="4.500"/></g><path d="M22 60c0-6 34-8 38 6v10H22z" fill="#1f1d33"/><path d="M12 74c14 6 58 6 72-3-3 13-62 17-72 3z" fill="#2c2948"/><path d="M22 70h38" stroke="#62a8ff" stroke-width="3"/>',
  longevity: '<path d="M36 7h24l24 12 7 15-15 6-6-9v11H26V31l-6 9-15-6 7-15z" fill="#79b83c" stroke="#3c6f17" stroke-width="2" stroke-linejoin="round"/><path d="M40 7l8 13 8-13M48 20v22" stroke="#fff" stroke-width="3.500" fill="none"/><path d="M48 24c8 2 9 8 7 14" stroke="#8a5bdc" stroke-width="4" fill="none"/><path d="M7 32l14 6M89 32l-14 6" stroke="#ffb52e" stroke-width="3"/>',
  bundle: '<path d="M24 17c12 0 17 8 17 15 0 6-7 9-17 9S7 38 7 32c0-7 5-15 17-15z" fill="#ff86ad"/><path d="M24 17c4 6 5 17 3 24h-6c-2-7-1-18 3-24z" fill="#ffb52e"/><path d="M24 18C16 5 8 8 10 13c1 4 8 5 14 5 6 0 13-1 14-5 2-5-6-8-14 5z" fill="#ffb52e" stroke="#a8620f" stroke-width="1.500"/><circle cx="24" cy="17.500" r="3.500" fill="#d6447a"/>',
  starflower: `<g transform="translate(24 24)"><circle r="19" fill="#fff3b0" opacity=".7"/>${petals(5, 9, 6, '#ff86ad')}${petals(5, 5, 3, '#ffd3e0')}<circle r="4.500" fill="#8fd04c"/></g>`,
};

const cells = (kind: Kind, inset: number, r: number): string => {
  const { shape } = SPECS[kind];
  const has = (x: number, y: number): boolean => shape.some(([a, b]) => a === x && b === y);
  const w = 48 - inset * 2;
  return shape
    .map(([x, y]) => {
      const X = x * 48 + inset;
      const Y = y * 48 + inset;
      const right = has(x + 1, y);
      const down = has(x, y + 1);
      return `<rect x="${X}" y="${Y}" width="${w}" height="${w}" rx="${r}"/>${right ? `<path d="M${X + r} ${Y}h48v${w}h-48z"/>` : ''}${down ? `<path d="M${X} ${Y + r}h${w}v48h-${w}z"/>` : ''}${right && down && has(x + 1, y + 1) ? `<path d="M${X + r} ${Y + r}h48v48h-48z"/>` : ''}`;
    })
    .join('');
};
export const extent = (kind: Kind): [number, number] => [Math.max(...SPECS[kind].shape.map((c) => c[0])) + 1, Math.max(...SPECS[kind].shape.map((c) => c[1])) + 1];

/** The whole item: a paper tile in the colour of its luck, brighter with strength. A fused one carries both colours. */
export function tile(kind: Kind, lv: number): string {
  const [w, h] = extent(kind);
  const [a, b = a] = SPECS[kind].lucks;
  const id = `g${kind}`;
  const paint = (list: readonly string[]): string => `<stop offset=".35" stop-color="${list[a!]}"/><stop offset=".65" stop-color="${list[b!]}"/>`;
  const rim = lv === 1 ? 2.500 : lv === 2 ? 4 : 5;
  return svg(
    `<defs><linearGradient id="${id}e" x2="1" y2="1">${paint(COLOURS)}</linearGradient><linearGradient id="${id}p" x2="1" y2="1">${paint(PAPER)}</linearGradient></defs>` +
      (lv > 1 ? `<g fill="${lv > 2 ? '#fff' : '#ffe27a'}">${cells(kind, 0.300, 11)}</g>` : '') +
      `<g fill="url(#${id}e)">${cells(kind, lv > 1 ? 2.200 : 1.500, 10)}</g><g fill="${lv > 1 ? '#fffbe2' : `url(#${id}p)`}">${cells(kind, rim + 2, 7)}</g><g transform="${h === 1 ? `translate(${w * 3.400} -.5) scale(.86)` : 'translate(0 -3)'}">${PICTURES[kind]}</g>`,
    `0 0 ${w * 48} ${h * 48}`,
  );
}

const white = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
export const SIGNS = {
  hit: svg('<path fill="currentColor" d="M12 1l2.500 6.500L21 5l-2.500 6 5 3-6 1.500 1 7-6-4-5.500 4 .500-6.500L1 14l5-3.500L3.500 5l6 2z"/>'),
  shield: svg(`<path fill="currentColor" d="${GLYPHS[4]}"/>`),
  counter: svg(`<path ${white} d="M20 19v-6a5 5 0 0 0-5-5H4M9 3L4 8l5 5"/>`),
  stun: svg('<path fill="currentColor" d="M5 4h5v16H5zM14 4h5v16h-5z"/>'),
  slow: svg(`<path ${white} d="M6 3h12M6 21h12M7 3c0 8 10 10 10 18M17 3c0 8-10 10-10 18"/>`),
  weaken: svg(`<path ${white} d="M12 3v17M5 13l7 7 7-7"/>`),
  power: svg(`<path ${white} d="M12 21V4M5 11l7-7 7 7"/>`),
  speed: svg(`<path ${white} d="M4 5l7 7-7 7M13 5l7 7-7 7"/>`),
  moon: svg('<path fill="currentColor" d="M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z"/>'),
} as const;

/** The 액: a smudge of dark smoke. No face, no limbs; traits change its edge and its colour. */
export const smudge = (tint: string, trait: { shell?: boolean; cap?: boolean; grow?: boolean }): string =>
  svg(
    `<defs><radialGradient id="soot" cx=".45" cy=".4"><stop offset="0" stop-color="${tint}"/><stop offset=".55" stop-color="#2a2147"/><stop offset="1" stop-color="#0c0a18"/></radialGradient></defs>
    <g class="wisps" fill="#0c0a18" opacity="${trait.cap ? 0.450 : 0.800}"><circle cx="30" cy="86" r="17"/><circle cx="128" cy="84" r="19"/><circle cx="52" cy="28" r="14"/><circle cx="112" cy="26" r="17"/><circle cx="16" cy="58" r="10"/><circle cx="146" cy="52" r="11"/></g>
    <path class="body" d="M80 6c14-4 22 10 34 12 18 2 26 18 22 32 10 14 2 34-16 38-8 14-28 20-42 12-16 8-36 2-42-14-16-6-20-26-10-38-2-18 12-32 28-32 6-8 16-14 26-10z" fill="url(#soot)" opacity="${trait.cap ? 0.700 : 1}"/>
    <path class="curl" d="M58 62c0-18 26-26 38-12 9 11 0 27-14 25-10-2-12-14-3-18" fill="none" stroke="${tint}" stroke-width="5" stroke-linecap="round" opacity=".85"/>${trait.grow ? `<path d="M34 40c-8 8-8 20-2 28M124 36c10 8 12 22 4 32" fill="none" stroke="${tint}" stroke-width="4" stroke-linecap="round"/>` : ''}${
      trait.shell ? '<path d="M80 1c40-6 66 24 62 54-4 32-34 52-64 50C42 104 14 82 16 50 18 22 48-2 80 1z" fill="none" stroke="#aab4cc" stroke-width="6" stroke-dasharray="30 5"/>' : ''
    }`,
    '0 0 160 110',
  );
export const HAND = svg('<path d="M18 4c4 0 5 3 5 6v14l12 3c5 1 7 4 6 9l-2 12c-1 5-4 7-8 7H20c-4 0-6-2-8-5L4 38c-2-4 2-7 6-5l4 3V10c0-3 1-6 4-6z" fill="#fff" stroke="#2a2548" stroke-width="2.500" stroke-linejoin="round"/>', '0 0 44 58');
export const LANTERN = svg('<circle class="halo" cx="20" cy="26" r="20"/><path d="M20 0v11" stroke="#6d5140" stroke-width="1.500"/><rect x="14" y="10" width="12" height="4" rx="1" fill="#6d5140"/><ellipse class="pane" cx="20" cy="25" rx="13" ry="12.500"/><path d="M20 13v24M12 15.500c-3 6-3 13 0 19M28 15.500c3 6 3 13 0 19" stroke="#5a1c1c" stroke-width="1" fill="none"/><rect x="14" y="36" width="12" height="3.500" rx="1" fill="#6d5140"/><path class="tail" d="M20 39.500v8" stroke-width="2"/>', '0 0 40 48');
/** The eaves of the house, with room under them for the lantern. */
export const EAVES = svg('<path d="M0 6Q14 4 34 2H326Q346 4 360 6V16Q180 30 0 16z" fill="#343357"/><path d="M0 14Q180 28 360 14V20Q180 34 0 20z" fill="#6a6a9b"/><path d="'+Array.from({ length: 19 }, (_, i) => `M${i * 20} 4V${(15 + 10 * (1 - ((i - 9) / 9) ** 2) * 0.700).toFixed(1)}`).join('')+'" stroke="#22213c" stroke-width="3"/>', '0 0 360 34', ' preserveAspectRatio="none"');
export const SOUND = svg('<path d="M4 9h4l5-4.500v15L8 15H4z"/><path class="on" d="M16 8.500c2 2 2 5 0 7M18.500 6c3.500 3.500 3.500 8.500 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
