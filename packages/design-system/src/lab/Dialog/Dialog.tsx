import type { FC, ReactNode } from 'react';
import type { ChangeDetails, DialogOptions, DismissOptions } from '@wallarm-org/behaviors';
import { DIALOG_SIZES } from '../../components/Dialog/constants';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { NestingProvider } from '../Drawer/internal/NestingContext';
import { PanelContext } from '../Drawer/internal/PanelContext';
import { dialogParts, seedIds } from '../Drawer/internal/parts';

export type DialogOpenChangeReason =
  | 'trigger-press'
  | 'close-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close';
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
  /** Seeds the part ids (`${id}-content`, `${id}-trigger`, …). */
  id?: string;
}

// Reads the open state inside the kernel Root, for the same-kind push-back count.
const Nesting = ({ children }: { children: ReactNode }) => (
  <NestingProvider open={dialogParts.useRoot(state => state.open) ?? false}>
    {children}
  </NestingProvider>
);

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
  id,
  'data-testid': testId,
}) => (
  <PanelContext
    value={{ kind: 'dialog', parts: dialogParts, closeOnEscape, overlay, modal, width }}
  >
    <dialogParts.Root
      data-testid={testId}
      open={open}
      defaultOpen={defaultOpen}
      // The kernel object as is (a copy would break `cancel()`); the lab narrows its reasons.
      onOpenChange={onOpenChange as DialogOptions['onOpenChange']}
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
      <Nesting>
        <TestIdProvider value={testId}>{children}</TestIdProvider>
      </Nesting>
    </dialogParts.Root>
  </PanelContext>
);

Dialog.displayName = 'Dialog';
