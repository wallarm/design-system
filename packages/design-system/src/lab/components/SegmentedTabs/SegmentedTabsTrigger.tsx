import type { ComponentPropsWithRef, FC } from 'react';
import { TabsTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { segmentedControlItemClassNamesBase } from '../../../components/SegmentedControl/classes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { useTabsContext } from '../Tabs/TabsContext';
import { useSegmentedTabsFullWidth } from './SegmentedTabsContext';

// Copied from components/SegmentedTabs/SegmentedTabsTrigger.tsx (file-private there); it already
// keys on data-slot, data-selected, data-disabled and data-state only.
const segmentedTabsTriggerClasses = cn(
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
  '**:data-[slot=segmented-tabs-trigger-button]:-translate-y-1/2 ',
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
);

export interface SegmentedTabsTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>,
    TestableProps {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
  /** Shows a small brand-colored dot on the tab while it is selected (not with `asChild`: the child is the tab). */
  indicator?: boolean;
}

export const SegmentedTabsTrigger: FC<SegmentedTabsTriggerProps> = ({
  disabled = false,
  indicator = false,
  className,
  children,
  ...props
}) => {
  const { disabled: allDisabled } = useTabsContext();
  const fullWidth = useSegmentedTabsFullWidth();
  const isDisabled = disabled || allDisabled;

  return (
    <TriggerPart
      {...props}
      disabled={isDisabled}
      // Ark renders aria-disabled on every tab; kept so the state attributes match it.
      aria-disabled={isDisabled}
      className={cn(segmentedTabsTriggerClasses, className, fullWidth && 'w-full')}
    >
      {props.asChild ? (
        children
      ) : (
        <>
          {children}
          {indicator && (
            <span
              data-slot='segmented-tabs-indicator'
              className='absolute -right-2 -top-2 hidden size-6 rounded-2 bg-icon-brand [[data-selected]>&]:block'
              aria-hidden='true'
            />
          )}
        </>
      )}
    </TriggerPart>
  );
};

SegmentedTabsTrigger.displayName = 'SegmentedTabsTrigger';
