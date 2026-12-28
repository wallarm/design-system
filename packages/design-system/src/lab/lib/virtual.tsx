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

import { cn } from '../../utils/cn';

/**
 * The turnkey window's options: a row's size before it is measured, rows past each edge, and
 * whether find in page (Ctrl+F) reaches the rows out of view (Chromium; R111).
 */
export type VirtualOptions = { estimate?: number; overscan?: number; findable?: boolean };

/**
 * `virtual` as the window's options (R91): `estimate` defaults to the list's row pitch, overscan
 * to 4, `findable` to false.
 */
export const resolveVirtual = (
  virtual: boolean | VirtualOptions | undefined,
  estimate: number,
): Required<VirtualOptions> | undefined =>
  virtual
    ? { estimate, overscan: 4, findable: false, ...(virtual === true ? {} : virtual) }
    : undefined;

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
    if (process.env.NODE_ENV !== 'production' && on) console.warn(message);
  }, [on, message]);
}

interface VirtualRowsProps extends Required<VirtualOptions> {
  count: number;
  keyAt: (index: number) => string;
  /** Rows rendered wherever the scroller is: the highlight, the tab stop, an opener (R89). */
  keep: () => number[];
  /** The element the virtualizer's `connect` binds to. */
  scroller: HTMLElement | null;
  /** Each row's box beyond its place; `pb-1` makes a list's `gap-1` part of the pitch (R93). */
  rowClassName?: string;
  /** With `findable`, row `index`'s label: what find in page matches while the row is out of view. */
  findableAt?: (index: number) => string;
  /**
   * A row. With `findable` (and `findableAt`), `text` is the ref of the row's label element, which
   * renders empty: the virtualizer fills it, so a match highlights the row's own text (R111).
   */
  children: (row: VirtualItem, text?: (el: HTMLElement | null) => () => void) => ReactNode;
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
  findable,
  findableAt,
  rowClassName,
  children,
}: VirtualRowsProps) {
  const find = findable ? findableAt : undefined;
  // Where the sizer starts in the scroller (its padding, a header), read after layout.
  const [margin, setMargin] = useState(0);
  const sizerRef = useRef<HTMLDivElement>(null);
  // R109: the find layers' parent holds the sizer alone, so a status row after it never lands
  // between the sizer and the last layer.
  const [layers, setLayers] = useState<HTMLDivElement | null>(null);
  const { items, size, virtualizer } = useVirtualizer({
    count: () => count,
    estimate: () => estimate,
    overscan,
    key: keyAt,
    keep,
    scrollMargin: margin,
    findable: find,
  });
  const windows = useContext(VirtualWindows);

  // On the flag, not `find`: the virtualizer reads the latest getter, and a reconnect rebuilds
  // every stand-in.
  const findOn = Boolean(find);
  useLayoutEffect(
    () =>
      findOn
        ? layers
          ? virtualizer.connect(scroller, { findable: true, layers })
          : undefined
        : virtualizer.connect(scroller),
    [virtualizer, scroller, findOn, layers],
  );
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
  // The count `size` holds: the virtualizer reads a new `count` only in the refresh below.
  const [sized, setSized] = useState(count);
  // R90: the rows changed without a scroll (a search, an open branch, a new highlight to keep).
  // The inputs are what re-reads the list.
  useLayoutEffect(() => {
    virtualizer.refresh();
    // oxlint-disable-next-line react/set-state-in-effect -- the count follows the external virtualizer's refresh, so the next render reads the size it measured
    setSized(count);
  }, [virtualizer, count, keyAt, keep, margin]);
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

  // Until the refresh, the new rows count at their estimate: a page that lands as the status rows
  // unmount would otherwise leave the sizer short for a commit, and the scroller clamps (step 8, J).
  const height = size + Math.max(0, count - sized) * estimate;
  const sizer = (
    <div ref={sizerRef} data-slot='virtual-sizer' className='relative shrink-0' style={{ height }}>
      {items.map(row => (
        <div
          key={row.key}
          ref={el => virtualizer.measure(row.index, el)}
          data-found={row.found ? '' : undefined}
          className={cn('absolute inset-x-0', rowClassName)}
          style={{ top: row.start }}
        >
          {children(row, find ? el => virtualizer.findableText(row.index, el) : undefined)}
        </div>
      ))}
    </div>
  );
  return find ? (
    <div ref={setLayers} data-slot='virtual-find' className='relative shrink-0'>
      {sizer}
    </div>
  ) : (
    sizer
  );
}
