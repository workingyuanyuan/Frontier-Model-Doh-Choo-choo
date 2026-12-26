import { describe, expect, it } from 'vitest';
import { materializeAADeepRsi } from './aa-deeprsi-materializer.js';

const title = 'DeepRSI v1.1: Elo';
const subtitle =
  'Independently benchmarked by Artificial Analysis · Starter code fixed at Elo 1000 · Higher is better';
const rows = ['1214', '1017'].map((build, i) => ({
  slug: 'deepseek-v4-1-flash',
  name: `DeepSeek V4.1 Flash ${build} (Max)`,
  shortName: `DeepSeek V4.1 Flash ${build} (max)`,
  release: { name: `DeepSeek V4.1 Flash ${build}` },
  effort: { slug: 'max' },
  isReasoning: true,
  score: i === 0 ? 1400.25 : 999.75,
}));
const methodology =
  'DeepRSI v1.1 has 13 tasks. We run each task once per model using Stirrup as the agent harness, with a limit of 48 hours or 3,500 turns https://github.com/ArtificialAnalysis/Stirrup';
const flight = JSON.stringify({
  initialModels: rows,
  title,
  subtitle,
  methodology,
});
const html = `<script>self.__next_f.push([1,${JSON.stringify(flight)}])</script>`;
const chart = {
  title,
  subtitle,
  selection: '2 of 2 models',
  rows: rows.map((row) => ({
    name: row.shortName,
    elo: Math.round(row.score),
  })),
};
const context = {
  pageEvidenceId: 'sha256:' + '1'.repeat(64),
  chartEvidenceId: 'sha256:' + '2'.repeat(64),
  observedAt: '2026-01-01T00:00:00.000Z',
};

describe('DeepRSI headline Elo', () => {
  it('preserves exact ratings and distinct dated builds while applying the site scale', () => {
    const { candidates } = materializeAADeepRsi(
      html,
      JSON.stringify(chart),
      context,
    );
    expect(
      candidates.map((candidate) => candidate.model.canonicalModelId),
    ).toEqual([
      'deepseek-deepseek-v4-1-flash-1214',
      'deepseek-deepseek-v4-1-flash-1017',
    ]);
    expect(candidates[0]).toMatchObject({
      benchmarkVersion: 'v1.1',
      sourceRole: 'INDEPENDENT',
      rawScore: 1400.25,
      profile: { effort: 'max', harness: 'Stirrup', attempts: 1 },
      provenance: {
        rawScore: { evidenceId: context.pageEvidenceId },
        visibleElo: { evidenceId: context.chartEvidenceId },
      },
    });
    expect(candidates[0]?.normalizedScore).toBeCloseTo(90.92, 2);
    expect(candidates[1]?.normalizedScore).toBeLessThan(50);
  });

  it('rejects chart population, label and rating mismatches', () => {
    expect(() =>
      materializeAADeepRsi(
        html,
        JSON.stringify({ ...chart, selection: '1 of 2 models' }),
        context,
      ),
    ).toThrow(/count mismatch/u);
    expect(() =>
      materializeAADeepRsi(
        html,
        JSON.stringify({ ...chart, rows: [...chart.rows].reverse() }),
        context,
      ),
    ).toThrow(/model or Elo mismatch/u);
    expect(() =>
      materializeAADeepRsi(
        html,
        JSON.stringify({
          ...chart,
          rows: chart.rows.map((row) => ({ ...row, elo: row.elo + 1 })),
        }),
        context,
      ),
    ).toThrow(/model or Elo mismatch/u);
  });

  it('requires the reviewed baseline and evaluation protocol', () => {
    expect(() =>
      materializeAADeepRsi(
        html.replace('Elo 1000', 'Elo 900'),
        JSON.stringify(chart),
        context,
      ),
    ).toThrow(/version, baseline, or methodology changed/u);
    expect(() =>
      materializeAADeepRsi(
        html.replace('13 tasks', '17 tasks'),
        JSON.stringify(chart),
        context,
      ),
    ).toThrow(/version, baseline, or methodology changed/u);
  });
});
