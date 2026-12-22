import { getWorkspaceRoot } from './workspace-root.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const exactModelMappings = {
  'epoch-ai': {
    // GPT-5.6 Sol Pro stays under GPT-5.6 Sol (user decision, 2026-08-22):
    // Epoch publishes it as `gpt-5.6-sol_promax`, still named "GPT-5.6 Sol" and
    // carrying the base model's release date, unlike GPT-5.5 Pro which gets its
    // own model version and its own name. The `-pro-` in the profile ID keeps
    // these rows from colliding with the base model's own runs; the materializer
    // marks them EXCLUDED so they stay reviewable without scoring.
    'GPT-5.6 Sol (pro, max)': {
      canonicalModelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-pro-max-epoch-inspect',
    },
    'GPT-5.6 Sol (pro, unknown thinking)': {
      canonicalModelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-pro-default-epoch-inspect',
    },
    'GPT-5.5 Pro (xhigh)': {
      canonicalModelId: 'openai-gpt-5-5-pro',
      profileId: 'openai-gpt-5-5-pro-xhigh-epoch-inspect',
    },
    'Claude Fable 5 (max)': {
      canonicalModelId: 'anthropic-claude-fable-5',
      profileId: 'anthropic-claude-fable-5-max-epoch-inspect',
    },
    'GPT-5.5 (xhigh)': {
      canonicalModelId: 'openai-gpt-5-5',
      profileId: 'openai-gpt-5-5-xhigh-epoch-inspect',
    },
    'GPT-5.6 Terra (max)': {
      canonicalModelId: 'openai-gpt-5-6-terra',
      profileId: 'openai-gpt-5-6-terra-max-epoch-inspect',
    },
    'Claude Opus 4.8': {
      canonicalModelId: 'anthropic-claude-opus-4-8',
      profileId: 'anthropic-claude-opus-4-8-max-epoch-inspect',
    },
    'GPT-5.4 Pro (xhigh)': {
      canonicalModelId: 'openai-gpt-5-4-pro',
      profileId: 'openai-gpt-5-4-pro-xhigh-epoch-inspect',
    },
    'GPT-5.4 (xhigh)': {
      canonicalModelId: 'openai-gpt-5-4',
      profileId: 'openai-gpt-5-4-xhigh-epoch-inspect',
    },
    'Claude Opus 4.7 (max)': {
      canonicalModelId: 'anthropic-claude-opus-4-7',
      profileId: 'anthropic-claude-opus-4-7-max-epoch-inspect',
    },
    'GPT-5.6 Luna (max)': {
      canonicalModelId: 'openai-gpt-5-6-luna',
      profileId: 'openai-gpt-5-6-luna-max-epoch-inspect',
    },
    'GPT-5.3 Codex (xhigh)': {
      canonicalModelId: 'openai-gpt-5-3-codex',
      profileId: 'openai-gpt-5-3-codex-xhigh-epoch-inspect',
    },
    'Claude Opus 4.6 (max)': {
      canonicalModelId: 'anthropic-claude-opus-4-6',
      profileId: 'anthropic-claude-opus-4-6-max-epoch-inspect',
    },
    'Gemini 3.1 Pro Preview': {
      canonicalModelId: 'google-gemini-3-1-pro-preview',
      profileId: 'google-gemini-3-1-pro-preview-default-epoch-inspect',
    },
    'GPT-5.2 Pro': {
      canonicalModelId: 'openai-gpt-5-2-pro',
      profileId: 'openai-gpt-5-2-pro-xhigh-epoch-inspect',
    },
    'Gemini 3.5 Flash (high)': {
      canonicalModelId: 'google-gemini-3-5-flash',
      profileId: 'google-gemini-3-5-flash-high-epoch-inspect',
    },
    'Muse Spark': {
      canonicalModelId: 'meta-muse-spark',
      profileId: 'meta-muse-spark-default-epoch-inspect',
    },
    'GPT-5.2 (xhigh)': {
      canonicalModelId: 'openai-gpt-5-2',
      profileId: 'openai-gpt-5-2-xhigh-epoch-inspect',
    },
    'Gemini 3 Pro Preview': {
      canonicalModelId: 'google-gemini-3-pro-preview',
      profileId: 'google-gemini-3-pro-preview-default-epoch-inspect',
    },
    'Claude Sonnet 5 (max)': {
      canonicalModelId: 'anthropic-claude-sonnet-5',
      profileId: 'anthropic-claude-sonnet-5-max-epoch-inspect',
    },
    'Claude Sonnet 4.6 (max)': {
      canonicalModelId: 'anthropic-claude-sonnet-4-6',
      profileId: 'anthropic-claude-sonnet-4-6-max-epoch-inspect',
    },
    'GPT-5.6 Sol (max)': {
      canonicalModelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-max-epoch-inspect',
    },
  },
  'artificial-analysis': {
    'Claude Fable 5 (with fallback)': {
      canonicalModelId: 'anthropic-claude-fable-5',
      profileId: 'anthropic-claude-fable-5-with-fallback-aa-index',
    },
    'GPT-5.6 Sol (max)': {
      canonicalModelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-max-aa-briefcase',
    },
    'Claude Opus 4.8 (max)': {
      canonicalModelId: 'anthropic-claude-opus-4-8',
      profileId: 'anthropic-claude-opus-4-8-max-aa-index',
    },
    'GPT-5.6 Terra (max)': {
      canonicalModelId: 'openai-gpt-5-6-terra',
      profileId: 'openai-gpt-5-6-terra-max-aa-index',
    },
    'GPT-5.5 (xhigh)': {
      canonicalModelId: 'openai-gpt-5-5',
      profileId: 'openai-gpt-5-5-xhigh-aa-index',
    },
    'Grok 4.5 (high)': {
      canonicalModelId: 'xai-grok-4-5',
      profileId: 'xai-grok-4-5-high-aa-index',
    },
    'Claude Sonnet 5 (max)': {
      canonicalModelId: 'anthropic-claude-sonnet-5',
      profileId: 'anthropic-claude-sonnet-5-max-aa-index',
    },
    'GPT-5.6 Luna (max)': {
      canonicalModelId: 'openai-gpt-5-6-luna',
      profileId: 'openai-gpt-5-6-luna-max-aa-index',
    },
    'GLM-5.2 (max)': {
      canonicalModelId: 'zai-glm-5-2',
      profileId: 'zai-glm-5-2-max-aa-index',
    },
    'Muse Spark 1.1 (xhigh)': {
      canonicalModelId: 'meta-muse-spark-1-1',
      profileId: 'meta-muse-spark-1-1-xhigh-aa-index',
    },
    'Gemini 3.5 Flash': {
      canonicalModelId: 'google-gemini-3-5-flash',
      profileId: 'google-gemini-3-5-flash-aa-index',
    },
    'Gemini 3.1 Pro Preview': {
      canonicalModelId: 'google-gemini-3-1-pro-preview',
      profileId: 'google-gemini-3-1-pro-preview-aa-index',
    },
    'Qwen3.7 Max': {
      canonicalModelId: 'alibaba-qwen3-7-max',
      profileId: 'alibaba-qwen3-7-max-aa-index',
    },
    'MiniMax-M3': {
      canonicalModelId: 'minimax-minimax-m3',
      profileId: 'minimax-minimax-m3-aa-index',
    },
    'DeepSeek V4 Pro (max)': {
      canonicalModelId: 'deepseek-deepseek-v4-pro',
      profileId: 'deepseek-deepseek-v4-pro-max-aa-index',
    },
    'Kimi K2.6': {
      canonicalModelId: 'moonshot-kimi-k2-6',
      profileId: 'moonshot-kimi-k2-6-aa-index',
    },
    'MiMo-V2.5-Pro': {
      canonicalModelId: 'xiaomi-mimo-v2-5-pro',
      profileId: 'xiaomi-mimo-v2-5-pro-aa-index',
    },
    Inkling: {
      canonicalModelId: 'thinking-machines-inkling',
      profileId: 'thinking-machines-inkling-aa-index',
    },
    'DeepSeek V4 Flash (max)': {
      canonicalModelId: 'deepseek-deepseek-v4-flash',
      profileId: 'deepseek-deepseek-v4-flash-max-aa-index',
    },
    'Nemotron 3 Ultra': {
      canonicalModelId: 'nvidia-nemotron-3-ultra',
      profileId: 'nvidia-nemotron-3-ultra-aa-index',
    },
    'GPT-5.6 Sol (max) in Codex': {
      canonicalModelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-max-codex',
    },
  },
} as const;

interface ModelCatalogItem {
  modelId: string;
  providerId: string;
  displayName: string;
  releaseDate: string | null;
  pricing: unknown[];
  profilePricing: Record<string, unknown[]>;
  aliases?: string[];
  isReasoning?: boolean;
}

interface ModelCatalog {
  schemaVersion: string;
  models: ModelCatalogItem[];
}

function isModelCatalog(obj: unknown): obj is ModelCatalog {
  if (typeof obj !== 'object' || obj === null) return false;
  const raw = obj as Record<string, unknown>;
  if (typeof raw.schemaVersion !== 'string') return false;
  if (!Array.isArray(raw.models)) return false;
  for (const item of raw.models) {
    if (typeof item !== 'object' || item === null) return false;
    const m = item as Record<string, unknown>;
    if (typeof m.modelId !== 'string') return false;
    if (typeof m.displayName !== 'string') return false;
    if (
      m.aliases !== undefined &&
      (!Array.isArray(m.aliases) ||
        m.aliases.some((alias) => typeof alias !== 'string'))
    )
      return false;
  }
  return true;
}

export interface AAModelItem {
  name: string;
  intelligenceIndex?: number | null;
  codingIndex?: number | null;
  omniscience?: number | null;
  omniscienceBreakdown?: {
    accuracy?: number | null;
    hallucinationRate?: number | null;
  } | null;
  lcr?: number | null;
  hle?: number | null;
  gpqa?: number | null;
  scicode?: number | null;
  critpt?: number | null;
  apexAgents?: number | null;
  terminalbenchV21?: number | null;
  tauBanking?: number | null;
  livecodebench?: number | null;
  gdpvalNormalized?: number | null;
  ifbench?: number | null;
}

export function isAAModels(obj: unknown): obj is AAModelItem[] {
  if (!Array.isArray(obj)) return false;
  for (const item of obj) {
    if (typeof item !== 'object' || item === null) return false;
    const m = item as Record<string, unknown>;
    if (typeof m.name !== 'string') return false;
  }
  return true;
}

// Lazy load models catalog
let modelsCatalog: ModelCatalog | null = null;
const modelAliasIndex = new Map<string, ModelCatalogItem>();

export function stripTrailingConfiguration(rawName: string): string {
  let current = rawName.trim();
  let previous = '';
  while (current !== previous) {
    previous = current;
    current = current.replace(/\s*\([^()]*\)\s*$/u, '').trim();
  }
  return current;
}

/**
 * The only reasoning-effort values that may become a product profile. Kept in
 * sync with `effortOrder` in data/mappings/profile-policy.json; the test
 * suite asserts the two stay identical. Source values outside this set are
 * treated as unlabelled rather than inventing a new effort tier.
 */
export const LEGAL_SOURCE_EFFORTS: ReadonlySet<string> = new Set([
  'non-reasoning',
  'persistent',
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
]);

const sourceEffortKey = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[()]/g, '')
    .replace(/[_\s]+/g, '-')
    .replace(/-+effort$/u, '')
    .replace(/^-+|-+$/g, '');

/**
 * Keep source values only when they describe one of the agreed effort tiers.
 * Invalid values such as Frontier Code's sampling key `0.99` become null;
 * the original key remains available in provenance locators.
 */
export function normalizeSourceEffort(
  raw: string | null | undefined,
): string | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;
  const key = sourceEffortKey(raw);
  if (key === 'nonreasoning') return 'non-reasoning';
  if (key === 'minimal') return 'minimal';
  return LEGAL_SOURCE_EFFORTS.has(key) ? key : null;
}

/**
 * Anthropic and DeepSeek rows on Artificial Analysis put the reasoning mode and
 * the tier in one comma-separated parenthetical, for example
 * `Claude Sonnet 5 (Non-reasoning, High Effort)` or
 * `Claude Fable 5 (Adaptive Reasoning, Max Effort, Opus 4.8 Fallback)`. Each
 * segment is normalised on its own; segments that name neither a mode nor a
 * tier, such as `Adaptive Reasoning` or `Opus 4.8 Fallback`, are ignored.
 *
 * Per SPEC.md section 4.4 the reasoning switch and the tier are one
 * axis, so an explicit non-reasoning marker wins over any tier named alongside
 * it: `(Non-reasoning, High Effort)` is `non-reasoning`, not `high`.
 */
export function parseEffort(rawName: string): string | null {
  const segments = (rawName.match(/\([^()]+\)/gu) ?? []).flatMap(
    (parenthetical) => parenthetical.slice(1, -1).split(','),
  );
  const normalized = segments
    .map((segment) => normalizeSourceEffort(segment))
    .filter((value): value is string => value !== null)
    .map((value) => (value === 'minimal' ? 'low' : value));
  if (normalized.includes('non-reasoning')) return 'non-reasoning';
  return normalized[0] ?? null;
}

function registerModelAlias(alias: string, model: ModelCatalogItem): void {
  const key = slugify(alias);
  const existing = modelAliasIndex.get(key);
  if (existing && existing.modelId !== model.modelId) {
    throw new Error(
      `Model alias collision for "${alias}": ${existing.modelId} and ${model.modelId}`,
    );
  }
  modelAliasIndex.set(key, model);
}

function loadModelsCatalog() {
  if (!modelsCatalog) {
    const root = getWorkspaceRoot();
    const p = join(root, 'data/mappings/models.json');
    const parsed: unknown = JSON.parse(readFileSync(p, 'utf8'));
    if (!isModelCatalog(parsed)) {
      throw new Error('Invalid models catalog schema');
    }
    modelsCatalog = parsed;
    for (const m of modelsCatalog.models) {
      registerModelAlias(m.modelId, m);
      registerModelAlias(m.displayName, m);
      for (const alias of m.aliases ?? []) registerModelAlias(alias, m);
    }
  }
}

export function slugify(s: string): string {
  return s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * DeepSeek is the one family whose Artificial Analysis display name and slug
 * disagree: the current release carries the bare slug while the superseded
 * April build is `-0424`.
 *
 *   display "DeepSeek V4 Pro (Reasoning, Max Effort)"       slug deepseek-v4-pro-0424   superseded
 *   display "DeepSeek V4 Pro 0813 (Reasoning, Max Effort)"  slug deepseek-v4-pro        current
 *
 * Alias resolution keys off the display name, so the canonical id had bound to
 * the April build while the current model resolved to null and its scores were
 * discarded. The user decided on 2026-08-18 to keep only the current release,
 * so superseded builds resolve to null rather than being merged.
 *
 * These are exact, reviewed entries per source. Never widen them into a
 * pattern: a bare name is the current model on DeepSWE and Frontier Code,
 * where no dated sibling exists, and the superseded build on LiveBench, where
 * one does.
 */
const SUPERSEDED_BUILDS: Readonly<Record<string, ReadonlySet<string>>> = {
  // Artificial Analysis is handled by release date instead: it publishes
  // `release_date` per row, so the newest build of a model can be selected from
  // the data rather than from a hand-maintained slug list. Listing slugs missed
  // the April Flash rows, which reached the leaderboard under the current
  // model's identity. LiveBench publishes no date, so its dated slugs remain
  // the only signal there.
  livebench: new Set(['deepseek-v4-pro', 'deepseek-v4-flash']),
};

/**
 * Superseded names matched exactly, for families whose later names extend the
 * bare one with a version rather than a date or configuration. Mistral served
 * the October public preview as `mistral-large-4` before the improved
 * open-weight build, whose own ID is `mistral-large-4-0`; LiveBench lists both
 * in one table. A prefix rule would also swallow `mistral-large-4-0`,
 * `mistral-large-4-preview` and a future `mistral-large-4.1`.
 */
const SUPERSEDED_EXACT_NAMES: Readonly<Record<string, ReadonlySet<string>>> = {
  livebench: new Set(['mistral-large-4']),
};

const CURRENT_BUILD_ALIASES: Readonly<Record<string, string>> = {
  'deepseek-v4-pro-0813': 'deepseek-deepseek-v4-pro',
  'deepseek-v4-flash-0731': 'deepseek-deepseek-v4-flash',
};

/**
 * True when this source publishes the row as a superseded build.
 *
 * `SUPERSEDED_BUILDS` matches on prefix because Artificial Analysis appends the
 * configuration to the slug: the April build appears as `deepseek-v4-pro-0424`,
 * `deepseek-v4-pro-0424-high` and `deepseek-v4-pro-0424-non-reasoning`.
 */
export function isSupersededBuild(sourceId: string, key: string): boolean {
  const slug = slugify(key);
  if (SUPERSEDED_EXACT_NAMES[sourceId]?.has(slug)) return true;
  // An explicitly approved current-release name is never superseded, even
  // though it shares a prefix with the bare superseded name on this source
  // (`deepseek-v4-flash-0731` starts with `deepseek-v4-flash`).
  if (currentBuildCanonicalId(slug) !== null) return false;
  const superseded = SUPERSEDED_BUILDS[sourceId];
  if (!superseded) return false;
  for (const entry of superseded) {
    if (slug === entry || slug.startsWith(`${entry}-`)) return true;
  }
  return false;
}

/** Canonical id for a dated current-release name, or null when not one. */
export function currentBuildCanonicalId(key: string): string | null {
  return CURRENT_BUILD_ALIASES[slugify(key)] ?? null;
}

/**
 * `fieldEffort` is the tier the source states outside the display name (AA's
 * row `effort` field). It enters the profile ID only when the name states no
 * tier, the same precedence the AA materializer gives the row's effort.
 */
export function resolveModel(
  rawName: string,
  sourceId: 'epoch-ai' | 'artificial-analysis',
  fieldEffort: string | null = null,
) {
  loadModelsCatalog();
  if (!modelsCatalog) {
    throw new Error('Models catalog not loaded');
  }

  // 1. Check exact mappings from existing candidates
  const mappings = exactModelMappings[sourceId] as Record<
    string,
    { readonly canonicalModelId: string; readonly profileId: string }
  >;
  const exact = mappings[rawName];
  if (exact) {
    // A reviewed bare name keeps its profile ID, with the source-stated tier
    // inserted before the source suffix as the alias path below does.
    const suffix = sourceId === 'epoch-ai' ? 'epoch-inspect' : 'aa-index';
    const tiered =
      fieldEffort !== null &&
      parseEffort(rawName) === null &&
      exact.profileId.endsWith(`-${suffix}`)
        ? `${exact.profileId.slice(0, -suffix.length)}${fieldEffort}-${suffix}`
        : exact.profileId;
    return {
      canonicalModelId: exact.canonicalModelId,
      profileId: tiered,
      rawName,
    };
  }

  // 2. Normalize and check against models.json
  const clean = stripTrailingConfiguration(rawName);
  // A dated current-release name resolves before the alias index, whose bare
  // display name still belongs to the superseded build.
  const dated =
    currentBuildCanonicalId(rawName) ?? currentBuildCanonicalId(clean);
  if (dated !== null) {
    const datedEffort = parseEffort(rawName) ?? fieldEffort;
    const datedSuffix = sourceId === 'epoch-ai' ? 'epoch-inspect' : 'aa-index';
    return {
      canonicalModelId: dated,
      profileId: `${dated}${datedEffort ? `-${datedEffort}` : ''}-${datedSuffix}`,
      rawName,
    };
  }
  const model =
    modelAliasIndex.get(slugify(rawName)) ??
    modelAliasIndex.get(slugify(clean));
  if (model) {
    const effort = parseEffort(rawName) ?? fieldEffort;
    const suffix = sourceId === 'epoch-ai' ? 'epoch-inspect' : 'aa-index';
    const effortPart = effort
      ? `-${effort}`
      : sourceId === 'epoch-ai'
        ? '-default'
        : '';
    const profileId = `${model.modelId}${effortPart}-${suffix}`;

    return {
      canonicalModelId: model.modelId,
      profileId,
      rawName,
    };
  }

  // 3. Fallback to unresolved
  return {
    canonicalModelId: null,
    profileId: null,
    rawName,
  };
}

/**
 * A model whose whole source name is a reviewed exact mapping or a catalog
 * alias, with nothing stripped. For names whose parenthetical is part of the
 * model's identity rather than a configuration: AA's decision contestant
 * `GPT-6 Luna (Decisions)` is GPT-6 Luna served through OpenAI's Decisions API,
 * and stripping the parenthetical would credit its scores to the language
 * model's profile. No effort tier is read from the
 * name, so the profile is the model's tierless AA profile.
 */
export function resolveExactModelName(
  rawName: string,
  sourceId: 'artificial-analysis',
): { canonicalModelId: string | null; profileId: string | null } {
  loadModelsCatalog();
  const exact = (
    exactModelMappings[sourceId] as Record<
      string,
      { readonly canonicalModelId: string; readonly profileId: string }
    >
  )[rawName];
  if (exact)
    return {
      canonicalModelId: exact.canonicalModelId,
      profileId: exact.profileId,
    };
  const model = modelAliasIndex.get(slugify(rawName));
  return model
    ? {
        canonicalModelId: model.modelId,
        profileId: `${model.modelId}-aa-index`,
      }
    : { canonicalModelId: null, profileId: null };
}

export function resolveCatalogModel(
  rawName: string,
  sourceId?: string,
): {
  canonicalModelId: string | null;
  rawName: string;
} {
  loadModelsCatalog();
  if (sourceId !== undefined && isSupersededBuild(sourceId, rawName)) {
    return { canonicalModelId: null, rawName };
  }
  const dated = currentBuildCanonicalId(rawName);
  if (dated !== null) return { canonicalModelId: dated, rawName };
  const model = modelAliasIndex.get(slugify(rawName));
  return {
    canonicalModelId: model?.modelId ?? null,
    rawName,
  };
}

export interface ModelIdentity {
  canonicalModelId: string | null;
  profileId: string | null;
}

/** What a source's current rules give a stored row: identity and effort. */
export interface CurrentIdentity extends ModelIdentity {
  effort: string | null;
}

interface RowWithModel {
  id: string;
  model: { rawName: string } & ModelIdentity;
  profile: { effort: string | null };
}

/**
 * Rows a source has removed are carried forward unchanged (AGENTS.md: keep
 * existing data when a source removes it), except for what the current rules
 * derive from them: the catalog may have gained or dropped the model, and the
 * effort rule may have changed, since the row was captured. `resolve` gives
 * what materializing the row today would assign (canonical model, profile ID
 * and effort); score, evidence, provenance and row ID stay as captured.
 * `changes` maps the ID of every row that moved to a report line.
 */
export function withCurrentIdentity<T extends RowWithModel>(
  rows: readonly T[],
  resolve: (row: T) => CurrentIdentity,
): { rows: T[]; changes: Map<string, string> } {
  const changes = new Map<string, string>();
  const updated = rows.map((row) => {
    const { canonicalModelId, profileId, effort } = resolve(row);
    const moved = [
      effort === row.profile.effort
        ? null
        : `effort ${row.profile.effort ?? 'null'} -> ${effort ?? 'null'}`,
      canonicalModelId === row.model.canonicalModelId
        ? null
        : `${row.model.canonicalModelId ?? 'unresolved'} -> ${canonicalModelId ?? 'unresolved'}`,
      profileId === row.model.profileId
        ? null
        : `profile ${row.model.profileId ?? 'null'} -> ${profileId ?? 'null'}`,
    ].filter((change): change is string => change !== null);
    if (moved.length === 0) return row;
    changes.set(row.id, `${row.id}: ${moved.join(', ')}`);
    return {
      ...row,
      model: { ...row.model, canonicalModelId, profileId },
      profile: { ...row.profile, effort },
    };
  });
  return { rows: updated, changes };
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
