import { projectPresets } from './agent-surfaces';
import {
  loadProductVersion,
  type LoadedProductVersion,
} from './load-product-version';
import type { PresetProjection } from './preset-projection';

// Every preset page and file needs the projections of all presets, because
// they link to each other. Projecting them takes about half a CPU second, and
// a static build asked for it once per page. `loadProductVersion` returns the
// same frozen object until the files change, so its identity is the cache key.
let cached: {
  loaded: LoadedProductVersion;
  projections: readonly PresetProjection[];
} | null = null;

/** The current product's preset projections, computed once per process. */
export const loadPresetProjections = (): readonly PresetProjection[] => {
  const loaded = loadProductVersion();
  if (cached?.loaded !== loaded) {
    cached = {
      loaded,
      projections: projectPresets(loaded.product, loaded.benchmarkDimensions),
    };
  }
  return cached.projections;
};
