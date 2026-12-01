import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { StepperNextTrigger as StepperNextTriggerPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useStepperRootContext } from './StepperContext';

export interface StepperNextTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  /** Render the child (e.g. a `Button`) as the trigger instead of a plain `<button>`. */
  asChild?: boolean;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Moves to the next step. Natively disabled on the last step, where the page renders its own
 * submit button instead. A `disabled` on an `asChild` child stands, but the last step still
 * disables it, and the trigger stays `type="button"` (Q2).
 */
export const StepperNextTrigger: FC<StepperNextTriggerProps> = ({
  'data-testid': testIdProp,
  ...rest
}) => {
  useStepperRootContext('StepperNextTrigger');
  const testId = useTestId('next-trigger', testIdProp);

  return (
    <StepperNextTriggerPart
      {...rest}
      // The kernel types a part's `value` as its key; a button's `value` still lands as given.
      value={rest.value as string | undefined}
      data-testid={testId}
    />
  );
};

StepperNextTrigger.displayName = 'StepperNextTrigger';
