import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import approvedMapping from '../../../data/mappings/benchmarks-v2.json';
import qualityPolicy from '../../../data/mappings/benchmark-quality-v2.json';
import { BenchmarkDimensionMappingSchema } from './index.js';

const readRepo = (path: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'),
  );

describe('approved capability taxonomy v2', () => {
  it('validates the six canonical dimensions and their benchmark relationships', () => {
    const mapping = BenchmarkDimensionMappingSchema.parse(approvedMapping);
    expect(new Set(mapping.benchmarks.map(({ id }) => id)).size).toBe(
      mapping.benchmarks.length,
    );
    for (const benchmark of mapping.benchmarks) {
      expect(benchmark.secondaryDimensions).not.toContain(
        benchmark.primaryDimension,
      );
      expect(new Set(benchmark.secondaryDimensions).size).toBe(
        benchmark.secondaryDimensions.length,
      );
    }
  });

  it('implements every assignment in the 54-benchmark approved proposal', () => {
    const proposal = readRepo(
      'docs/analysis/2026-10-03-dimension-proposal-mapping.json',
    ) as {
      rows: { benchmarkId: string; proposedDimension: string }[];
    };
    const approvedDimensions: Record<string, string> = {
      推理與解題: 'reasoning',
      知識與專業判斷: 'knowledge',
      資料理解與整合: 'comprehension',
      程式與軟體工程: 'coding',
      工具與工作流程: 'agentic',
      語言與指令遵循: 'language',
    };
    for (const row of proposal.rows) {
      const expected = approvedDimensions[row.proposedDimension];
      expect(expected).toBeDefined();
      expect(
        approvedMapping.benchmarks.find(({ id }) => id === row.benchmarkId)
          ?.primaryDimension,
      ).toBe(expected);
    }
  });
});

describe('approved benchmark quality reviews', () => {
  it('applies the exclusions and limitation rule recorded by the latest review', () => {
    expect(readRepo(qualityPolicy.evidencePath).qualityPolicy).toEqual(
      qualityPolicy,
    );
    // Every review in the chain exists and its exclusions are still applied.
    for (
      let path: string | undefined = qualityPolicy.evidencePath;
      path;
      path = readRepo(path).previousEvidencePath
    ) {
      for (const id of readRepo(path).addedExcludedBenchmarkIds ?? [])
        expect(qualityPolicy.excludedBenchmarkIds).toContain(id);
    }
  });
});
