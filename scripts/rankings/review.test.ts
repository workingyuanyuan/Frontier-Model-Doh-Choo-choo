import '../../test-support/isolated-git.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  buildProduct,
  deterministicJson,
  sha256,
  CATALOG_DIMENSION_IDS,
  UNKNOWN_PROFILE,
  type BenchmarkDimensionMapping,
  type CandidateResult,
  type DimensionId,
} from '../../packages/benchmark-data/src/index';
import { review } from './review';
import { snapshot } from './snapshot';
import { markdown } from './markdown';

const mapping: BenchmarkDimensionMapping = {
  schemaVersion: 'benchmark-dimensions-v2',
  dimensions: [...CATALOG_DIMENSION_IDS],
  benchmarks: ['core', 'former', 'extra', 'limited'].map((id) => ({
    id,
    primaryDimension: id === 'extra' ? 'reasoning' : 'coding',
    secondaryDimensions: [],
  })),
};
const before = {
  'a-high': [70, 90],
  'b-high': [60, 60],
  'exit-high': [95, 95],
};
const after = {
  'a-low': [70, 50],
  'b-high': [65, 65],
  'new-high': [90, 90],
  'a-high': [40],
};

// Build small endpoints with the production scorer. The review path has no
// dependency on its totals, and is required to detect an inconsistent one.
function product(
  scores: Record<string, number[]>,
  added = false,
  unit = 'percent',
) {
  const ids = Object.keys(scores);
  const benchmarkIds = ['core', added ? 'extra' : 'former', 'limited'].slice(
    0,
    scores[ids[0]!]!.length,
  );
  const profiles = ids.map((id) => ({
    id,
    modelId: id.split('-')[0]!,
    providerId: 'vendor',
    displayName: id,
    baseModelName: id,
    releaseDate: null,
    attributes: { effort: id.split('-')[1]!, harness: null },
    pricing: [],
  }));
  const at = '2026-01-01T00:00:00.000Z';
  const hash = 'sha256:' + 'a'.repeat(64);
  const candidates = profiles.flatMap(({ id, modelId, attributes }) =>
    scores[id]!.map((score, i): CandidateResult => ({
      schemaVersion: 'candidate-result-v1',
      id: `${id}-${benchmarkIds[i]}`,
      benchmarkId: benchmarkIds[i]!,
      sourceId: 'organizer',
      sourceRole: 'ORGANIZER',
      benchmarkVersion: added && id === 'b-high' ? 'v2' : 'v1',
      profile: { ...UNKNOWN_PROFILE, ...attributes },
      model: { canonicalModelId: modelId, profileId: id, rawName: id },
      metric: { id: 'accuracy', name: 'Accuracy', unit, higherIsBetter: true },
      rawScore: score,
      normalizedScore: score,
      acquisitionStatus: 'FULL',
      inclusion: 'INCLUDED',
      exclusionReason: null,
      sourceUrl: 'https://example.org/test',
      observedAt: at,
      sourcePublishedAt: null,
      evidenceIds: [hash],
      provenance: {
        rawScore: { evidenceId: hash, method: 'DOM', locator: id },
      },
    })),
  );
  return buildProduct({
    generatedAt: at,
    sourceSnapshotIds: [],
    frontier: [],
    profiles,
    candidates,
    benchmarkDimensions: new Map<string, DimensionId>(
      mapping.benchmarks.map((b) => [b.id, b.primaryDimension]),
    ),
    displaySet: {
      schemaVersion: 'display-set-v2',
      defaultPresetId: 'coverage-3',
      presets: [
        {
          id: 'coverage-3',
          targetModelCount: 3,
          family: 'coverage',
          benchmarkIds,
        },
      ],
    },
    benchmarkQuality: {
      reviewedAt: '2026-01-01',
      evidencePath: 'test',
      excludedBenchmarkIds: [],
      limitedBenchmarkIds: ['limited'],
      minOtherBenchmarksPerLimited: 2,
    },
    presetProfileIds: new Map([['coverage-3', ids.slice(0, 3)]]),
  });
}

const old = () => snapshot('before', product(before), mapping);

test('separates revisions, effort, tests, incumbent swaps and shifts caused by membership', () => {
  const result = review(
    old(),
    snapshot('after', product(after, true), mapping),
  );
  const p = result.presets[0]!;
  assert.deepEqual(p.benchmarks, { added: ['extra'], removed: ['former'] });
  assert.deepEqual(
    p.entered.map((r) => r.modelId),
    ['new'],
  );
  assert.deepEqual(
    p.exited.map((r) => r.modelId),
    ['exit'],
  );
  const a = p.continuing.find((r) => r.modelId === 'a')!;
  assert.deepEqual(a.steps, {
    restrict: { score: -10, rank: 0 },
    revise: { score: -30, rank: 1 },
    effort: { score: 30, rank: -1 },
    expand: { score: -10, rank: 1 },
  });
  assert.deepEqual(a.change, { score: -20, rank: 1 });
  assert.deepEqual(a.rank, { exits: -1, relative: 1, entrants: 1 });
  assert.deepEqual(a.basisEffects?.expand, [
    { benchmarkId: 'core', kind: 'reweighted', points: -35 },
    { benchmarkId: 'extra', kind: 'added', points: 25 },
  ]);
  assert.deepEqual(a.passedBy, ['b']);
  const revision = a.revisions![0]!;
  assert.equal(revision.points, -30);
  assert.equal(
    result.before.evidence[revision.before[0]!]!.normalizedScore,
    70,
  );
  assert.equal(result.after.evidence[revision.after[0]!]!.normalizedScore, 40);
  assert.ok(p.continuing[1]!.revisions![0]!.flags.includes('version'));
  assert.match(markdown(result), /無法歸為純數值修訂/u);
  assert.match(markdown(result), /保留項目重新配權/u);
});

test('unavailable old effort is not replaced with the new effort or a zero', () => {
  const { 'a-high': _missing, ...incomplete } = after;
  const p = review(old(), snapshot('after', product(incomplete, true), mapping))
    .presets[0]!;
  assert.deepEqual(p.comparison?.excludedProfiles, ['a-high']);
  assert.equal(p.continuing[0]!.steps, null);
  assert.deepEqual(p.continuing[0]!.unresolved, { score: -20, rank: 1 });
  assert.deepEqual(p.continuing[1]!.unresolved, { score: 0, rank: -1 });
  assert.equal(p.comparison!.fixed!.before.rows.length, 1);
  const noOverlap = product(after, true);
  noOverlap.evidence.find((r) => r.model.profileId === 'a-high')!.benchmarkId =
    'former';
  const report = review(old(), snapshot('after', noOverlap, mapping));
  assert.deepEqual(report.presets[0]!.comparison?.excludedProfiles, ['a-high']);
  assert.match(markdown(report), /未歸因差額 0 分，留榜名次差 -1/u);
});

test('losing a regular test to a metric change also lowers the quality cap', () => {
  const scores = {
    'a-high': [100, 30, 100],
    'b-high': [20, 90, 20],
    'exit-high': [40, 40, 40],
  };
  const next = product(scores);
  for (const e of next.evidence)
    if (e.benchmarkId === 'core') e.metric.higherIsBetter = false;
  const p = review(
    snapshot('start', product(scores), mapping),
    snapshot('next', next, mapping),
  ).presets[0]!;
  assert.deepEqual(p.benchmarks, { added: [], removed: [] });
  assert.deepEqual(
    p.comparison?.excludedTests.map((t) => t.benchmarkId),
    ['core', 'limited'],
  );
  const fixed = p.comparison!.fixed!;
  assert.equal(fixed.before.totalWeight, 0.5);
  assert.equal(fixed.after.tests[0]!.benchmarkId, 'former');
  assert.equal(fixed.after.rows[0]!.overallScore, 90);
  assert.ok(
    p.continuing.every(
      (row) => row.change.score === 0 && row.revisions?.length === 0,
    ),
  );
});

test('distinguishes result ID churn from an unversioned revision', () => {
  const next = product(before);
  const renamed = next.evidence.find((e) => e.id === 'b-high-core')!;
  const rewrite = (id: string) => (id === renamed.id ? 'new-reference' : id);
  next.comparisonEvidenceIds = next.comparisonEvidenceIds!.map(rewrite);
  for (const row of next.presets[0]!.leaderboard)
    row.evidenceResultIds = row.evidenceResultIds.map(rewrite);
  renamed.id = 'new-reference';
  renamed.provenance.locator = '$.b';
  const report = review(old(), snapshot('next', next, mapping));
  assert.match(markdown(report), /0 組有量測異動/u);
  assert.match(markdown(report), /1 格更新結果 ID/u);
  const b = report.presets[0]!.continuing.find((row) => row.modelId === 'b')!;
  assert.deepEqual(b.resultIdChanges![0]!.after, ['new-reference']);
  assert.deepEqual(b.resultIdChanges![0]!.flags, ['result', 'locator']);
  assert.equal(b.resultIdChanges![0]!.attribution, 'provenance-only');
  assert.deepEqual(b.provenanceChanges, []);
  const left = product(before),
    right = product({ ...before, 'b-high': [62, 60] });
  for (const version of [left, right])
    version.evidence.find((r) => r.id === 'b-high-core')!.benchmarkVersion =
      null;
  const revised = review(
    snapshot('old', left, mapping),
    snapshot('new', right, mapping),
  );
  const change = revised.presets[0]!.continuing.find(
    (row) => row.modelId === 'b',
  )!;
  assert.equal(change.revisions![0]!.attribution, 'version-unreported');
  assert.equal(change.revisions![0]!.points, 1);
});

test('keeps evidence-only updates out of measurements', () => {
  const next = product(before);
  const evidence = next.evidence.find((row) => row.id === 'b-high-core')!;
  evidence.provenance = {
    ...evidence.provenance,
    evidenceId: 'sha256:' + 'b'.repeat(64),
    locator: '$.scores.b',
    method: 'EXPORT',
  };
  next.evidence[0]!.provenance.retrievedAt = '2026-01-02T00:00:00.000Z';
  const report = review(old(), snapshot('next', next, mapping));
  const rows = report.presets[0]!.continuing;
  const b = rows.find((row) => row.modelId === 'b')!;
  assert.deepEqual(b.revisions, []);
  assert.deepEqual(b.provenanceChanges, [
    {
      benchmarkId: 'core',
      flags: ['evidenceId', 'locator', 'method'],
      attribution: 'provenance-only',
      before: [evidence.id],
      after: [evidence.id],
      oldScore: 60,
      newScore: 60,
      points: 0,
    },
  ]);
  assert.deepEqual(
    rows.find((row) => row.modelId === 'a')!.provenanceChanges,
    [],
  );
  assert.match(markdown(report), /0 組有量測異動/u);
  assert.match(markdown(report), /1 格僅證據參照更新/u);
});

test('treats only LiveBench score CSV cache rotations as URL provenance', () => {
  const v2 = 'https://livebench.ai/data/20261106/table.csv';
  const v1 = 'https://livebench.ai/v1/table_2026_06_25.csv';
  for (const [sourceId, beforeUrl, afterUrl, expected] of [
    ['livebench', v1 + '?v=1', v1 + '?v=2', 'like-for-like'],
    ['livebench', v2 + '?v=1', v2 + '?v=2', 'like-for-like'],
    [
      'livebench',
      v2 + '?v=1',
      'https://livebench.ai/data/20261216/table.csv?v=2',
      'conditions-changed',
    ],
    ['livebench', v2 + '?v=1', v2 + '?v=2&split=hard', 'conditions-changed'],
    ['organizer', v2 + '?v=1', v2 + '?v=2', 'conditions-changed'],
  ] as const) {
    const left = product(before);
    const right = product({ ...before, 'b-high': [62, 60] });
    for (const [version, sourceUrl] of [
      [left, beforeUrl],
      [right, afterUrl],
    ] as const) {
      const evidence = version.evidence.find(
        (row) => row.id === 'b-high-core',
      )!;
      evidence.sourceId = sourceId;
      evidence.provenance.sourceUrl = sourceUrl;
    }
    const report = review(
      snapshot('before', left, mapping),
      snapshot('after', right, mapping),
    );
    const b = report.presets[0]!.continuing.find((row) => row.modelId === 'b')!;
    assert.equal(b.revisions![0]!.attribution, expected, afterUrl);
    assert.ok(b.revisions![0]!.flags.includes('url'));
  }
});

test('keeps evidence for selection windows out of Overall and respects coverage efforts', () => {
  const next = product(after, true);
  const index = 'artificial-analysis-intelligence-index';
  next.frontier = ['a', 'b', 'new'].map((modelId, i) => ({
    modelId,
    representativeProfileId: `${modelId}-high`,
    reasons: ['eligible'],
    externalCompositeScores: { 'artificial-analysis': 100 - i },
  }));
  next.evidence.push({
    ...next.evidence.find((r) => r.model.profileId === 'new-high')!,
    id: 'index-row',
    sourceId: 'artificial-analysis',
    benchmarkId: index,
    benchmarkVersion: 'v1',
    inclusion: 'EXCLUDED',
    exclusionReason: 'composite',
    rawScore: 98,
    normalizedScore: null,
  });
  const report = review(old(), snapshot('new', next, mapping));
  assert.equal(report.after.windows.frontier[2]!.version, 'v1');
  assert.equal(report.after.evidence['index-row']!.rawScore, 98);
  assert.equal(report.presets[0]!.after!.rows[0]!.overallScore, 90);
  assert.match(markdown(report), /Intelligence 窗口 #3/u);
  next.presets[0]!.family = 'aa-frontier';
  assert.throws(
    () => snapshot('bad', next, mapping).board('coverage-3'),
    /membership/u,
  );
});

test('never compares incompatible metrics or non-overlapping preset families', () => {
  const p = review(
    old(),
    snapshot('after', product(after, true, 'ratio'), mapping),
  ).presets[0]!;
  assert.equal(p.comparison?.fixed, null);
  assert.match(p.comparison!.excludedTests[0]!.reason, /metric/u);
  const renamed = product(after, true);
  renamed.presets[0]!.id = renamed.defaultPresetId = 'decision-3';
  renamed.presets[0]!.family = 'decision';
  const comparison = review(old(), snapshot('after', renamed, mapping));
  assert.equal(
    comparison.defaultTransition?.comparison?.reason,
    'preset family changed',
  );
  assert.match(markdown(comparison), /coverage-3 → decision-3/u);
  assert.equal(comparison.presets[0]!.after, null);
  assert.equal(comparison.presets[1]!.before, null);
  assert.throws(() => review(old(), old(), 'invalid'), /Unknown preset/u);
});

test('validates endpoint totals, identities, evidence IDs and ranks', () => {
  for (const field of [
    'overallScore',
    'evidenceResultIds',
    'rank',
    'profileId',
  ] as const) {
    const damaged = product(before);
    const row = damaged.presets[0]!.leaderboard[0]!;
    if (field === 'profileId') row.profileId = 'missing';
    else if (field === 'evidenceResultIds') row.evidenceResultIds.pop();
    else row[field] = 99;
    assert.throws(
      () => review(old(), snapshot('bad', damaged, mapping)),
      /recalculated|disagree|mismatch|membership/u,
    );
  }
  const wrongEffort = product(before);
  wrongEffort.evidence[0]!.productProfile = { effort: 'low', harness: null };
  assert.throws(
    () => snapshot('bad', wrongEffort, mapping),
    /effort mismatch/u,
  );
  const missing = product(before);
  missing.comparisonEvidenceIds!.push('nonexistent');
  assert.throws(() => snapshot('bad', missing, mapping), /selected result ID/u);
  const duplicate = product(before);
  duplicate.comparisonEvidenceIds!.push('copy');
  duplicate.evidence.push({ ...duplicate.evidence[0]!, id: 'copy' });
  assert.throws(
    () => snapshot('bad', duplicate, mapping),
    /Duplicate selected metric/u,
  );
});

test('reads only committed blobs, checks their hashes, and ignores working files', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'ranking-review-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd });
  const file = (path: string, value: unknown) =>
    writeFileSync(join(cwd, 'data', path + '.json'), deterministicJson(value));
  const commit = () => {
    git(
      'add',
      'data/product/current.json',
      'data/mappings/benchmarks-v2.json',
      'data/mappings/benchmark-quality-v2.json',
    );
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.org',
      '-c',
      'commit.gpgSign=false',
      'commit',
      '-m',
      'test',
    );
  };
  git('init', '-q');
  assert.equal(
    realpathSync(git('rev-parse', '--absolute-git-dir').toString().trim()),
    realpathSync(join(cwd, '.git')),
  );
  for (const dir of ['product', 'mappings'])
    mkdirSync(join(cwd, 'data', dir), { recursive: true });
  const initial = product(before);
  file('mappings/benchmarks-v2', mapping);
  file('mappings/benchmark-quality-v2', initial.benchmarkQuality);
  file('product/current', initial);
  commit();
  const next = product(after, true);
  file('product/current', next);
  commit();
  const cli = (...args: string[]) =>
    execFileSync(
      process.execPath,
      [
        '--import',
        require.resolve('tsx'),
        resolve('scripts/rankings/cli.ts'),
        ...args,
      ],
      { cwd, encoding: 'utf8', stdio: 'pipe' },
    );
  file('product/current', { ...next, versionId: initial.versionId });
  file('mappings/benchmarks-v2', {});
  const report = JSON.parse(cli('HEAD^', 'HEAD', '--json'));
  assert.equal(report.after.versionId, next.versionId);
  assert.equal(report.before.versionId, initial.versionId);
  assert.match(cli('HEAD', 'HEAD'), /0 組有量測異動/u);
  commit();
  assert.throws(() => cli('HEAD^', 'HEAD'), /invalid product versionId/u);
  assert.throws(() => cli('--help-me', 'HEAD'), /Unknown option/u);

  // v4 is readable only while the original cohort, policy and winner IDs
  // survive. The v4 bytes must be checked before adapting its AA family.
  const { versionId: _v5, ...content } = initial;
  const { family: _family, ...cohort } = initial.presets[0]!;
  const legacy = {
    ...content,
    defaultPresetId: 'aa-top-3',
    schemaVersion: 'product-version-v4',
    presets: [{ ...cohort, id: 'aa-top-3', requireAllSources: false }],
  };
  const save = (value: object) => {
    file('product/current', {
      ...value,
      versionId: sha256(deterministicJson(value)),
    });
    commit();
  };
  file('mappings/benchmarks-v2', mapping);
  save(legacy);
  const v4 = JSON.parse(cli('HEAD', 'HEAD', '--preset', 'aa-top-3', '--json'));
  assert.equal(v4.before.schemaVersion, legacy.schemaVersion);
  assert.equal(v4.presets[0].before.family, 'aa-frontier');
  const { comparisonEvidenceIds: _ids, ...insufficient } = legacy;
  save(insufficient);
  assert.throws(
    () => cli('HEAD^', 'HEAD'),
    /cannot verify product-version-v4/u,
  );
  file('mappings/benchmark-quality-v2', {
    ...initial.benchmarkQuality,
    reviewedAt: '2026-02-01',
  });
  save(legacy);
  assert.throws(() => cli('HEAD', 'HEAD'), /policies disagree/u);
});
