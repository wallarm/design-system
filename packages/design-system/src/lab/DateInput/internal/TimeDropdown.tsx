import { type MouseEvent, type ReactElement, useEffect } from 'react';
import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { contentClassNames } from '../../DropdownMenu/DropdownMenuContent';
import { ScrollAreaContent } from '../../ScrollArea/ScrollAreaContent';
import { ScrollAreaCorner } from '../../ScrollArea/ScrollAreaCorner';
import { ScrollAreaRoot } from '../../ScrollArea/ScrollAreaRoot';
import { ScrollAreaScrollbar } from '../../ScrollArea/ScrollAreaScrollbar';
import { ScrollAreaViewport } from '../../ScrollArea/ScrollAreaViewport';
import type { TimeDropdownState } from './useTimeDropdown';

// A press on the list keeps focus on the segment (DS).
const keepFocus = (event: MouseEvent) => event.preventDefault();

export interface TimeDropdownProps extends TestableProps {
  state: TimeDropdownState;
}

/**
 * The DS `TemporalCore/TimeDropdown` look (R170): an inline list under the field, the lab
 * ScrollArea (no tab stop), options as `div[role=option]` out of the Tab order (OB-DI7) whose
 * highlight the focused segment names with `aria-activedescendant` (OB-DI6).
 */
export function TimeDropdown({
  state,
  'data-testid': testId,
}: TimeDropdownProps): ReactElement | null {
  const { open, highlighted, keyboard, listId, options, pick, onMouseMove } = state;
  const highlightedId = highlighted === null ? null : (options[highlighted]?.id ?? null);

  useEffect(() => {
    if (!open || highlightedId === null) return;
    document.getElementById(highlightedId)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, highlightedId]);

  if (!open) return null;

  return (
    <div
      id={listId}
      data-slot='time-dropdown'
      data-testid={testId}
      role='listbox'
      aria-label='Time selection'
      className={cn(
        // dropdownMenuClassNames without its viewport token: the viewport takes `overscroll-none`.
        contentClassNames,
        'absolute left-1/2 -translate-x-1/2 top-full mt-4 z-50',
        'h-240 min-w-full p-0',
      )}
      onMouseDown={keepFocus}
      onMouseMove={onMouseMove}
    >
      <ScrollAreaRoot tabStop={false}>
        {/* Chromium makes a scroller with no focusable child a Tab stop: `-1` keeps Tab on the
            segments (OB-DI7); the list's `mousedown` keeps a click from focusing it. */}
        <ScrollAreaViewport className='overscroll-none' tabIndex={-1}>
          <ScrollAreaContent className='flex flex-col gap-1 p-8'>
            {options.map((option, index) => {
              const isHighlighted = index === highlighted;
              return (
                // biome-ignore lint/a11y/useFocusableInteractive: active-descendant option; the focused segment holds focus (OB-DI7)
                <div
                  key={option.value}
                  id={option.id}
                  data-slot='time-dropdown-option'
                  data-testid={testId && `${testId}--option`}
                  role='option'
                  aria-selected={option.selected}
                  className={cn(
                    dropdownMenuItemVariants({ variant: 'default' }),
                    'gap-4',
                    option.selected && !isHighlighted && 'bg-states-primary-active',
                    isHighlighted && 'bg-states-primary-hover',
                    keyboard && !isHighlighted && 'hover:!bg-transparent focus:!bg-transparent',
                  )}
                  onClick={() => pick(index)}
                >
                  <span className='flex-1 text-left whitespace-nowrap'>{option.label}</span>
                  <div className='size-20 flex items-center justify-center shrink-0 text-icon-primary'>
                    {option.selected && <Check className='size-16' />}
                  </div>
                </div>
              );
            })}
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar />
        <ScrollAreaCorner />
      </ScrollAreaRoot>
    </div>
  );
}
