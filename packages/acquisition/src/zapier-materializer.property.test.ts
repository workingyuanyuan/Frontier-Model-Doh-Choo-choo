// Regression properties for Zapier route-module discovery. Each property
// names the fix commit it guards; docs/testing/regression-properties.md maps
// every fix. Module loading is injected; nothing is fetched.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  AcquisitionBudget,
  AcquisitionLimitError,
} from './acquisition-policy.js';
import { resolveCatalogModel } from './materializer-utils.js';
import {
  ZAPIER_ROUTE_FEATURE,
  findZapierRouteModule,
  materializeZapier,
  parseZapierCost,
  parseZapierRouteModule,
} from './zapier-materializer.js';

const PUBLIC_HOSTS = ['framerusercontent.com', 'cdn.example', '93.184.216.34'];
const PRIVATE_HOSTS = [
  '127.0.0.1',
  '10.0.0.1',
  '169.254.169.254',
  '192.168.1.1',
  '[::1]',
  '[::ffff:7f00:1]',
];

/** What loading a discovered module does. */
type Behaviour = 'route' | 'other' | 'error' | 'limit';

const moduleArbitrary = fc.record({
  host: fc.oneof(
    { arbitrary: fc.constantFrom(...PUBLIC_HOSTS), weight: 4 },
    { arbitrary: fc.constantFrom(...PRIVATE_HOSTS), weight: 1 },
  ),
  behaviour: fc.constantFrom<Behaviour>('route', 'other', 'error', 'limit'),
});

describe('findZapierRouteModule properties', () => {
  it('loads no module when any discovered URL is private or the count exceeds the budget, and never turns a budget error into a miss (fix 5261df4-c)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(moduleArbitrary, { minLength: 1, maxLength: 8 }),
        fc.integer({ min: 1, max: 10 }),
        async (modules, discoveredItems) => {
          const urls = modules.map(
            ({ host }, index) => `https://${host}/sites/m${index}.mjs`,
          );
          const html = urls
            .map((url) => `<link rel="modulepreload" href="${url}">`)
            .join('\n');
          const loaded: string[] = [];
          const load = async (url: string) => {
            loaded.push(url);
            const index = Number(/\/m(\d+)\.mjs$/u.exec(url)![1]);
            const behaviour = modules[index]!.behaviour;
            if (behaviour === 'error') throw new Error('network failure');
            if (behaviour === 'limit')
              throw new AcquisitionLimitError(
                'Acquisition total byte budget exceeded',
              );
            return behaviour === 'route'
              ? `export const r = "${ZAPIER_ROUTE_FEATURE}";`
              : 'export const shared = true;';
          };
          const run = findZapierRouteModule(
            html,
            load,
            undefined,
            new AcquisitionBudget({ discoveredItems }),
          );
          const routes = modules.filter(
            ({ behaviour }) => behaviour === 'route',
          );
          if (modules.some(({ host }) => PRIVATE_HOSTS.includes(host))) {
            await expect(run).rejects.toThrow('not public');
            expect(loaded).toEqual([]);
          } else if (modules.length > discoveredItems) {
            await expect(run).rejects.toThrow('discovered-item');
            expect(loaded).toEqual([]);
          } else if (modules.some(({ behaviour }) => behaviour === 'limit')) {
            await expect(run).rejects.toBeInstanceOf(AcquisitionLimitError);
          } else if (routes.length === 1) {
            const found = await run;
            expect(found.url).toBe(urls[modules.indexOf(routes[0]!)]);
            expect(found.discoveredModuleCount).toBe(modules.length);
          } else {
            await expect(run).rejects.toThrow(
              routes.length === 0 ? /No Zapier route module/u : /Multiple/u,
            );
          }
        },
      ),
      {
        examples: [
          // A private module host was loaded before the fix.
          [
            [
              { host: '127.0.0.1', behaviour: 'route' },
              { host: 'framerusercontent.com', behaviour: 'other' },
            ],
            10,
          ],
          // A budget breach in one loader was swallowed as "no match".
          [
            [
              { host: 'framerusercontent.com', behaviour: 'route' },
              { host: 'cdn.example', behaviour: 'limit' },
            ],
            10,
          ],
          // More modules than the discovery budget allows.
          [
            [
              { host: 'framerusercontent.com', behaviour: 'route' },
              { host: 'cdn.example', behaviour: 'other' },
            ],
            1,
          ],
        ],
      },
    );
  });
});

const context = {
  moduleEvidenceId: `sha256:${'a'.repeat(64)}`,
  pageEvidenceId: `sha256:${'b'.repeat(64)}`,
  moduleUrl: 'https://framerusercontent.com/sites/example/Route.mjs',
  observedAt: '2026-08-22T00:00:00.000Z',
  discoveredModuleCount: 1,
};

interface Row {
  name: string;
  cost: string;
}

/** A synthetic AutomationBench 1.0 route module; ranks follow row order. */
const routeModule = (rows: readonly Row[], strings: readonly string[] = []) =>
  [
    `const officialMetric = \`${ZAPIER_ROUTE_FEATURE}\`;`,
    'const version = `1.0.6`;',
    'const leaderboard = [',
    ...rows.map(
      ({ name, cost }, index) =>
        `  [${index + 1}, \`${name}\`, \`${(50 - index).toFixed(1)}%\`, \`${cost}\`],`,
    ),
    '];',
    ...strings.map((text, index) => `const note${index} = \`${text}\`;`),
  ].join('\n');

const MARKERS = ['', '*', '†', '§', '‡'] as const;
type Marker = (typeof MARKERS)[number];

/** What the page says each cost marker means. */
const MARKER_MEANING: Record<Marker, { kind: string; keepsValue: boolean }> = {
  '': { kind: 'STANDARD', keepsValue: true },
  '*': { kind: 'STARRED_STANDARD', keepsValue: true },
  '‡': { kind: 'FIREWORKS_STANDARD', keepsValue: true },
  '†': { kind: 'DEDICATED', keepsValue: false },
  '§': { kind: 'FALLBACK_EXCLUDED', keepsValue: false },
};

const decimal = fc
  .tuple(
    fc.integer({ min: 0, max: 999 }),
    fc.option(fc.stringMatching(/^[0-9]{1,4}$/u)),
  )
  .map(([whole, fraction]) =>
    fraction === null ? String(whole) : `${whole}.${fraction}`,
  );

describe('parseZapierCost properties', () => {
  it("reads a price with at most one known marker by that marker's meaning, and throws on any other suffix (fix 5261df4-e)", () => {
    fc.assert(
      fc.property(
        decimal,
        fc.oneof(
          fc.constantFrom(...MARKERS).map((marker) => ({ marker })),
          fc
            .array(fc.constantFrom('*', '†', '§', '‡', '#', '¶', 'x', ' '), {
              minLength: 1,
              maxLength: 3,
            })
            .map((chars) => chars.join(''))
            .filter((tail) => !(MARKERS as readonly string[]).includes(tail))
            .map((tail) => ({ tail })),
        ),
        (amount, suffix) => {
          if ('tail' in suffix) {
            expect(() => parseZapierCost(`$${amount}${suffix.tail}`)).toThrow(
              /Unsupported Zapier cost value/u,
            );
            return;
          }
          const { kind, keepsValue } = MARKER_MEANING[suffix.marker];
          expect(parseZapierCost(`$${amount}${suffix.marker}`)).toEqual({
            kind,
            value: keepsValue ? Number(amount) : null,
          });
        },
      ),
      {
        // § and ‡ were new upstream markers that threw as unsupported.
        examples: [
          ['2.45', { marker: '§' }],
          ['0.14', { marker: '‡' }],
        ],
      },
    );
  });
});

/** Filler words for footnotes: no marker, backtick or other note's keyword. */
const filler = fc
  .array(
    fc.constantFrom(
      'Ranking',
      'and',
      'Cost / task',
      'reflect',
      'for',
      'both',
      'models;',
      '$0.30 / task',
      'through Dec 31, 2026.',
      'shown',
      'is',
      '(Medium)',
    ),
    { maxLength: 5 },
  )
  .map((words) => words.join(' '));

/** A footnote in the page's current or any reworded form. */
const NOTE_KEYWORDS: Record<Exclude<Marker, ''>, string[]> = {
  '*': ['Promotional pricing is available', 'standard list pricing'],
  '§': ['Fable with an Opus fallback', 'excludes fallback tokens'],
  '‡': ['DeepSeek V4 Flash', 'priced at Fireworks rates'],
  '†': ['Dedicated-deployment pricing', 'not directly comparable'],
};
const footnote = (marker: Exclude<Marker, ''>) =>
  fc
    .tuple(filler, filler, fc.constantFrom('', ' '))
    .map(([before, between, space]) => {
      const [first, second] = NOTE_KEYWORDS[marker];
      return `${marker}${space}${[first, before, second, between]
        .filter((part) => part !== '')
        .join(' ')}.`;
    });

describe('Zapier footnote properties', () => {
  const markedModule = fc
    .tuple(
      fc.uniqueArray(fc.constantFrom<Exclude<Marker, ''>>('*', '§', '‡', '†'), {
        minLength: 1,
        maxLength: 4,
      }),
      fc.boolean(),
    )
    .chain(([markers, oneParagraph]) =>
      fc.tuple(
        fc.constant(markers),
        fc.constant(oneParagraph),
        fc.tuple(...markers.map(footnote)),
        fc.subarray(markers),
      ),
    );

  it('accepts any wording of a footnote that keeps its meaning, in one paragraph or several, and fails only when a used marker has no footnote (fix 5261df4-e)', () => {
    fc.assert(
      fc.property(markedModule, ([markers, oneParagraph, notes, dropped]) => {
        const kept = notes.filter(
          (_, index) => !dropped.includes(markers[index]!),
        );
        const rows = markers.map((marker, index) => ({
          name: `Model ${index} (High)`,
          cost: `$1.${index}${marker}`,
        }));
        const text = routeModule(rows, oneParagraph ? [kept.join(' ')] : kept);
        if (dropped.length > 0) {
          expect(() => parseZapierRouteModule(text)).toThrow(/missing/u);
          return;
        }
        const parsed = parseZapierRouteModule(text);
        const noteFor: Record<Exclude<Marker, ''>, string | null> = {
          '*': parsed.promoNote,
          '§': parsed.fallbackNote,
          '‡': parsed.deepseekPricingNote,
          '†': parsed.dedicatedDeploymentNote,
        };
        markers.forEach((marker, index) => {
          expect(noteFor[marker]).toBe(notes[index]);
        });
      }),
      {
        // The promo note was matched by exact text, so a reworded one read as
        // missing and failed the refresh.
        examples: [
          [
            [
              ['*'],
              false,
              [
                '*Promotional pricing is available for both Gemini models; Ranking and Cost / task reflect standard list pricing.',
              ],
              [],
            ],
          ],
        ],
      },
    );
  });
});

describe('Zapier effort properties', () => {
  const MODELS = [
    'GPT 6 Astra',
    'Gemini 3.5 Flash',
    'Claude Opus 5.5',
    'Zzq Model 9',
  ];

  it('files a declared reasoning-off (None) row as non-reasoning, in any case or spacing (fix 5261df4-f)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...MODELS),
        fc.mixedCase(fc.constant('none')),
        fc.constantFrom('', ' '),
        fc.boolean(),
        (model, none, pad, withFallbacks) => {
          const segment = withFallbacks
            ? `default fallbacks,${pad}${none}${pad}`
            : `${pad}${none}${pad}`;
          const name = `${model} (${segment})`;
          const [candidate] = materializeZapier(
            routeModule([{ name, cost: '$1.00' }]),
            context,
          ).candidates;
          const canonical = resolveCatalogModel(model).canonicalModelId;
          expect(candidate!.profile.effort).toBe('non-reasoning');
          expect(candidate!.model.profileId).toBe(
            canonical === null ? null : `${canonical}-non-reasoning`,
          );
          expect(candidate!.inclusion).toBe('INCLUDED');
        },
      ),
      // GPT 6 Astra (None) came out unrecognised: effort and profile null.
      { examples: [['GPT 6 Astra', 'None', '', false]] },
    );
  });

  it('excludes every Minimal row (and its cost) only when the same model also has a Low row, whatever the row order (fix 4e98032-b)', () => {
    fc.assert(
      fc.property(
        fc
          .uniqueArray(
            fc.tuple(
              fc.constantFrom(...MODELS.slice(0, 3)),
              fc.constantFrom('Minimal', 'Low', 'High', 'Max', 'None'),
            ),
            { minLength: 1, maxLength: 10, selector: ([m, l]) => `${m}|${l}` },
          )
          .chain((rows) =>
            fc.shuffledSubarray(rows, { minLength: rows.length }),
          ),
        (rows) => {
          const result = materializeZapier(
            routeModule(
              rows.map(([model, label]) => ({
                name: `${model} (${label})`,
                cost: '$1.00',
              })),
            ),
            context,
          );
          for (const [model, label] of rows) {
            const name = `${model} (${label})`;
            const candidate = result.candidates.find(
              (row) => row.model.rawName === name,
            )!;
            const cost = result.costs.find(
              (row) => row.model.rawName === name,
            )!;
            const hasLow = rows.some(([m, l]) => m === model && l === 'Low');
            const excluded = label === 'Minimal' && hasLow;
            expect(candidate.inclusion).toBe(
              excluded ? 'EXCLUDED' : 'INCLUDED',
            );
            expect(cost.inclusion).toBe(candidate.inclusion);
            if (excluded) {
              expect(candidate.exclusionReason).toContain(
                'both Minimal and Low',
              );
            }
            if (label === 'Minimal')
              expect(candidate.profile.effort).toBe('low');
          }
        },
      ),
      {
        // Minimal stood in for Low beside a published Low row.
        examples: [
          [
            [
              ['Gemini 3.5 Flash', 'Low'],
              ['Gemini 3.5 Flash', 'Minimal'],
            ],
          ],
        ],
      },
    );
  });
});
