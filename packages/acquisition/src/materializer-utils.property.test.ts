// Regression properties for the shared effort helpers. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  LEGAL_SOURCE_EFFORTS,
  normalizeSourceEffort,
  parseEffort,
} from './materializer-utils.js';

const TIERS = ['low', 'medium', 'high', 'xhigh', 'max', 'minimal'] as const;
type Tier = (typeof TIERS)[number];

/** Every word a source uses for a tier or for reasoning off, lower-cased. */
const EFFORT_WORDS = new Set([...TIERS, 'nonreasoning', 'none', 'effort']);

/** A tier as sources spell it: any case, optionally with an "Effort" suffix. */
const tierText = (tier: Tier) =>
  fc
    .tuple(
      fc.mixedCase(fc.constant(tier)),
      fc.constantFrom('', ' Effort', ' effort', '_effort', '  Effort'),
    )
    .map(([word, suffix]) => `${word}${suffix}`);

const nonReasoningText = fc.constantFrom(
  'Non-reasoning',
  'non-reasoning',
  'Non reasoning',
  'non_reasoning',
  'nonreasoning',
  'NON-REASONING',
);

/** A segment that names neither a tier nor reasoning off. */
const noiseText = fc.oneof(
  fc.constantFrom(
    'Adaptive Reasoning',
    'Reasoning',
    'Opus 4.8 Fallback',
    'Preview',
    'Thinking',
    '32K',
  ),
  fc
    .stringMatching(/^[A-Z][a-z]{1,8}( [0-9]{1,2})?$/u)
    .filter(
      (word) =>
        !EFFORT_WORDS.has(word.toLowerCase().replace(/[^a-z]/gu, '')) &&
        !EFFORT_WORDS.has(word.toLowerCase().split(' ')[0]!),
    ),
);

type Segment =
  | { kind: 'tier'; tier: Tier; text: string }
  | { kind: 'non-reasoning'; text: string }
  | { kind: 'noise'; text: string };

const segment: fc.Arbitrary<Segment> = fc.oneof(
  fc
    .constantFrom(...TIERS)
    .chain((tier) =>
      tierText(tier).map((text) => ({ kind: 'tier' as const, tier, text })),
    ),
  nonReasoningText.map((text) => ({ kind: 'non-reasoning' as const, text })),
  noiseText.map((text) => ({ kind: 'noise' as const, text })),
);

const separator = fc.constantFrom(',', ', ', ' , ', ',  ');

/** A parenthetical such as `(Adaptive Reasoning, Max Effort)`. */
const parenthetical = fc
  .tuple(fc.array(segment, { minLength: 1, maxLength: 4 }), separator)
  .map(([segments, sep]) => ({
    segments,
    text: `(${segments.map(({ text }) => text).join(sep)})`,
  }));

/** Model-name text with no parentheses. */
const bareText = fc.oneof(
  fc.constantFrom('Claude Sonnet 5', 'DeepSeek V4 Pro', 'GPT-5.6 Sol', ''),
  fc.stringMatching(/^[A-Za-z0-9][A-Za-z0-9 .-]{0,20}$/u),
);

const effortName = fc
  .tuple(bareText, fc.array(parenthetical, { maxLength: 3 }), bareText)
  .map(([base, parentheticals, trailer]) => ({
    segments: parentheticals.flatMap(({ segments }) => segments),
    name: [base, ...parentheticals.map(({ text }) => text), trailer]
      .filter((part) => part.length > 0)
      .join(' '),
  }));

/** Reference reading of SPEC §4.4: non-reasoning wins, else the first tier. */
const expectedEffort = (segments: readonly Segment[]): string | null => {
  if (segments.some(({ kind }) => kind === 'non-reasoning')) {
    return 'non-reasoning';
  }
  const first = segments.find(
    (s): s is Extract<Segment, { kind: 'tier' }> => s.kind === 'tier',
  );
  if (!first) return null;
  return first.tier === 'minimal' ? 'low' : first.tier;
};

describe('parseEffort properties', () => {
  it('reads every comma-separated segment: non-reasoning wins, else the first tier, noise ignored (fix 30a9927)', () => {
    fc.assert(
      fc.property(effortName, ({ name, segments }) => {
        expect(parseEffort(name)).toBe(expectedEffort(segments));
      }),
      {
        // The names that parsed to null before the fix and were inferred as max.
        examples: [
          [
            {
              name: 'Claude Sonnet 5 (Non-reasoning, High Effort)',
              segments: [
                { kind: 'non-reasoning', text: 'Non-reasoning' },
                { kind: 'tier', tier: 'high', text: 'High Effort' },
              ],
            },
          ],
          [
            {
              name: 'Claude Fable 5 (Adaptive Reasoning, Max Effort, Opus 4.8 Fallback)',
              segments: [
                { kind: 'noise', text: 'Adaptive Reasoning' },
                { kind: 'tier', tier: 'max', text: 'Max Effort' },
                { kind: 'noise', text: 'Opus 4.8 Fallback' },
              ],
            },
          ],
        ],
      },
    );
  });
});

describe('normalizeSourceEffort properties', () => {
  const closedSet = new Set([...LEGAL_SOURCE_EFFORTS, 'minimal']);

  it('never returns a value outside the policy tiers, whatever the source key (fix 5dede77-c)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.string({ unit: 'grapheme' }),
          fc.double().map(String),
        ),
        (raw) => {
          const effort = normalizeSourceEffort(raw);
          expect(effort === null || closedSet.has(effort)).toBe(true);
        },
      ),
      { examples: [['0.99'], ['na'], ['none']] },
    );
  });
});
