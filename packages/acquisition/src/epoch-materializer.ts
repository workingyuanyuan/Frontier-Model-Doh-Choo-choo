import { AcquisitionArchive } from './safe-archive.js';
import { type CandidateResult } from '@llm-bench/benchmark-data';

import {
  normalizeSourceEffort,
  parseCsv,
  resolveModel,
  slugify,
  withCurrentIdentity,
} from './materializer-utils.js';

export const EPOCH_ECI_FILES = [
  'epoch_capabilities_index/eci_scores.csv',
  'epoch_capabilities_index.csv',
] as const;

function parseEciLine(line: string): string[] {
  const row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let escapeNext = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (escapeNext) {
      cell += char;
      escapeNext = false;
    } else if (char === '\\') {
      escapeNext = true;
    } else if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  row.push(cell);
  return row;
}

/**
 * Every Epoch-run result file the materializer promotes, paired with the task
 * name the same rows carry in the live `benchmarks.csv` the rendered pages read.
 * The refresh compares the two channels row for row; keeping both names in one
 * table is what makes that comparison impossible to drift.
 */
/**
 * Epoch encodes the run configuration as a suffix on `Model version`, for
 * example `gpt-5.6-sol_max` or `gemini-3.6-flash_minimal`. Only suffixes that
 * name an effort tier become `profile.effort`; anything else stays null so that
 * section 4.5 inference decides, which is the honest reading of "the source did
 * not say".
 *
 * Two suffixes must not be left to inference, because the source did say:
 *
 * - `_none` is reasoning switched off. Left unlabelled it was inferred to
 *   whatever tier the other sources ran, so a reasoning-off run was filed as the
 *   model's max-effort result. GPT-5.6 Sol's Chess Puzzles score became 7.00
 *   instead of 55.00 and its AIME score 68.89 instead of its real max run, which
 *   is what made its Reasoning and Math dimensions look wrong on the main screen.
 *   Section 4.4 rule 2 files a source-declared configuration; it never infers it.
 * - `_minimal` is the bottom tier and section 4.4 maps it to `low`. It was being
 *   inferred to `high`.
 *
 * Token-budget suffixes such as `_32K`, and the literal `_unknown`, are not
 * effort tiers and stay null deliberately.
 *
 * Claude versions carry no suffix when reasoning is off (`claude-sonnet-5`);
 * only the display name says so, see `resolveEpochProfile`.
 */
export interface EpochVersionConfiguration {
  effort: string | null;
  thinking: string | null;
  /**
   * True when the `pro` marker sits in the configuration suffix rather than in
   * the model version itself, which means Epoch is describing a configuration of
   * the base model, not a separate model.
   *
   * Where Epoch treats a Pro release as its own model it says so in the version
   * prefix and in the model name: `gpt-5.5-pro_xhigh` / "GPT-5.5 Pro (xhigh)",
   * likewise `gpt-5.4-pro-2026-03-05_xhigh`. Those resolve to their own catalog
   * models and score normally.
   *
   * GPT-5.6 Sol Pro is not published that way. It is `gpt-5.6-sol_promax`, still
   * named "GPT-5.6 Sol", with the base model's release date and `pro` appearing
   * only inside the effort parenthetical. Per the user's criterion (2026-08-22)
   * that is not a distinct model, so the row stays under GPT-5.6 Sol -- but it
   * must not stand in for the base model's own max run either. Left included it
   * did exactly that: Sol's Chess Puzzles score came out as the Pro run's 64.00
   * instead of its own 55.00.
   */
  proConfiguration: boolean;
}

export const decodeVersionSuffix = (
  version: string,
): EpochVersionConfiguration => {
  const lower = version.toLowerCase();
  const separator = lower.lastIndexOf('_');
  const prefix = separator === -1 ? lower : lower.slice(0, separator);
  const suffix = separator === -1 ? '' : lower.slice(separator + 1);

  // `pro` as its own version segment (gpt-5.5-pro, gpt-5.4-pro-2026-03-05),
  // not inside a word such as `prompt`.
  const proModel = /(?:^|[-_])pro(?![a-z0-9])/u.test(prefix);
  const proConfiguration = !proModel && suffix.startsWith('pro');
  const thinking =
    proModel || proConfiguration
      ? 'pro'
      : lower.includes('_thinking')
        ? 'reasoning'
        : null;

  if (suffix === 'promax') {
    return { effort: 'max', thinking, proConfiguration };
  }
  if (suffix === 'none') {
    return { effort: 'non-reasoning', thinking, proConfiguration };
  }
  return {
    effort: normalizeSourceEffort(suffix),
    thinking,
    proConfiguration,
  };
};

const PRO_CONFIGURATION_EXCLUSION =
  'A `pro` configuration of the base model is not evidence for the base model at that effort tier. Epoch publishes its distinct Pro models in the model version itself (gpt-5.5-pro, gpt-5.4-pro); this row is a suffix on the base version and stays with the base model as reviewable, non-scoring evidence.';

export const EPOCH_DIRECT_FILES = [
  {
    name: 'gpqa_diamond.csv',
    benchmarkId: 'gpqa-diamond',
    isOrganizer: false,
    version: null,
    liveTaskName: 'GPQA diamond',
  },
  {
    name: 'math_level_5.csv',
    benchmarkId: 'math-level-5',
    isOrganizer: false,
    version: null,
    liveTaskName: 'MATH level 5',
  },
  {
    name: 'swe_bench_verified.csv',
    benchmarkId: 'swe-bench',
    isOrganizer: false,
    version: null,
    liveTaskName: 'SWE-Bench verified',
  },
  {
    name: 'otis_mock_aime_2024_2025.csv',
    benchmarkId: 'aime',
    isOrganizer: false,
    version: null,
    liveTaskName: 'OTIS Mock AIME 2024-2025',
  },
  {
    name: 'frontiermath.csv',
    benchmarkId: 'frontiermath',
    isOrganizer: true,
    version: null,
    liveTaskName: 'FrontierMath-2025-02-28-Private',
  },
  {
    name: 'frontiermath_tier_4.csv',
    benchmarkId: 'frontiermath-tier-4',
    isOrganizer: true,
    version: 'Tier 4',
    liveTaskName: 'FrontierMath-Tier-4-2025-07-01-Private',
  },
  // Epoch's benchmark_metadata.csv marks both v1 files above as superseded by
  // these v2 files (2026-06-12, corrected problems). They are different tests,
  // so v2 has its own benchmark IDs; the v1 rows stay as evidence and the
  // benchmark quality policy excludes the v1 IDs from scoring.
  {
    name: 'frontiermath_tiers_1_3_v2.csv',
    benchmarkId: 'frontiermath-v2',
    isOrganizer: true,
    version: 'Tiers 1-3 v2',
    liveTaskName: 'FrontierMath-Tiers-1-3-v2-Private',
  },
  {
    name: 'frontiermath_tier_4_v2.csv',
    benchmarkId: 'frontiermath-tier-4-v2',
    isOrganizer: true,
    version: 'Tier 4 v2',
    liveTaskName: 'FrontierMath-Tier-4-v2-Private',
  },
  {
    name: 'simpleqa_verified.csv',
    benchmarkId: 'simpleqa-verified',
    isOrganizer: false,
    version: null,
    liveTaskName: 'SimpleQA Verified',
  },
  {
    name: 'chess_puzzles.csv',
    benchmarkId: 'chess-puzzles',
    isOrganizer: false,
    version: null,
    liveTaskName: 'Chess Puzzles',
  },
  // Adopted 2026-11-22 by user decision; evaluation in
  // docs/analysis/2026-11-22-epoch-unpromoted-benchmarks.md.
  {
    name: 'furniture_assembly.csv',
    benchmarkId: 'furniture-assembly',
    isOrganizer: true,
    version: null,
    liveTaskName: 'Furniture Assembly',
  },
  {
    name: 'mystery_game_puzzles.csv',
    benchmarkId: 'mystery-game-puzzles',
    isOrganizer: true,
    version: null,
    liveTaskName: 'Mystery Game Puzzles',
  },
] as const;

export const EPOCH_LIVE_URL = 'https://epoch.ai/data/benchmarks.csv';

/**
 * Epoch-run tasks that exist only in the live run-level `benchmarks.csv`: the
 * export's `benchmark_metadata.csv` lists them with no source file. Each row of
 * the task is one model version's published result.
 */
export const EPOCH_LIVE_TASKS = [
  // Adopted 2026-12-08 by user decision. The "without practice" protocol of
  // EBR-bench: 2 scored playthroughs instead of 8 learning plus 2 scored. The
  // with-practice EBR-bench (`ebr_bench.csv`) stays unpromoted.
  {
    liveTaskName: 'EBR-bench (before practice)',
    benchmarkId: 'ebr-bench-before-practice',
    isOrganizer: true,
    version: null,
    metric: {
      id: 'topline-score',
      name: 'Topline score (share of 21 objectives)',
    },
  },
] as const;

export interface EpochLiveChannel {
  csv: string;
  evidenceId: string;
  sourceUrl?: string;
}

export function materializeEpoch(
  zipBuffer: Buffer,
  observedAt: string,
  context: {
    evidenceId?: string;
    sourceUrl?: string;
    /** Required for the tasks in EPOCH_LIVE_TASKS; omitted, they are skipped. */
    live?: EpochLiveChannel;
  } = {},
): CandidateResult[] {
  const zip = new AcquisitionArchive(zipBuffer);
  const candidates: CandidateResult[] = [];
  const sourceId = 'epoch-ai';
  const sourceUrl =
    context.sourceUrl ?? 'https://epoch.ai/benchmarks/use-this-data';
  const evidenceId =
    context.evidenceId ??
    'sha256:f8ce95989868ba75347e92b661e5f700f5c07767f9884768d36632425c78a3b9';

  // 1. Load ECI capabilities index to map versions to display names
  const eciFile = EPOCH_ECI_FILES.find((name) => zip.names().includes(name));
  const eciText = eciFile ? zip.text(eciFile) : undefined;
  if (eciText === undefined)
    throw new Error('epoch_capabilities_index.csv not found');

  // The legacy export uses backslash escaping; the current export is standard CSV.
  const eciLines = eciText.split(/\r?\n/).filter((line) => line.trim());
  const modern = eciFile === EPOCH_ECI_FILES[0];
  const parsedEci = modern ? parseCsv(eciText) : eciLines.map(parseEciLine);
  const eciHeader = parsedEci[0] ?? [];
  if (
    modern &&
    ['Model', 'Display name', 'eci', 'date'].some(
      (key) => !eciHeader.includes(key),
    )
  ) {
    throw new Error('Epoch ECI export is missing required columns');
  }
  const eciRows = modern
    ? parsedEci.map((row, index) =>
        index === 0
          ? row
          : [
              row[eciHeader.indexOf('Model')] ?? '',
              row[eciHeader.indexOf('eci')] ?? '',
              row[eciHeader.indexOf('date')] ?? '',
              '',
              '',
              '',
              '',
              '',
              '',
              '',
              row[eciHeader.indexOf('Display name')] ?? '',
            ],
      )
    : parsedEci;

  const versionToDisplayName = new Map<string, string>();
  if (modern) {
    const metadata = zip.text('model_metadata.csv');
    if (metadata === undefined)
      throw new Error('Epoch model_metadata.csv is missing');
    const rows = parseCsv(metadata);
    const header = rows[0] ?? [];
    const versionIndex = header.indexOf('model_version');
    const displayIndex = header.indexOf('display_name');
    if (versionIndex < 0 || displayIndex < 0)
      throw new Error('Epoch model metadata columns are missing');
    for (const row of rows.slice(1)) {
      if (row[versionIndex] && row[displayIndex])
        versionToDisplayName.set(row[versionIndex]!, row[displayIndex]!);
    }
  }
  for (let i = 1; i < eciRows.length; i++) {
    const row = eciRows[i];
    if (!row) continue;
    const version = row[0];
    if (version) {
      const displayName = row[10] || row[8] || version;
      versionToDisplayName.set(version, displayName);
    }
  }

  // Composite ECI rows remain excluded from dimension scoring.
  for (let i = 1; i < eciRows.length; i++) {
    const row = eciRows[i];
    if (!row) continue;
    const version = row[0];
    if (!version) continue;
    const scoreStr = row[1]?.trim();
    if (!scoreStr) continue;
    const rawScoreVal = parseFloat(scoreStr);
    if (isNaN(rawScoreVal) || !isFinite(rawScoreVal)) continue;
    const releaseDate = row[2] ? `${row[2]}T00:00:00.000Z` : null;
    const displayName = row[10] || row[8] || version;

    const {
      canonicalModelId,
      profileId,
      rawName,
      effort,
      thinking,
      proConfiguration,
      modelPart,
    } = resolveEpochProfile(displayName, version);

    candidates.push({
      schemaVersion: 'candidate-result-v1',
      id: `${sourceId}:epoch-capabilities-index:${modelPart}-row-${i}`,
      sourceId,
      sourceRole: 'ORGANIZER',
      benchmarkId: 'epoch-capabilities-index',
      benchmarkVersion: modern ? null : '2026-07-16',
      model: {
        rawName,
        canonicalModelId,
        profileId,
      },
      profile: {
        effort,
        thinking,
        tools: null,
        harness: 'Epoch AI Inspect',
        contextWindowTokens: null,
        quantization: null,
        attempts: 1,
      },
      metric: {
        id: 'eci-score',
        name: 'ECI Score',
        unit: 'eci-points',
        higherIsBetter: true,
      },
      rawScore: rawScoreVal,
      normalizedScore: null,
      acquisitionStatus: 'FULL',
      inclusion: 'EXCLUDED',
      exclusionReason: proConfiguration
        ? PRO_CONFIGURATION_EXCLUSION
        : 'Composite index is selection-only and must not be double-counted in eight-dimension scoring.',
      sourceUrl,
      observedAt,
      sourcePublishedAt: releaseDate,
      evidenceIds: [evidenceId],
      provenance: {
        rawScore: {
          evidenceId,
          method: 'EXPORT',
          locator: `${eciFile}[${modern ? 'Model' : 'Model version'}="${version}"].${modern ? 'eci' : 'ECI Score'}`,
        },
        sourceRole: {
          evidenceId,
          method: 'EXPORT',
          locator: `${eciFile} (Epoch-owned composite)`,
        },
      },
    });
  }

  // 2. Parse direct benchmarks using the robust CSV parser
  for (const f of EPOCH_DIRECT_FILES) {
    const text = zip.text(f.name);
    if (text === undefined) continue;
    const rows = parseCsv(text);

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0 || !row[0]) continue;
      const version = row[0];
      const scoreStr = row[1]?.trim();
      if (!scoreStr) continue;
      const meanScore = parseFloat(scoreStr);
      if (isNaN(meanScore) || !isFinite(meanScore)) continue;
      const startedAt = row[11] || null;

      const displayName = versionToDisplayName.get(version) || version;
      const {
        canonicalModelId,
        profileId,
        rawName,
        effort,
        thinking,
        proConfiguration,
        modelPart,
      } = resolveEpochProfile(displayName, version);
      const versionPart = f.version ? `:${slugify(f.version)}` : '';
      const candidateId = `${sourceId}:${f.benchmarkId}:${modelPart}-row-${i}${versionPart}`;

      candidates.push({
        schemaVersion: 'candidate-result-v1',
        id: candidateId,
        sourceId,
        sourceRole: f.isOrganizer ? 'ORGANIZER' : 'INDEPENDENT',
        benchmarkId: f.benchmarkId,
        benchmarkVersion: f.version || null,
        model: {
          rawName,
          canonicalModelId,
          profileId,
        },
        profile: {
          effort,
          thinking,
          tools: null,
          harness: 'Epoch AI Inspect',
          contextWindowTokens: null,
          quantization: null,
          attempts: 1,
        },
        metric: {
          id: 'accuracy',
          name: 'Accuracy',
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: meanScore,
        normalizedScore: meanScore * 100,
        acquisitionStatus: 'FULL',
        inclusion: proConfiguration ? 'EXCLUDED' : 'INCLUDED',
        exclusionReason: proConfiguration ? PRO_CONFIGURATION_EXCLUSION : null,
        sourceUrl,
        observedAt,
        sourcePublishedAt: startedAt,
        evidenceIds: [evidenceId],
        provenance: {
          rawScore: {
            evidenceId,
            method: 'EXPORT',
            locator: `${f.name}[Model version="${version}"].mean_score`,
          },
          sourceRole: {
            evidenceId,
            method: 'EXPORT',
            locator: f.isOrganizer
              ? `${f.name} (Epoch-designed benchmark: organizer evidence)`
              : `${f.name} (rerun of external benchmark)`,
          },
        },
      });
    }
  }

  // 3. Tasks published only in the live run-level table.
  if (context.live) {
    const live = context.live;
    const liveUrl = live.sourceUrl ?? EPOCH_LIVE_URL;
    const rows = parseCsv(live.csv);
    const header = rows[0] ?? [];
    const column = (name: string): number => {
      const index = header.indexOf(name);
      if (index < 0)
        throw new Error(`${liveUrl} no longer exposes the ${name} column`);
      return index;
    };
    const taskColumn = column('task');
    const modelColumn = column('model');
    const scoreColumn = column('mean_score');
    const startedColumn = column('started_at');
    for (const task of EPOCH_LIVE_TASKS) {
      const seen = new Set<string>();
      for (const row of rows.slice(1)) {
        if (row[taskColumn] !== task.liveTaskName) continue;
        const version = row[modelColumn];
        const meanScore = Number.parseFloat(row[scoreColumn] ?? '');
        if (!version || !Number.isFinite(meanScore)) continue;
        if (seen.has(version))
          throw new Error(
            `${liveUrl} has more than one ${task.liveTaskName} run for ${version}; review before materializing`,
          );
        seen.add(version);
        if (meanScore < 0 || meanScore > 1)
          throw new Error(
            `${task.liveTaskName} score ${meanScore} for ${version} is outside 0-1`,
          );
        const displayName = versionToDisplayName.get(version) || version;
        const {
          canonicalModelId,
          profileId,
          rawName,
          effort,
          thinking,
          proConfiguration,
        } = resolveEpochProfile(displayName, version);
        const locator = `benchmarks.csv[task="${task.liveTaskName}"][model="${version}"]`;
        candidates.push({
          schemaVersion: 'candidate-result-v1',
          id: `${sourceId}:${task.benchmarkId}:${slugify(version)}`,
          sourceId,
          sourceRole: task.isOrganizer ? 'ORGANIZER' : 'INDEPENDENT',
          benchmarkId: task.benchmarkId,
          benchmarkVersion: task.version,
          model: { rawName, canonicalModelId, profileId },
          profile: {
            effort,
            thinking,
            tools: null,
            harness: null,
            contextWindowTokens: null,
            quantization: null,
            attempts: null,
          },
          metric: {
            id: task.metric.id,
            name: task.metric.name,
            unit: 'percent',
            higherIsBetter: true,
          },
          rawScore: meanScore,
          normalizedScore: meanScore * 100,
          acquisitionStatus: 'FULL',
          inclusion: proConfiguration ? 'EXCLUDED' : 'INCLUDED',
          exclusionReason: proConfiguration
            ? PRO_CONFIGURATION_EXCLUSION
            : null,
          sourceUrl: liveUrl,
          observedAt,
          sourcePublishedAt: row[startedColumn] || null,
          evidenceIds: [live.evidenceId],
          provenance: {
            rawScore: {
              evidenceId: live.evidenceId,
              method: 'EXPORT',
              locator: `${locator}.mean_score`,
            },
            sourceRole: {
              evidenceId: live.evidenceId,
              method: 'EXPORT',
              locator: `${locator} (Epoch-designed benchmark: organizer evidence)`,
            },
          },
        });
      }
      // No scored rows (task renamed or removed upstream) is not an error
      // here: retainEpochLiveTaskRows carries the previous rows forward and
      // reports it, so the other Epoch benchmarks still refresh.
    }
  }

  return candidates;
}

const LIVE_TASK_LOCATOR_VERSION = /\[model="([^"]*)"\]/u;

/** The Epoch model version a live-task row was materialized from. */
const liveTaskVersion = (row: CandidateResult): string =>
  LIVE_TASK_LOCATOR_VERSION.exec(row.provenance.rawScore?.locator ?? '')?.[1] ??
  row.id;

export interface EpochLiveTaskCheck {
  liveTaskName: string;
  benchmarkId: string;
  previousRows: number;
  /** Rows this capture materialized from `benchmarks.csv`. */
  currentRows: number;
  /** Previous rows carried forward because the task had no scored rows. */
  retainedRows: number;
  /** Previous-snapshot model versions this capture no longer has (empty
   * when the whole task was retained). */
  removedVersions: string[];
  /** Retained rows whose identity the current catalog changed. */
  reresolved: string[];
}

/**
 * Carry forward a live-only task that `benchmarks.csv` no longer scores.
 *
 * When a task in EPOCH_LIVE_TASKS yields no rows (renamed or removed
 * upstream), the previous snapshot's rows for its benchmark are kept with the
 * same IDs, scores, observedAt and Evidence (AGENTS.md: keep existing data
 * when a source removes a benchmark); only canonical model and profile ID are
 * re-resolved against the current catalog, as for other preserved rows
 * (`withCurrentIdentity`). A task that still has rows replaces its previous
 * rows; the model versions it lost are reported, not retained.
 */
export function retainEpochLiveTaskRows(
  current: readonly CandidateResult[],
  previous: readonly CandidateResult[],
): { candidates: CandidateResult[]; checks: EpochLiveTaskCheck[] } {
  const candidates = [...current];
  const checks = EPOCH_LIVE_TASKS.map((task): EpochLiveTaskCheck => {
    const ofTask = (rows: readonly CandidateResult[]) =>
      rows.filter(
        (row) =>
          row.sourceId === 'epoch-ai' && row.benchmarkId === task.benchmarkId,
      );
    const currentRows = ofTask(current);
    const previousRows = ofTask(previous);
    const base = {
      liveTaskName: task.liveTaskName,
      benchmarkId: task.benchmarkId,
      previousRows: previousRows.length,
      currentRows: currentRows.length,
    };
    if (currentRows.length === 0 && previousRows.length > 0) {
      const { rows, changes } = withCurrentIdentity(previousRows, (row) => ({
        ...resolveModel(row.model.rawName, 'epoch-ai'),
        // Effort comes from the model version suffix, not the catalog.
        effort: row.profile.effort,
      }));
      candidates.push(...rows);
      return {
        ...base,
        retainedRows: rows.length,
        removedVersions: [],
        reresolved: rows.flatMap(({ id }) => changes.get(id) ?? []),
      };
    }
    const currentVersions = new Set(currentRows.map(liveTaskVersion));
    return {
      ...base,
      retainedRows: 0,
      removedVersions: previousRows
        .map(liveTaskVersion)
        .filter((version) => !currentVersions.has(version))
        .toSorted((left, right) => left.localeCompare(right)),
      reresolved: [],
    };
  });
  return { candidates, checks };
}

/** Validation-report section: per live-only task, rows against the previous
 * snapshot, with a warning for each retained task or dropped model version. */
export function epochLiveTaskReport(
  checks: readonly EpochLiveTaskCheck[],
): string {
  const notes = checks.flatMap((check) => [
    ...(check.retainedRows > 0
      ? [
          `- WARNING: \`benchmarks.csv\` has no scored ${check.liveTaskName} rows (renamed or removed upstream). The previous snapshot's ${check.retainedRows} \`${check.benchmarkId}\` rows are retained unchanged (IDs, scores, observedAt and Evidence); check whether Epoch renamed the task.`,
        ]
      : []),
    ...(check.currentRows === 0 && check.previousRows === 0
      ? [
          `- WARNING: \`benchmarks.csv\` has no scored ${check.liveTaskName} rows and the previous snapshot has none to retain, so \`${check.benchmarkId}\` has no rows.`,
        ]
      : []),
    ...(check.removedVersions.length > 0
      ? [
          `- WARNING: ${check.removedVersions.length} ${check.liveTaskName} model version(s) in the previous snapshot are no longer in \`benchmarks.csv\` and were dropped: ${check.removedVersions.map((version) => `\`${version}\``).join(', ')}.`,
        ]
      : []),
    ...(check.reresolved.length > 0
      ? [
          `- Retained ${check.liveTaskName} rows re-resolved against the current model catalog (scores and Evidence unchanged): ${check.reresolved.join('; ')}.`,
        ]
      : []),
  ]);
  return [
    '| Live-only task | Benchmark ID | Previous rows | Rows | Retained | Removed versions |',
    '|---|---|---:|---:|---:|---:|',
    ...checks.map(
      (check) =>
        `| ${check.liveTaskName} | \`${check.benchmarkId}\` | ${check.previousRows} | ${check.currentRows + check.retainedRows} | ${check.retainedRows} | ${check.removedVersions.length} |`,
    ),
    '',
    ...(notes.length > 0
      ? notes
      : ['- Every previous live-only task row is still published.']),
  ].join('\n');
}

const resolveEpochProfile = (displayName: string, version: string) => {
  const { canonicalModelId, profileId, rawName } = resolveModel(
    displayName,
    'epoch-ai',
  );

  const { effort, thinking, proConfiguration } = decodeVersionSuffix(version);
  // Section 4.4 rule 2: a name that declares reasoning off is never inferred.
  // Claude Sonnet 5 (no thinking) took the place of its own max run.
  const reasoningOff = /\(no thinking\)\s*$/iu.test(displayName);

  const modelPart = profileId || slugify(rawName);
  return {
    canonicalModelId,
    profileId,
    rawName,
    effort: reasoningOff ? 'non-reasoning' : effort,
    thinking,
    proConfiguration,
    modelPart,
  };
};
