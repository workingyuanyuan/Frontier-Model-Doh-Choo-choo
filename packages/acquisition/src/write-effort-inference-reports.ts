import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import {
  CandidateResultSchema,
  ProfilePolicySchema,
  BenchmarkDimensionMappingSchema,
  getComparisonOnlyBenchmarkIds,
} from '@llm-bench/benchmark-data';

import {
  renderWhitelistEffortInferenceSections,
  upsertEffortInferenceSection,
} from './effort-inference-report.js';
import { getWorkspaceRoot } from './refresh-utils.js';

async function main() {
  const root = resolve(process.argv[2] ?? getWorkspaceRoot());
  const sourceRoot = join(root, 'data', 'sources');
  const comparisonOnlyIds = getComparisonOnlyBenchmarkIds(
    BenchmarkDimensionMappingSchema.parse(
      JSON.parse(
        await readFile(
          join(root, 'data', 'mappings', 'benchmarks-v2.json'),
          'utf8',
        ),
      ),
    ),
  );
  const policy = ProfilePolicySchema.parse(
    JSON.parse(
      await readFile(
        join(root, 'data', 'mappings', 'profile-policy.json'),
        'utf8',
      ),
    ),
  );

  const sections = await renderWhitelistEffortInferenceSections(
    JSON.parse(
      await readFile(join(root, 'data', 'mappings', 'sources.json'), 'utf8'),
    ),
    async (sourceId) =>
      CandidateResultSchema.array().parse(
        JSON.parse(
          await readFile(join(sourceRoot, sourceId, 'candidates.json'), 'utf8'),
        ),
      ),
    comparisonOnlyIds,
    policy,
  );

  for (const [sourceId, section] of sections) {
    const reportPath = join(sourceRoot, sourceId, 'validation-report.md');
    const report = await readFile(reportPath, 'utf8');
    await writeFile(
      reportPath,
      upsertEffortInferenceSection(report, section),
      'utf8',
    );
  }
}

await main();
