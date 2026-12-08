import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { asRecord, slugify } from './materializer-utils.js';
import {
  scaleCatalogAliases,
  scaleRscObjects,
  splitScaleLabel,
  type ScaleCatalogModel,
} from './scale-swe-atlas-materializer.js';

export const SCALE_RSI_BENCH_PAGE_URL =
  'https://labs.scale.com/leaderboard/rsi-bench';

/** Task count of the reviewed methodology (2026-12-08 adoption). */
const REVIEWED_TASK_COUNT = 45;

/**
 * Materialize Scale RSI Bench: one leaderboard, no variants. The headline
 * score is the mean share of the gap closed between each task's calibrated
 * baseline and its theoretical best, averaged over attempts and then tasks.
 */
export function materializeScaleRsiBench(
  html: string,
  context: {
    evidenceId: string;
    observedAt: string;
    visualRowCount: number;
    models: readonly ScaleCatalogModel[];
  },
): {
  candidates: CandidateResult[];
  visibleRows: number;
  confidenceIntervals: {
    model: string;
    confidenceInterval_upper: number | null;
  }[];
  validationReport: string;
} {
  if (!Number.isInteger(context.visualRowCount) || context.visualRowCount <= 0)
    throw new Error('A verified positive visual row count is required');
  const taskCounts = new Set(
    [...html.matchAll(/working baselines across (\d+) real LLM R/gu)].map(
      (match) => Number(match[1]),
    ),
  );
  if (taskCounts.size !== 1 || !taskCounts.has(REVIEWED_TASK_COUNT))
    throw new Error(
      `RSI Bench methodology marker changed (task counts ${[...taskCounts].join(', ') || 'missing'}); review before materializing`,
    );
  const objects = scaleRscObjects(html);
  const catalog = objects.filter(
    ({ value }) => value.id === 'rsi-bench' && value.deprecated === false,
  );
  if (catalog.length === 0)
    throw new Error('RSI Bench is missing from the Scale leaderboard catalog');
  if (objects.some(({ value }) => Array.isArray(value.variants)))
    throw new Error('RSI Bench now publishes variants; review its scope');
  const boards = objects.filter(
    ({ value }) =>
      Array.isArray(value.entries) &&
      (value.entries as unknown[]).some(
        (entry) => typeof asRecord(entry)?.model === 'string',
      ),
  );
  if (boards.length !== 1)
    throw new Error('Expected one RSI Bench leaderboard entry list');
  const board = boards[0]!;
  const rows = board.value.entries as unknown[];
  if (rows.length !== context.visualRowCount)
    throw new Error('RSI Bench rendered and embedded row count mismatch');
  const aliases = scaleCatalogAliases(context.models);
  const seen = new Set<string>();
  const confidenceIntervals: ReturnType<
    typeof materializeScaleRsiBench
  >['confidenceIntervals'] = [];
  const candidates = rows
    .map((value, index) => {
      const row = asRecord(value);
      if (
        !row ||
        typeof row.model !== 'string' ||
        !row.model.trim() ||
        typeof row.score !== 'number' ||
        !Number.isFinite(row.score) ||
        row.version !== '' ||
        row.deprecated !== false ||
        typeof row.rank !== 'number' ||
        !Number.isInteger(row.rank) ||
        row.rank < 1 ||
        typeof row.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(row.createdAt)) ||
        row.contaminationMessage !== '' ||
        row.confidenceInterval_lower !== undefined
      )
        throw new Error(`Invalid or unsupported RSI Bench row ${index}`);
      // Attempt scores may be negative (floor -100), so a model's mean can
      // fall below the baseline. The product score scale is 0-100; mapping a
      // negative mean is a scoring decision, not a parser default.
      if (row.score < 0 || row.score > 100)
        throw new Error(
          `RSI Bench score ${row.score} for ${row.model} is outside 0-100; a scoring decision is required`,
        );
      if (
        row.confidenceInterval_upper !== undefined &&
        row.confidenceInterval_upper !== null &&
        (typeof row.confidenceInterval_upper !== 'number' ||
          !Number.isFinite(row.confidenceInterval_upper) ||
          row.confidenceInterval_upper < 0)
      )
        throw new Error(`Invalid RSI Bench confidence interval ${index}`);
      const key = slugify(row.model);
      if (seen.has(key)) throw new Error('Duplicate RSI Bench model');
      seen.add(key);
      const { harness, canonicalModelId, effort } = splitScaleLabel(
        row.model,
        aliases,
      );
      const locator = `${board.locator}.entries[${index}]`;
      const field = (name: string) => ({
        evidenceId: context.evidenceId,
        method: 'NEXT_RSC' as const,
        locator: `${locator}.${name}`,
      });
      confidenceIntervals.push({
        model: row.model,
        confidenceInterval_upper:
          (row.confidenceInterval_upper as number | null) ?? null,
      });
      return CandidateResultSchema.parse({
        schemaVersion: 'candidate-result-v1',
        id: `scale-rsi-bench:rsi-bench:${key}`,
        sourceId: 'scale-rsi-bench',
        sourceRole: 'ORGANIZER',
        benchmarkId: 'rsi-bench',
        benchmarkVersion: null,
        model: {
          rawName: row.model,
          canonicalModelId,
          profileId: canonicalModelId
            ? `${canonicalModelId}-${effort ?? 'default'}`
            : null,
        },
        profile: {
          effort,
          thinking: null,
          tools: null,
          harness,
          contextWindowTokens: null,
          quantization: null,
          attempts: 3,
        },
        metric: {
          id: 'mean-gap-closed',
          name: 'RSI Bench mean score (share of gap closed)',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: row.score,
        normalizedScore: row.score,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: SCALE_RSI_BENCH_PAGE_URL,
        observedAt: context.observedAt,
        sourcePublishedAt: null,
        evidenceIds: [context.evidenceId],
        provenance: {
          rawScore: field('score'),
          'model.rawName': field('model'),
          'profile.effort': {
            ...field('model'),
            locator: `${locator}.model; effort is retained only when explicitly named`,
          },
          ...(harness === null
            ? {}
            : {
                'profile.harness': {
                  ...field('model'),
                  locator: `${locator}.model; harness named in the label`,
                },
              }),
          sourceCreatedAt: field('createdAt'),
          ...(row.confidenceInterval_upper == null
            ? {}
            : { confidenceIntervalUpper: field('confidenceInterval_upper') }),
        },
      });
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  const unresolved = candidates
    .filter(({ model }) => model.canonicalModelId === null)
    .map(({ model }) => model.rawName);
  return {
    candidates,
    visibleRows: rows.length,
    confidenceIntervals,
    validationReport: [
      '# Scale RSI Bench acquisition validation',
      '',
      `- Source ${SCALE_RSI_BENCH_PAGE_URL}`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.evidenceId}\``,
      `- Rendered rows ${context.visualRowCount}; embedded rows ${rows.length}; candidates ${candidates.length}.`,
      `- Unresolved catalog identities (${unresolved.length}): ${unresolved.join('; ') || 'none'}.`,
      `- Methodology: ${REVIEWED_TASK_COUNT} LLM R&D tasks. Each attempt's normalized score is the share of the gap closed between the task's calibrated baseline and its theoretical best on a hidden test; the headline averages a model's attempts within each task, then across tasks. Scale schedules three attempts per model and task (a few model-task results use two while reruns are pending), so attempts is 3. No benchmark version is published, so it remains null.`,
      '- Each model runs in one harness at the effort shown in its label; effort and harness are taken only from labels of the form "<model> (<harness>) <effort>", and the model part must match the catalog exactly. Unpublished tools, thinking, context and quantization remain null. Row createdAt is retained in provenance and is not treated as a score publication timestamp.',
      '- Attempt scores may be negative (floor -100). A mean outside 0-100 stops materialization until a scoring decision is recorded.',
      '- Published confidenceInterval_upper fields are retained verbatim in artifact metadata and field provenance. No confidence level or lower bound is inferred.',
      '',
      '## Exact model identities',
      '',
      '| Source model | Canonical identity | Source effort | Source harness |',
      '|---|---|---|---|',
      ...candidates.map(
        (row) =>
          `| ${row.model.rawName} | ${row.model.canonicalModelId ?? 'null'} | ${row.profile.effort ?? 'null'} | ${row.profile.harness ?? 'null'} |`,
      ),
      '',
    ].join('\n'),
  };
}
