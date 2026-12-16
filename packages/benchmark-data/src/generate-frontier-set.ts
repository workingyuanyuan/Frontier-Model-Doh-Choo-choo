import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';
import {
  AA_FRONTIER_POLICY,
  rankAaModels,
  selectAaTopTen,
  unresolvedAaRows,
} from './frontier-selection.js';
import {
  FrontierIdentitiesSchema,
  resolveFrontierIdentities,
} from './frontier-identities.js';
import {
  IdentityReviewSchema,
  checkIdentityReview,
  describeIdentityReviewIssues,
  type IdentityReview,
} from './identity-review.js';
import {
  CATALOG_DIMENSION_IDS,
  BenchmarkDimensionMappingSchema,
  BenchmarkQualityPolicySchema,
  CandidateResultSchema,
  ModelCatalogSchema,
  ProfilePolicySchema,
  SourcesConfigSchema,
  applyProductProfilePolicy,
  getComparisonOnlyBenchmarkIds,
  selectCurrentResults,
  type BenchmarkDimensionMapping,
  type BenchmarkQualityPolicy,
  type CandidateResult,
  type ModelCatalog,
  type ProfilePolicy,
} from './index.js';

/** Thrown when a set of profiles shares no scoring-eligible test after the quality rules. */
export class NoCommonTestsError extends Error {
  constructor() {
    super('Frontier profiles have no common quality-feasible tests');
    this.name = 'NoCommonTestsError';
  }
}

/** A single profile must own each result; evidence is never unioned across efforts. */
export function commonQualityBenchmarks(
  candidates: CandidateResult[],
  profileIds: readonly string[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  return commonQualityBenchmarksFromCurrentResults(
    selectCurrentResults(candidates),
    profileIds,
    mapping,
    quality,
  );
}

function commonQualityBenchmarksFromCurrentResults(
  current: CandidateResult[],
  profileIds: readonly string[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  if (!profileIds.length || new Set(profileIds).size !== profileIds.length)
    throw new Error('Expected distinct nonempty frontier profiles');
  const comparisonOnly = getComparisonOnlyBenchmarkIds(mapping);
  const known = new Map(mapping.benchmarks.map((b) => [b.id, b]));
  const rows = current.filter(
    (c) =>
      c.normalizedScore !== null &&
      known.has(c.benchmarkId) &&
      !comparisonOnly.has(c.benchmarkId) &&
      profileIds.includes(c.model.profileId!),
  );
  const byProfile = new Map(
    profileIds.map((id) => [id, new Map<string, CandidateResult>()]),
  );
  for (const row of rows) {
    const scores = byProfile.get(row.model.profileId!)!;
    if (scores.has(row.benchmarkId))
      throw new Error(
        `Multiple current metrics: ${row.model.profileId}/${row.benchmarkId}`,
      );
    scores.set(row.benchmarkId, row);
  }
  const common = [...byProfile.get(profileIds[0]!)!.keys()]
    .filter((id) => profileIds.every((p) => byProfile.get(p)!.has(id)))
    .sort();
  const excluded = common.filter((id) =>
    quality.excludedBenchmarkIds.includes(id),
  );
  const eligible = common.filter(
    (id) => !quality.excludedBenchmarkIds.includes(id),
  );
  const { dimensions, benchmarkIds, limitedRemoved } = capLimitedBenchmarks(
    eligible,
    known,
    quality,
  );
  if (!benchmarkIds.length) throw new NoCommonTestsError();
  return {
    commonBeforeQuality: common,
    excludedBenchmarkIds: excluded,
    qualityShareRemovedBenchmarkIds: limitedRemoved,
    benchmarkIds,
    dimensions,
    activeDimensionIds: activeDimensionIdsOf(dimensions),
    profiles: profileIds.map((profileId) => ({
      profileId,
      results: benchmarkIds.map((id) => {
        const row = byProfile.get(profileId)!.get(id)!;
        return {
          benchmarkId: id,
          score: row.normalizedScore!,
          resultId: row.id,
          evidenceIds: row.evidenceIds,
        };
      }),
    })),
  };
}

const activeDimensionIdsOf = (
  dimensions: readonly { id: string; benchmarkIds: readonly string[] }[],
) => dimensions.filter((d) => d.benchmarkIds.length).map((d) => d.id);

/**
 * Applies the limited-test share rule to scoring-eligible common tests. It
 * depends only on the tests, so the coverage search can score a raw
 * intersection without building the full cohort.
 */
function capLimitedBenchmarks(
  eligible: readonly string[],
  known: ReadonlyMap<string, BenchmarkDimensionMapping['benchmarks'][number]>,
  quality: BenchmarkQualityPolicy,
) {
  const limitedRemoved: string[] = [];
  const dimensions = CATALOG_DIMENSION_IDS.map((id) => {
    const members = eligible.filter(
      (b) => known.get(b)!.primaryDimension === id,
    );
    const regular = members.filter(
      (b) => !quality.limitedBenchmarkIds.includes(b),
    );
    const limited = members.filter((b) =>
      quality.limitedBenchmarkIds.includes(b),
    );
    // Preserve every regular test; retain the largest allowed limited subset.
    // Benchmark ID is the stable tie-break for equally feasible limited tests.
    const cap = Math.floor(
      regular.length / quality.minOtherBenchmarksPerLimited,
    );
    limitedRemoved.push(...limited.slice(cap));
    return { id, benchmarkIds: [...regular, ...limited.slice(0, cap)].sort() };
  });
  return {
    dimensions,
    benchmarkIds: dimensions.flatMap((d) => d.benchmarkIds).sort(),
    limitedRemoved: limitedRemoved.sort(),
  };
}

/**
 * A frontier model must also be measured outside AA (user ruling 2026-10-24):
 * its representative profile needs scoring-eligible results from this many
 * independent organizations. AA itself selects, so it does not count; vendor
 * release pages are self-reports and do not count; Surge's leaderboards are
 * one organization. Among the model's AA efforts that meet this rule, the
 * representative profile is the one holding the most scoring-eligible
 * benchmarks (user ruling 2026-11-21), so the frontier keeps the effort the
 * sources actually measured and follows it when another effort overtakes.
 * Ties go to more organizations, then the higher AA score, then profile ID.
 */
export const FRONTIER_ELIGIBILITY_POLICY = {
  minIndependentOrganizations: 2,
  excludedSourceIds: ['artificial-analysis'],
  excludedSourceRoles: ['VENDOR'],
} as const;

/**
 * How many eligible AA-ranked models the coverage family may choose from
 * (user ruling 2026-11-22). The AA family keeps the first
 * AA_FRONTIER_POLICY.searchWindowModels of them.
 */
export const COVERAGE_WINDOW_MODELS = 20;

export const sourceOrganization = (sourceId: string): string =>
  sourceId.startsWith('surge-') ? 'surge' : sourceId;

type AaLeader = ReturnType<typeof rankAaModels>[number];

/**
 * Scoring-eligible benchmarks a single profile holds: exactly the rows a preset
 * intersection could use, counted once per benchmark after cross-source
 * current-result selection. Limited benchmarks count because their cap depends
 * on the cohort; comparison-only and quality-excluded benchmarks do not.
 */
export function scoringEligibleBenchmarksByProfile(
  current: readonly CandidateResult[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
): Map<string, Set<string>> {
  const comparisonOnly = getComparisonOnlyBenchmarkIds(mapping);
  const known = new Set(mapping.benchmarks.map(({ id }) => id));
  const benchmarks = new Map<string, Set<string>>();
  for (const row of current) {
    if (
      row.normalizedScore === null ||
      row.model.profileId === null ||
      !known.has(row.benchmarkId) ||
      comparisonOnly.has(row.benchmarkId) ||
      quality.excludedBenchmarkIds.includes(row.benchmarkId)
    ) {
      continue;
    }
    const set = benchmarks.get(row.model.profileId) ?? new Set<string>();
    set.add(row.benchmarkId);
    benchmarks.set(row.model.profileId, set);
  }
  return benchmarks;
}

/**
 * Walks the AA ranking and keeps up to the first COVERAGE_WINDOW_MODELS models
 * (at least ten) with an AA profile that meets the eligibility policy, represented by the
 * qualifying effort with the most scoring-eligible benchmarks. The AA family
 * uses the first ten; the coverage family chooses from all of them. Ranking
 * still uses the model's best AA score. Skipped models stay in the audit and
 * remain selectable in the dashboard; they only leave the slider and default
 * view.
 */
export function selectEligibleFrontier(
  candidates: CandidateResult[],
  ranked: readonly AaLeader[],
  unresolved: readonly CandidateResult[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  const comparisonOnly = getComparisonOnlyBenchmarkIds(mapping);
  const known = new Set(mapping.benchmarks.map(({ id }) => id));
  // Pick current rows within each source: selecting across sources keeps one
  // winner per benchmark and would drop the other organization's measurement.
  const bySource = new Map<string, CandidateResult[]>();
  for (const row of candidates) {
    const rows = bySource.get(row.sourceId) ?? [];
    rows.push(row);
    bySource.set(row.sourceId, rows);
  }
  const current = [...bySource.values()].flatMap((rows) =>
    selectCurrentResults(rows),
  );
  const organizations = new Map<string, Set<string>>();
  for (const row of current) {
    if (
      row.normalizedScore === null ||
      row.model.profileId === null ||
      !known.has(row.benchmarkId) ||
      comparisonOnly.has(row.benchmarkId) ||
      quality.excludedBenchmarkIds.includes(row.benchmarkId) ||
      (
        FRONTIER_ELIGIBILITY_POLICY.excludedSourceIds as readonly string[]
      ).includes(row.sourceId) ||
      (
        FRONTIER_ELIGIBILITY_POLICY.excludedSourceRoles as readonly string[]
      ).includes(row.sourceRole)
    ) {
      continue;
    }
    const set = organizations.get(row.model.profileId) ?? new Set<string>();
    set.add(sourceOrganization(row.sourceId));
    organizations.set(row.model.profileId, set);
  }
  // Benchmarks are counted the way a preset intersection sees them: one
  // current result per benchmark across sources.
  const benchmarks = scoringEligibleBenchmarksByProfile(
    selectCurrentResults(candidates),
    mapping,
    quality,
  );
  const organizationsOf = (profileId: string | null) =>
    [...(organizations.get(profileId ?? '') ?? [])].toSorted();
  const benchmarkCountOf = (profileId: string | null) =>
    benchmarks.get(profileId ?? '')?.size ?? 0;
  const qualifies = (profileId: string | null) =>
    profileId !== null &&
    organizationsOf(profileId).length >=
      FRONTIER_ELIGIBILITY_POLICY.minIndependentOrganizations;
  const aaRowsByModel = new Map<string, CandidateResult[]>();
  for (const row of candidates) {
    const modelId = row.model.canonicalModelId;
    if (
      row.sourceId !== AA_FRONTIER_POLICY.sourceId ||
      row.benchmarkId !== AA_FRONTIER_POLICY.benchmarkId ||
      modelId === null
    ) {
      continue;
    }
    const rows = aaRowsByModel.get(modelId) ?? [];
    rows.push(row);
    aaRowsByModel.set(modelId, rows);
  }
  // Most benchmarks, then most organizations, then AA score, then a stable ID.
  const byRepresentativeOrder = (
    left: CandidateResult,
    right: CandidateResult,
  ) =>
    benchmarkCountOf(right.model.profileId) -
      benchmarkCountOf(left.model.profileId) ||
    organizationsOf(right.model.profileId).length -
      organizationsOf(left.model.profileId).length ||
    right.rawScore - left.rawScore ||
    (left.model.profileId ?? '').localeCompare(right.model.profileId ?? '') ||
    left.id.localeCompare(right.id);
  const leaders: (AaLeader & {
    aaWinningProfileId: string | null;
    representativeScore: number;
    representativeResultId: string;
    candidateProfiles: {
      profileId: string;
      benchmarkCount: number;
      organizationCount: number;
      aaScore: number;
    }[];
  })[] = [];
  const skipped: (AaLeader & { organizations: string[] })[] = [];
  for (const leader of ranked) {
    if (leaders.length === COVERAGE_WINDOW_MODELS) break;
    const qualifying = (aaRowsByModel.get(leader.modelId) ?? [])
      .filter((row) => qualifies(row.model.profileId))
      .toSorted(byRepresentativeOrder);
    const representative = qualifying[0];
    if (representative) {
      leaders.push({
        ...leader,
        aaWinningProfileId: leader.profileId,
        profileId: representative.model.profileId,
        representativeScore: representative.rawScore,
        representativeResultId: representative.id,
        candidateProfiles: qualifying.map((row) => ({
          profileId: row.model.profileId!,
          benchmarkCount: benchmarkCountOf(row.model.profileId),
          organizationCount: organizationsOf(row.model.profileId).length,
          aaScore: row.rawScore,
        })),
      });
    } else {
      skipped.push({
        ...leader,
        organizations: organizationsOf(leader.profileId),
      });
    }
  }
  if (leaders.length < AA_FRONTIER_POLICY.searchWindowModels) {
    throw new Error(
      `Only ${leaders.length} AA models meet the frontier eligibility policy`,
    );
  }
  // An unresolved identity scoring at or above the last eligible leader could
  // belong in the window; fail closed as the top-ten check does.
  const cutoff = leaders.at(-1)!.score;
  const blocking = unresolved.filter(({ rawScore }) => rawScore >= cutoff);
  if (blocking.length) {
    throw new Error(
      `Unresolved AA identities can affect the eligible frontier: ${blocking
        .map(({ id }) => id)
        .toSorted()
        .join(', ')}`,
    );
  }
  return {
    policy: FRONTIER_ELIGIBILITY_POLICY,
    leaders: leaders.map((leader) => ({
      ...leader,
      organizations: [...organizations.get(leader.profileId!)!].toSorted(),
      benchmarkCount: benchmarkCountOf(leader.profileId),
    })),
    skipped,
  };
}

/**
 * The Decision group (user decision 2026-12-16): models ranked by the
 * Artificial Analysis Decision Index from the same AA snapshot, decision
 * models and language models alike, each at its best-ranked index profile.
 * A model is eligible when it resolves to a registered identity and that
 * profile holds a scoring-eligible result on at least one of the index's
 * evaluations. Unlike the frontier, results from two independent
 * organizations are not required: Vals covers only part of the field. The
 * Decision Index itself is never scored. Unresolved index names are recorded,
 * not blocking: decision models are registered as their evidence arrives.
 */
export const DECISION_GROUP_POLICY = {
  sourceId: 'artificial-analysis',
  benchmarkId: 'artificial-analysis-decision-index',
  componentBenchmarkIds: [
    'aa-paperclip',
    'evalsafe-onet-aa',
    'when2call',
    'aa-omniscience-decision',
    'hle-multichoice',
    'aa-symmetry',
  ],
  windowModels: 10,
  minModels: 2,
} as const;

export interface DecisionLeader {
  /** 1-based position among resolved models by best Decision Index score. */
  rank: number;
  modelId: string;
  profileId: string | null;
  score: number;
  resultId: string;
  evidenceIds: string[];
}

/**
 * Ranks every resolved model by its best Decision Index row and keeps the
 * first DECISION_GROUP_POLICY.windowModels eligible ones. Throws when the
 * index rows mix or lack versions, like the AA frontier ranking.
 */
export function selectDecisionWindow(
  candidates: readonly CandidateResult[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  const rows = candidates.filter(
    (row) =>
      row.sourceId === DECISION_GROUP_POLICY.sourceId &&
      row.benchmarkId === DECISION_GROUP_POLICY.benchmarkId,
  );
  const versions = [...new Set(rows.map((row) => row.benchmarkVersion))];
  if (rows.length && (versions.length !== 1 || !versions[0]?.trim()))
    throw new Error(
      `Decision Index rows need one known version; found ${versions.map((version) => version ?? 'null').join(', ')}`,
    );
  if (rows.some(({ rawScore }) => !Number.isFinite(rawScore)))
    throw new Error('Decision Index rows need finite scores');
  const held = scoringEligibleBenchmarksByProfile(
    selectCurrentResults([...candidates]),
    mapping,
    quality,
  );
  const componentsOf = (profileId: string | null) =>
    DECISION_GROUP_POLICY.componentBenchmarkIds.filter((id) =>
      held.get(profileId ?? '')?.has(id),
    );
  const best = new Map<string, CandidateResult>();
  for (const row of rows) {
    const modelId = row.model.canonicalModelId;
    if (modelId === null) continue;
    const prior = best.get(modelId);
    if (
      !prior ||
      row.rawScore > prior.rawScore ||
      (row.rawScore === prior.rawScore && row.id.localeCompare(prior.id) < 0)
    )
      best.set(modelId, row);
  }
  const ranked = [...best.values()].toSorted(
    (left, right) =>
      right.rawScore - left.rawScore ||
      left.model.canonicalModelId!.localeCompare(right.model.canonicalModelId!),
  );
  const leaders: (DecisionLeader & { componentBenchmarkIds: string[] })[] = [];
  const skipped: (DecisionLeader & { reason: string })[] = [];
  for (const [index, row] of ranked.entries()) {
    if (leaders.length === DECISION_GROUP_POLICY.windowModels) break;
    const leader: DecisionLeader = {
      rank: index + 1,
      modelId: row.model.canonicalModelId!,
      profileId: row.model.profileId,
      score: row.rawScore,
      resultId: row.id,
      evidenceIds: row.evidenceIds,
    };
    const components = componentsOf(row.model.profileId);
    if (row.model.profileId !== null && components.length)
      leaders.push({ ...leader, componentBenchmarkIds: components });
    else
      skipped.push({
        ...leader,
        reason:
          row.model.profileId === null
            ? 'The best-ranked Decision Index row has no product profile.'
            : 'The best-ranked profile holds no scoring-eligible Decision Index evaluation.',
      });
  }
  const unresolved = rows
    .filter(({ model }) => model.canonicalModelId === null)
    .map((row) => ({
      rawName: row.model.rawName,
      score: row.rawScore,
      resultId: row.id,
    }))
    .toSorted(
      (left, right) =>
        right.score - left.score || left.resultId.localeCompare(right.resultId),
    );
  return {
    policy: DECISION_GROUP_POLICY,
    benchmarkVersion: versions[0] ?? null,
    resolvedModelCount: ranked.length,
    leaders,
    skipped,
    /**
     * Index names without a registered identity, best first. They are not
     * ranked; any of them may belong in the window once registered.
     */
    unresolved,
  };
}

/**
 * One cohort per size N = 2..window size, each the top N of the window at
 * their best-ranked profiles with its own common tests. Shared tests only
 * shrink as N grows, so the family stops at the first N without one; fewer
 * than two eligible models give no cohort at all.
 */
export function createDecisionCohorts(
  candidates: CandidateResult[],
  window: readonly Pick<DecisionLeader, 'modelId' | 'profileId'>[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  const current = selectCurrentResults(candidates);
  const cohorts = [];
  let stoppedAt: { targetModelCount: number; reason: string } | null =
    window.length < DECISION_GROUP_POLICY.minModels
      ? {
          targetModelCount: DECISION_GROUP_POLICY.minModels,
          reason: `Only ${window.length} eligible Decision Index model${window.length === 1 ? '' : 's'}.`,
        }
      : null;
  for (
    let targetModelCount = DECISION_GROUP_POLICY.minModels;
    targetModelCount <= window.length;
    targetModelCount++
  ) {
    const leaders = window.slice(0, targetModelCount);
    const profileIds = leaders.map(({ profileId }) => {
      if (!profileId) throw new Error('Expected resolved Decision leaders');
      return profileId;
    });
    let common: ReturnType<typeof commonQualityBenchmarksFromCurrentResults>;
    try {
      common = commonQualityBenchmarksFromCurrentResults(
        current,
        profileIds,
        mapping,
        quality,
      );
    } catch (error) {
      if (!(error instanceof NoCommonTestsError)) throw error;
      stoppedAt = {
        targetModelCount,
        reason: `The top ${targetModelCount} share no quality-feasible test.`,
      };
      break;
    }
    cohorts.push({
      id: `decision-${targetModelCount}`,
      family: 'decision' as const,
      targetModelCount,
      modelIds: leaders.map(({ modelId }) => modelId),
      profileIds,
      ...common,
    });
  }
  return { cohorts, stoppedAt };
}

export const serializeFrontierJson = async (value: unknown): Promise<string> =>
  format(JSON.stringify(value), { parser: 'json', endOfLine: 'lf' });

/** Generated outputs live apart from the reviewed policy in data/mappings. */
export const frontierSetPath = (root: string) =>
  join(root, 'data/derived/frontier-set.json');
export const frontierAuditPath = (root: string) =>
  join(root, 'data/derived/frontier-selection-audit.json');

/** Validated, identity-resolved and profiled inputs from a single workspace build. */
export interface FrontierSetInput {
  candidates: CandidateResult[];
  catalog: ModelCatalog;
  mapping: BenchmarkDimensionMapping;
  quality: BenchmarkQualityPolicy;
  identityReview: IdentityReview;
}

const readMapping = async (root: string, name: string): Promise<unknown> =>
  JSON.parse(await readFile(join(root, 'data/mappings', name), 'utf8'));

/** Whitelisted source candidates with the catalog and profile policy, before any mapping. */
export async function loadWorkspaceSources(repositoryRoot: string): Promise<{
  sourceCandidates: CandidateResult[];
  catalog: ModelCatalog;
  profilePolicy: ProfilePolicy;
}> {
  const root = resolve(repositoryRoot);
  const whitelist = new Set(
    SourcesConfigSchema.parse(await readMapping(root, 'sources.json'))
      .whitelist,
  );
  const sourceRoot = join(root, 'data/sources');
  const sourceIds = (await readdir(sourceRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && whitelist.has(entry.name))
    .map(({ name }) => name)
    .sort();
  const sourceCandidates: CandidateResult[] = [];
  for (const sourceId of sourceIds) {
    sourceCandidates.push(
      ...CandidateResultSchema.array().parse(
        JSON.parse(
          await readFile(join(sourceRoot, sourceId, 'candidates.json'), 'utf8'),
        ),
      ),
    );
  }
  return {
    sourceCandidates,
    catalog: ModelCatalogSchema.parse(await readMapping(root, 'models.json')),
    profilePolicy: ProfilePolicySchema.parse(
      await readMapping(root, 'profile-policy.json'),
    ),
  };
}

async function loadFrontierSetInput(root: string): Promise<FrontierSetInput> {
  const { sourceCandidates, catalog, profilePolicy } =
    await loadWorkspaceSources(root);
  const quality = BenchmarkQualityPolicySchema.parse(
    await readMapping(root, 'benchmark-quality-v2.json'),
  );
  const mapping = BenchmarkDimensionMappingSchema.parse(
    await readMapping(root, 'benchmarks-v2.json'),
  );
  const candidates = applyProductProfilePolicy(
    resolveFrontierIdentities(
      sourceCandidates,
      FrontierIdentitiesSchema.parse(
        await readMapping(root, 'frontier-identities.json'),
      ),
    ),
    catalog,
    profilePolicy,
    getComparisonOnlyBenchmarkIds(mapping),
  );
  const identityReview = IdentityReviewSchema.parse(
    await readMapping(root, 'identity-review.json'),
  );
  return { candidates, catalog, mapping, quality, identityReview };
}

/** Computes the frontier artifact and audit without writing or reloading prepared inputs. */
export async function computeFrontierSet(
  repositoryRoot: string,
  input?: FrontierSetInput,
) {
  const root = resolve(repositoryRoot);
  const { candidates, catalog, mapping, quality, identityReview } =
    input ?? (await loadFrontierSetInput(root));
  const selection = selectAaTopTen(candidates);
  // An unregistered AA model never reaches the dashboard, so every unresolved
  // AA name needs a recorded decision before the frontier is published. Report
  // ledger issues alongside a ranking failure so one run shows both.
  const identityIssues = checkIdentityReview(candidates, identityReview);
  const identityAudit = identityIssues.length
    ? {
        identityReviewError: describeIdentityReviewIssues(identityIssues),
        identityReviewIssues: identityIssues,
      }
    : {};
  if (selection.status !== 'selected') {
    return {
      status: 'needs-review' as const,
      audit: { ...selection, ...identityAudit },
      error: new Error(
        `AA frontier needs review; see ${frontierAuditPath(root)}`,
      ),
    };
  }
  if (identityIssues.length) {
    return {
      status: 'needs-review' as const,
      audit: { ...selection, status: 'needs-review', ...identityAudit },
      error: new Error(describeIdentityReviewIssues(identityIssues)),
    };
  }
  let eligibility: ReturnType<typeof selectEligibleFrontier>;
  let cohorts: ReturnType<typeof createAaCohorts>;
  let coverageCohorts: ReturnType<typeof createCoverageCohorts>;
  let decisionWindow: ReturnType<typeof selectDecisionWindow>;
  let decision: ReturnType<typeof createDecisionCohorts>;
  try {
    eligibility = selectEligibleFrontier(
      candidates,
      rankAaModels(candidates),
      unresolvedAaRows(candidates) as CandidateResult[],
      mapping,
      quality,
    );
    cohorts = createAaCohorts(
      candidates,
      eligibility.leaders.slice(0, AA_FRONTIER_POLICY.searchWindowModels),
      mapping,
      quality,
    );
    coverageCohorts = createCoverageCohorts(
      candidates,
      eligibility.leaders,
      mapping,
      quality,
    );
    decisionWindow = selectDecisionWindow(candidates, mapping, quality);
    decision = createDecisionCohorts(
      candidates,
      decisionWindow.leaders,
      mapping,
      quality,
    );
  } catch (error) {
    return {
      status: 'needs-review' as const,
      audit: {
        ...selection,
        status: 'needs-review',
        commonCoreError: error instanceof Error ? error.message : String(error),
      },
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
  const defaultCohort = chooseDefaultCohort(cohorts);
  const decisionAudit = {
    ...decisionWindow,
    cohortModelCounts: decision.cohorts.map(
      ({ targetModelCount }) => targetModelCount,
    ),
    stoppedAt: decision.stoppedAt,
  };
  const audit = { ...selection, eligibility, decision: decisionAudit };
  const artifact = {
    schemaVersion: 'frontier-set-v3',
    selection,
    eligibility,
    cohortPolicy: {
      minModels: 2,
      maxModels: AA_FRONTIER_POLICY.searchWindowModels,
      coverageMaxModels: COVERAGE_WINDOW_MODELS,
      defaultModelCount: BASE_DEFAULT_MODEL_COUNT,
      defaultSelection: 'largest-cohort-keeping-base-test-count',
      coverageSelection:
        'most-common-tests-over-models-and-qualifying-efforts-then-active-dimensions-then-fewest-non-representative-efforts-then-aa-rank-within-window',
      decisionMaxModels: DECISION_GROUP_POLICY.windowModels,
      decisionSelection:
        'top-n-by-aa-decision-index-best-ranked-profile-until-no-common-test',
    },
    defaultPresetId: defaultCohort.id,
    benchmarkQuality: quality,
    models: eligibility.leaders.map(({ modelId }) => ({
      modelId,
      displayName:
        catalog.models.find((m) => m.modelId === modelId)?.displayName ??
        modelId,
    })),
    ...defaultCohort,
    cohorts,
    coverageCohorts,
    decision: decisionAudit,
    decisionCohorts: decision.cohorts,
  };
  return { status: 'selected' as const, audit, artifact };
}

type FrontierSetResult = Awaited<ReturnType<typeof computeFrontierSet>>;

/**
 * Writes a computed result. A needs-review result writes only its audit and
 * leaves the last selected frontier-set.json in place.
 */
export async function writeFrontierSet(
  repositoryRoot: string,
  result: FrontierSetResult,
): Promise<void> {
  const root = resolve(repositoryRoot);
  const write = async (path: string, value: unknown) => {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, await serializeFrontierJson(value), 'utf8');
  };
  if (result.status === 'selected') {
    await write(frontierSetPath(root), result.artifact);
  }
  await write(frontierAuditPath(root), result.audit);
}

export async function generateFrontierSet(
  repositoryRoot: string,
  input?: FrontierSetInput,
) {
  const root = resolve(repositoryRoot);
  const result = await computeFrontierSet(root, input);
  await writeFrontierSet(root, result);
  if (result.status !== 'selected') throw result.error;
  return { outputPath: frontierSetPath(root), artifact: result.artifact };
}

export const BASE_DEFAULT_MODEL_COUNT = 8;

/**
 * The default starts at the top eight and grows while the larger cohort keeps
 * the same number of common tests: more models at no loss of test coverage
 * (user ruling 2026-10-23). Preset IDs stay tied to their model count.
 */
export function chooseDefaultCohort<
  T extends { targetModelCount: number; benchmarkIds: readonly string[] },
>(cohorts: readonly T[]): T {
  const ordered = cohorts.toSorted(
    (left, right) => left.targetModelCount - right.targetModelCount,
  );
  const base = ordered.find(
    ({ targetModelCount }) => targetModelCount === BASE_DEFAULT_MODEL_COUNT,
  );
  if (!base) throw new Error('Expected a cohort with the base default size');
  let chosen = base;
  for (const cohort of ordered) {
    if (cohort.targetModelCount <= chosen.targetModelCount) continue;
    if (cohort.benchmarkIds.length !== base.benchmarkIds.length) break;
    chosen = cohort;
  }
  return chosen;
}

/** Each prefix uses exactly its AA-winning profiles and their own common tests. */
export function createAaCohorts(
  candidates: CandidateResult[],
  topTen: readonly Pick<AaLeader, 'modelId' | 'profileId'>[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  if (topTen.length !== 10 || topTen.some(({ profileId }) => !profileId))
    throw new Error('Expected ten resolved AA leaders');
  const current = selectCurrentResults(candidates);
  return Array.from({ length: 9 }, (_, index) => {
    const targetModelCount = index + 2;
    const leaders = topTen.slice(0, targetModelCount);
    const profileIds = leaders.map(({ profileId }) => profileId!);
    return {
      id: `aa-top-${targetModelCount}`,
      family: 'aa-frontier' as const,
      targetModelCount,
      modelIds: leaders.map(({ modelId }) => modelId),
      profileIds,
      ...commonQualityBenchmarksFromCurrentResults(
        current,
        profileIds,
        mapping,
        quality,
      ),
    };
  });
}

/** Negative when left sorts first, by the first differing element. */
const lexicalOrder = (left: readonly number[], right: readonly number[]) => {
  for (const [index, value] of left.entries())
    if (value !== right[index]) return value - right[index]!;
  return 0;
};

/** A window model and the qualifying efforts it may be scored at. */
type CoverageWindowModel = Pick<AaLeader, 'modelId' | 'profileId'> & {
  /** Qualifying efforts in representative order; the first is the representative. */
  candidateProfiles?: readonly { profileId: string }[];
};

/**
 * The coverage family (user ruling 2026-11-21): for each size N, the N window
 * models and one qualifying effort per model that together share the most
 * scoring-eligible tests after quality rules. A model may be scored at another
 * qualifying effort than its representative one when that raises the shared
 * count (user ruling 2026-11-21, coverage family only; the AA family keeps
 * the representative profiles). Ties go to more active dimensions, then to
 * fewer efforts other than the representative, then to the subset whose
 * window positions sort first (higher AA ranks), then to efforts earlier in
 * representative order. The window is the first COVERAGE_WINDOW_MODELS
 * eligible AA-ranked models (user ruling 2026-11-22), never the wider catalog;
 * the search stays exhaustive, pruned by raw intersection size.
 */
export function createCoverageCohorts(
  candidates: CandidateResult[],
  window: readonly CoverageWindowModel[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) {
  if (window.length < 2 || window.some(({ profileId }) => !profileId))
    throw new Error('Expected at least two resolved AA leaders');
  const current = selectCurrentResults(candidates);
  // Raw intersections bound the capped count, so choices that cannot reach
  // the incumbent skip the rest of the search and the quality pass.
  const held = scoringEligibleBenchmarksByProfile(current, mapping, quality);
  const heldBy = (profileId: string) =>
    held.get(profileId) ?? new Set<string>();
  // A profile with two current metrics for one benchmark cannot form a cohort
  // (the full intersection rejects it), whatever the other members; drop it
  // before efforts are deduplicated so it never hides a valid copy.
  const comparisonOnly = getComparisonOnlyBenchmarkIds(mapping);
  const knownIds = new Set(mapping.benchmarks.map(({ id }) => id));
  const seenMetrics = new Set<string>();
  const invalid = new Set<string>();
  for (const row of current) {
    if (
      row.normalizedScore === null ||
      row.model.profileId === null ||
      !knownIds.has(row.benchmarkId) ||
      comparisonOnly.has(row.benchmarkId)
    )
      continue;
    const key = `${row.model.profileId}\n${row.benchmarkId}`;
    if (seenMetrics.has(key)) invalid.add(row.model.profileId);
    seenMetrics.add(key);
  }
  const options = window.map(({ profileId, candidateProfiles }) => {
    const ids = candidateProfiles?.map((candidate) => candidate.profileId) ?? [
      profileId!,
    ];
    if (ids[0] !== profileId)
      throw new Error(
        `Expected ${profileId} first among its model's candidate profiles`,
      );
    // An effort whose tests are all held by an effort earlier in
    // representative order is never chosen: with it, every intersection is a
    // subset of the one the earlier effort gives, the capped count and active
    // dimensions only grow with the tests, and the earlier effort deviates no
    // more and sorts first on every tie. Dropping it keeps the search small.
    const kept: Set<string>[] = [];
    return ids.filter((id) => {
      if (invalid.has(id)) return false;
      const tests = heldBy(id);
      if (kept.some((earlier) => [...tests].every((t) => earlier.has(t))))
        return false;
      kept.push(tests);
      return true;
    });
  });
  // The search visits hundreds of thousands of prefixes, so held tests are
  // bitsets over the sorted test IDs: an intersection is a word-wise AND and
  // its members come out already sorted.
  const testIds = [
    ...new Set(options.flat().flatMap((id) => [...heldBy(id)])),
  ].toSorted();
  const bitOf = new Map(testIds.map((id, index) => [id, index]));
  const words = Math.max(1, Math.ceil(testIds.length / 32));
  const maskOf = new Map(
    options.flat().map((id) => {
      const mask = new Uint32Array(words);
      for (const test of heldBy(id)) {
        const bit = bitOf.get(test)!;
        mask[bit >>> 5] = mask[bit >>> 5]! | (1 << (bit & 31));
      }
      return [id, mask] as const;
    }),
  );
  const optionMasks = options.map((ids) => ids.map((id) => maskOf.get(id)!));
  const bitCount = (word: number) => {
    let value = word - ((word >>> 1) & 0x55555555);
    value = (value & 0x33333333) + ((value >>> 2) & 0x33333333);
    return Math.imul((value + (value >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
  };
  // The capped count and active dimensions depend only on the shared tests,
  // which many subsets repeat.
  const known = new Map(mapping.benchmarks.map((b) => [b.id, b]));
  const scores = new Map<string, { count: number; dimensionCount: number }>();
  const scoreOf = (shared: Uint32Array) => {
    const key = shared.join(',');
    let score = scores.get(key);
    if (!score) {
      const tests = testIds.filter(
        (_, bit) => (shared[bit >>> 5]! >>> (bit & 31)) & 1,
      );
      const { dimensions, benchmarkIds } = capLimitedBenchmarks(
        tests,
        known,
        quality,
      );
      score = {
        count: benchmarkIds.length,
        dimensionCount: activeDimensionIdsOf(dimensions).length,
      };
      scores.set(key, score);
    }
    return score;
  };
  return Array.from({ length: window.length - 1 }, (_, index) => {
    const targetModelCount = index + 2;
    let best:
      | {
          positions: number[];
          choice: number[];
          deviations: number;
          count: number;
          dimensionCount: number;
        }
      | undefined;
    // The prefix being searched: window positions, chosen efforts, and the
    // shared tests after each depth (shared[0] holds every test).
    const positions: number[] = [];
    const choice: number[] = [];
    const shared = Array.from({ length: targetModelCount + 1 }, () =>
      new Uint32Array(words).fill(0xffffffff),
    );
    const evaluate = () => {
      const { count, dimensionCount } = scoreOf(shared[targetModelCount]!);
      if (!count) return;
      const deviations = choice.filter(
        (option, depth) =>
          options[positions[depth]!]![option] !==
          window[positions[depth]!]!.profileId,
      ).length;
      const gain = best
        ? count - best.count ||
          dimensionCount - best.dimensionCount ||
          best.deviations - deviations ||
          lexicalOrder(best.positions, positions) ||
          lexicalOrder(best.choice, choice)
        : 1;
      if (gain > 0)
        best = {
          positions: [...positions],
          choice: [...choice],
          deviations,
          count,
          dimensionCount,
        };
    };
    // Depth-first over window positions in increasing order, each with its
    // efforts. A prefix whose raw intersection is already smaller than the
    // incumbent's capped count cannot win, so its whole subtree is skipped.
    const search = (depth: number): void => {
      if (depth === targetModelCount) {
        evaluate();
        return;
      }
      const before = shared[depth]!;
      const next = shared[depth + 1]!;
      const start = depth ? positions[depth - 1]! + 1 : 0;
      const last = window.length - (targetModelCount - depth);
      for (let position = start; position <= last; position++) {
        for (const [option, held] of optionMasks[position]!.entries()) {
          let size = 0;
          for (let word = 0; word < words; word++) {
            next[word] = before[word]! & held[word]!;
            size += bitCount(next[word]!);
          }
          if (best && size < best.count) continue;
          positions[depth] = position;
          choice[depth] = option;
          search(depth + 1);
        }
      }
      positions.length = depth;
      choice.length = depth;
    };
    search(0);
    if (!best)
      throw new Error(
        `No ${targetModelCount}-model subset of the frontier window shares a quality-feasible test`,
      );
    const chosen = best.positions.map((position) => window[position]!);
    const profileIds = best.choice.map(
      (option, depth) => options[best!.positions[depth]!]![option]!,
    );
    return {
      id: `coverage-${targetModelCount}`,
      family: 'coverage' as const,
      targetModelCount,
      modelIds: chosen.map(({ modelId }) => modelId),
      profileIds,
      representativeProfileIds: chosen.map(({ profileId }) => profileId!),
      ...commonQualityBenchmarksFromCurrentResults(
        current,
        profileIds,
        mapping,
        quality,
      ),
    };
  });
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  generateFrontierSet(process.argv[2] ?? process.cwd())
    .then(({ outputPath, artifact }) => {
      console.log(
        JSON.stringify(
          {
            outputPath,
            models: artifact.models,
            benchmarkCount: artifact.benchmarkIds.length,
            dimensions: artifact.dimensions,
          },
          null,
          2,
        ),
      );
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
