import { ToastClose as ClosePart } from '@wallarm-org/behaviors/react';

import { Button } from '../../../components/Button';
import { X } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

/** DS `ToastClose` on the kernel close part, with the lab Tooltip. */
export const ToastClose = () => {
  const testId = useTestId('close');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <ClosePart asChild>
          <Button
            variant='ghost'
            size='small'
            color='neutral-alt'
            aria-label='Close'
            data-testid={testId}
          >
            <X size='md' />
          </Button>
        </ClosePart>
      </TooltipTrigger>
      <TooltipContent>Close</TooltipContent>
    </Tooltip>
  );
};

ToastClose.displayName = 'ToastClose';
