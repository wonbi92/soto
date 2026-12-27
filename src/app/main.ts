import { replay, resolveRules, type Action, type ActionError, type Night, type Rules } from '../core';
import { CONTENT, NIGHTS } from '../content';
import { h } from './dom';
import { helpPanel, labPanel } from './panels';
import { PlayScreen, newSession, tempo, type Session } from './play';
import { listScreen, prepScreen } from './screens';
import { Store, sameJson, type Snapshot } from './store';
import { S } from './strings';
import './style.css';

declare global {
  interface Window {
    /** Reload hook offered by the host page. */
    claude?: {
      hot?: {
        data?: Snapshot;
        ready?: (start: (data: Snapshot) => void) => void;
        snapshot?: (take: () => Snapshot) => void;
      };
    };
    /** For automated checks and the console. */
    __soto?: unknown;
  }
}

class App {
  private readonly root = document.querySelector<HTMLElement>('#app')!;
  private play: PlayScreen | null = null;
  /** The night whose prep screen is open. */
  private prep: Night | null = null;

  constructor(readonly store: Store) {
    const { save } = store;
    if (!save) this.showList();
    else {
      try {
        const night = this.nightOf(save.nightId) ?? save.state.night;
        this.checkReplay(night);
        this.show({ night, rulesOverride: save.rulesOverride, actions: save.actions, state: save.state });
        if (save.actions.length && save.state.status === 'playing') this.toast(S.resumed);
      } catch (error) {
        console.warn('soto: could not resume the saved game', error);
        store.setSave(null);
        this.showList();
        this.toast(S.crashed);
      }
    }
    if (!store.prefs.helpSeen) this.openHelp();
  }

  get current(): PlayScreen | null {
    return this.play;
  }

  start(night: Night, rules: Partial<Rules> = this.store.prefs.rules): void {
    this.show(newSession(night, { ...rules }));
  }

  private nightOf(id: string): Night | undefined {
    return NIGHTS.find((n) => n.id === id);
  }

  private checkReplay(night: Night): void {
    const { actions, rulesOverride, state } = this.store.save!;
    try {
      if (sameJson(JSON.parse(JSON.stringify(replay(night, rulesOverride, actions, CONTENT))), JSON.parse(JSON.stringify(state)))) return;
      console.warn('soto: the saved game differs from its replay; going on with the saved state');
    } catch (error) {
      console.warn('soto: the saved game could not be replayed', error);
    }
  }

  private clear(): void {
    this.play?.destroy();
    this.play = null;
    this.prep = null;
    this.root.replaceChildren();
  }

  private show(session: Session): void {
    this.clear();
    const { night } = session;
    const after = NIGHTS[NIGHTS.findIndex((n) => n.id === night.id) + 1];
    this.play = new PlayScreen(session, {
      store: this.store,
      toast: (text) => this.toast(text),
      restart: () => this.start(night),
      toList: () => this.leave(),
      nextNight: after && after !== NIGHTS[0] ? () => this.leave(after) : null,
      openHelp: () => this.openHelp(),
      openLab: () => this.openLab(),
    });
    this.play.mount(this.root);
  }

  /** Leaves the play screen. A finished night is dropped; one in progress can be resumed. */
  private leave(next?: Night): void {
    if (this.store.save?.state.status === 'won') this.store.setSave(null);
    if (next) this.showPrep(next);
    else this.showList();
  }

  showList(): void {
    this.clear();
    const { save, prefs } = this.store;
    this.root.append(
      listScreen({
        prefs,
        resume: save && {
          name: save.state.night.name,
          go: () => {
            const night = this.nightOf(save.nightId) ?? save.state.night;
            this.show({ night, rulesOverride: save.rulesOverride, actions: save.actions, state: save.state });
          },
        },
        onNight: (night) => this.showPrep(night),
        onHelp: () => this.openHelp(),
        onLab: () => this.openLab(),
      }),
    );
  }

  showPrep(night: Night): void {
    this.clear();
    this.prep = night;
    this.root.append(
      prepScreen({
        night,
        rules: this.store.prefs.rules,
        replaces: this.store.save?.state.night.name ?? null,
        onStart: () => this.start(night),
        onBack: () => this.showList(),
        onLab: () => this.openLab(),
      }),
    );
  }

  private openHelp(): void {
    const night = this.play?.session.night ?? this.prep;
    const panel = helpPanel(() => {
      panel.remove();
      this.store.setPrefs({ helpSeen: true });
    }, night ? { night, rules: this.play?.state.rules ?? resolveRules(night, this.store.prefs.rules) } : null);
    this.root.append(panel);
  }

  private openLab(): void {
    const { play, prep } = this;
    const night = play?.session.night ?? prep;
    const panel = labPanel({
      night: night ?? null,
      override: this.store.prefs.rules,
      running: play?.state.rules ?? null,
      onChange: (rules) => this.store.setPrefs({ rules }),
      onRestart: play && (() => this.start(play.session.night)),
      close: () => {
        panel.remove();
        // The screens behind the panel show the rules too.
        if (prep) this.showPrep(prep);
        else if (!play) this.showList();
      },
    });
    this.root.append(panel);
  }

  toast(text: string): void {
    this.root.querySelector('.toast')?.remove();
    const el = h('div.toast', { role: 'status' }, text);
    this.root.append(el);
    setTimeout(() => el.remove(), 2200);
  }
}

function start(data: Snapshot | null | undefined): void {
  const app = new App(new Store(data ?? {}));
  window.claude?.hot?.snapshot?.(() => app.store.snapshot());
  window.__soto = {
    get state() {
      return app.current?.state ?? null;
    },
    get session() {
      return app.current?.session ?? null;
    },
    get busy() {
      return app.current?.busy ?? false;
    },
    dispatch: (action: Action): Promise<ActionError | undefined> | undefined => app.current?.dispatch(action),
    start: (nightId: string, rules?: Partial<Rules>) => app.start(NIGHTS.find((n) => n.id === nightId)!, rules),
    touchPoint: (slot: 0 | 1 | 2, row: number, col: number) => app.current?.drag.touchPoint(slot, row, col),
    /** 1 is normal; 0 skips the waiting. */
    setTempo: (scale: number) => (tempo.scale = scale),
  };
}

// No long-press or right-click menu over the game.
document.addEventListener('contextmenu', (e) => e.preventDefault());

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data);
