import type { FC, ReactNode, Ref } from 'react';

import { cn } from '../../../utils/cn';

export interface CalendarFooterControlsProps {
  /** Usually Reset and Apply. */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The footer's buttons, on the right (DS `CalendarFooterControls`). */
export const CalendarFooterControls: FC<CalendarFooterControlsProps> = ({
  ref,
  children,
  className,
}) => (
  <div
    ref={ref}
    data-slot='calendar-footer-controls'
    className={cn('ml-auto flex items-center gap-10', className)}
  >
    {children}
  </div>
);

CalendarFooterControls.displayName = 'CalendarFooterControls';
