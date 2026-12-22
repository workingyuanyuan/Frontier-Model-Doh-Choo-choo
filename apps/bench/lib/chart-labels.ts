export interface LabelPoint {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface PlacedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  anchor: 'start' | 'end';
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Places a name beside each labelled point, inside `bounds` and clear of every
 * plotted point and of the names already placed. A name with no free spot is
 * left out: the point's hover card and the source table still name it.
 *
 * `fontSize` is the largest size the text is drawn at, so a layout that fits
 * it also fits any smaller one. `reserved` areas hold other chart text.
 */
export function placePointLabels(
  labelled: readonly LabelPoint[],
  obstacles: readonly { x: number; y: number }[],
  bounds: Box,
  fontSize: number,
  pointRadius = 9,
  reserved: readonly Box[] = [],
): PlacedLabel[] {
  const taken: Box[] = [
    ...reserved,
    ...obstacles.map(({ x, y }) => ({
      left: x - pointRadius,
      right: x + pointRadius,
      top: y - pointRadius,
      bottom: y + pointRadius,
    })),
  ];
  const gap = pointRadius + 3;
  const placed: PlacedLabel[] = [];
  for (const { id, label, x, y } of labelled) {
    const width = label.length * fontSize * 0.6;
    // Up and to the left first: nothing beats a frontier point there, so that
    // side is empty. Then below right, away from the line to the next point.
    const spots = [
      { anchor: 'end', dx: -gap, dy: 0 },
      { anchor: 'end', dx: -gap, dy: -fontSize * 0.6 },
      { anchor: 'start', dx: gap, dy: fontSize * 0.8 },
      { anchor: 'start', dx: gap, dy: fontSize * 1.4 },
      { anchor: 'end', dx: -gap, dy: fontSize },
      { anchor: 'start', dx: gap, dy: fontSize * 0.35 },
      { anchor: 'start', dx: gap, dy: -fontSize * 0.6 },
    ] as const;
    for (const { anchor, dx, dy } of spots) {
      const textX = x + dx;
      const baseline = y + dy;
      const box: Box = {
        left: anchor === 'end' ? textX - width : textX,
        right: anchor === 'end' ? textX : textX + width,
        top: baseline - fontSize * 0.8,
        bottom: baseline + fontSize * 0.25,
      };
      const inside =
        box.left >= bounds.left &&
        box.right <= bounds.right &&
        box.top >= bounds.top &&
        box.bottom <= bounds.bottom;
      if (!inside || taken.some((other) => overlaps(box, other))) continue;
      taken.push(box);
      placed.push({ id, label, x: textX, y: baseline, anchor });
      break;
    }
  }
  return placed;
}
