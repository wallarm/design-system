export interface WidgetBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Each widget's box by its id, in grid cells: `x` from 0 to `columns - w`, `y` from 0 down. */
export type DashboardLayout = Record<string, WidgetBox>;

const overlaps = (a: WidgetBox, b: WidgetBox) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Fits a box into the columns: at least one cell, never past either edge. */
export const clampBox = (box: WidgetBox, columns: number): WidgetBox => {
  const w = Math.min(Math.max(1, Math.round(box.w)), columns);
  return {
    w,
    h: Math.max(1, Math.round(box.h)),
    x: Math.min(Math.max(0, Math.round(box.x)), columns - w),
    y: Math.max(0, Math.round(box.y)),
  };
};

/**
 * The layout with `id` at `box`: every widget it would overlap moves down, top to bottom, until it
 * overlaps nothing placed before it. Then every other widget rises as far as it fits, so a widget
 * that moves away leaves no hole behind.
 */
export const placeWidget = (
  layout: DashboardLayout,
  id: string,
  box: WidgetBox,
): DashboardLayout => {
  const placed: DashboardLayout = { [id]: box };
  const others = Object.entries(layout)
    .filter(([key]) => key !== id)
    .sort(([, a], [, b]) => a.y - b.y || a.x - b.x);
  for (const [key, from] of others) {
    const next = { ...from };
    for (;;) {
      const hits = Object.values(placed).filter(other => overlaps(next, other));
      if (hits.length === 0) break;
      next.y = Math.max(...hits.map(hit => hit.y + hit.h));
    }
    placed[key] = next;
  }
  // The widget placed stays where it was put; the others close the holes above them.
  const risen: DashboardLayout = { [id]: box };
  const byRow = Object.entries(placed)
    .filter(([key]) => key !== id)
    .sort(([, a], [, b]) => a.y - b.y || a.x - b.x);
  for (const [key, from] of byRow) {
    const next = { ...from };
    while (
      next.y > 0 &&
      !Object.values(risen).some(other => overlaps({ ...next, y: next.y - 1 }, other))
    ) {
      next.y -= 1;
    }
    risen[key] = next;
  }
  const result: DashboardLayout = {};
  for (const key of Object.keys(layout).concat(layout[id] ? [] : [id])) {
    const placedBox = risen[key];
    if (placedBox) result[key] = placedBox;
  }
  return result;
};

export const sameLayout = (a: DashboardLayout, b: DashboardLayout) =>
  Object.keys(a).length === Object.keys(b).length &&
  Object.entries(a).every(([key, box]) => {
    const other = b[key];
    return (
      !!other && other.x === box.x && other.y === box.y && other.w === box.w && other.h === box.h
    );
  });
