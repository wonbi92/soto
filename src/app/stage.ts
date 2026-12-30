import { balance, BEAM, createGame, isExposed, neighbours, roomsOf, SHAPES, toBurn, type GameEvent, type GameState, type Kind } from '../core';
import { buzz, type Sound } from './audio';
import { h } from './dom';
import type { Fx } from './fx';
import { HOUSE, KIND_ICONS, LUCK_COLOURS, MAGPIE, pictogram } from './icons';
import { S } from './strings';
import { Strip, type Fire } from './strip';

/** Milliseconds. Every number that decides how the game feels is here. */
const T = {
  fly: 150, bean: 150, gap: 64, fastest: 34, open: 45,
  /** A chain, one beat after the other. Each row: the first time this fire is ever seen, the second, later on. */
  hold: 170,
  wake: [560, 460, 380], pair: [950, 700, 520],
  /** The shape lies on the board before it burns, then the next one waits. */
  stamp: [300, 220, 160], after: [250, 190, 140],
  /** A glowing tag calls a talisman: the spark on its way, then the jump. */
  spark: 260, jump: 200,
  /** From the second tag of a talisman on its shape is known, and a long run rattles along. */
  again: 0.6, run: 0.35,
  /** From the fourth link on every link is this much quicker than the last, down to `least`. */
  tempo: 0.8, least: 0.36,
  /** Hurried along, by this much. */
  hurry: 10,
  leave: 110, end: 320,
};
const COLOURS = ['#f2779f', '#f19a26', '#4f97f0', '#82c341', '#a97df0'];

interface Paper {
  el: HTMLElement;
  slot: number;
  /** When its last planned act happens. */
  busy: number;
  ticks: number;
  smoking: boolean;
  /** Whose fire it burns with. */
  shapes: Kind[];
  pace: number;
  tempo: number;
}

/** The lanes, as far as the stage has a say in them. */
export interface Fuel {
  at(lane: number): DOMRect;
  take(lane: number): DOMRect;
  release(lane: number, paper: HTMLElement, still: boolean): void;
}

export function talisman(kind: Kind, share: number, extra = ''): HTMLElement {
  const face = h('span.face', null, h('span.seal', { svg: KIND_ICONS[kind] }), h('span.pic', { svg: pictogram([kind]) }));
  return h(`div.talisman${extra}`, { 'data-kind': kind }, face, h('b', null, share));
}

/**
 * The house and the gate. The engine has already decided everything; this plays its events on one shared timeline,
 * where every talisman keeps its own clock, so the runs of several taps overlap. A tag never falls before the one that covered it.
 * Fire is the exception: once a talisman catches, everything else holds still and the chain goes one beat at a time.
 */
export class Stage {
  readonly house = h('div.house', { svg: HOUSE });
  readonly tags = h('div.tags');
  readonly board = h('div.board', null, this.house, this.tags);
  readonly scene = h('div.scene', null, h('div.stars'), h('div.warmth'), this.board, h('div.veil'));
  readonly strip = new Strip();
  readonly slots = h('div.slots');
  readonly papers = h('div.papers');
  readonly gate = h('div.gate', null, this.slots, this.papers);
  readonly flash = h('div.flash');

  private state!: GameState;
  private cells: (HTMLElement | null)[] = [];
  /** When each cell became open air on screen; Infinity while its tag is up. */
  private gone: number[] = [];
  private queue: { at: number; run: () => void }[] = [];
  private live = new Map<number, Paper>();
  /** The stage's own clock: it runs like the real one, and faster while the player is in a hurry. */
  private clock = performance.now();
  private real = performance.now();
  private hurryTo = 0;
  /** When everything planned so far is over, and when the last chain is. */
  private end = 0;
  private chainEnd = 0;
  private slotOf = new Map<number, number>();
  private nextSmoke = 0;
  private size = 20;
  private origin = { x: 0, y: 0 };
  private slotAt: { x: number; y: number }[] = [];
  private standing = 0;
  private total = 1;
  private lights = 0;
  /** By colour, tags less share, as far as the screen has got. */
  private short: number[] = [];

  constructor(private readonly root: HTMLElement, private readonly fx: Fx, private readonly sound: Sound, private readonly fuel: Fuel, private readonly goal: (left: number) => void) {
    const frame = (): void => {
      this.advance(performance.now());
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  /** A chain is on screen right now, at its own pace. */
  get chaining(): boolean {
    return this.root.classList.contains('ablaze') && this.clock >= this.hurryTo;
  }

  private at(when: number, run: () => void): void {
    let i = this.queue.length;
    while (i > 0 && this.queue[i - 1]!.at > when) i--;
    this.queue.splice(i, 0, { at: when, run });
  }

  /** Plays what is still to come much faster. */
  hurry(): void {
    this.hurryTo = Math.max(this.hurryTo, this.end);
  }

  private advance(now: number): void {
    const dt = Math.min(100, now - this.real);
    this.real = now;
    const rate = this.clock < this.hurryTo ? T.hurry : 1;
    this.fx.rate = this.sound.rate = rate;
    this.clock += dt * rate;
    while (this.queue.length && this.queue[0]!.at <= this.clock) this.queue.shift()!.run();
    if (now > this.nextSmoke) {
      this.nextSmoke = now + 210;
      for (const p of this.live.values())
        if (p.smoking) {
          const c = this.slotAt[p.slot];
          if (c) this.fx.smoke(c.x, c.y - 26, 11);
        }
    }
    this.fx.draw(now);
  }

  /** Shows a state at once, dropping whatever was still playing. `lights` is how many lights earlier levels have lit. */
  show(state: GameState, lights: number, enter: boolean): void {
    this.state = state;
    this.queue = [];
    this.live.clear();
    this.fx.clear();
    this.hurryTo = this.end = this.chainEnd = 0;
    this.root.classList.remove('hush', 'ablaze');
    this.lights = lights;
    // A beam never opens.
    this.gone = state.tags.map((t) => (t === null ? 0 : Infinity));
    this.standing = state.tags.filter((t) => t !== null && t !== BEAM).length;
    this.total = [...state.def.rows.join('')].filter((c) => c !== '.' && c !== '#').length;
    this.strip.asks = toBurn(createGame(state.def)) > 0;
    this.short = balance(state);
    this.need(true);
    this.board.style.setProperty('--cols', String(state.cols));
    this.board.style.setProperty('--rows', String(state.def.rows.length));
    const beams: HTMLElement[] = [];
    this.cells = state.tags.map((kind, c) => {
      if (kind === null) return null;
      const x = c % state.cols;
      const y = Math.floor(c / state.cols);
      if (kind === BEAM) {
        beams.push(h('i.beam', { style: `--x:${x};--y:${y}` }));
        return null;
      }
      const el = h(`i.tag${isExposed(state, c) ? '' : '.deep'}`, { 'data-kind': kind, 'data-cell': c, svg: KIND_ICONS[kind], style: `--x:${x};--y:${y};--r:${((c * 37) % 9) - 4}deg` });
      if (enter) el.animate([{ opacity: 0, transform: 'scale(1.7) rotate(12deg)' }, { opacity: 1, transform: 'rotate(var(--r))' }], { duration: 200, delay: 16 * (x + y), fill: 'backwards', easing: 'ease-out' });
      return el;
    });
    this.tags.replaceChildren(...beams, ...this.cells.filter((c) => c !== null));
    const n = state.slots.length;
    this.gate.style.setProperty('--n', String(n));
    this.slots.replaceChildren(...state.slots.map((_, i) => h(`div.slot${i === 4 ? '.lent' : ''}`, i === 4 ? { 'aria-label': S.magpieHere } : null, i === 4 ? h('span.magpie', { svg: MAGPIE }) : null)));
    this.papers.replaceChildren();
    state.slots.forEach((t, i) => {
      if (!t) return;
      const p = this.paper(t.id, t.kind, t.left, i);
      p.smoking = true;
      p.el.classList.add('waiting');
    });
    this.pressure(state);
    this.glow();
    this.layout();
  }

  /** Measures the page; call after a resize. */
  layout(): void {
    const root = this.root.getBoundingClientRect();
    const { cols, def } = this.state;
    const rows = def.rows.length;
    const box = this.scene.getBoundingClientRect();
    this.size = Math.floor(Math.min((box.width * 0.885) / cols, (box.height - 8) / (rows * 1.11)) * 4) / 4;
    this.board.style.setProperty('--c', `${this.size}px`);
    const tags = this.tags.getBoundingClientRect();
    this.origin = { x: tags.left - root.left, y: tags.top - root.top };
    this.slotAt = [...this.slots.children].map((s) => {
      const r = s.getBoundingClientRect();
      return { x: r.left - root.left + r.width / 2, y: r.top - root.top + r.height / 2 };
    });
    this.fx.resize(root.width, root.height);
  }

  private centre(cell: number): { x: number; y: number } {
    const { cols } = this.state;
    return { x: this.origin.x + ((cell % cols) + 0.5) * this.size, y: this.origin.y + (Math.floor(cell / cols) + 0.5) * this.size };
  }

  private paper(id: number, kind: Kind, left: number, slot: number, now = true): Paper {
    const el = talisman(kind, left, '.stuck');
    this.slotOf.set(id, slot);
    el.style.setProperty('--slot', String(slot));
    el.dataset.slot = String(slot);
    if (now) this.papers.append(el);
    const p: Paper = { el, slot, busy: 0, ticks: 0, smoking: false, shapes: [], pace: 0, tempo: 1 };
    this.live.set(id, p);
    return p;
  }

  /** How full the gate is follows the engine, not the animation. */
  private pressure(state: GameState): void {
    const free = state.slots.filter((s) => s === null).length;
    [...this.slots.children].forEach((el, i) => {
      el.classList.toggle('taken', state.slots[i] !== null);
      el.classList.toggle('last', free === 1 && state.slots[i] === null && state.status === 'playing');
    });
  }

  private glow(): void {
    const part = 1 - this.standing / this.total;
    this.root.style.setProperty('--glow', ((this.lights + part * 0.6) / 12).toFixed(3));
    this.house.querySelectorAll<SVGElement>('[data-light]').forEach((g) => {
      const n = Number(g.dataset.light);
      g.style.setProperty('--lit', n <= this.lights ? '1' : n === this.lights + 1 ? (part * 0.45).toFixed(2) : '0');
    });
  }

  /** Tells the page what still has to burn, by colour and altogether. */
  private need(now = false): void {
    const some = this.short.map((n) => Math.max(0, n));
    this.strip.need(some, now);
    this.goal(some.reduce((a, b) => a + b));
  }

  /**
   * Plays what one tap did. `from` is where the talisman lay in its lane; `still` that the lanes wait to be told what leaves them; `sight` says how often a fire has been seen before.
   */
  play(after: GameState, events: GameEvent[], from: DOMRect, still: boolean, sight: (shapes: Kind[]) => number, done: (outcome: 'won' | 'lost') => void): void {
    const now = this.clock;
    const kinds = [...after.def.rows.join('')].map(Number);
    this.state = after;
    this.pressure(after);
    this.strip.clear();
    // A tap in the middle of a chain hurries it along; what the tap does comes after it.
    const start = Math.max(now, this.chainEnd);
    if (this.chainEnd > now) this.hurry();
    let end = start;
    let spare = 0;
    /** The next beat of the chain. */
    let beat = 0;
    let burnt = 0;
    let links = 0;
    /** Called by fire: it burns as soon as it lands. */
    let called = false;
    const tempo = (link: number) => Math.max(T.least, T.tempo ** Math.max(0, link - 3));
    const fires: Fire[] = [];
    /** Lighters stay on the gate until they have passed their fire on. */
    const passes = new Map<number, number>();
    events.forEach((e, i) => e.type === 'ignite' && e.by !== null && passes.set(e.by, i));
    const owing = new Map<number, Paper>();
    const kindOf = new Map<number, Kind>();

    events.forEach((e, i) => {
      if (e.type === 'stick') {
        // Whoever is still finishing here on screen floats up and leaves the slot to the new one.
        this.papers.querySelectorAll(`[data-slot="${e.slot}"]`).forEach((old) => old.classList.add('over'));
        const p = this.paper(e.who, e.kind, e.share, e.slot);
        this.land(p, from, T.fly + 50);
        p.busy = Math.max(start, now + T.fly);
        this.at(now + T.fly, () => {
          this.sound.thud();
          buzz(8);
        });
      } else if (e.type === 'join') {
        const p = this.paper(e.who, e.kind, e.share, e.slot, false);
        const k = tempo(links + 1);
        const at = Math.max(beat, end) + 40;
        this.at(at, () => {
          this.sound.call(links, (T.spark * k) / 1000);
          this.call(e.cell, e.lane, T.spark * k);
        });
        const off = at + T.spark * k;
        beat = off + T.jump * k;
        this.at(off, () => {
          this.papers.querySelectorAll(`[data-slot="${e.slot}"]`).forEach((old) => old.classList.add('over'));
          this.papers.append(p.el);
          this.land(p, this.fuel.take(e.lane), T.jump * k + 40);
        });
        this.at(beat, () => this.sound.thud());
        called = true;
        end = Math.max(end, beat);
      } else if (e.type === 'hit' && !e.chain) {
        const p = this.live.get(e.who)!;
        const first = p.ticks === 0 ? T.bean : 0;
        const when = Math.max(p.busy + Math.max(T.fastest, T.gap - p.ticks * 3) + first, this.openAt(e.cell) + T.open);
        p.busy = when;
        const n = p.ticks++;
        this.gone[e.cell] = when;
        this.at(when - T.bean, () => this.throwBean(p, e.cell, false));
        this.at(when, () => {
          this.count(p, e.left);
          this.sound.tick(n, 0);
          this.drop(e.cell, false);
        });
        end = Math.max(end, when);
      } else if (e.type === 'hit') {
        const p = this.live.get(e.who)!;
        const n = p.ticks++;
        const quick = p.tempo * (n > 4 ? T.run : n > 1 ? T.again : 1);
        const lie = T.stamp[p.pace]! * quick;
        const at = beat;
        const when = at + lie;
        this.gone[e.cell] = when;
        const { shapes } = p;
        this.at(at - Math.min(T.bean, lie), () => this.throwBean(p, e.cell, true));
        this.at(at, () => {
          this.sound.stamp(n, e.chain);
          this.stamp(e.cell, shapes, lie + 90);
        });
        this.at(when, () => {
          this.count(p, e.left);
          this.sound.tick(n, e.chain);
          this.drop(e.cell, true);
        });
        p.busy = when;
        beat = when + T.after[p.pace]! * quick;
        end = Math.max(end, when);
      } else if (e.type === 'burn') {
        const far = Math.max(Math.abs((e.cell % after.cols) - (e.from % after.cols)), Math.abs(Math.floor(e.cell / after.cols) - Math.floor(e.from / after.cols)));
        const when = this.gone[e.from]! + far * 30 * this.live.get(e.who)!.tempo;
        this.gone[e.cell] = when;
        burnt++;
        const kind = kinds[e.cell]!;
        this.at(when, () => {
          this.sound.crackle();
          this.scorch(e.cell);
          this.short[kind]!--;
          this.need();
        });
        end = Math.max(end, when);
      } else if (e.type === 'wait') {
        const p = this.live.get(e.who)!;
        const when = Math.max(p.busy + 70, beat);
        this.at(when, () => {
          p.smoking = true;
          p.el.classList.remove('fire');
          p.el.classList.add('waiting');
          p.el.querySelector('.pic')!.innerHTML = pictogram([Number(p.el.dataset.kind) as Kind]);
          this.sound.smoulder();
        });
        p.ticks = Math.max(1, p.ticks);
        end = Math.max(end, when);
      } else if (e.type === 'ignite') {
        const p = this.live.get(e.who)!;
        const kind = e.shapes[0]!;
        kindOf.set(e.who, kind);
        const pair = e.shapes.length > 1;
        const seen = sight(e.shapes);
        p.pace = Math.min(2, seen);
        p.shapes = e.shapes;
        p.ticks = 1;
        links = e.chain;
        p.tempo = tempo(links);
        // Everything else comes to rest first.
        const at = Math.max(beat, end, this.end) + (called ? 0 : T.hold * p.tempo);
        called = false;
        const length = (pair ? T.pair : T.wake)[p.pace]! * p.tempo;
        const lands = at + (pair ? length * 0.42 : 0);
        const fire: Fire = { who: e.who, by: e.by, kind, shapes: e.shapes, lighter: e.by === null ? null : kindOf.get(e.by)! };
        fires.push(fire);
        this.at(at, () => {
          this.root.classList.add('hush', 'ablaze');
          this.strip.wake(fire, e.chain, seen === 0);
          p.el.classList.add('woken');
          if (pair) this.pass(this.slotOf.get(e.by!)!, p.slot, fire.lighter!, length * 0.42);
        });
        this.at(lands, () => this.ignite(p, e.chain, e.shapes));
        beat = at + length;
        this.at(beat - 60, () => {
          this.root.classList.remove('hush');
          p.el.classList.remove('woken');
        });
        if (e.by !== null && passes.get(e.by) === i) {
          const lighter = owing.get(e.by);
          if (lighter) this.at(at + length * 0.6, () => this.leave(lighter));
          owing.delete(e.by);
        }
        p.busy = beat;
        end = Math.max(end, beat);
      } else if (e.type === 'leave') {
        const p = this.live.get(e.who)!;
        this.live.delete(e.who);
        if ((passes.get(e.who) ?? -1) > i) owing.set(e.who, p);
        else {
          // Leftover share goes as soon as the last tag of its colour is off the house.
          const when = Math.max(p.busy, e.spare ? end : 0) + T.leave;
          this.at(when, () => this.leave(p));
        }
      } else if (e.type === 'discard') {
        // Its colour is gone in the engine; on screen it goes when the last such tag does.
        const last = this.gone.reduce((a, t, c) => (t !== Infinity && kinds[c] === e.kind ? Math.max(a, t) : a), now);
        // Never before one that lay in front of it.
        const when = Math.max(last, still ? Math.max(beat, end) : 0) + 160 + 90 * spare;
        const n = spare++;
        this.at(when, () => {
          this.sound.spare(n);
          this.fuel.release(e.lane, talisman(e.kind, e.share), still);
        });
        end = Math.max(end, when);
      } else if (e.type === 'win' || e.type === 'lose') {
        const last = this.gone.reduce((a, b) => (b === Infinity ? a : Math.max(a, b)), Math.max(end, beat));
        this.at(last + T.end + (fires.length ? 500 : 0), () => done(e.type === 'win' ? 'won' : 'lost'));
      }
    });
    if (fires.length) {
      end = Math.max(end, beat);
      this.chainEnd = end + 40;
      this.at(this.chainEnd, () => {
        this.root.classList.remove('hush', 'ablaze');
        this.tags.querySelectorAll('.glow').forEach((t) => t.classList.remove('glow'));
        this.strip.recap(fires, burnt);
      });
    }
    this.end = Math.max(this.end, end);
  }

  private count(p: Paper, left: number): void {
    p.el.lastElementChild!.textContent = String(left);
    p.el.classList.remove('kick');
    void p.el.offsetWidth;
    p.el.classList.add('kick');
  }

  /** The fire's shape on the board, cell for cell what the card shows. */
  private stamp(cell: number, shapes: Kind[], ms: number): void {
    const { cols, def } = this.state;
    const room = roomsOf(def);
    const { x, y } = this.centre(cell);
    const cells = new Map<string, { x: number; y: number; colour: string; dim: boolean }>();
    for (const kind of shapes)
      for (const [dx, dy] of SHAPES[kind]) {
        const cx = (cell % cols) + dx;
        const c = cell + dy * cols + dx;
        cells.set(`${dx},${dy}`, { x: dx, y: dy, colour: LUCK_COLOURS[kind]!, dim: cx < 0 || cx >= cols || room[c] !== room[cell] });
      }
    this.fx.stamp(x, y, this.size, [...cells.values()], ms);
  }

  /** The lighter's fire and its shape go over to the one it lights. */
  private pass(from: number, to: number, kind: Kind, ms: number): void {
    if (this.fx.rate > 1) return;
    const a = this.slotAt[from]!;
    const b = this.slotAt[to]!;
    for (let k = 0; k < 9; k++) {
      const q = k / 8;
      this.at(this.clock + ms * q, () => this.fx.flame(a.x + (b.x - a.x) * q, a.y - 6 - Math.sin(q * Math.PI) * 20, 24, 3));
    }
    const lighter = this.papers.querySelector(`[data-slot="${from}"]:not(.over)`);
    lighter?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-out' });
    const pic = h('span.pic.flying', { svg: pictogram([kind]), style: `left:${a.x - 23}px;top:${a.y - 40}px` });
    this.root.append(pic);
    pic.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.1)', offset: 0.25 }, { transform: `translate(${b.x - a.x}px,0) scale(1)` }], { duration: ms, easing: 'ease-in-out' }).onfinish = () => pic.remove();
    this.sound.pass(ms / 1000);
  }

  /** From where it lay to its slot. */
  private land(p: Paper, from: DOMRect, ms: number): void {
    const root = this.root.getBoundingClientRect();
    const to = this.slotAt[p.slot]!;
    const dx = from.left - root.left + from.width / 2 - to.x;
    const dy = from.top - root.top + from.height / 2 - to.y;
    p.el.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.1)` }, { transform: 'scale(1.16)', offset: 0.85 }, { transform: 'none' }], { duration: ms / this.fx.rate, easing: 'cubic-bezier(.3,.7,.4,1)' });
  }

  /** A spark goes from a glowing tag down to the head of a lane. */
  private call(cell: number, lane: number, ms: number): void {
    if (this.fx.rate > 1) return;
    const root = this.root.getBoundingClientRect();
    const to = this.fuel.at(lane);
    const a = this.centre(cell);
    const b = { x: to.left - root.left + to.width / 2, y: to.top - root.top + to.height / 2 };
    this.fx.ring(a.x, a.y, this.size * 1.3, 260);
    this.cells[cell]?.animate([{ scale: 1 }, { scale: 1.4 }, { scale: 1 }], { duration: 240 });
    for (let k = 0; k < 14; k++) {
      const q = k / 13;
      this.at(this.clock + ms * q, () => {
        const y = a.y + (b.y - a.y) * q * q;
        this.fx.flame(a.x + (b.x - a.x) * q, y, 15, 2);
        this.fx.sparks(a.x + (b.x - a.x) * q, y, 1, 40);
      });
    }
  }

  private openAt(cell: number): number {
    const near = neighbours(cell, this.state.cols, this.gone.length);
    return near.length < 4 ? 0 : Math.min(...near.map((n) => this.gone[n]!));
  }

  private throwBean(p: Paper, cell: number, hot: boolean): void {
    const a = this.slotAt[p.slot]!;
    const b = this.centre(cell);
    this.fx.bean(a.x, a.y - 14, b.x, b.y, T.bean, hot);
  }

  /** Takes the tag off the page and lights up the ones it covered. */
  private lift(cell: number, hot: boolean): HTMLElement | null {
    const el = this.cells[cell];
    if (!el) return null;
    this.cells[cell] = null;
    this.standing--;
    this.glow();
    for (const n of neighbours(cell, this.state.cols, this.cells.length)) {
      const near = this.cells[n];
      if (hot && near?.classList.contains('deep')) near.classList.add('glow');
      near?.classList.remove('deep');
    }
    return el;
  }

  private drop(cell: number, hot: boolean): void {
    const el = this.lift(cell, hot);
    if (!el) return;
    const { x, y } = this.centre(cell);
    const kind = Number(el.dataset.kind);
    this.fx.crumbs(x, y, COLOURS[kind]!, 3);
    if (hot) this.fx.flame(x, y, this.size * 0.7, 2);
    el.classList.remove('deep', 'glow');
    el.classList.add('off');
    const dx = ((cell * 53) % 61) - 30;
    const spin = dx * 6;
    el.animate(
      [
        { transform: 'rotate(var(--r)) scale(1.28)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px,-12px) rotate(${spin * 0.3}deg) scale(1.15)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${dx * 1.4}px,${this.size * 3.4}px) rotate(${spin}deg) scale(.75)`, opacity: 0 },
      ],
      { duration: 460, easing: 'cubic-bezier(.35,.1,.7,.9)', fill: 'forwards' },
    ).onfinish = () => el.remove();
  }

  private scorch(cell: number): void {
    const el = this.lift(cell, true);
    if (!el) return;
    const { x, y } = this.centre(cell);
    this.fx.flame(x, y, this.size * 0.8, 3);
    this.fx.sparks(x, y, 2, 100);
    el.classList.remove('deep', 'glow');
    el.classList.add('off', 'burning');
    el.animate(
      [
        { transform: 'rotate(var(--r)) scale(1.1)', opacity: 1 },
        { transform: 'rotate(var(--r)) scale(1.22)', opacity: 1, offset: 0.3 },
        { transform: 'translateY(-16px) rotate(24deg) scale(.15)', opacity: 0 },
      ],
      { duration: 420, easing: 'ease-in', fill: 'forwards' },
    ).onfinish = () => el.remove();
  }

  private ignite(p: Paper, chain: number, shapes: Kind[]): void {
    const pair = shapes.length > 1;
    const c = Math.min(chain + (pair ? 1.5 : 0), 6);
    const { x, y } = this.slotAt[p.slot]!;
    p.smoking = false;
    p.el.classList.remove('waiting');
    p.el.classList.add('fire');
    if (pair) p.el.querySelector('.pic')!.innerHTML = pictogram(shapes);
    this.sound.ignite(chain);
    if (pair) this.sound.merge();
    buzz(c === 1 ? 30 : [35, 30, 35 + c * 15]);
    // Around the card, never over it: what it says now is the point.
    this.fx.ring(x, y, 80 + c * 30, 460);
    this.fx.flame(x - 40, y + 6, 24, 3 + c);
    this.fx.flame(x + 40, y + 6, 24, 3 + c);
    this.fx.sparks(x, y - 44, 10 + c * 6, 220 + c * 40);
    this.flash.style.setProperty('--fx', `${x}px`);
    this.flash.animate([{ opacity: 0 }, { opacity: Math.min(0.5, 0.2 + c * 0.06), offset: 0.2 }, { opacity: 0 }], { duration: 340 + c * 60, easing: 'ease-out' });
    const push = c * 1.8;
    this.board.animate([{ transform: 'none' }, { transform: `translate(${-push}px,${push * 0.6}px)` }, { transform: `translate(${push}px,${-push * 0.6}px)` }, { transform: `translate(${-push * 0.5}px,0)` }, { transform: 'none' }], { duration: 170 + c * 45 });
  }

  private leave(p: Paper): void {
    p.smoking = false;
    const hot = p.el.classList.contains('fire');
    const { x, y } = this.slotAt[p.slot]!;
    if (hot) this.fx.flame(x, y, 20, 6);
    p.el.classList.remove('waiting', 'kick');
    const base = p.el.classList.contains('over') ? 'translateY(-44px) scale(.72)' : 'none';
    p.el.animate([{ transform: base, opacity: 1 }, { transform: 'translateY(-56px) scale(.55)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => p.el.remove();
  }

  /** The level is won: its light goes on. */
  win(): void {
    this.lights++;
    this.standing = this.total; // the next light waits for the next level
    this.glow();
    const g = this.house.querySelector(`[data-light="${this.lights}"]`);
    g?.classList.add('new');
    const root = this.root.getBoundingClientRect();
    const r = (g?.querySelector('.paper') ?? this.house).getBoundingClientRect();
    const x = r.left - root.left + r.width / 2;
    const y = r.top - root.top + r.height / 2;
    this.fx.glow(x, y, 130, 1000);
    this.fx.ring(x, y, 120, 700);
    this.fx.sparks(x, y, 22, 170);
    this.sound.light();
    buzz([20, 40, 20]);
  }

  lose(): void {
    this.sound.full();
    buzz([60, 40, 60]);
    this.gate.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 300 });
  }
}
