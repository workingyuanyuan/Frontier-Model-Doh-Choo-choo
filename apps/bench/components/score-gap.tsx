import { useMemo, useState } from 'react';
import type { DashboardEvidence } from '../lib/dashboard-data';
import {
  prepareGap,
  type GapExplanation,
  type GapTest,
} from '../lib/score-gap';
import { profileEvidencePath, sitePath } from '../lib/site-paths';
import { UI_DIMENSION_NAMES } from '../lib/ui-contract';
import { getProfileDisplayName, profileById } from '../lib/view-model';
import type { LeaderboardProps } from './leaderboard';
import {
  getBenchmarkDisplayName,
  getSourceDisplayName,
} from './model-detail-panel';
import styles from './score-gap.module.css';

type Props = Pick<LeaderboardProps, 'product' | 'rows' | 'benchmarkDimensions'>;

// Keep even a sub-display-precision lead distinct from a tie.
const points = (n: number) =>
  n !== 0 && Math.abs(n) < 0.001 ? n.toExponential(2) : n.toFixed(3);
const fullPoints = (n: number) => String(n);
const signed = (n: number) => (n > 0 ? '+' : '') + points(n);
const testName = (test: Pick<GapTest, 'benchmarkId' | 'leftEvidence'>) =>
  getBenchmarkDisplayName(test.benchmarkId, test.leftEvidence[0]);

function Evidence({
  label,
  records,
  path,
}: {
  label: string;
  records: DashboardEvidence[];
  path: string;
}) {
  return (
    <div>
      <strong>{label}</strong>
      {records.map((row) => (
        <p key={row.id}>
          <a href={row.provenance.sourceUrl} target="_blank" rel="noreferrer">
            {getSourceDisplayName(row.sourceId)}
          </a>{' '}
          {row.benchmarkVersion ?? '(version not stated)'} · {row.metric.name} (
          {row.metric.id})
          <br />
          Metric unit {row.metric.unit} ·{' '}
          {row.metric.higherIsBetter ? 'higher' : 'lower'} is better
          <br />
          Raw {row.rawScore} → {row.normalizedScore} normalized
          <code>{row.id}</code>
        </p>
      ))}
      <a
        href={path}
        target="_blank"
        rel="noreferrer"
        aria-label={`Profile evidence (JSON) for ${label}`}
      >
        Profile evidence (JSON)
      </a>
    </div>
  );
}

function TestDetails({
  test,
  totalWeight,
  fullPrecision,
}: {
  test: GapTest;
  totalWeight: number;
  fullPrecision: boolean;
}) {
  const { without, dimensionWeight, componentCount } = test;
  const dimension = UI_DIMENSION_NAMES[test.dimension];
  const format = fullPrecision ? fullPoints : points;
  const equals = fullPrecision ? '=' : '≈';
  return (
    <>
      <p>
        {dimension} has weight {dimensionWeight} of {totalWeight}
        {componentCount > 1
          ? `, shared equally by ${componentCount} tests`
          : ' from one test'}
        .
        <br />({format(test.leftScore)} − {format(test.rightScore)}) × (
        {dimensionWeight} ÷ ({totalWeight} × {componentCount})) {equals}{' '}
        <strong>{format(test.contribution)}</strong> Overall points
        <br />A earns {format(test.leftScore * test.share)} points and B earns{' '}
        {format(test.rightScore * test.share)}.
      </p>
      <p>
        <strong>Without this test</strong> ·{' '}
        {without.gap === null ? (
          'No eligible tests remain, so neither row has a score or rank.'
        ) : (
          <>
            A #{without.leftRank} ({format(without.leftScore!)}) · B #
            {without.rightRank} ({format(without.rightScore!)}) · A − B {equals}{' '}
            {format(without.gap)}
            <br />
            {without.benchmarkCount}{' '}
            {without.benchmarkCount === 1 ? 'test remains' : 'tests remain'}.{' '}
            {dimensionWeight !== without.dimensionWeight && (
              <>
                {dimension} weight {dimensionWeight} → {without.dimensionWeight}
                . Total weight {totalWeight} → {without.totalWeight}.
              </>
            )}
          </>
        )}
        {without.dropped.length > 0 && (
          <>
            {' '}
            The quality limit also removes{' '}
            {without.dropped
              .map((id) => getBenchmarkDisplayName(id))
              .join(', ')}
            .
          </>
        )}
        {without.added.length > 0 && (
          <>
            {' '}
            The quality limit now admits{' '}
            {without.added.map(testName).join(', ')}.
          </>
        )}
      </p>
    </>
  );
}

function Benchmark({
  test,
  result,
  names,
  versionId,
  largest,
  fullPrecision,
}: {
  test: GapTest;
  result: GapExplanation;
  names: Map<string, string>;
  versionId: string;
  largest: number;
  fullPrecision: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { left, right, totalWeight } = result;
  const format = fullPrecision ? fullPoints : points;
  const equals = fullPrecision ? '=' : '≈';
  return (
    <details
      data-gap-test={test.benchmarkId}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <span className={styles.name}>
          {testName(test)}
          <small>
            {UI_DIMENSION_NAMES[test.dimension]} ·{' '}
            {(test.share * 100).toFixed(2)}%
            <span className={styles.ofOverall}> of Overall</span>
          </small>
        </span>
        <span>
          <span className={styles.label}>A </span>
          {points(test.leftScore)}
        </span>
        <span>
          <span className={styles.label}>B </span>
          {points(test.rightScore)}
        </span>
        <strong className={styles.value}>
          <span className="sr-only">Contribution </span>
          <span aria-hidden="true" className={styles.axis}>
            <span
              data-negative={test.contribution < 0}
              style={{
                width: `${largest ? (50 * Math.abs(test.contribution)) / largest : 0}%`,
              }}
            />
          </span>
          {signed(test.contribution)}
        </strong>
        <span className={styles.without}>
          <span
            className={
              test.without.flips || !test.without.gap ? 'sr-only' : styles.label
            }
          >
            Without{' '}
          </span>
          {test.without.flips && <b>Flip</b>}{' '}
          {test.without.gap === null
            ? 'No score'
            : test.without.gap === 0
              ? 'Tie'
              : signed(test.without.gap)}
        </span>
      </summary>
      {open && (
        <div className={styles.details}>
          <TestDetails
            test={test}
            totalWeight={totalWeight}
            fullPrecision={fullPrecision}
          />
          {[test, ...test.without.added].map((measurement, index) => (
            <div key={measurement.benchmarkId}>
              {index > 0 && (
                <p>
                  <strong>{testName(measurement)} · replacement</strong>
                  <br />({format(measurement.leftScore)} −{' '}
                  {format(measurement.rightScore)}) ×{' '}
                  {format(measurement.share)} {equals}{' '}
                  {format(measurement.contribution)} Overall points in this
                  check
                </p>
              )}
              <div className={styles.evidence}>
                {[left, right].map(({ profileId }, index) => (
                  <Evidence
                    key={profileId}
                    label={`${index === 0 ? 'A' : 'B'} · ${names.get(profileId)}`}
                    path={sitePath(profileEvidencePath(versionId, profileId))}
                    records={
                      index === 0
                        ? measurement.leftEvidence
                        : measurement.rightEvidence
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

function Breakdown({
  result,
  names,
  product,
  fullPrecision,
  setFullPrecision,
}: {
  result: GapExplanation;
  names: Map<string, string>;
  product: Props['product'];
  fullPrecision: boolean;
  setFullPrecision: (enabled: boolean) => void;
}) {
  const [onlyFlips, setOnlyFlips] = useState(false);
  const { left, right, gap, tests } = result;
  const format = fullPrecision ? fullPoints : points;
  const equals = fullPrecision ? '=' : '≈';
  const { versionId, benchmarkQuality } = product;
  const byImpact = tests.toSorted(
    (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution),
  );
  const flips = byImpact.filter((test) => test.without.flips);
  const strongest = byImpact.find((t) => t.contribution * gap > 0);
  const largest = Math.abs(byImpact[0]!.contribution);
  const advantages = (direction: 1 | -1) => {
    const wins = tests.filter((t) => direction * t.contribution > 0);
    const gain = wins.reduce((sum, t) => sum + t.contribution, 0);
    return `${signed(gain)} from ${wins.length} ${wins.length === 1 ? 'test' : 'tests'}`;
  };
  const leader = gap > 0 ? left : right;
  return (
    <>
      <div className={styles.verdict} role="status">
        <h3>
          {gap === 0 ? (
            'The two profiles tie on Overall.'
          ) : (
            <>
              {names.get(leader.profileId)} leads by {points(Math.abs(gap))}{' '}
              points.
            </>
          )}
        </h3>
        {gap !== 0 &&
          (flips.length ? (
            <>
              {flips.length > 1 &&
                `${flips.length} of ${tests.length} removals flip the lead. `}
              Without {testName(flips[0]!)}, {gap > 0 ? 'B' : 'A'} leads by{' '}
              {points(Math.abs(flips[0]!.without.gap!))} points.
            </>
          ) : (
            <>
              {strongest &&
                `${testName(strongest)} gives ${gap > 0 ? 'A' : 'B'} its biggest advantage (${points(Math.abs(strongest.contribution))} points). `}
              {tests.length === 1
                ? 'Removing it leaves no score.'
                : 'No single removal flips the lead.'}
            </>
          ))}
      </div>
      <p>
        Positive points favor A ({advantages(1)}). Negative points favor B (
        {advantages(-1)}). Each check removes one test and recalculates scores
        for the same models and efforts.
      </p>
      <div className={styles.tools}>
        <details>
          <summary>How the gap adds up</summary>
          <p>
            The normalized metrics are averaged per benchmark. Each dimension
            shares its weight equally across its benchmarks. One benchmark gives
            a dimension half weight. Two or more give it full weight. Empty
            dimensions drop out.
          </p>
          {benchmarkQuality && (
            <p>
              Each limited test needs{' '}
              {benchmarkQuality.minOtherBenchmarksPerLimited} regular tests in
              its dimension. Reapplying the limit can remove or admit another
              test and flip the lead.
            </p>
          )}
          <p>
            Contributions sum to A − B using unrounded scores. The table shows
            three decimals and uses scientific notation for very small nonzero
            values. Only a change of sign counts as a flip. Open a benchmark to
            check its calculation and evidence.
          </p>
          <strong>
            {format(left.overallScore!)} − {format(right.overallScore!)}{' '}
            {equals} {format(gap)}
          </strong>
        </details>
        <div className={styles.actions}>
          <label className={styles.precision}>
            <input
              type="checkbox"
              checked={fullPrecision}
              onChange={(event) => setFullPrecision(event.target.checked)}
            />
            Full precision in calculations
          </label>
          {flips.length > 0 && (
            <button
              type="button"
              aria-pressed={onlyFlips}
              onClick={() => setOnlyFlips(!onlyFlips)}
            >
              {onlyFlips ? 'Show all' : 'Only flips'} (
              {onlyFlips ? tests.length : flips.length})
            </button>
          )}
        </div>
      </div>
      <div className={styles.list}>
        <div className={styles.columns} aria-hidden="true">
          <span>Benchmark</span>
          <span>A</span>
          <span>B</span>
          <span>Contribution</span>
          <span>Gap without</span>
        </div>
        {(onlyFlips ? flips : byImpact).map((test) => (
          <Benchmark
            key={test.benchmarkId}
            test={test}
            result={result}
            names={names}
            versionId={versionId}
            largest={largest}
            fullPrecision={fullPrecision}
          />
        ))}
      </div>
    </>
  );
}

export default function ScoreGap(props: Props) {
  const { product, rows } = props;
  if (rows.length < 2) {
    return (
      <p>Select at least two rows in Search Models to compare their scores.</p>
    );
  }
  if (
    !product.activePreset.benchmarkIds.length ||
    rows.some((row) => row.overallScore === null)
  ) {
    return <p>No common scores. Try fewer models or another effort.</p>;
  }
  return <ScoredGap {...props} />;
}

function ScoredGap({ product, rows, benchmarkDimensions }: Props) {
  const [left, setLeft] = useState(rows[0]!.profileId);
  const [right, setRight] = useState(rows[1]!.profileId);
  const [fullPrecision, setFullPrecision] = useState(false);
  const getGap = useMemo(() => {
    try {
      return prepareGap(product, rows, benchmarkDimensions);
    } catch {
      return null;
    }
  }, [product, rows, benchmarkDimensions]);
  const result = useMemo(() => {
    try {
      return getGap?.(left, right);
    } catch {
      return null;
    }
  }, [getGap, left, right]);
  if (!result) {
    return (
      <p role="alert">
        The published evidence and leaderboard disagree. Include data version{' '}
        {product.versionId} when reporting the mismatch.
      </p>
    );
  }
  const names = new Map(
    rows.map(({ profileId }) => {
      const profile = profileById(product, profileId);
      return [profileId, profile ? getProfileDisplayName(profile) : profileId];
    }),
  );
  const picker = (side: 'A' | 'B') => {
    const chosen = side === 'A' ? result.left : result.right;
    return (
      <label>
        <span>
          <strong>{side}</strong> #{chosen.rank} · Overall{' '}
          {points(chosen.overallScore!)}
        </span>
        <span className={styles.picker}>
          <span aria-hidden="true">{names.get(chosen.profileId)}</span>
          <select
            aria-label={`Profile ${side}`}
            value={chosen.profileId}
            onChange={(event) =>
              (side === 'A' ? setLeft : setRight)(event.target.value)
            }
          >
            {rows.map(({ profileId }) => (
              <option
                key={profileId}
                value={profileId}
                disabled={profileId === (side === 'A' ? right : left)}
              >
                {names.get(profileId)}
              </option>
            ))}
          </select>
        </span>
      </label>
    );
  };
  return (
    <div className={styles.body}>
      <p>
        {result.tests.length} shared{' '}
        {result.tests.length === 1 ? 'benchmark' : 'benchmarks'} across all{' '}
        {rows.length} rows
      </p>
      <div className={styles.pair}>
        {picker('A')}
        <button
          type="button"
          aria-label="Swap profiles"
          data-glyph="⇄"
          onClick={() => {
            setLeft(right);
            setRight(left);
          }}
        />
        {picker('B')}
      </div>
      <Breakdown
        key={`${left}:${right}`}
        result={result}
        names={names}
        product={product}
        fullPrecision={fullPrecision}
        setFullPrecision={setFullPrecision}
      />
    </div>
  );
}
