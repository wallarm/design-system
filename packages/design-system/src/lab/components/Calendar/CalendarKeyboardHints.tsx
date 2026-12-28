import type { FC, Ref } from 'react';

import { Kbd } from '../../../components/Kbd';
import { cn } from '../../../utils/cn';

export interface CalendarKeyboardHintsProps {
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const hintText = 'font-sans text-xs font-medium text-text-secondary';

/** Static hints: arrows to navigate, Enter to select, Esc to close (DS `CalendarKeyboardHints`). */
export const CalendarKeyboardHints: FC<CalendarKeyboardHintsProps> = ({ ref, className }) => (
  <div
    ref={ref}
    data-slot='calendar-keyboard-hints'
    className={cn('flex items-center gap-12', className)}
  >
    <div className='flex items-center gap-4'>
      <div className='flex items-center gap-2'>
        <Kbd size='small'>&larr;</Kbd>
        <Kbd size='small'>&uarr;</Kbd>
        <Kbd size='small'>&darr;</Kbd>
        <Kbd size='small'>&rarr;</Kbd>
      </div>
      <span className={hintText}>to navigate</span>
    </div>
    <div className='flex items-center gap-4'>
      <Kbd size='small'>Enter</Kbd>
      <span className={hintText}>to select</span>
    </div>
    <div className='flex items-center gap-4'>
      <Kbd size='small'>ESC</Kbd>
      <span className={hintText}>to close</span>
    </div>
  </div>
);

CalendarKeyboardHints.displayName = 'CalendarKeyboardHints';
