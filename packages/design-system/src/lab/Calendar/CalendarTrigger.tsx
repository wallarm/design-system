import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useCalendarContext } from './CalendarContext';
import { PopoverTrigger } from './internal/popoverParts';

export interface CalendarTriggerProps
  extends Omit<HTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'id'>,
    TestableProps {
  /** What opens the calendar, usually a `Button`. */
  children: ReactNode;
  /** Default true: the child is the trigger. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Opens and closes the calendar popover. It sits in `div[data-slot=calendar-control]` (Ark's
 * `DatePicker.Control`), which the popover is placed against. Rest props reach the child.
 */
export const CalendarTrigger: FC<CalendarTriggerProps> = ({
  asChild = true,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { setControl } = useCalendarContext();
  const testId = useTestId('trigger', testIdProp);

  return (
    <div ref={setControl} data-slot='calendar-control'>
      <PopoverTrigger {...rest} asChild={asChild} data-testid={testId} />
    </div>
  );
};

CalendarTrigger.displayName = 'CalendarTrigger';
