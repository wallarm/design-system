import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { StepperTrigger as StepperTriggerPart } from '@wallarm-org/behaviors/react';
import { stepperTriggerVariants } from '../../../components/Stepper/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useStepperItemContext, useStepperRootContext } from './StepperContext';

export interface StepperTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>,
    TestableProps {
  /** `StepperIndicator`, `StepperTitle` and an optional `StepperDescription`. */
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The step's button: a click makes the step current. Carries `aria-current="step"` while
 * current, a screen-reader-only status suffix (", Completed" / ", Has errors") and every
 * consumer attribute, so analytics land on the real `<button>`.
 *
 * Leave its `id` alone and set the root `id`: `StepperContent` is named by the trigger id derived
 * from it, so an `id` passed here leaves the body's `aria-labelledby` pointing at nothing.
 */
export const StepperTrigger: FC<StepperTriggerProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { index, status, statusLabel } = useStepperItemContext();
  const { triggerId } = useStepperRootContext('StepperTrigger');
  const testId = useTestId('trigger', testIdProp);
  if (process.env.NODE_ENV !== 'production' && rest.id !== undefined) {
    // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (matches the DS Stepper).
    console.warn(
      `[Stepper] id="${rest.id}" on StepperTrigger: set the root \`id\`; the trigger ids derive from it, or StepperContent's aria-labelledby points at nothing.`,
    );
  }

  return (
    <StepperTriggerPart
      {...rest}
      index={index}
      // A consumer prop, not a kernel attr: a consumer `id` lands, with the warning above (R121).
      id={rest.id ?? triggerId(index)}
      ref={ref}
      data-status={status}
      data-testid={testId}
      className={cn(stepperTriggerVariants(), className)}
    >
      {children}
      {statusLabel && <span className='sr-only'>{`, ${statusLabel}`}</span>}
    </StepperTriggerPart>
  );
};

StepperTrigger.displayName = 'StepperTrigger';
