import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { StepperIndicator as StepperIndicatorPart } from '@wallarm-org/behaviors/react';

import { NumericBadge } from '../../../components/NumericBadge';
import { stepperIndicatorVariants } from '../../../components/Stepper/classes';
import type { StepperVisualStatus } from '../../../components/Stepper/types';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useStepperItemContext } from './StepperContext';

export interface StepperIndicatorProps extends HTMLAttributes<HTMLSpanElement>, TestableProps {
  /** Replaces the default content: the step number, `!` for danger, a check for completed. */
  children?: ReactNode;
  ref?: Ref<HTMLSpanElement>;
}

const renderDefault = (status: StepperVisualStatus, index: number) => {
  if (status === 'completed') return <Check size='sm' />;
  if (status === 'danger') return '!';
  return index + 1;
};

/** The step badge. Decorative: the kernel marks it `aria-hidden`, the title names the step. */
export const StepperIndicator: FC<StepperIndicatorProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { index, status } = useStepperItemContext();
  const testId = useTestId('indicator', testIdProp);

  return (
    <StepperIndicatorPart index={index} asChild data-testid={testId}>
      <NumericBadge
        asChild
        type={status === 'upcoming' ? 'outline' : 'secondary'}
        color={status === 'active' ? 'brand' : status === 'danger' ? 'danger' : 'neutral'}
        data-slot='stepper-indicator'
        className={cn(stepperIndicatorVariants({ status }), className)}
      >
        <span {...rest} ref={ref} data-status={status}>
          {children ?? renderDefault(status, index)}
        </span>
      </NumericBadge>
    </StepperIndicatorPart>
  );
};

StepperIndicator.displayName = 'StepperIndicator';
