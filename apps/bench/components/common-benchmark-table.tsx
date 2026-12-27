import type { buildCommonComparison } from '../lib/common-benchmarks';
import { commonBenchmarksMarkdown } from '../lib/leaderboard-markdown';
import { getProfileDisplayName } from '../lib/view-model';
import { CopyMarkdownButton } from './copy-markdown-button';
import {
  getBenchmarkDisplayName,
  getSourceDisplayName,
} from './model-detail-panel';

type Comparison = ReturnType<typeof buildCommonComparison>;
type Evidence = Comparison['evidence'][number];

const rawScoreFormatter = new Intl.NumberFormat('en', {
  maximumFractionDigits: 4,
});

/** The value listed most often; the first such value on a tie. */
const mostCommon = (values: readonly string[]): string | undefined => {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return values.reduce<string | undefined>(
    (best, value) =>
      best === undefined || counts.get(value)! > counts.get(best)!
        ? value
        : best,
    undefined,
  );
};

/** One row per benchmark metric, shared by the table and its Markdown copy. */
export function commonBenchmarkRows({
  profiles,
  benchmarkIds,
  evidence,
}: Pick<Comparison, 'profiles' | 'benchmarkIds' | 'evidence'>) {
  const firstProfile = profiles[0];
  if (!firstProfile || !benchmarkIds.length) return [];

  const byBenchmark = new Map<
    string,
    {
      metrics: Evidence[];
      byMetric: Map<string, Map<string | null, Evidence>>;
    }
  >();
  for (const item of evidence) {
    const { benchmarkId, metric, model } = item;
    let benchmark = byBenchmark.get(benchmarkId);
    if (!benchmark) {
      benchmark = { metrics: [], byMetric: new Map() };
      byBenchmark.set(benchmarkId, benchmark);
    }
    if (model.profileId === firstProfile.id) {
      benchmark.metrics.push(item);
    }
    let byProfile = benchmark.byMetric.get(metric.id);
    if (!byProfile) {
      byProfile = new Map();
      benchmark.byMetric.set(metric.id, byProfile);
    }
    // Match the first evidence entry for each cell, as Array.find did.
    if (!byProfile.has(model.profileId)) {
      byProfile.set(model.profileId, item);
    }
  }

  return benchmarkIds.flatMap((benchmarkId) => {
    const benchmark = byBenchmark.get(benchmarkId);
    if (!benchmark) return [];
    const { metrics, byMetric } = benchmark;
    return metrics.map((metric) => {
      const byProfile = byMetric.get(metric.metric.id)!;
      const cells = profiles.map(({ id }) => byProfile.get(id)!);
      return {
        key: `${benchmarkId}:${metric.metric.id}`,
        label: `${getBenchmarkDisplayName(benchmarkId, metric)}${
          metrics.length > 1 ? ` · ${metric.metric.name}` : ''
        }`,
        cells,
        scores: cells.map((cell) => cell.normalizedScore!),
        difference:
          profiles.length === 2
            ? cells[0]!.normalizedScore! - cells[1]!.normalizedScore!
            : null,
      };
    });
  });
}

export function CommonBenchmarkTable({
  comparison,
}: {
  comparison: Comparison;
}) {
  const { profiles, benchmarkIds } = comparison;
  const rows = commonBenchmarkRows(comparison);
  return (
    <section
      className="panel common-benchmark-panel"
      aria-labelledby="common-benchmarks-title"
    >
      <div className="section-heading">
        <h2 id="common-benchmarks-title">Common benchmarks</h2>
        <div className="common-benchmark-actions">
          <span>
            {benchmarkIds.length} benchmarks · {profiles.length} profiles
          </span>
          <CopyMarkdownButton
            label="Copy common benchmarks as Markdown"
            disabled={!rows.length}
            markdown={() =>
              commonBenchmarksMarkdown(
                profiles.map(getProfileDisplayName),
                rows,
              )
            }
          />
        </div>
      </div>
      {profiles.length < 2 ? (
        <p role="status">
          Select at least two profiles to compare. A single selection shows that
          profile’s available benchmarks.
        </p>
      ) : null}
      {!benchmarkIds.length ? (
        <p role="status">
          {profiles.length
            ? 'No common benchmarks for these profiles. Choose another profile or fewer models.'
            : 'Select models in Search Models to begin.'}
        </p>
      ) : (
        <>
          <div
            className="table-scroll"
            role="region"
            aria-label="Common benchmark scores"
            tabIndex={0}
          >
            <table className="common-benchmark-table">
              <thead>
                <tr>
                  <th scope="col">Benchmark</th>
                  {profiles.map((profile) => (
                    <th scope="col" key={profile.id}>
                      {getProfileDisplayName(profile)}
                    </th>
                  ))}
                  {profiles.length === 2 ? (
                    <th scope="col">
                      Difference
                      <br />
                      (first − second)
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ key, label, cells, difference }) => {
                  const best = Math.max(
                    ...cells.map((cell) => cell.normalizedScore!),
                  );
                  const rowSource = mostCommon(
                    cells.map(({ sourceId }) => sourceId),
                  );
                  return (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      {cells.map((cell) => (
                        <td key={cell.id}>
                          {/* Source, raw score and version sit in the link's
                              tooltip; only a source that differs from the
                              rest of the row is spelled out. */}
                          <a
                            href={cell.provenance.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={`${getSourceDisplayName(cell.sourceId)} · original score ${rawScoreFormatter.format(cell.rawScore)} ${cell.metric.unit}${
                              cell.benchmarkVersion
                                ? ` · ${cell.benchmarkVersion}`
                                : ''
                            }`}
                            className={
                              cell.normalizedScore === best
                                ? 'common-best-score'
                                : undefined
                            }
                          >
                            {cell.normalizedScore!.toFixed(1)}
                          </a>
                          {cell.sourceId !== rowSource ? (
                            <span className="common-cell-source">
                              {getSourceDisplayName(cell.sourceId)}
                            </span>
                          ) : null}
                        </td>
                      ))}
                      {difference !== null ? (
                        <td>
                          {difference > 0 ? '+' : ''}
                          {difference.toFixed(1)}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
