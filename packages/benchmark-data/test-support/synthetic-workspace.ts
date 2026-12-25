import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { AA_FRONTIER_POLICY } from '../src/frontier-selection.js';
import {
  CATALOG_DIMENSION_IDS,
  type CandidateResult,
  type CostRecord,
} from '../src/index.js';

export const COMPARISON_SOURCE = 'org-compare';

// A small complete workspace: ten AA-ranked models, each scored by two
// organizations, plus one comparison-only source. Builds in milliseconds;
// `pnpm data:verify-fresh` checks the real workspace in CI.
const evidenceId = `sha256:${'a'.repeat(64)}`;
const sourceUrl = 'https://example.test/result';
const observedAt = '2026-01-01T00:00:00.000Z';
const models = Array.from({ length: 10 }, (_, index) => `model-${index}`);

const candidate = (
  sourceId: string,
  benchmarkId: string,
  modelId: string,
  score: number,
  effort: string | null = 'high',
  overrides: Partial<CandidateResult> = {},
): CandidateResult => ({
  schemaVersion: 'candidate-result-v1',
  id: `${sourceId}:${benchmarkId}:${modelId}`,
  sourceId,
  sourceRole: 'INDEPENDENT',
  benchmarkId,
  benchmarkVersion: 'v1',
  model: { rawName: modelId, canonicalModelId: modelId, profileId: null },
  profile: {
    effort,
    thinking: null,
    tools: null,
    harness: null,
    contextWindowTokens: null,
    quantization: null,
    attempts: null,
  },
  metric: { id: 'score', name: 'Score', unit: 'percent', higherIsBetter: true },
  rawScore: score,
  normalizedScore: score,
  acquisitionStatus: 'FULL',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl,
  observedAt,
  sourcePublishedAt: null,
  evidenceIds: [evidenceId],
  provenance: { rawScore: { evidenceId, method: 'DOM', locator: '$' } },
  ...overrides,
});

export const syntheticSources: Record<string, CandidateResult[]> = {
  [AA_FRONTIER_POLICY.sourceId]: models.map((id, index) =>
    candidate(
      AA_FRONTIER_POLICY.sourceId,
      AA_FRONTIER_POLICY.benchmarkId,
      id,
      90 - index,
      'high',
      {
        normalizedScore: null,
        inclusion: 'EXCLUDED',
        exclusionReason: 'Composite',
      },
    ),
  ),
  // model-0 is unlabelled here, so its effort follows org-b's row.
  'org-a': models.map((id, index) =>
    candidate('org-a', 'reason-a', id, 50, index ? 'high' : null),
  ),
  'org-b': models.map((id) => candidate('org-b', 'code-b', id, 60)),
  // Its max tier would win that vote if comparison-only rows had one.
  [COMPARISON_SOURCE]: [
    candidate(COMPARISON_SOURCE, 'compare-c', 'model-0', 70, 'max'),
  ],
};

/** Writes every source to disk; the whitelist decides which ones count. */
export const writeSyntheticWorkspace = async (
  root: string,
  whitelist = Object.keys(syntheticSources),
) => {
  const mappings = {
    'sources.json': {
      schemaVersion: 'sources-config-v1',
      whitelist,
    },
    'benchmarks-v2.json': {
      schemaVersion: 'benchmark-dimensions-v2',
      dimensions: CATALOG_DIMENSION_IDS,
      benchmarks: [
        ['reason-a', 'reasoning'],
        ['code-b', 'coding'],
        ['compare-c', 'coding'],
      ].map(([id, primaryDimension]) => ({
        id,
        primaryDimension,
        secondaryDimensions: [],
        comparisonOnly: id === 'compare-c',
      })),
    },
    'benchmark-quality-v2.json': {
      reviewedAt: '2026-01-01',
      evidencePath: 'fixture',
      excludedBenchmarkIds: [],
      limitedBenchmarkIds: [],
      minOtherBenchmarksPerLimited: 2,
    },
    'models.json': {
      schemaVersion: 'model-catalog-v1',
      models: models.map((modelId) => ({
        modelId,
        providerId: 'provider',
        displayName: modelId,
        releaseDate: null,
        pricing: [],
        profilePricing: {},
      })),
    },
    'profile-policy.json': {
      schemaVersion: 'profile-policy-v2',
      effortOrder: ['non-reasoning', 'low', 'medium', 'high', 'xhigh', 'max'],
      defaultEffort: 'default',
    },
    'frontier-identities.json': {
      schemaVersion: 'frontier-identities-v1',
      mappings: [
        {
          sourceId: 'org-a',
          canonicalModelId: 'model-0',
          aliases: ['model-0'],
          justification: 'Fixture',
          evidence: [
            {
              candidateId: 'fixture',
              rawName: 'model-0',
              evidenceId,
              sourceUrl,
            },
          ],
        },
      ],
    },
    'identity-review.json': {
      schemaVersion: 'identity-review-v1',
      entries: [],
    },
  };
  await mkdir(join(root, 'data/mappings'), { recursive: true });
  for (const [file, value] of Object.entries(mappings))
    await writeFile(join(root, 'data/mappings', file), JSON.stringify(value));
  for (const [sourceId, candidates] of Object.entries(syntheticSources)) {
    const directory = join(root, 'data/sources', sourceId);
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, 'manifest.json'),
      JSON.stringify({
        schemaVersion: 'source-manifest-v1',
        sourceId,
        displayName: sourceId,
        role: 'INDEPENDENT',
        baseUrl: sourceUrl,
        targetUrls: [sourceUrl],
        benchmarkIds: [],
        accessMethods: ['MANUAL'],
        completeness: {
          expectedCountMethod: 'fixture',
          pagination: null,
          visibleComparisonRequired: false,
        },
        fieldMapping: {},
        fallbackMethods: [],
        lastVerifiedAt: observedAt,
        notes: [],
      }),
    );
    await writeFile(
      join(directory, 'candidates.json'),
      JSON.stringify(candidates),
    );
  }
  // Named unlike any candidate, so its profile also comes from the vote.
  const cost: CostRecord = {
    schemaVersion: 'cost-record-v1',
    id: 'org-a:cost',
    sourceId: 'org-a',
    model: {
      rawName: 'Model Zero',
      canonicalModelId: 'model-0',
      profileId: null,
    },
    profile: candidate('org-a', 'reason-a', 'model-0', 50, null).profile,
    costType: 'AGENT_TASK',
    metricId: 'mean-cost',
    metricName: 'Mean cost',
    unit: 'USD_PER_TASK',
    inputPerMillionTokens: null,
    outputPerMillionTokens: null,
    cost: 1,
    assumptionId: null,
    benchmarkId: 'reason-a',
    benchmarkVersion: 'v1',
    inclusion: 'INCLUDED',
    exclusionReason: null,
    sourceUrl,
    observedAt,
    sourcePublishedAt: null,
    evidenceIds: [evidenceId],
    provenance: { cost: { evidenceId, method: 'DOM', locator: '$' } },
  };
  await writeFile(
    join(root, 'data/sources/org-a/costs.json'),
    JSON.stringify([cost]),
  );
  await writeFile(
    join(root, 'data/sources/org-a/evidence-index.json'),
    JSON.stringify([
      {
        schemaVersion: 'evidence-record-v1',
        id: evidenceId,
        sourceId: 'org-a',
        retrievedAt: observedAt,
        requestUrl: sourceUrl,
        finalUrl: sourceUrl,
        mediaType: 'text/html',
        byteLength: 1,
        sha256: evidenceId,
        artifactPath: 'fixture',
        method: 'DOM',
        metadata: {},
      },
    ]),
  );
};
