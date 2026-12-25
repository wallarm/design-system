import { type FC, type ReactNode, type TransitionEvent, useState } from 'react';

import { collapsible as collapsiblePrimitive } from '@wallarm-org/behaviors';
import { createParts, useMergedRef } from '@wallarm-org/behaviors/react';

import type { ChainOfThoughtStepProps } from '../../../components/ChainOfThought/ChainOfThoughtStep';
import {
  chainOfThoughtBodyVariants,
  chainOfThoughtIconVariants,
  chainOfThoughtLabelVariants,
  chainOfThoughtLineVariants,
  chainOfThoughtMetricVariants,
  chainOfThoughtRowVariants,
  chainOfThoughtStepVariants,
} from '../../../components/ChainOfThought/classes';
import { ChevronDown, CircleDashed } from '../../../icons';
import { cn } from '../../../utils/cn';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { COLLAPSE_CLASSES, COLLAPSE_MOTION, collapseRows } from '../../lib/collapse';

// The DS slots on the collapsible primitive: the step's `li`, its row and its content.
const Step = createParts(collapsiblePrimitive, {
  root: { as: 'li', slot: 'chain-of-thought-step' },
  trigger: { as: 'button', slot: 'chain-of-thought-step-row' },
  panel: { as: 'div', slot: 'chain-of-thought-step-content' },
});

export type { ChainOfThoughtStepProps };

const DEFAULT_ICON = <CircleDashed />;

interface StepBodyProps extends Omit<
  ChainOfThoughtStepProps,
  'open' | 'defaultOpen' | 'onOpenChange'
> {
  collapsible: boolean;
  isOpen: boolean;
  entered: boolean;
  testId: string | undefined;
}

// What the step's `li` holds: the row (the trigger when it has children), its connector and the
// content panel.
const StepBody: FC<StepBodyProps> = ({
  ref,
  label,
  icon = DEFAULT_ICON,
  metric,
  status = 'done',
  children,
  className,
  collapsible,
  isOpen,
  entered,
  testId,
  ...props
}) => {
  const [settled, setSettled] = useState(false);
  const labelEntered = entered && !(settled && status === 'done');
  const handleLabelTransitionEnd = (event: TransitionEvent<HTMLSpanElement>) => {
    if (
      status === 'done' &&
      event.target === event.currentTarget &&
      event.propertyName.endsWith('text-fill-color')
    ) {
      setSettled(true);
    }
  };
  const hasIcon = icon !== null;
  const showTypeIcon = hasIcon && !(collapsible && isOpen);
  const iconCell = (showTypeIcon || collapsible) && (
    <span
      className={cn(chainOfThoughtIconVariants({ status }), 'relative')}
      data-testid={testId && `${testId}--icon`}
    >
      {hasIcon && (
        <span
          className={cn(
            'inline-flex transition-opacity duration-hover ease-out',
            collapsible && 'group-focus-within/row:opacity-0 group-hover/row:opacity-0',
            !showTypeIcon && 'opacity-0',
          )}
        >
          {icon}
        </span>
      )}
      {collapsible && (
        <span
          className={cn(
            'inline-flex transition-opacity duration-hover ease-out',
            hasIcon && 'absolute inset-0 items-center justify-center',
            showTypeIcon &&
              'opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100',
          )}
        >
          <ChevronDown
            className={cn(
              'transition-[rotate] duration-panel ease-panel motion-reduce:transition-none',
              !isOpen && '-rotate-90',
            )}
          />
        </span>
      )}
    </span>
  );
  const rowContent = (
    <>
      {iconCell}
      {status === 'error' && <span className='sr-only'>Error: </span>}
      <span
        className={chainOfThoughtLabelVariants({ status, entered: labelEntered })}
        onTransitionEnd={labelEntered ? handleLabelTransitionEnd : undefined}
      >
        {label}
      </span>
      {metric != null && <span className={chainOfThoughtMetricVariants()}>{metric}</span>}
    </>
  );
  // One callback for the row, a button or a div: an `HTMLElement` ref takes either.
  const rowRef = useMergedRef<HTMLElement>(ref, undefined);
  const rowProps = {
    ...props,
    'data-testid': testId,
    className: cn(chainOfThoughtRowVariants({ interactive: collapsible }), className),
  };
  return (
    <>
      {collapsible ? (
        <Step.Trigger {...rowProps} ref={rowRef}>
          {rowContent}
        </Step.Trigger>
      ) : (
        <div {...rowProps} data-slot='chain-of-thought-step-row' ref={rowRef}>
          {rowContent}
        </div>
      )}
      {showTypeIcon && (
        <span
          aria-hidden
          data-slot='chain-of-thought-connector'
          data-testid={testId && `${testId}--connector`}
          className={cn(chainOfThoughtLineVariants({ entered }), 'h-20')}
        />
      )}
      {collapsible && (
        <Step.Panel
          keepMounted
          data-state={isOpen ? 'open' : 'closed'}
          className={cn(COLLAPSE_CLASSES, collapseRows(isOpen), COLLAPSE_MOTION)}
        >
          <div className='overflow-hidden'>
            <div className='flex'>
              <span aria-hidden className={chainOfThoughtLineVariants()} />
              <div className={chainOfThoughtBodyVariants()}>
                <TestIdProvider value={testId}>{children}</TestIdProvider>
              </div>
            </div>
          </div>
        </Step.Panel>
      )}
    </>
  );
};

/**
 * DS `ChainOfThoughtStep` on the behaviors `collapsible` primitive: a step with children is a
 * Collapsible, its row the trigger and its content a kept panel, `hidden` once closed.
 */
export const ChainOfThoughtStep: FC<ChainOfThoughtStepProps> = ({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  status = 'done',
  icon,
  'data-testid': testIdProp,
  id,
  ...props
}) => {
  const testId = useTestId('step', testIdProp);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  // Status at mount, frozen, as the DS: a live step animates in.
  const [entered] = useState(status === 'running');
  const isOpen = open ?? internalOpen;
  const collapsible = children != null && children !== false;
  const handleOpenChange = (next: boolean) => {
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const body: ReactNode = (
    <StepBody
      {...props}
      id={collapsible ? undefined : id}
      icon={icon}
      status={status}
      collapsible={collapsible}
      isOpen={isOpen}
      entered={entered}
      testId={testId}
    >
      {children}
    </StepBody>
  );
  const itemProps = {
    'data-status': status,
    'data-entered': entered || undefined,
    'data-state': collapsible && isOpen ? 'open' : 'closed',
    className: chainOfThoughtStepVariants({ simple: icon === null, entered }),
  };
  if (!collapsible) {
    return (
      <li data-slot='chain-of-thought-step' {...itemProps}>
        {body}
      </li>
    );
  }
  return (
    <Step.Root
      {...itemProps}
      // A consumer `id` lands on the row through the root's `ids`, as the kernel asks.
      ids={id === undefined ? undefined : { trigger: () => id }}
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      {body}
    </Step.Root>
  );
};

ChainOfThoughtStep.displayName = 'ChainOfThoughtStep';
