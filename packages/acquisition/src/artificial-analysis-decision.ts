import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';

import {
  asRecord,
  parseEffort,
  resolveExactModelName,
  resolveModel,
  slugify,
} from './materializer-utils.js';

/**
 * The Artificial Analysis Decision Index and its six evaluations (adopted
 * 2026-12-16, user decision). Decision models return a probability for each
 * option of a fixed answer set and produce no text; AA ranks them together
 * with the language models it also runs in that format. Each evaluation
 * page's `contestants` array lists every contestant with all six headline
 * scores; candidates come from each evaluation's own page, where that score
 * is the headline chart, and the index page supplies the Decision Index used
 * only to rank the Decision preset group.
 */

const SOURCE_ID = 'artificial-analysis';
const EVALUATION_URL = 'https://artificialanalysis.ai/evaluations';

export const DECISION_INDEX_SLUG = 'artificial-analysis-decision-index';
export const DECISION_INDEX_BENCHMARK_ID = 'artificial-analysis-decision-index';
const DECISION_INDEX_NAME = 'Artificial Analysis Decision Index';
const DECISION_INDEX_EXCLUSION_REASON =
  'External composite is used only to rank the Decision preset group; including it would double-count its six constituent evaluations.';

export interface DecisionEvaluation {
  /** Evaluation page slug, also the benchmark ID. */
  slug: string;
  /** The name AA's page title starts with, before any version. */
  displayName: string;
  /** The contestant `scores` key the page charts as its headline. */
  field: string;
  metricId: string;
  metricName: string;
  sourceRole: 'ORGANIZER' | 'INDEPENDENT';
}

/**
 * Headline metrics as each evaluation page charts them first (verified
 * 2026-12-16): the Decision Score, accuracy less the Brier score of the chosen
 * answer's probability on 0-100, and for AA-Symmetry the Symmetry Score. The
 * accuracy, all-pass and non-hallucination rates on the same rows are not
 * materialized. AA's own benchmarks are ORGANIZER; its runs of NVIDIA's
 * When2Call, TypeSafe's O*NET set and Humanity's Last Exam are INDEPENDENT.
 */
export const DECISION_EVALUATIONS: readonly DecisionEvaluation[] = [
  {
    slug: 'aa-paperclip',
    displayName: 'AA-Paperclip',
    field: 'documentDecisionDecisionScore',
    metricId: 'decision-score',
    metricName: 'Decision Score',
    sourceRole: 'ORGANIZER',
  },
  {
    slug: 'evalsafe-onet-aa',
    displayName: 'EvalSafe-O*NET-AA',
    field: 'evalsafeOnetDecisionScore',
    metricId: 'decision-score',
    metricName: 'Decision Score',
    sourceRole: 'INDEPENDENT',
  },
  {
    slug: 'when2call',
    displayName: 'When2Call',
    field: 'when2callDecisionScore',
    metricId: 'decision-score',
    metricName: 'Decision Score',
    sourceRole: 'INDEPENDENT',
  },
  {
    slug: 'aa-omniscience-decision',
    displayName: 'AA-Omniscience-Decision',
    field: 'omniscienceDecisionScore',
    metricId: 'decision-score',
    metricName: 'Decision Score',
    sourceRole: 'ORGANIZER',
  },
  {
    slug: 'hle-multichoice',
    displayName: 'HLE-MultiChoice',
    field: 'hleDecisionScore',
    metricId: 'decision-score',
    metricName: 'Decision Score',
    sourceRole: 'INDEPENDENT',
  },
  {
    slug: 'aa-symmetry',
    displayName: 'AA-Symmetry',
    field: 'invarianceSymmetry',
    metricId: 'symmetry-score',
    metricName: 'Symmetry Score',
    sourceRole: 'ORGANIZER',
  },
];

/** Pages one refresh reads, index first. */
export const ARTIFICIAL_ANALYSIS_DECISION_SLUGS = [
  DECISION_INDEX_SLUG,
  ...DECISION_EVALUATIONS.map(({ slug }) => slug),
] as const;

export const isArtificialAnalysisDecisionSlug = (slug: string): boolean =>
  (ARTIFICIAL_ANALYSIS_DECISION_SLUGS as readonly string[]).includes(slug);

export const decisionPageUrl = (slug: string): string =>
  `${EVALUATION_URL}/${slug}`;

export interface DecisionPage {
  slug: string;
  sourceUrl: string;
  evidenceId: string;
  retrievedAt: string;
  html: string;
}

/**
 * The Next.js flight stream as one text: every `self.__next_f.push([1,"…"])`
 * string literal decoded with JSON rules and concatenated, so an object split
 * across pushes is whole again. Text without pushes is returned unchanged.
 */
export const flightText = (html: string): string => {
  const parts: string[] = [];
  for (const match of html.matchAll(
    /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/gu,
  )) {
    parts.push(JSON.parse(`"${match[1]!}"`) as string);
  }
  return parts.length ? parts.join('') : html;
};

export const balancedArray = (text: string, start: number): string | null => {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '[' || char === '{') depth += 1;
    else if (char === ']' || char === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(start, index + 1);
    }
  }
  return null;
};

export type DecisionContestant = Record<string, unknown>;

/** The page's `contestants` array; exactly one is expected. */
export const extractDecisionContestants = (
  html: string,
): DecisionContestant[] => {
  const text = flightText(html);
  const marker = '"contestants":[';
  const first = text.indexOf(marker);
  if (first < 0) throw new Error('No contestants array in the page');
  if (text.indexOf(marker, first + 1) >= 0)
    throw new Error('More than one contestants array in the page');
  const slice = balancedArray(text, first + marker.length - 1);
  if (!slice) throw new Error('Unterminated contestants array');
  const parsed: unknown = JSON.parse(slice);
  if (!Array.isArray(parsed)) throw new Error('contestants is not an array');
  return parsed.map((entry, index) => {
    const record = asRecord(entry);
    if (!record) throw new Error(`Contestant ${index} is not an object`);
    return record;
  });
};

/** The first metric the page charts: its headline. */
const headlineMetric = (html: string): string | null =>
  /"metric":"([A-Za-z0-9_]+)"/u.exec(flightText(html))?.[1] ?? null;

/**
 * The version in the page title, `<name> v<version> …`, or null when the title
 * names none. A title that does not start with the expected name fails: the
 * page is no longer the evaluation this adapter reads.
 */
export const decisionPageVersion = (
  html: string,
  displayName: string,
): string | null => {
  const title = /<title>([^<]*)<\/title>/u.exec(html)?.[1]?.trim();
  if (title === undefined) throw new Error(`${displayName}: page has no title`);
  if (!title.startsWith(displayName))
    throw new Error(
      `${displayName}: page title ${JSON.stringify(title)} names another evaluation`,
    );
  const rest = title.slice(displayName.length);
  return /^ (v\d+(?:\.\d+)*)\b/u.exec(rest)?.[1] ?? null;
};

const stringField = (row: DecisionContestant, key: string): string | null => {
  const value = row[key];
  return typeof value === 'string' && value.trim() ? value : null;
};

const scoreOf = (row: DecisionContestant, field: string): number | null => {
  const value = asRecord(row.scores)?.[field];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

/**
 * Language models carry their effort in the name, read as for every AA row.
 * Any other kind (AA labels decision models `decisionModel`) has no effort and
 * resolves only on its whole name, so `GPT-6 Luna (Decisions)` never falls
 * back to the language model GPT-6 Luna. OpenAI documents it as GPT-6 Luna
 * served through the Decisions API, not a separate model, but profiles have no
 * serving-mode dimension, so it stays unresolved rather than being credited to
 * a language-model profile.
 */
export const decisionContestantIdentity = (row: DecisionContestant) => {
  const rawName = stringField(row, 'name');
  const modelSlug = stringField(row, 'modelSlug');
  if (!rawName || !modelSlug) return null;
  const kind = stringField(row, 'kind') ?? 'unknown';
  if (kind === 'llm') {
    const resolved = resolveModel(rawName, SOURCE_ID, null);
    return {
      rawName,
      modelSlug,
      kind,
      canonicalModelId: resolved.canonicalModelId,
      profileId: resolved.profileId,
      effort: parseEffort(rawName),
    };
  }
  const resolved = resolveExactModelName(rawName, SOURCE_ID);
  return {
    rawName,
    modelSlug,
    kind,
    canonicalModelId: resolved.canonicalModelId,
    profileId: resolved.profileId,
    effort: null,
  };
};

type Identity = NonNullable<ReturnType<typeof decisionContestantIdentity>>;

const baseCandidate = (
  page: DecisionPage,
  identity: Identity,
  locator: string,
) => ({
  schemaVersion: 'candidate-result-v1' as const,
  sourceId: SOURCE_ID,
  model: {
    rawName: identity.rawName,
    canonicalModelId: identity.canonicalModelId,
    profileId: identity.profileId,
  },
  profile: {
    effort: identity.effort,
    thinking: null,
    tools: null,
    harness: null,
    contextWindowTokens: null,
    quantization: null,
    attempts: null,
  },
  acquisitionStatus: 'PARTIAL_SOURCE' as const,
  sourceUrl: page.sourceUrl,
  observedAt: page.retrievedAt,
  sourcePublishedAt: null,
  evidenceIds: [page.evidenceId],
  provenance: {
    'model.rawName': {
      evidenceId: page.evidenceId,
      method: 'NEXT_RSC' as const,
      locator: `${locator}; name`,
    },
    rawScore: {
      evidenceId: page.evidenceId,
      method: 'NEXT_RSC' as const,
      locator,
    },
  },
});

const contestantLocator = (row: DecisionContestant, path: string): string =>
  `contestants[contestantSlug=${stringField(row, 'contestantSlug') ?? stringField(row, 'modelSlug') ?? 'unknown'}].${path}`;

const assertUniqueSlugs = (
  slug: string,
  contestants: readonly DecisionContestant[],
) => {
  const seen = new Set<string>();
  for (const row of contestants) {
    const modelSlug = stringField(row, 'modelSlug');
    if (!modelSlug) continue;
    const key = slugify(modelSlug);
    if (seen.has(key))
      throw new Error(`${slug}: modelSlug ${modelSlug} is listed twice`);
    seen.add(key);
  }
};

export interface DecisionMaterializeResult {
  candidates: CandidateResult[];
  report: string[];
}

/**
 * Candidates for the six evaluations and the Decision Index from the captured
 * decision pages. Returns nothing when the capture has no decision pages
 * (snapshots taken before 2026-12-16). Every page must be present once.
 */
export const materializeArtificialAnalysisDecision = (
  pages: readonly DecisionPage[],
): DecisionMaterializeResult => {
  if (pages.length === 0) return { candidates: [], report: [] };
  const bySlug = new Map<string, DecisionPage>();
  for (const page of pages) {
    if (bySlug.has(page.slug))
      throw new Error(`Decision page ${page.slug} captured twice`);
    bySlug.set(page.slug, page);
  }
  const missing = ARTIFICIAL_ANALYSIS_DECISION_SLUGS.filter(
    (slug) => !bySlug.has(slug),
  );
  if (missing.length)
    throw new Error(`Decision pages missing: ${missing.join(', ')}`);

  const candidates: CandidateResult[] = [];
  const indexPage = bySlug.get(DECISION_INDEX_SLUG)!;
  const indexVersion = decisionPageVersion(indexPage.html, DECISION_INDEX_NAME);
  if (indexVersion === null)
    throw new Error('The Decision Index page title states no version');
  const indexContestants = extractDecisionContestants(indexPage.html);
  assertUniqueSlugs(DECISION_INDEX_SLUG, indexContestants);
  const indexScores = new Map<string, DecisionContestant>();
  const kinds = new Map<string, number>();
  const unresolved: string[] = [];
  for (const row of indexContestants) {
    const identity = decisionContestantIdentity(row);
    const score =
      typeof row.indexScore === 'number' && Number.isFinite(row.indexScore)
        ? row.indexScore
        : null;
    if (!identity || score === null) continue;
    indexScores.set(slugify(identity.modelSlug), row);
    kinds.set(identity.kind, (kinds.get(identity.kind) ?? 0) + 1);
    if (identity.canonicalModelId === null) unresolved.push(identity.rawName);
    const locator = contestantLocator(row, 'indexScore');
    candidates.push(
      CandidateResultSchema.parse({
        ...baseCandidate(indexPage, identity, locator),
        id: `${SOURCE_ID}:${slugify(identity.modelSlug)}:decision-index-${slugify(indexVersion)}`,
        sourceRole: 'ORGANIZER',
        benchmarkId: DECISION_INDEX_BENCHMARK_ID,
        benchmarkVersion: indexVersion,
        metric: {
          id: 'index-score',
          name: DECISION_INDEX_NAME,
          unit: 'index points',
          higherIsBetter: true,
        },
        rawScore: score,
        normalizedScore: null,
        inclusion: 'EXCLUDED',
        exclusionReason: DECISION_INDEX_EXCLUSION_REASON,
      }),
    );
  }

  const rows: string[] = [];
  for (const evaluation of DECISION_EVALUATIONS) {
    const page = bySlug.get(evaluation.slug)!;
    const headline = headlineMetric(page.html);
    if (headline !== evaluation.field)
      throw new Error(
        `${evaluation.slug}: headline metric is ${headline ?? 'missing'}, expected ${evaluation.field}`,
      );
    const version = decisionPageVersion(page.html, evaluation.displayName);
    const contestants = extractDecisionContestants(page.html);
    assertUniqueSlugs(evaluation.slug, contestants);
    let made = 0;
    let agree = 0;
    const disagree: string[] = [];
    const seen = new Set<string>();
    for (const row of contestants) {
      const identity = decisionContestantIdentity(row);
      const score = scoreOf(row, evaluation.field);
      if (!identity || score === null) continue;
      if (score < 0 || score > 100)
        throw new Error(
          `${evaluation.slug}: ${identity.modelSlug} ${evaluation.field}=${score} is outside 0-100`,
        );
      const key = slugify(identity.modelSlug);
      seen.add(key);
      const indexRow = indexScores.get(key);
      const indexValue = indexRow ? scoreOf(indexRow, evaluation.field) : null;
      if (indexValue === score) agree += 1;
      else
        disagree.push(
          `\`${identity.modelSlug}\` (index page ${indexValue ?? 'missing'})`,
        );
      const locator = contestantLocator(row, `scores.${evaluation.field}`);
      candidates.push(
        CandidateResultSchema.parse({
          ...baseCandidate(page, identity, locator),
          id: `${SOURCE_ID}:${evaluation.slug}:${key}`,
          sourceRole: evaluation.sourceRole,
          benchmarkId: evaluation.slug,
          benchmarkVersion: version,
          metric: {
            id: evaluation.metricId,
            name: evaluation.metricName,
            unit: 'points',
            higherIsBetter: true,
          },
          rawScore: score,
          normalizedScore: score,
          inclusion: 'INCLUDED',
          exclusionReason: null,
        }),
      );
      made += 1;
    }
    const indexOnly = [...indexScores.keys()].filter((key) => !seen.has(key));
    rows.push(
      `| \`${evaluation.slug}\` | ${version ?? 'none stated'} | \`${evaluation.field}\` | ${made} | ${agree} | ${disagree.length || indexOnly.length ? [...disagree, ...indexOnly.map((key) => `\`${key}\` (index page only)`)].join(', ') : 'none'} |`,
    );
  }

  const report = [
    '## Decision Index and decision evaluations',
    '',
    `- Integrated on 2026-12-16 (user decision). \`/evaluations/${DECISION_INDEX_SLUG}\` (${DECISION_INDEX_NAME} ${indexVersion}) contestants with an index score: ${indexScores.size} (${[
      ...kinds,
    ]
      .toSorted(([left], [right]) => left.localeCompare(right))
      .map(([kind, count]) => `${kind} ${count}`)
      .join(
        ', ',
      )}). The index is \`EXCLUDED\` and only ranks the Decision preset group.`,
    `- Contestants without a catalog identity (language models by name and effort suffix, other kinds by exact whole name): ${unresolved.length}${unresolved.length ? ` (${unresolved.toSorted().join(', ')})` : ''}.`,
    '- Each evaluation is read from its own page, where the field is the headline chart, and compared with the same contestant on the index page.',
    '',
    '| Evaluation page | Version | Headline field | Candidates | Equal on the index page | Differs or missing |',
    '|---|---|---|---:|---:|---|',
    ...rows,
    '',
    '- Accuracy, all-pass, non-hallucination rates, calibration bins and per-contestant cost and time are not materialized.',
    '',
  ];
  return { candidates, report };
};
