import { createContext, useContext } from 'react';
import type { VirtualItem } from '@tanstack/react-virtual';

export type VirtualizedContextValue = {
  /** Virtual items in the current viewport + overscan window. */
  virtualItems: VirtualItem[];
  /** Total height of the virtualized list in pixels (excludes scrollMargin). */
  totalSize: number;
  /** Offset from the scroll container's top to the first item (the `py-8` padding). */
  scrollMargin: number;
  /** Ref callback for measuring elements (used when wrapLines is true). */
  measureElement: ((node: Element | null) => void) | undefined;
};

export const VirtualizedContext = createContext<VirtualizedContextValue | null>(null);

/** Returns the virtualization context, or null when virtualization is off. */
export const useVirtualized = (): VirtualizedContextValue | null => useContext(VirtualizedContext);
