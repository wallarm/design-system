import type { ComponentPropsWithRef, FocusEvent, ReactElement, ReactNode } from 'react';
import type { ActionDetails } from '@wallarm-org/behaviors';
import { Button } from '../../../../components/Button';
import { Kbd } from '../../../../components/Kbd';
import { X } from '../../../../icons';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../Tooltip';
import { usePanel } from './PanelContext';

export interface PanelCloseProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'color' | 'value'>,
    TestableProps {
  /** The default close's icon; with `asChild`, the element that closes. */
  children?: ReactNode;
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
  /**
   * Runs on a press, which then closes the panel; a Promise keeps it open (`data-pending`) until it
   * resolves, and a rejected one leaves it open (the root's `onActionError`).
   */
  action?: (event: Event, details: ActionDetails) => unknown;
}

// Swallowed in capture, so the tooltip opens on hover only (also not on the initial focus).
const stopFocus = (event: FocusEvent<HTMLButtonElement>) => {
  event.stopPropagation();
};

/**
 * components/Drawer/DrawerClose.tsx: a ghost icon button with a "Close ESC" tooltip, labelled by
 * kind (O4). `asChild` closes with the consumer's element, which still gets the cascaded `--close`
 * test id (O5).
 */
export function PanelClose({
  children,
  asChild = false,
  action,
  ref,
  'data-testid': testIdProp,
  ...rest
}: PanelCloseProps): ReactElement {
  const { parts, kind, closeOnEscape } = usePanel();
  const testId = useTestId('close', testIdProp);

  if (asChild) {
    return (
      <parts.Close {...rest} action={action} ref={ref} asChild data-testid={testId}>
        {children}
      </parts.Close>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <parts.Close asChild action={action} onFocusCapture={stopFocus}>
          <Button
            ref={ref}
            variant='ghost'
            color='neutral'
            size='small'
            aria-label={kind === 'dialog' ? 'Close dialog' : 'Close drawer'}
            {...rest}
            data-testid={testId}
          >
            {children || <X />}
          </Button>
        </parts.Close>
      </TooltipTrigger>
      <TooltipContent>Close {closeOnEscape && <Kbd>ESC</Kbd>}</TooltipContent>
    </Tooltip>
  );
}

PanelClose.displayName = 'PanelClose';
