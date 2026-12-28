import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { axisClasses, hourClasses } from './classes';
import { formatTime } from './eventSchedulerPrimitive';
import { EventSchedulerParts } from './parts';

export type EventSchedulerTimeAxisProps = Omit<
  ComponentProps<typeof EventSchedulerParts.Axis>,
  'children'
>;

function Hour({ hour }: { hour: number }) {
  return (
    <EventSchedulerParts.Hour
      value={String(hour)}
      data-testid={useTestId(`hour-${hour}`)}
      className={hourClasses}
    >
      {formatTime(hour * 60)}
    </EventSchedulerParts.Hour>
  );
}

/** The hour labels beside the days, one per hour row. */
export function EventSchedulerTimeAxis({ className, ...props }: EventSchedulerTimeAxisProps) {
  const testId = useTestId('axis');
  const hours = EventSchedulerParts.useRoot(state => `${state.startHour}-${state.endHour}`) ?? '';
  const [from = 0, to = 0] = hours.split('-').map(Number);
  const list = Array.from({ length: Math.max(to - from, 0) }, (_, at) => from + at);
  return (
    <EventSchedulerParts.Axis
      data-testid={testId}
      {...props}
      className={cn(axisClasses, className)}
    >
      {list.map(hour => (
        <Hour key={hour} hour={hour} />
      ))}
    </EventSchedulerParts.Axis>
  );
}
