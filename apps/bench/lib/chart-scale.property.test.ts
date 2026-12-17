// Regression properties for chart geometry helpers. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { hoverCardShift } from './chart-scale';

/** A chart, an inset and a card that fits in the room the inset leaves. */
const fittingCardArb = fc
  .record({
    left: fc.integer({ min: -500, max: 500 }),
    width: fc.integer({ min: 40, max: 1200 }),
    inset: fc.integer({ min: 0, max: 16 }),
  })
  .chain(({ left, width, inset }) =>
    fc.integer({ min: 0, max: width - 2 * inset }).chain((cardWidth) =>
      fc.record({
        bounds: fc.constant({ left, right: left + width }),
        inset: fc.constant(inset),
        // Anchored anywhere, including well past either edge.
        cardLeft: fc.integer({ min: left - 2 * width, max: left + 2 * width }),
        cardWidth: fc.constant(cardWidth),
      }),
    ),
  );

describe('hover card placement properties', () => {
  it('moves a card that fits back inside the chart, and leaves one already inside where it is (fix ec1ba59-b)', () => {
    fc.assert(
      fc.property(fittingCardArb, ({ bounds, inset, cardLeft, cardWidth }) => {
        const box = { left: cardLeft, right: cardLeft + cardWidth };
        const shift = hoverCardShift(bounds, box, inset);
        const inside = (left: number, right: number) =>
          left >= bounds.left + inset && right <= bounds.right - inset;
        expect(inside(box.left + shift, box.right + shift)).toBe(true);
        if (inside(box.left, box.right)) expect(shift).toBe(0);
        // Applying it again moves nothing more.
        expect(
          hoverCardShift(
            bounds,
            { left: box.left + shift, right: box.right + shift },
            inset,
          ),
        ).toBe(0);
      }),
      {
        examples: [
          // A 390px phone: the card beside a right-hand point spilled out.
          [
            {
              bounds: { left: 0, right: 358 },
              inset: 8,
              cardLeft: 250,
              cardWidth: 220,
            },
          ],
        ],
      },
    );
  });
});
