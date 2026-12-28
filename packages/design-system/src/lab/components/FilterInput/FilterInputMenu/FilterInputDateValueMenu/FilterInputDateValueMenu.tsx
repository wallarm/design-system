import { type FC, type KeyboardEvent, type RefObject, useRef, useState } from 'react';

import { cn } from '../../../../../utils/cn';
import { mergeRefs } from '../../../../../utils/mergeRefs';
import {
  Calendar,
  CalendarApplyButton,
  CalendarBody,
  CalendarFooter,
  CalendarFooterControls,
  CalendarGrids,
  CalendarInputHeader,
  CalendarPresets,
  type CalendarRangeValue,
  CalendarResetButton,
} from '../../../Calendar';
import {
  DropdownMenu,
  DropdownMenuContent,
  type DropdownMenuOpenChangeDetails,
} from '../../../DropdownMenu';
import { type FilterInputMenuPositioning, toKernelPositioning, vetoMenuHandoff } from '../../lib';
import { useFilterInputMenuMotion } from '../menuMotion';
import { tryParseDateValue } from './utils';

export interface FilterInputDateValueMenuProps {
  open: boolean;
  onSelect: (value: string) => void;
  onRangeSelect?: (from: string, to: string) => void;
  onOpenChange?: (open: boolean) => void;
  onEscape?: () => void;
  /** DS's Ark shape (`{ placement, gutter, getAnchorRect }`), mapped to the kernel's. */
  positioning?: FilterInputMenuPositioning;
  /** Enable range selection in the calendar (for "between" operator) */
  range?: boolean;
  /** ISO date string for the initially selected date in the calendar */
  initialValue?: string;
  /** [from, to] ISO date strings for range editing (between operator) */
  initialRangeValue?: [string, string];
  /** Live text from chip inline edit — calendar navigates to valid dates */
  filterText?: string;
  /** Ref to the menu content element — shared across menus for focus management */
  menuRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}

/**
 * DS `FilterInputDateValueMenu` on the lab DropdownMenu and an inline lab Calendar (R176). The menu
 * owns the pending value (controlled `value`), so Apply reads it without a context hook. Internal part
 * of the lab FilterInput twin.
 */
export const FilterInputDateValueMenu: FC<FilterInputDateValueMenuProps> = ({
  open,
  onSelect,
  onRangeSelect,
  onOpenChange,
  onEscape,
  positioning,
  range = false,
  initialValue,
  initialRangeValue,
  filterText,
  menuRef,
  className,
}) => {
  const motion = useFilterInputMenuMotion('value');
  const contentRef = useRef<HTMLDivElement>(null);
  const handleOpenChange = (next: boolean, details: DropdownMenuOpenChangeDetails) => {
    // Escape inside the content is the content's (below), as DS stopped it before Ark's menu saw
    // it; Escape elsewhere (the FilterInput input) closes, as Ark's dismissable layer. A dismiss
    // from another FilterInput menu is a hand-off: DS `onRequestDismiss={keepOpenOnMenuHandoff}`.
    const target = details.event?.target;
    const ownEscape =
      details.reason === 'escape-key' &&
      target instanceof Node &&
      contentRef.current?.contains(target) === true;
    if (!next && ownEscape) {
      details.cancel();
      return;
    }
    if (!vetoMenuHandoff(next, details)) onOpenChange?.(next);
  };

  const kernel = toKernelPositioning(positioning);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    if (onEscape) onEscape();
    else onOpenChange?.(false);
  };

  // DS remounted the calendar on every new initial value (`key`); here that also resets `pending`.
  const initialKey = initialRangeValue
    ? `${initialRangeValue[0]}_${initialRangeValue[1]}`
    : initialValue;

  return (
    <DropdownMenu
      open={open}
      onOpenChange={handleOpenChange}
      closeOnSelect={false}
      positioning={kernel.positioning}
      anchor={kernel.anchor}
    >
      <DropdownMenuContent
        ref={mergeRefs(menuRef, contentRef)}
        className={cn('w-fit', motion.className, className)}
        data-motion-handoff={motion['data-motion-handoff']}
        data-filter-input-menu='true'
        onKeyDown={handleKeyDown}
      >
        <DateValueCalendar
          key={initialKey}
          range={range}
          initialValue={initialValue}
          initialRangeValue={initialRangeValue}
          filterText={filterText}
          onSelect={onSelect}
          onRangeSelect={onRangeSelect}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

FilterInputDateValueMenu.displayName = 'FilterInputDateValueMenu';

type DateValueCalendarProps = Pick<
  FilterInputDateValueMenuProps,
  'range' | 'initialValue' | 'initialRangeValue' | 'filterText' | 'onSelect' | 'onRangeSelect'
>;

// The inline calendar and its pending value, remounted (as DS) when the initial value changes.
const DateValueCalendar: FC<DateValueCalendarProps> = ({
  range,
  initialValue,
  initialRangeValue,
  filterText,
  onSelect,
  onRangeSelect,
}) => {
  const parsedInitial = tryParseDateValue(initialValue);
  const parsedFrom = tryParseDateValue(initialRangeValue?.[0]);
  const parsedTo = tryParseDateValue(initialRangeValue?.[1]);
  const [pendingDate, setPendingDate] = useState<string | null>(parsedInitial ?? null);
  const [pendingRange, setPendingRange] = useState<CalendarRangeValue | null>(() => {
    if (parsedFrom && parsedTo) return [parsedFrom, parsedTo];
    return parsedInitial ? [parsedInitial, null] : null;
  });
  // Where the view starts (OB-F1 fix: DS froze the view on a controlled `focusedValue`). The typed
  // text moves it by remounting the grid on its month; the pending value lives above, so it stays.
  const focused = tryParseDateValue(filterText) ?? parsedFrom ?? parsedInitial;
  const month = focused?.slice(0, 7);

  const handleDateChange = (value: string | null) => setPendingDate(value);
  const handleRangeChange = (value: CalendarRangeValue | null) => setPendingRange(value);
  const handleApply = () => {
    if (range) {
      const [from, to] = pendingRange ?? [];
      if (onRangeSelect && from && to) onRangeSelect(from, to);
    } else if (pendingDate) onSelect(pendingDate);
  };
  const complete = range ? Boolean(pendingRange?.[1]) : pendingDate !== null;

  const parts = (
    <div className='flex'>
      {/* The DS menu content's `[&_[data-part=viewport]]:overscroll-none` reaches this nested viewport too. */}
      <CalendarPresets className='[&_[data-slot=scroll-area-viewport]]:overscroll-none' />
      <CalendarBody>
        <CalendarInputHeader />
        <CalendarGrids />
        <CalendarFooter>
          <CalendarFooterControls>
            <CalendarResetButton />
            <CalendarApplyButton disabled={!complete} onClick={handleApply} />
          </CalendarFooterControls>
        </CalendarFooter>
      </CalendarBody>
    </div>
  );

  return range ? (
    <Calendar
      key={month}
      mode='range'
      value={pendingRange}
      onValueChange={handleRangeChange}
      defaultMonth={month}
      open
      closeOnSelect={false}
    >
      {parts}
    </Calendar>
  ) : (
    <Calendar
      key={month}
      value={pendingDate}
      onValueChange={handleDateChange}
      defaultMonth={month}
      open
      closeOnSelect={false}
    >
      {parts}
    </Calendar>
  );
};
