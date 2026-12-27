import { evidenceDictionaries, type DashboardProduct } from './dashboard-data';

/**
 * Keep repeated values together within gzip's window. IDs are usually unique,
 * so the ID column doubles as the dictionary for comparisonEvidenceIds.
 */
export const packDashboard = (dashboard: DashboardProduct) => {
  const { evidence, comparisonEvidenceIds, ...product } = dashboard;
  const { strings, metrics, intern, nullableString, internMetric } =
    evidenceDictionaries();
  const ids = evidence.map((row) => row.id);
  const indices = new Map(ids.map((id, i) => [id, i]));
  // Consecutive references usually differ by one. Keep literal IDs for
  // evidence outside the dashboard projection, without advancing the cursor.
  let previous = 0;
  const comparison = comparisonEvidenceIds?.map((id) => {
    const index = indices.get(id);
    if (index === undefined) return id;
    const delta = index - previous;
    previous = index;
    return delta;
  });
  return {
    schemaVersion: 'dashboard-payload-v2' as const,
    product,
    strings,
    metrics,
    comparison,
    evidence: {
      ids,
      source: evidence.map((row) => intern(row.sourceId)),
      benchmark: evidence.map((row) => intern(row.benchmarkId)),
      version: evidence.map((row) => nullableString(row.benchmarkVersion)),
      raw: evidence.map((row) => row.rawScore),
      // false copies the raw score. Both null and zero are meaningful.
      normalized: evidence.map((row) =>
        row.normalizedScore === row.rawScore
          ? (false as const)
          : row.normalizedScore,
      ),
      included: evidence.map((row) => (row.inclusion === 'INCLUDED' ? 1 : 0)),
      metric: evidence.map((row) => internMetric(row.metric)),
      profile: evidence.map((row) => nullableString(row.model.profileId)),
      model: evidence.map((row) => nullableString(row.model.canonicalModelId)),
      effort: evidence.map((row) => nullableString(row.profile.effort)),
      url: evidence.map((row) => intern(row.provenance.sourceUrl)),
    },
  };
};

export type DashboardPayload = ReturnType<typeof packDashboard>;

export const unpackDashboard = ({
  product,
  strings,
  metrics,
  comparison,
  evidence: column,
}: DashboardPayload): DashboardProduct => {
  const nullable = (index: number | null | undefined) =>
    index == null ? null : strings[index]!;
  let index = 0;
  return {
    ...product,
    ...(comparison && {
      comparisonEvidenceIds: comparison.map((ref) => {
        if (typeof ref === 'string') return ref;
        index += ref;
        return column.ids[index]!;
      }),
    }),
    evidence: column.ids.map((id, i) => ({
      id,
      sourceId: strings[column.source[i]!]!,
      benchmarkId: strings[column.benchmark[i]!]!,
      benchmarkVersion: nullable(column.version[i]),
      rawScore: column.raw[i]!,
      normalizedScore:
        column.normalized[i] === false
          ? column.raw[i]!
          : (column.normalized[i] ?? null),
      inclusion: column.included[i] ? 'INCLUDED' : 'EXCLUDED',
      metric: metrics[column.metric[i]!]!,
      model: {
        profileId: nullable(column.profile[i]),
        canonicalModelId: nullable(column.model[i]),
      },
      profile: { effort: nullable(column.effort[i]) },
      provenance: { sourceUrl: strings[column.url[i]!]! },
    })),
  };
};
