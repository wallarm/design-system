import type { FC, HTMLAttributes, Ref } from 'react';
import { StepperSeparator as StepperSeparatorPart } from '@wallarm-org/behaviors/react';
import {
  stepperSeparatorLineClassNames,
  stepperSeparatorVariants,
} from '../../components/Stepper/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useStepperItemContext } from './StepperContext';

export interface StepperSeparatorProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLSpanElement>;
}

/** The line after a step, on its first row. Decorative (`aria-hidden`); none on the last step. */
export const StepperSeparator: FC<StepperSeparatorProps> = ({
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { index, status } = useStepperItemContext();
  const testId = useTestId('separator', testIdProp);

  return (
    // The kernel renders nothing on the last step.
    <StepperSeparatorPart index={index} asChild data-testid={testId}>
      <span
        {...rest}
        ref={ref}
        data-status={status}
        className={cn(stepperSeparatorVariants(), className)}
      >
        <span className={stepperSeparatorLineClassNames} />
      </span>
    </StepperSeparatorPart>
  );
};

StepperSeparator.displayName = 'StepperSeparator';
