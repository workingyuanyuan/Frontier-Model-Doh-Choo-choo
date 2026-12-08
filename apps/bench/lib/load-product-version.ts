import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  BenchmarkDimensionMappingSchema,
  ProductVersionSchema,
  verifyProductVersion,
  type DimensionId,
  type ProductVersion,
} from '@llm-bench/benchmark-data';

export interface LoadedProductVersion {
  benchmarkDimensions: Record<string, DimensionId>;
  product: ProductVersion;
}

const productRoot = (): string => {
  const candidates = [
    resolve(process.cwd(), 'data', 'product'),
    resolve(process.cwd(), '..', '..', 'data', 'product'),
  ];
  const existing = candidates.find((candidate) =>
    existsSync(resolve(candidate, 'current.json')),
  );

  return existing ?? candidates[0]!;
};

const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
};

// A static build renders hundreds of pages per worker, and each one asks for
// the product; parsing and verifying the 14 MB file every time dominated the
// build. The cache is keyed by both files' identity, so `next dev` and tests
// that swap the files still read the new ones, and the shared result is
// frozen so no page can change what the next one sees.
let cached: { key: string; value: LoadedProductVersion } | null = null;

const fileKey = (path: string): string => {
  try {
    const { mtimeMs, size, ino } = statSync(path);
    return `${path}:${ino}:${size}:${mtimeMs}`;
  } catch {
    return `${path}:missing`;
  }
};

export const loadProductVersion = (): LoadedProductVersion => {
  const root = productRoot();
  const key = [
    fileKey(resolve(root, 'current.json')),
    fileKey(resolve(root, '..', 'mappings', 'benchmarks-v2.json')),
  ].join('|');
  if (cached?.key === key) return cached.value;
  const value = deepFreeze(readProductVersion(root));
  cached = { key, value };
  return value;
};

const readProductVersion = (root: string): LoadedProductVersion => {
  const product = verifyProductVersion(
    ProductVersionSchema.parse(
      JSON.parse(readFileSync(resolve(root, 'current.json'), 'utf8')),
    ),
  );

  let mappingJson: string;
  try {
    mappingJson = readFileSync(
      resolve(root, '..', 'mappings', 'benchmarks-v2.json'),
      'utf8',
    );
  } catch (error) {
    throw new Error('v2 benchmark mapping does not exist', { cause: error });
  }
  const benchmarkDimensions: Record<string, DimensionId> = {};
  BenchmarkDimensionMappingSchema.parse(
    JSON.parse(mappingJson),
  ).benchmarks.forEach(({ id, primaryDimension }) => {
    benchmarkDimensions[id] = primaryDimension;
  });
  // The product carries its scored presets; each must stay classifiable.
  for (const preset of product.presets) {
    if (preset.benchmarkIds.some((id) => !benchmarkDimensions[id])) {
      throw new Error(`Unknown benchmark in preset ${preset.id}`);
    }
  }

  return { benchmarkDimensions, product };
};
