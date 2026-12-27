// Regression properties for the browser data loader. Each property names the
// fix commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { productFixture } from '../test/fixture';
import { toDashboardProduct } from './dashboard-data';
import { packDashboard } from './dashboard-transport';
import { isPayloadForPage } from './dashboard-source.browser';

const versionArb = fc.oneof(
  fc.stringMatching(/^sha256:[0-9a-f]{6}$/u),
  fc.string({ maxLength: 8 }),
);

const fixture = packDashboard(toDashboardProduct(productFixture));
const payloadFor = (
  versionId: string,
  extra: Record<string, unknown> = {},
) => ({
  ...fixture,
  product: { ...fixture.product, versionId, ...extra },
});

describe('dashboard payload acceptance properties', () => {
  it('accepts current-format data only for the release the page was built from (fix 97a9af2-b)', () => {
    fc.assert(
      fc.property(
        versionArb,
        fc.oneof(versionArb, fc.constant(null)),
        fc.dictionary(fc.string({ maxLength: 4 }), fc.jsonValue(), {
          maxKeys: 3,
        }),
        (pageVersion, otherVersion, extra) => {
          const own = otherVersion ?? pageVersion;
          const { versionId: _ignored, ...rest } = extra;
          expect(isPayloadForPage(payloadFor(own, rest), pageVersion)).toBe(
            own === pageVersion,
          );
        },
      ),
      {
        examples: [
          // A page cached from an older release fetched newer data.
          ['sha256:aaaaaa', 'sha256:bbbbbb', {}],
        ],
      },
    );
  });

  it("accepts, without throwing, only current-format data whose release is the page's (fix 97a9af2-b)", () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.jsonValue(),
          versionArb.chain((versionId) =>
            fc
              .oneof(
                fc.constant('dashboard-payload-v2'),
                fc.constant(undefined),
                fc.string({ maxLength: 24 }),
                fc.constant('dashboard-payload-v1'),
              )
              .map((schemaVersion) => ({
                ...payloadFor(versionId),
                schemaVersion,
              })),
          ),
        ),
        versionArb,
        (payload, pageVersion) => {
          const accepted = isPayloadForPage(payload, pageVersion);
          if (accepted) {
            expect(payload).toMatchObject({
              schemaVersion: 'dashboard-payload-v2',
              product: { versionId: pageVersion },
            });
          }
        },
      ),
    );
  });
});
