# Step 11 recon: DateInput and TimeInput

Read-only recon. Paths are relative to the repo root unless they start with `UISDK/` (=
`scratchpad/uisdk`), `RA/` (= `node_modules/.pnpm/react-aria@3.50.0_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/react-aria/dist/private`)
or `RS/` (= `node_modules/.pnpm/react-stately@3.48.0_react@19.3.0/node_modules/react-stately/dist/private`).
DS = `packages/design-system/src/components`. Versions: `@react-aria/datepicker` 3.17.1 and
`@react-stately/datepicker` 3.17.1 are re-export shims over `react-aria` 3.50.0 and `react-stately`
3.48.0; `@internationalized/date` 3.12.4 (`packages/design-system/package.json:115,183-185`).

Scope note: the DS DateInput has **no popover and no Calendar**. The "calendar" is
`Calendar`, which embeds `DateInput` in its header (`DS/Calendar/CalendarInputHeader.tsx:70-165`).
The only popup in these components is the inline **TimeDropdown** (`showTimeDropdown`). The
Calendar/DatePicker popover belongs to the Calendar recon.

---

## 1. DS public API, parts, stories, tests

### 1.1 Files

| File | Role |
| --- | --- |
| `DS/DateInput/DateInput.tsx` | public root; `useDateFieldState` + `useDateField` (react-aria) |
| `DS/TimeInput/TimeInput.tsx` | public root; `useTimeFieldState` + `useTimeField` |
| `DS/DateInput/internal/DateInputInternal.tsx` | shared body for both (InputGroup, icon, placeholder overlay, segment group, clear, TimeDropdown) |
| `DS/TemporalCore/*` | `TemporalSegment` (`useDateSegment`), `TemporalSegmentGroup` (DS segment order), `TemporalClear`, `TemporalPlaceholder`, `TimeDropdown`, `useTimeDropdownKeyCapture`, `utils.ts` (month names, default placeholders), `props.ts` |
| `DS/DateFormatProvider/*` | app-wide `order` (`day-first` default) and `hourCycle` (12/24/undefined=locale) |
| Shared with | `DS/DateRangeInput/*` (TemporalCore), `DS/Calendar/CalendarInputHeader.tsx`, `DS/InlineEdit/InlineEditTime.tsx:32`, `InlineEditDate*.tsx`, `InlineEdit/dateValueCast.ts`, `InlineEditControl.tsx:194-199` (CSS hooks) |
| DS barrel | `packages/design-system/src/index.ts:3-28` re-exports `CalendarDate`, `CalendarDateTime`, `Time`, `ZonedDateTime`, `parseDate`, `parseDateTime`, `parseTime`, `parseZonedDateTime`, `today`, `getLocalTimeZone` from `@internationalized/date` |

### 1.2 Props

`TemporalInputCommonProps` (`DS/TemporalCore/props.ts:16-31`): `HTMLAttributes<HTMLDivElement>`
minus `onChange`/`defaultValue`, `TestableProps`, `showIcon` (true), `error` (false), `disabled`
(false), `readOnly` (false), `placeholder`, `size` (`'default'|'medium'|'small'|'inline-edit'`,
default `'default'`). `TemporalInputTimeProps` (`props.ts:42-47`): `showTimeDropdown`, `timeStep`
(default 30, `DateInput.tsx:66`, `TimeInput.tsx:62`).

DateInput (`DS/DateInput/DateInput.tsx:25-51`): `value`/`defaultValue: DateValue | null`,
`onChange(DateValue | null)`, `minValue`, `maxValue`, `placeholderValue: DateValue`, `name`,
`autoFocus`, `isRequired`, `ref: Ref<HTMLDivElement>`; `granularity` `'day'` (default,
`:64`) forbids `showTimeDropdown`/`timeStep` at type level; `'hour'|'minute'|'second'` allows them.
TimeInput (`DS/TimeInput/TimeInput.tsx:24-48`): same with `TimeValue`, `granularity`
`'hour'|'minute'|'second'` (default `'minute'`, `:60`).

Not props: `hourCycle` (provider only, `DateInput.tsx:86`, `TimeInput.tsx:78`), `locale` (react-aria
`useLocale()` = `navigator.language`), `form`, `validate`, `isDateUnavailable`, `aria-label` routing.

Defaults hard-coded into react-aria: `shouldForceLeadingZeros: true` (`DateInput.tsx:106`,
`TimeInput.tsx:97`), `createCalendar` (gregorian etc.), default placeholder text
`getDefaultTemporalPlaceholder` (`TemporalCore/utils.ts:29-40`): "Select a date", "Select date and
time", "Select time".

### 1.3 DOM (what the DS CSS and InlineEdit read)

```
div[data-slot=date-input|time-input][data-testid=T]  ← ...wrapperProps (id, aria-*, data-*, events), className
                                                       min-w-256 flex-1 (date) / min-w-156 (time)  DateInput.tsx:122-128, TimeInput.tsx:113-119
  div[data-slot=input-group][role=group][data-size][data-testid=T--input-group]   InputGroup.tsx:104-120
    div[data-slot=input-group-addon][role=group][data-align=inline-start]  (icon; testid T--input-group--addon)   only if showIcon
    div.relative.flex-1.h-full (pl-12 when no icon; onKeyDownCapture)       DateInputInternal.tsx:145-146
      span[aria-hidden] placeholder overlay (TemporalPlaceholder)            :148-150, only when !hasValue && !focused
      div[data-slot=input][role=group] ← react-aria fieldProps + ref         :151-164
          aria-invalid={error} aria-disabled={disabled} data-readonly={readOnly}, style unicode-bidi:isolate,
          aria-describedby → hidden "Selected Date: January 1, 2026" node (react-aria useDescription)
          opacity-0 while the overlay shows; cursor-not-allowed when readOnly
        span[role=spinbutton][data-segment=day|month|year|hour|minute|second|dayPeriod][data-placeholder]   (editable)
        span[aria-hidden] literal (" ", ", ", ":", "⁩", ...)
      div[role=listbox][aria-label="Time selection"] > button[role=option][aria-selected]  (TimeDropdown, inline, absolute)
    div[data-slot=input-group-addon][data-align=inline-end] > button[aria-label=Clear]   :179-183, only hasValue && !readOnly
```

InputGroup state selectors key on the segment group: focus ring `has-[[data-slot=input]:not([data-readonly=true]):focus-within]`,
error `has-[[data-slot][aria-invalid=true]]`, disabled `has-[[data-slot=input][aria-disabled=true]]:opacity-50`,
hover `has-[[data-slot=input]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true]):not(:focus-visible)]:hover`
(`DS/InputGroup/InputGroup.tsx:41-78`). InlineEdit: `[&_[data-slot=input-group-addon]]:px-6` and
`[&_[data-slot=input-group]>div:not([data-slot])]:pl-0` (`DS/InlineEdit/InlineEditControl.tsx:194-199`):
the lab must keep the segment wrapper `div` **without** a `data-slot`.

Segment styling (`DS/TemporalCore/TemporalSegment.tsx:18-45`): editable `px-1 focus:bg-bg-fill-brand
focus:text-text-primary-alt hover:bg-states-primary-default-alt cursor-text`; placeholder
`text-text-secondary`; disabled `cursor-not-allowed`; literal `select-none`; `Literal` separators
`opacity-50` when disabled (`TemporalSegmentGroup.tsx:19-37`).

### 1.4 Test ids, analytics

- Cascade: root `T`, `T--input-group` (`DateInputInternal.tsx:68`, `useTestId('input-group')`),
  addons `T--input-group--addon` (`InputGroupAddon.tsx`, `useTestId('addon')` under InputGroup's
  provider). Segments, clear button, dropdown, options have **no** test ids.
- Analytics: wrapper-level by the metrics contract (comments at `DateInput.test.tsx:8-12`,
  `TimeInput.test.tsx:8-13`): consumer `data-*` lands on the outer `div[data-slot=date-input]`;
  segments and Clear inherit through `closest()`. No `ANALYTICS_GAPS.md` exists for DateInput or
  TimeInput (InlineEdit has one).

### 1.5 Stories

`DS/DateInput/DateInput.stories.tsx` (title `Inputs Date/DateInput`): Basic (args, `dropdownRoom`
decorator 360px), WithIcon, States (default/disabled/error × empty/filled `2026-01-01`), Sizes,
Filled (date; 24h and 12h date+time `2026-01-01 22:00` in providers; no icon), Granularity (day/hour/
minute/second × 12h/24h, placeholders = granularity names), WithFieldComponents (controlled
`useState<CalendarDate|null>`, `FieldAction` "Set now", error variant with `today()`), DateOrderComparison,
HourCycleByContext, ReadOnly (`data-testid='date-input-read-only'`, `'date-input-read-only-datetime'`).
Story rule violations to fix in the lab copies: inline arrow `onChange={v => setValue(v as ...)}`
(`:242`, `:251`), decorator inline style `minHeight`.

`DS/TimeInput/TimeInput.stories.tsx` (`Inputs Date/TimeInput`): Basic, States (`Time(22,0)`,
`Time(14,30)`), Icon, Sizes, Filled (24h/12h), Granularity, TimeDropdownSteps (15/30/60 × 12h/24h,
`showTimeDropdown`), ReadOnly (`time-input-read-only`, `-12h`, `-24h`). Stories **without a
provider render in the browser locale** (en-US Chrome: 12h "10:00 PM").

### 1.6 Unit tests (`DateInput.test.tsx`, `TimeInput.test.tsx`)

Identical shape, 10 tests each: analytics id and props on the wrapper `div`; no analytics id on any
inner `span` or the Clear button; clicks on Clear and on the wrapper resolve to the wrapper id;
attribute survives a rerender; InputGroup heights `h-36/h-32/h-24/h-28` via `T--input-group`.
No behavior (typing, arrows, onChange) is unit-tested in DS.

### 1.7 E2E (every scenario)

`DS/DateInput/DateInput.e2e.ts` (story helper `inputs-date-dateinput`):
- Visual: Basic, With Icon, States, Sizes, Filled, Granularity, With Field Components, Date Order
  Comparison, Hour Cycle By Context, Read Only (10 screenshots, baselines in `DateInput.e2e.ts-snapshots/`).
- Interactions: focus highlight on first `[data-segment=day]` (screenshot); typing `15` into day →
  `toHaveText('15')`; `[data-segment=dayPeriod]` text `/^(AM|PM)$/` (Filled); Read Only has no
  `button[type=button]`; Read Only day segment `aria-hidden=true`, no `tabindex`, not focusable.
- Accessibility: Tab from page focuses the first `[data-segment]`; ArrowRight day → month.

`DS/TimeInput/TimeInput.e2e.ts` (`inputs-date-timeinput`):
- Visual: Basic, States, Sizes, Filled, Granularity, Time Dropdown Steps, Read Only (7).
- Interactions: focus highlight on hour (screenshot); type `09` → hour `09`; dayPeriod AM/PM;
  click hour in Time Dropdown Steps → `getByRole('listbox', { name: 'Time selection' })` visible;
  Read Only no buttons; Read Only hour aria-hidden/no tabindex/not focusable.
- Accessibility: ArrowRight hour → minute.

All locators use `[data-segment=…]` (not a test id; legacy, like `data-slot`). `toHaveText` on a
segment requires the segment's **text content** to be the value: an `<input>` segment would break it.

---

## 2. Runtime behavior the current engine gives

### 2.1 Segment list (react-stately `useDateFieldState`, `RS/datepicker/useDateFieldState.mjs`)

- Segments come from `Intl.DateTimeFormat(locale, opts).formatToParts`; with
  `shouldForceLeadingZeros` opts are `year numeric, month/day/hour/minute/second 2-digit`
  (`RS/datepicker/utils.mjs` `getFormatOptions`, TWO_DIGIT_FIELD_OPTIONS), `hour12` from
  `hourCycle` (undefined → locale), `timeZone` UTC unless a `ZonedDateTime` (then a
  `timeZoneName: 'short'` literal-like segment is added, not editable).
- Display segments by granularity: `era?, year, month, day, hour, [dayPeriod if h12], minute, second`
  sliced to the granularity (`useDateFieldState.mjs` `displaySegments`); TimeInput uses
  `maxGranularity: 'hour'` (`RS/datepicker/useTimeFieldState.mjs`).
- Hour segments are wrapped in `⁦` … `⁩` literal segments (RTL guard, `processSegments`).
- Placeholder text per locale (`RS/datepicker/placeholders.mjs:123-127`): en `yyyy`/`mm`/`dd`, ru
  `гггг`/`мм`/`дд`; time fields `––` (two en dashes); dayPeriod placeholder = the formatted value
  ("AM").
- Bounds (`RS/datepicker/IncompleteDate.mjs` `getSegmentLimits`): year 1–9999, month 1–12, **day
  1–31 always** (calendar max, not the month's), hour 0–23 or 1–12 (h12) or 0–11 (h11), minute/second
  0–59, dayPeriod 0–1.

**DS reshapes the list** (`TemporalSegmentGroup.tsx:50-171`): for any input with date parts, locale
order and locale literals are discarded: `day " " month ", " year` (`day-first`) or `month " " day ", " year`
(`month-first`), then `" "` and the react-aria time segments from `hour` on (`:80`, which drops the
leading `⁦` but keeps the trailing `⁩`). Time-only (TimeInput) renders react-aria's list
as is (locale literals, bidi marks). DOM order = visual order, and react-aria's focus manager walks
the DOM, so arrows follow the DS order.

Display text (`TemporalSegment.tsx:8-16`, `TemporalSegmentGroup.tsx:88-91`): month value → English
short name `Jan`…`Dec` from `Calendar/const.ts` (`TemporalCore/utils.ts:1-17`), **locale-independent**,
placeholder `mm`; day loses its forced leading zero (`01` → `1`); dayPeriod upper-cased; everything else
2-digit (`09`).

### 2.2 Value model

- `useControlledState(value, defaultValue ?? null, onChange)`; display is a separate
  `IncompleteDate` (`IncompleteDate.mjs`) holding per-field numbers.
- `setSegment`/`increment` → `setValue(IncompleteDate)`: if every display segment is set
  (`isComplete`) and `toValue(...)` round-trips (`validate`: e.g. Feb 30 → `set` constrains to Feb
  28, mismatch → invalid) **and** differs from the current value → `onChange(newDateValue)` and
  display resets to the value; otherwise the display keeps the partial/invalid fields
  (`useDateFieldState.mjs` `setValue`).
- Consequences: (a) typing a year digit by digit into an otherwise full date emits **four**
  onChanges (`0002`, `0020`, `0202`, `2026`): each digit completes a valid date; (b) emptying one
  segment of a full value emits nothing: the old value stays committed while the field shows a
  partial; (c) Feb 30 is shown, not committed.
- `confirmPlaceholder` on blur-within (complete but invalid → constrain + emit) and
  `commitValidation`: **dead in DS**, see D1.
- Controlled value that the parent does not update: after a completing edit the display resets to
  `calendarValue` ("reset in case prop isn't updated"), so the field snaps back.
- Clear: `state.setValue(null)` → display reset, `onChange(null)` if the value was non-null.
- `granularity` that the value lacks throws `Invalid granularity minute for value 2026-01-01`
  (`RS/datepicker/utils.mjs` `useDefaultProps`); `CalendarInputHeader.tsx:58-63` rebuilds values to dodge it.
- TimeInput: `placeholderValue` defaults to `new Time()` (00:00); emitted value is a `Time` unless
  the value carried a date (`useTimeFieldState.mjs`).
- Placeholder start for an empty segment on arrow (`createPlaceholderDate`): today at 00:00 in the
  local zone, so day/month/year → today's, hour → 0 (12 AM on h12), minute/second → 0, **regardless
  of direction**.

### 2.3 Keyboard (`RA/datepicker/useDateSegment.mjs`, `RA/spinbutton/useSpinButton.mjs`, `RA/datepicker/useDatePickerGroup.mjs`)

| Key | Behavior |
| --- | --- |
| digit | `enteredKeys + key`; must be a valid partial number (locale `NumberParser`); if > max, the digit alone; `setSegment`; advance (`focusNext`) when `Number(combined+'0') > max` or length ≥ digits of max; else keep buffer. Month `1` waits, `13` → 3 + advance; day `3` waits, `35` → 5 + advance; day `0` → shows `0` (DS strips), waits; year advances after 4 digits; hour h12 `1` waits, `2`→ advance; h23 `3` → advance. |
| letter on dayPeriod | locale `startsWith(am/pm, key)` (`useFilter` base sensitivity) → set + `focusNext`; other letters ignored. Non-digit chars in numeric segments ignored (no separator-advance). |
| ArrowUp/Down | `increment/decrement` (cycle with wrap; empty → placeholder value, see 2.2). Minute/second step by 1. |
| PageUp/Down | `PAGE_STEP` year 5, month 2, day 7, hour 2, minute 15, second 15; minute/second **round** to the step (`cycleValue(round=true)`: 07 PageUp → 15, PageDown → 00). |
| Home/End | `decrementToMin/incrementToMax`; hour on h12 Home → **12**, End → **11**; day End → 31 even in Feb. |
| ArrowLeft/Right | `focusPrevious/focusNext` (tabbable walker, no wrap), `preventDefault` + `stopPropagation`; RTL by geometry. |
| Backspace / Delete | identical: if the segment shows its placeholder → `focusPrevious`; else drop the last char of the shown (padded) text: `15`→`1`, `05`→`0`→cleared, month `01`→cleared, year `2026`→`202`; buffer continues from there. dayPeriod → cleared. |
| Tab | native: **every editable segment has `tabIndex=0`**, so Tab walks segments one by one, then Clear (a real button), then the TimeDropdown options if open (see D7). |
| Ctrl/Cmd+A | prevented. Modifier keys otherwise ignored. |
| Alt+ArrowDown | opens a picker only when `state.setOpen` exists (not here). |
| Enter | nothing (react-aria); DS TimeDropdown capture opens the dropdown (2.6). |

Input path: React `beforeinput` is not used; `useEvent(ref,'beforeinput')` cancels every native
beforeinput and maps `insertText` → `onInput`, `deleteContent*` → backspace, composition is reverted on
`input`; `selectionchange` collapses any selection inside a segment; focus collapses the selection
and scrolls the segment into view; segments `contentEditable` + `caret-color: transparent`.
Unmounting the focused segment moves focus to the previous (or next) one.
Paste: `insertFromPaste` has `data == null` → ignored (no paste support).

### 2.4 Pointer

Segments stop `pointerdown`/`mousedown` propagation and take native focus. A press on the group
outside a segment (literal, gap) → `focusLast`: the segment before the press target, else the last
one, then back over placeholders (empty field → first segment) (`useDatePickerGroup.mjs` `focusLast`).
The leading icon addon only focuses `input, textarea` (`InputGroupAddon.tsx` `handleClick`), which
do not exist → a click on the icon does nothing. The placeholder overlay is `pointer-events-none`,
the (opacity-0) segments underneath take the click.

### 2.5 ARIA

- Segment group: `role=group`, `id`, `aria-disabled` (disabled), `aria-describedby` → a hidden
  description `Selected Date: <formatValue({month:'long'})>` / `Selected Time: …` while a value exists
  (`RA/datepicker/useDateField.mjs`); DS adds `aria-invalid={error}`; no accessible name (consumer
  `aria-label` lands on the wrapper).
- Editable segment (`useDateSegment.mjs` return): `role=spinbutton` (`textbox` on iOS),
  `id`, `aria-label` = `Intl.DisplayNames(dateTimeField)` name ("day", "month", "year", "hour",
  "minute", "second", "AM/PM"), `aria-valuenow` (value), `aria-valuemin/max` (bounds above),
  `aria-valuetext` ("Empty" when placeholder; month `"01 – January"`; hour `"10 PM"`; else the
  text), `aria-readonly`, `aria-required` (`isRequired`), `aria-invalid="true"` when
  `state.isInvalid` (= `error` **or** min/max violation), `aria-describedby` on the first editable
  segment only (all when invalid), `data-placeholder`, `contentEditable`, `inputMode=numeric` (not
  dayPeriod), `enterKeyHint=next`, `spellCheck=false`, `autoCorrect=off`, `tabIndex=0` (none when
  disabled), `style={caretColor:'transparent'}`. DS adds `data-segment`.
- Value announcements: `useSpinButton` announces `aria-valuetext` assertively on each change
  while focused (LiveAnnouncer).
- Disabled: segments still spinbuttons, `aria-disabled`, not tabbable/editable; Clear shown but
  `disabled`. Read-only: DS renders segments as `aria-hidden` plain spans (`TemporalSegment.tsx:74-93`),
  no Clear.
- `isRequired` → only `aria-required`; validation errors (`rangeUnderflow` etc.) are computed but
  never displayed or exposed except via `aria-invalid` on segments.

### 2.6 TimeDropdown (`DS/TemporalCore/TimeDropdown.tsx`, `useTimeDropdownKeyCapture.ts`, `DateInputInternal.tsx:89-139`)

- Rendered only when `showTimeDropdown` and the input has time segments. Opens on focus of **any**
  segment (`:89-94`, date segments too); closes on any segment blur (`:96-99`, it reopens on the next
  segment's focus).
- Inline (no portal): `absolute left-1/2 -translate-x-1/2 top-full mt-4 z-50 h-240 min-w-full p-0`
  with `dropdownMenuClassNames`, DS ScrollArea (Ark) inside, `p-8 gap-1` list.
- Options: every `timeStep` minutes over 24 h (`:47-60`), labels `HH:mm` (24) or `hh:mm AM` (12)
  with **`hourCycle` default 24** (`:111`); current value gets `bg-states-primary-active` +
  `Check` icon + `aria-selected`; keyboard highlight `bg-states-primary-hover`, mouse move clears the
  keyboard mode.
- Initial highlight = closest option to the value (or none); `scrollIntoView({block:'nearest'})`
  on open/highlight change.
- Keys (capture on the wrapper, `useTimeDropdownKeyCapture.ts:34-53`): open → Up/Down move the
  highlight (wrap), Enter selects + closes, Escape closes, Left/Right are swallowed (no segment
  moves); closed → Enter opens, Up/Down and digits on **time** segments are swallowed.
- Select: date+time keeps the date and sets `hour, minute, second: 0` (`:107-115`); no value → today
  at that time; TimeInput → `Time`. `mousedown` preventDefault on list and options keeps focus.
- A11y: `role=listbox` named "Time selection", options are `button role=option`; no
  `aria-activedescendant`, no `aria-expanded/controls` on the field: the keyboard highlight is
  invisible to AT.

### 2.7 Events

Only `onChange(value | null)`. Consumer `onFocus/onBlur/onKeyDown/...` are HTML props on the
wrapper `div` (bubbling). No `onBlur` of the field, no commit event, no validation callback.
`autoFocus` focuses the first segment in an effect. `name` produces nothing (D2).

### 2.8 Oracle bugs (named, D-numbered)

| id | Bug | Evidence | Lab recommendation |
| --- | --- | --- | --- |
| D1 | Blur never commits: `{...props}` (react-aria `fieldProps` incl. `focusWithinProps.onFocus/onBlur`) is overridden by `onFocus={handleFocus} onBlur={handleBlur}`, so `confirmPlaceholder` and `commitValidation` never run. Feb 30 / day 31 in a 30-day month stays shown, value stale. | `DateInputInternal.tsx:152,162-163`; `RA/interactions/useFocusWithin.mjs:96-100` returns exactly `{onFocus,onBlur}` | constrain + emit on blur (react-aria's intent) |
| D2 | `name` is dead: react-aria returns `inputProps` (hidden input) that DS never renders; no form submission, no reset. | `DateInput.tsx:109-119`, `RA/datepicker/useDateField.mjs` `inputProps` | render the hidden input (`name`, `form`, `disabled`, ISO value) |
| D3 | `minValue/maxValue` violations set `aria-invalid` on segments only; the group's `aria-invalid` (what InputGroup's red border reads) is `error` only. | `DateInputInternal.tsx:156`; `useDateFieldState.mjs` `builtinValidation` | `invalid` = prop OR out of range, on group and segments |
| D4 | TimeDropdown labels default to 24 h when no provider, while segments follow the locale (12 h in en-US): "10:00 PM" field, "22:00" options. | `TimeDropdown.tsx:111`, `DateInput.tsx:86` | resolve the hour cycle once (provider → locale) for both |
| D5 | After Escape (dropdown closed), digits and Up/Down on time segments are swallowed until refocus; while open, Up/Down/Left/Right on **date** segments are swallowed too (dropdown opens on date-segment focus). | `useTimeDropdownKeyCapture.ts:34-53`, `DateInputInternal.tsx:89-94` | scope the capture to time segments; never swallow digits |
| D6 | Dropdown highlight not exposed to AT (no `aria-activedescendant`, field not `aria-expanded`/`aria-controls`). | `TimeDropdown.tsx:197-238` | kernel listbox with virtual focus |
| D7 | Options are tabbable `button`s: Tab from the last segment while open targets an option that unmounts on the segment's blur → focus to `body` (needs probe). | `TimeDropdown.tsx:222-232` | options `tabindex=-1` (or virtual focus); probe first |
| D8 | Clear unmounts itself (`hasValue` false) → focus drops to `body`. | `DateInputInternal.tsx:179-183` | focus the first segment after clear |
| D9 | Consumer `aria-label`/`aria-labelledby`/`aria-describedby` land on the wrapper `div`, not the group or segments; DS Field label is not associated (story admits it, `DateInput.stories.tsx:228-231`). | `DateInput.tsx:122-124` | route aria-* to the group (+ segment labels), join lab `Field` via `useFieldControl` |
| D10 | Partial edit of a committed value keeps the old value committed while the field shows a partial (no onChange). | 2.2 (b) | decision R3 |
| D11 | Year typed digit by digit emits 3 transient values (`0002`…). | 2.2 (a) | decision R3 |
| D12 | `DateFormatProvider` docs promise a per-input `hourCycle` prop that does not exist. | `DS/DateFormatProvider/context.ts:20-23`, `DateFormatProvider.tsx:13-15` | doc fix at swap |
| D13 | Dropdown select zeroes seconds on `granularity='second'`. | `DateInputInternal.tsx:107-115` | keep (parity), note |
| D14 | Value/granularity mismatch throws. | 2.2 | gone with ISO normalization |
| D15 | Read-only segments are `aria-hidden`; the value reaches AT only through the group's description. e2e pins `aria-hidden` + no tabindex. | `TemporalSegment.tsx:74-93`, e2e Read Only tests | keep (e2e parity), keep the group description |
| D16 | Month name English-only (`Jan`) while placeholders, dayPeriod and time literals follow the browser locale. | `TemporalCore/utils.ts:1-17` | keep (look); note |

---

## 3. UI SDK equivalent and what is portable

UI SDK 220c1a0 **has a segmented date/time input**: `UISDK/packages/core/src/components/date-input/`
(`date-input-model.ts` 580 l, `date-input-api.ts` 679 l, `date-input-parts.ts` 403 l,
`date-input.ts` 144 l, `time-input.ts` 156 l), React `UISDK/packages/react/src/{date-input,time-input,date}.tsx`,
tests `UISDK/packages/core/test/date-input.test.ts` (44), `UISDK/tests/specs/date-input*.spec.ts`
(43: behavior, a11y, rtl, ssr), example `UISDK/examples/components/date-input/`. Date foundation
`UISDK/packages/core/src/foundation/date/` (`plain-date.ts` 322, `parse.ts` 325, `format.ts` 186,
`week.ts` 80, `date.ts` 41; public surface `index.ts:4-28`). No `date-field`/`time-field` dirs.

### 3.1 Model (portable almost as is)

- Values are the native input strings: `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm[:ss]`, `HH:mm[:ss]`
  (`date-input-model.ts:1-3`); `partsOf`/`fieldsOf`/`valueOf`/`normalizeValue` (`:420-500`) parse and
  normalize to the granularity (a date-only value fed to a minute input becomes `T00:00`, no throw).
- `typesOf` (`:84-103`), `layoutOf` from `Intl.formatToParts` with bidi marks stripped and `\s`
  normalized (`:119-162`), `dayPeriodsOf` (`:166-182`), `labelOf` via
  `Intl.DisplayNames(dateTimeField)` with English fallback (`:196-211`), `boundsOf` (`:216-238`),
  `typeDigit` (`:287-310`), `typePeriod`, `stepField` with wrap, `stepToEnd`, `pageStepOf`,
  `compareTo` for `min`/`max` (a date-only bound covers the whole day).
- Uses `foundation/date/plain-date.ts` `daysInMonth`, `isoDate`; `parse.ts` `parseDate` for paste.

### 3.2 API (portable with parity knobs)

`date-input-api.ts`: state `{kind, value, fields, fieldsFor, buffer, …}` (`:56-80`), `edit` holds a
buffered segment back (one emit per finished segment, `:262-281`), `insert` (digits, separators
advance, letters for AM/PM, `:376-430`), `remove` (Backspace drops the last typed digit, then
empties, then moves back; Delete empties, `:434-462`), `paste` (ISO, then locale `parseDate`,
`:464-482`), `keydown` (`:484-515`), `beforeinput` (`:519-540`), `adopt` (IME / pre-hydration
text, `:544-575`), `nearestSegment` for presses on the box (`:584-600`), `blur` → `finish`, `reset`,
`restore`, controller `getValue/setValue/clear/focus`. Reasons: `input-change | step-key | paste |
reset | restore | imperative` (`:40-41`).

Slots (`date-input-parts.ts:155-401`): `root` (`role=group`, `data-disabled/readonly/required/invalid/empty`,
form internals: `valueMissing`, `badInput` while partial, range messages), `segment` (an
**`<input type=text>`** per segment with `role=spinbutton`, `aria-valuetext` "Empty", `placeholder`
`––`/`––––`, `size`, `data-type`, `data-empty`, selects on focus), `hidden-input`.

### 3.3 Where UI SDK differs from the DS oracle (each needs a parity knob or a named deviation)

| Topic | DS oracle (react-aria) | UI SDK | Port as |
| --- | --- | --- | --- |
| Segment element | `span` contenteditable spinbutton | `input type=text` | **span** (e2e `toHaveText`, `[data-segment]`, look); contenteditable handling written from §2.3 |
| Order and literals | DS fixed `D Mon, YYYY` / `Mon D, YYYY` + react-aria time literals; TimeInput locale | locale `formatToParts` | kernel `layout` option; lab passes the DS layout |
| Month text | `Jan` (English) | `01` | lab display override (DS util) |
| Day text | `1` (no zero) | `01` | lab display override |
| Typing bound for day | 31 always | month's days | parity: 31 |
| Separators typed | ignored | advance | parity: ignore (or deviation, low value) |
| Page steps | month 2, hour 2 | month 3, hour 3 | parity: 2/2 |
| Minute/second PageUp | rounds to 15 | adds 15 | parity: round |
| Empty + arrow | placeholder (today / 00:00) both directions | today for date parts; min up / max down for time | parity |
| Home/End hour h12 | 12 / 11 | 1 / 12 | parity |
| Delete | = Backspace (last digit) | empties | parity |
| Backspace on padded text | `05`→`0`→empty | buffer-based | parity: operate on shown padded text |
| Invalid day (Feb 30) | held, constrain on blur (dead in DS, D1) | clamped immediately | react-aria intent: hold, constrain on blur |
| Emits while typing year | each digit (D11) | once | decision R3 |
| Partial of committed value | keeps old value (D10) | emits `null` | decision R3 |
| Paste | none | ISO + locale parse | decision R6 |
| Tab | every segment is a tab stop | every segment (native inputs) | same |
| Announcements | assertive valuetext on change | none (native input) | kernel `announce` |

### 3.4 License work

Ported files start with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`
and get a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry (the file has no date entry yet). If any
react-aria/react-stately logic is transcribed (e.g. `cycleValue` rounding, `toHourCycle`), it is
Adobe Apache-2.0 and needs its own notice line; recommendation: write those few functions from the
behavior tables above and cite them as "behavior from react-aria 3.50.0" only.

---

## 4. Kernel fit

### 4.1 Exists

- `definePrimitive` / `slotProps` / `readState` (`packages/behaviors/src/kernel/definePrimitive.ts:45-166`),
  `createChange` (cancelable `(value, details)`), `ChangeDetails`.
- `announce` (`behaviors/announce.ts:51`) for the spinbutton value announcement.
- `formControl.ts`: `controlSelector` already matches `[role="spinbutton"]`, `VISUALLY_HIDDEN` for
  the hidden input; lab `Field` `useFieldControl` (`lab/Field/FieldContext.ts:49-60`) for label/
  description/invalid wiring.
- `text/locale.ts` `userLocale()` (react-aria's default locale source is `navigator.language`
  too; check `navigator.languages[0]` vs `navigator.language` in the probe).
- `listbox` primitive + lab `ScrollArea` + `DS/DropdownMenu/classes.ts` (Ark-free) for TimeDropdown.
- DS Ark/react-aria-free modules the lab can import directly: `DS/InputGroup/InputGroup.tsx`,
  `InputGroupAddon.tsx`, `DS/DateFormatProvider/*`, `DS/TemporalCore/TemporalClear.tsx`,
  `TemporalPlaceholder.tsx`, `utils.ts`, `props.ts` (types), `DS/Calendar/const.ts`. **Not** the
  `TemporalCore` barrel (it pulls `TemporalSegment` → react-aria, `TimeDropdown` → Ark ScrollArea,
  `DropdownMenu` index, `@internationalized/date`).
- Precedents: `primitives/otpInput` (N cells, typing/Backspace/paste, hidden input, `onValueCommit`);
  `primitives/numberInput` (spinbutton ARIA, `step-key` reason, locale number parse).

### 4.2 Missing (proposed)

1. **Date foundation** `packages/behaviors/src/date/` — port `plainDate.ts` (`isISODate`, `isoDate`,
   `daysInMonth`, `addDays/Months/Years`, `clampDate`, `daysBetween`, `weekday`, `startOfWeek`,
   `endOfWeek`, `monthGrid`, `ISODate`), `parse.ts` (`parseDate`, `datePattern`), `format.ts`
   (`dateFormatter`, `formatDate`, `formatDateRange`, `monthNames`, `weekdayNames`, `todayDate`),
   `week.ts` (`firstDayOfWeek`), plus new `time.ts` (`isISOTime`, `parseISOTime`, `formatISOTime`,
   `toHourCycle`/`fromHourCycle`). Shared with the Calendar / DateRangeInput twins: one owner, one
   task. Exported from `@wallarm-org/behaviors` (`index.ts`) so consumers have the "parsing helpers
   from the kernel" §6 promises.
2. **Primitives** `primitives/dateInput/`: `dateInputModel.ts` (UI SDK model + parity knobs),
   `dateInputPrimitive.ts` exporting `dateInput` and `timeInput` (one api, `kind`), unstyled
   `DateInput.tsx` example. Slots: `root` (group), `segment` (`props: { segment }`), `hidden-input`.
   Options: `value`, `defaultValue`, `onValueChange`, `granularity`, `hourCycle`, `locale`, `min`,
   `max`, `placeholderValue`, `layout` (`(types, locale, hourCycle) => LayoutItem[]`, default
   locale `formatToParts`), `disabled`, `readOnly`, `required`, `invalid`, `name`, `form`,
   `autoFocus`, `translations` (`empty: 'Empty'`, `selectedDate`, `selectedTime`). State exposes
   `segments`, `value`, `partial`, `outOfRange`. Api: `setValue`, `clear`, `focus(segment?)`.
   Reasons: `input-change`, `step-key`, `clear-press`, `item-press` (dropdown), `reset`,
   `imperative` (+ `paste` if R6).
3. **contenteditable segment binding** inside the segment slot: native `beforeinput` listener (React's
   is synthetic), composition revert, `selectionchange` collapse, focus collapse + scrollIntoView,
   `caret-color: transparent`, `inputmode`, `enterkeyhint`, refocus on unmount. New code (UI SDK
   uses inputs).
4. **No generic "segmented spin field" primitive.** OTP cells are single-char inputs with a joined
   string and no stepping; NumberInput is one native input; only date/time segments combine
   per-segment bounds, stepping, buffered typing and a composite value. A generic layer would have
   one product (YAGNI). DateRangeInput reuses `dateInput` twice under one group (focus moves across
   the two via a shared `moveFocus` over the root's segment list): give `segment` elements a
   group-scoped order rather than per-instance only, or let the range twin compose two roots.
5. **TimeDropdown**: lab part on the kernel `listbox` in virtual-focus mode (`aria-activedescendant`
   on the focused segment, `aria-expanded`/`aria-controls`), inline absolute like DS (no portal:
   InlineEdit commit-on-blur depends on it, `InlineEditTime.tsx:9-15`).

---

## 5. Forward-looking public API (API_CONVENTIONS.md)

### 5.1 Lab DateInput / TimeInput

```ts
type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';
type DateInputValueChangeReason = 'input-change' | 'step-key' | 'clear-press' | 'item-press' | 'reset' | 'imperative';
type DateInputValueChangeDetails = ChangeDetails<DateInputValueChangeReason>;

interface DateInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'onInvalid'>, TestableProps {
  value?: string | null;            // 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm[:ss]' (by granularity); null = empty
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: DateInputValueChangeDetails) => void;
  granularity?: DateInputGranularity; // 'day'
  min?: string;                     // ISO; date-only bound covers the whole day
  max?: string;
  placeholderValue?: string;        // where an empty segment starts on arrows (default today 00:00)
  name?: string; form?: string;
  required?: boolean; readOnly?: boolean; disabled?: boolean;
  invalid?: boolean;                // default: the lab Field's; out of range is invalid too (D3)
  autoFocus?: boolean;
  showIcon?: boolean;               // true
  placeholder?: string;             // DS defaults kept
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  showTimeDropdown?: boolean;       // time granularities only (type-level, as DS)
  timeStep?: number;                // 30
  ref?: Ref<HTMLDivElement>;        // the segment group (role=group), as DS
}
// TimeInput: value 'HH:mm' | 'HH:mm:ss' ('hour' granularity → 'HH:00'), granularity 'hour'|'minute'|'second' ('minute'),
// TimeInputValueChangeDetails / Reason, min/max 'HH:mm[:ss]'.
```

- Order and hour cycle stay on `DateFormatProvider` (no break; `hourCycle`/`locale` props are
  additive later).
- Placement of props (§11, R71 wrapper-level): `className`, `style`, `data-testid`, `data-*`
  (analytics) on the outer wrapper as today; `aria-label`, `aria-labelledby`, `aria-describedby`,
  `id` move to the segment group (D9). Add `lab/DateInput/ANALYTICS_GAPS.md` (segments, Clear and
  options are internal targets).
- Test ids (additive): `T--input-group` and `T--input-group--addon` kept; new `T--segment-<type>`
  (`day|month|year|hour|minute|second|day-period`), `T--clear`, `T--time-dropdown`,
  `T--time-option` (per test-id pattern; e2e moves off `[data-segment]`). Keep `data-segment` and
  `data-placeholder` as CSS/compat hooks.
- No commit callback: the value is only ever emitted complete, so `onValueChange` is the commit
  (UI SDK has none either). Additive later if InlineEdit wants one.

### 5.2 Breaks vs DS (one MIGRATION.md section each: `date-input-api`, `time-input-api`)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| B1 | `value`/`defaultValue: DateValue \| TimeValue` → ISO string or `null` | literal `new CalendarDate(y,m,d)` → `'YYYY-MM-DD'`, `new CalendarDateTime(y,m,d,h,mi)` → `'YYYY-MM-DDTHH:mm'`, `new Time(h,m)` → `'HH:mm'`; report the rest (`x.toString()` gives ISO for CalendarDate; CalendarDateTime/Time strings carry seconds, the input normalizes them) | TimeInput 1 (`agentic-layer/apps/platform-ui/src/screens/agents/triggers/CronBuilder.tsx:139,190`), DateInput 0 in consumer repos (API_CONVENTIONS counted 4 incl. worktrees); DS stories 20+ |
| B2 | `onChange(v)` → `onValueChange(v, details)` | rename attribute; report handlers that read object fields (`.hour`, `.toDate()`) | 1 (`CronBuilder` `onTime`, reads `.hour/.minute`: report; recipe `const [h, m] = v.split(':').map(Number)`) |
| B3 | `error` → `invalid` | joins `error-to-invalid` | 0 consumers; DS stories 4 |
| B4 | `isRequired` → `required` | rename | 0 |
| B5 | `minValue`/`maxValue` → `min`/`max` (ISO) | rename + B1 literal rule | 0 |
| B6 | `placeholderValue: DateValue` → ISO string | B1 literal rule | 0 |
| B7 | `ZonedDateTime` values (time-zone segment) dropped | report | 0 found |
| B8 | consumer `aria-*`/`id` move from wrapper to the group | report `#id` / `[aria-label]` selectors on the wrapper | 0 |
| B9 | `@internationalized/date` re-exports from the DS barrel (`index.ts:18-29`) | remove at the swap of the **last** temporal twin (Calendar, DateRangeInput); report-only migration `internationalized-date-reexports` | consumers import `Time` from `@internationalized/date` directly (`CronBuilder.tsx:2`) |
| B10 | behavior (no codemod): `name` now submits (D2), blur constrains (D1), out-of-range is red (D3), focus after Clear (D8), labels reach segments (D9) | report-only | — |

At the swap (DS-internal): `Calendar/CalendarInputHeader.tsx` (Ark ↔ react-aria casts),
`InlineEdit/InlineEditTime.tsx`, `InlineEditDate.tsx`, `InlineEditDateTime.tsx`, `dateValueCast.ts`,
`InlineEdit.stories.tsx:181-505`, `DateRangeInput/*` (TemporalCore), `TemporalCore` itself.

API_CONVENTIONS conflict to settle before the range twin: §6 says a range is `[start, end]` with
`null` ends; the task brief says `{start, end}` (UI SDK precedent). Not a DateInput concern; flag
for the DateRangeInput/Calendar recon.

---

## 6. Parity checks for the :6007 probe (DS story vs lab story)

DS ids: `inputs-date-dateinput--<story>`, `inputs-date-timeinput--<story>`; lab: `Behaviors
Lab/Components/DateInput|TimeInput` (title pattern `lab/NumberInput/NumberInput.stories.tsx:45`).
Run Chromium with `--lang=en-US` and once with `ru-RU` (locale literals, placeholders, hour cycle).

| # | Check | Expected (oracle) |
| --- | --- | --- |
| P1 | lookParity on States, Sizes, Filled, ReadOnly | classes + `data-slot`, `data-size`, `aria-invalid`, `aria-disabled`, `data-readonly`, `data-segment`, `data-placeholder` equal; segment wrapper `div` has no `data-slot` |
| P2 | segment ARIA dump (Filled) | `role`, `aria-label`, `aria-valuenow/min/max`, `aria-valuetext` (`Empty`, `01 – January`, `10 PM`), `aria-describedby` only on first, `tabindex=0`, `contenteditable`, `inputmode`, `enterkeyhint` |
| P3 | typing table | day `3`,`5` → `5`+advance; day `0` shows `0`, `05`; month `1` waits, `13` → `Mar`+advance; year 4 digits; hour h12 `1`,`2`; h23 `3`→advance; `a`/`p` on dayPeriod; `/` and letters ignored in numeric segments |
| P4 | onChange log while typing `01012026` into an empty date | DS: one emit at the end; then retype the year in a full date: 4 emits (D11) |
| P5 | arrows | empty day ↑ → today; empty hour ↑/↓ → `12 AM`/`00`; minute 07 PageUp → 15, PageDown → 00; month PageUp +2; hour h12 Home → 12, End → 11; day End in Feb → 31 shown |
| P6 | Backspace/Delete | `15`→`1`→empty→focus previous; Delete identical; month `Jan` → empty; dayPeriod → empty |
| P7 | Feb 30 then Tab out | DS: stays `30 Feb`, no emit (D1); lab: constrains to `28 Feb` + emit (named) |
| P8 | controlled, parent ignores onChange | field snaps back to the prop after a completing edit |
| P9 | Clear | `onChange(null)`, button gone, `document.activeElement` = body (D8) |
| P10 | pointer | click a literal / gap → focuses per `focusLast`; click empty field → first segment; click icon → nothing |
| P11 | Tab order | segments one by one → Clear → next control; Shift+Tab back |
| P12 | TimeDropdown (Time Dropdown Steps) | opens on focus of any segment, closes on blur; Up/Down wrap highlight; Enter selects + closes + seconds 0; Escape closes; then digits swallowed (D5); option labels with/without provider (D4); `scrollIntoView` on open; Tab while open (D7) |
| P13 | providers | `day-first` `1 Jan, 2026 10:00 PM` vs `month-first` `Jan 1, 2026 …`; literal before AM (U+0020 vs U+202F); TimeInput 12h/24h/locale |
| P14 | disabled / readOnly | disabled: spinbuttons `aria-disabled`, no tabindex, Clear disabled; readOnly: `aria-hidden` spans, no tabindex, no Clear, `cursor-not-allowed` |
| P15 | announcements | each step/typed digit announces `aria-valuetext` assertively while focused |
| P16 | sizes in InlineEdit | `InlineEditTime` padding selectors still match (`InlineEditControl.tsx:194-199`) |
| P17 | `autoFocus` | first segment focused after mount |

---

## 7. Risks and decisions (recommendations)

| id | Decision | Recommendation |
| --- | --- | --- |
| R1 | Segment element: span contenteditable (DS) vs input (UI SDK) | **span**: e2e `toHaveText`, look and `[data-segment]` hooks stay; budget for the contenteditable edge cases (IME, Android composition, Safari) and test them in the probe. |
| R2 | Order/literals | kernel `layout` option; lab supplies the DS fixed date layout + locale time literals; TimeInput uses the locale layout. Strip bidi marks (D-note on `⁩`). |
| R3 | Emission semantics (D10, D11) | Adopt UI SDK as named deviations: buffer a segment until done (one emit for a year) and emit `null` when a committed value becomes partial (the field then reports `badInput` / `invalid`). Rationale: a stale committed value under a partial field is the worse lie; InlineEdit commit-on-blur would otherwise save the old value. Needs the user's yes, since it changes onChange counts. |
| R4 | D1 blur commit | fix (react-aria's documented behavior), named. |
| R5 | TimeDropdown bugs D4–D7 | fix all four, named; keep inline placement, look, open-on-focus, Enter-to-open. |
| R6 | Paste | add UI SDK paste (ISO, then locale `parseDate`) as an additive named deviation; low risk, needs `parse.ts` anyway for Calendar. |
| R7 | Locale source | kernel `userLocale()` (`navigator.languages[0]`) vs react-aria `navigator.language`: identical in the probe browser; note in README. |
| R8 | Month names | keep English `Jan…` via `DS/TemporalCore/utils.ts` for look parity; a localized month is a later design decision. |
| R9 | Date libs gate | extend `lab/testing/arkReach.ts:43` regex: `/^(@(ark-ui\|zag-js)\/\|@tanstack\/react-virtual(\/\|$)\|@internationalized\/date(\/\|$)\|@react-aria\/\|@react-stately\/\|react-aria(\/\|$)\|react-stately(\/\|$)\|date-fns(\/\|$)\|dayjs(\/\|$)\|moment(\/\|$)\|luxon(\/\|$))/`, add a `noArk.test.ts` case per family, rename the test title. Note the gate skips type-only imports, so a stray `import type { DateValue }` would still pass: forbid it in review. |
| R10 | `@internationalized/date` re-exports in the DS barrel | keep until the last temporal twin swaps (Calendar uses Ark's `DateValue` from the same lib); then a report-only migration. |
| R11 | Shared foundation | one task ports `foundation/date` for DateInput, Calendar and DateRangeInput; avoid three partial ports. |
| R12 | Consumer churn | tiny: 1 TimeInput site, 0 DateInput sites outside DS; DS-internal swap edits are the real cost (CalendarInputHeader, InlineEdit*). |
| R13 | `useSpinButton` announcements | port with kernel `announce` (assertive), only while focused, to keep AT parity. |
| R14 | Tests | lab `DateInput.test.tsx`: API types (`typeEquals`), the P3–P9 tables as jsdom tests (react-aria-style typing is drivable with `userEvent.keyboard`, per memory note), lookParity vs DS, checkPattern spinbutton; kernel tests port UI SDK `core/test/date-input.test.ts` cases that match the parity knobs. |
