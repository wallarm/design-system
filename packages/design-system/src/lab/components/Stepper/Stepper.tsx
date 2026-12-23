import { type ComponentPropsWithoutRef, type FC, type ReactNode, type Ref, useId } from 'react';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { StepperRoot } from '@wallarm-org/behaviors/react';
import { stepperVariants } from '../../../components/Stepper/classes';
import type { StepperStatusLabels } from '../../../components/Stepper/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { StepperRootContext } from './StepperContext';
import { useStepperGuards } from './useStepper';

/** Why the step changed: a step trigger, `StepperPrevious` or `StepperNext` was pressed. */
export type StepperStepChangeReason = 'item-press' | 'previous-press' | 'next-press';
/** Cancelable: `cancel()` vetoes an uncontrolled change; a controlled `step` is the parent's call. */
export type StepperStepChangeDetails = ChangeDetails<StepperStepChangeReason>;

export interface StepperProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>,
    TestableProps {
  /** Number of steps, 1–6. Required: each `StepperItem` and `StepperContent` takes its `index`. */
  count: number;
  /** Controlled current step, 0-based. Clamped to `[0, count - 1]`. */
  step?: number;
  /** Uncontrolled initial step. Default `0`. Clamped to `[0, count - 1]`. */
  defaultStep?: number;
  /**
   * Fires when a press changes the step, back or forward; never on mount, for the current step or
   * past the last one. `onStepChange={setStep}` works as is.
   */
  onStepChange?: (step: number, details: StepperStepChangeDetails) => void;
  /**
   * Stretch the step bar to its container: every line between steps grows to share the free
   * space, the last step keeps its own width. Default `false` (compact 32px lines).
   */
  fullWidth?: boolean;
  /** Screen-reader-only suffixes for completed and danger steps. */
  statusLabels?: StepperStatusLabels;
  /** Lands on the root and seeds the part ids: `${id}:trigger:${i}`, `${id}:content:${i}`. */
  id?: string;
  /** `StepperList`, then optional `StepperContent`s and `StepperPrevious` / `StepperNext`. */
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A horizontal row of numbered steps for a multi-step flow, on the behaviors `stepper` primitive.
 * Every step is a button; the page owns each step's status, and the current step shows as active.
 */
export const Stepper: FC<StepperProps> = ({
  count,
  step,
  defaultStep,
  onStepChange,
  children,
  statusLabels,
  fullWidth = false,
  id,
  className,
  ref,
  'data-testid': testId,
  ...rest
}) => {
  const guarded = useStepperGuards({ count, step, defaultStep });
  const generated = useId();
  const baseId = id ?? generated;
  const context = {
    statusLabels,
    fullWidth,
    triggerId: (index: number) => `${baseId}:trigger:${index}`,
    contentId: (index: number) => `${baseId}:content:${index}`,
  };

  return (
    <StepperRoot
      {...rest}
      id={id}
      count={count}
      step={guarded.step}
      defaultStep={guarded.defaultStep}
      // The kernel object as is (a copy would freeze `canceled`); `imperative` never fires here.
      onStepChange={
        onStepChange &&
        ((next, details) => {
          if (details.reason !== 'imperative') onStepChange(next, details);
        })
      }
      ref={ref}
      data-testid={testId}
      className={cn(stepperVariants(), className)}
    >
      <TestIdProvider value={testId}>
        <StepperRootContext value={context}>{children}</StepperRootContext>
      </TestIdProvider>
    </StepperRoot>
  );
};

Stepper.displayName = 'Stepper';
