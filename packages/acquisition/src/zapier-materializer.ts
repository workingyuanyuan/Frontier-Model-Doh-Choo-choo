import {
  AcquisitionBudget,
  AcquisitionLimitError,
  mapAcquisitionItems,
} from './acquisition-policy.js';
import { publicHttpsUrl } from './safe-network.js';
import {
  CandidateResultSchema,
  CostRecordSchema,
  type CandidateResult,
  type CostRecord,
} from '@llm-bench/benchmark-data';

import {
  normalizeSourceEffort,
  resolveCatalogModel,
  slugify,
  stripTrailingConfiguration,
} from './materializer-utils.js';

export const ZAPIER_SOURCE_ID = 'zapier-automationbench';
export const ZAPIER_PAGE_URL = 'https://zapier.com/benchmarks';
/** AutomationBench 1.0.x (657 tasks, one trial, task_completed_correctly). */
export const ZAPIER_BENCHMARK_ID = 'automationbench';
/**
 * AutomationBench 1.5.x (100 reviewed tasks, five trials, pass^5). A different
 * task set whose scores Zapier reports separately from 1.0, so it never shares
 * the 1.0 benchmark ID.
 */
export const ZAPIER_V15_BENCHMARK_ID = 'automationbench-1-5';
export const ZAPIER_V1_VERSION_PATTERN = /^1\.0\.\d+$/u;
export const ZAPIER_V15_VERSION_PATTERN = /^1\.5\.\d+$/u;
export const ZAPIER_V15_TRIALS = 5;
export const ZAPIER_ROUTE_FEATURE = 'task_completed_correctly';
/**
 * Adopted for product scoring and cost aggregation on 2026-08-23. Before that
 * ruling every parsed row carried this reason and was EXCLUDED wholesale; the
 * constant stays exported so the ruling that lifted it is greppable and so a
 * future re-freeze does not have to reinvent the wording.
 */
export const ZAPIER_ADOPTION_PENDING_REASON =
  'Zapier is retained as reviewed source data but is not approved for product scoring or cost aggregation until the post-N source-adoption review.';

const ZAPIER_ADOPTED_NOTE =
  'Adopted for product scoring and cost aggregation by user ruling on 2026-08-23. Rows are excluded only for a row-specific reason.';

const ZAPIER_UNRESOLVED_EFFORT_REASON_PREFIX =
  'Unrecognised configuration segment';

export const ZAPIER_PROMO_NOTE =
  '*Promotional pricing is available for both Gemini models; Ranking and Cost / task reflect standard list pricing. Gemini 3.7 Flash: $0.30 / task through Dec 31, 2026. Gemini 3.8 Flash: $0.27 (Medium) / $0.31 (High) per task.';
export const ZAPIER_DEDICATED_NOTE =
  '†Dedicated-deployment pricing; not directly comparable to per-token API cost.';

export interface ZapierLeaderboardRow {
  rank: number;
  model: string;
  scoreText: string;
  rawCost: string;
}

interface ZapierFootnotes {
  promoNote: string | null;
  fallbackNote: string | null;
  /** § on a model name: initial results that the source will re-run. */
  provisionalNote: string | null;
  deepseekPricingNote: string | null;
  dedicatedDeploymentNote: string | null;
}

export interface ParsedZapierModule extends ZapierFootnotes {
  version: string;
  rows: ZapierLeaderboardRow[];
}

export interface FoundZapierRouteModule {
  url: string;
  text: string;
  discoveredModuleCount: number;
}

export interface MaterializeZapierContext {
  moduleEvidenceId: string;
  pageEvidenceId: string;
  moduleUrl: string;
  observedAt: string;
  discoveredModuleCount: number;
}

export interface ZapierBoardSummary {
  benchmarkId: string;
  version: string;
  rowCount: number;
  maxRank: number;
  costRecordsCount: number;
  resolvedRowsCount: number;
  unresolvedRowsCount: number;
  unresolvedModels: string[];
  excludedCandidatesCount: number;
  missingCostRowsCount: number;
  starredCostRowsCount: number;
  fallbackCostRowsCount: number;
  provisionalRowsCount: number;
  deepseekPriceRowsCount: number;
  dedicatedCostRowsCount: number;
}

/**
 * Top-level counts describe the AutomationBench 1.0 board (`automationbench`);
 * `v15` describes the 1.5 board, or is null for modules captured before 1.5.
 * `candidates` and `costs` hold both boards.
 */
export interface MaterializeZapierResult extends ZapierBoardSummary {
  candidates: CandidateResult[];
  costs: CostRecord[];
  validationReport: string;
  v15:
    | (ZapierBoardSummary & {
        tasks: number;
        trials: number;
      })
    | null;
}

const moduleUrlPattern =
  /(?:https?:\/\/|\/)[^"'\s<>]+\.mjs(?:\?[^"'\s<>]*)?/giu;

export function extractZapierModuleUrls(
  html: string,
  pageUrl = ZAPIER_PAGE_URL,
): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(moduleUrlPattern)) {
    const raw = match[0]?.replaceAll('&amp;', '&');
    if (!raw) continue;
    try {
      const url = new URL(raw, pageUrl);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        urls.add(url.href);
      }
    } catch {
      // Ignore malformed unrelated markup; the required feature search below
      // still fails closed when no route module can be found.
    }
  }
  return [...urls].toSorted((left, right) => left.localeCompare(right));
}

export async function findZapierRouteModule(
  html: string,
  loadModule: (url: string) => Promise<string>,
  pageUrl = ZAPIER_PAGE_URL,
  budget = new AcquisitionBudget(),
): Promise<FoundZapierRouteModule> {
  const urls = extractZapierModuleUrls(html, pageUrl);
  if (urls.length === 0) {
    throw new Error('Zapier benchmarks page contains no .mjs module URLs');
  }

  // Validate literal destinations and discovery count before dispatching anything.
  urls.forEach((url) => publicHttpsUrl(url));
  const loaded = await mapAcquisitionItems(urls, budget, async (url) => {
    try {
      const text = await loadModule(url);
      return text.includes(ZAPIER_ROUTE_FEATURE) ? { url, text } : null;
    } catch (error) {
      if (error instanceof AcquisitionLimitError) throw error;
      return null;
    }
  });
  const matches = loaded.filter(
    (entry): entry is { url: string; text: string } =>
      entry !== null && entry.text.includes(ZAPIER_ROUTE_FEATURE),
  );

  if (matches.length === 0) {
    throw new Error(
      `No Zapier route module contains required feature ${JSON.stringify(ZAPIER_ROUTE_FEATURE)}`,
    );
  }
  if (matches.length > 1) {
    throw new Error(
      `Multiple Zapier route modules contain required feature ${JSON.stringify(ZAPIER_ROUTE_FEATURE)}: ${matches.map(({ url }) => url).join(', ')}`,
    );
  }

  return { ...matches[0]!, discoveredModuleCount: urls.length };
}

const leaderboardRowPattern =
  /\[\s*(\d+)\s*,\s*`([^`]*)`\s*,\s*`([0-9]+(?:\.[0-9]+)?%)`\s*,\s*`([^`]*)`\s*\]/gu;

// Backtick strings without line breaks are display text in the compiled
// module; multi-line strings are CSS or code and never carry footnotes.
const singleLineStringPattern = /`([^`\r\n]*)`/gu;
// A footnote starts at a marker that opens the string or follows whitespace,
// and is followed by its text (optionally after one space). It runs until the
// next such marker, so one paragraph may carry several footnotes.
const footnoteStartPattern = /(?:^|(?<=\s))[*§‡†](?=\s?[A-Z0-9])/gu;

type FootnoteMarker = '*' | '§' | '‡' | '†';

/**
 * Every distinct footnote per marker, in source order. Since AutomationBench
 * 1.5 one module renders the 1.5 board and the 1.0 archive, each with its own
 * footnote paragraph, so a marker may have several notes; each must still
 * pass its semantics check.
 */
function extractZapierFootnotes(
  moduleText: string,
): Record<FootnoteMarker, string[]> {
  const notes: Record<FootnoteMarker, string[]> = {
    '*': [],
    '§': [],
    '‡': [],
    '†': [],
  };
  for (const match of moduleText.matchAll(singleLineStringPattern)) {
    const text = match[1]!;
    const starts = [...text.matchAll(footnoteStartPattern)].map(
      (start) => start.index,
    );
    starts.forEach((offset, index) => {
      const note = text.slice(offset, starts[index + 1] ?? text.length).trim();
      const marker = note[0] as FootnoteMarker;
      if (!notes[marker].includes(note)) notes[marker].push(note);
    });
  }
  return notes;
}

const joinNotes = (notes: string[]): string | null =>
  notes.length === 0 ? null : notes.join(' | ');

// Zapier reuses § across leaderboard revisions: first for a fallback-model
// cost caveat, since October 2026 for provisional launch-version scores.
const isProvisionalNote = (note: string) =>
  /initial/iu.test(note) && /launch[\s-]version/iu.test(note);
const isFallbackNote = (note: string) =>
  /fallback/iu.test(note) && /excludes fallback tokens/iu.test(note);

function parseZapierFootnotes(moduleText: string): ZapierFootnotes {
  const notes = extractZapierFootnotes(moduleText);
  // A starred amount is kept only because the page says it is the standard
  // list price; a promo price would not be comparable with the other rows.
  for (const note of notes['*']) {
    if (!/promo/iu.test(note) || !/list pric/iu.test(note)) {
      throw new Error(
        `Zapier promotional pricing footnote has unsupported semantics: ${note}`,
      );
    }
  }
  for (const note of notes['§']) {
    if (!isProvisionalNote(note) && !isFallbackNote(note)) {
      throw new Error(
        `Zapier § footnote has unsupported semantics (neither provisional launch-version results nor an excluded fallback cost): ${note}`,
      );
    }
  }
  for (const note of notes['‡']) {
    if (!/deepseek/iu.test(note) || !/fireworks rates/iu.test(note)) {
      throw new Error(
        `Zapier DeepSeek pricing footnote has unsupported semantics: ${note}`,
      );
    }
  }
  for (const note of notes['†']) {
    if (!/dedicated-deployment pricing/iu.test(note)) {
      throw new Error(
        `Zapier dedicated-deployment pricing footnote has unsupported semantics: ${note}`,
      );
    }
  }
  return {
    promoNote: joinNotes(notes['*']),
    provisionalNote: joinNotes(notes['§'].filter(isProvisionalNote)),
    fallbackNote: joinNotes(notes['§'].filter(isFallbackNote)),
    deepseekPricingNote: joinNotes(notes['‡']),
    dedicatedDeploymentNote: joinNotes(notes['†']),
  };
}

/** A marked row without its explanatory footnote fails the refresh. */
function requireMarkedFootnotes(
  rows: ZapierLeaderboardRow[],
  notes: ZapierFootnotes,
): void {
  if (rows.some(({ rawCost }) => rawCost.endsWith('*')) && !notes.promoNote) {
    throw new Error(
      'Zapier starred cost exists but its promo footnote is missing',
    );
  }
  if (rows.some(({ model }) => model.endsWith('§')) && !notes.provisionalNote) {
    throw new Error(
      'Zapier §-marked model exists but its provisional-results footnote is missing',
    );
  }
  if (
    rows.some(({ rawCost }) => rawCost.endsWith('§')) &&
    !notes.fallbackNote
  ) {
    throw new Error(
      'Zapier fallback cost exists but its fallback footnote is missing',
    );
  }
  if (
    rows.some(({ rawCost }) => rawCost.endsWith('‡')) &&
    !notes.deepseekPricingNote
  ) {
    throw new Error(
      'Zapier DeepSeek-marked cost exists but its pricing footnote is missing',
    );
  }
  if (
    rows.some(({ rawCost }) => rawCost.endsWith('†')) &&
    !notes.dedicatedDeploymentNote
  ) {
    throw new Error(
      'Zapier dedicated-deployment cost exists but its footnote is missing',
    );
  }
}

function requireRankSequence(ranks: number[], label: string): number {
  const maxRank = Math.max(...ranks);
  if (maxRank !== ranks.length) {
    throw new Error(
      `Zapier ${label} visible row comparison failed: maximum rank ${maxRank} != parsed rows ${ranks.length}`,
    );
  }
  if (
    new Set(ranks).size !== ranks.length ||
    ranks.some((rank) => rank < 1 || rank > ranks.length)
  ) {
    throw new Error(
      `Zapier ${label} leaderboard ranks are not a unique 1..N sequence`,
    );
  }
  return maxRank;
}

const versionAssignmentPattern = /\b[A-Za-z_$][\w$]*\s*=\s*`(\d+\.\d+\.\d+)`/gu;

const prefixBefore = (moduleText: string, offset: number): string =>
  moduleText.slice(Math.max(0, offset - 1_500), offset);

/**
 * Parses the four-column AutomationBench 1.0 board. Since 1.5 (seen
 * 2026-12-08) the page renders it as the "1.0 archive" tab from the same
 * route module, and Zapier still scores new models on it while 1.5 fills in.
 */
export function parseZapierRouteModule(moduleText: string): ParsedZapierModule {
  if (!moduleText.includes(ZAPIER_ROUTE_FEATURE)) {
    throw new Error(
      `Zapier route module is missing required feature ${JSON.stringify(ZAPIER_ROUTE_FEATURE)}`,
    );
  }

  const rowMatches = [...moduleText.matchAll(leaderboardRowPattern)];
  const rows = rowMatches.map((match): ZapierLeaderboardRow => ({
    rank: Number(match[1]),
    model: match[2]!,
    scoreText: match[3]!,
    rawCost: match[4]!,
  }));
  if (rows.length === 0) {
    throw new Error('Zapier route module contains no leaderboard rows');
  }
  // Validate every visible price while parsing the source. The exact parser
  // below deliberately rejects unknown or combined markers instead of making a
  // potentially incomparable amount look like an ordinary task cost.
  for (const row of rows) parseZapierCost(row.rawCost);

  const version = [
    ...prefixBefore(moduleText, rowMatches[0]?.index ?? 0).matchAll(
      versionAssignmentPattern,
    ),
  ].at(-1)?.[1];
  if (!version) {
    throw new Error('Zapier AutomationBench version was not found');
  }
  // `automationbench` holds 1.0.x only; another line needs its own review.
  if (!ZAPIER_V1_VERSION_PATTERN.test(version)) {
    throw new Error(
      `Zapier four-column board is version ${version}, not the reviewed 1.0 line of ${ZAPIER_BENCHMARK_ID}; review the source before mapping it`,
    );
  }

  requireRankSequence(
    rows.map(({ rank }) => rank),
    'AutomationBench 1.0',
  );

  // The Framer module is versioned independently of this parser. Extract the
  // displayed note text so a wording update (such as the Gemini 3.8 addition)
  // remains evidence rather than being mistaken for a missing footnote.
  const notes = parseZapierFootnotes(moduleText);
  requireMarkedFootnotes(rows, notes);

  return {
    version,
    rows: rows.toSorted((left, right) => left.rank - right.rank),
    ...notes,
  };
}

const percent = '([0-9]+(?:\\.[0-9]+)?%)';
// [rank, model, pass@1, pass^5, pass@5, Cost / task, Mastery, tool calls]: the
// order the page's own row mapper reads (pass1 = e[2], passHat = e[3],
// passAt = e[4], cost = e[5], mastery = e[6], toolCalls = e[7]).
const v15RowPattern = new RegExp(
  `\\[\\s*(\\d+)\\s*,\\s*\`([^\`]*)\`\\s*,\\s*\`${percent}\`\\s*,\\s*\`${percent}\`\\s*,\\s*\`${percent}\`\\s*,\\s*\`([^\`]*)\`\\s*,\\s*\`${percent}?\`\\s*,\\s*([0-9]+(?:\\.[0-9]+)?|null)\\s*,?\\s*\\]`,
  'gu',
);
// The board constants directly precede the rows: version, tasks, trials.
const v15HeaderPattern =
  /\b[A-Za-z_$][\w$]*\s*=\s*`(\d+\.\d+\.\d+)`\s*,\s*[A-Za-z_$][\w$]*\s*=\s*(\d+)\s*,\s*[A-Za-z_$][\w$]*\s*=\s*(\d+)\s*,/gu;

export interface ZapierV15Row extends ZapierLeaderboardRow {
  /** `scoreText` is pass^5, the 1.5 headline; the rest is diagnostic only. */
  pass1Text: string;
  passAt5Text: string;
  masteryText: string | null;
  toolCalls: number | null;
}

export interface ParsedZapierV15Board {
  version: string;
  tasks: number;
  trials: number;
  rows: ZapierV15Row[];
}

/**
 * Parses the AutomationBench 1.5 board (eight-column rows). Returns null for
 * modules captured before 1.5 shipped. Fails closed when 1.5 rows exist but
 * the version, task count or trial count cannot be read, or when the board
 * belongs to a version line other than the reviewed 1.5.
 */
export function parseZapierV15Board(
  moduleText: string,
): ParsedZapierV15Board | null {
  const rowMatches = [...moduleText.matchAll(v15RowPattern)];
  if (rowMatches.length === 0) return null;
  const rows = rowMatches.map((match): ZapierV15Row => ({
    rank: Number(match[1]),
    model: match[2]!,
    pass1Text: match[3]!,
    scoreText: match[4]!,
    passAt5Text: match[5]!,
    rawCost: match[6]!,
    masteryText: match[7] ?? null,
    toolCalls: match[8] === 'null' ? null : Number(match[8]),
  }));
  for (const row of rows) parseZapierCost(row.rawCost);

  const header = [
    ...prefixBefore(moduleText, rowMatches[0]?.index ?? 0).matchAll(
      v15HeaderPattern,
    ),
  ].at(-1);
  if (!header) {
    throw new Error(
      'Zapier AutomationBench 1.5 version, task count and trial count were not found before the board rows',
    );
  }
  const version = header[1]!;
  const tasks = Number(header[2]);
  const trials = Number(header[3]);
  if (!ZAPIER_V15_VERSION_PATTERN.test(version)) {
    throw new Error(
      `Zapier eight-column board is version ${version}, not the reviewed 1.5 line of ${ZAPIER_V15_BENCHMARK_ID}; review the source before mapping it`,
    );
  }
  // pass^k is the reviewed headline only for the reviewed trial count.
  if (trials !== ZAPIER_V15_TRIALS) {
    throw new Error(
      `Zapier AutomationBench ${version} reports ${trials} trials per task; the reviewed headline is pass^${ZAPIER_V15_TRIALS}`,
    );
  }
  if (!Number.isInteger(tasks) || tasks <= 0) {
    throw new Error(`Invalid Zapier AutomationBench task count: ${tasks}`);
  }
  requireRankSequence(
    rows.map(({ rank }) => rank),
    'AutomationBench 1.5',
  );
  requireMarkedFootnotes(rows, parseZapierFootnotes(moduleText));

  return {
    version,
    tasks,
    trials,
    rows: rows.toSorted((left, right) => left.rank - right.rank),
  };
}

interface ParsedCost {
  value: number | null;
  kind:
    | 'STANDARD'
    | 'STARRED_STANDARD'
    | 'MISSING'
    | 'DEDICATED'
    | 'FALLBACK_EXCLUDED'
    | 'FIREWORKS_STANDARD';
}

export function parseZapierCost(rawCost: string): ParsedCost {
  if (rawCost === '—') return { value: null, kind: 'MISSING' };
  const dedicated = rawCost.match(/^\$(\d+(?:\.\d+)?)†$/u);
  if (dedicated) return { value: null, kind: 'DEDICATED' };
  const fallback = rawCost.match(/^\$(\d+(?:\.\d+)?)§$/u);
  if (fallback) return { value: null, kind: 'FALLBACK_EXCLUDED' };
  const fireworks = rawCost.match(/^\$(\d+(?:\.\d+)?)‡$/u);
  if (fireworks) {
    return { value: Number(fireworks[1]), kind: 'FIREWORKS_STANDARD' };
  }
  const starred = rawCost.match(/^\$(\d+(?:\.\d+)?)\*$/u);
  if (starred) {
    return { value: Number(starred[1]), kind: 'STARRED_STANDARD' };
  }
  const standard = rawCost.match(/^\$(\d+(?:\.\d+)?)$/u);
  if (standard) return { value: Number(standard[1]), kind: 'STANDARD' };
  throw new Error(`Unsupported Zapier cost value: ${JSON.stringify(rawCost)}`);
}

const trailingSegment = (rawName: string): string | null =>
  rawName.match(/\s*\(([^()]*)\)\s*$/u)?.[1]?.trim() ?? null;

const parseEffort = (
  rawName: string,
): {
  effort: string | null;
  minimal: boolean;
  low: boolean;
  recognized: boolean;
} => {
  const segment = trailingSegment(rawName);
  if (segment === null) {
    return { effort: null, minimal: false, low: false, recognized: true };
  }
  const parts = segment.split(',').map((part) => part.trim());
  let effort: string | null = null;
  let minimal = false;
  let low = false;
  let allPartsRecognized = true;

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'default fallbacks' || lower === 'default fallback') {
      continue;
    }
    const normalized =
      lower === 'none' ? 'non-reasoning' : normalizeSourceEffort(part);
    if (normalized === 'minimal') {
      effort = 'low';
      minimal = true;
    } else if (normalized !== null) {
      effort = normalized;
      low = normalized === 'low';
    } else {
      allPartsRecognized = false;
    }
  }

  if (!allPartsRecognized || effort === null) {
    return { effort: null, minimal: false, low: false, recognized: false };
  }

  return {
    effort,
    minimal,
    low,
    recognized: true,
  };
};

const profileIdFor = (
  canonicalModelId: string | null,
  effort: string | null,
): string | null =>
  canonicalModelId && effort ? `${canonicalModelId}-${slugify(effort)}` : null;

interface ParsedEntry {
  candidate: CandidateResult;
  cost: CostRecord | null;
  cleanName: string;
  minimal: boolean;
  low: boolean;
}

const appendExclusionReason = (
  current: string | null,
  additional: string,
): string => (current ? `${current} ${additional}` : additional);

interface BoardSpec {
  benchmarkId: string;
  version: string;
  /** Prefix of every row locator, naming the board the row came from. */
  label: string;
  metric: CandidateResult['metric'];
  scoreLabel: string;
  attempts: number | null;
  costMetricName: string;
  /** Cost IDs of the 1.0 board predate 1.5 and stay unchanged. */
  costIdPrefix: string;
  rows: (ZapierLeaderboardRow & { diagnostics?: string })[];
  notes: ZapierFootnotes;
}

interface MaterializedBoard {
  candidates: CandidateResult[];
  costs: CostRecord[];
  summary: ZapierBoardSummary;
  excludedReasonGroups: Map<string, string[]>;
}

function materializeBoard(
  board: BoardSpec,
  context: MaterializeZapierContext,
): MaterializedBoard {
  const versionSlug = slugify(board.version);
  const entries: ParsedEntry[] = [];
  const unresolvedModels = new Set<string>();

  for (const row of board.rows) {
    const score = Number(row.scoreText.slice(0, -1));
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new Error(
        `Invalid Zapier ${board.label} score at rank ${row.rank}: ${row.scoreText}`,
      );
    }

    // Provisional scores are adopted as published; the marker only flags
    // that Zapier will replace them after re-running the model.
    const provisional = row.model.endsWith('§');
    const displayName = provisional
      ? row.model.slice(0, -1).trimEnd()
      : row.model;
    const cleanName = stripTrailingConfiguration(displayName);
    const canonicalModelId = resolveCatalogModel(cleanName).canonicalModelId;
    const effort = parseEffort(displayName);
    const profileId = profileIdFor(canonicalModelId, effort.effort);
    if (canonicalModelId === null) unresolvedModels.add(row.model);

    // Zapier was adopted on 2026-08-23. A row is now excluded only when that
    // row itself is unusable, never because of the source it came from.
    let exclusionReason: string | null = null;
    if (canonicalModelId !== null && !effort.recognized) {
      exclusionReason = appendExclusionReason(
        exclusionReason,
        `${ZAPIER_UNRESOLVED_EFFORT_REASON_PREFIX} ${JSON.stringify(trailingSegment(displayName))} has not been reviewed as an effort tier.`,
      );
    }
    const inclusion = exclusionReason === null ? 'INCLUDED' : 'EXCLUDED';

    const model = { rawName: row.model, canonicalModelId, profileId };
    const profile = {
      effort: effort.effort,
      thinking: null,
      tools: null,
      harness: 'Zapier API mode',
      contextWindowTokens: null,
      quantization: null,
      attempts: board.attempts,
    };
    const rowSlug = `${slugify(row.model)}-rank-${row.rank}`;
    const rawCost = parseZapierCost(row.rawCost);
    const costFootnote =
      rawCost.kind === 'STARRED_STANDARD'
        ? board.notes.promoNote
        : rawCost.kind === 'FALLBACK_EXCLUDED'
          ? board.notes.fallbackNote
          : rawCost.kind === 'FIREWORKS_STANDARD'
            ? board.notes.deepseekPricingNote
            : rawCost.kind === 'DEDICATED'
              ? board.notes.dedicatedDeploymentNote
              : null;
    const rawCostLocator = [
      `${board.label} rank ${row.rank} raw Cost / task ${JSON.stringify(row.rawCost)}`,
      costFootnote === null ? null : `footnote ${JSON.stringify(costFootnote)}`,
    ]
      .filter((part): part is string => part !== null)
      .join('; ');

    const candidate = CandidateResultSchema.parse({
      schemaVersion: 'candidate-result-v1',
      id: `${ZAPIER_SOURCE_ID}:${board.benchmarkId}:${rowSlug}:${versionSlug}`,
      sourceId: ZAPIER_SOURCE_ID,
      sourceRole: 'ORGANIZER',
      benchmarkId: board.benchmarkId,
      benchmarkVersion: board.version,
      model,
      profile,
      metric: board.metric,
      rawScore: score,
      normalizedScore: score,
      acquisitionStatus: 'FULL',
      inclusion,
      exclusionReason,
      sourceUrl: ZAPIER_PAGE_URL,
      observedAt: context.observedAt,
      sourcePublishedAt: null,
      evidenceIds: [context.moduleEvidenceId, context.pageEvidenceId],
      provenance: {
        profile: {
          evidenceId: context.moduleEvidenceId,
          locator: `${board.label} rank ${row.rank} model ${JSON.stringify(row.model)}; API mode`,
          method: 'EMBEDDED_JSON',
        },
        rawScore: {
          evidenceId: context.moduleEvidenceId,
          locator: [
            `${board.label} rank ${row.rank} ${board.scoreLabel} ${JSON.stringify(row.scoreText)}`,
            row.diagnostics ?? null,
            provisional
              ? `provisional per footnote ${JSON.stringify(board.notes.provisionalNote)}`
              : null,
          ]
            .filter((part): part is string => part !== null)
            .join('; '),
          method: 'EMBEDDED_JSON',
        },
        cost: {
          evidenceId: context.moduleEvidenceId,
          locator: rawCostLocator,
          method: 'EMBEDDED_JSON',
        },
      },
    });

    const cost =
      rawCost.value === null
        ? null
        : CostRecordSchema.parse({
            schemaVersion: 'cost-record-v1',
            id: `${board.costIdPrefix}:${rowSlug}:${versionSlug}`,
            sourceId: ZAPIER_SOURCE_ID,
            model,
            profile,
            costType: 'AGENT_TASK',
            metricId: 'cost-per-task',
            metricName: board.costMetricName,
            unit: 'USD_PER_TASK',
            inputPerMillionTokens: null,
            outputPerMillionTokens: null,
            cost: rawCost.value,
            assumptionId: null,
            benchmarkId: board.benchmarkId,
            benchmarkVersion: board.version,
            inclusion,
            exclusionReason,
            sourceUrl: ZAPIER_PAGE_URL,
            observedAt: context.observedAt,
            sourcePublishedAt: null,
            evidenceIds: [context.moduleEvidenceId, context.pageEvidenceId],
            provenance: {
              cost: {
                evidenceId: context.moduleEvidenceId,
                locator: rawCostLocator,
                method: 'EMBEDDED_JSON',
              },
            },
          });

    entries.push({
      candidate,
      cost,
      cleanName,
      minimal: effort.minimal,
      low: effort.low,
    });
  }

  const entriesByModel = new Map<string, ParsedEntry[]>();
  for (const entry of entries) {
    const group = entriesByModel.get(entry.cleanName) ?? [];
    group.push(entry);
    entriesByModel.set(entry.cleanName, group);
  }
  for (const group of entriesByModel.values()) {
    if (group.some(({ minimal }) => minimal) && group.some(({ low }) => low)) {
      for (const entry of group.filter(({ minimal }) => minimal)) {
        const reason =
          'Zapier published both Minimal and Low labels for this model; minimal cannot represent low.';
        entry.candidate.inclusion = 'EXCLUDED';
        entry.candidate.exclusionReason = appendExclusionReason(
          entry.candidate.exclusionReason,
          reason,
        );
        if (entry.cost) {
          entry.cost.inclusion = 'EXCLUDED';
          entry.cost.exclusionReason = appendExclusionReason(
            entry.cost.exclusionReason,
            reason,
          );
        }
      }
    }
  }

  const candidates = entries.map(({ candidate }) => candidate);
  const costs = entries
    .map(({ cost }) => cost)
    .filter((cost): cost is CostRecord => cost !== null);
  const resolvedRowsCount = candidates.filter(
    ({ model }) => model.canonicalModelId !== null,
  ).length;
  const excluded = candidates.filter(
    ({ inclusion }) => inclusion === 'EXCLUDED',
  );
  const excludedReasonGroups = new Map<string, string[]>();
  for (const candidate of excluded) {
    const reason = candidate.exclusionReason ?? 'No exclusion reason recorded.';
    const names = excludedReasonGroups.get(reason) ?? [];
    names.push(candidate.model.rawName);
    excludedReasonGroups.set(reason, names);
  }
  const costKinds = board.rows.map(
    ({ rawCost }) => parseZapierCost(rawCost).kind,
  );
  const countKind = (kind: ParsedCost['kind']) =>
    costKinds.filter((value) => value === kind).length;

  return {
    candidates,
    costs,
    excludedReasonGroups,
    summary: {
      benchmarkId: board.benchmarkId,
      version: board.version,
      rowCount: candidates.length,
      maxRank: Math.max(...board.rows.map(({ rank }) => rank)),
      costRecordsCount: costs.length,
      resolvedRowsCount,
      unresolvedRowsCount: candidates.length - resolvedRowsCount,
      unresolvedModels: [...unresolvedModels].toSorted((left, right) =>
        left.localeCompare(right),
      ),
      excludedCandidatesCount: excluded.length,
      missingCostRowsCount: countKind('MISSING'),
      starredCostRowsCount: countKind('STARRED_STANDARD'),
      fallbackCostRowsCount: countKind('FALLBACK_EXCLUDED'),
      provisionalRowsCount: board.rows.filter(({ model }) =>
        model.endsWith('§'),
      ).length,
      deepseekPriceRowsCount: countKind('FIREWORKS_STANDARD'),
      dedicatedCostRowsCount: countKind('DEDICATED'),
    },
  };
}

const countRows = (board: MaterializedBoard): string[] => {
  const { summary } = board;
  return [
    `| Leaderboard rows parsed | ${summary.rowCount} |`,
    `| Maximum visible rank | ${summary.maxRank} |`,
    `| Cost records emitted | ${summary.costRecordsCount} |`,
    `| Missing-cost rows (—) | ${summary.missingCostRowsCount} |`,
    `| Starred standard-price rows | ${summary.starredCostRowsCount} |`,
    `| Fallback-composite rows with excluded fallback cost (§) | ${summary.fallbackCostRowsCount} |`,
    `| Provisional launch-version rows adopted (model name §) | ${summary.provisionalRowsCount} |`,
    `| Fireworks-marked standard-price rows (‡) | ${summary.deepseekPriceRowsCount} |`,
    `| Dedicated-deployment cost rows excluded from costs | ${summary.dedicatedCostRowsCount} |`,
    `| Canonically resolved rows | ${summary.resolvedRowsCount} |`,
    `| Canonically unresolved rows | ${summary.unresolvedRowsCount} |`,
    `| Distinct canonically unresolved names | ${summary.unresolvedModels.length} |`,
    `| Excluded candidate rows | ${summary.excludedCandidatesCount} |`,
    `| Excluded cost records | ${board.costs.filter(({ inclusion }) => inclusion === 'EXCLUDED').length} |`,
  ];
};

const excludedRows = (board: MaterializedBoard): string[] =>
  board.excludedReasonGroups.size === 0
    ? ['- None', '']
    : [
        '| Reason | Rows | Examples |',
        '|---|---:|---|',
        ...[...board.excludedReasonGroups.entries()].map(
          ([reason, names]) =>
            `| ${reason} | ${names.length} | ${names.slice(0, 5).join('; ')}${names.length > 5 ? '; …' : ''} |`,
        ),
        '',
      ];

const unresolvedRows = (board: MaterializedBoard): string[] =>
  board.summary.unresolvedModels.length === 0
    ? ['- None', '']
    : [...board.summary.unresolvedModels.map((name) => `- ${name}`), ''];

export function materializeZapier(
  moduleText: string,
  context: MaterializeZapierContext,
): MaterializeZapierResult {
  const parsed = parseZapierRouteModule(moduleText);
  const v15Parsed = parseZapierV15Board(moduleText);
  const notes: ZapierFootnotes = parsed;

  const v1 = materializeBoard(
    {
      benchmarkId: ZAPIER_BENCHMARK_ID,
      version: parsed.version,
      label: 'leaderboard',
      metric: {
        id: 'task-completed-correctly',
        name: ZAPIER_ROUTE_FEATURE,
        unit: 'percent',
        higherIsBetter: true,
      },
      scoreLabel: 'score',
      attempts: null,
      costMetricName: 'AutomationBench cost per task',
      costIdPrefix: `${ZAPIER_SOURCE_ID}:cost-per-task`,
      rows: parsed.rows,
      notes,
    },
    context,
  );
  const v15 =
    v15Parsed === null
      ? null
      : materializeBoard(
          {
            benchmarkId: ZAPIER_V15_BENCHMARK_ID,
            version: v15Parsed.version,
            label: 'AutomationBench 1.5 leaderboard',
            metric: {
              id: `pass-hat-${v15Parsed.trials}`,
              name: `pass^${v15Parsed.trials}`,
              unit: 'percent',
              higherIsBetter: true,
            },
            scoreLabel: `pass^${v15Parsed.trials}`,
            attempts: v15Parsed.trials,
            costMetricName: 'AutomationBench 1.5 cost per task',
            costIdPrefix: `${ZAPIER_SOURCE_ID}:cost-per-task:${ZAPIER_V15_BENCHMARK_ID}`,
            rows: v15Parsed.rows.map((row) => ({
              ...row,
              diagnostics: [
                `pass@1 ${JSON.stringify(row.pass1Text)}`,
                `pass@${v15Parsed.trials} ${JSON.stringify(row.passAt5Text)}`,
                `Mastery ${JSON.stringify(row.masteryText)}`,
                `tool calls/task ${row.toolCalls ?? 'null'}`,
                '(diagnostic only, not materialized)',
              ].join(', '),
            })),
            notes,
          },
          context,
        );

  const candidates = [...v1.candidates, ...(v15?.candidates ?? [])].toSorted(
    (left, right) => left.id.localeCompare(right.id),
  );
  const costs = [...v1.costs, ...(v15?.costs ?? [])].toSorted((left, right) =>
    left.id.localeCompare(right.id),
  );

  const validationReport = [
    '# Zapier AutomationBench acquisition validation',
    '',
    `- Page: <${ZAPIER_PAGE_URL}>`,
    `- Discovered route module: <${context.moduleUrl}>`,
    `- Module evidence: \`${context.moduleEvidenceId}\``,
    `- Page evidence: \`${context.pageEvidenceId}\``,
    `- Observed at: ${context.observedAt}`,
    `- Framer .mjs modules discovered from page HTML: ${context.discoveredModuleCount}`,
    '',
    '## Exact counts',
    '',
    `### AutomationBench ${parsed.version} (\`${ZAPIER_BENCHMARK_ID}\`, the page's "1.0 archive" tab since 1.5)`,
    '',
    '| Check | Count |',
    '|---|---:|',
    ...countRows(v1),
    '',
    ...(v15 === null || v15Parsed === null
      ? [
          `### AutomationBench 1.5 (\`${ZAPIER_V15_BENCHMARK_ID}\`)`,
          '',
          '- Not present in this module (captured before AutomationBench 1.5 shipped).',
          '',
        ]
      : [
          `### AutomationBench ${v15Parsed.version} (\`${ZAPIER_V15_BENCHMARK_ID}\`, the page's default "1.5" tab)`,
          '',
          '| Check | Count |',
          '|---|---:|',
          `| Tasks | ${v15Parsed.tasks} |`,
          `| Trials per task | ${v15Parsed.trials} |`,
          ...countRows(v15),
          '',
        ]),
    '## Benchmark contract and visible comparison',
    '',
    `- Required content feature: \`${ZAPIER_ROUTE_FEATURE}\`. The route module is selected by content, never by its deployment hash.`,
    `- \`${ZAPIER_BENCHMARK_ID}\`: AutomationBench version \`${parsed.version}\` (four-column rows; 1.0.x only). Visible comparison: maximum rank ${v1.summary.maxRank} equals ${v1.summary.rowCount} parsed rows. Headline metric: API-mode \`${ZAPIER_ROUTE_FEATURE}\` (strict pass/fail, one trial). \`partial_credit\` is diagnostic-only and is not materialized.`,
    ...(v15 === null || v15Parsed === null
      ? []
      : [
          `- \`${ZAPIER_V15_BENCHMARK_ID}\`: AutomationBench version \`${v15Parsed.version}\` (eight-column rows; 1.5.x only), ${v15Parsed.tasks} reviewed tasks × ${v15Parsed.trials} trials. Visible comparison: maximum rank ${v15.summary.maxRank} equals ${v15.summary.rowCount} parsed rows (the page's "All" view). Headline metric: pass^${v15Parsed.trials}, the share of tasks solved on all ${v15Parsed.trials} trials. pass@1, pass@${v15Parsed.trials}, Mastery and tool calls per task stay in each rawScore locator and are not materialized.`,
          '- Zapier reports 1.5 separately from 1.0 ("1.5 runs a different, smaller, harder task set"), so the two versions never share a benchmark ID.',
        ]),
    '',
    '## Adoption status',
    '',
    `- User ruling 2026-08-23: ${ZAPIER_ADOPTED_NOTE}`,
    `- Superseded ruling 2026-08-22: ${ZAPIER_ADOPTION_PENDING_REASON}`,
    '- Parsed scores and comparable costs now feed capability dimensions, Overall Score, leaderboard eligibility, ranking, and cost charts.',
    `- Rows still excluded carry a row-specific reason (unreviewed effort segment, or a Minimal label that cannot represent Low). Excluded candidate rows: ${v1.summary.excludedCandidatesCount + (v15?.summary.excludedCandidatesCount ?? 0)}.`,
    `- \`${ZAPIER_V15_BENCHMARK_ID}\` follows the AutomationBench 1.5 revision (agent decision 2026-12-08 under the version-follow rule in AGENTS.md); \`${ZAPIER_BENCHMARK_ID}\` stays scored because 1.5 is a new task set, not a regrade of the 1.0 tasks.`,
    '',
    '## Cost policy',
    '',
    `- Starred raw value (e.g. \`$0.61*\`) → numeric standard list-price cost by user ruling 2026-08-22. Source note(s): ${notes.promoNote ?? 'MISSING'}`,
    `- Fallback-composite raw value (e.g. \`$2.45§\`) → no CostRecord because the displayed amount excludes fallback tokens. Source note: ${notes.fallbackNote ?? 'none on this capture'}`,
    `- Fireworks-marked raw value (e.g. \`$0.14‡\`) → numeric per-task cost, with the source's Fireworks pricing note preserved. Source note: ${notes.deepseekPricingNote ?? 'none on this capture'}`,
    `- Missing raw value: \`—\` → no CostRecord; it is never written as zero.`,
    `- Dedicated raw value (e.g. \`$0.09†\`) → no CostRecord by user ruling 2026-08-22. Source note: ${notes.dedicatedDeploymentNote ?? 'none on this capture'}`,
    `- Provisional rows: a § after the model name marks initial launch-version results that Zapier will update. Scores are adopted as published and the footnote is kept in each rawScore locator. Source note: ${notes.provisionalNote ?? 'none on this capture'}`,
    '- Every raw Cost / task string remains in the CandidateResult provenance locator, including `*`, `§`, `‡`, `†`, and `—`.',
    `- \`${ZAPIER_V15_BENCHMARK_ID}\` costs are emitted under their own benchmark ID; the cost chart's Zapier group pairs \`${ZAPIER_BENCHMARK_ID}\` scores and costs only.`,
    '',
    '## Excluded rows',
    '',
    `### \`${ZAPIER_BENCHMARK_ID}\``,
    '',
    ...excludedRows(v1),
    ...(v15 === null
      ? []
      : [`### \`${ZAPIER_V15_BENCHMARK_ID}\``, '', ...excludedRows(v15)]),
    '## Unresolved model names',
    '',
    `### \`${ZAPIER_BENCHMARK_ID}\``,
    '',
    ...unresolvedRows(v1),
    ...(v15 === null
      ? []
      : [`### \`${ZAPIER_V15_BENCHMARK_ID}\``, '', ...unresolvedRows(v15)]),
  ].join('\n');

  return {
    ...v1.summary,
    candidates,
    costs,
    validationReport,
    v15:
      v15 === null || v15Parsed === null
        ? null
        : {
            ...v15.summary,
            tasks: v15Parsed.tasks,
            trials: v15Parsed.trials,
          },
  };
}
