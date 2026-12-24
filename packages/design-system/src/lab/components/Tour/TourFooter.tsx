import { TourAction, TourProgress } from '@wallarm-org/behaviors/react';

import { Button } from '../../../components/Button';
import { HStack } from '../../../components/Stack';
import { useTestId } from '../../../utils/testId';
import { tourFooterVariants, tourProgressVariants } from './classes';
import { defaultActions } from './lib/defaultActions';
import type { TourStep } from './types';

export interface TourFooterProps {
  step: TourStep;
  type: 'dialog' | 'tooltip';
  /** The step's place among the steps that show something, and their count (O7). */
  position: number;
  total: number;
}

/** DS `TourFooter`: progress and the actions, on the kernel progress and action parts. Not exported. */
export const TourFooter = ({ step, type, position, total }: TourFooterProps) => {
  const testId = useTestId('footer');
  const progressTestId = useTestId('progress');
  const showProgress = total > 1;
  const actions = step.actions?.length
    ? step.actions
    : defaultActions(position === 0, position === total - 1, total);

  return (
    <div
      data-slot='tour-footer'
      data-testid={testId}
      className={tourFooterVariants({ type, alignment: showProgress ? 'between' : 'end' })}
    >
      {showProgress && (
        <TourProgress data-testid={progressTestId} className={tourProgressVariants({ type })} />
      )}
      {/* An effect step advances on its own: no actions (DS). */}
      {!step.effect && (
        <HStack align='center' gap={8}>
          {actions.map(({ label, action, ...buttonProps }, index) => {
            const isLast = index === actions.length - 1;
            return (
              <TourAction key={label} action={action} asChild>
                <Button
                  {...buttonProps}
                  variant={isLast ? 'primary' : 'ghost'}
                  color={isLast ? 'brand' : type === 'tooltip' ? 'neutral-alt' : 'neutral'}
                  size={type === 'dialog' ? 'large' : 'small'}
                >
                  {label}
                </Button>
              </TourAction>
            );
          })}
        </HStack>
      )}
    </div>
  );
};

TourFooter.displayName = 'TourFooter';
