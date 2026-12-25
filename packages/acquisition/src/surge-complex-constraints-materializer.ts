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

export const COMPLEX_CONSTRAINTS_PAGE_URL =
  'https://surgehq.ai/benchmarks/complex-constraints';

const LABELS = [
  'Adaptive/Max',
  'Adaptive/High',
  'Thinking on',
  'Thinking off',
  'No reasoning',
];

/** Identity and effort a stored ComplexConstraints row gets today. */
export const complexConstraintsIdentity = ({
  model,
}: Pick<CandidateResult, 'model'>): CurrentIdentity =>
  surgeCurrentIdentity(
    surgeConfiguration(model.rawName, 'ComplexConstraints', LABELS),
  );

export const materializeComplexConstraints = (
  html: string,
  context: SurgePercentLeaderboardContext,
) =>
  materializeSurgePercentLeaderboard(
    {
      sourceId: 'surge-complex-constraints',
      benchmarkId: 'complex-constraints',
      pageUrl: COMPLEX_CONSTRAINTS_PAGE_URL,
      pageTitle: 'ComplexConstraints',
      versioned: true,
      label: 'ComplexConstraints',
      attempts: null,
      metric: { id: 'pass-at-1', name: 'Pass@1' },
      labels: LABELS,
      scoreSummary: 'pass@1 percentages (0–100)',
      reportParagraphs: [
        'The official harness defines the leaderboard task pass rate as all_pass/mean (Pass@1): every rubric criterion must pass. Mean criteria satisfaction is a separate metric. Each response is a single completion; per-row repeated trial counts and publication dates are unpublished and remain null.',
      ],
    },
    html,
    context,
  );
