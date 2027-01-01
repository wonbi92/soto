import type { Active, Foe, Thing, Tool } from '../core';
import { bareTool, elIcon, gust, JOBS, picture, smudge, strike, type Look } from './art';
import { h } from './dom';
import type { Nature, Plate } from './strings';

/**
 * Small wordless scenes: a tool, or a nature, does its thing to a little 액 again and again.
 * Measured in em on a stage of 16 × 13, so the same scene serves the first arrival (big) and the card (small).
 */
type Pose = { x?: number; y?: number; s?: number; o?: number; r?: number };
export interface Demo {
  node: HTMLElement;
  /** One turn, in milliseconds. */
  ms: number;
}
export const plateBox = (p: Plate): HTMLElement =>
  h(`b.plate.${p.job}${p.bounces ? '.bounces' : ''}`, null, h('small', null, p.job === 'zero' ? null : h('i', { svg: JOBS[p.job] }), h('span', null, p.word)), h('em', null, p.text));

const FOE = { x: 8, y: 3.4 };
const HOME = { x: 8, y: 10.4 };
const PLAIN: Foe = { name: '', hp: 1, far: 1 };

/** An empty stage, and a way to put things on it that go through their poses again and again. */
export function demoStage(name: string, ms: number): { node: HTMLElement; put: (node: HTMLElement, keys: [number, Pose][]) => HTMLElement; say: (node: HTMLElement, at: number, x: number, y: number, till?: number) => void } {
  const stage = h(`div.stage.demo-${name}`);
  /** Keys are given as [time 0..1, what changes]; whatever is not named stays as it was. */
  const put = (node: HTMLElement, keys: [number, Pose][]): HTMLElement => {
    let now: Required<Pose> = { x: 8, y: 6, s: 1, o: 1, r: 0 };
    const frames = keys.map(([offset, pose]) => {
      now = { ...now, ...pose };
      return { offset, transform: `translate(${now.x}em, ${now.y}em) translate(-50%, -50%) rotate(${now.r}deg) scale(${now.s})`, opacity: now.o };
    });
    node.animate([{ ...frames[0]!, offset: 0 }, ...frames.filter((f) => f.offset > 0 && f.offset < 1), { ...frames.at(-1)!, offset: 1 }], { duration: ms, iterations: Infinity });
    stage.append(node);
    return node;
  };
  const say = (node: HTMLElement, at: number, x: number, y: number, till = 0.94): void => {
    const until = Math.min(0.99, Math.max(till, at + 0.13));
    put(node, [[0, { x, y: y + 1, s: 0.4, o: 0 }], [at, { x, y: y + 1, s: 0.4, o: 0 }], [at + 0.07, { y, s: 1.12, o: 1 }], [at + 0.12, { s: 1 }], [until, { o: 1 }], [Math.min(1, until + 0.05), { o: 0 }]]);
  };
  return { node: stage, put, say };
}

export function demo(what: Tool | Nature, worn?: { a: Active; look: Look; plates: Plate[] }): Demo {
  const ms = what === 'shell' || what === 'fog' ? 3400 : 2300;
  const { node: stage, put, say } = demoStage(what, ms);
  const foe = (kind: Foe, keys: [number, Pose][]): HTMLElement => put(h('i.d-foe', { svg: smudge(kind) }), keys);
  const tool = (t: Pick<Thing, 'tool' | 'lv' | 'el' | 'elv'>, keys: [number, Pose][], small = false): HTMLElement => put(h(`i.d-tool${small ? '.small' : ''}`, { svg: picture(t, worn?.a) }), keys);
  const plain = (t: Tool): Pick<Thing, 'tool' | 'lv' | 'el' | 'elv'> => worn?.a.thing ?? { tool: t, lv: 1, elv: 1 };
  const plates = worn?.plates ?? [];
  const show = (at: number): void => plates.forEach((p, i) => say(plateBox(p), at + i * 0.09, i % 2 ? 2.6 : 13.4, i > 1 ? 7.6 : 4.2));
  const jolt = (at: number): [number, Pose][] => [[at, { y: FOE.y, s: 1 }], [at + 0.03, { y: FOE.y - 0.7, s: 1.1 }], [at + 0.1, { y: FOE.y, s: 1 }]];
  const shot = (look: Look, from: number, to: number, end: 'hit' | 'bounce' | 'miss' = 'hit'): void => {
    const a = h('i.d-shot', { svg: bareTool('arrow', look) });
    a.style.rotate = '-24deg';
    const start: [number, Pose][] = [[0, { x: HOME.x, y: 9, o: 0 }], [from, { o: 0 }], [from + 0.01, { o: 1 }]];
    if (end === 'hit') put(a, [...start, [to, { y: FOE.y + 1, o: 1 }], [to + 0.01, { o: 0 }]]);
    if (end === 'bounce') put(a, [...start, [to, { y: FOE.y + 2.6 }], [to + 0.09, { x: 11, y: 5.2, r: 130, s: 0.8 }], [to + 0.2, { x: 13, y: 10, r: 260, o: 0 }]]);
    if (end === 'miss') put(a, [...start, [to, { x: 11, y: FOE.y + 0.6, r: 16 }], [to + 0.09, { x: 13, y: -0.5, o: 0 }]]);
  };
  const word = (text: string, look: string, at: number, x = 8, y = 6.6, until = at + 0.22): void => say(h(`b.d-word.${look}`, null, text), at, x, y, until);
  const look = worn?.look ?? 'plain';

  switch (what) {
    case 'arrow':
      foe(PLAIN, [[0, FOE], ...jolt(0.42)]);
      tool(plain('arrow'), [[0, HOME], [0.2, { y: 11, s: 0.92 }], [0.3, { y: 9.8, s: 1.08 }], [0.4, { y: HOME.y, s: 1 }]]);
      shot(look, 0.28, 0.42);
      show(0.44);
      break;
    case 'salt':
      foe(PLAIN, [[0, FOE], ...jolt(0.38), ...jolt(0.72)]);
      tool(plain('salt'), [[0, HOME], [0.16, { r: -24 }], [0.26, { r: 14 }], [0.34, { r: 0 }], [0.5, { r: -24 }], [0.6, { r: 14 }], [0.68, { r: 0 }]]);
      for (const from of [0.22, 0.56]) for (let i = 0; i < 4; i++) {
        const x = 5.3 + i * 1.8;
        put(h(`i.d-grain.${look}`), [[0, { x: 8, y: 9, o: 0 }], [from + i * 0.01, { o: 0 }], [from + 0.01 + i * 0.01, { o: 1 }], [from + 0.14 + i * 0.01, { x, y: FOE.y + (i % 2) }], [from + 0.16 + i * 0.01, { o: 0 }]]);
      }
      show(0.4);
      break;
    case 'fan': {
      foe(PLAIN, [[0, { x: 8, y: 3.4 }], [0.36, { y: 5.4 }], [0.46, { y: 2, s: 0.94, r: -10 }], [0.56, { y: 2.4, s: 1, r: 0 }], [0.95, { y: 3.4 }]]);
      tool(plain('fan'), [[0, HOME], [0.2, { r: -32 }], [0.32, { r: 32 }], [0.42, { r: -12 }], [0.5, { r: 0 }]]);
      for (const i of [0, 1]) put(h('i.d-gust', { svg: gust(look) }), [[0, { x: 8, y: 8.6, s: 0.4, o: 0 }], [0.26 + i * 0.05, { o: 0 }], [0.28 + i * 0.05, { o: 1 }], [0.42 + i * 0.05, { y: 5, s: 1.1 }], [0.5 + i * 0.05, { y: 3.6, o: 0 }]]);
      show(0.44);
      break;
    }
    case 'bell': {
      foe(PLAIN, [[0, { ...FOE, y: 3 }], ...[0.42, 0.6, 0.78].flatMap((at): [number, Pose][] => [[at, { y: 3 }], [at + 0.03, { y: 2.5 }], [at + 0.08, { y: 3 }]])]);
      tool(plain('bell'), [[0, HOME], [0.12, { r: 22 }], [0.18, { r: -20 }], [0.24, { r: 12 }], [0.3, { r: 0 }]]);
      put(h('i.d-ring'), [[0, { ...HOME, s: 0.3, o: 0 }], [0.13, { o: 1 }], [0.36, { s: 2.6, o: 0 }]]);
      for (const x of [2.6, 13.4]) {
        put(h('i.d-tool.small', { svg: picture({ tool: 'arrow', lv: 1, elv: 1 }) }), [[0, { x, y: HOME.y }], ...[0.32, 0.5, 0.68].flatMap((at): [number, Pose][] => [[at, { y: HOME.y, s: 1 }], [at + 0.04, { y: 9.4, s: 1.12 }], [at + 0.1, { y: HOME.y, s: 1 }]])]);
        for (const from of [0.34, 0.52, 0.7]) {
          const a = h('i.d-shot.small', { svg: bareTool('arrow', 'plain') });
          a.style.rotate = x < 8 ? '14deg' : '-62deg';
          put(a, [[0, { x, y: 9, o: 0 }], [from, { o: 0 }], [from + 0.01, { o: 1 }], [from + 0.1, { x: x < 8 ? 6.4 : 9.6, y: 4.4 }], [from + 0.12, { o: 0 }]]);
        }
      }
      show(0.36);
      break;
    }
    case 'kite': {
      stage.append(h('i.d-roof'));
      foe(PLAIN, [[0, { x: 8, y: 1.6 }], [0.34, { y: 5.2 }], ...[0.42, 0.5, 0.58, 0.66, 0.74].map((at, i): [number, Pose] => [at, { y: i % 2 ? 5.2 : 4.8, s: i % 2 ? 1 : 1.05 }]), [0.95, { y: 5.2, o: 1 }], [0.99, { o: 0 }]]);
      tool(plain('kite'), [[0, { ...HOME, y: 10.8 }], [0.18, { y: 10.8 }], [0.3, { y: 8.8, s: 1.1 }], [0.9, { y: 8.8 }]]);
      show(0.36);
      const left = h('i.d-left', null, h('u'));
      left.firstElementChild!.animate([{ transform: 'scaleX(1)', offset: 0 }, { transform: 'scaleX(1)', offset: 0.36 }, { transform: 'scaleX(0)', offset: 0.9 }, { transform: 'scaleX(0)', offset: 1 }], { duration: ms, iterations: Infinity });
      put(left, [[0, { x: 8, y: 1.1, o: 0 }], [0.34, { o: 0 }], [0.36, { o: 1 }], [0.9, { o: 1 }], [0.94, { o: 0 }]]);
      break;
    }
    case 'icy':
    case 'burning': {
      const good = what === 'icy' ? 'fire' : 'water';
      const bad = what === 'icy' ? 'water' : 'fire';
      foe({ ...PLAIN, [what]: true }, [[0, FOE], [0.62, { ...FOE, s: 1 }], [0.66, { s: 1.16, y: 2.7 }], [0.76, { s: 0.9, y: FOE.y }]]);
      for (const [look, from, to] of [[bad, 0.06, 0.2], [good, 0.48, 0.62]] as const) {
        put(h('i.d-el', { svg: elIcon(look) }), [[0, { ...HOME, s: 0.5, o: 0 }], [from, { s: 1, o: 1 }], [to, { x: 8, y: FOE.y + 1.8 }], [to + 0.02, { o: look === bad ? 0.6 : 0 }], [to + 0.12, look === bad ? { x: 11.5, y: 9, o: 0 } : { o: 0 }]]);
      }
      say(plateBox({ job: 'zero', word: bad === 'fire' ? '불' : '물', text: '0' }), 0.2, 13, 4.2, 0.44);
      say(plateBox({ job: 'hurt', word: good === 'fire' ? '불' : '물', text: what === 'icy' ? '2배' : '아파요' }), 0.63, 13, 4.2);
      break;
    }
    case 'fog':
    case 'shell': {
      const f = foe({ ...PLAIN, [what]: 2 }, [[0, FOE], ...jolt(0.74)]);
      const layers = [...f.querySelectorAll<SVGElement>('.layer')];
      const off = what === 'fog' ? 'translateX(130px)' : 'scale(1.5) translateY(26px)';
      layers.forEach((l, i) => {
        const at = i ? 0.4 : 0.58;
        l.animate([{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'none', opacity: 1, offset: at }, { transform: off, opacity: 0, offset: at + 0.08 }, { transform: off, opacity: 0, offset: 1 }], { duration: ms, iterations: Infinity });
      });
      shot('plain', 0.03, 0.13, what === 'fog' ? 'miss' : 'bounce');
      word(what === 'fog' ? '빗나감' : '팅', 'grey', 0.12, 12.6, 6.8, 0.32);
      for (const from of [0.32, 0.5]) {
        if (what === 'fog') put(h('i.d-gust', { svg: gust('wind') }), [[0, { x: 8, y: 9, s: 0.4, o: 0 }], [from, { o: 0 }], [from + 0.01, { o: 1 }], [from + 0.1, { y: 4, s: 1.1 }], [from + 0.15, { o: 0 }]]);
        else put(h('i.d-strike', { svg: strike }), [[0, { x: 8, y: 0.6, o: 0 }], [from + 0.06, { o: 0 }], [from + 0.07, { o: 1 }], [from + 0.11, { o: 0.4 }], [from + 0.13, { o: 1 }], [from + 0.17, { o: 0 }]]);
        word(what === 'fog' ? '휘잉!' : '쩌적!', what === 'fog' ? 'wind' : 'bolt', from + 0.08, from < 0.4 ? 3 : 13, 7, from + 0.22);
      }
      put(h('i.d-el', { svg: elIcon(what === 'fog' ? 'wind' : 'bolt') }), [[0, { ...HOME, o: 0, s: 0.5 }], [0.24, { o: 0, s: 0.5 }], [0.3, { o: 1, s: 1.1 }], [0.6, { o: 1, s: 1 }], [0.64, { o: 0 }]]);
      shot('plain', 0.64, 0.74);
      say(plateBox({ job: 'hurt', word: '피해', text: '9' }), 0.75, 13, 4.2);
      break;
    }
  }
  return { node: stage, ms };
}
