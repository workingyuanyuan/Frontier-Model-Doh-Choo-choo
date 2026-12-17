// Regression properties for Surge row retention. Each property names the fix
// commit it guards; docs/testing/regression-properties.md maps every fix.
import {
  type CandidateResult,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { type CurrentIdentity } from './materializer-utils.js';
import {
  complexConstraintsIdentity,
  materializeComplexConstraints,
} from './surge-complex-constraints-materializer.js';
import {
  materializeRiemann,
  riemannIdentity,
} from './surge-riemann-materializer.js';
import { retainSurgeRows } from './surge-version.js';

const EVIDENCE = ['e1', 'e2', 'e3'].map(
  (id) => ({ id: `sha256:${id}` }) as EvidenceRecord,
);
const NAMES = ['Model A', 'Model B', 'Model C', 'Model D'];
const EFFORTS = [null, 'max', 'high', 'non-reasoning'];

/** Today's catalog and configuration rules, as a table per raw name. */
const catalog = fc.record({
  models: fc.array(fc.constantFrom(null, 'model-x', 'model-y'), {
    minLength: NAMES.length,
    maxLength: NAMES.length,
  }),
  efforts: fc.array(fc.constantFrom(...EFFORTS), {
    minLength: NAMES.length,
    maxLength: NAMES.length,
  }),
});

/** A synthetic resolver reading the table, independent of models.json. */
const resolverOf =
  ({
    models,
    efforts,
  }: {
    models: (string | null)[];
    efforts: (string | null)[];
  }) =>
  (row: Pick<CandidateResult, 'model'>): CurrentIdentity => {
    const index = NAMES.indexOf(row.model.rawName);
    const canonicalModelId = models[index]!;
    const effort = efforts[index]!;
    return {
      canonicalModelId,
      profileId:
        canonicalModelId && effort ? `${canonicalModelId}-${effort}` : null,
      effort,
    };
  };

/** A stored Surge row; identity is whatever it was captured with. */
const storedRow = fc.record({
  id: fc.constantFrom('r1', 'r2', 'r3', 'r4', 'r5', 'r6'),
  rawName: fc.constantFrom(...NAMES),
  canonicalModelId: fc.constantFrom(null, 'model-x', 'model-y', 'stale'),
  effort: fc.constantFrom(...EFFORTS),
  rawScore: fc.integer({ min: 0, max: 100 }),
  benchmarkVersion: fc.constantFrom(null, 'v1.0', 'v1.1'),
  observedAt: fc.constantFrom(
    '2026-11-01T00:00:00.000Z',
    '2026-11-24T00:00:00.000Z',
  ),
  evidenceId: fc.constantFrom(...EVIDENCE.map(({ id }) => id)),
});
type Stored = typeof storedRow extends fc.Arbitrary<infer T> ? T : never;

const toCandidate = (row: Stored) =>
  ({
    id: row.id,
    sourceId: 'surge-riemann',
    benchmarkId: 'riemann-bench',
    benchmarkVersion: row.benchmarkVersion,
    metric: { id: 'accuracy' },
    model: {
      rawName: row.rawName,
      canonicalModelId: row.canonicalModelId,
      profileId:
        row.canonicalModelId && row.effort
          ? `${row.canonicalModelId}-${row.effort}`
          : null,
    },
    profile: { effort: row.effort },
    rawScore: row.rawScore,
    observedAt: row.observedAt,
    evidenceIds: [row.evidenceId],
  }) as unknown as CandidateResult;

const rows = fc
  .uniqueArray(storedRow, { maxLength: 5, selector: ({ id }) => id })
  .map((list) => list.map(toCandidate));

/** The supersession key: same benchmark, canonical model and effort. */
const coverKey = (row: CandidateResult) =>
  row.model.canonicalModelId !== null && row.profile.effort !== null
    ? `${row.model.canonicalModelId}|${row.profile.effort}`
    : null;

describe('retainSurgeRows properties', () => {
  it('re-resolves every removed row before the supersession check, keeping score, version, time and evidence (fix 55c0f7d-c)', () => {
    fc.assert(
      fc.property(catalog, rows, rows, (table, fresh, previous) => {
        const identity = resolverOf(table);
        // Current rows are fresh captures, so they carry today's identity.
        const current = fresh.map((row) => {
          const { canonicalModelId, profileId, effort } = identity(row);
          return {
            ...row,
            model: { ...row.model, canonicalModelId, profileId },
            profile: { ...row.profile, effort },
          };
        });
        const result = retainSurgeRows(current, previous, EVIDENCE, identity);
        const currentIds = new Set(current.map(({ id }) => id));
        const currentKeys = new Set(current.map(coverKey));

        const reresolved = (row: CandidateResult) => {
          const { canonicalModelId, profileId, effort } = identity(row);
          return {
            ...row,
            model: { ...row.model, canonicalModelId, profileId },
            profile: { ...row.profile, effort },
          };
        };
        // Output is the current capture plus the retained rows, by ID.
        expect(result.candidates).toEqual(
          [...current, ...result.retained].toSorted((a, b) =>
            a.id.localeCompare(b.id),
          ),
        );
        // A retained row is a removed previous row with today's identity;
        // score, version, time and evidence are as captured.
        for (const row of result.retained) {
          expect(currentIds.has(row.id)).toBe(false);
          const prior = previous.find(({ id }) => id === row.id)!;
          expect(row).toEqual(reresolved(prior));
          // No current row covers it under today's identity.
          const key = coverKey(row);
          expect(key === null || !currentKeys.has(key)).toBe(true);
        }
        // Every removed row that no current row covers is retained.
        for (const prior of previous) {
          if (currentIds.has(prior.id)) continue;
          const key = coverKey(reresolved(prior));
          const kept = result.retained.some(({ id }) => id === prior.id);
          expect(kept).toBe(key === null || !currentKeys.has(key));
        }
        expect(result.evidence.map(({ id }) => id)).toEqual(
          [
            ...new Set(
              result.candidates.flatMap(({ evidenceIds }) => evidenceIds),
            ),
          ].toSorted(),
        );
      }),
    );
  });
});

describe('Surge stored-row resolvers', () => {
  const BRANDS: ReadonlyArray<readonly [string, string]> = [
    ['GPT', '6 Astra'],
    ['Claude', 'Opus 5.5'],
    ['Qwen', '3.7 Max'],
    ['Zzq', 'Unlisted 2'],
  ];
  const LABELS = [
    '',
    ' (Max reasoning)',
    ' (Minimal reasoning)',
    ' (high reasoning)',
    ' (Adaptive/Max)',
    ' (Adaptive/High)',
    ' (Thinking on)',
    ' (Thinking off)',
    ' (No reasoning)',
  ];
  const page = (title: string, brand: string, name: string) =>
    `<h1>${title}</h1><section class="lead-main"><div data-leaderboard-table=""><div data-leaderboard-row=""><div><div class="head-rank-table-brand">${brand}</div></div><div><div class="head-rank-table-name">${name}</div></div><div data-score="70.8">70.8</div></div></div></section>`;
  const context = {
    evidenceId: `sha256:${'a'.repeat(64)}`,
    observedAt: '2026-11-24T00:00:00.000Z',
    visualRowCount: 1,
  };
  const BOARDS = {
    'Riemann-bench': [materializeRiemann, riemannIdentity],
    ComplexConstraints: [
      materializeComplexConstraints,
      complexConstraintsIdentity,
    ],
  } as const;

  it('give a stored row, whatever identity it was stored with, exactly the identity and effort of the same row captured today (fix 55c0f7d-c)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<keyof typeof BOARDS>(
          'Riemann-bench',
          'ComplexConstraints',
        ),
        fc.constantFrom(...BRANDS),
        fc.constantFrom(...LABELS),
        fc.constantFrom(null, 'stale'),
        fc.constantFrom(null, 'high'),
        (title, [brand, name], label, model, effort) => {
          const [materialize, resolve] = BOARDS[title];
          const [fresh] = materialize(
            page(title, brand, `${name}${label}`),
            context,
          ).candidates;
          const stored = {
            ...fresh!,
            model: {
              ...fresh!.model,
              canonicalModelId: model,
              profileId: null,
            },
            profile: { ...fresh!.profile, effort },
          };
          expect(resolve(stored)).toEqual({
            canonicalModelId: fresh!.model.canonicalModelId,
            profileId: fresh!.model.profileId,
            effort: fresh!.profile.effort,
          });
        },
      ),
      {
        // Stored rows kept a null effort the name now states.
        examples: [
          [
            'Riemann-bench',
            ['Zzq', 'Unlisted 2'],
            ' (high reasoning)',
            null,
            null,
          ],
        ],
      },
    );
  });
});
