// Regression properties for the effort-inference report sections. Each
// property names the fix commit it guards; docs/testing/regression-properties.md
// maps every fix.
import {
  ProfilePolicySchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import profilePolicy from '../../../data/mappings/profile-policy.json';

import { renderWhitelistEffortInferenceSections } from './effort-inference-report.js';

const policy = ProfilePolicySchema.parse(profilePolicy);
const SOURCES = [
  'artificial-analysis',
  'livebench',
  'deepswe',
  'frontier-code',
  'epoch-ai',
  'arc-prize',
  'vals',
];
const COMPARISON_ONLY = 'comparison-only-bench';

/** One source's row for the one model, as inference reads it. */
const sourceRow = fc.option(
  fc.record({
    effort: fc.constantFrom(null, 'low', 'high', 'max'),
    benchmarkId: fc.constantFrom('bench', 'bench', COMPARISON_ONLY),
  }),
);

const candidate = (
  sourceId: string,
  row: { effort: string | null; benchmarkId: string },
) =>
  ({
    id: `${sourceId}:${row.benchmarkId}:model-m`,
    sourceId,
    benchmarkId: row.benchmarkId,
    inclusion: 'INCLUDED',
    model: {
      rawName: 'Model M',
      canonicalModelId: 'lab-model-m',
      profileId: null,
    },
    profile: { effort: row.effort },
  }) as unknown as CandidateResult;

describe('renderWhitelistEffortInferenceSections properties', () => {
  it('reports exactly the whitelisted sources and infers only from their rows, whichever sources the whitelist names (fix 2455f0a-a)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.shuffledSubarray(SOURCES, { minLength: 1 }),
        fc.array(sourceRow, {
          minLength: SOURCES.length,
          maxLength: SOURCES.length,
        }),
        async (whitelist, rows) => {
          const bySource = new Map(
            SOURCES.map((sourceId, index) => [
              sourceId,
              rows[index] ? [candidate(sourceId, rows[index])] : [],
            ]),
          );
          const read: string[] = [];
          const sections = await renderWhitelistEffortInferenceSections(
            { schemaVersion: 'sources-config-v1', whitelist },
            async (sourceId) => {
              read.push(sourceId);
              return bySource.get(sourceId)!;
            },
            new Set([COMPARISON_ONLY]),
            policy,
          );
          expect([...sections.keys()]).toEqual(whitelist);
          expect(read.toSorted()).toEqual(whitelist.toSorted());

          const voters = whitelist.filter((sourceId) => {
            const row = rows[SOURCES.indexOf(sourceId)];
            return (
              row && row.effort !== null && row.benchmarkId !== COMPARISON_ONLY
            );
          });
          for (const [sourceId, section] of sections) {
            // A section lists only its own rows, and cites as basis only
            // rows of the inference pool.
            const tableRows = section
              .split('\n')
              .filter((text) => text.startsWith('| ') && text.includes('`'))
              .map((text) => text.split('|').map((cell) => cell.trim()));
            for (const cells of tableRows) {
              expect(cells[2]!.startsWith(`\`${sourceId}:`)).toBe(true);
              const basis = cells[6]!;
              if (basis === '—') continue;
              expect(whitelist.some((id) => basis.startsWith(`${id}:`))).toBe(
                true,
              );
              expect(basis).not.toContain(`:${COMPARISON_ONLY}:`);
            }
            // An unlabelled row is inferred from another whitelisted source
            // whenever one published a tier for the model.
            const own = rows[SOURCES.indexOf(sourceId)];
            if (own && own.effort === null) {
              const line = section
                .split('\n')
                .find((text) =>
                  text.includes(`\`${sourceId}:${own.benchmarkId}:`),
                );
              const basis = line?.split('|')[5]?.trim();
              const others = voters.filter((voter) => voter !== sourceId);
              if (others.length > 0) expect(others).toContain(basis);
              else expect(basis).toBe('—');
            }
          }
        },
      ),
      {
        // epoch-ai joined the whitelist but the report still read four
        // hardcoded sources, so its tier never reached the explanations.
        examples: [
          [
            ['livebench', 'epoch-ai'],
            [
              null,
              { effort: null, benchmarkId: 'bench' },
              null,
              null,
              { effort: 'high', benchmarkId: 'bench' },
              null,
              null,
            ],
          ],
        ],
      },
    );
  });
});
