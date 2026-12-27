import type { CharmId, ComboId, Content, Night, Rules } from './types';

/** Coins needed to redraw the charm offers. */
export const REROLL_COST = 3;
/** Smallest allowed board side, so that every piece fits an empty board. */
export const MIN_BOARD_SIDE = 5;
/** Marks blocks that were on the board from the start in `state.blocks`. */
export const START_BLOCK = 'start';
/** Every charm id the engine knows. */
export const CHARM_IDS: readonly CharmId[] = ['love', 'wealth', 'study', 'health', 'ward'];

/** Every combination rule the engine knows. */
export const COMBO_IDS: readonly ComboId[] = ['link', 'wardSweep', 'wealthGauge'];

/** Rules used when neither the night nor the caller overrides them. */
export const DEFAULT_RULES: Readonly<Rules> = {
  rows: 10,
  cols: 8,
  charmMode: 'line',
  spiritVsBlock: 'break',
  trap: true,
  gauge: true,
  gaugeMax: 3,
  speedBonus: 0,
  targetScale: 1,
  freeUndos: 1,
  shieldMax: 1,
};

function defined<T extends object>(value: T | undefined): Partial<T> {
  return Object.fromEntries(Object.entries(value ?? {}).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** Final rules for a game: defaults, then the night's rules, then the override. Numbers are clamped to usable values. */
export function resolveRules(night: Night, override?: Partial<Rules>): Rules {
  const rules: Rules = { ...DEFAULT_RULES, ...defined(night.rules), ...defined(override) };
  const atLeast = (value: number, min: number) => Math.max(min, Math.round(value));
  return {
    ...rules,
    rows: atLeast(rules.rows, MIN_BOARD_SIDE),
    cols: atLeast(rules.cols, MIN_BOARD_SIDE),
    gaugeMax: atLeast(rules.gaugeMax, 1),
    speedBonus: Math.round(rules.speedBonus),
    freeUndos: atLeast(rules.freeUndos, 0),
    shieldMax: atLeast(rules.shieldMax, 0),
  };
}

/** Lists the mistakes in a night's data. An empty list means `createGame` accepts it. */
export function validateNight(night: Night, content: Content): string[] {
  const errors: string[] = [];
  const { rows, cols } = resolveRules(night);
  const inRange = (value: number, size: number) => Number.isInteger(value) && value >= 0 && value < size;

  if (!Number.isSafeInteger(night.seed)) errors.push('seed must be an integer');
  if (night.pieces.length === 0) errors.push('pieces is empty');
  for (const id of night.pieces) {
    if (!content.pieces.some((p) => p.id === id)) errors.push(`unknown piece: ${id}`);
  }
  for (const id of night.charms) {
    if (!(CHARM_IDS as readonly string[]).includes(id)) errors.push(`unknown charm: ${id}`);
  }
  for (const id of night.combos ?? []) {
    if (!COMBO_IDS.includes(id)) errors.push(`unknown combo: ${id}`);
  }
  if (night.openingPick && night.charms.length === 0) errors.push('an opening pick needs charms');
  for (const [row, col] of night.blocks) {
    if (!inRange(row, rows) || !inRange(col, cols)) errors.push(`block outside the board: ${row},${col}`);
  }
  const taken = new Set(night.blocks.map(([row, col]) => `${row},${col}`));
  for (const { row, col, kind } of night.spirits ?? []) {
    const cell = `${row},${col}`;
    if (!inRange(row, rows) || !inRange(col, cols)) errors.push(`spirit outside the board: ${cell}`);
    if (taken.has(cell)) errors.push(`spirit on a taken cell: ${cell}`);
    taken.add(cell);
    if (!content.spirits.some((s) => s.id === kind)) errors.push(`unknown spirit: ${kind}`);
  }
  if (night.watches.length < 1 || night.watches.length > 3) errors.push('a night needs 1 to 3 watches');
  night.watches.forEach((watch, i) => {
    if (!Number.isInteger(watch.target) || watch.target < 1) errors.push(`watch ${i}: target must be at least 1`);
    if (!Number.isInteger(watch.period) || watch.period < 1) errors.push(`watch ${i}: period must be at least 1`);
    if (watch.spawns.length === 0) errors.push(`watch ${i}: spawns is empty`);
    for (const spawn of watch.spawns) {
      if (!inRange(spawn.at, watch.period)) errors.push(`watch ${i}: spawn turn outside the period: ${spawn.at}`);
      if (!inRange(spawn.col, cols)) errors.push(`watch ${i}: spawn column outside the board: ${spawn.col}`);
      if (!content.spirits.some((s) => s.id === spawn.kind)) errors.push(`watch ${i}: unknown spirit: ${spawn.kind}`);
    }
  });
  return errors;
}
