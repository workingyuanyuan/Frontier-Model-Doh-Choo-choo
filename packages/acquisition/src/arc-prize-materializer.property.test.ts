// Regression properties for the ARC Prize materializer. Each property names
// the fix it guards; docs/REGRESSION_PROPERTIES.md maps every fix. The
// 4e98032 defects were caught in review before the first commit, so their
// replanted forms are reconstructions from the commit message.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  PROMOTED_DATASET_ID,
  materializeArcPrize,
} from './arc-prize-materializer.js';
import {
  resolveCatalogModel,
  stripTrailingConfiguration,
} from './materializer-utils.js';

const context = {
  evaluationsEvidenceId: `sha256:${'a'.repeat(64)}`,
  modelsEvidenceId: `sha256:${'b'.repeat(64)}`,
  datasetsEvidenceId: `sha256:${'c'.repeat(64)}`,
  pageEvidenceId: `sha256:${'d'.repeat(64)}`,
  observedAt: '2026-08-22T00:00:00.000Z',
};

/** Materialize one promoted row per display name, in the order given. */
const materialize = (
  displayNames: readonly string[],
  extraRows: readonly { modelId: string; datasetId: string }[] = [],
) =>
  materializeArcPrize(
    JSON.stringify([
      ...displayNames.map((_, index) => ({
        datasetId: PROMOTED_DATASET_ID,
        modelId: `m${index}`,
        score: 0.25,
        costPerTask: 1.5,
        display: true,
      })),
      ...extraRows.map((row) => ({ ...row, score: 0.1, display: true })),
    ]),
    JSON.stringify([
      ...displayNames.map((displayName, index) => ({
        id: `m${index}`,
        displayName,
      })),
      ...extraRows.map(({ modelId }) => ({
        id: modelId,
        displayName: modelId,
      })),
    ]),
    '[]',
    context,
  );

/** Rows come back sorted by ID; find the one built from model `m<index>`. */
const rowOf = <T extends { id: string }>(rows: readonly T[], index: number) =>
  rows.find(({ id }) => id.includes(`:m${index}:`))!;

const RESOLVED = ['GPT-5.6 Sol', 'Claude Opus 4.6', 'GPT-5.2', 'Kimi K3'];
const UNRESOLVED = ['Zzq Model 9', 'Human Panel X'];

const tier = fc.mixedCase(
  fc.constantFrom('Max', 'XHigh', 'High', 'Medium', 'Low', 'Minimal'),
);
const mode = fc.mixedCase(fc.constantFrom('Thinking', 'Reasoning'));
const budget = fc
  .tuple(
    fc.constantFrom('', 'Thinking ', 'Reasoning '),
    fc.integer({ min: 1, max: 128 }),
    fc.constantFrom('K', 'k', ''),
  )
  .map(([prefix, n, unit]) => `${prefix}${n}${unit}`);
const reviewedSegment = fc.oneof(tier, mode, budget);
const reasoningOff = fc.mixedCase(fc.constantFrom('None', 'Non-reasoning'));

/** A word ARC has not been reviewed for, such as `Refine.` or `beta`. */
const REVIEWED_WORDS = new Set([
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
  'minimal',
  'none',
  'non-reasoning',
  'thinking',
  'reasoning',
]);
const unreviewedSegment = fc
  .oneof(
    fc.constantFrom('Refine.', 'beta', 'v2', 'Preview', 'Tools'),
    fc.stringMatching(/^[A-Z][a-z]{1,7}\.?$/u),
  )
  .filter((word) => !REVIEWED_WORDS.has(word.toLowerCase()));

const withSegments = (model: string, segments: readonly string[]) =>
  segments.length === 0 ? model : `${model} (${segments.join(', ')})`;

describe('ARC Prize effort properties', () => {
  it('files any parenthetical declaring reasoning off as non-reasoning, whatever else it names (fix 4e98032-a)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...RESOLVED, ...UNRESOLVED),
        fc
          .tuple(
            reasoningOff,
            fc.array(fc.oneof(mode, budget), { maxLength: 2 }),
            fc.option(tier, { nil: undefined }),
          )
          .chain(([off, others, named]) => {
            // One row names at most one tier; Minimal beside Low is 4e98032-b.
            const all = [off, ...others, ...(named ? [named] : [])];
            return fc.shuffledSubarray(all, { minLength: all.length });
          }),
        (model, segments) => {
          const [candidate] = materialize([
            withSegments(model, segments),
          ]).candidates;
          const canonical = resolveCatalogModel(model).canonicalModelId;
          expect(candidate!.profile.effort).toBe('non-reasoning');
          expect(candidate!.model.profileId).toBe(
            canonical === null ? null : `${canonical}-non-reasoning`,
          );
          // A declared reasoning-off segment is reviewed, never a reason to
          // exclude the row.
          expect(candidate!.inclusion).toBe('INCLUDED');
        },
      ),
      {
        // Left null, these were inferred as max (DeepSeek V4 Pro took 0.83).
        examples: [
          ['GPT-5.6 Sol', ['None']],
          ['GPT-5.6 Sol', ['Thinking', 'None']],
          // Read as reasoning off but excluded as an unreviewed segment.
          ['GPT-5.6 Sol', ['Non-reasoning']],
        ],
      },
    );
  });

  it('excludes every Minimal row and its cost only when the same model also has a Low row, whatever the row order (fix 4e98032-b)', () => {
    fc.assert(
      fc.property(
        fc
          .uniqueArray(
            fc.tuple(
              fc.constantFrom(...RESOLVED.slice(0, 3)),
              fc.constantFrom('Minimal', 'Low', 'High', 'Max', 'None'),
            ),
            { minLength: 1, maxLength: 10, selector: ([m, l]) => `${m}|${l}` },
          )
          .chain((rows) =>
            fc.shuffledSubarray(rows, { minLength: rows.length }),
          ),
        (rows) => {
          const result = materialize(
            rows.map(([model, label]) => withSegments(model, [label])),
          );
          rows.forEach(([model, label], index) => {
            const candidate = rowOf(result.candidates, index);
            const cost = rowOf(result.costs, index);
            const excluded =
              label === 'Minimal' &&
              rows.some(([m, l]) => m === model && l === 'Low');
            expect(candidate.inclusion).toBe(
              excluded ? 'EXCLUDED' : 'INCLUDED',
            );
            expect(cost.inclusion).toBe(candidate.inclusion);
            if (excluded) {
              expect(candidate.exclusionReason).toContain(
                'both Minimal and Low',
              );
              expect(cost.exclusionReason).toBe(candidate.exclusionReason);
            }
            if (label === 'Minimal') {
              expect(candidate.profile.effort).toBe('low');
              expect(candidate.model.profileId).toBe(
                `${resolveCatalogModel(model).canonicalModelId}-low`,
              );
            }
          });
        },
      ),
      {
        // Minimal stood in for Low although the scores differ tenfold.
        examples: [
          [
            [
              ['GPT-5.6 Sol', 'Minimal'],
              ['GPT-5.6 Sol', 'Low'],
            ],
          ],
        ],
      },
    );
  });

  it('excludes a resolved row naming an unreviewed segment, and only for that reason (fix 4e98032-c)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...RESOLVED, ...UNRESOLVED),
        fc.array(reviewedSegment, { maxLength: 3 }),
        fc.array(unreviewedSegment, { maxLength: 2 }),
        (model, reviewed, unreviewed) => {
          const segments = [...unreviewed, ...reviewed];
          const result = materialize([withSegments(model, segments)]);
          const [candidate] = result.candidates;
          const [cost] = result.costs;
          expect(cost!.inclusion).toBe(candidate!.inclusion);
          expect(cost!.exclusionReason).toBe(candidate!.exclusionReason);
          const resolved =
            resolveCatalogModel(stripTrailingConfiguration(model))
              .canonicalModelId !== null;
          if (resolved && unreviewed.length > 0) {
            expect(candidate!.inclusion).toBe('EXCLUDED');
            for (const segment of unreviewed) {
              expect(candidate!.exclusionReason).toContain(`"${segment}"`);
            }
          } else {
            expect(candidate!.inclusion).toBe('INCLUDED');
            expect(candidate!.exclusionReason).toBeNull();
          }
        },
      ),
      {
        // GPT-5.2 (Refine.) was inferred as high and replaced 43.33 by 72.90.
        examples: [['GPT-5.2', [], ['Refine.']]],
      },
    );
  });
});

describe('ARC Prize model ID properties', () => {
  it('files a row whose name states no tier as non-reasoning when its model ID ends in none, and reads no other tier from the ID (fix be8d992)', () => {
    const idTier = fc.constantFrom(
      'none',
      'max',
      'xhigh',
      'high',
      'medium',
      'low',
    );
    fc.assert(
      fc.property(
        fc.constantFrom(...RESOLVED, ...UNRESOLVED),
        fc.constantFrom(null, 'Max', 'High', 'Low'),
        idTier,
        (model, named, suffix) => {
          const modelId = `run-thinking-${suffix}`;
          const result = materializeArcPrize(
            JSON.stringify([
              {
                datasetId: PROMOTED_DATASET_ID,
                modelId,
                score: 0.25,
                costPerTask: 1.5,
                display: true,
              },
            ]),
            JSON.stringify([
              {
                id: modelId,
                displayName: withSegments(model, named ? [named] : []),
              },
            ]),
            '[]',
            context,
          );
          const expected =
            named?.toLowerCase() ??
            (suffix === 'none' ? 'non-reasoning' : null);
          const canonical = resolveCatalogModel(model).canonicalModelId;
          for (const row of [result.candidates[0]!, result.costs[0]!]) {
            expect(row.profile.effort).toBe(expected);
            expect(row.model.profileId).toBe(
              canonical && expected ? `${canonical}-${expected}` : null,
            );
          }
        },
      ),
      {
        // gpt-5-2-…-thinking-none is named just "GPT-5.2"; its 0.83 was
        // inferred as xhigh and replaced 52.92.
        examples: [['GPT-5.2', null, 'none']],
      },
    );
  });
});

describe('ARC Prize report properties', () => {
  it('reports resolved plus unresolved rows as the promoted rows, and distinct unresolved names, in counts and prose alike (fix 4e98032-d)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.constantFrom(...RESOLVED, ...UNRESOLVED),
            fc.constantFrom('', ' (High)', ' (Low)'),
          ),
          { minLength: 1, maxLength: 8 },
        ),
        fc.array(
          fc.record({
            modelId: fc.constantFrom('GPT-5.6 Sol', 'Zzq Model 9'),
            datasetId: fc.constantFrom('v1_Semi_Private', 'v2_Public_Eval'),
          }),
          { maxLength: 3 },
        ),
        (rows, otherSplits) => {
          const names = rows.map(([model, suffix]) => `${model}${suffix}`);
          const result = materialize(names, otherSplits);
          // Counted from the generated rows, not from the result: the catalog
          // knows every RESOLVED model and none of the UNRESOLVED ones.
          const unresolvedRows = rows.filter(([model]) =>
            UNRESOLVED.includes(model),
          );
          const resolved = names.length - unresolvedRows.length;
          const unresolvedNames = new Set(
            unresolvedRows.map(([model, suffix]) => `${model}${suffix}`),
          );
          expect(result.v2PromotedRows).toBe(names.length);
          expect(result.resolvedRowsCount).toBe(resolved);
          expect(result.unresolvedRowsCount).toBe(unresolvedRows.length);
          expect(result.unresolvedModels).toEqual(
            [...unresolvedNames].toSorted((a, b) => a.localeCompare(b)),
          );
          expect(result.validationReport).toContain(
            `Exact catalog resolution succeeded for ${resolved}/${names.length} promoted rows (${unresolvedRows.length} unresolved rows across ${unresolvedNames.size} distinct model names).`,
          );
        },
      ),
      {
        // Duplicated unresolved names beside rows of other splits.
        examples: [
          [
            [
              ['Zzq Model 9', ''],
              ['Zzq Model 9', ''],
              ['GPT-5.6 Sol', ' (High)'],
            ],
            [{ modelId: 'GPT-5.6 Sol', datasetId: 'v1_Semi_Private' }],
          ],
        ],
      },
    );
  });
});
