import { describe, expect, it } from 'vitest';

import { projectPresets } from './agent-surfaces';
import { loadPresetProjections } from './load-preset-projections';
import { loadProductVersion } from './load-product-version';

describe('loadPresetProjections', () => {
  it('projects the loaded product once and returns that result again', () => {
    const { benchmarkDimensions, product } = loadProductVersion();

    const projections = loadPresetProjections();

    expect(projections).toEqual(projectPresets(product, benchmarkDimensions));
    expect(loadPresetProjections()).toBe(projections);
  });
});
