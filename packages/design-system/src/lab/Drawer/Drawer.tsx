import { type FC, type ReactNode, useEffect, useRef, useState } from 'react';
import type { ChangeDetails, DrawerOptions } from '@wallarm-org/behaviors';
import { DRAWER_SIZES, DRAWER_WIDTH_CONSTRAINTS } from '../../components/Drawer/constants';
import { TestIdProvider } from '../../utils/testId';
import type { DialogOpenChangeReason, DialogProps } from '../Dialog/Dialog';
import { NestingProvider } from './internal/NestingContext';
import { PanelContext } from './internal/PanelContext';
import { drawerParts, labDrawerParts, seedIds } from './internal/parts';
import {
  type DrawerWidthCommitDetails,
  ResizeContext,
  type ResizeContextValue,
} from './internal/ResizeContext';

export type {
  DrawerWidthCommitDetails,
  DrawerWidthCommitReason,
} from './internal/ResizeContext';

export type DrawerOpenChangeReason = DialogOpenChangeReason;
export type DrawerOpenChangeDetails = ChangeDetails<DrawerOpenChangeReason>;
export type DrawerWidthChangeReason = 'drag';
export type DrawerWidthChangeDetails = ChangeDetails<DrawerWidthChangeReason>;

export interface DrawerProps extends Omit<DialogProps, 'width' | 'onOpenChange'> {
  /**
   * Called before the change; `details.cancel()` keeps it open (or closed). `focus-out` comes
   * only when `modal={false}`; `parent-close` when the panel it is rendered in closes.
   */
  onOpenChange?: (open: boolean, details: DrawerOpenChangeDetails) => void;
  /** Controlled width: number (px) or a CSS length. A drag asks through `onWidthChange`. */
  width?: number | string;
  /** The starting width, read once (DS `width`). Default 640. */
  defaultWidth?: number | string;
  /** Each drag move, before it lands; `details.cancel()` keeps the width. */
  onWidthChange?: (width: number, details: DrawerWidthChangeDetails) => void;
  /** The drag ended: the last width that was not canceled (DS `DrawerResizeHandle onResizeEnd`). */
  onWidthCommit?: (width: number, details: DrawerWidthCommitDetails) => void;
  /** Default 400. */
  minWidth?: number;
  /** Default 1130. */
  maxWidth?: number;
  /**
   * Fires once per close, after the last of the panel's and the backdrop's exit animations ends,
   * or right away when nothing animates. Not fired when the drawer reopens before the exit ends,
   * when it never opened, or when it unmounts open or mid-exit (DS `onExitComplete`).
   */
  onExitComplete?: () => void;
}

// The size the kernel `drawer` keeps for the root's width triad.
const useWidth = () => labDrawerParts.useRoot(state => state.size) ?? DRAWER_SIZES.small;
const useSetSize = () => labDrawerParts.useRoot((_state, api) => api.setSize);

/**
 * A side panel on the behaviors `drawer` primitive (side `right`, `motion='css'`: no sheet, no
 * swipe), styled as `components/Drawer`. The width triad is the drawer's `size`
 * triad (`size` / `defaultSize` / `onSizeChange`, bounded by `minSize` / `maxSize`); the resize
 * handle drives it. Renders no element.
 */
export const Drawer: FC<DrawerProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  modal = true,
  overlay = true,
  closeOnEscape = true,
  closeOnInteractOutside = true,
  dismissible,
  onDismissAttempt,
  onActionError,
  width,
  defaultWidth = DRAWER_SIZES.small,
  onWidthChange,
  onWidthCommit,
  minWidth = DRAWER_WIDTH_CONSTRAINTS.min,
  maxWidth = DRAWER_WIDTH_CONSTRAINTS.max,
  onExitComplete,
  id,
  'data-testid': testId,
}) => {
  const [resizing, setResizing] = useState(false);
  return (
    <labDrawerParts.Root
      data-testid={testId}
      side='right'
      // DS's slide and fade are CSS (DrawerContent): the kernel sheet stays out of it.
      motion='css'
      open={open}
      defaultOpen={defaultOpen}
      // The kernel objects as is (a copy would break `cancel()`); the lab narrows their reasons.
      onOpenChange={onOpenChange as DrawerOptions['onOpenChange']}
      modal={modal}
      closeOnEscape={closeOnEscape}
      closeOnOutsidePress={closeOnInteractOutside}
      // DS (Ark) parity, over the kernel's UI SDK defaults: an outside press closes at pointerdown,
      // and a non-modal one takes Escape whatever has focus (O3).
      outsidePress='pointerdown'
      escapeWithFocusOutside
      dismissible={dismissible}
      onDismissAttempt={onDismissAttempt}
      onActionError={onActionError}
      size={width}
      defaultSize={defaultWidth}
      onSizeChange={onWidthChange as DrawerOptions['onSizeChange']}
      minSize={minWidth}
      maxSize={maxWidth}
      ids={id === undefined ? undefined : seedIds(id)}
    >
      <Panel
        closeOnEscape={closeOnEscape}
        overlay={overlay}
        modal={modal}
        onExitComplete={onExitComplete}
        resize={{ resizing, setResizing, minWidth, maxWidth, onWidthCommit }}
      >
        <TestIdProvider value={testId}>{children}</TestIdProvider>
      </Panel>
    </labDrawerParts.Root>
  );
};

Drawer.displayName = 'Drawer';

// Inside the kernel Root: the panel and resize contexts, with the drawer's size and api.
const Panel = ({
  children,
  closeOnEscape,
  overlay,
  modal,
  onExitComplete,
  resize,
}: {
  children: ReactNode;
  closeOnEscape: boolean;
  overlay: boolean;
  modal: boolean;
  onExitComplete?: () => void;
  resize: Omit<ResizeContextValue, 'setWidth'>;
}) => {
  const width = useWidth();
  const setWidth = useSetSize();
  const open = drawerParts.useRoot(state => state.open) ?? false;
  // DS DrawerProvider: unmounting the backdrop mid-fade would skip its exit, and onExitComplete
  // with it. While closed, keep the overlay value the drawer was last open with.
  const [openOverlay, setOpenOverlay] = useState(overlay);
  if (open && overlay !== openOverlay) setOpenOverlay(overlay);
  const shownOverlay = open ? overlay : openOverlay;
  // The kernel ends the content's and the backdrop's exits apart (`mounted`, `backdropMounted`);
  // the exit is complete once the last of them is out. Without a backdrop, only the content counts.
  const present =
    drawerParts.useRoot(state => state.mounted || (shownOverlay && state.backdropMounted)) ?? false;
  const wasPresent = useRef(present);
  useEffect(() => {
    if (wasPresent.current && !present) onExitComplete?.();
    wasPresent.current = present;
  }, [present, onExitComplete]);
  return (
    <PanelContext
      value={{
        kind: 'drawer',
        parts: drawerParts,
        closeOnEscape,
        overlay: shownOverlay,
        modal,
        width,
      }}
    >
      <ResizeContext value={{ ...resize, setWidth }}>
        <Nesting>{children}</Nesting>
      </ResizeContext>
    </PanelContext>
  );
};

// Reads the open state inside the kernel Root, for the same-kind push-back count.
const Nesting = ({ children }: { children: ReactNode }) => (
  <NestingProvider open={drawerParts.useRoot(state => state.open) ?? false}>
    {children}
  </NestingProvider>
);
