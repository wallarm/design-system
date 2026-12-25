import { type RefObject, useEffect, useState } from 'react';

export interface UseScrollEdgesOptions {
  axis?: 'x' | 'y';
  enabled?: boolean;
}

export interface ScrollEdges {
  hasOverflow: boolean;
  atStart: boolean;
  atEnd: boolean;
}

const EMPTY_EDGES: ScrollEdges = { hasOverflow: false, atStart: true, atEnd: true };
const EDGE_TOLERANCE = 1;

/** Internal native-scroll measurement shared by fade fallbacks and scroll controls. */
export const useScrollEdges = (
  ref: RefObject<HTMLElement | null>,
  { axis = 'x', enabled = true }: UseScrollEdgesOptions = {},
): ScrollEdges => {
  const [edges, setEdges] = useState(EMPTY_EDGES);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const maximum = Math.max(
        0,
        axis === 'x'
          ? element.scrollWidth - element.clientWidth
          : element.scrollHeight - element.clientHeight,
      );
      // Modern browsers use negative scrollLeft in RTL. Clamp elastic overscroll.
      const raw = axis === 'x' ? element.scrollLeft : element.scrollTop;
      const logical = axis === 'x' && getComputedStyle(element).direction === 'rtl' ? -raw : raw;
      const position = Math.min(maximum, Math.max(0, logical));
      const hasOverflow = maximum > EDGE_TOLERANCE;
      const next = {
        hasOverflow,
        atStart: !hasOverflow || position <= EDGE_TOLERANCE,
        atEnd: !hasOverflow || maximum - position <= EDGE_TOLERANCE,
      };
      setEdges(previous =>
        previous.hasOverflow === next.hasOverflow &&
        previous.atStart === next.atStart &&
        previous.atEnd === next.atEnd
          ? previous
          : next,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(schedule);
    const observeContent = () => {
      resize.disconnect();
      resize.observe(element);
      for (const child of element.children) resize.observe(child);
      schedule();
    };
    const mutation = new MutationObserver(observeContent);
    mutation.observe(element, { childList: true, subtree: true, characterData: true });
    observeContent();
    element.addEventListener('scroll', schedule, { passive: true });

    return () => {
      element.removeEventListener('scroll', schedule);
      resize.disconnect();
      mutation.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, axis, enabled]);

  return enabled ? edges : EMPTY_EDGES;
};
