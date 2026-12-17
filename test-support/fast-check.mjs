// Shared fast-check defaults for every property test in the repository.
// Vitest workspaces load this through their setupFiles; `node --test` files
// under scripts/ import it directly. See docs/testing/regression-properties.md.
//
// The seed is fixed so CI is deterministic. To explore beyond it locally:
//   FC_SEED=<n> FC_NUM_RUNS=<n> pnpm test
// A failure prints the seed, the replay path and the shrunk counterexample;
// add `{ seed, path }` to that property's fc.assert call to replay it alone.
import process from 'node:process';

import fc from 'fast-check';

const integerFromEnv = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${name} must be an integer, got ${JSON.stringify(raw)}`);
  }
  return value;
};

export const PROPERTY_SEED = integerFromEnv('FC_SEED', 20261217);
export const PROPERTY_NUM_RUNS = integerFromEnv('FC_NUM_RUNS', 100);

fc.configureGlobal({
  seed: PROPERTY_SEED,
  numRuns: PROPERTY_NUM_RUNS,
});
