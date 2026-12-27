import { execFileSync } from 'node:child_process';
import { selectionWindows } from './selection';
import {
  BenchmarkDimensionMappingSchema,
  BenchmarkQualityPolicySchema,
  ProductVersionSchema,
  deterministicJson,
  getComparisonOnlyBenchmarkIds,
  sha256,
  type ProductVersion,
  type BenchmarkDimensionMapping,
} from '../../packages/benchmark-data/src/index';
import {
  applyQuality,
  commonTests,
  evidenceGrid,
  sameIds,
  scoreTrace,
  verifyTrace,
  type Member,
} from '../../apps/bench/lib/score-trace';

// Use only objects already available locally. Never check out, import or run a
// revision's code, or pass user-supplied revision text to a shell or pathspec.
function git(args: string[]) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 128 * 1024 * 1024,
    env: {
      ...process.env,
      GIT_NO_LAZY_FETCH: '1',
      GIT_ALLOW_PROTOCOL: '',
      GIT_NO_REPLACE_OBJECTS: '1',
      GIT_TERMINAL_PROMPT: '0',
    },
  });
}

export function readSnapshot(ref: string) {
  const commit = git([
    'rev-parse',
    '--verify',
    '--end-of-options',
    `${ref}^{commit}`,
  ]).trim();
  const read = (path: string) =>
    git(['cat-file', 'blob', `${commit}:data/${path}.json`]);
  const raw = read('product/current');
  const parsed = JSON.parse(raw);
  const { versionId, ...content } = parsed;
  if (sha256(deterministicJson(content)) !== versionId)
    throw new Error(`${commit}: invalid product versionId`);
  if (deterministicJson(parsed) !== raw)
    throw new Error(`${commit}: non-canonical product bytes`);
  const { schemaVersion } = content;
  // Late v4 AA presets use requireAllSources instead of family. Only adapt
  // that known shape, *after* verifying the original, unmodified content.
  if (
    schemaVersion === 'product-version-v4' &&
    content.comparisonEvidenceIds &&
    content.benchmarkQuality
  ) {
    for (const preset of content.presets) {
      if (
        !/^aa-(?:top-\d+|frontier)$/u.test(preset.id) ||
        typeof preset.requireAllSources !== 'boolean'
      )
        throw new Error(`${commit}: unsupported v4 preset ${preset.id}`);
      preset.family = 'aa-frontier';
      delete preset.requireAllSources;
    }
    content.schemaVersion = 'product-version-v5';
  }
  if (
    content.schemaVersion !== 'product-version-v5' ||
    !content.comparisonEvidenceIds ||
    !content.benchmarkQuality
  )
    throw new Error(
      `${commit}: cannot verify ${schemaVersion} without comparable profile cohorts, result IDs and quality policy`,
    );
  const product = ProductVersionSchema.parse({ versionId, ...content });
  const mapping = BenchmarkDimensionMappingSchema.parse(
    JSON.parse(read('mappings/benchmarks-v2')),
  );
  const quality = BenchmarkQualityPolicySchema.parse(
    JSON.parse(read('mappings/benchmark-quality-v2')),
  );
  if (
    deterministicJson(product.benchmarkQuality) !== deterministicJson(quality)
  )
    throw new Error(
      `${commit}: product and revision quality policies disagree`,
    );
  return snapshot(commit, product, mapping, schemaVersion);
}

export function snapshot(
  commit: string,
  product: ProductVersion,
  mapping: BenchmarkDimensionMapping,
  schemaVersion: string = product.schemaVersion,
) {
  const dimensions = Object.fromEntries(
    mapping.benchmarks.map((b) => [b.id, b.primaryDimension]),
  );
  const comparisonOnly = getComparisonOnlyBenchmarkIds(mapping);
  const profiles = new Map(product.profiles.map((p) => [p.id, p]));
  const evidence = new Map(product.evidence.map((e) => [e.id, e]));
  const grid = evidenceGrid(product);
  const quality = product.benchmarkQuality;
  const order = mapping.dimensions;
  const windows = selectionWindows(product);
  const presets = new Map(product.presets.map((p) => [p.id, p]));
  if (
    presets.size !== product.presets.length ||
    !presets.has(product.defaultPresetId) ||
    profiles.size !== product.profiles.length ||
    evidence.size !== product.evidence.length ||
    Object.keys(dimensions).length !== mapping.benchmarks.length
  )
    throw new Error(`${commit}: duplicate IDs or missing default preset`);
  for (const id of product.comparisonEvidenceIds ?? []) {
    const result = evidence.get(id)!;
    const profile = profiles.get(result.model.profileId!);
    if (
      !profile ||
      profile.modelId !== result.model.canonicalModelId ||
      (result.productProfile &&
        result.productProfile.effort !== profile.attributes.effort)
    )
      throw new Error(`${commit}: model or effort mismatch for ${id}`);
  }
  const score = (members: readonly Member[], ids: readonly string[]) =>
    scoreTrace(grid, members, ids, dimensions, order);
  function board(id: string) {
    const preset = presets.get(id);
    if (!preset) return null;
    const { family, targetModelCount, leaderboard, benchmarkIds } = preset;
    const window = family === 'decision' ? windows.decision : windows.frontier;
    const candidates = new Map(
      (family === 'coverage' ? window : window.slice(0, targetModelCount)).map(
        (m) => [m.modelId, m.representativeProfileId],
      ),
    );
    if (
      leaderboard.length !== targetModelCount ||
      new Set(leaderboard.map((row) => row.modelId)).size !==
        targetModelCount ||
      leaderboard.some(({ profileId, modelId }) => {
        if (profiles.get(profileId)?.modelId !== modelId) return true;
        if (!window.length) return false;
        const representative = candidates.get(modelId);
        // Coverage may optimize the effort as well as the chosen models.
        return (
          representative === undefined ||
          (family !== 'coverage' &&
            representative !== null &&
            profileId !== representative)
        );
      })
    )
      throw new Error(
        `${commit}/${id}: ambiguous or incomplete preset membership`,
      );
    const pool = commonTests(grid, leaderboard, dimensions, comparisonOnly);
    const basis = applyQuality(pool, dimensions, quality);
    if (!basis.length || !sameIds(basis, benchmarkIds))
      throw new Error(
        `${commit}/${id}: selected tests do not match eligible intersection`,
      );
    const trace = score(leaderboard, basis);
    verifyTrace(trace, leaderboard);
    return { family, targetModelCount, benchmarkIds: basis, ...trace };
  }
  const { versionId, generatedAt, defaultPresetId, sourceSnapshotIds } =
    product;
  return {
    info: {
      commit,
      schemaVersion,
      versionId,
      generatedAt,
      defaultPresetId,
      quality,
      sourceSnapshotIds,
      windows,
    },
    profiles,
    evidence,
    grid,
    dimensions,
    comparisonOnly,
    presets,
    score,
    board,
  };
}

export type Snapshot = ReturnType<typeof snapshot>;
export type Board = NonNullable<ReturnType<Snapshot['board']>>;
