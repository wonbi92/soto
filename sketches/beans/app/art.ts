import type { Coming, Key } from '../core/types';
import { COLS } from '../core/wave';

export const COLOURS = ['#ff86ad', '#ffb13b', '#62a6ff', '#8fd64c', '#b78dff'];
const svg = (body: string, box = '0 0 24 24', more = ''): string => `<svg viewBox="${box}" aria-hidden="true"${more}>${body}</svg>`;

/** One glyph per luck, so colours also differ by shape. */
export const GLYPHS = [
  'M12 20.500S3.500 15 3.500 8.900A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.200c0 6.100-8.500 11.600-8.500 11.600z',
  'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.300 8.300h7.400v7.400H8.300z',
  'M2.500 5.200c3.300-1.300 6.500-1 8.700.9v13.700c-2.200-1.800-5.400-2.100-8.700-.8zM21.500 5.200c-3.300-1.300-6.500-1-8.700.9v13.700c2.200-1.800 5.400-2.100 8.700-.8z',
  'M21 3C10 3 3.500 7.500 3.500 14.500c0 1.700.4 3.200 1.200 4.600C7 13.500 11 10 16 8.200 11.500 11.300 8.500 15 7 20.300 15.500 22.500 21 15.500 21 3z',
  'M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z',
];
export const icon = (luck: number): string => svg(`<path fill-rule="evenodd" d="${GLYPHS[luck]}"/>`);
export const RESTART = svg('<path d="M5.500 8.500A8 8 0 1 1 4 13" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/><path d="M4.500 3.500v6h6z"/>');
export const SOUND = svg('<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="on" d="M15 9c1.700 1.600 1.700 4.400 0 6M17.500 6.500c3.200 3 3.200 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="off" d="M15.500 9.500l5 5M20.500 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');

/** What the beans do, on a field of 48×40. */
export function pictogram(key: Key): string {
  const a = COLOURS[Number(key[0] ?? 1)]!;
  const b = COLOURS[Number(key[1] ?? key[0] ?? 1)]!;
  const aek = (x: number, y: number, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6d6794"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#4a4570"/>`;
  const bean = (x: number, y: number, r = 2.6, c = a) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const line = (d: string, c = a, w = 1.8, dash = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const hop = 'M4 12Q10 14 14 35Q22 4 32 35Q37 18 44 14';
  const roof = line('M3 38Q24 34 45 38', '#8a86b8', 2);
  const one: Record<string, string> = {
    '': line('M24 38V24', '#c9b8a0', 1.8, '2 3') + aek(24, 12) + bean(24, 21, 2.6, '#c9b8a0'),
    '0': line('M24 38V26', a, 1.6, '2 3') + aek(24, 20) + aek(11, 8) + aek(37, 8) + aek(11, 33) + aek(37, 33) + line('M21 17l-3-1-1-3-3-2M27 17l3-1 1-3 3-2M21 23l-3 1-1 3-3 2M27 23l3 1 1 3 3 2', a),
    '1': line('M24 38V24', a, 1.8, '2 3') + aek(24, 16) + line('M21 23L9 32M27 23l12 9') + bean(9, 32, 3.4) + bean(39, 32, 3.4),
    '2': aek(24, 30) + aek(24, 19) + aek(24, 8) + line('M24 39V4M20 8l4-5 4 5', a, 2.4),
    '3': roof + aek(23, 8) + line(hop, a, 1.8, '3 3') + bean(44, 14, 3.4),
    '4': aek(24, 20) + aek(12, 20) + aek(36, 20) + aek(24, 7) + aek(24, 33) + `<circle cx="24" cy="20" r="14" fill="none" stroke="${a}" stroke-width="2.400"/>`,
    '01': aek(12, 9) + aek(30, 7) + aek(40, 15) + `<circle cx="22" cy="24" r="10.500" fill="${a}"/><path d="M14 30a10.500 10.500 0 0 0 18-3" fill="none" stroke="${b}" stroke-width="3"/>`,
    '02': aek(9, 28) + aek(24, 9) + aek(40, 27) + line('M9 28Q8 8 24 9T40 27', a, 2, '3 3') + `<path d="M34 16l8 2-6 5z" fill="${b}"/><path d="M14 12l4 1-3 3z" fill="${b}"/>`,
    '03': line('M7 30L17 11 28 24 40 8', b, 1.6) + [[7, 30], [17, 11], [28, 24], [40, 8]].map(([x, y]) => `<path d="M${x} ${y! - 5}l1.400 3.600 3.600 1.400-3.600 1.400-1.400 3.600-1.400-3.600-3.600-1.400 3.600-1.400z" fill="${a}"/>`).join(''),
    '04': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const t = (i * Math.PI) / 5; const [x, y] = [Math.sin(t), Math.cos(t)]; return line(`M${(24 + x * 6).toFixed(1)} ${(20 + y * 6).toFixed(1)}l${(x * 7).toFixed(1)} ${(y * 7).toFixed(1)}`, i % 2 ? b : a, 2) + bean(24 + x * 17, 20 + y * 17, 1.8, i % 2 ? a : b); }).join(''),
    '12': aek(8, 20) + aek(40, 20) + aek(24, 6) + aek(24, 34) + line('M2 20h44', a, 3.4) + line('M24 1v38', b, 2.4) + aek(24, 20, 5),
    '13': aek(9, 30) + aek(9, 15) + aek(24, 15) + aek(39, 15) + line('M9 36C2 28 14 24 9 15S20 8 24 15s14 6 16-4', b, 2.6) + `<path d="M16 9c4-3 6-1 6 2-3 1-5 1-6-2zM30 20c4 0 5 2 4 5-3 0-5-2-4-5z" fill="${a}"/>`,
    '14': aek(24, 32) + aek(24, 20) + aek(24, 8) + `<path d="M27 0L17 18h6l-4 21 13-24h-7l6-15z" fill="${a}"/>` + bean(11, 27, 2.4) + bean(38, 32, 2.4) + bean(37, 9, 2.4, b),
    '23': line('M24 39V6', a, 1.6, '2 3') + bean(24, 36, 2.4, b) + bean(24, 28, 4.2, b) + `<circle cx="24" cy="13" r="9" fill="${b}"/>` + line('M24 18V8M20 12l4-5 4 5', '#1d1a3b', 1.8),
    '24': line('M24 39V12', a, 2.4) + aek(24, 32) + aek(24, 22) + `<path d="M4 4a20 17 0 0 0 40 0" fill="none" stroke="${b}" stroke-width="2.600"/><path d="M13 4a11 9 0 0 0 22 0" fill="none" stroke="${a}" stroke-width="2"/>`,
    '34': roof + line(hop, a, 1.6, '3 3') + `<circle cx="23" cy="13" r="7" fill="none" stroke="${b}" stroke-width="2.200"/><circle cx="42" cy="13" r="5" fill="none" stroke="${b}" stroke-width="2.200"/>` + bean(23, 13),
  };
  return svg(one[key] ?? one[key[0]!]!, '0 0 48 40');
}

/** Rows of 액 seen from far away. */
export function sky(rows: (Coming | null)[][], bad: number[] = [], house = false): string {
  const h = rows.length;
  const marks = rows.flatMap((r, y) => r.flatMap((t, x) => (t ? [`<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="${(1.6 + 3.2 * Math.min(1, Math.sqrt(t.hp / 60))).toFixed(1)}" fill="${COLOURS[t.luck]}" fill-opacity=".9" stroke="#0e0d1f" stroke-width=".6"/>`] : [])));
  const lit = bad.map((x) => `<rect x="${x * 10}" y="0" width="10" height="${h * 10}" fill="#ff5a4a" fill-opacity=".3"/>`).join('');
  const roof = house ? `<path d="M2 ${h * 10 + 9}Q12 ${h * 10 + 6} 18 ${h * 10 + 1}h34q6 5 16 8z" fill="#565684"/>` : '';
  return svg(lit + roof + marks.join(''), `0 0 ${COLS * 10} ${h * 10 + (house ? 10 : 0)}`);
}

/** A shield kite: paper rectangle, round hole, coloured brow. */
export const KITE = svg(
  '<path d="M6 4h48v64H6z" fill="#f7f0dd"/><path d="M6 4h48v13c-16-8-32-8-48 0z" fill="#cf3a30"/><path d="M6 68h48V57c-16 7-32 7-48 0z" fill="#2f62b5"/><path d="M6 4l48 64M54 4L6 68M30 4v64" stroke="#8a7a55" stroke-width="1"/><circle cx="30" cy="36" r="9.500" fill="#2a2752" stroke="#1c1a2e" stroke-width="3"/><path d="M8 68c-3 10 2 16-2 26M52 68c3 10-2 16 2 26" stroke="#cf3a30" stroke-width="2.500" fill="none"/>',
  '0 0 60 96',
);

let tiles = '';
for (let x = 8; x <= 352; x += 13) tiles += `M${(180 + (x - 180) * 0.62).toFixed(1)} 8Q${(180 + (x - 180) * 0.76).toFixed(1)} 34 ${x} 54`;
const post = (x: number) => `<path d="M${x} 58v112" stroke="#5d3a2b" stroke-width="8"/>`;
const pane = (x: number, w: number) => {
  let d = '';
  for (let i = 1; i < 3; i++) d += `M${x + (w * i) / 3} 78v90`;
  for (let i = 1; i < 6; i++) d += `M${x} ${78 + 15 * i}h${w}`;
  return `<rect class="paper" x="${x}" y="78" width="${w}" height="90"/><path d="${d}" stroke="#4b2f24" stroke-width="1.500" fill="none"/>`;
};
/** The house, 360 wide. Talismans hang on the two walls left and right of the door. */
export const HOUSE = svg(
  `<path d="M0 176h360v30H0z" fill="#23203f"/><rect x="8" y="170" width="344" height="14" rx="2" fill="#4a4766"/><path d="M8 177h344M60 170v7M150 170v7M240 170v7M320 170v7M100 177v7M200 177v7M290 177v7" stroke="#383553" stroke-width="1.500"/>
  <rect x="20" y="54" width="320" height="116" fill="#6b5b58"/><path d="M20 66h320" stroke="#4b2f24" stroke-width="5"/>
  <ellipse class="halo" cx="180" cy="124" rx="70" ry="66" fill="#ffb950"/>
  ${pane(151, 28)}${pane(181, 28)}<path d="M180 76v94" stroke="#5d3a2b" stroke-width="3"/>
  ${[24, 144, 216, 336].map(post).join('')}
  <path d="M74 4H286Q302 34 356 50Q359 56 348 60Q180 70 12 60Q1 56 4 50Q58 34 74 4Z" fill="#343357"/><path d="${tiles}" stroke="#25243f" stroke-width="3" fill="none"/>
  <path d="M4 50Q180 66 356 50Q358 57 346 62Q180 72 14 62Q2 57 4 50Z" fill="#565684"/><path d="M66 0Q180 9 294 0L292 9Q180 17 68 9Z" fill="#6a6a9b"/>`,
  '0 0 360 200',
  ' preserveAspectRatio="none"',
);
