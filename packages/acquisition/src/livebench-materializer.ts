import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import {
  parseCsv,
  resolveCatalogModel,
  slugify,
} from './materializer-utils.js';

export interface LiveBenchMetadata {
  latestRelease: string;
  cacheVersion: string;
}

/** Bare pre-refresh DeepSeek rows remain in the export but not the rendered table.
 * Exact matching matters: Flash Vision Exp is still visible and must be counted.
 * Refresh still compares the resulting count with an independently observed UI.
 */
export const liveBenchExportOnlyNames = (csv: string): string[] => {
  const rows = parseCsv(csv.trim());
  const column = rows[0]?.indexOf('model') ?? -1;
  if (column < 0) throw new Error('LiveBench table is missing model column');
  return rows
    .slice(1)
    .map((row) => row[column] ?? '')
    .filter((name) => ['deepseek-v4-flash', 'deepseek-v4-pro'].includes(name));
};

/** The rendered leaderboard collapses explicitly declared effort variants. */
export function liveBenchCollapsedVariants(
  mainJs: string,
  csv: string,
): string[][] {
  const rows = parseCsv(csv.trim());
  const column = rows[0]?.indexOf('model') ?? -1;
  if (column < 0) throw new Error('LiveBench table is missing model column');
  const names = new Set(rows.slice(1).map((row) => row[column]));
  const groups: string[][] = [];
  const pattern = /"([^"\\]+)":\{[^{}]*?variants:\[([^\]]*)\]/gu;
  for (const match of mainJs.matchAll(pattern)) {
    const members = [
      match[1]!,
      ...Array.from(
        match[2]!.matchAll(/rawName:"([^"\\]+)"/gu),
        (item) => item[1]!,
      ),
    ];
    const present = [...new Set(members)].filter((name) => names.has(name));
    if (present.length > 1) groups.push(present);
  }
  return groups;
}

const APPROVED_LIVEBENCH_CATEGORIES: Record<
  string,
  { benchmarkId: string; metricName: string }
> = {
  Reasoning: {
    benchmarkId: 'livebench-reasoning',
    metricName: 'Reasoning category average',
  },
  Mathematics: {
    benchmarkId: 'livebench-mathematics',
    metricName: 'Mathematics category average',
  },
  Language: {
    benchmarkId: 'livebench-language',
    metricName: 'Language category average',
  },
  IF: {
    benchmarkId: 'livebench-instruction-following',
    metricName: 'Instruction Following category average',
  },
};

export interface LiveBenchModelResolution {
  canonicalModelId: string | null;
  effort: string | null;
}

const EFFORT_PATTERN = '(xhigh|max|high|medium|low)';
const DATE_PATTERN = '(?:\\d{8}|\\d{4}-\\d{2}-\\d{2}|\\d{4})';

/** Documented slug forms, tried in order: group 1 is the model, 2 the effort. */
const SLUG_TRANSFORMS = [
  // Claude's published thinking configuration includes an optional release
  // date and a context marker before the explicit effort tier.
  `^(claude-.+?)(?:-${DATE_PATTERN})?-thinking-(?:64k|auto)-${EFFORT_PATTERN}-effort$`,
  // Some LiveBench rows use a date between the model and an explicit effort,
  // e.g. gpt-5.2-2025-12-11-high. Keep this transform exact and bounded.
  `^(.+)-${DATE_PATTERN}-${EFFORT_PATTERN}(?:-effort)?$`,
  // Standard LiveBench effort suffixes: `<model>-<effort>[-effort]`.
  `^(.+)-${EFFORT_PATTERN}(?:-effort)?$`,
  // `thinking` is a source configuration marker, not one of the legal
  // product effort tiers. It can still be removed when the remaining model
  // slug is an exact catalog name.
  '^(.+)-thinking$',
  // A small number of rows carry only a release suffix (not an effort), such
  // as deepseek-v4-flash-0731. The base model must still exact-match catalog.
  `^(.+)-${DATE_PATTERN}$`,
].map((pattern) => new RegExp(pattern, 'u'));

/**
 * Resolve LiveBench's model slugs without fuzzy matching.
 *
 * The complete slug is always tried first. This is important for catalog
 * models whose names end in `max` (for example `qwen3.7-max`): that token is
 * part of the model name unless a documented effort suffix is present.
 */
export function resolveLiveBenchModel(
  rawName: string,
): LiveBenchModelResolution {
  const catalogMatch = (name: string): string | null =>
    resolveCatalogModel(name, 'livebench').canonicalModelId;
  const trimmed = rawName.trim();
  const exactModelId = catalogMatch(trimmed);
  if (exactModelId) return { canonicalModelId: exactModelId, effort: null };
  const fullSlug = slugify(trimmed);
  for (const transform of SLUG_TRANSFORMS) {
    const match = fullSlug.match(transform);
    const canonicalModelId = match && catalogMatch(match[1]!);
    if (canonicalModelId) return { canonicalModelId, effort: match[2] ?? null };
  }
  return { canonicalModelId: null, effort: null };
}

export function extractLiveBenchMetadata(mainJs: string): LiveBenchMetadata {
  const releasesMatch = mainJs.match(
    /\["20\d\d-\d\d-\d\d"(?:,"20\d\d-\d\d-\d\d")*\]/u,
  );
  if (!releasesMatch) {
    throw new Error(
      'Could not extract releases array from LiveBench main.js bundle',
    );
  }
  const releases = JSON.parse(releasesMatch[0]) as string[];
  const latestRelease = releases[releases.length - 1]!;

  const cacheMatch = mainJs.match(/\?v=(\d+)/u);
  if (!cacheMatch || !cacheMatch[1]) {
    throw new Error(
      'Could not extract cacheVersion (?v=...) from LiveBench main.js bundle',
    );
  }
  const cacheVersion = cacheMatch[1];

  return { latestRelease, cacheVersion };
}

export interface MaterializeLiveBenchContext {
  tableEvidenceId: string;
  categoriesEvidenceId: string;
  tableUrl: string;
}

export interface MaterializeLiveBenchResult {
  candidates: CandidateResult[];
  release: string;
  populationRows: number;
  /** Missing tasks or categories, for the snapshot's validation report. */
  discrepancies: string[];
  unresolvedModels: string[];
}

export function materializeLiveBench(
  mainJs: string,
  tableCsv: string,
  categoriesJsonStr: string,
  observedAt: string,
  context: MaterializeLiveBenchContext,
): MaterializeLiveBenchResult {
  const { latestRelease } = extractLiveBenchMetadata(mainJs);

  const categories = JSON.parse(categoriesJsonStr) as Record<string, string[]>;
  const tableRows = parseCsv(tableCsv.trim());
  if (tableRows.length < 2) {
    throw new Error('LiveBench table CSV contains no data rows');
  }

  const headerRow = tableRows[0]!;
  const modelColIndex = headerRow.indexOf('model');
  if (modelColIndex === -1) {
    throw new Error('LiveBench table CSV header is missing "model" column');
  }

  const taskColumnIndices = new Map<string, number>();
  headerRow.forEach((colName, index) => {
    if (index !== modelColIndex && colName.trim()) {
      taskColumnIndices.set(colName.trim(), index);
    }
  });

  const discrepancies: string[] = [];
  const unresolvedModels = new Set<string>();

  // Check category task column mapping against CSV header
  for (const [catName, tasks] of Object.entries(categories)) {
    for (const task of tasks) {
      if (!taskColumnIndices.has(task)) {
        discrepancies.push(
          `Category "${catName}" task "${task}" is missing from table CSV columns`,
        );
      }
    }
  }

  const dataRows = tableRows.slice(1);
  const populationRows = dataRows.length;
  const candidates: CandidateResult[] = [];

  for (const row of dataRows) {
    const rawName = row[modelColIndex]?.trim();
    if (!rawName) continue;

    const { canonicalModelId, effort } = resolveLiveBenchModel(rawName);
    if (canonicalModelId === null) unresolvedModels.add(rawName);
    const profileId = canonicalModelId
      ? `${canonicalModelId}-${effort ?? 'default'}-livebench-no-tools`
      : null;

    for (const [catName, config] of Object.entries(
      APPROVED_LIVEBENCH_CATEGORIES,
    )) {
      const taskNames = categories[catName] ?? [];
      if (taskNames.length === 0) {
        discrepancies.push(
          `Approved category "${catName}" has no task list in categories JSON`,
        );
        continue;
      }

      const scores: number[] = [];
      for (const task of taskNames) {
        const colIdx = taskColumnIndices.get(task);
        if (colIdx === undefined) continue;
        const rawCell = row[colIdx];
        if (rawCell === undefined || rawCell.trim() === '') continue;
        const val = Number(rawCell);
        if (Number.isFinite(val)) {
          scores.push(val);
        }
      }

      if (scores.length !== taskNames.length) {
        discrepancies.push(
          `Model "${rawName}" category "${catName}" missing task values (${scores.length}/${taskNames.length})`,
        );
      }

      const avgScore =
        scores.length > 0
          ? scores.reduce((sum, v) => sum + v, 0) / scores.length
          : null;

      if (avgScore === null) continue;

      const benchmarkId = config.benchmarkId;
      const id = `livebench-${latestRelease}:${benchmarkId}:${slugify(rawName)}`;

      const candidate: CandidateResult = {
        schemaVersion: 'candidate-result-v1',
        id,
        sourceId: 'livebench',
        sourceRole: 'ORGANIZER',
        benchmarkId,
        benchmarkVersion: latestRelease,
        model: {
          rawName,
          canonicalModelId,
          profileId,
        },
        profile: {
          effort,
          thinking: null,
          tools: false,
          harness: null,
          contextWindowTokens: null,
          quantization: null,
          attempts: 1,
        },
        metric: {
          id: 'category-average',
          name: config.metricName,
          unit: 'percent',
          higherIsBetter: true,
        },
        rawScore: avgScore,
        normalizedScore: avgScore,
        acquisitionStatus: 'FULL',
        inclusion: 'INCLUDED',
        exclusionReason: null,
        sourceUrl: context.tableUrl,
        observedAt,
        sourcePublishedAt: `${latestRelease}T00:00:00.000Z`,
        evidenceIds: [context.tableEvidenceId, context.categoriesEvidenceId],
        provenance: {
          benchmarkId: {
            evidenceId: context.categoriesEvidenceId,
            locator: `$.${catName}`,
            method: 'EXPORT',
          },
          rawScore: {
            evidenceId: context.tableEvidenceId,
            locator: `row[model="${rawName}"] averaged over ${catName} task columns`,
            method: 'EXPORT',
          },
        },
      };

      candidates.push(CandidateResultSchema.parse(candidate));
    }
  }

  candidates.sort((a, b) => a.id.localeCompare(b.id));

  return {
    candidates,
    release: latestRelease,
    populationRows,
    discrepancies,
    unresolvedModels: [...unresolvedModels],
  };
}
