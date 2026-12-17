// Regression properties for the dashboard selection reducer. Each property
// names the fix commit it guards; docs/REGRESSION_PROPERTIES.md maps
// every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  initialSelection,
  selectionReducer,
  type SelectionAction,
  type SelectionContext,
  type SelectionState,
} from './dashboard-selection';

const MODELS = ['a', 'b', 'c', 'd'] as const;
const PRESETS = ['default', 'opened', 'other'] as const;
/** Ids a URL or a stale list can carry that name no profile or model. */
const STRANGERS = ['zzz', 'x-1'] as const;

type Model = (typeof MODELS)[number];

interface Universe {
  /** Profiles of each model, in product order. */
  profiles: Record<Model, string[]>;
  context: SelectionContext;
  optionIds: ReadonlySet<string>;
}

const profileIdsOf = (universe: Universe): string[] => [
  ...universe.context.profileModelIds.keys(),
];

/** Models with one to three profiles, a default set and representatives. */
const universeArb: fc.Arbitrary<Universe> = fc
  .record({
    counts: fc.tuple(
      ...MODELS.map(() => fc.integer({ min: 1, max: 3 })),
    ) as fc.Arbitrary<number[]>,
    defaults: fc.subarray([...MODELS]),
    extraRepresented: fc.subarray([...MODELS]),
    representativeIndex: fc.array(fc.nat(2), {
      minLength: MODELS.length,
      maxLength: MODELS.length,
    }),
    options: fc.subarray([...MODELS]),
    order: fc.nat(),
  })
  .map(
    ({
      counts,
      defaults,
      extraRepresented,
      representativeIndex,
      options,
      order,
    }) => {
      const profiles = Object.fromEntries(
        MODELS.map((model, index) => [
          model,
          Array.from({ length: counts[index]! }, (_, n) => `${model}-${n + 1}`),
        ]),
      ) as Record<Model, string[]>;
      const entries = MODELS.flatMap((model) =>
        profiles[model].map((id) => [id, model] as const),
      );
      // Product order interleaves models; rotate so it is not always sorted.
      const rotated = [
        ...entries.slice(order % entries.length),
        ...entries.slice(0, order % entries.length),
      ];
      const represented = new Set([...defaults, ...extraRepresented]);
      return {
        profiles,
        context: {
          defaultModelIds: defaults,
          representativeProfiles: Object.fromEntries(
            MODELS.filter((model) => represented.has(model)).map(
              (model, index) => [
                model,
                profiles[model][
                  representativeIndex[index]! % profiles[model].length
                ]!,
              ],
            ),
          ),
          profileModelIds: new Map(rotated),
        },
        optionIds: new Set(options),
      };
    },
  );

/** A shared link's lists: duplicates, foreign efforts and unknown ids. */
const urlListArb = (universe: Universe, pool: 'models' | 'profiles') =>
  fc.array(
    fc.constantFrom(
      ...(pool === 'models' ? MODELS : profileIdsOf(universe)),
      ...STRANGERS,
    ),
    { maxLength: 6 },
  );

const comparisonArb = (universe: Universe) =>
  fc.option(
    fc.record({
      models: urlListArb(universe, 'models'),
      efforts: urlListArb(universe, 'profiles'),
      pins: urlListArb(universe, 'profiles'),
    }),
    { nil: null },
  );

/**
 * One user or effect event. Pin and effort events name a row by position and
 * are resolved against the rows on screen when they run, as the UI only
 * offers those buttons on displayed rows.
 */
type Step =
  | {
      kind: 'hydrate';
      presetId: string | null;
      comparison: {
        models: string[];
        efforts: string[];
        pins: string[];
      } | null;
    }
  | { kind: 'restore' }
  | { kind: 'selectPreset'; presetId: string }
  | { kind: 'setModels'; models: string[]; viaUpdater: boolean }
  | { kind: 'setEffort'; row: number; effort: number }
  | { kind: 'pin'; row: number; effort: number }
  | { kind: 'unpin'; pin: number }
  | {
      kind: 'shortlist';
      models: { modelId: string; keep: boolean[] }[];
      coverage: number[];
    };

/** The chart hands over each model once, with the efforts it shows. */
const shortlistArb = fc.uniqueArray(
  fc.record({
    modelId: fc.constantFrom<string>(...MODELS, ...STRANGERS),
    keep: fc.array(fc.boolean(), { minLength: 3, maxLength: 3 }),
  }),
  { maxLength: 4, selector: ({ modelId }) => modelId },
);

const stepArb = (universe: Universe): fc.Arbitrary<Step> =>
  fc.oneof(
    fc.record({
      kind: fc.constant('hydrate' as const),
      presetId: fc.option(fc.constantFrom(...PRESETS), { nil: null }),
      comparison: comparisonArb(universe),
    }),
    fc.constant({ kind: 'restore' as const }),
    fc.record({
      kind: fc.constant('selectPreset' as const),
      presetId: fc.constantFrom(...PRESETS),
    }),
    fc.record({
      kind: fc.constant('setModels' as const),
      models: fc.subarray([...MODELS]),
      viaUpdater: fc.boolean(),
    }),
    fc.record({
      kind: fc.constantFrom('setEffort' as const, 'pin' as const),
      row: fc.nat(5),
      effort: fc.nat(2),
    }),
    fc.record({ kind: fc.constant('unpin' as const), pin: fc.nat(5) }),
    fc.record({
      kind: fc.constant('shortlist' as const),
      models: shortlistArb,
      coverage: fc.array(fc.nat(4), { minLength: 12, maxLength: 12 }),
    }),
  );

const modelOf = (universe: Universe, profileId: string) =>
  universe.context.profileModelIds.get(profileId);

const shownModels = (universe: Universe, state: SelectionState) =>
  state.comparison.mode === 'custom'
    ? state.comparison.modelIds
    : universe.context.defaultModelIds;

/** The visible profiles a chart shortlist hands over for a model. */
const shortlistEntry = (
  universe: Universe,
  modelId: string,
  keep: boolean[],
) => ({
  modelId,
  profileIds: (universe.profiles[modelId as Model] ?? ['ghost-1']).filter(
    (_, index) => keep[index],
  ),
});

const coverageMap = (universe: Universe, counts: number[]) =>
  new Map(profileIdsOf(universe).map((id, index) => [id, counts[index] ?? 0]));

/** Resolve a step against the current state into the reducer's action. */
const toAction = (
  universe: Universe,
  state: SelectionState,
  step: Step,
): SelectionAction | null => {
  const { context, optionIds } = universe;
  switch (step.kind) {
    case 'hydrate':
      return {
        type: 'hydrate',
        presetId: step.presetId,
        comparison: step.comparison,
      };
    case 'restore':
      return { type: 'restoreComparison', optionIds, context };
    case 'selectPreset':
      return { type: 'selectPreset', presetId: step.presetId };
    case 'setModels':
      return {
        type: 'setModels',
        update: step.viaUpdater
          ? (current) => [
              ...current.filter((id) => step.models.includes(id)),
              ...step.models.filter((id) => !current.includes(id)),
            ]
          : step.models,
        context,
      };
    case 'setEffort':
    case 'pin': {
      const rows = shownModels(universe, state);
      if (rows.length === 0) return null;
      const modelId = rows[step.row % rows.length]!;
      const profiles = universe.profiles[modelId as Model];
      const profileId = profiles[step.effort % profiles.length]!;
      return {
        type: step.kind === 'pin' ? 'pinProfile' : 'setEffort',
        modelId,
        profileId,
        context,
      };
    }
    case 'unpin': {
      const pins =
        state.comparison.mode === 'custom' ? state.comparison.pins : [];
      return {
        type: 'unpinProfile',
        profileId: pins[step.pin % Math.max(pins.length, 1)] ?? 'zzz',
      };
    }
    case 'shortlist':
      return {
        type: 'applyShortlist',
        models: step.models.map(({ modelId, keep }) =>
          shortlistEntry(universe, modelId, keep),
        ),
        optionIds,
        coverage: coverageMap(universe, step.coverage),
        context,
      };
  }
};

const PHASE_ORDER = { unread: 0, restoring: 1, ready: 2 } as const;

/** Rules every reachable state keeps, whatever happened before. */
const expectWellFormed = (universe: Universe, state: SelectionState) => {
  if (state.comparison.mode !== 'custom') return;
  const { modelIds, pins } = state.comparison;
  expect(new Set(pins).size).toBe(pins.length);
  pins.forEach((id) => expect(modelIds).toContain(modelOf(universe, id)));
};

const expectRestored = (
  universe: Universe,
  before: Extract<SelectionState['hydration'], { phase: 'restoring' }>,
  after: SelectionState,
) => {
  expect(after.comparison.mode).toBe('custom');
  if (after.comparison.mode !== 'custom') return;
  const { modelIds, efforts, pins } = after.comparison;
  // The shared models that the dashboard offers, once each, in link order.
  expect(modelIds).toEqual(
    [...new Set(before.models)].filter((id) => universe.optionIds.has(id)),
  );
  modelIds.forEach((modelId) => {
    const shared = before.efforts.filter(
      (id) => modelOf(universe, id) === modelId,
    );
    if (shared.length > 0) expect(shared).toContain(efforts[modelId]);
    else
      expect(efforts[modelId]).toBe(
        universe.context.representativeProfiles[modelId],
      );
  });
  // Models the link does not show keep their representative effort.
  Object.entries(efforts)
    .filter(([modelId]) => !modelIds.includes(modelId))
    .forEach(([modelId, id]) =>
      expect(id).toBe(universe.context.representativeProfiles[modelId]),
    );
  Object.keys(universe.context.representativeProfiles).forEach((modelId) =>
    expect(efforts).toHaveProperty(modelId),
  );
  // Every shared pin that belongs to a shown model and is not the effort its
  // row shows (named by the link, or the representative it falls back to)
  // survives, and nothing else does.
  const expected = [...new Set(before.pins)].filter((id) => {
    const modelId = modelOf(universe, id);
    return (
      modelId !== undefined &&
      modelIds.includes(modelId) &&
      efforts[modelId] !== id
    );
  });
  expect(pins).toEqual(expected);
};

const runSteps = (universe: Universe, initialPreset: string, steps: Step[]) => {
  let state = initialSelection(initialPreset);
  for (const step of steps) {
    const action = toAction(universe, state, step);
    if (action === null) continue;
    const next = selectionReducer(state, action);
    const phase = state.hydration.phase;

    if (action.type === 'hydrate') {
      if (phase === 'unread') {
        expect(next.presetId).toBe(action.presetId ?? state.presetId);
        expect(next.hydration.phase).toBe(
          action.comparison ? 'restoring' : 'ready',
        );
      } else {
        // A replayed effect must not read the URL a second time.
        expect(next).toBe(state);
      }
    }
    if (
      action.type === 'restoreComparison' &&
      state.hydration.phase === 'restoring'
    ) {
      // A shared comparison lands on whatever preset is in effect, at once.
      expect(next.hydration.phase).toBe('ready');
      expect(next.presetId).toBe(state.presetId);
      expectRestored(universe, state.hydration, next);
    }
    // The URL is read once: the phase only moves forward.
    expect(PHASE_ORDER[next.hydration.phase]).toBeGreaterThanOrEqual(
      PHASE_ORDER[phase],
    );
    expectWellFormed(universe, next);
    state = next;
  }
  return state;
};

const fixedUniverse: Universe = {
  profiles: { a: ['a-1', 'a-2'], b: ['b-1'], c: ['c-1'], d: ['d-1'] },
  context: {
    defaultModelIds: ['a', 'b'],
    representativeProfiles: { a: 'a-1', b: 'b-1' },
    profileModelIds: new Map([
      ['a-1', 'a'],
      ['a-2', 'a'],
      ['b-1', 'b'],
      ['c-1', 'c'],
      ['d-1', 'd'],
    ]),
  },
  optionIds: new Set(['a', 'b', 'c']),
};

describe('dashboard selection properties', () => {
  it('reads the URL once, restores a shared comparison on the preset in effect in one step, and keeps every pin on a shown model (fix 923f378-b, 7ee4c14)', () => {
    fc.assert(
      fc.property(
        universeArb.chain((universe) =>
          fc.tuple(
            fc.constant(universe),
            fc.constantFrom(...PRESETS),
            // Hydrate events recur at random points, as replayed effects do.
            fc.array(stepArb(universe), { maxLength: 14 }),
          ),
        ),
        ([universe, initialPreset, steps]) => {
          runSteps(universe, initialPreset, steps);
        },
      ),
      {
        examples: [
          // 923f378: StrictMode replayed the URL read after the writers had
          // rewritten it, rebinding a shared comparison to the default.
          [
            [
              fixedUniverse,
              'default',
              [
                {
                  kind: 'hydrate',
                  presetId: 'other',
                  comparison: { models: ['a', 'c'], efforts: [], pins: [] },
                },
                { kind: 'hydrate', presetId: null, comparison: null },
                { kind: 'restore' },
              ],
            ],
          ],
          // 7ee4c14: a link with models but no preset, on a page opened on a
          // non-default preset, never restored and blocked URL writes.
          [
            [
              fixedUniverse,
              'opened',
              [
                {
                  kind: 'hydrate',
                  presetId: null,
                  comparison: {
                    models: ['a', 'a', 'zzz', 'c'],
                    efforts: ['a-2', 'b-1'],
                    pins: ['a-1', 'a-2', 'b-1'],
                  },
                },
                { kind: 'restore' },
              ],
            ],
          ],
        ],
      },
    );
  });

  it('a restored shared link never pins the effort a row already shows, named or fallen back to (fix b91d9d8)', () => {
    fc.assert(
      fc.property(
        universeArb.chain((universe) =>
          fc.tuple(
            fc.constant(universe),
            fc.record({
              models: urlListArb(universe, 'models'),
              efforts: urlListArb(universe, 'profiles'),
              pins: urlListArb(universe, 'profiles'),
            }),
          ),
        ),
        ([universe, comparison]) => {
          let state = initialSelection('default');
          state = selectionReducer(state, {
            type: 'hydrate',
            presetId: null,
            comparison,
          });
          state = selectionReducer(state, {
            type: 'restoreComparison',
            optionIds: universe.optionIds,
            context: universe.context,
          });
          if (state.comparison.mode !== 'custom') return;
          const { efforts, pins } = state.comparison;
          pins.forEach((id) => {
            const modelId = modelOf(universe, id);
            expect(modelId).toBeDefined();
            expect(efforts[modelId!]).not.toBe(id);
          });
        },
      ),
    );
  });

  it('a chart shortlist keeps only pins the chart shows that differ from every handed-over effort, and gives each model a visible effort (fix 923f378-a)', () => {
    const priorArb = (universe: Universe) =>
      fc.oneof(
        fc.constant({ mode: 'preset' as const }),
        fc.record({
          mode: fc.constant('custom' as const),
          modelIds: fc.subarray([...MODELS] as string[]),
          efforts: fc.dictionary(
            fc.constantFrom(...MODELS),
            fc.constantFrom(...profileIdsOf(universe)),
          ),
          pins: fc.uniqueArray(fc.constantFrom(...profileIdsOf(universe))),
        }),
      );
    fc.assert(
      fc.property(
        universeArb.chain((universe) =>
          fc.record({
            universe: fc.constant(universe),
            prior: priorArb(universe),
            models: shortlistArb,
            coverage: fc.array(fc.nat(4), { minLength: 12, maxLength: 12 }),
          }),
        ),
        ({ universe, prior, models, coverage: counts }) => {
          const state: SelectionState = {
            presetId: 'default',
            comparison: prior,
            hydration: { phase: 'ready' },
          };
          const shortlist = models.map(({ modelId, keep }) =>
            shortlistEntry(universe, modelId, keep),
          );
          const coverage = coverageMap(universe, counts);
          const next = selectionReducer(state, {
            type: 'applyShortlist',
            models: shortlist,
            optionIds: universe.optionIds,
            coverage,
            context: universe.context,
          });
          expect(next.comparison.mode).toBe('custom');
          if (next.comparison.mode !== 'custom') return;
          const picked = shortlist.filter(({ modelId }) =>
            universe.optionIds.has(modelId),
          );
          expect(next.comparison.modelIds).toEqual(
            picked.map(({ modelId }) => modelId),
          );
          const before =
            prior.mode === 'custom'
              ? { ...universe.context.representativeProfiles, ...prior.efforts }
              : universe.context.representativeProfiles;
          const { efforts, pins } = next.comparison;
          const visible = new Set(
            picked.flatMap(({ profileIds }) => profileIds),
          );
          const chosen = new Set(Object.values(efforts));
          // Exactly the prior pins the chart still shows and no row displays
          // survive, in their order: a pin is never dropped for nothing.
          expect(pins).toEqual(
            (prior.mode === 'custom' ? prior.pins : []).filter(
              (id) => visible.has(id) && !chosen.has(id),
            ),
          );
          // Models the chart did not hand over keep their effort.
          Object.entries(before)
            .filter(([modelId]) => !picked.some((p) => p.modelId === modelId))
            .forEach(([modelId, id]) => expect(efforts[modelId]).toBe(id));
          picked.forEach(({ modelId, profileIds }) => {
            const kept = before[modelId];
            if (kept !== undefined && profileIds.includes(kept)) {
              expect(efforts[modelId]).toBe(kept);
              return;
            }
            const best = Math.max(
              0,
              ...profileIds.map((id) => coverage.get(id) ?? 0),
            );
            if (best > 0) {
              expect(profileIds).toContain(efforts[modelId]);
              expect(coverage.get(efforts[modelId]!)).toBe(best);
            } else {
              expect(efforts[modelId]).toBe(kept);
            }
          });
        },
      ),
      {
        examples: [
          // The handed-over effort b-1 was also pinned, and a-1 was pinned
          // while the chart hid it: both pins used to survive.
          [
            {
              universe: fixedUniverse,
              prior: {
                mode: 'custom',
                modelIds: ['a', 'b'],
                efforts: { a: 'a-2', b: 'b-1' },
                pins: ['a-1', 'b-1'],
              },
              models: [
                { modelId: 'a', keep: [false, true, false] },
                { modelId: 'b', keep: [true, false, false] },
              ],
              coverage: Array.from({ length: 12 }, () => 0),
            },
          ],
          // The chart shows both of a's efforts and keeps a-1 on screen:
          // the existing a-2 pin must survive beside it.
          [
            {
              universe: fixedUniverse,
              prior: {
                mode: 'custom',
                modelIds: ['a', 'b'],
                efforts: { a: 'a-1', b: 'b-1' },
                pins: ['a-2', 'b-1'],
              },
              models: [
                { modelId: 'a', keep: [true, true, false] },
                { modelId: 'c', keep: [true, false, false] },
                { modelId: 'zzz', keep: [true, false, false] },
              ],
              coverage: [0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0],
            },
          ],
        ],
      },
    );
  });
});
