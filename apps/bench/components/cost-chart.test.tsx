import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { AdvancedCostPlot, CostModelMenu, DefaultCostPlot } from './cost-chart';
import {
  COST_SOURCE_WEIGHTS,
  buildWeightedCostCurve,
  type AdvancedCostModelOption,
  type AdvancedCostSeries,
  type WeightedCostPoint,
} from '../lib/view-model';
import { productFixture } from '../test/fixture';

const SOURCE_COUNT = Object.keys(COST_SOURCE_WEIGHTS).length;

/** The data range each axis title carries: cost first, then score. */
const axisDomains = (html: string) => {
  const [cost, score] = [
    ...html.matchAll(/data-domain-min="([^"]+)" data-domain-max="([^"]+)"/g),
  ].map(([, min, max]) => [Number(min), Number(max)]);
  return { cost, score };
};

const sampleAdvancedSeries: AdvancedCostSeries[] = [
  {
    seriesId: 'anthropic-claude-fable-5',
    modelId: 'anthropic-claude-fable-5',
    providerId: 'anthropic',
    displayName: 'Claude Fable 5',
    points: [
      {
        profileId: 'anthropic-claude-fable-5-standard',
        modelId: 'anthropic-claude-fable-5',
        providerId: 'anthropic',
        displayName: 'Claude Fable 5 · standard',
        effort: 'standard',
        costIndex: 42.5,
        score: 85.6,
        isDefaultEffort: true,
        sources: [
          {
            sourceId: 'artificial-analysis',
            cost: 1.25,
            normalizedCost: 40.0,
            score: 82.0,
            scoreBasis: 'AA_INTELLIGENCE_INDEX',
            scoreBenchmarkId: 'artificial-analysis-intelligence-index',
            metricName: 'Cost per Intelligence Index task',
            sourceUrl: 'https://artificialanalysis.ai/models',
            benchmarkId: 'artificial-analysis-intelligence-index',
            evidenceIds: [],
          },
          {
            sourceId: 'deepswe',
            cost: 2.36,
            normalizedCost: 45.0,
            score: 85.6,
            scoreBasis: 'DEEPSWE_1_1',
            scoreBenchmarkId: 'deepswe-1-1',
            metricName: 'Mean agent task cost',
            sourceUrl: 'https://deepswe.datacurve.ai/',
            benchmarkId: 'deepswe',
            evidenceIds: [],
          },
          {
            sourceId: 'frontier-code',
            cost: 3.1,
            normalizedCost: 42.5,
            score: 89.2,
            scoreBasis: 'FRONTIER_CODE_2_0',
            scoreBenchmarkId: 'frontier-code-2-0',
            metricName: 'Mean rollout cost',
            sourceUrl: 'https://frontiercode.org/',
            benchmarkId: 'frontier-code',
            evidenceIds: [],
          },
          {
            sourceId: 'arc-prize',
            cost: 2.8,
            normalizedCost: 42.5,
            score: 85.6,
            scoreBasis: 'ARC_AGI',
            scoreBenchmarkId: 'arc-agi-2',
            metricName: 'Cost per task',
            sourceUrl: 'https://arcprize.org/leaderboard',
            benchmarkId: 'arc-agi-2',
            evidenceIds: [],
          },
        ],
      },
      {
        profileId: 'anthropic-claude-fable-5-high',
        modelId: 'anthropic-claude-fable-5',
        providerId: 'anthropic',
        displayName: 'Claude Fable 5 · high',
        effort: 'high',
        costIndex: 58.2,
        score: 89.2,
        isDefaultEffort: false,
        sources: [
          {
            sourceId: 'artificial-analysis',
            cost: 1.85,
            normalizedCost: 55.0,
            score: 86.0,
            scoreBasis: 'AA_INTELLIGENCE_INDEX',
            scoreBenchmarkId: 'artificial-analysis-intelligence-index',
            metricName: 'Cost per Intelligence Index task',
            sourceUrl: 'https://artificialanalysis.ai/models',
            benchmarkId: 'artificial-analysis-intelligence-index',
            evidenceIds: [],
          },
          {
            sourceId: 'deepswe',
            cost: 3.45,
            normalizedCost: 60.0,
            score: 89.2,
            scoreBasis: 'DEEPSWE_1_1',
            scoreBenchmarkId: 'deepswe-1-1',
            metricName: 'Mean agent task cost',
            sourceUrl: 'https://deepswe.datacurve.ai/',
            benchmarkId: 'deepswe',
            evidenceIds: [],
          },
          {
            sourceId: 'frontier-code',
            cost: 4.2,
            normalizedCost: 59.6,
            score: 92.4,
            scoreBasis: 'FRONTIER_CODE_2_0',
            scoreBenchmarkId: 'frontier-code-2-0',
            metricName: 'Mean rollout cost',
            sourceUrl: 'https://frontiercode.org/',
            benchmarkId: 'frontier-code',
            evidenceIds: [],
          },
          {
            sourceId: 'arc-prize',
            cost: 3.8,
            normalizedCost: 58.2,
            score: 89.2,
            scoreBasis: 'ARC_AGI',
            scoreBenchmarkId: 'arc-agi-2',
            metricName: 'Cost per task',
            sourceUrl: 'https://arcprize.org/leaderboard',
            benchmarkId: 'arc-agi-2',
            evidenceIds: [],
          },
        ],
      },
    ],
  },
];

const sampleAdvancedModelOptions: AdvancedCostModelOption[] = [
  {
    seriesId: 'anthropic-claude-fable-5',
    modelId: 'anthropic-claude-fable-5',
    providerId: 'anthropic',
    displayName: 'Claude Fable 5',
    efforts: [
      {
        profileId: 'anthropic-claude-fable-5-low',
        effort: 'low',
        isDefaultEffort: false,
        sourceIds: ['artificial-analysis', 'arc-prize'],
      },
      {
        profileId: 'anthropic-claude-fable-5-medium',
        effort: 'medium',
        isDefaultEffort: false,
        sourceIds: ['artificial-analysis', 'arc-prize'],
      },
      {
        profileId: 'anthropic-claude-fable-5-high',
        effort: 'high',
        isDefaultEffort: false,
        sourceIds: ['artificial-analysis', 'arc-prize'],
      },
      {
        profileId: 'anthropic-claude-fable-5-max',
        effort: 'max',
        isDefaultEffort: false,
        sourceIds: ['artificial-analysis', 'arc-prize'],
      },
      {
        profileId: 'anthropic-claude-fable-5-standard',
        effort: 'default',
        isDefaultEffort: true,
        sourceIds: [],
      },
    ],
  },
];

describe('CostChart Dynamic Scaling and Hover Cards (Tasks J3 & K1)', () => {
  const defaultPoints = buildWeightedCostCurve(productFixture);

  it.each([
    {
      plot: 'default',
      element: createElement(DefaultCostPlot, { points: defaultPoints }),
      point:
        /<circle class="cost-point[^>]*tabindex="0"[^>]*aria-label="GPT-5\.6 Sol · max\. Overall Score 88\.1\. Weighted normalized task cost 50\.0\./,
    },
    {
      plot: 'advanced',
      element: createElement(AdvancedCostPlot, {
        series: sampleAdvancedSeries,
      }),
      point:
        /<circle class="advanced-cost-point[^>]*tabindex="0"[^>]*aria-label="Claude Fable 5 · standard\. 4-source mean score 85\.6\. Weighted normalized task cost 42\.5\."/,
    },
  ])(
    'labels each focusable point of the $plot plot, without a native <title> or an open hover card',
    ({ element, point }) => {
      const html = renderToStaticMarkup(element);
      expect(html).toMatch(point);
      expect(html).not.toContain('<title>');
      expect(html).not.toContain('cost-hover-card');
    },
  );

  it.each([
    {
      plot: 'default',
      element: createElement(DefaultCostPlot, {
        points: [
          { ...defaultPoints[0]!, normalizedCost: 18.2, performance: 61.2 },
          {
            ...defaultPoints[0]!,
            modelId: 'model-b',
            normalizedCost: 92.5,
            performance: 72.8,
          },
        ],
      }),
      label:
        'Overall Score (60–75) versus weighted normalized task cost (0–100)',
      score: [60, 75],
      cost: [0, 100],
    },
    {
      plot: 'advanced',
      element: createElement(AdvancedCostPlot, {
        series: sampleAdvancedSeries,
      }),
      label:
        '4-source mean score (85–90) versus weighted normalized task cost index (40–60)',
      score: [85, 90],
      cost: [40, 60],
    },
  ])(
    'renders axis titles and SVG aria-label of the $plot plot with the plotted data range',
    ({ element, label, score, cost }) => {
      const html = renderToStaticMarkup(element);
      expect(html).toContain(`aria-label="${label}`);
      expect(axisDomains(html)).toEqual({ cost, score });
      expect(html).toContain('← lower is better');
    },
  );

  describe('DefaultCostPlot', () => {
    it('discloses the source count and each source score basis (N11)', () => {
      const [first] = defaultPoints;
      const point: WeightedCostPoint = {
        ...first!,
        sourceCount: 2,
        sourceCosts: [
          {
            ...first!.sourceCosts[0]!,
            sourceId: 'artificial-analysis',
            sourceScore: 61.2,
            scoreBasis: 'AA_INTELLIGENCE_INDEX',
            scoreBenchmarkId: 'artificial-analysis-intelligence-index',
          },
          {
            ...first!.sourceCosts[0]!,
            sourceId: 'livebench',
            sourceScore: null,
            scoreBasis: 'NONE',
            scoreBenchmarkId: null,
          },
        ],
      };
      const html = renderToStaticMarkup(
        createElement(DefaultCostPlot, {
          points: [point],
        }),
      );

      // How many of the weighted sources actually placed this point.
      expect(html).toContain(`2 of ${SOURCE_COUNT}`);
      // What each of them contributed, named rather than averaged.
      expect(html).toContain('Intelligence Index 61.2');
      expect(html).toContain(
        '<td class="is-cost-only">cost only, no pairable score</td>',
      );
    });

    it('renders hover card with all metrics when a point is active (hover / focus)', () => {
      const targetPoint = defaultPoints[0]!;
      const html = renderToStaticMarkup(
        createElement(DefaultCostPlot, {
          points: defaultPoints,
          selectedProfileId: 'openai-gpt-5-6-sol-max',
          initialActivePoint: targetPoint,
        }),
      );

      // The same costs are in the source table below the chart.
      const card = html.slice(
        html.indexOf('cost-hover-card'),
        html.indexOf('<details'),
      );
      expect(card).toContain(targetPoint.displayName);
      expect(card).toContain(targetPoint.performance.toFixed(1));
      expect(card).toContain(targetPoint.normalizedCost.toFixed(1));
      for (const source of targetPoint.sourceCosts) {
        expect(card).toContain(`(${source.profileId})`);
        expect(card).toContain(`$${source.cost.toFixed(3)}`);
      }
    });

    it('positions and flips hover card correctly near edges with dynamic domain', () => {
      const originPoint: WeightedCostPoint = {
        modelId: 'test-origin-model',
        profileId: 'test-origin-profile',
        providerId: 'openai',
        displayName: 'Origin Model',
        normalizedCost: 10,
        performance: 10,
        sourceCosts: [],
        sourceCount: 1,
        sourceWeight: 0.25,
        selectedProfileIds: ['test-origin-profile'],
      };
      const rightEdgePoint: WeightedCostPoint = {
        modelId: 'test-edge-model',
        profileId: 'test-edge-profile',
        providerId: 'openai',
        displayName: 'Edge Model',
        normalizedCost: 95, // Near right edge: x > 340
        performance: 95, // Near top edge: y < 110
        sourceCosts: [],
        sourceCount: 1,
        sourceWeight: 0.25,
        selectedProfileIds: ['test-edge-profile'],
      };

      const html = renderToStaticMarkup(
        createElement(DefaultCostPlot, {
          points: [originPoint, rightEdgePoint],
          selectedProfileId: 'test-edge-profile',
          initialActivePoint: rightEdgePoint,
        }),
      );

      // Card flips left and down near top-right edge
      expect(html).toContain('translate(calc(-100% - 12px), 6px)');
    });
  });

  describe('AdvancedCostPlot', () => {
    it('renders hover card with all metrics and source breakdown when an advanced point is active (hover / focus)', () => {
      const firstSeries = sampleAdvancedSeries[0]!;
      const firstPoint = firstSeries.points[0]!;

      const html = renderToStaticMarkup(
        createElement(AdvancedCostPlot, {
          series: sampleAdvancedSeries,
          selectedProfileId: 'anthropic-claude-fable-5-standard',
          initialActivePoint: { series: firstSeries, point: firstPoint },
        }),
      );

      const card = html.slice(html.indexOf('cost-hover-card'));
      expect(card).toContain(firstSeries.displayName);
      expect(card).toContain('default effort');
      expect(card).toContain(firstPoint.score.toFixed(1));
      expect(card).toContain(firstPoint.costIndex.toFixed(1));
      expect(card).toContain('Artificial Analysis</a>:');
      expect(card).toContain('<span>score 82.0</span><span>$1.250</span>');
      expect(card).toContain('Frontier Code</a>:');
      expect(card).toContain('<span>score 89.2</span><span>$3.100</span>');
      expect(card).toContain('ARC Prize</a>:');
      expect(card).toContain('<span>score 85.6</span><span>$2.800</span>');
    });

    it('rebinds an active tooltip to the latest source aggregation', () => {
      const previousSeries = sampleAdvancedSeries[0]!;
      const previousPoint = previousSeries.points[1]!;
      const currentPoint = {
        ...previousPoint,
        costIndex: 51.25,
        score: 87.4,
        sources: previousPoint.sources.filter(
          ({ sourceId }) => sourceId !== 'arc-prize',
        ),
      };
      const currentSeries = [{ ...previousSeries, points: [currentPoint] }];

      const html = renderToStaticMarkup(
        createElement(AdvancedCostPlot, {
          series: currentSeries,
          selectedSourceCount: 3,
          initialActivePoint: {
            series: previousSeries,
            point: previousPoint,
          },
        }),
      );

      expect(html).toContain('<tspan>3-source mean score </tspan>');
      expect(html).toContain('higher is better');
      expect(html).toContain('87.4');
      expect(html).not.toContain('ARC Prize</a>:');
    });

    it('renders the complete effort ladder and disables profiles outside the current source intersection', () => {
      const renderMenu = (open: boolean) =>
        renderToStaticMarkup(
          createElement(CostModelMenu, {
            advanced: true,
            open,
            menuId: 'test-model-menu',
            points: [],
            series: sampleAdvancedSeries,
            modelOptions: sampleAdvancedModelOptions,
            selectedProfileId: null,
            hiddenProfileIds: new Set<string>(),
            onToggleOpen: () => undefined,
            onToggleSelect: () => undefined,
            onUpdateHiddenProfileIds: () => undefined,
            onResetHiddenProfileIds: () => undefined,
          }),
        );

      const closed = renderMenu(false);
      expect(closed).toContain(
        'aria-expanded="false" aria-controls="test-model-menu"',
      );
      expect(closed).toContain(
        '<div id="test-model-menu" class="cost-model-overflow-menu" hidden=""></div>',
      );

      const html = renderMenu(true);
      expect(html).toContain('2/5');
      expect(html).toContain('for="series-toggle-anthropic-claude-fable-5"');
      expect(html).toContain('aria-label="Claude Fable 5 effort profiles"');
      expect(html).toContain(
        'data-profile-id="anthropic-claude-fable-5-low" aria-pressed="false" disabled=""',
      );
      expect(html).toContain(
        'data-profile-id="anthropic-claude-fable-5-high" aria-pressed="true"',
      );
      expect(html).toContain('>default</button>');
    });

    it('names the missing source of a model the selected sources exclude', () => {
      const html = renderToStaticMarkup(
        createElement(CostModelMenu, {
          advanced: true,
          open: true,
          menuId: 'test-model-menu',
          points: [],
          series: [],
          modelOptions: sampleAdvancedModelOptions,
          selectedProfileId: null,
          hiddenProfileIds: new Set<string>(),
          selectedSourceIds: ['artificial-analysis', 'deepswe'],
          onToggleOpen: () => undefined,
          onToggleSelect: () => undefined,
          onUpdateHiddenProfileIds: () => undefined,
          onResetHiddenProfileIds: () => undefined,
          onUseInLeaderboard: () => undefined,
        }),
      );

      expect(html).toContain(
        '<span class="cost-model-missing-source" data-source-id="deepswe" aria-label="Missing DeepSWE">DeepSWE</span>',
      );
      expect(html).not.toContain('aria-label="Missing Artificial Analysis"');
      expect(html).toContain('Claude Fable 5 low is missing DeepSWE');
      // Nothing is visible, so there is nothing to hand to the leaderboard.
      expect(html).toMatch(
        /<button type="button" disabled="">Use in Leaderboard/,
      );
      // Laid out like the Search Models picker: primary action, then Select
      // all, Clear and Default.
      expect(html).toMatch(
        /class="picker-actions cost-model-menu-actions"><button[^>]*>Use in Leaderboard<\/button><button[^>]*>Select all<\/button><button[^>]*>Clear<\/button><button[^>]*>Default<\/button>/,
      );
    });

    it('recalculates X and Y domains and excludes points when a series is hidden', () => {
      const [first] = sampleAdvancedSeries;
      const series: AdvancedCostSeries[] = [
        first!,
        {
          ...first!,
          seriesId: 'openai-gpt-5-6-sol',
          modelId: 'openai-gpt-5-6-sol',
          points: [
            {
              ...first!.points[0]!,
              profileId: 'openai-gpt-5-6-sol-high',
              modelId: 'openai-gpt-5-6-sol',
              costIndex: 85,
              score: 95,
            },
          ],
        },
      ];
      const plot = (hidden: string[]) =>
        renderToStaticMarkup(
          createElement(AdvancedCostPlot, {
            series,
            hiddenProfileIds: new Set(hidden),
          }),
        );

      const all = plot([]);
      expect(all).toContain('openai-gpt-5-6-sol-high');
      expect(axisDomains(all)).toEqual({ cost: [40, 90], score: [85, 95] });

      const filtered = plot(['openai-gpt-5-6-sol-high']);
      expect(filtered).not.toContain('openai-gpt-5-6-sol-high');
      expect(axisDomains(filtered)).toEqual({
        cost: [40, 60],
        score: [85, 90],
      });
    });

    it('renders plot empty state and preserves valid axes when all series are hidden', () => {
      const html = renderToStaticMarkup(
        createElement(AdvancedCostPlot, {
          series: sampleAdvancedSeries,
          hiddenProfileIds: new Set(
            sampleAdvancedSeries[0]!.points.map(({ profileId }) => profileId),
          ),
        }),
      );

      expect(html).toContain('All efforts hidden');
      expect(axisDomains(html)).toEqual({ cost: [0, 100], score: [0, 100] });
    });
  });
});
