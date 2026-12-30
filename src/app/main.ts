import './style.css';
import { CHARM_BY_ID, LAST, matesOf, spiritAt } from '../content';
import { createGame, pieceCount, step, type Action, type CharmId, type GameEvent, type GameState, type Kind } from '../core';
import { Sound, buzz } from './audio';
import { Shelf, card, chip } from './charms';
import { button, h } from './dom';
import { Figure, type Point } from './figure';
import { Clock, Sparks, calm, punch, shake } from './fx';
import { GHOST, MUTED, ROOSTER, SPEAKER } from './icons';
import { Lanes } from './lanes';
import { S } from './strings';

declare global {
  interface Window {
    /** For automated checks and the console. */
    __soto?: unknown;
  }
}

const COLORS = ['#ff8fb0', '#ffc94d', '#6db0ff', '#a5de5c', '#c19bff'];
const PAPER = ['#f2bd3b', '#ffe09a', '#a8241c', '#fff3cf'];
const newSeed = (): number => Math.floor(Math.random() * 1e9);

class App {
  state: GameState;
  private clock: Clock | null = null;
  private chosen: number | null = null;
  private wanted: number | null = null;
  /** Charms that have been seen going off; the first time is shown at leisure. */
  private readonly known = new Set<CharmId>();
  private readonly sound = new Sound();
  private readonly figure = new Figure();
  private readonly shelf = new Shelf((id) => this.explain(id));
  private readonly lanes = new Lanes((lane) => this.tapLane(lane));
  private readonly progress = h('div.progress');
  private readonly note = h('div.note', { 'aria-live': 'polite' });
  private readonly lower = h('div.lower');
  private readonly overlay = h('div.overlay', { hidden: true });
  private readonly tally = h('div.tally', null, h('b'));
  private readonly sparks = new Sparks(h('canvas.sparks') as HTMLCanvasElement);
  private readonly speaker = button('icon', null, () => this.toggleSound(), { 'aria-label': S.sound });
  private readonly world: HTMLElement;

  constructor(private readonly root: HTMLElement) {
    this.speaker.innerHTML = SPEAKER;
    this.world = h(
      'div.world', null,
      h('div.hud', null, this.progress, this.speaker, button('icon', '?', () => this.showHelp(), { 'aria-label': S.help })),
      this.figure.scene, this.shelf.el, this.note, this.lower,
    );
    root.append(this.world, this.tally, this.sparks.canvas, this.overlay);
    this.state = createGame(newSeed());
    root.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      if (this.clock) {
        this.clock.skip();
        e.stopPropagation();
      } else if (!(e.target as Element).closest('button, .overlay')) this.choose(null);
    }, true);
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('resize', () => {
      this.sparks.resize();
      if (!this.clock) this.render();
    });
    this.sparks.resize();
    this.render();
  }

  get busy(): boolean {
    return this.clock !== null;
  }

  // ---- Drawing ----

  private render(): void {
    const { state } = this;
    this.root.classList.remove('dawn');
    this.world.dataset.status = state.status;
    this.progress.replaceChildren(
      ...Array.from({ length: LAST }, (_, i) => h(`i${i + 1 < state.spirit || state.status === 'won' ? '.done' : i + 1 === state.spirit ? '.now' : ''}${i + 1 === LAST ? '.boss' : ''}`)),
      h('span', null, S.night(state.spirit, LAST)),
    );
    this.shelf.show(state.charms);
    this.shelf.el.hidden = state.spirit === 0;
    // Last, because the figure measures the room that the rest leaves it.
    this.figure.show(state);
    this.choose(null);
  }

  /** Looks at a lane head, or away from all of them. */
  private choose(lane: number | null): void {
    const { state } = this;
    if (state.status === 'offer') {
      this.want(null);
      return;
    }
    this.chosen = lane;
    const results = state.lanes.map((l, i) => (l.length && state.status === 'play' ? step(state, { type: 'send', lane: i }) : null));
    const wasted = results.map((r) => !r || !r.events.some((e) => e.type === 'hit' && e.hits.length));
    const own = new Set<number>();
    const chained = new Set<number>();
    const ready = new Set<CharmId>();
    const result = lane === null ? null : results[lane];
    let fallen = 0;
    let mine = 0;
    const cracked = new Set<number>();
    for (const e of result?.events ?? []) {
      if ('by' in e && e.by && e.type !== 'gathered') ready.add(e.by);
      if (e.type !== 'hit') continue;
      for (const hit of e.hits) {
        // What another lane adds through a charm counts as the charm's doing.
        const first = e.by === null && !ready.has('pals');
        (first ? own : chained).add(hit.cell);
        if (hit.fell) {
          fallen++;
          if (first) mine++;
          cracked.delete(hit.cell);
        } else cracked.add(hit.cell);
      }
    }
    if (result && this.doubled(result.events)) ready.add('streak');
    this.figure.preview(own, chained);
    this.figure.point(null);
    this.shelf.ready(ready);
    this.lanes.show(state, lane, wasted, this.hint(lane !== null && wasted[lane] ? null : lane));
    this.lower.replaceChildren(this.lanes.el);

    const guide = state.spirit === 0;
    if (lane === null) {
      this.say(!guide ? (state.moves ? (this.tough() ? S.tough : '') : S.idle) : state.moves === 0 ? S.guide.start : state.moves === 1 ? S.guide.walked : S.guide.goal, guide ? 'tell' : '');
    } else if (wasted[lane]) this.say(S.waste(S.kinds[state.lanes[lane]![0]!.kind]!), 'bad');
    else if (result!.events.some((e) => e.type === 'banished')) this.say(S.finishes, 'good');
    else if (guide && state.moves === 0) this.say(S.guide.chosen, 'tell');
    else if (cracked.size && fallen === mine) this.say(S.peels(mine, cracked.size), 'plain');
    else this.say(S.preview(mine, fallen - mine), fallen > mine ? 'good' : 'plain');
  }

  /** A spirit with double pieces that has not taken a step yet. */
  private tough = (): boolean => this.state.steps === spiritAt(this.state.spirit).steps && this.state.cells.some((p) => p && p.hp > 1);
  private doubled = (events: GameEvent[]): boolean => events.some((e) => e.type === 'sent' && e.n > e.unit.n);

  /** Where the finger points while the first spirit is being taken apart. */
  private hint(lane: number | null): number | null {
    const { state } = this;
    if (state.spirit !== 0 || state.status !== 'play' || state.moves > 0) return null;
    return lane ?? 0;
  }

  private say(text: string, tone = ''): void {
    this.note.className = `note ${tone}`;
    this.note.textContent = text;
  }

  private explain(id: CharmId): void {
    if (this.state.status === 'play') this.choose(null);
    this.sound.tap();
    this.say(CHARM_BY_ID[id].text, 'plain');
  }

  /** The offer: three charms face up, under the spirit they will be used against. */
  private want(index: number | null): void {
    const { state } = this;
    this.wanted = index;
    const owned = state.charms.map((c) => c.id);
    const sums = [0, 0, 0, 0, 0];
    for (const u of state.lanes.flat()) sums[u.kind]! += u.n;
    this.figure.preview(new Set(), new Set());
    this.figure.point(index === null ? null : CHARM_BY_ID[state.offer[index]!].kind);
    this.shelf.ready(new Set(index === null ? [] : matesOf(state.offer[index]!)));
    this.say(S.offerTitle(!owned.length), 'plain');
    this.lower.replaceChildren(
      h(
        'div.offer', null,
        h('div.cards', null, ...state.offer.map((id, i) => card(id, matesOf(id).find((m) => owned.includes(m)), index === i, () => this.tapCard(i)))),
        h('div.coming', null, h('small', null, S.coming), ...sums.flatMap((n, kind) => (n ? [h('span', null, chip(kind as Kind), h('b', null, n))] : []))),
      ),
    );
  }

  // ---- Input ----

  private tapLane(lane: number): void {
    if (this.busy || this.state.status !== 'play') return;
    if (this.chosen === lane) void this.dispatch({ type: 'send', lane });
    else {
      this.sound.tap();
      this.choose(lane);
    }
  }
  private tapCard(index: number): void {
    if (this.busy) return;
    if (this.wanted === index) void this.dispatch({ type: 'take', index });
    else {
      this.sound.tap();
      this.want(index);
    }
  }
  private toggleSound(): void {
    this.sound.muted = !this.sound.muted;
    this.speaker.innerHTML = this.sound.muted ? MUTED : SPEAKER;
  }

  // ---- Playing a move out ----

  async dispatch(action: Action): Promise<void> {
    if (this.busy) return;
    const before = this.state;
    const { state, events, error } = step(before, action);
    if (error) return;
    if (action.type === 'take') {
      const from = this.lower.querySelector(`[data-id="${before.offer[action.index]}"]`)?.getBoundingClientRect();
      this.state = state;
      this.sound.pick();
      this.render();
      const slip = this.shelf.at(state.charms.at(-1)!.id);
      const to = slip.getBoundingClientRect();
      if (from) slip.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(1.6)`, zIndex: 9 }, { transform: 'none', zIndex: 9 }], { duration: 320, easing: 'cubic-bezier(.3,.8,.3,1)' });
      return;
    }
    const clock = new Clock();
    this.clock = clock;
    this.figure.preview(new Set(), new Set());
    this.shelf.ready(new Set());
    this.world.classList.add('resolving');
    try {
      await this.resolve(clock, before, events);
    } finally {
      this.state = state;
      this.clock = null;
      this.world.classList.remove('resolving');
      this.tally.classList.remove('on');
    }
    this.render();
    if (state.status === 'offer') {
      this.figure.body.animate([{ translate: '0 -120px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
      this.lower.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 120, fill: 'backwards', easing: 'ease-out' });
    } else if (state.status === 'lost') this.showLost();
    else if (state.status === 'won') this.showWon();
  }

  private async resolve(clock: Clock, before: GameState, events: GameEvent[]): Promise<void> {
    const { figure, sound, shelf } = this;
    // A bare board to keep track of what is open while pieces come off.
    const board = { width: before.width, cells: [...before.cells] };
    let n = 0;
    let waves = 0;
    let lane = 0;

    /** A charm shows itself: its slip lights up and says what it does. */
    const fire = async (id: CharmId, amount: number, at: Point): Promise<void> => {
      const first = !this.known.has(id);
      this.known.add(id);
      const slip = shelf.at(id);
      slip.classList.add('firing');
      punch(slip, 1.25, 260);
      sound.charm(waves);
      this.caption(id, S.did[id](amount), at, first ? 1300 : 800);
      this.mote(this.centre(slip), at, COLORS[CHARM_BY_ID[id].kind]!, 200);
      setTimeout(() => slip.classList.remove('firing'), first ? 900 : 500);
      if (first) this.say(CHARM_BY_ID[id].text, 'plain');
      await clock.wait(first ? 480 : Math.max(150, 260 - waves * 15));
      waves++;
    };

    for (const e of events) {
      switch (e.type) {
        case 'sent': {
          lane = e.lane;
          const head = this.lanes.head(lane);
          if (e.by) await fire(e.by, 0, this.centre(head));
          if (e.n > e.unit.n) {
            await fire('streak', 0, this.centre(head));
            head.querySelector('b')!.textContent = String(e.n);
            punch(head, 1.3);
            await clock.wait(160);
          }
          break;
        }
        case 'hit': {
          const { by, hits } = e;
          if (by) {
            const fell = hits.filter((x) => x.fell).length;
            await fire(by, fell || hits.length, figure.middle(e.from.length ? e.from : hits.map((x) => x.cell)));
            this.effect(by, hits.map((x) => x.cell), e.from);
            if (by === 'coin' || by === 'roll') await clock.wait(110);
          } else {
            const head = this.lanes.head(lane);
            const kind = Number(head.dataset.kind);
            head.classList.add('sent');
            if (!hits.length) {
              sound.dud();
              head.animate([{ translate: '0 0' }, { translate: '0 -26px' }, { translate: '0 0' }], { duration: 240 });
              await clock.wait(240);
              break;
            }
            this.mote(this.centre(head), figure.at(hits[0]!.cell), COLORS[kind]!, 190, true);
            await clock.wait(170);
          }
          const gap = by ? Math.min(26, 260 / hits.length) : Math.min(48, 420 / hits.length);
          for (const hit of hits) {
            const at = figure.at(hit.cell);
            figure.strike(hit, by === 'gild');
            const p = board.cells[hit.cell]!;
            board.cells[hit.cell] = hit.fell ? null : { ...p, kind: hit.kind, hp: p.hp - 1 };
            if (hit.fell) n++;
            if (!clock.skipped) {
              sound.pluck(n);
              this.sparks.burst(at.x - this.root.getBoundingClientRect().left, at.y - this.root.getBoundingClientRect().top, 4, [COLORS[hit.kind]!, '#fff'], 150, { size: 5 });
            }
            this.count(n);
            await clock.wait(gap);
          }
          figure.refresh(board);
          if (by && !clock.skipped) {
            if (hits.length > 5) shake(figure.scene, Math.min(9, 2 + waves + hits.length / 5), 200);
            buzz(12);
          }
          await clock.wait(by ? 90 : 60);
          break;
        }
        case 'gathered':
          shelf.count(e.by, e.count);
          break;
        case 'grown':
          await fire(e.by, e.amount, this.centre(this.lanes.el));
          before.lanes.forEach((_, i) => {
            const head = this.lanes.head(i);
            const b = head.classList.contains('sent') ? null : head.querySelector('b');
            if (!b) return;
            b.textContent = String(Number(b.textContent) + e.amount);
            punch(head, 1.2);
          });
          break;
        case 'pushed':
          await fire(e.by, 0, this.centre(figure.body));
          this.taken--;
          figure.setSteps(before.steps - this.taken);
          await clock.wait(200);
          break;
        case 'rested':
          await fire(e.by, 0, this.centre(figure.body));
          break;
        case 'stepped':
          await clock.wait(n > 20 ? 260 : 90);
          figure.setSteps(e.steps);
          sound.step(e.steps === 1);
          if (e.steps === 1) buzz([30, 40, 30]);
          await clock.wait(230);
          break;
        case 'banished': {
          const at = this.centre(figure.scene);
          sound.banish(e.spirit === LAST);
          buzz([20, 30, 60]);
          this.big(S.gone(spiritAt(e.spirit).name));
          for (let i = 0; i < 3; i++) this.sparks.burst(at.x - this.root.getBoundingClientRect().left + (i - 1) * 80, at.y - 40, 22, PAPER, 300, { paper: true, up: 140, size: 7, life: 1.2 });
          await clock.wait(850);
          break;
        }
        case 'lost':
          figure.gate.classList.add('open');
          sound.fail();
          buzz(180);
          shake(this.world, 7, 360);
          await clock.wait(650);
      }
    }
    this.taken = 0;
  }
  /** Steps given back during the move being shown. */
  private taken = 0;

  private centre(el: Element): Point {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  private local(p: Point): Point {
    const r = this.root.getBoundingClientRect();
    return { x: p.x - r.left, y: p.y - r.top };
  }

  /** How many pieces this one move has taken off so far. */
  private count(n: number): void {
    const b = this.tally.firstElementChild!;
    b.textContent = S.chain(n);
    this.tally.classList.add('on');
    this.tally.dataset.tier = String(n >= 45 ? 3 : n >= 25 ? 2 : n >= 12 ? 1 : 0);
    if (!calm) b.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 120 });
  }

  private caption(id: CharmId, text: string, at: Point, ms: number): void {
    const p = this.local(at);
    const el = h('div.caption', { 'data-kind': CHARM_BY_ID[id].kind }, h('small', null, CHARM_BY_ID[id].name), h('b', null, text));
    this.root.append(el);
    const w = this.root.clientWidth;
    el.style.left = `${Math.max(el.offsetWidth / 2 + 6, Math.min(w - el.offsetWidth / 2 - 6, p.x))}px`;
    // Later captions of the same move move up a little, so that they do not cover each other.
    el.style.top = `${Math.max(90, p.y - 30)}px`;
    this.root.querySelectorAll('.caption').forEach((other) => other !== el && ((other as HTMLElement).style.translate = '0 -34px'));
    el.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.12 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-80%) scale(1)', opacity: 0 }], { duration: ms })
      .finished.finally(() => el.remove());
  }

  private mote(from: Point, to: Point, color: string, ms: number, large = false): void {
    const [a, b] = [this.local(from), this.local(to)];
    const el = h(`div.mote${large ? '.large' : ''}`, { style: `background:${color}` });
    this.root.append(el);
    el.animate([{ transform: `translate(${a.x}px, ${a.y}px) translate(-50%,-50%)` }, { transform: `translate(${b.x}px, ${b.y}px) translate(-50%,-50%) scale(${large ? 0.6 : 1})` }], { duration: ms, easing: 'ease-in' })
      .finished.finally(() => el.remove());
  }

  /** The thing itself: a coin through the column, a hoop along the row, a bang. */
  private effect(id: CharmId, cells: number[], from: number[]): void {
    const { figure } = this;
    const size = figure.cellSize;
    const points = cells.map((c) => this.local(figure.at(c)));
    const put = (spec: string, p: Point, frames: Keyframe[], ms: number): void => {
      const el = h(spec, { style: `left:${p.x}px;top:${p.y}px;width:${size * 1.7}px;height:${size * 1.7}px` });
      this.root.append(el);
      el.animate(frames, { duration: ms, easing: 'ease-in' }).finished.finally(() => el.remove());
    };
    if (id === 'coin' || id === 'roll') {
      const [a, z] = [points[0]!, points.at(-1)!];
      const [dx, dy] = id === 'coin' ? [0, 60] : [60, 0];
      put('div.bigcoin', a, [{ transform: `translate(-50%,-50%) translate(${-dx}px, ${-dy}px)` }, { transform: `translate(-50%,-50%) translate(${z.x - a.x + dx}px, ${z.y - a.y + dy}px) rotate(540deg)` }], 420);
    }
    if (id === 'burst' || id === 'spark') put('div.bang', this.local(figure.at(from[0]!)), [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(3.2)', opacity: 0 }], 360);
  }

  private big(text: string): void {
    const el = h('div.cheer', null, text);
    this.root.append(el);
    el.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.12)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 1150 })
      .finished.finally(() => el.remove());
  }

  // ---- Sheets ----

  private open(kind: string, ...children: (Node | null)[]): void {
    this.overlay.className = `overlay ${kind}`;
    this.overlay.replaceChildren(h('div.sheet', null, ...children));
    this.overlay.hidden = false;
  }
  private showHelp(): void {
    if (this.busy) return;
    this.open('help', h('h1', null, S.title), h('ol.how', null, ...S.how.map((line) => h('li', null, line))), button('btn.main', S.close, () => (this.overlay.hidden = true)));
  }
  private summary(): (Node | null)[] {
    const { best, charms } = this.state;
    const shelf = new Shelf(() => {});
    shelf.show(charms);
    return [h('div.best', null, h('small', null, S.best), h('strong', null, S.pieces(best))), charms.length ? shelf.el : null];
  }
  private showLost(): void {
    const { spirit, cells, seed, lanes } = this.state;
    this.open(
      'lost',
      h('div.lone', { svg: GHOST }),
      h('h1', null, S.lostTitle),
      h('p.rest', null, S.lostText(spiritAt(spirit).name, pieceCount(cells))),
      lanes.some((l) => l.length) ? null : h('p', null, S.noUnits),
      ...this.summary(),
      button('btn.main', S.newNight, () => this.start(newSeed())),
      button('btn', S.sameNight, () => this.start(seed)),
    );
  }
  private showWon(): void {
    this.root.classList.add('dawn');
    this.sound.rooster();
    this.open('won', h('div.rooster', { svg: ROOSTER }), h('h1', null, S.wonTitle), h('p', null, S.wonText), ...this.summary(), button('btn.main', S.newNight, () => this.start(newSeed())));
    const { clientWidth: w } = this.root;
    for (let i = 0; i < 5; i++) setTimeout(() => this.sparks.burst(w * (0.1 + 0.2 * i), 130 + (i % 2) * 60, 26, PAPER, 260, { paper: true, up: 120, size: 7, life: 1.6 }), i * 160);
  }

  /** Later nights go straight to the first charm. */
  private start(seed: number): void {
    this.sound.pick();
    this.load(createGame(seed, false));
  }
  /** Puts a prepared state on the page. */
  load(state: GameState): void {
    this.overlay.hidden = true;
    this.root.querySelectorAll('.caption').forEach((c) => c.remove());
    this.state = state;
    this.render();
  }
}

const app = new App(document.getElementById('app')!);
window.__soto = {
  get state() {
    return app.state;
  },
  get busy() {
    return app.busy;
  },
  dispatch: (action: Action) => app.dispatch(action),
  load: (state: GameState) => app.load(state),
};
