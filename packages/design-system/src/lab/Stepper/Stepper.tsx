import { type ComponentPropsWithoutRef, type FC, type ReactNode, type Ref, useId } from 'react';
import type { ChangeDetails, StepperReason } from '@wallarm-org/behaviors';
import { StepperRoot } from '@wallarm-org/behaviors/react';
import { stepperVariants } from '../../components/Stepper/classes';
import type { StepperStatusLabels } from '../../components/Stepper/types';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { StepperRootContext } from './StepperContext';
import {
  type StepperGuardProps,
  type StepperIds,
  type UseStepperReturn,
  useStepperGuards,
} from './useStepper';

type StepperDivProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'>;

export interface StepperProps extends StepperDivProps, StepperGuardProps, TestableProps {
  /**
   * Custom ids: `root` and `list` are those elements' ids; `triggerId(i)` / `contentId(i)` name
   * each trigger and body (default `${id}:trigger:${i}`, from the root `id`, else `useId()`).
   */
  ids?: StepperIds | undefined;
  /** `StepperList`, then optional `StepperContent`s and `StepperPrevTrigger` / `StepperNextTrigger`. */
  children: ReactNode;
  /** Screen-reader-only suffixes for completed and danger steps. */
  statusLabels?: StepperStatusLabels;
  ref?: Ref<HTMLDivElement>;
}

interface StepperRootImplProps extends Omit<StepperProps, keyof StepperGuardProps> {
  count: number;
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number, details: ChangeDetails<StepperReason>) => void;
}

/** The root both `Stepper` and `StepperRootProvider` render: the kernel root, ids and test ids. */
const StepperRootImpl: FC<StepperRootImplProps> = ({
  children,
  statusLabels,
  ids,
  id,
  className,
  ref,
  'data-testid': testId,
  ...rest
}) => {
  const generated = useId();
  const baseId = id ?? generated;
  const context = {
    statusLabels,
    listId: ids?.list,
    triggerId: (index: number) => ids?.triggerId?.(index) ?? `${baseId}:trigger:${index}`,
    contentId: (index: number) => ids?.contentId?.(index) ?? `${baseId}:content:${index}`,
  };

  return (
    <StepperRoot
      {...rest}
      id={ids?.root ?? id}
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

/**
 * A horizontal row of numbered steps for a multi-step flow, on the behaviors `stepper` primitive.
 * Every step is a button; the page owns each step's status, and the current step shows as active.
 */
export const Stepper: FC<StepperProps> = ({ count, step, defaultStep, onStepChange, ...props }) => {
  const guarded = useStepperGuards({ count, step, defaultStep, onStepChange });
  const handleStepChange = (next: number, { reason }: ChangeDetails<StepperReason>) =>
    guarded.onStepChange?.({ step: next, reason });

  return (
    <StepperRootImpl
      {...props}
      count={guarded.count}
      step={guarded.step}
      defaultStep={guarded.defaultStep}
      onStepChange={handleStepChange}
    />
  );
};

Stepper.displayName = 'Stepper';

export interface StepperRootProviderProps extends StepperDivProps, TestableProps {
  /** The state from `useStepper()`, so the page can drive the steps from outside. */
  value: UseStepperReturn;
  children: ReactNode;
  /** Screen-reader-only suffixes for completed and danger steps. */
  statusLabels?: StepperStatusLabels;
  ref?: Ref<HTMLDivElement>;
}

/** The `Stepper` root for state created with `useStepper()`: the same parts and guards. */
export const StepperRootProvider: FC<StepperRootProviderProps> = ({ value, ...props }) => {
  const handleStepChange = (step: number, { reason }: ChangeDetails<StepperReason>) =>
    value.provider.setStep(step, reason);

  return (
    <StepperRootImpl
      {...props}
      ids={value.provider.ids}
      count={value.count}
      step={value.provider.step}
      onStepChange={handleStepChange}
    />
  );
};

StepperRootProvider.displayName = 'StepperRootProvider';
