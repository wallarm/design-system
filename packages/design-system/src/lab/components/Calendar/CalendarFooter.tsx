import type { FC, ReactNode, Ref } from 'react';

import { cn } from '../../../utils/cn';

export interface CalendarFooterProps {
  /** Keyboard hints, Reset, Apply. */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The row under the grids (DS `CalendarFooter`). */
export const CalendarFooter: FC<CalendarFooterProps> = ({ ref, children, className }) => (
  <div
    ref={ref}
    data-slot='calendar-footer'
    className={cn(
      'flex items-center justify-between',
      'h-48 px-12',
      'border-t border-border-primary-light',
      className,
    )}
  >
    {children}
  </div>
);

CalendarFooter.displayName = 'CalendarFooter';
