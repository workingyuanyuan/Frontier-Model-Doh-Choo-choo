import { describe, expect, it, vi } from 'vitest';

import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';

import type * as MaterializerUtils from './materializer-utils.js';

// Synthetic catalog entries, so these tests never depend on models.json.
// `Model Q (...)` resolves and its `minimal` profile ID collapses to `low`;
// `Model P (Preview) (...)` and `Model P (...)` are two different models
// whose names agree once the trailing parentheticals are removed.
const SYNTHETIC: readonly [string, string][] = [
  ['Model P (Preview) (', 'lab-model-p-preview'],
  ['Model P (', 'lab-model-p'],
  ['Model Q (', 'lab-model-q'],
];
vi.mock('./materializer-utils.js', async (importOriginal) => {
  const actual = await importOriginal<typeof MaterializerUtils>();
  return {
    ...actual,
    resolveModel: (
      ...[rawName, sourceId, fieldEffort]: Parameters<
        typeof actual.resolveModel
      >
    ) => {
      const canonical = SYNTHETIC.find(([prefix]) =>
        rawName.startsWith(prefix),
      )?.[1];
      return canonical
        ? {
            canonicalModelId: canonical,
            profileId: `${canonical}-${actual.parseEffort(rawName)}-aa-index`,
            rawName,
          }
        : actual.resolveModel(rawName, sourceId, fieldEffort);
    },
  };
});

const {
  materializeArtificialAnalysisRsc,
  materializeArtificialAnalysisSnapshot,
  MINIMAL_WITH_LOW_EXCLUSION_REASON,
} = await import('./artificial-analysis-rsc.js');

const evidenceId = `sha256:${'a'.repeat(64)}`;
const retrievedAt = '2026-12-19T00:00:00.000Z';
const mkaPage = (rows: Record<string, unknown>[]) => ({
  kind: 'evaluation' as const,
  slug: 'mka',
  sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
  evidenceId,
  retrievedAt,
  rows,
});
const indexRow = (slug: string, name: string, index = 20) => ({
  slug,
  name,
  releaseDate: '2026-12-18',
  intelligenceIndex: index,
  mkaClimbWsr: 0.4,
});
const excludedSlugs = (rows: Record<string, unknown>[]) => [
  ...materializeArtificialAnalysisRsc([
    mkaPage(rows),
  ]).minimalWithLowProfiles.keys(),
];

describe('Artificial Analysis Minimal beside Low of a resolved model', () => {
  it('keeps the excluded Minimal Index row under its slug, attributable to no profile', () => {
    const result = materializeArtificialAnalysisRsc([
      mkaPage([
        indexRow('model-q-low', 'Model Q (Low)', 25),
        indexRow('model-q-minimal', 'Model Q (Minimal)', 20),
        // A second slug with the same display name keeps its own row.
        indexRow('model-q-minimal-old', 'Model Q (Minimal)', 19),
      ]),
    ]);
    const index = result.candidates
      .filter(
        ({ benchmarkId }) =>
          benchmarkId === 'artificial-analysis-intelligence-index',
      )
      .map(({ id, rawScore, model, exclusionReason }) => [
        id,
        rawScore,
        model.profileId,
        exclusionReason === MINIMAL_WITH_LOW_EXCLUSION_REASON,
      ]);
    expect(index).toEqual([
      [
        'artificial-analysis:aa-slug--model-q-minimal-old:intelligence-index-unversioned',
        19,
        null,
        true,
      ],
      [
        'artificial-analysis:aa-slug--model-q-minimal:intelligence-index-unversioned',
        20,
        null,
        true,
      ],
      [
        'artificial-analysis:lab-model-q-low-aa-index:intelligence-index-unversioned',
        25,
        'lab-model-q-low-aa-index',
        false,
      ],
    ]);
    expect(
      result.candidates.find(
        ({ id }) => id === 'artificial-analysis:mka:model-q-minimal',
      ),
    ).toMatchObject({
      inclusion: 'EXCLUDED',
      exclusionReason: MINIMAL_WITH_LOW_EXCLUSION_REASON,
      model: { canonicalModelId: 'lab-model-q', profileId: null },
      profile: { effort: 'low' },
    });
  });

  it('lets canonical IDs decide when both resolve, and compares unresolved names as written', () => {
    expect(
      excludedSlugs([
        indexRow('model-p-preview-minimal', 'Model P (Preview) (Minimal)'),
        indexRow('model-p-low', 'Model P (Low)'),
      ]),
    ).toEqual([]);
    expect(
      excludedSlugs([
        indexRow('model-a-plus-minimal', 'Model A+ (Minimal)'),
        indexRow('model-a-low', 'Model A (Low)'),
      ]),
    ).toEqual([]);
    expect(
      excludedSlugs([
        indexRow('model-a-plus-minimal', 'Model A+ (Minimal)'),
        indexRow('model-a-plus-low', 'Model A+ (Low)'),
      ]),
    ).toEqual(['model-a-plus-minimal']);
  });
});

describe('Artificial Analysis Minimal beside Low across carry-forward', () => {
  const retrievedAt = '2026-12-19T00:00:00.000Z';
  const page = (rows: Record<string, unknown>[]) => ({
    kind: 'evaluation' as const,
    slug: 'aa-briefcase',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/aa-briefcase',
    evidenceId,
    retrievedAt,
    rows,
  });
  const row = (slug: string, name: string, rubric?: number) => ({
    slug,
    name,
    releaseDate: '2026-12-18',
    intelligenceIndex: 20,
    ...(rubric === undefined
      ? {}
      : { briefcaseBreakdown: { rubricPassRate: rubric } }),
  });
  // A stored rubric row of `slug`, as an earlier snapshot saved it.
  const stored = (slug: string, name: string, excluded: boolean) =>
    CandidateResultSchema.parse({
      ...materializeArtificialAnalysisRsc([
        page([row(slug, name, 0.3)]),
      ]).candidates.find(({ benchmarkId }) => benchmarkId === 'aa-briefcase')!,
      observedAt: '2026-12-18T00:00:00.000Z',
      ...(excluded
        ? {
            inclusion: 'EXCLUDED',
            exclusionReason: MINIMAL_WITH_LOW_EXCLUSION_REASON,
          }
        : {}),
    });
  const carried = (
    current: Record<string, unknown>[],
    previous: CandidateResult[],
  ) =>
    materializeArtificialAnalysisSnapshot(
      [page(current)],
      null,
      previous,
    ).retention.candidates.filter(
      ({ benchmarkId, observedAt }) =>
        benchmarkId === 'aa-briefcase' &&
        observedAt === '2026-12-18T00:00:00.000Z',
    );

  it('keeps an unexposed Minimal row as excluded evidence beside a current Low row', () => {
    const minimal = stored('model-q-minimal', 'Model Q (Minimal)', false);
    expect(
      carried(
        [
          row('model-q-low', 'Model Q (Low)', 0.5),
          row('model-q-minimal', 'Model Q (Minimal)'),
        ],
        [minimal],
      ),
    ).toMatchObject([
      {
        id: minimal.id,
        rawScore: 0.3,
        inclusion: 'EXCLUDED',
        exclusionReason: MINIMAL_WITH_LOW_EXCLUSION_REASON,
        model: { profileId: null },
      },
    ]);
  });

  it('reads a stored excluded Minimal row as low again once Low is gone', () => {
    const minimal = stored('model-q-minimal', 'Model Q (Minimal)', true);
    expect(
      carried([row('model-q-minimal', 'Model Q (Minimal)')], [minimal]),
    ).toMatchObject([
      {
        id: minimal.id,
        inclusion: 'INCLUDED',
        exclusionReason: null,
        profile: { effort: 'low' },
      },
    ]);
  });
});
