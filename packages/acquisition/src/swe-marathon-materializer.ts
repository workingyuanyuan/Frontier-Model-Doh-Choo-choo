import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { balancedArray } from './artificial-analysis-decision.js';
import {
  normalizeSourceEffort,
  resolveCatalogModel,
  slugify,
} from './materializer-utils.js';

export const SWE_MARATHON_PAGE_URL = 'https://www.swe-marathon.org/';
export const SWE_MARATHON_SOURCE_ID = 'swe-marathon';
export const SWE_MARATHON_BENCHMARK_ID = 'swe-marathon-1-2';
/** Version, tasks and trials reviewed at adoption; a change needs a review. */
const REVIEWED_VERSION = 'v1.2';
const REVIEWED_TASKS = 20;
const TRIALS_PER_TASK = 6;
const METHOD_TEXT = [
  `k=${TRIALS_PER_TASK} trials per task`,
  "each model's pass rate is the average of its per-task pass rates",
  'All evals were conducted by Abundant.`',
];

interface BoardRow {
  name: string;
  scaffold: string;
  reasoningEffort: string | null;
  modelVariant: string | null;
  pass1: number;
  nLoggedTrials: number | null;
}

/** The one application bundle the page loads. */
export function sweMarathonScriptUrl(html: string): string {
  const sources = [
    ...html.matchAll(/<script\b[^>]*\ssrc="(\/assets\/index-[\w-]+\.js)"/gu),
  ].map((match) => match[1]!);
  if (sources.length !== 1)
    throw new Error(
      `Expected one SWE-Marathon script, found ${sources.length}`,
    );
  return new URL(sources[0]!, SWE_MARATHON_PAGE_URL).href;
}

function only(script: string, pattern: RegExp, name: string): RegExpExecArray {
  const matches = [...script.matchAll(pattern)];
  if (matches.length !== 1)
    throw new Error(
      `Expected one SWE-Marathon ${name}, found ${matches.length}`,
    );
  return matches[0]!;
}

/** Flat `{key:value}` rows with string, number or boolean values. */
function boardRows(text: string): BoardRow[] {
  const value = '`[^`\\\\$]*`|-?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?|![01]';
  const object = new RegExp(`\\{((?:[\\w$]+:(?:${value}),?)+)\\}`, 'gu');
  const rest = text.replace(object, '').replace(/[,\s]/gu, '');
  if (rest)
    throw new Error(`SWE-Marathon row shape changed: ${rest.slice(0, 80)}`);
  return [...text.matchAll(object)].map((match) => {
    const fields = new Map(
      [...match[1]!.matchAll(new RegExp(`([\\w$]+):(${value})`, 'gu'))].map(
        (field) => [field[1]!, field[2]!],
      ),
    );
    const string = (key: string) => {
      const raw = fields.get(key);
      return raw?.startsWith('`') ? raw.slice(1, -1) : null;
    };
    const number = (key: string) => {
      const raw = fields.get(key);
      return raw === undefined ? null : Number(raw);
    };
    const name = string('name');
    const scaffold = string('scaffold');
    const pass1 = number('pass1');
    const label = string('pass1Label');
    if (
      !name ||
      !scaffold ||
      pass1 === null ||
      !(pass1 >= 0 && pass1 <= 100) ||
      (fields.has('pass1Label') && label !== pass1.toFixed(1)) ||
      fields.has('incomplete') ||
      fields.has('footnote')
    )
      throw new Error(
        `SWE-Marathon row needs a review: ${match[0].slice(0, 200)}`,
      );
    return {
      name,
      scaffold,
      reasoningEffort: string('reasoningEffort'),
      modelVariant: string('modelVariant'),
      pass1,
      nLoggedTrials: number('nLoggedTrials'),
    };
  });
}

/**
 * The rows of the board the site marks as current. Minified names change with
 * every build, so they are followed from that board back to the data.
 */
function currentBoard(script: string) {
  // The current edition is the only one with cost hidden and status `current`.
  const current = only(
    script,
    /\{version:([\w$]+),status:`current`,resultsPending:!1,[^{}]*headline:/gu,
    'current edition',
  );
  const version = only(
    script,
    new RegExp(
      `(?<![\\w$.])${current[1]!.replaceAll('$', '\\$')}=\`(v[\\d.]+)\``,
      'gu',
    ),
    'current version',
  )[1]!;
  if (version !== REVIEWED_VERSION)
    throw new Error(
      `SWE-Marathon now publishes ${version}; ${REVIEWED_VERSION} was reviewed`,
    );
  const edition = balancedArray(script, current.index);
  const board = /,leaderboard:([\w$]+)(\.leaderboard)?,/u.exec(edition ?? '');
  const declared = only(
    script,
    /(?<![\w$.])([\w$]+)=\{version:`v1\.2`,collection:`[^`]*`,scoredTasks:(\d+),/gu,
    'results',
  );
  const name = declared[1]!;
  const scoredTasks = Number(declared[2]);
  if (scoredTasks !== REVIEWED_TASKS)
    throw new Error(`SWE-Marathon scores ${scoredTasks} tasks now`);
  const results = balancedArray(script, script.indexOf('{', declared.index));
  if (!board || !results)
    throw new Error('SWE-Marathon leaderboard is not closed');
  const listed = only(results, /,leaderboard:\[/gu, 'tested leaderboard');
  const list = balancedArray(results, listed.index + listed[0].length - 1);
  if (!list) throw new Error('SWE-Marathon leaderboard is not closed');
  const tested = boardRows(list.slice(1, -1));

  let added: BoardRow[] = [];
  if (!board[2] || board[1] !== name) {
    const escape = (text: string) => text.replaceAll('$', '\\$');
    const merged = only(
      script,
      new RegExp(
        `(?<![\\w$.])${escape(board[1]!)}=\\[\\.\\.\\.${escape(name)}\\.leaderboard(?=[,\\]])`,
        'gu',
      ),
      'displayed leaderboard',
    );
    const open = script.indexOf('[', merged.index);
    const shown = balancedArray(script, open);
    // Only sorting and ranking may follow: a filter would hide rows.
    if (
      !shown ||
      !/^\.sort\(\(([\w$]+),([\w$]+)\)=>\2\.pass1-\1\.pass1\)\.map\(\(([\w$]+),([\w$]+)\)=>\(\{\.\.\.\3,rank:\4\+1,highlight:\4===0\}\)\)[,;]/u.test(
        script.slice(open + shown.length, open + shown.length + 200),
      )
    )
      throw new Error(
        'SWE-Marathon displayed leaderboard is built differently',
      );
    added = boardRows(
      shown.slice(merged[0].length - (open - merged.index), -1),
    );
  }

  const trials = only(
    results,
    /,tasks:JSON\.parse\(`((?:[^`\\]|\\.)*)`\)/gsu,
    'trials',
  );
  const tasks = JSON.parse(trials[1]!.replace(/\\([\\`$])/gu, '$1')) as Record<
    string,
    { configs: { modelVariant: string; trials: { reward: unknown }[] }[] }
  >;
  return { tested, added, tasks };
}

export function materializeSweMarathon(
  script: string,
  context: {
    pageEvidenceId: string;
    dataEvidenceId: string;
    observedAt: string;
  },
): { candidates: CandidateResult[]; validationReport: string } {
  for (const marker of METHOD_TEXT)
    if (!script.includes(marker))
      throw new Error(`SWE-Marathon methodology text changed: ${marker}`);
  const { tested, added, tasks } = currentBoard(script);
  const taskList = Object.values(tasks);
  if (taskList.length !== REVIEWED_TASKS)
    throw new Error(`SWE-Marathon lists ${taskList.length} tasks`);

  const variants = tested.map(({ modelVariant }) => modelVariant);
  const ran = new Set(
    taskList.flatMap(({ configs }) =>
      configs.map(({ modelVariant }) => modelVariant),
    ),
  );
  if (
    !tested.length ||
    new Set(variants).size !== variants.length ||
    ran.size !== variants.length ||
    !variants.every((variant) => variant !== null && ran.has(variant))
  )
    throw new Error(
      `SWE-Marathon lists ${variants.length} tested models, its trials cover ${ran.size}`,
    );

  for (const row of tested) {
    const trials = taskList.map(
      ({ configs }) =>
        configs.find(({ modelVariant }) => modelVariant === row.modelVariant)
          ?.trials ?? [],
    );
    const rate =
      (100 *
        trials.reduce(
          (sum, runs) =>
            sum +
            runs.filter(({ reward }) => reward === 1).length / runs.length,
          0,
        )) /
      REVIEWED_TASKS;
    if (
      trials.some(({ length }) => length !== TRIALS_PER_TASK) ||
      trials.flat().some(({ reward }) => reward !== 0 && reward !== 1) ||
      row.nLoggedTrials !== REVIEWED_TASKS * TRIALS_PER_TASK ||
      !(Math.abs(rate - row.pass1) < 1e-6)
    )
      throw new Error(
        `SWE-Marathon ${row.name} publishes ${row.pass1}, its trials give ${rate}`,
      );
  }

  const rows = [
    ...tested.map((row) => ({ ...row, verified: true })),
    ...added.map((row) => ({ ...row, verified: false })),
  ].map(({ verified, ...row }) => {
    const { canonicalModelId } = resolveCatalogModel(row.name);
    const effort = normalizeSourceEffort(row.reasoningEffort);
    if (!effort)
      throw new Error(`SWE-Marathon ${row.name} has no known effort`);
    const field = (locator: string) => ({
      evidenceId: context.dataEvidenceId,
      method: 'EMBEDDED_JSON' as const,
      locator: `v1.2 leaderboard[name=${JSON.stringify(row.name)}].${locator}`,
    });
    const candidate = CandidateResultSchema.parse({
      schemaVersion: 'candidate-result-v1',
      id: `${SWE_MARATHON_SOURCE_ID}:${SWE_MARATHON_BENCHMARK_ID}:${slugify(row.name)}-${slugify(row.scaffold)}-${effort}`,
      sourceId: SWE_MARATHON_SOURCE_ID,
      sourceRole: 'ORGANIZER',
      benchmarkId: SWE_MARATHON_BENCHMARK_ID,
      benchmarkVersion: '1.2',
      model: {
        rawName: row.name,
        canonicalModelId,
        profileId: canonicalModelId ? `${canonicalModelId}-${effort}` : null,
      },
      profile: {
        effort,
        thinking: null,
        tools: true,
        harness: row.scaffold,
        contextWindowTokens: null,
        quantization: null,
        attempts:
          row.nLoggedTrials === null
            ? null
            : row.nLoggedTrials / REVIEWED_TASKS,
      },
      metric: {
        id: 'pass-at-1',
        name: 'Resolution rate (pass@1)',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: row.pass1,
      normalizedScore: row.pass1,
      acquisitionStatus: 'FULL',
      inclusion: 'INCLUDED',
      exclusionReason: null,
      sourceUrl: `${SWE_MARATHON_PAGE_URL}#leaderboard`,
      observedAt: context.observedAt,
      sourcePublishedAt: null,
      evidenceIds: [context.dataEvidenceId, context.pageEvidenceId],
      provenance: {
        rawScore: field('pass1'),
        'model.rawName': field('name'),
        'profile.harness': field('scaffold'),
        'profile.effort': field('reasoningEffort'),
      },
    });
    return { candidate, verified };
  });
  rows.sort((a, b) => a.candidate.id.localeCompare(b.candidate.id));
  const candidates = rows.map(({ candidate }) => candidate);
  if (new Set(candidates.map(({ id }) => id)).size !== candidates.length)
    throw new Error('Duplicate SWE-Marathon row');
  return {
    candidates,
    validationReport: [
      '# SWE-Marathon v1.2 acquisition validation',
      '',
      `- Source ${SWE_MARATHON_PAGE_URL}#leaderboard`,
      `- Observed ${context.observedAt}`,
      `- Evidence \`${context.dataEvidenceId}\` (application script with the results), \`${context.pageEvidenceId}\` (page)`,
      `- Rows ${candidates.length}. ${tested.length} equal the mean pass rate recomputed from ${REVIEWED_TASKS} tasks with ${TRIALS_PER_TASK} trials each.`,
      `- Rows published without per-task trials, taken as displayed: ${added.map(({ name }) => name).join(', ') || 'none'}.`,
      '- Only the pass@1 rate is materialized. Partial scores and token counts stay in raw evidence; v1.0 and v1.1 boards are archived by the organizer and are not read.',
      '',
      '## Rows',
      '',
      '| Source model | Canonical identity | Harness | Effort | pass@1 | Checked against trials |',
      '|---|---|---|---|---:|---|',
      ...rows.map(
        ({ candidate: { model, profile, rawScore }, verified }) =>
          `| ${model.rawName} | ${model.canonicalModelId ?? 'null'} | ${profile.harness} | ${profile.effort} | ${rawScore.toFixed(2)} | ${verified ? 'yes' : 'no'} |`,
      ),
      '',
    ].join('\n'),
  };
}
