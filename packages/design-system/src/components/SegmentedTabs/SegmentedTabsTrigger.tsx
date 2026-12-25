import type { ButtonHTMLAttributes, FC, ReactNode } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useOverflowListMeasuring } from '../OverflowList/OverflowListContext';
import { segmentedControlItemClassNamesBase } from '../SegmentedControl';

type SegmentedTabsTriggerNativeProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'children'
>;

export interface SegmentedTabsTriggerProps extends SegmentedTabsTriggerNativeProps, TestableProps {
  children: ReactNode;
  value: string;
  asChild?: boolean;
  /** Show a small brand-colored dot indicator next to the tab label */
  indicator?: boolean;
}

export const SegmentedTabsTrigger: FC<SegmentedTabsTriggerProps> = ({
  children,
  value,
  disabled = false,
  asChild = false,
  indicator = false,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('trigger', testIdProp);
  const indicatorTestId = useTestId('trigger-indicator');
  const measuring = useOverflowListMeasuring();

  // `OverflowList` measures a copy of every trigger inside the same list. A real trigger there
  // is a second tab with the same value, and the indicator follows that hidden copy.
  if (measuring) {
    return <span className={cn(segmentedControlItemClassNamesBase, className)}>{children}</span>;
  }

  return (
    <ArkUiTabs.Trigger
      {...rest}
      data-testid={testId}
      className={cn(
        segmentedControlItemClassNamesBase,
        'group z-1',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:px-20',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:overflow-visible',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:absolute',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:right-0',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:w-32',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:h-24',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:rounded-r-8',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:transition-opacity',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:duration-fade',
        'motion-reduce:[&:has([data-slot=segmented-tabs-trigger-button])]:before:transition-none',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:opacity-0',
        '[&:has([data-slot=segmented-tabs-trigger-button]):hover]:before:opacity-100',
        '[&:has([data-slot=segmented-tabs-trigger-button]):active]:before:opacity-100',
        '[&:has([data-slot=segmented-tabs-trigger-button][data-state=open])]:before:opacity-100',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:bg-linear-to-r',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:from-transparent',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:to-20%',
        '[&:has([data-slot=segmented-tabs-trigger-button])]:before:to-bg-primary',
        '[[data-selected]:has([data-slot=segmented-tabs-trigger-button])]:before:to-bg-surface-3',
        '[&:has([data-slot=segmented-tabs-trigger-button][data-state=open])]:before:to-bg-primary',
        '[[data-selected]:has([data-slot=segmented-tabs-trigger-button][data-state=open])]:before:to-bg-surface-3',

        // segmented tabs trigger button
        '**:data-[slot=segmented-tabs-trigger-button]:absolute',
        '**:data-[slot=segmented-tabs-trigger-button]:right-2',
        '**:data-[slot=segmented-tabs-trigger-button]:top-1/2',
        '**:data-[slot=segmented-tabs-trigger-button]:-translate-y-1/2',
        '**:data-[slot=segmented-tabs-trigger-button]:z-1',
        '**:data-[slot=segmented-tabs-trigger-button]:overflow-visible',
        '**:data-[slot=segmented-tabs-trigger-button]:opacity-0',

        // Dropdown
        '**:data-[slot=segmented-tabs-trigger-button]:data-[state=open]:opacity-100',

        // hover text (unselected + enabled)
        'not-data-disabled:not-data-selected:hover:text-text-primary',

        // show trigger button
        'hover:[&:not([data-disabled])_[data-slot=segmented-tabs-trigger-button]]:opacity-100',

        // selected text
        'data-selected:text-text-primary',
        className,
      )}
      value={value}
      disabled={disabled}
      asChild={asChild}
    >
      {children}
      <span
        data-slot='segmented-tabs-indicator'
        data-testid={indicatorTestId}
        className={cn(
          'pointer-events-none absolute -top-2 -right-2 size-6 rounded-2 bg-icon-brand opacity-0',
          'transition-opacity duration-fade motion-reduce:transition-none',
          indicator && '[[data-selected]>&]:opacity-100',
        )}
        aria-hidden='true'
      />
    </ArkUiTabs.Trigger>
  );
};

SegmentedTabsTrigger.displayName = 'SegmentedTabsTrigger';
