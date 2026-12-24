// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Where a sheet can rest, and where a released one goes. Snap points are written as the app thinks
// of them (a fraction of the screen, pixels, rem, a percentage, or the content's own size) and
// resolve to extents in px. From `motion/snap-points.ts`; the release choice and the rubber band
// are public in `behaviors/gesture.ts`.

/**
 * A place the sheet can rest, measured from the edge it comes from. A number up to 1 is a fraction
 * of the screen along the sheet's axis, and a larger one is pixels. `"…px"`, `"…rem"` and `"…%"`
 * (of the screen) work too. `"content"` is the sheet's own size. None can be larger than the sheet.
 * @experimental
 */
export type SnapPoint = number | `${number}px` | `${number}rem` | `${number}%` | 'content';

/**
 * A snap point resolved to an extent. Points within 1px of each other share one entry.
 * @experimental
 */
export type ResolvedSnapPoint = {
  /** The snap point as a string. */
  id: string;
  /** The snap point as written, which callbacks report. */
  value: SnapPoint;
  /** px from the attached edge. */
  extent: number;
  /** Every snap point merged into this one, as ids. */
  ids: string[];
};

type Room = { container: number; content: number; rootFontSize: number };

// The extent of one snap point, or NaN when it can't be read.
function snapPointExtent(point: SnapPoint, room: Room) {
  if (typeof point === 'number') return point <= 1 ? point * room.container : point;
  if (point === 'content') return room.content;
  const amount = parseFloat(point);
  if (point.endsWith('rem')) return amount * room.rootFontSize;
  if (point.endsWith('%')) return (amount / 100) * room.container;
  if (point.endsWith('px')) return amount;
  return NaN;
}

/**
 * Resolves snap points to ascending extents. `container` is the space along the axis and `content`
 * the sheet's own size, which caps every point. Points within 1px of each other merge, and the one
 * written later names the entry, so `"content"` equal to `1` doesn't leave a dead snap point.
 * @experimental
 */
export function resolveSnapPoints(points: readonly SnapPoint[], room: Room): ResolvedSnapPoint[] {
  const measured = points
    .map((value, index) => ({
      value,
      index,
      extent: Math.min(snapPointExtent(value, room), room.content),
    }))
    .filter(point => point.extent > 0)
    .sort((a, b) => a.extent - b.extent || a.index - b.index);
  const resolved: (ResolvedSnapPoint & { index: number })[] = [];
  for (const point of measured) {
    const id = String(point.value);
    const previous = resolved[resolved.length - 1];
    if (previous && point.extent - previous.extent < 1) {
      previous.ids.push(id);
      if (point.index > previous.index) {
        Object.assign(previous, { id, value: point.value, index: point.index });
      }
      previous.extent = Math.max(previous.extent, point.extent);
      continue;
    }
    resolved.push({
      id,
      value: point.value,
      extent: Math.round(point.extent * 100) / 100,
      ids: [id],
      index: point.index,
    });
  }
  return resolved.map(({ index: _index, ...point }) => point);
}

/**
 * The index of the resolved entry a snap point merged into, or -1.
 * @experimental
 */
export function findSnapIndex(
  resolved: readonly ResolvedSnapPoint[],
  point: SnapPoint | (string & {}) | null | undefined,
): number {
  if (point === null || point === undefined) return -1;
  const id = String(point);
  return resolved.findIndex(entry => entry.ids.includes(id));
}
