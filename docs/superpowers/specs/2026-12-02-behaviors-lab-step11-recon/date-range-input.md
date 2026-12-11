# Step 11 recon: DS `DateRangeInput` → lab twin

Read-only recon, 2026-12-02, branch `ispashkov/feat-behaviors` (HEAD `1a8a32fb`).

Path shorthands:

- `DRI/` = `packages/design-system/src/components/DateRangeInput/`
- `TC/` = `packages/design-system/src/components/TemporalCore/`
- `RA/` = react-aria 3.50.0 sources, pulled out of the source maps
  (`node_modules/.pnpm/react-aria@3.50.0_…/node_modules/react-aria/dist/private/datepicker/*.mjs.map`,
  `sourcesContent[0]`) into `scratchpad/step11-recon/src/aria-*.ts`
- `RS/` = react-stately 3.48.0, extracted the same way into `scratchpad/step11-recon/src/stately-*.ts`
- `UI/` = UI SDK clone `scratchpad/uisdk/packages/core/src/`

Live probes ran against the Storybook on :6007 (this worktree, pid 6824) with the playwright-core
script fallback. The scripts are `scratchpad/step11-recon/probe/p1.mjs`, `p2.mjs` and `p3.mjs`.
The probe output quoted below is the oracle's golden behavior.

## 0. Headline findings

1. **The DS `DateRangeInput` has no popover, no range calendar and no presets.** It is two
   segmented date fields that share one `InputGroup`, plus a leading icon, a `→` separator, a
   clear button and an optional per-field `TimeDropdown`. The range calendar, the presets and the
   popover live only in DS `Calendar` (Ark DatePicker). Calendar's range header does not use
   `DateRangeInput` at all: it renders two separate `DateInput`s
   (`components/Calendar/CalendarInputHeader.tsx:92-170`). The story text says so too: "pair it
   with `Calendar` in range mode" (`DRI/DateRangeInput.stories.tsx:9`). With the icon: "Decoration
   again, not a trigger — reach for `Calendar` when the icon should open a picker" (`:102`). So
   the twin is **segments × 2 + range state**. Calendar composition belongs to the Calendar twin
   (§4.4).
2. **Start and end are never ordered or validated visibly.** react-stately commits any complete
   range, reversed ones too (`RS/stately-useDateRangePickerState.ts:129-137`). It flags reversal
   only as `rangeReversed` validation (`RS/stately-utils.ts:109-142`). That reaches the segments
   as `aria-invalid="true"` but never reaches the `[data-slot][aria-invalid=true]` hook the
   `InputGroup` CSS reads. Probe: start 15 Mar 2026, end 10 Mar 2026 → `aria-invalid seg: 6,
   slot invalid: 0`, no red border, and `onChange` fires with the reversed range. The Basic story
   docs claim "The end cannot precede the start, so the field cannot produce a range the system
   would reject" (`DRI/DateRangeInput.stories.tsx:93-95`). **That claim is false: oracle bug O1.**
3. The value commits **only when both ends are complete**. A partial edit to an empty range never
   calls `onChange`. Breaking a complete range calls `onChange(null)`
   (`RS/stately-useDateRangePickerState.ts:129-137`). Inside a complete range, every keystroke
   that leaves a valid date commits eagerly (`RS/stately-useDateFieldState.ts:305-335`), so
   typing a year emits 0002 → 0020 → 0202 → 2026 (oracle bug O2; UI SDK buffers the year,
   `UI/components/date-input/date-input-api.ts:280-297`).
4. Arrow keys, auto-advance and Backspace-back all **cross from the start field into the end
   field**. The range group's shared focus manager does this (`RA/aria-useDateRangePicker.ts:125-146`,
   `RA/aria-useDatePickerGroup.ts:20-66`). UI SDK `dateInput` moves focus only inside one root
   (`UI/components/date-input/date-input-api.ts:330-337`, `:423-435`). So the kernel needs one
   range primitive with **one ordered segment list**, not two independent `dateInput`s.
5. Consumers: **1 file** outside DS, `agentic-layer/apps/agentic-console/src/features/agents/RunScopeDialog.tsx:263-268`
   and `:369-375`. It passes `ZonedDateTime` values (`:84-87`, `:120-123`, through
   `as unknown as RangeValue`) with `granularity="day"` and `"minute"`, plus `error=` and
   `data-testid`. No consumer uses `DateRangeProvider`, the `…Value` parts or `useDateRangeContext`.
   Inside the DS, nothing uses `DateRangeInput` (Calendar uses `DateInput`). The break budget is
   tiny.
6. **The range value shape is unresolved.** `API_CONVENTIONS.md:256` (§6, binding) says "a range
   is `[start, end]` with `null` ends". The step 11 task text says `{start,end}`. UI SDK uses
   `[ISODate, ISODate] | null` (`UI/components/date-picker/date-picker.ts:45-48`). I recommend
   `[string, string] | null` (decision D1, §7).

## 1. DS public API

### 1.1 Exports

`DRI/index.ts:1-6`, re-exported from `src/index.ts:346-354`:

- `DateRangeInput`
- `DateRangeInputProps`
- `DateRangeProvider`
- `useDateRangeContext`
- `DateRangeStartValue` / `DateRangeStartValueProps`
- `DateRangeEndValue` / `DateRangeEndValueProps`
- `DateRangeSeparator`

The DS barrel also re-exports `@internationalized/date` classes (`CalendarDate`,
`CalendarDateTime`, `ZonedDateTime`, `Time`, `parseDate`, …, `src/index.ts:18-29`) because they
are the value types.

### 1.2 Props

`DRI/types.ts:10-41`, with the shared props from `TC/props.ts:16-49`. Defaults come from
`DRI/DateRangeContext/DateRangeProvider.tsx:40-56`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | `RangeValue<DateValue> \| null` | — | controlled; `useControlled` (`TC/useTemporalField.ts:11-28`) |
| `defaultValue` | same | `null` | |
| `onChange` | `(RangeValue<DateValue> \| null) => void` | — | only on a complete range or a break to null (§2.6) |
| `granularity` | `'day' \| 'hour' \| 'minute' \| 'second'` | `'day'` | discriminated union: `showTimeDropdown` / `timeStep` are `never` with `'day'` (`DRI/types.ts:21-29`) |
| `showTimeDropdown` | `boolean` | `undefined` | time granularities only |
| `timeStep` | `number` (minutes) | `30` | |
| `error` | `boolean` | `false` | `aria-invalid` on the group and both `data-slot=input` fields |
| `disabled` | `boolean` | `false` | |
| `readOnly` | `boolean` | `false` | segments render inert (§2.3); clear hidden |
| `placeholder` | `string` | `'Select a date range'`, or `'Select date and time range'` for time granularities (`TC/utils.ts:29-39`) | overlay text, not segment placeholders |
| `showIcon` | `boolean` | `true` | `Calendar` icon in the leading addon |
| `size` | `'default' \| 'medium' \| 'small' \| 'inline-edit'` | `'default'` | `InputGroup` heights 36/32/24/28 (`components/InputGroup/InputGroup.tsx:86-91`) |
| `ref` | `Ref<HTMLDivElement>` | — | lands on the **inner `role=group` div** (`DateRangeGroup`), not the outer wrapper (`DRI/DateRangeInput.tsx:60`, `DateRangeProvider.tsx:104`, `DRI/DateRangeGroup.tsx:23-24`) |
| `data-testid`, `className`, `id`, `style`, `aria-*`, `data-*`, handlers | `HTMLAttributes<HTMLDivElement>` minus `onChange` / `defaultValue` | — | land on the outer wrapper `div[data-slot=date-range-input]` (`DRI/DateRangeInput.tsx:48-56`); `className` merges with `min-w-284` |

The hour cycle is **not a prop**. It comes only from `DateFormatProvider`'s `hourCycle`
(`DateRangeProvider.tsx:59-62`), and when that is undefined the browser locale decides. The
segment order (`day-first` default, or `month-first`) also comes from `DateFormatProvider`
(`TC/TemporalSegmentGroup.tsx:173-175`). Context-only fields `required`, `startName` and
`endName` exist nowhere. `required?` is declared on the context type but never set
(`DRI/DateRangeContext/types.ts:22`). No hidden inputs are rendered, so the component does
**not take part in forms**. The `inputProps` from `useDateField` are ignored
(`DRI/DateRangeSegmentGroup.tsx:76`).

### 1.3 Parts and composition

- **Default path.** `DateRangeInput` renders
  `div[data-slot=date-range-input]` › `TestIdProvider` › `DateRangeProvider` ›
  `DateRangeInputInternal` (`DRI/DateRangeInput.tsx:51-82`).
- **Compound path.** `DateRangeProvider` plus `DateRangeStartValue`, `DateRangeSeparator` and
  `DateRangeEndValue`, with `useDateRangeContext` for a custom body
  (`DRI/DateRangeContext/DateRangeProvider.tsx:24-35`). In compound mode:
  - there is no `DateRangeGroup`, so `finalRef` / `groupProps` are never attached;
  - there is no `InputGroup`, placeholder or clear;
  - the `…Value` parts take HTML attributes onto their field wrapper
    (`DRI/DateRangeStartValue.tsx:27-37`, `DRI/DateRangeSegmentGroup.tsx:34-44`, `:136-182`).

  From the source (unverified live, since no story exists): the range focus manager is built on
  `internalRef`, which in compound mode is never attached (`RA/aria-useDateRangePicker.ts:125-133`).
  Each field's own arrow navigation is disabled because the field gets `role=presentation`
  (`RA/aria-useDateField.ts:137`). So **ArrowLeft / ArrowRight do nothing in compound mode**
  (oracle bug O7, probable).
- `useDateRangeContext` throws outside a provider (`DRI/DateRangeContext/useDateRangeContext.ts:19-29`).
  It exposes react-aria internals (`state: DateRangePickerState`, `startFieldProps`, `groupProps`, …,
  `DRI/DateRangeContext/types.ts:10-28`).

### 1.4 Test-id cascade

From the Filled probe:

| Element | Test id |
| --- | --- |
| root wrapper | `{id}` |
| `InputGroup` | `{id}--input-group` (`DRI/DateRangeInputInternal.tsx:33`) |
| both addons (icon and clear) | `{id}--input-group--addon`: **duplicate id on two elements** (`InputGroupAddon`'s own cascade; oracle quirk O6) |
| separator | `{id}--input-group--separator`: nested under `input-group` because `InputGroup` re-provides the test-id context (`DRI/DateRangeSeparator.tsx:18`) |

The segments, the fields and the clear button have no test id. In compound mode there is no
`TestIdProvider`, so the separator gets no test id unless an ancestor provides one.

### 1.5 Analytics

The default is wrapper-level: consumer attributes land on the outer `div`, and none on the inner
divs (`DRI/DateRangeInput.test.tsx:12-15`, `:44-63`). The per-field seam is the compound
`…Value` parts (`:84-160`). There is no `ANALYTICS_GAPS.md` in `DRI/`. The wrapper-level decision
is recorded only in test comments (the contract allows this, `docs/metrics/contract.md:87`).

### 1.6 Stories

`DRI/DateRangeInput.stories.tsx`, title `Inputs Date/DateRangeInput`, tag `alpha`:

| Story | Content | e2e |
| --- | --- | --- |
| `Basic` (`:97-101`) | args-driven; decorator `dropdownRoom` uses an inline `style` and an arrow decorator (`:86-92`); layout padded | Visual |
| `WithIcon` (`:106-117`) | `showIcon={false}` vs default, `defaultValue` a `CalendarDateTime` range with `granularity` day | Visual |
| `States` (`:123-141`) | Default / Disabled / Error columns, each empty + filled (`sampleRange` 2026-01-01 → 2026-01-16) | Visual + 3 interaction + 1 a11y |
| `Sizes` (`:147-181`) | default/medium/small × empty/filled | Visual |
| `Filled` (`:187-205`) | date range (`data-testid='date-range-input-filled'`), minute range in `DateFormatProvider day-first 24h`, no-icon | Visual + separator text |
| `Granularity` (`:211-231`) | 12h vs 24h providers × day/hour/minute/second; `placeholder` set to the granularity word | Visual |
| `DateOrderComparison` (`:237-255`) | day-first vs month-first × empty/date/datetime | Visual |
| `HourCycleByContext` (`:261-276`) | 12h vs 24h, minute range | Visual |
| `ReadOnly` (`:281-302`) | test ids `date-range-input-read-only` and `-read-only-datetime` | Visual + 2 interaction |

### 1.7 Unit tests

`DRI/DateRangeInput.test.tsx`, 10 cases, all analytics:

- wrapper `data-analytics-id` (`:17-23`)
- verbatim `data-analytics-props` (`:25-40`)
- not stranded on inner divs (`:42-63`)
- preserved across rerender (`:65-91`)
- compound start / end / props / isolation (`:94-160`)
- click resolution start / end via `captureAnalyticsClicks` (`:162-181`)

There are **no behavior unit tests** (typing, ranges, clear, controlled).

### 1.8 E2E

`DRI/DateRangeInput.e2e.ts`, story helper id `inputs-date-daterangeinput`:

- **Visual** (9 screenshots, `:17-62`): one per story above.
- **Interactions:**
  - Focus highlight screenshot after clicking `[data-field-type="start"] [data-segment="day"]`
    in States (`:66-74`).
  - The separator test id `date-range-input-filled--input-group--separator` has text `→`
    (`:76-81`).
  - Typing `10` into the start day shows `10` (`:83-92`).
  - Read Only: no `button[type="button"]` inside either test id (`:94-102`).
  - Read Only: the start day segment has `aria-hidden="true"`, no `tabindex`, and cannot be
    focused (`:104-115`).
- **Accessibility:** ArrowRight from the start year focuses the end day (`:119-131`).

The e2e locators **use `data-field-type` / `data-segment`**, not `data-testid`. They are legacy
selectors, but the twin must keep both attributes or every interaction e2e breaks at the swap
(decision D5).

## 2. Runtime behavior of the current engine

### 2.1 DOM (Filled probe, classes and ids stripped)

```
div[data-slot=date-range-input][data-testid].min-w-284
 └ div.(**:data-[slot=input]:first:pr-0 **:data-[slot=input]:last:pl-0)  focus/blur capture
   └ div[data-slot=input-group][role=group][data-size=default][data-testid=…--input-group]
     ├ div[role=group][data-slot=input-group-addon][data-align=inline-start] > svg (Calendar)
     ├ div#ra-id[role=group][data-slot=date-range-group][aria-describedby=<range desc>]
     │   [data-react-aria-pressable]  (ref target; data-disabled/aria-disabled/aria-invalid)
     │  ├ span[aria-hidden] "Select a date range"     (placeholder, only when shown)
     │  └ div.contents ([&>*]:opacity-0 while placeholder shows)
     │     ├ div.relative.h-full(.pl-12 when no icon)          ← consumer attrs in compound mode
     │     │  └ div[role=presentation][data-slot=input][data-field-type=start]
     │     │      (aria-invalid=error, aria-disabled, data-readonly, style unicode-bidi:isolate)
     │     │     ├ span[role=spinbutton][data-segment=day] "1"
     │     │     ├ span[aria-hidden] " "
     │     │     ├ span[role=spinbutton][data-segment=month] "Jan"
     │     │     ├ span[aria-hidden] ", "
     │     │     └ span[role=spinbutton][data-segment=year] "2026"
     │     ├ span[data-slot=date-range-separator][aria-hidden][data-testid=…--input-group--separator] "→"
     │     └ div.relative.h-full > div[role=presentation][data-slot=input][data-field-type=end] …
     └ div[role=group][data-slot=input-group-addon][data-align=inline-end]
         └ div(.invisible when empty) > button[type=button][aria-label=Clear](disabled when empty)
```

- **Segment attributes** (editable):
  - `role=spinbutton`, `aria-valuenow` / `aria-valuemin` / `aria-valuemax`
  - `aria-valuetext`: `"01"`, `"01 – January"`, or `"Empty"`
  - `aria-label`: `"day, Start Date, "` / `"month, End Date, "` (field label `Start Date` /
    `End Date` from `RA/aria-useDateRangePicker.ts:105-113`)
  - `aria-labelledby="<self id> <group id>"`, and `aria-describedby` on non-first segments
  - `contenteditable=true`, `spellcheck=false`, `autocorrect=off`, `enterkeyhint=next`,
    `inputmode=numeric` (none on `dayPeriod`), `tabindex=0`
  - `data-placeholder=true` while empty
  - inline `caret-color: transparent` (`RA/aria-useDateSegment.ts:381-415`)
- **Segment classes:** editable `px-1 focus:bg-bg-fill-brand focus:text-text-primary-alt`,
  hover `bg-states-primary-default-alt`, placeholder `text-text-secondary`
  (`TC/TemporalSegment.tsx:19-46`).
- **Segment layout:** order and literals are DS-normalized, not locale-driven. For `day-first` it
  is `day ' ' month ', ' year [' ' hour ':' minute [':' second] [U+2069] ' ' dayPeriod]`.
  - The day drops its leading zero for display.
  - The month shows a 3-letter English name (`Jan`, from `Calendar/const.ts` `MONTH_NAMES`),
    and the placeholder `mm`.
  - The day and year placeholders are `dd` / `yyyy`; hour and minute show `––`.
  - `dayPeriod` is upper-case and shows `AM` even while empty.
  - Sources: `TC/TemporalSegmentGroup.tsx:52-165`, `TC/TemporalSegment.tsx:8-17`, `TC/utils.ts:9-20`.
- **Stray literal:** react-aria emits a literal `⁩` (U+2069 POP DIRECTIONAL ISOLATE) after the
  minute or second, and DS renders it as its own `span` (probe: `09:30⁩ PM`). It is invisible,
  but it shows up in `textContent`.
- **Group description:** once complete, the group's `aria-describedby` points at a hidden node
  "Selected Range: January 1 to 16, 2026" (`RA/aria-useDateRangePicker.ts:97-104`).

### 2.2 CSS hooks the look depends on

From `components/InputGroup/InputGroup.tsx:19-82`:

- **Focus ring:** `has-[[data-slot=input]:not([data-readonly=true]):focus-within]` (`:50-53`).
  The twin's fields must keep `data-slot=input` and `data-readonly`.
- **Error:** `has-[[data-slot][aria-invalid=true]]` (`:61-66`). Satisfied by the group
  (`data-slot=date-range-group`) or a field (`data-slot=input`) carrying `aria-invalid=true`.
- **Disabled:** `has-[[data-slot=input][aria-disabled=true]]:opacity-50` (`:75-78`), plus
  `data-disabled:opacity-50` on the group (`DRI/DateRangeGroup.tsx:6-12`). Both apply, so in the
  oracle the opacity is effectively 0.5 × 0.5. The screenshots pin that; keep both or pin the
  baseline.
- **Paddings:** `**:data-[slot=input]:first:pr-0 / last:pl-0` (`DRI/DateRangeInputInternal.tsx:58`).
- **Start padding:** `pl-12` on the start wrapper when there is no icon
  (`DRI/DateRangeSegmentGroup.tsx:178`) and on the placeholder (`DRI/DateRangeInputInternal.tsx:71`).
- **Literals when disabled:** `opacity-50` (`TC/TemporalSegmentGroup.tsx:19-31`).

### 2.3 States

- **Read-only** (probe):
  - Segments are plain `span[data-segment][aria-hidden=true]` with no role, no tabindex, and
    `cursor-not-allowed`.
  - Literals are `aria-hidden`. Fields carry `data-readonly=true`.
  - **No clear button**: the whole addon is gone (`DRI/DateRangeInputInternal.tsx:94`).
  - With every segment `aria-hidden`, **a read-only range is invisible to AT**: the group has no
    name and no value (oracle bug O4).
- **Disabled** (probe):
  - Segments keep `role=spinbutton` with `aria-disabled=true`, `contenteditable=false`, and no
    tabindex.
  - Group: `aria-disabled` + `data-disabled`. Fields: `aria-disabled`.
  - The clear button is `disabled` but still visible when filled (`invisible` only when empty).
- **Error:** `aria-invalid=true` on the group and on both `data-slot=input` fields. Nothing
  changes on the segments.
- **Placeholder:** shown when `placeholder && !hasAnyValue && !isFocused`
  (`DRI/DateRangeInputInternal.tsx:54`).
  - Focus is tracked by capture on the outer div.
  - `hasAnyValue` = any editable segment is filled in either field, reported through a
    `useEffect` callback (`DRI/DateRangeSegmentGroup.tsx:80-84`), so it lags one commit.
  - Probe: the placeholder shows initially, hides on focus, and stays hidden after blur when one
    segment is filled.

### 2.4 Keyboard

These are live probe results. Every row was observed in Chromium on :6007.

| Key / input | Result |
| --- | --- |
| Tab / Shift+Tab | every editable segment is its own tab stop: start d → m → y → end d → m → y → Clear (only when it has a value; disabled otherwise, so it is skipped) |
| digits | type per segment, auto-advance when no further digit fits. `15` in day → month. `3` waits (30/31 possible). `3` then `5` → day `5`, advance. `4` → day 4, advance. Month `3` → `Mar`, advance |
| auto-advance at the last start segment | **crosses into the end day** (`typed 2026 -> end:day`) |
| ArrowRight / ArrowLeft | previous/next segment across both fields (start year → end day; end day ← start year). Stops at the ends (ArrowLeft on start day stays; ArrowRight on end year stays) |
| ArrowUp / ArrowDown on empty | seed from today: empty day ↑ → `2` (today is 2 Dec), empty month ↑ → `Dec`. Then step ±1 and wrap |
| PageUp / PageDown | page step, wrapping (`RS/stately-useDateFieldState.ts:153-160`, `PAGE_STEP`): year ±5, month ±2 (probe Dec → Feb), day ±7, hour ±2, minute and second ±15 |
| Home / End | segment min / max (month `Jan` / `Dec`) |
| Backspace | removes the last digit (`2026` → `202` → `20`). On an empty segment it moves to the previous segment, **crossing fields** (end day → start year) |
| Delete | clears the segment (no move) |
| letters in month | `a` ignored (no month-name typeahead in this config) |
| `a` / `p` on dayPeriod | sets AM / PM, then auto-advances (start dayPeriod `p` → end day) |
| Enter | no-op without the dropdown |
| Alt+ArrowDown | react-aria would open a popover (`RA/aria-useDatePickerGroup.ts:25-29`). DS has no popover; `state.setOpen(true)` flips unused overlay state |

### 2.5 Pointer

- Pressing a segment focuses it.
- Pressing anywhere else in the group (separator, gaps, the right edge) focuses the segment before
  the pressed point. When everything is empty it walks back to the **first** placeholder
  (`RA/aria-useDatePickerGroup.ts:70-124`). Probe: a click on the separator or the group's right
  edge → `start:day`.
- Mouse down focuses (`preventFocusOnPress`, then a manual focus on press start). Touch and pen
  focus on press.
- Hovering an editable segment tints its background.

### 2.6 Value, controlled props, events

`useTemporalField` is `useControlled` plus a handler that sets internal state and calls
`onChange` (`TC/useTemporalField.ts:11-28`). react-stately range state
(`RS/stately-useDateRangePickerState.ts:112-137`):

- It keeps a `placeholderValue` holding the partial `{start, end}`.
- Its `setValue(partial)` calls `setControlledValue(null)`, and `onChange` fires only if the
  committed value changes. So:
  - **Empty → partial:** no event.
  - **Partial → complete:** `onChange({start, end})`.
  - **Complete → a segment cleared** (Backspace to empty, Delete): `onChange(null)`. The
    remaining segments stay on screen as partial state.
  - **Complete → another valid complete:** `onChange` on **every** keystroke that leaves a valid
    date. A year typed digit by digit emits 4 times (O2). An invalid date (Feb 30) holds until
    blur, then gets constrained (`RS/stately-useDateFieldState.ts:323-335`, `:422-436`).
- If the parent sets `value=null` while the internal placeholder holds a complete range, the
  placeholder resets (`:121-126`). If it holds a partial range, the partial survives. So a
  controlled reset to `null` **does not clear a half-typed range** (oracle bug O5).
- **Clear button:** `state.setValue(null)` plus a `clearKey` bump that remounts both fields to
  drop their own partial state (`DRI/DateRangeInputInternal.tsx:41-44`, `:75`, `:85`).
  - On a partial range it emits nothing, because the value was already `null`.
  - On a complete range it emits `onChange(null)`.
  - Focus: after a mouse click, the button turns `disabled` and focus drops to `body` (probe).
    After keyboard Enter, `activeElement` stays on the now-disabled button (probe).
- **Ordering and validation:** none enforced or shown (finding 2). The `rangeReversed` validation
  goes only to `aria-invalid` on the segments. There are no `minValue` / `maxValue` /
  `isDateUnavailable` props.
- **Value types:** whatever is passed (`CalendarDate`, `CalendarDateTime`, `ZonedDateTime`).
  Edits keep the incoming type. With `granularity` > day and no value, the first edit produces
  `CalendarDateTime`.
- **No other events.** There is no `onBlur` / `onFocus` / `onFocusChange` wiring (wrapper
  handlers are native DOM handlers on the outer div) and no commit event.

### 2.7 Time dropdown (`showTimeDropdown`, time granularity)

Sources: `DRI/DateRangeSegmentGroup.tsx:86-134`, `TC/useTimeDropdownKeyCapture.ts:23-58`,
`TC/TimeDropdown.tsx`.

- **Open triggers:** focus entering a field opens it (`handleContainerFocus`), and so does a
  click on any segment of that field, **date segments included**. Enter opens it when closed.
  Each field has its own dropdown.
- **Markup:** `div[role=listbox][aria-label="Time selection"]`, absolutely positioned under the
  field (`top-full mt-4`, `h-240`, centered). It holds DS `ScrollArea` with
  `button[role=option][aria-selected]` items every `timeStep` minutes over 24h, labeled
  `hh:mm AM` / `HH:mm` from the hour cycle (default 24). The current value is marked with a
  `Check` icon. It is not a portal and not a layer.
- **Keys while open** (capture phase on the field wrapper):
  - ArrowUp / ArrowDown move a highlight, wrapping. From "none", ↓ goes to index 0.
  - Enter picks; Escape closes.
  - ArrowLeft / ArrowRight are swallowed, and digits pass through to the segment.
- **Keys while closed:** ArrowUp / ArrowDown and digits on a time segment are swallowed.
  **Typing a time is impossible while closed**, and Enter reopens.
- **Picking** sets `hour` / `minute`, with `second` = 0, on the field's value through
  `rangeState.setDateTime`. With no date yet it anchors to **today** (`anchorTimeToToday`,
  `:218-221`, through `@internationalized/date` `now()`).
  - Probe: from an empty start, Enter, ↓↓, Enter → `2 Dec, 2026 12:30 AM`. Focus stays on the
    segment.
  - Probe: a mouse pick on the end dropdown → `2 Dec, 2026 01:30 AM`, but focus ended on
    `body`. Option buttons `preventDefault` on mousedown, yet focus still dropped. Check this
    again in the twin's parity run (possible O8).
- The dropdown closes on blur leaving the field wrapper. Mousedown on the list is prevented, so
  scrolling keeps focus.

### 2.8 Oracle bugs and quirks

Each is named for a deliberate deviation or pinned parity.

| id | Bug | Recommendation |
| --- | --- | --- |
| O1 | reversed range accepted, emitted, never shown invalid; story text claims the opposite | **fix**: reversed = invalid (UI SDK `date-picker-api.ts:262-264` precedent), no value emitted (§5 B7) |
| O2 | eager emit per keystroke inside a complete range (year 0002…2026) | **fix**: UI SDK buffer (`date-input-api.ts:280-297`) |
| O3 | not a form control (no hidden inputs, no `name` / `required`) | additive: `name` / `startName` / `endName` / `form` / `required` (UI SDK `date-picker.ts:243-249`) |
| O4 | read-only range invisible to AT (all segments `aria-hidden`) | fix: read-only segments keep `role=spinbutton` + `aria-readonly`, not focusable (UI SDK and react-aria both do this). Keep **no tabindex** so the e2e `:104-115` still passes; drop `aria-hidden` (that e2e asserts `aria-hidden="true"`, so it needs one line updated; flag in the plan) |
| O5 | controlled `value={null}` doesn't clear a partial range | fix: a parent `null` while the user is not editing clears the partial (UI SDK `fieldsFor` keying, `date-input-api.ts:93-110`) |
| O6 | duplicate `{id}--input-group--addon` test id on the icon and clear addons | keep (it comes from the shared `InputGroupAddon`); note only |
| O7 | compound mode: arrows dead (focus manager on a detached ref) | moot if the compound API is redesigned (§5 B4) |
| O8 | the time dropdown blocks typing a time and drops focus on a mouse pick | keep the blocking (it's the documented DS design, `TC/useTimeDropdownKeyCapture.ts:14-21`); fix the focus drop if confirmed |
| O9 | `DateFormatProvider` doc promises a per-input `hourCycle` prop that doesn't exist (`docs/storybook-docs-findings.md:208-224`) | leave to the DateInput twin decision (shared) |
| O10 | stray U+2069 literal span in time fields | drop it in the twin (it comes from Intl formatting, not a design). Text-content parity checks must normalize it |

## 3. UI SDK equivalent and what is portable

- **`UI/foundation/date/*`** (`plain-date.ts` 322, `parse.ts` 325, `format.ts` 186, `week.ts` 80,
  `date.ts` 41; exports in `index.ts:4-28`). This is the zero-dependency ISO date math:
  `isISODate`, `isoDate`, `addDays` / `addMonths` / `addYears`, `daysInMonth`, `clampDate`,
  `daysBetween`, `monthGrid`, `formatDate` / `formatDateRange` (Intl), `parseDate`,
  `firstDayOfWeek`. **Port it whole** into the kernel (shared by DateInput, TimeInput, Calendar
  and this one).
- **`UI/components/date-input/date-input-model.ts`** (580). The segment model:
  - `typesOf` (`:84`), `layoutOf` (Intl `formatToParts` order, `:119`), `hourCycleOf` (`:105`),
    `dayPeriodsOf` (`:166`), `labelOf` (`:195`), `boundsOf` (`:214`), `clampDay` (`:244`),
    `segmentsOf` (`:266`)
  - `typeDigit` / `typePeriod` (`:304-346`), `stepField` / `stepToEnd` / `pageStepOf` (`:348-387`)
  - `valueOf` / `fieldsOf` / `normalizeValue` / `compareTo` (`:390-548`)

  It produces values `YYYY-MM-DD` / `YYYY-MM-DDTHH:mm[:ss]` / `HH:mm[:ss]` (`:1-3`, `:423-424`).
  **Port it.** It is the shared segment engine. The DS layout differs from Intl (fixed
  `day month, year` or `month day, year`, 3-letter month, unpadded day, `dd` / `mm` / `yyyy`
  placeholders), so the DS twin needs a **layout override** hook (`layout?: (types) => LayoutItem[]`
  or a DS `order`), not Intl's.
- **`UI/components/date-input/date-input-api.ts`** (679). The keyboard / typing / Backspace /
  paste / beforeinput / focus logic:
  - `keydown` `:488-520`, `moveFocus` `:330-337`, `advance` `:423-435`, `remove` `:438+`
  - `isPartial` `:129-136`, `problemOf` (min / max / unavailable) `:141-156`, controller
    `focusSegment` `:579+`

  It is portable, but **scoped to one root**. Cross-field movement needs the segment list to span
  both ends (§4).
- **`UI/components/date-input/date-input-parts.ts`** (403). Slots `root`, `segment` and
  `hidden-input`, with the attrs `role=spinbutton`, `aria-valuetext "Empty"`, `aria-invalid`,
  `data-empty` (`:167`, `:250-293`). This is close to the DS / react-aria markup.
- **`UI/components/date-picker/*`** range mode:
  - `[start, end]` values, committed only when both ends are set (`date-picker.ts:203-209`).
  - A reversed or disallowed typed range is marked invalid, not committed (`date-picker-api.ts:254-264`).
  - A partial range: "One end: no value yet. The other end waits" (`:280-290`).
  - `startName` / `endName`.

  Its inputs are free text, not segments, so take **only the range rules** from it.
- **`UI/components/calendar/*`** (range picking, presets through `DatePickerPresetProps`). This is
  for the Calendar twin, not this one.
- **No UI SDK "date range input with segments" exists.** The range primitive is new code: the UI
  SDK segment engine plus UI SDK range rules.

## 4. Kernel fit

### 4.1 What exists (`packages/behaviors/src`)

- `kernel/definePrimitive.ts:5-50` (`definePrimitive`, `slotProps`)
- `kernel/createChange.ts` (cancelable `ChangeDetails`, `kernel/types.ts:9-16`)
- `behaviors/formControl.ts` (`controlSelector`, which already includes `[role="spinbutton"]`,
  `findControl`, `VISUALLY_HIDDEN`)
- `primitives/field` (the lab Field joins controls through `useFieldControl`,
  `lab/Field/FieldContext.ts:49`)
- `text/locale.ts`
- the reason vocabulary: `input-change`, `step-key` (NumberInput,
  `primitives/numberInput/numberInputPrimitive.ts:15-19`), `clear-press` (Command), `paste`,
  `imperative`
- `react/usePrimitive`, `createParts`, `mergeProps`, `testId`

Segment-like precedent: `primitives/otpInput/otpInputPrimitive.ts` (cells, focus moves, a hidden
input).

There is **nothing date-related** yet: no `date/` folder.

### 4.2 Missing: proposed

| Name | What | Source |
| --- | --- | --- |
| `src/date/plainDate.ts`, `parse.ts`, `format.ts`, `week.ts` (+ tests) | ISO date math, Intl formatting | port `UI/foundation/date/*` (UI SDK header + `THIRD_PARTY_NOTICES.md` entry) |
| `src/primitives/dateInput/dateSegments.ts` | segment model (`typesOf`, `segmentsOf`, `typeDigit`, `stepField`, `valueOf`, `fieldsOf`, `compareTo`) + a **layout override** for the DS fixed order / labels | port `UI/components/date-input/date-input-model.ts` |
| `src/primitives/dateInput/dateInputPrimitive.ts` | single field: slots `root`, `segment`, `hidden-input`; options `value` / `defaultValue` / `onValueChange` / `granularity` / `hourCycle` / `min` / `max` / `disabled` / `readOnly` / `required` / `invalid` / `name` / `form` | port `date-input-api.ts` / `-parts.ts`; **owned by the DateInput twin** |
| `src/primitives/dateRangeInput/dateRangeInputPrimitive.ts` | **new**: one root, two segment sets (`segment` slot prop `end?: boolean`, as UI SDK `DatePickerInputProps.end`), one focus order across both, value `[string, string] \| null`, partial state internal, reversed → `invalid` with no commit, `clear()`, slots `root` (`role=group`), `field` (`{end?}`, `role=presentation`, `data-field-type`), `segment` (`{end?, segment}`), `separator`, `clear`, `hidden-input` (`{end?}`) | composes `dateSegments` × 2 + range rules from `UI/components/date-picker/date-picker-api.ts:254-290` |
| time-dropdown behavior | listbox of steps, open on field focus / click / Enter, capture-key routing (`TC/useTimeDropdownKeyCapture.ts`) | new; shared with DateInput / TimeInput twins. Build on the existing kernel `listbox` and the lab `ScrollArea`, **not** DS `TimeDropdown` (it imports `@internationalized/date` `Time` and DS Ark `ScrollArea`, `TC/TimeDropdown.tsx:12-24`) |

**Implementation note.** Implement the range primitive with the shared segment helper rather than
two nested `dateInput` primitives. `advance()` and `moveFocus` must see one list:
`[...start segments, ...end segments]`. The UI SDK code gets that once `segmentElements()`
returns both ends' segment elements in DOM order and `edit` targets `fields[end ? 1 : 0]`.

Reasons for `onValueChange`:

- `input-change` (typing, Backspace / Delete)
- `step-key` (arrows, Page, Home / End)
- `item-press` (time dropdown option; §4 of `API_CONVENTIONS.md` lists `item-press`)
- `clear-press`
- `paste` (if paste is ported)

### 4.3 Lab dependencies

- **Reuse by file path, never through the `TemporalCore` barrel.** `TC/index.ts:10` re-exports
  `TimeDropdown`, which reaches Ark `ScrollArea`.
  - `components/InputGroup/InputGroup` and `InputGroupAddon`, as `lab/PasswordInput/PasswordInput.tsx:2-3`
    already does
  - `TC/TemporalClear.tsx` (icon + `cn`)
  - `TC/TemporalPlaceholder.tsx`
  - `components/DateFormatProvider` (pure context, `DateFormatProvider/context.ts`)
  - the `Calendar` icon
- `TC/TemporalSegment.tsx` / `TemporalSegmentGroup.tsx` import `@react-aria/datepicker` /
  `@react-stately`, so they **cannot be reused**. Copy their classes verbatim (the same
  "Hand-written" note the README keeps).
- Extend `lab/testing/arkReach.ts:43`'s forbidden regex (used by `lab/noArk.test.ts`) with
  `@internationalized\/date`, `@react-aria\/`, `react-aria(\/|$)`, `@react-stately\/`,
  `react-stately(\/|$)`, `@react-types\/` and `date-fns`.

### 4.4 Composition

- **DateInput:** the DateRangeInput twin must share `dateSegments` and the lab segment rendering
  (one `DateSegment` renderer component used by both twins). Its `field` slot is the DateInput
  root's look without the `InputGroup`.
- **Calendar range mode:** the DS Calendar does **not** compose `DateRangeInput`. Its range header
  is two `DateInput`s with a `→`, a different look (`basis-20` arrow, separate boxes) and
  `onKeyDown stopPropagation` (`CalendarInputHeader.tsx:142-170`).
  - For 1:1 parity, the Calendar twin keeps two DateInputs.
  - Forward-looking, the Calendar twin's range header could use the `dateRangeInput` primitive
    with a two-box look, so typing crosses start → end. That is a Calendar-twin decision (D6),
    not a DateRangeInput one.
  - Presets (`DateRangePreset` names, `Calendar/types.ts:7-20`) and the popover belong to
    Calendar.
- Adding a popover / presets to `DateRangeInput` is **additive**, so it is deferred under
  `API_CONVENTIONS.md` §0.1.

## 5. Forward-looking public API (per `API_CONVENTIONS.md`)

```ts
type DateRangeValue = [start: string, end: string];   // 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm[:ss]'

interface DateRangeInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: DateRangeValue | null;              // §1, §6 (null = no complete range)
  defaultValue?: DateRangeValue | null;
  onValueChange?: (value: DateRangeValue | null, details: DateRangeInputValueChangeDetails) => void; // §2
  granularity?: 'day' | 'hour' | 'minute' | 'second';  // default 'day' (no type-level union, §1)
  showTimeDropdown?: boolean;                 // ignored for 'day'
  timeStep?: number;                          // default 30
  min?: string; max?: string;                 // additive (UI SDK date-input.ts:73-76)
  invalid?: boolean;                          // §10 (was error)
  disabled?: boolean; readOnly?: boolean; required?: boolean;
  name?: string; startName?: string; endName?: string; form?: string;   // §10, UI SDK date-picker.ts:243-249
  placeholder?: string; showIcon?: boolean;   // default true
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  ref?: Ref<HTMLDivElement>;                  // the role=group element (as DS)
  children?: ReactNode;                       // optional custom layout from the parts below
}
type DateRangeInputValueChangeReason = 'input-change' | 'step-key' | 'item-press' | 'clear-press';
type DateRangeInputValueChangeDetails = ChangeDetails<DateRangeInputValueChangeReason>;
// Parts (§8): DateRangeInputStart, DateRangeInputEnd (the two fields; HTML attrs → field
// element = per-field analytics seam), DateRangeInputSeparator, DateRangeInputClear.
// Kernel exports the ISO helpers (parse/format/compare) — §6 "Parsing helpers ship from the kernel".
```

Rules carried over 1:1:

- The hour cycle and the order come from `DateFormatProvider`.
- The value commits only when both ends are complete.
- Clearing a complete range gives `null`.
- `data-slot`s stay (`date-range-input`, `date-range-group`, `input`, `date-range-separator`), and
  so do `data-field-type` / `data-segment` / `data-placeholder` / `data-readonly`.
- Test ids stay (`{id}--input-group`, `--input-group--addon`, `--input-group--separator`).
- The lab Field's `invalid` / `disabled` / `readOnly` / `required` are read with own-prop-wins
  (§10, R56). The FieldLabel labels the `role=group`.

### 5.1 Breaks vs DS: `MIGRATION.md` section `date-range-input-api`

| # | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| B1 | `value` / `defaultValue` `RangeValue<DateValue>` (`{start: CalendarDate…, end}`) → `[iso, iso] \| null` | report: types change. For literals `{ start: new CalendarDate(y,m,d), end: … }` rewrite to `['YYYY-MM-DD', …]`. `ZonedDateTime` has no ISO-local equivalent: report, converting with `toCalendarDateTime(z).toString().slice(0,16)` | 2 sites, agentic-console `RunScopeDialog.tsx:263-268`, `:369-375` (ZonedDateTime via `as unknown as`) |
| B2 | `onChange(range)` → `onValueChange(value, details)`; `onChange` no longer exists (§5) | yes: rename the attribute; the handler's value type changes (B1) → report | 2 (same file; `setRange` / `setBriefRange` setState) |
| B3 | `error` → `invalid` | yes: attribute rename (rule `error-to-invalid`) | 2 (same file) |
| B4 | `DateRangeProvider` / `useDateRangeContext` / `DateRangeStartValue` / `DateRangeEndValue` / `DateRangeSeparator` → `<DateRangeInput>` with children `DateRangeInputStart` / `DateRangeInputEnd` / `DateRangeInputSeparator` (`DateRangeInputClear`); context hook removed (§12) | yes for the names (`DateRangeProvider` → `DateRangeInput` with the same props, part renames); report `useDateRangeContext` | 0 |
| B5 | `DateValue` / `CalendarDate` / `CalendarDateTime` / `ZonedDateTime` / `parseDate` … re-exports from the DS barrel (`src/index.ts:18-29`) → kernel ISO helpers | report (shared with the DateInput / Calendar twins' `date-values` rule) | 7 files import `@internationalized/date` helpers (`API_CONVENTIONS.md:256` table) |
| B6 | Behavior: a reversed range is invalid (`aria-invalid` on the group → red border), and `onValueChange` is **not** called; the last valid value stays (O1). Decision D2 | report text | 1 file: RunScopeDialog already validates itself (`rangeError`); no impact expected |
| B7 | Behavior: one change per finished segment, not per digit (O2); a controlled `null` clears a partial (O5) | report text | — |
| B8 | DOM: react-aria ids, `data-react-aria-pressable`, the hidden "Selected Range" description node, the U+2069 literal, and `aria-valuetext` "01 – January" format → kernel ids and UI SDK text; read-only segments get `role=spinbutton` + `aria-readonly` instead of `aria-hidden` (O4); hidden inputs appear when `name` is set | report: grep `react-aria` ids and `aria-hidden` in tests | 0 found; DS e2e `:104-115` updates one assertion |
| B9 | `granularity` with `showTimeDropdown` / `timeStep` no longer a type-level union (§1 "never a type-level union"); they are ignored for `'day'` | none (widening) | — |

Not breaking:

- `startName` / `endName` / `name` / `form` / `required` / `min` / `max`
- `details` reasons and `cancel()`
- the ref stays on the `role=group` element

## 6. Parity checks for the :6007 probe (DS story vs lab story)

The lab stories mirror every DS story by name, under title `Lab/DateRangeInput`. Values become
ISO strings, so `sampleRange = ['2026-01-01','2026-01-16']` and
`sampleRangeDateTime = ['2026-01-01T22:00','2026-01-16T22:00']`. The `WithIcon` defaultValue is
`2024-03-15` → `2024-03-22`; DS uses `CalendarDateTime` with day granularity, which displays the
same.

The `Basic` decorator in DS has an inline style and an arrow. The lab follows the memory rule (no
wrappers, no inline arrows in JSX): use `parameters.layout` plus a named decorator constant with
Tailwind classes.

1. **Screenshots:** pixel-diff all 9 stories plus the focus-highlight state. Covers the
   double-opacity disabled state (§2.2), the `pl-12` no-icon paddings, `min-w-284` and the
   placeholder overlay.
2. **Text content** per field, with U+2069 stripped from the DS side:
   - Filled: `1 Jan, 2026 | 16 Jan, 2026`
   - minute 24h: `1 Jan, 2026 22:00 | 16 Jan, 2026 22:00`
   - month-first: `Jan 1, 2026`
3. **Tab order** on empty Basic: `start d/m/y, end d/m/y, body`. On filled: `+ Clear`.
4. **Golden key scripts.** These are the p1/p3 probe sequences; expect identical active segment
   and field texts after each step:
   - click start day; type `15` → month; `3` → `15 Mar` → year; `2026` → end day
   - end `10`, `3`, `2026` → reversed. DS shows no border; **lab: the expected deviation B6**
     (border red, `aria-invalid` on the group)
   - Backspace ×2 on a year (`2026` → `202` → `20`); ArrowUp (`21`); ArrowLeft; Home (`Jan`);
     End (`Dec`); PageUp
   - empty day ArrowUp → today's day; ArrowDown; `4` auto-advances; `3` waits, then `5` → `5`
     and advance
   - Backspace on an empty end day → start year; ArrowLeft on start day stays; ArrowRight on end
     year stays
   - minute granularity: type `0101202609`, `30`, `p` → `09:30 PM`, focus → end day
5. **Pointer:** a click on the separator and on the group's right edge → start day focused.
6. **Placeholder:** visible initially, hidden on focus, hidden after blur with a partial value;
   after Clear plus blur it is visible again.
7. **Clear:** invisible and disabled when empty, enabled after one digit; a click empties both
   fields and emits null once (`onValueChange` via a Storybook action) only from a complete
   range.
8. **Read-only and disabled:** attribute sets as in §2.3, with B8's read-only ARIA change as the
   one named deviation. Read-only has no `button` (e2e `:94-102`).
9. **Time dropdown** (`args=granularity:minute;showTimeDropdown:!true`):
   - a click on the day opens `[role=listbox][aria-label="Time selection"]`
   - Enter / ↓↓ / Enter → `12:30 AM` anchored to today, focus kept
   - Esc closes
   - with the list closed, digits and ↑↓ on a time segment are swallowed
10. **ARIA:**
    - segment `aria-label` must name the field. DS uses `"day, Start Date, "`; lab may say
      `"day, Start date"` (B8)
    - group `role=group`, fields `role=presentation`, and `aria-valuemin` / `aria-valuemax` match
    - the lab Field's label → the group's accessible name (new; DS has none)
11. **E2E survival:** run the DS e2e file against the lab story ids unchanged except the
    read-only `aria-hidden` line.

## 7. Risks and decisions

| id | Decision | Recommendation |
| --- | --- | --- |
| D1 | Range value shape: `API_CONVENTIONS.md:256` says "`[start, end]` with `null` ends"; the task text says `{start,end}`; UI SDK uses `[ISODate, ISODate] \| null` | `[string, string] \| null`. A tuple matches §6 and UI SDK; whole-`null` matches the oracle (DS never emits a half range) and UI SDK ("A range changes once both ends are set"). Amend the §6 wording ("`null` ends" → "`null` when not both ends are set") in the same step. If half-ranges are ever wanted, `[string \| null, string \| null]` is a later widening |
| D2 | O1 reversed-range handling: keep emitting (1:1) vs mark invalid and hold | mark invalid and hold (UI SDK precedent, and the DS's own documented intent). The look shows through the existing `aria-invalid` CSS hook, so it needs no new styling |
| D3 | Datetime value format | `YYYY-MM-DDTHH:mm` for minute, `…:ss` for second, `…THH` for hour (UI SDK `date-input-model.ts:390-421` emits `HH:mm` for hour granularity; check it, and pick `T14:00` for hour to stay `datetime-local`-compatible). Zoned values are out (B1) |
| D4 | Time dropdown home | a shared lab `TimeDropdown` (kernel listbox + lab ScrollArea) owned by the DateInput / TimeInput twin step; DateRangeInput consumes it. Risk: if it slips, DateRangeInput ships without `showTimeDropdown` parity |
| D5 | Keep `data-field-type` / `data-segment` (legacy e2e selectors) | keep both; also add test ids `{id}--start` / `{id}--end` on the fields for new tests (test-id pattern) |
| D6 | Calendar range header on the range primitive | Calendar twin's call. 1:1 says two DateInputs; note the typing-crossing upgrade as an option |
| D7 | Segment layout: Intl vs the fixed DS order | fixed DS order through `DateFormatProvider` (look 1:1). The kernel model takes a layout override; the DS month uses 3-letter English (`Calendar/const.ts`), not Intl, for parity |
| D8 | Compound API (B4) | keep parts as children of `DateRangeInput` (one root, no provider and no hook), since the analytics seam needs per-field elements. 0 consumers, so a free break |
| R1 | Focus and timing: react-aria focuses on mouse **down** (press start); UI SDK may focus on click | pin it with the p2 probe (separator / right-edge click) |
| R2 | contentEditable spans: Chrome selection collapse (`RA/aria-useDateSegment.ts:257-276`) and iOS scroll (`preventScroll`) | port UI SDK's `beforeinput` handling as is; jsdom typing needs `userEvent.keyboard` (memory: react-aria segments jsdom typing) |
| R3 | Today-seeding (ArrowUp on empty, time pick anchoring to today) makes probes date-dependent | the lab primitive should accept an injectable `today` (UI SDK Calendar has a `today` option); stories pin it for screenshots. Note that DS screenshots of Basic do not depend on it |
| R4 | Double opacity on disabled | copy the classes exactly, or the screenshot diverges |
