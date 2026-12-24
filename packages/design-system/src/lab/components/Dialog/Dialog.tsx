import type { FC, ReactNode } from 'react';

import type { ChangeDetails, DialogReason, DismissOptions } from '@wallarm-org/behaviors';

import { DIALOG_SIZES } from '../../../components/Dialog/constants';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { NestingProvider } from '../Drawer/lib/NestingContext';
import { PanelContext } from '../Drawer/lib/PanelContext';
import { dialogParts, seedIds } from '../Drawer/lib/parts';
import { useExitComplete } from '../Drawer/lib/useExitComplete';

/**
 * Every reason the kernel reports: an agent's open or close is `imperative`, Android's back gesture
 * `back`; `shortcut` and `item-press` belong to the DS Command and never come from a Dialog.
 */
export type DialogOpenChangeReason = DialogReason;
export type DialogOpenChangeDetails = ChangeDetails<DialogOpenChangeReason>;

export interface DialogProps extends TestableProps, DismissOptions {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /**
   * Called before the change; `details.cancel()` keeps it open (or closed). `focus-out` comes
   * only when `modal={false}`; `parent-close` when the panel it is rendered in closes.
   */
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  /** Default true: traps focus, locks the page scroll and makes the page inert. */
  modal?: boolean;
  /** Default true: the backdrop. */
  overlay?: boolean;
  /** Default true. When false, Escape still stops at the dialog. */
  closeOnEscape?: boolean;
  /** Default true: a press outside (and, non-modal, focus moving out) closes it. */
  closeOnInteractOutside?: boolean;
  /** Called when a close part's `action` threw or rejected; the panel stays open. */
  onActionError?: (error: unknown) => void;
  /** Number (px) or a CSS length. Default 560. */
  width?: number | string;
  /**
   * Fires once per close, after the last of the panel's and the backdrop's exit animations ends,
   * or right away when nothing animates. Not fired when it reopens before the exit ends, when it
   * never opened, or when it unmounts open or mid-exit (DS `onExitComplete`).
   */
  onExitComplete?: () => void;
  /** Seeds the part ids (`${id}-content`, `${id}-trigger`, …). */
  id?: string;
}

// Inside the kernel Root: the panel context, with the overlay the exit keeps, and the same-kind
// push-back count.
const Panel = ({
  children,
  closeOnEscape,
  overlay,
  modal,
  width,
  onExitComplete,
}: {
  children: ReactNode;
  closeOnEscape: boolean;
  overlay: boolean;
  modal: boolean;
  width: number | string;
  onExitComplete?: () => void;
}) => {
  const open = dialogParts.useRoot(state => state.open) ?? false;
  const mounted = dialogParts.useRoot(state => state.mounted) ?? false;
  const backdropMounted = dialogParts.useRoot(state => state.backdropMounted) ?? false;
  const shownOverlay = useExitComplete({ open, mounted, backdropMounted }, overlay, onExitComplete);
  return (
    <PanelContext
      value={{
        kind: 'dialog',
        parts: dialogParts,
        closeOnEscape,
        overlay: shownOverlay,
        modal,
        width,
      }}
    >
      <NestingProvider open={open}>{children}</NestingProvider>
    </PanelContext>
  );
};

/**
 * A modal panel on the behaviors `dialog` primitive, styled as `components/Dialog` (which is the DS
 * Drawer with `kind='dialog'`). Renders no element.
 */
export const Dialog: FC<DialogProps> = ({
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
  width = DIALOG_SIZES.medium,
  onExitComplete,
  id,
  'data-testid': testId,
}) => (
  <dialogParts.Root
    data-testid={testId}
    open={open}
    defaultOpen={defaultOpen}
    // The kernel object as is (a copy would break `cancel()`); the lab narrows its reasons.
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
    ids={id === undefined ? undefined : seedIds(id)}
  >
    <Panel
      closeOnEscape={closeOnEscape}
      overlay={overlay}
      modal={modal}
      width={width}
      onExitComplete={onExitComplete}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </Panel>
  </dialogParts.Root>
);

Dialog.displayName = 'Dialog';
