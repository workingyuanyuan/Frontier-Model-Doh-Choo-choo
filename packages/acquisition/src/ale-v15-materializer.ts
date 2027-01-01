/**
 * ALE v1.5 (released 2026-12-30): 112 tasks, 94 of them new and 18 rebuilt from
 * v1.1. It started with 113; the organizer removed one rebuilt task on
 * 2027-01-01 and rescored the board under the same version. The organizer states that scores of the two versions are not
 * comparable, so v1.5 has its own benchmark id beside `agents-last-exam` (1.1).
 *
 * The board has no data endpoint: its rows are a JSON literal in the page's own
 * bundle. The server-rendered table shows each harness/model pair's best row
 * and is used to confirm that literal.
 */
import {
  CandidateResultSchema,
  CostRecordSchema,
  type CandidateResult,
  type CostRecord,
} from '@llm-bench/benchmark-data';

import {
  ALE_PAGE_URL,
  ALE_SOURCE_ID,
  ALE_UNRECOGNISED_VARIANT_PREFIX,
  aleEffort,
  assertUniqueAleIds,
  excludeAleMultipleHarnesses,
  type AleEntry,
} from './ale-materializer.js';
import { resolveCatalogModel, slugify } from './materializer-utils.js';

export const ALE_V15_BENCHMARK_ID = 'agents-last-exam-1-5';
const VERSION = '1.5';
/** Stated in the repository README, not on the board. */
export const ALE_V15_TASKS = 112;

interface AleV15Row {
  harness: string;
  model: string;
  harnessVariant: string;
  pass90: number;
  score: number;
  avgCostUsd: number | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Fails when the current board is no longer v1.5: a new version needs review. */
export function assertAleV15Page(html: string): void {
  const versions = new Set(
    [...html.matchAll(/>\s*ALE v(\d+(?:\.\d+)*)\s*</gu)].map(
      (match) => match[1]!,
    ),
  );
  if (versions.size !== 1 || !versions.has(VERSION)) {
    throw new Error(
      `Expected the current ALE board to be v${VERSION}; found ${[...versions].join(', ') || 'no version'}`,
    );
  }
}

const fraction = (value: unknown, where: string): number => {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    throw new Error(`ALE v1.5 ${where} is not a number in 0..1`);
  }
  return value;
};

/** Rows of the bundle's JSON literal; models still marked TBD are returned apart. */
export function parseAleV15Bundle(bundle: string): {
  rows: AleV15Row[];
  pending: string[];
} {
  const literals = [
    ...bundle.matchAll(/JSON\.parse\('((?:[^'\\]|\\.)*)'\)/gu),
  ].filter((match) => match[1]!.includes('"pass90"'));
  if (literals.length !== 1 || !bundle.includes(`split:"v${VERSION}"`)) {
    throw new Error(
      `Expected one ALE v${VERSION} data literal in the leaderboard bundle; found ${literals.length}`,
    );
  }
  // Only the two escapes a single-quoted literal needs; anything else is unreviewed.
  const text = literals[0]![1]!.replaceAll(/\\(.)/gu, (escape, char) => {
    if (char === "'" || char === '\\') return char as string;
    throw new Error(`ALE v1.5 data literal has an unsupported ${escape}`);
  });
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('ALE v1.5 data is not a list');

  const rows: AleV15Row[] = [];
  const pending: string[] = [];
  for (const [index, value] of parsed.entries()) {
    const where = `row ${index}`;
    if (
      !isRecord(value) ||
      typeof value.harness !== 'string' ||
      typeof value.model !== 'string'
    ) {
      throw new Error(`ALE v1.5 ${where} has no harness or model`);
    }
    const { harness, model, harnessVariant, pass90, score, avgCostUsd } = value;
    if (harnessVariant === null && pass90 === null && score === null) {
      pending.push(`${model} / ${harness}`);
      continue;
    }
    if (typeof harnessVariant !== 'string') {
      throw new Error(`ALE v1.5 ${where} has no harnessVariant`);
    }
    const passes = fraction(pass90, `${where} pass90`) * ALE_V15_TASKS;
    // Published to six decimals, so one run over all tasks gives a whole count.
    if (Math.abs(passes - Math.round(passes)) > 1e-3) {
      throw new Error(
        `ALE v1.5 ${where} pass90 is not a whole number of ${ALE_V15_TASKS} tasks`,
      );
    }
    if (
      avgCostUsd !== null &&
      (typeof avgCostUsd !== 'number' ||
        !Number.isFinite(avgCostUsd) ||
        avgCostUsd < 0)
    ) {
      throw new Error(`ALE v1.5 ${where} has an invalid avgCostUsd`);
    }
    rows.push({
      harness,
      model,
      harnessVariant,
      pass90: pass90 as number,
      score: fraction(score, `${where} score`),
      avgCostUsd,
    });
  }
  if (rows.length === 0) throw new Error('ALE v1.5 board has no scored rows');
  return { rows, pending };
}

const decode = (text: string): string =>
  text
    .replaceAll(/<!--.*?-->/gsu, '')
    .replaceAll(/<[^>]*>/gu, ' ')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
    .replaceAll(/\s+/gu, ' ')
    .trim();

/** The table shows exactly the best row of every harness/model pair. */
function checkRenderedTable(html: string, rows: readonly AleV15Row[]): number {
  const visible = [...html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gsu)]
    .map((match) =>
      [...match[1]!.matchAll(/<td\b[^>]*>(.*?)<\/td>/gsu)].map((cell) =>
        decode(cell[1]!),
      ),
    )
    .filter((cells) => /^\d+$/u.test(cells[0] ?? ''));
  const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
  const best = new Map<string, AleV15Row>();
  for (const row of rows) {
    const pair = JSON.stringify([slugify(row.harness), row.model]);
    const current = best.get(pair);
    if (
      !current ||
      row.pass90 > current.pass90 ||
      (row.pass90 === current.pass90 && row.score > current.score)
    ) {
      best.set(pair, row);
    }
  }
  if (visible.length !== best.size) {
    throw new Error(
      `ALE v1.5 page renders ${visible.length} scored rows; the bundle has ${best.size} harness/model pairs`,
    );
  }
  for (const cells of visible) {
    const [, harness = '', model = '', effort = '', pass, score] = cells;
    const pair = JSON.stringify([slugify(harness), model]);
    const row = best.get(pair);
    // Consumed once, so a repeated row cannot stand in for a missing one.
    best.delete(pair);
    const shown = [effort.split(' ')[0]!.toLowerCase(), pass, score, cells[8]];
    const expected = row && [
      row.harnessVariant.replace(/^reasoning-/u, ''),
      percent(row.pass90),
      percent(row.score),
      row.avgCostUsd === null ? '—' : `$${row.avgCostUsd.toFixed(2)}`,
    ];
    if (JSON.stringify(shown) !== JSON.stringify(expected)) {
      throw new Error(
        `ALE v1.5 page and bundle differ in ${harness} / ${model}: page ${shown.join(', ')}; bundle ${expected?.join(', ') ?? 'has no such pair'}`,
      );
    }
  }
  return visible.length;
}

export interface MaterializeAleV15Context {
  pageHtml: string;
  pageEvidenceId: string;
  bundleEvidenceId: string;
  observedAt: string;
}

export function materializeAleV15(
  bundleText: string,
  context: MaterializeAleV15Context,
): {
  candidates: CandidateResult[];
  costs: CostRecord[];
  validationReport: string;
  unresolvedRowsCount: number;
} {
  assertAleV15Page(context.pageHtml);
  const { rows, pending } = parseAleV15Bundle(bundleText);
  const visibleRows = checkRenderedTable(context.pageHtml, rows);

  const entries: AleEntry[] = rows.map((row) => {
    const { canonicalModelId } = resolveCatalogModel(row.model);
    const { effort, recognized } = aleEffort(row);
    const model = {
      rawName: row.model,
      canonicalModelId,
      profileId:
        canonicalModelId && effort
          ? `${canonicalModelId}-${slugify(effort)}`
          : null,
    };
    const rowSlug = `${slugify(row.harness)}-${slugify(row.model)}-${slugify(row.harnessVariant)}`;
    const selector = `$[harness=${JSON.stringify(row.harness)},model=${JSON.stringify(row.model)},harnessVariant=${JSON.stringify(row.harnessVariant)}]`;
    const provenance = (locator: string) => ({
      evidenceId: context.bundleEvidenceId,
      locator: `${selector}.${locator}`,
      method: 'EMBEDDED_JSON' as const,
    });
    const shared = {
      sourceId: ALE_SOURCE_ID,
      benchmarkId: ALE_V15_BENCHMARK_ID,
      benchmarkVersion: VERSION,
      model,
      profile: {
        effort,
        thinking: null,
        tools: true,
        harness: row.harness,
        contextWindowTokens: null,
        quantization: null,
        attempts: null,
      },
      inclusion: recognized ? ('INCLUDED' as const) : ('EXCLUDED' as const),
      exclusionReason: recognized
        ? null
        : `${ALE_UNRECOGNISED_VARIANT_PREFIX} ${JSON.stringify(row.harnessVariant)} has not been reviewed as an effort tier.`,
      sourceUrl: ALE_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: null,
      evidenceIds: [context.bundleEvidenceId, context.pageEvidenceId],
    };
    const score = row.score * 100;
    return {
      row,
      candidate: CandidateResultSchema.parse({
        ...shared,
        schemaVersion: 'candidate-result-v1',
        id: `${ALE_SOURCE_ID}:${ALE_V15_BENCHMARK_ID}:${rowSlug}:1-5`,
        sourceRole: 'ORGANIZER',
        metric: {
          id: 'average-score',
          name: 'Average score',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: score,
        normalizedScore: score,
        acquisitionStatus: 'FULL',
        provenance: {
          profile: provenance('{model,harness,harnessVariant}'),
          rawScore: provenance(`score=${row.score} (× 100)`),
          passRate: provenance(
            `pass90=${row.pass90} (tasks scored at least 0.9); diagnostic only, not scored`,
          ),
        },
      }),
      cost:
        row.avgCostUsd === null
          ? null
          : CostRecordSchema.parse({
              ...shared,
              schemaVersion: 'cost-record-v1',
              id: `${ALE_SOURCE_ID}:cost-per-task:${rowSlug}:1-5`,
              costType: 'AGENT_TASK',
              metricId: 'cost-per-task',
              metricName: "Agents' Last Exam 1.5 cost per task",
              unit: 'USD_PER_TASK',
              inputPerMillionTokens: null,
              outputPerMillionTokens: null,
              cost: row.avgCostUsd,
              assumptionId: null,
              provenance: {
                cost: provenance(`avgCostUsd=${row.avgCostUsd}`),
              },
            }),
    };
  });
  excludeAleMultipleHarnesses(entries);

  const byId = (left: { id: string }, right: { id: string }) =>
    left.id.localeCompare(right.id);
  const candidates = entries.map(({ candidate }) => candidate).toSorted(byId);
  const costs = entries
    .flatMap(({ cost }) => (cost === null ? [] : [cost]))
    .toSorted(byId);
  assertUniqueAleIds(candidates);
  assertUniqueAleIds(costs);

  const unresolved = candidates.filter(
    ({ model }) => model.canonicalModelId === null,
  );
  const excluded = candidates.filter(
    ({ inclusion }) => inclusion === 'EXCLUDED',
  );
  const list = (items: readonly string[]) =>
    items.length === 0 ? ['- None'] : items.map((item) => `- ${item}`);
  const validationReport = [
    '## ALE v1.5 (current board)',
    '',
    `- Page: <${ALE_PAGE_URL}>`,
    `- Page evidence: \`${context.pageEvidenceId}\``,
    `- Bundle evidence: \`${context.bundleEvidenceId}\``,
    `- Observed at: ${context.observedAt}`,
    '',
    '| Check | Count |',
    '|---|---:|',
    `| v1.5 scored rows parsed | ${candidates.length} |`,
    `| v1.5 rendered rows matched (best row per harness and model) | ${visibleRows} |`,
    `| v1.5 cost records emitted | ${costs.length} |`,
    `| v1.5 canonically unresolved rows | ${unresolved.length} |`,
    `| v1.5 excluded candidate rows | ${excluded.length} |`,
    `| v1.5 models listed without results (TBD) | ${pending.length} |`,
    '',
    `- Score: \`score × 100\`, the average score over all tasks, the same metric as v1.1. \`pass90\` (tasks scored at least 0.9) stays in provenance and must be a whole number of ${ALE_V15_TASKS} tasks.`,
    '- Cost: `avgCostUsd`, the estimated cost per task shown on the board. Rows without it get no cost record.',
    '- Runs per task, price date and who executes the runs are not stated: unknown.',
    '',
    '### v1.5 models without results',
    '',
    ...list(pending),
    '',
    '### v1.5 excluded rows',
    '',
    ...list(
      excluded.map(({ id, exclusionReason }) => `${id}: ${exclusionReason}`),
    ),
    '',
    '### v1.5 unresolved model names',
    '',
    ...list([...new Set(unresolved.map(({ model }) => model.rawName))]),
    '',
  ].join('\n');
  return {
    candidates,
    costs,
    validationReport,
    unresolvedRowsCount: unresolved.length,
  };
}
