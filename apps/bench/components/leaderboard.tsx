import { useExpandedModels } from '../lib/use-expanded-models';
import type { DimensionId } from '@llm-bench/benchmark-data';
import { useEffect, useMemo, useState } from 'react';
import { leaderboardMarkdown } from '../lib/leaderboard-markdown';

import {
  ECONOMY_AXIS_ID,
  getActiveDimensionIds,
  UI_DIMENSION_IDS,
} from '../lib/ui-contract';
import {
  sortLeaderboardRows,
  type LeaderboardSortKey,
  type SortDirection,
} from '../lib/table-sort';
import {
  type LeaderboardRow,
  type ProductPreset,
  type PresetProductVersion,
} from '../lib/view-model';
import { CopyMarkdownButton } from './copy-markdown-button';
import { ModelPicker } from './leaderboard-controls';
import { LeaderboardTable } from './leaderboard-table';
import { PresetControls } from './preset-controls';
import { presetScope, presetScopeSentence } from '../lib/preset-family';

type HeatMap = Record<string, Record<number, number>>;

export type LeaderboardProps = {
  product: PresetProductVersion;
  rows: LeaderboardRow[];
  representatives: LeaderboardRow[];
  checkedModelIds: string[];
  setCheckedModelIds: React.Dispatch<React.SetStateAction<string[]>>;
  benchmarkDimensions: Record<string, DimensionId>;
  preset: ProductPreset | null;
  onSelectPreset: (presetId: string) => void;
  initialExpandedModelIds?: string[] | undefined;
  developerMode: boolean;
  pickerProduct?: PresetProductVersion;
  /** Economy of each profile shown. */
  economyByProfile: ReadonlyMap<string, number>;
  onResetModels?: () => void;
  onSelectedProfileChange: (modelId: string, profileId: string) => void;
  commonMode?: boolean;
  controlPreset?: ProductPreset;
  pinnedProfileIds?: string[];
  onPinProfile?: (modelId: string, profileId: string) => void;
  onRemovePinnedProfile?: (profileId: string) => void;
  effortDeltas?: Record<string, number> | undefined;
};

export function Leaderboard({
  product,
  rows,
  representatives,
  checkedModelIds,
  setCheckedModelIds,
  benchmarkDimensions,
  preset,
  onSelectPreset,
  initialExpandedModelIds,
  developerMode,
  pickerProduct = product,
  economyByProfile,
  onResetModels,
  onSelectedProfileChange,
  commonMode = false,
  controlPreset,
  pinnedProfileIds = [],
  onPinProfile,
  onRemovePinnedProfile,
  effortDeltas,
}: LeaderboardProps) {
  const { expandedModelIds, toggleExpand } = useExpandedModels(
    initialExpandedModelIds,
  );

  const [sort, setSort] = useState<{
    key: LeaderboardSortKey;
    direction: SortDirection;
  }>({ key: 'overall', direction: 'descending' });

  const dimensionIds = useMemo(() => getActiveDimensionIds(rows), [rows]);
  const effectiveSort =
    UI_DIMENSION_IDS.some((dimension) => dimension === sort.key) &&
    !dimensionIds.some((dimension) => dimension === sort.key)
      ? { key: 'overall' as const, direction: 'descending' as const }
      : sort;
  useEffect(() => {
    if (effectiveSort !== sort) setSort(effectiveSort);
  }, [effectiveSort, sort]);
  const sortedRows = useMemo(
    () => sortLeaderboardRows(product, rows, effectiveSort, economyByProfile),
    [rows, product, effectiveSort, economyByProfile],
  );

  // The first press on a score shows its best models; names and ranks start
  // from the top of their own order.
  const onSort = (key: LeaderboardSortKey) =>
    setSort((current) => {
      const first =
        key === 'model' || key === 'rank' ? 'ascending' : 'descending';
      const other = first === 'ascending' ? 'descending' : 'ascending';
      return {
        key,
        direction:
          current.key === key && current.direction === first ? other : first,
      };
    });

  const heatMap = useMemo<HeatMap>(() => {
    // The five highest distinct values of a column are shaded.
    const topFive = (values: (number | null | undefined)[]) =>
      Object.fromEntries(
        [...new Set(values.filter((value) => value != null))]
          .sort((left, right) => right - left)
          .slice(0, 5)
          .map((value, index) => [value, index + 1]),
      );
    const map: HeatMap = Object.fromEntries(
      dimensionIds.map((dimensionId) => [
        dimensionId,
        topFive(
          rows.map(
            (row) =>
              row.dimensions.find(({ dimension }) => dimension === dimensionId)
                ?.score,
          ),
        ),
      ]),
    );
    map[ECONOMY_AXIS_ID] = topFive(
      rows.map((row) => economyByProfile.get(row.profileId)),
    );
    return map;
  }, [rows, dimensionIds, economyByProfile]);

  const scopePreset = controlPreset ?? product.activePreset;
  const scope = presetScope(pickerProduct, scopePreset.id);
  // How the preset chose its models is a developer-mode detail; the agent
  // pages (HTML, Markdown, JSON) always carry it.
  const scopeSentence =
    scope && developerMode && !commonMode
      ? presetScopeSentence(scope, scopePreset.targetModelCount)
      : null;

  return (
    <div className="dashboard-section">
      <p className="eyebrow section-eyebrow">
        {!commonMode && scope?.effortChanges.length
          ? 'Profiles chosen for coverage'
          : 'Representative profiles'}
      </p>
      <section
        className="panel leaderboard-panel"
        aria-labelledby="leaderboard-title"
      >
        <div className="section-heading">
          <div>
            <h2 id="leaderboard-title">
              {pinnedProfileIds.length
                ? 'Compare reasoning efforts.'
                : 'One row per base model.'}
            </h2>
            {scopeSentence ? (
              <p className="preset-scope" data-testid="preset-scope">
                {scopeSentence}
              </p>
            ) : null}
          </div>
          <div className="leaderboard-toolbar">
            <PresetControls
              presets={product.presets}
              activePreset={controlPreset ?? product.activePreset}
              onSelectPreset={onSelectPreset}
            />
            <div className="leaderboard-table-actions">
              <ModelPicker
                product={pickerProduct}
                representatives={representatives}
                checkedModelIds={checkedModelIds}
                setCheckedModelIds={setCheckedModelIds}
                onReset={onResetModels}
              />
              <CopyMarkdownButton
                label="Copy table as Markdown"
                markdown={() => {
                  const table = leaderboardMarkdown(
                    product,
                    sortedRows,
                    economyByProfile,
                  );
                  // A preset table keeps the scope it was ranked under.
                  return scopeSentence ? `${scopeSentence}\n\n${table}` : table;
                }}
              />
            </div>
          </div>
        </div>

        <LeaderboardTable
          developerMode={developerMode}
          product={product}
          rows={sortedRows}
          sort={effectiveSort}
          onSort={onSort}
          heatMap={heatMap}
          economyByProfile={economyByProfile}
          onProfileChange={onSelectedProfileChange}
          benchmarkDimensions={benchmarkDimensions}
          preset={preset}
          expandedModelIds={expandedModelIds}
          onToggleExpand={toggleExpand}
          commonMode={commonMode}
          pinnedProfileIds={pinnedProfileIds}
          onPinProfile={onPinProfile}
          onRemovePinnedProfile={onRemovePinnedProfile}
          effortDeltas={effortDeltas}
        />

        {rows.length === 0 ? (
          <div className="empty-state" role="status">
            <strong>No matching models</strong>
            <span>Try a provider, base model, or effort level.</span>
          </div>
        ) : (
          <p className="economy-note">
            ECO is relative cost, not part of Overall: higher is cheaper, 0 is
            the most expensive.
          </p>
        )}
      </section>
    </div>
  );
}
