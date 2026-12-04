# Lab Calendar — API

DS `Calendar` on the behaviors `calendar` and `popover` primitives (UI SDK calendar model with Zag
overrides, R172–R175), drawn with the DS classes. No Ark, Zag, react-aria or date library is
reachable (`lab/noArk.test.ts`). Values are ISO strings (`API_CONVENTIONS.md` §6). Every DS story
has a lab twin (same names; the `RangeControlled` twin has the presets and the input header, as DS).

## Parts and markup

```
div[data-slot=calendar][data-state][data-empty][data-readonly]    Calendar: the kernel root (Ark's DatePicker.Root div)
  div[data-slot=calendar-control]                                  CalendarTrigger's wrapper, the popover anchor (Ark Control)
    button[data-slot=calendar-trigger] (T--trigger)                CalendarTrigger, asChild by default: rest props on the child
  (portal) div[data-slot=calendar-positioner]
    div[data-slot=calendar-content][role=dialog] (T--content)      CalendarContent, named "Calendar"; in the page only while open (OB-C15)
      div[data-slot=calendar-presets] (T--presets)                 CalendarPresets: lab ScrollArea, the DS w-182 panel
        button[data-slot=calendar-preset-item] (T--preset-item)    CalendarPresetItem; the key chip a DS span
      div[data-slot=calendar-body]                                 CalendarBody
        div[data-slot=calendar-input-header]                       CalendarInputHeader
          div[data-slot=date-input] (T--input)                     single: a lab DateInput
          div[data-slot=date-input] (T--start-input), span →, div[data-slot=date-input] (T--end-input)   range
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

### Presets

```ts
interface PresetConfig {
  label: string; shortcut?: string;
  value: string | [string, string] | DateRangePreset | ((today: string) => string | [string, string]);
}
const DEFAULT_SINGLE_PRESETS: PresetConfig[];   // DS labels and keys; values are functions of today
const DEFAULT_RANGE_PRESETS: PresetConfig[];    // DS labels and keys; named ranges and 'This month'
type DateRangePreset;                           // the kernel's 13 names, re-exported (DS barrel parity)
interface CalendarPresetsProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  presets?: PresetConfig[]; showShortcuts?: boolean;   // true
  children?: ReactNode;
}
interface CalendarPresetItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'type' | 'value'>, TestableProps {
  label: string; value: PresetConfig['value']; shortcut?: string; showShortcut?: boolean;   // true
}
```

- A value is resolved at the press (or key) from the local today (`todayDate()`): an ISO string or
  tuple as is, a name through the kernel `dateRangePreset` (weeks start on Sunday), a function
  called with today. A lone date in range mode is a start, `[d, null]` (DS `[d]`).
- `CalendarPresetItem`: a press writes through the kernel `setValue` (`preset-press`: clamped to
  min / max, the stop on the start, the view kept while it shows the start, else aligned as a
  keyboard move: a start before the view shows as the last month) and leaves the popover open;
  then the consumer `onClick`. Disabled when the calendar is read-only. The key chip only with
  `showShortcut && shortcut`.
- `CalendarPresets`: `presets ?? (children ? undefined : defaults by mode)`, as DS. Only that list
  registers keys (children items never, as DS): `keydown` on the content (inline: the root div),
  matched with the kernel `matchesKey` (case- and layout-tolerant), skipped with Ctrl, Meta, Alt
  or Shift, on a held key, when already handled, in an `input`, `textarea`, `select` or
  `contenteditable`, or anywhere in the input header (its segments and Clear buttons: DS's
  `stopPropagation` kept them from its document listener); a match writes with `shortcut`. Read-only: no keys.

### Input header

`CalendarInputHeaderProps extends HTMLAttributes<HTMLDivElement>, TestableProps`. Single: one lab
`DateInput` (`granularity='minute' showTimeDropdown` with `showTime`, else `'day'`); range: two with
`→` between. `showIcon={false}`, the DS default size and the DS header classes; keys typed inside
stay inside (`stopPropagation`, as DS; the preset listener, native and so earlier, skips the
header itself). Read-only: read-only DateInputs. An edit writes through the
kernel `setValue` with the DateInput's reason (`input-change`, `step-key`, `paste`, `item-press` for
a time picked from the list, `clear-press`); the view aligns to the start, so an end edit keeps the
start's month.

- A value with the date input still focused and a segment emptied (DateInput `null` with
  `input-change`) writes nothing: the calendar value and grid stay, and that field keeps its
  half-typed segments, also after it is left, until the calendar value for that field changes (a
  grid pick, a preset), as react-aria kept them while its value prop was unchanged. Once every
  segment is empty it is a full clear and writes as one (below) with `input-change`, at that
  keystroke, as DS. Named: the lab DateInput emits `null` on a partial (R169), DS's never did, so
  the header reads its segments after each key (and on blur) to find the full clear.
- Single: a value → it; Clear or a full clear → `null`. Range (DS `CalendarInputHeader.tsx:97-133`): start with an
  end → `[start, end]`; start alone → `[start, null]`; start cleared with an end → `[end, null]`;
  end with a start → `[start, end]`; an end typed with no start → `[end, null]`; end cleared →
  `[start, null]`; both empty → `null`. An edit that would put the end before the start is not
  written (DS `Calendar.tsx:186-198`); the field shows the value again.

## Test ids

Only an own `data-testid` on `Calendar` starts a cascade (a DateInput nested under InlineEdit keeps
its ambient base): `T--trigger`, `T--content`, `T--grid`, `T--previous`, `T--next`, `T--today`,
`T--day`, `T--apply`, `T--reset` (a consumer `data-testid` on a part wins). The root div takes no
test id (Task 12 ruling: the kernel root would cascade `--day` onto the cells). Presets and the
input header add `--presets`, `--preset-item` (every item), and `--input` (single) or
`--start-input` / `--end-input` (range), each the base of its DateInput's own ids
(`T--start-input--segment-day`, `T--start-input--clear`, `T--input--time-dropdown`).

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
- **OB-C15** the content is unmounted while closed (DS: mounted and hidden), so a closed calendar
  answers no preset key.
- **OB-C8 / OB-D2** the default presets are functions of today, read at the press (DS: computed
  once at module load, stale after midnight). `dateRangePreset` reads the local today (DS: Zag's
  UTC, one day behind east of UTC after midnight, OB-D1).
- **OB-C9** preset keys answer only while focus is in this calendar (a listener on its content,
  not the document), never with a modifier, a held key or in an editable target, including the
  contenteditable header segments (DS: any page focus, every mounted calendar, Ctrl+T too).
- **OB-C11** `showKeyboardHints` (dead in DS) is removed.
- **OB-C12** the e2e "read-only segments not tabbable" scenario ran on a story with no header
  (vacuous); the lab jsdom test runs it on a read-only calendar with presets and the header.
- **OB-C16** Reset focuses the today day (DS: the trigger behind the open popover).
- **OB-C17** jump to today focuses the today day (DS: the button unmounts, focus drops to `<body>`).
- **T18-R1** inside a lab modal (Dialog, Drawer) the open calendar stays live: neither `inert` nor
  `aria-hidden` (the kernel keeps a popover opened above the modal). DS inside a DS Dialog: Zag's
  modal sets `aria-hidden` on the portalled calendar, so AT cannot read it (probe X1,
  `Dialog/Dialog.stories.tsx` `WithNestedCalendar`).
- No Ark trigger label override: the trigger keeps its own name (DS: `aria-label="Open calendar"`
  / `"Close calendar"`, which hid "Select date"; label-in-name).

Copied (R174 conventions):

- **OB-C1** Home / End go to the visible range's ends (APG week ends are a backlog row).
- **OB-C4** the day trigger is a `div[role=button]` inside `td[role=gridcell]`, `thead` is
  `aria-hidden`, value announcements are assertive.
- **OB-D3** the range 'Today' preset is the last 3 days (`last3Days`) and 'Last 3 months' the
  previous quarter (`lastQuarter`): DS product copy, kept. Follow-up if wanted: 'Today' →
  `(t) => [t, t]` and 'Last 3 months' → a rolling three months (a label decision for the user).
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
- The header DateInputs are lab DateInputs: their named items apply (`DateInput/API.md`), and the
  header forwards their reasons instead of DS's one.
- The single header gets the `--input` test id base (DS: none).
- A typed header start before the view shows its month last (Zag `VALUE.SET` alignment, as a
  preset does); DS showed it first, because react-aria emits on every year keystroke (`2`, `20`,
  `202`, `2025`) and the last move is forward. The lab DateInput emits once the year is finished
  (R169). Measurements P12.
- A header end typed before the start is refused uncontrolled too; DS refused only controlled (its
  guard is in `onChange`; uncontrolled Ark sorted the ends). Measurements P12.

## Migration

`MIGRATION.md` § `calendar-api` (rows 1–14) and the `calendar-api` bullets under "At the swap".
