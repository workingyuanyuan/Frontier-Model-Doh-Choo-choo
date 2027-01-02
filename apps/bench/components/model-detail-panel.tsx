import type {
  DimensionId,
  ModelProfile,
  ProductEvidence,
} from '@llm-bench/benchmark-data';
import { useEffect, useMemo, useState } from 'react';

import type {
  DashboardEvidence,
  DashboardProduct,
} from '../lib/dashboard-data';
import {
  loadProfileEvidence,
  pickEvidenceByBenchmark,
  profileEvidenceKey,
} from '../lib/profile-evidence';

import {
  UI_DIMENSION_ABBREVIATIONS,
  UI_DIMENSION_IDS,
  UI_DIMENSION_NAMES,
  getActiveDimensionIds,
} from '../lib/ui-contract';
import { getProfileDisplayName, type ProductPreset } from '../lib/view-model';

export interface ModelDetailPanelProps {
  profile: ModelProfile;
  product: DashboardProduct;
  benchmarkDimensions: Record<string, DimensionId>;
  selectedResult?:
    | {
        overallScore?: number | null;
        dimensions: Array<{
          dimension: DimensionId;
          score: number | null;
        }>;
        evidenceResultIds?: string[];
      }
    | undefined;
  preset?: ProductPreset | null | undefined;
  activeDimensionIds?: readonly DimensionId[] | undefined;
  /**
   * Show measurements the preset does not score. Off by default: a benchmark
   * that does not contribute to the number above it does not belong on the
   * main screen, and retained evidence is a developer-mode concern.
   */
  developerMode?: boolean | undefined;
  /** Off where the surrounding row already names the profile. */
  showHeading?: boolean | undefined;
}

const BENCHMARK_DISPLAY_NAMES: Record<string, string> = {
  'aa-3d-v2': 'AA-3D v2 (site estimate)',
  'aa-lcr': 'AA-LCR',
  'aa-omniscience': 'AA-Omniscience',
  'arc-agi-2': 'ARC-AGI 2',
  chartography: 'Chartography',
  'complex-constraints': 'ComplexConstraints',
  'enterprisebench-corecraft': 'EnterpriseBench: CoreCraft',
  'riemann-bench': 'Riemann-bench',
  'dayjob-finance': 'DAYJOB: Finance',
  'dayjob-healthcare': 'DAYJOB: Healthcare',
  'dayjob-tax': 'DAYJOB: Tax',
  'dayjob-law': 'DAYJOB: Law',
  'dayjob-accounting': 'DAYJOB: Accounting',
  'autoform-hard': 'Autoform-Hard',
  'cua-bench-work': 'CUA-bench Work',
  salesbench: 'SalesBench',
  'gdp-xlsx': 'GDP.xlsx',
  'cursorbench-4': 'CursorBench 4.0',
  critpt: 'CritPt',
  'critpt-v2': 'CritPt v2',
  frontierphysics: 'FrontierPhysics',
  'ai4sci-bench': 'AI4Sci-Bench',
  'gpqa-diamond': 'GPQA Diamond',
  'humanitys-last-exam': 'Humanity’s Last Exam',
  'hle-diamond': 'HLE-Diamond',
  scicode: 'SciCode',
  'tau3-banking': 'τ³ Banking',
  'terminal-bench-2-1': 'Terminal-Bench 2.1',
  'terminal-bench-4-0': 'Terminal-Bench 4.0',
  'terminal-bench-4-1': 'Terminal-Bench 4.1',
  'terminal-bench-science': 'Terminal-Bench-Science 0.1',
  'livebench-reasoning': 'LiveBench Reasoning',
  'livebench-mathematics': 'LiveBench Mathematics',
  'livebench-language': 'LiveBench Language',
  'livebench-instruction-following': 'LiveBench Instruction Following',
  'livebench-long-agentic': 'LiveBench Long Agentic',
  'livebench-coding': 'LiveBench Coding',
  'livebench-browser': 'LiveBench Browser',
  'livebench-data-analysis': 'LiveBench Data Analysis',
  'livebench-research': 'LiveBench Research',
  'livebench-design': 'LiveBench Design',
  'deepswe-1-1': 'DeepSWE 1.1',
  biobasicsbench: 'BioBasicsBench',
  maxxbench: 'MaxxBench',
  gdpx: 'GDPx',
  'deeprsi-v1-1': 'DeepRSI v1.1 (site estimate)',
  'scale-agentic-co': 'Enterprise Atlas: Agentic Co',
  websitebench: 'WebsiteBench',
  'swe-marathon-1-2': 'SWE-Marathon v1.2',
  'frontiercs-2': 'FrontierCS 2',
  'mlcr-aa': 'MLCR-AA',
  'code-migration-v1-1': 'Code Migration v1.1',
  'finance-agent-v2-1': 'Finance Agent v2.1',
  'emb-v1-1': 'Excel Modeling Benchmark v1.1',
  'cwe-bench-v2': 'CWE-bench v2',
  mka: 'MKA',
  a2j: 'Access to Justice',
  'swe-atlas': 'SWE Atlas 1.1',
  'gbench-agentic-coding': 'GBENCH Agentic Coding',
  'rsi-bench': 'RSI Bench',
  'frontier-code-1-1': 'Frontier Code 1.1',
  'frontier-code-2-0': 'Frontier Code 2.0',
  'frontier-swe-v2': 'FrontierSWE V2',
  'math-level-5': 'MATH Level 5',
  aime: 'AIME',
  frontiermath: 'FrontierMath (v1)',
  'frontiermath-tier-4': 'FrontierMath Tier 4 (v1)',
  'frontiermath-v2': 'FrontierMath v2',
  'frontiermath-tier-4-v2': 'FrontierMath Tier 4 v2',
  'vibe-code-bench': 'Vibe Code Bench (v1.1)',
  'vibe-code-bench-v1-1-1': 'Vibe Code Bench v1.1.1',
  'vibe-code-bench-1-100-v1-1': 'Vibe Code Bench 1-100 v1.1',
  'swe-bench': 'SWE-bench',
  'simpleqa-verified': 'SimpleQA Verified',
  'chess-puzzles': 'Chess Puzzles',
  'mystery-game-puzzles': 'Mystery Game Puzzles',
  'furniture-assembly': 'Furniture Assembly',
  'ebr-bench-before-practice': 'EBR-bench (before practice)',
  'aa-briefcase': 'AA-Briefcase',
  'aa-calendarbench': 'AA-CalendarBench',
  'atlas-finance-aa': 'ATLAS-Finance-AA',
  'apex-agents': 'APEX-Agents',
  'gdpval-aa': 'GDPval-AA',
  'gdp-pdf': 'GDP.pdf',
  ifbench: 'IFBench',
  automationbench: 'AutomationBench 1.0',
  'automationbench-1-5': 'AutomationBench 1.5',
  'agents-last-exam': "Agents' Last Exam 1.1",
  'agents-last-exam-1-5': "Agents' Last Exam 1.5",
};

export const getSourceDisplayName = (sourceId: string): string => {
  switch (sourceId) {
    case 'websitebench':
      return 'WebsiteBench';
    case 'swe-marathon':
      return 'SWE-Marathon';
    case 'aa-deeprsi':
    case 'artificial-analysis':
      return 'AA';
    case 'deepswe':
      return 'DeepSWE';
    case 'livebench':
      return 'LiveBench';
    case 'frontier-code':
      return 'Frontier Code';
    case 'frontier-swe':
      return 'FrontierSWE';
    case 'surge-chartography':
    case 'surge-complex-constraints':
    case 'surge-corecraft':
    case 'surge-riemann':
    case 'surge-dayjob-finance':
    case 'surge-dayjob-healthcare':
    case 'surge-dayjob-tax':
    case 'surge-dayjob-law':
    case 'surge-dayjob-accounting':
    case 'surge-gdp-xlsx':
      return 'Surge AI';
    case 'openai-releases':
      return 'OpenAI (vendor)';
    case 'anthropic-releases':
      return 'Anthropic (vendor)';
    case 'xai-releases':
      return 'xAI (vendor)';
    case 'google-releases':
      return 'Google (vendor)';
    case 'epoch-ai':
      return 'Epoch AI';
    case 'zapier-automationbench':
      return 'zapier';
    case 'agents-last-exam':
      return "Agents' Last Exam";
    case 'cwe-bench':
      return 'CWE-bench';
    case 'terminal-bench':
      return 'Terminal-Bench';
    case 'scale-agentic-co':
    case 'scale-ai4sci-bench':
      return 'Scale AI';
    default:
      return sourceId;
  }
};

export const getBenchmarkDisplayName = (
  benchmarkId: string,
  evidence?: DashboardEvidence,
): string => {
  if (BENCHMARK_DISPLAY_NAMES[benchmarkId]) {
    return BENCHMARK_DISPLAY_NAMES[benchmarkId];
  }
  if (evidence?.metric.name && evidence.metric.name !== 'category-average') {
    return evidence.metric.name;
  }
  return benchmarkId;
};

/**
 * Names for benchmarks a profile has no row for: another profile's evidence
 * still carries the metric name the fallback above needs.
 */
export const buildBenchmarkNameLookup = (
  evidence: readonly DashboardEvidence[],
): ((benchmarkId: string) => string) => {
  const byBenchmark = new Map(evidence.map((row) => [row.benchmarkId, row]));
  return (benchmarkId) =>
    getBenchmarkDisplayName(benchmarkId, byBenchmark.get(benchmarkId));
};

const formatScore = (val: number | null | undefined): string => {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return '—';
  }
  return val.toFixed(1);
};

export function ModelDetailPanel({
  profile,
  product,
  benchmarkDimensions,
  selectedResult,
  preset,
  activeDimensionIds,
  developerMode = false,
  showHeading = true,
}: ModelDetailPanelProps) {
  const [openProvenanceId, setOpenProvenanceId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [details, setDetails] = useState<{
    key: string;
    status: 'loading' | 'ready' | 'error';
    evidence?: ProductEvidence[];
  } | null>(null);
  const needsDetails = Boolean(product.evidenceDetails);
  const detailsKey = profileEvidenceKey(product.versionId, profile.id);

  useEffect(() => {
    if (!needsDetails) return;
    let active = true;
    setDetails({ key: detailsKey, status: 'loading' });
    const expectedEvidenceIds = product.evidence
      .filter(
        (row) =>
          row.inclusion === 'INCLUDED' && row.model.profileId === profile.id,
      )
      .map((row) => row.id);
    loadProfileEvidence(
      product.versionId,
      profile.id,
      expectedEvidenceIds,
    ).then(
      ({ evidence }) => {
        if (active) setDetails({ key: detailsKey, status: 'ready', evidence });
      },
      () => {
        if (active) setDetails({ key: detailsKey, status: 'error' });
      },
    );
    return () => {
      active = false;
    };
  }, [
    detailsKey,
    needsDetails,
    product.versionId,
    product.evidence,
    profile.id,
    retryCount,
  ]);

  // Gate data by the current key during render as well as cancelling effects:
  // a new profile can render before its effect has cleared the previous state.
  const currentDetails = details?.key === detailsKey ? details : null;
  const detailsStatus = needsDetails
    ? (currentDetails?.status ?? 'loading')
    : 'ready';
  const detailedEvidenceById = useMemo(
    () =>
      new Map(
        (needsDetails
          ? (currentDetails?.evidence ?? [])
          : (product.evidence as ProductEvidence[])
        ).map((evidence) => [evidence.id, evidence]),
      ),
    [needsDetails, currentDetails?.evidence, product.evidence],
  );

  const profileEvidence = useMemo(() => {
    return product.evidence.filter(
      (e) =>
        e.inclusion === 'INCLUDED' &&
        e.model.profileId === profile.id &&
        e.normalizedScore !== null,
    );
  }, [product.evidence, profile.id]);

  const evidenceByBenchmark = useMemo(
    () =>
      pickEvidenceByBenchmark(
        profileEvidence,
        selectedResult?.evidenceResultIds ?? [],
      ),
    [profileEvidence, selectedResult?.evidenceResultIds],
  );

  const dimensionScoreMap = useMemo(() => {
    const map = new Map<DimensionId, number | null>();
    selectedResult?.dimensions.forEach((d) => {
      map.set(d.dimension, d.score);
    });
    return map;
  }, [selectedResult]);

  const scoringBasisIds = useMemo(
    () =>
      new Set(preset ? preset.benchmarkIds : Object.keys(benchmarkDimensions)),
    [benchmarkDimensions, preset],
  );

  const benchmarksByDimension = useMemo(() => {
    const map = new Map<DimensionId, string[]>();
    UI_DIMENSION_IDS.forEach((dim) => {
      map.set(dim, []);
    });

    const activeBenchmarkIds = preset
      ? [...preset.benchmarkIds]
      : Object.keys(benchmarkDimensions);

    // Measurements outside the preset appear in developer mode only, appended
    // after the preset's own and marked as not counted. On the main screen they
    // are omitted entirely: rendering them made a dimension card show two
    // children under a score computed from one, which is arithmetic no reader
    // can follow. Ruling R1: the preset is the scoring basis, and R17 says the
    // main screen shows only what is in it.
    if (developerMode) {
      profileEvidence.forEach((e) => {
        if (!activeBenchmarkIds.includes(e.benchmarkId)) {
          activeBenchmarkIds.push(e.benchmarkId);
        }
      });
    }

    activeBenchmarkIds.forEach((bmId) => {
      const dim = benchmarkDimensions[bmId];
      if (dim && map.has(dim)) {
        const list = map.get(dim)!;
        if (!list.includes(bmId)) {
          list.push(bmId);
        }
      }
    });

    return map;
  }, [benchmarkDimensions, developerMode, preset, profileEvidence]);

  const benchmarkName = useMemo(
    () => buildBenchmarkNameLookup(product.evidence),
    [product.evidence],
  );

  const modelDisplayName = getProfileDisplayName(profile);
  const dimensionIds =
    activeDimensionIds ??
    getActiveDimensionIds(selectedResult ? [selectedResult] : []);
  const displayedDimensionIds = developerMode
    ? UI_DIMENSION_IDS.filter(
        (dimension) =>
          dimensionIds.includes(dimension) ||
          (benchmarksByDimension.get(dimension)?.length ?? 0) > 0,
      )
    : dimensionIds;
  const overallText =
    selectedResult?.overallScore !== null &&
    selectedResult?.overallScore !== undefined
      ? `Overall ${selectedResult.overallScore.toFixed(1)}`
      : 'Overall —';

  const toggleProvenance = (id: string) => {
    setOpenProvenanceId((current) => (current === id ? null : id));
  };

  const titleId = `model-detail-title-${profile.id}`;

  const renderBenchmarkItems = (ids: string[]) =>
    ids.map((bmId, idx) => {
      const evidence = evidenceByBenchmark.get(bmId);
      const detailedEvidence = evidence
        ? detailedEvidenceById.get(evidence.id)
        : undefined;
      const isLast = idx === ids.length - 1;
      const treePrefix = isLast ? '└ ' : '├ ';
      const bmName = evidence
        ? getBenchmarkDisplayName(bmId, evidence)
        : benchmarkName(bmId);
      const sourceName = evidence
        ? getSourceDisplayName(evidence.sourceId)
        : null;
      const scoreText = evidence ? formatScore(evidence.normalizedScore) : '—';
      const provKey = `${detailsKey}:${bmId}`;
      const isProvOpen = openProvenanceId === provKey;
      const isScored = scoringBasisIds.has(bmId);

      return (
        <li
          key={bmId}
          className={`dimension-benchmark-item ${
            evidence ? 'has-score' : 'is-missing'
          }${isScored ? '' : ' is-outside-basis'}`}
          data-benchmark-id={bmId}
          data-outside-basis={isScored ? undefined : 'true'}
        >
          <div className="benchmark-row-main">
            <span className="tree-branch" aria-hidden="true">
              {treePrefix}
            </span>
            <span className="benchmark-label">
              <span className="benchmark-name">
                {evidence ? (
                  <button
                    type="button"
                    className="provenance-toggle-btn"
                    onClick={() => toggleProvenance(provKey)}
                    aria-expanded={isProvOpen}
                    aria-label={`View provenance for ${bmName}`}
                  >
                    {bmName}
                  </button>
                ) : (
                  <span>{bmName}</span>
                )}
              </span>
              {sourceName ? (
                <span className="benchmark-source">{sourceName}</span>
              ) : null}
            </span>
            <span className="benchmark-score">{scoreText}</span>
          </div>

          {evidence && isProvOpen ? (
            <div
              className="benchmark-provenance-popover"
              data-provenance-details
            >
              <dl className="provenance-dl">
                <div>
                  <dt>Source URL</dt>
                  <dd>
                    <a
                      href={evidence.provenance.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {evidence.provenance.sourceUrl}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Raw Score</dt>
                  <dd>
                    <strong>
                      {evidence.rawScore.toFixed(1)} {evidence.metric.unit}
                    </strong>{' '}
                    <span>
                      (Normalized {formatScore(evidence.normalizedScore)})
                    </span>
                  </dd>
                </div>
                {bmId === 'aa-3d-v2' || bmId === 'deeprsi-v1-1' ? (
                  <div>
                    <dt>Site estimate</dt>
                    <dd>
                      {bmId === 'aa-3d-v2'
                        ? 'Estimated preference against GPT-6 Luna (Max)'
                        : 'Estimated win probability against the starter code'}
                      , fixed at 1000 Elo. We use 10:1 odds per 400 points. AA
                      publishes the original Elo rating.
                    </dd>
                  </div>
                ) : null}
                {detailedEvidence ? (
                  <>
                    <div>
                      <dt>Locator</dt>
                      <dd>
                        <code>{detailedEvidence.provenance.locator}</code>
                      </dd>
                    </div>
                    <div>
                      <dt>Retrieved At</dt>
                      <dd>{detailedEvidence.provenance.retrievedAt}</dd>
                    </div>
                  </>
                ) : null}
              </dl>
              {!detailedEvidence ? (
                <p>
                  {detailsStatus === 'loading'
                    ? 'Loading evidence details…'
                    : 'Evidence details are unavailable.'}
                </p>
              ) : null}
            </div>
          ) : null}
        </li>
      );
    });

  return (
    <div
      className="model-detail-panel"
      role="group"
      aria-labelledby={showHeading ? titleId : undefined}
      aria-label={showHeading ? undefined : modelDisplayName}
      data-model-detail-panel
    >
      {showHeading ? (
        <div className="section-heading model-detail-heading">
          <div>
            <p className="eyebrow">Model capability breakdown</p>
            <div className="model-detail-title-row">
              <h2 id={titleId}>{modelDisplayName}</h2>
              <span className="model-detail-overall-badge">{overallText}</span>
            </div>
          </div>
        </div>
      ) : null}

      {detailsStatus === 'loading' ? (
        <p role="status">Loading evidence details…</p>
      ) : detailsStatus === 'error' ? (
        <div role="alert">
          <p>Could not load evidence details.</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry evidence details
          </button>
        </div>
      ) : null}

      <div className="model-detail-dimensions-grid">
        {displayedDimensionIds.map((dimension) => {
          const dimLabel = UI_DIMENSION_NAMES[dimension];
          const dimAbbr = UI_DIMENSION_ABBREVIATIONS[dimension];
          const dimScore = dimensionScoreMap.get(dimension);
          const benchmarkIds = benchmarksByDimension.get(dimension) ?? [];
          const scoredIds = benchmarkIds.filter((id) =>
            scoringBasisIds.has(id),
          );
          const outsideIds = benchmarkIds.filter(
            (id) => !scoringBasisIds.has(id),
          );

          return (
            <div
              key={dimension}
              className="model-detail-dimension-card"
              data-dimension-group={dimension}
            >
              <div className="dimension-card-header">
                <div className="dimension-card-title">
                  <span className="dimension-badge">{dimAbbr}</span>
                  <strong>{dimLabel}</strong>
                </div>
                <span className="dimension-score-val">
                  {formatScore(dimScore)}
                </span>
              </div>

              {benchmarkIds.length > 0 ? (
                <>
                  {scoredIds.length > 0 ? (
                    <ul className="dimension-benchmark-list">
                      {renderBenchmarkItems(scoredIds)}
                    </ul>
                  ) : null}
                  {outsideIds.length > 0 ? (
                    <>
                      <p
                        className="dimension-benchmark-subhead"
                        title="Measured, but outside the benchmark set this preset scores. It does not affect the dimension score above."
                      >
                        Not scored here
                      </p>
                      <ul className="dimension-benchmark-list is-outside-basis">
                        {renderBenchmarkItems(outsideIds)}
                      </ul>
                    </>
                  ) : null}
                </>
              ) : (
                <ul className="dimension-benchmark-list">
                  <li className="dimension-benchmark-empty">
                    <span className="tree-branch">└ </span>
                    <span className="empty-text">No active benchmarks</span>
                  </li>
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
