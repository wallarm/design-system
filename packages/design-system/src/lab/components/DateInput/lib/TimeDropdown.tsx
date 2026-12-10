import type { ReactElement } from 'react';
import { usePart } from '@wallarm-org/behaviors/react';
import { dropdownMenuItemVariants } from '../../../../components/DropdownMenu/classes';
import { Check } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import type { TestableProps } from '../../../../utils/testId';
import { contentClassNames } from '../../DropdownMenu/DropdownMenuContent';
import { ScrollAreaContent } from '../../ScrollArea/ScrollAreaContent';
import { ScrollAreaCorner } from '../../ScrollArea/ScrollAreaCorner';
import { ScrollAreaRoot } from '../../ScrollArea/ScrollAreaRoot';
import { ScrollAreaScrollbar } from '../../ScrollArea/ScrollAreaScrollbar';
import { ScrollAreaViewport } from '../../ScrollArea/ScrollAreaViewport';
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
          <span className='flex-1 text-left whitespace-nowrap'>{label}</span>
          <div className='size-20 flex items-center justify-center shrink-0 text-icon-primary'>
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
 * under the field, the lab ScrollArea (no tab stop), options as `div[role=option]` out of the Tab
 * order (OB-DI7) whose highlight the focused segment names with `aria-activedescendant` (OB-DI6).
 */
export function TimeDropdown({
  state,
  'data-testid': testId,
}: TimeDropdownProps): ReactElement | null {
  const { handle, options, onMouseMove } = state;
  return usePart(
    handle,
    'list',
    {},
    {
      'data-testid': testId,
      'aria-label': 'Time selection',
      className: cn(
        // dropdownMenuClassNames without its viewport token: the viewport takes `overscroll-none`.
        contentClassNames,
        'absolute left-1/2 -translate-x-1/2 top-full mt-4 z-50',
        'h-240 min-w-full p-0',
      ),
      onMouseMove,
      children: (
        <ScrollAreaRoot tabStop={false}>
          {/* Chromium makes a scroller with no focusable child a Tab stop: `-1` keeps Tab on the
              segments (OB-DI7); the list's `mousedown` keeps a click from focusing it. */}
          <ScrollAreaViewport className='overscroll-none' tabIndex={-1}>
            <ScrollAreaContent className='flex flex-col gap-1 p-8'>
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
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar />
          <ScrollAreaCorner />
        </ScrollAreaRoot>
      ),
    },
    'div',
    'time-dropdown',
  );
}
