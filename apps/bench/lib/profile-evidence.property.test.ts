// Regression properties for profile evidence helpers. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { pickEvidenceByBenchmark } from './profile-evidence';

interface Row {
  id: string;
  benchmarkId: string;
  normalizedScore: number | null;
}

const rowsArb = fc
  .array(
    fc.record({
      benchmarkId: fc.constantFrom('b1', 'b2', 'b3'),
      normalizedScore: fc.option(fc.integer({ min: 0, max: 100 }), {
        nil: null,
      }),
      contributes: fc.boolean(),
    }),
    { maxLength: 12 },
  )
  .map((rows) => rows.map((row, index) => ({ ...row, id: `e${index}` })));

/** Rank of a row: contributing first, then by score with null lowest. */
const rank = (row: Row, contributing: ReadonlySet<string>) =>
  [
    contributing.has(row.id) ? 1 : 0,
    row.normalizedScore ?? Number.NEGATIVE_INFINITY,
  ] as const;

describe('detail panel evidence choice properties', () => {
  it('shows per benchmark a row that contributed to the score when one did, the highest-scoring among equals, whatever the input order (fix e36be82-a)', () => {
    fc.assert(
      fc.property(
        rowsArb,
        fc.array(fc.nat(), { minLength: 1, maxLength: 12 }),
        (generated, keys) => {
          const rows: Row[] = generated.map(
            ({ contributes: _contributes, ...row }) => row,
          );
          const contributingIds = generated
            .filter(({ contributes }) => contributes)
            .map(({ id }) => id);
          const contributing = new Set(contributingIds);
          const picked = pickEvidenceByBenchmark(rows, contributingIds);

          expect([...picked.keys()].toSorted()).toEqual(
            [...new Set(rows.map(({ benchmarkId }) => benchmarkId))].toSorted(),
          );
          const shuffled = rows
            .map((row, index) => ({ row, key: keys[index % keys.length]! }))
            .sort((a, b) => a.key - b.key)
            .map(({ row }) => row);
          const reordered = pickEvidenceByBenchmark(shuffled, contributingIds);
          picked.forEach((chosen, benchmarkId) => {
            expect(chosen.benchmarkId).toBe(benchmarkId);
            const [mine, myScore] = rank(chosen, contributing);
            rows
              .filter((row) => row.benchmarkId === benchmarkId)
              .forEach((row) => {
                const [theirs, theirScore] = rank(row, contributing);
                expect(mine).toBeGreaterThanOrEqual(theirs);
                if (mine === theirs)
                  expect(myScore).toBeGreaterThanOrEqual(theirScore);
              });
            // Another order may pick a tied twin, never a worse row.
            expect(rank(reordered.get(benchmarkId)!, contributing)).toEqual(
              rank(chosen, contributing),
            );
          });
        },
      ),
      {
        examples: [
          [
            [
              // The contributing AutomationBench row, then an unlabelled
              // duplicate that used to replace it.
              {
                id: 'e0',
                benchmarkId: 'b1',
                normalizedScore: 19.63,
                contributes: true,
              },
              {
                id: 'e1',
                benchmarkId: 'b1',
                normalizedScore: 2.89,
                contributes: false,
              },
            ],
            [0],
          ],
        ],
      },
    );
  });
});
