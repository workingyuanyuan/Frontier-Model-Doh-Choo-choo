import type { ProductVersion } from '../../packages/benchmark-data/src/index';
import type { Board, Snapshot } from './snapshot';
import type { TraceRow } from '../../apps/bench/lib/score-trace';

// Index evidence can identify a change in the *selection* window. Keep it
// separate from scoring inputs, and never infer an index from Overall.
export function selectionWindows(product: ProductVersion) {
  const indices = product.evidence.filter(
    (e) =>
      e.sourceId === 'artificial-analysis' &&
      e.inclusion === 'EXCLUDED' &&
      e.normalizedScore === null,
  );
  function entry(
    index: 'intelligence' | 'decision',
    modelId: string,
    profileId: string | undefined,
    score: number | undefined,
    position: number,
  ) {
    const matches = indices.filter(
      (e) =>
        e.benchmarkId === `artificial-analysis-${index}-index` &&
        e.model.canonicalModelId === modelId &&
        e.rawScore === score &&
        (index !== 'decision' || e.model.profileId === profileId),
    );
    return {
      modelId,
      windowRank: position + 1,
      representativeProfileId: profileId ?? null,
      score: score ?? null,
      // Multiple exact matches are still ambiguous. Preserve the candidates.
      resultIds: matches.map((e) => e.id),
      version: matches.length === 1 ? matches[0]!.benchmarkVersion : null,
    };
  }
  return {
    frontier: product.frontier.map((r, i) =>
      entry(
        'intelligence',
        r.modelId,
        r.representativeProfileId,
        r.externalCompositeScores['artificial-analysis'],
        i,
      ),
    ),
    decision: (product.decisionWindow ?? []).map((r, i) =>
      entry('decision', r.modelId, r.profileId, r.decisionIndexScore, i),
    ),
  };
}

export function movement(
  row: TraceRow,
  from: Board,
  other: Snapshot,
  otherBoard: Board | null,
) {
  const window =
    (otherBoard?.family ?? from.family) === 'decision'
      ? other.info.windows.decision
      : other.info.windows.frontier;
  const position = window.find((r) => r.modelId === row.modelId);
  const present = other.profiles.get(row.profileId)?.modelId === row.modelId;
  const cells = other.grid.get(row.profileId);
  const peer = otherBoard && other.grid.get(otherBoard.rows[0]!.profileId);
  return {
    modelId: row.modelId,
    profileId: row.profileId,
    rank: row.rank,
    overallScore: row.overallScore,
    otherWindowRank: position?.windowRank ?? null,
    otherProfilePresent: present,
    missingOnOtherBoard:
      present && otherBoard
        ? otherBoard.benchmarkIds.filter((id) => !cells?.has(id))
        : null,
    incompatibleOnOtherBoard:
      present && otherBoard
        ? otherBoard.benchmarkIds.filter(
            (id) =>
              cells?.has(id) &&
              cells.get(id)!.signature !== peer?.get(id)?.signature,
          )
        : null,
  };
}
