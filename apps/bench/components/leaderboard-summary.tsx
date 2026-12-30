import { formatScore } from '../lib/score-format';
import { getProfileIdentity, type LeaderboardRow } from '../lib/view-model';

type NamedProfile = Parameters<typeof getProfileIdentity>[0];

const UPDATED_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** The first-place row and how far ahead of second place it is. */
export const leaderboardLead = (
  rows: readonly LeaderboardRow[],
): { leader: LeaderboardRow; runnerUp: LeaderboardRow | null } | null => {
  const [leader, runnerUp = null] = rows
    .filter((row) => row.overallScore !== null)
    .toSorted((left, right) => right.overallScore! - left.overallScore!);
  return leader ? { leader, runnerUp } : null;
};

/**
 * What the table below says, in three figures: who leads and by how much, how
 * many models are compared, and on how many tests they all share. It follows the
 * rows on screen, so it changes with the preset and the model selection.
 */
export function LeaderboardSummary({
  rows,
  profiles,
  benchmarkCount,
  generatedAt,
}: {
  rows: readonly LeaderboardRow[];
  profiles: readonly NamedProfile[];
  benchmarkCount: number;
  generatedAt: string;
}) {
  const lead = leaderboardLead(rows);
  const nameOf = (row: LeaderboardRow, withEffort: boolean) => {
    const profile = profiles.find(({ id }) => id === row.profileId);
    if (!profile) return row.modelId;
    return withEffort
      ? `${profile.baseModelName} ${getProfileIdentity(profile)}`
      : profile.baseModelName;
  };
  // Two efforts of one model can hold the top two rows; the effort tells them apart.
  const sameModel = lead?.runnerUp?.modelId === lead?.leader.modelId;
  // The difference of the two scores as the table prints them, so the figure
  // matches what a reader gets by subtracting one row from the other.
  const margin = lead?.runnerUp
    ? formatScore(
        Number(formatScore(lead.leader.overallScore)) -
          Number(formatScore(lead.runnerUp.overallScore)),
      )
    : null;
  const models = new Set(rows.map(({ modelId }) => modelId)).size;

  return (
    <section id="leaderboard" className="intro" aria-labelledby="page-title">
      <div className="intro-heading">
        <h1 id="page-title">Leaderboard</h1>
        <p className="intro-updated">
          Updated{' '}
          <time dateTime={generatedAt}>
            {UPDATED_FORMAT.format(new Date(generatedAt))}
          </time>
        </p>
      </div>
      <dl className="intro-facts" data-testid="leaderboard-summary">
        {lead ? (
          <div className="intro-fact intro-fact-leader">
            <dt>
              {margin === null
                ? 'Leader'
                : margin === formatScore(0)
                  ? 'Tied for first'
                  : `Leads by ${margin}`}
            </dt>
            <dd>{nameOf(lead.leader, sameModel)}</dd>
          </div>
        ) : null}
        <div className="intro-fact">
          <dt>{models === 1 ? 'Model' : 'Models'}</dt>
          <dd>{models}</dd>
        </div>
        <div className="intro-fact">
          <dt>{benchmarkCount === 1 ? 'Shared test' : 'Shared tests'}</dt>
          <dd>{benchmarkCount}</dd>
        </div>
      </dl>
    </section>
  );
}
