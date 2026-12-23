import type { ButtonHTMLAttributes, FC, Ref } from 'react';
import { Settings2 } from '../../../icons';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { buttonClick } from '../../lib/buttonClick';
import { Button } from '../Button';
import { PopoverTrigger, usePopoverOpen } from '../Popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { useInsideChatPermissions } from './ChatPermissions';

export interface ChatPermissionsTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'value'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
}

const DEFAULT_LABEL = 'Permission settings';

/** The icon-only ghost button: a lab Tooltip trigger over the lab Popover trigger. */
export const ChatPermissionsTrigger: FC<ChatPermissionsTriggerProps> = ({
  ref,
  children,
  'aria-label': ariaLabel = DEFAULT_LABEL,
  'data-testid': testIdProp,
  // Dropped, as the DS (its shared trigger id won): the kernel wires the trigger's own id.
  id: _id,
  onClick,
  ...rest
}) => {
  useInsideChatPermissions();
  const { open } = usePopoverOpen();
  const testId = useTestId('trigger', testIdProp);
  const tooltipTestId = useTestId('tooltip');

  // Tooltip outside, popover inside: the button shows the popover's `data-state` (Popover API.md).
  return (
    <Tooltip disabled={open}>
      <TooltipTrigger asChild>
        <PopoverTrigger asChild>
          <Button
            type='button'
            {...rest}
            onClick={buttonClick(onClick)}
            ref={ref}
            data-testid={testId}
            variant='ghost'
            color='neutral'
            size='small'
            aria-label={ariaLabel}
          >
            {children ?? <Settings2 />}
          </Button>
        </PopoverTrigger>
      </TooltipTrigger>
      <TooltipContent data-testid={tooltipTestId}>{ariaLabel}</TooltipContent>
    </Tooltip>
  );
};

ChatPermissionsTrigger.displayName = 'ChatPermissionsTrigger';
