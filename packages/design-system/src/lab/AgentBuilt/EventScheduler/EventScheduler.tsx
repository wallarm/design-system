import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { schedulerClasses } from './classes';
import { EventSchedulerParts } from './parts';

export type EventSchedulerProps = ComponentProps<typeof EventSchedulerParts.Root>;

export function EventScheduler({ className, ...props }: EventSchedulerProps) {
  return <EventSchedulerParts.Root {...props} className={cn(schedulerClasses, className)} />;
}
