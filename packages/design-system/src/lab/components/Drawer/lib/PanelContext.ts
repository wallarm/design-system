import { createContext, useContext } from 'react';

import type { PanelParts } from './parts';

export type PanelKind = 'dialog' | 'drawer';

/** What the panel parts read from the lab Dialog or Drawer root. */
export interface PanelContextValue {
  kind: PanelKind;
  /** The root's parts set: a part renders from the same set as its root. */
  parts: PanelParts;
  closeOnEscape: boolean;
  overlay: boolean;
  modal: boolean;
  width: number | string;
}

export const PanelContext = createContext<PanelContextValue | null>(null);

export function usePanel(): PanelContextValue {
  const panel = useContext(PanelContext);
  if (!panel) throw new Error('A Dialog or Drawer part must be inside <Dialog> or <Drawer>.');
  return panel;
}
