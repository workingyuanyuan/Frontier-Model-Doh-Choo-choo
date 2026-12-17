// Regression properties for the pricing materializers. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { isSupersededBuild } from './materializer-utils.js';
import { materializeLiveBenchCosts } from './pricing-materializers.js';

const context = {
  sourceUrl: 'https://example.com/data',
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-08-12T00:00:00.000Z',
  method: 'EXPORT' as const,
};

const HEADER =
  'model,input_price_per_million,output_price_per_million,cost_per_successful_task';

/** LiveBench model slugs: superseded builds, current builds and others. */
const modelName = fc.oneof(
  fc
    .tuple(
      fc.constantFrom(
        'deepseek-v4-pro',
        'deepseek-v4-flash',
        'mistral-large-4',
      ),
      fc.constantFrom('', '-high', '-max', '-thinking'),
    )
    .map(([name, tail]) => `${name}${tail}`),
  fc.constantFrom(
    'deepseek-v4-pro-0813',
    'deepseek-v4-flash-0731',
    'mistral-large-4-0',
    'gpt-5.6-sol-max',
    'gpt-6-astra-max',
    'claude-opus-5-5-max-effort',
    'minimax-m3',
    'kimi-k2.6-thinking',
  ),
  fc.stringMatching(/^[a-z][a-z0-9.-]{0,16}$/u),
);

const price = fc
  .integer({ min: 0, max: 100_000 })
  .map((cents) => (cents / 1000).toString());

const row = fc
  .tuple(modelName, price, price, price)
  .map((cells) => cells.join(','));

describe('materializeLiveBenchCosts properties', () => {
  it('emits no cost for a superseded build, and each row is costed on its own whatever its neighbours (fix 81ea945-b)', () => {
    fc.assert(
      fc.property(fc.array(row, { maxLength: 12 }), (rows) => {
        const costs = materializeLiveBenchCosts(
          [HEADER, ...rows].join('\n'),
          context,
        );
        for (const { model } of costs) {
          expect(isSupersededBuild('livebench', model.rawName)).toBe(false);
        }
        // Row order and neighbours never change a row's own records.
        const alone = rows.flatMap((line) =>
          materializeLiveBenchCosts(`${HEADER}\n${line}`, context),
        );
        expect(costs).toEqual(alone);
      }),
      {
        // The bare April builds were mapped to the current models at max.
        examples: [
          [
            [
              'deepseek-v4-flash,0.14,0.28,0.0161',
              'deepseek-v4-pro,0.435,0.87,0.0498',
              'gpt-5.6-sol-max,5,30,0.5070',
            ],
          ],
        ],
      },
    );
  });
});
