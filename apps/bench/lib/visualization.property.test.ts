// Regression properties for the radar geometry. Each property names the fix
// commit it guards; docs/testing/regression-properties.md maps every fix.
import { DIMENSION_IDS } from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { UI_DIMENSION_IDS } from './ui-contract';
import {
  buildRadarPoints,
  buildRadarSegments,
  polarPoint,
  type ChartPoint,
} from './visualization';

const AXES = [...UI_DIMENSION_IDS, 'economy'] as const;

const scoreArb = fc.option(fc.double({ min: 0, max: 100, noNaN: true }), {
  nil: null,
});

/** Stored dimension scores: any subset of the axes, in any order. */
const dimensionsArb = fc.uniqueArray(
  fc.record({ dimension: fc.constantFrom(...AXES), score: scoreArb }),
  { selector: ({ dimension }) => dimension, maxLength: AXES.length },
);

const caseArb = fc.record({
  dimensions: dimensionsArb,
  order: fc.uniqueArray(fc.constantFrom(...AXES), { minLength: 1 }),
  permutation: fc.array(fc.nat(), { minLength: 1, maxLength: AXES.length }),
  centerX: fc.integer({ min: -200, max: 200 }),
  centerY: fc.integer({ min: -200, max: 200 }),
  radius: fc.integer({ min: 1, max: 300 }),
});

const permute = <T>(items: readonly T[], keys: readonly number[]): T[] =>
  items
    .map((item, index) => ({ item, key: keys[index % keys.length] ?? 0 }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

const expectNear = (actual: ChartPoint | null, expected: ChartPoint) => {
  expect(actual).not.toBeNull();
  expect(actual!.x).toBeCloseTo(expected.x, 9);
  expect(actual!.y).toBeCloseTo(expected.y, 9);
};

describe('radar geometry properties', () => {
  it('plots each score on the axis labelled with its dimension, whatever order the scores are stored in, and leaves missing ones out (fix 881bda8)', () => {
    fc.assert(
      fc.property(
        caseArb,
        ({ dimensions, order, permutation, centerX, centerY, radius }) => {
          const points = buildRadarPoints(
            dimensions,
            order,
            centerX,
            centerY,
            radius,
          );
          expect(points).toHaveLength(order.length);
          order.forEach((axis, index) => {
            const score =
              dimensions.find(({ dimension }) => dimension === axis)?.score ??
              null;
            if (score === null) {
              expect(points[index]).toBeNull();
              return;
            }
            // On axis `index`, at the score's share of the radius.
            expectNear(
              points[index]!,
              polarPoint(
                index,
                order.length,
                (radius * score) / 100,
                centerX,
                centerY,
              ),
            );
          });
          expect(
            buildRadarPoints(
              permute(dimensions, permutation),
              order,
              centerX,
              centerY,
              radius,
            ),
          ).toEqual(points);
        },
      ),
      {
        examples: [
          [
            {
              // Stored in scoring order, drawn in UI order: index mapping put
              // every value on a neighbour's axis.
              dimensions: [...DIMENSION_IDS, 'comprehension' as const].map(
                (dimension, index) => ({ dimension, score: 10 * (index + 1) }),
              ),
              order: [...UI_DIMENSION_IDS],
              permutation: [0],
              centerX: 0,
              centerY: 0,
              radius: 100,
            },
          ],
        ],
      },
    );
  });

  it('draws exactly the runs of two or more consecutive plotted axes, never across a missing one (fix 881bda8)', () => {
    fc.assert(
      fc.property(
        caseArb,
        ({ dimensions, order, centerX, centerY, radius }) => {
          // Where each axis's point belongs, read straight off the scores.
          const runs: ChartPoint[][] = [[]];
          order.forEach((axis, index) => {
            const score =
              dimensions.find(({ dimension }) => dimension === axis)?.score ??
              null;
            if (score === null) runs.push([]);
            else
              runs
                .at(-1)!
                .push(
                  polarPoint(
                    index,
                    order.length,
                    (radius * score) / 100,
                    centerX,
                    centerY,
                  ),
                );
          });
          const expected = runs.filter((run) => run.length > 1);
          const segments = buildRadarSegments(
            dimensions,
            order,
            centerX,
            centerY,
            radius,
          );
          expect(segments.map((run) => run.length)).toEqual(
            expected.map((run) => run.length),
          );
          segments.forEach((run, i) =>
            run.forEach((point, j) => expectNear(point, expected[i]![j]!)),
          );
        },
      ),
    );
  });
});
