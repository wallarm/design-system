import { createContext, type RefObject, useContext } from 'react';

import type { CalendarApi } from '@wallarm-org/behaviors';

import type { CalendarMode, CalendarOpenChangeReason } from './Calendar';

/** Lab-internal: what the parts of one Calendar share. Not the removed DS `CalendarContextValue`. */
export interface CalendarContextValue {
  /** The kernel calendar api (`setValue`, `goToToday`, `clear`, `gridState`, …). */
  api: CalendarApi;
  mode: CalendarMode;
  readOnly: boolean;
  showTime: boolean;
  /** Today as last read (connect, open, focus in a grid); display only, handlers call `todayDate()`. */
  today: string | null;
  /** The popover content while it is in the page, else the root div. */
  containerRef: RefObject<HTMLElement | null>;
  /** Closes the popover; nothing happens inline (no `CalendarContent`). */
  close: (reason: CalendarOpenChangeReason) => void;
  /** `CalendarTrigger`'s control div: the popover anchor. */
  setControl: (el: HTMLElement | null) => void;
  /** `CalendarContent`'s ref: it is the container while it is in the page. */
  setContent: (el: HTMLElement | null) => (() => void) | undefined;
  /** `CalendarContent` counts itself while mounted (open or not): without one the calendar is inline. */
  registerContent: () => () => void;
}

export const CalendarContext = createContext<CalendarContextValue | null>(null);

export function useCalendarContext(): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (!context) throw new Error('Calendar parts must be inside <Calendar>.');
  return context;
}
