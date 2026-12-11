import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { StepperPrevious as StepperPreviousPart } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useStepperRootContext } from './StepperContext';

export interface StepperPreviousProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  /** Render the child (e.g. a `Button`) as the trigger instead of a plain `<button>`. */
  asChild?: boolean;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Moves to the previous step. Natively disabled on the first step. Use `asChild` with a `Button`;
 * a `disabled` on that child stands, but the first step still disables it.
 */
export const StepperPrevious: FC<StepperPreviousProps> = ({
  'data-testid': testIdProp,
  ...rest
}) => {
  useStepperRootContext('StepperPrevious');
  const testId = useTestId('previous', testIdProp);

  return (
    <StepperPreviousPart
      {...rest}
      // The kernel types a part's `value` as its key; a button's `value` still lands as given.
      value={rest.value as string | undefined}
      data-testid={testId}
    />
  );
};

StepperPrevious.displayName = 'StepperPrevious';
