import type { ButtonHTMLAttributes, FC, Ref } from 'react';
import { TourClose as ClosePart } from '@wallarm-org/behaviors/react';
import { Button } from '../../../components/Button';
import { X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { lookType, useTourStep } from './lib/useTourStep';

export interface TourCloseProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The step's X: closes the tour (status `dismissed`). Pass one as a `Tour` child to replace the
 * default one, with your attributes (`data-analytics-id`) on its `<button>`.
 */
export const TourClose: FC<TourCloseProps> = ({
  ref,
  className,
  'data-testid': testIdProp,
  value,
  ...rest
}) => {
  const testId = useTestId('close', testIdProp);
  const type = lookType(useTourStep());

  // No cascade into the lab Tooltip: its content would take `--content`, the step's test id.
  return (
    <TestIdProvider value={undefined}>
      <Tooltip>
        <TooltipTrigger asChild>
          <ClosePart
            {...rest}
            ref={ref}
            data-testid={testId}
            className={cn('absolute top-14 right-16', className)}
            asChild
          >
            {/* `value` is the kernel part's key, so the native one goes on the button itself. */}
            <Button
              value={value}
              variant='ghost'
              size='small'
              color={type === 'tooltip' ? 'neutral-alt' : 'neutral'}
            >
              <X />
            </Button>
          </ClosePart>
        </TooltipTrigger>
        <TooltipContent>Close</TooltipContent>
      </Tooltip>
    </TestIdProvider>
  );
};

TourClose.displayName = 'TourClose';
