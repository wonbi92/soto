/**
 * Public API of the rules engine. Import from here only.
 *
 * const state = createGame(night, rulesOverride, CONTENT);
 * const { state: next, events, error } = step(state, { type: 'place', slot: 0, row: 3, col: 2 });
 */
export * from './types';
export { createGame, replay, step } from './engine';
export { CHARM_IDS, COMBO_IDS, DEFAULT_RULES, MIN_BOARD_SIDE, REROLL_COST, START_BLOCK, resolveRules, validateNight } from './rules';
export {
  HAND_SIZE,
  canPlace,
  charmsSetOff,
  isEmpty,
  isGaugeReady,
  hasCombo,
  legalActionTypes,
  lineCells,
  openCharmLines,
  peekNextHand,
  pieceCells,
  previewClear,
  spiritAt,
  spiritPeriod,
  upcomingSpawns,
  validPlacements,
  watchTarget,
} from './queries';
export type { UpcomingSpawn } from './queries';
