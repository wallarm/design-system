import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { StepperContent as StepperContentPart } from '@wallarm-org/behaviors/react';

import { stepperContentVariants } from '../../../components/Stepper/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useStepperRootContext } from './StepperContext';

export interface StepperContentProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  /** 0-based step this body belongs to. */
  index: number;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The body of one step, shown only while that step is current. Every body stays mounted (hidden),
 * so form state survives moving between steps. It is a `group` named by its `StepperTrigger`'s
 * derived id (`${id}:trigger:${index}`); set the root `id`, not an `id` on `StepperTrigger`.
 */
export const StepperContent: FC<StepperContentProps> = ({
  index,
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { triggerId, contentId } = useStepperRootContext('StepperContent');
  const testId = useTestId(`content-${index}`, testIdProp);

  return (
    <StepperContentPart
      id={contentId(index)}
      aria-labelledby={triggerId(index)}
      {...rest}
      index={index}
      ref={ref}
      data-testid={testId}
      className={cn(stepperContentVariants(), className)}
    >
      {children}
    </StepperContentPart>
  );
};

StepperContent.displayName = 'StepperContent';
