import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Dashboard } from './dashboard';
import { RadarChart } from './radar-chart';
import { getActiveDimensionIds } from '../lib/ui-contract';
import { COST_SOURCE_WEIGHTS } from '../lib/view-model';
import { productFixture } from '../test/fixture';

const benchmarkDimensions = {
  'terminal-bench-2-1': 'coding',
  frontiermath: 'reasoning',
} as const;

/**
 * The dashboard resolves its scores from `presets`, so a test that rewrites
 * rows has to rewrite them where the component reads them, not only on the
 * convenience `leaderboard` alias.
 */
const withLeaderboard = (
  product: typeof productFixture,
  leaderboard: typeof productFixture.leaderboard,
): typeof productFixture => ({
  ...product,
  leaderboard,
  activePreset: { ...product.activePreset, leaderboard },
  presets: product.presets.map((preset) =>
    preset.id === product.activePreset.id ? { ...preset, leaderboard } : preset,
  ),
});

const dashboard = (product = productFixture) =>
  createElement(Dashboard, {
    product,
    benchmarkDimensions,
  });

describe('Dashboard Redesign', () => {
  it('places each dashboard eyebrow immediately outside and above its section', () => {
    const html = renderToStaticMarkup(dashboard());

    expect(html).toMatch(
      /<p class="eyebrow section-eyebrow">Representative profiles<\/p><section class="panel leaderboard-panel"/,
    );
    expect(html).toMatch(
      /<p class="eyebrow section-eyebrow">Capability profile<\/p><section class="panel chart-panel"/,
    );
    expect(html).toMatch(
      /<p class="eyebrow section-eyebrow">Price efficiency<\/p><section class="panel chart-panel cost-panel"/,
    );
  });

  it('renders an icon-only theme control before Developer mode', () => {
    const html = renderToStaticMarkup(dashboard());
    const header = html.slice(
      html.indexOf('<header'),
      html.indexOf('</header>'),
    );

    expect(header).toContain('role="group" aria-label="Theme"');
    expect(header).toContain('aria-label="Light theme"');
    expect(header).toContain('aria-label="Dark theme"');
    expect(header).toContain('aria-label="Auto theme"');
    expect(header).toContain('aria-label="Light theme" aria-pressed="true"');
    expect(header.indexOf('aria-label="Theme"')).toBeLessThan(
      header.indexOf('aria-label="Developer mode"'),
    );
  });

  it('separates the model picker label from its count in plain text', () => {
    const html = renderToStaticMarkup(dashboard());
    expect(html.replace(/<[^>]*>/g, '')).toContain('Search Models 1 selected');
  });

  it('shows the source-weight note once, only in developer mode', () => {
    const weightNote = `Source weights: ${(
      100 / Object.keys(COST_SOURCE_WEIGHTS).length
    ).toFixed(1)}% each.`;
    expect(renderToStaticMarkup(dashboard())).not.toContain(weightNote);
    expect(
      renderToStaticMarkup(
        createElement(Dashboard, {
          product: productFixture,
          benchmarkDimensions,
          initialDeveloperMode: true,
        }),
      ).split(weightNote),
    ).toHaveLength(2);
  });

  it('draws one radar axis per scored dimension', () => {
    const html = renderToStaticMarkup(dashboard());
    const dimensionIds = getActiveDimensionIds(productFixture.leaderboard);

    // The capability dimensions, then Economy from the cost data.
    expect(html.match(/class="radar-axis"/g)).toHaveLength(
      dimensionIds.length + 1,
    );
  });

  it('discloses partial-coverage profiles in developer mode, without a score or a rank (R19)', () => {
    expect(renderToStaticMarkup(dashboard())).not.toContain(
      'data-partial-coverage',
    );

    const html = renderToStaticMarkup(
      createElement(Dashboard, {
        product: productFixture,
        benchmarkDimensions,
        initialDeveloperMode: true,
      }),
    );

    expect(html).toContain('data-partial-coverage');
    expect(html).toContain('data-partial-coverage-count="1"');
    expect(html).toContain(
      'data-partial-coverage-row="anthropic-claude-fable-5-standard"',
    );
    expect(html).toContain('data-missing-dimension="language"');

    const panel = html.slice(
      html.indexOf('data-partial-coverage'),
      html.indexOf('data-developer-models'),
    );
    expect(panel).not.toContain('Overall');
    expect(panel).not.toContain('Rank');
  });

  it('keeps default cost data scoped to the complete display-set projection', () => {
    const html = renderToStaticMarkup(dashboard());

    // Claude Fable 5 is present in the full fixture but lacks the display-set
    // terminal-bench cell, so it belongs only in developer-mode diagnostics.
    expect(html).not.toContain('Claude Fable 5');
  });

  it('publishes cost source contributions without developer mode', () => {
    expect(renderToStaticMarkup(dashboard())).toContain('Source breakdown');
  });

  it('makes every Leaderboard column a sort control', () => {
    const html = renderToStaticMarkup(dashboard());
    const leaderboardSorts = html.match(/data-leaderboard-sort/g) ?? [];

    expect(leaderboardSorts.length).toBe(9);
    expect(html).toContain('Sort by ECO');
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain('Sort by Model');
  });

  it('omits an axis that has no available score in the radar selection', () => {
    const incompleteProduct = withLeaderboard(productFixture, [
      {
        ...productFixture.leaderboard[0]!,
        dimensions: productFixture.leaderboard[0]!.dimensions.map((d) =>
          d.dimension === 'language' ? { ...d, score: null } : d,
        ),
      },
    ]);
    const html = renderToStaticMarkup(
      createElement(RadarChart, {
        product: incompleteProduct,
        comparisonProduct: incompleteProduct,
      }),
    );

    expect(html.match(/class="radar-axis"/g)).toHaveLength(4);
    expect(html).not.toContain('LNG: N/A');
    expect(html).not.toContain('>LNG </text>');
    expect(html).toContain('<polygon class="radar-area');
    expect(html.match(/class="radar-point/g)).toHaveLength(4);
  });

  it('renders exactly one series in radar chart by default and it is the Overall rank 1 model', () => {
    const html = renderToStaticMarkup(dashboard());
    const chips = html.match(/class="legend-chip /g) ?? [];
    expect(chips).toHaveLength(1);
    expect(html).toContain('Remove GPT-5.6 Sol · max from radar chart');
  });

  it('removes the closed picker dialog from the accessibility tree', () => {
    const html = renderToStaticMarkup(dashboard());
    expect(html).not.toContain('role="dialog"');
  });

  it('filters an incomplete alternative profile and keeps N/A out of main markup', () => {
    const adversarialProduct = withLeaderboard(
      productFixture,
      productFixture.leaderboard.map((row) =>
        row.profileId === 'openai-gpt-5-6-sol-high'
          ? {
              ...row,
              dimensions: row.dimensions.map((dimension, index) =>
                index === row.dimensions.length - 1
                  ? { ...dimension, score: null, componentCount: 0 }
                  : dimension,
              ),
            }
          : row,
      ),
    );
    const html = renderToStaticMarkup(dashboard(adversarialProduct));

    expect(html).not.toContain('GPT-5.6 Sol · high');
    expect(html).not.toContain('value="openai-gpt-5-6-sol-high"');
    const mainMarkup = html.slice(0, html.indexOf('Six Dimensions'));
    expect(mainMarkup).not.toContain('N/A');
  });
});
