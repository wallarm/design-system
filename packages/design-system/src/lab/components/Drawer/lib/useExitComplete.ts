import { useEffect, useRef, useState } from 'react';

import type { PanelParts } from './parts';

/**
 * DS `onExitComplete` for the lab Dialog and Drawer; returns the `overlay` to render. Call inside
 * the kernel Root.
 */
export const useExitComplete = (
  parts: PanelParts,
  overlay: boolean,
  onExitComplete: (() => void) | undefined,
) => {
  const open = parts.useRoot(state => state.open) ?? false;
  // DS DrawerProvider: unmounting the backdrop mid-fade would skip its exit, and onExitComplete
  // with it. While closed, keep the overlay value the panel was last open with.
  const [openOverlay, setOpenOverlay] = useState(overlay);
  if (open && overlay !== openOverlay) setOpenOverlay(overlay);
  const shownOverlay = open ? overlay : openOverlay;
  // The kernel ends the content's and the backdrop's exits apart (`mounted`, `backdropMounted`);
  // the exit is complete once the last of them is out. Without a backdrop, only the content counts.
  const present =
    parts.useRoot(state => state.mounted || (shownOverlay && state.backdropMounted)) ?? false;
  const wasPresent = useRef(present);
  useEffect(() => {
    if (wasPresent.current && !present) onExitComplete?.();
    wasPresent.current = present;
  }, [present, onExitComplete]);
  return shownOverlay;
};
