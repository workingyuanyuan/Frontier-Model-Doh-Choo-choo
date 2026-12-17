// Regression properties for the published agent files. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { productFixture } from '../test/fixture';
import { presetMarkdown, projectPresets } from './agent-surfaces';
import type { PresetProjection } from './preset-projection';

const template = projectPresets(productFixture, {
  'terminal-bench-2-1': 'coding',
  frontiermath: 'reasoning',
})[0]!;
const rowTemplate = template.leaderboard[0]!;

const rankArb = fc.option(fc.integer({ min: 1, max: 40 }), { nil: null });

const projectionArb: fc.Arbitrary<PresetProjection> = fc
  .record({
    family: fc.constantFrom(
      'aa-frontier' as const,
      'coverage' as const,
      'decision' as const,
    ),
    ranks: fc.array(fc.tuple(rankArb, rankArb), { maxLength: 6 }),
  })
  .map(({ family, ranks }) => ({
    ...template,
    preset: { ...template.preset, family },
    leaderboard: ranks.map(
      ([frontierWindowRank, decisionWindowRank], index) => ({
        ...rowTemplate,
        modelId: `m${index}`,
        modelName: `Model ${index}`,
        profileId: `m${index}-max`,
        frontierWindowRank,
        decisionWindowRank,
      }),
    ),
  }));

/** Header and data rows of the leaderboard table, split into cells. */
const leaderboardTable = (markdown: string): string[][] =>
  markdown
    .slice(markdown.indexOf('## Leaderboard'))
    .split('\n\n')
    .find((block) => block.startsWith('|'))!
    .split('\n')
    .filter((_, index) => index !== 1)
    .map((row) => row.split(' | ').map((cell) => cell.replace(/^\| /, '')));

describe('published agent file properties', () => {
  it("prints each row's place in its own family's window: Decision # for decision presets, Frontier # otherwise (fix df90340-a)", () => {
    fc.assert(
      fc.property(projectionArb, (projection) => {
        const decision = projection.preset.family === 'decision';
        const [header, ...rows] = leaderboardTable(
          presetMarkdown(projection, [projection]),
        );
        expect(header![2]).toBe(decision ? 'Decision #' : 'Frontier #');
        expect(rows.map((cells) => cells[2])).toEqual(
          projection.leaderboard.map((row) => {
            const rank = decision
              ? row.decisionWindowRank
              : row.frontierWindowRank;
            return rank === null ? 'N/A' : String(rank);
          }),
        );
      }),
      {
        examples: [
          [
            {
              ...template,
              preset: { ...template.preset, family: 'decision' },
              leaderboard: [
                {
                  ...rowTemplate,
                  frontierWindowRank: null,
                  decisionWindowRank: 3,
                },
              ],
            },
          ],
        ],
      },
    );
  });
});
