import '../test-support/isolated-git.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  commandForSource,
  findBaseline,
  parseRerunArguments,
  restoreBaseline,
  restoreMonitoringState,
} from './source-rerun.mjs';

const write = (root, path, text) => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), text);
};

const workspace = () => {
  const root = mkdtempSync(join(tmpdir(), 'source-rerun-'));
  write(
    root,
    'packages/acquisition/package.json',
    JSON.stringify({
      scripts: {
        'materialize:alpha': 'tsx src/refresh-with-audit.ts alpha src/a.ts',
        'materialize:pair': 'tsx src/refresh-with-audit.ts one,two src/p.ts',
        'materialize:offline': 'tsx src/process-source-command.ts off src/o.ts',
      },
    }),
  );
  const research = 'artifacts/research';
  write(
    root,
    `${research}/2026-12-13-benchmark-check/import-baseline/sources/alpha/manifest.json`,
    'old',
  );
  write(
    root,
    `${research}/2026-12-14-benchmark-check/import-baseline/data/sources/alpha/manifest.json`,
    'base',
  );
  write(
    root,
    `${research}/2026-12-14b-benchmark-check/import-baseline/data/sources/one/manifest.json`,
    'one',
  );
  write(root, 'data/sources/alpha/manifest.json', 'first run');
  write(root, 'data/sources/alpha/extra.json', 'first run only');
  return root;
};

test("source rerun finds the online command and today's import baseline", () => {
  const root = workspace();
  try {
    assert.equal(commandForSource(root, 'alpha').script, 'materialize:alpha');
    assert.deepEqual(commandForSource(root, 'two').sourceIds, ['one', 'two']);
    assert.throws(() => commandForSource(root, 'off'), /not an online source/u);

    const now = new Date(2026, 11, 14, 12);
    const baselines = findBaseline(root, ['alpha'], { now });
    assert.match(baselines.alpha, /2026-12-14-benchmark-check/u);
    assert.throws(
      () => findBaseline(root, ['alpha'], { now: new Date(2026, 11, 15, 12) }),
      /not saved today/u,
    );
    assert.throws(
      () => findBaseline(root, ['one', 'two'], { now }),
      /No artifacts/u,
    );
    const older = join(
      root,
      'artifacts/research/2026-12-13-benchmark-check/import-baseline',
    );
    assert.match(
      findBaseline(root, ['alpha'], { baseline: older }).alpha,
      /sources\/alpha$/u,
    );

    restoreBaseline(root, baselines, () => {});
    assert.equal(
      readFileSync(join(root, 'data/sources/alpha/manifest.json'), 'utf8'),
      'base',
    );
    assert.equal(
      existsSync(join(root, 'data/sources/alpha/extra.json')),
      false,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('source rerun passes other arguments to the materializer', () => {
  assert.deepEqual(
    parseRerunArguments([
      'gbench',
      '--',
      '--visual-row-count=100',
      '--baseline=x',
    ]),
    { sourceId: 'gbench', baseline: 'x', passed: ['--visual-row-count=100'] },
  );
  assert.throws(() => parseRerunArguments(['--baseline=x']), /Usage/u);
});

test('source rerun puts back the monitoring state saved with the baseline, else HEAD', () => {
  const root = mkdtempSync(join(tmpdir(), 'source-rerun-git-'));
  const git = (...args) =>
    assert.equal(
      spawnSync('git', args, { cwd: root, encoding: 'utf8' }).status,
      0,
    );
  git('init', '-q');
  write(root, 'data/source-monitoring/state/alpha.json', 'committed');
  write(root, 'data/source-monitoring/state/gamma.json', 'committed');
  git('add', '.');
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.invalid',
    'commit',
    '-qm',
    'base',
  );
  for (const id of ['alpha', 'beta', 'gamma'])
    write(root, `data/source-monitoring/state/${id}.json`, 'first run');
  const baseline = 'artifacts/research/x/import-baseline/data';
  write(root, `${baseline}/source-monitoring/state/gamma.json`, 'saved');
  const source = (id) => join(root, baseline, 'sources', id);
  restoreMonitoringState(
    root,
    { alpha: source('alpha'), beta: source('beta'), gamma: source('gamma') },
    () => {},
  );
  const state = (id) => join(root, `data/source-monitoring/state/${id}.json`);
  assert.equal(readFileSync(state('alpha'), 'utf8'), 'committed');
  assert.equal(existsSync(state('beta')), false);
  assert.equal(readFileSync(state('gamma'), 'utf8'), 'saved');
  rmSync(root, { recursive: true, force: true });
});
