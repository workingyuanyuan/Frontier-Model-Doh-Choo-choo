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

export const SCALE_AI4SCI_BENCH_PAGE_URL =
  'https://labs.scale.com/leaderboard/ai4sci';

/** Task count of the reviewed methodology (2026-12-10 adoption). */
const REVIEWED_TASK_COUNT = 100;

/**
 * Materialize Scale AI4Sci-Bench: one leaderboard, no variants. The headline
 * is Pass@1, the share of single attempts that pass, over 100 tasks with three
 * attempts per task. The page is the only source (user decision 2026-12-28):
 * every row label must name its harness and effort.
 */
export function materializeScaleAi4sciBench(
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
    [
      ...html.matchAll(
        /benchmark of (\d+) end-to-end (?:scientific )?analysis tasks/gu,
      ),
    ].map((match) => Number(match[1])),
  );
  if (taskCounts.size !== 1 || !taskCounts.has(REVIEWED_TASK_COUNT))
    throw new Error(
      `AI4Sci-Bench methodology marker changed (task counts ${[...taskCounts].join(', ') || 'missing'}); review before materializing`,
    );
  const objects = scaleRscObjects(html);
  const catalog = objects.filter(
    ({ value }) => value.id === 'ai4sci' && value.deprecated === false,
  );
  if (catalog.length === 0)
    throw new Error(
      'AI4Sci-Bench is missing from the Scale leaderboard catalog',
    );
  if (objects.some(({ value }) => Array.isArray(value.variants)))
    throw new Error('AI4Sci-Bench now publishes variants; review its scope');
  const boards = objects.filter(
    ({ value }) =>
      Array.isArray(value.entries) &&
      (value.entries as unknown[]).some(
        (entry) => typeof asRecord(entry)?.model === 'string',
      ),
  );
  if (boards.length !== 1)
    throw new Error('Expected one AI4Sci-Bench leaderboard entry list');
  const board = boards[0]!;
  const rows = board.value.entries as unknown[];
  if (rows.length !== context.visualRowCount)
    throw new Error('AI4Sci-Bench rendered and embedded row count mismatch');
  const aliases = scaleCatalogAliases(context.models);
  const confidenceIntervals: ReturnType<
    typeof materializeScaleAi4sciBench
  >['confidenceIntervals'] = [];
  const seen = new Set<string>();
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
        throw new Error(`Invalid or unsupported AI4Sci-Bench row ${index}`);
      if (row.score < 0 || row.score > 100)
        throw new Error(
          `AI4Sci-Bench score ${row.score} for ${row.model} is outside 0-100`,
        );
      if (
        row.confidenceInterval_upper !== undefined &&
        row.confidenceInterval_upper !== null &&
        (typeof row.confidenceInterval_upper !== 'number' ||
          !Number.isFinite(row.confidenceInterval_upper) ||
          row.confidenceInterval_upper < 0)
      )
        throw new Error(`Invalid AI4Sci-Bench confidence interval ${index}`);
      const { harness, canonicalModelId, effort } = splitScaleLabel(
        row.model,
        aliases,
      );
      // Unlabelled rows once hid two efforts of the same model behind one
      // name, so a label without both parts is never imported.
      if (harness === null || effort === null)
        throw new Error(
          `AI4Sci-Bench row label "${row.model}" does not name a harness and a known effort`,
        );
      const key = slugify(row.model);
      if (seen.has(key))
        throw new Error(`Duplicate AI4Sci-Bench row ${row.model}`);
      seen.add(key);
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
        id: `scale-ai4sci-bench:ai4sci-bench:${key}`,
        sourceId: 'scale-ai4sci-bench',
        sourceRole: 'ORGANIZER',
        benchmarkId: 'ai4sci-bench',
        benchmarkVersion: null,
        model: {
          rawName: row.model,
          canonicalModelId,
          profileId: canonicalModelId ? `${canonicalModelId}-${effort}` : null,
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
          id: 'pass-at-1',
          name: 'AI4Sci-Bench Pass@1 (share of single attempts that pass)',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: row.score,
        normalizedScore: row.score,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: SCALE_AI4SCI_BENCH_PAGE_URL,
        observedAt: context.observedAt,
        sourcePublishedAt: null,
        evidenceIds: [context.evidenceId],
        provenance: {
          rawScore: field('score'),
          'model.rawName': field('model'),
          'profile.effort': {
            ...field('model'),
            locator: `${locator}.model; effort named in the label`,
          },
          'profile.harness': {
            ...field('model'),
            locator: `${locator}.model; harness named in the label`,
          },
          sourceCreatedAt: field('createdAt'),
          ...(row.confidenceInterval_upper == null
            ? {}
            : {
                confidenceIntervalUpper: field('confidenceInterval_upper'),
              }),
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
      '# Scale AI4Sci-Bench acquisition validation',
      '',
      `- Source ${SCALE_AI4SCI_BENCH_PAGE_URL}`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.evidenceId}\``,
      `- Rendered rows ${context.visualRowCount}; embedded rows ${rows.length}; candidates ${candidates.length}.`,
      `- Unresolved catalog identities (${unresolved.length}): ${unresolved.join('; ') || 'none'}.`,
      `- Methodology: Pass@1, the share of single attempts that pass, over ${REVIEWED_TASK_COUNT} end-to-end scientific analysis tasks with three attempts per task. Each model runs in its developer's harness. No benchmark version is published, so it remains null.`,
      '- The leaderboard page is the only source. Effort and harness come from labels of the form "<model> (<harness>) <effort>", and the model part must match the catalog exactly. The run stops when a label does not name both. The organizer repository chart is not read: it can list arms the leaderboard omits, and the reverse.',
      '- Published confidenceInterval_upper fields are retained verbatim in artifact metadata and field provenance, not in scores. No confidence level or lower bound is inferred.',
      '',
      '## Exact model identities',
      '',
      '| Source model | Canonical identity | Effort | Harness | Pass@1 |',
      '|---|---|---|---|---:|',
      ...candidates.map(
        (row) =>
          `| ${row.model.rawName} | ${row.model.canonicalModelId ?? 'null'} | ${row.profile.effort ?? 'null'} | ${row.profile.harness ?? 'null'} | ${row.normalizedScore} |`,
      ),
      '',
    ].join('\n'),
  };
}
