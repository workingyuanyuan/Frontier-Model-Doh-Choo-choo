import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as viewModel from '../lib/view-model';
import { productFixture } from '../test/fixture';
import { CostChart } from './cost-chart';
import { RadarChart } from './radar-chart';

afterEach(() => vi.restoreAllMocks());

describe('chart computation', () => {
  it('builds only the visible default cost dataset on initial render', () => {
    const defaultCurve = vi.spyOn(viewModel, 'buildWeightedCostCurve');
    const advancedSeries = vi.spyOn(viewModel, 'buildAdvancedCostSeries');
    const advancedOptions = vi.spyOn(
      viewModel,
      'buildAdvancedCostModelOptions',
    );

    const html = renderToStaticMarkup(
      createElement(CostChart, {
        defaultProduct: productFixture,
        advancedProduct: productFixture,
      }),
    );

    expect(defaultCurve).toHaveBeenCalledExactlyOnceWith(productFixture);
    expect(advancedSeries).not.toHaveBeenCalled();
    expect(advancedOptions).not.toHaveBeenCalled();
    expect(html).toContain('data-cost-mode="default"');
    expect(html).toContain('Show advanced effort curves');
  });

  it('offers the models not yet plotted in the editable radar', () => {
    const radar = (fixedProfileIds?: string[]) =>
      renderToStaticMarkup(
        createElement(RadarChart, { product: productFixture, fixedProfileIds }),
      );

    expect(radar()).toContain('data-add-model');
    expect(radar([productFixture.leaderboard[0]!.profileId])).not.toContain(
      'data-add-model',
    );
  });
});
