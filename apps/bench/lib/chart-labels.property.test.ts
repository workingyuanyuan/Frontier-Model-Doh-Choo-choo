import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { placePointLabels } from './chart-labels';

const FONT_SIZE = 20;
const RADIUS = 9;
const bounds = { left: 60, right: 655, top: 46, bottom: 348 };

const pointArb = fc.record({
  x: fc.integer({ min: 58, max: 610 }),
  y: fc.integer({ min: 28, max: 350 }),
});

const boxOf = ({
  x,
  y,
  label,
  anchor,
}: {
  x: number;
  y: number;
  label: string;
  anchor: 'start' | 'end';
}) => {
  const width = label.length * FONT_SIZE * 0.6;
  return {
    left: anchor === 'end' ? x - width : x,
    right: anchor === 'end' ? x : x + width,
    top: y - FONT_SIZE * 0.8,
    bottom: y + FONT_SIZE * 0.25,
  };
};

describe('chart label placement properties', () => {
  it('keeps every name inside the plot and clear of points and other names', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            point: pointArb,
            label: fc.string({ minLength: 1, maxLength: 24 }),
          }),
          { maxLength: 8 },
        ),
        fc.array(pointArb, { maxLength: 12 }),
        (named, others) => {
          const labelled = named.map(({ point, label }, index) => ({
            id: String(index),
            label,
            ...point,
          }));
          const obstacles = [...named.map(({ point }) => point), ...others];
          const boxes = placePointLabels(
            labelled,
            obstacles,
            bounds,
            FONT_SIZE,
            RADIUS,
          ).map(boxOf);
          boxes.forEach((box, index) => {
            expect(box.left).toBeGreaterThanOrEqual(bounds.left);
            expect(box.right).toBeLessThanOrEqual(bounds.right);
            expect(box.top).toBeGreaterThanOrEqual(bounds.top);
            expect(box.bottom).toBeLessThanOrEqual(bounds.bottom);
            for (const { x, y } of obstacles) {
              const clear =
                x + RADIUS <= box.left ||
                x - RADIUS >= box.right ||
                y + RADIUS <= box.top ||
                y - RADIUS >= box.bottom;
              expect(clear).toBe(true);
            }
            for (const other of boxes.slice(index + 1)) {
              const clear =
                other.right <= box.left ||
                other.left >= box.right ||
                other.bottom <= box.top ||
                other.top >= box.bottom;
              expect(clear).toBe(true);
            }
          });
        },
      ),
    );
  });

  it('names a lone point that has room', () => {
    expect(
      placePointLabels(
        [{ id: 'a', label: 'Model A', x: 330, y: 200 }],
        [{ x: 330, y: 200 }],
        bounds,
        FONT_SIZE,
      ),
    ).toHaveLength(1);
  });
});
