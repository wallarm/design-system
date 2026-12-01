# Lab DateInput — API

DS `DateInput` on the behaviors `dateInput` primitive (UI SDK segment model with react-aria parity
knobs, R168), drawn with the DS classes. No Ark, Zag, react-aria, react-stately or date library is
reachable (`lab/noArk.test.ts`). Values are ISO strings (`API_CONVENTIONS.md` §6).

## Parts and markup

```
div[data-slot=date-input][data-testid=T]        wrapper: className, style, data-testid, data-*, events; min-w-256 flex-1
  div[data-slot=input-group][data-size]         DS InputGroup (T--input-group)
    div[data-slot=input-group-addon]            Calendar icon (T--input-group--addon), showIcon
    div.relative.flex-1.h-full                  no data-slot (InlineEdit selects it); pl-12 without the icon
      span[aria-hidden]                         DS TemporalPlaceholder, while no segment is filled and none is focused
      div[data-slot=input][role=group]          kernel root: id, aria-label/-labelledby/-describedby, aria-invalid,
                                                aria-disabled, data-readonly="true", ref; opacity-0 under the overlay
        span[role=spinbutton][data-segment][data-placeholder]   T--segment-<day|month|year|hour|minute|second|day-period>
        span[aria-hidden]                       literals
        span                                    "Selected Date: January 1, 2026" (visually hidden, while a value exists)
        input[type=hidden]                      name, form, the ISO value
    div[data-slot=input-group-addon] > button[aria-label=Clear]   T--clear; while a segment is filled and not read-only
```

The segment layout is DS's (`TemporalSegmentGroup`): `day ' ' month ', ' year` (`day-first`) or
`month ' ' day ', ' year` (`month-first`) from `DateFormatProvider`, then `' '` and the locale's
time items. DS-inserted literals use the DS `Literal` classes (faded when disabled); the locale's
(`:`, the space before AM) the `TemporalSegment` literal variant. Segments: `Jan…Dec`, a day
without its leading zero, an upper-case AM/PM; placeholders `dd` / `mm` / `yyyy` in the user's
language (`дд` / `мм` / `гггг` in Russian), `––` for a time.

Shared with TimeInput (Task 7) and the range and calendar header twins: `internal/DateInputBody.tsx`
(the DS `DateInputInternal` body), `internal/DateSegments.tsx` (the kernel parts and the segment
renderer), `internal/dsLayout.ts` (`dsLayout`, `dsLayouts`, `dsSegmentText`, `resolveHourCycle`),
`internal/classes.ts` (the DS `TemporalSegment` / `TemporalSegmentGroup` / `TemporalClear` class
strings, copied verbatim: those DS files reach react-aria).

## Props

```ts
type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';
type DateInputValueChangeReason = 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'item-press' | 'reset';
type DateInputValueChangeDetails = ChangeDetails<DateInputValueChangeReason>;

interface DateInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: string | null;            // 'YYYY-MM-DD', or 'YYYY-MM-DDTHH:mm[:ss]' by granularity ('hour' → 'THH:00')
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: DateInputValueChangeDetails) => void;
  granularity?: DateInputGranularity; // 'day'
  min?: string; max?: string;       // ISO; a date-only bound covers the whole day
  name?: string; form?: string;
  required?: boolean; readOnly?: boolean; disabled?: boolean;
  invalid?: boolean;                // own prop wins over the lab Field; out of range is invalid too
  autoFocus?: boolean;
  showIcon?: boolean;               // true
  placeholder?: string;             // "Select a date" / "Select date and time"
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  showTimeDropdown?: boolean;       // accepted; the list lands with the TimeDropdown task
  timeStep?: number;                // 30
  ref?: Ref<HTMLDivElement>;        // the segment group
}
```

`reason`: `input-change` (typing, Backspace, blur fitting a day), `step-key` (arrows, Page keys,
Home/End), `paste`, `clear-press`, `item-press` (a TimeDropdown pick), `reset` (form reset).
`details` is the kernel object: `details.cancel()` keeps the value and the shown fields, controlled
or not. A value is emitted whole: there is no commit callback.

Value boundary: an invalid `value` / `defaultValue` is `null`, an invalid `min` / `max` unset, a
`timeStep` that is not a positive whole number 30; each with one dev `console.warn`.

Placement (R71, wrapper-level): `className`, `style`, `data-testid`, `data-*` and events stay on the
wrapper; `id`, `aria-label`, `aria-labelledby`, `aria-describedby` go to the segment group. In a lab
`Field` the group takes the control id, is named by the `FieldLabel` (`aria-labelledby`), described
by the `FieldDescription` (joined with the value description), and takes `invalid`, `disabled`,
`readOnly` and `required` under its own props.

## Keys and emission

react-aria's (recon `date-input.md` §2.3): digits fill a segment and move on once no other digit
fits; `a` / `p` on AM/PM; ↑/↓ step with wrap (an empty segment starts from today / 00:00, read at the
press); Page keys year 5, month 2, day 7, hour 2, minute and second 15 rounded; Home/End the bounds
(12 / 11 on a 12 hour clock); ←/→ walk the segments; Backspace = Delete drop the last character;
every editable segment is a Tab stop, then Clear.

## Named items

Fixed (spec §4 `date-input-api` row 8):

- **OB-DI1** blur fits an impossible day to its month and emits (`30 Feb` → `28 Feb`).
- **OB-DI2** `name` submits the ISO value through a hidden input; form reset restores `defaultValue`.
- **OB-DI3** out of range sets `aria-invalid` on the group, so InputGroup shows the error border.
- **OB-DI8** Clear focuses the first segment (DS drops focus to `<body>`).
- **OB-DI9** consumer `id` / `aria-*` reach the group, and a lab `Field` labels it.
- **OB-DI10** a value that becomes partial emits `null` (DS kept the stale value).
- **OB-DI11** a segment emits once it is finished: one change for a typed year (DS: `0002…2026`).
- **OB-DI14** no granularity / value mismatch throw: a value is normalized to the granularity.
- **OB-DI15** read-only segments stay `role=spinbutton` with `aria-readonly` and no tab stop (DS:
  `aria-hidden`), drawn with the DS literal-variant classes.
- **OB-DI17** a locale writing AM/PM before the hour (ko-KR, ja-JP, zh-TW on a 12 hour clock) keeps
  its AM/PM segment: the time items start at the first hour **or** day-period item.
- Paste (added): an ISO value, else a date in the user's language (`parseDate`), reason `paste`.

Copied:

- **OB-DI16 / OB-D7** English month text with locale placeholders.
- **OB-D6** the hour cycle follows the user's language (vs 24 h in `FormatDateTime`), unless
  `DateFormatProvider.hourCycle` is set.
- Caseless-script placeholders: the kernel (UI SDK) falls back to English letters (`dd` / `mm` /
  `yyyy`) where react-stately has its own words (ja / zh `年` / `月` / `日`, ko `연도` / `월` / `일`,
  ar, he, fa, th). Oracle item, not a lab choice.

Differs, named (lab rulings, probe `dateinput.out`):

- **T6-R1** `aria-describedby` (the value description) sits on the first segment shown; react-aria
  puts it on the first segment of the locale order (the month in en-US), which DS then moves.
- **T6-R2** the value description reads `Selected Date: January 1, 2026`; DS's reads `January 01`
  (react-aria's forced leading zeros).
- **T6-R3** the AM/PM segment carries `inputmode="text"` (kernel); react-aria sets none.

Dropped markup: react-aria ids, `data-react-aria-pressable`, the inline `caret-color` (the
`caret-transparent` class) and the U+2066 / U+2069 bidi literals (**OB-R10**; text checks normalize
them). The Clear button is the DS `TemporalClear` markup drawn by the lab (it takes no `data-testid`).

## Test ids

As DS (`T`, `T--input-group`, `T--input-group--addon`), plus `T--segment-<type>` and `T--clear`.
`data-segment` and `data-placeholder` stay as CSS / compat hooks.

## Migration

`MIGRATION.md` → `date-input-api`.
