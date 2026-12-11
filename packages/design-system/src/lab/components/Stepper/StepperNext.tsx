import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { StepperNext as StepperNextPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useStepperRootContext } from './StepperContext';

export interface StepperNextProps extends ButtonHTMLAttributes<HTMLButtonElement>, TestableProps {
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
export const StepperNext: FC<StepperNextProps> = ({ 'data-testid': testIdProp, ...rest }) => {
  useStepperRootContext('StepperNext');
  const testId = useTestId('next', testIdProp);

  return (
    <StepperNextPart
      {...rest}
      // The kernel types a part's `value` as its key; a button's `value` still lands as given.
      value={rest.value as string | undefined}
      data-testid={testId}
    />
  );
};

StepperNext.displayName = 'StepperNext';
