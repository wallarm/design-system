# Lab Calendar — API

DS `Calendar` on the behaviors `calendar` and `popover` primitives (UI SDK calendar model with Zag
overrides, R172–R175), drawn with the DS classes. No Ark, Zag, react-aria or date library is
reachable (`lab/noArk.test.ts`). Values are ISO strings (`API_CONVENTIONS.md` §6). Presets and the
input header (`CalendarPresets`, `CalendarPresetItem`, `CalendarInputHeader`) land in Task 14.

Task 14 carry-over: the lab `RangeControlled` story renders the grids and footer only. DS
`RangeControlled` also has `<CalendarPresets presets={DEFAULT_RANGE_PRESETS} />` and
`<CalendarInputHeader />`; Task 14 adds them to the lab story and a `lookParity` row for it.

## Parts and markup

```
div[data-slot=calendar][data-state][data-empty][data-readonly]    Calendar: the kernel root (Ark's DatePicker.Root div)
  div[data-slot=calendar-control]                                  CalendarTrigger's wrapper, the popover anchor (Ark Control)
    button[data-slot=calendar-trigger] (T--trigger)                CalendarTrigger, asChild by default: rest props on the child
  (portal) div[data-slot=calendar-positioner]
    div[data-slot=calendar-content][role=dialog] (T--content)      CalendarContent; in the page only while open (OB-C15)
      div[data-slot=calendar-body]                                 CalendarBody
        div[data-slot=calendar-grids]                              CalendarGrids: one month, two in range mode
          div[data-slot=calendar-view]
            div[data-slot=calendar-view-control]                   heading; jump to today (calendar-today, T--today), Prev / Next (T--previous, T--next)
            table[data-slot=calendar-grid][role=grid][aria-label="July 2026"] (T--grid)
              thead[aria-hidden] > tr > th[data-slot=calendar-weekday]
              tr[data-slot=calendar-week] > td[data-slot=calendar-day][role=gridcell]
                div[data-slot=calendar-day-trigger][role=button] (T--day)   the Ark data-* names the DS classes read
        div[data-slot=calendar-footer]                             CalendarFooter
          div[data-slot=calendar-keyboard-hints]                   CalendarKeyboardHints (DS Kbd row)
          div[data-slot=calendar-footer-controls]                  CalendarFooterControls
            button (T--reset)                                      CalendarResetButton (DS Button, ghost neutral small)
            button (T--apply)                                      CalendarApplyButton (DS Button, primary brand small)
```

**Inline mode.** A Calendar with no `CalendarContent` renders every part where it is placed, inside
its root div, with no portal (FilterInput's date menu, cloud-console `period-calendar`). The value,
month and tab stop live on the root, independent of the popover: `open` / `defaultOpen` change
nothing there (no view reset, no focus), a pick with `closeOnSelect` and Apply close nothing (Apply
only calls its `onClick`). `CalendarContent` counts itself while mounted, open or not; without one
the calendar is inline.

## Props

```ts
type CalendarMode = 'single' | 'range';
type CalendarRangeValue = [start: string, end: string | null];   // end null while it is picked
type CalendarValueChangeReason = 'item-press' | 'preset-press' | 'shortcut' | 'input-change' | 'step-key' | 'paste' | 'clear-press';
type CalendarOpenChangeReason = 'trigger-press' | 'item-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close';
type CalendarMonthChangeReason = 'previous-press' | 'next-press' | 'keyboard' | 'action-press' | 'preset-press' | 'input-change';

interface CalendarBaseProps extends TestableProps {
  children: ReactNode;
  month?: string; defaultMonth?: string;          // 'YYYY-MM'; was focusedValue
  onMonthChange?: (month: string, details: CalendarMonthChangeDetails) => void;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: CalendarOpenChangeDetails) => void;
  min?: string; max?: string;                      // ISO dates; were minDate / maxDate
  isDateUnavailable?: (date: string) => boolean;   // gets 'YYYY-MM-DD'
  closeOnSelect?: boolean;                         // true
  readOnly?: boolean;                              // was readonly
}
interface CalendarSingleProps extends CalendarBaseProps {
  mode?: 'single';
  showTime?: boolean;                              // value 'YYYY-MM-DDTHH:mm'; a grid pick keeps the time
  value?: string | null; defaultValue?: string | null;
  onValueChange?: (value: string | null, details: CalendarValueChangeDetails) => void;
}
interface CalendarRangeProps extends CalendarBaseProps {
  mode: 'range';
  value?: CalendarRangeValue | null; defaultValue?: CalendarRangeValue | null;
  onValueChange?: (value: CalendarRangeValue | null, details: CalendarValueChangeDetails) => void;
  allowUnavailable?: boolean;                      // true; was !disallowDisabledDatesInRange
}
type CalendarProps = CalendarSingleProps | CalendarRangeProps;
```

Every change callback is called before the change with the kernel `ChangeDetails` (`reason`,
`event`, `cancel()`); `details.cancel()` keeps the value, month or open state, uncontrolled too.
Invalid ISO values read as `null` (nothing selected) with one dev warning.

Parts: `CalendarTrigger` (`asChild` true; rest props, `data-testid` and events on the child; no
`id`: the kernel owns the trigger id), `CalendarContent`, `CalendarBody`, `CalendarGrids`,
`CalendarFooter`, `CalendarFooterControls`, `CalendarKeyboardHints` (`className`, `ref`, `children`
where DS had them), `CalendarResetButton` and `CalendarApplyButton` (DS `ButtonProps`; `onClick` is
the native handler and gets the event, DS's was `() => void`).

- **Reset**: `api.clear()` (value `null` with `clear-press`, today's month shown with
  `action-press`, DOM focus to the today day), then the consumer `onClick`. A canceled clear keeps
  the value; `onClick` still runs (DS order).
- **Apply**: the consumer `onClick`, then the popover closes with `action-press` and focus returns
  to the trigger. Inline: `onClick` only.

## Test ids

Only an own `data-testid` on `Calendar` starts a cascade (a DateInput nested under InlineEdit keeps
its ambient base): `T--trigger`, `T--content`, `T--grid`, `T--previous`, `T--next`, `T--today`,
`T--day`, `T--apply`, `T--reset` (a consumer `data-testid` on a part wins). The root div takes no
test id (Task 12 ruling: the kernel root would cascade `--day` onto the cells). Presets and the
input header add `--presets`, `--preset-item`, `--start-input` / `--end-input` (Task 14).

## Named items

Fixed:

- **OB-C2** Space selects, as Enter.
- **OB-C5** `allowUnavailable={false}` refuses in the primitive, so it works uncontrolled; the
  preview stops at a refused end. A refused end keeps the start, so the next click is an end again
  (DS: Ark drops the start, the next click starts a new range; probe P8).
- **OB-C6** one local today for the tab stop, `aria-current`, the dot and jump to today, read on
  connect and on open, never in render (DS: UTC for focus and `aria-current`, local for the dot).
- **OB-C7** a hover moves the preview and the tab stop, never DOM focus (DS stole it from the input
  header). Consequence: while an end is picked with the mouse over another day, keyboard moves and
  Enter start from the focused day, not the hovered one (Zag starts from the hovered day).
- **OB-C10** (confirmed by the Task 0 probe, measurements P14) a controlled `focusedValue` froze
  navigation; the `month` / `defaultMonth` / `onMonthChange` triad replaces it.
- **OB-C13** `data-slot` on every part, the test-id cascade and `ANALYTICS_GAPS.md`.
- **OB-C14** Apply returns focus to the trigger (DS: `<body>`).
- **OB-C15** the content is unmounted while closed (DS: mounted and hidden).
- **OB-C16** Reset focuses the today day (DS: the trigger behind the open popover).
- **OB-C17** jump to today focuses the today day (DS: the button unmounts, focus drops to `<body>`).
- No Ark trigger label override: the trigger keeps its own name (DS: `aria-label="Open calendar"`
  / `"Close calendar"`, which hid "Select date"; label-in-name).

Copied (R174 conventions):

- **OB-C1** Home / End go to the visible range's ends (APG week ends are a backlog row).
- **OB-C4** the day trigger is a `div[role=button]` inside `td[role=gridcell]`, `thead` is
  `aria-hidden`, value announcements are assertive.
- Prev / Next and alignment by page, Escape closes, the first range click emits `[start, null]`,
  the grid sorts the ends, outside-month days are display only, far-side days are empty in range,
  en-US labels, Sunday start, variable week rows, Zag day `aria-label` wording, native `disabled` on
  Prev / Next, the value's start shown and focused on every open, range Enter moves focus to the
  start + 1 day.

Other differences (lab a11y, named):

- The trigger has the kernel popover's `aria-haspopup="dialog"` (Ark: `grid`); the content is
  `role=dialog` with no `aria-roledescription="datepicker"` (Ark: `role=application`).
- The grid carries `aria-label` (`July 2026`); DS has none (measurements C4).
- A read-only open puts focus on the content (the popover's initial focus, nothing inside is
  tabbable); DS leaves it on the trigger (probe P13).
- The read-only stories start closed (R182); DS opens them with `defaultOpen`.

## Migration

`MIGRATION.md` § `calendar-api` (rows 1–14) and the `calendar-api` bullets under "At the swap".
