import { type Active, type El, type Evo, type Kind, type Nature, type Reaction, type Thing, type Tool, type Trait, type Who } from '../core';
import { PIECES } from './now';
import { svg } from './svg';

export type Look = El | 'ice' | 'plain';
/** Each element: its colour, a lighter and a darker one. */
export const TINT: Record<Look, readonly [string, string, string]> = {
  plain: ['#c99a5b', '#f4e3c0', '#6b4526'],
  fire: ['#ff6a1f', '#ffd447', '#b3240c'],
  water: ['#2f8fe8', '#a6dcff', '#0f4f9e'],
  ice: ['#8fe3f5', '#ffffff', '#3a9cc0'],
  wind: ['#3fc09a', '#d3fbe8', '#14785c'],
  bolt: ['#ffc814', '#fff6b0', '#9a6400'],
};

const FLAME = 'M0 0C-17 0-22-14-16-27-13-21-10-20-8-22-12-36-3-48 6-56 3-44 10-40 14-31 15-34 15-37 14-41 23-30 25-17 19-8 15-2 8 0 0 0z';
const flame = (x: number, y: number, s: number, r = 0): string =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="${FLAME}" fill="#f0420e"/><path d="${FLAME}" transform="translate(0 -1) scale(.7)" fill="#ff9a1f"/><path d="${FLAME}" transform="translate(0 -2) scale(.4)" fill="#ffe873"/></g>`;
const DROP = 'M0-26C9-13 15-6 15 3A15 15 0 0 1-15 3C-15-6-9-13 0-26z';
const drop = (x: number, y: number, s: number): string => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${DROP}" fill="#2f8fe8" stroke="#d6f0ff" stroke-width="2.500"/><path d="M-8 4c0 5 3 8 7 9" fill="none" stroke="#c9ecff" stroke-width="3" stroke-linecap="round"/></g>`;
const crystal = (x: number, y: number, s: number, r: number): string => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-8 4L-6-26 0-40 7-24 8 4z" fill="#8fe3f5" stroke="#fff" stroke-width="2"/><path d="M0-38L0 3 7-24z" fill="#e8fbff"/></g>`;
const swirl = (x: number, y: number, s: number, flip = 1): string =>
  `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})" fill="none" stroke-linecap="round"><path d="M-34 8C-14 14 16 12 22-4 26-17 8-24 2-13-1-6 6-1 11-5M-26 20C-6 26 26 24 34 12" stroke="#0f6b52" stroke-width="10"/><path d="M-34 8C-14 14 16 12 22-4 26-17 8-24 2-13-1-6 6-1 11-5M-26 20C-6 26 26 24 34 12" stroke="#7df0c8" stroke-width="5.500"/></g>`;
const BOLT = 'M8-36L-16 4H-2L-9 34 17-8H3L15-36z';
export const bolt = (x: number, y: number, s: number, r = 0): string => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${BOLT}" fill="#ffd21c" stroke="#8a4b00" stroke-width="3" stroke-linejoin="round"/>`;

/** The element by itself, big and plain. */
const ALONE: Record<Exclude<Look, 'plain'>, string> = {
  fire: flame(48, 88, 1.35),
  water: drop(50, 57, 1.55),
  ice: crystal(50, 72, 1.25, 0) + crystal(34, 76, 0.9, -28) + crystal(66, 76, 0.9, 28),
  wind: swirl(49, 48, 1.2),
  bolt: bolt(50, 51, 1.18),
};
/** What an element looks like around a tool: some behind it, some in front. */
const BEHIND: Record<Exclude<Look, 'plain'>, string> = {
  fire: flame(24, 90, 0.95, -14) + flame(76, 90, 0.95, 14) + flame(50, 84, 1.42),
  water: '<circle cx="50" cy="52" r="41" fill="#2f8fe8" opacity=".5"/><path d="M8 52c9-9 14-9 21 0s14 9 21 0 14-9 21 0 14 9 21 0v10a42 38 0 0 1-84 0z" fill="#2f8fe8"/>',
  ice: [-60, -30, 0, 30, 60].map((r) => crystal(50 + r * 0.38, 66 - (60 - Math.abs(r)) * 0.12, 1.15, r)).join(''),
  wind: '<circle cx="50" cy="50" r="42" fill="#7df0c8" opacity=".4"/>' + swirl(38, 24, 0.95) + swirl(62, 70, 0.95, -1),
  bolt: `<circle cx="50" cy="50" r="42" fill="#ffe14a" opacity=".55"/>${bolt(17, 44, 0.85, 12)}${bolt(84, 44, 0.85, -8)}`,
};
const FRONT: Record<Exclude<Look, 'plain'>, string> = {
  fire: flame(30, 96, 0.42, -8) + flame(72, 95, 0.42, 8),
  water: drop(18, 34, 0.5) + drop(83, 30, 0.42) + drop(80, 82, 0.5),
  ice: crystal(20, 94, 0.55, -20) + crystal(80, 94, 0.55, 20),
  wind: '<path d="M10 84c16 8 40 8 56 0" fill="none" stroke="#d3fbe8" stroke-width="4" stroke-linecap="round"/>',
  bolt: bolt(70, 82, 0.5, 10),
};

/** The tools, in the colour of what is in them. Simple drawings of our own. */
function drawTool(tool: Tool, look: Look): string {
  const [main, light, dark] = TINT[look];
  const plain = look === 'plain';
  switch (tool) {
    case 'arrow':
      return `<g transform="rotate(24 50 50)"><path d="M50 22V92" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="M50 22V92" stroke="#8a5530" stroke-width="9" stroke-linecap="round"/><path d="M50 66L30 80V103L50 91 70 103V80z" fill="${plain ? '#d8402f' : main}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M50-10L76 38 50 28 24 38z" fill="${plain ? '#66718a' : dark}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M50-2V25L31 33z" fill="${plain ? '#b9c3d6' : light}"/></g>`;
    case 'salt':
      return `<path d="M18 56C28 48 36 20 50 20S72 48 82 56z" fill="${plain ? '#fff' : light}" stroke="${plain ? '#9fb0c8' : dark}" stroke-width="2.500"/><g fill="${plain ? '#a9bbd4' : main}">${[[44, 32], [55, 38], [38, 46], [50, 49], [63, 50], [50, 26], [30, 52], [70, 53]].map(([x, y]) => `<path d="M${x! - 3} ${y! - 3}h6v6h-6z"/>`).join('')}</g><path d="M12 56H88C88 76 74 86 62 87H38C26 86 12 76 12 56z" fill="#7b4a2c" stroke="#fff" stroke-width="2.500"/><path d="M13 57h74v6H13z" fill="#a8693f"/>`;
    case 'fan':
      return `<path d="M50 88L6 44A62 62 0 0 1 94 44z" fill="${plain ? '#f7ead0' : light}" stroke="${plain ? '#a5713f' : dark}" stroke-width="3" stroke-linejoin="round"/><path d="M13 51L6 44A62 62 0 0 1 94 44L87 51A52 52 0 0 0 13 51z" fill="${plain ? '#d8402f' : main}"/><path d="M50 88L17 35M50 88L30 28M50 88L43 25M50 88L57 25M50 88L70 28M50 88L83 35" stroke="${plain ? '#a5713f' : dark}" stroke-width="2.500"/><circle cx="50" cy="86" r="6" fill="#6b4526" stroke="#fff" stroke-width="2"/>`;
    case 'bell':
      if (look === 'wind')
        return `<path d="M50 6v10" stroke="#6b4526" stroke-width="4"/><path d="M34 52C34 24 40 14 50 14S66 24 66 52L71 58H29z" fill="#3fa98a" stroke="#fff" stroke-width="2.500"/><path d="M33 46h34" stroke="#d3fbe8" stroke-width="3"/><path d="M50 58v12" stroke="#6b4526" stroke-width="3"/><path d="M27 82C36 70 54 70 64 82L74 74V92L64 84C54 95 36 95 27 82z" fill="#e2a12c" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/><circle cx="37" cy="81" r="2" fill="#5a3a10"/>`;
      return `<path d="M50 24C34 4 14 12 20 24c4 8 20 6 30 0 10 6 26 8 30 0C86 12 66 4 50 24z" fill="#d8402f" stroke="#fff" stroke-width="2"/><circle cx="50" cy="57" r="31" fill="${plain ? '#f0b93a' : main}" stroke="#fff" stroke-width="3"/><path d="M20 55h60" stroke="${plain ? '#8f5f12' : dark}" stroke-width="4"/><path d="M50 64V84" stroke="${plain ? '#5a3a10' : dark}" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="65" r="6" fill="${plain ? '#5a3a10' : dark}"/><path d="M31 44c3-7 8-10 14-11" stroke="${light}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case 'kite':
      return `<path d="M22 4H78V80H22z" fill="#fbf4e2" stroke="${plain ? '#8a6a3c' : dark}" stroke-width="3"/><path d="M22 4H78V22C60 13 40 13 22 22z" fill="${plain ? '#d8402f' : main}"/><path d="M22 80H78V64C60 73 40 73 22 64z" fill="${plain ? '#3566b8' : main}"/><path d="M22 4L78 80M78 4L22 80" stroke="#b59a6a" stroke-width="1.500"/><circle cx="50" cy="42" r="13" fill="${plain ? '#3b3558' : dark}" stroke="#fff" stroke-width="3"/><path d="M27 80c-4 8 3 11-2 18M73 80c4 8-3 11 2 18" stroke="${plain ? '#d8402f' : main}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    // Plain stand-ins until the two new tools get their drawings.
    case 'sieve':
      return `<circle cx="50" cy="52" r="36" fill="#f7ead0" stroke="${plain ? '#8a5530' : dark}" stroke-width="9"/><path d="M50 20V84M34 24V80M66 24V80M18 52H82M22 36H78M22 68H78" stroke="${plain ? '#a5713f' : main}" stroke-width="2.500"/>`;
    case 'bean':
      return `<path d="M14 56H86C84 82 68 92 50 92S16 82 14 56z" fill="#f7ead0" stroke="${plain ? '#8a5530' : dark}" stroke-width="3"/>${[[30, 48], [46, 42], [62, 48], [74, 54], [38, 56], [54, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="7" fill="#8c2f2a" stroke="${light}" stroke-width="2"/>`).join('')}`;
  }
}

export const lookOf = (t: Pick<Thing, 'el'>, ice = false): Look => (ice ? 'ice' : (t.el ?? 'plain'));
/** A tool wearing its element, or an element alone. `times` swells the element; `out` puts it out. */
export function picture(t: Pick<Thing, 'tool' | 'lv' | 'el' | 'elv'>, now?: Pick<Active, 'times' | 'out' | 'ice' | 'evo'>): string {
  if (now?.evo) return evolved(now.evo, t.el);
  const look = lookOf(t, now?.ice);
  const out = now?.out ?? false;
  // Not much bigger: the number plates stand right beside the picture.
  const swell = [0.9, 1.04, 1.2][t.elv - 1]! * (now && now.times > 1 ? 1.1 : 1) * (out ? 0.55 : look === 'ice' ? 0.82 : 1);
  const aura = (body: string): string => `<g class="aura ${look}${out ? ' out' : ''}" style="transform:scale(${swell.toFixed(2)})">${body}</g>`;
  const smoke = out ? '<path d="M40 34c-9-9 8-13 0-24M58 32c-8-8 9-13 1-23" fill="none" stroke="#d9d5e6" stroke-width="5" stroke-linecap="round" opacity=".9"/>' : '';
  if (!t.tool) return svg(aura(ALONE[look as El]) + smoke, '0 0 100 100');
  const big = [0.78, 0.96, 1.1][t.lv - 1]!;
  const wear = out ? 'plain' : look;
  return svg(
    (look === 'plain' ? '' : aura(BEHIND[look])) + `<g transform="translate(50 ${[54, 51, 49][t.lv - 1]}) scale(${big}) translate(-50 -50)">${drawTool(t.tool, wear)}</g>` + (look === 'plain' ? '' : aura(FRONT[look])) + smoke,
    '0 0 100 100',
  );
}
/** Only the arrow or the kite, for flying. */
export const bareTool = (tool: Tool, look: Look): string => svg((look === 'plain' ? '' : tool === 'arrow' ? '' : BEHIND[look]) + drawTool(tool, look), '0 0 100 100');
export const elIcon = (l: Exclude<Look, 'plain'>): string => svg(ALONE[l], '4 4 92 92');
export const flames = svg(flame(30, 92, 0.9, -10) + flame(100, 96, 1.1) + flame(68, 98, 1.5) + flame(134, 92, 0.85, 12), '0 0 160 110');
export const strike = svg('<path d="M34 0L12 74H28L8 150 52 58H34L56 0z" fill="#fff6b0" stroke="#ffb300" stroke-width="4" stroke-linejoin="round"/>', '0 0 64 150', ' preserveAspectRatio="none"');
export const gust = (l: Look): string => svg(`<g fill="none" stroke-linecap="round"><path d="M8 62Q60-6 112 62" stroke="${TINT[l][0]}" stroke-width="11"/><path d="M8 62Q60-6 112 62" stroke="${TINT[l][1]}" stroke-width="5"/><path d="M30 70Q60 26 90 70" stroke="${TINT[l][1]}" stroke-width="5"/></g>`, '0 0 120 80');

const line = 'fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"';
export const SIGNS = {
  arrow: svg(`<path ${line} d="M12 22V3M5 10l7-7 7 7"/>`),
  salt: svg('<path fill="currentColor" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'),
  fan: svg(`<path ${line} d="M5 12l7-7 7 7M5 20l7-7 7 7"/>`),
  bell: svg(`<path ${line} d="M4 5l7 7-7 7M13 5l7 7-7 7"/>`),
  kite: svg('<path fill="currentColor" d="M12 2l9 3.200v6.300c0 5.300-4 9-9 10.500-5-1.500-9-5.200-9-10.500V5.200z"/>'),
  sun: svg(`<path fill="currentColor" d="M5 17a7 7 0 0 1 14 0z"/><path ${line} d="M2 20h20M12 6V3M4.500 9.500L2.500 7.500M19.500 9.500l2-2"/>`),
  home: svg('<path fill="currentColor" d="M12 3L1 11.500 3 14l1-.8V21h16v-7.800l1 .8 2-2.500z"/>'),
  shell: svg('<path fill="currentColor" d="M3 5l8-3v9l-9 2zM13 2l8 3 1 8-9-2zM3 15l8-2v9l-5-2zM13 13l8 2-3 5-5 2z"/>'),
} as const;
/** What a tool is for. Every tool has one of three jobs, with one colour and one sign wherever it appears. */
export type Job = 'hurt' | 'time' | 'help';
export const JOB: Record<Tool, Job> = { arrow: 'hurt', salt: 'hurt', fan: 'time', kite: 'time', bell: 'help', sieve: 'time', bean: 'hurt' };
export const JOBS: Record<Job, string> = {
  hurt: svg('<path fill="currentColor" d="M12 0l2.600 6.500L20.500 3.500 17.500 9.400 24 12l-6.500 2.600 3 5.900-5.900-3L12 24l-2.600-6.500-5.900 3 3-5.900L0 12l6.500-2.600-3-5.900 5.900 3z"/>'),
  time: svg('<path fill="currentColor" d="M4 1h16v3.500h-1.500C18.500 9 15 10.500 13.800 12c1.200 1.500 4.700 3 4.700 7.500H20V23H4v-3.500h1.500C5.500 15 9 13.500 10.200 12 9 10.500 5.500 9 5.500 4.500H4z"/>'),
  help: SIGNS.bell,
};
export const REACT: Record<Reaction, { word: string; look: Exclude<Look, 'plain'> }> = {
  blaze: { word: '활활', look: 'fire' },
  spark: { word: '찌릿', look: 'bolt' },
  ice: { word: '꽁꽁', look: 'ice' },
  out: { word: '피식', look: 'water' },
};

/** The 액: a smudge of smoke dressed by its nature. No face, no limbs. Layers of fog and shell can be taken off one by one. */
export const smudge = (foe: Nature): string => svg(smoke(foe), '-4 -10 168 132');
function smoke(foe: Nature): string {
  const [mid, edge, curl] = foe.icy ? ['#cdf3ff', '#3d8fc4', '#ffffff'] : foe.burning ? ['#ffb13d', '#8c1d12', '#ffe27a'] : foe.shell ? ['#8d7ab0', '#2b2145', '#c9b8ee'] : ['#9a90b8', '#352c52', '#cfc6ea'];
  const fog = Array.from({ length: foe.fog ?? 0 }, (_, i) => {
    const y = [58, 34, 80, 18][i]!;
    return `<g class="layer fog" data-n="${i}"><path d="M${4 + (i % 2) * 8} ${y}c18-12 34 8 52 0s34-10 50 0 28 6 42-2" fill="none" stroke="#e9eef5" stroke-width="17" stroke-linecap="round" opacity=".82"/><path d="M${14 + (i % 2) * 8} ${y + 3}c18-10 34 8 50 0s30-8 44 0" fill="none" stroke="#b9c6d6" stroke-width="4" stroke-linecap="round" opacity=".9"/></g>`;
  }).join('');
  const plates = ['M22 26C36 6 60 0 78 2L74 34 44 46z', 'M84 2C108 2 130 12 140 30L112 46 86 34z', 'M142 38C150 62 138 88 116 100L96 76 112 52z', 'M16 36C6 62 20 90 44 102L64 76 44 54z'];
  const shell = Array.from({ length: foe.shell ?? 0 }, (_, i) => `<path class="layer shell" data-n="${i}" d="${plates[i]}" fill="#8b7355" stroke="#f0dcb8" stroke-width="3.500" stroke-linejoin="round"/>`).join('');
  return `<defs><radialGradient id="soot-${edge.slice(1)}" cx=".48" cy=".42"><stop offset="0" stop-color="${mid}"/><stop offset=".5" stop-color="${edge}"/><stop offset="1" stop-color="#140f28"/></radialGradient></defs>
    ${foe.burning ? `<g class="wisps">${flame(28, 78, 1, -22)}${flame(130, 78, 1, 22)}${flame(56, 56, 1.1, -8)}${flame(102, 54, 1.1, 8)}</g>` : ''}${foe.icy ? `<g>${crystal(26, 56, 1.1, -62)}${crystal(134, 56, 1.1, 62)}${crystal(48, 32, 1, -28)}${crystal(112, 32, 1, 28)}${crystal(80, 22, 0.6, 0)}</g>` : ''}
    <g class="wisps" fill="#1a1432" opacity=".85"><circle cx="30" cy="84" r="16"/><circle cx="128" cy="84" r="18"/><circle cx="20" cy="58" r="10"/><circle cx="143" cy="54" r="11"/></g>
    <path d="M80 8c14-4 22 10 34 12 18 2 26 18 22 32 10 14 2 34-16 38-8 14-28 20-42 12-16 8-36 2-42-14-16-6-20-26-10-38-2-18 12-32 28-32 6-8 16-14 26-10z" fill="url(#soot-${edge.slice(1)})" stroke="${edge}" stroke-width="2"/>
    <path d="M58 62c0-18 26-26 38-12 9 11 0 27-14 25-10-2-12-14-3-18" fill="none" stroke="${curl}" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    ${foe.icy ? `<path d="M50 100l5 14 6-13M78 104l5 15 6-15M106 96l5 14 5-15" fill="#cdf3ff" stroke="#3d8fc4" stroke-width="1.500"/>` : ''}${shell}${fog}`;
}
export const HAND = svg('<path d="M18 4c4 0 5 3 5 6v14l12 3c5 1 7 4 6 9l-2 12c-1 5-4 7-8 7H20c-4 0-6-2-8-5L4 38c-2-4 2-7 6-5l4 3V10c0-3 1-6 4-6z" fill="#fff" stroke="#2a2548" stroke-width="2.500" stroke-linejoin="round"/>', '0 0 44 58');
/** The roof and the lit front of the house, seen over the table. */
export const FRONT_HOUSE = (() => {
  const bays = [20, 88, 156, 224, 292].map((x) => `<rect class="pane" x="${x}" y="36" width="48" height="30"/><path d="M${x + 12} 36v30M${x + 24} 36v30M${x + 36} 36v30M${x} 46h48M${x} 56h48" stroke="#5a3522" stroke-width="1.500"/><rect x="${x}" y="36" width="48" height="30" fill="none" stroke="#5a3522" stroke-width="3"/>`).join('');
  const ribs = Array.from({ length: 23 }, (_, i) => `M${40 + i * 12.7} 3L${(i - 11) * 16.4 + 180} 27`).join('');
  return svg(`<path d="M8 26H352V72H8z" fill="#7a5440"/>${bays}<path d="M14 26V72M78 26V72M146 26V72M214 26V72M282 26V72M346 26V72" stroke="#4a2c1e" stroke-width="6"/><path d="M38 1H322Q338 18 364 23Q362 32 352 32Q180 40 8 32Q-2 32-4 23Q22 18 38 1z" fill="#3a3a62"/><path d="${ribs}" stroke="#26264a" stroke-width="2.500"/><path d="M34 0Q180 6 326 0L324 6Q180 11 36 6z" fill="#7a7ab0"/><path d="M-4 23Q180 38 364 23Q362 32 352 32Q180 40 8 32Q-2 32-4 23z" fill="#61619a"/>`, '0 0 360 72', ' preserveAspectRatio="none"');
})();
export const LANTERN = svg('<circle class="halo" cx="20" cy="26" r="20"/><path d="M20 0v11" stroke="#6d5140" stroke-width="1.500"/><rect x="14" y="10" width="12" height="4" rx="1" fill="#6d5140"/><ellipse class="pane" cx="20" cy="25" rx="13" ry="12.500"/><path d="M20 13v24M12 15.500c-3 6-3 13 0 19M28 15.500c3 6 3 13 0 19" stroke="#5a1c1c" stroke-width="1" fill="none"/><rect x="14" y="36" width="12" height="3.500" rx="1" fill="#6d5140"/><path class="tail" d="M20 39.500v8" stroke-width="2"/>', '0 0 40 48');
export const SOUND = svg('<path d="M4 9h4l5-4.500v15L8 15H4z"/><path class="on" d="M16 8.500c2 2 2 5 0 7M18.500 6c3.500 3.500 3.500 8.500 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const CALENDAR = svg('<path d="M3 5h18v16H3z" fill="#f6efdf"/><path d="M3 5h18v5H3z" fill="#cf3a30"/><path d="M8 2v5M16 2v5" stroke="#f6efdf" stroke-width="2.500" stroke-linecap="round"/><path d="M7 14h3M14 14h3M7 18h3M14 18h3" stroke="#6a6184" stroke-width="2.200"/>');

/** One of the small ones: a puff of soot in the colour of its nature. No face, no limbs. Cheap enough for forty at a time. */
export function puff(n: Nature, who: Who, i = 0): string {
  const [mid, edge, curl] = n.icy ? ['#bdebfb', '#2f7fb2', '#fff'] : n.burning ? ['#ffa23a', '#9c2314', '#ffe27a'] : ['#8b80ad', '#2d2547', '#d6ceef'];
  const shape = ['M50 12c12-8 26 2 27 14 13 4 16 20 6 28 2 14-14 24-26 17-10 9-28 5-31-7-14-2-20-18-11-28-2-14 12-24 24-19z', 'M44 14c14-8 28 0 30 12 14 2 18 18 9 28 3 14-12 24-25 18-12 8-27 2-29-10-14-4-17-20-7-28 0-12 11-21 22-20z'][i % 2]!;
  const ice = n.icy ? '<path d="M26 20L18 2 36 14zM74 20L84 3 66 13z" fill="#e6faff" stroke="#3d8fc4" stroke-width="2.500"/>' : '';
  const fire = n.burning ? flame(30, 34, 0.7, -18) + flame(70, 34, 0.7, 18) + flame(50, 26, 0.7) : '';
  const plates = ['M20 22C30 8 44 6 52 8L48 32 30 40z', 'M56 8C72 8 86 20 88 36L66 42 56 28z'];
  const shell = Array.from({ length: n.shell ?? 0 }, (_, k) => `<path class="layer shell" data-n="${k}" d="${plates[k % 2]}" fill="#8b7355" stroke="#f0dcb8" stroke-width="3.500" stroke-linejoin="round"/>`).join('');
  return svg(`${ice}${fire}<path d="${shape}" fill="${mid}" stroke="${edge}" stroke-width="${who === 'thick' ? 8 : 9}"/><path d="M40 42c0-12 18-14 23-5 4 7-2 15-10 13-6-2-6-9-1-10" fill="none" stroke="${curl}" stroke-width="5.500" stroke-linecap="round"/>${shell}`, '0 -8 100 92');
}

/** What a tool has become. The tool stays recognisable; what joined it is part of the picture now. */
const EVOLVED: Record<Evo, (look: Look) => string> = {
  // The stack of straw and branches that is set alight at the first full moon, with the arrow standing in it.
  bonfire: () => flame(20, 74, 1.15, -18) + flame(80, 74, 1.15, 18) + flame(50, 62, 1.5) + `<path d="M50 26L18 96H82z" fill="#b5762c" stroke="#5f3410" stroke-width="3" stroke-linejoin="round"/><path d="M50 30L32 94M50 30V94M50 30L68 94M30 72h40M38 54h24" stroke="#5f3410" stroke-width="3"/><g transform="translate(50 42) scale(.74) translate(-50 -50)">${drawTool('arrow', 'fire')}</g>` + flame(34, 98, 0.6, -6) + flame(66, 98, 0.6, 6) + flame(50, 100, 0.5),
  whirl: () => `<g fill="none" stroke-linecap="round"><path d="M6 30C30 8 78 10 92 28 98 44 20 40 16 54 14 70 82 62 80 76 76 88 42 86 36 96" stroke="#0f6b52" stroke-width="13"/><path d="M6 30C30 8 78 10 92 28 98 44 20 40 16 54 14 70 82 62 80 76 76 88 42 86 36 96" stroke="#7df0c8" stroke-width="7"/></g><g transform="translate(50 50) rotate(-10) scale(.74) translate(-50 -50)">${drawTool('fan', 'wind')}</g>`,
  carry: (look) => `<path d="M34 70C10 84 30 92 12 104M50 74C44 90 60 94 50 108M66 70C90 84 70 92 88 104" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M34 70C10 84 30 92 12 104M50 74C44 90 60 94 50 108M66 70C90 84 70 92 88 104" fill="none" stroke="${TINT[look][0]}" stroke-width="5" stroke-linecap="round"/><path d="M-2 40C6 20 16 22 20 32M102 40C94 20 84 22 80 32" fill="none" stroke="${TINT[look][1]}" stroke-width="6" stroke-linecap="round"/><g transform="translate(50 40) scale(.82) translate(-50 -42)">${drawTool('kite', look)}</g>`,
  fine: (look) => drawTool('sieve', look),
  porridge: (look) => drawTool('bean', look),
};
export const evolved = (evo: Evo, el: El = evo === 'bonfire' || evo === 'porridge' ? 'fire' : 'wind'): string => svg(EVOLVED[evo](el), '-4 -4 108 112');
/** One piece out of the pouch. */
export const kindPicture = (k: Kind, size = 1): string => (k in EXTRA_KEYS ? picture({ el: k as El, lv: 1, elv: size }) : picture({ tool: k as Tool, lv: size, elv: 1 }));
const EXTRA_KEYS = { fire: 1, water: 1, wind: 1, bolt: 1 };
/** The cloth pouch: a round red bag drawn together by a cord. */
export const POUCH = svg('<path d="M30 30C6 48-4 92 24 104c18 7 54 7 72 0 28-12 18-56-6-74z" fill="#c2392f" stroke="#6d1a18" stroke-width="3.500"/><path d="M30 30C22 20 26 8 36 12c6-8 16-8 24-1 8-7 18-7 24 1 10-4 14 8 6 18-16 8-44 8-60 0z" fill="#dc5548" stroke="#6d1a18" stroke-width="3.500" stroke-linejoin="round"/><path d="M28 32c18 9 46 9 64 0" fill="none" stroke="#f3c04d" stroke-width="6" stroke-linecap="round"/><path d="M34 36c-12 8-14 20-10 30M86 36c12 8 14 20 10 30" fill="none" stroke="#f3c04d" stroke-width="4" stroke-linecap="round"/><path d="M19 64h10l-2 14h-6zM91 64h10l-2 14h-6z" fill="#f3c04d"/><path d="M40 62c0 20 8 32 20 34M78 56c6 14 4 28-4 36" fill="none" stroke="#8f211d" stroke-width="3" stroke-linecap="round"/>', '0 0 120 112');
export const MOON = svg('<path fill="currentColor" d="M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z"/>');
export const DOTS = {
  one: svg('<circle cx="12" cy="12" r="7" fill="currentColor"/>'),
  many: svg('<g fill="currentColor"><circle cx="6" cy="7" r="4"/><circle cx="18" cy="7" r="4"/><circle cx="6" cy="18" r="4"/><circle cx="18" cy="18" r="4"/></g>'),
};

// ---------- the old year's chief and its pieces ----------
/** A torn lump of soot, in the colours of what it is made of. */
const LUMP = 'M50 10L68 16 86 22 88 42 96 58 82 72 74 90 54 86 36 94 26 78 8 70 14 50 8 32 28 24z';
const lump = (mid: string, edge: string, curl: string, shape = LUMP): string => `<path d="${shape}" fill="${mid}" stroke="${edge}" stroke-width="7" stroke-linejoin="round"/><path d="M42 56c0-12 18-14 22-5 4 8-3 15-10 13-7-2-6-10-1-11" fill="none" stroke="${curl}" stroke-width="5" stroke-linecap="round"/>`;
/** Fog and shell lie on a piece in layers that can be taken off one by one. */
function wrap(n: Nature): string {
  const fog = Array.from({ length: n.fog ?? 0 }, (_, i) => `<g class="layer fog" data-n="${i}"><path d="M${[2, 10, 4][i % 3]} ${[62, 36, 84][i % 3]}c16-11 30 8 46 0s30-8 44 0" fill="none" stroke="#eef3f9" stroke-width="15" stroke-linecap="round" opacity=".88"/><path d="M${[10, 18, 12][i % 3]} ${[65, 39, 87][i % 3]}c14-8 24 6 38 0s24-6 32 0" fill="none" stroke="#aebfd2" stroke-width="3.500" stroke-linecap="round"/></g>`).join('');
  const plates = ['M8 34L30 8 54 4 50 36 28 50z', 'M56 4L84 14 96 40 72 50 54 36z', 'M96 46L90 78 64 96 58 66 74 54z', 'M6 42L26 54 52 66 56 96 24 90z'];
  return fog + Array.from({ length: n.shell ?? 0 }, (_, i) => `<path class="layer shell" data-n="${i}" d="${plates[i % 4]}" fill="#8b7355" stroke="#f0dcb8" stroke-width="3.500" stroke-linejoin="round"/>`).join('');
}
/** Each sort of piece has its own look. */
const [ICE, FIRE, FOG, SHELL, ROCK, WIND, SWARM] = [
  () => `${crystal(50, 34, 0.95, 4)}${crystal(20, 58, 0.8, -84)}${crystal(82, 54, 0.8, 80)}${lump('#bdebfb', '#2f7fb2', '#fff')}${crystal(30, 92, 0.5, -10)}${crystal(72, 90, 0.55, 12)}`,
  () => `${flame(24, 60, 1, -22)}${flame(78, 60, 1, 22)}${flame(50, 46, 1.1)}${lump('#ffa23a', '#9c2314', '#ffe27a')}${flame(34, 98, 0.5, -6)}${flame(68, 97, 0.5, 8)}`,
  () => lump('#a9b3cc', '#4a5577', '#eef3f9'),
  () => lump('#8d7ab0', '#2b2145', '#c9b8ee'),
  () => '<path d="M30 12L66 6 92 30 96 66 74 92 32 94 6 70 8 34z" fill="#7d7f8c" stroke="#33343f" stroke-width="6" stroke-linejoin="round"/><path d="M30 12L42 36 66 6M42 36L8 34M42 36L58 62 96 66M58 62L32 94M58 62L74 92" fill="none" stroke="#33343f" stroke-width="3.500" stroke-linejoin="round"/><path d="M36 17L62 11 46 30zM14 39L39 41 52 62 30 84 12 67z" fill="#b6b9c6" opacity=".75"/>',
  () => `<path d="M2 26H34M-4 46H26M4 68H30" stroke="#7df0c8" stroke-width="7" stroke-linecap="round"/><g transform="translate(14 4) scale(.86)">${lump('#4fb598', '#0f5a44', '#d3fbe8', 'M30 16L62 12 90 30 104 50 90 70 62 86 30 82 40 64 26 50 40 34z')}</g>`,
  () => [[26, 30, 0.44], [72, 26, 0.42], [50, 54, 0.56], [20, 74, 0.42], [80, 72, 0.46]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-50 -50)">${lump('#8b80ad', '#2d2547', '#d6ceef')}</g>`).join(''),
] as const;
const BITS: Record<Trait, () => string> = { ice: ICE, fire: FIRE, fog: FOG, shell: SHELL, rock: ROCK, wind: WIND, swarm: SWARM, tail: SWARM, thick: ROCK, lump: ROCK };
export const bit = (piece: number, n: Nature = {}): string => svg(BITS[PIECES[piece]!.trait]() + wrap(n), '-6 -10 112 112');
/** How a piece looks on the chief and in a list: with its full dress. */
const dress = (piece: number): Nature => ({ ...(PIECES[piece]!.own.fog ? { fog: 2 } : {}), ...(PIECES[piece]!.own.shell ? { shell: 3 } : {}) });
export const bitPicture = (piece: number): string => bit(piece, dress(piece));
/** Where the pieces sit on the chief, in parts of its width and height. */
export const SEATS: readonly (readonly [number, number])[] = [[0.17, 0.2], [0.5, 0.15], [0.83, 0.2], [0.15, 0.52], [0.85, 0.52], [0.3, 0.84], [0.7, 0.84]];
/** The chief: a big dark smudge with its pieces around it. Where one is gone there is a hole with a torn edge. `loose`: pieces that are just coming off. */
export function boss(left: readonly number[], n: Nature = {}, seated = true): string {
  const body = '<path d="M120 26c26-12 50 2 62 22 26 8 34 36 22 56 6 28-20 48-46 44-20 16-52 16-70 0-28 4-52-18-46-46-14-20-4-50 22-56 10-22 34-32 56-20z" fill="url(#old-year)" stroke="#9385c9" stroke-width="4"/>';
  const seats = !seated ? '' : PIECES.map((_, i) => {
    const [x, y] = [SEATS[i]![0] * 240, SEATS[i]![1] * 180];
    return left.includes(i)
      ? `<g class="bit" data-bit="${i}"><g transform="translate(${x} ${y}) scale(.58) translate(-50 -50)">${BITS[PIECES[i]!.trait]()}${wrap(dress(i)).replaceAll('class="layer', 'class="worn')}</g></g>`
      : `<path class="gap" transform="translate(${x} ${y}) scale(.4) translate(-50 -50)" d="${LUMP}" fill="#0d0a1c" fill-opacity=".55" stroke="#b9aee0" stroke-width="4" stroke-dasharray="9 9" stroke-linejoin="round"/>`;
  }).join('');
  const own = n.fog || n.shell ? `<g transform="translate(44 30) scale(.95)">${wrapChief(n)}</g>` : '';
  return svg(`<defs><radialGradient id="old-year" cx=".5" cy=".45"><stop offset="0" stop-color="#9a86c8"/><stop offset=".55" stop-color="#4a3a72"/><stop offset="1" stop-color="#1b1430"/></radialGradient></defs>${body}<path d="M88 92c0-28 42-40 60-18 14 18 0 42-22 38-16-3-18-22-5-28" fill="none" stroke="#cfc0f5" stroke-width="8" stroke-linecap="round" opacity=".85"/>${own}${seats}`, '-6 -8 252 196');
}
const wrapChief = (n: Nature): string => smoke(n).replace(/^[\s\S]*?(?=<(?:path|g) class="layer)/, '');
/** The hole where a piece was. */
export const GAP = svg(`<path d="${LUMP}" fill="#0d0a1c" fill-opacity=".55" stroke="#b9aee0" stroke-width="4" stroke-dasharray="9 9" stroke-linejoin="round"/>`, '-6 -10 112 112');
