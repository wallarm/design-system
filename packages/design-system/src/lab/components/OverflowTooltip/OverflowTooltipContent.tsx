import type { ReactNode } from 'react';

import { cn } from '../../../utils/cn';
import { TooltipContent } from '../Tooltip';

export interface OverflowTooltipContentProps {
  children: ReactNode;
  className?: string;
  maxWidth?: number;
}

/** The full value; components/OverflowTooltipContent on the lab TooltipContent. */
export const OverflowTooltipContent = ({
  children,
  className,
  maxWidth = 400,
}: OverflowTooltipContentProps) => (
  <TooltipContent
    className={cn('wrap-break-word whitespace-normal', className)}
    // The DS prop is a number of pixels, so it stays an inline style, as in the DS.
    style={{ maxWidth }}
  >
    {children}
  </TooltipContent>
);

OverflowTooltipContent.displayName = 'OverflowTooltipContent';
