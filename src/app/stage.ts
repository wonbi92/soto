import { balance, BEAM, createGame, isExposed, LINE, isTag, neighbours, roomsOf, SHAPES, toBurn, type GameEvent, type GameState, type Kind, type Talisman } from '../core';
import { buzz, type Sound } from './audio';
import { h } from './dom';
import type { Fx } from './fx';
import { HOUSE, KIND_ICONS, LUCK_COLOURS, pictogram } from './icons';
import { Strip, type Fire } from './strip';
import { S } from './strings';
import { talisman } from './tray';

/** Milliseconds. Every number that decides how the game feels is here. */
const T = {
  bean: 150, gap: 64, fastest: 34, open: 45,
  /** A chain, one beat after the other. Each row: the first time this fire is ever seen, the second, later on. */
  hold: 170,
  wake: [560, 460, 380], pair: [950, 700, 520],
  /** The shape lies on the board before it burns, then the next one waits. */
  stamp: [300, 220, 160], after: [220, 170, 130],
  /** A line that goes out: the message stands alone this long. */
  broke: 1500,
  /** From the second tag of a talisman on its shape is known, and a long run rattles along. */
  again: 0.6, run: 0.35, rush: 0.2,
  /** Every link after the first fire is this much quicker than the one before. */
  tempo: 0.8,
  /** Hurried along, by this much. */
  hurry: 10,
  end: 320, read: 800,
};
const COLOURS = ['#f2779f', '#f19a26', '#4f97f0', '#82c341', '#a97df0'];

interface Paper {
  el: HTMLElement;
  slot: number;
  kind: Kind;
  /** When its last planned act happens. */
  busy: number;
  ticks: number;
  /** Whose fire it burns with. */
  shapes: Kind[];
  pace: number;
  tempo: number;
}
/** A talisman on the gate, before the line is lit. */
export interface Laid extends Talisman {
  shapes: Kind[];
  /** What is written on it. */
  label: string;
}

/**
 * The house and the gate. The engine has already decided everything; this plays its events on one timeline,
 * one talisman after the other, and once there is fire one tag after the other.
 */
export class Stage {
  readonly house = h('div.house', { svg: HOUSE });
  readonly tags = h('div.tags');
  readonly rooms = h('div.rooms');
  readonly board = h('div.board', null, this.house, this.tags, this.rooms);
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
  /** When everything planned so far is over. */
  private end = 0;
  private size = 20;
  private origin = { x: 0, y: 0 };
  private slotAt: { x: number; y: number }[] = [];
  private standing = 0;
  private total = 1;
  private lights = 0;
  /** By colour, tags less share, as far as the screen has got. */
  private short: number[] = [];

  constructor(private readonly root: HTMLElement, private readonly fx: Fx, private readonly sound: Sound, private readonly take: (id: number) => void, private readonly goal: (left: number) => void) {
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
    this.fx.draw(now);
  }

  /** Shows a state at once, dropping whatever was still playing. `lights` is how many of the house's twelve lights are on. */
  show(state: GameState, lights: number, enter: boolean): void {
    this.state = state;
    this.queue = [];
    this.live.clear();
    this.fx.clear();
    this.hurryTo = this.end = 0;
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
    this.slots.replaceChildren(...Array.from({ length: LINE }, () => h('div.slot')));
    this.papers.replaceChildren();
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

  /** The line as it is being composed. `from` is where the newest one lay in the tray. */
  lay(line: readonly Laid[], from: DOMRect | null): void {
    this.live.clear();
    this.papers.replaceChildren(
      ...line.map((t, slot) => {
        const el = talisman(t.kind, t.share, t.shapes, `.stuck${slot ? '' : '.first'}`);
        el.append(h('em.label', null, t.label));
        el.style.setProperty('--slot', String(slot));
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', `${S.kinds[t.kind]} ${t.share} ${t.label}`);
        el.addEventListener('pointerdown', (e) => e.button === 0 && !this.busy && this.take(t.id));
        this.live.set(t.id, { el, slot, kind: t.kind, busy: 0, ticks: 0, shapes: t.shapes, pace: 0, tempo: 1 });
        return el;
      }),
    );
    const last = line.at(-1);
    if (!from || !last) return;
    const root = this.root.getBoundingClientRect();
    const to = this.slotAt[line.length - 1]!;
    const dx = from.left - root.left + from.width / 2 - to.x;
    const dy = from.top - root.top + from.height / 2 - to.y;
    this.live.get(last.id)!.el.animate([{ transform: `translate(${dx}px,${dy}px) scale(.8)` }, { transform: 'scale(1.1)', offset: 0.8 }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.3,.7,.4,1)' });
  }

  /** Outlines the rooms. `cleared` ones only keep their light. */
  select(room: number): void {
    const { cols, def } = this.state;
    const of = roomsOf(def);
    const many = Math.max(...of) > 0;
    this.board.classList.toggle('many', many);
    this.rooms.replaceChildren(
      ...(many ? Array.from({ length: Math.max(...of) + 1 }, (_, r) => r) : []).map((r) => {
        const cells = of.flatMap((x, c) => (x === r ? [c] : []));
        const xs = cells.map((c) => c % cols);
        const ys = cells.map((c) => Math.floor(c / cols));
        const [x, y] = [Math.min(...xs), Math.min(...ys)];
        const clear = !cells.some((c) => isTag(this.state.tags[c]));
        return h(`div.room${r === room ? '.sel' : ''}${clear ? '.clear' : ''}`, { 'data-room': r, style: `--x:${x};--y:${y};--w:${Math.max(...xs) - x + 1};--h:${Math.max(...ys) - y + 1}` }, h('b', null, clear ? '✓' : r + 1));
      }),
    );
    this.cells.forEach((el, c) => el?.classList.toggle('far', many && of[c] !== room));
  }
  /** The room under a point of the page, if any. */
  roomAt(x: number, y: number): number | null {
    for (const el of this.rooms.children) {
      const r = el.getBoundingClientRect();
      if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) return Number((el as HTMLElement).dataset.room);
    }
    return null;
  }
  /** Makes tags stand out: what stopped a line, or what was left at the end. */
  point(cells: readonly number[]): void {
    this.tags.querySelectorAll('.ask').forEach((el) => el.classList.remove('ask'));
    for (const c of cells) this.cells[c]?.classList.add('ask');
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

  /** Plays what lighting the line on the gate did. `sight` says how often a fire has been seen before. */
  play(after: GameState, events: GameEvent[], sight: (shapes: Kind[]) => number, done: () => void): void {
    const kinds = [...after.def.rows.join('')].map(Number);
    this.state = after;
    this.strip.clear();
    this.point([]);
    /** The next beat. */
    let beat = this.clock + 120;
    let end = beat;
    let burnt = 0;
    const fires: Fire[] = [];
    const acted: Paper[] = [];
    let broke = false;

    for (const e of events) {
      if (e.type === 'link') {
        const p = this.live.get(e.who)!;
        acted.push(p);
        const lighter = acted.at(-2);
        if (!lighter) {
          this.at(beat, () => {
            p.el.classList.add('acting');
            this.sound.thud();
            buzz(8);
          });
          continue;
        }
        const pair = e.shapes.length > 1;
        const seen = sight(e.shapes);
        p.pace = Math.min(2, seen);
        p.tempo = T.tempo ** (e.link - 1);
        p.ticks = 1;
        // Everything before it comes to rest first.
        const at = Math.max(beat, end) + T.hold;
        const length = (pair ? T.pair : T.wake)[p.pace]! * p.tempo;
        const fire: Fire = { kind: e.kind, shapes: e.shapes, lighter: lighter.kind };
        fires.push(fire);
        this.at(at, () => {
          this.root.classList.add('hush', 'ablaze');
          this.strip.wake(fire, e.link + 1, seen === 0);
          lighter.el.classList.remove('acting');
          p.el.classList.add('woken');
          this.pass(lighter.slot, p.slot, lighter.kind, length * 0.42);
        });
        this.at(at + length * 0.42, () => this.ignite(p, e.link, e.shapes));
        beat = at + length;
        this.at(beat - 60, () => {
          this.root.classList.remove('hush');
          p.el.classList.remove('woken');
        });
        p.busy = beat;
        end = Math.max(end, beat);
      } else if (e.type === 'hit' && !e.link) {
        const p = this.live.get(e.who)!;
        const when = Math.max(Math.max(p.busy, beat) + Math.max(T.fastest, T.gap - p.ticks * 3) + (p.ticks ? 0 : T.bean), this.openAt(e.cell) + T.open);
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
        const quick = p.tempo * (n > 6 ? T.rush : n > 3 ? T.run : n > 1 ? T.again : 1);
        const lie = T.stamp[p.pace]! * quick;
        const at = beat;
        const when = at + lie;
        this.gone[e.cell] = when;
        this.at(at - Math.min(T.bean, lie), () => this.throwBean(p, e.cell, true));
        this.at(at, () => {
          this.sound.stamp(n, e.link);
          this.stamp(e.cell, p.shapes, lie + 90);
        });
        this.at(when, () => {
          this.count(p, e.left);
          this.sound.tick(n, e.link);
          this.drop(e.cell, true);
        });
        p.busy = when;
        beat = when + T.after[p.pace]! * quick;
        end = Math.max(end, when);
      } else if (e.type === 'burn') {
        const far = Math.max(Math.abs((e.cell % after.cols) - (e.from % after.cols)), Math.abs(Math.floor(e.cell / after.cols) - Math.floor(e.from / after.cols)));
        const when = this.gone[e.from]! + far * 30;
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
      } else if (e.type === 'leave') {
        // It stays on the gate, spent, so that the line can be read to its end. What it did not use stays written on it.
        const p = this.live.get(e.who)!;
        this.at(p.busy + 90, () => {
          p.el.classList.add('done');
          if (!e.spare) return;
          p.el.classList.add('waste');
          p.el.lastElementChild!.textContent = S.waste(e.spare);
          this.short[p.kind]! += e.spare;
          this.need();
        });
        end = Math.max(end, p.busy + 90);
      } else if (e.type === 'break') {
        broke = true;
        const at = Math.max(beat, end) + T.hold;
        this.at(at, () => {
          this.root.classList.remove('hush', 'ablaze');
          this.strip.say(e.kind, e.cell === null ? S.noneHere(e.kind) : S.buried(e.kind));
          if (e.cell !== null) this.point([e.cell]);
          this.sound.smoulder();
          e.back.forEach((id, i) => {
            const { el, slot } = this.live.get(id)!;
            const { x, y } = this.slotAt[slot]!;
            if (!i) this.fx.smoke(x, y - 20, 22);
            el.classList.add('out');
            el.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 260, delay: i * 60 });
          });
        });
        end = beat = at + T.broke;
        this.at(end - 200, () => {
          for (const id of e.back) this.live.get(id)!.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(90px) scale(.8)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
        });
      }
    }
    end = Math.max(end, beat) + 60;
    this.at(end, () => {
      this.root.classList.remove('hush', 'ablaze');
      this.tags.querySelectorAll('.glow').forEach((t) => t.classList.remove('glow'));
      if (!broke) this.strip.recap(acted.map((p) => p.kind), fires, burnt);
    });
    const stay = events.some((e) => e.type === 'leave' && e.spare) ? T.read : T.end;
    this.end = end + stay + (after.status === 'playing' ? 0 : T.end);
    this.at(end + stay - 60, () => acted.forEach((p) => this.leave(p)));
    this.at(this.end, done);
  }

  private count(p: Paper, left: number): void {
    p.el.querySelector('.foot b')!.textContent = String(left);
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
    const pic = h('span.pic.flying', { svg: pictogram([kind]), style: `left:${a.x - 23}px;top:${a.y - 40}px` });
    this.root.append(pic);
    pic.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.1)', offset: 0.25 }, { transform: `translate(${b.x - a.x}px,0) scale(1)` }], { duration: ms, easing: 'ease-in-out' }).onfinish = () => pic.remove();
    this.sound.pass(ms / 1000);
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
    el.classList.remove('ask');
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
    p.el.classList.add('fire');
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
    const { x, y } = this.slotAt[p.slot]!;
    if (p.el.classList.contains('fire')) this.fx.flame(x, y, 20, 4);
    p.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-56px) scale(.55)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
  }

  /** The level is won: its lights go on. */
  win(count: number): void {
    this.lights += count;
    this.standing = this.total; // the next light waits for the next level
    this.glow();
    for (let k = 0; k < count; k++) this.house.querySelector(`[data-light="${this.lights - k}"]`)?.classList.add('new');
    const g = this.house.querySelector(`[data-light="${this.lights}"]`);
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
