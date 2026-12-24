import type { FC, ReactNode, Ref } from 'react';

import { DatePicker } from '@ark-ui/react';

import { Portal } from '../../lib/portal/Portal';
import { cn } from '../../utils/cn';
import { useLayerZIndexRef } from '../../utils/syncLayerZIndex';

export interface CalendarContentProps {
  /** Content to render inside the calendar popover */
  children: ReactNode;
  /** Additional className for styling */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Content container for the calendar popover.
 * Renders within a Portal with positioning and animation.
 */
export const CalendarContent: FC<CalendarContentProps> = ({ ref, children, className }) => {
  const contentRef = useLayerZIndexRef(ref);

  return (
    <Portal>
      <DatePicker.Positioner>
        <DatePicker.Content
          ref={contentRef}
          className={cn(
            'flex rounded-12 bg-bg-surface-2 shadow-md',
            'border border-border-primary-light',
            // Leveling: layer-aware so a calendar opened inside a nested
            // drawer/dialog stacks above that dialog's positioner — zag sets
            // --layer-index inline on this node when the calendar opens, and
            // popper mirrors the computed z-index into the positioner's
            // --z-index (same mechanism as DropdownMenu/Select/Popover, see
            // DropdownMenu/classes.ts).
            'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
            // Interruptible enter/exit with Presence retention.
            'origin-(--transform-origin) motion-popup',
            className,
          )}
        >
          {children}
        </DatePicker.Content>
      </DatePicker.Positioner>
    </Portal>
  );
};

CalendarContent.displayName = 'CalendarContent';
