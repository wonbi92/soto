import { CHARM_BY_ID, PAIRS, PER_WATCH, SPIRITS, WATCHES, isLeader, matesOf } from '../content';
import {
  CHARM_PRICE, LEAVE_COINS, MAX_CHARMS, MIN_PATH, ORB_POINTS, createGame, hasBridge, levelsOf, priceNow, rerollCost, scoreMove, step, tied,
  type Action, type Breakdown, type GameEvent, type GameState,
} from '../core';
import { Sound, buzz } from './audio';
import { BoardView } from './board';
import { CharmRow, fireLabel, sentence, slipFace } from './charms';
import { button, h } from './dom';
import { Clock, Sparks, countUp, punch, shake, tierOf } from './fx';
import { MUTED, ROOSTER, SPEAKER } from './icons';
import { Stage, progress } from './stage';
import { S } from './strings';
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
  private info: number | null = null;
  private lastTotal = 0;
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
  private readonly resultBox = h('div.box.result', null, h('small', null, S.result), h('b'));
  private readonly score = h('div.score', null, this.pointsBox, h('span.sign', null, '×'), this.multBox, h('span.sign', null, '='), this.resultBox);
  private readonly note = h('div.note', { 'aria-live': 'polite' });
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
      this.showInfo(null);
      this.board.hint(false);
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
    this.upper.append(this.hud, this.stage.el, this.score, this.row.el, this.note);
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
    document.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });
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
    this.board.hint(state.moves === 0 && state.status === 'play');
    this.renderPanel();
    this.previewPath([]);
  }

  private start(seed: number): void {
    this.state = createGame(seed);
    this.lastTotal = 0;
    this.wanted = this.outgoing = this.info = null;
    this.overlay.hidden = true;
    this.root.classList.remove('dawn');
    this.cheered.clear();
    this.render();
    this.setScore(0, 1, 0);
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
    const b = path.length >= MIN_PATH ? scoreMove(state, path) : null;
    this.row.preview(b);
    this.score.classList.toggle('live', path.length > 0);
    this.score.classList.toggle('past', path.length === 0);
    if (b) {
      const left = Math.max(0, state.left - b.total);
      this.setScore(b.points, b.mult, b.total);
      this.stage.preview(left);
      const what = `${S.linking(b.count, S.kinds[b.kind]!)} · `;
      if (left === 0) this.say(what + S.willBanish, 'good');
      else if (state.steps === 1) this.say(what + S.willLose, 'bad');
      else this.say(what + S.willLeave(left));
    } else {
      this.stage.preview(null);
      if (path.length) {
        this.setScore(path.length * ORB_POINTS, 1, 0);
        this.say(`${S.linking(path.length, S.kinds[this.board.kindOf(path)]!)} · ${S.needMore(MIN_PATH - path.length)}`);
      } else {
        this.setScore(0, 1, this.lastTotal);
        if (this.info === null) this.say(state.status === 'play' && state.moves < 3 ? S.hintDraw : state.charms.length === 2 || state.charms.length === 3 ? S.hintOrder : '');
      }
    }
  }

  // ---- Charm row ----

  private tapSlip(slot: number): void {
    if (this.clock) return;
    this.sound.tap();
    if (this.wanted !== null) {
      this.outgoing = slot;
      this.renderPanel();
      return;
    }
    this.showInfo(this.info === slot ? null : slot);
  }

  private showInfo(slot: number | null): void {
    this.info = slot;
    this.row.mark('chosen', slot === null ? [] : [slot]);
    if (slot === null) {
      this.say('');
      return;
    }
    const { id } = this.state.charms[slot]!;
    const shift = (by: number): void => {
      void this.dispatch({ type: 'order', from: slot, to: slot + by });
      this.showInfo(slot + by);
    };
    this.note.className = 'note info';
    this.note.replaceChildren(
      button('nudge', '◀', () => shift(-1), { 'aria-label': S.moveLeft, disabled: slot === 0 }),
      h('span', null, h('b', null, CHARM_BY_ID[id]!.name), ' ', sentence(id, levelsOf(this.state.charms)[slot]!)),
      button('nudge', '▶', () => shift(1), { 'aria-label': S.moveRight, disabled: slot === this.state.charms.length - 1 }),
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
    if (wanted && this.outgoing !== null) {
      const { id } = state.charms[this.outgoing]!;
      this.note.className = 'note';
      this.note.replaceChildren(h('span', null, sentence(id, levelsOf(state.charms)[this.outgoing]!)));
    }
  }

  private card(id: string, index: number, price: number): HTMLElement {
    const { charms, coins } = this.state;
    const def = CHARM_BY_ID[id]!;
    const owned = charms.find((c) => c.id === id);
    const level = (owned?.level ?? 0) + 1;
    const mates = matesOf(id).filter((mate) => charms.some((c) => c.id === mate));
    const kin = charms.some((c) => c.id !== id && CHARM_BY_ID[c.id]!.kind === def.kind);
    const why = owned
      ? S.stall.upgrade(level)
      : mates.length
        ? S.stall.mates(mates.slice(0, 2).map((m) => CHARM_BY_ID[m]!.name))
        : kin
          ? S.stall.link(S.kinds[def.kind]!)
          : null;
    const state = this.wanted === null ? '' : this.wanted === index ? '.wanted' : '.dim';
    return h(
      `button.card${owned ? '.again' : ''}${mates.length ? '.mate' : ''}${price > coins ? '.dear' : ''}${state}`,
      { type: 'button', 'data-kind': def.kind, 'data-index': index, onclick: () => this.takeCard(index) },
      h('span.luckname', null, S.kinds[def.kind]!),
      h('strong', null, def.seal),
      h('span.cardname', null, def.name, level > 1 && h('u', null, S.level(level))),
      sentence(id, level),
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
      this.showInfo(null);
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
      this.board.hint(false);
      this.showInfo(null);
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
    const links = (from: GameState): number => from.charms.filter((_, i) => tied(from.charms, i)).length;
    const newLink = links(state) > links(before);
    if (this.info !== null) this.showInfo(null);
    this.coins.lastElementChild!.textContent = String(state.coins);
    if (state.coins !== before.coins) punch(this.coins, 1.3, 220);
    this.wanted = this.outgoing = null;

    if (action.type === 'leave') {
      this.sound.pick();
      this.lastTotal = 0;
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
      const color = [ORB_COLORS[CHARM_BY_ID[took.id]!.kind]!, ...PAPER];
      if (took.upgraded) {
        this.sound.upgrade();
        buzz([15, 30, 40]);
        punch(slip, 1.5, 420);
        this.float(S.levelUp(levelsOf(state.charms)[took.slot]!), slip, 'level', 1100);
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
    if (newLink) {
      const slot = state.charms.findIndex((_, i) => tied(state.charms, i) && !(state.charms[i]!.id === before.charms[i]?.id && state.charms[i + 1]!.id === before.charms[i + 1]?.id));
      const cord = this.row.cord(Math.max(0, slot));
      this.sound.link(5);
      punch(cord, 2.2, 420);
      this.float(S.linked, cord, 'again', 1100);
    }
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

    // 1. Orbs pop along the path and pour their points in.
    const boardAt = this.board.el.getBoundingClientRect();
    const rootAt = this.root.getBoundingClientRect();
    for (let i = 0; i < path.length; i++) {
      const at = this.board.centre(path[i]!);
      this.board.pop(path[i]!);
      this.sparks.burst(at.x + boardAt.left - rootAt.left, at.y + boardAt.top - rootAt.top, 7, [ORB_COLORS[b.kind]!, '#fff'], 190, { up: 60 });
      this.setNumber(this.pointsBox, (i + 1) * ORB_POINTS);
      punch(this.pointsBox, 1.08, 90);
      if (!clock.skipped) sound.pop(i);
      await clock.wait(34);
    }

    // 2. Charms fire left to right.
    if (b.fires.length) await clock.wait(110);
    await this.playFires(clock, b);

    // 3. The two numbers slam together.
    const slam: KeyframeAnimationOptions = { duration: 150, easing: 'cubic-bezier(.6,-0.4,.9,.6)' };
    const pull = (this.centre(this.multBox).x - this.centre(this.pointsBox).x) / 2 - 20;
    this.pointsBox.animate([{ transform: 'none' }, { transform: `translateX(${pull}px) scale(1.12)` }], slam);
    this.multBox.animate([{ transform: 'none' }, { transform: `translateX(${-pull}px) scale(1.12)` }], slam);
    await clock.wait(135);
    this.combo.replaceChildren();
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
    this.lastTotal = b.total;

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
    this.row.show(after.charms);
    this.row.mark('fired', []);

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
      for (const e of events) {
        if (e.type !== 'grew') continue;
        this.row.setValue(e.slot, e.value);
        punch(this.row.at(e.slot), 1.3, 300);
        this.float(S.grew(e.value), this.row.at(e.slot), 'times', 900);
      }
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

  private async playFires(clock: Clock, b: Breakdown): Promise<void> {
    const beats = b.fires.length;
    for (let i = 0; i < beats; i++) {
      const f = b.fires[i]!;
      const slip = this.row.at(f.slot);
      // The first ones are slow enough to read; a long run speeds up.
      const beat = Math.max(170, 290 - i * 16);
      const lift = 1.16 + Math.min(i, 8) * 0.02;
      if (clock.skipped) {
        this.setNumber(this.pointsBox, f.points);
        this.setNumber(this.multBox, f.mult);
        continue;
      }
      this.sound.fire(i, f.op);
      this.combo.textContent = i >= 2 ? S.hits(i + 1) : '';
      if (i >= 2) punch(this.combo, 1.4, 180);
      this.row.mark('fired', [f.slot]);
      slip.classList.toggle('repeat', f.via !== null || f.op === 'again');
      slip.animate(
        [{ transform: 'none' }, { transform: `translateY(-16px) scale(${lift + 0.1}) rotate(${i % 2 ? 4 : -4}deg)`, offset: 0.3 }, { transform: 'none' }],
        { duration: beat * 1.25, easing: 'ease-out', composite: 'add' },
      );
      this.row.setValue(f.slot, f.grown);
      this.cheerPair(b, i);
      // The contribution jumps from the slip into the number it changes.
      const box = f.op === 'coins' ? this.coins : f.op === 'points' ? this.pointsBox : f.op === 'dye' ? this.board.el : this.multBox;
      const from = this.centre(slip);
      const to = this.centre(box);
      const chip = h('div.chip', { 'data-op': f.op }, fireLabel(f));
      this.root.append(chip);
      const flight = beat * 0.62;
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
      await clock.wait(beat - flight);
    }
    if (beats) await clock.wait(90);
  }

  /** The first time in a night that two charms made for each other fire in one move, their pair is called out. */
  private cheerPair(b: Breakdown, i: number): void {
    const idAt = (fire: number): string => this.state.charms[b.fires[fire]!.slot]!.id;
    const id = idAt(i);
    const earlier = new Set(b.fires.slice(0, i).map((_, k) => idAt(k)));
    const pair = PAIRS.find((p) => !this.cheered.has(p.name) && p.ids.includes(id) && p.ids.some((other) => other !== id && earlier.has(other)));
    if (!pair) return;
    this.cheered.add(pair.name);
    // One call at a time: a newer pair takes the place of the one before.
    this.root.querySelector('.float.pair')?.remove();
    this.float(S.pairFired(pair.name), this.note, 'cheer pair', 1100);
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
      h('div.fan', null, slipFace('nerve'), slipFace('echo'), slipFace('tie')),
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
    return charms.length ? h('div.finalrow', { 'aria-label': S.finalRow }, ...charms.map((c) => slipFace(c.id, c.value, c.level))) : null;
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
    this.lastTotal = 0;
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
