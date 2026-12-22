import { median } from './statistics';
import type {
  DashboardProduct as ProductVersion,
  DashboardEvidence as ProductEvidence,
} from './dashboard-data';
import type { DimensionId, ModelProfile } from '@llm-bench/benchmark-data';

export type ProductPreset = ProductVersion['presets'][number];
export type LeaderboardRow = ProductPreset['leaderboard'][number];

/**
 * A product paired with the leaderboard of one preset.
 *
 * Ruling R1 makes the preset the scoring basis, so there is no product-wide
 * leaderboard to read any more. Resolving it once here, rather than threading a
 * preset id through every component, keeps a single place where "which scores
 * am I looking at" is decided.
 */
export type PresetProductVersion<T extends ProductVersion = ProductVersion> =
  T & {
    activePreset: ProductPreset;
    leaderboard: LeaderboardRow[];
  };

/**
 * The preset a view is rendered under.
 *
 * Ruling R1 made the selected benchmark set the scoring basis, so a leaderboard
 * only means something next to the preset that produced it. N10c turns the id
 * into a query parameter, so the id arrives from the URL when there is one.
 */
export const resolveActivePreset = (
  product: ProductVersion,
  presetId?: string | undefined,
): ProductPreset => {
  const wanted = presetId ?? product.defaultPresetId;
  const preset =
    product.presets.find(({ id }) => id === wanted) ??
    product.presets.find(({ id }) => id === product.defaultPresetId);
  if (!preset) {
    throw new Error(
      `product has no preset ${wanted} and no default ${product.defaultPresetId}`,
    );
  }
  return preset;
};

export const withActivePreset = <T extends ProductVersion>(
  product: T,
  presetId?: string | undefined,
): PresetProductVersion<T> => {
  const activePreset = resolveActivePreset(product, presetId);
  return { ...product, activePreset, leaderboard: activePreset.leaderboard };
};

type CostPoint = ProductVersion['costs'][number] & {
  /** Original publisher when a vendor supplements a benchmark's chart. */
  reportedSourceId?: string;
};

/**
 * Equal weight per benchmark cost group, renormalised over the groups a model
 * has. Vendor previews supplement a group's data without adding another weight.
 */
export const COST_SOURCE_WEIGHTS = {
  'artificial-analysis': 1 / 9,
  livebench: 1 / 9,
  deepswe: 1 / 9,
  'frontier-code': 1 / 9,
  'arc-prize': 1 / 9,
  'vals-ai': 1 / 9,
  'zapier-automationbench': 1 / 9,
  cursorbench: 1 / 9,
  'agents-last-exam': 1 / 9,
} as const;

/** Sources the advanced chart enables initially; their intersection stays stable. */
export const ADVANCED_COST_SOURCE_IDS = [
  'artificial-analysis',
  'frontier-code',
  'arc-prize',
  'zapier-automationbench',
] as const;

/**
 * DeepSWE, CursorBench and Agents' Last Exam are selectable but start off, so
 * adding one never shrinks the initial intersection of the default selection.
 */
export const AVAILABLE_ADVANCED_COST_SOURCE_IDS = [
  ...ADVANCED_COST_SOURCE_IDS,
  'deepswe',
  'cursorbench',
  'agents-last-exam',
] as const;

export type AdvancedCostSourceId =
  (typeof AVAILABLE_ADVANCED_COST_SOURCE_IDS)[number];

export const COST_EFFORT_ORDER = [
  'non-reasoning',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
  'persistent',
] as const;

const COST_EFFORT_RANK: ReadonlyMap<string, number> = new Map(
  COST_EFFORT_ORDER.map((effort, index) => [effort, index]),
);

const isTaskCost = (point: CostPoint): boolean =>
  (point.costType === 'MEASURED_TASK' || point.costType === 'AGENT_TASK') &&
  point.unit === 'USD_PER_TASK';

export interface WeightedCostPoint {
  modelId: string;
  profileId: string;
  /** Profiles selected independently for each source in this blended point. */
  selectedProfileIds: string[];
  providerId: string;
  displayName: string;
  performance: number;
  normalizedCost: number;
  sourceCount: number;
  sourceWeight: number;
  sourceCosts: Array<{
    sourceId: string;
    reportedSourceId?: string;
    cost: number;
    normalizedCost: number;
    weight: number;
    profileId: string;
    performance: number;
    /** Source-local score on this source's declared basis; null when it has none. */
    sourceScore: number | null;
    scoreBasis: CostSourceScoreBasisId;
    scoreBenchmarkId: string | null;
    scoreBenchmarkVersion?: string | null;
    metricName: string;
    sourceUrl: string;
  }>;
}

export interface AdvancedCostSourceDetail {
  sourceId: AdvancedCostSourceId;
  reportedSourceId?: string;
  cost: number;
  normalizedCost: number;
  score: number;
  /** The score is intentionally source-local; it is never ProductCost.performance. */
  scoreBasis:
    | 'AA_INTELLIGENCE_INDEX'
    | 'DEEPSWE_1_1'
    | 'FRONTIER_CODE_2_0'
    | 'ARC_AGI'
    | 'ZAPIER_AUTOMATIONBENCH_1_5'
    | 'CURSORBENCH_4'
    | 'AGENTS_LAST_EXAM';
  scoreBenchmarkId: string;
  scoreBenchmarkVersion?: string | null;
  metricName: string;
  sourceUrl: string;
  benchmarkId: string | null;
  evidenceIds: string[];
}

export interface AdvancedCostPoint {
  modelId: string;
  profileId: string;
  providerId: string;
  displayName: string;
  effort: string;
  isDefaultEffort: boolean;
  /**
   * The selected sources' blended cost index (0-100), NOT dollars. Per-source USD
   * lives on `sources[].cost`; the two must never be confused on an axis.
   */
  costIndex: number;
  /** Arithmetic mean of the selected sources' own scores, raw and unnormalized. */
  score: number;
  sources: AdvancedCostSourceDetail[];
}

export interface AdvancedCostSeries {
  seriesId: string;
  modelId: string;
  providerId: string;
  displayName: string;
  points: AdvancedCostPoint[];
}

export interface AdvancedCostEffortOption {
  profileId: string;
  effort: string;
  isDefaultEffort: boolean;
  /** Sources that pair a score and task cost for this profile on their own. */
  sourceIds: AdvancedCostSourceId[];
}

export interface AdvancedCostModelOption {
  seriesId: string;
  modelId: string;
  providerId: string;
  displayName: string;
  efforts: AdvancedCostEffortOption[];
}

export const compareDefaultLeaderboardRows = (
  left: LeaderboardRow,
  right: LeaderboardRow,
): number =>
  (right.overallScore ?? Number.NEGATIVE_INFINITY) -
    (left.overallScore ?? Number.NEGATIVE_INFINITY) ||
  left.profileId.localeCompare(right.profileId);

export const profileById = (
  product: ProductVersion,
  profileId: string,
): ModelProfile | undefined =>
  product.profiles.find((profile) => profile.id === profileId);

export const getProfileIdentity = (profile: ModelProfile): string => {
  const effort = profile.attributes.effort ?? 'default';
  return effort.toLocaleLowerCase() === 'xhigh' ? 'xHigh' : effort;
};

export const getProfileDisplayName = (profile: ModelProfile): string =>
  `${profile.baseModelName} · ${getProfileIdentity(profile)}`;

export const getRepresentativeRows = (
  product: PresetProductVersion,
): LeaderboardRow[] => {
  const rows = new Map<string, LeaderboardRow>();
  product.leaderboard.forEach((row) => {
    const current = rows.get(row.modelId);
    if (!current || compareDefaultLeaderboardRows(row, current) < 0) {
      rows.set(row.modelId, row);
    }
  });
  return [...rows.values()]
    .sort(compareDefaultLeaderboardRows)
    .map((row, index) => ({
      ...row,
      rank: row.overallScore === null ? null : index + 1,
    }));
};

const includedEvidenceForProfile = (
  product: ProductVersion,
  profileId: string,
): ProductEvidence[] =>
  product.evidence.filter(
    (result) =>
      result.inclusion === 'INCLUDED' &&
      result.model.profileId === profileId &&
      result.normalizedScore !== null,
  );

/**
 * Return the display-set cells that are absent for a product profile.
 * Completeness is based on explicit included evidence, not on an aggregate
 * dimension score, so a benchmark mapped to the same dimension as another
 * benchmark cannot mask a missing cell.
 */
export const getMissingDisplaySetBenchmarks = (
  product: ProductVersion,
  profileId: string,
  displaySet: { benchmarkIds: readonly string[] } | null,
): string[] => {
  if (!displaySet) return [];
  const available = new Set(
    includedEvidenceForProfile(product, profileId).map(
      ({ benchmarkId }) => benchmarkId,
    ),
  );
  return displaySet.benchmarkIds.filter(
    (benchmarkId) => !available.has(benchmarkId),
  );
};

export const hasCompleteDisplaySet = (
  product: ProductVersion,
  profileId: string,
  displaySet: { benchmarkIds: readonly string[] } | null,
): boolean =>
  displaySet !== null &&
  getMissingDisplaySetBenchmarks(product, profileId, displaySet).length === 0;

export const hasCompleteDimensionScores = (row: LeaderboardRow): boolean =>
  row.overallScore !== null &&
  row.dimensions.every(({ score }) => score !== null);

/**
 * A main-screen profile must pass both the explicit benchmark matrix and the
 * no-N/A rendered-dimension invariant. The latter is deliberately separate:
 * display-set benchmarks do not necessarily span every dimension.
 */
export const isMainEligibleRow = (
  product: ProductVersion,
  row: LeaderboardRow,
  displaySet: { benchmarkIds: readonly string[] } | null,
): boolean =>
  hasCompleteDisplaySet(product, row.profileId, displaySet) &&
  hasCompleteDimensionScores(row);

/**
 * The main-screen projection of a preset: only profiles that pass
 * `isMainEligibleRow`, with every collection narrowed to match. The dashboard
 * and the published Markdown read this one projection so they cannot disagree.
 */
export const mainScreenProduct = (
  product: PresetProductVersion,
): PresetProductVersion => {
  const mainProfileIds = new Set(
    product.leaderboard
      .filter((row) => isMainEligibleRow(product, row, product.activePreset))
      .map(({ profileId }) => profileId),
  );
  const visibleModelIds = new Set(
    product.leaderboard
      .filter((row) => mainProfileIds.has(row.profileId))
      .map((row) => row.modelId),
  );
  const profiles = product.profiles.filter(({ id }) => mainProfileIds.has(id));
  const visibleProfileIds = new Set(profiles.map(({ id }) => id));
  return {
    ...product,
    frontier: product.frontier.filter(({ modelId }) =>
      visibleModelIds.has(modelId),
    ),
    profiles,
    leaderboard: product.leaderboard.filter(({ profileId }) =>
      mainProfileIds.has(profileId),
    ),
    costs: product.costs.filter(({ profileId }) =>
      visibleProfileIds.has(profileId),
    ),
    evidence: product.evidence.filter(
      ({ model }) =>
        model.canonicalModelId !== null &&
        visibleModelIds.has(model.canonicalModelId),
    ),
  };
};

export interface DeveloperModelRow {
  modelId: string;
  profileId: string;
  displayName: string;
  missingBenchmarkIds: string[];
}

/**
 * Keep excluded models on a small, non-aggregated diagnostic route. For
 * diagnostic clarity, select the candidate profile with the fewest missing
 * display-set benchmarks, then highest overallScore, then profileId order.
 * No overall or dimension values are returned to the caller.
 */
export const getDeveloperModelRows = (
  product: PresetProductVersion,
  displaySet: { benchmarkIds: readonly string[] } | null,
): DeveloperModelRow[] => {
  const availableByProfile = new Map<string, Set<string>>();
  for (const result of product.evidence) {
    if (
      result.inclusion !== 'INCLUDED' ||
      result.normalizedScore === null ||
      result.model.profileId === null
    )
      continue;
    const available =
      availableByProfile.get(result.model.profileId) ?? new Set<string>();
    available.add(result.benchmarkId);
    availableByProfile.set(result.model.profileId, available);
  }
  const missingForProfile = (profileId: string) =>
    displaySet?.benchmarkIds.filter(
      (id) => !availableByProfile.get(profileId)?.has(id),
    ) ?? [];
  const leaderboardByProfile = new Map(
    product.leaderboard.map((row) => [row.profileId, row]),
  );
  const profilesById = new Map(
    product.profiles.map((profile) => [profile.id, profile]),
  );
  const eligibleModelIds = new Set(
    product.leaderboard
      .filter(
        (row) =>
          displaySet !== null &&
          missingForProfile(row.profileId).length === 0 &&
          hasCompleteDimensionScores(row),
      )
      .map(({ modelId }) => modelId),
  );

  const modelProfilesMap = new Map<string, string[]>();

  product.profiles.forEach((p) => {
    if (!eligibleModelIds.has(p.modelId)) {
      const list = modelProfilesMap.get(p.modelId) ?? [];
      list.push(p.id);
      modelProfilesMap.set(p.modelId, list);
    }
  });

  const rows: DeveloperModelRow[] = [];

  for (const [modelId, profileIds] of modelProfilesMap.entries()) {
    const candidateRankings = profileIds.map((pId) => {
      const missing = missingForProfile(pId);
      const score = leaderboardByProfile.get(pId)?.overallScore ?? null;
      return {
        profileId: pId,
        missingBenchmarkIds: missing,
        missingCount: missing.length,
        overallScore: score,
      };
    });

    candidateRankings.sort((a, b) => {
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount;
      }
      const scoreA = a.overallScore ?? Number.NEGATIVE_INFINITY;
      const scoreB = b.overallScore ?? Number.NEGATIVE_INFINITY;
      if (scoreA !== scoreB) {
        return scoreB - scoreA;
      }
      return a.profileId.localeCompare(b.profileId);
    });

    const best = candidateRankings[0];
    if (best) {
      const profile = profilesById.get(best.profileId);
      rows.push({
        modelId,
        profileId: best.profileId,
        displayName: profile ? getProfileDisplayName(profile) : best.profileId,
        missingBenchmarkIds: best.missingBenchmarkIds,
      });
    }
  }

  rows.sort((a, b) => a.displayName.localeCompare(b.displayName));
  return rows;
};

export interface PartialCoverageRow {
  modelId: string;
  profileId: string;
  displayName: string;
  missingDimension: DimensionId;
  dimensions: LeaderboardRow['dimensions'];
}

/**
 * Ruling R19: a profile holding four of the five dimensions gets no overall
 * score and no rank, so it needs its own disclosure. The list is a statement
 * about a data gap; it never joins the main table's ordering, because the
 * profiles on it are measured on a different basis from the ranked ones.
 */
export const getPartialCoverageRows = (
  product: PresetProductVersion,
): PartialCoverageRow[] =>
  product.leaderboard
    .flatMap((row) => {
      const missing = row.dimensions.filter(({ score }) => score === null);
      const only = missing.length === 1 ? missing[0] : undefined;
      if (!only) return [];
      const profile = profileById(product, row.profileId);
      return [
        {
          modelId: row.modelId,
          profileId: row.profileId,
          displayName: profile ? getProfileDisplayName(profile) : row.profileId,
          missingDimension: only.dimension,
          dimensions: row.dimensions,
        },
      ];
    })
    .sort(
      (a, b) =>
        a.displayName.localeCompare(b.displayName) ||
        a.profileId.localeCompare(b.profileId),
    );

export const filterLeaderboard = (
  product: PresetProductVersion,
  query: string,
): LeaderboardRow[] => {
  const representatives = getRepresentativeRows(product);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return representatives;

  return representatives.filter((row) =>
    product.profiles
      .filter((profile) => profile.modelId === row.modelId)
      .some((profile) =>
        [
          profile.displayName,
          profile.baseModelName,
          profile.providerId,
          profile.attributes.effort,
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLocaleLowerCase().includes(normalizedQuery)),
      ),
  );
};

export const getProfilesForModel = (
  product: ProductVersion,
  modelId: string,
  representativeProfileId: string,
): ModelProfile[] =>
  product.profiles
    .filter((profile) => profile.modelId === modelId)
    .sort((left, right) => {
      if (left.id === representativeProfileId) return -1;
      if (right.id === representativeProfileId) return 1;
      return left.displayName.localeCompare(right.displayName);
    });

export const resolveSelectedProfileId = (
  product: ProductVersion,
  modelId: string,
  requestedProfileId: string | undefined,
  representativeProfileId: string,
): string =>
  requestedProfileId &&
  getProfilesForModel(product, modelId, representativeProfileId).some(
    ({ id }) => id === requestedProfileId,
  )
    ? requestedProfileId
    : representativeProfileId;

export const getEvidenceForProfile = <T extends ProductEvidence>(
  product: Omit<ProductVersion, 'evidence'> & { evidence: T[] },
  profileId: string,
): T[] => {
  const profile = profileById(product, profileId);
  if (!profile) return [];

  return product.evidence
    .filter(
      (result) =>
        (result.inclusion === 'INCLUDED' &&
          result.model.profileId === profileId) ||
        (result.inclusion === 'EXCLUDED' &&
          result.model.canonicalModelId === profile.modelId),
    )
    .sort((left, right) => {
      if (left.inclusion !== right.inclusion) {
        return left.inclusion === 'INCLUDED' ? -1 : 1;
      }
      return (
        left.benchmarkId.localeCompare(right.benchmarkId) ||
        left.sourceId.localeCompare(right.sourceId) ||
        left.id.localeCompare(right.id)
      );
    });
};

export const splitCostSeries = (
  product: ProductVersion,
): { api: CostPoint[]; task: CostPoint[] } => ({
  api: product.costs.filter((point) => point.costType === 'API_STANDARDIZED'),
  task: product.costs.filter((point) =>
    ['MEASURED_TASK', 'AGENT_TASK'].includes(point.costType),
  ),
});

/**
 * The one score each cost source contributes, declared per source.
 *
 * A source's score must have a SINGLE, stated basis: one named benchmark, or
 * none at all. The rejected alternative was "mean of every INCLUDED normalized
 * row of that source", whose denominator floats with how many benchmarks the
 * source happens to publish for that profile -- Vals averaged twenty-odd
 * leaderboards while ARC, DeepSWE and Frontier Code averaged one, so the same
 * column meant a different thing per row.
 *
 * `field` says which score the basis benchmark carries. The two composite
 * indices (AA, Vals) are EXCLUDED from the scoring dimensions on purpose, so the
 * published value lives in `rawScore` and never reaches a radar axis; the
 * single-benchmark sources use their normalized score.
 */
interface CostSourceScoreBasis {
  benchmarkId: string;
  basis: CostSourceScoreBasisId;
  field: 'raw' | 'normalized';
  inclusion: 'INCLUDED' | 'EXCLUDED';
  /**
   * When set, only organizer costs filed under this benchmark may enter the
   * source's group. A source that publishes costs for several benchmark
   * versions must never have them blended into one median.
   */
  costBenchmarkId?: string;
}

export type CostSourceScoreBasisId =
  | 'AA_INTELLIGENCE_INDEX'
  | 'DEEPSWE_1_1'
  | 'FRONTIER_CODE_2_0'
  | 'ARC_AGI'
  | 'VALS_INDEX'
  | 'ZAPIER_AUTOMATIONBENCH_1_5'
  | 'CURSORBENCH_4'
  | 'AGENTS_LAST_EXAM'
  | 'NONE';

export const COST_SOURCE_SCORE_BASES: Readonly<
  Record<string, CostSourceScoreBasis | null>
> = {
  'artificial-analysis': {
    benchmarkId: 'artificial-analysis-intelligence-index',
    basis: 'AA_INTELLIGENCE_INDEX',
    field: 'raw',
    inclusion: 'EXCLUDED',
  },
  deepswe: {
    benchmarkId: 'deepswe-1-1',
    basis: 'DEEPSWE_1_1',
    field: 'normalized',
    inclusion: 'INCLUDED',
  },
  // User decision 2026-10-28: FrontierCode 2.0 replaces 1.1 in the cost chart.
  // 1.1 costs stay EXCLUDED in the source snapshot; costBenchmarkId keeps any
  // stray 1.1 cost out of the 2.0 median.
  'frontier-code': {
    benchmarkId: 'frontier-code-2-0',
    basis: 'FRONTIER_CODE_2_0',
    field: 'normalized',
    inclusion: 'INCLUDED',
    costBenchmarkId: 'frontier-code-2-0',
  },
  'arc-prize': {
    benchmarkId: 'arc-agi-2',
    basis: 'ARC_AGI',
    field: 'normalized',
    inclusion: 'INCLUDED',
  },
  'vals-ai': {
    benchmarkId: 'vals-index',
    basis: 'VALS_INDEX',
    field: 'raw',
    inclusion: 'EXCLUDED',
  },
  // User decision 2026-12-09: AutomationBench 1.5 replaces 1.0 in the cost
  // chart. The Zapier snapshot keeps both task sets (1.0 is still published
  // as the archive board); costBenchmarkId keeps 1.0 costs out of the 1.5
  // group's log min-max population.
  'zapier-automationbench': {
    benchmarkId: 'automationbench-1-5',
    basis: 'ZAPIER_AUTOMATIONBENCH_1_5',
    field: 'normalized',
    inclusion: 'INCLUDED',
    costBenchmarkId: 'automationbench-1-5',
  },
  cursorbench: {
    benchmarkId: 'cursorbench-4',
    basis: 'CURSORBENCH_4',
    field: 'normalized',
    inclusion: 'INCLUDED',
  },
  'agents-last-exam': {
    benchmarkId: 'agents-last-exam',
    basis: 'AGENTS_LAST_EXAM',
    field: 'normalized',
    inclusion: 'INCLUDED',
  },
  // LiveBench has no pairable score, and this null is the disclosure rather
  // than an omission (spec 6.3). Its cost is `cost_per_successful_task`, filed
  // site-wide under `benchmarkId: 'livebench'`, while its score enters the
  // product split across four benchmarks. No single one of them was measured
  // by the run that produced the cost, so LiveBench contributes cost only.
  livebench: null,
};

type AdvancedScoreBasis = AdvancedCostSourceDetail['scoreBasis'];

interface SourceScore {
  score: number;
  basis: CostSourceScoreBasisId;
  benchmarkId: string | null;
  sourceEffort: string | null;
  benchmarkVersion: string | null;
}

/** Compare AA models only within one explicitly published index generation. */
export const latestAaIndexVersion = (product: ProductVersion): string | null =>
  product.evidence
    .filter(
      (row) =>
        row.sourceId === 'artificial-analysis' &&
        row.benchmarkId === 'artificial-analysis-intelligence-index' &&
        row.benchmarkVersion !== null,
    )
    .toSorted((a, b) =>
      (b.benchmarkVersion ?? '').localeCompare(
        a.benchmarkVersion ?? '',
        undefined,
        { numeric: true },
      ),
    )[0]?.benchmarkVersion ?? null;

interface CostScoreContext {
  latestAaVersion: string | null;
  byProfileSourceBenchmark: Map<string, ProductEvidence[]>;
}

const sourceEvidenceKey = (
  profileId: string | null,
  sourceId: string,
  benchmarkId: string,
) => JSON.stringify([profileId, sourceId, benchmarkId]);

// Build once per calculation so changing evidence is reflected on the next call.
const costScoreContext = (product: ProductVersion): CostScoreContext => {
  const byProfileSourceBenchmark = new Map<string, ProductEvidence[]>();
  for (const row of product.evidence) {
    const key = sourceEvidenceKey(
      row.model.profileId,
      row.sourceId,
      row.benchmarkId,
    );
    const rows = byProfileSourceBenchmark.get(key) ?? [];
    rows.push(row);
    byProfileSourceBenchmark.set(key, rows);
  }
  return {
    latestAaVersion: latestAaIndexVersion(product),
    byProfileSourceBenchmark,
  };
};

const currentAaCost = (context: CostScoreContext, point: CostPoint): boolean =>
  point.sourceId !== 'artificial-analysis' ||
  point.benchmarkVersion === context.latestAaVersion;

const normalizeSourceEffort = (effort: string | null): string =>
  effort !== null && COST_EFFORT_RANK.has(effort) ? effort : 'default';

/**
 * Return the one source-local score for a profile, per COST_SOURCE_SCORE_BASES.
 *
 * `null` means this profile has no score on that source's declared basis, and
 * a source declared with no basis at all (LiveBench) returns `null` for every
 * profile. Both are the same statement: nothing on this source may be paired
 * with this source's cost. It is never ProductCost.performance, which is the
 * cross-source Overall Score and would make the column circular.
 */
export const getSourceScore = (
  product: ProductVersion,
  sourceId: string,
  profileId: string,
  benchmarkVersion: string | null = sourceId === 'artificial-analysis'
    ? latestAaIndexVersion(product)
    : null,
  reportedSourceId: string = sourceId,
  reportedSourceUrl?: string,
): SourceScore | null =>
  sourceScoreFromEvidence(
    product.evidence,
    sourceId,
    profileId,
    benchmarkVersion,
    reportedSourceId,
    reportedSourceUrl,
  );

const sourceScoreFromEvidence = (
  rows: ProductEvidence[],
  sourceId: string,
  profileId: string,
  benchmarkVersion: string | null,
  reportedSourceId: string,
  reportedSourceUrl?: string,
): SourceScore | null => {
  const basis = COST_SOURCE_SCORE_BASES[sourceId];
  if (!basis) return null;
  const evidence = rows
    .filter(
      (result) =>
        result.inclusion === basis.inclusion &&
        result.sourceId === reportedSourceId &&
        (reportedSourceUrl === undefined ||
          result.provenance.sourceUrl === reportedSourceUrl) &&
        result.model.profileId === profileId &&
        result.benchmarkId === basis.benchmarkId &&
        ((sourceId !== 'artificial-analysis' && benchmarkVersion === null) ||
          result.benchmarkVersion === benchmarkVersion),
    )
    .toSorted((left, right) => left.id.localeCompare(right.id))[0];
  if (!evidence) return null;
  const score =
    basis.field === 'raw' ? evidence.rawScore : evidence.normalizedScore;
  return score === null
    ? null
    : {
        score,
        basis: basis.basis,
        benchmarkId: basis.benchmarkId,
        sourceEffort: evidence.profile.effort,
        benchmarkVersion: evidence.benchmarkVersion,
      };
};

const indexedSourceScore = (
  context: CostScoreContext,
  sourceId: string,
  profileId: string,
  benchmarkVersion: string | null = sourceId === 'artificial-analysis'
    ? context.latestAaVersion
    : null,
  reportedSourceId: string = sourceId,
  reportedSourceUrl?: string,
): SourceScore | null => {
  const basis = COST_SOURCE_SCORE_BASES[sourceId];
  if (!basis) return null;
  const rows =
    context.byProfileSourceBenchmark.get(
      sourceEvidenceKey(profileId, reportedSourceId, basis.benchmarkId),
    ) ?? [];
  return sourceScoreFromEvidence(
    rows,
    sourceId,
    profileId,
    benchmarkVersion,
    reportedSourceId,
    reportedSourceUrl,
  );
};

/** Every source eligible for the advanced chart declares a score basis. */
const getAdvancedSourceScore = (
  context: CostScoreContext,
  sourceId: AdvancedCostSourceId,
  profileId: string,
  cost: CostPoint,
):
  (SourceScore & { basis: AdvancedScoreBasis; benchmarkId: string }) | null => {
  const score = indexedSourceScore(
    context,
    sourceId,
    profileId,
    cost.benchmarkVersion,
    cost.reportedSourceId ?? sourceId,
    cost.reportedSourceId ? cost.sourceUrl : undefined,
  );
  return score === null || score.basis === 'NONE' || score.benchmarkId === null
    ? null
    : {
        ...score,
        basis: score.basis as AdvancedScoreBasis,
        benchmarkId: score.benchmarkId,
      };
};

const compareCostRows = (left: CostPoint, right: CostPoint): number =>
  left.metricId.localeCompare(right.metricId) ||
  left.sourceUrl.localeCompare(right.sourceUrl) ||
  left.profileId.localeCompare(right.profileId);

const VENDOR_COST_BENCHMARKS: Readonly<
  Record<string, { sourceId: AdvancedCostSourceId; version: string }>
> = {
  'deepswe-1-1': { sourceId: 'deepswe', version: '1.1' },
  // Vendor AutomationBench 1.0.6 pairs (OpenAI) no longer match the 1.5 group;
  // a vendor 1.5 pair must carry the organizer's version string.
  'automationbench-1-5': {
    sourceId: 'zapier-automationbench',
    version: '1.5.3',
  },
  // Vendor FrontierCode 1.1 pairs (Anthropic) no longer match the 2.0 group.
  'frontier-code-2-0': { sourceId: 'frontier-code', version: '2.0' },
  'cursorbench-4': { sourceId: 'cursorbench', version: '4.0' },
};

/** Use one publisher's score/cost pair per benchmark and effort. Vendor
 * previews fill missing organizer pairs without adding a duplicate weight. */
const chartCostRows = (
  product: ProductVersion,
  context: CostScoreContext,
): CostPoint[] => {
  const groups = new Map<string, CostPoint[]>();
  for (const original of product.costs) {
    if (
      !isTaskCost(original) ||
      original.cost <= 0 ||
      !currentAaCost(context, original)
    )
      continue;
    const vendor =
      original.sourceId === 'openai-releases' ||
      original.sourceId === 'anthropic-releases' ||
      original.sourceId === 'xai-releases' ||
      original.sourceId === 'google-releases';
    const definition = VENDOR_COST_BENCHMARKS[original.benchmarkId ?? ''];
    if (
      vendor &&
      (!definition || original.benchmarkVersion !== definition.version)
    )
      continue;
    const costBenchmarkId =
      COST_SOURCE_SCORE_BASES[original.sourceId]?.costBenchmarkId;
    if (
      !vendor &&
      costBenchmarkId !== undefined &&
      original.benchmarkId !== costBenchmarkId
    )
      continue;
    const row: CostPoint = vendor
      ? {
          ...original,
          sourceId: definition!.sourceId,
          reportedSourceId: original.sourceId,
        }
      : original;
    if (
      vendor &&
      !indexedSourceScore(
        context,
        row.sourceId,
        row.profileId,
        row.benchmarkVersion,
        row.reportedSourceId,
        row.sourceUrl,
      )
    )
      continue;
    const key = `${row.modelId}\u0000${row.profileId}\u0000${row.sourceId}`;
    const rows = groups.get(key) ?? [];
    rows.push(row);
    groups.set(key, rows);
  }
  return [...groups.values()].flatMap((rows) => {
    const organizer = rows.filter((row) => !row.reportedSourceId);
    const vendors = rows
      .filter((row) => row.reportedSourceId)
      .toSorted(compareCostRows);
    if (vendors.length === 0) return organizer;
    const pairedOrganizer = organizer.filter((row) =>
      indexedSourceScore(
        context,
        row.sourceId,
        row.profileId,
        row.benchmarkVersion,
      ),
    );
    if (pairedOrganizer.length > 0) return pairedOrganizer;
    // One release supplies the paired measurement; repeated publications are
    // corroborating evidence, not additional trials whose costs may be averaged.
    return vendors[0] ? [vendors[0]] : organizer;
  });
};

const normalizeCost = (
  cost: number,
  range: { min: number; max: number },
): number =>
  range.max === range.min
    ? 50
    : ((Math.log(cost) - range.min) / (range.max - range.min)) * 100;

interface SourceCostCandidate {
  modelId: string;
  sourceId: string;
  profileId: string;
  rows: CostPoint[];
  sourceScore: SourceScore | null;
  overallScore: number;
}

const chooseBestSourceCandidate = (
  context: CostScoreContext,
  rows: CostPoint[],
  overallByProfile: ReadonlyMap<string, number>,
): SourceCostCandidate | undefined => {
  const grouped = new Map<string, CostPoint[]>();
  rows.forEach((row) => {
    const key = `${row.modelId}\u0000${row.profileId}`;
    const profileRows = grouped.get(key) ?? [];
    profileRows.push(row);
    grouped.set(key, profileRows);
  });

  const candidates = [...grouped.values()].flatMap((profileRows) => {
    const first = profileRows[0];
    if (!first) return [];
    const overallScore = overallByProfile.get(first.profileId);
    if (overallScore === undefined) return [];
    return [
      {
        modelId: first.modelId,
        sourceId: first.sourceId,
        profileId: first.profileId,
        rows: profileRows,
        sourceScore: indexedSourceScore(
          context,
          first.sourceId,
          first.profileId,
          first.reportedSourceId ? first.benchmarkVersion : undefined,
          first.reportedSourceId,
          first.reportedSourceId ? first.sourceUrl : undefined,
        ),
        overallScore,
      },
    ];
  });

  return candidates.toSorted(
    (left, right) =>
      right.overallScore - left.overallScore ||
      (right.sourceScore?.score ?? Number.NEGATIVE_INFINITY) -
        (left.sourceScore?.score ?? Number.NEGATIVE_INFINITY) ||
      left.profileId.localeCompare(right.profileId),
  )[0];
};

const costSourceLogRanges = <T extends string>(
  taskCosts: readonly CostPoint[],
  sourceIds: readonly T[],
): Map<T, { min: number; max: number }> => {
  const sourceRanges = new Map<T, { min: number; max: number }>();
  sourceIds.forEach((sourceId) => {
    const logs = taskCosts
      .filter((point) => point.sourceId === sourceId)
      .map(({ cost }) => Math.log(cost));
    if (logs.length > 0) {
      sourceRanges.set(sourceId, {
        min: Math.min(...logs),
        max: Math.max(...logs),
      });
    }
  });
  return sourceRanges;
};

/** Positive USD task costs of the weighted sources, vendor pairs resolved. */
const weightedTaskCosts = (
  product: ProductVersion,
  context: CostScoreContext,
  weights: Readonly<Record<string, number>>,
): CostPoint[] =>
  chartCostRows(product, context).filter(
    (point) =>
      isTaskCost(point) &&
      currentAaCost(context, point) &&
      point.cost > 0 &&
      (weights[point.sourceId] ?? 0) > 0,
  );

type ProfileCostBlend = Pick<
  WeightedCostPoint,
  'profileId' | 'modelId' | 'normalizedCost' | 'sourceCount' | 'sourceWeight'
> & {
  sourceCosts: Array<
    Omit<WeightedCostPoint['sourceCosts'][number], 'performance'>
  >;
};

/**
 * Blend the task costs of every profile the product ranks, each profile from
 * its own costs. The scale of each source spans the ranked profiles, so the
 * index is a position within the set being shown.
 */
const profileCostBlends = (
  product: PresetProductVersion,
  weights: Readonly<Record<string, number>>,
): ProfileCostBlend[] => {
  const context = costScoreContext(product);
  const ranked = new Set(product.leaderboard.map((row) => row.profileId));
  const taskCosts = weightedTaskCosts(product, context, weights).filter(
    (point) => ranked.has(point.profileId),
  );
  const sourceRanges = costSourceLogRanges(taskCosts, Object.keys(weights));

  const byProfileSource = new Map<string, Map<string, CostPoint[]>>();
  taskCosts.forEach((point) => {
    const sources = byProfileSource.get(point.profileId) ?? new Map();
    sources.set(point.sourceId, [
      ...(sources.get(point.sourceId) ?? []),
      point,
    ]);
    byProfileSource.set(point.profileId, sources);
  });

  return [...byProfileSource.entries()].flatMap(([profileId, sources]) => {
    const sourceCosts = [...sources.entries()].flatMap(([sourceId, rows]) => {
      const range = sourceRanges.get(sourceId);
      const weight = weights[sourceId] ?? 0;
      const exemplar = rows.toSorted(compareCostRows)[0];
      if (!range || weight <= 0 || !exemplar) return [];
      const cost = median(rows.map((row) => row.cost));
      const sourceScore = indexedSourceScore(
        context,
        sourceId,
        profileId,
        exemplar.reportedSourceId ? exemplar.benchmarkVersion : undefined,
        exemplar.reportedSourceId,
        exemplar.reportedSourceId ? exemplar.sourceUrl : undefined,
      );
      return [
        {
          sourceId,
          ...(exemplar.reportedSourceId
            ? { reportedSourceId: exemplar.reportedSourceId }
            : {}),
          cost,
          normalizedCost: normalizeCost(cost, range),
          weight,
          profileId,
          sourceScore: sourceScore?.score ?? null,
          scoreBasis: sourceScore?.basis ?? ('NONE' as const),
          scoreBenchmarkId: sourceScore?.benchmarkId ?? null,
          scoreBenchmarkVersion: sourceScore?.benchmarkVersion ?? null,
          metricName: exemplar.metricName,
          sourceUrl: exemplar.sourceUrl,
        },
      ];
    });
    const sourceWeight = sourceCosts.reduce(
      (total, source) => total + source.weight,
      0,
    );
    const first = sourceCosts[0];
    if (!first || sourceWeight === 0) return [];
    return [
      {
        profileId,
        modelId: [...sources.values()][0]![0]!.modelId,
        normalizedCost:
          sourceCosts.reduce(
            (total, source) => total + source.normalizedCost * source.weight,
            0,
          ) / sourceWeight,
        sourceCount: sourceCosts.length,
        sourceWeight,
        sourceCosts,
      },
    ];
  });
};

/**
 * The weighted cost index of every profile the product ranks, from that
 * profile's own task costs. With one ranked profile per model it equals the
 * index `buildWeightedCostCurve` plots.
 */
export const buildProfileCostIndex = (
  product: PresetProductVersion,
  weights: Readonly<Record<string, number>> = COST_SOURCE_WEIGHTS,
): Map<string, number> =>
  new Map(
    profileCostBlends(product, weights).map((blend) => [
      blend.profileId,
      blend.normalizedCost,
    ]),
  );

/** Economy is the cost index turned around, so that higher is cheaper. */
export const economyScore = (costIndex: number): number => 100 - costIndex;

/** Economy of every ranked profile that has a cost index. */
export const buildProfileEconomy = (
  product: PresetProductVersion,
): Map<string, number> =>
  new Map(
    [...buildProfileCostIndex(product)].map(([profileId, costIndex]) => [
      profileId,
      economyScore(costIndex),
    ]),
  );

/**
 * One cost point per ranked profile, for a table that may rank several
 * efforts of a model. `buildWeightedCostCurve` draws one point per model.
 */
export const buildProfileCostCurve = (
  product: PresetProductVersion,
  weights: Readonly<Record<string, number>> = COST_SOURCE_WEIGHTS,
): WeightedCostPoint[] => {
  const rows = new Map(product.leaderboard.map((row) => [row.profileId, row]));
  const profiles = new Map(
    product.profiles.map((profile) => [profile.id, profile]),
  );
  return profileCostBlends(product, weights)
    .flatMap((blend) => {
      const performance = rows.get(blend.profileId)?.overallScore ?? null;
      const profile = profiles.get(blend.profileId);
      if (performance === null || performance <= 0 || !profile) return [];
      return [
        {
          ...blend,
          selectedProfileIds: blend.sourceCosts.map(() => blend.profileId),
          providerId: profile.providerId,
          displayName: getProfileDisplayName(profile),
          performance,
          sourceCosts: blend.sourceCosts.map((source) => ({
            ...source,
            performance,
          })),
        },
      ];
    })
    .toSorted(compareCostPoints);
};

const compareCostPoints = (
  left: WeightedCostPoint,
  right: WeightedCostPoint,
): number =>
  left.normalizedCost - right.normalizedCost ||
  right.performance - left.performance ||
  left.profileId.localeCompare(right.profileId);

export const buildWeightedCostCurve = (
  product: PresetProductVersion,
  weights: Readonly<Record<string, number>> = COST_SOURCE_WEIGHTS,
): WeightedCostPoint[] => {
  const context = costScoreContext(product);
  const representatives = new Map(
    getRepresentativeRows(product).map((row) => [row.modelId, row]),
  );
  const profiles = new Map(
    product.profiles.map((profile) => [profile.id, profile]),
  );
  // A point needs an Overall for its Y axis. It comes from the leaderboard of
  // the product being drawn, so a profile counts in whichever preset ranks it.
  const overallByProfile = new Map(
    product.leaderboard.flatMap((row) =>
      row.overallScore === null
        ? []
        : [[row.profileId, row.overallScore] as const],
    ),
  );
  const taskCosts = weightedTaskCosts(product, context, weights).filter(
    (point) => overallByProfile.has(point.profileId),
  );
  const sourceRanges = costSourceLogRanges(taskCosts, Object.keys(weights));

  const byModelSource = new Map<string, CostPoint[]>();
  taskCosts.forEach((point) => {
    const key = `${point.modelId}\u0000${point.sourceId}`;
    const rows = byModelSource.get(key) ?? [];
    rows.push(point);
    byModelSource.set(key, rows);
  });

  const selectedByModel = new Map<string, SourceCostCandidate[]>();
  byModelSource.forEach((rows) => {
    const candidate = chooseBestSourceCandidate(
      context,
      rows,
      overallByProfile,
    );
    if (!candidate) return;
    const sourceCandidates = selectedByModel.get(candidate.modelId) ?? [];
    sourceCandidates.push(candidate);
    selectedByModel.set(candidate.modelId, sourceCandidates);
  });

  return [...selectedByModel.entries()]
    .flatMap(([modelId, sourceCandidates]) => {
      const representative = representatives.get(modelId);
      if (!representative || representative.overallScore === null) return [];

      const sourceCosts = sourceCandidates.flatMap((candidate) => {
        const range = sourceRanges.get(candidate.sourceId);
        const weight = weights[candidate.sourceId] ?? 0;
        const cost = median(candidate.rows.map((row) => row.cost));
        if (!range || weight <= 0 || cost <= 0) return [];
        const exemplar = candidate.rows.toSorted(compareCostRows)[0];
        if (!exemplar) return [];
        return [
          {
            sourceId: candidate.sourceId,
            ...(exemplar.reportedSourceId
              ? { reportedSourceId: exemplar.reportedSourceId }
              : {}),
            cost,
            normalizedCost: normalizeCost(cost, range),
            weight,
            profileId: candidate.profileId,
            performance: candidate.overallScore,
            sourceScore: candidate.sourceScore?.score ?? null,
            scoreBasis: candidate.sourceScore?.basis ?? 'NONE',
            scoreBenchmarkId: candidate.sourceScore?.benchmarkId ?? null,
            scoreBenchmarkVersion:
              candidate.sourceScore?.benchmarkVersion ?? null,
            metricName: exemplar.metricName,
            sourceUrl: exemplar.sourceUrl,
          },
        ];
      });
      const sourceWeight = sourceCosts.reduce(
        (total, source) => total + source.weight,
        0,
      );
      if (sourceWeight === 0) return [];
      const selectedProfileIds = sourceCosts
        .map(({ profileId }) => profileId)
        .toSorted();
      const displayProfile = profiles.get(representative.profileId);
      if (!displayProfile) return [];
      return [
        {
          modelId,
          profileId: representative.profileId,
          selectedProfileIds,
          providerId: displayProfile.providerId,
          displayName: getProfileDisplayName(displayProfile),
          performance: representative.overallScore,
          normalizedCost:
            sourceCosts.reduce(
              (total, source) => total + source.normalizedCost * source.weight,
              0,
            ) / sourceWeight,
          sourceCount: sourceCosts.length,
          sourceWeight,
          sourceCosts,
        },
      ];
    })
    .filter(({ performance }) => performance > 0)
    .toSorted(compareCostPoints);
};

export const getCostParetoFrontier = (
  points: WeightedCostPoint[],
): WeightedCostPoint[] => {
  let bestPerformance = Number.NEGATIVE_INFINITY;
  return points
    .toSorted(
      (left, right) =>
        left.normalizedCost - right.normalizedCost ||
        right.performance - left.performance,
    )
    .filter((point) => {
      if (point.performance <= bestPerformance) return false;
      bestPerformance = point.performance;
      return true;
    });
};

const compareNamedModels = (
  left: { displayName: string; modelId: string },
  right: { displayName: string; modelId: string },
): number =>
  left.displayName.localeCompare(right.displayName) ||
  left.modelId.localeCompare(right.modelId);

const compareEffortProfiles = (
  left: Pick<AdvancedCostPoint, 'effort' | 'profileId'>,
  right: Pick<AdvancedCostPoint, 'effort' | 'profileId'>,
): number => {
  const leftRank = COST_EFFORT_RANK.get(left.effort);
  const rightRank = COST_EFFORT_RANK.get(right.effort);
  if (
    leftRank !== undefined &&
    rightRank !== undefined &&
    leftRank !== rightRank
  ) {
    return leftRank - rightRank;
  }
  if (leftRank !== undefined && rightRank === undefined) return -1;
  if (leftRank === undefined && rightRank !== undefined) return 1;
  return (
    left.effort.localeCompare(right.effort) ||
    left.profileId.localeCompare(right.profileId)
  );
};

/**
 * Build one aggregate effort curve per model across the selected advanced
 * sources. A profile is admitted only when every selected source yields both a
 * task cost and its declared source-local score. Selected sources receive equal
 * weight, while each source's normalization range continues to use the full
 * product population. Models with one qualifying profile remain as one point.
 */
export const buildAdvancedCostSeries = (
  product: ProductVersion,
  selectedSourceIds: readonly AdvancedCostSourceId[] = ADVANCED_COST_SOURCE_IDS,
): AdvancedCostSeries[] =>
  advancedCostSeries(product, selectedSourceIds, costScoreContext(product));

const advancedCostSeries = (
  product: ProductVersion,
  selectedSourceIds: readonly AdvancedCostSourceId[],
  context: CostScoreContext,
): AdvancedCostSeries[] => {
  const activeSourceIds = AVAILABLE_ADVANCED_COST_SOURCE_IDS.filter(
    (sourceId) => selectedSourceIds.includes(sourceId),
  );
  if (activeSourceIds.length === 0) return [];

  const taskCosts = chartCostRows(product, context).filter(
    (point) =>
      isTaskCost(point) &&
      currentAaCost(context, point) &&
      point.cost > 0 &&
      (activeSourceIds as readonly string[]).includes(point.sourceId),
  );
  const sourceRanges = costSourceLogRanges(taskCosts, activeSourceIds);

  const grouped = new Map<string, CostPoint[]>();
  taskCosts.forEach((point) => {
    const key = `${point.modelId}\u0000${point.profileId}\u0000${point.sourceId}`;
    const rows = grouped.get(key) ?? [];
    rows.push(point);
    grouped.set(key, rows);
  });

  const candidatePoints: AdvancedCostPoint[] = [];

  product.profiles.forEach((profile) => {
    const profileId = profile.id;
    const modelId = profile.modelId;

    const sourceDetails: AdvancedCostSourceDetail[] = [];
    let hasAllSources = true;

    for (const sourceId of activeSourceIds) {
      const key = `${modelId}\u0000${profileId}\u0000${sourceId}`;
      const rows = grouped.get(key);
      if (!rows || rows.length === 0) {
        hasAllSources = false;
        break;
      }
      const exemplar = rows.toSorted(compareCostRows)[0];
      if (!exemplar) {
        hasAllSources = false;
        break;
      }
      const sourceScore = getAdvancedSourceScore(
        context,
        sourceId,
        profileId,
        exemplar,
      );
      if (sourceScore === null) {
        hasAllSources = false;
        break;
      }
      const range = sourceRanges.get(sourceId);
      if (!range) {
        hasAllSources = false;
        break;
      }
      const sourceCost = median(rows.map((row) => row.cost));
      if (sourceCost <= 0) {
        hasAllSources = false;
        break;
      }
      const normalizedCost = normalizeCost(sourceCost, range);
      sourceDetails.push({
        sourceId,
        ...(exemplar.reportedSourceId
          ? { reportedSourceId: exemplar.reportedSourceId }
          : {}),
        cost: sourceCost,
        normalizedCost,
        score: sourceScore.score,
        scoreBasis: sourceScore.basis,
        scoreBenchmarkId: sourceScore.benchmarkId,
        scoreBenchmarkVersion: sourceScore.benchmarkVersion,
        metricName: exemplar.metricName,
        sourceUrl: exemplar.sourceUrl,
        benchmarkId: exemplar.benchmarkId,
        evidenceIds: rows.flatMap(({ evidenceIds }) => evidenceIds).toSorted(),
      });
    }

    if (!hasAllSources || sourceDetails.length !== activeSourceIds.length) {
      return;
    }

    const effort = normalizeSourceEffort(profile.attributes.effort ?? null);
    const sourceWeight = 1 / activeSourceIds.length;
    const costIndex = sourceDetails.reduce(
      (sum, s) => sum + s.normalizedCost * sourceWeight,
      0,
    );
    const score =
      sourceDetails.reduce((sum, s) => sum + s.score, 0) /
      activeSourceIds.length;

    candidatePoints.push({
      modelId,
      profileId,
      providerId: profile.providerId,
      displayName: getProfileDisplayName(profile),
      effort,
      isDefaultEffort: !COST_EFFORT_RANK.has(effort),
      costIndex,
      score,
      sources: sourceDetails,
    });
  });

  const byModel = new Map<string, AdvancedCostPoint[]>();
  candidatePoints.forEach((point) => {
    const list = byModel.get(point.modelId) ?? [];
    list.push(point);
    byModel.set(point.modelId, list);
  });

  const series: AdvancedCostSeries[] = [];
  byModel.forEach((points, modelId) => {
    const sortedPoints = points.toSorted(compareEffortProfiles);
    const firstPoint = sortedPoints[0];
    if (!firstPoint) return;
    const modelProfile = profileById(product, firstPoint.profileId);
    if (!modelProfile) return;

    series.push({
      seriesId: modelId,
      modelId,
      providerId: modelProfile.providerId,
      displayName: modelProfile.baseModelName,
      points: sortedPoints,
    });
  });

  return series.toSorted(compareNamedModels);
};

/**
 * Return the complete model × effort control surface for the advanced chart.
 * A model belongs to the surface when at least one advanced source can pair a
 * score and cost for it. Once admitted, every ProductVersion effort for that
 * model remains visible in the control surface. The current source intersection
 * decides which controls are enabled, so unavailable efforts remain explicit
 * instead of disappearing from the model's ladder.
 */
export const buildAdvancedCostModelOptions = (
  product: ProductVersion,
): AdvancedCostModelOption[] => {
  const byModel = new Map<string, AdvancedCostModelOption>();
  const context = costScoreContext(product);

  AVAILABLE_ADVANCED_COST_SOURCE_IDS.forEach((sourceId) => {
    advancedCostSeries(product, [sourceId], context).forEach((line) => {
      const existing = byModel.get(line.modelId) ?? {
        seriesId: line.seriesId,
        modelId: line.modelId,
        providerId: line.providerId,
        displayName: line.displayName,
        efforts: [],
      };
      const knownProfileIds = new Set(
        existing.efforts.map(({ profileId }) => profileId),
      );
      line.points.forEach((point) => {
        if (knownProfileIds.has(point.profileId)) {
          existing.efforts
            .find(({ profileId }) => profileId === point.profileId)
            ?.sourceIds.push(sourceId);
          return;
        }
        existing.efforts.push({
          profileId: point.profileId,
          effort: point.effort,
          isDefaultEffort: point.isDefaultEffort,
          sourceIds: [sourceId],
        });
        knownProfileIds.add(point.profileId);
      });
      byModel.set(line.modelId, existing);
    });
  });

  product.profiles.forEach((profile) => {
    const existing = byModel.get(profile.modelId);
    if (!existing) return;
    if (existing.efforts.some(({ profileId }) => profileId === profile.id)) {
      return;
    }
    const effort = normalizeSourceEffort(profile.attributes.effort ?? null);
    existing.efforts.push({
      profileId: profile.id,
      effort,
      isDefaultEffort: !COST_EFFORT_RANK.has(effort),
      sourceIds: [],
    });
  });

  return [...byModel.values()]
    .map((model) => ({
      ...model,
      efforts: model.efforts.toSorted(compareEffortProfiles),
    }))
    .toSorted(compareNamedModels);
};

/**
 * The selected sources a model lacks, read from its closest effort: dropping
 * exactly these sources would bring that effort back into the chart.
 */
export const missingAdvancedCostSources = (
  model: AdvancedCostModelOption,
  selectedSourceIds: readonly AdvancedCostSourceId[],
): AdvancedCostSourceId[] =>
  model.efforts
    .map(({ sourceIds }) =>
      selectedSourceIds.filter((sourceId) => !sourceIds.includes(sourceId)),
    )
    .reduce<AdvancedCostSourceId[] | null>(
      (closest, missing) =>
        closest === null || missing.length < closest.length ? missing : closest,
      null,
    ) ?? [];

export interface DataScopeSummary {
  frontierModels: number;
  rankedModels: number;
  scoredProfiles: number;
  awaitingDirectEvidence: number;
}

export const getDataScopeSummary = (
  product: PresetProductVersion,
): DataScopeSummary => {
  const frontierModelIds = new Set(
    product.frontier.map(({ modelId }) => modelId),
  );
  const scoredRows = product.leaderboard.filter(
    ({ overallScore }) => overallScore !== null,
  );
  const rankedModelIds = new Set(scoredRows.map(({ modelId }) => modelId));
  const scoredProfileIds = new Set(
    scoredRows.map(({ profileId }) => profileId),
  );

  return {
    frontierModels: frontierModelIds.size,
    rankedModels: rankedModelIds.size,
    scoredProfiles: scoredProfileIds.size,
    awaitingDirectEvidence: [...frontierModelIds].filter(
      (modelId) => !rankedModelIds.has(modelId),
    ).length,
  };
};
