import {
  SourcesConfigSchema,
  decideProductEffort,
  type CandidateResult,
  type EffortDecision,
  type ProfilePolicy,
} from '@llm-bench/benchmark-data';

export const EFFORT_INFERENCE_START = '<!-- C6-EFFORT-INFERENCE:START -->';
export const EFFORT_INFERENCE_END = '<!-- C6-EFFORT-INFERENCE:END -->';

export interface EffortInferenceReportRow {
  model: string;
  canonicalModelId: string;
  candidateId: string;
  sourceId: string;
  rawEffort: string | null;
  effort: string;
  basis: EffortDecision['basis'];
  basisSourceId: string | null;
  basisCandidateId: string | null;
}

const rowFor = (
  candidate: CandidateResult,
  decision: EffortDecision,
): EffortInferenceReportRow | null => {
  if (candidate.model.canonicalModelId === null) return null;
  if (!['MODEL_HIGHEST', 'CROSS_SOURCE', 'DEFAULT'].includes(decision.basis))
    return null;
  return {
    model: candidate.model.rawName,
    canonicalModelId: candidate.model.canonicalModelId,
    candidateId: candidate.id,
    sourceId: candidate.sourceId,
    rawEffort: candidate.profile.effort,
    effort: decision.effort,
    basis: decision.basis,
    basisSourceId: decision.basisSourceId,
    basisCandidateId: decision.basisCandidateId,
  };
};

const sortRows = (
  rows: EffortInferenceReportRow[],
): EffortInferenceReportRow[] =>
  rows.toSorted(
    (left, right) =>
      left.model.localeCompare(right.model) ||
      left.candidateId.localeCompare(right.candidateId),
  );

const cell = (value: string | null): string =>
  value === null ? '—' : value.replaceAll('|', '\\|');

const renderTable = (rows: readonly EffortInferenceReportRow[]): string[] => {
  if (rows.length === 0) return ['- None.'];
  return [
    '| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |',
    '|---|---|---|---|---|---|',
    ...rows.map(
      (row) =>
        `| ${cell(row.model)} | \`${cell(row.candidateId)}\` | ${cell(row.rawEffort)} | \`${row.effort}\` | ${cell(row.basisSourceId)} | ${cell(row.basisCandidateId)} |`,
    ),
  ];
};

/**
 * Render the deterministic, tagged C6 section for one source report.
 *
 * Only inference/default rows are listed. Direct source/name-derived rows are
 * already represented by the materializer's normal validation report and do
 * not need a second, duplicative table.
 */
export const renderEffortInferenceSection = (
  sourceId: string,
  sourceCandidates: readonly CandidateResult[],
  allCandidates: readonly CandidateResult[],
  policy: ProfilePolicy,
): string => {
  const rows = sortRows(
    sourceCandidates.flatMap((candidate) => {
      const decision = decideProductEffort(
        candidate,
        allCandidates,
        policy.modelHighestTierLabels,
      );
      const row = rowFor(candidate, decision);
      return row === null ? [] : [row];
    }),
  );
  const highestRows = rows.filter(({ basis }) => basis === 'MODEL_HIGHEST');
  const crossSourceRows = rows.filter(({ basis }) => basis === 'CROSS_SOURCE');
  const defaultRows = rows.filter(({ basis }) => basis === 'DEFAULT');

  return [
    EFFORT_INFERENCE_START,
    '## C6 effort inference — PENDING USER REVIEW',
    '',
    `This tagged section is generated deterministically for \`${sourceId}\`. Raw \`profile.effort\` remains unchanged; \`productProfile.effort\` is the transient product decision. Policy default: \`${policy.defaultEffort}\`.`,
    '',
    ...(highestRows.length === 0
      ? []
      : [
          "### Source labels mapped to each model's highest tier (user decision)",
          '',
          ...renderTable(highestRows),
          '',
        ]),
    '### Cross-source inferences — PENDING USER REVIEW',
    '',
    ...renderTable(crossSourceRows),
    '',
    '### Unlabelled rows assigned the outside-the-ladder default',
    '',
    ...renderTable(defaultRows),
    '',
    EFFORT_INFERENCE_END,
  ].join('\n');
};

/** Replace an existing generated section, or append it exactly once. */
export const upsertEffortInferenceSection = (
  report: string,
  section: string,
): string => {
  const start = report.indexOf(EFFORT_INFERENCE_START);
  const endMarkerIndex = report.indexOf(EFFORT_INFERENCE_END);
  if (start >= 0 && endMarkerIndex >= start) {
    const end = endMarkerIndex + EFFORT_INFERENCE_END.length;
    return `${report.slice(0, start).replace(/\s*$/u, '')}\n\n${section}\n${report.slice(end).replace(/^\s*/u, '')}`;
  }
  return `${report.replace(/\s*$/u, '')}\n\n${section}\n`;
};

/**
 * The section for every source on the whitelist, keyed in whitelist order.
 *
 * The source list is read from the whitelist rather than hardcoded. Section 4.5
 * inference is cross-source by definition, so a report computed from a subset of
 * the sources the pipeline actually reads would disagree with the product data
 * while every test stayed green -- which is exactly what happened when
 * `epoch-ai` joined the whitelist and this list still named four sources.
 */
export const renderWhitelistEffortInferenceSections = async (
  sourcesConfig: unknown,
  readCandidates: (sourceId: string) => Promise<readonly CandidateResult[]>,
  comparisonOnlyIds: ReadonlySet<string>,
  policy: ProfilePolicy,
): Promise<Map<string, string>> => {
  const sourceIds = SourcesConfigSchema.parse(sourcesConfig).whitelist;
  const candidatesBySource = new Map(
    await Promise.all(
      sourceIds.map(
        async (sourceId) => [sourceId, await readCandidates(sourceId)] as const,
      ),
    ),
  );
  const inferenceCandidates = sourceIds
    .flatMap((sourceId) => candidatesBySource.get(sourceId) ?? [])
    .filter(({ benchmarkId }) => !comparisonOnlyIds.has(benchmarkId));
  return new Map(
    sourceIds.map((sourceId) => [
      sourceId,
      renderEffortInferenceSection(
        sourceId,
        candidatesBySource.get(sourceId) ?? [],
        inferenceCandidates,
        policy,
      ),
    ]),
  );
};
