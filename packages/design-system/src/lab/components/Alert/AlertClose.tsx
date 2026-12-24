import type { ButtonHTMLAttributes, FC, Ref } from 'react';

import { X } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { Button } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface AlertCloseProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  ref?: Ref<HTMLButtonElement>;
  /** Callback when the close button is clicked */
  onClick?: () => void;
}

/** components/Alert/AlertClose on the lab Button and Tooltip: an X button with a "Close" tooltip. */
export const AlertClose: FC<AlertCloseProps> = ({ ref, onClick, ...props }) => {
  const testId = useTestId('close');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          {...props}
          ref={ref}
          data-testid={testId}
          variant='ghost'
          color='neutral'
          size='small'
          aria-label='close'
          onClick={onClick}
        >
          <X />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Close</TooltipContent>
    </Tooltip>
  );
};

AlertClose.displayName = 'AlertClose';
