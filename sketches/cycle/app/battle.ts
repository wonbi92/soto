import { active, BARK, crowd, DAWN, EVO, fight, gustsOf, HEAVY, PEEL, type Act, type Active, type Beat, type Evo, type Foe, type Nature, type Result, type Run, type Who } from '../core';
import { bareTool, bit, bitPicture, boss, elIcon, evolved, gust, JOB, JOBS, lookOf, puff, smudge, SQUALL, strike, type Look } from './art';
import { buzz } from './audio';
import { h } from './dom';
import { app, boxOf, burst, calm, columnOf, el, local, pace, plateBox, quick, shake, sound, spot, type Spot } from './stage';
import { EVO_SHORT, sec } from './strings';

/** One of the crowd on screen. */
interface Body {
  node: HTMLElement;
  who: Who;
  /** Its width on screen. */
  size: number;
  x: number;
  y: number;
  /** Where it comes down, in parts of the sky's width. */
  lane: number;
  /** Half steps of its whole way; `hp` at the start. */
  far: number;
  hp: number;
  fog: number;
  shell: number;
  /** Hard all over: whatever is not a critical hit lands only half on it. */
  hide: boolean;
  state: 'out' | 'in' | 'gone';
}
let bodies: Body[] = [];
/** The old year's chief is bigger than the others. */
const OLD = 138;
const SIZE: Record<Who, number> = { small: 30, thick: 50, chief: 112, piece: 64 };
/** Pieces come down beside each other. */
const LANES = [0.2, 0.8, 0.5];
const lane = (i: number, who: Who): number => (who === 'chief' ? 0.5 : 0.07 + 0.86 * ((i * 0.618 + 0.21) % 1));
const put = (b: Body): void => {
  b.node.style.transform = `translate(${b.x - b.size / 2}px, ${b.y - b.size / 2}px)`;
};
const place = (b: Body): Spot => {
  const s = local(el.sky);
  return { x: s.x - s.w / 2 + b.x, y: s.y - s.h / 2 + b.y };
};

/** Everybody who comes tonight, waiting up in the sky. */
export function gatherCrowd(foe: Foe): void {
  const [w, tall] = [el.sky.clientWidth, el.sky.clientHeight];
  const top = el.facts.offsetHeight + 14;
  const room = Math.max(30, tall - 92 - top);
  const all = crowd(foe);
  const old = foe.packs.find((p) => p.pieces)?.pieces;
  const called = foe.packs.flatMap((p) => p.piece ?? []);
  bodies = all.map((u, i) => {
    const nature: Nature = { ...(u.icy ? { icy: true } : {}), ...(u.burning ? { burning: true } : {}), fog: u.fog, shell: u.shell, ...(u.hide ? { hide: true as const } : {}) };
    const size = u.who === 'chief' && old ? OLD : SIZE[u.who];
    const across = u.who === 'piece' ? LANES[called.indexOf(u.piece!)]! : lane(i, u.who);
    const node = h(`div.aekin.${u.who}${u.who === 'chief' && old ? '.old' : ''}`, null, h('i', { svg: u.who === 'chief' ? (old ? boss(old, nature) : smudge(nature)) : u.who === 'piece' ? bit(u.piece!, nature) : puff(nature, u.who, i) }), u.who === 'small' ? null : h('span.bar', null, h('u'), u.who === 'chief' || u.who === 'piece' ? h('em', null, String(u.hp)) : null));
    const b: Body = { node, who: u.who, size, lane: across, x: across * w, y: 0, far: u.far, hp: u.hp, fog: u.fog, shell: u.shell, hide: u.hide, state: 'out' };
    // The first to come lowest; the chief in the middle, behind them.
    b.y = u.who === 'chief' ? (old ? top + 38 : top + Math.min(52, room * 0.5)) : u.who === 'piece' ? top + 22 + (across === 0.5 ? 34 : 0) : top + 10 + room * (1 - i / all.length) * 0.9;
    put(b);
    return b;
  });
  el.crowd.replaceChildren(...bodies.map((b) => b.node));
}

// ---------- what each tool has done so far, on its dish ----------
export interface Did { harm: number; kills: number; bought: number; crits: number; helped?: number }
/** Harm and deaths, or time bought; the same column while it goes on and after it is over. */
export function didBoxes(a: Active, d: Did, most: { harm: number; bought: number; helped: number }): HTMLElement[] {
  const bar = (job: 'hurt' | 'time' | 'help', word: string, text: string, n: number, top: number): HTMLElement => {
    const box = plateBox({ job, word, text });
    box.classList.add('did');
    box.classList.toggle('none', n <= 0);
    box.append(h('u', { style: `width:${top ? Math.max(n > 0 ? 6 : 0, (100 * n) / top) : 0}%` }));
    return box;
  };
  const job = JOB[a.thing.tool!];
  const harm = bar('hurt', '피해', String(Math.round(d.harm)), d.harm, most.harm);
  const kills = d.kills ? [plateBox({ job: 'evo', word: '', text: `${d.kills} 쫓음` })] : [];
  const time = bar('time', '번 시간', `${sec(d.bought)}초`, d.bought, most.bought);
  const evo = a.evo ? [plateBox({ job: 'evo', word: '', text: EVO_SHORT[a.evo] })] : [];
  const own = job === 'help' ? [bar('help', '옆', `+${Math.round(d.helped ?? 0)}번`, d.helped ?? 0, most.helped), ...(d.harm ? [harm] : [])] : job === 'time' ? [time, ...(d.harm ? [harm] : [])] : [harm, ...(d.bought ? [time] : [])];
  // Two bars, or one bar and the count of those it drove off.
  return [...(own.length < 2 || !kills.length ? evo : []), ...own, ...(own.length < 2 ? kills : [])];
}

// ---------- effects ----------
type At = Spot | Body;
const posOf = (to: At): Spot => ('node' in to ? place(to) : to);
function fly(from: Spot, to: At, node: HTMLElement, ms: number, done: () => void, more: { turn?: number; arc?: number; delay?: number; from?: number; to?: number } = {}): void {
  const { turn = 0, arc = 0, delay = 0 } = more;
  const end = posOf(to);
  el.fx.append(node);
  const at = (x: number, y: number, s: number): string => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${turn}deg) scale(${s})`;
  node.animate([{ transform: at(from.x, from.y, more.from ?? 0.7) }, { transform: at((from.x + end.x) / 2 + arc, (from.y + end.y) / 2, 1), offset: 0.5 }, { transform: at(end.x, end.y, more.to ?? 1) }], { duration: quick(ms), delay: quick(delay), easing: 'ease-in', fill: 'backwards' }).onfinish = () => {
    node.remove();
    done();
  };
}
let numbers: { x: number; y: number; until: number }[] = [];
function pop(text: string, look: string, at: Spot, ms = 800): void {
  const n = h(`b.pop.${look}`, null, text);
  el.fx.append(n);
  const x = Math.max(26, Math.min(app.clientWidth - 26, at.x));
  // Nor does one rise into the head of the page.
  const sky = local(el.sky);
  at = { x, y: Math.max(sky.y - sky.h / 2 + 46, at.y) };
  // A number that would lie on a fresh one stands above it.
  const now = performance.now();
  numbers = numbers.filter((p) => p.until > now);
  for (let k = 0; k < 3 && numbers.some((p) => Math.abs(p.x - x) < 44 && Math.abs(p.y - at.y) < 22); k++) at.y -= 24;
  numbers.push({ ...at, until: now + quick(ms) * 0.45 });
  const to = (y: number, s: number): string => `translate(${x}px,${at.y + y}px) translate(-50%,-50%) scale(${s})`;
  n.animate([{ transform: to(0, 0.6), opacity: 1 }, { transform: to(-18, 1.15), opacity: 1, offset: 0.35 }, { transform: to(-36, 1), opacity: 0 }], { duration: quick(ms) }).onfinish = () => n.remove();
}
/** The big word of a reaction. Each is shouted at most once a second or so. */
const said = new Map<string, number>();
/** Words stand on lines of their own over the sky, so that no two lie on each other; when all are taken, the word is left out. */
const LINES = [0.13, 0.33, 0.53, 0.73];
let lines: number[] = [];
function shout(word: string, look: string, high = 0.3): void {
  const now = performance.now();
  if (now - (said.get(word) ?? -9999) < 1600 / pace.speed) return;
  const free = LINES.map((_, i) => i).filter((i) => !((lines[i] ?? 0) > now)).sort((a, b) => Math.abs(LINES[a]! - high) - Math.abs(LINES[b]! - high))[0];
  if (free === undefined) return;
  lines[free] = now + quick(950);
  said.set(word, now);
  const s = local(el.sky);
  const n = h(`b.shout.${look}`, null, word);
  el.fx.append(n);
  const x = s.x + (said.size % 2 ? -1 : 1) * s.w * 0.17;
  const y = s.y - s.h / 2 + s.h * LINES[free]!;
  n.animate([{ transform: `translate(${x}px,${y + 10}px) translate(-50%,-50%) scale(.3) rotate(-8deg)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(1.2) rotate(-5deg)`, opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${y - 4}px) translate(-50%,-50%) scale(1) rotate(-5deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${y - 20}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: quick(950) }).onfinish = () => n.remove();
}
function lightning(to: Spot, big: boolean): void {
  const s = local(el.sky);
  const top = s.y - s.h / 2 - 20;
  const n = h(`i.strike${big ? '.big' : ''}`, { svg: strike, style: `left:${to.x - 4}px;top:${top}px;height:${Math.max(50, to.y - top + 10)}px` });
  el.fx.append(n);
  n.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.3, offset: 0.3 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: quick(400) }).onfinish = () => n.remove();
}
/** A critical hit: a white flash with an edge, a bigger number, a hard sound. */
function critical(n: number, at: Spot): void {
  const ring = h('i.critical');
  el.fx.append(ring);
  ring.animate([{ transform: `translate(${at.x}px,${at.y}px) translate(-50%,-50%) scale(.3)`, opacity: 1 }, { transform: `translate(${at.x}px,${at.y}px) translate(-50%,-50%) scale(1.5)`, opacity: 0 }], { duration: quick(300) }).onfinish = () => ring.remove();
  pop(`${n}!`, 'crit', { x: at.x, y: at.y - 12 }, 950);
  shout('크리티컬!', 'crit', 0.16);
  sound.crit();
}

// ---------- the fight ----------
export interface Battle { result: Result; t: number; paused: boolean }
/** The fight on screen: how it goes as things stand, and where it has got to. Using the skill changes only what is still to come. */
export let battle: Battle | null = null;
let run: Run;
let seed = 0;
let crew = new Map<number, Active>();
let did = new Map<number, Did>();
let kills = 0;
let begun = new Set<Evo>();
/** When the last blow of each tool lands, so that nobody falls before it is hit. */
let landing = new Map<number, number>();
let hold: { node: HTMLElement; label: HTMLElement; left: number; id: number } | null = null;
/** After the whirl everybody is drawn to the middle for a while. */
let drawn = 0;

/** What a bark would bring at this moment, in tenths of a second for the foremost. */
function worth(t: number): number {
  const step = battle!.result.steps[Math.max(1, Math.floor(t))];
  if (!step) return 0;
  let best = -1;
  let low = 0;
  step.at.forEach((d, i) => {
    if (d >= 0 && (best < 0 || d * bodies[i]!.far < low)) {
      best = i;
      low = d * bodies[i]!.far;
    }
  });
  return best < 0 ? 0 : Math.floor((bodies[best]!.far - low) * BARK) / 2;
}
export function useSkill(button: HTMLButtonElement): void {
  if (!battle || battle.result.skill) return;
  const at = Math.max(1, Math.floor(battle.t) + 1);
  if (at > battle.result.time) return;
  battle.result = fight(run, { luck: seed, skillAt: at, log: true });
  el.tip.textContent = '';
  button.disabled = true;
  button.querySelector('small')!.textContent = '썼어요';
}
function redo(id: number): void {
  const a = crew.get(id);
  const box = a && boxOf(id);
  if (!a || !box) return;
  const all = [...did.values()];
  box.querySelector('.plates')?.replaceWith(columnOf(didBoxes(a, did.get(id)!, { harm: Math.max(1, ...all.map((d) => d.harm)), bought: Math.max(1, ...all.map((d) => d.bought)), helped: 1 })));
}
const counted = (): void => {
  el.kills.textContent = `${kills}/${bodies.length}`;
};

/** Plays a fight from its first moment; `done` gets how it ended. */
export function playFight(table: Run, luck: number, skill: HTMLButtonElement, done: (r: Result) => void): void {
  run = table;
  seed = luck;
  battle = { result: fight(run, { luck, log: true }), t: 0, paused: false };
  const playing = battle;
  crew = new Map(active(run).map((a) => [a.thing.id, a]));
  did = new Map([...crew.values()].filter((a) => a.thing.tool).map((a) => [a.thing.id, { harm: 0, kills: 0, bought: 0, crits: 0 }]));
  kills = 0;
  begun = new Set();
  landing = new Map();
  hold = null;
  drawn = 0;
  said.clear();
  lines = [];
  numbers = [];
  gatherCrowd(run.foe);
  for (const a of crew.values()) if (a.thing.tool && a.thing.tool !== 'bell') redo(a.thing.id);
  counted();
  const rims = [...crew.values()].filter((a) => a.every).map((a) => ({ every: a.every, rim: boxOf(a.thing.id)!.querySelector<HTMLElement>('.rim')! }));
  // Up and out of sight: they come in from the top, one after the other.
  for (const b of bodies) b.y = -b.size * 0.6;
  for (const b of bodies) put(b);
  let t = -5;
  let next = 0;
  let ticked = 0;
  let last = performance.now();
  let wake = 0;
  let light = false;
  const gusts = gustsOf(run.foe).map((p) => p.from);
  const tick = (now: number): void => {
    if (battle !== playing) return;
    const dt = Math.min(now - last, 60) * pace.speed;
    last = now;
    playing.paused = now < wake;
    if (!playing.paused) t += dt * 0.01;
    playing.t = t;
    const { result } = playing;
    while (next < result.beats.length && result.beats[next]!.t <= t && now >= wake) {
      const beat = result.beats[next]!;
      const evo = 'id' in beat ? crew.get(beat.id)?.evo : undefined;
      if (evo && !begun.has(evo)) {
        begun.add(evo);
        wake = now + (pace.speed > 1 ? 480 : 950);
        become(evo, crew.get((beat as Act).id)!);
        break;
      }
      next++;
      play(beat);
    }
    while (ticked < t && ticked < result.time) if (result.steps[++ticked]?.held) holding();
    if (gusts.length && t >= gusts[0]!) {
      gusts.shift();
      squall();
    }
    const k = Math.min(result.steps.length - 1, Math.max(1, Math.floor(t)));
    move(result, t < 1 ? 0 : k, dt);
    el.night.style.setProperty('--at', `${Math.min(100, (100 * Math.max(0, t)) / DAWN)}%`);
    if (!light && t >= DAWN && t < result.time) {
      light = true;
      el.sky.classList.add('dawn');
      shout('날이 밝아요!', 'cry', 0.2);
    }
    if (!result.skill) {
      const more = worth(t);
      skill.querySelector('small')!.textContent = `지금 +${sec(more)}초`;
      skill.classList.toggle('idle', more < 3);
    }
    for (const { every, rim } of rims) rim.style.setProperty('--p', String(Math.max(0, t % every) / every));
    if (next < result.beats.length) requestAnimationFrame(tick);
    else {
      skill.disabled = true;
      window.setTimeout(() => {
        if (battle !== playing) return;
        battle = null;
        dropKite();
        done(playing.result);
      }, result.won ? 900 : 1100);
    }
  };
  requestAnimationFrame(tick);
}
function move(result: Result, k: number, dt: number): void {
  const step = result.steps[k];
  if (!step) return;
  const tall = el.sky.clientHeight;
  const w = el.sky.clientWidth;
  drawn = Math.max(0, drawn - dt / 1500);
  bodies.forEach((b, i) => {
    const at = step.at[i]!;
    if (b.state === 'gone') return;
    if (at >= 0 && b.state === 'out') b.state = 'in';
    if (b.state === 'out') return;
    const half = b.size / 2;
    const end = tall - (b.who === 'chief' ? 78 : b.who === 'piece' ? 66 : 58) - (b.who === 'small' ? (i % 3) * 7 : 0);
    if (at >= 0) {
      const want = -half + (end + half) * (1 - at);
      b.y += (want - b.y) * Math.min(1, dt / 90);
    }
    const sway = b.who === 'chief' ? 0 : Math.sin(k * 0.35 + i * 2.1) * 2.5;
    const x = b.lane * w;
    b.x += (x + (w / 2 - x) * 0.62 * Math.min(1, drawn) + sway - b.x) * Math.min(1, dt / 120);
    put(b);
    if (b.who !== 'small') {
      const u = b.node.querySelector<HTMLElement>('.bar u')!;
      u.style.transform = `scaleX(${step.hp[i]! / b.hp})`;
      const em = b.node.querySelector('.bar em');
      if (em) em.textContent = String(step.hp[i]);
    }
  });
}
/** A gust comes down: everybody in it at once. */
function squall(): void {
  const n = h('i.squall', { svg: SQUALL });
  el.sky.append(n);
  shout('돌풍!', 'wind', 0.34);
  sound.fan();
  n.animate([{ transform: 'translateX(-105%)', opacity: 1 }, { transform: 'translateX(-10%)', opacity: 0.9, offset: 0.5 }, { transform: 'translateX(105%)', opacity: 0.2 }], { duration: quick(900), easing: 'ease-in-out' }).onfinish = () => n.remove();
}
/** The first time an evolution does its deed in a fight: everything waits for its picture and its name. */
function become(evo: Evo, a: Active): void {
  const box = boxOf(a.thing.id)!;
  const from = spot(box);
  const s = local(el.sky);
  sound.evolve();
  const n = h('div.become', null, h('i', { svg: evolved(evo, a.thing.el) }), h('b', null, EVO[evo]));
  el.fx.append(n);
  const at = (x: number, y: number, k: number): string => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k})`;
  const ms = pace.speed > 1 ? 620 : 1250;
  n.animate([{ transform: at(from.x, from.y, 0.25), opacity: 0.6 }, { transform: at(s.x, s.y - 8, 1.12), opacity: 1, offset: 0.3 }, { transform: at(s.x, s.y - 8, 1), opacity: 1, offset: 0.8 }, { transform: at(s.x, s.y - 26, 1.1), opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => n.remove();
  box.animate([{ filter: 'none' }, { filter: 'brightness(1.9) drop-shadow(0 0 12px #ffe27a)' }, { filter: 'none' }], { duration: ms });
}

const hitBody = (b: Body): void => {
  b.node.firstElementChild!.animate([{ filter: 'brightness(2.6)' }, { filter: 'none' }], { duration: quick(170) });
};
function layers(b: Body): void {
  for (const kind of ['fog', 'shell'] as const) b.node.querySelectorAll<SVGElement>(`.layer.${kind}`).forEach((n) => n.classList.toggle('off', Number(n.dataset.n) >= b[kind]));
}
function play(beat: Beat): void {
  if (beat.type === 'end') {
    if (beat.won) window.setTimeout(() => burst(local(el.sky), 18, '#fff6d8', 70), quick(300));
    else el.sky.classList.add('dark');
    return;
  }
  if (beat.type === 'skill') return bark();
  if (beat.type === 'fall') {
    const wait = Math.max(0, (landing.get(beat.by) ?? 0) - performance.now());
    window.setTimeout(() => fall(bodies[beat.u]!, beat.by), wait);
    return;
  }
  if (beat.type === 'burn') {
    for (const x of beat.blows) {
      const b = bodies[x.u]!;
      did.get(x.by)!.harm += x.n;
      if (b.who === 'chief' && x.n) pop(String(x.n), `fire.small${b.hide ? '.half' : ''}`, { x: place(b).x + ((beat.t * 37) % 60) - 30, y: place(b).y + 8 });
      lit(b);
    }
    for (const id of new Set(beat.blows.map((x) => x.by))) redo(id);
    return;
  }
  if (beat.type === 'jump') {
    const [from, to] = [bodies[beat.from]!, bodies[beat.to]!];
    fly(place(from), to, h('i.spark', { svg: elIcon('fire') }), 190, () => lit(to), { from: 1, to: 1.2, arc: 18 });
    sound.fire(false);
    return;
  }
  const a = crew.get(beat.id)!;
  const box = boxOf(beat.id)!;
  const look = a.out ? 'plain' : lookOf(a.thing, a.ice);
  if (beat.type === 'hold') {
    dropKite();
    box.classList.add('away');
    const label = h('b', null, `${sec(beat.n)}초`);
    const node = h('div.bigkite', null, h('i', { svg: a.evo ? evolved(a.evo, a.thing.el) : bareTool('kite', look) }), h('span', null, h('i', { svg: JOBS.time }), label));
    el.sky.append(node);
    const from = spot(box);
    const to = local(node);
    node.animate([{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(.5)` }, { transform: 'none' }], { duration: quick(200), easing: 'ease-out' });
    sound.fan();
    sound.shield();
    shout('붙잡았다!', 'plain', 0.42);
    hold = { node, label, left: beat.n, id: beat.id };
    return;
  }
  if (beat.type === 'carry') {
    const kite = hold?.node;
    hold = null;
    shout('훨훨!', 'wind', 0.4);
    sound.fan();
    sound.fuse();
    if (kite) kite.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(60px,-${el.sky.clientHeight + 60}px) rotate(24deg) scale(1.3)`, opacity: 1 }], { duration: quick(700), easing: 'ease-in' }).onfinish = () => {
      kite.remove();
      box.classList.remove('away');
    };
    for (const x of beat.blows) {
      const b = bodies[x.u]!;
      did.get(beat.id)!.harm += x.n;
      hitBody(b);
      if (b.who === 'small') {
        // What dies of it goes up with the kite.
        const gone = h('i.taken', { svg: b.node.firstElementChild!.innerHTML });
        fly(place(b), { x: place(b).x + 50, y: -30 }, gone, 640, () => {}, { from: 1, to: 0.8 });
      } else pop(String(x.n), 'dealt', place(b));
    }
    redo(beat.id);
    return;
  }
  act(beat, a, box, look);
}
function dropKite(): void {
  if (hold) {
    hold.node.remove();
    hold = null;
  }
}
/** A tenth of a second in which the kite stands on the roof. */
function holding(): void {
  if (!hold) return;
  hold.left--;
  did.get(hold.id)!.bought++;
  hold.label.textContent = `${sec(hold.left)}초`;
  if (hold.left % 3 === 0) redo(hold.id);
  if (hold.left > 0 || crew.get(hold.id)!.evo === 'carry') return;
  const { node } = hold;
  hold = null;
  node.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) rotate(50deg)', opacity: 0 }], { duration: quick(300) }).onfinish = () => node.remove();
}
function lit(b: Body): void {
  if (b.state !== 'in') return;
  b.node.classList.add('lit');
  clearTimeout(Number(b.node.dataset.timer));
  b.node.dataset.timer = String(window.setTimeout(() => b.node.classList.remove('lit'), 700 / pace.speed));
}
function fall(b: Body, by: number): void {
  if (b.state === 'gone') return;
  const at = place(b);
  b.state = 'gone';
  kills++;
  const d = did.get(by);
  if (d) d.kills++;
  redo(by);
  counted();
  sound.kill(kills / bodies.length);
  burst(at, b.who === 'small' ? 4 : 14, b.who === 'small' ? '#d6ceef' : '#fff6d8', b.who === 'small' ? 17 : 52);
  b.node.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.5 }], { duration: quick(190), fill: 'forwards' }).onfinish = () => (b.node.hidden = true);
  if (b.who !== 'small') shake(b.who === 'chief' ? 7 : 3);
}
function bark(): void {
  const from = local(el.dog);
  sound.bark();
  shout('멍멍!', 'cry', 0.5);
  el.dog.classList.add('loud');
  window.setTimeout(() => el.dog.classList.remove('loud'), quick(700));
  el.dog.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(1.5)', offset: 0.25 }, { transform: 'translateY(0) scale(1.35)', offset: 0.6 }, { transform: 'none' }], { duration: quick(700) });
  const s = local(el.sky);
  for (let i = 0; i < 3; i++) fly({ x: from.x + 14, y: from.y - 6 }, s, h('i.ring.bark'), 260, () => !i && shake(5), { delay: i * 80, from: 0.3, to: 2.4 });
}

/** Each tool moves in its own way; the element decides the colour and what happens on arrival. */
function act(beat: Act, a: Active, box: HTMLElement, look: Look): void {
  const tool = a.thing.tool!;
  const from = spot(box);
  const big = a.thing.lv > 1;
  const art = box.querySelector('.art')!;
  const flight = tool === 'arrow' ? 240 : tool === 'salt' ? 260 : tool === 'bell' ? 300 : tool === 'fan' ? 260 : tool === 'bean' ? 280 : tool === 'sieve' ? 300 : 0;
  landing.set(beat.id, performance.now() + quick(flight) + 10);
  for (const id of a.bells) boxOf(id)?.querySelector('.art')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: quick(260) });
  if (beat.wide) drawn = Math.min(drawn, 0.25);
  let heard = false;
  const land = (i: number): void => {
    const blow = beat.blows[i];
    if (!blow) return;
    const b = bodies[blow.u]!;
    const at = place(b);
    const d = did.get(beat.id)!;
    d.harm += blow.n;
    if (blow.crit) d.crits++;
    const misty = b.fog > 0;
    if (tool === 'bean') {
      // Every bean takes a layer of each off; the porridge takes them all.
      const all = a.evo === 'porridge';
      b.shell = all ? 0 : Math.max(0, b.shell - PEEL.shell);
      b.fog = all ? 0 : Math.max(0, b.fog - PEEL.fog);
    } else if (blow.cleared) b.fog = Math.max(0, b.fog - 1);
    if (blow.cracked) b.shell = 0;
    if (blow.how === 'bounce') b.shell = Math.max(0, b.shell - 1);
    if (blow.cleared || blow.cracked || blow.how === 'bounce') layers(b);
    if (blow.cleared && misty && (b.who === 'chief' || b.who === 'piece')) shout(b.fog ? '휘잉!' : '안개 걷혔다!', 'wind');
    if (blow.cracked) {
      if (b.who === 'chief' || b.who === 'piece') shout('다 깨졌다!', 'crack');
      sound.crack();
      burst(at, 6, '#c9a878', 34);
    }
    if (blow.how === 'bounce') {
      pop('팅', 'none', at);
      sound.ting();
    } else if (blow.how === 'none' && !blow.n) pop('안 통함', 'none', at);
    if (blow.lit) lit(b);
    if (blow.chill) {
      b.node.classList.add(a.ice ? 'iced' : 'wet');
      window.setTimeout(() => b.node.classList.remove('iced', 'wet'), (blow.chill * 100) / pace.speed);
    }
    if (a.thing.el === 'bolt' && !a.out && blow.how !== 'bounce') lightning(at, a.times > 1);
    if (blow.n) {
      hitBody(b);
      if (blow.crit) critical(blow.n, at);
      else if (b.who !== 'small') pop(String(blow.n), b.hide ? 'dealt.half' : 'dealt', { x: at.x + ((beat.id * 37 + beat.t * 23) % 100) - 50, y: at.y + ((beat.id * 17 + beat.t * 11) % 40) - 14 });
    }
    if (!heard) {
      heard = true;
      if (blow.n) sound.hit(blow.n);
      if (blow.lit) sound.fire(a.times > 1);
      if (blow.chill) sound.water(a.ice);
      if (a.thing.el === 'bolt' && blow.n) sound.bolt(a.times > 1);
    }
    redo(beat.id);
  };
  const landAll = (): void => beat.blows.forEach((_, i) => land(i));
  const boosted = a.times > 1 && beat.blows.some((x) => x.how !== 'none');
  if (boosted) window.setTimeout(() => shout({ fire: '활활!', bolt: '찌릿!', water: '꽁꽁!', wind: '' }[a.thing.el!], a.ice ? 'ice' : a.thing.el!), quick(flight));
  if (tool === 'arrow') {
    art.animate([{ transform: 'none' }, { transform: 'translateY(12px) scale(.9)', offset: 0.3 }, { transform: 'translateY(-10px) scale(1.1)' }, { transform: 'none' }], { duration: quick(300) });
    sound.arrow();
    beat.blows.forEach((blow, i) => {
      const to = bodies[blow.u]!;
      const p = place(to);
      const turn = (Math.atan2(p.x - from.x, from.y - p.y) * 180) / Math.PI;
      fly(from, to, h(`i.shot.${look}${big ? '.big' : ''}`, null, h('i.trail'), h('i.shaft', { svg: bareTool('arrow', look) })), flight, () => land(i), { turn, from: 0.9, to: i ? 0.6 : 1 });
    });
  } else if (tool === 'salt') {
    art.animate([{ transform: 'none' }, { transform: 'rotate(-26deg) translateY(-6px)', offset: 0.35 }, { transform: 'rotate(14deg)' }, { transform: 'none' }], { duration: quick(340) });
    sound.salt();
    beat.blows.forEach((blow, i) => {
      for (let k = 0; k < (calm ? 1 : 3); k++) fly(from, bodies[blow.u]!, h(`i.grain.${look}`), flight - 20 + k * 10, () => !k && land(i), { arc: (i - 1.5) * 26 + (k - 1) * 12, from: 0.6, to: 1, delay: k * 14 });
    });
  } else if (tool === 'bean') {
    art.animate([{ transform: 'none' }, { transform: 'translateY(8px) scale(.92)', offset: 0.3 }, { transform: 'translateY(-10px) scale(1.06)' }, { transform: 'none' }], { duration: quick(340) });
    sound.salt();
    beat.blows.forEach((blow, i) => fly(from, bodies[blow.u]!, h(`i.grain.bean.${look}`), flight - 20, () => land(i), { arc: (i - 2.5) * 22, from: 0.7, to: 1 }));
  } else if (tool === 'sieve') {
    art.animate([{ transform: 'none' }, { transform: 'rotate(-14deg) scale(1.1)', offset: 0.4 }, { transform: 'none' }], { duration: quick(360) });
    sound.rustle();
    (beat.held ?? []).forEach((u, i) => {
      const b = bodies[u]!;
      const stop = Math.round(a.n * (b.who === 'chief' ? HEAVY : 1));
      if (!i) did.get(beat.id)!.bought += stop;
      fly(from, b, h('i.net', { svg: bareTool('sieve', look) }), flight, () => {
        if (b.state === 'gone') return;
        b.node.querySelector('.held')?.remove();
        const n = h('i.held', null, h('i', { svg: bareTool('sieve', look) }), h('b', null, '구멍 세는 중'));
        b.node.append(n);
        window.setTimeout(() => n.remove(), (stop * 100) / pace.speed);
      }, { from: 0.8, to: 1 });
    });
    window.setTimeout(() => {
      landAll();
      redo(beat.id);
    }, quick(flight));
  } else if (tool === 'fan') {
    art.animate([{ transform: 'rotate(-34deg)' }, { transform: 'rotate(34deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'none' }], { duration: quick(420) });
    sound.fan();
    did.get(beat.id)!.bought += beat.push ?? 0;
    const s = local(el.sky);
    for (let i = 0; i < 3; i++) fly(from, { x: s.x + (i - 1) * s.w * 0.3, y: s.y + s.h * 0.1 }, h('i.gust', { svg: gust(look) }), flight + i * 40, () => {
      if (i) return;
      landAll();
      if (beat.gather) {
        drawn = 1.5;
        shout('휘리릭!', 'wind', 0.45);
      }
    }, { from: 0.35, to: big ? 1.6 : 1.2 });
  } else if (tool === 'bell') {
    art.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(24deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }], { duration: quick(520) });
    sound.bell(look === 'wind');
    const ring = h(`i.ring.${look}`);
    el.fx.append(ring);
    ring.animate([{ transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.3)`, opacity: 1 }, { transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(${big ? 2.6 : 2.1})`, opacity: 0 }], { duration: quick(620) }).onfinish = () => ring.remove();
    beat.blows.forEach((blow, i) => fly(from, bodies[blow.u]!, h(`i.ring.${look}.sent`), flight, () => land(i), { from: 0.4, to: 1 }));
  } else landAll();
}
/**
 * The pieces break off the chief: it stands over the house, the pieces that were beaten shake while a sound climbs, everything holds its breath, and off they fly.
 * `before`: the pieces that were on it. Ends when they are gone; the chief stays in the sky with its holes.
 */
export async function tear(before: readonly number[], pieces: readonly number[], count: string): Promise<void> {
  const rest = before.filter((p) => !pieces.includes(p));
  const figure = h('i.chief', { svg: boss(before) });
  const told = h('b.told', null);
  const node = h('div.torn', null, figure, told);
  el.sky.append(node);
  const gone = (): boolean => !node.isConnected;
  const wait = (ms: number): Promise<void> => new Promise((done) => window.setTimeout(done, ms));
  const bits = pieces.map((p) => node.querySelector<SVGElement>(`[data-bit='${p}']`)!);
  if (!calm) figure.animate([{ transform: 'translateY(-70px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
  await wait(calm ? 300 : 380);
  if (gone()) return;
  sound.climb(0.85);
  if (!calm) bits.forEach((b, i) => b.animate(Array.from({ length: 13 }, (_, k) => ({ transform: `translate(${(k % 2 ? 1 : -1) * k * 0.45}px, ${(k % 3) - 1}px)`, filter: `brightness(${1 + k * 0.06})` })), { duration: 850, delay: i * 30, fill: 'forwards' }));
  // The short silence before it breaks.
  await wait(1120);
  if (gone()) return;
  sound.snap(pieces.length);
  buzz([40, 30, 90]);
  const spots = bits.map((b) => local(b));
  figure.innerHTML = boss(rest);
  const s = local(el.sky);
  const flash = h('i.flash');
  node.prepend(flash);
  flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
  shake(8);
  pieces.forEach((p, i) => {
    const from = spots[i]!;
    const away = { x: from.x + (from.x < s.x - 8 ? -1 : from.x > s.x + 8 ? 1 : i % 2 ? 0.5 : -0.5) * s.w * 0.5, y: from.y + (from.y < s.y ? -60 : 70) };
    burst(from, 16, '#ffe9a8', 54);
    const bitNode = h('i.off', { svg: bitPicture(p) });
    el.fx.append(bitNode);
    const at = (q: Spot, k: number, turn: number): string => `translate(${q.x}px,${q.y}px) translate(-50%,-50%) rotate(${turn}deg) scale(${k})`;
    bitNode.animate([{ transform: at(from, 1, 0), opacity: 1 }, { transform: at({ x: (from.x * 2 + away.x) / 3, y: (from.y * 2 + away.y) / 3 }, 1.35, 60), opacity: 1, offset: 0.35 }, { transform: at(away, 0.3, 240), opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => bitNode.remove();
  });
  if (!calm) figure.animate([{ transform: 'scale(1)' }, { transform: 'scale(.84)' }, { transform: 'scale(.95)' }], { duration: 420, fill: 'forwards' });
  const word = h('b.done', null, '액땜했어요!');
  node.append(word);
  word.animate([{ transform: 'scale(.2) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(-4deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(1) rotate(-4deg)' }], { duration: 430, easing: 'ease-out' });
  told.textContent = count;
  await wait(900);
}
/** Takes away whatever a fight left behind. */
export function clearSky(): void {
  battle = null;
  el.sky.classList.remove('dark', 'dawn');
  dropKite();
  app.querySelectorAll('.bigkite, .torn').forEach((n) => n.remove());
  el.dog.classList.remove('loud');
}
