import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { handleClasses } from './classes';
import { EventSchedulerParts } from './parts';

export type EventSchedulerResizeHandleProps = ComponentProps<typeof EventSchedulerParts.Handle>;

/** The event's bottom edge: dragged, it moves the end. Its keyboard twin is Shift with Up or Down on a picked-up event, or with Alt at once. */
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
