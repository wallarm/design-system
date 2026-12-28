import { useEffect, useRef, useState } from 'react';

/** The kernel panel state `useExitComplete` reads, from the caller's own parts (`useRoot`). */
interface PanelPresence {
  open: boolean;
  mounted: boolean;
  backdropMounted: boolean;
}

/**
 * DS `onExitComplete` for the lab Dialog and Drawer; returns the `overlay` to render. The state
 * comes in as values, not as the parts: a hook read off a parameter is a React Compiler bailout.
 */
export const useExitComplete = (
  { open, mounted, backdropMounted }: PanelPresence,
  overlay: boolean,
  onExitComplete: (() => void) | undefined,
) => {
  // DS DrawerProvider: unmounting the backdrop mid-fade would skip its exit, and onExitComplete
  // with it. While closed, keep the overlay value the panel was last open with.
  const [openOverlay, setOpenOverlay] = useState(overlay);
  if (open && overlay !== openOverlay) setOpenOverlay(overlay);
  const shownOverlay = open ? overlay : openOverlay;
  // The kernel ends the content's and the backdrop's exits apart (`mounted`, `backdropMounted`);
  // the exit is complete once the last of them is out. Without a backdrop, only the content counts.
  const present = mounted || (shownOverlay && backdropMounted);
  const wasPresent = useRef(present);
  useEffect(() => {
    if (wasPresent.current && !present) onExitComplete?.();
    wasPresent.current = present;
  }, [present, onExitComplete]);
  return shownOverlay;
};
