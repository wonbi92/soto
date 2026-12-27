import { watchTarget, type Action, type GameEvent, type GameState } from '../core';
import { chainPath, lineKey } from './combos';
import type { BoardView } from './board';
import { S, WATCH_NAMES } from './strings';

/** Beats in milliseconds. */
const T = { land: 80, flash: 180, clear: 60, charm: 170, link: 140, doom: 190, walk: 180, spawn: 90, push: 260, fail: 650, banner: 700 };

/** The numbers on show, which trail the real state while events play. */
export interface Shown {
  watch: number;
  banished: number;
  coins: number;
  gauge: number;
  shield: number;
}

export interface Stage {
  board: BoardView;
  shown: Shown;
  /** Redraws the numbers. */
  hud(bump?: 'banished' | 'coins' | 'gauge'): void;
  fireOwned(index: number): void;
  banner(text: string): void;
  handShake(): void;
  sleep(ms: number): Promise<void>;
  /** Factor on every duration. */
  tempo: number;
  /** True once the screen is gone. */
  dead(): boolean;
}

const isWalk = (e: GameEvent) =>
  e.type === 'spiritMoved' ||
  e.type === 'blockBroken' ||
  e.type === 'gaugeChanged' ||
  e.type === 'shieldChanged' ||
  (e.type === 'spiritBanished' && e.reason === 'shield');

/** Plays the events of one step in order, as a few short beats. Ends with the board matching `after`. */
export async function playEvents(stage: Stage, action: Action, events: GameEvent[], after: GameState): Promise<void> {
  const { board, shown } = stage;
  // Spirits that get past the gate do so together with everyone else's step.
  const escaped = events.flatMap((e) => (e.type === 'failed' ? e.spirits : []));
  let walked = action.type !== 'place' || after.status === 'won';
  let i = 0;
  /** The clear being played: which charms have stamped, and how many fire in it. */
  let clear = { direct: [] as number[], stamped: new Set<number>(), firing: 0 };

  const number = (e: GameEvent) => {
    if (e.type === 'gaugeChanged') {
      shown.gauge = e.to;
      stage.hud('gauge');
    } else if (e.type === 'coinsChanged') {
      shown.coins = e.to;
      stage.hud('coins');
    } else if (e.type === 'shieldChanged') {
      shown.shield = e.to;
      board.syncGate(after, e.to);
      board.bumpGate();
    }
  };
  const banish = (e: GameEvent & { type: 'spiritBanished' }) => {
    board.dropSpirit(e.id);
    shown.banished++;
    stage.hud('banished');
  };

  /** The spirits' turn: everyone's countdown ticks, movers step, blocks in the way break. */
  const walk = async () => {
    walked = true;
    const group: GameEvent[] = [];
    while (i < events.length && isWalk(events[i])) {
      const e = events[i];
      // A block broken by a spirit that is not on the board yet belongs to its arrival.
      if (e.type === 'blockBroken' && !board.hasSpirit(e.by)) break;
      group.push(e);
      i++;
    }
    for (const s of after.spirits) if (board.hasSpirit(s.id) && !escaped.includes(s.id)) board.setTimer(after, s);
    let moved = escaped.length > 0;
    for (const id of escaped) board.escape(id);
    for (const e of group) {
      if (e.type === 'spiritMoved') {
        board.moveSpirit(e.id, e.to.row, e.to.col);
        moved = true;
      } else if (e.type === 'blockBroken') {
        board.dropBlock(e.row, e.col, 'crumble');
      } else if (e.type === 'spiritBanished') {
        board.float(S.float.shieldUsed, e.row - 1.2, e.col, 'jade');
        banish(e);
        moved = true;
      } else {
        number(e);
      }
    }
    await stage.sleep(moved ? T.walk : 60);
  };

  while (i < events.length && !stage.dead()) {
    const e = events[i];
    const next = events[i + 1];
    if (!walked && e.type !== 'piecePlaced' && !(e.type === 'linesCleared' && e.source === 'place') && e.type !== 'charmFired') {
      await walk();
      continue;
    }
    i++;
    switch (e.type) {
      case 'piecePlaced':
        for (const c of e.cells) board.addBlock(c.row, c.col, 'placed');
        await stage.sleep(T.land);
        break;

      case 'linesCleared': {
        board.flashLines(e.lines);
        const mean = (of: 'row' | 'col') => e.cells.reduce((sum, c) => sum + c[of], 0) / e.cells.length;
        const middle = { row: mean('row'), col: mean('col') };
        if (e.source === 'trap') board.float(S.float.trap, middle.row, middle.col, 'big');
        else if (e.source === 'gauge') board.float(S.float.gauge, middle.row, middle.col, 'big');
        else if (e.lines.length > 1) board.float(S.float.combo(e.lines.length), middle.row, middle.col, 'big');
        await stage.sleep(T.flash);
        for (const c of e.cells) board.dropBlock(c.row, c.col, 'pop');
        while (i < events.length) {
          const b = events[i];
          if (b.type !== 'spiritBanished') break;
          banish(b);
          i++;
        }
        const cleared = new Set(e.lines.map(lineKey));
        let end = i;
        while (events[end] && events[end].type !== 'linesCleared') end++;
        clear = {
          direct: after.charms.flatMap((c, n) => (!c.line || cleared.has(lineKey(c.line)) ? [n] : [])),
          stamped: new Set(),
          firing: events.slice(i, end).filter((x) => x.type === 'charmFired').length,
        };
        await stage.sleep(T.clear);
        break;
      }

      case 'charmFired': {
        // A linked charm: the one that set it off stamps, a spark runs along the link, then this one stamps.
        const { stamped } = clear;
        if (e.linked && !stamped.has(e.index)) {
          const path = chainPath(after.charms, [...stamped, ...clear.direct], e.index) ?? [];
          for (let n = 0; n < path.length - 1; n++) {
            if (!stamped.has(path[n])) {
              stamped.add(path[n]);
              board.stamp(path[n]);
              await stage.sleep(T.charm * 0.6);
            }
            board.travel(path[n], path[n + 1], T.link * stage.tempo);
            await stage.sleep(T.link);
          }
          board.floatAtLine(S.float.linked, e.line, 'jade');
        }
        stamped.add(e.index);
        if (e.line) board.stamp(e.index);
        else stage.fireOwned(e.index);
        // A ward that sweeps with the others: show whom it is about to take before they go.
        const swept: number[] = [];
        for (let n = i; ; n++) {
          const x = events[n];
          if (x?.type !== 'spiritBanished' || x.reason !== 'charm') break;
          swept.push(x.id);
        }
        if (e.charm === 'ward' && swept.length > 0) {
          board.doom(swept);
          if (clear.firing > 1) board.floatAtLine(S.float.sweep(swept.length), null, 'big');
          await stage.sleep(T.doom);
        }
        // The charm's own effects show together with its stamp.
        for (; i < events.length; i++) {
          const x = events[i];
          if (x.type === 'spiritFrozen') board.freeze(x.id, x.turns);
          else if (x.type === 'coinsChanged') {
            number(x);
            board.floatAtLine(S.float.coins(x.to - x.from), e.line);
          } else if (x.type === 'gaugeChanged') {
            // The combination's own beat: coins first, then the gauge jumps.
            await stage.sleep(T.charm * 0.6);
            number(x);
            board.floatAtLine(S.float.gauge3(x.to - x.from), e.line, 'red');
          } else if (x.type === 'shieldChanged' && x.to > x.from) {
            number(x);
            board.float(S.float.shieldUp, after.rules.rows - 1, after.rules.cols / 2 - 0.5, 'jade');
          } else if (x.type === 'peekChanged') continue;
          else if (x.type === 'spiritBanished' && x.reason === 'charm') banish(x);
          else break;
        }
        await stage.sleep(T.charm);
        break;
      }

      case 'blockBroken':
        board.dropBlock(e.row, e.col, 'crumble');
        break;

      case 'spiritSpawned':
        board.addSpirit(e.id, e.kind, e.row, e.col, 'arrive');
        for (const s of after.spirits) if (s.id === e.id) board.setTimer(after, s);
        if (next?.type !== 'spiritSpawned') await stage.sleep(T.spawn);
        break;

      case 'spawnDelayed':
        board.float(S.float.delayed, 0, e.col, 'small');
        break;

      case 'spiritMoved':
        board.moveSpirit(e.id, e.to.row, e.to.col);
        if (next?.type !== 'spiritMoved') await stage.sleep(e.how === 'push' ? T.push : T.walk);
        break;

      case 'gaugeChanged':
      case 'coinsChanged':
      case 'shieldChanged':
        number(e);
        break;

      case 'spiritBanished':
        banish(e);
        break;

      case 'spiritFrozen':
        board.freeze(e.id, e.turns);
        break;

      case 'watchAdvanced':
        shown.watch = e.watch;
        shown.banished = 0;
        stage.hud();
        if (after.status === 'playing') {
          stage.banner(S.watchStart(watchName(e.watch), watchTarget(after, e.watch)));
          await stage.sleep(T.banner);
        } else {
          await stage.sleep(180);
        }
        break;

      case 'charmPicked':
        if (e.line) board.addSlip(after, e.index);
        await stage.sleep(e.line ? 300 : 80);
        break;

      case 'failed':
        if (e.reason === 'stuck') stage.handShake();
        await stage.sleep(T.fail);
        break;

      case 'won':
        await stage.sleep(350);
        break;

      case 'continued':
        board.unescape();
        break;

      case 'handRefilled':
      case 'peekChanged':
      case 'charmsOffered':
      case 'undone':
        break;
    }
  }
  if (!walked && !stage.dead()) await walk();
}

/** Name of a watch by its position in the night. */
export function watchName(watch: number): string {
  return WATCH_NAMES[watch] ?? `${watch + 1}`;
}
