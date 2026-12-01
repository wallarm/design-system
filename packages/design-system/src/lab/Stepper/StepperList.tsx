import type { FC, OlHTMLAttributes, ReactNode, Ref } from 'react';
import { StepperList as StepperListPart } from '@wallarm-org/behaviors/react';
import { stepperListVariants } from '../../components/Stepper/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { StepperListContext, useStepperRootContext } from './StepperContext';

export interface StepperListProps extends OlHTMLAttributes<HTMLOListElement>, TestableProps {
  /** `StepperItem`s, each with its `index`. */
  children: ReactNode;
  ref?: Ref<HTMLOListElement>;
}

/**
 * The step bar: an `<ol>` with 24px side insets and 12px bottom padding.
 * Name it with `aria-label` or `aria-labelledby`.
 */
export const StepperList: FC<StepperListProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { listId } = useStepperRootContext('StepperList');
  const testId = useTestId('list', testIdProp);

  return (
    <StepperListPart asChild data-testid={testId}>
      <ol
        {...rest}
        id={rest.id ?? listId}
        ref={ref}
        className={cn(stepperListVariants(), className)}
      >
        <StepperListContext value>{children}</StepperListContext>
      </ol>
    </StepperListPart>
  );
};

StepperList.displayName = 'StepperList';
