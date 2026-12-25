// Regression properties for Epoch version decoding. Each property names the
// fix commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import AdmZip from 'adm-zip';
import { type CandidateResult } from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  EPOCH_DIRECT_FILES,
  EPOCH_LIVE_TASKS,
  decodeVersionSuffix,
  materializeEpoch,
  retainEpochLiveTaskRows,
} from './epoch-materializer.js';
import { resolveModel } from './materializer-utils.js';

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

/** A modern Epoch export: one ECI row, version metadata and direct files. */
const archive = (
  files: Readonly<Record<string, string>>,
  displayNames: ReadonlyArray<readonly [string, string]> = [],
) => {
  const zip = new AdmZip();
  zip.addFile(
    'epoch_capabilities_index/eci_scores.csv',
    Buffer.from(
      'Model,Display name,eci,date\nGPT-6 Astra,GPT-6 Astra,169.23,2026-09-03\n',
    ),
  );
  zip.addFile(
    'model_metadata.csv',
    Buffer.from(
      [
        'model_version,display_name',
        ...displayNames.map((row) => row.join(',')),
      ]
        .join('\n')
        .concat('\n'),
    ),
  );
  for (const [name, text] of Object.entries(files)) {
    zip.addFile(name, Buffer.from(text));
  }
  return zip.toBuffer();
};

const directFile = (rows: ReadonlyArray<readonly [string, number]>) =>
  ['Model version,mean_score', ...rows.map(([v, score]) => `${v},${score}`)]
    .join('\n')
    .concat('\n');

const VERSIONS = [
  'gpt-6-astra_max',
  'gpt-6-astra_high',
  'gpt-6-astra_none',
  'claude-opus-5_32K',
  'kimi-k3_unknown',
  'gpt-5.6-sol_promax',
];

/** The direct file a candidate came from, read from its score locator. */
const fileOf = (row: CandidateResult) =>
  /^([^[]+)\[/u.exec(row.provenance.rawScore?.locator ?? '')?.[1];

describe('materializeEpoch file properties', () => {
  it('files every direct export under its own benchmark ID, with unique candidate IDs, whatever files and versions the export holds (fix 49ca5d8)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.constantFrom(...EPOCH_DIRECT_FILES.map((f) => f.name)),
          {
            minLength: 1,
            maxLength: 6,
          },
        ),
        fc.uniqueArray(fc.constantFrom(...VERSIONS), {
          minLength: 1,
          maxLength: 4,
        }),
        (names, versions) => {
          const rows = materializeEpoch(
            archive(
              Object.fromEntries(
                names.map((name) => [
                  name,
                  directFile(versions.map((v) => [v, 0.5] as const)),
                ]),
              ),
            ),
            '2026-11-22T00:00:00.000Z',
          ).filter((row) => row.benchmarkId !== 'epoch-capabilities-index');
          expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length);
          const idsByFile = new Map<string, Set<string>>();
          for (const row of rows) {
            const file = fileOf(row)!;
            idsByFile.set(
              file,
              (idsByFile.get(file) ?? new Set()).add(row.benchmarkId),
            );
          }
          // Each file is read in full, under exactly one benchmark ID ...
          expect([...idsByFile.keys()].toSorted()).toEqual(names.toSorted());
          for (const name of names) {
            expect(rows.filter((row) => fileOf(row) === name)).toHaveLength(
              versions.length,
            );
            expect(idsByFile.get(name)!.size).toBe(1);
          }
          // ... and no two files share one.
          const benchmarkIds = [...idsByFile.values()].flatMap((ids) => [
            ...ids,
          ]);
          expect(new Set(benchmarkIds).size).toBe(benchmarkIds.length);
        },
      ),
      {
        // Tier 4 rows were filed under the Tiers 1-3 benchmark ID.
        examples: [
          [
            ['frontiermath.csv', 'frontiermath_tier_4.csv'],
            ['gpt-6-astra_max'],
          ],
        ],
      },
    );
  });
});

describe('materializeEpoch display name properties', () => {
  it('files a run named "(no thinking)" as non-reasoning whatever its version suffix, and leaves every other name to the suffix (fix be8d992)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('claude-sonnet-5', 'gpt-5.5', 'zzq-model-9'),
        fc.constantFrom('', '_none', '_32K', '_max'),
        fc.oneof(
          fc.mixedCase(fc.constant(' (no thinking)')),
          fc.constantFrom('', ' (thinking)', ' (32k thinking)', ' (max)'),
        ),
        (model, suffix, qualifier) => {
          const version = `${model}${suffix}`;
          const rows = materializeEpoch(
            archive({ 'chess_puzzles.csv': directFile([[version, 0.5]]) }, [
              [version, `Some Model${qualifier}`],
            ]),
            '2026-12-23T00:00:00.000Z',
          ).filter((row) => row.benchmarkId === 'chess-puzzles');
          expect(rows).toHaveLength(1);
          expect(rows[0]!.profile.effort).toBe(
            qualifier.toLowerCase() === ' (no thinking)'
              ? 'non-reasoning'
              : decodeVersionSuffix(version).effort,
          );
        },
      ),
      {
        // Left null, it was inferred as max: 16 stood for Sonnet 5's max run
        // (35) on Mystery Game Puzzles.
        examples: [['claude-sonnet-5', '', ' (no thinking)']],
      },
    );
  });
});

describe('materializeEpoch pro configuration properties', () => {
  const TIERS = ['max', 'xhigh', 'high', 'medium', 'low', 'none'];
  /**
   * Version tails and whether they name a Pro model: `pro` as its own segment
   * does, `pro` inside a word does not.
   */
  const TAILS: Readonly<Record<string, boolean>> = {
    '': false,
    '-sol': false,
    '-prompt': false,
    '-proxima-2': false,
    '-pro': true,
    '-pro-2026-03-05': true,
    _pro: true,
  };
  const base = fc
    .tuple(
      fc.stringMatching(/^[a-z][a-z0-9]{1,6}-[0-9](\.[0-9])?$/u),
      fc.constantFrom(...Object.keys(TAILS)),
    )
    .map(([stem, tail]) => ({
      version: `${stem}${tail}`,
      proModel: TAILS[tail]!,
    }));

  it('never scores a `pro` configuration of a base version, while the base runs and Pro models score (fix 5af56bb)', () => {
    fc.assert(
      fc.property(
        base,
        fc.constantFrom(...TIERS),
        fc.constantFrom('chess_puzzles.csv', 'gpqa_diamond.csv'),
        ({ version: baseVersion, proModel }, tier, file) => {
          const plain = `${baseVersion}_${tier}`;
          const pro = `${baseVersion}_pro${tier}`;
          const rows = materializeEpoch(
            archive({
              [file]: directFile([
                [plain, 0.55],
                [pro, 0.64],
              ]),
            }),
            '2026-08-22T00:00:00.000Z',
          ).filter((row) => row.benchmarkId !== 'epoch-capabilities-index');
          const [plainRow, proRow] = [plain, pro].map((version) =>
            rows.find((row) =>
              row.provenance.rawScore?.locator.includes(`"${version}"`),
            )!,
          );
          expect(plainRow!.inclusion).toBe('INCLUDED');
          // A Pro model names itself in the version prefix and scores as
          // itself; `pro` only in the suffix is a configuration of the base.
          expect(proRow!.inclusion).toBe(proModel ? 'INCLUDED' : 'EXCLUDED');
          expect(decodeVersionSuffix(pro).proConfiguration).toBe(!proModel);
        },
      ),
      {
        // Sol's Pro run (64.00) displaced Sol's own max run (55.00).
        examples: [
          [
            { version: 'gpt-5.6-sol', proModel: false },
            'max',
            'chess_puzzles.csv',
          ],
        ],
      },
    );
  });
});

describe('Epoch live-only task retention properties', () => {
  const task = EPOCH_LIVE_TASKS[0];
  const NAMES = ['GPT-6 Astra (max)', 'Kimi K3', 'Zzq Unlisted Model'];

  /** A stored candidate row; only the fields retention reads are realistic. */
  const storedRow = fc
    .record({
      live: fc.boolean(),
      version: fc.constantFrom(...VERSIONS),
      rawName: fc.constantFrom(...NAMES),
      stale: fc.boolean(),
      score: fc.integer({ min: 0, max: 100 }),
      observedAt: fc.constantFrom(
        '2026-11-01T00:00:00.000Z',
        '2026-12-01T00:00:00.000Z',
      ),
    })
    .map(({ live, version, rawName, stale, score, observedAt }) => {
      const benchmarkId = live ? task.benchmarkId : 'chess-puzzles';
      const identity = stale
        ? { canonicalModelId: 'stale-model', profileId: 'stale-model-max' }
        : resolveModel(rawName, 'epoch-ai');
      return {
        id: `epoch-ai:${benchmarkId}:${version}`,
        sourceId: 'epoch-ai',
        benchmarkId,
        model: {
          rawName,
          canonicalModelId: identity.canonicalModelId,
          profileId: identity.profileId,
        },
        profile: { effort: decodeVersionSuffix(version).effort },
        rawScore: score / 100,
        observedAt,
        evidenceIds: [`sha256:${'e'.repeat(64)}`],
        provenance: {
          rawScore: {
            evidenceId: `sha256:${'e'.repeat(64)}`,
            method: 'EXPORT',
            locator: `benchmarks.csv[task="${task.liveTaskName}"][model="${version}"].mean_score`,
          },
        },
      } as unknown as CandidateResult;
    });

  const rows = fc.uniqueArray(storedRow, {
    maxLength: 6,
    selector: ({ id }) => id,
  });
  const isLive = (row: CandidateResult) => row.benchmarkId === task.benchmarkId;
  const versionOf = (row: CandidateResult) =>
    /\[model="([^"]*)"\]/u.exec(row.provenance.rawScore!.locator)![1]!;

  it('keeps the current capture as is, carries a task with no current rows forward with only its identity re-resolved, and is idempotent (fix e3ca7b3)', () => {
    fc.assert(
      fc.property(rows, rows, (current, previous) => {
        const result = retainEpochLiveTaskRows(current, previous);
        expect(result.candidates.slice(0, current.length)).toEqual(current);
        const previousLive = previous.filter(isLive);
        const retained = result.candidates.slice(current.length);
        const [check] = result.checks;
        if (current.some(isLive) || previousLive.length === 0) {
          expect(retained).toEqual([]);
          const currentVersions = new Set(
            current.filter(isLive).map(versionOf),
          );
          expect(check!.removedVersions).toEqual(
            previousLive
              .map(versionOf)
              .filter((version) => !currentVersions.has(version))
              .toSorted((a, b) => a.localeCompare(b)),
          );
        } else {
          expect(check!.retainedRows).toBe(previousLive.length);
          expect(retained).toEqual(
            previousLive.map((row) => {
              const { canonicalModelId, profileId } = resolveModel(
                row.model.rawName,
                'epoch-ai',
              );
              return {
                ...row,
                model: { ...row.model, canonicalModelId, profileId },
              };
            }),
          );
        }
        // Replaying against the retained snapshot changes nothing.
        expect(
          retainEpochLiveTaskRows(current, result.candidates).candidates,
        ).toEqual(result.candidates);
      }),
    );
  });

  it('materializes the rest of the export when the live table has no scored row for a live-only task (fix e3ca7b3)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.constantFrom(
              'EBR-bench',
              'EBR-bench (renamed)',
              `${task.liveTaskName} `,
              'Chess Puzzles',
            ),
            fc.constantFrom(...VERSIONS),
          ),
          { maxLength: 4 },
        ),
        (liveRows) => {
          const candidates = materializeEpoch(
            archive({
              'chess_puzzles.csv': directFile([['gpt-6-astra_max', 0.7]]),
            }),
            '2026-12-08T00:00:00Z',
            {
              live: {
                csv: [
                  'task,model,mean_score,started_at',
                  ...liveRows.map(
                    ([name, version]) => `${name},${version},0.5,`,
                  ),
                ].join('\n'),
                evidenceId: `sha256:${'c'.repeat(64)}`,
              },
            },
          );
          expect(candidates.some(isLive)).toBe(false);
          expect(
            candidates.some(
              ({ benchmarkId }) => benchmarkId === 'chess-puzzles',
            ),
          ).toBe(true);
        },
      ),
      // The task renamed upstream aborted the whole Epoch refresh.
      { examples: [[[['EBR-bench (renamed)', 'gpt-6-astra_max']]]] },
    );
  });
});
