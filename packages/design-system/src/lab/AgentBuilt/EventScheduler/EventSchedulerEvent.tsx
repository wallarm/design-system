import type { ComponentProps } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { eventClasses, eventTimeClasses, eventTitleClasses } from './classes';
import { formatTime } from './eventSchedulerPrimitive';
import { EventSchedulerParts } from './parts';

export type EventSchedulerEventProps = ComponentProps<typeof EventSchedulerParts.Event> & {
  value: string;
};

/** An event: its title (the children) over its times. Dragged to move; from the keyboard, Space or Enter picks it up and the arrows move it. */
export function EventSchedulerEvent({ className, children, ...props }: EventSchedulerEventProps) {
  const testId = useTestId(`event-${props.value}`);
  const timeTestId = useTestId(`event-${props.value}--time`);
  const time = EventSchedulerParts.useRoot(state => {
    const event = (state.draft ?? state.value).find(item => item.id === props.value);
    return event ? `${formatTime(event.start)} – ${formatTime(event.end)}` : '';
  });
  return (
    <EventSchedulerParts.Event
      data-testid={testId}
      {...props}
      className={cn(eventClasses, className)}
    >
      <TestIdProvider value={testId}>
        {/* `auto`: a title cuts at its own end, also in a right-to-left page. */}
        <span dir='auto' className={eventTitleClasses}>
          {children}
        </span>{' '}
        <EventSchedulerParts.Time data-testid={timeTestId} className={eventTimeClasses}>
          {/* Times read left to right in a right-to-left page too. */}
          <bdi dir='ltr'>{time}</bdi>
        </EventSchedulerParts.Time>
      </TestIdProvider>
    </EventSchedulerParts.Event>
  );
}
