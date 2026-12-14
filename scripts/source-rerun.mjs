/**
 * `pnpm source:rerun <source-id>`: reruns one online source a second time in
 * the same refresh task.
 *
 * 1. Puts the source's pre-import snapshot (the task's import baseline) back
 *    in data/sources/<id>. Without it, source monitoring compares the rerun
 *    with the first run instead of with the committed data and hides rows the
 *    first run already lost; retention also keys on the previous snapshot.
 * 2. Runs the source's `materialize:*` command (with source monitoring).
 * 3. Runs `materialize:effort-reports`, which writes back the C6 section that
 *    the rerun drops from the validation report.
 *
 * The baseline is the newest artifacts/research/<today>…/import-baseline that
 * holds the source (as data/sources/<id> or sources/<id>); pass
 * `--baseline=<dir>` to choose another one. Other arguments go to the
 * materializer, e.g. `--visual-row-count=<count>`.
 *
 * Usage: pnpm source:rerun <source-id> [--baseline=<dir>] [materializer arguments]
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PACKAGE = '@llm-bench/acquisition';
const C6_MARKER = '<!-- C6-EFFORT-INFERENCE:START -->';

const fail = (message) => {
  throw Object.assign(new Error(message), { rerunError: true });
};

/**
 * Online sources: package scripts that run through refresh-with-audit, keyed
 * by script name, with the source IDs each one writes.
 */
export const onlineSourceCommands = (root) => {
  const { scripts } = JSON.parse(
    readFileSync(join(root, 'packages/acquisition/package.json'), 'utf8'),
  );
  return Object.entries(scripts).flatMap(([script, command]) => {
    const match = /refresh-with-audit\.ts\s+(\S+)/u.exec(command);
    return match ? [{ script, sourceIds: match[1].split(',') }] : [];
  });
};

export const commandForSource = (root, sourceId) => {
  const commands = onlineSourceCommands(root);
  const command = commands.find(({ sourceIds }) =>
    sourceIds.includes(sourceId),
  );
  if (!command)
    fail(
      `${sourceId} is not an online source. Online sources: ${commands
        .flatMap(({ sourceIds }) => sourceIds)
        .sort()
        .join(', ')}.`,
    );
  return command;
};

const sourceDirectory = (baseline, sourceId) =>
  [
    join(baseline, 'data', 'sources', sourceId),
    join(baseline, 'sources', sourceId),
  ].find((path) => existsSync(join(path, 'manifest.json')));

const localDate = (now) =>
  [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');

/**
 * The import baseline directory of each source ID. Without `baseline`, uses
 * the newest artifacts/research/<dir>/import-baseline holding all of them, and
 * refuses one that was not saved today.
 */
export const findBaseline = (
  root,
  sourceIds,
  { baseline, now = new Date() } = {},
) => {
  let directory = baseline;
  if (!directory) {
    const research = join(root, 'artifacts', 'research');
    const candidates = existsSync(research)
      ? readdirSync(research)
          .sort()
          .reverse()
          .map((name) => ({
            name,
            path: join(research, name, 'import-baseline'),
          }))
          .filter(({ path }) =>
            sourceIds.every((sourceId) => sourceDirectory(path, sourceId)),
          )
      : [];
    if (candidates.length === 0)
      fail(
        `No artifacts/research/*/import-baseline holds ${sourceIds.join(', ')}. Pass --baseline=<dir> with the task's pre-import copy of data/sources.`,
      );
    const [newest] = candidates;
    const today = localDate(now);
    if (!newest.name.startsWith(today))
      fail(
        `The newest import baseline (${relative(root, newest.path)}) was not saved today (${today}). Pass --baseline=<dir> to use it or another one.`,
      );
    directory = newest.path;
  }
  return Object.fromEntries(
    sourceIds.map((sourceId) => {
      const path =
        sourceDirectory(directory, sourceId) ??
        (sourceIds.length === 1 && existsSync(join(directory, 'manifest.json'))
          ? directory
          : undefined);
      if (!path)
        fail(
          `${directory} has no data/sources/${sourceId} or sources/${sourceId} with a manifest.json.`,
        );
      return [sourceId, path];
    }),
  );
};

/** Replaces data/sources/<id> with the baseline copy, removing newer files. */
export const restoreBaseline = (root, baselines, log = console.log) => {
  for (const [sourceId, path] of Object.entries(baselines)) {
    const target = join(root, 'data', 'sources', sourceId);
    log(`data/sources/${sourceId} ← ${relative(root, path)}`);
    rmSync(target, { recursive: true, force: true });
    cpSync(path, target, { recursive: true });
  }
};

const hasC6 = (root, sourceId) => {
  const path = join(root, 'data', 'sources', sourceId, 'validation-report.md');
  return existsSync(path) && readFileSync(path, 'utf8').includes(C6_MARKER);
};

const pnpm = (root, args) => {
  console.log(`\n$ pnpm ${args.join(' ')}`);
  const result = spawnSync('pnpm', args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
};

export const parseRerunArguments = (args) => {
  const rest = args.filter((arg) => arg !== '--');
  let baseline;
  const passed = [];
  let sourceId;
  for (const arg of rest) {
    if (arg.startsWith('--baseline='))
      baseline = arg.slice('--baseline='.length);
    else if (!sourceId && !arg.startsWith('-')) sourceId = arg;
    else passed.push(arg);
  }
  if (!sourceId || baseline === '')
    fail(
      'Usage: pnpm source:rerun <source-id> [--baseline=<dir>] [materializer arguments]',
    );
  return { sourceId, baseline, passed };
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const { sourceId, baseline, passed } = parseRerunArguments(
      process.argv.slice(2),
    );
    const { script, sourceIds } = commandForSource(root, sourceId);
    if (sourceIds.length > 1)
      console.log(`${script} writes ${sourceIds.join(', ')}; all are reset.`);
    const baselines = findBaseline(root, sourceIds, {
      baseline:
        baseline && resolve(process.env.INIT_CWD ?? process.cwd(), baseline),
    });
    restoreBaseline(root, baselines);
    const code = pnpm(root, ['--filter', PACKAGE, script, ...passed]);
    if (code !== 0)
      fail(
        `${script} failed (exit ${code}). data/sources/${sourceIds.join(', ')} now hold the import baseline; fix the cause and rerun this command.`,
      );
    const dropped = sourceIds.filter((id) => !hasC6(root, id));
    if (dropped.length)
      console.log(`C6 section missing after the rerun: ${dropped.join(', ')}`);
    const reports = pnpm(root, [
      '--filter',
      PACKAGE,
      'materialize:effort-reports',
    ]);
    if (reports !== 0)
      fail(`materialize:effort-reports failed (exit ${reports}).`);
    // The reports cover the sources on the whitelist only.
    const { whitelist } = JSON.parse(
      readFileSync(join(root, 'data/mappings/sources.json'), 'utf8'),
    );
    const missing = sourceIds.filter(
      (id) => whitelist.includes(id) && !hasC6(root, id),
    );
    if (missing.length)
      fail(
        `C6 section still missing from ${missing.join(', ')} validation reports.`,
      );
    console.log(
      `\nReran ${sourceIds.join(', ')} from the import baseline; C6 sections written back.`,
    );
  } catch (error) {
    if (!error?.rerunError) throw error;
    console.error(`source:rerun: ${error.message}`);
    process.exitCode = 1;
  }
}
