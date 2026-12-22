import { type FC, type ReactNode, useId, useState } from 'react';

import { useControlled } from '../../../hooks';
import { DRAWER_SIZES, DRAWER_WIDTH_CONSTRAINTS } from '../constants';
import { type DrawerKind, DrawerNestingProvider } from '../DrawerNestingContext';
import { DrawerContext } from './DrawerContext';
import type { DrawerContextValue } from './types';

interface DrawerContextProviderProps {
  children: ReactNode;
  /** Which overlay family this root belongs to — drives same-kind nesting */
  kind: DrawerKind;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Whether ESC key closes the drawer (default: true) */
  closeOnEscape: boolean;
  /** Overlay visibility (default: true) */
  overlay: boolean;
  /** Whether the drawer is modal (default: true) */
  modal: boolean;
  /** Width - number for pixels, string for percentage (e.g., "50%") */
  width?: number | string;
  /** Minimum width in pixels */
  minWidth?: number;
  /** Maximum width in pixels */
  maxWidth?: number;
}

export const DrawerProvider: FC<DrawerContextProviderProps> = ({
  children,
  kind,
  open,
  onOpenChange,
  closeOnEscape,
  overlay,
  modal,
  width: initialWidth = DRAWER_SIZES.small,
  minWidth = DRAWER_WIDTH_CONSTRAINTS.min,
  maxWidth = DRAWER_WIDTH_CONSTRAINTS.max,
}) => {
  const [isOpen = false, setIsOpenUncontrolled] = useControlled({
    controlled: open,
    default: false,
  });

  const contentId = useId();

  // Unmounting the backdrop mid-fade skips its exit, and onExitComplete with it. While closed, keep
  // the overlay value the drawer was last open with; a change applies on the next open.
  const [openOverlay, setOpenOverlay] = useState(overlay);
  if (isOpen && overlay !== openOverlay) setOpenOverlay(overlay);

  // Content state
  const [width, setWidth] = useState(initialWidth);
  const [isResizing, setIsResizing] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpenUncontrolled(open);
    onOpenChange?.(open);
  };

  const contextValue: DrawerContextValue = {
    // Behavior management
    isOpen,
    onOpenChange: handleOpenChange,
    closeOnEscape,
    overlay: isOpen ? overlay : openOverlay,
    modal,
    contentId,

    // Size management
    width,
    setWidth,
    isResizing,
    setIsResizing,
    minWidth,
    maxWidth,
  };

  return (
    <DrawerContext.Provider value={contextValue}>
      <DrawerNestingProvider kind={kind} open={isOpen}>
        {children}
      </DrawerNestingProvider>
    </DrawerContext.Provider>
  );
};
