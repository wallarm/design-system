# Lab DateRangeInput — API

DS `DateRangeInput` on the behaviors `dateRangeInput` primitive (R171: one ordered segment list
across both ends on the `dateInput` model and segment binding), drawn with the DS classes. No Ark,
Zag, react-aria, react-stately or date library is reachable (`lab/tests/noArk.test.ts`). Values are ISO
tuples (`API_CONVENTIONS.md` §6). No popover, presets or calendar; no `min` / `max` (additive later).

## Parts and markup

```
div[data-slot=date-range-input][data-testid=T]   wrapper: className, style, data-testid, data-*, events; min-w-284
  div                                            DS paddings: **:data-[slot=input]:first:pr-0 / last:pl-0
    div[data-slot=input-group][data-size]        DS InputGroup (T--input-group)
      div[data-slot=input-group-addon]           Calendar icon (T--input-group--addon), showIcon
      div[data-slot=date-range-group][role=group]   kernel root: ref, id, aria-label/-labelledby/-describedby,
                                                 aria-invalid (invalid or reversed), aria-disabled, data-disabled="true"
        span[aria-hidden]                        DS TemporalPlaceholder, while no segment is filled and focus is outside
        div.contents                             [&>*]:opacity-0 under the overlay
          div.relative.h-full                    start wrapper (pl-12 without the icon): TimeDropdown anchor and key capture
            div[data-slot=input][data-field-type=start][role=presentation]   T--start; aria-invalid, aria-disabled, data-readonly="true"
              span[role=spinbutton][data-segment][data-placeholder]           T--start--segment-<day|month|year|hour|minute|second|day-period>
              span[aria-hidden]                  literals
            div[data-slot=time-dropdown][role=listbox]   T--start--time-dropdown (options T--start--time-dropdown--option)
          span[data-slot=date-range-separator][aria-hidden]   "→", T--input-group--separator
          div.relative.h-full > div[data-slot=input][data-field-type=end] …    T--end, T--end--segment-<type>, T--end--time-dropdown
        span                                     "Selected Range: January 1, 2026 to January 16, 2026" (`hidden`, while a range exists)
        input[type=hidden] ×2                    name (both) or startName / endName, form, each end's ISO value
      div[data-slot=input-group-addon] > div(.opacity-0[inert]) > button[aria-label=Clear]   T--clear; unless read-only
```

The segment layout, segment and literal classes, the TimeDropdown and the hour-cycle resolution are
DateInput's (`lab/components/DateInput/lib/`: `dsLayouts`, `dsSegmentText`, `segmentClass`,
`literalClass`, `clearClass`, `useTimeDropdown`, `TimeDropdown`, on the behaviors `timeList`); the range renders its own fields
on the kernel `dateRangeInput` parts (`internal/DateSegments.tsx` is bound to the `dateInput` /
`timeInput` parts).

## Props

```ts
type DateRangeInputValue = [start: string, end: string];
type DateRangeInputValueChangeReason = DateRangeInputReason;   // 'input-change' | 'step-key' | 'paste' | 'item-press' | 'clear-press' | 'reset' | 'imperative'
type DateRangeInputValueChangeDetails = ChangeDetails<DateRangeInputValueChangeReason> & { field: 'start' | 'end' | null };

interface DateRangeInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: DateRangeInputValue | null;          // 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm[:ss]' per end; null = no complete range
  defaultValue?: DateRangeInputValue | null;
  onValueChange?: (value: DateRangeInputValue | null, details: DateRangeInputValueChangeDetails) => void;
  granularity?: 'day' | 'hour' | 'minute' | 'second';   // 'day'
  showTimeDropdown?: boolean; timeStep?: number;        // ignored for 'day'; 30
  invalid?: boolean;                                    // was error; a reversed range is invalid too
  disabled?: boolean; readOnly?: boolean; required?: boolean;
  name?: string; startName?: string; endName?: string; form?: string;
  placeholder?: string;                                 // "Select a date range" / "Select date and time range"
  showIcon?: boolean;                                   // true
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  ref?: Ref<HTMLDivElement>;                            // the role=group element, as DS
}
```

`onValueChange` fires once a segment is finished and both ends are complete and in order, and with
`null` when a complete range loses a segment. `details` is the kernel object, passed through:
`details.cancel()` keeps the value and the fields, controlled or not; `details.field` is the end
whose segment changed (`null` for Clear and a form reset). `reason`: `input-change` (typing,
Backspace, blur fitting a day), `step-key`, `paste`, `item-press` (a time from a field's list),
`clear-press`, `reset`, `imperative` (an agent's `setValue`). No commit callback.

Value boundary: a `value` / `defaultValue` that is not two ISO dates or date-times is `null`, a
`timeStep` that is not a positive whole number 30; each with one dev `console.warn`. A reversed
consumer range shows invalid.

Placement (wrapper-level, `ANALYTICS_GAPS.md`): `className`, `style`, `data-testid`, `data-*` and
events stay on the wrapper; `id`, `aria-label`, `aria-labelledby`, `aria-describedby` go to the
group. In a lab `Field` the group takes the control id, is named by the `FieldLabel`, described by
the `FieldDescription` (joined with the range description), and takes `invalid`, `disabled`,
`readOnly` and `required` under its own props.

## Keys, pointer, TimeDropdown

react-aria's, across both ends (recon `date-range-input.md` §2.4–§2.5): auto-advance, ←/→ and
Backspace on an empty segment cross between the fields; ←/→ stop at the first and last segment;
every editable segment is a Tab stop, then Clear (skipped while disabled). A press on the
separator or the group's gaps focuses the segment before the point (the first placeholder when
empty). Each end with time segments has its own TimeDropdown (DateInput's: open on focus in the
field, close on leaving it, the DS key capture; a pick keeps that end's date, or takes today read at
the pick when the end is not complete).

## Named items

Fixed (spec §4 `date-range-input-api` row 5):

- **OB-R1** a reversed range is invalid: `aria-invalid` on the group and both fields (InputGroup's
  red border), nothing emitted, the last valid value stays; correcting it emits the range.
- **OB-R2** one change per finished segment (DS: a typed year emitted four times).
- **OB-R4** read-only segments stay `role=spinbutton` with `aria-readonly` and no tab stop (DS:
  `aria-hidden`, so a read-only range was invisible to AT). The DS e2e read-only line asserting
  `aria-hidden` changes at the swap.
- **OB-R5** a controlled `null` clears a partial range once focus has left the group (DS kept it).
- **OB-R8** a mouse pick from a field's time list keeps focus on the segment (DS: focus to `<body>`,
  Task 0 baseline R1 / R2).
- **OB-R10** no U+2069 literal span after the time; each time field is 0.5 px narrower (one
  `gap-0.5` less), measured per element (probe item 1b).
- **OB-R11** Clear focuses the first start segment, by mouse and by keyboard (DS: `<body>` after a
  click, the disabled button after Enter).

Added: **OB-R3** a form control: hidden inputs under `name` (two entries) or `startName` /
`endName`, `form`, `required`; a form reset restores `defaultValue`.

Copied: **OB-R6** the duplicate `T--input-group--addon` test id (icon and Clear addons, InputGroup's
cascade); the double disabled opacity (group `data-disabled:opacity-50` × InputGroup
`has-[…aria-disabled]`, 0.5 × 0.5, probe item 8); the closed-list swallow of digits and ↑/↓ on a time
segment (OB-DI5); Escape with a list open inside a lab Drawer or Dialog closes the overlay too
(T18-R2, as DateInput). **OB-R7** moot: the compound API is removed. **OB-R9** (the `DateFormatProvider`
doc) goes with DateInput (OB-DI12).

Differs, named (lab rulings, probe `daterangeinput.out`, `dri16/p1–p3`):

- **T16-R1** segment `aria-label` reads `day, Start date` / `year, End date` (kernel wording); DS
  `day, Start Date, ` (react-aria, recon B8).
- **T16-R2** the range description reads `Selected Range: January 1, 2026 to January 16, 2026`
  (Task 15, the dateInput formatter per end); react-aria `January 1 to 16, 2026` (`formatRange`).
- **T16-R3** after a mouse pick focus stays on the segment, so focusing that segment again opens no
  list and a digit is swallowed (closed list, OB-DI5); DS lost focus, so its refocus reopened the list
  and the digit went through (Task 0 D16). A consequence of OB-R8.
- **T16-R4** the group carries the kernel's `data-empty`, `data-invalid`, `data-required` (no DS
  CSS reads them); the kernel's group `data-readonly` is dropped (DS has none there; the fields keep
  `data-readonly="true"`, which InputGroup reads).
- A year shows without padding zeros (`21`), as react-aria; the kernel model pads it (`0021`), so
  the shared `dsSegmentText` strips them (DateInput, TimeInput and the Calendar header too).

Dropped markup: react-aria ids, `data-react-aria-pressable`, the inline `caret-color`
(`caret-transparent`), the fields' inline `unicode-bidi` style.

## Test ids

As DS (`T`, `T--input-group`, `T--input-group--addon` ×2, `T--input-group--separator`), plus
`T--start` / `T--end` on the fields, `T--start--segment-<type>` / `T--end--segment-<type>`,
`T--clear`, `T--start--time-dropdown` / `T--end--time-dropdown` and their
`--time-dropdown--option`s: no id appears in both fields. `data-field-type`, `data-segment` and
`data-placeholder` stay as CSS / compat hooks (the DS e2e locators).

## Migration

`MIGRATION.md` → `date-range-input-api`.
