import { pairName } from '../content';
import { isExposed, neighbours, type GameEvent, type GameState, type Kind, type Mode } from '../core';
import { buzz, type Sound } from './audio';
import { h } from './dom';
import type { Fx } from './fx';
import { BRUSH, HOUSE, KIND_ICONS, MAGPIE, pictogram } from './icons';
import { S } from './strings';

/** Milliseconds. Every number that decides how the game feels is here. */
const T = {
  fly: 150, bean: 150, gap: 64, fastest: 34, open: 45,
  catch: 190, fireGap: 96, burn: 85, spread: 26, between: 340,
  /** Fire by shape: per cell of distance; and a fire passed on, which gets a moment of its own. */
  step: 45, pass: 170, merge: 330, afterPair: 640,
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
  /** Whose fire it burns with; empty in the plain mode. */
  shapes: Kind[];
}

export function talisman(kind: Kind, share: number, mode: Mode, extra = ''): HTMLElement {
  const seal = h('span.seal', { svg: KIND_ICONS[kind] });
  const face = mode === 'shape' ? h('span.face', null, seal, h('span.pic', { svg: pictogram([kind]) })) : h('span.face.old', null, h('span.brush', { svg: BRUSH }), seal);
  return h(`div.talisman${extra}`, { 'data-kind': kind }, face, h('b', null, share));
}

/**
 * The house and the gate. The engine has already decided everything; this plays its events on one shared timeline,
 * where every talisman keeps its own clock, so the runs of several taps overlap. A tag never falls before the one that covered it.
 */
export class Stage {
  readonly house = h('div.house', { svg: HOUSE });
  readonly tags = h('div.tags');
  readonly board = h('div.board', null, this.house, this.tags);
  readonly scene = h('div.scene', null, h('div.stars'), h('div.warmth'), this.board);
  readonly slots = h('div.slots');
  readonly papers = h('div.papers');
  readonly gate = h('div.gate', null, this.slots, this.papers);
  readonly callout = h('div.callout');
  readonly flash = h('div.flash');

  private state!: GameState;
  private cells: (HTMLElement | null)[] = [];
  /** When each cell became open air on screen; Infinity while its tag is up. */
  private gone: number[] = [];
  private queue: { at: number; run: () => void }[] = [];
  private live = new Map<number, Paper>();
  private lastFire = 0;
  private lastPair = false;
  private slotOf = new Map<number, number>();
  private nextSmoke = 0;
  private size = 20;
  private origin = { x: 0, y: 0 };
  private slotAt: { x: number; y: number }[] = [];
  private standing = 0;
  private total = 1;
  private lights = 0;

  constructor(private readonly root: HTMLElement, private readonly fx: Fx, private readonly sound: Sound, private readonly release: (lane: number, paper: HTMLElement) => void) {
    const frame = (): void => {
      this.advance(performance.now());
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  private at(when: number, run: () => void): void {
    let i = this.queue.length;
    while (i > 0 && this.queue[i - 1]!.at > when) i--;
    this.queue.splice(i, 0, { at: when, run });
  }

  private advance(now: number): void {
    while (this.queue.length && this.queue[0]!.at <= now) this.queue.shift()!.run();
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
    this.lights = lights;
    this.gone = state.tags.map((t) => (t === null ? 0 : Infinity));
    this.standing = state.tags.filter((t) => t !== null).length;
    this.total = [...state.def.rows.join('')].filter((c) => c !== '.').length;
    this.board.style.setProperty('--cols', String(state.cols));
    this.board.style.setProperty('--rows', String(state.def.rows.length));
    this.cells = state.tags.map((kind, c) => {
      if (kind === null) return null;
      const x = c % state.cols;
      const y = Math.floor(c / state.cols);
      const el = h(`i.tag${isExposed(state, c) ? '' : '.deep'}`, { 'data-kind': kind, 'data-cell': c, svg: KIND_ICONS[kind], style: `--x:${x};--y:${y};--r:${((c * 37) % 9) - 4}deg` });
      if (enter) el.animate([{ opacity: 0, transform: 'scale(1.7) rotate(12deg)' }, { opacity: 1, transform: 'rotate(var(--r))' }], { duration: 200, delay: 16 * (x + y), fill: 'backwards', easing: 'ease-out' });
      return el;
    });
    this.tags.replaceChildren(...this.cells.filter((c) => c !== null));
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
    this.callout.replaceChildren();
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
    this.root.style.setProperty('--gate', `${root.bottom - this.gate.getBoundingClientRect().top}px`);
    this.fx.resize(root.width, root.height);
  }

  private centre(cell: number): { x: number; y: number } {
    const { cols } = this.state;
    return { x: this.origin.x + ((cell % cols) + 0.5) * this.size, y: this.origin.y + (Math.floor(cell / cols) + 0.5) * this.size };
  }

  private paper(id: number, kind: Kind, left: number, slot: number): Paper {
    const el = talisman(kind, left, this.state.mode, '.stuck');
    this.slotOf.set(id, slot);
    el.style.setProperty('--slot', String(slot));
    el.dataset.slot = String(slot);
    this.papers.append(el);
    const p: Paper = { el, slot, busy: 0, ticks: 0, smoking: false, shapes: [] };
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

  /** Plays what one tap did. `from` is where the talisman lay in its lane. */
  play(after: GameState, events: GameEvent[], from: DOMRect, done: (outcome: 'won' | 'lost') => void): void {
    const now = performance.now();
    const root = this.root.getBoundingClientRect();
    this.state = after;
    this.pressure(after);
    let end = now;
    let spare = 0;

    events.forEach((e, i) => {
      if (e.type === 'stick') {
        // Whoever is still finishing here on screen floats up and leaves the slot to the new one.
        this.papers.querySelectorAll(`[data-slot="${e.slot}"]`).forEach((old) => old.classList.add('over'));
        const p = this.paper(e.who, e.kind, e.share, e.slot);
        const to = this.slotAt[e.slot]!;
        const dx = from.left - root.left + from.width / 2 - to.x;
        const dy = from.top - root.top + from.height / 2 - to.y;
        p.el.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.1)` }, { transform: 'scale(1.16)', offset: 0.85 }, { transform: 'none' }], { duration: T.fly + 50, easing: 'cubic-bezier(.3,.7,.4,1)' });
        p.busy = now + T.fly;
        this.at(p.busy, () => {
          this.sound.thud();
          buzz(8);
        });
      } else if (e.type === 'hit') {
        const p = this.live.get(e.who)!;
        const gap = e.chain ? T.fireGap : Math.max(T.fastest, T.gap - p.ticks * 3);
        const first = p.ticks === 0 ? T.bean : 0;
        const when = Math.max(p.busy + gap + first, this.openAt(e.cell) + T.open);
        p.busy = when;
        const n = p.ticks++;
        const { shapes } = p;
        this.gone[e.cell] = when;
        this.at(when - T.bean, () => this.throwBean(p, e.cell, e.chain > 0));
        this.at(when, () => {
          p.el.lastElementChild!.textContent = String(e.left);
          p.el.classList.remove('kick');
          void p.el.offsetWidth;
          p.el.classList.add('kick');
          this.sound.tick(n, e.chain);
          this.drop(e.cell, e.chain > 0);
          if (e.chain) for (const k of shapes) this.fx.shape(k, this.centre(e.cell).x, this.centre(e.cell).y, this.size);
        });
        end = Math.max(end, when);
      } else if (e.type === 'burn') {
        const far = Math.max(Math.abs((e.cell % after.cols) - (e.from % after.cols)), Math.abs(Math.floor(e.cell / after.cols) - Math.floor(e.from / after.cols)));
        const when = this.gone[e.from]! + (after.mode === 'shape' ? T.step * (far + 0.6) : T.burn + T.spread * (i % 4));
        this.gone[e.cell] = when;
        this.at(when, () => {
          this.sound.crackle();
          this.scorch(e.cell);
        });
        end = Math.max(end, when);
      } else if (e.type === 'wait') {
        const p = this.live.get(e.who)!;
        const when = p.busy + 70;
        this.at(when, () => {
          p.smoking = true;
          p.el.classList.remove('fire');
          p.el.classList.add('waiting');
          this.sound.smoulder();
        });
        p.ticks = Math.max(1, p.ticks);
        end = Math.max(end, when);
      } else if (e.type === 'ignite' || e.type === 'resume') {
        const p = this.live.get(e.who)!;
        const next = events[i + 1];
        const open = next?.type === 'hit' ? this.openAt(next.cell) : now;
        p.ticks = 1;
        if (e.type === 'resume') {
          p.busy = Math.max(p.busy, open);
          this.at(p.busy, () => {
            p.smoking = false;
            p.el.classList.remove('waiting');
          });
        } else {
          const when = Math.max(p.busy + 60, open + 30, e.chain > 1 ? this.lastFire + (this.lastPair ? T.afterPair : T.between) : 0);
          const pair = e.shapes.length > 1;
          this.lastFire = when;
          this.lastPair = pair;
          p.shapes = after.mode === 'shape' ? e.shapes : [];
          p.busy = when + (pair ? T.merge : T.catch);
          if (pair) {
            const a = this.slotAt[this.slotOf.get(e.by!)!]!;
            const b = this.slotAt[p.slot]!;
            this.at(when - T.pass, () => {
              for (let k = 0; k < 3; k++) this.fx.bean(a.x, a.y - 18, b.x, b.y - 18, T.pass + k * 25, true);
            });
          }
          this.at(when, () => this.ignite(p, e.chain, e.shapes));
        }
        end = Math.max(end, p.busy);
      } else if (e.type === 'leave') {
        const p = this.live.get(e.who)!;
        this.live.delete(e.who);
        // Leftover share goes as soon as the last tag of its colour is off the house.
        const when = Math.max(p.busy, e.spare ? end : 0) + T.leave;
        this.at(when, () => this.leave(p));
      } else if (e.type === 'discard') {
        // Its colour is gone in the engine; on screen it goes when the last such tag does.
        const when = this.gone.reduce((a, t, c) => (t !== Infinity && after.def.rows.join('')[c] === String(e.kind) ? Math.max(a, t) : a), now) + 160 + 90 * spare;
        const n = spare++;
        this.at(when, () => {
          this.sound.spare(n);
          this.release(e.lane, talisman(e.kind, e.share, after.mode));
        });
        end = Math.max(end, when);
      } else if (e.type === 'win' || e.type === 'lose') {
        const last = this.gone.reduce((a, b) => (b === Infinity ? a : Math.max(a, b)), end);
        this.at(last + T.end, () => done(e.type === 'win' ? 'won' : 'lost'));
      }
    });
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
  private lift(cell: number): HTMLElement | null {
    const el = this.cells[cell];
    if (!el) return null;
    this.cells[cell] = null;
    this.standing--;
    this.glow();
    for (const n of neighbours(cell, this.state.cols, this.cells.length)) this.cells[n]?.classList.remove('deep');
    return el;
  }

  private drop(cell: number, hot: boolean): void {
    const el = this.lift(cell);
    if (!el) return;
    const { x, y } = this.centre(cell);
    const kind = Number(el.dataset.kind);
    this.fx.crumbs(x, y, COLOURS[kind]!, 3);
    if (hot) {
      this.fx.flame(x, y, this.size * 0.95, 3);
      this.fx.sparks(x, y, 4, 150);
    }
    el.classList.remove('deep');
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
    const el = this.lift(cell);
    if (!el) return;
    const { x, y } = this.centre(cell);
    this.fx.flame(x, y, this.size * 1.05, 4);
    this.fx.sparks(x, y, 3, 120);
    el.classList.remove('deep');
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
    p.el.animate([{ transform: 'scale(1)' }, { transform: `scale(${1.3 + c * 0.06}) rotate(-4deg)`, offset: 0.35 }, { transform: 'scale(1.06)' }], { duration: 300, easing: 'ease-out' });
    this.sound.ignite(chain);
    if (pair) {
      this.sound.merge();
      this.fx.ring(x, y, 190, 620);
      this.fx.ring(x, y, 120, 460, '#fff');
    }
    buzz(c === 1 ? 30 : [35, 30, 35 + c * 15]);
    this.fx.glow(x, y, 90 + c * 30, 420);
    this.fx.ring(x, y, 70 + c * 34, 420);
    this.fx.flame(x, y - 18, 26, 9 + c * 3);
    this.fx.sparks(x, y - 10, 16 + c * 9, 300 + c * 60);
    this.flash.style.setProperty('--fx', `${x}px`);
    this.flash.animate([{ opacity: 0 }, { opacity: Math.min(1, 0.4 + c * 0.16), offset: 0.2 }, { opacity: 0 }], { duration: 340 + c * 60, easing: 'ease-out' });
    const push = c * 1.8;
    this.board.animate([{ transform: 'none' }, { transform: `translate(${-push}px,${push * 0.6}px)` }, { transform: `translate(${push}px,${-push * 0.6}px)` }, { transform: `translate(${-push * 0.5}px,0)` }, { transform: 'none' }], { duration: 170 + c * 45 });
    if (pair) this.name(shapes, chain);
    else if (chain > 1) {
      const text = h('b', { style: `--s:${1 + Math.min(chain - 2, 4) * 0.17}` }, S.chain(chain));
      this.callout.replaceChildren(text);
      text.animate([{ transform: 'scale(.4) rotate(-9deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(-4deg)', opacity: 1, offset: 0.16 }, { transform: 'scale(1) rotate(-4deg)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-22px) rotate(-4deg)', opacity: 0 }], { duration: 950, fill: 'forwards' }).onfinish = () => text.remove();
    }
  }

  /** The two shapes slide into one, and the pair is called by its name. */
  private name(shapes: Kind[], chain: number): void {
    const [own, other] = shapes as [Kind, Kind];
    const left = h('span.pic', { svg: pictogram([other]) });
    const right = h('span.pic', { svg: pictogram([own]) });
    const both = h('span.pic', { svg: pictogram([other, own]) });
    const word = h('b', null, pairName(shapes));
    const el = h('div.pair', null, h('span.merge', null, left, right, both), h('span.word', null, word, chain > 1 ? h('small', null, S.chain(chain)) : null));
    this.callout.replaceChildren(el);
    const slide = (one: HTMLElement, x: number) =>
      one.animate([{ transform: `translateX(${x}px)`, opacity: 0 }, { transform: `translateX(${x}px)`, opacity: 1, offset: 0.15 }, { transform: `translateX(${x}px)`, opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1, offset: 0.97 }, { transform: 'none', opacity: 0 }], { duration: 420, fill: 'both', easing: 'ease-in' });
    slide(left, -32);
    slide(right, 34);
    both.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.35)', opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 390, fill: 'both' });
    word.parentElement!.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.18) rotate(-3deg)', opacity: 1, offset: 0.5 }, { transform: 'rotate(-3deg)', opacity: 1 }], { duration: 240, delay: 320, fill: 'both' });
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: 1600, fill: 'forwards' }).onfinish = () => el.remove();
  }

  private leave(p: Paper): void {
    p.smoking = false;
    const hot = p.el.classList.contains('fire');
    const { x, y } = this.slotAt[p.slot]!;
    if (hot) this.fx.flame(x, y, 20, 6);
    p.el.classList.remove('waiting', 'kick');
    const base = p.el.classList.contains('over') ? 'translateY(-44px) scale(.72)' : 'none';
    p.el.animate([{ transform: base, opacity: 1 }, { transform: 'translateY(-56px) scale(.55)', opacity: 0 }], { duration: 210, easing: 'ease-in', fill: 'forwards' }).onfinish = () => p.el.remove();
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
