import { describe, expect, it } from 'vitest';

import { projectPresets } from './agent-surfaces';
import { loadProductVersion } from './load-product-version';
import { presetProjections } from './preset-projections';

describe('presetProjections', () => {
  it('projects a loaded product once, and again when another one is loaded', () => {
    const loaded = loadProductVersion();
    const projections = presetProjections(loaded);

    expect(projections).toEqual(
      projectPresets(loaded.product, loaded.benchmarkDimensions),
    );
    expect(presetProjections(loaded)).toBe(projections);

    // The same product version with an edited benchmark mapping.
    const remapped = {
      ...loaded,
      benchmarkDimensions: Object.fromEntries(
        Object.keys(loaded.benchmarkDimensions).map((id) => [
          id,
          'comprehension' as const,
        ]),
      ),
    };
    expect(presetProjections(remapped)).toEqual(
      projectPresets(remapped.product, remapped.benchmarkDimensions),
    );
    expect(presetProjections(remapped)).not.toEqual(projections);
  });
});
