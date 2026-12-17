// Regression properties for generated metadata JSON and refresh report
// baselines. Each property names the fix commit it guards; docs/testing/regression-properties.md maps every fix.
import { join } from 'node:path';

import fc from 'fast-check';
import { check, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';

import {
  formatMetadataJson,
  getWorkspaceRoot,
  previousSnapshotValue,
  snapshotDeltaMarkdown,
} from './refresh-utils.js';

const SOURCE = join(getWorkspaceRoot(), 'data', 'sources', 'test');

/** Metadata-shaped values: nested records and arrays of short and long strings. */
const metadata = fc.letrec((tie) => ({
  value: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc.string({ maxLength: 30 }),
    fc.string({ unit: 'grapheme', maxLength: 12 }),
    fc.integer(),
    fc.double({ noNaN: true, noDefaultInfinity: true }),
    fc.boolean(),
    fc.constant(null),
    fc.array(fc.stringMatching(/^[a-z0-9-]{1,24}$/u), { maxLength: 12 }),
    fc.array(tie('value'), { maxLength: 4 }),
    fc.dictionary(
      fc.oneof(
        fc.stringMatching(/^[a-zA-Z]{1,16}$/u),
        fc.string({ maxLength: 8 }),
      ),
      tie('value'),
      { maxKeys: 4 },
    ),
  ),
})).value;

describe('formatMetadataJson properties', () => {
  it('emits JSON that Prettier accepts, that parses back to the value and that formats to itself (fix b863f91)', async () => {
    await fc.assert(
      fc.asyncProperty(
        metadata,
        fc.constantFrom('manifest.json', 'evidence-index.json'),
        async (value, file) => {
          const path = join(SOURCE, file);
          const output = await formatMetadataJson(value, path);
          expect(JSON.parse(output)).toEqual(JSON.parse(JSON.stringify(value)));
          expect(
            await check(output, {
              ...(await resolveConfig(path)),
              filepath: path,
              parser: 'json',
            }),
          ).toBe(true);
          expect(await formatMetadataJson(JSON.parse(output), path)).toBe(
            output,
          );
        },
      ),
      {
        // The hand-rolled formatter compacted only three manifest keys, so
        // any other short array (here supersededExportNames) failed Prettier.
        examples: [
          [
            [
              {
                metadata: {
                  supersededExportNames: [
                    'deepseek-v4-flash',
                    'deepseek-v4-pro',
                  ],
                },
                requestUrl: 'https://example.com/export.csv',
              },
            ],
            'evidence-index.json',
          ],
          [
            {
              accessMethods: ['EXPORT', 'DOM'],
              benchmarkIds: [
                'aime',
                'chess-puzzles',
                'epoch-capabilities-index',
                'frontiermath',
                'frontiermath-tier-4',
                'gpqa-diamond',
                'math-level-5',
                'simpleqa-verified',
                'swe-bench',
              ],
              fallbackMethods: ['VISUAL'],
            },
            'manifest.json',
          ],
        ],
      },
    );
  });
});

describe('previousSnapshotValue properties', () => {
  /** Labels that share prefixes, as report rows do. */
  const LABELS = [
    'Candidate rows',
    'Candidate rows excluded',
    'Costs',
    'Cost records',
    'Leaderboard rows parsed',
  ];
  const deltaRows = fc.uniqueArray(
    fc.record({
      label: fc.constantFrom(...LABELS),
      previous: fc.nat({ max: 5000 }),
      refreshed: fc.nat({ max: 5000 }),
    }),
    { maxLength: LABELS.length, selector: ({ label }) => label },
  );
  /** Pad every table cell as a Markdown formatter aligning columns would. */
  const padded = (report: string, pads: readonly number[]) =>
    report
      .split('\n')
      .map((line, row) =>
        line.startsWith('|')
          ? line
              .split('|')
              .map((cell, column) =>
                column === 0 || cell === ''
                  ? cell
                  : ` ${cell.trim()}${' '.repeat(pads[(row + column) % pads.length] ?? 0)} `,
              )
              .join('|')
          : line,
      )
      .join('\n');

  it('reads back the Refreshed value the previous run wrote for a label, zero included, whatever the padding or neighbouring rows, and the fallback otherwise (fix e36be82-b)', () => {
    fc.assert(
      fc.property(
        deltaRows,
        // The same labels in a two-column count table of the same report.
        fc.array(fc.tuple(fc.constantFrom(...LABELS), fc.nat({ max: 5000 })), {
          maxLength: 3,
        }),
        fc.array(fc.nat({ max: 6 }), { minLength: 1, maxLength: 5 }),
        fc.constantFrom(...LABELS),
        fc.integer({ min: -1, max: 99 }),
        (rows, counts, pads, label, fallback) => {
          const report = padded(
            [
              '| Check | Count |',
              '|---|---:|',
              ...counts.map(([name, count]) => `| ${name} | ${count} |`),
              '',
              snapshotDeltaMarkdown(rows),
            ].join('\n'),
            pads,
          );
          const row = rows.find((entry) => entry.label === label);
          expect(previousSnapshotValue(report, label, fallback)).toBe(
            row === undefined ? fallback : row.refreshed,
          );
        },
      ),
      {
        // The Previous column was read: the baseline was two runs stale.
        examples: [
          [
            [{ label: 'Candidate rows', previous: 1223, refreshed: 1167 }],
            [],
            [0],
            'Candidate rows',
            0,
          ],
        ],
      },
    );
  });
});
