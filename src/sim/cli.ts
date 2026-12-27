/**
 * Plays nights with bots and prints a table. See HELP below.
 */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { NIGHTS, SAMPLE_NIGHTS } from '../content';
import { CHARM_IDS, DEFAULT_RULES } from '../core';
import type { CharmId, GameState, Rules } from '../core';
import { BOT_NAMES, createBot, runBuild, runNight, runSeeds, summarize } from './run';
import type { BotName, RunResult, Summary } from './run';

const HELP = `npx tsx src/sim/cli.ts [options]
  --night <id|number|all>   night to play: night-3, 3, sample-standard, all (default all)
  --bot <name|all>          ${BOT_NAMES.join(', ')} or all (default strong)
  --runs <n>                seeds 1..n (default 200)
  --rule <name>=<value>     override a rule; may be repeated
  --compare                 one row per rule switch instead of one row per bot
  --no-combos               play without the charm combination rules
  --builds                  one row per charm build of three, each forced on the strong bot
  --own                     play only the night's own seed
  --show                    with one night and bot: print every turn of the own-seed game
  --json                    print the summaries as JSON
  --jobs <n>                worker threads (default: all cores)`;

interface Job {
  nightId: string;
  bot: BotName;
  rules: Partial<Rules>;
  seeds: number[];
  build?: CharmId[];
  noCombos?: boolean;
}

const ALL_NIGHTS = [...NIGHTS, ...SAMPLE_NIGHTS];

/** Every set of three charms, repeats allowed. */
const BUILDS = CHARM_IDS.flatMap((a, i) =>
  CHARM_IDS.slice(i).flatMap((b, j) => CHARM_IDS.slice(i + j).map((c): CharmId[] => [a, b, c])),
);

/** One row of the table: what differs from the plain night. */
interface Variant {
  label: string;
  rules?: Partial<Rules>;
  build?: CharmId[];
  noCombos?: boolean;
}

/** The switches the owner has to decide on, each against the defaults. */
const SWITCHES: Variant[] = [
  { label: 'default' },
  { label: 'combos off', noCombos: true },
  { label: 'charmMode=equipped', rules: { charmMode: 'equipped' } },
  { label: 'spiritVsBlock=wait', rules: { spiritVsBlock: 'wait' } },
  { label: 'spiritVsBlock=sidestep', rules: { spiritVsBlock: 'sidestep' } },
  { label: 'trap=false', rules: { trap: false } },
  { label: 'gauge=false', rules: { gauge: false } },
];

function runJob(job: Job): RunResult[] {
  const found = findNight(job.nightId);
  const night = job.noCombos ? { ...found, combos: [] } : found;
  return job.build ? runBuild(night, job.rules, job.build, job.seeds) : runSeeds(night, job.rules, job.bot, job.seeds);
}

function findNight(id: string) {
  const night = ALL_NIGHTS.find((n) => n.id === id || n.id === `night-${id}`);
  if (!night) fail(`unknown night: ${id} (known: ${ALL_NIGHTS.map((n) => n.id).join(', ')})`);
  return night;
}

function fail(message: string): never {
  console.error(`${message}\n\n${HELP}`);
  process.exit(1);
}

/** Splits every job into small batches and spreads them over worker threads. Results keep the seeds' order. */
async function runAll(jobs: Job[], threads: number): Promise<RunResult[][]> {
  const batches = jobs.flatMap((job, index) =>
    Array.from({ length: Math.ceil(job.seeds.length / 10) }, (_, i) => ({
      index,
      job: { ...job, seeds: job.seeds.slice(i * 10, i * 10 + 10) },
    })),
  );
  const results: RunResult[][] = jobs.map(() => []);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(threads, batches.length)) }, () => {
      const worker = new Worker(new URL(import.meta.url), { workerData: 'sim' });
      return new Promise<void>((resolve, reject) => {
        let current = 0;
        const send = () => {
          if (next >= batches.length) {
            void worker.terminate();
            resolve();
            return;
          }
          current = next++;
          worker.postMessage(batches[current].job);
        };
        worker.on('error', reject);
        worker.on('message', (runs: RunResult[]) => {
          results[batches[current].index].push(...runs);
          send();
        });
        send();
      });
    }),
  );
  for (const list of results) list.sort((a, b) => a.seed - b.seed);
  return results;
}

function parseRule(text: string): Partial<Rules> {
  const [name, value] = text.split('=');
  if (!(name in DEFAULT_RULES) || value === undefined) fail(`bad rule: ${text}`);
  const kind = typeof DEFAULT_RULES[name as keyof Rules];
  if (kind === 'boolean' && value !== 'true' && value !== 'false') fail(`${name} must be true or false`);
  if (kind === 'number' && !Number.isFinite(Number(value))) fail(`${name} must be a number`);
  if (name === 'charmMode' && !['line', 'equipped'].includes(value)) fail(`bad ${name}: ${value}`);
  if (name === 'spiritVsBlock' && !['break', 'wait', 'sidestep'].includes(value)) fail(`bad ${name}: ${value}`);
  return { [name]: kind === 'boolean' ? value === 'true' : kind === 'number' ? Number(value) : value };
}

function draw(s: GameState): string {
  const coming = s.spirits.map((sp) => `${sp.kind[0]}(${sp.row},${sp.col}) in ${sp.timer + sp.frozen}`).join(' ');
  const grid = s.blocks.map((row, r) =>
    row.map((b, c) => s.spirits.find((sp) => sp.row === r && sp.col === c)?.kind[0] ?? (b === null ? '.' : '#')).join(''),
  );
  return `${grid.join('\n')}\nhand ${s.hand.map((id) => id ?? '-').join(' ')} | watch ${s.watch + 1} banished ${s.banished} | gauge ${s.gauge} shield ${s.shield} coins ${s.coins} | ${coming}`;
}

function printTable(rows: Record<string, string | number>[]): void {
  const names = Object.keys(rows[0]);
  const widths = names.map((name) => Math.max(name.length, ...rows.map((row) => String(row[name]).length)));
  const line = (cells: string[]) => cells.map((cell, i) => (i < 2 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join('  ');
  console.log(line(names));
  for (const row of rows) console.log(line(names.map((name) => String(row[name]))));
}

function tableRow(s: Summary, own?: RunResult): Record<string, string | number> {
  const one = (value: number) => value.toFixed(1);
  return {
    runs: s.runs,
    'win%': one(s.winRate * 100),
    gate: s.gateLosses,
    stuck: s.stuckLosses,
    placed: one(s.placements),
    'placed(win)': one(s.winPlacements),
    lines: one(s.lines),
    banished: one(s.banished),
    trap: one(s.trapBanished),
    charm: one(s.charmBanished),
    shield: one(s.shieldBanished),
    fires: one(s.fires),
    'fires(win)': one(s.winFires),
    'g.fill': one(s.gaugeFills),
    'g.use': one(s.gaugeUses),
    broken: one(s.blocksBroken),
    ...(own ? { 'own seed': `${own.result} ${own.placements}` } : {}),
  };
}

async function main(args: string[]): Promise<void> {
  let nights = NIGHTS.map((n) => n.id);
  let bots: BotName[] = ['strong'];
  let runs = 200;
  let rules: Partial<Rules> = {};
  let jobs = availableParallelism();
  const flags = new Set<string>();
  for (let i = 0; i < args.length; i++) {
    const name = args[i];
    if (name === '--help') {
      console.log(HELP);
      return;
    }
    if (['--compare', '--builds', '--no-combos', '--own', '--show', '--json'].includes(name)) {
      flags.add(name);
      continue;
    }
    const value = args[++i];
    if (value === undefined) fail(`missing value after ${name}`);
    if (name === '--night') nights = value === 'all' ? nights : value.split(',').map((id) => findNight(id).id);
    else if (name === '--bot') {
      if (value !== 'all' && !BOT_NAMES.includes(value as BotName)) fail(`unknown bot: ${value}`);
      bots = value === 'all' ? [...BOT_NAMES] : [value as BotName];
    } else if (name === '--runs' || name === '--jobs') {
      if (!/^[1-9]\d*$/.test(value)) fail(`${name} must be a positive whole number`);
      if (name === '--runs') runs = Number(value);
      else jobs = Number(value);
    } else if (name === '--rule') rules = { ...rules, ...parseRule(value) };
    else fail(`unknown option: ${name}`);
  }

  if (flags.has('--show')) {
    const found = findNight(nights[0]);
    const night = flags.has('--no-combos') ? { ...found, combos: [] } : found;
    const result = runNight(night, rules, createBot(bots[0], night.seed * 7919 + 1), (before, action, after) => {
      console.log(`${draw(before)}\n→ ${JSON.stringify(action)}${after.status === 'playing' ? '' : ` ${after.status}`}\n`);
    });
    console.log(JSON.stringify({ ...result, actions: result.actions.length }));
    return;
  }

  const variants: Variant[] = flags.has('--builds')
    ? BUILDS.map((build) => ({ label: build.join('+'), build }))
    : flags.has('--compare')
      ? SWITCHES
      : [{ label: '' }];
  if (flags.has('--builds')) bots = ['strong'];
  const plan = nights.flatMap((nightId) =>
    bots.flatMap((bot) =>
      variants.map((v) => ({ ...v, nightId, bot, rules: { ...v.rules, ...rules }, noCombos: v.noCombos || flags.has('--no-combos') })),
    ),
  );
  const seeds = flags.has('--own') ? [] : Array.from({ length: runs }, (_, i) => i + 1);
  const results = await runAll(
    plan.flatMap((job) => [
      { ...job, seeds },
      { ...job, seeds: [findNight(job.nightId).seed] },
    ]),
    jobs,
  );
  const rows = plan.map((p, i) => {
    const own = results[i * 2 + 1][0];
    return { ...p, summary: summarize(flags.has('--own') ? [own] : results[i * 2]), own };
  });
  if (flags.has('--json')) {
    console.log(JSON.stringify(rows.map(({ own, ...r }) => ({ ...r, own: { ...own, actions: undefined } })), null, 2));
    return;
  }
  if (flags.has('--builds')) rows.sort((a, b) => a.nightId.localeCompare(b.nightId) || b.summary.winRate - a.summary.winRate);
  printTable(
    rows.map((r) => ({ night: r.nightId, [flags.has('--builds') ? 'build' : flags.has('--compare') ? 'rules' : 'bot']: r.label || r.bot, ...tableRow(r.summary, r.own) })),
  );
  if (flags.has('--builds')) return;
  for (const r of rows) {
    const kinds = Object.entries(r.summary.firesByKind);
    if (kinds.length > 0) console.log(`${r.nightId} ${r.label || r.bot} charm fires: ${kinds.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`);
  }
}

// Piping into `head` closes the output early; that is not an error.
process.stdout.on('error', (error: NodeJS.ErrnoException) => process.exit(error.code === 'EPIPE' ? 0 : 1));

if (isMainThread) await main(process.argv.slice(2));
else if (workerData === 'sim') parentPort!.on('message', (job: Job) => parentPort!.postMessage(runJob(job)));
