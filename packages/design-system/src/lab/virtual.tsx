import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ListHighlightDetails, VirtualItem } from '@wallarm-org/behaviors';
import { useVirtualizer } from '@wallarm-org/behaviors/react';
import { cn } from '../utils/cn';

/** The turnkey window's options: a row's size before it is measured, and rows past each edge. */
export type VirtualOptions = { estimate?: number; overscan?: number };

/** `virtual` as the window's options (R91): `estimate` defaults to the list's row pitch, overscan to 4. */
export const resolveVirtual = (
  virtual: boolean | VirtualOptions | undefined,
  estimate: number,
): Required<VirtualOptions> | undefined =>
  virtual ? { estimate, overscan: 4, ...(virtual === true ? {} : virtual) } : undefined;

type Reveal = (value: string, index: number) => void;

/** @internal The windows under a list root, each scrolling to a row it holds. */
export const VirtualWindows = createContext<Set<Reveal> | null>(null);

/**
 * @internal The list root's windows, and its `onHighlight`: the window holding the row scrolls to
 * it, then the consumer's runs.
 */
export function useVirtualWindows<V extends string | null>(
  onHighlight: ((value: V, details: ListHighlightDetails) => void) | undefined,
) {
  const [windows] = useState(() => new Set<Reveal>());
  const handleHighlight = (value: V, details: ListHighlightDetails) => {
    if (value !== null) for (const reveal of windows) reveal(value, details.index);
    onHighlight?.(value, details);
  };
  return { windows, onHighlight: handleHighlight };
}

/** @internal A dev warning, once per mount while `on` holds. */
export function useDevWarning(on: boolean, message: string) {
  useEffect(() => {
    // biome-ignore lint/suspicious/noConsole: dev-only authoring guard
    if (process.env.NODE_ENV !== 'production' && on) console.warn(message);
  }, [on, message]);
}

interface VirtualRowsProps extends Required<VirtualOptions> {
  count: number;
  keyAt(index: number): string;
  /** Rows rendered wherever the scroller is: the highlight, the tab stop, an opener (R89). */
  keep(): number[];
  /** The element the virtualizer's `connect` binds to. */
  scroller: HTMLElement | null;
  /** Each row's box beyond its place; `pb-1` makes a list's `gap-1` part of the pitch (R93). */
  rowClassName?: string;
  children: (row: VirtualItem) => ReactNode;
}

/**
 * @internal The turnkey window: a sizer as tall as every row, the visible ones at their place in
 * it (R93), each measured. The only `useVirtualizer` caller.
 */
export function VirtualRows({
  count,
  keyAt,
  keep,
  scroller,
  estimate,
  overscan,
  rowClassName,
  children,
}: VirtualRowsProps) {
  // Where the sizer starts in the scroller (its padding, a header), read after layout.
  const [margin, setMargin] = useState(0);
  const sizerRef = useRef<HTMLDivElement>(null);
  const { items, size, virtualizer } = useVirtualizer({
    count: () => count,
    estimate: () => estimate,
    overscan,
    key: keyAt,
    keep,
    scrollMargin: margin,
  });
  const windows = useContext(VirtualWindows);

  useLayoutEffect(() => virtualizer.connect(scroller), [virtualizer, scroller]);
  // Once per scroller: what sits above the rows (padding, a header) keeps its height.
  useLayoutEffect(() => {
    const sizer = sizerRef.current;
    if (!scroller || !sizer) return;
    setMargin(
      sizer.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top -
        scroller.clientTop +
        scroller.scrollTop,
    );
  }, [scroller]);
  // R90: the rows changed without a scroll (a search, an open branch, a new highlight to keep).
  // biome-ignore lint/correctness/useExhaustiveDependencies: the inputs are what re-reads the list
  useLayoutEffect(() => virtualizer.refresh(), [virtualizer, count, keyAt, keep, margin]);
  useEffect(() => {
    if (!windows) return;
    const reveal: Reveal = (value, index) => {
      if (index >= 0 && index < count && keyAt(index) === value) virtualizer.scrollToIndex(index);
    };
    windows.add(reveal);
    return () => {
      windows.delete(reveal);
    };
  }, [windows, virtualizer, count, keyAt]);

  return (
    <div
      ref={sizerRef}
      data-slot='virtual-sizer'
      className='relative shrink-0'
      style={{ height: size }}
    >
      {items.map(row => (
        <div
          key={row.key}
          ref={el => virtualizer.measure(row.index, el)}
          className={cn('absolute inset-x-0', rowClassName)}
          style={{ top: row.start }}
        >
          {children(row)}
        </div>
      ))}
    </div>
  );
}
