import { surgeVisualRowCount } from './surge-refresh-utils.js';
import { join } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  COMPLEX_CONSTRAINTS_PAGE_URL,
  complexConstraintsIdentity,
  materializeComplexConstraints,
} from './surge-complex-constraints-materializer.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  readBaselineSnapshot,
  writeSourceSnapshot,
} from './refresh-utils.js';
import {
  RIEMANN_PAGE_URL,
  materializeRiemann,
  riemannIdentity,
} from './surge-riemann-materializer.js';
import { retainSurgeRows, surgeRetentionReport } from './surge-version.js';

const LEADERBOARDS = {
  'surge-complex-constraints': {
    benchmarkId: 'complex-constraints',
    label: 'ComplexConstraints',
    pageUrl: COMPLEX_CONSTRAINTS_PAGE_URL,
    materialize: materializeComplexConstraints,
    identity: complexConstraintsIdentity,
    notes: [
      'Main leaderboard all-criteria task pass@1 percentages; professional instruction following.',
      'The official harness defines all_pass/mean as the leaderboard task pass rate; mean_criteria/mean is separate.',
    ],
  },
  'surge-riemann': {
    benchmarkId: 'riemann-bench',
    label: 'Riemann-bench',
    pageUrl: RIEMANN_PAGE_URL,
    materialize: materializeRiemann,
    identity: riemannIdentity,
    notes: [
      'Main leaderboard pass rate percentages; private research mathematics problems with programmatically verified answers.',
      'Official methodology: https://surgehq.ai/blog/riemann-bench-a-benchmark-for-moonshot-mathematics and https://arxiv.org/html/2604.06802v3. Historical paper pass@1 uses 100 runs per problem; the blog records removal of an initial one-hour timeout. Current per-row estimator, run count, harness and tools are unconfirmed and remain null.',
    ],
  },
};

/** Usage: refresh-surge-retained-leaderboard <source-id> --visual-row-count=<count> */
async function main() {
  const sourceId = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
  if (sourceId !== 'surge-complex-constraints' && sourceId !== 'surge-riemann')
    throw new Error(`Pass one of: ${Object.keys(LEADERBOARDS).join(', ')}`);
  const board = LEADERBOARDS[sourceId];
  const visualRowCount = surgeVisualRowCount(board.label);
  const root = getWorkspaceRoot();
  const directory = join(root, 'data', 'sources', sourceId);
  const { previousCandidates, previousEvidence } = await readBaselineSnapshot(
    root,
    directory,
  );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId,
    url: board.pageUrl,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: { renderedRows: visualRowCount, scope: 'main leaderboard' },
  });
  const result = board.materialize(page.text, {
    evidenceId: page.record.id,
    observedAt,
    visualRowCount,
  });
  const merged = retainSurgeRows(
    result.candidates,
    previousCandidates,
    [...previousEvidence, page.record],
    board.identity,
  );
  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId,
    displayName: `Surge AI ${board.label}`,
    role: 'ORGANIZER',
    baseUrl: board.pageUrl,
    targetUrls: [board.pageUrl],
    benchmarkIds: [board.benchmarkId],
    accessMethods: ['DOM'],
    completeness: {
      expectedCountMethod:
        'Compare main leaderboard rows with rendered browser count, validate one numeric score and percent marker per row, and cross-check any numeric data-score attributes against visible text.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      '.head-rank-table-brand + .head-rank-table-name':
        'model.rawName / profile.effort / profile.thinking',
      '[data-score] numeric displayed text': 'rawScore / normalizedScore',
      '.lead-hero-title h1 .v2-chip': 'benchmarkVersion',
    },
    fallbackMethods: ['VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      ...board.notes,
      `Current benchmark version: ${result.benchmarkVersion ?? 'unpublished'}. Per-row trial count and publication date remain unpublished.`,
      `Current rendered rows: ${result.visibleRows}; preserved rows omitted from the current leaderboard: ${merged.retained.length}. Preserved rows keep their original version, observedAt, scores and Evidence; they are not current-version reruns.`,
    ],
  });
  await writeSourceSnapshot(
    directory,
    manifest,
    merged.evidence,
    merged.candidates,
    () =>
      surgeRetentionReport(result.validationReport, result.visibleRows, merged),
  );
  console.log(
    JSON.stringify({
      candidates: merged.candidates.length,
      retained: merged.retained.length,
      benchmarkVersion: result.benchmarkVersion,
      renderedRows: result.visibleRows,
    }),
  );
}
await main();
