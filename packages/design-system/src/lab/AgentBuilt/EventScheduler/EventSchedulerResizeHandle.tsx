import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { handleClasses } from './classes';
import { EventSchedulerParts } from './parts';

export type EventSchedulerResizeHandleProps = ComponentProps<typeof EventSchedulerParts.Handle>;

/** The event's bottom edge: dragged, it moves the end. Shift, Alt and Up or Down is its keyboard twin. */
export function EventSchedulerResizeHandle({
  className,
  ...props
}: EventSchedulerResizeHandleProps) {
  const testId = useTestId('handle');
  return (
    <EventSchedulerParts.Handle
      data-testid={testId}
      {...props}
      className={cn(handleClasses, className)}
    />
  );
}
