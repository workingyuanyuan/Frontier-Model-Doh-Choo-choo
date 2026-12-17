// Regression properties for the MaxxBench materializer. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { materializeMaxxBench } from './maxxbench-materializer.js';

const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-11-15T00:00:00Z',
  visualRowCount: 1,
};

/** Astro's island prop encoding. */
const encode = (value: unknown): unknown => {
  if (Array.isArray(value)) return [1, value.map(encode)];
  if (value !== null && typeof value === 'object') {
    return [
      0,
      Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, encode(item)]),
      ),
    ];
  }
  return [0, value];
};

interface Board {
  taskCount: number;
  evaluations: number;
  passedCosts: number[];
  failedCost: number;
  mergeTies: boolean;
}

/** A page that embeds `completionData` (no `trials`) for one model. */
const page = (
  board: Board,
  curve: number[],
  curveTaskCount = board.taskCount,
) => {
  const attempts = board.taskCount * board.evaluations;
  const passed = board.passedCosts.length;
  const passedSum = board.passedCosts.reduce((a, b) => a + b, 0);
  const averageCost = (passedSum + board.failedCost) / attempts;
  const score = (passed / attempts) * 100;
  const model = {
    id: 'astra',
    name: 'GPT-6 Astra',
    effort: 'xhigh',
    maxxBenchScore: score,
    averageCost,
    passed,
    attempts,
    taskCount: board.taskCount,
    evaluations: board.evaluations,
  };
  const props = JSON.stringify({
    models: encode([model]),
    completionData: encode(
      JSON.stringify({ averageCost: [['astra', curveTaskCount, curve]] }),
    ),
  }).replace(/"/gu, '&quot;');
  return {
    averageCost,
    html: `<astro-island component-url="/_astro/BenchmarkLeaderboard.test.js" props="${props}"></astro-island>
    <table><tbody><tr id="score-astra"><th><button aria-label="Pin GPT-6 Astra, xhigh effort"></button></th>
    <td class="number score-cell">${score.toFixed(1)}<span>%</span></td>
    <td><span>Cost:</span> $${averageCost.toFixed(2)}</td></tr></tbody></table>`,
  };
};

/** The curve as MaxxBench draws it: passed costs ascending, cumulative
 * solved tasks rising by 1 / evaluations, equal costs optionally merged. */
const curveOf = ({ passedCosts, evaluations, mergeTies }: Board): number[] => {
  const points: number[] = [];
  passedCosts
    .toSorted((a, b) => a - b)
    .forEach((x, index) => {
      const y = (index + 1) / evaluations;
      if (mergeTies && points.at(-2) === x) points[points.length - 1] = y;
      else points.push(x, y);
    });
  return points;
};

const board: fc.Arbitrary<Board> = fc
  .record({
    taskCount: fc.integer({ min: 1, max: 4 }),
    evaluations: fc.integer({ min: 1, max: 4 }),
  })
  .chain(({ taskCount, evaluations }) =>
    fc.record({
      taskCount: fc.constant(taskCount),
      evaluations: fc.constant(evaluations),
      passedCosts: fc.array(
        fc.integer({ min: 0, max: 8 }).map((quarters) => quarters / 4),
        { maxLength: taskCount * evaluations },
      ),
      failedCost: fc
        .integer({ min: 0, max: 20 })
        .map((quarters) => quarters / 4),
      mergeTies: fc.boolean(),
    }),
  )
  // When every attempt passed, the curve holds every cost.
  .map((value) =>
    value.passedCosts.length === value.taskCount * value.evaluations
      ? { ...value, failedCost: 0 }
      : value,
  );

describe('MaxxBench completionData properties', () => {
  it('accepts every consistent completion curve, ties merged or not, and keeps the stated mean cost (fix 8a952b3-b)', () => {
    fc.assert(
      fc.property(board, (value) => {
        const { html, averageCost } = page(value, curveOf(value));
        const result = materializeMaxxBench(html, context);
        expect(result.candidates).toHaveLength(1);
        expect(result.costs.map(({ cost }) => cost)).toEqual([averageCost]);
      }),
      {
        // A page with completionData and no trials threw "trials missing".
        examples: [
          [
            {
              taskCount: 1,
              evaluations: 2,
              passedCosts: [1],
              failedCost: 3,
              mergeTies: false,
            },
          ],
        ],
      },
    );
  });

  it('rejects a curve out of order, short of the passed attempts, or for another task count (fix 8a952b3-b)', () => {
    fc.assert(
      fc.property(
        board.filter(({ passedCosts }) => new Set(passedCosts).size >= 2),
        fc.constantFrom('swap', 'drop-last', 'task-count'),
        (value, fault) => {
          const curve = curveOf(value);
          if (fault === 'swap') {
            // Move the largest cost to the first point: x no longer ascends.
            const xs = curve.filter((_, index) => index % 2 === 0);
            const at = xs.indexOf(Math.max(...xs));
            [curve[0], curve[2 * at]] = [curve[2 * at]!, curve[0]!];
          } else if (fault === 'drop-last') {
            curve.splice(-2, 2);
          }
          const { html } = page(
            value,
            curve,
            fault === 'task-count' ? value.taskCount + 1 : value.taskCount,
          );
          expect(() => materializeMaxxBench(html, context)).toThrow(
            /completion curve disagrees/u,
          );
        },
      ),
    );
  });
});
