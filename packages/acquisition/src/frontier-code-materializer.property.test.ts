// Regression properties for the FrontierCode materializer. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  materializeFrontierCode20,
  type MaterializeFrontierCode20Context,
} from './frontier-code-materializer.js';
import { LEGAL_SOURCE_EFFORTS, slugify } from './materializer-utils.js';

const names = [
  'Claude Opus 5',
  'Claude Fable 5',
  'GPT-5.6 Sol',
  'Claude Opus 4.8',
  'GPT-5.5',
  'Grok 4.5',
  'Claude Sonnet 5',
  'GPT-5.6 Terra',
  'GPT-5.6 Luna',
  'Kimi K3',
];
const subject = names[0]!;

const topTenHtml = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'Dataset',
  '@graph': [
    {
      '@type': 'ItemList',
      name: 'FrontierCode 2.0 Leaderboard',
      itemListElement: names.map((name, index) => ({
        position: index + 1,
        name,
        description: `Score ${(100 - index).toFixed(1)}%`,
      })),
    },
  ],
})}</script>`;

const payloadWith = (subjectKeys: readonly string[]) => {
  const keysOf = (name: string) => (name === subject ? subjectKeys : ['high']);
  return JSON.stringify({
    models: names,
    harness: Object.fromEntries(names.map((name) => [name, 'test-harness'])),
    efforts: Object.fromEntries(names.map((name) => [name, keysOf(name)])),
    data: Object.fromEntries(
      names.map((name, index) => [
        name,
        Object.fromEntries(
          keysOf(name).map((key, keyIndex) => [
            key,
            {
              main: {
                new_score: (100 - index - keyIndex) / 100,
                correct: 0.5,
                cost: 1.5,
              },
            },
          ]),
        ),
      ]),
    ),
  });
};

const context = (rows: number): MaterializeFrontierCode20Context => ({
  dataEvidenceId: `sha256:${'c'.repeat(64)}`,
  pageEvidenceId: `sha256:${'b'.repeat(64)}`,
  observedAt: '2026-10-28T00:00:00.000Z',
  visualBestRowCount: 10,
  visualAllRowCount: rows,
  visualTopTenMatched: true,
  hiddenModels: [],
});

/** Effort keys as FrontierCode might publish them, tiers and otherwise. */
const effortKey = fc.oneof(
  fc.constantFrom('low', 'medium', 'high', 'xhigh', 'max', 'minimal', 'none'),
  fc.constantFrom('na', 'n/a', 'default', 'auto', 'thinking'),
  fc.integer({ min: 1, max: 99 }).map((n) => `0.${String(n).padStart(2, '0')}`),
  fc.stringMatching(/^[a-z][a-z0-9]{0,7}$/u),
);

const closedSet = new Set([...LEGAL_SOURCE_EFFORTS, 'minimal']);

describe('FrontierCode materializer properties', () => {
  it('files only policy tiers as effort and keeps every raw key in provenance (fix 5dede77-c)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(effortKey, {
          minLength: 1,
          maxLength: 4,
          selector: (key) => slugify(key),
        }),
        (keys) => {
          const result = materializeFrontierCode20(
            payloadWith(keys),
            topTenHtml,
            context(names.length - 1 + keys.length),
          );
          const rows = result.candidates.filter(
            ({ model }) => model.rawName === subject,
          );
          expect(rows).toHaveLength(keys.length);
          for (const { profile, model } of rows) {
            expect(
              profile.effort === null || closedSet.has(profile.effort),
            ).toBe(true);
            if (profile.effort === null) expect(model.profileId).toBeNull();
          }
          const locators = JSON.stringify(
            rows.map(({ provenance }) => provenance),
          );
          for (const key of keys) {
            expect(locators).toContain(
              JSON.stringify(JSON.stringify(key)).slice(1, -1),
            );
          }
        },
      ),
      // The sampling key that became profile thinking-machines-inkling-0-99.
      { examples: [[['0.99', 'na']]] },
    );
  });
});
