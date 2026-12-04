import { type FC, type ReactNode, useState } from 'react';
import type { ChangeDetails, DialogOptions } from '@wallarm-org/behaviors';
import { DRAWER_SIZES, DRAWER_WIDTH_CONSTRAINTS } from '../../components/Drawer/constants';
import { TestIdProvider } from '../../utils/testId';
import type { DialogOpenChangeReason, DialogProps } from '../Dialog/Dialog';
import { drawerWidthParts } from './internal/drawerWidth.primitive';
import { NestingProvider } from './internal/NestingContext';
import { PanelContext } from './internal/PanelContext';
import { drawerParts, seedIds } from './internal/parts';
import { type DrawerWidthCommitDetails, ResizeContext } from './internal/ResizeContext';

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
   * Called before the change; `details.cancel()` keeps it open (or closed). `focus-outside` comes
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
}

type PanelProps = Omit<DrawerProps, 'width' | 'defaultWidth' | 'onWidthChange'>;

// Inside the width root: reads the width and its api for the panel and the resize handle.
const Panel = ({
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
  onWidthCommit,
  minWidth = DRAWER_WIDTH_CONSTRAINTS.min,
  maxWidth = DRAWER_WIDTH_CONSTRAINTS.max,
  id,
  'data-testid': testId,
}: PanelProps) => {
  const width = drawerWidthParts.useRoot(state => state.width) ?? DRAWER_SIZES.small;
  const setWidth = drawerWidthParts.useRoot((_state, api) => api.setWidth);
  const [resizing, setResizing] = useState(false);

  return (
    <PanelContext
      value={{ kind: 'drawer', parts: drawerParts, closeOnEscape, overlay, modal, width }}
    >
      <ResizeContext value={{ resizing, setResizing, minWidth, maxWidth, setWidth, onWidthCommit }}>
        <drawerParts.Root
          data-testid={testId}
          open={open}
          defaultOpen={defaultOpen}
          // The kernel object as is (a copy would break `cancel()`); the lab narrows its reasons.
          onOpenChange={onOpenChange as DialogOptions['onOpenChange']}
          modal={modal}
          closeOnEscape={closeOnEscape}
          closeOnOutsidePress={closeOnInteractOutside}
          dismissible={dismissible}
          onDismissAttempt={onDismissAttempt}
          onActionError={onActionError}
          ids={id === undefined ? undefined : seedIds(id)}
        >
          <Nesting>
            <TestIdProvider value={testId}>{children}</TestIdProvider>
          </Nesting>
        </drawerParts.Root>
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

/**
 * A side panel on the behaviors `dialog` primitive, styled as `components/Drawer`, with a width
 * triad (`width` / `defaultWidth` / `onWidthChange`) the resize handle drives. Renders no element.
 */
export const Drawer: FC<DrawerProps> = ({
  width,
  defaultWidth = DRAWER_SIZES.small,
  onWidthChange,
  ...panel
}) => (
  <drawerWidthParts.Root width={width} defaultWidth={defaultWidth} onWidthChange={onWidthChange}>
    <Panel {...panel} />
  </drawerWidthParts.Root>
);

Drawer.displayName = 'Drawer';
