// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Where a sheet can rest, and where a released one goes. Snap points are written as the app thinks
// of them (a fraction of the screen, pixels, rem, a percentage, or the content's own size) and
// resolve to extents in px. Ours: one file for `motion/snap-points.ts`, the release choice of
// `motion/projection.ts` and `motion/rubber-band.ts`.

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
  point: SnapPoint | string | null | undefined,
): number {
  if (point === null || point === undefined) return -1;
  const id = String(point);
  return resolved.findIndex(entry => entry.ids.includes(id));
}

// projection.ts: UIScrollView decelerates by a fixed rate per millisecond, so a release at v px/ms
// travels v·r/(1 − r) before it stops (WWDC18 803).
const projectDistance = (velocity: number, rate: number) => (velocity * rate) / (1 - rate);

function nearestIndex(candidates: readonly number[], value: number) {
  let best = 0;
  for (let index = 1; index < candidates.length; index++) {
    if (Math.abs((candidates[index] ?? 0) - value) < Math.abs((candidates[best] ?? 0) - value)) {
      best = index;
    }
  }
  return best;
}

// The first candidate strictly past `extent` in `direction`, or -1.
function firstBeyond(candidates: readonly number[], extent: number, direction: number) {
  if (direction > 0) return candidates.findIndex(candidate => candidate > extent + 0.5);
  for (let index = candidates.length - 1; index >= 0; index--) {
    if ((candidates[index] ?? 0) < extent - 0.5) return index;
  }
  return -1;
}

/**
 * The index of the candidate extent a release settles on. `candidates` are ascending extents,
 * 0 among them when the sheet can be dismissed; `velocity` is px/ms, positive when growing. Below
 * `minFlingVelocity` the nearest wins; a faster fling goes where it would coast to, at least one
 * candidate on.
 * @experimental
 */
export function chooseSnapTarget(input: {
  extent: number;
  velocity: number;
  candidates: readonly number[];
  /** Per-millisecond deceleration for the projection. @defaultValue 0.99 */
  rate?: number;
  /** @defaultValue 0.5 */
  minFlingVelocity?: number;
}): number {
  const { extent, velocity, candidates, rate = 0.99, minFlingVelocity = 0.5 } = input;
  if (Math.abs(velocity) < minFlingVelocity) return nearestIndex(candidates, extent);
  const projected = extent + projectDistance(velocity, rate);
  const nextInDirection = firstBeyond(candidates, extent, Math.sign(velocity));
  let target = nearestIndex(candidates, projected);
  const value = candidates[target] ?? 0;
  const isBehind = velocity > 0 ? value <= extent + 0.5 : value >= extent - 0.5;
  if (isBehind && nextInDirection !== -1) target = nextInDirection;
  return target;
}

/**
 * How far something dragged `overshoot` px past an edge shows, resisting more the further it goes,
 * like iOS: (1 − 1 / (x·c / d + 1))·d, which approaches but never reaches `dimension`. The
 * defaults are UI SDK's sheet band, which stops near 24px.
 * @experimental
 */
export function rubberBand(overshoot: number, dimension = 24, coefficient = 1.9): number {
  if (overshoot <= 0) return 0;
  return (1 - 1 / ((overshoot * coefficient) / dimension + 1)) * dimension;
}
