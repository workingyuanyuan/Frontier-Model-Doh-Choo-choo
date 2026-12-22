import {
  AA_3D_URL,
  AA_3D_ID,
  AA_3D_NOTE,
  materializeAA3D,
} from './artificial-analysis-3d.js';
import { getWorkspaceRoot } from './workspace-root.js';
import {
  acquireEvidenceResponse,
  EvidencePersistenceError,
  recordCapturedEvidence,
} from './source-processing.js';
import { AcquisitionLimitError } from './acquisition-policy.js';
import { acquisitionClient } from './safe-network.js';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import {
  EvidenceRecordSchema,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

import {
  ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS,
  extractArtificialAnalysisLeaderboardRows,
  extractArtificialAnalysisIndexedReleaseSlugs,
  extractArtificialAnalysisRscRows,
  extractArtificialAnalysisVariantSlugs,
  isArtificialAnalysisActiveRow,
  materializeArtificialAnalysisSnapshot,
  capturedPageReferences,
  artificialAnalysisRetentionReport,
  previousArtificialAnalysisProfileSlugs,
  type ArtificialAnalysisApiPage,
  type ArtificialAnalysisPage,
  type ArtificialAnalysisRow,
} from './artificial-analysis-rsc.js';
import {
  ARTIFICIAL_ANALYSIS_DECISION_SLUGS,
  DECISION_INDEX_SLUG,
  decisionPageUrl,
  extractDecisionContestants,
} from './artificial-analysis-decision.js';
import { writeContentAddressedArtifact } from './index.js';
import {
  readBaselineSnapshot,
  readJson,
  prettyDeterministicJson,
  previousSnapshotValue,
  snapshotDeltaMarkdown,
  writeMetadataJson,
} from './refresh-utils.js';

const MODELS_URL = 'https://artificialanalysis.ai/models';
const API_URL = 'https://artificialanalysis.ai/api/v2/data/llms/models';
const ARTICLE_URL = 'https://artificialanalysis.ai/articles/gpt-5-6-has-landed';
const METHODOLOGY_URL =
  'https://artificialanalysis.ai/methodology/intelligence-benchmarking';
const SOURCE_ID = 'artificial-analysis';
const DETAIL_CONCURRENCY = 8;

const responseMediaType = (contentType: string | null, fallback: string) => {
  if (contentType?.includes('json')) return 'application/json';
  if (contentType?.includes('html')) return 'text/html';
  return fallback;
};

interface CaptureResult {
  record: EvidenceRecord;
  body: string;
}

const capture = async (
  root: string,
  url: string,
  retrievedAt: string,
  method: EvidenceRecord['method'],
  metadata: Record<string, unknown>,
): Promise<CaptureResult> => {
  const response = await acquireEvidenceResponse(
    { root, sourceId: SOURCE_ID, url, retrievedAt },
    {
      headers: { Accept: 'text/html,application/json;q=0.9,*/*;q=0.8' },
    },
  );
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}`);
  }
  const bytes = response.bytes;
  const mediaType = responseMediaType(
    response.headers.get('content-type'),
    url.endsWith('.json') ? 'application/json' : 'text/html',
  );
  const stored = await writeContentAddressedArtifact(
    join(root, 'artifacts', 'sha256'),
    bytes,
    mediaType,
  );
  const record = EvidenceRecordSchema.parse({
    ...stored.record,
    sourceId: SOURCE_ID,
    retrievedAt,
    requestUrl: url,
    finalUrl: response.url || url,
    artifactPath: `artifacts/sha256/${stored.record.artifactPath}`,
    method,
    metadata,
  });
  recordCapturedEvidence(root, record, {
    status: response.status,
    headers: Object.fromEntries(response.headers),
  });
  return {
    record,
    body: new TextDecoder().decode(bytes),
  };
};

const parseRows = (captureResult: CaptureResult): ArtificialAnalysisRow[] =>
  extractArtificialAnalysisRscRows(captureResult.body);

const activeDetailSlugs = (
  pageRows: readonly ArtificialAnalysisRow[],
): string[] =>
  [
    ...new Set(
      pageRows
        .filter(isArtificialAnalysisActiveRow)
        .map((row) => row.slug)
        .filter(
          (slug): slug is string => typeof slug === 'string' && slug.length > 0,
        ),
    ),
  ].toSorted();

const captureDetailPages = async (
  root: string,
  slugs: readonly string[],
  retrievedAt: string,
): Promise<{
  pages: ArtificialAnalysisPage[];
  records: EvidenceRecord[];
  warnings: string[];
  variantSlugs: string[];
  releaseSlugs: string[];
}> => {
  acquisitionClient.budget.checkItems(slugs.length);
  const pages: ArtificialAnalysisPage[] = [];
  const records: EvidenceRecord[] = [];
  const warnings: string[] = [];
  const variantSlugs = new Set<string>();
  const releaseSlugs = new Set<string>();
  for (let index = 0; index < slugs.length; index += DETAIL_CONCURRENCY) {
    const batch = slugs.slice(index, index + DETAIL_CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map(async (slug) => {
        const sourceUrl = `${MODELS_URL}/${encodeURIComponent(slug)}`;
        const result = await capture(root, sourceUrl, retrievedAt, 'NEXT_RSC', {
          captureScope: 'complete model detail response',
          kind: 'model-detail',
          slug,
        });
        return {
          record: result.record,
          rows: parseRows(result),
          variantSlugs: extractArtificialAnalysisVariantSlugs(result.body),
          releaseSlugs: extractArtificialAnalysisIndexedReleaseSlugs(
            result.body,
          ),
          sourceUrl,
          slug,
        };
      }),
    );
    for (const [offset, result] of results.entries()) {
      const slug = batch[offset]!;
      if (result.status === 'rejected') {
        if (
          result.reason instanceof AcquisitionLimitError ||
          result.reason instanceof EvidencePersistenceError
        )
          throw result.reason;
        warnings.push(`Model detail ${slug} failed: ${String(result.reason)}`);
        continue;
      }
      records.push(result.value.record);
      for (const variant of result.value.variantSlugs)
        variantSlugs.add(variant);
      for (const release of result.value.releaseSlugs)
        releaseSlugs.add(release);
      pages.push({
        kind: 'model-detail',
        slug: result.value.slug,
        sourceUrl: result.value.sourceUrl,
        evidenceId: result.value.record.id,
        retrievedAt,
        rows: result.value.rows,
      });
    }
    console.log(
      `Captured model details ${Math.min(index + DETAIL_CONCURRENCY, slugs.length)}/${slugs.length}`,
    );
  }
  return {
    pages,
    records,
    warnings,
    variantSlugs: [...variantSlugs].toSorted(),
    releaseSlugs: [...releaseSlugs].toSorted(),
  };
};

const fetchApi = async (
  root: string,
  retrievedAt: string,
): Promise<{
  page: ArtificialAnalysisApiPage | null;
  record: EvidenceRecord | null;
  warning: string | null;
}> => {
  const key = process.env.ARTIFICIAL_ANALYSIS_API_KEY;
  if (!key) {
    return {
      page: null,
      record: null,
      warning:
        'ARTIFICIAL_ANALYSIS_API_KEY is not set; API cross-validation skipped.',
    };
  }
  try {
    const response = await acquireEvidenceResponse(
      { root, sourceId: SOURCE_ID, url: API_URL, retrievedAt },
      {
        headers: { Accept: 'application/json', 'x-api-key': key },
      },
    );
    if (!response.ok) {
      return {
        page: null,
        record: null,
        warning: `API cross-validation returned HTTP ${response.status}; page pipeline continued.`,
      };
    }
    const bytes = response.bytes;
    const stored = await writeContentAddressedArtifact(
      join(root, 'artifacts', 'sha256'),
      bytes,
      'application/json',
    );
    const record = EvidenceRecordSchema.parse({
      ...stored.record,
      sourceId: SOURCE_ID,
      retrievedAt,
      requestUrl: API_URL,
      finalUrl: response.url || API_URL,
      artifactPath: `artifacts/sha256/${stored.record.artifactPath}`,
      method: 'API_RESPONSE',
      metadata: {
        captureScope: 'complete API response; request credentials excluded',
        rowCount: null,
      },
    });
    recordCapturedEvidence(root, record, {
      status: response.status,
      headers: Object.fromEntries(response.headers),
    });
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
    record.metadata.rowCount = Array.isArray(payload) ? payload.length : null;
    return {
      page: {
        sourceUrl: API_URL,
        evidenceId: record.id,
        retrievedAt,
        payload: JSON.parse(new TextDecoder().decode(bytes)) as unknown,
      },
      record,
      warning: null,
    };
  } catch (error) {
    if (
      error instanceof AcquisitionLimitError ||
      error instanceof EvidencePersistenceError
    )
      throw error;
    return {
      page: null,
      record: null,
      warning: `API cross-validation failed; page pipeline continued: ${String(error)}`,
    };
  }
};

const capture3D = async (root: string, retrievedAt: string) => {
  const { record, body } = await capture(
    root,
    AA_3D_URL,
    retrievedAt,
    'NEXT_RSC',
    {
      kind: 'evaluation',
      slug: 'aa-3d',
      captureScope: 'complete evaluation response',
    },
  );
  const candidates = materializeAA3D(body, record);
  return { record, candidates };
};

const refresh3DOnly = async (root: string) => {
  const directory = join(root, 'data', 'sources', SOURCE_ID);
  if (
    process.argv.some(
      (arg) =>
        arg === '--baseline-directory' ||
        arg.startsWith('--baseline-directory='),
    )
  )
    throw new Error(
      '--aa-3d-only requires the current snapshot and cannot use --baseline-directory',
    );
  const { previousEvidence, previousCandidates } = await readBaselineSnapshot(
    root,
    directory,
  );
  const manifestPath = join(directory, 'manifest.json');
  const manifest = await readJson<{
    targetUrls: string[];
    benchmarkIds: string[];
    notes: string[];
  }>(manifestPath);
  const reportPath = join(directory, 'validation-report.md');
  const report = await readFile(reportPath, 'utf8');
  const { record, candidates } = await capture3D(
    root,
    new Date().toISOString(),
  );
  const updated = [
    ...previousCandidates.filter((row) => row.benchmarkId !== AA_3D_ID),
    ...candidates,
  ].toSorted((a, b) => a.id.localeCompare(b.id));
  const evidence = [
    ...previousEvidence.filter((row) => row.requestUrl !== AA_3D_URL),
    record,
  ].toSorted(
    (a, b) =>
      a.requestUrl.localeCompare(b.requestUrl) || a.id.localeCompare(b.id),
  );
  await writeMetadataJson(join(directory, 'evidence-index.json'), evidence);
  await writeFile(
    join(directory, 'candidates.json'),
    prettyDeterministicJson(updated),
  );
  await writeMetadataJson(manifestPath, {
    ...manifest,
    targetUrls: [...new Set([...manifest.targetUrls, AA_3D_URL])].toSorted(),
    benchmarkIds: [...new Set([...manifest.benchmarkIds, AA_3D_ID])].toSorted(),
    notes: [...new Set([...manifest.notes, AA_3D_NOTE])],
  });
  const summary = [
    '## AA-3D v2 standalone refresh',
    '',
    AA_3D_NOTE,
    '',
    `Observed ${record.retrievedAt}. Displayed rows, initial models and leaderboard Elo rows agree at ${candidates.length}. Total candidates after this update: ${updated.length}. Counts above describe the preceding full capture.`,
    '',
  ].join('\n');
  await writeFile(
    reportPath,
    report.split('## AA-3D v2 standalone refresh')[0]!.trimEnd() +
      '\n\n' +
      summary,
  );
  console.log(summary);
};

const main = async () => {
  const rootArgument = process.argv
    .slice(2)
    .find((argument) => !argument.startsWith('--'));
  const root = resolve(rootArgument ?? getWorkspaceRoot());
  if (process.argv.includes('--aa-3d-only')) return refresh3DOnly(root);
  const visualProfileCountArgument = process.argv.find((argument) =>
    argument.startsWith('--visual-profile-count='),
  );
  const visualProfileCount = visualProfileCountArgument
    ? Number(visualProfileCountArgument.split('=', 2)[1])
    : null;
  if (!Number.isInteger(visualProfileCount) || visualProfileCount === null) {
    throw new Error(
      'A verified --visual-profile-count=<integer> is required for Artificial Analysis refresh',
    );
  }
  // The Decision Index page shows "<default> of <N> models" for its decision
  // models; language-model contestants are listed apart and not counted.
  const visualDecisionArgument = process.argv.find((argument) =>
    argument.startsWith('--visual-decision-model-count='),
  );
  const visualDecisionModelCount = visualDecisionArgument
    ? Number(visualDecisionArgument.split('=', 2)[1])
    : null;
  if (
    !Number.isInteger(visualDecisionModelCount) ||
    visualDecisionModelCount === null
  ) {
    throw new Error(
      'A verified --visual-decision-model-count=<integer> (the Decision Index page\'s "of N models") is required for Artificial Analysis refresh',
    );
  }
  const retrievedAt = new Date().toISOString();
  const sourceDirectory = join(root, 'data', 'sources', SOURCE_ID);
  const previousManifest = await readJson<{ notes?: string[] }>(
    join(sourceDirectory, 'manifest.json'),
  );
  const previousCandidates = await readJson<unknown[]>(
    join(sourceDirectory, 'candidates.json'),
  );
  const previousCosts = await readJson<unknown[]>(
    join(sourceDirectory, 'costs.json'),
  );
  const previousReport = await readFile(
    join(sourceDirectory, 'validation-report.md'),
    'utf8',
  );
  const priorScope = (previousManifest.notes ?? [])
    .join(' ')
    .match(
      /Capture observed (\d+) unique profiles, (\d+) active profiles, (\d+) task-cost rows, and (\d+) token-price rows/u,
    );
  const existingEvidence = await readJson<EvidenceRecord[]>(
    join(sourceDirectory, 'evidence-index.json'),
  );
  // AA-Briefcase and CritPt v2 retention compare against this snapshot, or against
  // --baseline-directory when an earlier run today already overwrote it.
  const baseline = await readBaselineSnapshot(root, sourceDirectory);
  const pages: ArtificialAnalysisPage[] = [];
  const records: EvidenceRecord[] = [];

  const methodology = await capture(root, METHODOLOGY_URL, retrievedAt, 'DOM', {
    captureScope: 'official methodology including MKA single-run configuration',
  });
  records.push(methodology.record);

  const modelsCapture = await capture(
    root,
    MODELS_URL,
    retrievedAt,
    'NEXT_RSC',
    { captureScope: 'complete models response', kind: 'models' },
  );
  records.push(modelsCapture.record);
  pages.push({
    kind: 'models',
    slug: 'models',
    sourceUrl: MODELS_URL,
    evidenceId: modelsCapture.record.id,
    retrievedAt,
    rows: parseRows(modelsCapture),
  });

  for (const slug of ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS) {
    const sourceUrl = `https://artificialanalysis.ai/evaluations/${slug}`;
    const result = await capture(root, sourceUrl, retrievedAt, 'NEXT_RSC', {
      captureScope: 'complete evaluation response',
      kind: 'evaluation',
      slug,
    });
    records.push(result.record);
    pages.push({
      kind: 'evaluation',
      slug,
      sourceUrl,
      evidenceId: result.record.id,
      retrievedAt,
      rows: parseRows(result),
      leaderboardRows: extractArtificialAnalysisLeaderboardRows(result.body),
    });
    console.log(
      `Captured evaluation ${slug}: ${pages.at(-1)?.rows?.length ?? 0} rows`,
    );
  }

  // Decision Index and its evaluations (adopted 2026-12-16): their
  // `contestants` arrays are read from the HTML and stay out of the
  // language-model row pipeline, detail-page discovery included.
  let capturedDecisionModels: number | null = null;
  for (const slug of ARTIFICIAL_ANALYSIS_DECISION_SLUGS) {
    const sourceUrl = decisionPageUrl(slug);
    const result = await capture(root, sourceUrl, retrievedAt, 'NEXT_RSC', {
      captureScope: 'complete evaluation response',
      kind: 'decision',
      slug,
    });
    records.push(result.record);
    pages.push({
      kind: 'decision',
      slug,
      sourceUrl,
      evidenceId: result.record.id,
      retrievedAt,
      rows: [],
      html: result.body,
    });
    const contestants = extractDecisionContestants(result.body);
    if (slug === DECISION_INDEX_SLUG)
      capturedDecisionModels = contestants.filter(
        ({ kind }) => kind === 'decisionModel',
      ).length;
    console.log(
      `Captured decision page ${slug}: ${contestants.length} contestants`,
    );
  }
  if (capturedDecisionModels !== visualDecisionModelCount) {
    throw new Error(
      `Visible Decision Index decision-model count ${visualDecisionModelCount} differs from the ${capturedDecisionModels ?? 0} decisionModel contestants captured`,
    );
  }

  const allPageRows = pages.flatMap(({ rows }) => rows ?? []);
  // Chart selections rotate when new models launch. Re-fetch previously
  // discovered detail URLs, and the detail page of every profile the previous
  // snapshot scored, so a selection change cannot erase known coverage.
  // The materializer still applies the deleted/release-date filter.
  const detailSlugs = [
    ...new Set([
      ...activeDetailSlugs(allPageRows),
      ...previousArtificialAnalysisProfileSlugs(baseline.previousCandidates),
      ...existingEvidence
        .filter(({ requestUrl }) => requestUrl.startsWith(`${MODELS_URL}/`))
        .map(({ requestUrl }) =>
          decodeURIComponent(requestUrl.slice(MODELS_URL.length + 1)),
        ),
    ]),
  ].toSorted();
  const detail = await captureDetailPages(root, detailSlugs, retrievedAt);
  pages.push(...detail.pages);
  records.push(...detail.records);
  // Every model page embeds AA's release list with each release's
  // Intelligence Index. A release AA scores but never lists on a captured
  // page (no chart selection, no evaluation list) is only found there.
  const releaseSlugs = detail.releaseSlugs.filter(
    (slug) => !detailSlugs.includes(slug),
  );
  console.log(
    `Index-bearing release pages not otherwise listed: ${releaseSlugs.length}${releaseSlugs.length ? ` (${releaseSlugs.join(', ')})` : ''}`,
  );
  const releases = await captureDetailPages(root, releaseSlugs, retrievedAt);
  pages.push(...releases.pages);
  records.push(...releases.records);
  const captured = new Set([...detailSlugs, ...releaseSlugs]);
  const variants = await captureDetailPages(
    root,
    [...new Set([...detail.variantSlugs, ...releases.variantSlugs])]
      .filter((slug) => !captured.has(slug))
      .toSorted(),
    retrievedAt,
  );
  pages.push(...variants.pages);
  records.push(...variants.records);

  const threeD = await capture3D(root, retrievedAt);
  records.push(threeD.record);
  const api = await fetchApi(root, retrievedAt);
  if (api.record) records.push(api.record);
  const { materialized, retention } = materializeArtificialAnalysisSnapshot(
    pages,
    api.page,
    baseline.previousCandidates,
    threeD.candidates,
  );
  const result = { ...materialized, candidates: retention.candidates };
  const baselineEvidence = new Map(
    baseline.previousEvidence.map((record) => [record.id, record]),
  );
  const retainedEvidence = [
    ...new Set(
      [...retention.briefcase.retained, ...retention.critpt.retained].flatMap(
        ({ evidenceIds }) => evidenceIds,
      ),
    ),
  ].map((id) => {
    const record = baselineEvidence.get(id);
    if (!record) throw new Error(`Missing retained AA evidence: ${id}`);
    return record;
  });
  const retentionReport = artificialAnalysisRetentionReport(
    materialized.candidates,
    retention,
  );
  if (visualProfileCount < result.pageRows) {
    throw new Error(
      `Visible Artificial Analysis catalog count ${visualProfileCount} is smaller than the evaluation-page profile union ${result.pageRows}`,
    );
  }
  modelsCapture.record.metadata = {
    ...modelsCapture.record.metadata,
    visibleCatalogModels: visualProfileCount,
    materializedEvaluationProfiles: result.pageRows,
    visibleComparisonCompleted: true,
    visibleComparisonScopeComparable: false,
    // Lets an offline rebuild read the same pages in the same order.
    capturedPages: capturedPageReferences(pages),
  };
  const warnings = [
    ...detail.warnings,
    ...releases.warnings,
    ...variants.warnings,
  ];
  if (api.warning) warnings.push(api.warning);
  let baseReport = result.validationReport.trimEnd();
  if (api.warning) {
    baseReport = baseReport.replace(
      '- Warning: API cross-validation was not attempted.',
      `- Warning: ${api.warning}`,
    );
  }
  const report = [
    baseReport,
    ...warnings
      .filter((warning) => warning !== api.warning)
      .map((warning) => `- Warning: ${warning}`),
    ...retentionReport.lines,
    '',
    '## Visible comparison',
    '',
    `- Fresh rendered models page catalog total: ${visualProfileCount}`,
    `- Unique profiles across the captured models, evaluation, and model-detail payloads: ${result.pageRows}`,
    '- Result: scopes differ. The catalog total includes models outside the selected evaluation pages; it is recorded for visual validation but is not used to synthesize missing score rows.',
    `- Release pages the release list embedded in model pages gives an Intelligence Index while no other captured page lists them: ${releaseSlugs.length} requested, ${releases.pages.length} captured${releases.pages.length ? ` (${releases.pages.map(({ slug }) => slug).join(', ')})` : ''}${releases.warnings.length ? `; failed: ${releaseSlugs.filter((slug) => !releases.pages.some((page) => page.slug === slug)).join(', ')}` : ''}.`,
    `- Fresh rendered Decision Index decision models (the page's "of N models"): ${visualDecisionModelCount}; \`decisionModel\` contestants captured: ${capturedDecisionModels}. Result: equal.`,
    '',
    snapshotDeltaMarkdown([
      {
        label: 'Unique source profiles',
        previous: previousSnapshotValue(
          previousReport,
          'Unique source profiles',
          Number(priorScope?.[1] ?? result.pageRows),
        ),
        refreshed: result.pageRows,
      },
      {
        label: 'Active source profiles',
        previous: previousSnapshotValue(
          previousReport,
          'Active source profiles',
          Number(priorScope?.[2] ?? result.activeRows),
        ),
        refreshed: result.activeRows,
      },
      {
        label: 'Candidate results',
        previous: previousSnapshotValue(
          previousReport,
          'Candidate results',
          previousCandidates.length,
        ),
        refreshed: result.candidates.length,
      },
      {
        label: 'Materialized costs',
        previous: previousSnapshotValue(
          previousReport,
          'Materialized costs',
          previousCosts.length,
        ),
        refreshed: result.costs.length,
      },
    ]),
  ].join('\n');

  const legacyEvidence = existingEvidence.filter(
    ({ requestUrl }) =>
      requestUrl === ARTICLE_URL ||
      (!requestUrl.includes('/evaluations/') &&
        requestUrl !== METHODOLOGY_URL &&
        requestUrl !== MODELS_URL &&
        !requestUrl.startsWith(`${MODELS_URL}/`) &&
        requestUrl !== API_URL),
  );
  const evidenceById = new Map(
    [...legacyEvidence, ...retainedEvidence, ...records].map((record) => [
      record.id,
      record,
    ]),
  );
  const mergedEvidence = [...evidenceById.values()].toSorted(
    (left, right) =>
      left.requestUrl.localeCompare(right.requestUrl) ||
      left.id.localeCompare(right.id),
  );

  await writeMetadataJson(
    join(sourceDirectory, 'evidence-index.json'),
    mergedEvidence,
  );
  await writeFile(
    join(sourceDirectory, 'candidates.json'),
    prettyDeterministicJson(result.candidates),
  );
  await writeFile(
    join(sourceDirectory, 'costs.json'),
    prettyDeterministicJson(result.costs),
  );
  await writeFile(join(sourceDirectory, 'validation-report.md'), report);

  const manifest = previousManifest as Record<string, unknown>;
  const benchmarkIds = Array.isArray(manifest.benchmarkIds)
    ? manifest.benchmarkIds
    : [];
  const updatedManifest = {
    ...manifest,
    completeness: {
      ...(manifest.completeness as Record<string, unknown>),
      expectedCountMethod:
        'Union every listed evaluation page by profile slug, filter eligible non-deleted profiles including deprecated models, then compare score coverage and detail-page task costs; $undefined and null are missing.',
    },
    targetUrls: [
      MODELS_URL,
      API_URL,
      METHODOLOGY_URL,
      ...ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.map(
        (slug) => `https://artificialanalysis.ai/evaluations/${slug}`,
      ),
      AA_3D_URL,
      ARTICLE_URL,
    ].toSorted(),
    accessMethods: ['NEXT_RSC', 'API_RESPONSE', 'DOM'],
    lastVerifiedAt: retrievedAt,
    benchmarkIds: [
      ...new Set([
        ...benchmarkIds,
        ...result.candidates.map(({ benchmarkId }) => benchmarkId),
      ]),
    ].toSorted(),
    notes: [
      'Evaluation pages are unioned by profile slug; current active and previously discovered detail pages are re-fetched to obtain intelligenceIndexCostPerTask and token prices. Deleted and release-date filters still apply; deprecated models are included.',
      'The API response is used only for overlap validation. Credentials are never written to artifacts or ProductVersion.',
      '`$undefined` and null are both treated as missing values.',
      `Capture observed ${result.pageRows} unique profiles, ${result.activeRows} active profiles, ${result.taskCostRows} task-cost rows, and ${result.tokenPriceRows} token-price rows.`,
      `Materialized ${result.intelligenceIndexRows} Intelligence Index candidates (all EXCLUDED) and ${result.gdpvalRows} GDPval-AA normalized candidates.`,
      retentionReport.briefcaseNote,
      retentionReport.critptNote,
      AA_3D_NOTE,
    ],
  };
  await writeMetadataJson(
    join(sourceDirectory, 'manifest.json'),
    updatedManifest,
  );

  console.log(
    JSON.stringify({
      pageRows: result.pageRows,
      activeRows: result.activeRows,
      candidates: result.candidates.length,
      briefcaseCurrentRows: retentionReport.briefcaseCurrentRows,
      briefcaseRetainedRows: retention.briefcase.retained.length,
      critptCurrentRows: retentionReport.critptCurrentRows,
      critptRetainedRows: retention.critpt.retained.length,
      intelligenceIndexRows: result.intelligenceIndexRows,
      gdpvalRows: result.gdpvalRows,
      taskCostRows: result.taskCostRows,
      tokenPriceRows: result.tokenPriceRows,
      apiWarning: api.warning,
      warnings: warnings.length,
    }),
  );
};

await main();
