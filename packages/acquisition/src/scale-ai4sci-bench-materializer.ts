import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import {
  asRecord,
  normalizeSourceEffort,
  slugify,
} from './materializer-utils.js';
import {
  scaleCatalogAliases,
  scaleRscObjects,
  type ScaleCatalogModel,
} from './scale-swe-atlas-materializer.js';

export const SCALE_AI4SCI_BENCH_PAGE_URL =
  'https://labs.scale.com/leaderboard/ai4sci';
/**
 * The organizer's public repository chart. The Scale page lists each arm by
 * model name only; this chart names the reasoning effort and harness of every
 * arm, so it is captured as the effort evidence.
 */
export const SCALE_AI4SCI_BENCH_CHART_URL =
  'https://raw.githubusercontent.com/scaleapi/ai4sci-benchmark-public/main/assets/charts/leaderboard_light.svg';

/** Task count of the reviewed methodology (2026-12-10 adoption). */
const REVIEWED_TASK_COUNT = 100;

export interface Ai4sciChartArm {
  index: number;
  model: string;
  effort: string;
  harness: string;
  score: number;
}

const decodeSvgText = (value: string): string =>
  value
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&#39;/gu, "'")
    .replace(/&amp;/gu, '&')
    .replace(/\s+/gu, ' ')
    .trim();

/**
 * Read the repository leaderboard chart: each arm is an agent label
 * "<model> <tspan>effort</tspan>", a harness line under it and a pass@1
 * percentage. Values are read from the SVG text, never from bar geometry.
 */
export function parseAi4sciChart(svg: string): {
  arms: Ai4sciChartArm[];
  taskCounts: number[];
} {
  const taskCounts = [
    ...svg.matchAll(/pass@1 on (\d+) tasks, three attempts per task/gu),
  ].map((match) => Number(match[1]));
  const labels = [
    ...svg.matchAll(
      /<text x="78" y="[\d.]+"[^>]*>([^<]+)<tspan[^>]*>([^<]+)<\/tspan><\/text>/gu,
    ),
  ];
  const arms = labels.map((label, index) => {
    const start = (label.index ?? 0) + label[0].length;
    const end = labels[index + 1]?.index ?? svg.length;
    const block = svg.slice(start, end);
    const harness = /<text x="78" y="[\d.]+"[^>]*>([^<]+)<\/text>/u.exec(
      block,
    )?.[1];
    const score = /<text x="592" y="[\d.]+"[^>]*>([\d.]+)%<\/text>/u.exec(
      block,
    )?.[1];
    const model = decodeSvgText(label[1]!);
    const rawEffort = decodeSvgText(label[2]!);
    const effort = normalizeSourceEffort(rawEffort);
    if (!model || harness === undefined || score === undefined)
      throw new Error(`Incomplete AI4Sci-Bench chart arm ${index}`);
    if (!effort || effort === 'minimal')
      throw new Error(
        `AI4Sci-Bench chart arm ${index} effort "${rawEffort}" is not a known effort tier`,
      );
    return {
      index,
      model,
      effort,
      harness: decodeSvgText(harness),
      score: Number(score),
    };
  });
  return { arms, taskCounts };
}

const tenths = (value: number): number => Math.round(value * 10);

/**
 * Materialize Scale AI4Sci-Bench: one leaderboard, no variants. The headline
 * is Pass@1, the share of single attempts that pass, over 100 tasks with three
 * attempts per task. The Scale page lists each arm by model name only, so each
 * row's effort and harness come from the organizer's repository chart, joined
 * on model name and score to 0.1.
 */
export function materializeScaleAi4sciBench(
  html: string,
  svg: string,
  context: {
    pageEvidenceId: string;
    chartEvidenceId: string;
    observedAt: string;
    visualRowCount: number;
    models: readonly ScaleCatalogModel[];
  },
): {
  candidates: CandidateResult[];
  visibleRows: number;
  confidenceIntervals: {
    model: string;
    effort: string;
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
  const chart = parseAi4sciChart(svg);
  if (
    chart.taskCounts.length === 0 ||
    chart.taskCounts.some((count) => count !== REVIEWED_TASK_COUNT)
  )
    throw new Error(
      `AI4Sci-Bench chart methodology marker changed (task counts ${chart.taskCounts.join(', ') || 'missing'}); review before materializing`,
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
  if (chart.arms.length !== rows.length)
    throw new Error(
      `AI4Sci-Bench page rows (${rows.length}) and chart arms (${chart.arms.length}) differ`,
    );
  const aliases = scaleCatalogAliases(context.models);
  const used = new Set<number>();
  const listedOrderPairings: string[] = [];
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
      const model = row.model;
      const score = row.score;
      const matches = chart.arms.filter(
        (arm) =>
          !used.has(arm.index) &&
          arm.model === model &&
          tenths(arm.score) === tenths(score),
      );
      const arm = matches[0];
      if (!arm)
        throw new Error(
          `AI4Sci-Bench page row ${index} (${model}, ${score}) has no chart arm`,
        );
      used.add(arm.index);
      if (matches.length > 1)
        listedOrderPairings.push(
          `${model} ${score}: page row ${index} paired with chart arm ${arm.index} (${arm.effort}); remaining ${matches
            .slice(1)
            .map(({ index: armIndex, effort }) => `${armIndex} (${effort})`)
            .join(', ')}`,
        );
      const key = `${slugify(model)}-${arm.effort}`;
      if (seen.has(key))
        throw new Error(`Duplicate AI4Sci-Bench arm ${model} ${arm.effort}`);
      seen.add(key);
      const canonicalModelId = aliases.get(model) ?? null;
      const locator = `${board.locator}.entries[${index}]`;
      const pageField = (name: string) => ({
        evidenceId: context.pageEvidenceId,
        method: 'NEXT_RSC' as const,
        locator: `${locator}.${name}`,
      });
      const chartField = (detail: string) => ({
        evidenceId: context.chartEvidenceId,
        method: 'DOM' as const,
        locator: `leaderboard_light.svg agent row ${arm.index + 1}; ${detail}`,
      });
      confidenceIntervals.push({
        model,
        effort: arm.effort,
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
          rawName: model,
          canonicalModelId,
          profileId: canonicalModelId
            ? `${canonicalModelId}-${arm.effort}`
            : null,
        },
        profile: {
          effort: arm.effort,
          thinking: null,
          tools: null,
          harness: arm.harness,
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
        rawScore: score,
        normalizedScore: score,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: SCALE_AI4SCI_BENCH_PAGE_URL,
        observedAt: context.observedAt,
        sourcePublishedAt: null,
        evidenceIds: [context.pageEvidenceId, context.chartEvidenceId],
        provenance: {
          rawScore: pageField('score'),
          'model.rawName': pageField('model'),
          'profile.effort': chartField(
            `effort label joined on model name and pass@1 ${arm.score}%`,
          ),
          'profile.harness': chartField('harness line under the agent label'),
          sourceCreatedAt: pageField('createdAt'),
          ...(row.confidenceInterval_upper == null
            ? {}
            : {
                confidenceIntervalUpper: pageField('confidenceInterval_upper'),
              }),
        },
      });
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  const unmatched = chart.arms.filter(({ index }) => !used.has(index));
  if (unmatched.length > 0)
    throw new Error(
      `AI4Sci-Bench chart arms without a page row: ${unmatched
        .map(({ model, effort, score }) => `${model} ${effort} ${score}`)
        .join('; ')}`,
    );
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
      `- Source ${SCALE_AI4SCI_BENCH_PAGE_URL} (scores); ${SCALE_AI4SCI_BENCH_CHART_URL} (effort and harness)`,
      `- Observed ${context.observedAt}`,
      `- Evidence page \`${context.pageEvidenceId}\`; chart \`${context.chartEvidenceId}\``,
      `- Rendered rows ${context.visualRowCount}; embedded rows ${rows.length}; chart arms ${chart.arms.length}; candidates ${candidates.length}.`,
      `- Unresolved catalog identities (${unresolved.length}): ${unresolved.join('; ') || 'none'}.`,
      `- Methodology: Pass@1, the share of single attempts that pass, over ${REVIEWED_TASK_COUNT} end-to-end scientific analysis tasks with three attempts per task. Each model runs in its developer's harness; three models also ran at a higher reasoning effort. No benchmark version is published, so it remains null.`,
      "- The Scale page names each arm by model only. Effort and harness come from the organizer's repository chart; each page row is joined to the unused chart arm with the same model name and the same score to 0.1. The run stops when the page and chart row counts differ, a page row has no chart arm or a chart arm is left unmatched.",
      `- Arms sharing model and score are paired in listed order; the pairing preserves every published score either way (${listedOrderPairings.length}): ${listedOrderPairings.join('; ') || 'none'}.`,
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
