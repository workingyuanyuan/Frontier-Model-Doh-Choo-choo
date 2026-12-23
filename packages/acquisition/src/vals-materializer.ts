import {
  CandidateResultSchema,
  CostRecordSchema,
  type CandidateResult,
  type CostRecord,
} from '@llm-bench/benchmark-data';

import {
  normalizeSourceEffort,
  resolveCatalogModel,
  slugify,
} from './materializer-utils.js';

export const VALS_SOURCE_ID = 'vals-ai';
export const VALS_INDEX_URL = 'https://www.vals.ai/benchmarks';

/**
 * Community benchmarks (built by third parties, hosted by Vals) live under
 * `/community/<slug>`. Their page key keeps the directory so that a community
 * slug can never collide with a `/benchmarks/<slug>` page and the page URL can
 * be rebuilt from the key alone.
 */
export const VALS_COMMUNITY_PREFIX = 'community/';

/** The page URL of an enumerated slug: `/community/<slug>` or `/benchmarks/<slug>`. */
export function valsPageUrl(slug: string): string {
  const community = slug.startsWith(VALS_COMMUNITY_PREFIX);
  const segment = community ? slug.slice(VALS_COMMUNITY_PREFIX.length) : slug;
  // URL parsing resolves `.` and `..` even when percent-encoded, and an empty
  // segment is the index page, so none of them names a benchmark page.
  if (segment === '' || segment === '.' || segment === '..') {
    throw new Error(
      `Vals slug ${JSON.stringify(slug)} names no benchmark page`,
    );
  }
  return `https://www.vals.ai/${community ? 'community' : 'benchmarks'}/${encodeURIComponent(segment)}`;
}

export type ValsSourceRole = 'ORGANIZER' | 'INDEPENDENT';

export interface ApprovedValsBenchmark {
  benchmarkId: string;
  role: ValsSourceRole;
  /** Shared metric ID when the benchmark already has one from its organizer. */
  metricId?: string;
}

/** The sole scoring allow-list. A page discovered at runtime is never promoted implicitly. */
export const APPROVED_VALS_BENCHMARKS: Readonly<
  Record<string, ApprovedValsBenchmark>
> = {
  swebench: { benchmarkId: 'swe-bench', role: 'INDEPENDENT' },
  gpqa: { benchmarkId: 'gpqa-diamond', role: 'INDEPENDENT' },
  'terminal-bench-2-1': {
    benchmarkId: 'terminal-bench-2-1',
    role: 'INDEPENDENT',
  },
  // Approved 2026-10-29; a separate generation from 2.1, shared with AA's run.
  'terminal-bench-4': {
    benchmarkId: 'terminal-bench-4-0',
    role: 'INDEPENDENT',
  },
  // Approved 2026-12-12 (user): Vals archived its 4.0 page and moved to 4.1;
  // its run joins the organizer's board under the organizer's metric ID.
  'terminal-bench-4-1': {
    benchmarkId: 'terminal-bench-4-1',
    role: 'INDEPENDENT',
    metricId: 'resolution-rate',
  },
  lcb: { benchmarkId: 'livecodebench', role: 'INDEPENDENT' },
  mmlu_pro: { benchmarkId: 'mmlu-pro', role: 'INDEPENDENT' },
  proof_bench: { benchmarkId: 'proofbench', role: 'ORGANIZER' },
  // Approved 2026-11-19: Vals' 56-task audited slice of AutoformBench, own harness.
  autoform_hard: { benchmarkId: 'autoform-hard', role: 'ORGANIZER' },
  corp_fin_v2: { benchmarkId: 'corpfin', role: 'ORGANIZER' },
  fabv2: { benchmarkId: 'finance-agent-v2', role: 'ORGANIZER' },
  // Approved 2026-12-23 (user): Finance Agent v2.1, Code Migration v1.1 and EMB
  // v1.1 replace v2, v1 and v1, which Vals archived. Scores are not comparable
  // across versions, so each gets its own ID; the archived rows stay mapped as
  // evidence and the quality policy excludes them from scoring.
  'fabv2-1': { benchmarkId: 'finance-agent-v2-1', role: 'ORGANIZER' },
  // v1.1 (archived 2026-11-23) stays mapped so its rows remain evidence; the
  // quality policy excludes it from scoring in favour of v1.1.1.
  'vibe-code': { benchmarkId: 'vibe-code-bench', role: 'ORGANIZER' },
  // 2026-12 Vals moved the same v1.1 page (same benchmark_view_vibe_code_bench
  // data) to this slug; it keeps the v1.1 ID.
  'vibe-code-v1-1': { benchmarkId: 'vibe-code-bench', role: 'ORGANIZER' },
  // v1.1.1 regrades the same v1.1 builds with a stricter grader, so its scores
  // are not comparable with v1.1 and need their own ID.
  'vibe-code-v1-1-1': {
    benchmarkId: 'vibe-code-bench-v1-1-1',
    role: 'ORGANIZER',
  },
  // Approved 2026-11-26 (user): extends saved v1.1 builds through dependent
  // requests. v1 (`vcb-1-100`, archived) stays unapproved evidence.
  'vcb-1-100-v1-1': {
    benchmarkId: 'vibe-code-bench-1-100-v1-1',
    role: 'ORGANIZER',
  },
  programbench: { benchmarkId: 'programbench', role: 'ORGANIZER' },
  ioi: { benchmarkId: 'ioi', role: 'INDEPENDENT' },
  'code-migration': { benchmarkId: 'code-migration', role: 'ORGANIZER' },
  'code-migration-v1-1': {
    benchmarkId: 'code-migration-v1-1',
    role: 'ORGANIZER',
  },
  skillsbench: { benchmarkId: 'skillsbench', role: 'INDEPENDENT' },
  hlab: { benchmarkId: 'hlab', role: 'INDEPENDENT' },
  emb: { benchmarkId: 'emb', role: 'ORGANIZER' },
  'emb-v1-1': { benchmarkId: 'emb-v1-1', role: 'ORGANIZER' },
  legal_bench: { benchmarkId: 'legal-bench', role: 'INDEPENDENT' },
  legal_research: { benchmarkId: 'legal-research', role: 'ORGANIZER' },
  medcode: { benchmarkId: 'medcode', role: 'ORGANIZER' },
  medscribe: { benchmarkId: 'medscribe', role: 'ORGANIZER' },
  tax_eval_v2: { benchmarkId: 'tax-eval-v2', role: 'ORGANIZER' },
  'public-benefits-bench': {
    benchmarkId: 'public-benefits-bench',
    role: 'ORGANIZER',
  },
  cyber: { benchmarkId: 'cyber', role: 'INDEPENDENT' },
  reverse_eng: { benchmarkId: 'reverse-eng', role: 'ORGANIZER' },
  a2j: { benchmarkId: 'a2j', role: 'ORGANIZER' },
  // Approved 2026-12-08: Vals' own 40 desktop-application tasks and harness.
  // Its sibling CUA-bench Game (`cua_bench`) is not adopted.
  cua_work: { benchmarkId: 'cua-bench-work', role: 'ORGANIZER' },
  // Approved 2026-12-10: Community benchmark built by Actively AI and hosted
  // on Vals (275 sales tasks). Other community pages stay unapproved.
  'community/salesbench': { benchmarkId: 'salesbench', role: 'ORGANIZER' },
  // Approved 2026-12-16 with the Decision group: Vals' own decision-model
  // benchmarks. ClaimBench (1,960 claims, supports / contradicts / says nothing
  // about a 10-K excerpt) and RollerCoasterTycoonBench (a RollerCoaster Tycoon
  // 2 park run for 96 weekly turns, mean score over three runs) accuracy.
  claimbench: { benchmarkId: 'claimbench', role: 'ORGANIZER' },
  rctbench: { benchmarkId: 'rctbench', role: 'ORGANIZER' },
};

/**
 * Rows of approved pages kept as evidence only, because the published score is
 * not the named model's own work. Each entry pins the reviewed score: if Vals
 * republishes a different score, materialization fails until it is reviewed.
 */
export const EXCLUDED_VALS_ROWS: Readonly<
  Record<
    string,
    Readonly<Record<string, { reviewedScore: number; reason: string }>>
  >
> = {
  'vcb-1-100-v1-1': {
    'anthropic/claude-opus-5-5': {
      reviewedScore: 30.95,
      reason:
        'Vals reports that Claude Opus 4.8 or Claude Opus 5 served fallback requests in 12 of 50 tasks and that the published score includes this work, so it is not attributable to Claude Opus 5.5 alone (user decision 2026-11-26).',
    },
  },
};

// Finance Index averages Finance Agent, EMB and Tax Agent Bench; Legal Index
// weights Legal Research Bench, HLAB and Tax Agent Bench. Scoring them would
// count those tests twice.
export const COMPOSITE_VALS_SLUGS: ReadonlySet<string> = new Set([
  'vals_index',
  'vals_multimodal_index',
  'time_horizon_index',
  'web_search',
  'finance_index',
  'legal_index',
]);

const REVIEWED_UNAPPROVED_IDS: Readonly<Record<string, string>> = {
  aime: 'aime',
  case_law_v2: 'case-law-v2',
  math500: 'math500',
  medqa: 'medqa',
  mgsm: 'mgsm',
  mmmu: 'mmmu',
  mortgage_tax: 'mortgage-tax',
  poker_agent: 'poker-agent',
  sage: 'sage',
  'terminal-bench-2': 'terminal-bench-2',
  // VCB 1-100 v1, archived and superseded by the scored v1.1 (2026-11-26).
  'vcb-1-100': 'vcb-1-100',
  vals_index: 'vals-index',
  vals_multimodal_index: 'vals-multimodal-index',
  time_horizon_index: 'time-horizon-index',
  web_search: 'web-search',
  finance_index: 'finance-index',
  legal_index: 'legal-index',
};

export interface ValsOverallRow {
  accuracy?: unknown;
  cost_per_test?: unknown;
  reasoning_effort?: unknown;
  compute_effort?: unknown;
  harness?: unknown;
}

export interface ParsedValsPage {
  metadata: Record<string, unknown>;
  rows: Record<string, ValsOverallRow>;
}

export type ValsPageInput = {
  slug: string;
  evidenceId: string;
  sourceUrl: string;
  /** External loader JSON places tasks at the document root. */
  dataRoot?: 'document';
} & (
  | { html: string; parsed?: never }
  | { parsed: ParsedValsPage | null; html?: never }
);

export interface MaterializeValsContext {
  observedAt: string;
  indexEvidenceId: string;
  discoveredSlugs: string[];
  /** Approved pages in `discoveredSlugs` that the index no longer links. */
  unlinkedApprovedSlugs?: string[];
}

export interface MaterializeValsResult {
  candidates: CandidateResult[];
  costs: CostRecord[];
  validationReport: string;
  parsedPages: number;
  unavailablePages: string[];
  approvedSlugs: string[];
  unapprovedSlugs: string[];
  newlyDiscoveredSlugs: string[];
  unresolvedModels: string[];
}

export function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(?:quot|amp|lt|gt|apos|#39|#x[0-9a-f]+|#[0-9]+);/giu,
    (entity) => {
      const key = entity.slice(1, -1).toLowerCase();
      if (key === 'quot') return '"';
      if (key === 'amp') return '&';
      if (key === 'lt') return '<';
      if (key === 'gt') return '>';
      if (key === 'apos' || key === '#39') return "'";
      const radix = key.startsWith('#x') ? 16 : 10;
      const digits = key.slice(radix === 16 ? 2 : 1);
      const codePoint = Number.parseInt(digits, radix);
      return Number.isFinite(codePoint)
        ? String.fromCodePoint(codePoint)
        : entity;
    },
  );
}

/** Recursively removes Astro's serialized `[type, value]` envelopes. */
export function unwrapAstroValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    if (
      value.length === 2 &&
      typeof value[0] === 'number' &&
      Number.isInteger(value[0])
    ) {
      return unwrapAstroValue(value[1]);
    }
    return value.map(unwrapAstroValue);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, unwrapAstroValue(item)]),
    );
  }
  return value;
}

const attributeValue = (tag: string, name: string): string | null => {
  const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'u'));
  return match?.[1] ?? null;
};

export function extractValsBenchmarkSlugs(indexHtml: string): string[] {
  const slugs = new Set<string>();
  for (const match of indexHtml.matchAll(
    /href=["']\/(benchmarks|community)\/([^"'/?#]+)["']/gu,
  )) {
    const segment = match[2] ? decodeURIComponent(match[2]) : '';
    // A `.` or `..` link names the index or the site root, not a benchmark
    // page, and valsPageUrl refuses it.
    if (segment === '' || segment === '.' || segment === '..') continue;
    slugs.add(
      `${match[1] === 'community' ? VALS_COMMUNITY_PREFIX : ''}${segment}`,
    );
  }
  return [...slugs].toSorted((left, right) => left.localeCompare(right));
}

/**
 * The pages to materialize: every index link, plus each approved page that was
 * captured before but that the index no longer links. Vals rotates its
 * directory links (on 2026-12-19 `community/salesbench` gave way to
 * `community/recruiterbench`) while the page itself stays live, and a dropped
 * link must not silently drop an approved benchmark's scores. `knownSlugs` are
 * the pages the previous snapshot (refresh) or the stored artifacts
 * (re-materialize) hold; an approved page that is really gone then fails the
 * capture instead of disappearing.
 */
export function valsSlugsToMaterialize(
  indexSlugs: readonly string[],
  knownSlugs: Iterable<string>,
): { slugs: string[]; unlinkedApprovedSlugs: string[] } {
  const approved = (slug: string) =>
    Object.hasOwn(APPROVED_VALS_BENCHMARKS, slug)
      ? APPROVED_VALS_BENCHMARKS[slug]
      : undefined;
  const linked = new Set(indexSlugs);
  // A linked page that scores the same benchmark (a renamed or versioned
  // slug) supersedes the unlinked one; keeping both would duplicate row IDs.
  const linkedBenchmarks = new Set(
    indexSlugs.flatMap((slug) => approved(slug)?.benchmarkId ?? []),
  );
  const unlinkedApprovedSlugs = [...new Set(knownSlugs)]
    .filter((slug) => {
      const benchmark = approved(slug);
      return (
        benchmark !== undefined &&
        !linked.has(slug) &&
        !linkedBenchmarks.has(benchmark.benchmarkId)
      );
    })
    .toSorted((left, right) => left.localeCompare(right));
  return {
    slugs: [...linked, ...unlinkedApprovedSlugs].toSorted((left, right) =>
      left.localeCompare(right),
    ),
    unlinkedApprovedSlugs,
  };
}

export function parseValsBenchmarkPage(html: string): ParsedValsPage | null {
  const benchmarkTags = [...html.matchAll(/<astro-island\b[^>]*>/gu)]
    .map(([tag]) => tag)
    .filter((tag) =>
      /\/BenchmarkView(?:\.[^/]+)?\.js(?:\?.*)?$/u.test(
        attributeValue(tag, 'component-url') ?? '',
      ),
    );
  if (benchmarkTags.length === 0) return null;
  if (benchmarkTags.length !== 1) {
    throw new Error(
      `Expected one BenchmarkView Astro island, found ${benchmarkTags.length}`,
    );
  }
  const encodedProps = attributeValue(benchmarkTags[0]!, 'props');
  if (!encodedProps) throw new Error('BenchmarkView Astro island has no props');
  const decoded = decodeHtmlEntities(encodedProps);
  const root = unwrapAstroValue(JSON.parse(decoded)) as Record<string, unknown>;
  const wrappedView = root.benchmarkView;
  if (typeof wrappedView !== 'object' || wrappedView === null) {
    // Vals may render a BenchmarkView shell before a benchmark has published
    // any data (currently rsi_index). The page is still captured and reported.
    return null;
  }
  const maybeDefault = (wrappedView as Record<string, unknown>).default;
  const view =
    typeof maybeDefault === 'object' && maybeDefault !== null
      ? (maybeDefault as Record<string, unknown>)
      : (wrappedView as Record<string, unknown>);
  return parseValsBenchmarkData(view);
}

/** Resolve only the same-origin static data URL explicitly published by the loader. */
export function extractValsBenchmarkDataUrl(html: string): string | null {
  const tags = [...html.matchAll(/<astro-island\b[^>]*>/gu)]
    .map(([tag]) => tag)
    .filter((tag) =>
      /\/BenchmarkViewLoader(?:\.[^/]+)?\.js(?:\?.*)?$/u.test(
        attributeValue(tag, 'component-url') ?? '',
      ),
    );
  if (!tags.length) return null;
  if (tags.length !== 1)
    throw new Error('Expected one BenchmarkViewLoader island');
  const props = attributeValue(tags[0]!, 'props');
  if (!props) throw new Error('BenchmarkViewLoader has no props');
  const root = unwrapAstroValue(
    JSON.parse(decodeHtmlEntities(props)),
  ) as Record<string, unknown>;
  if (typeof root.benchmarkViewUrl !== 'string')
    throw new Error('BenchmarkViewLoader has no data URL');
  const url = new URL(root.benchmarkViewUrl, VALS_INDEX_URL);
  // The router comparison page (vals_router_index) loads a chart view of
  // routers against Vals Index tasks, not per-model data. The page is still
  // captured and reported; it contributes no model rows. Other chart views
  // (robo_bench since 2026-12) carry ordinary per-model BenchmarkView data.
  if (
    url.origin === 'https://www.vals.ai' &&
    /^\/_astro\/chart_view_vals_router_index\.[a-zA-Z0-9_-]+\.json$/u.test(
      url.pathname,
    ) &&
    !url.search &&
    !url.hash
  ) {
    return null;
  }
  if (
    url.origin !== 'https://www.vals.ai' ||
    !/^\/_astro\/(?:benchmark|chart)_view_[a-zA-Z0-9_.-]+\.json$/u.test(
      url.pathname,
    ) ||
    url.search ||
    url.hash
  ) {
    throw new Error('Invalid Vals benchmark data URL');
  }
  return url.href;
}

export function parseValsBenchmarkData(payload: unknown): ParsedValsPage {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload))
    throw new Error('BenchmarkView data must be an object');
  const view = payload as Record<string, unknown>;
  const metadata = view.metadata;
  const tasks = view.tasks;
  if (typeof metadata !== 'object' || metadata === null) {
    throw new Error('BenchmarkView has no metadata object');
  }
  if (typeof tasks !== 'object' || tasks === null) {
    throw new Error('BenchmarkView has no tasks object');
  }
  const overall = (tasks as Record<string, unknown>).overall;
  if (
    typeof overall !== 'object' ||
    overall === null ||
    Array.isArray(overall)
  ) {
    throw new Error('BenchmarkView has no tasks.overall object');
  }
  const rows = overall as Record<string, ValsOverallRow>;
  const totalModels = Number(
    (metadata as Record<string, unknown>).total_models,
  );
  if (!Number.isInteger(totalModels) || totalModels < 0) {
    throw new Error(
      'BenchmarkView metadata.total_models is not a non-negative integer',
    );
  }
  if (Object.keys(rows).length !== totalModels) {
    throw new Error(
      `BenchmarkView total_models mismatch: metadata=${totalModels}, overall=${Object.keys(rows).length}`,
    );
  }
  return { metadata: metadata as Record<string, unknown>, rows };
}

export function decodeValsEffort(row: ValsOverallRow): string | null {
  const raw = row.reasoning_effort ?? row.compute_effort;
  return typeof raw === 'string' ? normalizeSourceEffort(raw) : null;
}

const benchmarkIdFor = (slug: string): string =>
  APPROVED_VALS_BENCHMARKS[slug]?.benchmarkId ??
  REVIEWED_UNAPPROVED_IDS[slug] ??
  slugify(slug.replaceAll('_', '-'));

const sourceRoleFor = (slug: string): ValsSourceRole =>
  APPROVED_VALS_BENCHMARKS[slug]?.role ??
  (COMPOSITE_VALS_SLUGS.has(slug) ? 'ORGANIZER' : 'INDEPENDENT');

const exclusionReasonFor = (slug: string): string | null => {
  if (COMPOSITE_VALS_SLUGS.has(slug)) {
    return 'Composite index is retained as source evidence but is never used as a direct capability score.';
  }
  if (!APPROVED_VALS_BENCHMARKS[slug]) {
    return 'Vals benchmark has not been approved for capability scoring.';
  }
  return null;
};

const isoDateOrNull = (value: unknown): string | null => {
  if (typeof value !== 'string' || value.trim().length === 0) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
};

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value : null;

const versionOrNull = (value: unknown): string | null => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
};

export function materializeVals(
  pages: ValsPageInput[],
  context: MaterializeValsContext,
): MaterializeValsResult {
  const candidates: CandidateResult[] = [];
  const costs: CostRecord[] = [];
  const unavailablePages: string[] = [];
  const unresolvedModels = new Set<string>();
  const appliedRowExclusions: string[] = [];
  const pageCounts: Array<{ slug: string; rows: number; approved: boolean }> =
    [];

  for (const page of pages.toSorted((left, right) =>
    left.slug.localeCompare(right.slug),
  )) {
    let parsed: ParsedValsPage | null;
    try {
      parsed =
        page.html !== undefined
          ? parseValsBenchmarkPage(page.html)
          : page.parsed;
    } catch (error) {
      throw new Error(
        `Failed to parse Vals page ${page.slug}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
    if (!parsed) {
      unavailablePages.push(page.slug);
      pageCounts.push({ slug: page.slug, rows: 0, approved: false });
      continue;
    }
    const approved = APPROVED_VALS_BENCHMARKS[page.slug] !== undefined;
    pageCounts.push({
      slug: page.slug,
      rows: Object.keys(parsed.rows).length,
      approved,
    });
    const benchmarkId = benchmarkIdFor(page.slug);
    const sourceRole = sourceRoleFor(page.slug);
    const exclusionReason = exclusionReasonFor(page.slug);
    const benchmarkVersion = versionOrNull(parsed.metadata.version);
    const sourcePublishedAt = isoDateOrNull(parsed.metadata.updated);
    const benchmarkName = stringOrNull(parsed.metadata.benchmark) ?? page.slug;
    const seenIds = new Map<string, number>();

    for (const [rawName, row] of Object.entries(parsed.rows).toSorted(
      ([a], [b]) => a.localeCompare(b),
    )) {
      if (typeof row !== 'object' || row === null) {
        throw new Error(`${page.slug}/${rawName} is not a result object`);
      }
      const rawScore = row.accuracy;
      if (typeof rawScore !== 'number' || !Number.isFinite(rawScore)) {
        throw new Error(
          `${page.slug}/${rawName} has invalid accuracy: ${String(rawScore)}`,
        );
      }
      if (approved && (rawScore < 0 || rawScore > 100)) {
        throw new Error(
          `${page.slug}/${rawName} approved accuracy is outside 0-100: ${rawScore}`,
        );
      }
      const normalizedScore =
        rawScore >= 0 && rawScore <= 100 ? rawScore : null;
      const rowExclusion = EXCLUDED_VALS_ROWS[page.slug]?.[rawName];
      if (rowExclusion && rowExclusion.reviewedScore !== rawScore) {
        throw new Error(
          `${page.slug}/${rawName} score changed from reviewed ${rowExclusion.reviewedScore} to ${rawScore}; review EXCLUDED_VALS_ROWS`,
        );
      }
      if (rowExclusion) appliedRowExclusions.push(`${page.slug}/${rawName}`);
      const resolved = resolveCatalogModel(rawName);
      const canonicalModelId = resolved.canonicalModelId;
      const effort = decodeValsEffort(row);
      const profileId =
        canonicalModelId && effort ? `${canonicalModelId}-${effort}` : null;
      if (!canonicalModelId) unresolvedModels.add(rawName);
      const baseSuffix = slugify(rawName) || 'model';
      const occurrence = (seenIds.get(baseSuffix) ?? 0) + 1;
      seenIds.set(baseSuffix, occurrence);
      const suffix =
        occurrence === 1 ? baseSuffix : `${baseSuffix}-${occurrence}`;
      const profile = {
        effort,
        thinking: null,
        tools: null,
        harness: stringOrNull(row.harness),
        contextWindowTokens: null,
        quantization: null,
        attempts: null,
      };
      const model = { rawName, canonicalModelId, profileId };
      const locatorBase = `${page.dataRoot === 'document' ? '' : 'benchmarkView.'}tasks.overall[${JSON.stringify(rawName)}]`;
      candidates.push(
        CandidateResultSchema.parse({
          schemaVersion: 'candidate-result-v1',
          id: `${VALS_SOURCE_ID}:${benchmarkId}:${suffix}`,
          sourceId: VALS_SOURCE_ID,
          sourceRole,
          benchmarkId,
          benchmarkVersion,
          model,
          profile,
          metric: {
            id: APPROVED_VALS_BENCHMARKS[page.slug]?.metricId ?? 'accuracy',
            name:
              normalizedScore === null
                ? `${benchmarkName} source score`
                : `${benchmarkName} accuracy`,
            unit: normalizedScore === null ? 'source-score' : 'percent',
            higherIsBetter: true,
          },
          rawScore,
          normalizedScore,
          acquisitionStatus: 'FULL',
          inclusion: approved && !rowExclusion ? 'INCLUDED' : 'EXCLUDED',
          exclusionReason: exclusionReason ?? rowExclusion?.reason ?? null,
          sourceUrl: page.sourceUrl,
          observedAt: context.observedAt,
          sourcePublishedAt,
          evidenceIds: [page.evidenceId],
          provenance: {
            profile: {
              evidenceId: page.evidenceId,
              locator: `${locatorBase}.{reasoning_effort,compute_effort,harness}`,
              method: 'EMBEDDED_JSON',
            },
            rawScore: {
              evidenceId: page.evidenceId,
              locator: `${locatorBase}.accuracy`,
              method: 'EMBEDDED_JSON',
            },
            sourceRole: {
              evidenceId: page.evidenceId,
              locator: `approved benchmark role table[${JSON.stringify(page.slug)}]`,
              method: 'MANUAL',
            },
          },
        }),
      );

      if (row.cost_per_test !== null && row.cost_per_test !== undefined) {
        if (
          typeof row.cost_per_test !== 'number' ||
          !Number.isFinite(row.cost_per_test) ||
          row.cost_per_test < 0
        ) {
          throw new Error(`${page.slug}/${rawName} has invalid cost_per_test`);
        }
        const costApproved = page.slug === 'vals_index';
        costs.push(
          CostRecordSchema.parse({
            schemaVersion: 'cost-record-v1',
            id: `${VALS_SOURCE_ID}:cost-per-test:${benchmarkId}:${suffix}`,
            sourceId: VALS_SOURCE_ID,
            model,
            profile,
            costType: 'AGENT_TASK',
            metricId: 'cost-per-test',
            metricName: `${benchmarkName} cost per test`,
            unit: 'USD_PER_TASK',
            inputPerMillionTokens: null,
            outputPerMillionTokens: null,
            cost: row.cost_per_test,
            assumptionId: null,
            benchmarkId,
            benchmarkVersion,
            inclusion: costApproved ? 'INCLUDED' : 'EXCLUDED',
            exclusionReason: costApproved
              ? null
              : 'Only vals_index cost_per_test is approved as the Vals source cost for the default chart.',
            sourceUrl: page.sourceUrl,
            observedAt: context.observedAt,
            sourcePublishedAt,
            evidenceIds: [page.evidenceId],
            provenance: {
              cost: {
                evidenceId: page.evidenceId,
                locator: `${locatorBase}.cost_per_test`,
                method: 'EMBEDDED_JSON',
              },
            },
          }),
        );
      }
    }
  }

  candidates.sort((left, right) => left.id.localeCompare(right.id));
  costs.sort((left, right) => left.id.localeCompare(right.id));
  const discovered = [...new Set(context.discoveredSlugs)].toSorted((a, b) =>
    a.localeCompare(b),
  );
  const approvedSlugs = discovered.filter(
    (slug) => APPROVED_VALS_BENCHMARKS[slug],
  );
  const unapprovedSlugs = discovered.filter(
    (slug) => !APPROVED_VALS_BENCHMARKS[slug],
  );
  const knownAtReview = new Set([
    ...Object.keys(APPROVED_VALS_BENCHMARKS),
    ...Object.keys(REVIEWED_UNAPPROVED_IDS),
  ]);
  const newlyDiscoveredSlugs = discovered.filter(
    (slug) => !knownAtReview.has(slug),
  );
  const unresolved = [...unresolvedModels].toSorted((a, b) =>
    a.localeCompare(b),
  );
  const included = candidates.filter(
    ({ inclusion }) => inclusion === 'INCLUDED',
  ).length;
  const includedOutsideAllowList = candidates.filter(
    (candidate) =>
      candidate.inclusion === 'INCLUDED' &&
      !approvedSlugs.some(
        (slug) => benchmarkIdFor(slug) === candidate.benchmarkId,
      ),
  );
  if (includedOutsideAllowList.length > 0) {
    throw new Error(
      'Vals materializer promoted results outside the approved allow-list',
    );
  }

  const roleRows = Object.entries(APPROVED_VALS_BENCHMARKS)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(
      ([slug, value]) =>
        `| \`${slug}\` | \`${value.benchmarkId}\` | ${value.role} |`,
    );
  const report = [
    '# Vals AI acquisition validation',
    '',
    `- Index evidence: \`${context.indexEvidenceId}\``,
    `- Observed at: ${context.observedAt}`,
    '',
    '## Exact counts',
    '',
    '| Check | Count |',
    '|---|---:|',
    `| Benchmark slugs discovered from index | ${discovered.length - (context.unlinkedApprovedSlugs?.length ?? 0)} |`,
    ...(context.unlinkedApprovedSlugs?.length
      ? [
          `| Approved pages captured without an index link | ${context.unlinkedApprovedSlugs.length} |`,
        ]
      : []),
    `| Benchmark pages with BenchmarkView data | ${pageCounts.filter(({ rows }) => rows > 0).length} |`,
    `| CandidateResults | ${candidates.length} |`,
    `| Included CandidateResults | ${included} |`,
    `| Excluded CandidateResults | ${candidates.length - included} |`,
    `| Non-percent raw scores retained without normalization | ${candidates.filter(({ normalizedScore }) => normalizedScore === null).length} |`,
    `| CostRecords retained | ${costs.length} |`,
    `| Included vals_index CostRecords | ${costs.filter(({ inclusion }) => inclusion === 'INCLUDED').length} |`,
    `| Canonically unresolved rows | ${candidates.filter(({ model }) => model.canonicalModelId === null).length} |`,
    `| Distinct canonically unresolved models | ${unresolved.length} |`,
    '',
    '## Per-page completeness',
    '',
    '| Slug | Parsed overall rows | Scoring status |',
    '|---|---:|---|',
    ...pageCounts.map(
      ({ slug, rows, approved }) =>
        `| \`${slug}\` | ${rows} | ${approved ? 'APPROVED' : 'EXCLUDED'} |`,
    ),
    '',
    'Every parsed page passed the strict `metadata.total_models === Object.keys(tasks.overall).length` check.',
    '',
    '## Approved benchmark and role table',
    '',
    '| Vals slug | Source-neutral benchmark ID | Source role |',
    '|---|---|---|',
    ...roleRows,
    '',
    'Roles are decided benchmark by benchmark: Vals-owned benchmark programs are ORGANIZER; Vals reruns of externally organized benchmarks are INDEPENDENT.',
    '',
    '## Unapproved benchmark pages',
    '',
    ...(unapprovedSlugs.length
      ? unapprovedSlugs.map((slug) => `- \`${slug}\``)
      : ['- None']),
    '',
    'All rows from these pages are retained as EXCLUDED CandidateResults. Composite indices remain excluded regardless of later mapping changes.',
    'Unapproved pages whose `accuracy` field is not a 0–100 percentage (currently Agent Poker Bench ratings) retain the finite raw value but use `normalizedScore: null`; no capability percentage is invented.',
    '',
    '## Reviewed row exclusions',
    '',
    ...Object.entries(EXCLUDED_VALS_ROWS).flatMap(([slug, rows]) =>
      Object.entries(rows).map(
        ([rawName, { reviewedScore, reason }]) =>
          `- \`${slug}\` / \`${rawName}\` (${reviewedScore}): ${appliedRowExclusions.includes(`${slug}/${rawName}`) ? 'EXCLUDED' : 'not on the page'}. ${reason}`,
      ),
    ),
    '',
    '## Approved pages no longer linked from the index',
    '',
    ...(context.unlinkedApprovedSlugs?.length
      ? context.unlinkedApprovedSlugs.map(
          (slug) =>
            `- \`${slug}\`: captured from its page URL; the index no longer links it.`,
        )
      : ['- None']),
    '',
    '## Newly discovered since the reviewed table',
    '',
    ...(newlyDiscoveredSlugs.length
      ? newlyDiscoveredSlugs.map((slug) => `- \`${slug}\` (not auto-promoted)`)
      : ['- None']),
    '',
    '## Pages without BenchmarkView data',
    '',
    ...(unavailablePages.length
      ? unavailablePages.map((slug) => `- \`${slug}\``)
      : ['- None']),
    '',
    '## Identity and effort policy',
    '',
    'Identity resolution is exact catalog/alias resolution only. Unknown names retain their raw source rows with both canonicalModelId and profileId null. No catalog entries or inferred aliases are created by this refresh.',
    'Effort uses the first source-declared value (`reasoning_effort`, otherwise `compute_effort`) only when it is a legal tier. Values such as `0.99` remain null and never create an illegal profile ID.',
    '',
    '## Complete unresolved model-name list',
    '',
    ...(unresolved.length ? unresolved.map((name) => `- ${name}`) : ['- None']),
    '',
  ].join('\n');

  return {
    candidates,
    costs,
    validationReport: report,
    parsedPages: pageCounts.filter(({ rows }) => rows > 0).length,
    unavailablePages,
    approvedSlugs,
    unapprovedSlugs,
    newlyDiscoveredSlugs,
    unresolvedModels: unresolved,
  };
}
