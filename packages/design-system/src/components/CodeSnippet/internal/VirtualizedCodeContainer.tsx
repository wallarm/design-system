import type { ReactNode } from 'react';
import { type FC, useCallback, useEffect, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useCodeSnippet } from '../hooks';
import { measureCodeLineElement } from '../lib/measureCodeLineElement';
import { VirtualizedContext } from './VirtualizedContext';

const CODE_SNIPPET_VIRTUALIZATION_OVERSCAN = 10;

/** Estimated line height in px — matches `leading-sm min-h-lh` (20px) for all sizes. */
const ESTIMATED_LINE_HEIGHT = 20;

/**
 * Vertical padding on the `innerContent` div (`py-8` = 8px with 1px spacing base).
 * Used as `scrollMargin` so the virtualizer accounts for the padding offset.
 */
const CONTENT_VERTICAL_PADDING = 8;

/** The outer scroll container in virtualized mode (the div with overflow-auto). */
const SCROLL_CONTAINER_SELECTOR = '[data-slot=code-snippet-content]';

/** Defensive fallback: Ark UI's ScrollArea viewport, in case virtualization is ever
 *  combined with ScrollArea in the future. */
const VIEWPORT_SELECTOR = '[data-part=viewport]';

export interface VirtualizedCodeContainerProps {
  children: ReactNode;
}

/**
 * Virtualizer host for CodeSnippet. Creates a `useVirtualizer` instance and
 * provides virtual items via `VirtualizedContext`.
 *
 * Finds the scroll element via DOM traversal (like Table's
 * `TableBodyVirtualizedContainer`) rather than a passed ref, so it works
 * regardless of how Ark UI forwards refs.
 *
 * The virtualizer instance is mutable (`@tanstack/react-virtual` is React
 * Compiler-incompatible), so this component isolates the mutability. Children
 * receive only plain values through context and stay compiler-compatible.
 */
export const VirtualizedCodeContainer: FC<VirtualizedCodeContainerProps> = ({ children }) => {
  const { visibleDisplayItems, wrapLines, isFullscreen } = useCodeSnippet();
  const contentRef = useRef<HTMLDivElement>(null);

  const getScrollElement = useCallback(
    () =>
      contentRef.current?.closest<HTMLElement>(SCROLL_CONTAINER_SELECTOR) ??
      contentRef.current?.closest<HTMLElement>(VIEWPORT_SELECTOR) ??
      null,
    [],
  );

  const getItemKey = useCallback(
    (index: number) => {
      const item = visibleDisplayItems[index];
      if (!item) return index;
      return item.type === 'fold-summary' ? `fold-${item.fold.id}` : `line-${item.lineNumber}`;
    },
    [visibleDisplayItems],
  );

  const virtualizer = useVirtualizer({
    count: visibleDisplayItems.length,
    getScrollElement,
    estimateSize: () => ESTIMATED_LINE_HEIGHT,
    overscan: CODE_SNIPPET_VIRTUALIZATION_OVERSCAN,
    scrollMargin: CONTENT_VERTICAL_PADDING,
    getItemKey,
    measureElement: wrapLines ? measureCodeLineElement : undefined,
  });

  // Reset measurements when wrapLines toggles
  const prevWrapRef = useRef(wrapLines);
  useEffect(() => {
    if (prevWrapRef.current !== wrapLines) {
      prevWrapRef.current = wrapLines;
      virtualizer.measure();
    }
  }, [wrapLines, virtualizer]);

  // Reset virtualizer when fullscreen toggles — the host is reparented via
  // appendChild which resets scrollTop to 0 but may not fire a scroll event,
  // leaving the virtualizer with a stale offset and items positioned off-screen.
  // Dispatching a synthetic scroll event forces its offset observer to re-read
  // the actual scrollTop (now 0) and update internal state.
  const prevFullscreenRef = useRef(isFullscreen);
  useEffect(() => {
    if (prevFullscreenRef.current !== isFullscreen) {
      prevFullscreenRef.current = isFullscreen;
      const scrollEl = getScrollElement();
      if (scrollEl) {
        scrollEl.scrollTop = 0;
        scrollEl.dispatchEvent(new Event('scroll'));
      }
      virtualizer.measure();
    }
  }, [isFullscreen, virtualizer, getScrollElement]);

  const virtualItems = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const scrollMargin = virtualizer.options.scrollMargin;
  const measureElement = wrapLines ? virtualizer.measureElement : undefined;

  return (
    <div ref={contentRef} style={{ display: 'contents' }}>
      <VirtualizedContext.Provider
        value={{ virtualItems, totalSize, scrollMargin, measureElement }}
      >
        {children}
      </VirtualizedContext.Provider>
    </div>
  );
};

VirtualizedCodeContainer.displayName = 'VirtualizedCodeContainer';
