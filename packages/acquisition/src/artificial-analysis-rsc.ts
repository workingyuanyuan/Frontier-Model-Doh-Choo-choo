import {
  AA_3D_URL,
  AA_3D_NOTE,
  materializeAA3D,
} from './artificial-analysis-3d.js';
import {
  CandidateResultSchema,
  CostRecordSchema,
  MINIMAL_BESIDE_LOW_EXCLUSION_REASON,
  isMinimalBesideLowExclusion,
  type CandidateResult,
  type CostRecord,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

import {
  asRecord,
  currentBuildCanonicalId,
  normalizeSourceEffort,
  parseEffort,
  resolveModel,
  slugify,
  stripTrailingConfiguration,
  withCurrentIdentity,
  type CurrentIdentity,
  type ModelIdentity,
} from './materializer-utils.js';
import {
  isArtificialAnalysisDecisionSlug,
  materializeArtificialAnalysisDecision,
} from './artificial-analysis-decision.js';

export const ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS = [
  'omniscience',
  'gdpval-aa',
  'gdp-pdf',
  'apex-agents-aa',
  'aa-briefcase',
  'mka',
  'critpt',
  'tau3-banking',
  'gpqa-diamond',
  'humanitys-last-exam',
  'ifbench',
  'scicode',
  'terminalbench-v2-1',
  'artificial-analysis-long-context-reasoning',
  'mmmu-pro',
  'aa-analyst-agent',
  'automationbench-aa',
  'enterprise-ops-gym-aa',
  'harvey-lab-aa',
  'itbench-aa',
  // Intelligence Index v5 (2026-10-27) evaluations integrated on 2026-10-28.
  'hle-diamond',
  'terminal-bench-science',
  'critpt-v2',
  'frontiercode-2-0',
  // Terminal-Bench 4.0, also weighted in v5, integrated on 2026-10-29.
  'terminalbench-4-0',
  // Adopted on 2026-11-26 (user decision): Terminal-Bench 4.1, weighted in
  // Index v5.0.2, and the standalone FrontierPhysics evaluation.
  'terminalbench-4-1',
  'frontierphysics',
  // Adopted on 2026-12-12 (user decision): the standalone AA-CalendarBench.
  'aa-calendarbench',
  // Adopted on 2026-12-15 (user decision): the standalone ATLAS-Finance-AA.
  'atlas-finance-aa',
  // Adopted on 2026-12-23 (user decision): the standalone MLCR-AA.
  'mlcr-aa',
] as const;

export type ArtificialAnalysisRow = Record<string, unknown>;

export interface ArtificialAnalysisPage {
  /**
   * `decision`: the Decision Index and its evaluation pages, whose
   * `contestants` arrays are read from `html` by the decision materializer and
   * never enter the language-model row pipeline.
   */
  kind: 'evaluation' | 'models' | 'model-detail' | 'decision';
  slug: string;
  sourceUrl: string;
  evidenceId: string;
  retrievedAt: string;
  html?: string;
  rows?: readonly ArtificialAnalysisRow[];
  /**
   * Leaderboard-table rows keyed only by display name and an internal UUID
   * (no slug). Kept apart from `rows` because their `id` names no profile;
   * see `extractArtificialAnalysisLeaderboardRows`.
   */
  leaderboardRows?: readonly ArtificialAnalysisRow[];
  /**
   * Version metadata belongs to the page that displayed the credited value.
   * Refresh callers may provide it explicitly; rows extracted from HTML also
   * carry the same metadata through the internal WeakMap below.
   */
  versionMetadata?: ArtificialAnalysisVersionMetadata;
}

export interface ArtificialAnalysisVersionMetadata {
  intelligenceIndexVersion: string | null;
  benchmarkVersions: Readonly<Record<string, string>>;
}

export interface ArtificialAnalysisApiPage {
  sourceUrl: string;
  evidenceId?: string;
  retrievedAt: string;
  payload: unknown;
}

export interface ArtificialAnalysisDiscrepancy {
  key: string;
  field: string;
  pageValue: number;
  apiValue: number;
}

/**
 * The API rounds every evaluation value to three decimals while the embedded
 * page payload carries full precision, so a direct equality check reports a
 * difference on roughly two thirds of all comparisons and drowns out real
 * structural drift. Anything within half of the API's last digit is a
 * representation difference, not a disagreement.
 */
const API_COMPARISON_TOLERANCE = 5e-4;
const API_COMPARISON_FLOAT_EPSILON = 1e-12;

export interface ArtificialAnalysisApiComparison {
  matchedRows: number;
  comparedValues: number;
  /** Values differing by more than API_COMPARISON_TOLERANCE: real drift. */
  mismatches: ArtificialAnalysisDiscrepancy[];
  /** Values differing only because the API rounds to three decimals. */
  precisionDifferences: number;
  pageOnlyRows: string[];
  apiOnlyRows: string[];
}

export interface ArtificialAnalysisMaterializeResult {
  candidates: CandidateResult[];
  costs: CostRecord[];
  validationReport: string;
  pageRows: number;
  activeRows: number;
  /** Slugified row keys of the eligible profiles, as used in candidate IDs. */
  activeProfileKeys: string[];
  /** The effort each eligible profile gets in this capture (name tier, else
   * the slug's effort field; null when AA states neither). */
  activeProfileEfforts: ReadonlyMap<string, string | null>;
  /** Slugified keys of `minimal` profiles EXCLUDED because the same model
   * also has a `low` profile (SPEC §4.4 rule 2 exception), each mapped to
   * the slugified keys of its `low` siblings. */
  minimalWithLowProfiles: ReadonlyMap<string, readonly string[]>;
  intelligenceIndexRows: number;
  gdpvalRows: number;
  taskCostRows: number;
  tokenPriceRows: number;
  unresolvedCandidates: number;
  apiComparison: ArtificialAnalysisApiComparison | null;
  warnings: string[];
}

const MISSING_SENTINEL = '$undefined';
const SOURCE_ID = 'artificial-analysis';
const TASK_COST_BENCHMARK_ID = 'artificial-analysis-intelligence-index';
const ACTIVE_CUTOFF = '2025-08-17';
const INTELLIGENCE_INDEX_ALIASES = ['intelligenceIndex'] as const;
const INTELLIGENCE_INDEX_EXCLUSION_REASON =
  'External composite is used for frontier selection and display only; including it would double-count constituent benchmarks.';

const EVALUATION_PRIORITY = new Map<string, number>([
  ['omniscience', 0],
  ['gdpval-aa', 0],
  ['gdp-pdf', 0],
  ['apex-agents-aa', 0],
  ['aa-briefcase', 0],
  ['mka', 0],
  ['critpt', 0],
  ['tau3-banking', 0],
  ['gpqa-diamond', 0],
  ['humanitys-last-exam', 0],
  ['ifbench', 0],
  ['scicode', 0],
  ['terminalbench-v2-1', 0],
  ['artificial-analysis-long-context-reasoning', 0],
  ['mmmu-pro', 0],
  ['aa-analyst-agent', 0],
  ['automationbench-aa', 0],
  ['enterprise-ops-gym-aa', 0],
  ['harvey-lab-aa', 0],
  ['itbench-aa', 0],
  ['hle-diamond', 0],
  ['terminal-bench-science', 0],
  ['critpt-v2', 0],
  ['frontiercode-2-0', 0],
  ['terminalbench-4-0', 0],
  // Own-field pages (below) rank after every other page, including unlisted
  // evaluation pages (100), so they never become a profile's base observation
  // while another page has the row.
  ['terminalbench-4-1', 200],
  ['frontierphysics', 200],
  ['aa-calendarbench', 200],
  ['atlas-finance-aa', 200],
  ['mlcr-aa', 200],
]);

/**
 * Evaluation pages adopted for one field only (user decision, 2026-11-26).
 * Their payloads also carry other benchmarks' values for effort variants that
 * neither the variant's model page nor that benchmark's own page shows (e.g.
 * `critptAgentic` for `gpt-6-2-astra-high` on /evaluations/frontierphysics),
 * so a row observed here keeps its identity fields and its own field only.
 */
const OWN_FIELD_PAGES = new Map<string, readonly string[]>([
  ['terminalbench-4-1', ['terminalBench41']],
  ['frontierphysics', ['frontierphysics']],
  // Its `initialModels` rows publish the score only as a generic `score` and
  // carry the Intelligence Index and CalendarBench cost and token breakdowns;
  // the `calendarbench` value is read from the model pages that carry it.
  ['aa-calendarbench', ['calendarbench']],
  // Likewise: its `initialModels` rows carry the Pass Rate as a generic
  // `score` beside `rubricScore`, costs, telemetry and breakdowns; the
  // `atlasFinance` value is read from the model pages that carry it.
  ['atlas-finance-aa', ['atlasFinance']],
  // Likewise: its `initialModels` rows carry the pass rate as a generic
  // `score` beside accuracy, completeness, cost and token breakdowns.
  ['mlcr-aa', ['mlcrOverall']],
]);
// Kept although numeric or object-valued: the context window, and the
// `effort` object, which states the row's tier rather than a score.
const OWN_FIELD_PAGE_KEPT_KEYS = new Set([
  'context_window_tokens',
  'contextWindowTokens',
  'effort',
]);

const isOwnFieldObservation = ({
  page,
}: {
  page: ArtificialAnalysisPage;
}): boolean => page.kind === 'evaluation' && OWN_FIELD_PAGES.has(page.slug);

const projectOwnFieldRow = (
  page: ArtificialAnalysisPage,
  row: ArtificialAnalysisRow,
): ArtificialAnalysisRow => {
  const ownFields =
    page.kind === 'evaluation' && OWN_FIELD_PAGES.get(page.slug);
  if (!ownFields) return row;
  // Score fields are dropped whatever their type; any other number or object
  // (breakdowns, costs, prices) is a value too, while strings and booleans
  // carry identity and eligibility (slug, name, release date, deleted).
  const scoreFields = new Set<string>([
    ...APPROVED_SCORE_FIELDS,
    ...INTELLIGENCE_INDEX_ALIASES,
    ...SCORE_MAPPING.flatMap(({ aliases, derived }) => [
      ...aliases,
      ...(derived?.aliases ?? []),
    ]),
  ]);
  const projected: ArtificialAnalysisRow = {};
  for (const [key, value] of Object.entries(row)) {
    if (ownFields.includes(key) || OWN_FIELD_PAGE_KEPT_KEYS.has(key)) {
      projected[key] = value;
      continue;
    }
    const isValue =
      scoreFields.has(key) ||
      typeof value === 'number' ||
      (typeof value === 'object' && value !== null);
    if (!isValue) projected[key] = value;
  }
  const metadata = ROW_VERSION_METADATA.get(row);
  if (metadata) ROW_VERSION_METADATA.set(projected, metadata);
  return projected;
};

const APPROVED_SCORE_FIELDS = [
  'lcr',
  'hle',
  'gpqa',
  'scicode',
  'critpt',
  'apex_agents',
  'apexAgents',
  'terminalbench_v2_1',
  'terminalbenchV21',
  'terminalBench21',
  'tau_banking',
  'tauBanking',
  'livecodebench',
  'gdpval_normalized',
  'gdpvalNormalized',
  'gdpval',
  'gdpPdfAllPass',
  'ifbench',
  'mmlu_pro',
  'mmluPro',
  'omniscience',
  'briefcase_breakdown',
  'briefcaseBreakdown',
  'mkaClimbWsr',
  'hleDiamond',
  'terminalBenchScience',
  'critptAgentic',
  'initialModels[slug=critpt-v2].score',
  'frontierCode20',
  'frontiercode20',
  'terminalBench40',
  'terminalBench41',
  'frontierphysics',
  'calendarbench',
  'atlasFinance',
  'mlcrOverall',
] as const;

interface ScoreMapping {
  field: string;
  aliases: readonly string[];
  benchmarkId: string;
  metricId: string;
  metricName: string;
  unit: string;
  sourceRole: CandidateResult['sourceRole'];
  normalize: boolean;
  preferredPage: string;
  harness?: string;
  attempts?: number;
  /** Whether the source states that the model ran with tools. */
  tools?: boolean;
  /** Published conversion used when the source drops the direct field. */
  derived?: {
    aliases: readonly string[];
    convert: (value: number) => number;
    description: string;
  };
}

export const SCORE_MAPPING: readonly ScoreMapping[] = [
  {
    field: 'lcr',
    aliases: ['lcr'],
    benchmarkId: 'aa-lcr',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'ORGANIZER' as const,
    normalize: true,
    preferredPage: 'artificial-analysis-long-context-reasoning',
  },
  {
    field: 'hle',
    aliases: ['hle'],
    benchmarkId: 'humanitys-last-exam',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'humanitys-last-exam',
  },
  {
    field: 'gpqa',
    aliases: ['gpqa'],
    benchmarkId: 'gpqa-diamond',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'gpqa-diamond',
  },
  {
    field: 'scicode',
    aliases: ['scicode'],
    benchmarkId: 'scicode',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'scicode',
  },
  {
    field: 'critpt',
    aliases: ['critpt'],
    benchmarkId: 'critpt',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'critpt',
  },
  {
    field: 'apex_agents',
    aliases: ['apex_agents', 'apexAgents'],
    benchmarkId: 'apex-agents',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'apex-agents-aa',
  },
  {
    field: 'terminalbench_v2_1',
    aliases: ['terminalbench_v2_1', 'terminalbenchV21', 'terminalBench21'],
    benchmarkId: 'terminal-bench-2-1',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'terminalbench-v2-1',
  },
  {
    // All 66 Terminal-Bench 4.0 tasks, pass@1 averaged over three repeats with
    // the mini-swe-agent harness. A separate generation from 2.1, never merged.
    field: 'terminalBench40',
    aliases: ['terminalBench40'],
    benchmarkId: 'terminal-bench-4-0',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'terminalbench-4-0',
    harness: 'mini-swe-agent',
    attempts: 3,
    tools: true,
  },
  {
    // AA's run of Terminal-Bench 4.1 (the same 66 tasks with updated
    // verifiers), pass@1 averaged over three repeats with mini-swe-agent. It
    // shares the organizer's benchmark ID and metric so duplicate-measurement
    // selection applies: the ORGANIZER row (`terminal-bench`) wins every
    // overlapping profile, and AA only fills profiles the organizer did not run.
    field: 'terminalBench41',
    aliases: ['terminalBench41'],
    benchmarkId: 'terminal-bench-4-1',
    metricId: 'resolution-rate',
    metricName: 'Resolution rate',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'terminalbench-4-1',
    harness: 'mini-swe-agent',
    attempts: 3,
    tools: true,
  },
  {
    field: 'tau_banking',
    aliases: ['tau_banking', 'tauBanking'],
    benchmarkId: 'tau3-banking',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'tau3-banking',
  },
  {
    field: 'livecodebench',
    aliases: ['livecodebench'],
    benchmarkId: 'livecodebench',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'models',
  },
  {
    field: 'gdpPdfAllPass',
    aliases: ['gdpPdfAllPass'],
    benchmarkId: 'gdp-pdf',
    metricId: 'all-pass',
    metricName: 'All-pass',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'gdp-pdf',
    harness: 'Artificial Analysis GDP.pdf',
    attempts: 5,
  },
  {
    // AA publishes the mean weighted share of Climb criteria as a fraction;
    // the leaderboard displays that same Climb WSR as a percentage.
    field: 'mkaClimbWsr',
    aliases: ['mkaClimbWsr'],
    benchmarkId: 'mka',
    metricId: 'climb-wsr',
    metricName: 'Climb WSR',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'mka',
    harness: 'Artificial Analysis Stirrup',
    attempts: 1,
    tools: true,
  },
  {
    field: 'gdpval_normalized',
    aliases: ['gdpval_normalized', 'gdpvalNormalized'],
    benchmarkId: 'gdpval-aa',
    metricId: 'normalized-score',
    metricName: 'GDPval-AA normalized score',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'gdpval-aa',
    // AA dropped `gdpvalNormalized` from its rows in October 2026 but still
    // publishes the Elo and, on /methodology/intelligence-benchmarking, the
    // mapping clamp((Elo - 500) / 2000). That mapping reproduced all 282
    // Elo/normalized pairs in the 2026-10-04 capture exactly.
    derived: {
      aliases: ['gdpval'],
      convert: (elo) => Math.min(1, Math.max(0, (elo - 500) / 2000)),
      description: 'normalized = clamp((Elo - 500) / 2000) per AA methodology',
    },
  },
  {
    field: 'ifbench',
    aliases: ['ifbench'],
    benchmarkId: 'ifbench',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'ifbench',
  },
  {
    field: 'mmlu_pro',
    aliases: ['mmlu_pro', 'mmluPro'],
    benchmarkId: 'mmlu-pro',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'models',
  },
  // Intelligence Index v5 (2026-10-27). Each field below was matched to its
  // evaluation page by the leaderboard values that page states in prose.
  {
    // HLE-Diamond: 1,000 refined HLE questions, answered once without tools.
    // `hle` (the 2,500-question set) stays on `humanitys-last-exam`.
    field: 'hleDiamond',
    aliases: ['hleDiamond'],
    benchmarkId: 'hle-diamond',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'hle-diamond',
    attempts: 1,
    tools: false,
  },
  {
    // Pass@1 averaged over three repeats with the mini-swe-agent harness.
    field: 'terminalBenchScience',
    aliases: ['terminalBenchScience'],
    benchmarkId: 'terminal-bench-science',
    metricId: 'accuracy',
    metricName: 'Accuracy',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'terminal-bench-science',
    harness: 'mini-swe-agent',
    attempts: 3,
    tools: true,
  },
  {
    // `critptAgentic` is the CritPt v2 Full Set (70 challenges), the page's
    // default leaderboard tab. `critptAgenticHard` is the 40-question Hard
    // Subset weighted in the v5 Index; it is not materialized. `critpt` (v1,
    // no harness) stays on `critpt`.
    field: 'critptAgentic',
    aliases: ['critptAgentic', 'initialModels[slug=critpt-v2].score'],
    benchmarkId: 'critpt-v2',
    metricId: 'accuracy',
    metricName: 'Accuracy (Full Set)',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'critpt-v2',
    harness: 'Artificial Analysis Stirrup',
    tools: true,
  },
  {
    // AA's run of Cognition's FrontierCode 2.0 (132 tasks, three attempts in
    // AA's Stirrup harness). It shares the organizer's benchmark ID and metric
    // so duplicate-measurement selection applies: the ORGANIZER row wins every
    // overlapping profile, and AA only fills profiles Cognition did not run.
    // `frontierCode` is AA's FrontierCode 1.1 run and is not materialized.
    // AA renamed the field to `frontiercode20` on 2026-12-17; both spellings
    // carry the same value.
    field: 'frontierCode20',
    aliases: ['frontierCode20', 'frontiercode20'],
    benchmarkId: 'frontier-code-2-0',
    metricId: 'weighted-rubric-score',
    metricName: 'Weighted rubric score',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'frontiercode-2-0',
    harness: 'Artificial Analysis Stirrup',
    attempts: 3,
    tools: true,
  },
  {
    // AA's implementation of BenchFlow's FrontierPhysics (54 private tasks,
    // three runs each in AA's Stirrup harness). Score is the mean over runs of
    // the reviewers' rubric quality rating, 0 for runs that fail the verifier
    // or a blocking criterion. Standalone: not part of the Intelligence Index.
    // `frontierphysicsBreakdown` (Pass@1, verifier pass rate, domains) is not
    // materialized.
    field: 'frontierphysics',
    aliases: ['frontierphysics'],
    benchmarkId: 'frontierphysics',
    metricId: 'score',
    metricName: 'Score',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'frontierphysics',
    harness: 'Artificial Analysis Stirrup',
    attempts: 3,
    tools: true,
  },
  {
    // AA-CalendarBench (adopted 2026-12-12, user decision): 13 private
    // scenarios in which the agent manages a calendar and inbox through tools
    // modeled on the Google Calendar and Gmail MCP servers, five runs each in
    // AA's Stirrup harness. A run passes at >= 90% of the scenario's points
    // with no hard fail; the headline pass^5 is the share of scenarios where
    // all five runs pass. Mean Score, Hard Fail Rate and run-to-run SD
    // (`meanScore`, `hardFailRate`, `std` on the evaluation page) are not
    // materialized. Standalone: not part of the Intelligence Index. The page
    // states no version outside a navigation article title, so it stays null.
    field: 'calendarbench',
    aliases: ['calendarbench'],
    benchmarkId: 'aa-calendarbench',
    metricId: 'pass-hat-5',
    metricName: 'pass^5',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'aa-calendarbench',
    harness: 'Artificial Analysis Stirrup',
    attempts: 5,
    tools: true,
  },
  {
    // ATLAS-Finance-AA (adopted 2026-12-15, user decision): AA's run of
    // Handshake AI's ATLAS-Finance, 100 investment-banking modeling tasks (50
    // public, 50 held out) set in simulated firms whose email, chat, files,
    // calendar and notes hold the inputs; three attempts per task in AA's
    // Stirrup harness. The headline Pass Rate is the share of attempts that
    // meet every critical rubric check and trigger no penalty. Rubric Score
    // (`rubricScore` on the evaluation page, partial credit) and the check
    // category and task family breakdowns are not materialized. Standalone:
    // not part of the Intelligence Index. The page states no version.
    field: 'atlasFinance',
    aliases: ['atlasFinance'],
    benchmarkId: 'atlas-finance-aa',
    metricId: 'pass-rate',
    metricName: 'Pass rate',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'atlas-finance-aa',
    harness: 'Artificial Analysis Stirrup',
    attempts: 3,
    tools: true,
  },
  {
    // MLCR-AA (adopted 2026-12-23, user decision): AA's run of Wisedocs'
    // Medical Long Context Reasoning on a private held-out set of its two
    // hardest tiers, 60 questions over synthetic medical records of 25,000 to
    // 64,000 tokens, three attempts each. The headline pass rate is the share
    // of responses that a majority of three LLM judges find complete and free
    // of claims contradicting the record. The separate accuracy and
    // completeness rates are not materialized. Standalone: not part of the
    // Intelligence Index. The page states no version.
    field: 'mlcrOverall',
    aliases: ['mlcrOverall'],
    benchmarkId: 'mlcr-aa',
    metricId: 'pass-rate',
    metricName: 'Pass rate',
    unit: 'percent',
    sourceRole: 'INDEPENDENT' as const,
    normalize: true,
    preferredPage: 'mlcr-aa',
    attempts: 3,
  },
];

/** v5 additions reported separately in the validation report. */
const V5_EVALUATIONS = SCORE_MAPPING.filter(({ field }) =>
  [
    'hleDiamond',
    'terminalBenchScience',
    'critptAgentic',
    'frontierCode20',
    'terminalBench40',
    'terminalBench41',
  ].includes(field),
).map(({ preferredPage, field, aliases, benchmarkId }) => ({
  page: preferredPage,
  field,
  aliases,
  benchmarkId,
}));

// AutomationBench-AA's headline is the average share of objectives completed;
// Zapier's organizer leaderboard (`automationbench`) scores strict task
// completion, so the AA run is a different metric and stays unscored.
const V5_UNINTEGRATED = [
  'AutomationBench-AA (`automationbenchPartialScore`, formerly `automationBenchPartialScore`)',
  'CritPt v2 Hard Subset (`critptAgenticHard`)',
  'AA FrontierCode 1.1 (`frontierCode`)',
] as const;

export const isArtificialAnalysisValuePresent = (
  value: unknown,
): value is number =>
  value !== null && value !== undefined && value !== MISSING_SENTINEL;

const readPath = (value: unknown, path: readonly string[]): unknown => {
  let current: unknown = value;
  for (const part of path) {
    const record = asRecord(current);
    if (!record) return null;
    current = record[part];
  }
  return isArtificialAnalysisValuePresent(current) ? current : null;
};

const readNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const balancedSlice = (
  text: string,
  start: number,
  open: string,
  close: string,
): string | null => {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === open) depth += 1;
    else if (char === close) {
      depth -= 1;
      if (depth === 0) return text.slice(start, index + 1);
    }
  }
  return null;
};

/** Decode the JSON fragments embedded in the Next.js flight stream. */
export const decodeArtificialAnalysisRsc = (html: string): string =>
  html.replaceAll('\\"', '"');

const versionAfterLabel = (text: string, label: string): string | null => {
  const match = text.match(
    new RegExp(`${label}\\s+[vV](\\d+(?:\\.\\d+)*)`, 'iu'),
  );
  return match?.[1] ? `v${match[1]}` : null;
};

const parseArtificialAnalysisVersionMetadata = (
  text: string,
): ArtificialAnalysisVersionMetadata => {
  const intelligenceIndexMatch = text.match(
    /Artificial Analysis Intelligence Index\s+[vV](\d+(?:\.\d+)*)/u,
  );
  const intelligenceIndexVersion = intelligenceIndexMatch?.[1]
    ? `v${intelligenceIndexMatch[1]}`
    : null;
  const benchmarkVersions: Record<string, string> = {};

  const directVersions: ReadonlyArray<readonly [string, string]> = [
    ['gdpval-aa', 'GDPval-AA'],
    ['aa-lcr', 'AA-LCR'],
    ['aa-briefcase', 'AA-Briefcase'],
    // Labelled "GDP.pdf v1.1" since 2026-12-18; earlier pages state no version.
    ['gdp-pdf', 'GDP\\.pdf'],
  ];
  for (const [benchmarkId, label] of directVersions) {
    const version = versionAfterLabel(text, label);
    if (version) benchmarkVersions[benchmarkId] = version;
  }

  // Model pages mention multiple generations in navigation and index summaries.
  // A v4.0 mention cannot version the explicitly v2.1 score field.
  if (/Terminal-Bench\s+[vV]2\.1(?!\d|\.\d)/u.test(text)) {
    benchmarkVersions['terminal-bench-2-1'] = 'v2.1';
  }

  const scicodeVersion = text.match(
    /(?:Upgraded\s+)?SciCode\s+(?:to\s+)?[vV](\d+(?:\.\d+)*)/iu,
  )?.[1];
  if (scicodeVersion) benchmarkVersions.scicode = `v${scicodeVersion}`;

  // Pages label the release "Terminal-Bench-Science 0.1" (titles and the Index
  // composition) and also cite the 0.1.0 dataset tag; the two-part label is the
  // one every page carries, so only an exact major.minor mention versions it.
  const terminalBenchScienceVersion = text.match(
    /Terminal-Bench-Science\s+[vV]?(\d+\.\d+)(?![.\d])/u,
  )?.[1];
  if (terminalBenchScienceVersion)
    benchmarkVersions['terminal-bench-science'] =
      `v${terminalBenchScienceVersion}`;

  // The v1 page links to v2 results, so any CritPt mention is not enough: only
  // a v2-family label versions `critpt-v2`. A later generation stays unknown
  // here and surfaces as a catalog version mismatch in source monitoring.
  const critptVersion = text.match(/CritPt\s+[vV](2(?:\.\d+)*)(?![.\d])/u)?.[1];
  if (critptVersion) benchmarkVersions['critpt-v2'] = `v${critptVersion}`;

  return { intelligenceIndexVersion, benchmarkVersions };
};

/**
 * Extract the AA index release and explicitly documented constituent
 * benchmark versions from a rendered page or Next.js flight payload.
 * Unknown versions are intentionally returned as null/omitted.
 */
export const extractArtificialAnalysisVersionMetadata = (
  html: string,
): ArtificialAnalysisVersionMetadata =>
  parseArtificialAnalysisVersionMetadata(decodeArtificialAnalysisRsc(html));

const ROW_VERSION_METADATA = new WeakMap<
  ArtificialAnalysisRow,
  ArtificialAnalysisVersionMetadata
>();
const PAGE_VERSION_METADATA = new WeakMap<
  ArtificialAnalysisPage,
  ArtificialAnalysisVersionMetadata
>();

const versionMetadataFor = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
): ArtificialAnalysisVersionMetadata | null => {
  if (observation.page.versionMetadata) return observation.page.versionMetadata;
  if (observation.page.html !== undefined) {
    const cached = PAGE_VERSION_METADATA.get(observation.page);
    if (cached) return cached;
    const parsed = extractArtificialAnalysisVersionMetadata(
      observation.page.html,
    );
    PAGE_VERSION_METADATA.set(observation.page, parsed);
    return parsed;
  }
  return ROW_VERSION_METADATA.get(row) ?? null;
};

const parseObjectAtMarker = (
  text: string,
  marker: number,
  requiredKey: string,
): ArtificialAnalysisRow | null => {
  let start = text.lastIndexOf('{', marker);
  let attempts = 0;
  while (start >= 0 && attempts < 240) {
    attempts += 1;
    const candidate = balancedSlice(text, start, '{', '}');
    if (candidate?.includes(requiredKey)) {
      try {
        const parsed = asRecord(JSON.parse(candidate));
        if (parsed?.[requiredKey] !== undefined) return parsed;
      } catch {
        // The previous opening brace may belong to an embedded child object.
      }
    }
    start = text.lastIndexOf('{', start - 1);
  }
  return null;
};

const extractObjectsWithMarker = (
  text: string,
  markerText: string,
  requiredKey: string,
): ArtificialAnalysisRow[] => {
  const rows: ArtificialAnalysisRow[] = [];
  let from = 0;
  while (true) {
    const marker = text.indexOf(markerText, from);
    if (marker < 0) break;
    const row = parseObjectAtMarker(text, marker, requiredKey);
    if (row) rows.push(row);
    from = marker + markerText.length;
  }
  return rows;
};

/**
 * Since 2026-12-10 evaluation-page `initialModels` rows carry only a generic
 * `score` for the list's own benchmark, named by the list's `slug` prop (the
 * CritPt v2 page lists `critpt-v2`, its Full Set default tab, and
 * `critpt-v2-hard`). Fields published nowhere else are read from that score
 * under a key naming its exact location; every other list keeps `score` unread.
 */
const INITIAL_MODELS_SCORE_KEYS = new Map<string, string>([
  ['critpt-v2', 'initialModels[slug=critpt-v2].score'],
]);

const initialModelsListSlug = (text: string, marker: number): string | null =>
  text
    .slice(Math.max(0, marker - 200), marker)
    .match(/"slug":"([a-z0-9-]+)","$/u)?.[1] ?? null;

const extractInitialModels = (text: string): ArtificialAnalysisRow[] => {
  const arrays: { rows: ArtificialAnalysisRow[]; scoreKey: string | null }[] =
    [];
  let from = 0;
  while (true) {
    const marker = text.indexOf('initialModels', from);
    if (marker < 0) break;
    const start = text.indexOf('[', marker);
    if (start >= 0) {
      const candidate = balancedSlice(text, start, '[', ']');
      if (candidate) {
        try {
          const parsed: unknown = JSON.parse(candidate);
          if (Array.isArray(parsed)) {
            const rows = parsed
              .map(asRecord)
              .filter((row): row is ArtificialAnalysisRow => row !== null);
            const listSlug = initialModelsListSlug(text, marker);
            const scoreKey =
              (listSlug && INITIAL_MODELS_SCORE_KEYS.get(listSlug)) ?? null;
            if (scoreKey) {
              for (const row of rows) {
                if (readNumber(row.score) !== null) row[scoreKey] = row.score;
              }
            }
            if (rows.length > 0) arrays.push({ rows, scoreKey });
          }
        } catch {
          // Other RSC arrays (references, children) are not model rows.
        }
      }
    }
    from = marker + 'initialModels'.length;
  }
  return (
    arrays.toSorted(
      (left, right) =>
        Number(right.scoreKey !== null) - Number(left.scoreKey !== null) ||
        right.rows.length - left.rows.length,
    )[0]?.rows ?? []
  );
};

/** Model detail pages expose their selected variant outside initialModels. */
const extractCurrentModels = (text: string): ArtificialAnalysisRow[] => {
  const rows: ArtificialAnalysisRow[] = [];
  const markerText = '"currentModel":';
  let from = 0;
  while (true) {
    const marker = text.indexOf(markerText, from);
    if (marker < 0) break;
    const following = text.slice(marker + markerText.length);
    const opening = following.match(/^\s*\{/u);
    if (opening) {
      const start = marker + markerText.length + opening[0].length - 1;
      const candidate = balancedSlice(text, start, '{', '}');
      if (candidate) {
        try {
          const row = asRecord(JSON.parse(candidate));
          if (row && typeof row.slug === 'string') rows.push(row);
        } catch {
          // An unrelated RSC object is not a model row.
        }
      }
    }
    from = marker + markerText.length;
  }
  return rows;
};

const modelRowKey = (row: ArtificialAnalysisRow): string | null => {
  for (const key of ['slug', 'id', 'model_creator_id']) {
    const value = row[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return null;
};

/** Discover source-published effort menu links in HTML and escaped RSC. */
export const extractArtificialAnalysisVariantSlugs = (html: string): string[] =>
  [
    ...new Set(
      Array.from(
        html
          .replaceAll('\\"', '"')
          .matchAll(
            /"label":"(?:low|medium|high|xhigh|max|persistent|non-reasoning)","href":"\/models\/([a-z0-9-]+)"/gu,
          ),
        (match) => match[1]!,
      ),
    ),
  ].toSorted();

/**
 * Release pages AA gives an Intelligence Index, read from the release list a
 * `/models/<slug>` page embeds (`"releases":[{slug, name, releaseDate,
 * intelligenceIndex, creator}]`, plus its `"currentRelease"`). These entries
 * are not profile rows: they only name the `/models/<slug>` pages to fetch.
 * A model AA never puts in a chart selection or evaluation-page list (for
 * example `mistral-5-0-nano` on 2026-12-19) is otherwise never discovered.
 * Entries without an Index, deleted, or released before the eligibility
 * cutoff are skipped; the materializer applies its own filters to the rows
 * the fetched pages carry.
 */
export const extractArtificialAnalysisIndexedReleaseSlugs = (
  html: string,
): string[] => {
  const text = decodeArtificialAnalysisRsc(html);
  const entries: unknown[] = [];
  for (const [markerText, open, close] of [
    ['"releases":', '[', ']'],
    ['"currentRelease":', '{', '}'],
  ] as const) {
    let from = 0;
    while (true) {
      const marker = text.indexOf(markerText, from);
      if (marker < 0) break;
      const start = marker + markerText.length;
      if (text[start] === open) {
        const candidate = balancedSlice(text, start, open, close);
        if (candidate) {
          try {
            const parsed: unknown = JSON.parse(candidate);
            entries.push(...(Array.isArray(parsed) ? parsed : [parsed]));
          } catch {
            // An unrelated RSC value under the same key is not a release list.
          }
        }
      }
      from = start;
    }
  }
  return [
    ...new Set(
      entries
        .map(asRecord)
        .filter(
          (entry): entry is ArtificialAnalysisRow =>
            entry !== null &&
            typeof entry.slug === 'string' &&
            /^[a-z0-9][a-z0-9-]*$/u.test(entry.slug) &&
            readNumber(entry.intelligenceIndex) !== null &&
            isArtificialAnalysisActiveRow(entry),
        )
        .map((entry) => entry.slug as string),
    ),
  ].toSorted();
};

/** Extract full model rows from model objects, selected details and lists. */
export const extractArtificialAnalysisRscRows = (
  html: string,
): ArtificialAnalysisRow[] => {
  const text = decodeArtificialAnalysisRsc(html);
  const versionMetadata = parseArtificialAnalysisVersionMetadata(text);
  const rows = [
    ...extractCurrentModels(text),
    ...extractObjectsWithMarker(text, 'model_creator_id', 'model_creator_id'),
    ...extractInitialModels(text),
    ...extractObjectsWithMarker(
      text,
      'intelligenceIndexCostPerTask',
      'intelligenceIndexCostPerTask',
    ),
  ];
  const byKey = new Map<string, ArtificialAnalysisRow>();
  for (const row of rows) {
    const key = modelRowKey(row);
    if (!key) continue;
    const current = byKey.get(key);
    if (!current || Object.keys(row).length > Object.keys(current).length) {
      byKey.set(key, row);
    }
  }
  for (const row of byKey.values()) {
    ROW_VERSION_METADATA.set(row, versionMetadata);
  }
  return [...byKey.values()].toSorted((left, right) =>
    (modelRowKey(left) ?? '').localeCompare(modelRowKey(right) ?? ''),
  );
};

/**
 * Extract leaderboard-table rows: `"models":[{id, name, ...}]` arrays whose
 * entries carry a display name and an internal UUID but no slug.
 *
 * Since 2026-11-14 the AA-Briefcase evaluation page publishes the rubric pass
 * rate of every listed profile only in such a table. The rows are returned
 * separately from `extractArtificialAnalysisRscRows` because their `id` is not
 * a profile key; the materializer joins them to captured profiles by exact
 * display name.
 */
export const extractArtificialAnalysisLeaderboardRows = (
  html: string,
): ArtificialAnalysisRow[] => {
  const text = decodeArtificialAnalysisRsc(html);
  const markerText = '"models":[';
  const rows: ArtificialAnalysisRow[] = [];
  const seen = new Set<string>();
  let from = 0;
  while (true) {
    const marker = text.indexOf(markerText, from);
    if (marker < 0) break;
    const candidate = balancedSlice(
      text,
      marker + markerText.length - 1,
      '[',
      ']',
    );
    if (candidate) {
      try {
        const parsed: unknown = JSON.parse(candidate);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const row = asRecord(item);
            if (
              !row ||
              row.slug !== undefined ||
              typeof row.id !== 'string' ||
              typeof row.name !== 'string' ||
              row.name.length === 0
            )
              continue;
            const key = JSON.stringify([row.id, row.name]);
            if (seen.has(key)) continue;
            seen.add(key);
            rows.push(row);
          }
        }
      } catch {
        // Other RSC arrays named `models` are not leaderboard tables.
      }
    }
    from = marker + markerText.length;
  }
  return rows;
};

const pageRowKey = (row: ArtificialAnalysisRow): string | null =>
  modelRowKey(row) ?? (typeof row.name === 'string' ? row.name : null) ?? null;

interface RowObservation {
  page: ArtificialAnalysisPage;
  row: ArtificialAnalysisRow;
}

const benchmarkVersionFor = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
  benchmarkId: string,
): string | null => {
  // This benchmark is read exclusively from terminalbenchV21 / terminalbench_v2_1.
  // The field itself identifies its version, including on mixed-version pages.
  if (benchmarkId === 'terminal-bench-2-1') return 'v2.1';
  if (benchmarkId === 'terminal-bench-4-0') return 'v4.0';
  if (benchmarkId === 'terminal-bench-4-1') return 'v4.1';
  // Likewise read only from `frontierCode20` / `frontiercode20`; `frontierCode` is the 1.1 run.
  if (benchmarkId === 'frontier-code-2-0') return 'v2.0';
  const metadata = versionMetadataFor(observation, row);
  return metadata?.benchmarkVersions[benchmarkId] ?? null;
};

const intelligenceIndexVersionFor = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
): string | null => {
  const metadata = versionMetadataFor(observation, row);
  if (metadata) return metadata.intelligenceIndexVersion;
  return null;
};

const intelligenceIndexIdVersion = (version: string | null): string =>
  version ? slugify(version) : 'unversioned';

const ARTIFICIAL_ANALYSIS_MODELS_URL = 'https://artificialanalysis.ai/models';

/**
 * A /models/<slug> detail payload carries rows for the whole catalog, not just
 * its own model, so a detail page must only outrank other pages for its own
 * row. Without this every model was attributed to whichever detail page sorted
 * first alphabetically.
 */
const rowPriority = (
  page: ArtificialAnalysisPage,
  row: ArtificialAnalysisRow,
): number => {
  if (page.kind === 'model-detail') {
    return pageRowKey(row) === page.slug ? 1 : 3;
  }
  if (page.kind === 'models') return 2;
  return 4 + (EVALUATION_PRIORITY.get(page.slug) ?? 100);
};

/**
 * Where a human can verify this row. A detail page only shows its own model, so
 * a row observed on a foreign detail payload points at that row's own model
 * page instead of the page it happened to be parsed from.
 */
/**
 * Where a human can verify this row.
 *
 * An evaluation page renders only the default variant of each model, so a
 * low-effort row credited to `/evaluations/omniscience` sends the reviewer to a
 * page where its number is not shown even though the payload contains it. A
 * detail page likewise carries the whole catalog, not just its own model. In
 * both cases the row's own `/models/<slug>` page is the one that displays this
 * exact variant, so that is what gets credited.
 */
const observationSourceUrl = (
  observation: RowObservation,
  useObservedPage = false,
): string => {
  const { page, row } = observation;
  const slug = pageRowKey(row);
  if (!slug) return page.sourceUrl;
  if (page.kind === 'model-detail' && slug === page.slug) return page.sourceUrl;
  if (useObservedPage) return page.sourceUrl;
  return `${ARTIFICIAL_ANALYSIS_MODELS_URL}/${encodeURIComponent(slug)}`;
};

const chooseObservation = (
  observations: readonly RowObservation[],
  preferredPage?: string,
): RowObservation | null => {
  const present = observations.filter(({ row }) => pageRowKey(row) !== null);
  if (present.length === 0) return null;
  return present.toSorted((left, right) => {
    const leftPreferred = left.page.slug === preferredPage ? 0 : 1;
    const rightPreferred = right.page.slug === preferredPage ? 0 : 1;
    return (
      leftPreferred - rightPreferred ||
      rowPriority(left.page, left.row) - rowPriority(right.page, right.row) ||
      left.page.slug.localeCompare(right.page.slug)
    );
  })[0]!;
};

const readRowField = (
  row: ArtificialAnalysisRow,
  aliases: readonly string[],
): unknown => {
  for (const alias of aliases) {
    const value = row[alias];
    if (isArtificialAnalysisValuePresent(value)) return value;
  }
  return null;
};

const readNumberField = (
  row: ArtificialAnalysisRow,
  aliases: readonly string[],
): ReadWithPath | null => {
  for (const alias of aliases) {
    const value = readNumber(row[alias]);
    if (value !== null) return { value, path: alias };
  }
  return null;
};

const chooseObservationWithField = (
  observations: readonly RowObservation[],
  aliases: readonly string[],
  preferredPage?: string,
  preferOwnDetail = false,
): RowObservation | null =>
  (() => {
    const withField = observations.filter(({ row }) =>
      aliases.some((alias) => isArtificialAnalysisValuePresent(row[alias])),
    );
    const ownDetails = withField.filter(
      ({ page, row }) =>
        page.kind === 'model-detail' && pageRowKey(row) === page.slug,
    );
    return chooseObservation(
      preferOwnDetail && ownDetails.length > 0 ? ownDetails : withField,
      preferredPage,
    );
  })();

export const isArtificialAnalysisActiveRow = (
  row: ArtificialAnalysisRow,
): boolean => {
  // Deprecated models remain useful generation baselines. Index-version
  // matching governs score/cost comparability in the chart.
  if (row.deleted === true) return false;
  const rawDate = readRowField(row, ['release_date', 'releaseDate']);
  if (typeof rawDate !== 'string') return false;
  const date = new Date(rawDate);
  return (
    Number.isFinite(date.getTime()) && rawDate.slice(0, 10) >= ACTIVE_CUTOFF
  );
};

/**
 * Keep only the newest build of models with reviewed dated-build aliases.
 *
 * Artificial Analysis lists superseded builds alongside the current one and its
 * display names do not always say which is which: `DeepSeek V4 Pro` is the
 * April build while the current release is `DeepSeek V4 Pro 0813`, and
 * `DeepSeek V4 Flash (Non-reasoning)` carries an April `release_date` while
 * `DeepSeek V4 Flash 0731` is current. Resolving on the display name merged
 * them under one identity.
 *
 * Per-effort dates can differ within a single release (Opus 5.5). Only models
 * with a reviewed dated-build alias use this filter; dates alone cannot prove
 * that another effort belongs to a superseded build.
 */
const newestBuildRows = (
  rows: ReadonlyMap<string, RowObservation[]>,
): Map<string, RowObservation[]> => {
  const datedModels = new Set<string>();
  for (const observations of rows.values()) {
    for (const { row } of observations) {
      const rawName = readRowField(row, ['name', 'shortName']);
      if (typeof rawName !== 'string') continue;
      const canonical = currentBuildCanonicalId(
        stripTrailingConfiguration(rawName),
      );
      if (canonical) datedModels.add(canonical);
    }
  }
  const newestByModel = new Map<string, string>();
  for (const observations of rows.values()) {
    for (const { row } of observations) {
      const identity = modelIdentity(row);
      const canonical = identity?.resolved.canonicalModelId;
      const released = readRowField(row, ['release_date', 'releaseDate']);
      if (
        !canonical ||
        !datedModels.has(canonical) ||
        typeof released !== 'string'
      )
        continue;
      const current = newestByModel.get(canonical);
      if (current === undefined || released > current) {
        newestByModel.set(canonical, released);
      }
    }
  }
  const kept = new Map<string, RowObservation[]>();
  for (const [key, observations] of rows) {
    const surviving = observations.filter(({ row }) => {
      const identity = modelIdentity(row);
      const canonical = identity?.resolved.canonicalModelId;
      if (!canonical) return true;
      const newest = newestByModel.get(canonical);
      const released = readRowField(row, ['release_date', 'releaseDate']);
      if (newest === undefined || typeof released !== 'string') return true;
      return released === newest;
    });
    if (surviving.length > 0) kept.set(key, surviving);
  }
  return kept;
};

/** Shared with the product layer, which gives such rows no product profile
 * and keeps them out of frontier ranking (`isMinimalBesideLowExclusion`). */
export const MINIMAL_WITH_LOW_EXCLUSION_REASON =
  MINIMAL_BESIDE_LOW_EXCLUSION_REASON;

/**
 * The tier the source states for a row before `minimal` is read as `low`:
 * the display-name tier, else the row's `effort` field. Non-reasoning wins
 * over a tier named beside it, as in `parseEffort`.
 */
const statedSourceTier = (row: ArtificialAnalysisRow): string | null => {
  const name = readRowField(row, ['name', 'shortName']);
  if (typeof name === 'string') {
    const tiers = (name.match(/\([^()]+\)/gu) ?? [])
      .flatMap((parenthetical) => parenthetical.slice(1, -1).split(','))
      .map((segment) => normalizeSourceEffort(segment))
      .filter((tier): tier is string => tier !== null);
    if (tiers.includes('non-reasoning')) return 'non-reasoning';
    if (tiers[0] !== undefined) return tiers[0];
  }
  const value = readRowField(row, ['effort']);
  const slug = typeof value === 'string' ? value : asRecord(value)?.slug;
  return typeof slug === 'string' ? normalizeSourceEffort(slug) : null;
};

/**
 * SPEC §4.4 rule 2 exception (user decision 2026-08-22): `minimal` is read as
 * `low` unless the source also publishes `low` for the same model; then the
 * `minimal` profile is EXCLUDED (scores and costs kept as evidence). Same
 * rule as ARC Prize.
 *
 * A profile is `minimal` when any of its rows states `minimal` (name tier,
 * else `effort` field), otherwise `low` when one states `low`. Two
 * resolved profiles are the same model only if their canonical IDs are
 * equal. When either is unresolved, they are the same model only if their
 * display names are identical once the trailing parentheticals are removed
 * (`Gemini Helium (Minimal)` and `Gemini Helium (Low)`), compared as written,
 * so the rule holds before a model is registered. Returns each excluded
 * profile key with the keys of its `low` siblings.
 */
const minimalWithLowProfiles = (
  entries: readonly (readonly [string, RowObservation[]])[],
): Map<string, string[]> => {
  const profiles = entries.flatMap(([key, observations]) => {
    const tiers = new Set(observations.map(({ row }) => statedSourceTier(row)));
    const base = chooseObservation(observations);
    const identity = base ? modelIdentity(base.row) : null;
    if (!identity) return [];
    return [
      {
        key,
        tier: tiers.has('minimal')
          ? 'minimal'
          : tiers.has('low')
            ? 'low'
            : null,
        canonical: identity.resolved.canonicalModelId,
        name: stripTrailingConfiguration(identity.rawName),
      },
    ];
  });
  type Profile = (typeof profiles)[number];
  const sameModel = (left: Profile, right: Profile) =>
    left.canonical !== null && right.canonical !== null
      ? left.canonical === right.canonical
      : left.name === right.name;
  const lows = profiles.filter(({ tier }) => tier === 'low');
  const excluded = new Map<string, string[]>();
  for (const minimal of profiles) {
    if (minimal.tier !== 'minimal') continue;
    const siblings = lows
      .filter((low) => sameModel(minimal, low))
      .map(({ key }) => key);
    if (siblings.length > 0) excluded.set(minimal.key, siblings.toSorted());
  }
  return excluded;
};

/**
 * A row of a `minimal` profile beside a `low` one: EXCLUDED with the shared
 * reason (replacing a display-only reason such as the Index's) and without a
 * source profile ID, since its tier collapses to `low` and the ID would
 * otherwise name the `low` profile.
 */
const excludeAsMinimalBesideLow = <T extends CandidateResult | CostRecord>(
  record: T,
): T => ({
  ...record,
  model: { ...record.model, profileId: null },
  inclusion: 'EXCLUDED',
  exclusionReason: MINIMAL_WITH_LOW_EXCLUSION_REASON,
});

/** Undo `excludeAsMinimalBesideLow` on a stored row whose `low` sibling is
 * gone: it is a plain `minimal` read as `low` again (profile ID re-resolved
 * by the caller). */
const includeAsLow = <T extends CandidateResult | CostRecord>(
  record: T,
): T => ({ ...record, inclusion: 'INCLUDED', exclusionReason: null });

/**
 * The tier AA states in the row's own `effort` field: a plain string, or the
 * object AA rows carry, e.g. `{"slug":"high","label":"high","level":40}`.
 * `minimal` is `low`, as it is in a display name (SPEC §4.4).
 */
const rowFieldEffort = (row: ArtificialAnalysisRow): string | null => {
  const value = readRowField(row, ['effort']);
  const slug = typeof value === 'string' ? value : asRecord(value)?.slug;
  const effort = typeof slug === 'string' ? normalizeSourceEffort(slug) : null;
  return effort === 'minimal' ? 'low' : effort;
};

/**
 * The display-name parenthetical wins over the `effort` field: AA lists
 * `Claude Opus 4.7 (Non-reasoning, High)` with effort slug `high`, and per
 * SPEC §4.4 the non-reasoning mode decides; `(Minimal)` stays `low`. The field
 * fills the tier only when the name states none, e.g. `ERNIE 5.5 Flash
 * Preview` with slug `high`, and then enters the source profile ID the same
 * way a tier in the name does.
 */
const modelIdentity = (row: ArtificialAnalysisRow) => {
  const rawName = readRowField(row, ['name', 'shortName']);
  if (typeof rawName !== 'string' || rawName.length === 0) return null;
  const fieldEffort = rowFieldEffort(row);
  const resolved = resolveModel(rawName, 'artificial-analysis', fieldEffort);
  const effort = parseEffort(rawName) ?? fieldEffort;
  return { rawName, resolved, effort };
};

const makeScoreCandidate = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
  mapping: ScoreMapping,
  rawScore: number,
  locator: string,
): CandidateResult | null => {
  const identity = modelIdentity(row);
  const key = pageRowKey(row);
  if (!identity || !key) return null;
  const canonicalModelId = identity.resolved.canonicalModelId;
  const profileId = identity.resolved.profileId;
  const effort = identity.effort;
  const benchmarkVersion = benchmarkVersionFor(
    observation,
    row,
    mapping.benchmarkId,
  );
  const candidate = {
    schemaVersion: 'candidate-result-v1' as const,
    id: `${SOURCE_ID}:${mapping.benchmarkId}:${slugify(key)}`,
    sourceId: SOURCE_ID,
    sourceRole: mapping.sourceRole,
    benchmarkId: mapping.benchmarkId,
    benchmarkVersion,
    model: {
      rawName: identity.rawName,
      canonicalModelId,
      profileId,
    },
    profile: {
      effort,
      thinking:
        typeof row.reasoning_model === 'boolean' ||
        typeof row.isReasoning === 'boolean'
          ? 'reasoning'
          : null,
      tools: mapping.tools ?? null,
      harness: mapping.harness ?? null,
      contextWindowTokens:
        readNumber(
          readRowField(row, ['context_window_tokens', 'contextWindowTokens']),
        ) ?? null,
      quantization: null,
      attempts: mapping.attempts ?? null,
    },
    metric: {
      id: mapping.metricId,
      name: mapping.metricName,
      unit: mapping.unit,
      higherIsBetter: true,
    },
    rawScore,
    normalizedScore: mapping.normalize ? rawScore * 100 : null,
    acquisitionStatus: 'PARTIAL_SOURCE' as const,
    inclusion: 'INCLUDED' as const,
    exclusionReason: null,
    sourceUrl: observationSourceUrl(
      observation,
      mapping.benchmarkId === 'gdpval-aa',
    ),
    observedAt: observation.page.retrievedAt,
    sourcePublishedAt: null,
    evidenceIds: [observation.page.evidenceId],
    provenance: {
      'model.rawName': {
        evidenceId: observation.page.evidenceId,
        method: 'NEXT_RSC' as const,
        locator: `${locator}; model.name`,
      },
      rawScore: {
        evidenceId: observation.page.evidenceId,
        method: 'NEXT_RSC' as const,
        locator,
      },
    },
  };
  return CandidateResultSchema.parse(candidate);
};

const makeIntelligenceIndexCandidate = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
  /** Set for a `minimal` profile beside a `low` one: both resolve to the
   * same `low` profile ID, so the ID is built from the AA profile slug in its
   * own `aa-slug--` namespace instead, and the excluded row is not dropped as
   * a duplicate of the `low` row (or of another slug with the same name). */
  besideLow = false,
): CandidateResult | null => {
  const identity = modelIdentity(row);
  const key = pageRowKey(row);
  const value = readNumberField(row, INTELLIGENCE_INDEX_ALIASES);
  if (!identity || !key || value === null) return null;
  // An unresolved bare name carries its field tier, so two slugs sharing the
  // name with different effort fields stay apart. `--` cannot come out of
  // slugify, so the result cannot equal another name's slug.
  const modelPart = besideLow
    ? `aa-slug--${slugify(key)}`
    : (identity.resolved.profileId ??
      (parseEffort(identity.rawName) === null && identity.effort !== null
        ? `${slugify(identity.rawName)}--${slugify(identity.effort)}`
        : slugify(identity.rawName)));
  const benchmarkVersion = intelligenceIndexVersionFor(observation, row);
  return CandidateResultSchema.parse({
    schemaVersion: 'candidate-result-v1',
    id: `${SOURCE_ID}:${modelPart}:intelligence-index-${intelligenceIndexIdVersion(benchmarkVersion)}`,
    sourceId: SOURCE_ID,
    sourceRole: 'ORGANIZER',
    benchmarkId: TASK_COST_BENCHMARK_ID,
    benchmarkVersion,
    model: {
      rawName: identity.rawName,
      canonicalModelId: identity.resolved.canonicalModelId,
      profileId: identity.resolved.profileId,
    },
    profile: {
      effort: identity.effort,
      thinking:
        typeof row.reasoning_model === 'boolean' ||
        typeof row.isReasoning === 'boolean'
          ? 'reasoning'
          : null,
      tools: null,
      harness: null,
      contextWindowTokens: null,
      quantization: null,
      attempts: null,
    },
    metric: {
      id: 'index-score',
      name: 'Artificial Analysis Intelligence Index',
      unit: 'index points',
      higherIsBetter: true,
    },
    rawScore: value.value,
    normalizedScore: null,
    acquisitionStatus: 'PARTIAL_SOURCE',
    inclusion: 'EXCLUDED',
    exclusionReason: INTELLIGENCE_INDEX_EXCLUSION_REASON,
    sourceUrl: observationSourceUrl(observation, true),
    observedAt: observation.page.retrievedAt,
    sourcePublishedAt: null,
    evidenceIds: [observation.page.evidenceId],
    provenance: {
      'model.rawName': {
        evidenceId: observation.page.evidenceId,
        method: 'NEXT_RSC',
        locator: `${value.path}; model.name`,
      },
      rawScore: {
        evidenceId: observation.page.evidenceId,
        method: 'NEXT_RSC',
        locator: value.path,
      },
    },
  });
};

const makeOmniscienceIndexCandidate = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
): CandidateResult | null => {
  const identity = modelIdentity(row);
  const key = pageRowKey(row);
  const rawScore = readNumber(readRowField(row, ['omniscience']));
  if (!identity || !key || rawScore === null) return null;
  return CandidateResultSchema.parse({
    schemaVersion: 'candidate-result-v1',
    id: `${SOURCE_ID}:aa-omniscience:${slugify(key)}:index`,
    sourceId: SOURCE_ID,
    sourceRole: 'ORGANIZER',
    benchmarkId: 'aa-omniscience',
    benchmarkVersion: null,
    model: {
      rawName: identity.rawName,
      canonicalModelId: identity.resolved.canonicalModelId,
      profileId: identity.resolved.profileId,
    },
    profile: {
      effort: identity.effort,
      thinking: null,
      tools: null,
      harness: null,
      contextWindowTokens: null,
      quantization: null,
      attempts: null,
    },
    metric: {
      id: 'omniscience-index',
      name: 'AA Omniscience Index',
      unit: 'index-points',
      higherIsBetter: true,
    },
    rawScore,
    normalizedScore: null,
    acquisitionStatus: 'PARTIAL_SOURCE',
    inclusion: 'EXCLUDED',
    exclusionReason:
      'Raw omniscience index is retained as display-only evidence and is not an eight-dimension score.',
    sourceUrl: observationSourceUrl(observation),
    observedAt: observation.page.retrievedAt,
    sourcePublishedAt: null,
    evidenceIds: [observation.page.evidenceId],
    provenance: {
      rawScore: {
        evidenceId: observation.page.evidenceId,
        method: 'NEXT_RSC',
        locator: `model slug=${key}; field=omniscience`,
      },
    },
  });
};

/**
 * Both readers accept either payload shape, so the locator has to name the path
 * that actually produced the value. Hard-coding one shape sent reviewers to a
 * field that does not exist on the page they were given.
 */
interface ReadWithPath {
  value: number;
  path: string;
}

const readOmniscienceAccuracy = (
  row: ArtificialAnalysisRow,
): ReadWithPath | null => {
  const topLevel = readNumber(row.omniscienceAccuracy);
  if (topLevel !== null)
    return { value: topLevel, path: 'omniscienceAccuracy' };
  const breakdown = readRowField(row, [
    'omniscience_breakdown',
    'omniscienceBreakdown',
  ]);
  const direct = readNumber(readPath(breakdown, ['accuracy']));
  if (direct !== null)
    return { value: direct, path: 'omniscienceBreakdown.accuracy' };
  const nested = readNumber(readPath(breakdown, ['total', 'accuracy']));
  return nested === null
    ? null
    : { value: nested, path: 'omniscience_breakdown.total.accuracy' };
};

const readBriefcaseRubric = (
  row: ArtificialAnalysisRow,
): ReadWithPath | null => {
  const breakdown = readRowField(row, [
    'briefcase_breakdown',
    'briefcaseBreakdown',
  ]);
  const flat = readNumber(readPath(breakdown, ['rubricPassRate']));
  if (flat !== null)
    return { value: flat, path: 'briefcaseBreakdown.rubricPassRate' };
  const nested = readNumber(readPath(breakdown, ['rubric', 'pass_rate']));
  return nested === null
    ? null
    : { value: nested, path: 'briefcase_breakdown.rubric.pass_rate' };
};

const extractApiRows = (payload: unknown): ArtificialAnalysisRow[] => {
  if (Array.isArray(payload)) {
    return payload
      .map(asRecord)
      .filter((row): row is ArtificialAnalysisRow => row !== null);
  }
  const root = asRecord(payload);
  if (!root) return [];
  for (const key of ['data', 'models', 'results']) {
    const nested = root[key];
    if (Array.isArray(nested)) {
      return nested
        .map(asRecord)
        .filter((row): row is ArtificialAnalysisRow => row !== null);
    }
    const nestedRecord = asRecord(nested);
    if (nestedRecord && Array.isArray(nestedRecord.models)) {
      return nestedRecord.models
        .map(asRecord)
        .filter((row): row is ArtificialAnalysisRow => row !== null);
    }
  }
  return [];
};

const apiRowKey = (row: ArtificialAnalysisRow): string | null => {
  const value = readRowField(row, [
    'slug',
    'model_slug',
    'modelId',
    'id',
    'name',
  ]);
  return typeof value === 'string' ? slugify(value) : null;
};

const apiFieldValue = (
  row: ArtificialAnalysisRow,
  field: (typeof SCORE_MAPPING)[number],
): number | null => {
  const evaluations = asRecord(row.evaluations);
  const direct = readNumber(readRowField(row, field.aliases));
  const nested = evaluations
    ? readNumber(readRowField(evaluations, field.aliases))
    : null;
  return direct ?? nested;
};

export const compareArtificialAnalysisApi = (
  pageRows: readonly ArtificialAnalysisRow[],
  payload: unknown,
): ArtificialAnalysisApiComparison => {
  const apiRows = extractApiRows(payload);
  const pagesByKey = new Map<string, ArtificialAnalysisRow>();
  for (const row of pageRows) {
    const key = apiRowKey(row);
    if (key) pagesByKey.set(key, row);
  }
  const apiByKey = new Map<string, ArtificialAnalysisRow>();
  for (const row of apiRows) {
    const key = apiRowKey(row);
    if (key) apiByKey.set(key, row);
  }
  const mismatches: ArtificialAnalysisDiscrepancy[] = [];
  let comparedValues = 0;
  let precisionDifferences = 0;
  for (const [key, pageRow] of pagesByKey) {
    const apiRow = apiByKey.get(key);
    if (!apiRow) continue;
    for (const field of SCORE_MAPPING) {
      const pageValue = apiFieldValue(pageRow, field);
      const apiValue = apiFieldValue(apiRow, field);
      if (pageValue === null || apiValue === null) continue;
      comparedValues += 1;
      const delta = Math.abs(pageValue - apiValue);
      if (delta <= 1e-9) continue;
      if (delta <= API_COMPARISON_TOLERANCE + API_COMPARISON_FLOAT_EPSILON) {
        precisionDifferences += 1;
        continue;
      }
      mismatches.push({
        key,
        field: field.field,
        pageValue,
        apiValue,
      });
    }
  }
  return {
    matchedRows: [...pagesByKey.keys()].filter((key) => apiByKey.has(key))
      .length,
    comparedValues,
    mismatches,
    precisionDifferences,
    pageOnlyRows: [...pagesByKey.keys()]
      .filter((key) => !apiByKey.has(key))
      .toSorted(),
    apiOnlyRows: [...apiByKey.keys()]
      .filter((key) => !pagesByKey.has(key))
      .toSorted(),
  };
};

const makeCostRecord = (
  observation: RowObservation,
  row: ArtificialAnalysisRow,
  cost: number | null,
  input: number | null,
  output: number | null,
  intelligenceIndexVersion: string | null,
): CostRecord[] => {
  const identity = modelIdentity(row);
  const key = pageRowKey(row);
  if (!identity || !key) return [];
  const normalizedProfileId =
    identity.resolved.canonicalModelId !== null && identity.effort !== null
      ? `${identity.resolved.canonicalModelId}-${slugify(identity.effort)}`
      : null;
  const common = {
    sourceId: SOURCE_ID,
    model: {
      rawName: identity.rawName,
      canonicalModelId: identity.resolved.canonicalModelId,
      profileId: normalizedProfileId,
    },
    profile: {
      effort: identity.effort,
      thinking: null,
      tools: null,
      harness: null,
      contextWindowTokens: null,
      quantization: null,
      attempts: null,
    },
    benchmarkId: TASK_COST_BENCHMARK_ID,
    benchmarkVersion: null,
    sourceUrl: observationSourceUrl(observation),
    observedAt: observation.page.retrievedAt,
    sourcePublishedAt: null,
    evidenceIds: [observation.page.evidenceId],
    inclusion: 'INCLUDED' as const,
    exclusionReason: null,
  };
  const records: CostRecord[] = [];
  if (cost !== null) {
    records.push(
      CostRecordSchema.parse({
        schemaVersion: 'cost-record-v1',
        id: `${SOURCE_ID}:cost-per-intelligence-index-task:${slugify(key)}`,
        ...common,
        costType: 'MEASURED_TASK',
        metricId: 'cost-per-intelligence-index-task',
        metricName: 'Cost per Intelligence Index task',
        unit: 'USD_PER_TASK',
        benchmarkVersion: intelligenceIndexVersion,
        inputPerMillionTokens: null,
        outputPerMillionTokens: null,
        cost,
        assumptionId: null,
        provenance: {
          cost: {
            evidenceId: observation.page.evidenceId,
            method: 'NEXT_RSC',
            locator: `model slug=${key}; field=intelligenceIndexCostPerTask.cost.total`,
          },
        },
      }),
    );
  }
  if (input !== null && output !== null) {
    records.push(
      CostRecordSchema.parse({
        schemaVersion: 'cost-record-v1',
        id: `${SOURCE_ID}:api-token-price:${slugify(key)}`,
        ...common,
        costType: 'API_STANDARDIZED',
        metricId: 'token-price',
        metricName: 'Artificial Analysis API token price',
        unit: 'USD_PER_MILLION_TOKENS',
        inputPerMillionTokens: input,
        outputPerMillionTokens: output,
        cost: null,
        assumptionId: null,
        provenance: {
          cost: {
            evidenceId: observation.page.evidenceId,
            method: 'NEXT_RSC',
            locator: `model slug=${key}; fields=price1mInputTokens,price1mOutputTokens`,
          },
        },
      }),
    );
  }
  return records;
};

/** The tier a row gets: its name's tier, else its `effort` field. */
const rowEffort = (row: ArtificialAnalysisRow): string | null => {
  const name = readRowField(row, ['name', 'shortName']);
  return (
    (typeof name === 'string' ? parseEffort(name) : null) ?? rowFieldEffort(row)
  );
};

/**
 * The tiers the rows of one slug give, per build. AA keeps superseded builds
 * under the current slug (DeepSeek V4 Pro), told apart by release day, so a
 * row only shares a tier with rows of its own release day; a row without one
 * shares with every row. Each returned list holds the distinct tiers the
 * matching observation's build gives (more than one contradicts AA).
 */
const buildEfforts = (observations: readonly RowObservation[]): string[][] => {
  const rows = observations.map(({ row }) => ({
    day: releaseDay(row),
    effort: rowEffort(row),
  }));
  const byDay = new Map<string | null, Set<string>>();
  for (const { day, effort } of rows) {
    if (effort === null) continue;
    const efforts = byDay.get(day) ?? new Set<string>();
    efforts.add(effort);
    byDay.set(day, efforts);
  }
  const undated = byDay.get(null) ?? new Set<string>();
  const all = new Set([...byDay.values()].flatMap((efforts) => [...efforts]));
  return rows.map(({ day }) =>
    [
      ...(day === null
        ? all
        : new Set([...(byDay.get(day) ?? []), ...undated])),
    ].toSorted(),
  );
};

/**
 * A slug's build is one AA profile, so it has one tier. A row that states
 * none (no tier in its name, no `effort` field) takes the tier the other rows
 * of its build give; otherwise a score read from one page and a cost read
 * from another could land on different efforts. A build whose rows give
 * different tiers is left as captured here; `materializeArtificialAnalysisRsc`
 * stops on it when the profile is eligible.
 */
const withSlugEffort = (observations: RowObservation[]): RowObservation[] => {
  const efforts = buildEfforts(observations);
  return observations.map((observation, index) => {
    const build = efforts[index]!;
    if (rowEffort(observation.row) !== null || build.length !== 1)
      return observation;
    const row = { ...observation.row, effort: build[0] };
    const metadata = ROW_VERSION_METADATA.get(observation.row);
    if (metadata) ROW_VERSION_METADATA.set(row, metadata);
    return { ...observation, row };
  });
};

const uniqueRows = (pages: readonly ArtificialAnalysisPage[]) => {
  const rows = new Map<string, RowObservation[]>();
  for (const page of pages) {
    const parsedRows =
      page.rows ?? extractArtificialAnalysisRscRows(page.html ?? '');
    for (const row of parsedRows) {
      const key = pageRowKey(row);
      if (!key) continue;
      const observations = rows.get(key) ?? [];
      observations.push({ page, row: projectOwnFieldRow(page, row) });
      rows.set(key, observations);
    }
  }
  for (const [key, observations] of rows)
    rows.set(key, withSlugEffort(observations));
  return rows;
};

const hasScore = (observations: readonly RowObservation[]): boolean =>
  APPROVED_SCORE_FIELDS.some((field) =>
    observations.some(({ row }) =>
      isArtificialAnalysisValuePresent(row[field]),
    ),
  );

const hasIntelligenceIndex = (
  observations: readonly RowObservation[],
): boolean =>
  observations.some(
    ({ row }) => readNumberField(row, INTELLIGENCE_INDEX_ALIASES) !== null,
  );

interface LeaderboardMatch {
  /** The leaderboard row and the page that shows it. */
  listed: RowObservation;
  /** The captured profile row carrying the same name and release day. */
  profileRow: ArtificialAnalysisRow;
}

interface LeaderboardJoin {
  /** Profile key → the leaderboard row joined to it. */
  matched: Map<string, LeaderboardMatch>;
  total: number;
  unmatched: string[];
  ambiguous: string[];
  dateMismatches: string[];
}

const releaseDay = (row: ArtificialAnalysisRow): string | null => {
  const value = readRowField(row, ['release_date', 'releaseDate']);
  return typeof value === 'string' ? value.slice(0, 10) : null;
};

/**
 * Join one evaluation page's leaderboard rows to captured profiles.
 *
 * A leaderboard row joins only when exactly one captured profile slug carries
 * the identical `name` (AA's own label, no normalization or fuzzy matching)
 * and one captured row of that slug states both that name and the leaderboard
 * row's release day. A leaderboard row without a release day, a name shared
 * by two slugs, or two leaderboard rows landing on one slug join nothing.
 */
const joinLeaderboardRows = (
  pages: readonly ArtificialAnalysisPage[],
  observationsByKey: ReadonlyMap<string, readonly RowObservation[]>,
  evaluationSlug: string,
): LeaderboardJoin => {
  const keysByName = new Map<string, Set<string>>();
  for (const [key, observations] of observationsByKey) {
    for (const { row } of observations) {
      if (typeof row.slug !== 'string' || typeof row.name !== 'string')
        continue;
      const keys = keysByName.get(row.name) ?? new Set<string>();
      keys.add(key);
      keysByName.set(row.name, keys);
    }
  }
  const join: LeaderboardJoin = {
    matched: new Map(),
    total: 0,
    unmatched: [],
    ambiguous: [],
    dateMismatches: [],
  };
  const conflicted = new Set<string>();
  for (const page of pages) {
    if (page.kind !== 'evaluation' || page.slug !== evaluationSlug) continue;
    const leaderboardRows =
      page.leaderboardRows ??
      (page.html ? extractArtificialAnalysisLeaderboardRows(page.html) : []);
    for (const row of leaderboardRows) {
      const name = row.name as string;
      join.total += 1;
      const keys = [...(keysByName.get(name) ?? [])].toSorted();
      if (keys.length === 0) {
        join.unmatched.push(name);
        continue;
      }
      if (keys.length > 1) {
        join.ambiguous.push(`${name} → ${keys.join(', ')}`);
        continue;
      }
      const key = keys[0]!;
      const listedDay = releaseDay(row);
      // Own-field pages carry sparse rows (e.g. no context window on the
      // CalendarBench and FrontierPhysics pages), so the profile's row from
      // any other page supplies the identity and profile fields first.
      const sameName = observationsByKey
        .get(key)!
        .toSorted(
          (left, right) =>
            Number(isOwnFieldObservation(left)) -
            Number(isOwnFieldObservation(right)),
        )
        .map(({ row: profileRow }) => profileRow)
        .filter(
          (profileRow) =>
            typeof profileRow.slug === 'string' && profileRow.name === name,
        );
      const profileRow =
        listedDay === null
          ? undefined
          : sameName.find((candidate) => releaseDay(candidate) === listedDay);
      if (!profileRow) {
        const profileDays = [
          ...new Set(
            sameName.map((candidate) => releaseDay(candidate) ?? 'none'),
          ),
        ].toSorted();
        join.dateMismatches.push(
          `${name}: leaderboard ${listedDay ?? 'none'}, profile ${key} ${profileDays.join('/')}`,
        );
        continue;
      }
      if (conflicted.has(key)) continue;
      if (join.matched.has(key)) {
        join.matched.delete(key);
        conflicted.add(key);
        join.ambiguous.push(`${name} → ${key} (listed more than once)`);
        continue;
      }
      join.matched.set(key, { listed: { page, row }, profileRow });
    }
  }
  return join;
};

const BRIEFCASE_RUBRIC_MAPPING: ScoreMapping = {
  field: 'briefcase_rubric',
  aliases: [],
  benchmarkId: 'aa-briefcase',
  metricId: 'rubric-score',
  metricName: 'Rubric Score',
  unit: 'percent',
  sourceRole: 'ORGANIZER',
  normalize: true,
  preferredPage: 'aa-briefcase',
};

/**
 * The ATLAS-Finance-AA and MLCR-AA pages publish their pass rate only as a
 * generic `score`, which is not read (own-field pages); candidates come from
 * the model pages' own field. Report every listed row whose candidate is
 * missing or holds a different value, so a profile only the evaluation page
 * shows is not lost silently.
 */
const genericScoreCrossCheck = (
  pages: readonly ArtificialAnalysisPage[],
  candidates: readonly CandidateResult[],
  benchmarkId: 'atlas-finance-aa' | 'mlcr-aa',
) => {
  const rows = candidates.filter(
    (candidate) => candidate.benchmarkId === benchmarkId,
  );
  const byId = new Map(rows.map((candidate) => [candidate.id, candidate]));
  let pageRows = 0;
  let matched = 0;
  const mismatched: string[] = [];
  for (const page of pages) {
    if (page.kind !== 'evaluation' || page.slug !== benchmarkId) continue;
    for (const row of page.rows ??
      extractArtificialAnalysisRscRows(page.html ?? '')) {
      const score = readNumber(row.score);
      const key = pageRowKey(row);
      if (score === null || !key) continue;
      pageRows += 1;
      const candidate = byId.get(`${SOURCE_ID}:${benchmarkId}:${slugify(key)}`);
      if (
        candidate &&
        Math.abs(candidate.rawScore - score) <= API_COMPARISON_FLOAT_EPSILON
      )
        matched += 1;
      else mismatched.push(`\`${key}\``);
    }
  }
  return { rows, pageRows, matched, mismatched: mismatched.toSorted() };
};

export const materializeArtificialAnalysisRsc = (
  allPages: readonly ArtificialAnalysisPage[],
  api: ArtificialAnalysisApiPage | null = null,
  threeD: readonly CandidateResult[] = [],
): ArtificialAnalysisMaterializeResult => {
  const pages = allPages.filter(({ kind }) => kind !== 'decision');
  if (pages.length === 0)
    throw new Error('Artificial Analysis pages are empty');
  const decision = materializeArtificialAnalysisDecision(
    allPages
      .filter(({ kind }) => kind === 'decision')
      .map(({ slug, sourceUrl, evidenceId, retrievedAt, html }) => {
        if (html === undefined)
          throw new Error(`Decision page ${slug} has no captured HTML`);
        return { slug, sourceUrl, evidenceId, retrievedAt, html };
      }),
  );
  const observationsByKey = uniqueRows(pages);
  const rowsByKey = newestBuildRows(observationsByKey);
  const briefcaseLeaderboard = joinLeaderboardRows(
    pages,
    observationsByKey,
    'aa-briefcase',
  );
  const briefcaseLeaderboardFilled: string[] = [];
  const briefcaseLeaderboardDisagreements: string[] = [];
  const allRows = [...rowsByKey.values()]
    .map((observations) => chooseObservation(observations)?.row)
    .filter((row): row is ArtificialAnalysisRow => row !== undefined);
  const activeEntries = [...rowsByKey.entries()].filter(([, observations]) => {
    const observation = chooseObservation(observations);
    return (
      observation !== null &&
      isArtificialAnalysisActiveRow(observation.row) &&
      (hasScore(observations) || hasIntelligenceIndex(observations))
    );
  });
  for (const [key, observations] of activeEntries) {
    const conflict = buildEfforts(observations).find(
      (efforts) => efforts.length > 1,
    );
    if (conflict)
      throw new Error(
        `Artificial Analysis slug ${key} states conflicting efforts: ${conflict.join(', ')}`,
      );
  }

  const minimalWithLow = minimalWithLowProfiles(activeEntries);

  const candidates: CandidateResult[] = [];
  const candidateIds = new Set<string>();
  for (const [key, observations] of activeEntries) {
    const base = chooseObservation(observations);
    if (!base) continue;
    const firstCandidate = candidates.length;
    for (const mapping of SCORE_MAPPING) {
      const observation =
        chooseObservationWithField(
          observations,
          mapping.aliases,
          mapping.preferredPage,
          mapping.benchmarkId === 'gdpval-aa',
        ) ?? base;
      const value = readNumber(readRowField(observation.row, mapping.aliases));
      const derivedObservation =
        value === null && mapping.derived
          ? chooseObservationWithField(
              observations,
              mapping.derived.aliases,
              mapping.preferredPage,
              mapping.benchmarkId === 'gdpval-aa',
            )
          : null;
      const derivedSource = derivedObservation
        ? readNumber(
            readRowField(derivedObservation.row, mapping.derived!.aliases),
          )
        : null;
      if (value === null && derivedSource === null) continue;
      const used = value === null ? derivedObservation! : observation;
      const candidate = makeScoreCandidate(
        used,
        used.row,
        mapping,
        value ?? mapping.derived!.convert(derivedSource!),
        value === null
          ? `model slug=${pageRowKey(used.row) ?? 'unknown'}; field=${mapping.derived!.aliases.find((alias) => isArtificialAnalysisValuePresent(used.row[alias]))}; ${mapping.derived!.description}`
          : `model slug=${pageRowKey(observation.row) ?? 'unknown'}; field=${mapping.aliases.find((alias) => isArtificialAnalysisValuePresent(observation.row[alias])) ?? mapping.field}`,
      );
      if (candidate && !candidateIds.has(candidate.id)) {
        candidateIds.add(candidate.id);
        candidates.push(candidate);
      }
    }
    const intelligenceIndexObservation =
      chooseObservationWithField(
        observations,
        INTELLIGENCE_INDEX_ALIASES,
        undefined,
        true,
      ) ?? base;
    const intelligenceIndex = makeIntelligenceIndexCandidate(
      intelligenceIndexObservation,
      intelligenceIndexObservation.row,
      minimalWithLow.has(key),
    );
    if (intelligenceIndex && !candidateIds.has(intelligenceIndex.id)) {
      candidateIds.add(intelligenceIndex.id);
      candidates.push(intelligenceIndex);
    }
    // Read from the same page the provenance credits. The evaluations payload
    // nests the value at `omniscience_breakdown.total.accuracy` while a model
    // page exposes `omniscienceBreakdown.accuracy`; preferring the evaluations
    // page here produced a locator naming a path that does not exist on the
    // page the reviewer is sent to.
    const omniscienceObservation = chooseObservation(observations) ?? base;
    const omniscienceIndex = makeOmniscienceIndexCandidate(
      omniscienceObservation,
      omniscienceObservation.row,
    );
    if (omniscienceIndex && !candidateIds.has(omniscienceIndex.id)) {
      candidateIds.add(omniscienceIndex.id);
      candidates.push(omniscienceIndex);
    }
    const accuracy = readOmniscienceAccuracy(omniscienceObservation.row);
    if (accuracy !== null) {
      const candidate = makeScoreCandidate(
        omniscienceObservation,
        omniscienceObservation.row,
        {
          field: 'omniscience_accuracy',
          aliases: [],
          benchmarkId: 'aa-omniscience',
          metricId: 'accuracy',
          metricName: 'Accuracy',
          unit: 'percent',
          sourceRole: 'ORGANIZER',
          normalize: true,
          preferredPage: 'omniscience',
        },
        accuracy.value,
        `model slug=${pageRowKey(omniscienceObservation.row) ?? 'unknown'}; field=${accuracy.path}`,
      );
      if (candidate && !candidateIds.has(candidate.id)) {
        candidateIds.add(candidate.id);
        candidates.push(candidate);
      }
    }
    // Any captured row of this profile that still carries the rubric wins
    // over the leaderboard, preferring the AA-Briefcase page's own row.
    const rubricObservation = chooseObservation(
      observations.filter(
        ({ row: observed }) => readBriefcaseRubric(observed) !== null,
      ),
      'aa-briefcase',
    );
    const rubric = rubricObservation
      ? readBriefcaseRubric(rubricObservation.row)
      : null;
    const match = briefcaseLeaderboard.matched.get(key);
    const listedRubric = match
      ? readNumber(match.listed.row.rubricPassRate)
      : null;
    if (rubricObservation && rubric !== null) {
      const candidate = makeScoreCandidate(
        rubricObservation,
        rubricObservation.row,
        BRIEFCASE_RUBRIC_MAPPING,
        rubric.value,
        `model slug=${pageRowKey(rubricObservation.row) ?? 'unknown'}; field=${rubric.path}`,
      );
      if (candidate && !candidateIds.has(candidate.id)) {
        candidateIds.add(candidate.id);
        candidates.push(candidate);
      }
      if (listedRubric !== null && listedRubric !== rubric.value)
        briefcaseLeaderboardDisagreements.push(
          `${key}: ${rubric.path}=${rubric.value}, leaderboard rubricPassRate=${listedRubric}`,
        );
    } else if (match && listedRubric !== null) {
      // No captured profile row carries the rubric; the leaderboard row with
      // the same name and release day does. Identity comes from that profile
      // row, the score and Evidence from the leaderboard page that shows it.
      const { listed, profileRow } = match;
      const candidate = makeScoreCandidate(
        { page: listed.page, row: profileRow },
        profileRow,
        BRIEFCASE_RUBRIC_MAPPING,
        listedRubric,
        `leaderboard row id=${String(listed.row.id)}; name=${JSON.stringify(listed.row.name)} matched exactly to model slug=${key}; field=rubricPassRate`,
      );
      if (candidate && !candidateIds.has(candidate.id)) {
        candidateIds.add(candidate.id);
        candidates.push(
          CandidateResultSchema.parse({
            ...candidate,
            sourceUrl: listed.page.sourceUrl,
          }),
        );
        briefcaseLeaderboardFilled.push(key);
      }
    }
    if (minimalWithLow.has(key)) {
      for (let index = firstCandidate; index < candidates.length; index += 1)
        candidates[index] = excludeAsMinimalBesideLow(candidates[index]!);
    }
  }

  const costsById = new Map<string, CostRecord>();
  let taskCostRows = 0;
  let tokenPriceRows = 0;
  for (const [key, observations] of activeEntries) {
    const observation =
      chooseObservation(observations, 'model-detail') ??
      chooseObservation(observations, 'models');
    if (!observation) continue;
    const row = observation.row;
    const cost = readNumber(
      readPath(readRowField(row, ['intelligenceIndexCostPerTask']), [
        'cost',
        'total',
      ]),
    );
    const input = readNumber(
      readRowField(row, ['price1mInputTokens', 'price_1m_input_tokens']),
    );
    const output = readNumber(
      readRowField(row, ['price1mOutputTokens', 'price_1m_output_tokens']),
    );
    if (cost === null && (input === null || output === null)) continue;
    const records = makeCostRecord(
      observation,
      row,
      cost,
      input,
      output,
      intelligenceIndexVersionFor(observation, row),
    );
    for (const made of records) {
      const record = minimalWithLow.has(key)
        ? excludeAsMinimalBesideLow(made)
        : made;
      if (!costsById.has(record.id)) {
        costsById.set(record.id, record);
        if (record.costType === 'MEASURED_TASK') taskCostRows += 1;
        if (record.costType === 'API_STANDARDIZED') tokenPriceRows += 1;
      }
    }
  }

  const pageRows = rowsByKey.size;
  const activeRows = activeEntries.length;
  const modelsPayloadRows = uniqueRows(
    pages.filter(({ kind }) => kind === 'models'),
  ).size;
  const evaluationPayloadRows = uniqueRows(
    pages.filter(({ kind }) => kind === 'evaluation'),
  ).size;
  const detailPayloadRows = uniqueRows(
    pages.filter(({ kind }) => kind === 'model-detail'),
  ).size;
  const gdpvalEvaluationNormalizedRows = pages
    .filter(({ kind, slug }) => kind === 'evaluation' && slug === 'gdpval-aa')
    .flatMap(
      ({ rows, html }) => rows ?? extractArtificialAnalysisRscRows(html ?? ''),
    )
    .filter(
      (row) =>
        readNumber(
          readRowField(row, ['gdpval_normalized', 'gdpvalNormalized']),
        ) !== null,
    ).length;
  const intelligenceIndexRows = candidates.filter(
    ({ benchmarkId, inclusion }) =>
      benchmarkId === TASK_COST_BENCHMARK_ID && inclusion === 'EXCLUDED',
  ).length;
  const gdpvalRows = candidates.filter(
    ({ benchmarkId }) => benchmarkId === 'gdpval-aa',
  ).length;
  const unresolvedCandidates = candidates.filter(
    ({ model }) => model.canonicalModelId === null,
  ).length;
  const apiComparison = api
    ? compareArtificialAnalysisApi(allRows, api.payload)
    : null;
  const warnings: string[] = [];
  if (!api) warnings.push('API cross-validation was not attempted.');
  if (api && apiComparison && apiComparison.mismatches.length > 0) {
    warnings.push(
      `API cross-validation found ${apiComparison.mismatches.length} overlapping values differing beyond rounding tolerance.`,
    );
  }

  for (const candidate of [...decision.candidates, ...threeD]) {
    if (candidateIds.has(candidate.id))
      throw new Error(`Duplicate AA candidate ${candidate.id}`);
    candidateIds.add(candidate.id);
    candidates.push(candidate);
  }
  candidates.sort((left, right) => left.id.localeCompare(right.id));
  const costs = [...costsById.values()].toSorted((left, right) =>
    left.id.localeCompare(right.id),
  );
  const frontierPhysicsRows = candidates.filter(
    (candidate) => candidate.benchmarkId === 'frontierphysics',
  );
  const calendarBenchRows = candidates.filter(
    (candidate) => candidate.benchmarkId === 'aa-calendarbench',
  );
  const atlasFinance = genericScoreCrossCheck(
    pages,
    candidates,
    'atlas-finance-aa',
  );
  const mlcr = genericScoreCrossCheck(pages, candidates, 'mlcr-aa');
  const validationReport = [
    '# Artificial Analysis acquisition validation',
    '',
    `- Evaluation pages combined: ${ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.map((slug) => `\`${slug}\``).join(', ')}`,
    '- Model-set composition: union every page row, keep non-deleted rows released on or after 2025-08-17 including deprecated models, then fetch `/models/<slug>` detail payloads for task cost and token-price fields.',
    '- `$undefined` is treated as missing data together with `null`; it never creates a CandidateResult or CostRecord.',
    '',
    '## Exact counts',
    '',
    '| Check | Count |',
    '|---|---:|',
    `| Unique profile rows across all captured page payloads | ${pageRows} |`,
    `| Unique profile rows in evaluation-page payloads | ${evaluationPayloadRows} |`,
    `| Unique profile rows in model-detail payloads | ${detailPayloadRows} |`,
    `| Profile rows in the /models payload | ${modelsPayloadRows} |`,
    `| Eligible profile rows (2025-08-17 cutoff, including deprecated) | ${activeRows} |`,
    `| Generated CandidateResults | ${candidates.length} |`,
    `| Intelligence Index candidates (EXCLUDED) | ${intelligenceIndexRows} |`,
    `| GDPval-AA normalized candidates | ${gdpvalRows} |`,
    `| Canonically unresolved candidates | ${unresolvedCandidates} |`,
    `| MEASURED_TASK cost rows | ${taskCostRows} |`,
    `| API_STANDARDIZED token-price rows | ${tokenPriceRows} |`,
    '',
    '## Page composition finding',
    '',
    `- The rendered \`/models\` catalog total is checked separately by the refresh command; its RSC payload exposes ${modelsPayloadRows} selected profile rows in this capture.`,
    `- The evaluation-page payload union exposes ${evaluationPayloadRows} profiles. \`/evaluations/gdpval-aa\` carries ${gdpvalEvaluationNormalizedRows} \`gdpvalNormalized\` values, so normalized GDPval-AA is read from the model-detail payload that actually carries the field.`,
    `- The model-detail payload union exposes ${detailPayloadRows} profiles and is the source for Intelligence Index, normalized GDPval-AA, task cost, and token-price fields when present.`,
    '- Missing Index, score, or cost remains absent; it is not estimated or filled with zero.',
    '',
    '## API cross-validation',
    '',
    api && apiComparison
      ? `- API source: \`${api.sourceUrl}\`; matched rows ${apiComparison.matchedRows}, compared values ${apiComparison.comparedValues}.`
      : '- API source unavailable; page pipeline remains authoritative.',
    ...(api && apiComparison
      ? [
          `- Precision-only differences (API rounds to three decimals, within ${API_COMPARISON_TOLERANCE}): ${apiComparison.precisionDifferences}. These are representation differences, not disagreements.`,
          `- Real differences (beyond ${API_COMPARISON_TOLERANCE}): ${apiComparison.mismatches.length}.`,
        ]
      : []),
    ...(apiComparison && apiComparison.mismatches.length > 0
      ? apiComparison.mismatches
          .slice(0, 50)
          .map(
            ({ key, field, pageValue, apiValue }) =>
              `- Real difference ${key} / ${field}: page=${pageValue}, api=${apiValue}`,
          )
      : ['- No real API differences recorded beyond rounding.']),
    ...warnings.map((warning) => `- Warning: ${warning}`),
    '',
    '## Scope and semantics',
    '',
    '- Artificial Analysis composite indices remain `EXCLUDED`; direct evaluation scores are the only AA rows eligible for the eight-dimensional product score.',
    '- Token prices are `API_STANDARDIZED` and task costs are `MEASURED_TASK`; the two cost semantics are emitted as separate records.',
    '- No missing score, identity, or cost is inferred.',
    '',
    '## Intelligence Index v5 evaluations',
    '',
    'Integrated for scoring on 2026-10-28 (user decision: AA v5 additions are scored).',
    '',
    '| Evaluation page | Field | Benchmark ID | Candidates | Canonically resolved |',
    '|---|---|---|---:|---:|',
    ...V5_EVALUATIONS.map(({ page, field, aliases, benchmarkId }) => {
      const rows = candidates.filter(
        (candidate) =>
          candidate.benchmarkId === benchmarkId &&
          aliases.some((alias) =>
            candidate.provenance.rawScore?.locator.endsWith(`field=${alias}`),
          ),
      );
      return `| \`${page}\` | \`${field}\` | \`${benchmarkId}\` | ${rows.length} | ${rows.filter(({ model }) => model.canonicalModelId !== null).length} |`;
    }),
    '',
    '- `frontier-code-2-0` is read from `frontierCode20` or, since AA renamed it on 2026-12-17, `frontiercode20`. It is shared with the organizer source `frontier-code` (Cognition). AA rows are INDEPENDENT/PARTIAL_SOURCE, so the ORGANIZER row wins every overlapping profile; AA rows only fill profiles Cognition did not run.',
    '- `terminal-bench-4-1` is shared with the organizer source `terminal-bench`. AA rows are INDEPENDENT/PARTIAL_SOURCE, so the ORGANIZER row wins every overlapping profile; AA rows only fill profiles the organizer did not run.',
    '- `critpt-v2` uses the Full Set (`critptAgentic`, the default leaderboard tab). The Index weights the 40-question Hard Subset (`critptAgenticHard`), which is not materialized.',
    `- Not integrated: ${V5_UNINTEGRATED.join('; ')}.`,
    '',
    '## FrontierPhysics',
    '',
    `- Integrated for scoring on 2026-11-26 (user decision). \`frontierphysics\` field candidates: ${frontierPhysicsRows.length}; canonically resolved: ${frontierPhysicsRows.filter(({ model }) => model.canonicalModelId !== null).length}.`,
    '- Standalone evaluation, not part of the Intelligence Index. Score is the mean over three runs per task; Pass@1 and the verifier pass rate in `frontierphysicsBreakdown` are not materialized.',
    '',
    '## AA-CalendarBench',
    '',
    `- Integrated for scoring on 2026-12-12 (user decision). \`calendarbench\` field candidates: ${calendarBenchRows.length}; canonically resolved: ${calendarBenchRows.filter(({ model }) => model.canonicalModelId !== null).length}; EXCLUDED: ${calendarBenchRows.filter(({ inclusion }) => inclusion === 'EXCLUDED').length}.`,
    '- Standalone evaluation, not part of the Intelligence Index. Headline pass^5: share of the 13 scenarios where all five runs pass. Mean Score, Hard Fail Rate and run-to-run SD are not materialized.',
    '',
    '## ATLAS-Finance-AA',
    '',
    `- Integrated for scoring on 2026-12-15 (user decision). \`atlasFinance\` field candidates: ${atlasFinance.rows.length}; canonically resolved: ${atlasFinance.rows.filter(({ model }) => model.canonicalModelId !== null).length}; EXCLUDED: ${atlasFinance.rows.filter(({ inclusion }) => inclusion === 'EXCLUDED').length}.`,
    `- \`/evaluations/atlas-finance-aa\` rows with a Pass Rate \`score\`: ${atlasFinance.pageRows}; equal to the candidate value: ${atlasFinance.matched}; without a candidate or with a different value: ${atlasFinance.mismatched.length ? atlasFinance.mismatched.join(', ') : 'none'}.`,
    '- Standalone evaluation, not part of the Intelligence Index. Headline Pass Rate: share of the attempts (100 tasks, three each) that meet every critical check and trigger no penalty. Rubric Score (partial credit) and the check-category and task-family breakdowns are not materialized.',
    '',
    '## MLCR-AA',
    '',
    `- Integrated for scoring on 2026-12-23 (user decision). \`mlcrOverall\` field candidates: ${mlcr.rows.length}; canonically resolved: ${mlcr.rows.filter(({ model }) => model.canonicalModelId !== null).length}; EXCLUDED: ${mlcr.rows.filter(({ inclusion }) => inclusion === 'EXCLUDED').length}.`,
    `- \`/evaluations/mlcr-aa\` rows with a pass rate \`score\`: ${mlcr.pageRows}; equal to the candidate value: ${mlcr.matched}; without a candidate or with a different value: ${mlcr.mismatched.length ? mlcr.mismatched.join(', ') : 'none'}.`,
    '- Standalone evaluation, not part of the Intelligence Index. Headline pass rate: share of the responses (60 private questions, three each) that a majority of three judges find complete with no claim that contradicts the record. The separate accuracy and completeness rates are not materialized.',
    '',
    '## Minimal and Low of the same model',
    '',
    '- SPEC §4.4 rule 2 exception (user decision 2026-08-22, same rule as ARC Prize): when AA publishes both `minimal` and `low` for one model (the same canonical model when both resolve; otherwise the identical display name without trailing parentheticals), every row of the `minimal` profile (scores, Index and costs) is kept as EXCLUDED evidence with no profile ID, so the product never attributes it to the `low` profile. A `minimal` profile without a `low` sibling is still read as `low`.',
    `- Profiles EXCLUDED: ${minimalWithLow.size}${
      minimalWithLow.size
        ? ` (${[...minimalWithLow]
            .map(
              ([key, siblings]) =>
                `${slugify(key)}, low sibling ${siblings.map((sibling) => slugify(sibling)).join(', ')}`,
            )
            .toSorted()
            .join('; ')})`
        : ''
    }.`,
    '',
    ...decision.report,
    ...(threeD.length
      ? [
          '## AA-3D v2',
          '',
          AA_3D_NOTE,
          `Displayed rows matching the two payload counts: ${threeD.length}.`,
          '',
        ]
      : []),
    '## AA-Briefcase leaderboard join',
    '',
    `- \`/evaluations/aa-briefcase\` leaderboard rows (display name and internal UUID, no slug): ${briefcaseLeaderboard.total}.`,
    `- Joined to exactly one captured profile row with the identical \`name\` and release day: ${briefcaseLeaderboard.matched.size}.`,
    `- Rubric rows read from the leaderboard because no captured row of the profile carries \`briefcaseBreakdown.rubricPassRate\`: ${briefcaseLeaderboardFilled.length}${briefcaseLeaderboardFilled.length ? ` (${briefcaseLeaderboardFilled.toSorted().join(', ')})` : ''}.`,
    `- Profile-row rubric and leaderboard rubric disagree: ${briefcaseLeaderboardDisagreements.length}${briefcaseLeaderboardDisagreements.length ? ` (${briefcaseLeaderboardDisagreements.toSorted().join('; ')})` : ''}. The profile-row value is kept.`,
    `- Not joined: ${briefcaseLeaderboard.unmatched.length} names match no captured profile (no identity is inferred); ${briefcaseLeaderboard.ambiguous.length} ambiguous${briefcaseLeaderboard.ambiguous.length ? ` (${briefcaseLeaderboard.ambiguous.toSorted().join('; ')})` : ''}; ${briefcaseLeaderboard.dateMismatches.length} release-day mismatches or missing release days${briefcaseLeaderboard.dateMismatches.length ? ` (${briefcaseLeaderboard.dateMismatches.toSorted().join('; ')})` : ''}.`,
    '',
  ].join('\n');

  return {
    candidates,
    costs,
    validationReport,
    pageRows,
    activeRows,
    activeProfileKeys: activeEntries.map(([key]) => slugify(key)).toSorted(),
    activeProfileEfforts: new Map(
      activeEntries.map(([key, observations]) => [
        slugify(key),
        modelIdentity(chooseObservation(observations)!.row)?.effort ?? null,
      ]),
    ),
    minimalWithLowProfiles: new Map(
      [...minimalWithLow].map(([key, siblings]) => [
        slugify(key),
        siblings.map((sibling) => slugify(sibling)),
      ]),
    ),
    intelligenceIndexRows,
    gdpvalRows,
    taskCostRows,
    tokenPriceRows,
    unresolvedCandidates,
    apiComparison,
    warnings,
  };
};

export interface CapturedPageReference {
  kind: ArtificialAnalysisPage['kind'];
  slug: string;
  sourceUrl: string;
  evidenceId: string;
}

/**
 * The pages one refresh read, in reading order. Evidence is keyed by content,
 * so URLs answering with identical bytes share one record and the index alone
 * cannot say which pages were read or in what order; row selection depends on
 * both. The refresh stores this list on the models-page Evidence.
 */
export const capturedPageReferences = (
  pages: readonly ArtificialAnalysisPage[],
): CapturedPageReference[] =>
  pages.map(({ kind, slug, sourceUrl, evidenceId }) => ({
    kind,
    slug,
    sourceUrl,
    evidenceId,
  }));

/** The stored list, or null for snapshots written before it was recorded. */
export const readCapturedPageReferences = (
  metadata: Record<string, unknown>,
): CapturedPageReference[] | null => {
  const value = metadata.capturedPages;
  if (!Array.isArray(value)) return null;
  return value.map((entry, index) => {
    const page = asRecord(entry);
    const { kind, slug, sourceUrl, evidenceId } = page ?? {};
    if (
      (kind !== 'models' &&
        kind !== 'evaluation' &&
        kind !== 'model-detail' &&
        kind !== 'decision') ||
      typeof slug !== 'string' ||
      typeof sourceUrl !== 'string' ||
      typeof evidenceId !== 'string'
    )
      throw new Error(`Invalid capturedPages entry ${index}`);
    return { kind, slug, sourceUrl, evidenceId };
  });
};

const MODELS_PAGE_URL = 'https://artificialanalysis.ai/models';
const API_MODELS_URL = 'https://artificialanalysis.ai/api/v2/data/llms/models';

const isPageEvidence = ({ requestUrl }: EvidenceRecord): boolean =>
  requestUrl === MODELS_PAGE_URL ||
  requestUrl.startsWith(`${MODELS_PAGE_URL}/`) ||
  requestUrl.startsWith('https://artificialanalysis.ai/evaluations/');

/**
 * The pages and API response of the current snapshot, rebuilt from the saved
 * Evidence index for every offline path.
 *
 * The index also keeps earlier captures as Evidence for retained rows. One
 * refresh stamps every capture with the same time, so the latest time
 * identifies the current snapshot. Pages follow the recorded reading list when
 * the snapshot has one. Older snapshots get one page per surviving record,
 * models first, then evaluations in their configured order, then detail pages
 * by slug: scores and rows reproduce, the Evidence page a row cites may not.
 */
export const currentArtificialAnalysisCapture = (
  evidence: readonly EvidenceRecord[],
  readArtifact: (record: EvidenceRecord) => string,
): { pages: ArtificialAnalysisPage[]; apiRecord: EvidenceRecord | null } => {
  // The standalone 3D leaderboard may have been refreshed separately.
  const pageRecords = evidence.filter(
    (record) => isPageEvidence(record) && record.requestUrl !== AA_3D_URL,
  );
  const capturedAt = pageRecords
    .map(({ retrievedAt }) => retrievedAt)
    .toSorted()
    .at(-1);
  if (capturedAt === undefined)
    throw new Error('Artificial Analysis RSC page evidence not found');
  const currentRecords = pageRecords.filter(
    ({ retrievedAt }) => retrievedAt === capturedAt,
  );
  const rowsByEvidence = new Map(
    currentRecords.map((record) => [
      record.id,
      extractArtificialAnalysisRscRows(readArtifact(record)),
    ]),
  );
  const modelsRecord = currentRecords.find(
    ({ requestUrl }) => requestUrl === MODELS_PAGE_URL,
  );
  const evaluationOrder = (slug: string): number =>
    (ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS as readonly string[]).indexOf(slug);
  const rank = (page: CapturedPageReference): number =>
    page.kind === 'models'
      ? -1
      : page.kind === 'evaluation'
        ? evaluationOrder(page.slug)
        : page.kind === 'decision'
          ? ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.length
          : ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.length + 1;
  const references =
    (modelsRecord ? readCapturedPageReferences(modelsRecord.metadata) : null) ??
    currentRecords
      .map(({ id, requestUrl }): CapturedPageReference => {
        const segment = requestUrl.split('/').at(-1) ?? requestUrl;
        const isModels = requestUrl === MODELS_PAGE_URL;
        const isDetail = requestUrl.startsWith(`${MODELS_PAGE_URL}/`);
        return {
          kind: isModels
            ? 'models'
            : isDetail
              ? 'model-detail'
              : isArtificialAnalysisDecisionSlug(segment)
                ? 'decision'
                : 'evaluation',
          slug: isModels
            ? 'models'
            : isDetail
              ? decodeURIComponent(segment)
              : segment,
          sourceUrl: requestUrl,
          evidenceId: id,
        };
      })
      .toSorted(
        (left, right) =>
          rank(left) - rank(right) || left.slug.localeCompare(right.slug),
      );
  return {
    pages: references.map((page): ArtificialAnalysisPage => {
      const rows = rowsByEvidence.get(page.evidenceId);
      if (!rows)
        throw new Error(
          `Artificial Analysis page ${page.sourceUrl} cites Evidence outside the current capture: ${page.evidenceId}`,
        );
      const record = currentRecords.find(({ id }) => id === page.evidenceId)!;
      if (page.kind === 'decision')
        return {
          ...page,
          retrievedAt: capturedAt,
          rows: [],
          html: readArtifact(record),
        };
      if (page.kind !== 'evaluation')
        return { ...page, retrievedAt: capturedAt, rows };
      return {
        ...page,
        retrievedAt: capturedAt,
        rows,
        leaderboardRows: extractArtificialAnalysisLeaderboardRows(
          readArtifact(record),
        ),
      };
    }),
    apiRecord:
      evidence.find(
        ({ requestUrl, method, retrievedAt }) =>
          requestUrl === API_MODELS_URL &&
          method === 'API_RESPONSE' &&
          retrievedAt === capturedAt,
      ) ?? null,
  };
};

/**
 * Profile slugs the previous snapshot read scores from, taken from its
 * provenance locators (`model slug=<slug>`). The refresh re-fetches their own
 * detail pages, because AA's comparison charts on other pages rotate and a
 * profile that drops out of every chart would otherwise vanish from the
 * capture while AA still lists it. Fallback keys (names, the literal
 * `unknown`, UUID row IDs) are skipped.
 */
export const previousArtificialAnalysisProfileSlugs = (
  candidates: readonly CandidateResult[],
): string[] => {
  const slugs = new Set<string>();
  for (const candidate of candidates) {
    for (const entry of Object.values(candidate.provenance ?? {})) {
      const slug = /model slug=([^;\s]+)/u.exec(entry?.locator ?? '')?.[1];
      if (
        slug !== undefined &&
        slug !== 'unknown' &&
        /^[a-z0-9][a-z0-9._-]*$/u.test(slug) &&
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(
          slug,
        )
      )
        slugs.add(slug);
    }
  }
  return [...slugs].toSorted();
};

/**
 * Benchmarks whose rows are carried forward when AA stops exposing them for a
 * profile it still lists. Row IDs are `artificial-analysis:<benchmark>:<slug>`.
 */
const RETAINED_BENCHMARKS = {
  briefcase: { benchmarkId: 'aa-briefcase', metricId: 'rubric-score' },
  critpt: { benchmarkId: 'critpt-v2', metricId: 'accuracy' },
} as const;
type RetainedBenchmark =
  (typeof RETAINED_BENCHMARKS)[keyof typeof RETAINED_BENCHMARKS];
const retainedIdPrefix = ({ benchmarkId }: RetainedBenchmark) =>
  `${SOURCE_ID}:${benchmarkId}:`;
/** Profile slug of a retainable row ID, or null for any other row. */
const retainedRowSlug = (id: string): string | null => {
  for (const benchmark of Object.values(RETAINED_BENCHMARKS)) {
    const prefix = retainedIdPrefix(benchmark);
    if (id.startsWith(prefix)) return id.slice(prefix.length);
  }
  return null;
};

/**
 * Identity the materializer gives a stored retained row (AA-Briefcase or
 * CritPt v2) today. A stored row no longer carries AA's `effort` field. When its name states no tier,
 * its stored effort is kept: the score was measured at that tier, even if AA
 * has since relabelled the slug. Only a row stored with null effort, captured
 * before the field was read, takes the tier the same slug gets in the current
 * capture (`efforts`, from `activeProfileEfforts`), so it meets a current row
 * of the same profile under the same effort.
 */
export const artificialAnalysisIdentity =
  (
    efforts: ReadonlyMap<string, string | null>,
    resolve: (rawName: string, fieldEffort: string | null) => ModelIdentity = (
      rawName,
      fieldEffort,
    ) => resolveModel(rawName, SOURCE_ID, fieldEffort),
  ) =>
  ({
    id,
    model,
    profile,
  }: Pick<CandidateResult, 'id' | 'model' | 'profile'>): CurrentIdentity => {
    const slug = retainedRowSlug(id);
    const nameEffort = parseEffort(model.rawName);
    // A stored `minimal` predates the `minimal` = `low` rule for the field.
    const stored = profile.effort === 'minimal' ? 'low' : profile.effort;
    const fieldEffort =
      nameEffort === null
        ? (stored ?? (slug === null ? null : efforts.get(slug)) ?? null)
        : null;
    const { canonicalModelId, profileId } = resolve(model.rawName, fieldEffort);
    return {
      canonicalModelId,
      profileId,
      effort: nameEffort ?? fieldEffort,
    };
  };

interface ArtificialAnalysisRetention {
  candidates: CandidateResult[];
  retained: CandidateResult[];
  /** Retained rows whose identity the current catalog changed. */
  reresolved: string[];
}

/**
 * Carry forward rows of one retained benchmark the source stopped exposing.
 * A previous row is kept unchanged (score, observedAt, Evidence) only when
 * today's capture has no row with the same ID, the same profile slug is still
 * an eligible (non-deleted, in-window, newest-build) profile today, and no
 * current row of that benchmark and metric already covers the same canonical
 * model and effort. A retained row's identity is re-resolved from its raw
 * name against the current catalog before that comparison.
 */
const retainArtificialAnalysisRows = (
  benchmark: RetainedBenchmark,
  current: readonly CandidateResult[],
  previous: readonly CandidateResult[],
  activeProfileKeys: readonly string[],
  resolveIdentity: (row: CandidateResult) => CurrentIdentity,
): ArtificialAnalysisRetention => {
  const prefix = retainedIdPrefix(benchmark);
  const isRetainable = (row: CandidateResult) =>
    row.sourceId === SOURCE_ID &&
    row.benchmarkId === benchmark.benchmarkId &&
    row.metric.id === benchmark.metricId &&
    row.id.startsWith(prefix);
  // Effort when known; otherwise the exact resolved profile, so a renamed
  // slug with null effort cannot sit beside its replacement.
  const identity = (row: CandidateResult): string | null => {
    if (row.model.canonicalModelId === null) return null;
    if (row.profile.effort !== null)
      return JSON.stringify([row.model.canonicalModelId, row.profile.effort]);
    return row.model.profileId
      ? JSON.stringify([
          row.model.canonicalModelId,
          'profile',
          row.model.profileId,
        ])
      : null;
  };
  const currentIds = new Set(current.map(({ id }) => id));
  // An EXCLUDED row (e.g. a `minimal` profile beside its `low` sibling)
  // does not cover its canonical model and effort.
  const currentIdentities = new Set(
    current
      .filter((row) => isRetainable(row) && row.inclusion === 'INCLUDED')
      .map(identity)
      .filter((value): value is string => value !== null),
  );
  const active = new Set(activeProfileKeys);
  const removed = withCurrentIdentity(
    previous.filter(
      (row) =>
        isRetainable(row) &&
        !currentIds.has(row.id) &&
        active.has(row.id.slice(prefix.length)),
    ),
    resolveIdentity,
  );
  // A `minimal` row kept beside its `low` sibling is evidence, not a
  // competing measurement of that profile, so a current `low` row does not
  // cover it.
  const retained = removed.rows.filter((row) => {
    const key = identity(row);
    return (
      key === null ||
      isMinimalBesideLowExclusion(row) ||
      !currentIdentities.has(key)
    );
  });
  return {
    candidates: [...current, ...retained].toSorted((left, right) =>
      left.id.localeCompare(right.id),
    ),
    retained,
    reresolved: retained.flatMap(({ id }) => removed.changes.get(id) ?? []),
  };
};

/**
 * Carry forward AA-Briefcase rubric rows the source stopped exposing.
 *
 * Since 2026-11-14 the model-detail payloads give only the Briefcase Elo. The
 * evaluation page still lists rubric pass rates, in profile rows for a subset
 * and in a leaderboard table joined by exact name for the rest. A previous
 * rubric row is kept unchanged (score, observedAt, Evidence) only when
 * today's capture has no row with the same ID, the same profile slug is still
 * an eligible (non-deleted, in-window, newest-build) profile today, and no
 * current rubric row already covers the same canonical model and effort.
 * Profiles AA no longer lists, or now filters out, are not retained. A
 * retained row's identity is re-resolved from its raw name against the
 * current catalog before that comparison; score and Evidence stay as captured.
 */
export const retainArtificialAnalysisBriefcaseRows = (
  current: readonly CandidateResult[],
  previous: readonly CandidateResult[],
  activeProfileKeys: readonly string[],
  resolveIdentity: (row: CandidateResult) => CurrentIdentity,
): ArtificialAnalysisRetention =>
  retainArtificialAnalysisRows(
    RETAINED_BENCHMARKS.briefcase,
    current,
    previous,
    activeProfileKeys,
    resolveIdentity,
  );

/**
 * Carry forward CritPt v2 Full Set rows the source stopped exposing.
 *
 * Until 2026-12-08 several evaluation pages embedded the named `critptAgentic`
 * field for extra profiles. Since 2026-12-10 each evaluation page carries only
 * a generic `score` for its own benchmark, so only the profiles listed on the
 * CritPt page itself (`initialModels` list `slug=critpt-v2`) are re-observed.
 * Rows of other still-eligible profiles are kept under the same rule as
 * AA-Briefcase (`retainArtificialAnalysisRows`).
 */
export const retainArtificialAnalysisCritptRows = (
  current: readonly CandidateResult[],
  previous: readonly CandidateResult[],
  activeProfileKeys: readonly string[],
  resolveIdentity: (row: CandidateResult) => CurrentIdentity,
): ArtificialAnalysisRetention =>
  retainArtificialAnalysisRows(
    RETAINED_BENCHMARKS.critpt,
    current,
    previous,
    activeProfileKeys,
    resolveIdentity,
  );

/**
 * Every AA carry-forward, as the online refresh and the offline rebuild apply
 * it. The benchmarks never share rows, so the order does not matter.
 */
export const retainArtificialAnalysisSnapshotRows = (
  current: readonly CandidateResult[],
  previous: readonly CandidateResult[],
  activeProfileKeys: readonly string[],
  resolveIdentity: (row: CandidateResult) => CurrentIdentity,
): {
  candidates: CandidateResult[];
  briefcase: ArtificialAnalysisRetention;
  critpt: ArtificialAnalysisRetention;
} => {
  const briefcase = retainArtificialAnalysisBriefcaseRows(
    current,
    previous,
    activeProfileKeys,
    resolveIdentity,
  );
  const critpt = retainArtificialAnalysisCritptRows(
    briefcase.candidates,
    previous,
    activeProfileKeys,
    resolveIdentity,
  );
  return { candidates: critpt.candidates, briefcase, critpt };
};

/**
 * Validation-report sections and manifest notes for the retained rows.
 * `materialized` is the capture before retention.
 */
export const artificialAnalysisRetentionReport = (
  materialized: readonly CandidateResult[],
  {
    briefcase,
    critpt,
  }: Pick<
    ReturnType<typeof retainArtificialAnalysisSnapshotRows>,
    'briefcase' | 'critpt'
  >,
): {
  briefcaseCurrentRows: number;
  critptCurrentRows: number;
  briefcaseNote: string;
  critptNote: string;
  lines: string[];
} => {
  const count = (benchmarkId: string) =>
    materialized.filter((row) => row.benchmarkId === benchmarkId).length;
  const briefcaseCurrentRows = count(RETAINED_BENCHMARKS.briefcase.benchmarkId);
  const critptCurrentRows = count(RETAINED_BENCHMARKS.critpt.benchmarkId);
  const briefcaseNote = `AA-Briefcase rubric rows: ${briefcaseCurrentRows} observed in this capture; ${briefcase.retained.length} retained unchanged from the previous snapshot because the profile is still listed but neither its profile row nor the AA-Briefcase leaderboard (joined by exact name) exposes rubricPassRate (original score, observedAt and Evidence kept; not re-observed).`;
  const critptNote = `CritPt v2 Full Set rows: ${critptCurrentRows} observed in this capture; ${critpt.retained.length} retained unchanged from the previous snapshot because the profile is still listed but, since 2026-12-10, only the CritPt evaluation page's own list (slug=critpt-v2) carries the Full Set score and it does not list this profile (original score, observedAt and Evidence kept; not re-observed).`;
  const rows = (retention: ArtificialAnalysisRetention) =>
    retention.retained.map(
      (row) =>
        `- ${row.id}: ${row.rawScore}; observed ${row.observedAt}; Evidence ${row.evidenceIds.join(', ')}.`,
    );
  const reresolved = (retention: ArtificialAnalysisRetention) =>
    `- Retained rows re-resolved against the current model catalog (score and Evidence unchanged): ${retention.reresolved.join('; ') || 'none'}.`;
  return {
    briefcaseCurrentRows,
    critptCurrentRows,
    briefcaseNote,
    critptNote,
    lines: [
      '',
      '## AA-Briefcase rows retained from the previous snapshot',
      '',
      `- ${briefcaseNote}`,
      '- Retention rule: a previous `aa-briefcase` rubric row is kept only when this capture has no row with the same ID, the same profile slug is still an eligible (non-deleted, in-window, newest-build) profile, and no current rubric row covers the same canonical model and effort. Values present in this capture always win.',
      ...rows(briefcase),
      reresolved(briefcase),
      '',
      '## CritPt v2 rows retained from the previous snapshot',
      '',
      `- ${critptNote}`,
      '- Retention rule: same as AA-Briefcase. A previous `critpt-v2` accuracy row is kept only when this capture has no row with the same ID, the same profile slug is still an eligible (non-deleted, in-window, newest-build) profile, and no current `critpt-v2` row covers the same canonical model and effort. Values present in this capture always win.',
      ...rows(critpt),
      reresolved(critpt),
    ],
  };
};

/**
 * One AA snapshot: the capture's candidates and costs, and the rows carried
 * forward from the previous snapshot. The online refresh and every offline
 * rebuild go through this one composition, so a rebuild cannot drop rows the
 * refresh carried forward.
 */
export const materializeArtificialAnalysisSnapshot = (
  pages: readonly ArtificialAnalysisPage[],
  api: ArtificialAnalysisApiPage | null,
  previousCandidates: readonly CandidateResult[],
  threeD: readonly CandidateResult[] = [],
): {
  materialized: ArtificialAnalysisMaterializeResult;
  retention: ReturnType<typeof retainArtificialAnalysisSnapshotRows>;
} => {
  const materialized = materializeArtificialAnalysisRsc(pages, api, threeD);
  // SPEC §4.4 rule 2 is decided again for stored rows before the carry-forward
  // coverage check: a `minimal` row whose profile has a `low` sibling today is
  // excluded (and so kept beside the `low` row), and one excluded earlier is
  // read as `low` again once the sibling is gone.
  const besideLow = materialized.minimalWithLowProfiles;
  const previous = previousCandidates.map((row) => {
    const slug = retainedRowSlug(row.id);
    if (slug === null) return row;
    if (besideLow.has(slug))
      return isMinimalBesideLowExclusion(row)
        ? row
        : excludeAsMinimalBesideLow(row);
    return isMinimalBesideLowExclusion(row) ? includeAsLow(row) : row;
  });
  const identity = artificialAnalysisIdentity(
    materialized.activeProfileEfforts,
  );
  const retention = retainArtificialAnalysisSnapshotRows(
    materialized.candidates,
    previous,
    materialized.activeProfileKeys,
    (row) => {
      const resolved = identity(row);
      const slug = retainedRowSlug(row.id);
      return slug !== null && besideLow.has(slug)
        ? { ...resolved, profileId: null }
        : resolved;
    },
  );
  return { materialized, retention };
};

/**
 * The same snapshot rebuilt offline from the saved Evidence index: the pages
 * and API response of the current capture only, in the recorded reading
 * order. The snapshot and the cost rebuilds both use it.
 */
export const rebuildArtificialAnalysisSnapshot = (
  evidence: readonly EvidenceRecord[],
  readArtifact: (record: EvidenceRecord) => string,
  previousCandidates: readonly CandidateResult[],
): ReturnType<typeof materializeArtificialAnalysisSnapshot> => {
  const { pages, apiRecord } = currentArtificialAnalysisCapture(
    evidence,
    readArtifact,
  );
  const api = apiRecord
    ? {
        sourceUrl: apiRecord.requestUrl,
        evidenceId: apiRecord.id,
        retrievedAt: apiRecord.retrievedAt,
        payload: JSON.parse(readArtifact(apiRecord)) as unknown,
      }
    : null;
  const leaderboard = evidence.find(
    (record) => record.requestUrl === AA_3D_URL,
  );
  return materializeArtificialAnalysisSnapshot(
    pages,
    api,
    previousCandidates,
    leaderboard ? materializeAA3D(readArtifact(leaderboard), leaderboard) : [],
  );
};
