import {
  createGame,
  isGaugeReady,
  legalActionTypes,
  openCharmLines,
  peekNextHand,
  step,
  validPlacements,
  watchTarget,
  type Action,
  type ActionError,
  type GameState,
  type Line,
  type Night,
  type Rules,
} from '../core';
import { CHARMS, CONTENT } from '../content';
import { BoardView, filledLines, type Preview } from './board';
import { charmName, choiceText, lineKey, linkLines } from './combos';
import { button, h, pulse, put } from './dom';
import { DragControl, clearEffects } from './drag';
import { charmPanel, failPanel, menuPanel, pickPanel, winPanel } from './panels';
import { pieceEl, pieceSize } from './pieces';
import { playEvents, watchName, type Shown } from './playback';
import type { Store } from './store';
import { CHARM_MARK, ERROR_TEXT, S } from './strings';

/** What the play screen needs from the rest of the app. */
export interface PlayHost {
  store: Store;
  toast(text: string): void;
  restart(): void;
  toList(): void;
  /** Goes to the night after this one, or null when it was the last. */
  nextNight: (() => void) | null;
  openHelp(): void;
  openLab(): void;
}

export interface Session {
  night: Night;
  rulesOverride: Partial<Rules>;
  actions: Action[];
  state: GameState;
}

export function newSession(night: Night, rulesOverride: Partial<Rules>): Session {
  return { night, rulesOverride, actions: [], state: createGame(night, rulesOverride, CONTENT) };
}

/** Playback speed; automated checks lower it to skip the waiting. */
export const tempo = { scale: 1 };

/** The screen where a night is played. */
export class PlayScreen {
  readonly el = h('div.play');
  busy = false;
  private gone = false;
  /** Space the board was last fitted into. */
  private size = '';
  /** Gauge value in the last drawing, to show what is new. */
  private gaugeDrawn = 0;
  private shown: Shown;
  /** `gauge`: the player is choosing the line to clear. */
  private mode: 'normal' | 'gauge' | 'charm' = 'normal';
  private readonly hudEl = h('header.hud');
  private readonly stageEl = h('div.stage');
  private readonly toolsEl = h('div.tools');
  private readonly handEl = h('div.hand');
  private readonly ownedEl = h('div.owned');
  /** Says what the dragged piece would set off. Lies over the tools, which are idle during a drag. */
  private readonly previewEl = h('div.forecast');
  private readonly promptEl = h('div.prompt');
  private readonly overlayEl = h('div.overlay');
  private readonly board: BoardView;
  readonly drag: DragControl;
  private readonly resizer: ResizeObserver;

  constructor(
    readonly session: Session,
    private readonly host: PlayHost,
  ) {
    this.shown = this.realNumbers();
    this.board = new BoardView((charm) => {
      if (this.mode !== 'normal' || this.busy) return;
      const panel = charmPanel(this.state, charm, () => panel.remove());
      this.el.append(panel);
    });
    this.stageEl.append(this.board.el);
    this.previewEl.hidden = true;
    this.toolsEl.append(this.previewEl);
    this.el.append(this.hudEl, this.ownedEl, this.stageEl, this.toolsEl, this.handEl, this.promptEl, this.overlayEl);
    this.drag = new DragControl(
      this.el,
      this.board,
      () => this.state,
      () => !this.busy && this.mode === 'normal' && this.state.status === 'playing' && !this.overlayEl.firstChild,
      (action) => void this.dispatch(action),
      (preview) => this.showForecast(preview),
    );
    // Keeps iOS from scrolling or zooming the page under a drag.
    this.el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    this.resizer = new ResizeObserver(() => this.layout());
    this.resizer.observe(this.stageEl);
    this.refresh();
    this.save();
  }

  get state(): GameState {
    return this.session.state;
  }

  /** Puts the screen on the page, already laid out in its first frame. */
  mount(root: HTMLElement): void {
    root.append(this.el);
    this.layout();
  }

  destroy(): void {
    this.gone = true;
    this.resizer.disconnect();
    this.el.remove();
  }

  /** Applies an action and plays back what happened. */
  async dispatch(action: Action): Promise<ActionError | undefined> {
    if (this.busy || this.gone) return undefined;
    const { state, events, error } = step(this.state, action);
    if (error) {
      this.host.toast(ERROR_TEXT[error] ?? error);
      return error;
    }
    this.session.state = state;
    this.session.actions.push(action);
    this.save();
    if (state.status === 'won') {
      const { cleared } = this.host.store.prefs;
      const { id } = this.session.night;
      if (!cleared.includes(id)) this.host.store.setPrefs({ cleared: [...cleared, id] });
    }

    this.busy = true;
    this.overlayEl.replaceChildren();
    this.el.classList.remove('sheeted');
    this.setMode('normal');
    this.renderTools();
    if (action.type === 'place') this.handEl.children[action.slot]?.replaceChildren();
    if (action.type === 'undo') this.host.toast(S.undone);
    if (action.type === 'continue') this.host.toast(S.float.push);
    try {
      await playEvents(
        {
          board: this.board,
          shown: this.shown,
          hud: (bump) => {
            this.renderHud(bump);
            if (bump === 'gauge') this.renderTools();
          },
          fireOwned: (index) => pulse(this.ownedEl.querySelectorAll('.chip')[index], 'fire', 500),
          banner: (text) => this.banner(text),
          handShake: () => pulse(this.handEl, 'shake', 500),
          sleep: (ms) => new Promise((done) => setTimeout(done, ms * tempo.scale)),
          tempo: tempo.scale,
          dead: () => this.gone,
        },
        action,
        events,
        state,
      );
    } finally {
      this.busy = false;
    }
    if (this.gone) return undefined;
    this.refresh(events.some((e) => e.type === 'handRefilled'));
    this.drag.resume();
    return undefined;
  }

  private save(): void {
    const { night, rulesOverride, actions, state } = this.session;
    this.host.store.setSave({ nightId: night.id, rulesOverride, actions, state });
  }

  private realNumbers(): Shown {
    const { watch, banished, coins, gauge, shield } = this.state;
    return { watch, banished, coins, gauge, shield };
  }

  /** Redraws everything from the state. */
  private refresh(dealt = false): void {
    Object.assign(this.shown, this.realNumbers());
    this.setMode('normal');
    this.renderHud();
    this.renderOwned();
    this.renderTools();
    this.renderHand(dealt);
    this.board.sync(this.state);
    this.renderOverlay();
  }

  private layout(): void {
    const { width, height } = this.stageEl.getBoundingClientRect();
    if (!width || !height || this.size === `${width}x${height}`) return;
    this.size = `${width}x${height}`;
    this.drag.cancel();
    this.board.fit(this.state, width, height);
    if (!this.busy) this.renderHand();
  }

  // ---- Parts ----

  private renderHud(bump?: 'banished' | 'coins' | 'gauge'): void {
    const { shown, state } = this;
    const pills = state.night.watches.map((_, i) => {
      const target = watchTarget(state, i);
      const now = i === shown.watch;
      const done = i < shown.watch || state.status === 'won';
      const el = h(`span.pill${now ? '.now' : ''}${done && !now ? '.done' : ''}`, null, h('b', null, watchName(i)));
      put(el, now ? h('span.count', null, `${shown.banished}/${target}`) : done ? '✓' : h('span.count', null, target));
      if (now && bump === 'banished') el.classList.add('bump');
      return el;
    });
    const coins = h('span.coins', { 'aria-label': S.hud.coins }, h('i.coin'), h('b', null, shown.coins));
    if (bump === 'coins') coins.classList.add('bump');
    this.hudEl.replaceChildren(
      button('icon.menu', '☰', () => this.openMenu(), { 'aria-label': S.hud.menu }),
      h('div.pills', null, ...pills),
      state.night.charms.length > 0 ? coins : h('span.coins'),
    );
  }

  private renderOwned(): void {
    const { state } = this;
    const show = state.rules.charmMode === 'equipped' && state.charms.length > 0;
    this.ownedEl.replaceChildren();
    this.ownedEl.hidden = !show;
    if (!show) return;
    this.ownedEl.append(S.hud.owned);
    for (const { id } of state.charms) {
      const tell = () => {
        const panel = charmPanel(this.state, { id, line: null }, () => panel.remove());
        this.el.append(panel);
      };
      this.ownedEl.append(button('chip', charmName(id), tell));
    }
  }

  private renderTools(): void {
    const { state, shown } = this;
    const free = !this.busy;
    const before = this.gaugeDrawn;
    this.gaugeDrawn = shown.gauge;
    this.toolsEl.replaceChildren(this.previewEl);
    if (state.rules.gauge) {
      const ready = shown.gauge >= state.rules.gaugeMax;
      const { gaugeMax } = state.rules;
      const many = gaugeMax > 4;
      const pips = h('span.pips');
      for (let i = 0; i < gaugeMax; i++) pips.append(h(i >= shown.gauge ? 'i' : this.busy && i >= before ? 'i.on.new' : 'i.on'));
      const usable = ready && free && state.status === 'playing' && isGaugeReady(state);
      const el = button('tool.gauge', S.hud.gauge, () => this.setMode('gauge'), { disabled: !usable });
      if (many) el.append(h('b.amount', null, `${shown.gauge}/${gaugeMax}`));
      el.append(pips);
      el.classList.toggle('many', many);
      el.classList.toggle('ready', ready);
      if (this.busy && shown.gauge > before) {
        el.classList.add('bump');
        if (shown.gauge - before > 1) el.append(h('span.gain', null, S.hud.more(shown.gauge - before)));
      }
      this.toolsEl.append(el);
    }
    const next = free ? peekNextHand(state) : null;
    if (next) {
      const row = h('div');
      const box = h('div.next', null, h('span', null, S.hud.next), row);
      const defs = next.map((id) => state.defs.pieces[id]);
      const wide = defs.reduce((sum, def) => sum + pieceSize(def).cols, 0);
      const high = Math.max(...defs.map((def) => pieceSize(def).rows));
      const room = (this.toolsEl.clientWidth || 340) - 262;
      const cell = Math.max(4, Math.min(9, Math.floor(28 / high), Math.floor(room / wide)));
      for (const def of defs) row.append(pieceEl(def, cell));
      this.toolsEl.append(box);
    }
    if (state.rules.freeUndos > 0) {
      const canUndo = free && legalActionTypes(state).includes('undo');
      const el = button('tool.undo', S.hud.undo, () => void this.dispatch({ type: 'undo' }), { disabled: !canUndo });
      el.append(h('b.left', null, state.undosLeft));
      this.toolsEl.append(el);
    }
  }

  private renderHand(dealt = false): void {
    const { state } = this;
    const fits = validPlacements(state);
    const box = this.handEl.getBoundingClientRect();
    const longest = Math.max(
      3,
      ...state.night.pieces.map((id) => Math.max(...Object.values(pieceSize(state.defs.pieces[id])))),
    );
    const room = Math.min((box.width || 340) / 3 - 14, (box.height || 100) - 14);
    const cell = Math.max(10, Math.min(28, Math.floor(room / longest)));
    this.handEl.replaceChildren(
      ...state.hand.map((id, i) => {
        const slot = h('div.slot', { 'data-slot': i });
        if (!id) return slot;
        const piece = pieceEl(state.defs.pieces[id], cell);
        slot.append(piece);
        if (dealt) piece.style.animation = `deal .22s ${i * 40}ms backwards`;
        if (fits[i].length === 0 && state.status === 'playing') {
          slot.classList.add('unfit');
          slot.append(h('span.why', null, S.hud.noFit));
        }
        slot.addEventListener('pointerdown', (e) => {
          if (slot.classList.contains('unfit')) pulse(slot, 'shake', 400);
          else this.drag.press(i as 0 | 1 | 2, slot, e);
        });
        return slot;
      }),
    );
  }

  private showForecast(preview: Preview | null): void {
    const el = this.previewEl;
    el.replaceChildren();
    el.hidden = !preview || preview.charms.length === 0;
    if (!preview || el.hidden) return;
    el.append(h('b', null, S.preview.fires));
    const { charms } = this.state;
    for (const { index, linked } of [...preview.charms].sort((a, b) => Number(a.linked) - Number(b.linked))) {
      const { id } = charms[index];
      el.append(h(`span.fires${linked ? '.linked' : ''}`, { 'aria-label': charmName(id) }, h('span.seal', null, CHARM_MARK[id])));
    }
    const { frozen, spirits, gauge } = preview;
    if (frozen.length) el.append(h('span.ice', null, S.preview.freeze(frozen.length)));
    if (spirits.length) el.append(h('span', null, S.preview.banish(spirits.length)));
    if (gauge > 0) el.append(h('span.red', null, S.preview.gauge(gauge)));
  }

  private banner(text: string): void {
    const el = h('div.banner', null, text);
    this.stageEl.append(el);
    setTimeout(() => el.remove(), 1300);
  }

  // ---- Choosing lines ----

  private setMode(mode: 'normal' | 'gauge'): void {
    this.drag.cancel();
    this.board.stopChoosing();
    this.mode = mode;
    this.promptEl.replaceChildren();
    this.el.classList.toggle('prompting', mode !== 'normal');
    if (mode !== 'gauge') {
      this.layout();
      return;
    }
    this.board.chooseLine(
      this.state,
      filledLines(this.state),
      'gauge',
      (line) => void this.dispatch({ type: 'useGauge', ...line }),
      undefined,
      (line) => clearEffects(this.state, { type: 'useGauge', ...line }, [line]),
    );
    this.promptEl.append(
      h('b', null, S.line.gaugeTitle),
      h('p', null, S.line.gaugeHint),
      h('div.row', null, button('btn', S.line.cancel, () => this.setMode('normal'))),
    );
    this.layout();
  }

  private chooseCharmLine(offer: number): void {
    const def = CHARMS.find((c) => c.id === this.state.offers[offer])!;
    let line: Line | null = null;
    this.mode = 'charm';
    this.overlayEl.replaceChildren();
    this.el.classList.remove('sheeted');
    this.el.classList.add('prompting');
    const links = linkLines(this.state);
    const marks = [...new Set([...links.values()].flat().map((c) => CHARM_MARK[c.id]))].join('·');
    const hint = h('p.hint', null, links.size > 0 ? S.combo.legend(marks) : S.line.charmHint);
    const attach = button(
      'btn.main',
      S.line.attach,
      () => line && void this.dispatch({ type: 'pickCharm', offer, line }),
      { disabled: true },
    );
    this.board.chooseLine(
      this.state,
      openCharmLines(this.state),
      'charm',
      (chosen) => {
        line = chosen;
        attach.disabled = false;
        hint.textContent = choiceText(this.state, def.id, chosen);
        hint.classList.toggle('linked', links.has(lineKey(chosen)));
      },
      links,
    );
    this.promptEl.replaceChildren(
      h('b', null, h('span.seal', null, CHARM_MARK[def.id]), S.line.charmTitle(def.name)),
      hint,
      h(
        'div.row',
        null,
        button('btn', S.line.other, () => {
          this.setMode('normal');
          this.renderOverlay();
        }),
        attach,
      ),
    );
    this.layout();
  }

  // ---- Overlays ----

  private renderOverlay(): void {
    const { state, host } = this;
    this.overlayEl.replaceChildren();
    // These two take the place of the hand, so that the whole board stays in view.
    this.el.classList.toggle('sheeted', state.status === 'picking' || state.status === 'failed');
    if (state.status === 'picking') {
      this.overlayEl.append(
        pickPanel(
          state,
          (offer) => {
            if (state.rules.charmMode === 'line') this.chooseCharmLine(offer);
            else void this.dispatch({ type: 'pickCharm', offer });
          },
          () => void this.dispatch({ type: 'reroll' }),
          () => this.openMenu(),
        ),
      );
    } else if (state.status === 'failed') {
      this.overlayEl.append(failPanel(state, () => void this.dispatch({ type: 'continue' }), host.restart, host.toList));
    } else if (state.status === 'won') {
      this.overlayEl.append(winPanel(state, host.nextNight, host.restart, host.toList));
    }
    this.layout();
  }

  private openMenu(): void {
    this.drag.cancel();
    const close = () => panel.remove();
    const panel = menuPanel(close, {
      restart: this.host.restart,
      list: this.host.toList,
      help: this.host.openHelp,
      lab: this.host.openLab,
    });
    this.el.append(panel);
  }
}
