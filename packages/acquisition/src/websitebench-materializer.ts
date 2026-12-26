import {
  CandidateResultSchema,
  CostRecordSchema,
  UNKNOWN_PROFILE,
} from '@llm-bench/benchmark-data';

import { asRecord, slugify } from './materializer-utils.js';
import {
  scaleCatalogAliases,
  type ScaleCatalogModel,
} from './scale-swe-atlas-materializer.js';
import { surgeText } from './surge-materializer-utils.js';

export const WEBSITEBENCH_PAGE_URL = 'https://website-bench.com/';
export const WEBSITEBENCH_PAPER_URL = 'https://arxiv.org/html/2612.39766v1';
const SOURCE_ID = 'websitebench';
const REVIEWED_COHORT = 'websitebench-70-20261017';

const paperHarness =
  'Harbor 0.25.0; Claude Code 2.1.268 (7 models); Codex CLI v0.160.0–v0.162.1 (GPT-6.1 Sol)';
const claudeHarness = 'Harbor 0.25.0 / Claude Code 2.1.268';
const codexHarness = 'Harbor 0.25.0 / Codex CLI v0.160.0–v0.162.1';

function paperResults(paper: string): Map<string, string[]> {
  const settings = surgeText(
    /<figure id="A4\.T10"[^>]*>([\s\S]*?)<\/figure>/u.exec(paper)?.[1] ?? '',
  );
  if (
    !settings.includes(paperHarness) ||
    !settings.includes('reasoning effort/budget max') ||
    !surgeText(paper).includes(
      'one trial per model and website under a 16-hour generation limit',
    )
  )
    throw new Error('WebsiteBench paper run configuration changed');

  const table =
    /<figure id="S5\.T2"[^>]*>([\s\S]*?)<\/figure>/u.exec(paper)?.[1] ?? '';
  const rows = new Map<string, string[]>();
  for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gu)) {
    const cells = [...row!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gu)].map(
      ([, cell]) => surgeText(cell!),
    );
    if (cells.length !== 8 || !/^\d+\.\d$/u.test(cells[1]!)) continue;
    const name = slugify(cells[0]!);
    if (rows.has(name))
      throw new Error(`Duplicate WebsiteBench paper result ${cells[0]}`);
    rows.set(name, cells);
  }
  return rows;
}

function leaderboardRows(html: string, visualRowCount: number) {
  const payload =
    /<script\b[^>]*\bid="leaderboard-data"[^>]*>([\s\S]*?)<\/script>/u.exec(
      html,
    )?.[1] ?? '';
  const board = asRecord(JSON.parse(payload || 'null'));
  if (
    board?.schema_version !== 3 ||
    board.cohort_id !== REVIEWED_COHORT ||
    board.total_tasks !== 70 ||
    board.resources !== 'Cost, tokens and turns are per-task means.' ||
    !Array.isArray(board.models)
  )
    throw new Error(
      'WebsiteBench leaderboard schema or reviewed cohort changed',
    );

  const table =
    /<tbody\b[^>]*\bid="board-body"[^>]*>([\s\S]*?)<\/tbody>/u.exec(
      html,
    )?.[1] ?? '';
  const visible = new Map<string, string>();
  for (const [, id, row] of table.matchAll(
    /<tr\b[^>]*\bdata-model="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/gu,
  )) {
    if (visible.has(id!))
      throw new Error(`Duplicate WebsiteBench rendered row ${id}`);
    visible.set(id!, row!);
  }
  if (
    !Number.isInteger(visualRowCount) ||
    visualRowCount < 1 ||
    board.models.length !== visualRowCount ||
    visible.size !== visualRowCount
  )
    throw new Error('WebsiteBench embedded and rendered row count mismatch');

  return { embedded: board.models as unknown[], visible };
}

const rounded = (value: number) => value.toFixed(1);

export function materializeWebsiteBench(
  html: string,
  paper: string,
  context: {
    pageEvidenceId: string;
    paperEvidenceId: string;
    observedAt: string;
    visualRowCount: number;
    models: readonly ScaleCatalogModel[];
  },
) {
  const { embedded, visible } = leaderboardRows(html, context.visualRowCount);
  const paperRows = paperResults(paper);
  if (paperRows.size !== visible.size)
    throw new Error('WebsiteBench paper and rendered row count mismatch');

  const aliases = scaleCatalogAliases(context.models);
  const usedPaperModels = new Set<string>();
  const overrides: string[] = [];
  const entries = embedded.map((entry, index) => {
    const row = asRecord(entry);
    if (
      !row ||
      typeof row.id !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(row.id) ||
      typeof row.name !== 'string' ||
      !row.name.trim() ||
      typeof row.source_id !== 'string' ||
      !row.source_id.trim() ||
      typeof row.overall !== 'number' ||
      !Number.isFinite(row.overall) ||
      row.overall < 0 ||
      row.overall > 100 ||
      typeof row.cost !== 'number' ||
      !Number.isFinite(row.cost) ||
      row.cost < 0
    )
      throw new Error(`Invalid WebsiteBench embedded row ${index + 1}`);

    const rendered = visible.get(row.id) ?? '';
    const visibleName = surgeText(
      /<span class="m-name">([\s\S]*?)<\/span>/u.exec(rendered)?.[1] ?? '',
    );
    const visibleOverall = surgeText(
      /<td\b[^>]*\bdata-col="overall"[^>]*>([\s\S]*?)<\/td>/u.exec(
        rendered,
      )?.[1] ?? '',
    );
    const visibleCost = surgeText(
      /<td\b[^>]*\bdata-col="cost"[^>]*>([\s\S]*?)<\/td>/u.exec(
        rendered,
      )?.[1] ?? '',
    ).replace(/,/gu, '');
    if (
      visibleName !== row.name ||
      visibleOverall !== rounded(row.overall) ||
      visibleCost !== `$${rounded(row.cost)}`
    )
      throw new Error(`WebsiteBench rendered values disagree for ${row.name}`);
    visible.delete(row.id);

    // The paper hyphenates some website labels. Compare complete names after
    // punctuation normalization and use only exact catalog aliases for identity.
    const paperName = [slugify(row.name), slugify(row.source_id)].find((name) =>
      paperRows.has(name),
    );
    const paperCells = paperName && paperRows.get(paperName);
    if (
      !paperName ||
      !paperCells ||
      usedPaperModels.has(paperName) ||
      paperCells[1] !== rounded(row.overall) ||
      paperCells[5]!.replace(/,/gu, '') !== `$${rounded(row.cost)}`
    )
      throw new Error(`WebsiteBench Table 2 disagrees for ${row.name}`);
    usedPaperModels.add(paperName);

    const counts = asRecord(asRecord(row.score_counts)?.overall);
    const passed = counts?.passed;
    const total = counts?.total;
    if (
      typeof passed !== 'number' ||
      typeof total !== 'number' ||
      !Number.isSafeInteger(passed) ||
      !Number.isSafeInteger(total) ||
      total <= 0 ||
      passed < 0 ||
      passed > total
    )
      throw new Error(`Invalid WebsiteBench Overall counts for ${row.name}`);
    const archivedRate = (100 * passed) / total;
    const hasPaperOverride = row.overall_source === 'WebsiteBench, Table 2';
    if (
      hasPaperOverride
        ? typeof row.archived_overall !== 'number' ||
          Math.abs(row.archived_overall - archivedRate) > 1e-9
        : row.overall_source !== undefined ||
          row.archived_overall !== undefined ||
          Math.abs(row.overall - archivedRate) > 1e-9
    )
      throw new Error(
        `WebsiteBench Overall aggregation disagrees for ${row.name}`,
      );
    if (hasPaperOverride)
      overrides.push(
        `${row.name} ${row.overall}% (archived ${archivedRate.toFixed(4)}%)`,
      );

    const nameAlias = aliases.get(row.name);
    const sourceAlias = aliases.get(row.source_id);
    if (nameAlias && sourceAlias && nameAlias !== sourceAlias)
      throw new Error(
        `Conflicting WebsiteBench catalog aliases for ${row.name}`,
      );
    const canonicalModelId = nameAlias ?? sourceAlias ?? null;
    const model = {
      rawName: row.name,
      canonicalModelId,
      profileId: canonicalModelId ? `${canonicalModelId}-max` : null,
    };
    const profile = {
      ...UNKNOWN_PROFILE,
      effort: 'max',
      harness: paperName === 'gpt-6-1-sol' ? codexHarness : claudeHarness,
      attempts: 1,
    };
    const pageField = (field: string) => ({
      evidenceId: context.pageEvidenceId,
      method: 'EMBEDDED_JSON' as const,
      locator: `#leaderboard-data models[${index}].${field}`,
    });
    const paperField = (locator: string) => ({
      evidenceId: context.paperEvidenceId,
      method: 'DOM' as const,
      locator,
    });
    const settings = {
      'model.rawName': pageField('name'),
      'profile.effort': paperField('Table 10 (#A4.T10), Reasoning row'),
      'profile.harness': paperField('Table 10 (#A4.T10), Agent row'),
      'profile.attempts': paperField(
        'Section 4.1 (#S4.SS1.SSS0.Px2), Budgets and execution',
      ),
    };
    const common = {
      sourceId: SOURCE_ID,
      benchmarkId: SOURCE_ID,
      benchmarkVersion: null,
      model,
      profile,
      inclusion: 'INCLUDED',
      exclusionReason: null,
      sourceUrl: WEBSITEBENCH_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: null,
      evidenceIds: [context.pageEvidenceId, context.paperEvidenceId],
    };
    const candidate = CandidateResultSchema.parse({
      ...common,
      schemaVersion: 'candidate-result-v1',
      id: `${SOURCE_ID}:${SOURCE_ID}:${row.id}`,
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'overall-test-pass-rate',
        name: 'WebsiteBench Overall hidden-test pass rate',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: row.overall,
      normalizedScore: row.overall,
      acquisitionStatus: 'FULL',
      provenance: {
        rawScore: pageField('overall'),
        ...settings,
        ...(hasPaperOverride
          ? {
              overallSource: paperField(
                `Table 2 (#S5.T2), ${row.name} Overall`,
              ),
            }
          : {}),
      },
    });
    const cost = CostRecordSchema.parse({
      ...common,
      schemaVersion: 'cost-record-v1',
      id: `${SOURCE_ID}:mean-task-cost:${row.id}`,
      costType: 'AGENT_TASK',
      metricId: 'mean-task-cost-usd',
      metricName: 'WebsiteBench mean cost per task',
      unit: 'USD_PER_TASK',
      cost: row.cost,
      inputPerMillionTokens: null,
      outputPerMillionTokens: null,
      assumptionId: null,
      provenance: { cost: pageField('cost'), ...settings },
    });
    return { candidate, cost };
  });
  const candidates = entries.map(({ candidate }) => candidate);
  const costs = entries.map(({ cost }) => cost);
  const unresolved = candidates
    .filter(({ model }) => model.canonicalModelId === null)
    .map(({ model }) => model.rawName);
  return {
    candidates: candidates.sort((a, b) => a.id.localeCompare(b.id)),
    costs: costs.sort((a, b) => a.id.localeCompare(b.id)),
    validationReport: [
      '# WebsiteBench acquisition validation',
      '',
      `- Source <${WEBSITEBENCH_PAGE_URL}#results> and <${WEBSITEBENCH_PAPER_URL}>.`,
      `- Observed ${context.observedAt}.`,
      `- Evidence page \`${context.pageEvidenceId}\` and paper \`${context.paperEvidenceId}\`.`,
      `- Browser, embedded leaderboard and paper Table 2 each show ${context.visualRowCount} rows. Every displayed Overall score and mean task cost agrees to one decimal place.`,
      `- Unresolved model identities (${unresolved.length}) ${unresolved.join(', ') || 'none'}.`,
      `- Publisher's Table 2 Overall override ${overrides.join(', ') || 'none'}.`,
      '- Overall pools hidden tests across eligible site trials on the 70-site corpus of 46,916 declared tests. Infrastructure-invalidated trials are omitted from both numerator and denominator.',
      '- Scores use the official embedded Overall field at published precision. Request, Browser and System remain in the evidence.',
      '- Table 10 gives max effort and the agent harnesses. Section 4.1 gives one trial per model and site with a 16-hour generation limit.',
      '- Cost records use the organizer’s USD mean per task across trials with available usage records.',
      '',
    ].join('\n'),
  };
}
