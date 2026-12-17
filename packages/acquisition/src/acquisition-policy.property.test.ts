// Regression properties for discovery fan-out. Each property names the fix
// commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  AcquisitionBudget,
  AcquisitionLimitError,
  mapAcquisitionItems,
} from './acquisition-policy.js';

/** Yield to the microtask queue `turns` times, so callbacks finish out of order. */
const settle = async (turns: number) => {
  for (let turn = 0; turn < turns; turn++) await Promise.resolve();
};

describe('mapAcquisitionItems properties', () => {
  it('dispatches nothing past the discovery limit, keeps at most `concurrency` callbacks in flight, keeps input order and propagates limit errors (fix 5261df4-c)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({ turns: fc.nat({ max: 6 }), exceeds: fc.boolean() }),
          { maxLength: 30 },
        ),
        fc.integer({ min: 1, max: 30 }),
        fc.integer({ min: 1, max: 8 }),
        fc.boolean(),
        async (items, discoveredItems, concurrency, withLimitErrors) => {
          let active = 0;
          let peak = 0;
          let calls = 0;
          const run = mapAcquisitionItems(
            items.map((item, index) => ({ ...item, index })),
            new AcquisitionBudget({ discoveredItems, concurrency }),
            async ({ turns, exceeds, index }) => {
              calls++;
              peak = Math.max(peak, ++active);
              await settle(turns);
              active--;
              if (withLimitErrors && exceeds)
                throw new AcquisitionLimitError('budget');
              return index;
            },
          );
          if (items.length > discoveredItems) {
            await expect(run).rejects.toThrow('discovered-item');
            expect(calls).toBe(0);
            return;
          }
          if (withLimitErrors && items.some(({ exceeds }) => exceeds)) {
            await expect(run).rejects.toBeInstanceOf(AcquisitionLimitError);
          } else {
            expect(await run).toEqual(items.map((_, index) => index));
          }
          expect(peak).toBeLessThanOrEqual(concurrency);
        },
      ),
      {
        // Unbounded fan-out: more items than either limit allows.
        examples: [
          [
            Array.from({ length: 4 }, () => ({ turns: 1, exceeds: false })),
            2,
            2,
            false,
          ],
          [
            Array.from({ length: 4 }, () => ({ turns: 1, exceeds: false })),
            30,
            2,
            false,
          ],
        ],
      },
    );
  });
});
