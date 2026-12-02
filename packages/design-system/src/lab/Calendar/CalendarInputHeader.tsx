import {
  type FC,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  useRef,
  useState,
} from 'react';
import { dateOf, type CalendarRangeValue as KernelRange } from '@wallarm-org/behaviors';
import { useCalendarState } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { DateInput, type DateInputValueChangeDetails } from '../DateInput';
import type { CalendarValueChangeReason } from './Calendar';
import { useCalendarContext } from './CalendarContext';

export interface CalendarInputHeaderProps extends HTMLAttributes<HTMLDivElement>, TestableProps {}

type Which = 'single' | 'start' | 'end';

// The two ends of the range as they would be after an edit of one of them (DS
// `CalendarInputHeader.tsx:97-133`): a lone date is a start; null when both are empty.
function rangeAfter(
  value: KernelRange | null,
  which: 'start' | 'end',
  next: string | null,
): KernelRange | null | 'refused' {
  const start = which === 'start' ? next : (value?.[0] ?? null);
  const end = which === 'end' ? next : (value?.[1] ?? null);
  if (start !== null && end !== null) {
    // DS guard (`Calendar.tsx:186-198`): an end before the start is not written.
    return dateOf(end) < dateOf(start) ? 'refused' : [start, end];
  }
  const lone = start ?? end;
  return lone === null ? null : [lone, null];
}

/**
 * Lab DateInputs above the grids: one (single; with `showTime` to the minute, with the time list),
 * or a start and an end with `→` between (range). An edit goes through the calendar's own write
 * path (clamped, the view kept while it shows the start) with the DateInput's reason. A field left
 * half typed writes nothing: the calendar keeps its value until the field is finished, cleared, or
 * left empty.
 */
export const CalendarInputHeader: FC<CalendarInputHeaderProps> = ({
  className,
  'data-testid': testIdProp,
  onKeyDown,
  ...rest
}) => {
  const { api, mode, readOnly, showTime } = useCalendarContext();
  const value = useCalendarState((_state, instance) => instance.value) ?? null;
  const singleId = useTestId('input');
  const startId = useTestId('start-input');
  const endId = useTestId('end-input');
  const headerRef = useRef<HTMLDivElement>(null);
  // The field that was left half typed: it shows empty (its own partial) until it is left.
  const [held, setHeld] = useState<Which | null>(null);

  const handleChange =
    (which: Which) => (next: string | null, details: DateInputValueChangeDetails) => {
      // The lab DateInput emits null when a segment of a value empties (R169); DS never did, so a
      // half-typed field writes nothing while the user is still in it.
      const editing = headerRef.current?.contains(document.activeElement) ?? false;
      if (next === null && details.reason === 'input-change' && editing) {
        setHeld(which);
        return;
      }
      setHeld(null);
      // The DateInput reasons are a subset of the calendar's (no form `reset` here).
      write(which, next, details.reason as CalendarValueChangeReason);
    };
  const write = (which: Which, next: string | null, reason: CalendarValueChangeReason) => {
    if (which === 'single') {
      api.setValue(next, reason);
      return;
    }
    const after = rangeAfter(value as KernelRange | null, which, next);
    if (after !== 'refused') api.setValue(after, reason);
  };
  // Leaving a held field: emptied in full, it clears (DS: react-aria emits null once every segment
  // is empty); left half typed, the calendar value shows again.
  const handleBlur = (which: Which) => (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (held !== which) return;
    setHeld(null);
    const segments = [...event.currentTarget.querySelectorAll('[data-segment]')];
    if (segments.every(el => el.hasAttribute('data-placeholder')))
      write(which, null, 'input-change');
  };
  // Keys typed in the fields stay here (DS); the preset shortcuts skip the header themselves, as
  // this synthetic stop runs after their native listener.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    event.stopPropagation();
  };

  const range = mode === 'range' ? ((value as KernelRange | null) ?? null) : null;
  const shown = (which: Which, own: string | null) => (held === which ? null : own);

  return (
    <div
      {...rest}
      ref={headerRef}
      data-slot='calendar-input-header'
      data-testid={testIdProp}
      className={cn('flex flex-1 items-center', 'pt-20 pb-4 px-20', className)}
    >
      {mode === 'range' ? (
        <div className='relative flex flex-1 items-center gap-4' onKeyDown={handleKeyDown}>
          <DateInput
            data-testid={startId}
            value={shown('start', range?.[0] ?? null)}
            onValueChange={handleChange('start')}
            onBlur={handleBlur('start')}
            readOnly={readOnly}
            granularity='day'
            showIcon={false}
          />
          <span
            className='flex items-center justify-center shrink-0 basis-20 font-sans text-sm leading-sm text-text-secondary'
            aria-hidden='true'
          >
            →
          </span>
          <DateInput
            data-testid={endId}
            value={shown('end', range?.[1] ?? null)}
            onValueChange={handleChange('end')}
            onBlur={handleBlur('end')}
            readOnly={readOnly}
            granularity='day'
            showIcon={false}
          />
        </div>
      ) : (
        <div className='flex flex-1' onKeyDown={handleKeyDown}>
          <DateInput
            data-testid={singleId}
            value={shown('single', (value as string | null) ?? null)}
            onValueChange={handleChange('single')}
            onBlur={handleBlur('single')}
            readOnly={readOnly}
            granularity={showTime ? 'minute' : 'day'}
            showTimeDropdown={showTime}
            showIcon={false}
          />
        </div>
      )}
    </div>
  );
};

CalendarInputHeader.displayName = 'CalendarInputHeader';
