import { measureElement, type Virtualizer } from '@tanstack/react-virtual';

/**
 * Shared measurement function for TanStack Virtual. TanStack's default reads
 * `offsetHeight` when called without a ResizeObserver entry — i.e. on element
 * mount mid-commit, forcing a reflow per new element while scrolling. That read
 * is redundant: `observe()` delivers an initial `borderBoxSize` entry the same
 * frame, post-layout. So entry-less we return the assumed size (cache/estimate)
 * — a no-op — and let the observer entry supply the real one.
 *
 * Used by both Table row and CodeSnippet line virtualizers.
 */
export const measureVirtualElement = <TScrollElement extends Element | Window>(
  element: Element,
  entry: ResizeObserverEntry | undefined,
  instance: Virtualizer<TScrollElement, Element>,
): number => {
  if (entry) {
    return measureElement(element, entry, instance);
  }

  const index = instance.indexFromElement(element);
  return instance.measurementsCache[index]?.size ?? instance.options.estimateSize(index);
};
