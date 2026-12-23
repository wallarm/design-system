import { type FC, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import {
  type CalendarOptions,
  type CalendarValue,
  type ChangeDetails,
  isISODate,
  isISOMonth,
  isISOTime,
  type PopoverReason,
} from '@wallarm-org/behaviors';
import { CalendarRoot, useCalendarState } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { CalendarContext, type CalendarContextValue } from './CalendarContext';
import { PopoverRoot, usePopoverState } from './lib/popoverParts';

export type CalendarMode = 'single' | 'range';
/** A range: its end is `null` while it is being picked. */
export type CalendarRangeValue = [start: string, end: string | null];
/** Why the value changes; the input header forwards its DateInput reason. */
export type CalendarValueChangeReason =
  | 'item-press'
  | 'preset-press'
  | 'shortcut'
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'clear-press'
  /** An agent's `setValue`. */
  | 'imperative';
export type CalendarOpenChangeReason =
  | 'trigger-press'
  | 'item-press'
  | 'action'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close'
  /** An agent closing it. */
  | 'imperative';
export type CalendarMonthChangeReason =
  | 'previous-press'
  | 'next-press'
  | 'list-navigation'
  | 'action'
  | 'preset-press'
  | 'input-change'
  /** An agent's `setMonth`. */
  | 'imperative';
export type CalendarValueChangeDetails = ChangeDetails<CalendarValueChangeReason>;
export type CalendarOpenChangeDetails = ChangeDetails<CalendarOpenChangeReason>;
export type CalendarMonthChangeDetails = ChangeDetails<CalendarMonthChangeReason>;

interface CalendarBaseProps extends TestableProps {
  children: ReactNode;
  /** The first visible month, `'YYYY-MM'`. Default: the value's, else today's. */
  month?: string;
  defaultMonth?: string;
  /** Called before the change; `details.cancel()` keeps the month. */
  onMonthChange?: (month: string, details: CalendarMonthChangeDetails) => void;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps it open or closed. */
  onOpenChange?: (open: boolean, details: CalendarOpenChangeDetails) => void;
  /** The first date that can be picked, `'YYYY-MM-DD'`. */
  min?: string;
  max?: string;
  /** Dates that can't be picked (they stay focusable); gets `'YYYY-MM-DD'`. */
  isDateUnavailable?: (date: string) => boolean;
  /** Close once a date or a range's end is picked. Default true. */
  closeOnSelect?: boolean;
  /** Display only: no day can be focused or picked, the arrows hide. */
  readOnly?: boolean;
}

export interface CalendarSingleProps extends CalendarBaseProps {
  mode?: 'single';
  /** The value is `'YYYY-MM-DDTHH:mm'`, and a pick keeps the time. */
  showTime?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  /** After every pick; `details.cancel()` keeps the value. */
  onValueChange?: (value: string | null, details: CalendarValueChangeDetails) => void;
}

export interface CalendarRangeProps extends CalendarBaseProps {
  mode: 'range';
  value?: CalendarRangeValue | null;
  defaultValue?: CalendarRangeValue | null;
  /** After every pick, the start's `[start, null]` too; `details.cancel()` keeps the value. */
  onValueChange?: (value: CalendarRangeValue | null, details: CalendarValueChangeDetails) => void;
  /** Whether a range may span unavailable dates. Default true. */
  allowUnavailable?: boolean;
}

export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

type FrameProps = Omit<
  CalendarBaseProps,
  'open' | 'defaultOpen' | 'onOpenChange' | 'data-testid'
> & {
  mode?: CalendarMode;
  showTime?: boolean;
  allowUnavailable?: boolean;
  value?: CalendarValue;
  defaultValue?: CalendarValue;
  onValueChange?: CalendarOptions['onValueChange'];
  setControl: (el: HTMLElement | null) => void;
};

const warned = new Set<string>();
/** One console warning per message (dev only): a bad consumer value is dropped, never thrown on. */
const warnOnce = (message: string) => {
  if (process.env.NODE_ENV === 'production' || warned.has(message)) return;
  warned.add(message);
  // biome-ignore lint/suspicious/noConsole: dev-only guard for a consumer value the kernel would throw on
  console.warn(`[Calendar] ${message}`);
};

const isDay = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const [date, time, extra] = value.split('T');
  return extra === undefined && isISODate(date) && (time === undefined || isISOTime(time));
};
const isValue = (mode: CalendarMode, value: unknown): value is CalendarValue =>
  mode === 'single'
    ? isDay(value)
    : Array.isArray(value) &&
      value.length === 2 &&
      isDay(value[0]) &&
      (value[1] === null || isDay(value[1]));

/**
 * Calendar on the behaviors `calendar` and `popover` primitives, styled as `components/Calendar`:
 * a root `div[data-slot=calendar]` holding the trigger and, in a popover, the grids.
 * Values are ISO strings (`'2026-07-08'`, a range `['2026-07-08', '2026-07-12']`).
 */
export const Calendar: FC<CalendarProps> = props => {
  const { open, defaultOpen, onOpenChange, 'data-testid': testId, ...rest } = props;
  const [control, setControl] = useState<HTMLElement | null>(null);
  const handleOpenChange = (next: boolean, details: ChangeDetails<PopoverReason>) => {
    // A calendar has no close part and the kernel sends no `back`: neither reason comes.
    if (details.reason === 'close-press' || details.reason === 'back') return;
    onOpenChange?.(next, details);
  };
  // The kernel's value is either shape; each mode's handler gets its own.
  const handleValueChange = (
    next: CalendarValue,
    details: ChangeDetails<CalendarValueChangeReason>,
  ) => {
    if (rest.mode === 'range') {
      if (next === null || Array.isArray(next)) rest.onValueChange?.(next, details);
    } else if (next === null || typeof next === 'string') rest.onValueChange?.(next, details);
  };
  const tree = (
    <PopoverRoot
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange && handleOpenChange}
      anchor={control}
    >
      <CalendarFrame
        {...rest}
        onValueChange={rest.onValueChange && handleValueChange}
        setControl={setControl}
      />
    </PopoverRoot>
  );
  // Only an own test id starts a cascade, so a nested DateInput keeps an ambient base.
  return testId === undefined ? tree : <TestIdProvider value={testId}>{tree}</TestIdProvider>;
};

Calendar.displayName = 'Calendar';

// The kernel root, under the popover root so a pick can close it.
const CalendarFrame: FC<FrameProps> = ({
  children,
  setControl,
  mode = 'single',
  showTime = false,
  value,
  defaultValue,
  onValueChange,
  month,
  defaultMonth,
  onMonthChange,
  min,
  max,
  isDateUnavailable,
  allowUnavailable,
  closeOnSelect = true,
  readOnly = false,
}) => {
  const popover = usePopoverState((_state, api) => api);
  const open = usePopoverState(state => state.open) ?? false;
  const rootRef = useRef<HTMLElement | null>(null);
  // The content while it is in the page, else the root div.
  const containerRef = useRef<HTMLElement | null>(null);
  const setRoot = (el: HTMLElement | null) => {
    rootRef.current = el;
    if (containerRef.current === null) containerRef.current = el;
  };
  const setContent = (el: HTMLElement | null) => {
    if (!el) return undefined;
    containerRef.current = el;
    return () => {
      containerRef.current = rootRef.current;
    };
  };

  const problems: string[] = [];
  const check = <T,>(prop: string, given: T, valid: (v: T) => boolean, what: string) => {
    if (given === undefined || given === null || valid(given)) return given;
    problems.push(`${prop} ${JSON.stringify(given)} is not ${what}; it is ignored.`);
    return undefined;
  };
  const valueWhat = mode === 'single' ? 'an ISO date' : 'an ISO date range [start, end | null]';
  const isModeValue = (v: unknown) => isValue(mode, v);
  // An invalid value reads as nothing selected (null), not as uncontrolled.
  const safeValue =
    value === undefined ? undefined : (check('value', value, isModeValue, valueWhat) ?? null);
  const safeDefault = check('defaultValue', defaultValue, isModeValue, valueWhat);
  const safeMonth = check('month', month, isISOMonth, "a 'YYYY-MM' month");
  const safeDefaultMonth = check('defaultMonth', defaultMonth, isISOMonth, "a 'YYYY-MM' month");
  const safeMin = check('min', min, isISODate, 'an ISO date');
  const safeMax = check('max', max, isISODate, 'an ISO date');
  const problemKey = problems.join('\n');
  useEffect(() => {
    if (problemKey) for (const problem of problemKey.split('\n')) warnOnce(problem);
  }, [problemKey]);

  // Mounted CalendarContents; none is the inline mode, where nothing opens or closes.
  const contents = useRef(0);
  const registerContent = () => {
    contents.current += 1;
    return () => {
      contents.current -= 1;
    };
  };
  const close = (reason: CalendarOpenChangeReason) => {
    if (contents.current > 0) popover?.setOpen(false, reason);
  };
  const picked = closeOnSelect ? () => close('item-press') : undefined;

  return (
    <CalendarRoot
      ref={setRoot}
      mode={mode}
      months={mode === 'range' ? 2 : 1}
      weekStartsOn={0}
      locale='en-US'
      fixedWeeks={false}
      allowUnavailable={mode === 'range' ? (allowUnavailable ?? true) : undefined}
      unavailable={isDateUnavailable}
      readOnly={readOnly}
      min={safeMin}
      max={safeMax}
      value={safeValue}
      defaultValue={safeDefault}
      onValueChange={onValueChange}
      month={safeMonth}
      defaultMonth={safeDefaultMonth}
      onMonthChange={onMonthChange}
      timed={mode === 'single' && showTime}
      picked={picked}
      data-state={open ? 'open' : 'closed'}
    >
      <CalendarBridge
        open={open}
        mode={mode}
        readOnly={readOnly}
        showTime={mode === 'single' && showTime}
        containerRef={containerRef}
        setContent={setContent}
        registerContent={registerContent}
        contents={contents}
        close={close}
        setControl={setControl}
      >
        {children}
      </CalendarBridge>
    </CalendarRoot>
  );
};

type BridgeProps = Omit<CalendarContextValue, 'api' | 'today'> & {
  open: boolean;
  /** How many CalendarContents are mounted (a stable ref, read in effects only). */
  contents: RefObject<number>;
  children: ReactNode;
};

// Inside the kernel root: the api for the parts, and what every open does.
const CalendarBridge: FC<BridgeProps> = ({ open, contents, children, ...shared }) => {
  const api = useCalendarState((_state, instance) => instance);
  const today = useCalendarState(state => state.today) ?? null;
  const { readOnly } = shared;
  useEffect(() => {
    // Inline (no CalendarContent) nothing opens: `open` changes no view and takes no focus.
    if (!open || !api || contents.current === 0) return;
    // Behavior: Zag `resetView` + `focusFirstSelectedDate`, then `focusActiveCell` a frame later
    // (date-picker.machine.mjs:317-341, recon calendar.md §2.5); read-only has no day to focus.
    api.onOpen();
    if (readOnly) return;
    const frame = requestAnimationFrame(() => {
      const date = api.focused;
      if (date) api.focusDate(date, 'list-navigation');
    });
    return () => cancelAnimationFrame(frame);
  }, [open, api, readOnly, contents]);
  if (!api) return null;
  return <CalendarContext value={{ ...shared, api, today }}>{children}</CalendarContext>;
};
