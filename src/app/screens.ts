import { createGame, spiritPeriod, watchTarget, type Night, type Rules } from '../core';
import { CONTENT, NIGHTS } from '../content';
import { spiritEl } from './board';
import { button, h } from './dom';
import { activeCombos, charmTimes } from './combos';
import { charmDef, comboList } from './panels';
import { watchName } from './playback';
import type { Prefs } from './store';
import { CHARM_MARK, S } from './strings';

/** The list of nights. */
export function listScreen(options: {
  prefs: Prefs;
  resume: { name: string; go: () => void } | null;
  onNight: (night: Night) => void;
  onHelp: () => void;
  onLab: () => void;
}): HTMLElement {
  const { prefs, resume, onNight, onHelp, onLab } = options;
  const changed = Object.keys(prefs.rules).length;
  return h(
    'main.screen.list',
    null,
    h('div.title', null, h('h1', null, S.title), h('p', null, S.subtitle)),
    resume && button('btn.main.resume', S.list.resume(resume.name), resume.go),
    h('h2', null, S.list.heading),
    h(
      'div.nights',
      null,
      ...NIGHTS.map((night) =>
        h(
          'button.night',
          { type: 'button', 'data-night': night.id, onclick: () => onNight(night) },
          h('b', null, night.name),
          h('span', null, S.list.summary(night.watches.length, night.watches.reduce((sum, w) => sum + w.target, 0), charmTimes(night).count)),
          prefs.cleared.includes(night.id) && h('em', null, S.list.cleared),
        ),
      ),
    ),
    h('div.row', null, button('btn', S.list.help, onHelp), button('btn', changed ? S.list.labOn(changed) : S.list.lab, onLab)),
  );
}

/** Everything about a night, before it starts. */
export function prepScreen(options: {
  night: Night;
  rules: Partial<Rules>;
  /** Name of the game in progress that starting would replace. */
  replaces: string | null;
  onStart: () => void;
  onBack: () => void;
  onLab: () => void;
}): HTMLElement {
  const { night, rules, replaces, onStart, onBack, onLab } = options;
  const state = createGame(night, rules, CONTENT);
  const kindsOf = (i: number) =>
    [...new Set([...(i === 0 ? (night.spirits ?? []) : []), ...night.watches[i].spawns].map((s) => s.kind))];
  const kinds = [...new Set(night.watches.flatMap((_, i) => kindsOf(i)))];
  const changed = Object.keys(rules).length;
  const times = charmTimes(night);
  const moments = [times.opening && S.prep.atStart, ...times.after.map((i) => S.prep.after(watchName(i)))].filter(Boolean).join(', ');
  const combos = times.count > 0 ? activeCombos(night, state.rules) : [];
  const standing = kinds.flatMap((kind) => {
    const count = state.spirits.filter((s) => s.kind === kind).length;
    return count > 0 ? [S.prep.standingKind(state.defs.spirits[kind].name, count)] : [];
  });
  const charms = [...new Set(night.charms)].map((id) => charmDef(id as Parameters<typeof charmDef>[0]));
  const when = state.rules.charmMode === 'line' ? S.pick.whenLine : S.pick.whenAny;
  return h(
    'main.screen.prep',
    null,
    h('div.head', null, button('icon', '←', onBack, { 'aria-label': S.back }), h('h1', null, night.name)),
    h(
      'div.scroll',
      null,
      h('h2', null, S.prep.watches),
      h(
        'div.watches',
        null,
        ...night.watches.map((_, i) =>
          h(
            'div.watch',
            null,
            h('b', null, watchName(i)),
            h('strong', null, S.prep.target(watchTarget(state, i))),
            h('span.kinds', null, ...kindsOf(i).map(spiritEl)),
          ),
        ),
      ),
      h('h2', null, S.prep.spirits),
      ...kinds.map((kind) =>
        h('div.info', null, spiritEl(kind), h('b', null, state.defs.spirits[kind].name), h('span', null, S.prep.speed(spiritPeriod(state, kind)))),
      ),
      standing.length > 0 && h('p.when', null, S.prep.standing(standing.join(', '))),
      times.count > 0 && h('p.gives', null, S.prep.charmCount(times.count, moments)),
      combos.length > 0 && h('h2', null, S.combo.heading),
      combos.length > 0 && times.count < 2 && h('p.when', null, S.combo.single),
      combos.length > 0 && comboList(combos),
      h('h2', null, S.prep.charms),
      times.count === 0
        ? h('p', null, charms.length === 0 ? S.prep.noCharms : S.prep.oneWatch)
        : h('p.when', null, when),
      ...(times.count === 0 ? [] : charms).map((def) =>
        h('div.info', null, h('span.seal', null, CHARM_MARK[def.id]), h('b', null, def.name), h('span', null, def.effect)),
      ),
      h('p.small', null, S.prep.board(state.rules.rows, state.rules.cols)),
      changed > 0 && h('p.small.warn', null, S.prep.lab(changed)),
      replaces && h('p.small.warn', null, S.prep.replaces(replaces)),
    ),
    h('div.row', null, button('btn', S.list.lab, onLab), button('btn.main.start', S.prep.start, onStart)),
  );
}
