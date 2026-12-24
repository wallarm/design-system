import { createContext, useContext } from 'react';

import type { ChangeSource } from '@wallarm-org/behaviors';

export type DrawerWidthCommitReason = 'drag';
/** A notification: no `cancel()` (API conventions §2). */
export type DrawerWidthCommitDetails = {
  reason: DrawerWidthCommitReason;
  event?: Event;
  source: ChangeSource;
};

/** What the lab Drawer's content and resize handle read from its root. */
export interface ResizeContextValue {
  resizing: boolean;
  setResizing: (resizing: boolean) => void;
  minWidth: number;
  maxWidth: number;
  /** The drawer api's `setSize` (the kernel `size` triad); false when the owner canceled it. */
  setWidth: ((width: number, reason: 'drag', event?: Event) => boolean) | undefined;
  onWidthCommit: ((width: number, details: DrawerWidthCommitDetails) => void) | undefined;
}

export const ResizeContext = createContext<ResizeContextValue | null>(null);

export function useDrawerResize(): ResizeContextValue {
  const resize = useContext(ResizeContext);
  if (!resize) throw new Error('A Drawer part must be inside <Drawer>.');
  return resize;
}
