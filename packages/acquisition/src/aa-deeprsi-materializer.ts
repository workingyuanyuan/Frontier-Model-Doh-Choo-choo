import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { balancedArray, flightText } from './artificial-analysis-decision.js';
import {
  asRecord,
  normalizeSourceEffort,
  parseEffort,
  resolveCatalogModel,
  slugify,
} from './materializer-utils.js';

export const AA_DEEPRSI_SOURCE_ID = 'aa-deeprsi';
export const AA_DEEPRSI_BENCHMARK_ID = 'deeprsi-v1-1';
export const AA_DEEPRSI_PAGE_URL =
  'https://artificialanalysis.ai/evaluations/deeprsi';
export const AA_DEEPRSI_CHART_URL = `${AA_DEEPRSI_PAGE_URL}#deeprsi-leaderboard`;
export const AA_DEEPRSI_SCORE_NOTE =
  'DeepRSI v1.1 · 本站估算對起始程式碼（Elo 1000）的預期勝率，100 / (1 + 10 ** ((1000 - Elo) / 400))。400 為本站假設，非 Artificial Analysis 公布的尺度。';

const CHART_TITLE = 'DeepRSI v1.1: Elo';
const CHART_SUBTITLE =
  'Independently benchmarked by Artificial Analysis · Starter code fixed at Elo 1000 · Higher is better';

export const AA_DEEPRSI_METHODOLOGY =
  'Artificial Analysis runs each model once on each of 13 Hillclimb tasks in Stirrup, for up to 48 hours or 3,500 turns per task. The benchmark fits Elo from head-to-head comparisons of improvements over the starter code on private tests and credits zero improvement for reward hacking.';

interface DeepRsiContext {
  pageEvidenceId: string;
  chartEvidenceId: string;
  observedAt: string;
}

export function materializeAADeepRsi(
  html: string,
  chartJson: string,
  context: DeepRsiContext,
): { candidates: CandidateResult[]; validationReport: string } {
  const chart = asRecord(JSON.parse(chartJson));
  const text = flightText(html);
  if (
    chart?.title !== CHART_TITLE ||
    chart.subtitle !== CHART_SUBTITLE ||
    !text.includes(JSON.stringify(CHART_TITLE)) ||
    !text.includes(JSON.stringify(CHART_SUBTITLE)) ||
    !text.includes(
      'DeepRSI v1.1 has 13 tasks. We run each task once per model using ',
    ) ||
    !text.includes(
      ' as the agent harness, with a limit of 48 hours or 3,500 turns',
    ) ||
    !text.includes('https://github.com/ArtificialAnalysis/Stirrup')
  )
    throw new Error(
      'DeepRSI leaderboard version, baseline, or methodology changed',
    );

  const marker = '"initialModels":[';
  const start = text.indexOf(marker);
  const slice =
    start < 0 || text.indexOf(marker, start + marker.length) >= 0
      ? null
      : balancedArray(text, start + marker.length - 1);
  if (!slice) throw new Error('Expected one DeepRSI initialModels array');
  const rows: unknown[] = JSON.parse(slice);
  if (
    !rows.length ||
    !Array.isArray(chart.rows) ||
    chart.rows.length !== rows.length ||
    chart.selection !== `${rows.length} of ${rows.length} models`
  )
    throw new Error('DeepRSI chart and embedded model count mismatch');

  const profiles = new Set<string>();
  const candidates = rows.map((value, index) => {
    const row = asRecord(value);
    const release = asRecord(row?.release);
    const visible = asRecord((chart.rows as unknown[])[index]);
    if (
      !row ||
      typeof row.slug !== 'string' ||
      !slugify(row.slug) ||
      typeof row.name !== 'string' ||
      !row.name.trim() ||
      typeof release?.name !== 'string' ||
      !release.name.trim() ||
      (row.name !== release.name &&
        !row.name.startsWith(`${release.name} (`)) ||
      typeof row.shortName !== 'string' ||
      row.shortName !== visible?.name ||
      typeof row.score !== 'number' ||
      !Number.isFinite(row.score) ||
      Math.round(row.score) !== visible.elo ||
      typeof row.isReasoning !== 'boolean'
    )
      throw new Error(
        `DeepRSI model or Elo mismatch at chart row ${index + 1}`,
      );
    const effortSlug = asRecord(row.effort)?.slug;
    const effort = normalizeSourceEffort(
      typeof effortSlug === 'string' ? effortSlug : null,
    );
    if (!effort || effort !== parseEffort(row.name))
      throw new Error(`DeepRSI effort mismatch for ${row.name}`);

    // The release name distinguishes specific builds that share an AA slug,
    // such as DeepSeek V4.1 Flash 1017 and 1214.
    const { canonicalModelId } = resolveCatalogModel(
      release.name,
      'artificial-analysis',
    );
    const profileId = canonicalModelId
      ? `${canonicalModelId}-${effort}-aa-deeprsi`
      : null;
    if (profileId) {
      if (profiles.has(profileId))
        throw new Error(`Duplicate DeepRSI profile ${profileId}`);
      profiles.add(profileId);
    }

    const field = (name: string) => ({
      evidenceId: context.pageEvidenceId,
      method: 'NEXT_RSC' as const,
      locator: `initialModels[${index}].${name}`,
    });
    return CandidateResultSchema.parse({
      schemaVersion: 'candidate-result-v1',
      id: `${AA_DEEPRSI_SOURCE_ID}:${AA_DEEPRSI_BENCHMARK_ID}:${slugify(row.name)}`,
      sourceId: AA_DEEPRSI_SOURCE_ID,
      sourceRole: 'INDEPENDENT',
      benchmarkId: AA_DEEPRSI_BENCHMARK_ID,
      benchmarkVersion: 'v1.1',
      model: { rawName: row.name, canonicalModelId, profileId },
      profile: {
        effort,
        thinking: row.isReasoning ? 'reasoning' : null,
        tools: null,
        harness: 'Stirrup',
        contextWindowTokens: null,
        quantization: null,
        attempts: 1,
      },
      metric: {
        id: 'elo-win-probability',
        name: 'Elo（本站估算對起始程式碼的預期勝率）',
        unit: 'Elo',
        higherIsBetter: true,
      },
      rawScore: row.score,
      normalizedScore: 100 / (1 + 10 ** ((1000 - row.score) / 400)),
      acquisitionStatus: 'PARTIAL_SOURCE',
      inclusion: 'INCLUDED',
      exclusionReason: null,
      sourceUrl: AA_DEEPRSI_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: null,
      evidenceIds: [context.pageEvidenceId, context.chartEvidenceId],
      provenance: {
        'model.rawName': field('name'),
        'model.canonicalModelId': field('release.name'),
        'profile.effort': field('effort.slug'),
        'profile.thinking': field('isReasoning'),
        rawScore: field('score'),
        visibleElo: {
          evidenceId: context.chartEvidenceId,
          method: 'DOM',
          locator: `#deeprsi-leaderboard headline bar chart rows[${index}].elo (rounded)`,
        },
      },
    });
  });
  if (new Set(candidates.map(({ id }) => id)).size !== rows.length)
    throw new Error('Duplicate DeepRSI candidate ID');

  const unresolved = candidates
    .filter(({ model }) => model.canonicalModelId === null)
    .map(({ model }) => model.rawName);
  return {
    candidates,
    validationReport: [
      '# DeepRSI v1.1 acquisition validation',
      '',
      `- [Artificial Analysis evaluation](${AA_DEEPRSI_PAGE_URL})`,
      `- Observed ${context.observedAt}.`,
      `- Original response evidence \`${context.pageEvidenceId}\`.`,
      `- Rendered headline chart evidence \`${context.chartEvidenceId}\`.`,
      `- All ${rows.length} embedded model labels and rounded ratings match the rendered chart.`,
      `- Unresolved catalog identities (${unresolved.length}) ${unresolved.join(', ') || 'none'}.`,
      `- ${AA_DEEPRSI_METHODOLOGY}`,
      '- The exact Elo is kept as the raw rating. The site estimates expected win probability against the starter code as 100 / (1 + 10 ** ((1000 - Elo) / 400)), using a 400-point scale assumption. The starter code is the fixed reference and has no model row.',
      '- Cost, task category, intermediate progress, compute use, token usage, overfitting and reward-hacking diagnostics are outside this scored snapshot.',
      '',
      '| Published model configuration | Canonical ID | Displayed Elo |',
      '|---|---|---:|',
      ...candidates.map(
        ({ model, rawScore }) =>
          `| ${model.rawName} | ${model.canonicalModelId ?? 'unresolved'} | ${Math.round(rawScore as number)} |`,
      ),
      '',
    ].join('\n'),
  };
}
