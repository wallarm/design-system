import { type FC, type ReactNode, useState } from 'react';

import type { ChangeDetails, DrawerReason, DrawerSizeReason } from '@wallarm-org/behaviors';

import { DRAWER_SIZES, DRAWER_WIDTH_CONSTRAINTS } from '../../../components/Drawer/constants';
import { TestIdProvider } from '../../../utils/testId';
import type { DialogProps } from '../Dialog/Dialog';
import { NestingProvider } from './lib/NestingContext';
import { PanelContext } from './lib/PanelContext';
import { drawerParts, labDrawerParts, seedIds } from './lib/parts';
import {
  type DrawerWidthCommitDetails,
  ResizeContext,
  type ResizeContextValue,
} from './lib/ResizeContext';
import { useExitComplete } from './lib/useExitComplete';

export type { DrawerWidthCommitDetails, DrawerWidthCommitReason } from './lib/ResizeContext';

/** The Dialog's reasons and `swipe`. */
export type DrawerOpenChangeReason = DrawerReason;
export type DrawerOpenChangeDetails = ChangeDetails<DrawerOpenChangeReason>;
/** A drag, the resize handle's arrow keys (`step-key`) or an agent's `setSize` (`imperative`). */
export type DrawerWidthChangeReason = DrawerSizeReason;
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
  /** Each drag move or arrow-key step, before it lands; `details.cancel()` keeps the width. */
  onWidthChange?: (width: number, details: DrawerWidthChangeDetails) => void;
  /** The drag ended: the last width that was not canceled (DS `DrawerResizeHandle onResizeEnd`). */
  onWidthCommit?: (width: number, details: DrawerWidthCommitDetails) => void;
  /** Default 400. */
  minWidth?: number;
  /** Default 1130. */
  maxWidth?: number;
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
      // The kernel objects as is (a copy would break `cancel()`).
      onOpenChange={onOpenChange}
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
      onSizeChange={onWidthChange}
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
  const mounted = drawerParts.useRoot(state => state.mounted) ?? false;
  const backdropMounted = drawerParts.useRoot(state => state.backdropMounted) ?? false;
  const shownOverlay = useExitComplete({ open, mounted, backdropMounted }, overlay, onExitComplete);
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
        <NestingProvider open={open}>{children}</NestingProvider>
      </ResizeContext>
    </PanelContext>
  );
};
