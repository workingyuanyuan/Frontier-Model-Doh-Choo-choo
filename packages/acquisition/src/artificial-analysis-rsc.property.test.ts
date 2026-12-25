// Regression properties for the Artificial Analysis materializer, its offline
// replay and its carry-forward. Each property names the fix commit it guards;
// docs/REGRESSION_PROPERTIES.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  CandidateResultSchema,
  type CandidateResult,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

import {
  ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS,
  RETAINED_BENCHMARKS,
  SCORE_MAPPING,
  artificialAnalysisIdentity,
  capturedPageReferences,
  compareArtificialAnalysisApi,
  currentArtificialAnalysisCapture,
  extractArtificialAnalysisLeaderboardRows,
  extractArtificialAnalysisRscRows,
  materializeArtificialAnalysisRsc,
  materializeArtificialAnalysisSnapshot,
  previousArtificialAnalysisProfileSlugs,
  readCapturedPageReferences,
  rebuildArtificialAnalysisSnapshot,
  retainArtificialAnalysisRows,
  type ArtificialAnalysisPage,
  type ArtificialAnalysisRow,
} from './artificial-analysis-rsc.js';
import {
  currentBuildCanonicalId,
  parseEffort,
  resolveModel,
  slugify,
  stripTrailingConfiguration,
  type ModelIdentity,
} from './materializer-utils.js';

// ---------------------------------------------------------------------------
// Shared synthetic Artificial Analysis pages
// ---------------------------------------------------------------------------

const AA = 'https://artificialanalysis.ai';
const NOW = '2026-11-30T00:00:00.000Z';
const EARLIER = '2026-11-23T00:00:00.000Z';
const DAY = '2026-11-01';
const OLD_DAY = '2026-04-01';

type PageKind = 'models' | 'evaluation' | 'model-detail';
interface Slot {
  kind: PageKind;
  slug: string;
}

const slotKey = ({ kind, slug }: Slot): string => `${kind}:${slug}`;

const pageUrl = ({ kind, slug }: Slot): string =>
  kind === 'models'
    ? `${AA}/models`
    : kind === 'evaluation'
      ? `${AA}/evaluations/${slug}`
      : `${AA}/models/${encodeURIComponent(slug)}`;

const evidenceIdOf = (n: number): string =>
  `sha256:${n.toString(16).padStart(64, '0')}`;

interface PageEntry {
  slot: Slot;
  rows: readonly ArtificialAnalysisRow[];
  leaderboardRows?: readonly ArtificialAnalysisRow[];
  html?: string;
  /** Evidence number; the entry's position when absent. */
  evidence?: number;
}

/** Pages in reading order, each citing Evidence of its own. */
const toPages = (entries: readonly PageEntry[]): ArtificialAnalysisPage[] =>
  entries.map(({ slot, rows, leaderboardRows, html, evidence }, index) => ({
    ...slot,
    sourceUrl: pageUrl(slot),
    evidenceId: evidenceIdOf(evidence ?? index + 1),
    retrievedAt: NOW,
    rows,
    ...(leaderboardRows ? { leaderboardRows } : {}),
    ...(html === undefined ? {} : { html }),
  }));

/** Rows grouped onto one page per slot, pages ordered by first appearance. */
const groupBySlot = (
  rows: readonly { slot: Slot; row: ArtificialAnalysisRow }[],
): PageEntry[] => {
  const bySlot = new Map<
    string,
    PageEntry & { rows: ArtificialAnalysisRow[] }
  >();
  for (const { slot, row } of rows) {
    const entry = bySlot.get(slotKey(slot)) ?? { slot, rows: [] };
    entry.rows.push(row);
    bySlot.set(slotKey(slot), entry);
  }
  return [...bySlot.values()];
};

/** Evaluation pages adopted for their own field only (OWN_FIELD_PAGES). */
const OWN_FIELD_SLUGS: readonly string[] = [
  'terminalbench-4-1',
  'frontierphysics',
  'aa-calendarbench',
  'atlas-finance-aa',
  'mlcr-aa',
];
const SHARED_SLUGS = ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.filter(
  (slug) => !OWN_FIELD_SLUGS.includes(slug),
);

/** The score a page carries for its rows: its own benchmark's, else GPQA. */
const pageField = ({ kind, slug }: Slot): string =>
  (kind === 'evaluation' &&
    SCORE_MAPPING.find(({ preferredPage }) => preferredPage === slug)
      ?.aliases[0]) ||
  'gpqa';

const modelsSlot = fc.constant<Slot>({ kind: 'models', slug: 'models' });
const sharedEvaluationSlot = fc
  .constantFrom(...SHARED_SLUGS)
  .map((slug): Slot => ({ kind: 'evaluation', slug }));
const ownFieldSlot = fc
  .constantFrom(...OWN_FIELD_SLUGS)
  .map((slug): Slot => ({ kind: 'evaluation', slug }));
const detailSlot = (slugs: readonly string[]) =>
  fc
    .constantFrom(...slugs)
    .map((slug): Slot => ({ kind: 'model-detail', slug }));
const evaluationSlot = (slug: string): Slot => ({ kind: 'evaluation', slug });

/** A score in [0, 1] with three decimals, as AA publishes them. */
const score = fc.integer({ min: 0, max: 1000 }).map((n) => n / 1000);

/** Display names that resolve to no catalog model. */
const BARE_NAMES = ['Synthetic Model', 'Quill Two', 'Zeta Model 3'] as const;

const TIERS = [
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
  'non-reasoning',
] as const;
type Tier = (typeof TIERS)[number];

/** Parentheticals that state each tier in a display name (SPEC §4.4). */
const NAME_TIER: Record<Tier, readonly string[]> = {
  low: ['(Low)', '(Minimal)', '(Low Effort)'],
  medium: ['(Medium)'],
  high: ['(High)', '(Adaptive Reasoning, High Effort)'],
  xhigh: ['(Xhigh Effort)'],
  max: ['(Max)', '(Reasoning, Max Effort)'],
  'non-reasoning': ['(Non-reasoning)', '(Non-reasoning, High)'],
};

/** Spellings of each tier in a row's own `effort` field. */
const FIELD_TIER: Record<Tier, readonly string[]> = {
  low: ['low', 'minimal', 'Low'],
  medium: ['medium', 'MEDIUM'],
  high: ['high', 'High'],
  xhigh: ['xhigh'],
  max: ['max', 'Max'],
  'non-reasoning': ['non-reasoning', 'Non-reasoning'],
};

/** AA's object form of the `effort` field. */
const effortObject = (text: string) => ({ slug: text, label: text, level: 40 });

interface Statement {
  via: 'name' | 'string' | 'object';
  text: string;
}

/** One way a row can state the tier: in its name or in its `effort` field. */
const statementOf = (tier: Tier): fc.Arbitrary<Statement> =>
  fc.oneof(
    fc
      .constantFrom(...NAME_TIER[tier])
      .map((text) => ({ via: 'name' as const, text })),
    fc
      .constantFrom(...FIELD_TIER[tier])
      .map((text) => ({ via: 'string' as const, text })),
    fc
      .constantFrom(...FIELD_TIER[tier])
      .map((text) => ({ via: 'object' as const, text })),
  );

/** The name and `effort` field of a row that states a tier that way. */
const stated = (
  name: string,
  statement: Statement | null,
): ArtificialAnalysisRow =>
  statement === null
    ? { name }
    : statement.via === 'name'
      ? { name: `${name} ${statement.text}` }
      : {
          name,
          effort:
            statement.via === 'string'
              ? statement.text
              : effortObject(statement.text),
        };

/** RSC flight markup that embeds JSON the way AA pages do. */
const flight = (value: unknown): string =>
  `<script>self.__next_f.push([1,${JSON.stringify(`21:${JSON.stringify(value)}`)}])</script>`;

const candidateSlug = ({ id }: { id: string }): string => id.split(':').at(-1)!;

// ---------------------------------------------------------------------------
// Effort: precedence, identity and one tier per slug build
// ---------------------------------------------------------------------------

/** Field states: absent, junk, or a tier as a string or AA's object. */
type FieldState = { tier: Tier | null; value?: unknown };
const JUNK_EFFORTS: readonly unknown[] = [
  7,
  null,
  { label: 'high' },
  '$undefined',
  'auto',
  '',
];
const fieldState: fc.Arbitrary<FieldState> = fc.oneof(
  fc.constant<FieldState>({ tier: null }),
  fc
    .constantFrom(...JUNK_EFFORTS)
    .map((value): FieldState => ({ tier: null, value })),
  fc
    .constantFrom(...TIERS)
    .chain((tier) =>
      fc
        .constantFrom(...FIELD_TIER[tier])
        .chain((text) =>
          fc.constantFrom<FieldState>(
            { tier, value: text },
            { tier, value: effortObject(text) },
          ),
        ),
    ),
);
const nameState = fc.oneof(
  fc.constant({ tier: null as Tier | null, text: '' }),
  fc
    .constantFrom(...TIERS)
    .chain((tier) =>
      fc
        .constantFrom(...NAME_TIER[tier])
        .map((text) => ({ tier: tier as Tier | null, text })),
    ),
);

interface PrecedenceRow {
  slug: string;
  base: string;
  name: { tier: Tier | null; text: string };
  field: FieldState;
  score: number;
}

const precedenceRow = (
  row: PrecedenceRow,
  slot: Slot,
): ArtificialAnalysisRow => ({
  slug: row.slug,
  name: row.name.text ? `${row.base} ${row.name.text}` : row.base,
  releaseDate: DAY,
  ...(row.field.value === undefined ? {} : { effort: row.field.value }),
  [pageField(slot)]: row.score,
});

// The rows of the fix's own test: an object field on a bare name, an object
// field beside a non-reasoning name, a string field beside a name tier.
const EFFORT_FIELD_BUG_ROWS: PrecedenceRow[] = [
  {
    slug: 'p-0',
    base: 'Synthetic Model',
    name: { tier: null, text: '' },
    field: { tier: 'high', value: effortObject('high') },
    score: 0.5,
  },
  {
    slug: 'p-1',
    base: 'Synthetic Model',
    name: { tier: 'non-reasoning', text: '(Non-reasoning, High)' },
    field: { tier: 'high', value: effortObject('high') },
    score: 0.3,
  },
  {
    slug: 'p-2',
    base: 'Synthetic Model',
    name: { tier: 'high', text: '(High)' },
    field: { tier: 'medium', value: 'medium' },
    score: 0.4,
  },
];

interface BuildRow {
  slot: Slot;
  statement: Statement | null;
  score: number | null;
  cost: boolean;
  /** A tier in the `effort` field of a row whose name states its own. */
  decoy: Tier | null;
}
interface SlugBuild {
  slug: string;
  base: string;
  tier: Tier | null;
  rows: BuildRow[];
  /** Rows of a superseded build kept under the slug (another release day). */
  otherBuild: { slot: Slot; statement: Statement }[];
  /** A same-day row stating a different tier. */
  conflict: { slot: Slot; statement: Statement } | null;
  deleted: boolean;
}

const BUILD_SLUGS = ['b-a', 'b-b'] as const;
const buildSlot = fc.oneof(
  modelsSlot,
  sharedEvaluationSlot,
  detailSlot(BUILD_SLUGS),
);

const slugBuild = (slug: string): fc.Arbitrary<SlugBuild> =>
  fc.constantFrom<Tier | null>(...TIERS, null).chain((tier) =>
    fc
      .record({
        base: fc.constantFrom(...BARE_NAMES),
        anchor: tier === null ? fc.constant(null) : statementOf(tier),
        anchorScore: score,
        rows: fc.array(
          fc.record({
            slot: buildSlot,
            statement:
              tier === null
                ? fc.constant(null)
                : // Half the rows state nothing and must take the tier; the
                  // rest state it again, in any spelling. (fast-check weighs
                  // the value against nil as freq - 1 to 1.)
                  fc.option(statementOf(tier), { nil: null, freq: 2 }),
            score: fc.option(score, { nil: null }),
            cost: fc.boolean(),
            decoy: fc.option(fc.constantFrom(...TIERS), { nil: null }),
          }),
          { minLength: 2, maxLength: 4 },
        ),
        // A build states one tier, so the other build's rows share theirs.
        otherBuild: fc
          .constantFrom(...TIERS)
          .chain((other) =>
            fc.array(
              fc.record({ slot: buildSlot, statement: statementOf(other) }),
              { maxLength: 2 },
            ),
          ),
        conflict:
          tier === null
            ? fc.constant(null)
            : fc.option(
                fc.record({
                  slot: buildSlot,
                  statement: fc
                    .constantFrom(...TIERS.filter((other) => other !== tier))
                    .chain(statementOf),
                }),
                { nil: null, freq: 4 },
              ),
        deleted: fc.constantFrom(false, false, false, true),
      })
      .map(({ anchor, anchorScore, rows: [first, ...rest], ...build }) => ({
        ...build,
        slug,
        tier,
        // When the build has a tier, at least one row states it; one row
        // always carries a score so the profile is eligible.
        rows: [{ ...first!, statement: anchor, score: anchorScore }, ...rest],
      })),
  );

const buildPages = (builds: readonly SlugBuild[], order: readonly number[]) => {
  const rows = builds.flatMap(
    ({ slug, base, rows: current, otherBuild, conflict, deleted }) => {
      const flags = deleted ? { deleted: true } : {};
      return [
        ...current.map(({ slot, statement, score: value, cost, decoy }) => ({
          slot,
          row: {
            slug,
            releaseDate: DAY,
            ...stated(base, statement),
            // The name decides the row, so a different field contradicts nothing.
            ...(statement?.via === 'name' && decoy !== null
              ? { effort: decoy }
              : {}),
            ...(value === null ? {} : { [pageField(slot)]: value }),
            ...(cost
              ? { intelligenceIndexCostPerTask: { cost: { total: 1 } } }
              : {}),
            ...flags,
          },
        })),
        ...otherBuild.map(({ slot, statement }) => ({
          slot,
          row: {
            slug,
            releaseDate: OLD_DAY,
            ...stated(base, statement),
            ...flags,
          },
        })),
        ...(conflict
          ? [
              {
                slot: conflict.slot,
                row: {
                  slug,
                  releaseDate: DAY,
                  ...stated(base, conflict.statement),
                  ...flags,
                },
              },
            ]
          : []),
      ];
    },
  );
  const ordered = rows
    .map((row, index) => ({ row, rank: order[index % order.length] ?? 0 }))
    .toSorted((left, right) => left.rank - right.rank)
    .map(({ row }) => row);
  return toPages(groupBySlot(ordered));
};

// The fix's own case: the MKA row states `high`, the detail row with the
// task cost states nothing, and both must land on `high`.
const SLUG_EFFORT_BUG: SlugBuild = {
  slug: 'b-a',
  base: 'Synthetic Model',
  tier: 'high',
  rows: [
    {
      slot: evaluationSlot('mka'),
      statement: { via: 'string', text: 'high' },
      score: 0.5,
      cost: false,
      decoy: null,
    },
    {
      slot: { kind: 'model-detail', slug: 'b-a' },
      statement: null,
      score: null,
      cost: true,
      decoy: null,
    },
  ],
  otherBuild: [],
  conflict: null,
  deleted: false,
};

describe('Artificial Analysis effort properties', () => {
  it('gives every row the tier its name states, else the tier its effort field states (string or object, minimal = low), on every page kind (fix 325d2c1-a, 325d2c1-b, 325d2c1-c)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slug: fc.constantFrom('p-0', 'p-1', 'p-2', 'p-3', 'p-4', 'p-5'),
            base: fc.constantFrom(...BARE_NAMES),
            name: nameState,
            field: fieldState,
            score,
          }),
          { minLength: 1, maxLength: 5, selector: ({ slug }) => slug },
        ),
        fc.oneof(
          modelsSlot,
          sharedEvaluationSlot,
          // Own-field pages project rows; weighted so each run meets them.
          { arbitrary: ownFieldSlot, weight: 2 },
          detailSlot(['p-0', 'p-1']),
        ),
        (rows, slot) => {
          const result = materializeArtificialAnalysisRsc(
            toPages([
              { slot, rows: rows.map((row) => precedenceRow(row, slot)) },
            ]),
          );
          for (const row of rows) {
            expect(
              result.candidates
                .filter((candidate) => candidateSlug(candidate) === row.slug)
                .map(({ profile }) => profile.effort),
            ).toEqual([row.name.tier ?? row.field.tier]);
          }
        },
      ),
      {
        examples: [
          [EFFORT_FIELD_BUG_ROWS, evaluationSlot('mka')],
          [EFFORT_FIELD_BUG_ROWS, evaluationSlot('terminalbench-4-1')],
        ],
      },
    );
  });

  it('gives every row of an eligible slug build the one tier its rows state, borrows none from another build or slug, and stops on a contradiction (fix 6833f3e-b)', () => {
    fc.assert(
      fc.property(
        fc.tuple(slugBuild(BUILD_SLUGS[0]), slugBuild(BUILD_SLUGS[1])),
        fc.boolean(),
        fc.array(fc.nat(1000), { minLength: 1, maxLength: 12 }),
        ([first, second], both, order) => {
          const builds = both ? [first, second] : [first];
          const pages = buildPages(builds, order);
          const run = () => materializeArtificialAnalysisRsc(pages);
          if (builds.some(({ conflict, deleted }) => conflict && !deleted)) {
            expect(run).toThrow(/states conflicting efforts/u);
            return;
          }
          const result = run();
          for (const { slug, tier, deleted } of builds) {
            const efforts = [...result.candidates, ...result.costs]
              .filter((record) => candidateSlug(record) === slug)
              .map(({ profile }) => profile.effort);
            if (deleted) {
              expect(efforts).toEqual([]);
              expect(result.activeProfileEfforts.has(slug)).toBe(false);
              continue;
            }
            expect(efforts.length).toBeGreaterThan(0);
            expect(new Set(efforts)).toEqual(new Set([tier]));
          }
          for (const { slug, tier, deleted, otherBuild } of builds) {
            // The profile's base row may belong to the other build, whose
            // tier it then reports; only a single-build slug is checked.
            if (!deleted && otherBuild.length === 0)
              expect(result.activeProfileEfforts.get(slug)).toBe(tier);
          }
        },
      ),
      { examples: [[[SLUG_EFFORT_BUG, SLUG_EFFORT_BUG], false, [0, 1]]] },
    );
  });

  it('puts a field tier into the profile ID only when the name states none, so distinct tiers resolve apart (fix 6833f3e-a)', () => {
    const names = [
      'GPT-6 Sol',
      'Claude Opus 5.5',
      'DeepSeek V4 Pro',
      'DeepSeek V4 Pro 0813',
      'DeepSeek V4 Flash 0731',
      'Claude Fable 5 (with fallback)',
      ...BARE_NAMES,
    ];
    fc.assert(
      fc.property(
        fc.constantFrom(...names),
        nameState,
        fc.option(fc.constantFrom(...TIERS), { nil: null }),
        (base, name, field) => {
          const rawName = name.text ? `${base} ${name.text}` : base;
          const plain = resolveModel(rawName, 'artificial-analysis');
          const withField = resolveModel(rawName, 'artificial-analysis', field);
          if (
            field === null ||
            parseEffort(rawName) !== null ||
            plain.canonicalModelId === null
          ) {
            expect(withField).toEqual(plain);
            return;
          }
          expect(withField.canonicalModelId).toBe(plain.canonicalModelId);
          expect(withField.profileId?.endsWith(`-${field}-aa-index`)).toBe(
            true,
          );
        },
      ),
      {
        examples: [
          ['Claude Fable 5 (with fallback)', { tier: null, text: '' }, 'high'],
        ],
      },
    );
  });

  it('keeps one Intelligence Index candidate per distinct name and tier, even when slugs share a bare name (fix 6833f3e-a)', () => {
    const names = [
      'Synthetic Model',
      'Synthetic Model (High)',
      'Quill Two',
      'Claude Fable 5 (with fallback)',
    ];
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slug: fc.constantFrom('i-0', 'i-1', 'i-2', 'i-3', 'i-4'),
            name: fc.constantFrom(...names),
            tier: fc.option(fc.constantFrom(...TIERS), { nil: null }),
          }),
          { minLength: 1, maxLength: 5, selector: ({ slug }) => slug },
        ),
        (rows) => {
          const result = materializeArtificialAnalysisRsc(
            toPages([
              {
                slot: { kind: 'models', slug: 'models' },
                rows: rows.map(({ slug, name, tier }, index) => ({
                  slug,
                  name,
                  releaseDate: DAY,
                  ...(tier === null ? {} : { effort: effortObject(tier) }),
                  intelligenceIndex: 40 + index,
                })),
              },
            ]),
          );
          const index = result.candidates.filter(
            ({ metric }) => metric.id === 'index-score',
          );
          const expected = new Set(
            rows.map(({ name, tier }) =>
              JSON.stringify([name, parseEffort(name) ?? tier]),
            ),
          );
          expect(
            new Set(
              index.map(({ model, profile }) =>
                JSON.stringify([model.rawName, profile.effort]),
              ),
            ),
          ).toEqual(expected);
          expect(index).toHaveLength(expected.size);
        },
      ),
      {
        examples: [
          [
            [
              { slug: 'i-0', name: 'Synthetic Model', tier: 'high' },
              { slug: 'i-1', name: 'Synthetic Model', tier: 'low' },
            ],
          ],
          [
            [
              {
                slug: 'i-0',
                name: 'Claude Fable 5 (with fallback)',
                tier: 'high',
              },
              {
                slug: 'i-1',
                name: 'Claude Fable 5 (with fallback)',
                tier: 'low',
              },
            ],
          ],
        ],
      },
    );
  });
});

// ---------------------------------------------------------------------------
// AA-Briefcase carry-forward
// ---------------------------------------------------------------------------

const RETAIN_SLUGS = ['r-a', 'r-b', 'r-c', 'r-d'] as const;
const RETAIN_NAMES = [
  'Model A',
  'Model A (High)',
  'Model B',
  'Model C (Minimal)',
] as const;
const CANONICAL = fc.constantFrom<string | null>('m-1', 'm-2', null);

/** A synthetic catalog: raw name → canonical model, profile by tier. */
type Catalog = Record<string, string | null>;
const resolverOf =
  (catalog: Catalog) =>
  (rawName: string, fieldEffort: string | null): ModelIdentity => {
    const canonical = catalog[rawName] ?? null;
    return canonical === null
      ? { canonicalModelId: null, profileId: null }
      : {
          canonicalModelId: canonical,
          profileId: `${canonical}-${parseEffort(rawName) ?? fieldEffort ?? 'default'}`,
        };
  };

const retainedRow = (row: {
  benchmark: string;
  slug: string;
  rawName: string;
  canonical: string | null;
  profileId: string | null;
  effort: string | null;
  score: number;
  observedAt: string;
  evidence: number;
}): CandidateResult =>
  CandidateResultSchema.parse({
    schemaVersion: 'candidate-result-v1',
    id: `artificial-analysis:${row.benchmark}:${row.slug}`,
    sourceId: 'artificial-analysis',
    sourceRole: 'ORGANIZER',
    benchmarkId: row.benchmark,
    benchmarkVersion: null,
    model: {
      rawName: row.rawName,
      canonicalModelId: row.canonical,
      profileId: row.profileId,
    },
    profile: {
      effort: row.effort,
      thinking: null,
      tools: null,
      harness: null,
      contextWindowTokens: null,
      quantization: null,
      attempts: null,
    },
    metric: {
      id: row.benchmark === 'aa-briefcase' ? 'rubric-score' : 'accuracy',
      name: 'Score',
      unit: 'percent',
      higherIsBetter: true,
    },
    rawScore: row.score,
    normalizedScore: row.score * 100,
    acquisitionStatus: 'PARTIAL_SOURCE',
    inclusion: 'INCLUDED',
    exclusionReason: null,
    sourceUrl: `${AA}/evaluations/${row.benchmark}`,
    observedAt: row.observedAt,
    sourcePublishedAt: null,
    evidenceIds: [evidenceIdOf(row.evidence)],
    provenance: {
      rawScore: {
        evidenceId: evidenceIdOf(row.evidence),
        method: 'NEXT_RSC',
        locator: `model slug=${row.slug}; field=briefcaseBreakdown.rubricPassRate`,
      },
    },
  });

interface RetentionCase {
  catalog: Catalog;
  efforts: [string, string | null][];
  active: string[];
  current: {
    slug: string;
    rawName: string;
    canonical: string | null;
    effort: string | null;
    profiled: boolean;
  }[];
  previous: {
    benchmark: string;
    slug: string;
    rawName: string;
    canonical: string | null;
    effort: string | null;
  }[];
}

const retentionCase: fc.Arbitrary<RetentionCase> = fc.record({
  catalog: fc.record(
    Object.fromEntries(RETAIN_NAMES.map((name) => [name, CANONICAL])),
  ) as fc.Arbitrary<Catalog>,
  efforts: fc.uniqueArray(
    fc.tuple(
      fc.constantFrom(...RETAIN_SLUGS),
      fc.constantFrom<string | null>('low', 'high', null),
    ),
    { selector: ([slug]) => slug },
  ),
  active: fc.subarray([...RETAIN_SLUGS]),
  current: fc.uniqueArray(
    fc.record({
      slug: fc.constantFrom(...RETAIN_SLUGS),
      rawName: fc.constantFrom(...RETAIN_NAMES),
      canonical: CANONICAL,
      effort: fc.constantFrom<string | null>(null, 'low', 'high'),
      profiled: fc.boolean(),
    }),
    { maxLength: 3, selector: ({ slug }) => slug },
  ),
  previous: fc.uniqueArray(
    fc.record({
      benchmark: fc.constantFrom(
        'aa-briefcase',
        'aa-briefcase',
        'aa-briefcase',
        'critpt-v2',
        'gpqa-diamond',
      ),
      slug: fc.constantFrom(...RETAIN_SLUGS),
      rawName: fc.constantFrom(...RETAIN_NAMES),
      canonical: CANONICAL,
      effort: fc.constantFrom<string | null>(null, 'low', 'high', 'minimal'),
    }),
    {
      minLength: 1,
      maxLength: 6,
      selector: ({ benchmark, slug }) => `${benchmark}:${slug}`,
    },
  ),
});

const retentionRows = ({ current, previous }: RetentionCase) => ({
  current: current.map(({ canonical, effort, profiled, ...row }, index) =>
    retainedRow({
      ...row,
      benchmark: 'aa-briefcase',
      canonical,
      effort,
      profileId:
        canonical !== null && profiled
          ? `${canonical}-${effort ?? 'default'}`
          : null,
      score: 0.5 + index / 100,
      observedAt: NOW,
      evidence: 1,
    }),
  ),
  previous: previous.map((row, index) =>
    retainedRow({
      ...row,
      profileId: row.canonical === null ? null : `${row.canonical}-stored`,
      score: 0.1 + index / 100,
      observedAt: EARLIER,
      evidence: 100 + index,
    }),
  ),
});

/** The identity SPEC gives a stored row today (name tier, else stored, else today's slug tier). */
const reidentified = (
  row: CandidateResult,
  { catalog, efforts }: RetentionCase,
) => {
  const nameTier = parseEffort(row.model.rawName);
  const stored = row.profile.effort === 'minimal' ? 'low' : row.profile.effort;
  const field =
    nameTier === null
      ? (stored ?? new Map(efforts).get(candidateSlug(row)) ?? null)
      : null;
  return {
    ...resolverOf(catalog)(row.model.rawName, field),
    effort: nameTier ?? field,
  };
};

/** What makes a current rubric row cover a retained one. */
const coverage = (identity: {
  canonicalModelId: string | null;
  profileId: string | null;
  effort: string | null;
}): string | null =>
  identity.canonicalModelId === null
    ? null
    : identity.effort !== null
      ? JSON.stringify([identity.canonicalModelId, identity.effort])
      : identity.profileId === null
        ? null
        : JSON.stringify([
            identity.canonicalModelId,
            'profile',
            identity.profileId,
          ]);

const identityOf = ({ model, profile }: CandidateResult) => ({
  canonicalModelId: model.canonicalModelId,
  profileId: model.profileId,
  effort: profile.effort,
});

// A stored null-effort row whose slug states `high` today: a current `high`
// row of the same model covers it (the fix's own case).
const NULL_EFFORT_COVERED: RetentionCase = {
  catalog: {
    'Model A': 'm-1',
    'Model A (High)': null,
    'Model B': null,
    'Model C (Minimal)': null,
  },
  efforts: [['r-a', 'high']],
  active: ['r-a', 'r-b'],
  current: [
    {
      slug: 'r-b',
      rawName: 'Model B',
      canonical: 'm-1',
      effort: 'high',
      profiled: true,
    },
  ],
  previous: [
    {
      benchmark: 'aa-briefcase',
      slug: 'r-a',
      rawName: 'Model A',
      canonical: null,
      effort: null,
    },
  ],
};

describe('AA-Briefcase carry-forward properties', () => {
  it('keeps current rows, carries forward exactly the uncovered rubric rows of still-eligible profiles unchanged but for their re-resolved identity (fix 8a952b3-a, 55c0f7d-a, 6833f3e-c)', () => {
    fc.assert(
      fc.property(retentionCase, (input) => {
        const { current, previous } = retentionRows(input);
        const result = retainArtificialAnalysisRows(
          RETAINED_BENCHMARKS.briefcase,
          current,
          previous,
          input.active,
          artificialAnalysisIdentity(
            new Map(input.efforts),
            resolverOf(input.catalog),
          ),
        );
        const currentIds = new Set(current.map(({ id }) => id));
        const covered = new Set(
          current.map((row) => coverage(identityOf(row))).filter(Boolean),
        );
        // Current rows are kept as they are, beside the retained rows.
        expect(result.candidates).toEqual(
          [...current, ...result.retained].toSorted((left, right) =>
            left.id.localeCompare(right.id),
          ),
        );
        // Exactly the previous rubric rows that are gone, still eligible and
        // not covered under their identity of today are retained.
        const expected = previous
          .filter(
            (row) =>
              row.benchmarkId === 'aa-briefcase' &&
              !currentIds.has(row.id) &&
              input.active.includes(candidateSlug(row)),
          )
          .map((row) => ({ row, identity: reidentified(row, input) }))
          .filter(({ identity }) => {
            const key = coverage(identity);
            return key === null || !covered.has(key);
          });
        expect(result.retained).toEqual(
          expected.map(({ row, identity }) => ({
            ...row,
            model: {
              ...row.model,
              canonicalModelId: identity.canonicalModelId,
              profileId: identity.profileId,
            },
            profile: { ...row.profile, effort: identity.effort },
          })),
        );
        // Every retained row whose identity moved is reported once.
        expect(result.reresolved.map((line) => line.split(': ')[0])).toEqual(
          expected
            .filter(
              ({ row, identity }) =>
                JSON.stringify(identityOf(row)) !== JSON.stringify(identity),
            )
            .map(({ row }) => row.id),
        );
      }),
      { examples: [[NULL_EFFORT_COVERED]] },
    );
  });
});

// ---------------------------------------------------------------------------
// AA-Briefcase rubric: profile rows first, then the leaderboard joined by name
// ---------------------------------------------------------------------------

const BRIEFCASE_SLOT = evaluationSlot('aa-briefcase');
const LEADERBOARD_NAMES = ['Model A', 'Model A (High)', 'Model B', 'Model C'];
const nearName = (name: string) =>
  fc.constantFrom(name.toLowerCase(), `${name} `, name.replace(' ', '  '));

type RubricShape = 'none' | 'flat' | 'nested';
const rubricShape = (shape: RubricShape, value: number) =>
  shape === 'flat'
    ? { briefcaseBreakdown: { elo: 1500, rubricPassRate: value } }
    : shape === 'nested'
      ? { briefcase_breakdown: { rubric: { pass_rate: value } } }
      : { briefcaseBreakdown: { elo: 1500 } };

const LEADERBOARD_SLUGS = ['l-a', 'l-b', 'l-c', 'l-d'] as const;
const leaderboardCase = fc.record({
  profiles: fc.uniqueArray(
    fc.record({
      slug: fc.constantFrom(...LEADERBOARD_SLUGS),
      name: fc.constantFrom(...LEADERBOARD_NAMES),
      rows: fc.array(
        fc.record({
          slot: fc.oneof(
            fc.constant(BRIEFCASE_SLOT),
            modelsSlot,
            sharedEvaluationSlot,
            detailSlot(LEADERBOARD_SLUGS),
          ),
          day: fc.constantFrom(DAY, DAY, OLD_DAY),
          rubric: fc.constantFrom<RubricShape>(
            'none',
            'none',
            'flat',
            'nested',
          ),
        }),
        { minLength: 1, maxLength: 3 },
      ),
    }),
    { minLength: 1, maxLength: 4, selector: ({ slug }) => slug },
  ),
  leaderboard: fc.array(
    fc.record({
      name: fc.oneof(
        { arbitrary: fc.constantFrom(...LEADERBOARD_NAMES), weight: 3 },
        fc.constantFrom(...LEADERBOARD_NAMES).chain(nearName),
      ),
      day: fc.constantFrom<string | null>(DAY, DAY, OLD_DAY, null),
    }),
    { maxLength: 5 },
  ),
  order: fc.array(fc.nat(1000), { minLength: 1, maxLength: 12 }),
});

type LeaderboardCase =
  typeof leaderboardCase extends fc.Arbitrary<infer T> ? T : never;

/** Rubric values are unique, so a candidate names the row it came from. */
const profileRubric = (profile: number, row: number) =>
  0.1 + profile / 10 + row / 100;
const listedRubric = (index: number) => 0.6 + index / 100;

const leaderboardPages = ({
  profiles,
  leaderboard,
  order,
}: LeaderboardCase) => {
  const rows = profiles.flatMap(({ slug, name, rows: observed }, profile) =>
    observed.map(({ slot, day, rubric }, index) => ({
      slot,
      row: {
        slug,
        name,
        releaseDate: day,
        intelligenceIndex: 40,
        ...rubricShape(rubric, profileRubric(profile, index)),
      },
    })),
  );
  const ordered = rows
    .map((row, index) => ({ row, rank: order[index % order.length] ?? 0 }))
    .toSorted((left, right) => left.rank - right.rank)
    .map(({ row }) => row);
  const entries = groupBySlot(ordered);
  const listed = leaderboard.map(({ name, day }, index) => ({
    id: `uuid-${index}`,
    name,
    elo: 1400,
    rubricPassRate: listedRubric(index),
    ...(day === null ? {} : { releaseDate: day }),
  }));
  const briefcase = entries.find(
    ({ slot }) => slotKey(slot) === slotKey(BRIEFCASE_SLOT),
  );
  if (briefcase) briefcase.leaderboardRows = listed;
  else
    entries.push({ slot: BRIEFCASE_SLOT, rows: [], leaderboardRows: listed });
  return toPages(entries);
};

describe('AA-Briefcase leaderboard properties', () => {
  it('extracts every slugless leaderboard row with a string id and a name, once, in page order (fix bd4c50b-a)', () => {
    const item = fc.record({
      id: fc.option(fc.oneof(fc.constantFrom('u-1', 'u-2', 'u-3'), fc.nat(9)), {
        nil: undefined,
      }),
      name: fc.constantFrom('Model A', 'Model A (Medium)', 'Model B 1019', ''),
      slug: fc.option(fc.constant('model-a'), { nil: undefined, freq: 3 }),
      rubricPassRate: score,
    });
    fc.assert(
      fc.property(
        fc.array(fc.array(item, { maxLength: 5 }), {
          minLength: 1,
          maxLength: 3,
        }),
        (tables) => {
          const html = [
            flight(['$', '$L1', null, { models: ['not', 'a', 'table'] }]),
            ...tables.map((models) => flight(['$', '$L75', null, { models }])),
          ].join('');
          const seen = new Set<string>();
          const expected = tables.flat().filter((row) => {
            if (typeof row.id !== 'string' || row.name === '' || row.slug)
              return false;
            const key = JSON.stringify([row.id, row.name]);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          expect(extractArtificialAnalysisLeaderboardRows(html)).toEqual(
            expected.map((row) => JSON.parse(JSON.stringify(row)) as unknown),
          );
        },
      ),
      {
        examples: [
          [
            [
              [
                {
                  id: 'u-1',
                  name: 'Model A (Medium)',
                  slug: undefined,
                  rubricPassRate: 0.6,
                },
                {
                  id: 'u-2',
                  name: 'Model A',
                  slug: 'model-a',
                  rubricPassRate: 0.5,
                },
              ],
            ],
          ],
        ],
      },
    );
  });

  it('takes a rubric from any profile row carrying it, else from exactly one leaderboard row with the identical unique name and a stated release day (fix bd4c50b-a, bd4c50b-b)', () => {
    fc.assert(
      fc.property(leaderboardCase, (input) => {
        const result = materializeArtificialAnalysisRsc(
          leaderboardPages(input),
        );
        input.profiles.forEach(({ slug, name, rows }, profile) => {
          const rubric = result.candidates.filter(
            ({ id }) => id === `artificial-analysis:aa-briefcase:${slug}`,
          );
          const carried = rows.flatMap(({ rubric: shape }, index) =>
            shape === 'none' ? [] : [profileRubric(profile, index)],
          );
          if (carried.length > 0) {
            expect(rubric).toHaveLength(1);
            expect(carried).toContain(rubric[0]!.rawScore);
            expect(rubric[0]!.provenance.rawScore?.locator).toMatch(
              new RegExp(`^model slug=${slug}; `, 'u'),
            );
            return;
          }
          const nameUnique =
            input.profiles.filter((other) => other.name === name).length === 1;
          const joins = input.leaderboard.flatMap((listed, index) =>
            nameUnique &&
            listed.name === name &&
            listed.day !== null &&
            rows.some(({ day }) => day === listed.day)
              ? [listedRubric(index)]
              : [],
          );
          if (joins.length === 1) {
            expect(rubric).toHaveLength(1);
            expect(rubric[0]).toMatchObject({
              rawScore: joins[0],
              sourceUrl: pageUrl(BRIEFCASE_SLOT),
              observedAt: NOW,
              profile: { effort: parseEffort(name) },
            });
          } else {
            expect(rubric).toEqual([]);
          }
        });
      }),
      {
        examples: [
          // The Briefcase page's own row lacks the rubric; the detail row has it.
          [
            {
              profiles: [
                {
                  slug: 'l-a',
                  name: 'Model A (High)',
                  rows: [
                    {
                      slot: { kind: 'model-detail', slug: 'l-a' },
                      day: DAY,
                      rubric: 'flat',
                    },
                    { slot: BRIEFCASE_SLOT, day: DAY, rubric: 'none' },
                  ],
                },
              ],
              leaderboard: [{ name: 'Model A (High)', day: DAY }],
              order: [0],
            },
          ],
          // No profile row has it; the leaderboard row of the same name does.
          [
            {
              profiles: [
                {
                  slug: 'l-a',
                  name: 'Model A',
                  rows: [
                    {
                      slot: { kind: 'model-detail', slug: 'l-a' },
                      day: DAY,
                      rubric: 'none',
                    },
                  ],
                },
              ],
              leaderboard: [{ name: 'Model A', day: DAY }],
              order: [0],
            },
          ],
        ],
      },
    );
  });
});

// ---------------------------------------------------------------------------
// Which observation a value is read from, and what provenance says about it
// ---------------------------------------------------------------------------

const FALLBACK_FIELDS = [
  { key: 'gdpvalNormalized', benchmarkId: 'gdpval-aa' },
  { key: 'gpqa', benchmarkId: 'gpqa-diamond' },
  { key: 'hle', benchmarkId: 'humanitys-last-exam' },
] as const;
type FieldValue = number | null | '$undefined' | undefined;
const fieldValue: fc.Arbitrary<FieldValue> = fc.oneof(
  score,
  fc.constantFrom<FieldValue>(null, '$undefined', undefined),
);

describe('Artificial Analysis observation properties', () => {
  it('emits a score whenever any observation of the profile carries it, read from an observation that does, whatever the page order (fix b60e75d-b)', () => {
    const slot = fc.oneof(
      modelsSlot,
      fc
        .constantFrom(
          'gdpval-aa',
          'gpqa-diamond',
          'humanitys-last-exam',
          'omniscience',
        )
        .map(evaluationSlot),
      detailSlot(['f-a', 'f-b']),
    );
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slot,
            values: fc.tuple(fieldValue, fieldValue, fieldValue),
          }),
          {
            minLength: 1,
            maxLength: 5,
            selector: ({ slot: page }) => slotKey(page),
          },
        ),
        fc.array(fc.nat(1000), { minLength: 5, maxLength: 5 }),
        (observations, order) => {
          const entries = observations.map(({ slot: page, values }, index) => ({
            slot: page,
            evidence: index + 1,
            rows: [
              <ArtificialAnalysisRow>{
                slug: 'f-a',
                name: 'Fallback Model',
                releaseDate: DAY,
                ...Object.fromEntries(
                  FALLBACK_FIELDS.flatMap(({ key }, field) =>
                    values[field] === undefined ? [] : [[key, values[field]]],
                  ),
                ),
              },
            ],
          }));
          const materialize = (pages: readonly PageEntry[]) =>
            materializeArtificialAnalysisRsc(toPages(pages)).candidates;
          const candidates = materialize(entries);
          const shuffled = materialize(
            entries
              .map((entry, index) => ({ entry, rank: order[index]! }))
              .toSorted((left, right) => left.rank - right.rank)
              .map(({ entry }) => entry),
          );
          for (const { benchmarkId, key } of FALLBACK_FIELDS) {
            const emitted = candidates.filter(
              (c) => c.benchmarkId === benchmarkId,
            );
            const carriers = entries.filter(
              ({ rows: [row] }) => typeof row![key] === 'number',
            );
            if (carriers.length === 0) {
              expect(emitted).toEqual([]);
              continue;
            }
            expect(emitted).toHaveLength(1);
            const source = carriers.find(
              ({ evidence }) =>
                evidenceIdOf(evidence) === emitted[0]!.evidenceIds[0],
            );
            expect(source).toBeDefined();
            expect(emitted[0]!.rawScore).toBe(source!.rows[0]![key]);
            expect(
              shuffled.filter((c) => c.benchmarkId === benchmarkId),
            ).toEqual(emitted);
          }
        },
      ),
      {
        examples: [
          // The preferred GDPval page states null; /models carries the value.
          [
            [
              {
                slot: { kind: 'models', slug: 'models' },
                values: [0.55, 0.9, undefined],
              },
              {
                slot: evaluationSlot('gdpval-aa'),
                values: [null, 0.9, undefined],
              },
            ],
            [0, 1, 2, 3, 4],
          ],
        ],
      },
    );
  });

  it('credits every row to its own model page, or to the page that shows it for the Index and GDPval, never to another model or an evaluation page (fix 3607aa7, fa31d0f-b)', () => {
    const PROFILES = ['v-a', 'v-b', 'v-c'] as const;
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slot: fc.oneof(
              modelsSlot,
              sharedEvaluationSlot,
              detailSlot(PROFILES),
            ),
            carries: fc.subarray([...PROFILES], { minLength: 1 }),
          }),
          { minLength: 1, maxLength: 5, selector: ({ slot }) => slotKey(slot) },
        ),
        fc.array(fc.nat(1000), { minLength: 5, maxLength: 5 }),
        (pages, order) => {
          const rowOf = (slug: string, slot: Slot): ArtificialAnalysisRow => ({
            slug,
            name: `Provenance ${slug}`,
            release_date: DAY,
            gpqa: 0.5,
            [pageField(slot)]: 0.6,
            intelligenceIndex: 40,
            gdpvalNormalized: 0.4,
            intelligenceIndexCostPerTask: { cost: { total: 1 } },
          });
          const entries = pages.map(({ slot, carries }, index) => ({
            slot,
            evidence: index + 1,
            rows: carries.map((slug) => rowOf(slug, slot)),
          }));
          const credited = (list: readonly PageEntry[]) => {
            const result = materializeArtificialAnalysisRsc(toPages(list));
            return [...result.candidates, ...result.costs]
              .map(({ id, sourceUrl, model, evidenceIds }) => ({
                id,
                sourceUrl,
                rawName: model.rawName,
                evidenceId: evidenceIds[0],
              }))
              .toSorted((left, right) => left.id.localeCompare(right.id));
          };
          const records = credited(entries);
          for (const { id, sourceUrl, rawName, evidenceId } of records) {
            const slug = rawName.replace('Provenance ', '');
            const own = pageUrl({ kind: 'model-detail', slug });
            const carrying = entries.filter(({ rows }) =>
              rows.some((row) => row.slug === slug),
            );
            const observedAnywhere = carrying.map(({ slot }) => pageUrl(slot));
            // A detail payload lists the whole catalog: another model's
            // detail page is credited only when neither the row's own detail
            // page nor /models carries it.
            const cited = entries.find(
              ({ evidence }) => evidenceIdOf(evidence) === evidenceId,
            )!.slot;
            if (cited.kind === 'model-detail' && cited.slug !== slug)
              expect(
                carrying.some(
                  ({ slot }) =>
                    slot.kind === 'models' ||
                    slotKey(slot) === slotKey({ kind: 'model-detail', slug }),
                ),
              ).toBe(false);
            if (
              /intelligence-index|:gdpval-aa:/u.test(id) &&
              !id.includes(':cost-per-')
            )
              expect([own, ...observedAnywhere]).toContain(sourceUrl);
            else expect(sourceUrl).toBe(own);
          }
          expect(
            credited(
              entries
                .map((entry, index) => ({ entry, rank: order[index]! }))
                .toSorted((left, right) => left.rank - right.rank)
                .map(({ entry }) => entry),
            ),
          ).toEqual(records);
        },
      ),
      {
        examples: [
          // A detail payload carries the whole catalog: the foreign row is
          // credited to its own model page, not to /models/a-x-k2.
          [
            [
              {
                slot: { kind: 'model-detail', slug: 'v-a' },
                carries: ['v-a', 'v-b'],
              },
            ],
            [0, 1, 2, 3, 4],
          ],
          // An evaluation page renders the default variant only.
          [
            [{ slot: evaluationSlot('omniscience'), carries: ['v-a'] }],
            [0, 1, 2, 3, 4],
          ],
        ],
      },
    );
  });

  it('names in each accuracy and rubric locator the path that holds the value on the credited row (fix fa31d0f-c)', () => {
    type Shape = 'none' | 'top' | 'breakdown' | 'nested';
    const omniscience = (shape: Shape, value: number) =>
      shape === 'top'
        ? { omniscienceAccuracy: value }
        : shape === 'breakdown'
          ? { omniscienceBreakdown: { accuracy: value } }
          : shape === 'nested'
            ? { omniscience_breakdown: { total: { accuracy: value } } }
            : {};
    const briefcase = (shape: Shape, value: number) =>
      shape === 'none' || shape === 'top'
        ? {}
        : rubricShape(shape === 'breakdown' ? 'flat' : 'nested', value);
    const shape = fc.constantFrom<Shape>('none', 'top', 'breakdown', 'nested');
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slot: fc.oneof(
              modelsSlot,
              fc.constant(BRIEFCASE_SLOT),
              fc.constant(evaluationSlot('omniscience')),
              sharedEvaluationSlot,
              detailSlot(['k-a', 'k-b']),
            ),
            rows: fc.array(
              fc.record({
                slug: fc.constantFrom('k-a', 'k-b'),
                accuracy: shape,
                rubric: shape,
                value: score,
              }),
              { minLength: 1, maxLength: 2 },
            ),
          }),
          { minLength: 1, maxLength: 4, selector: ({ slot }) => slotKey(slot) },
        ),
        (pages) => {
          const entries = pages.map(({ slot, rows }, index) => ({
            slot,
            evidence: index + 1,
            rows: rows.map(({ slug, accuracy, rubric, value }) => ({
              slug,
              name: `Locator ${slug}`,
              releaseDate: DAY,
              gpqa: 0.5,
              ...omniscience(accuracy, value),
              ...briefcase(rubric, value),
            })),
          }));
          const result = materializeArtificialAnalysisRsc(toPages(entries));
          const targeted = result.candidates.filter(
            ({ benchmarkId, metric }) =>
              (benchmarkId === 'aa-omniscience' && metric.id === 'accuracy') ||
              benchmarkId === 'aa-briefcase',
          );
          // The locator check below must not pass on an empty list. A rubric
          // is read from any row of the profile that carries one; accuracy
          // only from the page the row is credited to, so a profile is owed
          // an accuracy row when every row of it carries one, and may have
          // one only when some row does.
          const rowsOf = (slug: string) =>
            pages.flatMap(({ rows }) =>
              rows.filter((row) => row.slug === slug),
            );
          const slugs = [
            ...new Set(
              pages.flatMap(({ rows }) => rows.map(({ slug }) => slug)),
            ),
          ].toSorted();
          const hasAccuracy = (row: { accuracy: Shape }) =>
            row.accuracy !== 'none';
          const hasRubric = (row: { rubric: Shape }) =>
            row.rubric === 'breakdown' || row.rubric === 'nested';
          const emitted = (benchmarkId: string) =>
            targeted
              .filter((candidate) => candidate.benchmarkId === benchmarkId)
              .map(candidateSlug)
              .toSorted();
          expect(emitted('aa-briefcase')).toEqual(
            slugs.filter((slug) => rowsOf(slug).some(hasRubric)),
          );
          const accuracy = emitted('aa-omniscience');
          slugs
            .filter((slug) => rowsOf(slug).every(hasAccuracy))
            .forEach((slug) => expect(accuracy).toContain(slug));
          accuracy.forEach((slug) =>
            expect(rowsOf(slug).some(hasAccuracy)).toBe(true),
          );
          for (const candidate of targeted) {
            const page = entries.find(
              ({ evidence }) =>
                evidenceIdOf(evidence) === candidate.evidenceIds[0],
            )!;
            const path =
              candidate.provenance.rawScore!.locator.split('field=')[1]!;
            const held = page.rows
              .filter(({ slug }) => slug === candidateSlug(candidate))
              .map((row) =>
                path
                  .split('.')
                  .reduce<unknown>(
                    (value, key) =>
                      (value as Record<string, unknown> | undefined)?.[key],
                    row,
                  ),
              );
            expect(held).toContain(candidate.rawScore);
          }
        },
      ),
      {
        examples: [
          [
            [
              {
                slot: { kind: 'model-detail', slug: 'k-a' },
                rows: [
                  {
                    slug: 'k-a',
                    accuracy: 'breakdown',
                    rubric: 'breakdown',
                    value: 0.7,
                  },
                ],
              },
            ],
          ],
        ],
      },
    );
  });

  it('drops only the older builds of models with a reviewed dated build, and nothing else, whatever the row order (fix fa31d0f-a)', () => {
    const BASES = [
      'DeepSeek V4 Pro',
      'DeepSeek V4 Pro 0813',
      'DeepSeek V4 Flash',
      'DeepSeek V4 Flash 0731',
      'Claude Opus 5.5',
      'GPT-6 Sol',
      'Synthetic Model',
    ];
    const CONFIGS = [
      '',
      ' (Reasoning, Max Effort)',
      ' (Non-reasoning)',
      ' (High)',
    ];
    const date = fc
      .integer({ min: 0, max: 450 })
      .map((offset) =>
        new Date(Date.UTC(2025, 8, 1 + offset)).toISOString().slice(0, 10),
      );
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slug: fc.constantFrom(
              'n-0',
              'n-1',
              'n-2',
              'n-3',
              'n-4',
              'n-5',
              'n-6',
            ),
            name: fc
              .tuple(fc.constantFrom(...BASES), fc.constantFrom(...CONFIGS))
              .map(([base, config]) => `${base}${config}`),
            date,
          }),
          { minLength: 1, maxLength: 6, selector: ({ slug }) => slug },
        ),
        fc.array(fc.nat(1000), { minLength: 6, maxLength: 6 }),
        (rows, order) => {
          const kept = (list: typeof rows) =>
            materializeArtificialAnalysisRsc(
              toPages([
                {
                  slot: evaluationSlot('gpqa-diamond'),
                  rows: list.map(({ slug, name, date: released }) => ({
                    slug,
                    name,
                    release_date: released,
                    gpqa: 0.5,
                  })),
                },
              ]),
            )
              .candidates.map(candidateSlug)
              .toSorted();
          const canonical = ({ name }: (typeof rows)[number]) =>
            resolveModel(name, 'artificial-analysis').canonicalModelId;
          const dated = new Set(
            rows
              .filter(
                ({ name }) =>
                  currentBuildCanonicalId(stripTrailingConfiguration(name)) !==
                  null,
              )
              .map(canonical),
          );
          const newest = (model: string) =>
            rows
              .filter((row) => canonical(row) === model)
              .map(({ date: released }) => released)
              .toSorted()
              .at(-1);
          const expected = rows
            .filter((row) => {
              const model = canonical(row);
              return (
                model === null ||
                !dated.has(model) ||
                row.date === newest(model)
              );
            })
            .map(({ slug }) => slug)
            .toSorted();
          expect(kept(rows)).toEqual(expected);
          expect(
            kept(
              rows
                .map((row, index) => ({ row, rank: order[index]! }))
                .toSorted((left, right) => left.rank - right.rank)
                .map(({ row }) => row),
            ),
          ).toEqual(expected);
        },
      ),
      {
        examples: [
          // The April Pro build listed beside the current one.
          [
            [
              {
                slug: 'n-0',
                name: 'DeepSeek V4 Pro (Reasoning, Max Effort)',
                date: '2026-04-24',
              },
              {
                slug: 'n-1',
                name: 'DeepSeek V4 Pro 0813 (Reasoning, Max Effort)',
                date: '2026-08-13',
              },
            ],
            [0, 1, 2, 3, 4, 5],
          ],
          // The April Flash build the slug list missed.
          [
            [
              {
                slug: 'n-0',
                name: 'DeepSeek V4 Flash (Non-reasoning)',
                date: '2026-04-24',
              },
              {
                slug: 'n-1',
                name: 'DeepSeek V4 Flash 0731 (Non-reasoning)',
                date: '2026-07-31',
              },
            ],
            [0, 1, 2, 3, 4, 5],
          ],
          // Same-release efforts with different dates both stay (a60f5a8).
          [
            [
              {
                slug: 'n-0',
                name: 'Claude Opus 5.5 (Reasoning, Max Effort)',
                date: '2026-09-22',
              },
              {
                slug: 'n-1',
                name: 'Claude Opus 5.5 (High)',
                date: '2026-09-17',
              },
            ],
            [0, 1, 2, 3, 4, 5],
          ],
        ],
      },
    );
  });
});

// ---------------------------------------------------------------------------
// API cross-validation, version labels and previously scored profiles
// ---------------------------------------------------------------------------

describe('Artificial Analysis API, version and profile-list properties', () => {
  it('counts the API three-decimal rounding as a precision difference and only a larger gap as a mismatch, in any row order (fix 5dede77-d)', () => {
    type Relation = 'exact' | 'round' | 'toFixed' | 'drift';
    const value = fc.oneof(
      fc.double({ min: 0, max: 1, noNaN: true }),
      // Exact half steps, where float noise meets the tolerance.
      fc.integer({ min: 0, max: 999 }).map((n) => (n + 0.5) / 1000),
    );
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slug: fc.constantFrom('t-a', 't-b', 't-c', 't-d'),
            value,
            relation: fc.constantFrom<Relation>(
              'exact',
              'round',
              'toFixed',
              'drift',
            ),
            drift: fc.double({ min: 1e-6, max: 0.5, noNaN: true }),
            down: fc.boolean(),
          }),
          { minLength: 1, maxLength: 4, selector: ({ slug }) => slug },
        ),
        (rows) => {
          const api = (row: (typeof rows)[number]) =>
            row.relation === 'exact'
              ? row.value
              : row.relation === 'round'
                ? Math.round(row.value * 1000) / 1000
                : row.relation === 'toFixed'
                  ? Number(row.value.toFixed(3))
                  : row.value + (row.down ? -1 : 1) * (5e-4 + row.drift);
          const compare = (list: typeof rows) =>
            compareArtificialAnalysisApi(
              list.map(({ slug, value: page }) => ({
                slug,
                name: slug,
                gpqa: page,
              })),
              {
                data: list.map((row) => ({
                  slug: row.slug,
                  evaluations: { gpqa: api(row) },
                })),
              },
            );
          const result = compare(rows);
          expect(result.comparedValues).toBe(rows.length);
          expect(result.mismatches.map(({ key }) => key).toSorted()).toEqual(
            rows
              .filter(({ relation }) => relation === 'drift')
              .map(({ slug }) => slug)
              .toSorted(),
          );
          expect(result.precisionDifferences).toBe(
            rows.filter(
              (row) =>
                row.relation !== 'drift' &&
                Math.abs(row.value - api(row)) > 1e-9,
            ).length,
          );
          const reversed = compare(rows.toReversed());
          expect({
            ...reversed,
            mismatches: reversed.mismatches.toSorted((l, r) =>
              l.key.localeCompare(r.key),
            ),
          }).toEqual({
            ...result,
            mismatches: result.mismatches.toSorted((l, r) =>
              l.key.localeCompare(r.key),
            ),
          });
        },
      ),
      {
        examples: [
          [
            [
              {
                slug: 't-a',
                value: 0.856565656565657,
                relation: 'round',
                drift: 0.01,
                down: false,
              },
            ],
          ],
          [
            [
              {
                slug: 't-a',
                value: 0.3125,
                relation: 'round',
                drift: 0.01,
                down: false,
              },
            ],
          ],
        ],
      },
    );
  });

  it('labels Index candidates, task costs and GDPval with the versions the page states, and invents none (fix 5261df4-d)', () => {
    const version = fc
      .array(fc.nat(12), { minLength: 1, maxLength: 3 })
      .map((parts) => `v${parts.join('.')}`);
    const filler = fc.stringMatching(/^[a-z ]{0,24}$/u);
    fc.assert(
      fc.property(
        fc.option(version, { nil: null }),
        fc.option(version, { nil: null }),
        filler,
        filler,
        fc.constantFrom('rows', 'flight'),
        (indexVersion, gdpvalVersion, before, after, form) => {
          const text = [
            before,
            indexVersion
              ? `Artificial Analysis Intelligence Index ${indexVersion}`
              : '',
            gdpvalVersion ? `includes GDPval-AA ${gdpvalVersion}` : '',
            after,
          ].join(' ');
          const row = {
            model_creator_id: 'creator',
            slug: 'version-model',
            name: 'Synthetic Model (Max)',
            release_date: DAY,
            intelligenceIndex: 50,
            gdpvalNormalized: 0.5,
            intelligenceIndexCostPerTask: { cost: { total: 2 } },
          };
          const result = materializeArtificialAnalysisRsc(
            toPages([
              form === 'rows'
                ? {
                    slot: { kind: 'models', slug: 'models' },
                    rows: [row],
                    html: text,
                  }
                : {
                    slot: { kind: 'models', slug: 'models' },
                    rows: extractArtificialAnalysisRscRows(
                      `${text}${flight([row])}`,
                    ),
                  },
            ]),
          );
          const index = result.candidates.filter(
            ({ metric }) => metric.id === 'index-score',
          );
          expect(index).toHaveLength(1);
          expect(index[0]!.benchmarkVersion).toBe(indexVersion);
          expect(
            index[0]!.id.endsWith(
              `:intelligence-index-${indexVersion ? slugify(indexVersion) : 'unversioned'}`,
            ),
          ).toBe(true);
          expect(
            result.costs
              .filter(({ costType }) => costType === 'MEASURED_TASK')
              .map(({ benchmarkVersion }) => benchmarkVersion),
          ).toEqual([indexVersion]);
          expect(
            result.candidates
              .filter(({ benchmarkId }) => benchmarkId === 'gdpval-aa')
              .map(({ benchmarkVersion }) => benchmarkVersion),
          ).toEqual([gdpvalVersion]);
        },
      ),
      {
        examples: [
          ['v4.2', 'v2', '', '', 'rows'],
          [null, null, '', '', 'rows'],
        ],
      },
    );
  });

  it('lists every profile slug a previous snapshot scored, from any provenance entry, and nothing that is a name, `unknown` or a UUID (fix b05b03c-a)', () => {
    const slug = fc
      .stringMatching(/^[a-z0-9][a-z0-9._-]{0,12}$/u)
      .filter((value) => value !== 'unknown');
    const uuid = fc.uuid();
    const locator = fc.oneof(
      slug.map((value) => ({
        slug: value,
        text: `model slug=${value}; field=gpqa`,
      })),
      slug.map((value) => ({
        slug: value,
        text: `leaderboard row id=1; name="Model" matched exactly to model slug=${value}; field=rubricPassRate`,
      })),
      fc
        .stringMatching(/^[A-Z][a-z]{0,6}( [A-Za-z0-9]{1,4})?$/u)
        .map((name) => ({
          slug: null,
          text: `model slug=${name}; field=gpqa`,
        })),
      uuid.map((id) => ({ slug: null, text: `model slug=${id}; field=gpqa` })),
      fc.constantFrom(
        { slug: null, text: 'model slug=unknown; field=gpqa' },
        { slug: null, text: 'intelligenceIndex' },
        { slug: null, text: 'page row 3' },
      ),
    );
    fc.assert(
      fc.property(
        fc.array(fc.array(locator, { maxLength: 3 }), { maxLength: 5 }),
        fc.array(fc.nat(1000), { minLength: 5, maxLength: 5 }),
        (candidates, order) => {
          const asCandidates = (list: typeof candidates) =>
            list.map(
              (locators) =>
                ({
                  provenance: Object.fromEntries(
                    locators.map(({ text }, index) => [
                      `field${index}`,
                      {
                        evidenceId: evidenceIdOf(1),
                        method: 'NEXT_RSC',
                        locator: text,
                      },
                    ]),
                  ),
                }) as unknown as CandidateResult,
            );
          const expected = [
            ...new Set(
              candidates
                .flat()
                .flatMap(({ slug: value }) => (value === null ? [] : [value])),
            ),
          ].toSorted();
          expect(
            previousArtificialAnalysisProfileSlugs(asCandidates(candidates)),
          ).toEqual(expected);
          expect(
            previousArtificialAnalysisProfileSlugs(
              asCandidates(
                candidates
                  .map((entry, index) => ({
                    entry,
                    rank: order[index % order.length]!,
                  }))
                  .toSorted((left, right) => left.rank - right.rank)
                  .map(({ entry }) => entry),
              ),
            ),
          ).toEqual(expected);
        },
      ),
      {
        examples: [
          [
            [
              [
                { slug: 'model-b', text: 'model slug=model-b; field=gpqa' },
                {
                  slug: 'model-a',
                  text: 'leaderboard row id=1; name="Model A" matched exactly to model slug=model-a; field=rubricPassRate',
                },
              ],
              [{ slug: null, text: 'model slug=Some Name; field=gpqa' }],
            ],
            [0, 1, 2, 3, 4],
          ],
        ],
      },
    );
  });

  it('lists the slug of every profile a materialized snapshot scored, so the next refresh re-reads its page (fix b05b03c-a)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(
          fc.record({
            slug: fc.stringMatching(/^[a-z0-9][a-z0-9-]{0,10}$/u),
            slot: fc.oneof(modelsSlot, sharedEvaluationSlot, ownFieldSlot),
          }),
          { minLength: 1, maxLength: 4, selector: ({ slug }) => slug },
        ),
        (rows) => {
          const result = materializeArtificialAnalysisRsc(
            toPages(
              groupBySlot(
                rows.map(({ slug, slot }) => ({
                  slot,
                  row: {
                    slug,
                    name: `Profile ${slug}`,
                    releaseDate: DAY,
                    [pageField(slot)]: 0.5,
                  },
                })),
              ),
            ),
          );
          expect(
            previousArtificialAnalysisProfileSlugs(result.candidates),
          ).toEqual(
            rows
              .filter(({ slug }) => slug !== 'unknown')
              .map(({ slug }) => slug)
              .toSorted(),
          );
        },
      ),
    );
  });
});

// ---------------------------------------------------------------------------
// Offline replay: current capture, recorded reading order, online parity
// ---------------------------------------------------------------------------

const API_URL = `${AA}/api/v2/data/llms/models`;

const evidenceRecord = (
  id: string,
  requestUrl: string,
  retrievedAt: string,
  metadata: Record<string, unknown> = {},
): EvidenceRecord => ({
  schemaVersion: 'evidence-record-v1',
  id,
  sourceId: 'artificial-analysis',
  requestUrl,
  finalUrl: requestUrl,
  retrievedAt,
  sha256: id,
  byteLength: 1,
  mediaType: requestUrl === API_URL ? 'application/json' : 'text/html',
  method: requestUrl === API_URL ? 'API_RESPONSE' : 'NEXT_RSC',
  artifactPath: `artifacts/sha256/${id}`,
  metadata,
});

/** The list in the order the ranks give. */
const permute = <T>(items: readonly T[], order: readonly number[]): T[] =>
  items
    .map((item, index) => ({
      item,
      rank: order[index % Math.max(order.length, 1)] ?? 0,
    }))
    .toSorted((left, right) => left.rank - right.rank)
    .map(({ item }) => item);

const CAPTURE_TIMES = ['2026-11-16T00:00:00.000Z', EARLIER, NOW] as const;
const [FIRST_EVALUATION, SECOND_EVALUATION, THIRD_EVALUATION] =
  ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS;
const CAPTURE_PATHS = [
  'models',
  `evaluations/${FIRST_EVALUATION}`,
  `evaluations/${SECOND_EVALUATION}`,
  `evaluations/${THIRD_EVALUATION}`,
  'models/d-a',
  'models/d-b',
  'models/d-c',
  'api/v2/data/llms/models',
] as const;

/** The fallback reading order: /models, evaluations as configured, details by slug. */
const fallbackRank = (url: string): [number, string] => {
  const path = url.slice(AA.length + 1);
  if (path === 'models') return [-1, 'models'];
  if (path.startsWith('evaluations/')) {
    const slug = path.slice('evaluations/'.length);
    return [
      (ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS as readonly string[]).indexOf(slug),
      slug,
    ];
  }
  return [
    ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS.length + 1,
    path.slice('models/'.length),
  ];
};

const PARITY_SLUGS = ['q-a', 'q-b', 'q-c'] as const;
const parityCase = fc.record({
  // Shared names give colliding Index IDs, where reading order decides.
  names: fc.tuple(
    fc.constantFrom('Twin Model', 'Quill Two'),
    fc.constantFrom('Twin Model', 'Quill Two'),
    fc.constantFrom('Twin Model', 'Quill Two'),
  ),
  models: fc.subarray([...PARITY_SLUGS]),
  evaluations: fc.uniqueArray(
    fc.record({
      slug: fc.constantFrom('gpqa-diamond', 'mka'),
      carries: fc.subarray([...PARITY_SLUGS]),
    }),
    { maxLength: 2, selector: ({ slug }) => slug },
  ),
  // Detail payloads; pages showing the same payload share one Evidence.
  bodies: fc.array(fc.subarray([...PARITY_SLUGS], { minLength: 1 }), {
    minLength: 1,
    maxLength: 3,
  }),
  details: fc.uniqueArray(
    fc.record({
      slug: fc.constantFrom(...PARITY_SLUGS, 'q-a-high'),
      body: fc.nat(2),
    }),
    { minLength: 1, maxLength: 4, selector: ({ slug }) => slug },
  ),
  previous: fc.subarray([...PARITY_SLUGS]),
  stale: fc.boolean(),
  order: fc.array(fc.nat(1000), { minLength: 1, maxLength: 16 }),
});
type ParityCase = typeof parityCase extends fc.Arbitrary<infer T> ? T : never;

/** The pages one refresh read, in its reading order, as stored HTML. */
const parityCapture = (input: ParityCase, offset: number) => {
  const row = (slug: string, page: number) => {
    const profile = (PARITY_SLUGS as readonly string[]).indexOf(slug);
    return {
      model_creator_id: 'creator',
      slug,
      name: input.names[Math.max(profile, 0)],
      release_date: DAY,
      gpqa: offset + 0.05 + page / 100 + profile / 1000,
      mkaClimbWsr: offset + 0.1 + page / 100,
      intelligenceIndex: 40 + page + profile,
      intelligenceIndexCostPerTask: { cost: { total: 1 + page + offset } },
    };
  };
  const marker = offset > 0 ? '<!-- earlier capture -->' : '';
  return [
    {
      slot: { kind: 'models', slug: 'models' } as Slot,
      html: `${marker}<!-- models -->${flight(input.models.map((slug) => row(slug, 10)))}`,
    },
    ...input.evaluations.map(({ slug, carries }, index) => ({
      slot: evaluationSlot(slug),
      html: `${marker}<!-- ${slug} -->${flight(carries.map((profile) => row(profile, 20 + index)))}`,
    })),
    ...input.details.map(({ slug, body }) => {
      const bodyIndex = body % input.bodies.length;
      return {
        slot: { kind: 'model-detail', slug } as Slot,
        html: `${marker}${flight(input.bodies[bodyIndex]!.map((profile) => row(profile, bodyIndex)))}`,
      };
    }),
  ];
};

/** Evidence as the refresh stores it: one record per distinct body. */
const storeCapture = (
  captured: ReturnType<typeof parityCapture>,
  retrievedAt: string,
  firstId: number,
  contents: Map<string, string>,
) => {
  const ids = new Map<string, string>();
  const urls = new Map<string, string>();
  for (const { slot, html } of captured) {
    if (!ids.has(html)) {
      ids.set(html, evidenceIdOf(firstId + ids.size));
      urls.set(html, pageUrl(slot));
    }
    contents.set(ids.get(html)!, html);
  }
  const pages: ArtificialAnalysisPage[] = captured.map(({ slot, html }) => ({
    ...slot,
    sourceUrl: pageUrl(slot),
    evidenceId: ids.get(html)!,
    retrievedAt,
    rows: extractArtificialAnalysisRscRows(html),
    ...(slot.kind === 'evaluation'
      ? { leaderboardRows: extractArtificialAnalysisLeaderboardRows(html) }
      : {}),
  }));
  const records = [...ids].map(([html, id]) =>
    evidenceRecord(
      id,
      urls.get(html)!,
      retrievedAt,
      urls.get(html) === `${AA}/models`
        ? { capturedPages: capturedPageReferences(pages) }
        : {},
    ),
  );
  return { pages, records };
};

describe('Artificial Analysis replay properties', () => {
  it('replays only the latest capture, in the fallback page order, with the API response of that capture, whatever the index order (fix 5bdcf76-a, 4db20b4)', () => {
    fc.assert(
      fc.property(
        fc
          .uniqueArray(
            fc.record({
              path: fc.constantFrom(...CAPTURE_PATHS),
              time: fc.constantFrom(...CAPTURE_TIMES),
            }),
            {
              minLength: 1,
              maxLength: 12,
              selector: ({ path, time }) => `${path}@${time}`,
            },
          )
          .filter((records) =>
            records.some(({ path }) => path !== 'api/v2/data/llms/models'),
          ),
        fc.array(fc.nat(1000), { minLength: 12, maxLength: 12 }),
        (records, order) => {
          const evidence = records.map(({ path, time }, index) =>
            evidenceRecord(evidenceIdOf(index + 1), `${AA}/${path}`, time),
          );
          const pageRecords = evidence.filter(
            ({ requestUrl }) => requestUrl !== API_URL,
          );
          const capturedAt = pageRecords
            .map(({ retrievedAt }) => retrievedAt)
            .toSorted()
            .at(-1);
          const expectedPages = pageRecords
            .filter(({ retrievedAt }) => retrievedAt === capturedAt)
            .toSorted((left, right) => {
              const [leftRank, leftSlug] = fallbackRank(left.requestUrl);
              const [rightRank, rightSlug] = fallbackRank(right.requestUrl);
              return leftRank - rightRank || leftSlug.localeCompare(rightSlug);
            })
            .map(({ id }) => id);
          const expectedApi =
            evidence.find(
              ({ requestUrl, retrievedAt }) =>
                requestUrl === API_URL && retrievedAt === capturedAt,
            )?.id ?? null;
          for (const list of [evidence, permute(evidence, order)]) {
            const { pages, apiRecord } = currentArtificialAnalysisCapture(
              list,
              () => '',
            );
            expect(pages.map(({ evidenceId }) => evidenceId)).toEqual(
              expectedPages,
            );
            expect(
              pages.every(({ retrievedAt }) => retrievedAt === capturedAt),
            ).toBe(true);
            expect(apiRecord?.id ?? null).toBe(expectedApi);
          }
        },
      ),
      {
        examples: [
          [
            [
              { path: 'models/d-c', time: CAPTURE_TIMES[0] },
              { path: 'models/d-b', time: NOW },
              { path: `evaluations/${SECOND_EVALUATION}`, time: NOW },
              { path: 'models/d-a', time: NOW },
              { path: `evaluations/${FIRST_EVALUATION}`, time: NOW },
              { path: 'models', time: NOW },
              { path: 'api/v2/data/llms/models', time: EARLIER },
            ],
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          ],
        ],
      },
    );
  });

  it('round-trips the recorded page list and rejects any malformed entry (fix 6109b6f, 5bdcf76-b)', () => {
    const page = fc.record({
      kind: fc.constantFrom('models', 'evaluation', 'model-detail', 'decision'),
      slug: fc.string(),
      sourceUrl: fc.webUrl(),
      evidenceId: fc.constantFrom(
        evidenceIdOf(1),
        evidenceIdOf(2),
        evidenceIdOf(3),
      ),
      retrievedAt: fc.constant(NOW),
      rows: fc.constant([]),
    }) as fc.Arbitrary<ArtificialAnalysisPage>;
    const corruption = fc.constantFrom<
      (entry: Record<string, unknown>) => unknown
    >(
      (entry) => ({ ...entry, kind: 'other' }),
      (entry) => ({ ...entry, slug: 3 }),
      ({ evidenceId: _dropped, ...entry }) => entry,
      () => null,
    );
    fc.assert(
      fc.property(
        fc.array(page, { maxLength: 6 }),
        fc.nat(),
        corruption,
        (pages, at, corrupt) => {
          const references = capturedPageReferences(pages);
          expect(references).toEqual(
            pages.map(({ kind, slug, sourceUrl, evidenceId }) => ({
              kind,
              slug,
              sourceUrl,
              evidenceId,
            })),
          );
          const stored = JSON.parse(
            JSON.stringify({ capturedPages: references, other: 1 }),
          ) as Record<string, unknown>;
          expect(readCapturedPageReferences(stored)).toEqual(references);
          expect(readCapturedPageReferences({ other: 1 })).toBeNull();
          if (references.length === 0) return;
          const index = at % references.length;
          const broken = references.map((entry, position) =>
            position === index ? corrupt({ ...entry }) : entry,
          );
          expect(() =>
            readCapturedPageReferences({ capturedPages: broken }),
          ).toThrow(`Invalid capturedPages entry ${index}`);
        },
      ),
    );
  });

  it('replays exactly the recorded pages in their order, pages sharing one Evidence included, and refuses Evidence outside the current capture (fix 6109b6f, 5bdcf76-b)', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 3 }),
        fc.array(
          fc.record({
            kind: fc.constantFrom(
              'models',
              'evaluation',
              'model-detail',
              'decision',
            ),
            slug: fc.constantFrom('a', 'b', 'z-high', 'z-low'),
            record: fc.nat(),
          }),
          { minLength: 1, maxLength: 6 },
        ),
        fc.boolean(),
        fc.array(fc.nat(1000), { minLength: 8, maxLength: 8 }),
        (extra, listed, stale, order) => {
          const current = [
            evidenceRecord(evidenceIdOf(1), `${AA}/models`, NOW),
            ...Array.from({ length: extra }, (_, index) =>
              evidenceRecord(
                evidenceIdOf(index + 2),
                `${AA}/models/r-${index}`,
                NOW,
              ),
            ),
          ];
          const earlier = [
            evidenceRecord(evidenceIdOf(50), `${AA}/models`, EARLIER),
            evidenceRecord(evidenceIdOf(51), `${AA}/models/old`, EARLIER),
          ];
          const references = [
            ...listed.map(({ kind, slug, record }) => ({
              kind,
              slug,
              sourceUrl: `${AA}/models/${slug}`,
              evidenceId: current[record % current.length]!.id,
            })),
            ...(stale
              ? [
                  {
                    kind: 'model-detail',
                    slug: 'old',
                    sourceUrl: `${AA}/models/old`,
                    evidenceId: earlier[1]!.id,
                  },
                ]
              : []),
          ];
          current[0]!.metadata = { capturedPages: references };
          const evidence = permute([...current, ...earlier], order);
          const replay = () =>
            currentArtificialAnalysisCapture(evidence, () => '').pages.map(
              ({ kind, slug, sourceUrl, evidenceId }) => ({
                kind,
                slug,
                sourceUrl,
                evidenceId,
              }),
            );
          if (stale) expect(replay).toThrow('outside the current capture');
          else expect(replay()).toEqual(references);
        },
      ),
      {
        examples: [
          [
            1,
            [
              { kind: 'models', slug: 'a', record: 0 },
              { kind: 'model-detail', slug: 'z-high', record: 1 },
              { kind: 'model-detail', slug: 'z-low', record: 1 },
            ],
            false,
            [0, 1, 2, 3, 4, 5, 6, 7],
          ],
        ],
      },
    );
  });

  it('rebuilds offline from the stored Evidence exactly the candidates, carried-forward rows and costs the online refresh produced (fix 5bdcf76-a, 5bdcf76-b, 5bdcf76-c, 6109b6f, 4db20b4)', () => {
    fc.assert(
      fc.property(parityCase, (input) => {
        const contents = new Map<string, string>();
        const online = storeCapture(parityCapture(input, 0), NOW, 1, contents);
        const earlier = input.stale
          ? storeCapture(parityCapture(input, 0.5), EARLIER, 100, contents)
              .records
          : [];
        const baseline = input.previous.map((slug, index) =>
          retainedRow({
            benchmark: index % 2 === 0 ? 'aa-briefcase' : 'critpt-v2',
            slug,
            rawName: 'Retained Model',
            canonical: null,
            profileId: null,
            effort: null,
            score: 0.3,
            observedAt: EARLIER,
            evidence: 900 + index,
          }),
        );
        const refreshed = materializeArtificialAnalysisSnapshot(
          online.pages,
          null,
          baseline,
        );
        const rebuilt = rebuildArtificialAnalysisSnapshot(
          permute([...online.records, ...earlier], input.order),
          (record) => contents.get(record.id)!,
          baseline,
        );
        expect(rebuilt.materialized.costs).toEqual(
          refreshed.materialized.costs,
        );
        expect(rebuilt.retention.candidates).toEqual(
          refreshed.retention.candidates,
        );
        // Parity must not hold by both sides dropping the baseline: every
        // stored row of a profile today's capture still shows is carried
        // forward, and no other.
        const shown = new Set<string>([
          ...input.models,
          ...input.evaluations.flatMap(({ carries }) => carries),
          ...input.details.flatMap(
            ({ body }) => input.bodies[body % input.bodies.length]!,
          ),
        ]);
        const baselineIds = new Set(baseline.map(({ id }) => id));
        expect(
          rebuilt.retention.candidates
            .filter(({ id }) => baselineIds.has(id))
            .map(({ id }) => id),
        ).toEqual(
          baseline
            .filter(({ id }) => shown.has(id.split(':').at(-1)!))
            .map(({ id }) => id)
            .toSorted((left, right) => left.localeCompare(right)),
        );
      }),
      {
        examples: [
          [
            {
              names: ['Twin Model', 'Twin Model', 'Quill Two'],
              models: [],
              evaluations: [],
              bodies: [['q-a'], ['q-b']],
              details: [
                { slug: 'q-b', body: 1 },
                { slug: 'q-a', body: 0 },
              ],
              previous: ['q-a'],
              stale: true,
              order: [1, 0],
            },
          ],
        ],
      },
    );
  });
});
