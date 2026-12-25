import {
  CandidateResultSchema,
  SourceManifestSchema,
  type CandidateResult,
  type SourceManifest,
} from '@llm-bench/benchmark-data';
import { slugify } from './materializer-utils.js';
import {
  resolveSurgeModel,
  surgeConfiguration,
  surgeLeaderboardRows,
  surgePercentRow,
  surgeText as text,
} from './surge-materializer-utils.js';
import { surgeBenchmarkVersion } from './surge-version.js';

/** Everything that distinguishes one Surge percentage leaderboard from another. */
export interface SurgePercentLeaderboardSpec {
  sourceId: string;
  benchmarkId: string;
  pageUrl: string;
  /** Exact `<h1>` text; a different title means a different page. */
  pageTitle: string;
  /** The page publishes its version in a chip inside the title. */
  versioned?: boolean;
  /** Short name used in errors and the report heading. */
  label: string;
  displayName: string;
  /** Attempts per task when the organizer states it for every row. */
  attempts: number | null;
  /** The percent marker may be a sibling without a data-score attribute. */
  bareUnit?: boolean;
  metric: { id: string; name: string };
  /** Allowed configuration labels when Auto reasoning and Fast are not. */
  labels?: readonly string[];
  /** Completes "Scores are the main leaderboard …". */
  scoreSummary: string;
  /** Methodology paragraphs closing the validation report. */
  reportParagraphs: readonly string[];
  manifestNotes: readonly string[];
}

export interface SurgePercentLeaderboardContext {
  evidenceId: string;
  observedAt: string;
  visualRowCount: number;
}

/** Build the sorted candidates of one board and reject duplicate rows. */
export function surgeCandidates(
  spec: Pick<
    SurgePercentLeaderboardSpec,
    | 'sourceId'
    | 'benchmarkId'
    | 'pageUrl'
    | 'label'
    | 'attempts'
    | 'metric'
    | 'labels'
  >,
  rows: readonly string[],
  readRow: (
    row: string,
    index: number,
  ) => { brand: string; name: string; score: number },
  context: SurgePercentLeaderboardContext,
  benchmarkVersion: string | null = null,
): CandidateResult[] {
  const candidates = rows
    .map((row, index) => {
      const { brand, name, score } = readRow(row, index);
      // Inkling's CMS row repeats its brand as the entire model name.
      const rawName =
        name === brand || name.startsWith(`${brand} `)
          ? name
          : `${brand} ${name}`;
      const config = surgeConfiguration(rawName, spec.label, spec.labels);
      const canonicalModelId = resolveSurgeModel(config.modelName);
      const locator = `.lead-main [data-leaderboard-row] (zero-based index ${index})`;
      return CandidateResultSchema.parse({
        schemaVersion: 'candidate-result-v1',
        id: `${spec.sourceId}:${spec.benchmarkId}:${slugify(rawName)}`,
        sourceId: spec.sourceId,
        sourceRole: 'ORGANIZER',
        benchmarkId: spec.benchmarkId,
        benchmarkVersion,
        model: {
          rawName,
          canonicalModelId,
          profileId:
            canonicalModelId && config.effort
              ? `${canonicalModelId}-${config.effort}`
              : null,
        },
        profile: {
          effort: config.effort,
          thinking: config.thinking,
          tools: null,
          harness: null,
          contextWindowTokens: null,
          quantization: null,
          attempts: spec.attempts,
        },
        metric: {
          id: spec.metric.id,
          name: spec.metric.name,
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: score,
        normalizedScore: score,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: spec.pageUrl,
        observedAt: context.observedAt,
        sourcePublishedAt: null,
        evidenceIds: [context.evidenceId],
        provenance: {
          ...(benchmarkVersion === null
            ? {}
            : {
                benchmarkVersion: {
                  evidenceId: context.evidenceId,
                  locator:
                    '.lead-hero-title h1 .v2-chip (official inline version markup)',
                  method: 'DOM',
                },
              }),
          rawScore: {
            evidenceId: context.evidenceId,
            locator: `${locator} [data-score] (row ${index + 1}: ${rawName})`,
            method: 'DOM',
          },
          profile: {
            evidenceId: context.evidenceId,
            locator: `${locator} .head-rank-table-name (row ${index + 1}: ${rawName})`,
            method: 'DOM',
          },
        },
      });
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  if (new Set(candidates.map(({ id }) => id)).size !== candidates.length)
    throw new Error(`Duplicate ${spec.label} model/configuration`);
  return candidates;
}

/** Parse only the main leaderboard's HTML. Related benchmark cards and the
 * independently maintained cost/token charts are outside this snapshot. */
export function materializeSurgePercentLeaderboard(
  spec: Omit<SurgePercentLeaderboardSpec, 'displayName' | 'manifestNotes'>,
  html: string,
  context: SurgePercentLeaderboardContext,
): {
  candidates: CandidateResult[];
  visibleRows: number;
  benchmarkVersion: string | null;
  validationReport: string;
} {
  const title = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/u)?.[1] ?? '');
  if (
    (spec.versioned ? title.replace(/\s*v\d+(?:\.\d+)+$/u, '') : title) !==
    spec.pageTitle
  ) {
    throw new Error(`${spec.label} page marker missing`);
  }
  const benchmarkVersion = spec.versioned ? surgeBenchmarkVersion(html) : null;
  const rows = surgeLeaderboardRows(html, context.visualRowCount, spec.label);
  const candidates = surgeCandidates(
    spec,
    rows,
    (row, index) => surgePercentRow(row, index, spec.label, spec.bareUnit),
    context,
    benchmarkVersion,
  );
  const unresolved = candidates
    .filter((c) => c.model.canonicalModelId === null)
    .map((c) => c.model.rawName);
  return {
    candidates,
    visibleRows: rows.length,
    benchmarkVersion,
    validationReport: [
      `# Surge ${spec.label} acquisition validation`,
      '',
      `- Source: <${spec.pageUrl}>`,
      ...(spec.versioned
        ? [`- Benchmark version: ${benchmarkVersion ?? 'unpublished'}.`]
        : []),
      `- Evidence: \`${context.evidenceId}\``,
      `- Main leaderboard: ${rows.length} rows; rendered browser count: ${context.visualRowCount}.`,
      '- Every row contains one numeric score; empty score attributes require the published percent marker. Numeric attributes agree with displayed text; no pagination.',
      `- Unresolved catalog identities (${unresolved.length}): ${unresolved.join('; ') || 'none'}.`,
      '',
      `Scores are the main leaderboard ${spec.scoreSummary}. Explicit reasoning tiers are retained; Adaptive/Max maps to max, Adaptive/High to high, Minimal reasoning to low, and No reasoning / Thinking off to non-reasoning. ${spec.labels ? 'Thinking on does not declare an effort tier.' : 'Thinking on and Auto reasoning do not declare an effort tier. Fast is a model variant and stays in the identity lookup.'} Unresolved model variants retain null canonical identity.`,
      ...spec.reportParagraphs.flatMap((paragraph) => ['', paragraph]),
      '',
    ].join('\n'),
  };
}

export const surgePercentLeaderboardManifest = (
  spec: SurgePercentLeaderboardSpec,
  observedAt: string,
): SourceManifest =>
  SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: spec.sourceId,
    displayName: spec.displayName,
    role: 'ORGANIZER',
    baseUrl: spec.pageUrl,
    targetUrls: [spec.pageUrl],
    benchmarkIds: [spec.benchmarkId],
    accessMethods: ['DOM'],
    completeness: {
      expectedCountMethod:
        'Compare main leaderboard rows with rendered browser count, validate one numeric score and percent marker per row, and cross-check any numeric data-score attributes against visible text.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      '.head-rank-table-brand + .head-rank-table-name':
        'model.rawName / profile.effort / profile.thinking',
      '[data-score] numeric displayed text': 'rawScore / normalizedScore',
    },
    fallbackMethods: ['VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [...spec.manifestNotes],
  });
