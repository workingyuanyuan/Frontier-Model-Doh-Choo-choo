import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { AcquisitionArchive } from './safe-archive.js';
import {
  SourceManifestSchema,
  deterministicJson,
  type CandidateResult,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

import {
  EPOCH_DIRECT_FILES,
  EPOCH_ECI_FILES,
  EPOCH_LIVE_TASKS,
  EPOCH_LIVE_URL,
  epochLiveTaskReport,
  materializeEpoch,
  retainEpochLiveTaskRows,
  type EpochLiveTaskCheck,
} from './epoch-materializer.js';
import { parseCsv } from './materializer-utils.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  writeMetadataJson,
  readJson,
  readText,
  previousSnapshotValue,
  snapshotDeltaMarkdown,
} from './refresh-utils.js';

const SOURCE_ID = 'epoch-ai';
const PAGE_URL = 'https://epoch.ai/benchmarks/use-this-data';
const ZIP_URL = 'https://epoch.ai/data/benchmark_data.zip';
const LIVE_URL = EPOCH_LIVE_URL;

/**
 * Epoch publishes no countable model table in server-rendered HTML, so the
 * visible comparison other sources make against a rendered leaderboard is done
 * here against `benchmarks.csv` — the run-level file the rendered benchmark
 * pages actually read to produce their "N models evaluated" line. Comparing the
 * export against the file behind the page is the same check, and it needs no
 * human-typed count.
 */
interface VisibleComparison {
  benchmark: string;
  exportModels: number;
  liveModels: number;
  matched: boolean;
}

const distinctScoredVersions = (rows: readonly string[][]): Set<string> => {
  const versions = new Set<string>();
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index];
    const version = row?.[0];
    if (!version) continue;
    if (Number.isFinite(Number.parseFloat(row[1] ?? ''))) versions.add(version);
  }
  return versions;
};

const liveVersionsByTask = (csv: string): Map<string, Set<string>> => {
  const rows = parseCsv(csv);
  const header = rows[0];
  if (!header) throw new Error(`${LIVE_URL} has no header row`);
  const taskColumn = header.indexOf('task');
  const modelColumn = header.indexOf('model');
  const scoreColumn = header.indexOf('mean_score');
  if (taskColumn === -1 || modelColumn === -1 || scoreColumn === -1) {
    throw new Error(
      `${LIVE_URL} no longer exposes task / model / mean_score columns`,
    );
  }
  const byTask = new Map<string, Set<string>>();
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index];
    const task = row?.[taskColumn];
    const model = row?.[modelColumn];
    if (!task || !model) continue;
    if (!Number.isFinite(Number.parseFloat(row[scoreColumn] ?? ''))) continue;
    const versions = byTask.get(task) ?? new Set<string>();
    versions.add(model);
    byTask.set(task, versions);
  }
  return byTask;
};

const compareChannels = (
  zip: AcquisitionArchive,
  liveCsv: string,
): VisibleComparison[] => {
  const live = liveVersionsByTask(liveCsv);
  return EPOCH_DIRECT_FILES.map((file) => {
    const text = zip.text(file.name);
    if (text === undefined)
      throw new Error(`${file.name} is missing from ${ZIP_URL}`);
    const exportVersions = distinctScoredVersions(parseCsv(text));
    const liveVersions = live.get(file.liveTaskName) ?? new Set<string>();
    return {
      benchmark: file.liveTaskName,
      exportModels: exportVersions.size,
      liveModels: liveVersions.size,
      matched:
        exportVersions.size === liveVersions.size &&
        [...exportVersions].every((version) => liveVersions.has(version)),
    };
  });
};

const validationReport = (input: {
  retrievedAt: string;
  zipEntries: number;
  externalMirrors: number;
  eciRows: number;
  unpromotedFiles: readonly string[];
  candidates: readonly CandidateResult[];
  comparisons: readonly VisibleComparison[];
  liveTasks: readonly EpochLiveTaskCheck[];
  delta: string;
}): string => {
  const byBenchmark = new Map<string, number>();
  for (const candidate of input.candidates) {
    byBenchmark.set(
      candidate.benchmarkId,
      (byBenchmark.get(candidate.benchmarkId) ?? 0) + 1,
    );
  }
  const unresolved = input.candidates.filter(
    ({ model }) => model.canonicalModelId === null,
  ).length;
  return `# Epoch AI acquisition validation

- Retrieved at: ${input.retrievedAt}
- Export: ${ZIP_URL}
- Live comparison channel: ${LIVE_URL}
- Page: ${PAGE_URL}

## Exact counts

| Check | Count |
|---|---:|
| ZIP entries | ${input.zipEntries} |
| External-source mirrors (\`_external\`) | ${input.externalMirrors} |
| Epoch Capabilities Index rows | ${input.eciRows} |
| CandidateResults | ${input.candidates.length} |
| Rows without a canonical identity | ${unresolved} |

## CandidateResults per benchmark

| Benchmark | Rows |
|---|---:|
${[...byBenchmark]
  .toSorted(([left], [right]) => left.localeCompare(right))
  .map(([benchmarkId, count]) => `| \`${benchmarkId}\` | ${count} |`)
  .join('\n')}

## Visible comparison

Epoch serves no countable model table in server-rendered HTML. The rendered
benchmark pages derive their "N models evaluated" line from \`benchmarks.csv\`,
so the export is compared against that file rather than against a typed count.

| Benchmark | Export models | Live models | Result |
|---|---:|---:|---|
${input.comparisons
  .map(
    (row) =>
      `| ${row.benchmark} | ${row.exportModels} | ${row.liveModels} | ${row.matched ? 'matched' : 'MISMATCH'} |`,
  )
  .join('\n')}

Tasks published only in \`benchmarks.csv\` (the export lists them with no
source file) are materialized from that file directly, one row per scored
model version; a duplicate run for one model version stops the refresh. A
task with no scored rows keeps the previous snapshot's rows unchanged, and
model versions that disappear are listed below against the previous snapshot.

${epochLiveTaskReport(input.liveTasks)}

## Known unresolved

- The Epoch Capabilities Index is a composite and stays \`EXCLUDED\`; it is
  selection-only evidence and must not be double-counted in five-dimension
  scoring.
- \`frontiermath\` and \`frontiermath-tier-4\` (v1) are still materialized but
  Epoch marks them superseded by v2; the benchmark quality policy excludes them
  from scoring and \`frontiermath-v2\` / \`frontiermath-tier-4-v2\` are scored.
- \`gpqa-diamond\` is also published by Artificial Analysis. The cross-source
  selection rule is documented in \`docs/SPEC.md\` §4.3.1; apply source role,
  completeness and the approved equal-standing score comparison.

## Epoch-run files not promoted

These files are Epoch's own runs (no \`_external\` suffix) but have no approved
benchmark ID or dimension mapping. Adopting one is a user decision
(\`docs/SPEC.md\` §5.3).

${
  input.unpromotedFiles.length === 0
    ? '- None.'
    : input.unpromotedFiles.map((name) => `- \`${name}\``).join('\n')
}

${input.delta}`;
};

async function main() {
  const rootArgument = process.argv
    .slice(2)
    .find((argument) => !argument.startsWith('--'));
  const root = resolve(rootArgument ?? getWorkspaceRoot());
  const retrievedAt = new Date().toISOString();
  const sourceDirectory = join(root, 'data', 'sources', SOURCE_ID);
  const previousCandidates = await readJson<CandidateResult[]>(
    join(sourceDirectory, 'candidates.json'),
  );
  const previousReport = await readText(
    join(sourceDirectory, 'validation-report.md'),
  );
  const previousEvidence = await readJson<EvidenceRecord[]>(
    join(sourceDirectory, 'evidence-index.json'),
  );

  const [archive, live, page] = await Promise.all([
    captureArtifact({
      root,
      sourceId: SOURCE_ID,
      url: ZIP_URL,
      retrievedAt,
      mediaType: 'application/zip',
      method: 'EXPORT',
      metadata: { captureScope: 'complete benchmark data export' },
    }),
    captureArtifact({
      root,
      sourceId: SOURCE_ID,
      url: LIVE_URL,
      retrievedAt,
      mediaType: 'text/csv',
      method: 'EXPORT',
      metadata: { captureScope: 'run-level table behind the rendered pages' },
    }),
    captureArtifact({
      root,
      sourceId: SOURCE_ID,
      url: PAGE_URL,
      retrievedAt,
      mediaType: 'text/html',
      method: 'DOM',
      metadata: { captureScope: 'download page' },
    }),
  ]);

  const zip = new AcquisitionArchive(Buffer.from(archive.bytes));
  const entries = zip.names();
  const externalMirrors = entries.filter((name) =>
    name.includes('_external'),
  ).length;
  const promoted = new Set<string>(EPOCH_DIRECT_FILES.map(({ name }) => name));
  const unpromotedFiles = entries
    .filter(
      (name) =>
        name.endsWith('.csv') &&
        !name.includes('/') &&
        !name.includes('_external') &&
        !promoted.has(name) &&
        !(EPOCH_ECI_FILES as readonly string[]).includes(name) &&
        !['benchmark_metadata.csv', 'model_metadata.csv'].includes(name),
    )
    .toSorted((left, right) => left.localeCompare(right));
  if (!EPOCH_ECI_FILES.some((file) => entries.includes(file))) {
    throw new Error(`Epoch capabilities index is missing from ${ZIP_URL}`);
  }

  const comparisons = compareChannels(zip, live.text);
  const mismatched = comparisons.filter(({ matched }) => !matched);
  if (mismatched.length > 0) {
    throw new Error(
      `Export and live channel disagree: ${mismatched
        .map(
          ({ benchmark, exportModels, liveModels }) =>
            `${benchmark} (export ${exportModels}, live ${liveModels})`,
        )
        .join('; ')}`,
    );
  }

  const liveTasks = retainEpochLiveTaskRows(
    materializeEpoch(Buffer.from(archive.bytes), retrievedAt, {
      evidenceId: archive.record.id,
      sourceUrl: ZIP_URL,
      live: { csv: live.text, evidenceId: live.record.id, sourceUrl: LIVE_URL },
    }),
    previousCandidates,
  );
  const candidates = liveTasks.candidates;
  // Retained live-task rows keep their Evidence, so its record stays indexed.
  const capturedIds = new Set(
    [archive.record, live.record, page.record].map(({ id }) => id),
  );
  const previousEvidenceById = new Map(
    previousEvidence.map((record) => [record.id, record]),
  );
  const retainedEvidence = [
    ...new Set(
      candidates
        .flatMap(({ evidenceIds }) => evidenceIds)
        .filter((id) => !capturedIds.has(id)),
    ),
  ].map((id) => {
    const record = previousEvidenceById.get(id);
    if (!record)
      throw new Error(`Missing retained Epoch live-task evidence: ${id}`);
    return record;
  });
  const retainedTasks = liveTasks.checks.filter(
    ({ retainedRows }) => retainedRows > 0,
  );
  const eciRows = candidates.filter(
    ({ benchmarkId }) => benchmarkId === 'epoch-capabilities-index',
  ).length;

  archive.record.metadata = {
    ...archive.record.metadata,
    zipEntries: entries.length,
    externalMirrors,
    candidateRows: candidates.length,
  };
  live.record.metadata = {
    ...live.record.metadata,
    visibleComparisonMatched: true,
    comparedBenchmarks: comparisons.length,
  };

  const report = validationReport({
    retrievedAt,
    zipEntries: entries.length,
    externalMirrors,
    eciRows,
    unpromotedFiles,
    candidates,
    comparisons,
    liveTasks: liveTasks.checks,
    delta: snapshotDeltaMarkdown([
      {
        label: 'CandidateResults',
        previous: previousSnapshotValue(
          previousReport,
          'CandidateResults',
          previousCandidates.length,
        ),
        refreshed: candidates.length,
      },
      {
        label: 'Epoch Capabilities Index rows',
        previous: previousSnapshotValue(
          previousReport,
          'Epoch Capabilities Index rows',
          previousCandidates.filter(
            ({ benchmarkId }) => benchmarkId === 'epoch-capabilities-index',
          ).length,
        ),
        refreshed: eciRows,
      },
      {
        label: 'Rows without a canonical identity',
        previous: previousSnapshotValue(
          previousReport,
          'Rows without a canonical identity',
          previousCandidates.filter(
            ({ model }) => model.canonicalModelId === null,
          ).length,
        ),
        refreshed: candidates.filter(
          ({ model }) => model.canonicalModelId === null,
        ).length,
      },
    ]),
  });

  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: SOURCE_ID,
    displayName: 'Epoch AI Benchmarking Hub — internal runs',
    role: 'INDEPENDENT',
    baseUrl: 'https://epoch.ai',
    targetUrls: [PAGE_URL, ZIP_URL, LIVE_URL],
    benchmarkIds: [
      'epoch-capabilities-index',
      ...new Set([
        ...EPOCH_DIRECT_FILES.map(({ benchmarkId }) => benchmarkId),
        ...EPOCH_LIVE_TASKS.map(({ benchmarkId }) => benchmarkId),
      ]),
    ].toSorted((left, right) => left.localeCompare(right)),
    accessMethods: ['EXPORT', 'DOM'],
    completeness: {
      expectedCountMethod:
        'Enumerate every ZIP entry, separate the Epoch-run files from the _external mirrors, then compare each promoted file against the same task in the live benchmarks.csv the rendered pages read.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'Model version': 'model/profile identity',
      'benchmarks.csv task / model / mean_score / started_at':
        'live-only tasks: identity / rawScore / 100 / sourcePublishedAt',
      mean_score: 'rawScore / 100',
      'ECI Score': 'rawScore',
      'Started at': 'sourcePublishedAt',
      'Release date': 'model release metadata',
    },
    fallbackMethods: ['OFFICIAL_API', 'DOM'],
    lastVerifiedAt: retrievedAt,
    notes: [
      'Only files without the _external suffix are treated as Epoch-run evidence.',
      'ECI is an Epoch-owned composite and stays EXCLUDED: selection-only evidence, never a ninth dimension.',
      `${comparisons.length} promoted files matched the live benchmarks.csv model set exactly.`,
      'FrontierMath v1 files stay as evidence; Epoch marks them superseded by v2, which is scored under frontiermath-v2 and frontiermath-tier-4-v2.',
      'Other Epoch-run files without an approved benchmark ID stay in the raw artifact and are listed in the validation report.',
      'EBR-bench (before practice) has no export file; its rows come from the live benchmarks.csv task of that name (user adoption 2026-12-08). The with-practice EBR-bench file stays unpromoted.',
      ...retainedTasks.map(
        ({ liveTaskName, retainedRows }) =>
          `benchmarks.csv had no scored ${liveTaskName} rows on ${retrievedAt}; the previous snapshot's ${retainedRows} rows are retained unchanged with their original observedAt and Evidence.`,
      ),
      'Epoch Inspect harness and attempt metadata remain raw Profile provenance and do not create Product Profiles.',
    ],
  });

  await Promise.all([
    writeMetadataJson(
      join(sourceDirectory, 'evidence-index.json'),
      [archive.record, live.record, page.record, ...retainedEvidence].toSorted(
        (left, right) =>
          left.requestUrl.localeCompare(right.requestUrl) ||
          left.id.localeCompare(right.id),
      ),
    ),
    writeFile(
      join(sourceDirectory, 'candidates.json'),
      deterministicJson(candidates),
    ),
    writeFile(join(sourceDirectory, 'validation-report.md'), report),
    writeMetadataJson(join(sourceDirectory, 'manifest.json'), manifest),
  ]);

  console.log(
    JSON.stringify({
      zipEntries: entries.length,
      candidates: candidates.length,
      eciRows,
      comparedBenchmarks: comparisons.length,
    }),
  );
}

await main();
