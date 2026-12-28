import type { ReactElement } from 'react';

import { usePart } from '@wallarm-org/behaviors/react';

import {
  dropdownMenuClassNames,
  dropdownMenuItemVariants,
} from '../../../../components/DropdownMenu/classes';
import { Check } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import type { TestableProps } from '../../../../utils/testId';
import { usePresence } from '../../../lib/presence';
import type { TimeDropdownState } from './useTimeDropdown';

export interface TimeDropdownProps extends TestableProps {
  state: TimeDropdownState;
}

interface OptionProps {
  state: TimeDropdownState;
  value: string;
  label: string;
  selected: boolean;
  testId: string | undefined;
}

// One `timeList` option in DS TimeDropdown's look, with DS's highlight classes.
function TimeDropdownOption({ state, value, label, selected, testId }: OptionProps) {
  const { handle, keyboard } = state;
  const isHighlighted = state.highlighted === value;
  return usePart(
    handle,
    'option',
    { value },
    {
      'data-testid': testId && `${testId}--option`,
      className: cn(
        dropdownMenuItemVariants({ variant: 'default' }),
        'gap-4',
        selected && !isHighlighted && 'bg-states-primary-active',
        isHighlighted && 'bg-states-primary-hover',
        keyboard && !isHighlighted && 'hover:!bg-transparent focus:!bg-transparent',
      ),
      children: (
        <>
          <span className='flex-1 text-left whitespace-nowrap tabular-nums'>{label}</span>
          <div className='flex size-20 shrink-0 items-center justify-center text-icon-primary'>
            {selected && <Check className='size-16' />}
          </div>
        </>
      ),
    },
    'div',
    'time-dropdown-option',
  );
}

/**
 * The DS `TemporalCore/TimeDropdown` look (R170) on the behaviors `timeList` parts: an inline list
 * under the field that stays mounted through its exit (DS `Presence`), a scroll-fade list with no
 * tab stop, options as `div[role=option]` out of the Tab order (OB-DI7) whose highlight the focused
 * segment names with `aria-activedescendant` (OB-DI6).
 */
export function TimeDropdown({
  state,
  'data-testid': testId,
}: TimeDropdownProps): ReactElement | null {
  const { handle, options, onMouseMove, open } = state;
  const presence = usePresence(open);
  const list = usePart(
    handle,
    'list',
    {},
    {
      'data-testid': testId,
      'aria-label': 'Time selection',
      'data-state': presence.state,
      keepMounted: 'inert',
      ref: presence.attach,
      className: cn(
        dropdownMenuClassNames,
        'absolute top-full left-1/2 z-50 mt-4 origin-top -translate-x-1/2',
        'h-240 min-w-full p-0',
      ),
      onMouseMove,
      children: (
        // Chromium makes a scroller with no focusable child a Tab stop: `-1` keeps Tab on the
        // segments (OB-DI7); the list's `mousedown` keeps a click from focusing it.
        <div
          tabIndex={-1}
          data-slot='time-dropdown-list'
          className='scrollbar-none flex min-h-0 flex-1 scroll-fade flex-col gap-1 overflow-y-auto overscroll-none p-8 *:shrink-0'
        >
          {options.map(option => (
            <TimeDropdownOption
              key={option.value}
              state={state}
              value={option.value}
              label={option.label}
              selected={option.selected}
              testId={testId}
            />
          ))}
        </div>
      ),
    },
    'div',
    'time-dropdown',
  );
  return presence.mounted ? list : null;
}
