import { describe, expect, it } from 'vitest';
import { getChartDomain } from './chart-scale';

describe('getChartDomain', () => {
  it.each([
    ['overall scores', [61.2, 64.8, 67.5, 70.1, 72.8], [60, 65, 70, 75]],
    ['a wide range', [15.5, 34.2, 58.0, 92.4], [0, 25, 50, 75, 100]],
    ['unrounded values', [61.37, 63.89, 68.12, 71.45], [60, 65, 70, 75]],
    [
      'task costs in dollars',
      [0.15, 0.45, 1.2, 2.35],
      [0, 0.5, 1, 1.5, 2, 2.5],
    ],
    ['drift-prone tenths', [0.12, 0.28], [0.1, 0.15, 0.2, 0.25, 0.3]],
    ['an empty list', [], [0, 25, 50, 75, 100]],
  ])('snaps %s to round ticks and matching bounds', (_, values, ticks) => {
    expect(getChartDomain(values)).toEqual({
      min: ticks[0],
      max: ticks.at(-1),
      ticks,
    });
  });

  it.each([[65], [0], [70, 70]])(
    'gives one repeated value a non-empty domain: %s',
    (...values) => {
      const [value] = values as [number, ...number[]];
      const result = getChartDomain(values);

      expect(result.min).toBeLessThanOrEqual(value);
      expect(result.max).toBeGreaterThan(value);
      if (value > 0) expect(result.min).toBeLessThan(value);
      expect(result.ticks.length).toBeGreaterThanOrEqual(4);
      expect(result.ticks.length).toBeLessThanOrEqual(6);
      expect(result.ticks.every(Number.isFinite)).toBe(true);
    },
  );

  it('handles arrays containing non-finite or NaN values safely', () => {
    const result = getChartDomain([
      Number.NaN,
      Number.POSITIVE_INFINITY,
      65,
      75,
    ]);

    expect(result.min).toBeLessThanOrEqual(65);
    expect(result.max).toBeGreaterThanOrEqual(75);
    expect(result.ticks.every((t) => Number.isFinite(t))).toBe(true);
  });
});
