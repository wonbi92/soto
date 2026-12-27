import {
  charmsSetOff,
  hasCombo,
  openCharmLines,
  type CharmId,
  type ComboId,
  type GameState,
  type Line,
  type Night,
  type OwnedCharm,
  type Rules,
} from '../core';
import { CHARMS } from '../content';
import { S } from './strings';

/** What the player should be told about charms working together. The engine decides what fires; this only words it. */

export const lineKey = (line: Line): string => `${line.axis}${line.index}`;

export function charmName(id: CharmId): string {
  return CHARMS.find((c) => c.id === id)!.name;
}

/** The combination rules that can matter. In `equipped` mode every charm fires together, so links mean nothing. */
export function activeCombos(night: Night, rules: Rules): ComboId[] {
  return (night.combos ?? []).filter(
    (id) => (id !== 'link' || rules.charmMode === 'line') && (id !== 'wealthGauge' || rules.gauge),
  );
}

/** When a night hands out charms: before the first watch and/or after given watches. */
export function charmTimes(night: Night): { opening: boolean; after: number[]; count: number } {
  const none = night.charms.length === 0;
  const opening = !none && !!night.openingPick;
  const after = none ? [] : night.watches.slice(0, -1).map((_, i) => i);
  return { opening, after, count: after.length + Number(opening) };
}

/** Owned charms that would fire together with a new one on `line` whenever that line clears. */
export function linkedWith(state: GameState, charm: CharmId, line: Line): OwnedCharm[] {
  if (state.rules.charmMode !== 'line') return [];
  const charms = [...state.charms, { id: charm, line }];
  return charmsSetOff({ ...state, charms }, [line]).flatMap(({ index }) => (index < state.charms.length ? [charms[index]] : []));
}

/** Free lines right next to an owned charm, with those neighbours. */
export function linkLines(state: GameState): Map<string, OwnedCharm[]> {
  const found = new Map<string, OwnedCharm[]>();
  if (state.rules.charmMode !== 'line' || !hasCombo(state, 'link')) return found;
  for (const line of openCharmLines(state)) {
    const near = state.charms.filter((c) => c.line?.axis === line.axis && Math.abs(c.line.index - line.index) === 1);
    if (near.length > 0) found.set(lineKey(line), near);
  }
  return found;
}

/** What a set of charms gains by firing together. */
function gains(state: GameState, ids: CharmId[]): string[] {
  const combos = activeCombos(state.night, state.rules);
  if (ids.length < 2) return [];
  return [
    ids.includes('ward') && combos.includes('wardSweep') && S.combo.sweep,
    ids.includes('wealth') && combos.includes('wealthGauge') && S.combo.gauge,
  ].filter((text) => text !== false);
}

/** One short note for a card on offer: what it would gain together with a charm already owned. */
export function cardNote(state: GameState, id: CharmId): string | null {
  // The frozen-spirit pair is the strongest one, so it is named first.
  const owned = [...new Set(state.charms.map((c) => c.id))].sort(
    (a, b) => Number(b === 'love' || b === 'ward') - Number(a === 'love' || a === 'ward'),
  );
  for (const other of owned) {
    const gain = gains(state, [id, other]);
    if (gain.length > 0) return S.combo.card(charmName(other), gain.join(', '));
  }
  return null;
}

/** One line on what attaching a charm to a line will do. */
export function choiceText(state: GameState, id: CharmId, line: Line): string {
  const where = S.line.chosen(line.axis, line.index + 1);
  const others = linkedWith(state, id, line);
  if (others.length === 0) return `${where} · ${CHARMS.find((c) => c.id === id)!.effect}`;
  const names = [...new Set(others.map((c) => charmName(c.id)))].join('·');
  return [`${where} · ${S.combo.linked(names)}`, ...gains(state, [id, ...others.map((c) => c.id)])].join(', ');
}

/** The combination rules worth telling about one owned charm. */
export function combosFor(state: GameState, charm: OwnedCharm): ComboId[] {
  const near = charm.line ? linkedWith({ ...state, charms: state.charms.filter((c) => c !== charm) }, charm.id, charm.line) : state.charms;
  const ids = [charm.id, ...near.map((c) => c.id)];
  return activeCombos(state.night, state.rules).filter(
    (id) =>
      id === 'link' ||
      (id === 'wardSweep' && (ids.includes('ward') || charm.id === 'love')) ||
      (id === 'wealthGauge' && ids.includes('wealth')),
  );
}

/** The way a link travels from a charm in `from` to charm `to`, both ends included. Null if there is none. */
export function chainPath(charms: OwnedCharm[], from: Iterable<number>, to: number): number[] | null {
  const queue = [...from].map((i) => [i]);
  const seen = new Set(queue.map(([i]) => i));
  for (let path = queue.shift(); path; path = queue.shift()) {
    const last = path[path.length - 1];
    if (last === to) return path;
    charms.forEach(({ line }, i) => {
      const at = charms[last].line;
      if (seen.has(i) || !line || !at || line.axis !== at.axis || Math.abs(line.index - at.index) !== 1) return;
      seen.add(i);
      queue.push([...path!, i]);
    });
  }
  return null;
}
