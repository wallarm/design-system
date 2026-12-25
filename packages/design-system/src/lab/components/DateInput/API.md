# Lab DateInput — API

DS `DateInput` on the behaviors `dateInput` primitive (UI SDK segment model with react-aria parity
knobs, R168), drawn with the DS classes. No Ark, Zag, react-aria, react-stately or date library is
reachable (`lab/tests/noArk.test.ts`). Values are ISO strings (`API_CONVENTIONS.md` §6).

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
        span                                    "Selected Date: January 1, 2026" (`hidden`, while a value exists)
        input[type=hidden]                      name, form, the ISO value
      div[data-slot=time-dropdown][role=listbox][aria-label="Time selection"]   T--time-dropdown; showTimeDropdown
                                                with time segments, while open; lab ScrollArea (no tab stop) inside
        div[data-slot=time-dropdown-option][role=option][aria-selected][id]      T--time-dropdown--option; no tabindex
    div[data-slot=input-group-addon] > button[aria-label=Clear]   T--clear; while a segment is filled and not read-only
```

The segment layout is DS's (`TemporalSegmentGroup`): `day ' ' month ', ' year` (`day-first`) or
`month ' ' day ', ' year` (`month-first`) from `DateFormatProvider`, then `' '` and the locale's
time items. DS-inserted literals use the DS `Literal` classes (faded when disabled); the locale's
(`:`, the space before AM) the `TemporalSegment` literal variant. Segments: `Jan…Dec`, a day
without its leading zero, a year without padding zeros (`21`, react-aria `numeric`), an upper-case AM/PM; placeholders `dd` / `mm` / `yyyy` in the user's
language (`дд` / `мм` / `гггг` in Russian), `––` for a time.

Shared with TimeInput (Task 7) and the range and calendar header twins: `lib/DateInputBody.tsx`
(the DS `DateInputInternal` body), `lib/DateSegments.tsx` (the kernel parts and the segment
renderer), `lib/dsLayout.ts` (`dsLayout`, `dsLayouts`, `dsSegmentText`, `resolveHourCycle`),
`lib/classes.ts` (the DS `TemporalSegment` / `TemporalSegmentGroup` / `TemporalClear` class
strings, copied verbatim: those DS files reach react-aria).

## Props

```ts
type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';
type DateInputValueChangeReason = DateInputReason;   // 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'item-press' | 'reset' | 'imperative'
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
  showTimeDropdown?: boolean;       // the TimeDropdown, when the input has time segments
  timeStep?: number;                // 30
  ref?: Ref<HTMLDivElement>;        // the segment group
}
```

`reason`: `input-change` (typing, Backspace, blur fitting a day), `step-key` (arrows, Page keys,
Home/End), `paste`, `clear-press`, `item-press` (a TimeDropdown pick), `reset` (form reset), `imperative` (an agent's `setValue`).
`details` is the kernel object: `details.cancel()` keeps the value and the shown fields, controlled
or not. A value is emitted whole: there is no commit callback.

Value boundary: an invalid `value` / `defaultValue` is `null`, an invalid `min` / `max` unset, a
`timeStep` that is not a positive whole number 30; each with one dev `console.warn`.

Placement (R71, wrapper-level): `className`, `style`, `data-testid`, `data-*` and events stay on the
wrapper; `id`, `aria-label`, `aria-labelledby`, `aria-describedby` go to the segment group. In a lab
`Field` the group takes the control id, is named by the `FieldLabel` (`aria-labelledby`), described
by the `FieldDescription` (joined with the value description), and takes `invalid`, `disabled`,
`readOnly` and `required` under its own props.

## TimeDropdown (R170)

`lib/TimeDropdown.tsx` (the DS `TemporalCore/TimeDropdown` look: `dropdownMenuClassNames`, a
`scroll-fade` list with no tab stop, the DS option classes and `Check`; kept mounted through its
`motion-popup` exit by `usePresence`) on the behaviors `timeList` primitive: its `list` and `option` parts (`usePart`, under DS's
`time-dropdown` / `time-dropdown-option` slots), its control bound to the `div.relative` by a ref
(`bindControl`: that div must keep no `data-slot`), and `anchorAttrs` on the focused segment.
`lib/useTimeDropdown.ts` keeps only DS's own keys and `pickedValue`; the range twin reuses it
per field. Options are `timeOptions(timeStep)`; inline under the field (no portal).

- Opens on focus of any segment, closes when focus leaves the field; a press on the list keeps focus
  on the segment (`mousedown` prevented).
- Keys, captured around the group (DS `useTimeDropdownKeyCapture.ts`): open, ↑/↓ move the highlight
  (wrapping; from none ↓ is the first, ↑ the last), Enter picks and closes, Escape closes (all the
  `timeList`'s), ←/→ are swallowed; closed, Enter opens (`timeList`), ↑/↓ and digits on a time
  segment are swallowed (the twin's, OB-DI5). A handled key is
  `preventDefault`ed (the kernel segment keydown and a layer's Escape honour it); nothing stops
  propagation.
- Highlight: the option closest to the value (minutes of the day, the first on a tie), set again
  when the value or step changes, kept while a key moves it and across a close (Escape, then Enter
  reopens on it); scrolled into view (`block: 'nearest'`); a mouse move drops the keyboard look.
- Pick: reason `item-press` through the kernel `setValue` (cancelable). A time input takes the time;
  a date-time keeps its date at that time with seconds `00`; an empty or half-typed one takes today,
  read at the pick.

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

TimeDropdown (R170):

- **OB-DI4** fixed: option labels follow the input's hour cycle (`DateFormatProvider`, else the
  user's language); DS labels default to 24 h while en-US segments show 12 h.
- **OB-DI6** fixed: while the list is open the focused segment carries `aria-controls` (the list
  id) and `aria-activedescendant` (the highlighted option). No `aria-expanded`: a `spinbutton`
  can't take it (axe `aria-allowed-attr`).
- **OB-DI7** fixed: options are `div[role=option]` with no tabindex (DS: tabbable `button`s), so Tab
  moves between segments as without the list.
- **OB-DI5** copied: after Escape, digits and ↑/↓ on a time segment are swallowed until the field is
  focused again (date segments are not); while open, ↑/↓/←/→ are swallowed on date segments too.
- **OB-DI13** copied: a pick zeroes the seconds at `granularity='second'`.
- **T18-R2** changed (K8, MIGRATION.md → `escape-routing`): inside a lab Drawer or Dialog,
  Escape with the list open closes the list only; the next Escape closes the overlay. DS (Zag)
  closes both at once, its layer at document capture; the kernel layer hears Escape after the
  field (UI SDK f29cbc41).
- **OB-R8** not reproduced for DateInput / TimeInput (Task 0 baseline: DS keeps focus on a mouse
  pick), so no item; the lab keeps focus too.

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

As DS (`T`, `T--input-group`, `T--input-group--addon`), plus `T--segment-<type>`, `T--clear`,
`T--time-dropdown` and `T--time-dropdown--option`. `data-segment` and `data-placeholder` stay as CSS / compat hooks.

## Migration

`MIGRATION.md` → `date-input-api`.
