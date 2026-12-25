import {
  surgeConfiguration,
  surgeCurrentIdentity,
} from './surge-materializer-utils.js';
import { type CandidateResult } from '@llm-bench/benchmark-data';
import { type CurrentIdentity } from './materializer-utils.js';
import {
  materializeSurgePercentLeaderboard,
  type SurgePercentLeaderboardContext,
} from './surge-percent-leaderboard.js';

export const RIEMANN_PAGE_URL = 'https://surgehq.ai/benchmarks/riemann-bench';

/** Identity and effort a stored Riemann-bench row gets today. */
export const riemannIdentity = ({
  model,
}: Pick<CandidateResult, 'model'>): CurrentIdentity =>
  surgeCurrentIdentity(surgeConfiguration(model.rawName, 'Riemann-bench'));

export const materializeRiemann = (
  html: string,
  context: SurgePercentLeaderboardContext,
) =>
  materializeSurgePercentLeaderboard(
    {
      sourceId: 'surge-riemann',
      benchmarkId: 'riemann-bench',
      pageUrl: RIEMANN_PAGE_URL,
      pageTitle: 'Riemann-bench',
      versioned: true,
      label: 'Riemann-bench',
      attempts: null,
      metric: { id: 'pass-rate', name: 'Pass rate' },
      scoreSummary: 'pass rate percentages (0–100)',
      reportParagraphs: [
        'The official paper describes 25 private research mathematics problems with unique closed-form answers, programmatic verification, and historical pass@1 estimates from 100 independent runs per problem. The official blog records a pipeline update removing the initial one-hour timeout. The current leaderboard does not label its estimator or confirm current per-row run counts, tools, or harness, so the metric remains pass rate and those profile fields remain null. Context windows and leaderboard publication dates are unpublished and remain null.',
        '- Methodology: <https://surgehq.ai/blog/riemann-bench-a-benchmark-for-moonshot-mathematics> and <https://arxiv.org/html/2604.06802v3>. The paper version is not a leaderboard benchmark version.',
      ],
    },
    html,
    context,
  );
