import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { balancedArray } from './artificial-analysis-decision.js';
import { resolveCatalogModel } from './materializer-utils.js';

export const FRONTIERCS_PAGE_URL = 'https://frontier-cs.org/';
export const FRONTIERCS_SOURCE_ID = 'frontiercs';
export const FRONTIERCS_BENCHMARK_ID = 'frontiercs-2';
/** Task count reviewed at adoption (2026-12-23); a new one needs a review. */
const REVIEWED_TASKS = 48;

/**
 * Reasoning effort each run requested, by the site's model ID. The page does
 * not state it. Reviewed 2026-12-23 against the paper's agent settings table
 * (arXiv 2610.29932, Table 4), the run dataset's notes and the published run
 * traces; see docs/analysis/2026-12-23-frontiercs-2-efforts.json. A model
 * missing here is kept as EXCLUDED evidence until its effort is reviewed:
 * inferring it from other sources would credit the wrong profile (GPT models
 * run at `xhigh` and Gemini models at `high` here, not at their top setting).
 */
export const FRONTIERCS_EFFORTS: ReadonlyMap<string, string> = new Map([
  ['astra', 'xhigh'],
  ['astra62', 'xhigh'],
  ['astra63', 'xhigh'],
  ['carbon', 'high'],
  ['ds', 'max'],
  ['ds1017', 'max'],
  ['ds1214', 'max'],
  ['fable', 'max'],
  ['fable52', 'max'],
  ['gemini-agy', 'high'],
  ['glm', 'max'],
  ['glmf', 'max'],
  ['happy-llama', 'max'],
  ['helium-agy', 'high'],
  ['hydrogen', 'high'],
  ['inkling', 'high'],
  ['k3', 'high'],
  ['k31', 'max'],
  ['minimax', 'max'],
  ['muse', 'high'],
  ['neon-agy', 'high'],
  ['opus', 'max'],
  ['qwen', 'high'],
  ['qwen4-max', 'xhigh'],
  ['sol', 'xhigh'],
  ['sol62', 'xhigh'],
  ['sonnet55', 'max'],
  ['step', 'high'],
  ['step5', 'max'],
  ['terra', 'xhigh'],
  ['wonder', 'max'],
]);
const UNREVIEWED_EFFORT =
  'FrontierCS does not state the reasoning effort on its page; this run has not been checked against the published settings or traces yet.';

/** The results script the page loads, with its cache-busting version. */
export function frontierCsDataUrl(html: string): string {
  const sources = [
    ...html.matchAll(
      /<script\b[^>]*\ssrc="(\/assets\/js\/fcs2-data\.js(?:\?[^"]*)?)"/gu,
    ),
  ].map((match) => match[1]!);
  if (sources.length !== 1)
    throw new Error(
      `Expected one FrontierCS data script, found ${sources.length}`,
    );
  return new URL(sources[0]!, FRONTIERCS_PAGE_URL).href;
}

/** The `[…]` or `{…}` text assigned to a constant; source is never run. */
function literal(script: string, name: string, open: '[' | '{'): string {
  const starts = [
    ...script.matchAll(new RegExp(`(?<![\\w$.])${name}=\\${open}`, 'gu')),
  ];
  if (starts.length !== 1)
    throw new Error(`Expected one FrontierCS ${name}, found ${starts.length}`);
  const start = starts[0]!.index + name.length + 1;
  if (open === '[') {
    const text = balancedArray(script, start);
    if (!text) throw new Error(`FrontierCS ${name} is not closed`);
    return text;
  }
  // The flat object of number arrays read here has no nested braces.
  const end = script.indexOf('}', start);
  if (end < 0) throw new Error(`FrontierCS ${name} is not closed`);
  return script.slice(start, end + 1);
}

/** Match every entry of a literal, and refuse one that has anything else. */
function entries(text: string, pattern: RegExp, name: string) {
  const inner = text.slice(1, -1);
  const matches = [...inner.matchAll(pattern)];
  const rest = inner.replace(pattern, '').replace(/[,\s]/gu, '');
  if (!matches.length || rest)
    throw new Error(`FrontierCS ${name} shape changed: ${rest.slice(0, 80)}`);
  return matches;
}

export function materializeFrontierCs(
  html: string,
  script: string,
  context: {
    pageEvidenceId: string;
    dataEvidenceId: string;
    observedAt: string;
  },
): { candidates: CandidateResult[]; validationReport: string } {
  const text = html.replace(/\s+/gu, ' ');
  for (const marker of [
    `A benchmark of ${REVIEWED_TASKS} open-ended computer science R&amp;D tasks`,
    'An agent passes a task only if its implementation beats the original one on all metrics of our hidden workloads',
  ])
    if (!text.includes(marker))
      throw new Error(`FrontierCS methodology text changed: ${marker}`);

  const updated = /(?<![\w$.])UPDATED="([A-Z][a-z]+ \d{1,2}, \d{4})"/u.exec(
    script,
  )?.[1];
  const published = new Date(`${updated} UTC`);
  if (!updated || Number.isNaN(published.getTime()))
    throw new Error('FrontierCS results have no update date');

  const models = entries(
    literal(script, 'MODELS', '['),
    /\{id:"([^"]+)",name:"([^"]+)",short:"[^"]*",h:"([^"]+)",lab:"[^"]*"\}/gu,
    'MODELS',
  ).map((match) => ({ id: match[1]!, name: match[2]!, harness: match[3]! }));
  const passes = new Map(
    entries(
      literal(script, 'PASS', '{'),
      /(?:"([^"]+)"|([\w$]+)):\[([\d.]+),(\d+),(\d+)\]/gu,
      'PASS',
    ).map((match) => [
      match[1] ?? match[2]!,
      {
        rate: Number(match[3]),
        passed: Number(match[4]),
        total: Number(match[5]),
      },
    ]),
  );
  const runs = new Map<string, Map<string, boolean>>();
  for (const match of entries(
    literal(script, 'RUNS', '['),
    /\["([^"]+)","[^"]*","([^"]+)",-?[\d.]+,([01])\]/gu,
    'RUNS',
  )) {
    const tasks = runs.get(match[1]!) ?? new Map<string, boolean>();
    if (tasks.has(match[2]!))
      throw new Error(`Duplicate FrontierCS run ${match[1]}/${match[2]}`);
    tasks.set(match[2]!, match[3] === '1');
    runs.set(match[1]!, tasks);
  }
  const ids = new Set(models.map(({ id }) => id));
  if (
    ids.size !== models.length ||
    passes.size !== ids.size ||
    runs.size !== ids.size
  )
    throw new Error(
      `FrontierCS model counts differ: ${models.length} listed, ${passes.size} pass rates, ${runs.size} with runs`,
    );

  const candidates = models.map(({ id, name, harness }) => {
    const pass = passes.get(id);
    const tasks = runs.get(id);
    if (!pass || !tasks) throw new Error(`FrontierCS ${id} has no results`);
    const score = (100 * pass.passed) / pass.total;
    if (
      pass.total !== REVIEWED_TASKS ||
      tasks.size !== REVIEWED_TASKS ||
      [...tasks.values()].filter(Boolean).length !== pass.passed ||
      Math.abs(score - pass.rate) > 0.05 + 1e-9
    )
      throw new Error(
        `FrontierCS ${name} publishes ${pass.rate} (${pass.passed}/${pass.total}), its runs give ${[...tasks.values()].filter(Boolean).length}/${tasks.size}`,
      );
    const { canonicalModelId } = resolveCatalogModel(name);
    const effort = FRONTIERCS_EFFORTS.get(id) ?? null;
    const field = (locator: string) => ({
      evidenceId: context.dataEvidenceId,
      method: 'EMBEDDED_JSON' as const,
      locator,
    });
    return CandidateResultSchema.parse({
      schemaVersion: 'candidate-result-v1',
      id: `${FRONTIERCS_SOURCE_ID}:${FRONTIERCS_BENCHMARK_ID}:${id}`,
      sourceId: FRONTIERCS_SOURCE_ID,
      sourceRole: 'ORGANIZER',
      benchmarkId: FRONTIERCS_BENCHMARK_ID,
      benchmarkVersion: '2',
      model: {
        rawName: name,
        canonicalModelId,
        profileId:
          canonicalModelId && effort ? `${canonicalModelId}-${effort}` : null,
      },
      profile: {
        effort,
        thinking: null,
        tools: true,
        harness,
        contextWindowTokens: null,
        quantization: null,
        attempts: 1,
      },
      metric: {
        id: 'pass-rate',
        name: 'Pass rate (beat reference)',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: score,
      normalizedScore: score,
      acquisitionStatus: 'FULL',
      inclusion: effort ? 'INCLUDED' : 'EXCLUDED',
      exclusionReason: effort ? null : UNREVIEWED_EFFORT,
      sourceUrl: FRONTIERCS_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: published.toISOString(),
      evidenceIds: [context.dataEvidenceId, context.pageEvidenceId],
      provenance: {
        rawScore: field(`PASS[${JSON.stringify(id)}] = passed / total`),
        'model.rawName': field(`MODELS[id=${JSON.stringify(id)}].name`),
        'profile.harness': field(`MODELS[id=${JSON.stringify(id)}].h`),
      },
    });
  });
  candidates.sort((a, b) => a.id.localeCompare(b.id));
  const unreviewed = candidates.filter(
    ({ inclusion }) => inclusion === 'EXCLUDED',
  );
  return {
    candidates,
    validationReport: [
      '# FrontierCS 2 acquisition validation',
      '',
      `- Source ${FRONTIERCS_PAGE_URL}; results updated ${updated}`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.dataEvidenceId}\` (results), \`${context.pageEvidenceId}\` (page)`,
      `- Models ${candidates.length}. Each published pass rate equals the passes counted over its ${REVIEWED_TASKS} listed runs.`,
      `- Models kept EXCLUDED until their effort is reviewed: ${unreviewed.map(({ model }) => model.rawName).join(', ') || 'none'}.`,
      "- Only the pass rate is materialized. FCI (the site's fitted index), mean score and estimated cost stay in raw evidence.",
      '',
      '## Rows',
      '',
      '| Source model | Canonical identity | Harness | Effort | Pass rate |',
      '|---|---|---|---|---:|',
      ...candidates.map(
        ({ model, profile, rawScore }) =>
          `| ${model.rawName} | ${model.canonicalModelId ?? 'null'} | ${profile.harness} | ${profile.effort ?? 'null'} | ${rawScore.toFixed(2)} |`,
      ),
      '',
    ].join('\n'),
  };
}
