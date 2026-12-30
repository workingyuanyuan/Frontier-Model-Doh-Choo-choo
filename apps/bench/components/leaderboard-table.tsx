import { formatScore } from '../lib/score-format';
import type { DimensionId } from '@llm-bench/benchmark-data';
import { Fragment, type CSSProperties } from 'react';

import {
  getProfileIdentity,
  profileById,
  getProfilesForModel,
  type LeaderboardRow,
  type ProductPreset,
  type PresetProductVersion,
} from '../lib/view-model';
import {
  ECONOMY_ABBREVIATION,
  ECONOMY_AXIS_ID,
  ECONOMY_NOTE,
  UI_DIMENSION_ABBREVIATIONS,
  getActiveDimensionIds,
} from '../lib/ui-contract';
import { providerColor } from '../lib/provider-colors';
import { useHydrated } from '../lib/use-hydrated';
import { SortHeader } from './leaderboard-controls';
import type { LeaderboardSortKey, SortDirection } from '../lib/table-sort';
import { ModelDetailPanel } from './model-detail-panel';

type HeatMap = Record<string, Record<number, number>>;

/** Laid out and shaded like a dimension score, which it reads beside. */
function EconomyCell({
  value,
  position,
  heatMap,
}: {
  value: number | null;
  position: number;
  heatMap: HeatMap;
}) {
  return (
    <td
      className={`dimension-cell dimension-cell-${position}`}
      data-label={ECONOMY_ABBREVIATION}
      data-economy-cell
      data-heat-rank={
        value === null ? null : (heatMap[ECONOMY_AXIS_ID]?.[value] ?? null)
      }
    >
      {formatScore(value)}
    </td>
  );
}

export function LeaderboardTable({
  product,
  rows,
  sort,
  onSort,
  heatMap,
  economyByProfile = new Map(),
  onProfileChange,
  benchmarkDimensions,
  preset,
  expandedModelIds,
  onToggleExpand,
  developerMode,
  commonMode = false,
  pinnedProfileIds = [],
  onPinProfile,
  onRemovePinnedProfile,
  effortDeltas = {},
}: {
  product: PresetProductVersion;
  rows: LeaderboardRow[];
  sort: { key: LeaderboardSortKey; direction: SortDirection };
  onSort: (key: LeaderboardSortKey) => void;
  heatMap: HeatMap;
  /** Economy of each profile shown: 100 minus its weighted cost index. */
  economyByProfile?: ReadonlyMap<string, number>;
  onProfileChange: (modelId: string, profileId: string) => void;
  benchmarkDimensions: Record<string, DimensionId>;
  preset: ProductPreset | null;
  expandedModelIds: string[];
  onToggleExpand: (modelId: string) => void;
  developerMode: boolean;
  commonMode?: boolean;
  pinnedProfileIds?: string[];
  onPinProfile?: ((modelId: string, profileId: string) => void) | undefined;
  onRemovePinnedProfile?: ((profileId: string) => void) | undefined;
  /** Common benchmark count change per alternative effort profile. */
  effortDeltas?: Record<string, number> | undefined;
}) {
  const dimensionIds = getActiveDimensionIds(rows);
  // The plain HTML names the effort a row shows; the alternatives arrive
  // with the script that makes the menu work.
  const hydrated = useHydrated();
  return (
    <div
      className="table-scroll"
      role="region"
      aria-labelledby="leaderboard-title"
      tabIndex={0}
    >
      <table
        className="leaderboard-table"
        style={
          {
            // Phone layout: one column per ability plus Economy, and never too
            // few for the name and Overall that share the line above.
            '--score-columns': Math.max(5, dimensionIds.length + 1),
          } as CSSProperties
        }
      >
        <thead>
          <tr>
            <th
              scope="col"
              aria-sort={sort.key === 'rank' ? sort.direction : 'none'}
            >
              <SortHeader
                label="Rank"
                sortKey="rank"
                active={sort.key === 'rank'}
                direction={sort.direction}
                onSort={onSort}
              />
            </th>
            <th
              scope="col"
              aria-sort={sort.key === 'model' ? sort.direction : 'none'}
            >
              <SortHeader
                label="Model"
                sortKey="model"
                active={sort.key === 'model'}
                direction={sort.direction}
                onSort={onSort}
              />
            </th>
            <th
              scope="col"
              aria-sort={sort.key === 'overall' ? sort.direction : 'none'}
            >
              <SortHeader
                label="Overall"
                sortKey="overall"
                active={sort.key === 'overall'}
                direction={sort.direction}
                onSort={onSort}
              />
            </th>
            {dimensionIds.map((dimension) => (
              <th
                key={dimension}
                scope="col"
                aria-label={dimension}
                aria-sort={sort.key === dimension ? sort.direction : 'none'}
              >
                <SortHeader
                  label={UI_DIMENSION_ABBREVIATIONS[dimension]}
                  sortKey={dimension}
                  active={sort.key === dimension}
                  direction={sort.direction}
                  onSort={onSort}
                />
              </th>
            ))}
            <th
              scope="col"
              data-economy-column
              title={ECONOMY_NOTE}
              aria-sort={sort.key === 'economy' ? sort.direction : 'none'}
            >
              <SortHeader
                label={ECONOMY_ABBREVIATION}
                sortKey="economy"
                active={sort.key === 'economy'}
                direction={sort.direction}
                onSort={onSort}
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const profiles = getProfilesForModel(
              product,
              row.modelId,
              row.profileId,
            );
            const pinned = pinnedProfileIds.includes(row.profileId);
            const chosenProfileId = row.profileId;
            const profile = profileById(product, chosenProfileId);
            const rowKey = commonMode ? row.profileId : row.modelId;
            const isExpanded = expandedModelIds.includes(rowKey);
            const scoreByDimension = new Map(
              row.dimensions.map(({ dimension, score: dimensionScore }) => [
                dimension,
                dimensionScore,
              ]),
            );

            return (
              <Fragment key={rowKey}>
                <tr
                  data-ranked-row
                  data-profile-id={chosenProfileId}
                  data-pinned={pinned || undefined}
                  style={
                    {
                      // Drawn as a dot by the stylesheet; the provider is
                      // spelled out for screen readers beside the effort.
                      '--provider-color': providerColor(
                        profile?.providerId ?? '',
                      ),
                    } as CSSProperties
                  }
                >
                  <td className="rank-cell" data-label="Rank">
                    {row.rank ?? '—'}
                  </td>
                  <th scope="row" data-label="Model">
                    {profiles.length > 1 ? (
                      <span className="model-cell-content">
                        <button
                          className="model-button"
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => {
                            onToggleExpand(rowKey);
                          }}
                        >
                          <strong>
                            {profile?.baseModelName ?? row.modelId}
                          </strong>
                        </button>{' '}
                        {pinned ? (
                          <>
                            <span className="pinned-profile-label">
                              {profile
                                ? getProfileIdentity(profile)
                                : chosenProfileId}
                            </span>
                            <button
                              type="button"
                              className="profile-compare-button"
                              aria-label={`Remove ${profile?.baseModelName} ${profile ? getProfileIdentity(profile) : ''} from comparison`}
                              data-glyph="×"
                              onClick={() =>
                                onRemovePinnedProfile?.(chosenProfileId)
                              }
                            />
                          </>
                        ) : (
                          <>
                            {onPinProfile ? (
                              <button
                                type="button"
                                className="profile-compare-button"
                                title="Keep this effort and compare another"
                                aria-label={`Keep ${profile?.baseModelName} ${profile ? getProfileIdentity(profile) : ''} for comparison`}
                                disabled={
                                  !product.profiles.some(
                                    (p) =>
                                      p.modelId === row.modelId &&
                                      p.id !== chosenProfileId &&
                                      !pinnedProfileIds.includes(p.id),
                                  )
                                }
                                data-glyph="+"
                                onClick={() => {
                                  // Open details would sit between the two
                                  // efforts about to be compared.
                                  if (isExpanded) onToggleExpand(rowKey);
                                  onPinProfile(row.modelId, chosenProfileId);
                                }}
                              />
                            ) : null}
                            <span className="sr-only">
                              Provider: {profile?.providerId ?? 'unknown'}.
                              Reasoning effort:{' '}
                            </span>
                            <label className="profile-select-label">
                              <select
                                className="profile-table-select"
                                name={`profile-${row.modelId}`}
                                aria-label={`Select profile for ${profile?.baseModelName}`}
                                value={chosenProfileId}
                                onChange={(event) =>
                                  onProfileChange(
                                    row.modelId,
                                    event.target.value,
                                  )
                                }
                              >
                                {(hydrated
                                  ? profiles
                                  : profiles.filter(
                                      ({ id }) => id === chosenProfileId,
                                    )
                                ).map((candidate) => (
                                  <option
                                    key={candidate.id}
                                    value={candidate.id}
                                    disabled={pinnedProfileIds.includes(
                                      candidate.id,
                                    )}
                                  >
                                    {getProfileIdentity(candidate)}
                                    {effortDeltas[candidate.id] ? (
                                      <span
                                        className="effort-delta"
                                        data-direction={
                                          effortDeltas[candidate.id]! > 0
                                            ? 'up'
                                            : 'down'
                                        }
                                      >
                                        {' '}
                                        {effortDeltas[candidate.id]! > 0
                                          ? '+'
                                          : '−'}
                                        {Math.abs(effortDeltas[candidate.id]!)}
                                      </span>
                                    ) : null}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </>
                        )}
                      </span>
                    ) : (
                      <button
                        className="model-button"
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => {
                          onToggleExpand(rowKey);
                        }}
                      >
                        <strong>{profile?.baseModelName ?? row.modelId}</strong>
                        <span className="sr-only">
                          {' '}
                          Provider: {profile?.providerId ?? 'unknown'}.
                          Reasoning effort:{' '}
                        </span>
                        <span>
                          {profile
                            ? getProfileIdentity(profile)
                            : row.profileId}
                        </span>
                      </button>
                    )}
                  </th>
                  <td data-label="Overall">
                    <strong className="overall-score">
                      {formatScore(row.overallScore)}
                    </strong>
                  </td>
                  {dimensionIds.map((dimension, index) => {
                    const scoreValue = scoreByDimension.get(dimension) ?? null;
                    const heatRank =
                      scoreValue !== null
                        ? (heatMap[dimension]?.[scoreValue] ?? null)
                        : null;
                    return (
                      <td
                        key={dimension}
                        className={`dimension-cell dimension-cell-${index + 1}`}
                        data-label={UI_DIMENSION_ABBREVIATIONS[dimension]}
                        data-heat-rank={heatRank}
                      >
                        {formatScore(scoreValue)}
                      </td>
                    );
                  })}
                  <EconomyCell
                    value={economyByProfile.get(chosenProfileId) ?? null}
                    position={dimensionIds.length + 1}
                    heatMap={heatMap}
                  />
                </tr>
                {isExpanded && profile ? (
                  <tr
                    className="leaderboard-expansion-row"
                    data-model-detail={row.modelId}
                  >
                    <td
                      colSpan={4 + dimensionIds.length}
                      className="leaderboard-expansion-cell"
                    >
                      <ModelDetailPanel
                        profile={profile}
                        product={product}
                        benchmarkDimensions={benchmarkDimensions}
                        selectedResult={row}
                        activeDimensionIds={dimensionIds}
                        preset={preset}
                        developerMode={developerMode}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
