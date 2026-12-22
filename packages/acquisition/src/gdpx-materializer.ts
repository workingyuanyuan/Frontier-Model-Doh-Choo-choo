import {
  CandidateResultSchema,
  CostRecordSchema,
  type CandidateResult,
  type CostRecord,
} from '@llm-bench/benchmark-data';
import {
  AcquisitionBudget,
  AcquisitionLimitError,
  mapAcquisitionItems,
} from './acquisition-policy.js';
import {
  asRecord,
  normalizeSourceEffort,
  resolveCatalogModel,
} from './materializer-utils.js';
import { publicHttpsUrl } from './safe-network.js';

export const GDPX_PAGE_URL = 'https://gdpx.semianalysis.com/';
export const GDPX_SOURCE_ID = 'semianalysis-gdpx';
const BENCHMARK_ID = 'gdpx';
/** Version reviewed at adoption (2026-12-22); a new one needs a review. */
const REVIEWED_VERSION = '1.0';
/** Occurs only in the chunk that embeds the results file. */
const DATA_FEATURE = '"partnerId":';

/**
 * Domain of each task partner, reviewed 2026-12-22. The headline score weights
 * domains equally, and partners equally within a domain.
 */
const PARTNER_DOMAINS: Readonly<Record<string, string>> = {
  aria: 'chip-design',
  arcverex: 'chip-design',
  ergodex: 'chip-design',
  arithmetic: 'cybersecurity',
  latchbio: 'biology',
  'living-context': 'finance',
  chakra: 'legal',
  'third-moment': 'quant-trading',
  extrapolate: 'rsi',
  'beautiful-machines': 'hardware-design',
  valenceforge: 'materials-science',
  emulated: 'materials-science',
  fleet: 'alignment',
  datacurve: 'software-engineering',
};
const DOMAIN_COUNT = new Set(Object.values(PARTNER_DOMAINS)).size;
const PARTNER_COUNT = Object.keys(PARTNER_DOMAINS).length;

/**
 * GDPx writes `Highest` for the top setting of a model whose setting has some
 * other name. It names no tier, so the effort stays unlabelled.
 */
const TIERLESS_REASONING = new Set(['highest']);

const mean = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0) / values.length;

const isPercent = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 100;

/** Visible text of the page, one entry per text node. */
function textTokens(html: string): string[] {
  return html
    .replace(/<(script|style)\b[^>]*>.*?<\/\1>/gsu, '')
    .replace(/<!--.*?-->/gsu, '')
    .split(/<[^>]+>/u)
    .map((token) =>
      token
        .replace(/&#x27;|&#39;/gu, "'")
        .replace(/&amp;/gu, '&')
        .replace(/\s+/gu, ' ')
        .trim(),
    )
    .filter(Boolean);
}

/** The one page chunk that embeds the results, found by content. */
export async function findGdpxDataChunk(
  html: string,
  loadChunk: (url: string) => Promise<string>,
  budget = new AcquisitionBudget(),
): Promise<{ url: string; text: string }> {
  const urls = [
    ...new Set(
      [...html.matchAll(/<script\b[^>]*\ssrc="(\/_next\/static\/[^"]+)"/gu)]
        .map((match) => new URL(match[1]!, GDPX_PAGE_URL))
        .filter((url) => url.pathname.endsWith('.js'))
        .map((url) => url.href),
    ),
  ];
  urls.forEach((url) => publicHttpsUrl(url));
  const loaded = await mapAcquisitionItems(urls, budget, async (url) => {
    try {
      return { url, text: await loadChunk(url) };
    } catch (error) {
      if (error instanceof AcquisitionLimitError) throw error;
      return null;
    }
  });
  const matches = loaded.filter(
    (entry): entry is { url: string; text: string } =>
      entry !== null && entry.text.includes(DATA_FEATURE),
  );
  if (matches.length !== 1)
    throw new Error(
      `Expected one GDPx data chunk, found ${matches.length} in ${urls.length} chunks`,
    );
  return matches[0]!;
}

/** Decode the `JSON.parse('…')` results literal without evaluating source. */
export function parseGdpxData(chunk: string): Record<string, unknown> {
  const literals = [
    ...chunk.matchAll(/JSON\.parse\('((?:[^'\\]|\\.)*)'\)/gsu),
  ].filter((match) => match[1]!.includes(DATA_FEATURE));
  if (literals.length !== 1)
    throw new Error(
      `Expected one GDPx results literal, found ${literals.length}`,
    );
  // Single-quoted JavaScript escapes only the quote and the backslash here.
  const data = asRecord(
    JSON.parse(literals[0]![1]!.replace(/\\(['\\])/gu, '$1')),
  );
  if (!data) throw new Error('GDPx results are not an object');
  return data;
}

interface GdpxModel {
  id: string;
  name: string;
  harness: string;
  reasoning: string;
  index: number;
}

export function materializeGdpx(
  html: string,
  chunk: string,
  context: {
    pageEvidenceId: string;
    chunkEvidenceId: string;
    observedAt: string;
    /** `Models N of M` on the rendered leaderboard: M. */
    visualModelCount: number;
  },
): {
  candidates: CandidateResult[];
  costs: CostRecord[];
  specialists: string[];
  renderedRows: number;
  version: string;
  validationReport: string;
} {
  if (
    !Number.isInteger(context.visualModelCount) ||
    context.visualModelCount <= 0
  )
    throw new Error('A verified positive visual model count is required');

  const tokens = textTokens(html);
  const versions = new Set(
    tokens.filter((token) => /^v\d+(?:\.\d+)+$/u.test(token)),
  );
  if (versions.size !== 1 || !versions.has(`v${REVIEWED_VERSION}`))
    throw new Error(
      `GDPx version changed (${[...versions].join(', ') || 'missing'}); review before materializing`,
    );
  const text = tokens.join(' ');
  for (const marker of [
    `averages each model across all ${DOMAIN_COUNT} domains, each weighted equally, as is each partner within a domain`,
    'takes the average across 3 attempts',
  ])
    if (!text.includes(marker))
      throw new Error(`GDPx methodology text changed: ${marker}`);

  const data = parseGdpxData(chunk);
  if (data.source !== 'final')
    throw new Error(`GDPx results are not final: ${String(data.source)}`);
  const updatedAt = data.updatedAt;
  if (typeof updatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(updatedAt))
    throw new Error('GDPx results have no update date');
  const overall = asRecord(data.overall);
  if (!Array.isArray(data.models) || !Array.isArray(data.results) || !overall)
    throw new Error('GDPx results shape changed');

  const models: GdpxModel[] = [];
  const specialists: string[] = [];
  const ids = new Set<string>();
  data.models.forEach((value, index) => {
    const model = asRecord(value);
    if (
      !model ||
      typeof model.id !== 'string' ||
      typeof model.name !== 'string' ||
      typeof model.harness !== 'string' ||
      typeof model.reasoning !== 'string' ||
      !model.id ||
      !model.name ||
      ids.has(model.id)
    )
      throw new Error(`Invalid GDPx model ${index}`);
    ids.add(model.id);
    // Scored on one domain only, so they have no GDPx score.
    if (model.specialist !== undefined) {
      specialists.push(model.name);
      return;
    }
    models.push({
      id: model.id,
      name: model.name,
      harness: model.harness,
      reasoning: model.reasoning,
      index,
    });
  });
  if (models.length !== context.visualModelCount)
    throw new Error(
      `GDPx rendered (${context.visualModelCount}) and embedded (${models.length}) model counts differ`,
    );

  const partnerScores = new Map<string, Map<string, number>>();
  const incomplete = new Map<string, string[]>();
  data.results.forEach((value, index) => {
    const row = asRecord(value);
    if (
      !row ||
      typeof row.modelId !== 'string' ||
      typeof row.partnerId !== 'string' ||
      !ids.has(row.modelId) ||
      !isPercent(row.score) ||
      typeof row.tasks !== 'number' ||
      typeof row.tasksScored !== 'number' ||
      row.tasksScored <= 0 ||
      row.tasksScored > row.tasks
    )
      throw new Error(`Invalid GDPx result ${index}`);
    if (!Object.hasOwn(PARTNER_DOMAINS, row.partnerId))
      throw new Error(`Unreviewed GDPx partner ${row.partnerId}`);
    const scores = partnerScores.get(row.modelId) ?? new Map<string, number>();
    if (scores.has(row.partnerId))
      throw new Error(`Duplicate GDPx result ${row.modelId}/${row.partnerId}`);
    scores.set(row.partnerId, row.score);
    partnerScores.set(row.modelId, scores);
    if (row.tasksScored < row.tasks)
      incomplete.set(row.modelId, [
        ...(incomplete.get(row.modelId) ?? []),
        `${row.partnerId} ${row.tasksScored}/${row.tasks}`,
      ]);
  });

  const gdpxScore = (model: GdpxModel): number => {
    const scores = partnerScores.get(model.id);
    if (scores?.size !== PARTNER_COUNT)
      throw new Error(
        `GDPx ${model.name} has ${scores?.size ?? 0} of ${PARTNER_COUNT} partners`,
      );
    const domains = new Map<string, number[]>();
    for (const [partner, score] of scores) {
      const domain = PARTNER_DOMAINS[partner]!;
      domains.set(domain, [...(domains.get(domain) ?? []), score]);
    }
    return mean([...domains.values()].map(mean));
  };

  // The leaderboard is server-rendered for the default selection. Every row it
  // shows must equal the recomputed score to the displayed decimal.
  const board = tokens.slice(tokens.lastIndexOf('GDPx Leaderboard') + 1);
  const byName = new Map(models.map((model) => [model.name, model]));
  const rendered = new Set<string>();
  board.forEach((token, index) => {
    const model = byName.get(token);
    if (!model || !/^\d+$/u.test(board[index - 1] ?? '')) return;
    const shown = board
      .slice(index + 1, index + 8)
      .find((next) => /^\d+\.\d%$/u.test(next))
      ?.slice(0, -1);
    if (
      shown === undefined ||
      Math.abs(gdpxScore(model) - Number(shown)) > 0.05 + 1e-9
    )
      throw new Error(
        `GDPx ${model.name} renders ${shown ?? 'no score'}, recomputed ${gdpxScore(model)}`,
      );
    rendered.add(model.id);
  });
  if (!rendered.size)
    throw new Error('GDPx leaderboard rows were not rendered');

  const candidates: CandidateResult[] = [];
  const costs: CostRecord[] = [];
  for (const model of models) {
    const score = gdpxScore(model);
    const { canonicalModelId } = resolveCatalogModel(model.name);
    const effort = normalizeSourceEffort(model.reasoning);
    if (
      effort === null &&
      !TIERLESS_REASONING.has(model.reasoning.toLowerCase())
    )
      throw new Error(
        `Unreviewed GDPx reasoning label ${model.reasoning} (${model.name})`,
      );
    const locator = `$.models[${model.index}]`;
    const field = (path: string) => ({
      evidenceId: context.chunkEvidenceId,
      method: 'EMBEDDED_JSON' as const,
      locator: path,
    });
    const common = {
      sourceId: GDPX_SOURCE_ID,
      model: {
        rawName: model.name,
        canonicalModelId,
        profileId: canonicalModelId
          ? `${canonicalModelId}-${effort ?? 'default'}`
          : null,
      },
      profile: {
        effort,
        thinking: null,
        tools: null,
        harness: model.harness,
        contextWindowTokens: null,
        quantization: null,
        attempts: 3,
      },
      benchmarkId: BENCHMARK_ID,
      benchmarkVersion: REVIEWED_VERSION,
      inclusion: 'INCLUDED' as const,
      exclusionReason: null,
      sourceUrl: GDPX_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: `${updatedAt}T00:00:00.000Z`,
      evidenceIds: [context.chunkEvidenceId, context.pageEvidenceId],
    };
    const settings = {
      'model.rawName': field(`${locator}.name`),
      'profile.effort': field(
        `${locator}.reasoning = ${JSON.stringify(model.reasoning)}`,
      ),
      'profile.harness': field(`${locator}.harness`),
    };
    candidates.push(
      CandidateResultSchema.parse({
        ...common,
        schemaVersion: 'candidate-result-v1',
        id: `${GDPX_SOURCE_ID}:${BENCHMARK_ID}:${model.id}`,
        sourceRole: 'ORGANIZER',
        metric: {
          id: 'gdpx-score',
          name: 'GDPx score',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: score,
        normalizedScore: score,
        acquisitionStatus: 'FULL',
        provenance: {
          rawScore: field(
            `$.results[?(@.modelId=="${model.id}")].score; mean over ${DOMAIN_COUNT} domains of the mean over each domain's partners`,
          ),
          ...settings,
        },
      }),
    );
    const cost = asRecord(overall[model.id])?.costPerTask;
    // Models without a public price publish an explicit null.
    if (cost === null) continue;
    if (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0)
      throw new Error(`Invalid GDPx cost for ${model.name}`);
    costs.push(
      CostRecordSchema.parse({
        ...common,
        schemaVersion: 'cost-record-v1',
        id: `${GDPX_SOURCE_ID}:mean-task-cost:${model.id}`,
        costType: 'AGENT_TASK',
        metricId: 'mean-task-cost-usd',
        metricName: 'Average GDPx cost per task',
        unit: 'USD_PER_TASK',
        cost,
        inputPerMillionTokens: null,
        outputPerMillionTokens: null,
        assumptionId: null,
        provenance: {
          cost: field(`$.overall["${model.id}"].costPerTask`),
          ...settings,
        },
      }),
    );
  }
  candidates.sort((a, b) => a.id.localeCompare(b.id));
  costs.sort((a, b) => a.id.localeCompare(b.id));
  return {
    candidates,
    costs,
    specialists,
    renderedRows: rendered.size,
    version: REVIEWED_VERSION,
    validationReport: [
      '# SemiAnalysis GDPx acquisition validation',
      '',
      `- Source ${GDPX_PAGE_URL}; version ${REVIEWED_VERSION}; results updated ${updatedAt}`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.chunkEvidenceId}\` (results), \`${context.pageEvidenceId}\` (page)`,
      `- Models ${models.length}; rendered model count ${context.visualModelCount}; one-domain specialist models omitted ${specialists.length} (${specialists.join(', ') || 'none'}).`,
      `- Materialized costs ${costs.length}; models without a public price ${models.length - costs.length}.`,
      `- The GDPx score is recomputed from the published partner scores with the page's stated weights (${DOMAIN_COUNT} equal domains, equal partners within a domain). It equals the displayed score on all ${rendered.size} server-rendered leaderboard rows.`,
      '- `Persistent` is the effort tier above `max` (user decision 2026-12-22).',
      '- `Highest` names no effort tier, so those rows carry no effort and use the cross-source vote. The source label stays in provenance.',
      '',
      '## Rows',
      '',
      '| Source model | Canonical identity | Harness | Source reasoning | Effort | GDPx | $ / task | Partially scored task sets |',
      '|---|---|---|---|---|---:|---:|---|',
      ...models.map((model) => {
        const row = candidates.find(
          ({ id }) => id === `${GDPX_SOURCE_ID}:${BENCHMARK_ID}:${model.id}`,
        )!;
        const cost = costs.find(
          ({ id }) => id === `${GDPX_SOURCE_ID}:mean-task-cost:${model.id}`,
        );
        return `| ${model.name} | ${row.model.canonicalModelId ?? 'null'} | ${model.harness} | ${model.reasoning} | ${row.profile.effort ?? 'null'} | ${row.normalizedScore!.toFixed(2)} | ${cost?.cost ?? '—'} | ${incomplete.get(model.id)?.join('; ') ?? '—'} |`;
      }),
      '',
    ].join('\n'),
  };
}
