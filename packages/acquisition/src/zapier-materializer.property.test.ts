// Regression properties for Zapier route-module discovery. Each property
// names the fix commit it guards; docs/testing/regression-properties.md maps
// every fix. Module loading is injected; nothing is fetched.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  AcquisitionBudget,
  AcquisitionLimitError,
} from './acquisition-policy.js';
import {
  ZAPIER_ROUTE_FEATURE,
  findZapierRouteModule,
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
