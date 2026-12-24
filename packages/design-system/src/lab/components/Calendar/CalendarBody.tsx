import type { FC, ReactNode, Ref } from 'react';

import { cn } from '../../../utils/cn';

export interface CalendarBodyProps {
  /** The input header, the grids and the footer. */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The column beside the presets: input header, grids, footer. */
export const CalendarBody: FC<CalendarBodyProps> = ({ ref, children, className }) => (
  <div ref={ref} data-slot='calendar-body' className={cn('flex flex-col', className)}>
    {children}
  </div>
);

CalendarBody.displayName = 'CalendarBody';
