import { DEFAULT_RULES, REROLL_COST, watchTarget, type CharmId, type GameState, type Rules } from '../core';
import { CHARMS } from '../content';
import { button, h, put } from './dom';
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
    return h(
      'button.card',
      { type: 'button', 'data-offer': i, onclick: () => onPick(i) },
      h('span.seal', null, CHARM_MARK[id]),
      h('b', null, def.name),
      h('small', null, when),
      h('span', null, def.effect),
    );
  });
  return sheet(
    'pick',
    null,
    h('p.lead', null, S.pick.passed(watchName(state.watch - 1)), ' · ', S.pick.next(watchName(state.watch), watchTarget(state))),
    h('h2', null, S.pick.choose),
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
    h('p.strong', null, S.fail.left(watchName(state.watch), left)),
    all > left && h('p', null, S.fail.leftAll(all)),
    h('div.gives', null, S.fail.gives[reason], state.rules.gauge && ` ${S.fail.givesGauge}`),
    button('btn.main.continue', S.fail.continue, onContinue),
    h('small', null, S.fail.continueNote),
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

export function helpPanel(close: () => void): HTMLElement {
  return sheet(
    'help',
    close,
    h('h2', null, S.help.title),
    h('ul', null, ...S.help.items.map(([icon, text]) => h('li', null, h(`i.hi.${icon}`), h('span', null, text)))),
    button('btn.main', S.help.ok, close),
  );
}

// ---- Experiment panel ----

const NUMBERS: { key: keyof Rules; min: number; max: number; by: number }[] = [
  { key: 'gaugeMax', min: 1, max: 9, by: 1 },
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
  /** The rules a night would have without any override. */
  base: Rules;
  override: Partial<Rules>;
  /** Rules of the game in progress, if there is one. */
  running: Rules | null;
  onChange: (override: Partial<Rules>) => void;
  onRestart: (() => void) | null;
  close: () => void;
}

export function labPanel(options: LabOptions): HTMLElement {
  const { base, running, onChange, onRestart, close } = options;
  let override = { ...options.override };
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
    return h(`div.rule${changed ? '.changed' : ''}`, { 'data-rule': key }, h('span', null, RULE_LABEL[key]), changed && revert, control);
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
            h('b', null, ruleText(rules, key)),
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
