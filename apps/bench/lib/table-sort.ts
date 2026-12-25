import type { DashboardProduct as ProductVersion } from './dashboard-data';
import type { DimensionId } from '@llm-bench/benchmark-data';

import { type LeaderboardRow } from './view-model';

export type SortDirection = 'ascending' | 'descending';
export type LeaderboardSortKey =
  'rank' | 'model' | 'overall' | 'economy' | DimensionId;

const compareText = (left: string, right: string): number =>
  left.localeCompare(right, undefined, { sensitivity: 'base' });

const compareNullable = <T>(
  left: T | null | undefined,
  right: T | null | undefined,
  compare: (a: T, b: T) => number,
  sign: number,
): number => {
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;
  return compare(left, right) * sign;
};

export const sortLeaderboardRows = (
  product: ProductVersion,
  rows: LeaderboardRow[],
  sort: { key: LeaderboardSortKey; direction: SortDirection },
  economyByProfile: ReadonlyMap<string, number> = new Map(),
): LeaderboardRow[] => {
  const profileNames = new Map(
    product.profiles.map((profile) => [profile.id, profile.baseModelName]),
  );
  const indexed = rows.map((row, index) => ({ row, index }));
  const sign = sort.direction === 'ascending' ? 1 : -1;
  indexed.sort((left, right) => {
    const a = left.row;
    const b = right.row;
    let result: number;
    if (sort.key === 'model') {
      result =
        compareText(
          profileNames.get(a.profileId) ?? a.modelId,
          profileNames.get(b.profileId) ?? b.modelId,
        ) * sign;
      if (result === 0) result = compareText(a.profileId, b.profileId) * sign;
    } else if (sort.key === 'rank') {
      result = compareNullable(a.rank, b.rank, (x, y) => x - y, sign);
    } else if (sort.key === 'overall') {
      result = compareNullable(
        a.overallScore,
        b.overallScore,
        (x, y) => x - y,
        sign,
      );
    } else if (sort.key === 'economy') {
      result = compareNullable(
        economyByProfile.get(a.profileId),
        economyByProfile.get(b.profileId),
        (x, y) => x - y,
        sign,
      );
    } else {
      const dimension = a.dimensions.find(
        ({ dimension }) => dimension === sort.key,
      );
      const otherDimension = b.dimensions.find(
        ({ dimension }) => dimension === sort.key,
      );
      result = compareNullable(
        dimension?.score,
        otherDimension?.score,
        (x, y) => x - y,
        sign,
      );
    }
    return result === 0 ? left.index - right.index : result;
  });
  return indexed.map(({ row }) => row);
};
