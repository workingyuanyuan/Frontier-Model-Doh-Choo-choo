import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import AdmZip from 'adm-zip';
import { CandidateResultSchema } from '@llm-bench/benchmark-data';

import {
  decodeVersionSuffix,
  epochLiveTaskReport,
  materializeEpoch,
  retainEpochLiveTaskRows,
} from './epoch-materializer.js';

const topDistinctRows = (
  candidates: ReturnType<typeof materializeEpoch>,
  benchmarkId: string,
  limit: number,
) => {
  const seen = new Set<string>();
  return candidates
    .filter((candidate) => candidate.benchmarkId === benchmarkId)
    .toSorted((left, right) => right.rawScore - left.rawScore)
    .filter(({ model }) => {
      const baseName = model.rawName
        .replace(/\s*\([^)]*\)\s*$/u, '')
        .trim()
        .toLowerCase();
      if (seen.has(baseName)) return false;
      seen.add(baseName);
      return true;
    })
    .slice(0, limit);
};

describe('decodeVersionSuffix', () => {
  // Epoch gives a distinct Pro release its own version, so it scores under its
  // own model. A `pro` suffix on a base version stays with the base model and is
  // flagged for exclusion from its scores.
  it.each([
    ['gpt-5.4-pro-2026-03-05_xhigh', 'xhigh', false],
    ['gpt-5.6-sol_promax', 'max', true],
    ['gpt-5.6-sol_prounknown', null, true],
  ])(
    'separates a Pro model from a pro configuration of the base model: %s',
    (version, effort, proConfiguration) => {
      expect(decodeVersionSuffix(version)).toEqual({
        effort,
        thinking: 'pro',
        proConfiguration,
      });
    },
  );
});

describe('Epoch AI materializer', () => {
  const modernArchive = (
    metadata = true,
    header = 'Model,Display name,eci,date',
  ) => {
    const zip = new AdmZip();
    zip.addFile(
      'epoch_capabilities_index/eci_scores.csv',
      Buffer.from(`${header}\nGPT-6 Astra,GPT-6 Astra,169.23,2026-09-03\n`),
    );
    if (metadata)
      zip.addFile(
        'model_metadata.csv',
        Buffer.from(
          'model_version,display_name\ngpt-6-astra_max,GPT-6 Astra (max)\ngpt-6-astra_none,GPT-6 Astra (none)\n',
        ),
      );
    zip.addFile(
      'chess_puzzles.csv',
      Buffer.from(
        'Model version,mean_score\ngpt-6-astra_max,0.7\ngpt-6-astra_none,0.1\n',
      ),
    );
    return zip.toBuffer();
  };

  it('reads modern family ECI and uses metadata for exact run identities', () => {
    const rows = materializeEpoch(modernArchive(), '2026-09-06T00:00:00.000Z');
    CandidateResultSchema.array().parse(rows);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      benchmarkVersion: null,
      rawScore: 169.23,
      inclusion: 'EXCLUDED',
      model: { canonicalModelId: 'openai-gpt-6-astra' },
      profile: { effort: null },
    });
    expect(rows[0]!.provenance.rawScore!.locator).toContain(
      'epoch_capabilities_index/eci_scores.csv',
    );
    expect(
      rows
        .slice(1)
        .map((row) => [
          row.model.canonicalModelId,
          row.profile.effort,
          row.normalizedScore,
        ]),
    ).toEqual([
      ['openai-gpt-6-astra', 'max', 70],
      ['openai-gpt-6-astra', 'non-reasoning', 10],
    ]);
  });

  it('files FrontierMath v2 under its own benchmark IDs, apart from v1', () => {
    const zip = new AdmZip(modernArchive());
    const row = 'Model version,mean_score\ngpt-6-astra_max,';
    zip.addFile('frontiermath.csv', Buffer.from(`${row}0.4\n`));
    zip.addFile('frontiermath_tiers_1_3_v2.csv', Buffer.from(`${row}0.5\n`));
    zip.addFile('frontiermath_tier_4_v2.csv', Buffer.from(`${row}0.25\n`));
    const rows = materializeEpoch(zip.toBuffer(), '2026-11-22T00:00:00.000Z');
    CandidateResultSchema.array().parse(rows);
    const fm = rows
      .filter(({ benchmarkId }) => benchmarkId.startsWith('frontiermath'))
      .map((r) => [r.benchmarkId, r.benchmarkVersion, r.normalizedScore]);
    expect(fm).toEqual([
      ['frontiermath', null, 40],
      ['frontiermath-v2', 'Tiers 1-3 v2', 50],
      ['frontiermath-tier-4-v2', 'Tier 4 v2', 25],
    ]);
    expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length);
  });

  it('materializes live-only tasks from benchmarks.csv and stops on duplicate runs', () => {
    const header = 'task,model,mean_score,started_at';
    const live = (rows: string) => ({
      csv: `${header}\n${rows}`,
      evidenceId: `sha256:${'b'.repeat(64)}`,
    });
    const rows = materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
      live: live(
        'EBR-bench (before practice),gpt-6-astra_max,0.6857,2026-08-30T15:40:42.000Z\nEBR-bench,gpt-6-astra_max,0.76,2026-08-30T15:38:49.000Z\n',
      ),
    });
    CandidateResultSchema.array().parse(rows);
    const ebr = rows.filter(
      ({ benchmarkId }) => benchmarkId === 'ebr-bench-before-practice',
    );
    expect(ebr).toHaveLength(1);
    expect(ebr[0]).toMatchObject({
      id: 'epoch-ai:ebr-bench-before-practice:gpt-6-astra-max',
      sourceRole: 'ORGANIZER',
      sourceUrl: 'https://epoch.ai/data/benchmarks.csv',
      normalizedScore: 68.57,
      model: { canonicalModelId: 'openai-gpt-6-astra' },
      profile: { effort: 'max', attempts: null },
      metric: { id: 'topline-score', unit: 'percent' },
    });
    expect(() =>
      materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
        live: live(
          'EBR-bench (before practice),gpt-6-astra_max,0.6,\nEBR-bench (before practice),gpt-6-astra_max,0.7,\n',
        ),
      }),
    ).toThrow(
      'has more than one EBR-bench (before practice) run for gpt-6-astra_max',
    );
  });

  it('reports a live-only task with no scored rows and lost versions', () => {
    const live = (rows: string) => ({
      csv: `task,model,mean_score,started_at\n${rows}`,
      evidenceId: `sha256:${'c'.repeat(64)}`,
    });
    const isEbr = ({ benchmarkId }: { benchmarkId: string }) =>
      benchmarkId === 'ebr-bench-before-practice';
    const [kept] = materializeEpoch(modernArchive(), '2026-12-01T00:00:00Z', {
      live: live('EBR-bench (before practice),gpt-6-astra_max,0.5,\n'),
    }).filter(isEbr);
    // A second previous row, for a model version Epoch has since dropped.
    const dropped = {
      ...kept!,
      id: 'epoch-ai:ebr-bench-before-practice:gpt-6-astra-high',
      provenance: {
        ...kept!.provenance,
        rawScore: {
          ...kept!.provenance.rawScore!,
          locator:
            'benchmarks.csv[task="EBR-bench (before practice)"][model="gpt-6-astra_high"].mean_score',
        },
      },
    };
    const previous = [kept!, dropped];

    // The task renamed upstream: no scored rows.
    const renamed = materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
      live: live('EBR-bench (renamed),gpt-6-astra_max,0.7,\n'),
    });
    const retained = retainEpochLiveTaskRows(renamed, previous);
    expect(retained.checks).toEqual([
      expect.objectContaining({
        previousRows: 2,
        currentRows: 0,
        retainedRows: 2,
        removedVersions: [],
      }),
    ]);
    expect(epochLiveTaskReport(retained.checks)).toContain(
      'WARNING: `benchmarks.csv` has no scored EBR-bench (before practice) rows',
    );

    // The task still scores one version: no retention, the lost one is named.
    const current = materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
      live: live('EBR-bench (before practice),gpt-6-astra_max,0.6,\n'),
    });
    const partial = retainEpochLiveTaskRows(current, previous);
    expect(partial.checks[0]).toMatchObject({
      previousRows: 2,
      currentRows: 1,
      retainedRows: 0,
      removedVersions: ['gpt-6-astra_high'],
    });
    expect(epochLiveTaskReport(partial.checks)).toContain(
      '| EBR-bench (before practice) | `ebr-bench-before-practice` | 2 | 1 | 0 | 1 |',
    );
    expect(epochLiveTaskReport(partial.checks)).toContain('`gpt-6-astra_high`');
  });

  it('rejects modern exports without metadata or required ECI columns', () => {
    expect(() =>
      materializeEpoch(modernArchive(false), '2026-09-06T00:00:00.000Z'),
    ).toThrow('model_metadata.csv');
    expect(() =>
      materializeEpoch(
        modernArchive(true, 'Model,Display name,wrong,date'),
        '2026-09-06T00:00:00.000Z',
      ),
    ).toThrow('required columns');
  });

  it('materializes all structured rows from zip and resolves the ECI Top 20 models', () => {
    const zipPath = fileURLToPath(
      new URL(
        '../test-fixtures/f8ce95989868ba75347e92b661e5f700f5c07767f9884768d36632425c78a3b9.zip',
        import.meta.url,
      ),
    );
    const zipBuffer = readFileSync(zipPath);

    const candidates = materializeEpoch(zipBuffer, '2026-07-16T13:05:53.306Z');

    // Schema parse validation
    CandidateResultSchema.array().parse(candidates);

    // Total: 460 ECI plus 771 direct rows = 1231
    expect(candidates).toHaveLength(1231);

    const eci = candidates.filter(
      (c) => c.benchmarkId === 'epoch-capabilities-index',
    );
    expect(eci).toHaveLength(460);
    // Rows filed under another benchmark's ID would change its scores.
    const count = (benchmarkId: string) =>
      candidates.filter((c) => c.benchmarkId === benchmarkId).length;
    expect({
      'gpqa-diamond': count('gpqa-diamond'),
      'math-level-5': count('math-level-5'),
      'swe-bench': count('swe-bench'),
      aime: count('aime'),
      frontiermath: count('frontiermath'),
      'frontiermath-tier-4': count('frontiermath-tier-4'),
      'simpleqa-verified': count('simpleqa-verified'),
      'chess-puzzles': count('chess-puzzles'),
    }).toEqual({
      'gpqa-diamond': 181,
      'math-level-5': 108,
      'swe-bench': 35,
      aime: 154,
      frontiermath: 101,
      'frontiermath-tier-4': 72,
      'simpleqa-verified': 64,
      'chess-puzzles': 56,
    });

    const top20 = topDistinctRows(candidates, 'epoch-capabilities-index', 20);
    expect(top20).toHaveLength(20);
    expect(
      top20.filter(({ model }) => model.canonicalModelId === null),
    ).toEqual([]);
    expect(
      candidates.find(
        ({ model }) => model.rawName === 'Claude Opus 4.6 (32k thinking)',
      )?.model.canonicalModelId,
    ).toBe('anthropic-claude-opus-4-6');
  });
});
