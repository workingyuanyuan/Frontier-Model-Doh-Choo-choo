// Regression properties for the source change monitor. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import { type CandidateResult } from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { compareSnapshots, summarizeSource } from './source-change-monitor.js';

const DATE = '2026-10-24T00:00:00.000Z';

/** The profile fields the monitor compares, in its tuple order. */
const profile = fc.record({
  rawName: fc.constantFrom('Model A', 'Model A (High)'),
  effort: fc.constantFrom(null, 'high', 'max'),
  thinking: fc.constantFrom(null, 'reasoning'),
  harness: fc.constantFrom(null, 'Claude Code'),
  tools: fc.constantFrom(null, 'web'),
  quantization: fc.constantFrom(null, 'fp8'),
  attempts: fc.constantFrom(null, 1, 5),
  contextWindowTokens: fc.constantFrom(null, 32_000, 1_000_000),
});
type Profile = typeof profile extends fc.Arbitrary<infer T> ? T : never;

/** Only the fields summarizeSource reads are realistic. */
const row = ({ rawName, ...fields }: Profile) =>
  ({
    benchmarkId: 'chartography',
    benchmarkVersion: 'v1',
    metric: { id: 'pass-at-1', unit: 'percent', higherIsBetter: true },
    sourceUrl: 'https://example.test/board',
    model: { rawName, canonicalModelId: 'model-a', profileId: null },
    profile: fields,
    inclusion: 'INCLUDED',
    observedAt: DATE,
  }) as unknown as CandidateResult;

const lost = (before: Profile, after: Profile) =>
  compareSnapshots(
    summarizeSource('source', [row(before)], DATE),
    summarizeSource('source', [row(after)], DATE),
  ).some(({ kind }) => kind === 'profiles-lost');

describe('compareSnapshots profile properties', () => {
  it('reports a profile lost only when a compared field changes or both context windows are known and differ, in either direction (fix 8573fe4-b)', () => {
    fc.assert(
      fc.property(profile, profile, fc.boolean(), (before, other, sameHead) => {
        // Half the time only the context window may differ.
        const after = sameHead
          ? { ...before, contextWindowTokens: other.contextWindowTokens }
          : other;
        const { contextWindowTokens: w1, ...head1 } = before;
        const { contextWindowTokens: w2, ...head2 } = after;
        const windowsConflict = w1 !== null && w2 !== null && w1 !== w2;
        const expected =
          JSON.stringify(head1) !== JSON.stringify(head2) || windowsConflict;
        expect(lost(before, after)).toBe(expected);
        expect(lost(after, before)).toBe(expected);
      }),
      {
        // AA filled in a context window: reported as a lost profile.
        examples: [
          [
            {
              rawName: 'Model A',
              effort: 'high',
              thinking: null,
              harness: null,
              tools: null,
              quantization: null,
              attempts: null,
              contextWindowTokens: null,
            },
            {
              rawName: 'Model A',
              effort: 'high',
              thinking: null,
              harness: null,
              tools: null,
              quantization: null,
              attempts: null,
              contextWindowTokens: 1_000_000,
            },
            true,
          ],
        ],
      },
    );
  });
});
