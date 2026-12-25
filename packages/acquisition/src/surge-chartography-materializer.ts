import {
  surgeLeaderboardRows,
  surgeRowIdentity,
  surgeText as text,
} from './surge-materializer-utils.js';
import { type CandidateResult } from '@llm-bench/benchmark-data';
import { surgeCandidates } from './surge-percent-leaderboard.js';

export const CHARTOGRAPHY_PAGE_URL =
  'https://surgehq.ai/benchmarks/chartography';

/** Parse only the main leaderboard's HTML. Related benchmark cards and the
 * independently maintained cost/token charts are outside this snapshot. */
export function materializeChartography(
  html: string,
  context: {
    evidenceId: string;
    observedAt: string;
    visualRowCount: number;
  },
): {
  candidates: CandidateResult[];
  visibleRows: number;
  validationReport: string;
} {
  if (
    text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/u)?.[1] ?? '') !==
    'Chartography'
  ) {
    throw new Error('Chartography page marker missing');
  }
  const rows = surgeLeaderboardRows(
    html,
    context.visualRowCount,
    'Chartography',
  );
  const candidates = surgeCandidates(
    {
      sourceId: 'surge-chartography',
      benchmarkId: 'chartography',
      pageUrl: CHARTOGRAPHY_PAGE_URL,
      label: 'Chartography',
      attempts: null,
      metric: { id: 'pass-at-1', name: 'Pass@1' },
      labels: ['Adaptive/Max', 'Thinking on', 'Thinking off'],
    },
    rows,
    (row, index) => {
      const { brand, name } = surgeRowIdentity(row);
      const scores = [
        ...row.matchAll(
          /<div\b[^>]*data-score="([^"]*)"[^>]*>([\s\S]*?)<\/div>/gu,
        ),
      ];
      if (!brand || !name || scores.length !== 1)
        throw new Error(`Invalid Chartography row ${index + 1}`);
      const scoreText = scores[0]![1]!;
      const score = Number(scoreText);
      const visibleScore = text(scores[0]![2]!);
      if (
        !/^\d+(?:\.\d+)?$/u.test(scoreText) ||
        !/^\d+(?:\.\d+)?$/u.test(visibleScore) ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100 ||
        Number(visibleScore) !== score
      ) {
        throw new Error(
          `Invalid or conflicting Chartography score in row ${index + 1}`,
        );
      }
      return { brand, name, score };
    },
    context,
  );
  const unresolved = candidates
    .filter((c) => c.model.canonicalModelId === null)
    .map((c) => c.model.rawName);
  return {
    candidates,
    visibleRows: rows.length,
    validationReport: [
      '# Surge Chartography acquisition validation',
      '',
      `- Source: <${CHARTOGRAPHY_PAGE_URL}>`,
      `- Evidence: \`${context.evidenceId}\``,
      `- Main leaderboard: ${rows.length} rows; rendered browser count: ${context.visualRowCount}.`,
      '- Every data-score attribute agrees with its displayed percentage; no pagination.',
      `- Unresolved catalog identities (${unresolved.length}): ${unresolved.join('; ') || 'none'}.`,
      '',
      'Scores are the main leaderboard pass@1 percentages (0–100). Explicit reasoning tiers are retained; Adaptive/Max maps to max and Minimal reasoning to low. Thinking on does not declare an effort tier. Unresolved model variants retain null canonical identity.',
      '',
      'The cost/token charts have a separate, older configuration list and are outside this leaderboard snapshot. The chart caption states 20 trials, while the official GitHub README describes 10 epochs; attempts remains null because per-row trial counts are unpublished. Benchmark version and per-row publication dates are also unpublished and remain null.',
      '',
    ].join('\n'),
  };
}
