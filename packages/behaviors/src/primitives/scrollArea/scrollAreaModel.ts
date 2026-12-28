// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The decisions a scroll area makes, as pure functions of plain numbers, so they're unit tested
// without a DOM. `scrollAreaPrimitive.ts` measures the page and calls these. The constants and
// rules are Zag's (the DS oracle): a 20 px minimum thumb, strict overflow, the 1 px at-sides rule,
// and no clamping of scroll positions (the browser clamps).

/** One axis of the viewport: where it is and how far it can go. */
export type AxisMetrics = {
  /** Distance scrolled from the start edge; right to left it's already positive. */
  position: number;
  /** The visible length. */
  client: number;
  /** The whole scrollable length. */
  scroll: number;
};

/** Thumbs never shrink below this, so they stay easy to grab on long content (Zag). */
export const MIN_THUMB_SIZE = 20;

/** Whether content of length `scroll` overflows a viewport `client` long: strictly longer (Zag). */
export function overflows(client: number, scroll: number) {
  return scroll > client;
}

/**
 * The thumb's length and its offset from the start of the track, in pixels (Zag `setThumbSize`):
 * the shorter of the track and the viewport, scaled by the visible share, at least `min`; content
 * that fits keeps the minimum thumb.
 */
export function thumbGeometry(metrics: AxisMetrics, track: number, min = MIN_THUMB_SIZE) {
  if (track <= 0 || metrics.scroll <= 0) return { size: 0, offset: 0 };
  const visible = overflows(metrics.client, metrics.scroll) ? Math.min(track, metrics.client) : 0;
  const size = Math.max(min, (visible * metrics.client) / metrics.scroll);
  const room = track - size;
  const max = metrics.scroll - metrics.client;
  const offset = max <= 0 ? 0 : Math.min(room, Math.max(0, (metrics.position / max) * room));
  return { size, offset };
}

/** The scroll position for a thumb `thumb` long dragged `delta` pixels along a track from `start`. */
export function draggedPosition(
  start: number,
  delta: number,
  metrics: AxisMetrics,
  track: number,
  thumb: number,
) {
  const travel = track - thumb;
  // A thumb as long as its track can't move, and dividing by zero would jump.
  if (travel <= 0) return start;
  return start + (delta / travel) * (metrics.scroll - metrics.client);
}

/**
 * The scroll position that centres the thumb on `point`, a distance from the track's start: a
 * track press jumps there (Zag `scrollToPointer`, no paging).
 */
export function jumpPosition(point: number, metrics: AxisMetrics, track: number, thumb: number) {
  const travel = track - thumb;
  if (travel <= 0) return 0;
  return ((point - thumb / 2) / travel) * (metrics.scroll - metrics.client);
}

type Scroller = {
  scrollTop: number;
  scrollLeft: number;
  scrollHeight: number;
  scrollWidth: number;
  clientHeight: number;
  clientWidth: number;
};

/**
 * Which edges the view is at (Zag `getScrollSides`): within 1 px of an edge counts, and an axis
 * that overflows by 1 px or less is at neither of its sides. Right to left, `scrollLeft` runs from
 * 0 (the right edge) down to minus the maximum.
 */
export function scrollSides(el: Scroller, rtl: boolean) {
  const threshold = 1;
  const maxLeft = el.scrollWidth - el.clientWidth;
  const maxTop = el.scrollHeight - el.clientHeight;
  const sides = { top: false, bottom: false, left: false, right: false };
  if (maxLeft > threshold) {
    const left = el.scrollLeft;
    if (rtl && left <= 0) {
      sides.left = Math.abs(left) >= maxLeft - threshold;
      sides.right = Math.abs(left) <= threshold;
    } else {
      sides.left = left <= threshold;
      sides.right = left >= maxLeft - threshold;
    }
  }
  if (maxTop > threshold) {
    sides.top = el.scrollTop <= threshold;
    sides.bottom = el.scrollTop >= maxTop - threshold;
  }
  return sides;
}

/**
 * A wheel delta in pixels. Firefox reports mouse wheels in lines, and some devices in pages, so a
 * wheel forwarded from a scrollbar scrolls as far as it would over the content.
 */
export function wheelPixels(delta: number, mode: number, lineHeight: number, page: number) {
  if (mode === 1) return delta * lineHeight;
  if (mode === 2) return delta * page;
  return delta;
}
