# Lab TimeInput — API

DS `TimeInput` on the behaviors `timeInput` primitive, drawn by the lab DateInput body
(`lab/components/DateInput/lib/DateInputBody.tsx`, `kind='time'`). No Ark, Zag, react-aria, react-stately
or date library is reachable (`lab/tests/noArk.test.ts`). Values are ISO times (`API_CONVENTIONS.md` §6).
Everything not listed here is as the lab DateInput (`lab/components/DateInput/API.md`).

## Parts and markup

```
div[data-slot=time-input][data-testid=T]        wrapper: className, style, data-testid, data-*, events; min-w-156
  div[data-slot=input-group][data-size]         DS InputGroup (T--input-group)
    div[data-slot=input-group-addon]            Clock icon (T--input-group--addon), showIcon
    div.relative.flex-1.h-full                  no data-slot (InlineEdit selects it); pl-12 without the icon
      span[aria-hidden]                         DS TemporalPlaceholder "Select time", while no segment is filled and none is focused
      div[data-slot=input][role=group]          kernel root: id, aria-label/-labelledby/-describedby, aria-invalid,
                                                aria-disabled, data-readonly="true", ref
        span[role=spinbutton][data-segment][data-placeholder]   T--segment-<hour|minute|second|day-period>
        span[aria-hidden]                       literals, all the locale's (`:`, the space before AM)
        span                                    "Selected Time: 10:00 PM" (`hidden`, while a value exists)
        input[type=hidden]                      name, form, the ISO time
      div[data-slot=time-dropdown][role=listbox]  T--time-dropdown, with T--time-dropdown--option options (as DateInput)
    div[data-slot=input-group-addon] > button[aria-label=Clear]   T--clear; while a segment is filled and not read-only
```

The layout is the locale's time layout (react-aria's for DS), bidi marks dropped. Every literal is a
locale literal: the `TemporalSegment` literal variant, never faded when disabled (DS: all react-aria
literals). The hour cycle is `DateFormatProvider.hourCycle`, else the user's language.

## Props

```ts
type TimeInputValueChangeReason = DateInputValueChangeReason;
// 'input-change' | 'step-key' | 'paste' | 'clear-press' | 'item-press' | 'reset'
type TimeInputValueChangeDetails = ChangeDetails<TimeInputValueChangeReason>;

interface TimeInputProps extends Omit<DateInputProps, 'granularity' | 'onValueChange'> {
  // value / defaultValue / min / max: 'HH:mm' | 'HH:mm:ss' ('hour' → 'HH:00'), null for none
  granularity?: 'hour' | 'minute' | 'second';   // 'minute'
  onValueChange?: (value: string | null, details: TimeInputValueChangeDetails) => void;
}
```

Placeholder default "Select time". `showTimeDropdown` / `timeStep` (30) show the lab TimeDropdown,
as DateInput (`lab/components/DateInput/API.md` → TimeDropdown); a pick emits the time with reason `item-press`.
Value boundary, `details`, placement (OB-DI9) and the lab `Field` join: as DateInput.

## Named items

Fixed, as DateInput (`time-input-api` row 8): **OB-DI2** `name` submits the ISO time, **OB-DI3**
out of range is `aria-invalid`, **OB-DI8** Clear focuses the hour, **OB-DI9** `id` / `aria-*` on
the group, **OB-DI10** a value that becomes partial emits `null`, **OB-DI11** one change per
finished segment, **OB-DI15** read-only segments stay `role=spinbutton` with `aria-readonly`,
**OB-DI17** a locale writing AM/PM first keeps it.

Copied: **OB-D6** the hour cycle follows the user's language unless `DateFormatProvider.hourCycle`
is set; on a 12 hour clock Home / End give 12 / 11 while `aria-valuemin` / `-max` are 1 / 12
(react-aria; `checkPattern` runs on a 24 hour hour for that reason).

Differs, named: **T6-R1**, **T6-R2** (the description reads `Selected Time: 10:00 PM`), **T6-R3**
(AM/PM `inputmode="text"`), as DateInput. Dropped markup: react-aria ids,
`data-react-aria-pressable`, the inline `caret-color`, the U+2066 / U+2069 bidi literals (**OB-R10**).

TimeDropdown: **OB-DI4**, **OB-DI6**, **OB-DI7** fixed; **OB-DI5**, **OB-DI13**, **T18-R2** copied; **OB-R8**
not reproduced (DS keeps focus on a mouse pick); as DateInput.

## Test ids

As DS (`T`, `T--input-group`, `T--input-group--addon`), plus `T--segment-<type>`, `T--clear`,
`T--time-dropdown` and `T--time-dropdown--option`.

## Migration

`MIGRATION.md` → `time-input-api`.
