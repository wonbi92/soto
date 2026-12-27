import { CHARM_BY_ID, PAIRS, PER_WATCH, SPIRITS, WATCHES, isLeader, matesOf } from '../content';
import {
  CHARM_PRICE, LEAVE_COINS, MAX_CHARMS, MIN_PATH, ORB_POINTS, amountOf, createGame, hasBridge, longestPaths, priceNow, rerollCost,
  scoreChain, scoreMove, scorePath, step, stepsTaken,
  type Action, type Breakdown, type CharmState, type Fire, type GameEvent, type GameState,
} from '../core';
import { Sound, buzz } from './audio';
import { BoardView } from './board';
import { CharmRow, miniOrb, slipFace } from './charms';
import { button, h } from './dom';
import { Clock, Sparks, countUp, punch, shake, tierOf } from './fx';
import { MUTED, ROOSTER, SPEAKER } from './icons';
import { Stage, progress } from './stage';
import { S } from './strings';
import { because, example, targetOf } from './why';
import './style.css';

declare global {
  interface Window {
    /** For automated checks and the console. */
    __chain?: unknown;
  }
}

const ORB_COLORS = ['#ff8fb0', '#ffc94d', '#6db0ff', '#a5de5c', '#c19bff'];
const PAPER = ['#f2bd3b', '#ffe09a', '#a8241c', '#fff3cf'];

const find = <E extends GameEvent['type']>(events: GameEvent[], type: E) =>
  events.find((e): e is Extract<GameEvent, { type: E }> => e.type === type);

const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);

class App {
  state: GameState = createGame(newSeed());
  /** The running move sequence, if any. */
  private clock: Clock | null = null;
  private readonly sound = new Sound();
  /** The offered charm waiting for a slot to be given up. */
  private wanted: number | null = null;
  private outgoing: number | null = null;
  /** The last move with the state it was made in, for looking it up afterwards. */
  private last: { state: GameState; b: Breakdown } | null = null;
  /** Charms that have fired this night; the first time gets a longer beat. */
  private met = new Set<string>();
  /** Pairs already cheered this night. */
  private cheered = new Set<string>();

  private readonly root = document.querySelector<HTMLElement>('#app')!;
  private readonly world = h('div.world');
  /** Everything above the board. */
  private readonly upper = h('div.upper');
  private readonly hud = h('div.hud');
  private readonly stage = new Stage();
  private readonly pointsBox = h('div.box.points', null, h('small', null, S.points), h('b'));
  private readonly multBox = h('div.box.mult', null, h('small', null, S.mult), h('b'));
  private readonly resultBox = h('button.box.result', { type: 'button', onclick: () => this.showBreakdown() }, h('small', null, S.result), h('b'));
  private readonly score = h('div.score', null, this.pointsBox, h('span.sign', null, '×'), this.multBox, h('span.sign', null, '='), this.resultBox);
  private readonly note = h('div.note', { 'aria-live': 'polite' });
  /** The luck of the move before, which some charms look at. */
  private readonly prev = h('div.prev');
  private readonly recall = button('recall', '', () => this.showBreakdown());
  private readonly lower = h('div.lower');
  private readonly panel = h('div.panel', { hidden: true });
  private readonly big = h('div.big');
  private readonly combo = h('div.combo');
  private readonly overlay = h('div.overlay', { hidden: true });
  private readonly canvas = h('canvas.sparks') as HTMLCanvasElement;
  private readonly sparks = new Sparks(this.canvas);
  private readonly muteButton = button('icon', null, () => this.toggleMute(), { 'aria-label': S.mute, svg: SPEAKER });
  private readonly coins = h('span.coins', { 'aria-label': S.coins }, h('i.coin'), h('b'));
  private readonly board = new BoardView({
    begin: () => {
      if (this.clock || this.state.status !== 'play') return false;
      this.board.hint([]);
      return true;
    },
    change: (path, grew) => {
      if (grew) this.sound.link(path.length);
      else this.sound.unlink(path.length);
      this.previewPath(path);
    },
    release: (path) => {
      if (path.length >= MIN_PATH) void this.dispatch({ type: 'move', path });
      else this.previewPath([]);
    },
  });
  private readonly row = new CharmRow({
    canDrag: () => !this.clock,
    tap: (slot) => this.tapSlip(slot),
    order: (from, to) => void this.dispatch({ type: 'order', from, to }),
  });

  constructor() {
    this.lower.append(this.board.el, this.panel);
    this.upper.append(this.hud, this.stage.el, this.score, this.row.el, h('div.noteline', null, this.prev, this.note, this.recall));
    this.world.append(this.upper, this.lower);
    this.root.append(this.world, this.combo, this.big, this.canvas, this.overlay);

    this.root.addEventListener(
      'pointerdown',
      () => {
        this.sound.unlock();
        if (this.clock && !this.clock.skipped) this.skip();
      },
      { capture: true },
    );
    for (const type of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(type, (e) => e.preventDefault());
    // iOS ignores touch-action in some webviews.
    document.addEventListener('touchmove', (e) => e.cancelable && !(e.target as Element).closest('.scroll') && e.preventDefault(), { passive: false });
    new ResizeObserver(() => this.layout()).observe(this.lower);
    new ResizeObserver(() => this.sparks.resize()).observe(this.canvas);
    this.layout();
    this.render();
    this.showStart();
  }

  get busy(): boolean {
    return this.clock !== null;
  }

  private layout(): void {
    this.board.layout(this.lower.clientWidth, this.lower.clientHeight);
  }

  /** Draws the whole state with nothing in motion. */
  render(): void {
    const { state } = this;
    this.hud.replaceChildren(
      progress(state),
      this.coins,
      this.muteButton,
      button('icon', '?', () => this.showHelp(), { 'aria-label': S.help }),
    );
    this.coins.lastElementChild!.textContent = String(state.coins);
    this.stage.show(state);
    this.stage.gate.classList.toggle('open', state.status === 'lost');
    this.row.show(state.charms);
    this.row.preview(null);
    this.world.classList.toggle('stalling', state.status === 'stall');
    this.layout();
    this.board.bridges = hasBridge(state.charms);
    this.board.show(state.board);
    this.board.hint(state.moves === 0 && state.status === 'play' ? this.firstPath() : []);
    this.showPrev(state);
    this.recall.textContent = this.last ? S.explain.recall(this.last.b.total) : '';
    this.renderPanel();
    this.previewPath([]);
  }

  /** A short path that makes the first charm fire. */
  private firstPath(): number[] {
    const paths = longestPaths(this.state.board, hasBridge(this.state.charms)).flatMap((p) => (p.length >= MIN_PATH ? [p.slice(0, 4)] : []));
    const worth = (p: number[]): number => scoreMove(this.state, p)?.total ?? 0;
    return paths.sort((a, b) => worth(b) - worth(a))[0] ?? [];
  }

  private showPrev(state: GameState): void {
    this.prev.replaceChildren(h('small', null, S.prev), state.prevKind === null ? h('i.mini', { 'data-kind': 'none' }) : miniOrb(state.prevKind));
  }

  private start(seed: number): void {
    this.state = createGame(seed);
    this.last = null;
    this.met.clear();
    this.wanted = this.outgoing = null;
    this.overlay.hidden = true;
    this.root.classList.remove('dawn');
    this.cheered.clear();
    this.render();
  }

  // ---- Numbers and notes ----

  private setNumber(box: HTMLElement, value: number): void {
    const b = box.lastElementChild as HTMLElement;
    const text = S.number(value);
    b.textContent = text;
    b.style.setProperty('--len', String(Math.max(4, text.length)));
  }

  private setScore(points: number, mult: number, total: number): void {
    this.setNumber(this.pointsBox, points);
    this.setNumber(this.multBox, mult);
    this.setNumber(this.resultBox, total);
    this.score.dataset.tier = String(total ? tierOf(total) : 0);
  }

  private say(text: string, cls = ''): void {
    this.note.className = `note ${cls}`;
    this.note.replaceChildren(text);
  }

  private previewPath(path: number[]): void {
    const { state } = this;
    // The slips answer from the first orb on; the total counts from the third.
    const b = path.length ? scorePath(state, path) : null;
    this.row.preview(b);
    this.prev.classList.toggle('same', b !== null && b.kind === state.prevKind);
    this.score.classList.toggle('live', path.length > 0);
    this.score.classList.toggle('past', path.length === 0);
    if (!b) {
      this.stage.preview(null);
      const { last } = this;
      this.setScore(last?.b.points ?? 0, last?.b.mult ?? 1, last?.b.total ?? 0);
      this.score.classList.toggle('told', last !== null);
      this.say(state.status !== 'play' ? '' : state.moves < 2 ? S.hintDraw : state.charms.length === 2 || state.charms.length === 3 ? S.hintOrder : '');
      return;
    }
    const enough = path.length >= MIN_PATH;
    this.setScore(b.points, b.mult, enough ? b.total : 0);
    const left = Math.max(0, state.left - b.total);
    this.stage.preview(enough ? left : null);
    const what = `${S.linking(b.count, S.kinds[b.kind]!)} · `;
    if (!enough) this.say(what + S.needMore(MIN_PATH - path.length));
    else if (left === 0) this.say(what + S.willBanish, 'good');
    else if (state.steps === 1) this.say(what + S.willLose, 'bad');
    else this.say(what + S.willLeave(left));
  }

  // ---- Charm row ----

  private tapSlip(slot: number): void {
    if (this.clock) return;
    this.sound.tap();
    if (this.wanted === null) this.showInfo(slot);
    else {
      this.outgoing = slot;
      this.renderPanel();
    }
  }

  /** The tap sheet: the slip, its sentence, an example, and how its number came about. */
  private showInfo(slot: number): void {
    const { charms, coins } = this.state;
    const charm = charms[slot]!;
    const def = CHARM_BY_ID[charm.id]!;
    const amount = amountOf(charm);
    const shift = (by: number): void => {
      void this.dispatch({ type: 'order', from: slot, to: slot + by });
      this.showInfo(slot + by);
    };
    const part = (label: string, value: number): HTMLElement => h('li', null, h('span', null, label), h('b', null, S.amount(def.op, value)));
    const sums = def.op !== 'again' && def.op !== 'bridge';
    this.open(
      'info',
      h('div.big-slip', null, slipFace(charm)),
      h('p.line', null, def.text(amount)),
      h('p.example', null, example(charm.id, amount, coins)),
      sums
        ? h(
            'ul.parts',
            null,
            part(S.info.base, def.base),
            charm.level > 1 && h('li', null, h('span', null, S.info.level(charm.level)), h('b', null, `+${def.up * (charm.level - 1)}`)),
            charm.value > 0 && h('li', null, h('span', null, S.info.grown), h('b', null, `+${charm.value}`)),
            h('li.now', null, h('span', null, S.info.now), h('b', null, S.amount(def.op, amount))),
          )
        : null,
      def.grow ? h('p', null, S.grows(def.grow)) : null,
      h(
        'div.buttons',
        null,
        button('btn', `◀ ${S.moveLeft}`, () => shift(-1), { disabled: slot === 0 }),
        button('btn', `${S.moveRight} ▶`, () => shift(1), { disabled: slot === charms.length - 1 }),
      ),
      button('btn.main', S.close, () => (this.overlay.hidden = true)),
    );
  }

  /** The last move, one line per step with the running numbers. */
  private showBreakdown(): void {
    if (this.clock || !this.last) return;
    this.sound.tap();
    const { b, state } = this.last;
    const { charms } = state;
    const running = (points: number, mult: number, changed: string): HTMLElement =>
      h('span.run', null, h(`b.p${changed === 'points' ? '.new' : ''}`, null, S.number(points)), ' × ', h(`b.m${changed === 'mult' || changed === 'times' ? '.new' : ''}`, null, S.number(mult)));
    const quiet = b.misses.flatMap((m, slot) => (m ? [h('li', null, h('b', null, CHARM_BY_ID[charms[slot]!.id]!.name), ` ${S.miss(m).replace('\n', ' ')}`)] : []));
    this.open(
      'explain',
      h('h1', null, S.explain.title),
      h(
        'ol.steps-list.scroll',
        null,
        h('li', null, h('span.what', null, h('b', null, S.explain.base(b.count))), running(b.basePoints, 1, 'points')),
        ...b.fires.map((f) =>
          h(
            `li${f.via === null ? '' : '.via'}`,
            { 'data-op': f.op },
            h('span.what', null, h('b', null, CHARM_BY_ID[charms[f.slot]!.id]!.name), h('span', null, because(f, b, charms))),
            running(f.points, f.mult, f.op),
          ),
        ),
      ),
      h('div.sum', null, `${S.number(b.points)} × ${S.number(b.mult)} = `, h('strong', null, S.number(b.total))),
      quiet.length ? h('ul.quiet', { 'aria-label': S.explain.quiet }, ...quiet) : null,
      button('btn.main', S.close, () => (this.overlay.hidden = true)),
    );
  }

  // ---- Charm stall ----

  private renderPanel(): void {
    const { state } = this;
    const { stall } = state;
    this.panel.hidden = !stall;
    this.board.el.classList.toggle('away', !!stall);
    this.row.el.classList.toggle('choosing', this.wanted !== null);
    this.row.mark('out', this.outgoing === null ? [] : [this.outgoing]);
    if (!stall) return;
    const wanted = this.wanted === null ? null : CHARM_BY_ID[stall.offer[this.wanted]!]!;
    const price = priceNow(state);
    const cards = stall.offer.map((id, index) => (id ? this.card(id, index, price) : h('div.card.sold', null, S.stall.taken)));
    const cost = rerollCost(state);
    const outName = this.outgoing === null ? null : CHARM_BY_ID[state.charms[this.outgoing]!.id]!.name;
    const title = wanted
      ? S.stall.replace(wanted.name)
      : state.moves === 0 && stall.free
        ? S.stall.opening
        : stall.free
          ? S.stall.free
          : stall.offer.some(Boolean)
            ? S.stall.more(CHARM_PRICE)
            : S.stall.empty;
    this.panel.replaceChildren(
      h('h2', null, title),
      h('div.cards', null, ...cards),
      wanted
        ? h(
            'div.buttons',
            null,
            button('btn', S.stall.back, () => ((this.wanted = this.outgoing = null), this.say(''), this.renderPanel())),
            outName && button('btn.main', S.stall.confirm(outName, wanted.name), () => void this.dispatch({ type: 'take', index: this.wanted!, replace: this.outgoing! })),
          )
        : h(
            'div.buttons',
            null,
            button('btn', S.stall.reroll(cost), () => void this.dispatch({ type: 'reroll' }), { disabled: state.coins < cost, 'data-act': 'reroll' }),
            button(stall.free ? 'btn' : 'btn.main', stall.free ? S.stall.leaveFree(LEAVE_COINS) : S.stall.leave, () => void this.dispatch({ type: 'leave' }), { 'data-act': 'leave' }),
          ),
    );
    if (this.outgoing !== null) {
      const out = state.charms[this.outgoing]!;
      this.say(CHARM_BY_ID[out.id]!.text(amountOf(out)));
    }
  }

  /** What the last move would score with the current row, and at best with this charm added to it. */
  private impact(charm: CharmState): [from: number, to: number, reorder: boolean] | null {
    if (!this.last) return null;
    const { state, b } = this.last;
    const { charms } = this.state;
    // As grown as they were in that move, so that the first number is the one the player saw.
    const then = (c: CharmState): CharmState => ({ ...c, value: state.charms.find((old) => old.id === c.id)?.value ?? 0 });
    const total = (row: CharmState[]): number => scoreChain({ ...state, taken: stepsTaken(state), charms: row.map(then) }, b.kind, b.count, b.health).total;
    const slot = charms.findIndex((c) => c.id === charm.id);
    const rows =
      slot >= 0
        ? [charms.map((c, i) => (i === slot ? charm : c))]
        : charms.length < MAX_CHARMS
          ? [...charms, null].map((_, i) => charms.toSpliced(i, 0, charm))
          : charms.map((_, i) => charms.toSpliced(i, 1, charm)).filter((_, i) => this.outgoing === null || this.outgoing === i);
    const totals = rows.map(total);
    const best = Math.max(...totals);
    // A new slip goes to the right end; the best place may be elsewhere.
    return [total(charms), best, totals[totals.length - 1]! < best];
  }

  private card(id: string, index: number, price: number): HTMLElement {
    const { charms, coins } = this.state;
    const def = CHARM_BY_ID[id]!;
    const owned = charms.find((c) => c.id === id);
    const charm: CharmState = owned ? { ...owned, level: owned.level + 1 } : { id, level: 1, value: 0 };
    const amount = amountOf(charm);
    const mates = matesOf(id).filter((mate) => charms.some((c) => c.id === mate));
    const why = owned
      ? S.stall.upgrade(S.amount(def.op, amountOf(owned)), S.amount(def.op, amount))
      : mates.length
        ? S.stall.mates(mates.slice(0, 2).map((m) => CHARM_BY_ID[m]!.name))
        : null;
    const change = this.impact(charm);
    const state = this.wanted === null ? '' : this.wanted === index ? '.wanted' : '.dim';
    return h(
      `button.card${owned ? '.again' : ''}${mates.length ? '.mate' : ''}${price > coins ? '.dear' : ''}${state}`,
      { type: 'button', 'data-index': index, onclick: () => this.takeCard(index) },
      slipFace(charm),
      h('span.text', null, S.split(def.text(amount)), def.grow ? h('i', null, S.grows(def.grow)) : null),
      h('span.example', null, S.split(example(id, amount, coins))),
      change && h(`span.impact${change[1] > change[0] ? '.up' : ''}`, null, change[1] > change[0] ? S.stall.impact(...change) : S.stall.noImpact),
      h('span.why', why ? null : { hidden: true }, why),
      h('span.price', null, price ? S.stall.price(price) : S.stall.freeTag),
    );
  }

  private takeCard(index: number): void {
    if (this.clock) return;
    const { charms, stall } = this.state;
    const id = stall!.offer[index]!;
    if (charms.length < MAX_CHARMS || charms.some((c) => c.id === id) || this.state.coins < priceNow(this.state)) {
      this.wanted = this.outgoing = null;
      void this.dispatch({ type: 'take', index });
    } else {
      this.sound.tap();
      this.wanted = index;
      this.outgoing = null;
      this.renderPanel();
    }
  }

  // ---- Actions ----

  async dispatch(action: Action): Promise<void> {
    if (this.clock) return;
    const before = this.state;
    const { state, events, error } = step(before, action);
    if (error) {
      this.say(S.errors[error], 'bad');
      return;
    }
    if (action.type === 'move') {
      const clock = (this.clock = new Clock());
      this.board.hint([]);
      try {
        await this.resolve(clock, before, state, events);
      } finally {
        this.state = state;
        this.clock = null;
        this.root.classList.remove('resolving');
      }
      // Orbs may still be falling, so only what changed is drawn again.
      this.settle(clock.skipped);
      return;
    }

    this.state = state;
    this.coins.lastElementChild!.textContent = String(state.coins);
    if (state.coins !== before.coins) punch(this.coins, 1.3, 220);
    this.wanted = this.outgoing = null;

    if (action.type === 'leave') {
      this.sound.pick();
      this.render();
      this.stage.spirit.animate([{ transform: 'translateX(-90px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'ease-out' });
      this.board.show(state.board, state.board.map(() => 6));
      if (find(events, 'shuffled')) this.say(S.shuffled);
      return;
    }

    const took = find(events, 'took');
    const from = action.type === 'take' ? this.centre(this.panel.querySelector(`[data-index="${action.index}"]`) ?? this.panel) : null;
    this.row.show(state.charms);
    this.renderPanel();
    if (took && from) {
      const slip = this.row.at(took.slot);
      const to = this.centre(slip);
      const color = PAPER;
      if (took.upgraded) {
        this.sound.upgrade();
        buzz([15, 30, 40]);
        punch(slip, 1.5, 420);
        this.float(S.levelUp(CHARM_BY_ID[took.id]!.op, amountOf(before.charms[took.slot]!), amountOf(state.charms[took.slot]!)), slip, 'level', 1300);
        this.sparks.burst(to.x, to.y, 46, color, 300, { paper: true, up: 90, size: 6, life: 0.9 });
      } else {
        this.sound.pick();
        buzz(15);
        slip.animate(
          [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(1.7)` }, { transform: 'translateY(-8px) scale(1.18)', offset: 0.75 }, { transform: 'none' }],
          { duration: 340, easing: 'cubic-bezier(.3,.7,.3,1)' },
        );
        this.sparks.burst(to.x, to.y, 14, color, 170, { size: 5 });
      }
    } else this.sound.tap();
    if (action.type === 'reroll') this.panel.querySelectorAll('.card').forEach((card, i) => card.animate([{ transform: 'translateY(14px)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 160, delay: i * 45, fill: 'backwards' }));
  }

  private settle(skipped: boolean): void {
    const { state } = this;
    if (skipped) this.render();
    else {
      this.previewPath([]);
      if (state.status === 'stall') this.render();
    }
    if (state.status === 'lost') this.showLost();
    if (state.status === 'won') this.showWon();
  }

  private skip(): void {
    this.clock!.skip();
    for (const a of document.getAnimations()) {
      try {
        a.finish();
      } catch {
        // Endless ones cannot finish.
      }
    }
    this.sparks.clear();
  }

  private centre(el: Element): { x: number; y: number } {
    const box = el.getBoundingClientRect();
    const root = this.root.getBoundingClientRect();
    return { x: box.left - root.left + box.width / 2, y: box.top - root.top + box.height / 2 };
  }

  /** A label that pops up at an element and drifts away. */
  private float(text: string, el: Element, cls = '', ms = 800): void {
    const { x, y } = this.centre(el);
    const label = h('div.float', { style: `left:${x}px;top:${y}px` }, text);
    if (cls) label.classList.add(...cls.split(' '));
    this.root.append(label);
    const half = label.offsetWidth / 2 + 6;
    label.style.left = `${Math.max(half, Math.min(this.root.clientWidth - half, x))}px`;
    label.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
        { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%,-100%) scale(1)', opacity: 1, offset: 0.7 },
        { transform: 'translate(-50%,-150%) scale(1)', opacity: 0 },
      ],
      { duration: ms },
    ).finished.finally(() => label.remove());
  }

  /** The heart of the game: one move, played out step by step. */
  private async resolve(clock: Clock, before: GameState, after: GameState, events: GameEvent[]): Promise<void> {
    const { path, breakdown: b } = find(events, 'scored')!;
    const tier = tierOf(b.total);
    const { sound, stage } = this;
    this.root.classList.add('resolving');
    this.score.classList.remove('live', 'past');
    this.row.preview(null);
    this.stage.preview(null);
    this.say('');
    this.setScore(0, 1, 0);
    this.score.classList.add('counting');

    // 1. Orbs light up along the path and pour their points in. They stay until the charms have looked at them.
    for (let i = 0; i < path.length; i++) {
      this.board.charge(path[i]!);
      this.setNumber(this.pointsBox, (i + 1) * ORB_POINTS);
      punch(this.pointsBox, 1.08, 90);
      if (!clock.skipped) sound.pop(i);
      await clock.wait(34);
    }

    // 2. Charms fire left to right.
    if (b.fires.length) await clock.wait(140);
    await this.playFires(clock, before, path, b);

    // 3. The two numbers slam together.
    const slam: KeyframeAnimationOptions = { duration: 150, easing: 'cubic-bezier(.6,-0.4,.9,.6)' };
    const pull = (this.centre(this.multBox).x - this.centre(this.pointsBox).x) / 2 - 20;
    this.pointsBox.animate([{ transform: 'none' }, { transform: `translateX(${pull}px) scale(1.12)` }], slam);
    this.multBox.animate([{ transform: 'none' }, { transform: `translateX(${-pull}px) scale(1.12)` }], slam);
    await clock.wait(135);
    this.combo.replaceChildren();
    this.label(this.pointsBox, S.points);
    this.label(this.multBox, S.mult);
    for (const cell of path) {
      const at = this.cellAt(cell);
      this.board.pop(cell);
      if (!clock.skipped) this.sparks.burst(at.x, at.y, 7, [ORB_COLORS[before.board[cell]!]!, '#fff'], 190, { up: 60 });
    }
    if (!clock.skipped) {
      sound.slam(tier);
      shake(this.upper, 2 + tier * 2, 160);
    }
    this.score.classList.remove('counting');
    this.score.dataset.tier = String(tier);
    punch(this.resultBox, 1.12 + tier * 0.05, 200);

    // 4. The total swells, then flies into the spirit.
    const { big } = this;
    const from = this.centre(this.score);
    const to = this.centre(stage.spirit);
    big.dataset.tier = String(tier);
    big.style.setProperty('--len', String(Math.max(4, S.number(b.total).length)));
    big.classList.add('on');
    const rest = `translate(${from.x}px, ${from.y + tier * 22}px) translate(-50%,-50%)`;
    if (tier >= 2) {
      this.root.classList.add('hush');
      sound.roll(tier);
      const grow = [180, 180, 330, 520, 720][tier]!;
      big.animate([{ transform: `${rest} scale(.45)` }, { transform: `${rest} scale(1.05)` }], { duration: grow, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
      const spray = this.centre(this.score);
      await countUp(clock, b.total * 0.05, b.total, grow, (v) => {
        const text = S.number(v);
        big.textContent = text;
        this.setNumber(this.resultBox, v);
        if (!clock.skipped) this.sparks.burst(spray.x + (Math.random() - 0.5) * 220, spray.y + tier * 22, tier, ['#ffd35c', '#ff7a3c', '#fff'], 150 + tier * 40, { up: 90, size: 4 });
      });
      await clock.wait(tier * 55);
    } else {
      big.textContent = S.number(b.total);
      this.setNumber(this.resultBox, b.total);
      big.animate([{ transform: `${rest} scale(.7)` }, { transform: `${rest} scale(1)` }], { duration: 70, fill: 'forwards' });
      await clock.wait(70 + tier * 130);
    }
    const flight = 130;
    big.animate([{ transform: `${rest} scale(1)` }, { transform: `translate(${to.x}px, ${to.y}px) translate(-50%,-50%) scale(${0.5 + tier * 0.04})` }], {
      duration: flight,
      fill: 'forwards',
      easing: 'cubic-bezier(.7,0,1,.6)',
    });
    await clock.wait(flight);
    big.classList.remove('on');
    big.getAnimations().forEach((a) => a.cancel());
    this.root.classList.remove('hush');
    this.last = { state: before, b };
    this.showPrev(after);
    this.say('');

    // 5. The hit.
    const hit = find(events, 'hit')!;
    const banished = find(events, 'banished');
    stage.setLuck(hit.to);
    sound.hit(tier);
    buzz(tier >= 3 ? [40, 30, 80] : 12 + tier * 18);
    if (!clock.skipped) {
      // The next path may start before the shaking ends, so the board only joins in when the spirit falls.
      shake(banished ? this.world : this.upper, [2, 5, 9, 14, 20][tier]!, 200 + tier * 90);
      this.sparks.burst(to.x, to.y, 10 + tier * 22, tier >= 2 ? ['#ffd35c', '#ff7a3c', '#fff', '#ef6b61'] : ['#fff', '#ffd35c'], 170 + tier * 90, { up: 40, size: 4 + tier });
      if (tier >= 2) this.flash(tier);
      stage.spirit.firstElementChild?.animate(
        [{ transform: 'none', filter: 'brightness(3)' }, { transform: `translateX(-${8 + tier * 5}px) scale(${1.15 + tier * 0.06},.8)` }, { transform: 'none' }],
        { duration: 180 + tier * 40 },
      );
      if (!banished) this.float(`-${S.number(b.total)}`, stage.spirit, `damage t${tier}`, 700 + tier * 80);
    }

    // New orbs drop in while the scene above plays on.
    const refilled = find(events, 'refilled')!;
    const shuffled = find(events, 'shuffled');
    if (shuffled) {
      this.board.shuffle(after.board);
      this.say(S.shuffled);
    } else this.board.show(after.board, refilled.falls);
    this.row.mark('fired', []);
    this.row.show(after.charms);
    after.charms.forEach((c, slot) => {
      const grown = c.value - before.charms[slot]!.value;
      if (grown && !clock.skipped) this.float(S.grew(CHARM_BY_ID[c.id]!.op, amountOf(before.charms[slot]!), amountOf(c)), this.row.at(slot), 'grown', 1200);
    });

    if (banished) {
      await clock.wait(60 + tier * 25);
      const leader = isLeader(before.spirit);
      sound.banish(leader);
      stage.spirit.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: 'translate(-12px, 6px) scale(1.25,.8)', opacity: 1, offset: 0.22 },
          { transform: 'translate(-90px, -90px) rotate(-420deg) scale(.1)', opacity: 0 },
        ],
        { duration: 480, fill: 'forwards', easing: 'ease-in' },
      );
      if (!clock.skipped) {
        this.sparks.burst(to.x, to.y, leader ? 70 : 34, PAPER, leader ? 360 : 260, { paper: true, up: 130, size: 7, life: 1.1 });
        const times = Math.floor(b.total / SPIRITS[before.spirit]!.luck);
        this.float(times >= 2 ? `${S.banished} ${S.over(times)}` : S.banished, stage.el, leader ? 'cheer leader' : 'cheer', 1000);
      }
      this.coins.lastElementChild!.textContent = String(after.coins);
      punch(this.coins, 1.5, 300);
      this.float(S.gotCoins(banished.coins), this.coins, 'coin', 900);
      await clock.wait(leader ? 950 : 700);
    } else {
      stage.setSteps(after.steps);
      stage.spirit.firstElementChild?.animate([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }], { duration: 200, delay: tier ? 120 : 0 });
      sound.step(after.steps === 1);
      if (after.steps === 0) {
        this.gateBreaks();
        await clock.wait(900);
      } else if (after.steps === 1) buzz([20, 40, 20]);
    }
  }

  private cellAt(cell: number): { x: number; y: number } {
    const at = this.board.centre(cell);
    const board = this.board.el.getBoundingClientRect();
    const root = this.root.getBoundingClientRect();
    return { x: at.x + board.left - root.left, y: at.y + board.top - root.top };
  }

  private label(box: HTMLElement, text: string): void {
    box.firstElementChild!.textContent = text;
  }

  /** The things on the screen that set a charm off, beating once; returns where they are and their colour. */
  private sources(f: Fire, before: GameState, path: number[], ms: number): { at: { x: number; y: number }[]; color: string } {
    if (f.via !== null) return { at: [this.centre(this.row.at(f.via))], color: '#8fe3cf' };
    const orbs = (cells: number[], color: string) => {
      cells.forEach((cell) => this.board.beat(cell, 1.3, ms));
      return { at: cells.map((cell) => this.cellAt(cell)), color };
    };
    const things = (els: Element[], color: string) => {
      els.forEach((el) => punch(el, 1.35, ms));
      return { at: els.map((el) => this.centre(el)), color };
    };
    const { trigger } = CHARM_BY_ID[before.charms[f.slot]!.id]!;
    const kind = before.board[path.find((c) => before.board[c] !== 3) ?? path[0]!]!;
    switch (trigger.on) {
      case 'orbs':
      case 'luck':
      case 'every':
      case 'length': return orbs(path, ORB_COLORS[kind]!);
      case 'bridge': return orbs(path.filter((c) => before.board[c] === 3), ORB_COLORS[3]!);
      case 'same': return things([this.prev], ORB_COLORS[kind]!);
      case 'coins':
      case 'rich': return things([this.coins], '#ffc94d');
      case 'last': return things([this.stage.gate], '#ff8d7f');
      case 'steps': return things(this.stage.stepsTaken(), '#e9ecf4');
      case 'left': return things(before.charms.slice(0, f.slot).map((_, i) => this.row.at(i)), '#ffe09a');
      case 'right':
      case 'first': return { at: [], color: '' };
    }
  }

  /** Sends small lights from one place to another. */
  private stream(from: { x: number; y: number }[], to: { x: number; y: number }, color: string, ms: number, cls = ''): void {
    from.slice(0, 12).forEach((p, i) => {
      const mote = h(`div.mote${cls}`, { style: `background:${color};color:${color}` });
      this.root.append(mote);
      const place = (q: { x: number; y: number }, scale: number): string => `translate(${q.x}px, ${q.y}px) translate(-50%,-50%) scale(${scale})`;
      mote.animate(
        [{ transform: place(p, 0.5) }, { transform: place(p, 1.3), offset: 0.25, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: place(to, 0.8) }],
        { duration: ms, delay: i * 12, fill: 'both' },
      ).finished.finally(() => mote.remove());
    });
  }

  /** Plays each firing as source → slip → box, with its arithmetic in words. */
  private async playFires(clock: Clock, before: GameState, path: number[], b: Breakdown): Promise<void> {
    const { charms } = before;
    let quick = 0;
    for (let i = 0; i < b.fires.length; i++) {
      const f = b.fires[i]!;
      if (clock.skipped) {
        this.setNumber(this.pointsBox, f.points);
        this.setNumber(this.multBox, f.mult);
        this.met.add(charms[f.slot]!.id);
        continue;
      }
      const slip = this.row.at(f.slot);
      const { id } = charms[f.slot]!;
      // The first time a charm fires in a night there is time to read why; after that it goes faster and faster.
      const isNew = f.via === null && !this.met.has(id);
      this.met.add(id);
      const beat = isNew ? 850 : Math.max(250, 430 - quick++ * 26);
      this.note.className = `note cause${f.via === null ? '' : ' via'}`;
      this.note.dataset.op = f.op;
      this.note.replaceChildren(because(f, b, charms));

      // Source → slip.
      const gather = beat * 0.36;
      this.row.mark('source', f.via === null ? [] : [f.via]);
      this.row.mark('fired', [f.slot]);
      slip.classList.toggle('repeat', f.via !== null || f.op === 'again');
      const { at, color } = this.sources(f, before, path, gather);
      this.stream(at, this.centre(slip), color, gather, f.via === null ? '' : '.arrow');
      await clock.wait(gather);
      if (clock.skipped) {
        i--;
        continue;
      }
      this.sound.fire(i, f.op);
      this.combo.textContent = i >= 2 ? S.hits(i + 1) : '';
      if (i >= 2) punch(this.combo, 1.4, 180);
      const lift = 1.24 + Math.min(i, 8) * 0.02;
      slip.animate(
        [{ transform: 'none' }, { transform: `translateY(-14px) scale(${lift}) rotate(${i % 2 ? 4 : -4}deg)`, offset: 0.3 }, { transform: 'none' }],
        { duration: Math.min(420, beat * 0.8), easing: 'ease-out', composite: 'add' },
      );

      // Slip → box, or slip → the slip it makes go again.
      const flight = Math.min(320, beat * 0.38);
      if (f.op === 'again') {
        const target = this.row.at(targetOf(f.slot, charms));
        this.stream([this.centre(slip)], this.centre(target), '#8fe3cf', flight, '.arrow');
        await clock.wait(flight);
        if (!clock.skipped) punch(target, 1.15, 200);
        await clock.wait(beat - gather - flight);
        continue;
      }
      if (f.op === 'bridge') {
        await clock.wait(beat - gather);
        continue;
      }
      const box = f.op === 'coins' ? this.coins : f.op === 'points' ? this.pointsBox : this.multBox;
      const from = this.centre(slip);
      const to = this.centre(box);
      const chip = h('div.chip', { 'data-op': f.op }, S.amount(f.op, f.value));
      this.root.append(chip);
      const place = (p: { x: number; y: number }): string => `translate(${p.x}px, ${p.y}px) translate(-50%,-50%)`;
      chip.animate(
        [
          { transform: `${place(from)} scale(.6)` },
          { transform: `${place({ x: from.x, y: from.y - 34 })} scale(1.25)`, offset: 0.45, easing: 'cubic-bezier(.6,0,.9,.5)' },
          { transform: `${place(to)} scale(.8)` },
        ],
        { duration: flight, fill: 'forwards' },
      ).finished.finally(() => chip.remove());
      await clock.wait(flight);
      this.setNumber(this.pointsBox, f.points);
      this.setNumber(this.multBox, f.mult);
      this.label(this.pointsBox, f.op === 'points' ? `${S.number(f.before.points)} →` : S.points);
      this.label(this.multBox, f.op === 'mult' || f.op === 'times' ? `${S.number(f.before.mult)} →` : S.mult);
      const heat = tierOf(f.points * f.mult);
      this.score.dataset.tier = String(heat);
      if (f.op === 'coins') this.coins.lastElementChild!.textContent = String(f.coins);
      if (!clock.skipped) {
        const times = f.op === 'times';
        punch(box, times ? 1.42 : 1.2, times ? 260 : 190);
        if (times) shake(this.score, 5 + heat * 2, 170);
        this.sparks.burst(to.x, to.y, times ? 16 + heat * 5 : 6, times ? ['#ff6a4d', '#ffd35c', '#fff'] : f.op === 'mult' ? ['#ef6b61', '#fff'] : ['#8fb1ff', '#fff'], times ? 260 : 140, { size: times ? 6 : 4 });
        if (times) buzz(12);
      }
      await clock.wait(beat - gather - flight);
    }
    if (b.fires.length) await clock.wait(110);
    this.row.mark('source', []);
    if (!clock.skipped) this.cheerPair(b);
  }

  /** The first time in a night that two charms made for each other fire in one move, their pair is called out. */
  private cheerPair(b: Breakdown): void {
    const fired = new Set(b.fires.map((f) => this.state.charms[f.slot]!.id));
    const pair = PAIRS.find((ids) => !this.cheered.has(ids.join()) && ids.every((id) => fired.has(id)));
    if (!pair) return;
    this.cheered.add(pair.join());
    this.float(S.pairFired(CHARM_BY_ID[pair[0]]!.name, CHARM_BY_ID[pair[1]]!.name), this.stage.el, 'cheer pair', 1300);
    this.sound.pair();
  }

  private flash(tier: number): void {
    const el = h('div.flash');
    this.root.append(el);
    el.animate([{ opacity: 0.14 + tier * 0.09 }, { opacity: 0 }], { duration: 160 + tier * 60 }).finished.finally(() => el.remove());
  }

  private gateBreaks(): void {
    this.stage.gate.classList.add('open');
    this.sound.fail();
    buzz([60, 40, 120]);
    shake(this.world, 12, 500);
  }

  // ---- Overlays ----

  private toggleMute(): void {
    this.sound.muted = !this.sound.muted;
    this.muteButton.innerHTML = this.sound.muted ? MUTED : SPEAKER;
    this.muteButton.setAttribute('aria-label', this.sound.muted ? S.unmute : S.mute);
    this.sound.tap();
  }

  private open(cls: string, ...children: (Node | string | null)[]): void {
    this.overlay.className = `overlay ${cls}`;
    this.overlay.replaceChildren(h('div.sheet', null, ...children));
    this.overlay.hidden = false;
  }

  private how(): HTMLElement {
    return h('ol.how', null, ...S.how.map((line) => h('li', null, line)));
  }

  private showStart(): void {
    this.open(
      'start',
      h('div.fan', null, ...['shield', 'tie', 'brink'].map((id) => slipFace({ id, level: 1, value: 0 }))),
      h('h1', null, S.title),
      h('p', null, S.subtitle),
      this.how(),
      button('btn.main', S.start, () => {
        this.sound.pick();
        this.start(this.state.seed);
      }),
    );
  }

  private showHelp(): void {
    if (this.clock) return;
    this.open('help', h('h1', null, S.howTitle), this.how(), button('btn.main', S.close, () => (this.overlay.hidden = true)));
  }

  private bestCard(): HTMLElement | null {
    const { best } = this.state;
    return (
      best &&
      h('div.best', null, h('small', null, S.best), h('strong', null, S.number(best.total)), h('span', null, S.bestDetail(S.kinds[best.kind]!, best.count, best.points, best.mult)))
    );
  }

  private finalRow(): HTMLElement | null {
    const { charms } = this.state;
    return charms.length ? h('div.finalrow', { 'aria-label': S.finalRow }, ...charms.map((c) => slipFace(c))) : null;
  }

  private showLost(): void {
    const { spirit, left, seed } = this.state;
    this.open(
      'lost',
      h('h1', null, S.lostTitle),
      h('p', null, S.lostText(WATCHES[Math.floor(spirit / PER_WATCH)]!, spirit + 1, SPIRITS[spirit]!.name)),
      h('p.left', null, S.lostLeft(left)),
      h('div.bar.end', { style: `--left:${left / SPIRITS[spirit]!.luck}` }, h('i.fill')),
      this.bestCard(),
      this.finalRow(),
      button('btn.main', S.newNight, () => this.restart(newSeed())),
      button('btn', S.sameNight, () => this.restart(seed)),
    );
  }

  private showWon(): void {
    this.root.classList.add('dawn');
    this.sound.rooster();
    this.open(
      'won',
      h('div.rooster', { svg: ROOSTER }),
      h('h1', null, S.wonTitle),
      h('p', null, S.wonText),
      this.bestCard(),
      this.finalRow(),
      button('btn.main', S.newNight, () => this.restart(newSeed())),
    );
    const { clientWidth: w } = this.root;
    for (let i = 0; i < 5; i++) setTimeout(() => this.sparks.burst(w * (0.1 + 0.2 * i), 130 + (i % 2) * 60, 26, PAPER, 260, { paper: true, up: 120, size: 7, life: 1.6 }), i * 160);
  }

  private restart(seed: number): void {
    this.sound.pick();
    this.start(seed);
  }

  /** Puts a prepared state on the page, for checks. */
  load(state: GameState): void {
    this.overlay.hidden = true;
    this.state = state;
    this.last = null;
    this.render();
  }
}

const app = new App();
window.__chain = {
  get state() {
    return app.state;
  },
  get busy() {
    return app.busy;
  },
  dispatch: (action: Action) => app.dispatch(action),
  load: (state: GameState) => app.load(state),
};
