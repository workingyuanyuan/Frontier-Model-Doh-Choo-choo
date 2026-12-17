// Regression properties for the shared effort helpers. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  LEGAL_SOURCE_EFFORTS,
  currentBuildCanonicalId,
  isSupersededBuild,
  normalizeSourceEffort,
  parseEffort,
  resolveCatalogModel,
  resolveModel,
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

describe('superseded build properties', () => {
  // The reviewed LiveBench lists: prefix entries also cover configuration
  // suffixes; exact entries cover the bare name only.
  const PREFIX_ENTRIES = ['deepseek-v4-pro', 'deepseek-v4-flash'];
  const EXACT_ENTRIES = ['mistral-large-4'];
  const CURRENT_NAMES = ['deepseek-v4-pro-0813', 'deepseek-v4-flash-0731'];
  const SOURCES = [
    'livebench',
    'artificial-analysis',
    'deepswe',
    'frontier-code',
    'epoch-ai',
    'vals',
  ];

  /** Configuration or date suffixes that sources append to a slug. */
  const suffix = fc.oneof(
    fc.constantFrom('high', 'max', 'thinking', 'non-reasoning', '0424'),
    fc.stringMatching(/^[a-z0-9]{1,6}$/u),
  );

  /** A model key, with how the reviewed lists classify it. */
  const key = fc.oneof(
    fc
      .tuple(fc.constantFrom(...PREFIX_ENTRIES), fc.option(suffix, { freq: 2 }))
      .map(([entry, tail]) => (tail === null ? entry : `${entry}-${tail}`)),
    fc
      .tuple(fc.constantFrom(...EXACT_ENTRIES), fc.option(suffix, { freq: 2 }))
      .map(([entry, tail]) => (tail === null ? entry : `${entry}-${tail}`)),
    fc
      .tuple(fc.constantFrom(...CURRENT_NAMES), fc.option(suffix, { freq: 2 }))
      .map(([entry, tail]) => (tail === null ? entry : `${entry}-${tail}`)),
    fc.constantFrom('mistral-large-4-0', 'gpt-5.6-sol-max', 'kimi-k3'),
    fc.stringMatching(/^[a-z0-9][a-z0-9.-]{0,20}$/u),
  );

  /** The same slug as a source might spell it: other separators, any case. */
  const respell = (slugKey: string) =>
    fc
      .tuple(
        fc.constantFrom('-', ' ', '.', '_', ' - ', '/'),
        fc.mixedCase(fc.constant(slugKey)),
      )
      .map(([separator, cased]) => cased.replaceAll('-', separator));

  const source = fc.oneof(
    { arbitrary: fc.constant('livebench'), weight: 3 },
    { arbitrary: fc.constantFrom(...SOURCES), weight: 2 },
    { arbitrary: fc.stringMatching(/^[a-z]{1,10}$/u), weight: 1 },
  );

  it('a superseded build never resolves to a model, and the verdict ignores spelling (fix 3b8b8ff-a)', () => {
    fc.assert(
      fc.property(
        source,
        key.chain((k) => fc.tuple(fc.constant(k), respell(k))),
        (sourceId, [canonicalKey, spelled]) => {
          const superseded = isSupersededBuild(sourceId, canonicalKey);
          expect(isSupersededBuild(sourceId, spelled)).toBe(superseded);
          if (superseded) {
            expect(sourceId).toBe('livebench');
            expect(
              resolveCatalogModel(spelled, sourceId).canonicalModelId,
            ).toBeNull();
          }
        },
      ),
      {
        // LiveBench's bare April builds were merged into the current models.
        examples: [
          ['livebench', ['deepseek-v4-pro', 'DeepSeek V4 Pro']],
          ['livebench', ['deepseek-v4-flash', 'deepseek-v4-flash']],
          ['livebench', ['mistral-large-4', 'Mistral Large 4']],
        ],
      },
    );
  });

  it('a dated current-release name is never superseded and resolves to its canonical model on every source (fix 3b8b8ff-a)', () => {
    fc.assert(
      fc.property(
        source,
        fc.constantFrom(...CURRENT_NAMES).chain(respell),
        fc.constantFrom('', ' (Reasoning, Max Effort)', ' (High)'),
        (sourceId, name, configuration) => {
          const canonical = currentBuildCanonicalId(name);
          expect(canonical).not.toBeNull();
          expect(isSupersededBuild(sourceId, name)).toBe(false);
          expect(resolveCatalogModel(name, sourceId).canonicalModelId).toBe(
            canonical,
          );
          // AA names the current build by its date, with a configuration.
          expect(
            resolveModel(`${name}${configuration}`, 'artificial-analysis')
              .canonicalModelId,
          ).toBe(canonical);
        },
      ),
      {
        // Shares a prefix with the superseded bare LiveBench name.
        examples: [
          ['livebench', 'deepseek-v4-flash-0731', ''],
          [
            'artificial-analysis',
            'DeepSeek V4 Pro 0813',
            ' (Reasoning, Max Effort)',
          ],
        ],
      },
    );
  });

  it('a reviewed entry never swallows a longer model name (fix 3b8b8ff-a)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // A prefix entry continued without a separator is another model.
          fc
            .tuple(
              fc.constantFrom(...PREFIX_ENTRIES),
              fc.stringMatching(/^[a-z0-9][a-z0-9-]{0,6}$/u),
            )
            .map(([entry, tail]) => `${entry}${tail}`),
          // An exact entry with anything appended is a later version.
          fc
            .tuple(fc.constantFrom(...EXACT_ENTRIES), suffix)
            .map(([entry, tail]) => `${entry}-${tail}`),
        ),
        (name) => {
          expect(isSupersededBuild('livebench', name)).toBe(false);
        },
      ),
      { examples: [['deepseek-v4-prox'], ['mistral-large-4-0']] },
    );
  });
});
