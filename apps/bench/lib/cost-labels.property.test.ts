// Regression properties for cost chart labels. Each property names the fix
// commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { SOURCE_NAMES, weightNote } from './cost-labels';

const sourceIdArb = fc.oneof(
  fc.constantFrom(...Object.keys(SOURCE_NAMES)),
  fc.stringMatching(/^[a-z]{2,8}(-[a-z]{2,6})?$/u),
);

const percent = (weight: number) => `${(weight * 100).toFixed(1)}%`;

describe('cost weight note properties', () => {
  it('states the weights the table actually holds: one share "each" when equal, otherwise every source once with its own share (fix 76bd947)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(sourceIdArb, { minLength: 1, maxLength: 10 }),
        fc.boolean(),
        fc.array(fc.integer({ min: 1, max: 9 }), {
          minLength: 10,
          maxLength: 10,
        }),
        (sourceIds, equal, parts) => {
          const raw = sourceIds.map((_, index) => (equal ? 1 : parts[index]!));
          const total = raw.reduce((sum, value) => sum + value, 0);
          const weights = Object.fromEntries(
            sourceIds.map((id, index) => [id, raw[index]! / total]),
          );
          const note = weightNote(weights);
          const shares = new Set(Object.values(weights));
          if (shares.size === 1) {
            expect(note).toBe(
              `Source weights: ${percent(1 / sourceIds.length)} each.`,
            );
            return;
          }
          const listed = note
            .replace(/^Source weights: /u, '')
            .replace(/\.$/u, '')
            .split(' · ');
          expect(listed).toEqual(
            sourceIds.map(
              (id) => `${SOURCE_NAMES[id] ?? id} ${percent(weights[id]!)}`,
            ),
          );
        },
      ),
      {
        examples: [
          // Zapier made seven equal sources; the note still said six at 16.7%.
          [
            [
              'artificial-analysis',
              'livebench',
              'deepswe',
              'frontier-code',
              'arc-prize',
              'vals-ai',
              'zapier-automationbench',
            ],
            true,
            Array.from({ length: 10 }, () => 1),
          ],
        ],
      },
    );
  });
});
