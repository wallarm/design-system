import { type FC, type LiHTMLAttributes, type ReactNode, type Ref, useContext } from 'react';

import { StepperItem as StepperItemPart } from '@wallarm-org/behaviors/react';

import { stepperItemVariants } from '../../../components/Stepper/classes';
import { DEFAULT_STEPPER_STATUS_LABELS } from '../../../components/Stepper/constants';
import type { StepperItemStatus, StepperVisualStatus } from '../../../components/Stepper/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import {
  StepperItemContext,
  type StepperItemContextValue,
  StepperListContext,
  useStepperRootContext,
  useSteps,
} from './StepperContext';

export interface StepperItemProps extends LiHTMLAttributes<HTMLLIElement>, TestableProps {
  /** 0-based position of this step. Required. */
  index: number;
  /** Status set by the page. Ignored while this item is the current step. Default `'upcoming'`. */
  status?: StepperItemStatus;
  /** Overrides the root `statusLabels` suffix for this item. */
  statusLabel?: string;
  /** `StepperTrigger`, then `StepperSeparator`. */
  children: ReactNode;
  ref?: Ref<HTMLLIElement>;
}

/**
 * One step: an `<li>` holding the step's `StepperTrigger` and its `StepperSeparator`. It resolves
 * the rendered status (active while current, else `status`) for the parts inside it.
 */
export const StepperItem: FC<StepperItemProps> = ({
  index,
  status,
  statusLabel,
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { statusLabels, fullWidth } = useStepperRootContext('StepperItem');
  const inList = useContext(StepperListContext);
  if (process.env.NODE_ENV !== 'production' && !inList) {
    // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (matches the DS Stepper).
    console.warn(
      '[Stepper] StepperItem must be rendered inside a StepperList: an <li> outside the <ol> loses the list semantics.',
    );
  }
  const { raw, count, value: currentStep } = useSteps();
  // The step is stored raw (a `count` shrink keeps it); the last step still renders as current.
  const current = index === currentStep;
  if (process.env.NODE_ENV !== 'production' && current && raw !== currentStep) {
    // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (matches the DS Stepper).
    console.warn(
      `[Stepper] current step ${raw} is out of range [0, ${count - 1}]; showing step ${currentStep}.`,
    );
  }
  const testId = useTestId(`item-${index}`, testIdProp);

  // Active is derived from the current step and wins over the page's status.
  const visual: StepperVisualStatus = current ? 'active' : (status ?? 'upcoming');
  const context: StepperItemContextValue = {
    index,
    current,
    last: index === count - 1,
    status: visual,
    statusLabel:
      visual === 'completed' || visual === 'danger'
        ? (statusLabel ?? statusLabels?.[visual] ?? DEFAULT_STEPPER_STATUS_LABELS[visual])
        : undefined,
  };

  return (
    <StepperItemPart index={index} asChild data-testid={testId}>
      <li
        {...rest}
        ref={ref}
        data-status={visual}
        className={cn(stepperItemVariants(), fullWidth && index < count - 1 && 'flex-1', className)}
      >
        <StepperItemContext value={context}>
          <TestIdProvider value={testId}>{children}</TestIdProvider>
        </StepperItemContext>
      </li>
    </StepperItemPart>
  );
};

StepperItem.displayName = 'StepperItem';
