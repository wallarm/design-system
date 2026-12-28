import type { ComponentProps, ReactNode } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { dayClasses, headingClasses, laneClasses } from './classes';
import type { SchedulerEvent } from './eventSchedulerPrimitive';
import { EventSchedulerParts } from './parts';

export type EventSchedulerDayProps = Omit<
  ComponentProps<typeof EventSchedulerParts.Day>,
  'children' | 'value'
> & {
  /** The day's key, which events name in `day`. */
  value: string;
  /** The day's heading, like "Mon 9". */
  label: ReactNode;
  /** Renders the day's events, the ones a drag would leave here while it runs. */
  children: (events: SchedulerEvent[]) => ReactNode;
};

/** One day column: its heading over its hour rows, with its events placed by time. */
export function EventSchedulerDay({
  value,
  label,
  children,
  className,
  ...props
}: EventSchedulerDayProps) {
  const testId = useTestId(`day-${value}`);
  const headingTestId = useTestId(`day-${value}--heading`);
  const laneTestId = useTestId(`day-${value}--lane`);
  const all = EventSchedulerParts.useRoot(state => state.draft ?? state.value) ?? [];
  const events = all.filter(event => event.day === value);
  return (
    <EventSchedulerParts.Day
      value={value}
      data-testid={testId}
      {...props}
      className={cn(dayClasses, className)}
    >
      <EventSchedulerParts.Heading
        value={value}
        data-testid={headingTestId}
        className={headingClasses}
      >
        {label}
      </EventSchedulerParts.Heading>
      <EventSchedulerParts.Lane value={value} data-testid={laneTestId} className={laneClasses}>
        {children(events)}
      </EventSchedulerParts.Lane>
    </EventSchedulerParts.Day>
  );
}
