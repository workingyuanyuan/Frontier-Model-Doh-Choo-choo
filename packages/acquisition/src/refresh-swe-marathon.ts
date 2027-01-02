import { join } from 'node:path';
import { rootArgument } from './cli-options.js';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  SWE_MARATHON_BENCHMARK_ID,
  SWE_MARATHON_PAGE_URL,
  SWE_MARATHON_SOURCE_ID,
  sweMarathonScriptUrl,
  materializeSweMarathon,
} from './swe-marathon-materializer.js';
import { captureArtifact, writeSourceSnapshot } from './refresh-utils.js';

async function main() {
  const root = rootArgument();
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: SWE_MARATHON_SOURCE_ID,
    url: SWE_MARATHON_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: { captureScope: 'SWE-Marathon page' },
  });
  const data = await captureArtifact({
    root,
    sourceId: SWE_MARATHON_SOURCE_ID,
    url: sweMarathonScriptUrl(page.text),
    retrievedAt: observedAt,
    mediaType: 'text/javascript',
    method: 'EMBEDDED_JSON',
    metadata: {
      captureScope: 'application script with the leaderboard and trials',
    },
  });
  const result = materializeSweMarathon(data.text, {
    pageEvidenceId: page.record.id,
    dataEvidenceId: data.record.id,
    observedAt,
  });
  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: SWE_MARATHON_SOURCE_ID,
    displayName: 'SWE-Marathon',
    role: 'ORGANIZER',
    baseUrl: SWE_MARATHON_PAGE_URL,
    targetUrls: [SWE_MARATHON_PAGE_URL],
    benchmarkIds: [SWE_MARATHON_BENCHMARK_ID],
    accessMethods: ['DOM', 'EMBEDDED_JSON'],
    completeness: {
      expectedCountMethod:
        'Every row of the displayed v1.2 board is read; rows with published trials must equal the pass rate recomputed from them.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'leaderboard[].name': 'model.rawName',
      'leaderboard[].scaffold': 'profile.harness',
      'leaderboard[].reasoningEffort': 'profile.effort',
      'leaderboard[].pass1': 'rawScore',
    },
    fallbackMethods: ['VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      'pass@1 only; partial scores and token counts stay in raw evidence.',
      'The importer stops when the site moves to another version, task count or trial count.',
    ],
  });
  const directory = join(root, 'data/sources', SWE_MARATHON_SOURCE_ID);
  await writeSourceSnapshot(
    directory,
    manifest,
    [page.record, data.record],
    result.candidates,
    () => result.validationReport,
    { prettyCandidates: true },
  );
  console.log(
    JSON.stringify({
      candidates: result.candidates.length,
      unresolved: result.candidates
        .filter(({ model }) => model.canonicalModelId === null)
        .map(({ model }) => model.rawName),
    }),
  );
}

await main();
