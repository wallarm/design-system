import { type FC, type ReactNode, type Ref, useEffect } from 'react';

import { Portal, useMergedRef } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { useCalendarContext } from './CalendarContext';
import { PopoverContent, PopoverPositioner } from './lib/popoverParts';

export interface CalendarContentProps {
  /** The calendar body, presets and the rest. */
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The popover: portaled with its positioner, in the page only while open. */
export const CalendarContent: FC<CalendarContentProps> = ({ ref, children, className }) => {
  const { setContent, registerContent } = useCalendarContext();
  useEffect(registerContent, [registerContent]);
  const testId = useTestId('content');
  const container = usePortalContainer();
  const merged = useMergedRef<HTMLDivElement>(ref, setContent);
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <PopoverPositioner>
        <PopoverContent
          ref={merged}
          aria-label='Calendar'
          data-testid={testId}
          className={cn(
            'flex rounded-12 bg-bg-surface-2 shadow-md',
            'border border-border-primary-light',
            // Leveling: the kernel layer sets --layer-index on this node (components/Calendar).
            'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
            // Animation (same as DropdownMenu/Popover)
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            className,
          )}
        >
          {children}
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  );
};

CalendarContent.displayName = 'CalendarContent';
