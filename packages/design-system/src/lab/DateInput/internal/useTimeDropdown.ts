import { type FocusEvent, type KeyboardEvent, useId, useState } from 'react';
import {
  dateOf,
  type EditableType,
  type HourCycle,
  type ISOTime,
  timeOptions,
  timeParts,
  todayDate,
  withTime,
} from '@wallarm-org/behaviors';

export interface TimeDropdownOption {
  value: ISOTime;
  label: string;
  id: string;
  selected: boolean;
}

export interface TimeDropdownOptions {
  /** `showTimeDropdown`, and the input has time segments. */
  enabled: boolean;
  /** The committed value: an ISO time or date-time, or `null`. */
  value: string | null;
  /** Minutes between options (`timeStep`), a positive whole number. */
  step: number;
  /** The input's resolved hour cycle (OB-DI4 fix: DS labels default to 24 h). */
  hourCycle: HourCycle;
  /** The focused segment (kernel state), which carries the list's ARIA (OB-DI6). */
  focused: EditableType | null;
  /** The picked option's time; the caller builds the value (`pickedValue`). */
  onPick(time: ISOTime): void;
}

export interface TimeDropdownState {
  open: boolean;
  highlighted: number | null;
  /** The last move was a key: the other options drop their hover look (DS). */
  keyboard: boolean;
  listId: string;
  /** On the element around the segment group and the list (DS: the `div.relative`). */
  groupProps: {
    onFocus(): void;
    onBlur(event: FocusEvent<HTMLElement>): void;
    onKeyDownCapture(event: KeyboardEvent<HTMLElement>): void;
  };
  segmentAria(type: EditableType): {
    'aria-expanded'?: boolean;
    'aria-controls'?: string;
    'aria-activedescendant'?: string;
  };
  options: TimeDropdownOption[];
  pick(index: number): void;
  onMouseMove(): void;
}

const TIME_TYPES = new Set<EditableType>(['hour', 'minute', 'second', 'dayPeriod']);
const pad = (n: number) => String(n).padStart(2, '0');

// DS `TimeDropdown.tsx` formatTime: `14:30`, or `02:30 PM`.
const labelOf = (time: ISOTime, hourCycle: HourCycle) => {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  if (hourCycle === 24) return `${pad(hour)}:${pad(minute)}`;
  return `${pad(hour % 12 || 12)}:${pad(minute)} ${hour >= 12 ? 'PM' : 'AM'}`;
};

// DS `findClosestIndex`: by minutes of the day, seconds ignored, the first on a tie.
const closestIndex = (times: ISOTime[], minutes: number | null) => {
  if (minutes === null) return null;
  let best = 0;
  let bestDiff = Number.POSITIVE_INFINITY;
  times.forEach((time, index) => {
    const [hour = 0, minute = 0] = time.split(':').map(Number);
    const diff = Math.abs(hour * 60 + minute - minutes);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = index;
    }
  });
  return best;
};

/**
 * The value a pick gives (DS `DateInputInternal.tsx:101-121`, OB-DI13 copied): a time alone for a
 * time input; a date-time keeps its date at the picked time, seconds zeroed; an empty or half-typed
 * date-time takes today, read at the pick.
 */
export function pickedValue(dated: boolean, current: string | null, time: ISOTime): string {
  if (!dated) return time;
  const date = current !== null && timeParts(current) ? dateOf(current) : todayDate();
  return withTime(date, { ...(timeParts(time) ?? { hour: 0, minute: 0 }), second: 0 });
}

/**
 * The DS TimeDropdown's state and key capture (R170): open on focus of any segment, closed when
 * focus leaves; open, ↑/↓ move the highlight (wrapping), Enter picks, Escape closes, ←/→ are
 * swallowed; closed, Enter opens, ↑/↓ and digits on a time segment are swallowed (OB-DI5 copied).
 * A handled key is `preventDefault`ed, which the kernel segment keydown honours; nothing stops
 * propagation (a layer's Escape reads `defaultPrevented`).
 */
export function useTimeDropdown({
  enabled,
  value,
  step,
  hourCycle,
  focused,
  onPick,
}: TimeDropdownOptions): TimeDropdownState {
  const listId = useId();
  const [shown, setShown] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  // A highlight moved by a key, kept while the value and step it was moved over stay.
  const [moved, setMoved] = useState<{ key: string; index: number } | null>(null);

  const open = enabled && shown;
  const times = timeOptions(step);
  const parts = value === null ? undefined : timeParts(value);
  const current = parts ? `${pad(parts.hour)}:${pad(parts.minute)}` : null;
  const key = `${value}|${step}`;
  const highlighted =
    moved?.key === key
      ? moved.index
      : closestIndex(times, parts ? parts.hour * 60 + parts.minute : null);
  const options = times.map((time, index) => ({
    value: time,
    label: labelOf(time, hourCycle),
    id: `${listId}-${index}`,
    selected: time === current,
  }));

  const move = (delta: 1 | -1) => {
    const count = times.length;
    const index =
      highlighted === null ? (delta > 0 ? 0 : count - 1) : (highlighted + delta + count) % count;
    setMoved({ key, index });
    setKeyboard(true);
  };
  const pick = (index: number) => {
    const time = times[index];
    setShown(false);
    if (time) onPick(time);
  };

  const onKeyDownCapture = (event: KeyboardEvent<HTMLElement>) => {
    if (!enabled) return;
    const { key: pressed } = event;
    if (open) {
      if (pressed === 'ArrowDown') move(1);
      else if (pressed === 'ArrowUp') move(-1);
      else if (pressed === 'Enter') {
        if (highlighted !== null) pick(highlighted);
      } else if (pressed === 'Escape') setShown(false);
      else if (pressed !== 'ArrowLeft' && pressed !== 'ArrowRight') return;
      event.preventDefault();
      return;
    }
    if (pressed === 'Enter') {
      setShown(true);
      event.preventDefault();
      return;
    }
    const timeSegment = focused !== null && TIME_TYPES.has(focused);
    if (timeSegment && (pressed === 'ArrowUp' || pressed === 'ArrowDown' || /^\d$/.test(pressed))) {
      event.preventDefault();
    }
  };

  return {
    open,
    highlighted,
    keyboard,
    listId,
    groupProps: {
      onFocus: () => {
        if (enabled) setShown(true);
      },
      onBlur: event => {
        const to = event.relatedTarget;
        if (!(to instanceof Node && event.currentTarget.contains(to))) setShown(false);
      },
      onKeyDownCapture,
    },
    segmentAria: type => {
      if (!open || type !== focused) return {};
      return {
        'aria-expanded': true,
        'aria-controls': listId,
        'aria-activedescendant': highlighted === null ? undefined : options[highlighted]?.id,
      };
    },
    options,
    pick,
    onMouseMove: () => {
      if (keyboard) setKeyboard(false);
    },
  };
}
