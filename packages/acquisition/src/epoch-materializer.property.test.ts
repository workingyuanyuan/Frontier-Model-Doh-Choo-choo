// Regression properties for Epoch version decoding. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { decodeVersionSuffix } from './epoch-materializer.js';

/** Every suffix Epoch uses for a tier, and the effort it declares. */
const DECLARED_SUFFIXES: Readonly<Record<string, string>> = {
  none: 'non-reasoning',
  minimal: 'minimal',
  low: 'low',
  medium: 'medium',
  high: 'high',
  xhigh: 'xhigh',
  max: 'max',
  promax: 'max',
};

/** Version prefixes: may hold dashes, dots, digits and earlier `_` parts. */
const prefix = fc.stringMatching(
  /^[a-z0-9][a-z0-9.-]{0,16}(_[a-z0-9.-]{1,8})?$/u,
);

describe('decodeVersionSuffix properties', () => {
  it('files every suffix Epoch declares, in any case, from the last `_` part alone (fix 6b10d40)', () => {
    fc.assert(
      fc.property(
        prefix,
        fc
          .constantFrom(...Object.keys(DECLARED_SUFFIXES))
          .chain((suffix) =>
            fc.tuple(fc.constant(suffix), fc.mixedCase(fc.constant(suffix))),
          ),
        (base, [suffix, written]) => {
          expect(decodeVersionSuffix(`${base}_${written}`).effort).toBe(
            DECLARED_SUFFIXES[suffix],
          );
        },
      ),
      {
        // `_none` was left null and then inferred as max (Sol Chess 7.00
        // replaced 55.00); `_minimal` was inferred as high.
        examples: [
          ['gpt-5.6-sol', ['none', 'none']],
          ['gemini-3.6-flash', ['minimal', 'minimal']],
        ],
      },
    );
  });

  it('leaves token budgets, unknown and bare versions unlabelled for inference', () => {
    fc.assert(
      fc.property(
        prefix,
        fc.oneof(
          fc.stringMatching(/^[0-9]{1,6}[KkMm]?$/u).map((s) => `_${s}`),
          fc.mixedCase(fc.constant('_unknown')),
          fc.constant(''),
        ),
        (base, suffix) => {
          fc.pre(!base.includes('_') || suffix !== '');
          expect(decodeVersionSuffix(`${base}${suffix}`).effort).toBeNull();
        },
      ),
    );
  });
});
