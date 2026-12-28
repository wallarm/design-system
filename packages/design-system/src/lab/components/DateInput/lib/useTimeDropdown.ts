import { type KeyboardEvent, useState } from 'react';

import {
  dateOf,
  type EditableType,
  type HourCycle,
  type ISOTime,
  type TimeListApi,
  type TimeListOption,
  type TimeListOptions,
  type TimeListState,
  timeList,
  timeParts,
  todayDate,
  withTime,
} from '@wallarm-org/behaviors';
import { type PrimitiveHandle, usePrimitive, useSlotState } from '@wallarm-org/behaviors/react';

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
  onPick: (time: ISOTime) => void;
}

export interface TimeDropdownState {
  /** The behaviors `timeList` instance the list parts render from. */
  handle: PrimitiveHandle<TimeListOptions, TimeListState, TimeListApi>;
  open: boolean;
  /** The highlighted option's time. */
  highlighted: string | null;
  /** The last move was a key: the other options drop their hover look (DS). */
  keyboard: boolean;
  /** On the element around the segment group and the list (DS: the `div.relative`). */
  groupProps: {
    /** Binds the `timeList` control: focus opens, its keys drive the list. */
    ref(el: HTMLElement | null): (() => void) | undefined;
    onKeyDownCapture(event: KeyboardEvent<HTMLElement>): void;
  };
  segmentAria: (type: EditableType) => ReturnType<TimeListApi['anchorAttrs']>;
  options: TimeListOption[];
  onMouseMove: () => void;
}

const TIME_TYPES = new Set<EditableType>(['hour', 'minute', 'second', 'dayPeriod']);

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
 * The DS TimeDropdown (R170) on the behaviors `timeList`: it opens on focus of any segment, closes
 * when focus leaves; open, ↑/↓ move the highlight (wrapping), Enter picks, Escape closes; closed,
 * Enter opens. Kept here, DS's own: ←/→ swallowed while open, and closed, ↑/↓ and digits on a time
 * segment swallowed (OB-DI5 copied). A handled key is `preventDefault`ed, which the kernel segment
 * keydown honours; nothing stops propagation (a layer's Escape reads `defaultPrevented`).
 */
export function useTimeDropdown({
  enabled,
  value,
  step,
  hourCycle,
  focused,
  onPick,
}: TimeDropdownOptions): TimeDropdownState {
  const [keyboard, setKeyboard] = useState(false);
  const options: TimeListOptions = { value, step, hourCycle, disabled: !enabled, onPick };
  const handle = usePrimitive(timeList, options);
  const state = useSlotState(handle, own => own, options);
  const open = state.open && enabled;
  const anchor = handle.api.anchorAttrs(state);

  const onKeyDownCapture = (event: KeyboardEvent<HTMLElement>) => {
    if (!enabled) return;
    const { key } = event;
    if (open) {
      if (key === 'ArrowLeft' || key === 'ArrowRight') event.preventDefault();
      else if (key === 'ArrowUp' || key === 'ArrowDown') setKeyboard(true);
      return;
    }
    const timeSegment = focused !== null && TIME_TYPES.has(focused);
    if (timeSegment && (key === 'ArrowUp' || key === 'ArrowDown' || /^\d$/.test(key))) {
      event.preventDefault();
    }
  };

  return {
    handle,
    open,
    highlighted: state.highlighted,
    keyboard,
    groupProps: {
      ref: el => (el ? handle.api.bindControl(el) : undefined),
      onKeyDownCapture,
    },
    segmentAria: type => (type === focused ? anchor : {}),
    options: handle.api.options(state),
    onMouseMove: () => {
      if (keyboard) setKeyboard(false);
    },
  };
}
