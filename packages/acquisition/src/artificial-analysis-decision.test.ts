import { describe, expect, it } from 'vitest';

import {
  ARTIFICIAL_ANALYSIS_DECISION_SLUGS,
  DECISION_EVALUATIONS,
  DECISION_INDEX_SLUG,
  decisionPageVersion,
  extractDecisionContestants,
  materializeArtificialAnalysisDecision,
  type DecisionPage,
} from './artificial-analysis-decision.js';
import { materializeArtificialAnalysisRsc } from './artificial-analysis-rsc.js';

const evidenceId =
  'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

// Synthetic contestants; the language-model names resolve through the real
// catalog, the decision-model names are invented.
const contestants = [
  {
    contestantSlug: 'xai_grok-4-7',
    kind: 'llm',
    modelSlug: 'grok-4-7',
    name: 'Grok 4.7 (Xhigh)',
    indexScore: 70.5,
    scores: Object.fromEntries(
      DECISION_EVALUATIONS.map(({ field }, index) => [field, 60 + index]),
    ),
  },
  {
    // The parenthetical names a separate decision model, not an effort.
    contestantSlug: 'xai_grok-4-7-decisions',
    kind: 'decisionModel',
    modelSlug: 'grok-4-7-decisions',
    name: 'Grok 4.7 (Decisions)',
    indexScore: 65.25,
    scores: Object.fromEntries(
      DECISION_EVALUATIONS.map(({ field }, index) => [field, 50 + index]),
    ),
  },
  {
    contestantSlug: 'acme_widget-1',
    kind: 'decisionModel',
    modelSlug: 'widget-1',
    name: 'Widget 1',
    indexScore: 61,
    scores: {
      documentDecisionDecisionScore: 40,
      invarianceSymmetry: '$undefined',
    },
  },
];

const html = (title: string, metric: string, rows: unknown[]) => {
  const text = `0:{"metric":"${metric}","title":"Score"}\n1:{"contestants":${JSON.stringify(rows)}}`;
  // Split across two pushes, as the flight stream does.
  const half = Math.floor(text.length / 2);
  const push = (part: string) =>
    `<script>self.__next_f.push([1,${JSON.stringify(part)}])</script>`;
  return `<html><head><title>${title} | Artificial Analysis</title></head><body>${push(text.slice(0, half))}${push(text.slice(half))}</body></html>`;
};

const titles: Record<string, string> = {
  [DECISION_INDEX_SLUG]: 'Artificial Analysis Decision Index v2.1',
  'aa-paperclip': 'AA-Paperclip Benchmark',
  'evalsafe-onet-aa': 'EvalSafe-O*NET-AA Benchmark',
  when2call: 'When2Call Benchmark',
  'aa-omniscience-decision': 'AA-Omniscience-Decision v1.1 Benchmark',
  'hle-multichoice': 'HLE-MultiChoice v1.1 Benchmark',
  'aa-symmetry': 'AA-Symmetry v1.1 Benchmark',
};

const pagesWith = (
  override: (slug: string) => Partial<DecisionPage> = () => ({}),
): DecisionPage[] =>
  ARTIFICIAL_ANALYSIS_DECISION_SLUGS.map((slug) => ({
    slug,
    sourceUrl: `https://artificialanalysis.ai/evaluations/${slug}`,
    evidenceId,
    retrievedAt: '2026-12-16T00:00:00.000Z',
    html: html(
      titles[slug]!,
      DECISION_EVALUATIONS.find((evaluation) => evaluation.slug === slug)
        ?.field ?? 'indexScore',
      contestants,
    ),
    ...override(slug),
  }));

describe('Artificial Analysis Decision Index', () => {
  it('reads the contestants array across flight-stream pushes', () => {
    expect(
      extractDecisionContestants(html('X', 'indexScore', contestants)),
    ).toHaveLength(3);
  });

  it('takes the version from the page title and rejects another evaluation', () => {
    const page = html('AA-Symmetry v1.1 Benchmark', 'x', []);
    expect(decisionPageVersion(page, 'AA-Symmetry')).toBe('v1.1');
    expect(decisionPageVersion(page.replace(' v1.1', ''), 'AA-Symmetry')).toBe(
      null,
    );
    expect(() => decisionPageVersion(page, 'When2Call')).toThrow(
      /names another evaluation/u,
    );
  });

  it('materializes each headline score from its own page and the index as EXCLUDED', () => {
    const { candidates, report } =
      materializeArtificialAnalysisDecision(pagesWith());
    const llm = candidates.find(
      ({ id }) => id === 'artificial-analysis:aa-symmetry:grok-4-7',
    );
    expect(llm).toMatchObject({
      benchmarkId: 'aa-symmetry',
      benchmarkVersion: 'v1.1',
      rawScore: 65,
      normalizedScore: 65,
      inclusion: 'INCLUDED',
      sourceUrl: 'https://artificialanalysis.ai/evaluations/aa-symmetry',
      metric: { id: 'symmetry-score', name: 'Symmetry Score' },
      model: { canonicalModelId: 'xai-grok-4-7' },
      profile: { effort: 'xhigh' },
    });
    expect(llm?.provenance.rawScore?.locator).toBe(
      'contestants[contestantSlug=xai_grok-4-7].scores.invarianceSymmetry',
    );
    expect(
      candidates.find(
        ({ id }) => id === 'artificial-analysis:when2call:grok-4-7',
      ),
    ).toMatchObject({ benchmarkVersion: null, rawScore: 62 });
    // A decision model whose name only differs by a parenthetical is not the
    // language model, and it gets no effort.
    const decision = candidates.find(
      ({ id }) => id === 'artificial-analysis:aa-paperclip:grok-4-7-decisions',
    );
    expect(decision?.model).toMatchObject({
      canonicalModelId: null,
      profileId: null,
    });
    expect(decision?.profile.effort).toBeNull();
    // A missing score stays missing.
    expect(
      candidates.some(
        ({ id }) => id === 'artificial-analysis:aa-symmetry:widget-1',
      ),
    ).toBe(false);
    const index = candidates.find(
      ({ id }) => id === 'artificial-analysis:grok-4-7:decision-index-v2-1',
    );
    expect(index).toMatchObject({
      benchmarkId: 'artificial-analysis-decision-index',
      benchmarkVersion: 'v2.1',
      rawScore: 70.5,
      normalizedScore: null,
      inclusion: 'EXCLUDED',
    });
    expect(report.join('\n')).toContain('decisionModel 2, llm 1');
  });

  it('resolves a decision model only on its whole name, without an effort', () => {
    const exact = [{ ...contestants[1]!, name: 'Grok 4.7' }];
    const { candidates } = materializeArtificialAnalysisDecision(
      pagesWith((slug) => ({
        html: html(
          titles[slug]!,
          DECISION_EVALUATIONS.find((evaluation) => evaluation.slug === slug)
            ?.field ?? 'indexScore',
          exact,
        ),
      })),
    );
    expect(candidates[0]?.model).toMatchObject({
      canonicalModelId: 'xai-grok-4-7',
      profileId: 'xai-grok-4-7-aa-index',
    });
    expect(candidates[0]?.profile.effort).toBeNull();
  });

  it('fails when a page charts another headline or the index states no version', () => {
    expect(() =>
      materializeArtificialAnalysisDecision(
        pagesWith((slug) =>
          slug === 'when2call'
            ? { html: html(titles[slug]!, 'when2callAccuracy', contestants) }
            : {},
        ),
      ),
    ).toThrow(/headline metric is when2callAccuracy/u);
    expect(() =>
      materializeArtificialAnalysisDecision(
        pagesWith((slug) =>
          slug === DECISION_INDEX_SLUG
            ? {
                html: html(
                  'Artificial Analysis Decision Index',
                  'indexScore',
                  contestants,
                ),
              }
            : {},
        ),
      ),
    ).toThrow(/states no version/u);
  });

  it('reports a value that differs from the index page', () => {
    const changed = contestants.map((row) =>
      row.modelSlug === 'widget-1'
        ? {
            ...row,
            scores: { ...row.scores, documentDecisionDecisionScore: 41 },
          }
        : row,
    );
    const { report } = materializeArtificialAnalysisDecision(
      pagesWith((slug) =>
        slug === 'aa-paperclip'
          ? {
              html: html(
                titles[slug]!,
                'documentDecisionDecisionScore',
                changed,
              ),
            }
          : {},
      ),
    );
    expect(report.join('\n')).toContain(
      '| `aa-paperclip` | none stated | `documentDecisionDecisionScore` | 3 | 2 | `widget-1` (index page 40) |',
    );
  });

  it('keeps decision pages out of the language-model rows of the AA materializer', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
        evidenceId,
        retrievedAt: '2026-12-16T00:00:00.000Z',
        rows: [
          {
            slug: 'grok-4-7',
            name: 'Grok 4.7 (Xhigh)',
            releaseDate: '2026-09-21',
            deprecated: false,
            gpqa: 0.5,
          },
        ],
      },
      ...pagesWith().map((page) => ({
        ...page,
        kind: 'decision' as const,
        rows: [],
      })),
    ]);
    expect(result.pageRows).toBe(1);
    expect(
      result.candidates.filter(
        ({ benchmarkId }) => benchmarkId === 'when2call',
      ),
    ).toHaveLength(2);
    expect(result.validationReport).toContain(
      '## Decision Index and decision evaluations',
    );
  });
});
