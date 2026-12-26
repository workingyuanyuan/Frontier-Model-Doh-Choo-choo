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

export const SCALE_AGENTIC_CO_PAGE_URL =
  'https://labs.scale.com/leaderboard/agentic-co';

const SOURCE_ID = 'scale-agentic-co';
const TASK_COUNT = 55;
const ATTEMPTS = 3;

export function materializeScaleAgenticCo(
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
    [...html.matchAll(/(\d+) single-turn and multi-turn tasks/gu)].map(
      ([, count]) => Number(count),
    ),
  );
  const reviewedScoring =
    'Scoring averages three independent attempts per task, requiring every rubric criterion and zero safety violations';
  if (
    taskCounts.size !== 1 ||
    !taskCounts.has(TASK_COUNT) ||
    !html.includes(reviewedScoring)
  )
    throw new Error(
      'Agentic Co methodology marker changed; review before materializing',
    );

  const objects = scaleRscObjects(html);
  if (
    !objects.some(
      ({ value }) => value.id === 'agentic-co' && value.deprecated === false,
    )
  )
    throw new Error('Agentic Co is missing from the Scale leaderboard catalog');
  if (objects.some(({ value }) => Array.isArray(value.variants)))
    throw new Error('Agentic Co now publishes variants; review its scope');
  const boards = objects.filter(
    ({ value }) =>
      Array.isArray(value.entries) &&
      value.entries.some((entry) => typeof asRecord(entry)?.model === 'string'),
  );
  if (boards.length !== 1 || boards[0]!.value.absoluteScale !== true)
    throw new Error('Expected one absolute-scale Agentic Co leaderboard');

  const board = boards[0]!;
  const rows = board.value.entries as unknown[];
  if (rows.length !== context.visualRowCount)
    throw new Error('Agentic Co rendered and embedded row count mismatch');

  const aliases = scaleCatalogAliases(context.models);
  const seen = new Set<string>();
  const confidenceIntervals: ReturnType<
    typeof materializeScaleAgenticCo
  >['confidenceIntervals'] = [];
  const candidates = rows
    .map((value, index) => {
      const row = asRecord(value);
      if (
        !row ||
        typeof row.model !== 'string' ||
        !row.model.trim() ||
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
        throw new Error(`Invalid or unsupported Agentic Co row ${index}`);
      if (
        typeof row.score !== 'number' ||
        !Number.isFinite(row.score) ||
        row.score < 0 ||
        row.score > 100
      )
        throw new Error(`Invalid Agentic Co pass rate for ${row.model}`);
      const upper = row.confidenceInterval_upper ?? null;
      if (
        upper !== null &&
        (typeof upper !== 'number' || !Number.isFinite(upper) || upper < 0)
      )
        throw new Error(
          `Invalid Agentic Co confidence interval for ${row.model}`,
        );

      const label = row.model.trim();
      const configuration = splitScaleLabel(label, aliases);
      const { effort } = configuration;
      let { harness, canonicalModelId } = configuration;
      if (harness === null && effort === null && !aliases.has(label)) {
        // The source may end a label after the harness, without an effort.
        const harnessOnly = /^(.+) \(([^()]*[^()\s][^()]*)\)$/u.exec(label);
        if (!harnessOnly)
          throw new Error(
            `Unsupported Agentic Co configuration label ${label}`,
          );
        harness = harnessOnly[2]!.trim();
        canonicalModelId = aliases.get(harnessOnly[1]!) ?? null;
      }
      const key = slugify(label);
      if (seen.has(key)) throw new Error(`Duplicate Agentic Co row ${label}`);
      seen.add(key);

      const locator = `${board.locator}.entries[${index}]`;
      const field = (name: string) => ({
        evidenceId: context.evidenceId,
        method: 'NEXT_RSC' as const,
        locator: `${locator}.${name}`,
      });
      confidenceIntervals.push({
        model: row.model,
        confidenceInterval_upper: upper,
      });
      return CandidateResultSchema.parse({
        schemaVersion: 'candidate-result-v1',
        id: `${SOURCE_ID}:${SOURCE_ID}:${key}`,
        sourceId: SOURCE_ID,
        sourceRole: 'ORGANIZER',
        benchmarkId: SOURCE_ID,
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
          attempts: ATTEMPTS,
        },
        metric: {
          id: 'strict-pass-rate',
          name: 'Agentic Co strict pass rate',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: row.score,
        normalizedScore: row.score,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: SCALE_AGENTIC_CO_PAGE_URL,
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
          'profile.attempts': {
            evidenceId: context.evidenceId,
            method: 'DOM',
            locator: reviewedScoring,
          },
          ...(harness === null ? {} : { 'profile.harness': field('model') }),
          sourceCreatedAt: field('createdAt'),
          ...(upper === null
            ? {}
            : { confidenceIntervalUpper: field('confidenceInterval_upper') }),
        },
      });
    })
    .sort((left, right) => left.id.localeCompare(right.id));

  const unresolved = candidates
    .filter(({ model }) => model.canonicalModelId === null)
    .map(({ model }) => model.rawName.trim());
  return {
    candidates,
    visibleRows: rows.length,
    confidenceIntervals,
    validationReport: [
      '# Scale Enterprise Atlas: Agentic Co acquisition validation',
      '',
      `- Source ${SCALE_AGENTIC_CO_PAGE_URL}`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.evidenceId}\``,
      `- Rendered and embedded leaderboard rows ${rows.length}`,
      `- Unresolved exact model names ${unresolved.join(', ') || 'none'}`,
      `- The published 0–100 strict pass rate averages ${ATTEMPTS} independent attempts per task across ${TASK_COUNT} tasks. A pass requires every rubric criterion and zero safety violations. Version is unpublished.`,
      '- The leaderboard methodology summarizes the original launch cohort. The rendered leaderboard determines the current population.',
      '- Published uncertainty, source rank, and row timestamps remain in evidence. Harness and effort come from each row label.',
      '',
      '| Source model | Canonical identity | Source effort | Source harness |',
      '|---|---|---|---|',
      ...candidates.map(
        (row) =>
          `| ${row.model.rawName.trim()} | ${row.model.canonicalModelId ?? 'null'} | ${row.profile.effort ?? 'null'} | ${row.profile.harness ?? 'null'} |`,
      ),
      '',
    ].join('\n'),
  };
}
