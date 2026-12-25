import { projectPresets } from './agent-surfaces';
import type { LoadedProductVersion } from './load-product-version';
import type { PresetProjection } from './preset-projection';

// Every preset page and file needs the projections of all presets, because
// they link to each other. Projecting them takes about half a CPU second, and
// a static build asked for it once per page. `loadProductVersion` returns the
// same frozen object until the files change, so its identity is the cache key.
let cached: {
  loaded: LoadedProductVersion;
  projections: readonly PresetProjection[];
} | null = null;

/**
 * The preset projections of a loaded product, computed again only when a
 * different product is passed. Callers share the result: do not modify it.
 */
export const presetProjections = (
  loaded: LoadedProductVersion,
): readonly PresetProjection[] => {
  if (cached?.loaded !== loaded) {
    cached = {
      loaded,
      projections: projectPresets(loaded.product, loaded.benchmarkDimensions),
    };
  }
  return cached.projections;
};
