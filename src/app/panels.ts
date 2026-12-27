import { DEFAULT_RULES, REROLL_COST, resolveRules, watchTarget, type CharmId, type ComboId, type GameState, type Night, type OwnedCharm, type Rules } from '../core';
import { CHARMS, COMBO_TEXT, NIGHTS } from '../content';
import { activeCombos, cardNote, charmTimes, combosFor, linkedWith } from './combos';
import { button, h, put } from './dom';
import { pieceEl } from './pieces';
import { watchName } from './playback';
import { CHARM_MARK, RULE_LABEL, RULE_OPTION, S } from './strings';

/** A dimmed layer with a box in it. Tapping the dimmed part calls `onDim`, if given. */
function sheet(cls: string, onDim: (() => void) | null, ...children: Parameters<typeof put>[1][]): HTMLElement {
  const box = h('section.box', null, ...children);
  const el = h(`div.dim.${cls}`, { onclick: (e: Event) => e.target === el && onDim?.() }, box);
  return el;
}

export function charmDef(id: CharmId) {
  return CHARMS.find((c) => c.id === id)!;
}

export function pickPanel(
  state: GameState,
  onPick: (offer: number) => void,
  onReroll: () => void,
  onMenu: () => void,
): HTMLElement {
  const when = state.rules.charmMode === 'line' ? S.pick.whenLine : S.pick.whenAny;
  const cards = state.offers.map((id, i) => {
    const def = charmDef(id);
    const note = cardNote(state, id);
    return h(
      'button.card',
      { type: 'button', 'data-offer': i, onclick: () => onPick(i) },
      h('span.seal', null, CHARM_MARK[id]),
      h('b', null, def.name),
      h('small', null, when),
      h('span', null, def.effect),
      note && h('em', null, note),
    );
  });
  const { count } = charmTimes(state.night);
  const opening = state.watch === 0;
  return sheet(
    'pick',
    null,
    h('p.lead', null, opening ? S.pick.opening : S.pick.passed(watchName(state.watch - 1)), ' · ', S.pick.next(watchName(state.watch), watchTarget(state))),
    h('h2', null, S.pick.choose, h('small', null, S.pick.nth(state.charms.length + 1, count))),
    h('div.cards', null, ...cards),
    h(
      'div.row',
      null,
      button('icon', '☰', onMenu, { 'aria-label': S.hud.menu }),
      h('span.coins', null, h('i.coin'), S.pick.coins(state.coins)),
      button('btn.reroll', S.pick.reroll(REROLL_COST), onReroll, { disabled: state.coins < REROLL_COST }),
    ),
  );
}

export function failPanel(state: GameState, onContinue: () => void, onRetry: () => void, onList: () => void): HTMLElement {
  const reason = state.failReason!;
  const left = Math.max(0, watchTarget(state) - state.banished);
  let all = left;
  for (let i = state.watch + 1; i < state.night.watches.length; i++) all += watchTarget(state, i);
  return sheet(
    'fail',
    null,
    h('h2', null, S.fail.title[reason]),
    h('p', null, S.fail.body[reason]),
    reason === 'stuck' &&
      h('div.rest', null, ...state.hand.map((id) => id && pieceEl(state.defs.pieces[id], 11))),
    h('p.strong', null, S.fail.left(watchName(state.watch), left), all > left && h('small', null, S.fail.leftAll(all))),
    h(
      'button.btn.main.continue',
      { type: 'button', onclick: onContinue },
      S.fail.continue,
      h('small', null, `${S.fail.gives[reason]}${state.rules.gauge ? ` ${S.fail.givesGauge}` : ''}`),
      h('small', null, S.fail.continueNote),
    ),
    h('div.row', null, button('btn', S.win.list, onList), button('btn.retry', S.fail.retry, onRetry)),
  );
}

export function winPanel(state: GameState, onNext: (() => void) | null, onAgain: () => void, onList: () => void): HTMLElement {
  const stat = (label: string, value: string) => h('div.stat', null, h('span', null, label), h('b', null, value));
  const charms = state.charms.map(({ id, line }) =>
    h('li', null, h('span.seal', null, CHARM_MARK[id]), charmDef(id).name, line && h('small', null, S.line.chosen(line.axis, line.index + 1))),
  );
  return sheet(
    'win',
    null,
    h('h2', null, S.win.title),
    h('p', null, S.win.body(state.night.name)),
    stat(S.win.banished, S.win.count(state.banishedTotal)),
    stat(S.win.turns, S.win.pieces(state.turn)),
    state.continues > 0 && stat(S.win.continues, S.win.times(state.continues)),
    state.night.charms.length > 0 &&
      h('div.used', null, h('span', null, S.win.charms), charms.length ? h('ul', null, ...charms) : h('b', null, S.win.none)),
    onNext && button('btn.main.nextnight', S.win.next, onNext),
    h('div.row', null, button('btn', S.win.list, onList), button('btn', S.win.again, onAgain)),
  );
}

export function menuPanel(
  close: () => void,
  go: { restart: () => void; list: () => void; help: () => void; lab: () => void },
): HTMLElement {
  const item = (label: string, action: () => void) =>
    button('btn', label, () => {
      close();
      action();
    });
  return sheet(
    'menusheet',
    close,
    h('h2', null, S.menu.title),
    button('btn.main', S.menu.resume, close),
    item(S.menu.restart, go.restart),
    item(S.menu.list, go.list),
    item(S.menu.help, go.help),
    item(S.menu.lab, go.lab),
  );
}

/** The combination rules as a list, for the prep and help screens. */
export function comboList(combos: ComboId[]): HTMLElement {
  return h('ul.combos', null, ...combos.map((id) => h(`li.${id}`, null, h('i.knotmark'), h('span', null, COMBO_TEXT[id]))));
}

/** Everything about one owned charm: its effect, its links and the combinations it takes part in. */
export function charmPanel(state: GameState, charm: OwnedCharm, close: () => void): HTMLElement {
  const def = charmDef(charm.id);
  const others = state.charms.filter((c) => c !== charm);
  const linked = charm.line ? linkedWith({ ...state, charms: others }, charm.id, charm.line) : [];
  const combos = combosFor(state, charm);
  return sheet(
    'charminfo',
    close,
    h('h2', null, h('span.seal', null, CHARM_MARK[charm.id]), def.name, charm.line && h('small', null, S.line.chosen(charm.line.axis, charm.line.index + 1))),
    h('p', null, `${charm.line ? S.pick.whenLine : S.pick.whenAny}: ${def.effect}`),
    linked.length > 0 && h('p.linkednow', null, S.combo.nowLinked([...new Set(linked.map((c) => charmDef(c.id).name))].join('·'))),
    combos.length > 0 && comboList(combos),
    button('btn', S.close, close),
  );
}

export function helpPanel(close: () => void, game: { night: Night; rules: Rules } | null): HTMLElement {
  const combos = game ? activeCombos(game.night, game.rules) : [];
  return sheet(
    'help',
    close,
    h('h2', null, S.help.title),
    h(
      'div.scroll',
      null,
      combos.length > 0 && h('h3', null, S.combo.inPlay),
      combos.length > 0 && comboList(combos),
      h('ul.how', null, ...S.help.items.map(([icon, text]) => h('li', null, h(`i.hi.${icon}`), h('span', null, text)))),
    ),
    button('btn.main', S.help.ok, close),
  );
}

// ---- Experiment panel ----

const NUMBERS: { key: keyof Rules; min: number; max: number; by: number }[] = [
  { key: 'gaugeMax', min: 1, max: 15, by: 1 },
  { key: 'rows', min: 6, max: 14, by: 1 },
  { key: 'cols', min: 5, max: 12, by: 1 },
  { key: 'speedBonus', min: -1, max: 5, by: 1 },
  { key: 'targetScale', min: 0.25, max: 3, by: 0.25 },
  { key: 'freeUndos', min: 0, max: 9, by: 1 },
  { key: 'shieldMax', min: 0, max: 5, by: 1 },
];

function ruleText(rules: Rules, key: keyof Rules): string {
  const value = rules[key];
  if (key === 'charmMode') return RULE_OPTION.charmMode[rules.charmMode];
  if (key === 'spiritVsBlock') return RULE_OPTION.spiritVsBlock[rules.spiritVsBlock];
  if (typeof value === 'boolean') return value ? S.lab.on : S.lab.off;
  return key === 'speedBonus' && Number(value) > 0 ? `+${value}` : String(value);
}

export interface LabOptions {
  /** The night the panel is opened from, or null on the list. */
  night: Night | null;
  override: Partial<Rules>;
  /** Rules of the game in progress, if there is one. */
  running: Rules | null;
  onChange: (override: Partial<Rules>) => void;
  onRestart: (() => void) | null;
  close: () => void;
}

export function labPanel(options: LabOptions): HTMLElement {
  const { night, running, onChange, onRestart, close } = options;
  let override = { ...options.override };
  const base = night ? resolveRules(night) : { ...DEFAULT_RULES };
  /** Nights that set a rule themselves. */
  const setBy = (key: keyof Rules) => (night ? [night] : NIGHTS).filter((n) => n.rules && key in n.rules);
  /** On the list there is no one value for a rule that nights set differently. */
  const varies = (key: keyof Rules) => !night && !(key in override) && setBy(key).length > 0;
  if (!night) for (const n of NIGHTS) Object.assign(base, n.rules);
  const list = h('div.rules');

  const set = (change: Partial<Rules>) => {
    override = { ...override, ...change };
    apply();
  };
  const apply = () => {
    onChange(override);
    draw();
  };
  const row = (key: keyof Rules, control: HTMLElement) => {
    const changed = key in override;
    const revert = button('revert', S.lab.revert, () => {
      const { [key]: _, ...rest } = override;
      override = rest;
      apply();
    });
    const nights = setBy(key);
    const note = night
      ? nights.length > 0 && S.lab.thisNight(ruleText(base, key))
      : nights.length > 0 && S.lab.nightSets(nights.map((n) => `${n.name} ${ruleText(resolveRules(n), key)}`).join(' · '));
    return h(
      `div.rule${changed ? '.changed' : ''}`,
      { 'data-rule': key },
      h('span', null, RULE_LABEL[key], note && h('small', null, note)),
      changed && revert,
      control,
    );
  };
  const pick = <K extends 'charmMode' | 'spiritVsBlock'>(key: K, value: Rules[K]) => {
    const select = h('select', {
      'aria-label': RULE_LABEL[key],
      onchange: (e: Event) => set({ [key]: (e.target as HTMLSelectElement).value } as Partial<Rules>),
    }) as HTMLSelectElement;
    for (const [id, label] of Object.entries(RULE_OPTION[key])) select.append(h('option', { value: id }, label));
    select.value = value;
    return row(key, select);
  };
  const toggle = (key: 'trap' | 'gauge', value: boolean) => {
    const el = button(`toggle${value ? '.on' : ''}`, value ? S.lab.on : S.lab.off, () => set({ [key]: !value }), {
      role: 'switch',
      'aria-checked': String(value),
      'aria-label': RULE_LABEL[key],
    });
    return row(key, el);
  };

  const draw = () => {
    const rules: Rules = { ...base, ...override };
    list.replaceChildren(
      pick('charmMode', rules.charmMode),
      pick('spiritVsBlock', rules.spiritVsBlock),
      toggle('trap', rules.trap),
      toggle('gauge', rules.gauge),
      ...NUMBERS.map(({ key, min, max, by }) => {
        const value = Number(rules[key]);
        const to = (next: number) => () => set({ [key]: Math.min(max, Math.max(min, next)) });
        return row(
          key,
          h(
            'div.stepper',
            null,
            button('icon', '−', to(value - by), { disabled: value <= min, 'aria-label': `${RULE_LABEL[key]} ${S.lab.less}` }),
            h('b', null, varies(key) ? S.lab.varies : ruleText(rules, key)),
            button('icon', '+', to(value + by), { disabled: value >= max, 'aria-label': `${RULE_LABEL[key]} ${S.lab.more}` }),
          ),
        );
      }),
    );
    reset.disabled = Object.keys(override).length === 0;
  };
  const reset = button('btn', S.lab.reset, () => {
    override = {};
    apply();
  });
  draw();

  const now =
    running &&
    h(
      'details.running',
      { open: true },
      h('summary', null, S.lab.running),
      h('dl', null, ...(Object.keys(DEFAULT_RULES) as (keyof Rules)[]).flatMap((key) => [
        h('dt', null, RULE_LABEL[key]),
        h('dd', null, ruleText(running, key)),
      ])),
    );
  return sheet(
    'lab',
    close,
    h('h2', null, S.lab.title),
    h('p', null, S.lab.intro),
    h('div.scroll', null, list, now),
    h('div.row', null, reset, onRestart && button('btn.main', S.lab.restart, onRestart), button('btn', S.close, close)),
  );
}
