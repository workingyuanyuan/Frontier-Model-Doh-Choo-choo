// Regression properties for the preset projection behind the published
// Markdown, JSON and HTML pages. Each property names the fix commit it guards;
// docs/testing/regression-properties.md maps every fix.
import { DIMENSION_IDS, type ProductVersion } from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { productFixture } from '../test/fixture';
import { projectPreset } from './preset-projection';

const MODELS = ['m1', 'm2', 'm3', 'm4', 'm5'] as const;
const FAMILIES = ['aa-frontier', 'coverage', 'decision'] as const;

const profileTemplate = productFixture.profiles[0]!;
const evidenceTemplate = productFixture.evidence[0]!;

/** Every model has one profile with a complete, fully evidenced row. */
const productWith = (
  family: (typeof FAMILIES)[number],
  ranked: readonly string[],
  frontier: readonly string[],
  decisionWindow: readonly string[] | undefined,
): ProductVersion => ({
  ...productFixture,
  profiles: MODELS.map((modelId) => ({
    ...profileTemplate,
    id: `${modelId}-max`,
    modelId,
    displayName: `Model ${modelId} · max`,
    baseModelName: `Model ${modelId}`,
  })),
  evidence: MODELS.map((modelId) => ({
    ...evidenceTemplate,
    id: `evidence-${modelId}`,
    benchmarkId: 'b1',
    inclusion: 'INCLUDED' as const,
    normalizedScore: 50,
    model: {
      ...evidenceTemplate.model,
      canonicalModelId: modelId,
      profileId: `${modelId}-max`,
    },
  })),
  costs: [],
  frontier: frontier.map((modelId) => ({
    modelId,
    reasons: ['window'],
    externalCompositeScores: {},
  })),
  ...(decisionWindow
    ? {
        decisionWindow: decisionWindow.map((modelId, index) => ({
          modelId,
          profileId: `${modelId}-max`,
          decisionIndexScore: 90 - index,
        })),
      }
    : {}),
  defaultPresetId: 'subject',
  presets: [
    {
      id: 'subject',
      targetModelCount: ranked.length,
      family,
      benchmarkIds: ['b1'],
      leaderboard: ranked.map((modelId, index) => ({
        modelId,
        profileId: `${modelId}-max`,
        rank: index + 1,
        overallScore: 90 - index,
        dimensions: DIMENSION_IDS.map((dimension) => ({
          dimension,
          score: 50,
          componentCount: 1,
        })),
        evidenceResultIds: [`evidence-${modelId}`],
      })),
    },
  ],
});

/** A window: some models, plus one the product does not rank, in any order. */
const windowArb = fc
  .subarray([...MODELS, 'outsider'])
  .chain((ids) => fc.shuffledSubarray(ids, { minLength: ids.length }));

describe('preset projection properties', () => {
  it('ranks every row by its position in the frontier window and, separately, in the decision window (fix df90340-a)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...FAMILIES),
        fc.shuffledSubarray([...MODELS], { minLength: 1 }),
        windowArb,
        fc.option(windowArb, { nil: undefined }),
        (family, ranked, frontier, decisionWindow) => {
          const projection = projectPreset(
            productWith(family, ranked, frontier, decisionWindow),
            'subject',
            { b1: 'coding' },
          )!;
          const position = (window: readonly string[], modelId: string) =>
            window.includes(modelId) ? window.indexOf(modelId) + 1 : null;
          expect(projection.leaderboard.map(({ modelId }) => modelId)).toEqual(
            ranked,
          );
          projection.leaderboard.forEach((row) => {
            expect(row.frontierWindowRank).toBe(
              position(frontier, row.modelId),
            );
            expect(row.decisionWindowRank).toBe(
              position(decisionWindow ?? [], row.modelId),
            );
          });
        },
      ),
      {
        examples: [
          // Decision models sit in the decision window only: their frontier
          // rank is N/A, which every decision preset row used to print.
          ['decision', ['m1', 'm2'], ['m3'], ['m2', 'm1']],
        ],
      },
    );
  });
});
