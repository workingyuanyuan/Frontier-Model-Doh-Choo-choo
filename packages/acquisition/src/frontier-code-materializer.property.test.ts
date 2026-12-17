// Regression properties for the FrontierCode materializer. Each property names
// the fix commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import { createHash } from 'node:crypto';

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  FRONTIER_CODE_DATA_URL,
  acquireFrontierCode11Export,
  materializeFrontierCode11,
  materializeFrontierCode20,
  type MaterializeFrontierCode20Context,
} from './frontier-code-materializer.js';
import { HttpStatusError } from './source-processing.js';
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

/** A FrontierCode 1.1 export: per model, its effort keys and Main costs. */
type V11Model = { keys: readonly string[]; costs: readonly boolean[] };
const v11Payload = (models: ReadonlyMap<string, V11Model>) => {
  const entries = [...models];
  return JSON.stringify({
    v1_1: {
      models: entries.map(([name]) => name),
      harness: Object.fromEntries(entries.map(([name]) => [name, 'harness'])),
      efforts: Object.fromEntries(
        entries.map(([name, { keys }]) => [name, keys]),
      ),
      data: Object.fromEntries(
        entries.map(([name, { keys, costs }]) => [
          name,
          Object.fromEntries(
            keys.map((key, index) => [
              key,
              {
                main: {
                  new_score: (index + 1) / 10,
                  cost: costs[index] ? index + 0.5 : null,
                },
              },
            ]),
          ),
        ]),
      ),
    },
  });
};

describe('FrontierCode 1.1 preservation properties', () => {
  const SUBJECTS = ['GPT-5.6 Terra', 'Mistral Large 4 Preview', 'Zzq Unlisted'];
  const OTHERS: ReadonlyArray<readonly [string, V11Model]> = [
    ['Claude Opus 5', { keys: ['high'], costs: [true] }],
    ['Kimi K3', { keys: ['none'], costs: [true] }],
  ];
  const KEYS = ['high', 'none', 'low', 'max', 'na'];
  const old = {
    dataEvidenceId: `sha256:${'d'.repeat(64)}`,
    observedAt: '2026-10-27T00:00:00.000Z',
  };
  const now = {
    dataEvidenceId: `sha256:${'a'.repeat(64)}`,
    observedAt: '2026-10-28T00:00:00.000Z',
  };

  /** The previous export's keys for the subject, and what today's keeps. */
  const scenario = fc
    .tuple(
      fc.constantFrom(...SUBJECTS),
      fc.uniqueArray(fc.constantFrom(...KEYS), { minLength: 1, maxLength: 4 }),
    )
    .chain(([subject, keys]) =>
      fc.record({
        subject: fc.constant(subject),
        before: fc.constant(keys),
        // null: the export dropped the model.
        after: fc.option(
          fc.subarray(keys, { minLength: 1 }).chain((kept) =>
            fc.record({
              keys: fc.constant(kept),
              costs: fc.array(fc.boolean(), {
                minLength: kept.length,
                maxLength: kept.length,
              }),
            }),
          ),
        ),
        staleRows: fc.boolean(),
      }),
    );

  /** As if captured before the catalog knew the model and before `none`
   * meant non-reasoning. */
  const stale = <
    T extends {
      model: { canonicalModelId: string | null; profileId: string | null };
      profile: { effort: string | null };
    },
  >(
    row: T,
  ): T => ({
    ...row,
    model: { ...row.model, canonicalModelId: null, profileId: null },
    profile: { ...row.profile, effort: null },
  });

  /** The export's effort key a row was read from, as its locator names it. */
  const rawKeyOf = (row: {
    provenance: Record<string, { locator: string } | undefined>;
  }): string => {
    const locator = Object.values(row.provenance).find((entry) =>
      entry?.locator.includes('.main.'),
    )!.locator;
    return JSON.parse(
      /\]\[("(?:[^"\\]|\\.)*")\]\.main\./u.exec(locator)![1]!,
    ) as string;
  };

  it('gives every preserved row the identity and effort a fresh row would get, whatever identity it was stored with, keeping score, cost and evidence (fix 55c0f7d-b)', () => {
    fc.assert(
      fc.property(scenario, ({ subject, before, after, staleRows }) => {
        const exportOf = (model: V11Model | null) =>
          v11Payload(
            new Map([
              ...OTHERS,
              ...(model === null ? [] : [[subject, model] as const]),
            ]),
          );
        const fullModel = { keys: before, costs: before.map(() => true) };
        const previous = materializeFrontierCode11(exportOf(fullModel), old, {
          candidates: [],
          costs: [],
        });
        const stored = staleRows
          ? {
              candidates: previous.candidates.map(stale),
              costs: previous.costs.map(stale),
            }
          : previous;
        const today = exportOf(after);
        const result = materializeFrontierCode11(today, now, stored);

        // The identity a row was stored with never matters.
        const fromFresh = materializeFrontierCode11(today, now, previous);
        expect(result.candidates).toEqual(fromFresh.candidates);
        expect(result.costs).toEqual(fromFresh.costs);

        // A dropped model's rows are exactly its fresh rows from the export
        // they came from.
        const ofSubject = <T extends { model: { rawName: string } }>(
          rows: readonly T[],
        ) => rows.filter(({ model }) => model.rawName === subject);
        if (after === null) {
          expect(ofSubject(result.candidates)).toEqual(
            ofSubject(previous.candidates),
          );
          expect(ofSubject(result.costs)).toEqual(ofSubject(previous.costs));
        } else {
          // Every configuration the previous export scored and priced keeps
          // a score and a cost: today's value where the export still
          // publishes it, otherwise the stored one.
          const byKey = <
            T extends {
              model: { rawName: string };
              provenance: Record<string, { locator: string } | undefined>;
            },
          >(
            rows: readonly T[],
            value: (row: T) => number | null,
          ) =>
            new Map(ofSubject(rows).map((row) => [rawKeyOf(row), value(row)]));
          const scores = byKey(result.candidates, (row) => row.rawScore);
          const costs = byKey(result.costs, (row) => row.cost);
          before.forEach((key, index) => {
            const today = after.keys.indexOf(key);
            expect(scores.get(key)).toBe(
              today === -1 ? (index + 1) / 10 : (today + 1) / 10,
            );
            expect(costs.get(key)).toBe(
              today !== -1 && after.costs[today] ? today + 0.5 : index + 0.5,
            );
          });
          expect([...scores.keys()].toSorted()).toEqual(before.toSorted());
          expect([...costs.keys()].toSorted()).toEqual(before.toSorted());
        }

        // A score and a cost of one configuration always share identity.
        const configuration = (id: string) => id.split(':').at(-1)!;
        const scores = new Map(
          result.candidates.map((row) => [configuration(row.id), row]),
        );
        for (const cost of result.costs) {
          const score = scores.get(configuration(cost.id));
          expect(cost.profile.effort).toBe(score!.profile.effort);
          expect(cost.model).toEqual(score!.model);
        }
      }),
      {
        // The `none` row captured before it meant non-reasoning stayed null,
        // and a model registered later never reached its preserved rows.
        examples: [
          [
            {
              subject: 'Mistral Large 4 Preview',
              before: ['high', 'none'],
              after: null,
              staleRows: true,
            },
          ],
          // The export keeps only `none`, without its cost.
          [
            {
              subject: 'GPT-5.6 Terra',
              before: ['high', 'none'],
              after: { keys: ['none'], costs: [false] },
              staleRows: false,
            },
          ],
        ],
      },
    );
  });
});

describe('acquireFrontierCode11Export properties', () => {
  const OTHER_URL = 'https://example.test/other.json';
  const hash = (bytes: Uint8Array) =>
    `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

  const capture = fc.record({
    url: fc.constantFrom(FRONTIER_CODE_DATA_URL, OTHER_URL),
    day: fc.integer({ min: 1, max: 28 }),
    content: fc.stringMatching(/^[a-z]{1,8}$/u),
    tampered: fc.boolean(),
  });
  const outcome = fc.oneof(
    fc.constant({ kind: 'ok' as const }),
    fc
      .integer({ min: 100, max: 599 })
      .map((status) => ({ kind: 'http' as const, status })),
    fc
      .constantFrom(404, 410)
      .map((status) => ({ kind: 'http' as const, status })),
    fc.constant({ kind: 'network' as const }),
  );

  it('reuses the newest intact saved 1.1 capture exactly when the export answers 404 or 410, and passes every other outcome through (fix af3b7e4)', async () => {
    await fc.assert(
      fc.asyncProperty(
        outcome,
        fc.uniqueArray(capture, { maxLength: 5, selector: ({ day }) => day }),
        async (result, captures) => {
          const saved = captures.map(({ url, day, content }, index) => ({
            id: `capture-${index}`,
            requestUrl: url,
            retrievedAt: `2026-10-${String(day).padStart(2, '0')}T00:00:00.000Z`,
            artifactPath: `artifact-${index}`,
            sha256: hash(new TextEncoder().encode(content)),
          }));
          const read = async (path: string) => {
            const index = Number(path.split('-')[1]);
            const { content, tampered } = captures[index]!;
            return new TextEncoder().encode(tampered ? `${content}!` : content);
          };
          const fresh = {
            bytes: new Uint8Array([1]),
            evidence: { ...saved[0]!, id: 'fresh' },
          };
          const run = acquireFrontierCode11Export(
            async () => {
              if (result.kind === 'ok') return fresh;
              if (result.kind === 'http')
                throw new HttpStatusError(
                  `HTTP ${result.status}`,
                  result.status,
                );
              throw new Error('socket hang up');
            },
            saved,
            read,
          );
          const newest = saved
            .map((record, index) => ({ record, index }))
            .filter(
              ({ record }) => record.requestUrl === FRONTIER_CODE_DATA_URL,
            )
            .toSorted((a, b) =>
              b.record.retrievedAt.localeCompare(a.record.retrievedAt),
            )[0];
          if (result.kind === 'ok') {
            expect(await run).toEqual({ ...fresh, goneStatus: null });
          } else if (
            result.kind === 'http' &&
            [404, 410].includes(result.status) &&
            newest !== undefined &&
            !captures[newest.index]!.tampered
          ) {
            const reused = await run;
            expect(reused.goneStatus).toBe(result.status);
            expect(reused.evidence).toBe(newest.record);
            expect(hash(reused.bytes)).toBe(newest.record.sha256);
          } else {
            await expect(run).rejects.toThrow();
          }
        },
      ),
      {
        // A 404 on the 1.1 export aborted the refresh, blocking 2.0 too.
        examples: [
          [
            { kind: 'http', status: 404 },
            [
              {
                url: FRONTIER_CODE_DATA_URL,
                day: 2,
                content: 'abc',
                tampered: false,
              },
            ],
          ],
        ],
      },
    );
  });
});
