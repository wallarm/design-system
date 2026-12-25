import { type RefObject, useEffect } from 'react';

import { isWindowScrollRoot, type ScrollRoot } from '../lib';

/**
 * Marks `targetRef` with `data-header-stuck` while the sticky header of a window-scrolled
 * table is stuck: while `sentinelRef`, a line at the table's top, has left the scroll root
 * through its top edge. An observer, not a scroll listener, so scrolling costs nothing.
 */
export const useStickyHeaderStuck = (
  sentinelRef: RefObject<HTMLElement | null>,
  targetRef: RefObject<HTMLElement | null>,
  scrollRoot: ScrollRoot | null,
) => {
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const target = targetRef.current;
    if (!sentinel || !target || !scrollRoot || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const rootTop = entry.rootBounds?.top ?? 0;
        target.toggleAttribute(
          'data-header-stuck',
          !entry.isIntersecting && entry.boundingClientRect.bottom <= rootTop,
        );
      },
      { root: isWindowScrollRoot(scrollRoot) ? null : scrollRoot },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      target.removeAttribute('data-header-stuck');
    };
  }, [sentinelRef, targetRef, scrollRoot]);
};
