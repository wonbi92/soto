import { active, paths, SIDE, SLOTS, type Keeper, type Run } from '../core';
import { bareTool, picture, smudge } from './art';
import { h } from './dom';
import { demoStage, type Demo } from './demo';
import { svg } from './svg';

const eye = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#221a2c"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
/** Plain, friendly stand-ins, all of them round and on their seat. `loud` opens the mouth. */
const FIGURES: Record<Keeper, (loud: boolean) => string> = {
  // A shaggy dog whose hair hangs over its eyes.
  dog: (loud) => `<path d="M82 74c12-4 14-20 8-26-2 8-10 10-14 14z" fill="#d9c09a" stroke="#8a6a48" stroke-width="2.500"/>
    <path d="M22 96c-4-10 0-26 10-32h36c10 6 14 22 10 32l-8-4-6 5-7-5-7 5-7-5-7 5-6-5z" fill="#ecd9b8" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M24 26C10 28 8 50 14 62l7-5 3 7 8-8zM76 26c14 2 16 24 10 36l-7-5-3 7-8-8z" fill="#c9a877" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M50 10C30 8 20 24 22 42l-4 10 8 1 1 11 9-4 5 9 9-6 9 6 5-9 9 4 1-11 8-1-4-10C80 24 70 8 50 10z" fill="#f6e8cc" stroke="#8a6a48" stroke-width="2.500" stroke-linejoin="round"/>
    ${loud ? '<path d="M39 53h22c0 14-5 18-11 18s-11-4-11-18z" fill="#8c2f35"/><path d="M44 63c2-4 10-4 12 0 0 6-3 7-6 7s-6-1-6-7z" fill="#ff8d94"/>' : '<path d="M42 54c3 4 7 4 8 0 1 4 5 4 8 0" fill="none" stroke="#6b4a35" stroke-width="2.500" stroke-linecap="round"/><path d="M46 57c0 8 8 8 8 0z" fill="#ff8d94"/>'}
    ${eye(38, 41, 4)}${eye(62, 41, 4)}<path d="M30 24l5 15 5-12 5 12 5-14 5 14 5-12 5 12 5-15" fill="#f6e8cc" stroke="#c9a877" stroke-width="2.500" stroke-linejoin="round"/>
    <ellipse cx="50" cy="48" rx="6.500" ry="4.500" fill="#2b2030"/>`,
  // A magpie: black and white, a blue sheen on the wing, a long tail.
  magpie: (loud) => `<path d="M30 62L2 84l6 4-3 7 32-18z" fill="#1d3a66" stroke="#dfe8f5" stroke-width="2" stroke-linejoin="round"/>
    <path d="M44 92v7M58 92v7M38 99h11M53 99h11" stroke="#4b4352" stroke-width="3" stroke-linecap="round"/>
    <path d="M52 10c-18 0-26 14-25 28-4 14 0 36 14 46 8 6 24 6 32-4 8-12 8-28 3-40C78 24 70 10 52 10z" fill="#23202f" stroke="#dfe8f5" stroke-width="2"/>
    <path d="M48 52c-8 8-8 26 2 34 8 4 18 1 22-6 6-9 6-18 4-26-8-6-20-8-28-2z" fill="#fbfaf5"/>
    <path d="M28 46c-6 14-2 30 12 36 8-8 10-22 4-34-4-6-12-8-16-2z" fill="#2f62b5" stroke="#dfe8f5" stroke-width="2"/><path d="M33 52c-2 9 0 17 6 24M40 52c1 8 1 14 0 20" stroke="#8fb8f2" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    ${loud ? '<path d="M72 24l24-4-20 12zM73 34l20 8-22-2z" fill="#4a4658" stroke="#dfe8f5" stroke-width="1.500" stroke-linejoin="round"/>' : '<path d="M73 24l22 8-22 6z" fill="#4a4658" stroke="#dfe8f5" stroke-width="1.500" stroke-linejoin="round"/>'}
    <circle cx="61" cy="28" r="6" fill="#fff"/>${eye(62, 28, 4)}`,
  // A folk-painting tiger: round face, big eyes, curly brows.
  tiger: (loud) => `<path d="M80 86c16 2 20-14 12-22-4-4-9 0-6 4 4 6 0 10-8 8z" fill="#f2a13a" stroke="#6b3a12" stroke-width="2.500"/>
    <path d="M20 97c-3-14 4-32 14-36h32c10 4 17 22 14 36z" fill="#f2a13a" stroke="#6b3a12" stroke-width="2.500"/><path d="M36 97c-2-12 2-24 14-24s16 12 14 24z" fill="#fff6e2"/>
    <path d="M22 76l10 3M21 86l10 1M78 76l-10 3M79 86l-10 1" stroke="#4a2a14" stroke-width="4" stroke-linecap="round"/>
    <circle cx="24" cy="18" r="10" fill="#f2a13a" stroke="#6b3a12" stroke-width="2.500"/><circle cx="76" cy="18" r="10" fill="#f2a13a" stroke="#6b3a12" stroke-width="2.500"/><circle cx="24" cy="18" r="4.500" fill="#fff0d2"/><circle cx="76" cy="18" r="4.500" fill="#fff0d2"/>
    <path d="M50 8C26 8 14 24 15 42s16 30 35 30 34-12 35-30S74 8 50 8z" fill="#f7b04a" stroke="#6b3a12" stroke-width="2.500"/>
    <path d="M50 11v12M40 12l3 9M60 12l-3 9M17 38l9 2M17 48l9-1M83 38l-9 2M83 48l-9-1" stroke="#4a2a14" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 46c-12-4-22 4-20 13 3 9 14 11 20 11s17-2 20-11c2-9-8-17-20-13z" fill="#fff6e2"/>
    <circle cx="35" cy="37" r="9" fill="#fff"/><circle cx="65" cy="37" r="9" fill="#fff"/>${eye(37, 38, 5.500)}${eye(63, 38, 5.500)}
    <path d="M44 47h12l-6 6z" fill="#d8503a"/>${loud ? '<path d="M37 56c8-3 18-3 26 0 0 12-6 16-13 16s-13-4-13-16z" fill="#8c2f35"/><path d="M40 56l3 6 3-6M54 56l3 6 3-6" fill="#fff"/><path d="M43 67c3-5 11-5 14 0-3 5-11 5-14 0z" fill="#ff8d94"/>' : '<path d="M50 53v5M50 58c-3 5-9 4-10 0M50 58c3 5 9 4 10 0" fill="none" stroke="#6b3a12" stroke-width="2.500" stroke-linecap="round"/>'}
    <path d="M28 56l-16-2M28 61l-15 4M72 56l16-2M72 61l15 4" stroke="#6b3a12" stroke-width="1.500"/>`,
};
export const figure = (k: Keeper, loud = false): string => svg(FIGURES[k](loud), '0 0 100 102');
export const PAW = svg('<g fill="currentColor"><ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="4.500" cy="10" r="2.700"/><circle cx="9.500" cy="5.500" r="2.900"/><circle cx="15" cy="5.500" r="2.900"/><circle cx="19.500" cy="10" r="2.700"/></g>');

export const WHO: Record<Keeper, string> = { dog: '삽살개', magpie: '까치', tiger: '호랑이' };
/** The one line about the table of each. */
export const TABLE: Record<Keeper, string> = { dog: '같은 도구끼리 붙으면 커져요', magpie: '한 줄이 기운을 나눠 담아요', tiger: '가운데 기운이 모두에게 퍼져요' };
export const CRY: Record<Keeper, string> = { dog: '멍멍!', magpie: '깍깍!', tiger: '어흥!' };
/** Under the big scene, and during the first fight. */
export const SKILL: Record<Keeper, string> = { dog: '짖으면 액이 절반쯤 되돌아가요', magpie: '울면 모두 한꺼번에 움직여요', tiger: '울면 잠깐 두 배로 아파요' };
export const WHEN: Record<Keeper, string> = { dog: '액이 가까울수록 멀리 쫓아요', magpie: '액이 가까울수록 여러 번 울어요', tiger: '많이 때릴 때 눌러 보세요' };

/** The links between dishes, from picture to picture. The magpie's two ends of a row meet over the middle one. */
export function linkPath(a: number, b: number, at: (slot: number) => { x: number; y: number }, over: number): string {
  const [p, q] = [at(a), at(b)];
  const same = Math.floor(a / SIDE) === Math.floor(b / SIDE);
  return same && b - a === 2 ? `M${p.x} ${p.y}C${p.x + over * 0.6} ${p.y - over} ${q.x - over * 0.6} ${q.y - over} ${q.x} ${q.y}` : `M${p.x} ${p.y}L${q.x} ${q.y}`;
}
/** A small table with a keeper's links and a few things on it that show what they do. */
export function geometry(keeper: Keeper): HTMLElement {
  const things: Run['things'] = [];
  const at: Run['at'] = {};
  const put = (slot: number, t: Partial<Run['things'][number]>): void => {
    at[things.length + 1] = slot;
    things.push({ id: things.length + 1, lv: 1, elv: 1, ...t });
  };
  // Two that touch by a corner, and one alone.
  if (keeper === 'dog') for (const s of [1, 3, 8]) put(s, { tool: 'arrow' });
  if (keeper === 'magpie') {
    put(3, { tool: 'arrow' });
    put(4, { el: 'fire' });
    put(5, { tool: 'fan' });
  }
  if (keeper === 'tiger') {
    put(4, { el: 'fire' });
    for (const s of [0, 2, 7]) put(s, { tool: s === 7 ? 'fan' : 'arrow' });
  }
  const seat = (s: number) => ({ x: (s % SIDE) * 34 + 18, y: Math.floor(s / SIDE) * 34 + 18 });
  const crew = active({ things, at, nextId: 9, keeper });
  const lines = paths(keeper).map(([a, b]) => `<path d="${linkPath(a, b, seat, 19)}"/>`).join('');
  const box = h('div.geometry', { svg: svg(`<g fill="none" stroke="#ffe7b0" stroke-width="3" stroke-linecap="round">${lines}</g>${Array.from({ length: SLOTS }, (_, s) => `<circle cx="${seat(s).x}" cy="${seat(s).y}" r="11.500" fill="#f4efe4" stroke="#c9b893"/>`).join('')}`, '0 0 104 104') });
  for (const a of crew) {
    const grown = (a.mates || a.from !== undefined) && a.thing.tool;
    const big = a.mates ? 32 : 24;
    box.append(h(`i${grown ? '.gets' : ''}`, { svg: picture(a.thing, a), style: `left:${seat(a.slot).x / 1.04}%;top:${seat(a.slot).y / 1.04}%;width:${big}%;height:${big}%` }));
  }
  return box;
}

/** The skill at work, again and again. */
export function skillDemo(keeper: Keeper): Demo {
  const ms = 2800;
  const { node, put, say } = demoStage(`skill-${keeper}`, ms);
  const plain = { name: '', hp: 1, far: 1 };
  const foe = (): HTMLElement => h('i.d-foe', { svg: smudge(plain) });
  const quiet = h('i.d-who', { svg: figure(keeper) });
  const loud = h('i.d-who', { svg: figure(keeper, true) });
  const cry = 0.42;
  // The word is written twice as big, and its em with it.
  const word = (x: number, y: number): void => say(h('b.d-word.cry', null, CRY[keeper]), cry, x / 2, y / 2, cry + 0.22);
  const sits = { x: 3.2, y: 10.2 };
  const speaks = (): void => {
    put(quiet, [[0, sits], [cry, { o: 1 }], [cry + 0.01, { o: 0 }], [0.66, { o: 0 }], [0.67, { o: 1 }]]);
    put(loud, [[0, { ...sits, o: 0 }], [cry, { o: 0 }], [cry + 0.01, { o: 1 }], [cry + 0.06, { y: 9, s: 1.2 }], [cry + 0.16, { y: sits.y, s: 1 }], [0.66, { o: 1 }], [0.67, { o: 0 }]]);
  };
  if (keeper === 'dog') {
    put(foe(), [[0, { x: 9.5, y: 1.6 }], [cry, { y: 9 }], [cry + 0.06, { y: 9.4 }], [cry + 0.2, { y: 3.6, s: 0.9 }], [cry + 0.26, { y: 4.4, s: 1 }], [0.97, { y: 6.8, o: 1 }], [1, { o: 0 }]]);
    speaks();
    for (const i of [0, 1]) put(h('i.d-ring'), [[0, { ...sits, x: 4.6, s: 0.2, o: 0 }], [cry + i * 0.06, { o: 1 }], [cry + 0.16 + i * 0.06, { x: 8.4, y: 7.5, s: 1.8, o: 0 }]]);
    word(4.2, 5);
  } else {
    const hit = (from: number, x: number, strong: boolean): void => {
      const a = h('i.d-shot.small', { svg: bareTool('arrow', 'plain') });
      a.style.rotate = '-24deg';
      put(a, [[0, { x, y: 10, o: 0, s: strong ? 1.5 : 1 }], [from, { o: 0 }], [from + 0.01, { o: 1 }], [from + 0.1, { x: 9.5 + (x - 9.5) * 0.3, y: 4.4 }], [from + 0.12, { o: 0 }]]);
    };
    const jolts = (ats: number[], big: number): [number, { y?: number; s?: number }][] => ats.flatMap((t) => [[t, { y: 3, s: 1 }], [t + 0.02, { y: 3 - big, s: 1 + big / 8 }], [t + 0.06, { y: 3, s: 1 }]] as [number, { y?: number; s?: number }][]);
    if (keeper === 'magpie') {
      put(foe(), [[0, { x: 9.5, y: 3 }], ...jolts([0.6, 0.7, 0.8], 0.8)]);
      speaks();
      for (const x of [7.4, 10.6, 13.8]) {
        put(h('i.d-tool.small', { svg: picture({ tool: 'arrow', lv: 1, elv: 1 }) }), [[0, { x, y: 11 }], ...[0.5, 0.6, 0.7].flatMap((t) => [[t, { y: 11 }], [t + 0.03, { y: 10 }], [t + 0.07, { y: 11 }]] as [number, { y: number }][])]);
        for (const t of [0.5, 0.6, 0.7]) hit(t, x, false);
      }
    } else {
      put(foe(), [[0, { x: 9.5, y: 3 }], ...jolts([0.22], 0.4), ...jolts([0.62, 0.8], 1.8)]);
      speaks();
      put(h('i.d-tool.small', { svg: picture({ tool: 'arrow', lv: 1, elv: 1 }) }), [[0, { x: 10.6, y: 11 }]]);
      hit(0.12, 10.6, false);
      hit(0.52, 10.6, true);
      hit(0.7, 10.6, true);
      say(h('b.d-word', null, '9'), 0.24, 13.6, 3, 0.36);
      say(h('b.d-word.cry', null, '9×2'), 0.64, 6.9, 2.6, 0.9);
    }
    word(4.2, 5);
  }
  return { node, ms };
}
