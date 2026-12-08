import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import AdmZip from 'adm-zip';
import {
  CandidateResultSchema,
  normalizeProductEffort,
} from '@llm-bench/benchmark-data';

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
  it('files the tiers Epoch names and leaves the rest to inference', () => {
    const effortOf = (version: string) => decodeVersionSuffix(version).effort;

    // `_none` is reasoning off, declared by the source. Leaving it null had it
    // inferred to `max`, so a reasoning-off Chess Puzzles run (7.00) replaced
    // the real max run (55.00) for GPT-5.6 Sol.
    expect(effortOf('gpt-5.6-sol_none')).toBe('non-reasoning');
    // `_minimal` is the bottom tier, not an absent label. The raw source value
    // is retained here and `normalizeProductEffort` maps it to `low` (spec 4.4);
    // what matters is that it is no longer null, so it is filed rather than
    // inferred -- it was being inferred to `high`.
    expect(effortOf('gemini-3.6-flash_minimal')).toBe('minimal');
    expect(normalizeProductEffort('minimal')).toBe('low');

    expect(effortOf('gpt-5.6-sol_max')).toBe('max');
    expect(effortOf('grok-4.6_xhigh')).toBe('xhigh');
    expect(effortOf('gemini-3.7-flash_high')).toBe('high');
    expect(effortOf('kimi-k3_medium')).toBe('medium');
    expect(effortOf('glm-5.2_low')).toBe('low');

    // Not effort tiers: token budgets, an explicit unknown, and a bare name.
    expect(effortOf('gemini-3.1-pro-preview_32K')).toBeNull();
    expect(effortOf('deepseek-v4-pro_unknown')).toBeNull();
    expect(effortOf('muse-spark')).toBeNull();
  });

  it('separates a Pro model from a pro configuration of the base model', () => {
    // Epoch gives a distinct Pro release its own model version and its own
    // name, so these score normally under their own catalog models.
    expect(decodeVersionSuffix('gpt-5.5-pro_xhigh')).toEqual({
      effort: 'xhigh',
      thinking: 'pro',
      proConfiguration: false,
    });
    expect(decodeVersionSuffix('gpt-5.4-pro-2026-03-05_xhigh')).toEqual({
      effort: 'xhigh',
      thinking: 'pro',
      proConfiguration: false,
    });
    // Gemini's "Pro" is the model tier name, in the version, not a suffix.
    expect(decodeVersionSuffix('gemini-3.1-pro-preview_high')).toEqual({
      effort: 'high',
      thinking: 'pro',
      proConfiguration: false,
    });

    // GPT-5.6 Sol Pro is a suffix on the base version, so it stays with the
    // base model and is flagged for exclusion from its scores.
    expect(decodeVersionSuffix('gpt-5.6-sol_promax')).toEqual({
      effort: 'max',
      thinking: 'pro',
      proConfiguration: true,
    });
    expect(decodeVersionSuffix('gpt-5.6-sol_prounknown')).toEqual({
      effort: null,
      thinking: 'pro',
      proConfiguration: true,
    });
  });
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

  it('retains a live-only task with no scored rows and reports lost versions', () => {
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

    // The task renamed upstream: no scored rows. The other benchmarks still
    // materialize, and the previous rows come back unchanged.
    const renamed = materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
      live: live('EBR-bench (renamed),gpt-6-astra_max,0.7,\n'),
    });
    expect(renamed.some(isEbr)).toBe(false);
    expect(renamed.length).toBeGreaterThan(0);
    const retained = retainEpochLiveTaskRows(renamed, previous);
    expect(retained.candidates.filter((row) => !isEbr(row))).toEqual(renamed);
    expect(retained.candidates.filter(isEbr)).toEqual(previous);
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
    // Re-running against the retained snapshot (offline replay) is stable.
    expect(
      retainEpochLiveTaskRows(renamed, retained.candidates).candidates,
    ).toEqual(retained.candidates);

    // The task still scores one version: no retention, the lost one is named.
    const current = materializeEpoch(modernArchive(), '2026-12-08T00:00:00Z', {
      live: live('EBR-bench (before practice),gpt-6-astra_max,0.6,\n'),
    });
    const partial = retainEpochLiveTaskRows(current, previous);
    expect(partial.candidates).toEqual(current);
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

  it('materializes all structured rows from zip', () => {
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

    const direct = candidates.filter(
      (c) => c.benchmarkId !== 'epoch-capabilities-index',
    );
    expect(direct).toHaveLength(771);

    // Check specific direct benchmark counts
    const gpqa = candidates.filter((c) => c.benchmarkId === 'gpqa-diamond');
    expect(gpqa).toHaveLength(181);

    const math = candidates.filter((c) => c.benchmarkId === 'math-level-5');
    expect(math).toHaveLength(108);

    const swe = candidates.filter((c) => c.benchmarkId === 'swe-bench');
    expect(swe).toHaveLength(35);

    const aime = candidates.filter((c) => c.benchmarkId === 'aime');
    expect(aime).toHaveLength(154);

    const fm = candidates.filter((c) => c.benchmarkId === 'frontiermath');
    expect(fm).toHaveLength(101);

    const fmTier4 = candidates.filter(
      (c) => c.benchmarkId === 'frontiermath-tier-4',
    );
    expect(fmTier4).toHaveLength(72);

    const simpleqa = candidates.filter(
      (c) => c.benchmarkId === 'simpleqa-verified',
    );
    expect(simpleqa).toHaveLength(64);

    const chess = candidates.filter((c) => c.benchmarkId === 'chess-puzzles');
    expect(chess).toHaveLength(56);
  });

  it('resolves every available distinct ECI Top 20 model and its reviewed configuration variants', () => {
    const zipBuffer = readFileSync(
      fileURLToPath(
        new URL(
          '../test-fixtures/f8ce95989868ba75347e92b661e5f700f5c07767f9884768d36632425c78a3b9.zip',
          import.meta.url,
        ),
      ),
    );
    const candidates = materializeEpoch(zipBuffer, '2026-07-16T13:05:53.306Z');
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
