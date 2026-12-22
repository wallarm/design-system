# Step 11 recon: Calendar

Read-only recon. Paths: `DS/` = `packages/design-system/src/components/Calendar/`,
`ZAG/` = `node_modules/.pnpm/@zag-js+date-picker@1.43.3_@internationalized+date@3.12.4/node_modules/@zag-js/date-picker/dist/`,
`ZU/` = `node_modules/.pnpm/@zag-js+date-utils@1.43.3_.../dist/`, `ARK/` = `node_modules/.pnpm/@ark-ui+react@5.39.2_.../dist/components/`,
`UI/` = scratchpad `uisdk/packages/core/src/`, `B/` = `packages/behaviors/src/`, `LAB/` = `packages/design-system/src/lab/`.

## 0. Verdict in one paragraph

DS Calendar is **an Ark `DatePicker` (zag `date-picker` 1.43.3) popover**, not an inline calendar:
`Calendar` = `DatePicker.Root` (`DS/Calendar.tsx:228-249`), `CalendarTrigger` = `DatePicker.Control >
DatePicker.Trigger` (`DS/CalendarTrigger.tsx:28-34`), `CalendarContent` = `Portal > Positioner > Content`
(`DS/CalendarContent.tsx:22-46`). Values are `@internationalized/date` objects (Ark `DateValue`,
`DS/types.ts:3`); the typed header is the react-aria `DateInput` (`DS/CalendarInputHeader.tsx:3,5`).
It has single and range (2 months) only, no month/year views, no week start/locale props, and its
own time handling (`DS/useCalendarTime.ts`). UI SDK has a full dependency-free `calendar` primitive
(`UI/components/calendar/*`, 1827 lines) plus `date-picker` (popup + presets + clear) on the same
`calendarSlots`; the date foundation (`UI/foundation/date`, 982 lines) is self-contained. The kernel
has roving focus with a `move` hook and late-mount focus (`B/behaviors/rovingFocus.ts:34-47`), the
popover primitive and layers, but **no date code at all**. Port: `B/date/*` (foundation) +
`B/primitives/calendar` (UI SDK calendar adapted to Ark's attribute/keyboard semantics where they
differ) + lab `Calendar` parts that reuse the lab popover machinery. The typed header depends on a
lab `DateInput` twin (DS `DateInput` is react-aria, banned).

## 1. DS public API

### 1.1 Parts (all flat exports, `DS/index.ts:1-30`)

| Part | Renders | Ark part | Notes |
| --- | --- | --- | --- |
| `Calendar` | nothing (root, providers) | `DatePicker.Root` | `DS/Calendar.tsx:132-252` |
| `CalendarTrigger` | `div[data-part=control]` > child (asChild default **true**) | `Control` + `Trigger` | rest props (analytics, testid) to Trigger (`DS/CalendarTrigger.tsx:23-35`) |
| `CalendarContent` | `Portal > div[positioner] > div[content]` | `Positioner`, `Content` | `useLayerZIndexRef`, z-index calc, animate in/out on `data-state` (`DS/CalendarContent.tsx:20-46`); accepts only `className`, `ref`, `children` |
| `CalendarPresets` | `div.w-182` + DS `ScrollArea` + global keydown handler | — | `presets` / children / defaults by mode (`DS/CalendarPresets.tsx:74-120`) |
| `CalendarPresetItem` | `<button>` | — | rest props land on button; consumer `onClick` runs after selection (`DS/CalendarPresetItem.tsx:31-92`) |
| `CalendarBody` | `div.flex-col` | — | `DS/CalendarBody.tsx` |
| `CalendarInputHeader` | `div` + 1 or 2 DS `DateInput` | — | `DS/CalendarInputHeader.tsx:173-197` |
| `CalendarGrids` | `div` + 1 or 2 `CalendarGrid` | — | single: arrows+jump-to-today on the grid; range: left grid no arrows/no jump, right grid both (`DS/CalendarGrids.tsx:17-25`) |
| `CalendarGrid` (exported, undocumented) | `View > (Header) + Table` | `View`, `Table*` | `showArrows`, `showJumpToToday`, `monthOffset` (`DS/CalendarGrid.tsx:7-24`) |
| `CalendarHeader` (exported) | `ViewControl` div: month/year spans + jump/prev/next `Button`s with `Tooltip` | `ViewControl`, `PrevTrigger`, `NextTrigger` | month/year from splitting `"January 2025"` on space (`DS/CalendarHeader.tsx:49-52`) |
| `CalendarDayName` (exported) | an empty `TableHeader` | `TableHeader` | dead: no children, unused anywhere (`DS/CalendarDayName.tsx:8-17`) |
| `CalendarFooter` / `CalendarFooterControls` | `div`s | — | layout only |
| `CalendarKeyboardHints` | `Kbd` row (arrows / Enter / ESC) | — | static |
| `CalendarResetButton` | DS `Button` ghost | — | `api.clearValue()` then `onClick()` (`DS/CalendarResetButton.tsx:27-38`) |
| `CalendarApplyButton` | DS `Button` primary | — | `onClick()` then `api.setOpen(false)` (`DS/CalendarApplyButton.tsx:27-38`) |
| `CalendarProvider`, `useCalendarContext` | context | — | public context hook (violates `API_CONVENTIONS §12`) |
| `DAY_NAMES`, `MONTH_NAMES` | constants | — | `DAY_NAMES` unused; `MONTH_NAMES` used by `TemporalCore/utils.ts:1` |
| `DEFAULT_SINGLE_PRESETS`, `DEFAULT_RANGE_PRESETS` | data | — | `DS/Calendar.tsx:85-105` |

### 1.2 Root props and defaults (`DS/Calendar.tsx:39-83,132-150`)

`type: 'single'|'range'` (`'single'`), `showTime` (false), `showKeyboardHints` (true; **dead** — only
stored in context, read by nobody: grep shows no consumer), `value?: DateValue[]`, `defaultValue`,
`onChange(value: DateValue[])`, `minDate`, `maxDate`, `isDateUnavailable(date)`,
`disallowDisabledDatesInRange` (false), `open`, `defaultOpen`, `onOpenChange(open: boolean)`,
`closeOnSelect` (true), `readonly` (false), `focusedValue` (controlled, no `onFocusChange`).
Passed to Ark: `selectionMode`, `numOfMonths` (2 for range), `min`, `max`, `isDateUnavailable`,
`outsideDaySelectable` (true), `focusedValue`, `closeOnSelect` (`DS/Calendar.tsx:229-245`). **Not
passed:** `readOnly`, `locale`, `timeZone`, `startOfWeek`, `positioning`, `disabled`, `name`.
So Ark runs with `locale` from Ark's `LocaleProvider` default (`en-US`) and `timeZone: 'UTC'`
(`ZAG/date-picker.machine.mjs:61-62`, `ARK/date-picker/use-date-picker.js:12-17`).

### 1.3 Test ids, data-slot, analytics

- **No `data-slot` on any Calendar part** and **no testid cascade** (no `TestIdProvider`/`useTestId`
  in `DS/*.tsx`; grep empty). Only `CalendarTrigger` (`TestableProps`, forwarded via Ark slot merge)
  and `CalendarPresetItem` take `data-testid`; Apply/Reset pass it through DS `Button`. Violates
  component-development rule 3 and the test-id pattern; the lab twin must add both (additive).
- Analytics: Trigger, PresetItem, Apply, Reset forward attrs (`DS/Calendar.test.tsx:69-106`). Day
  cells have no seam; the test claims a "documented gap" in `docs/metrics/contract.md`
  (`DS/Calendar.test.tsx:21-25`), but the contract has **no Calendar entry** and there is no
  `Calendar/ANALYTICS_GAPS.md`. Twin should ship `ANALYTICS_GAPS.md` (day cells: derive from
  `onValueChange` `details`).

### 1.4 In-DS consumers (swap together)

- `InlineEdit/InlineEditDate.tsx:28-39`, `InlineEditDateTime.tsx:30-44` (+ `dateValueCast.ts`):
  controlled `value={[v]}`, `onChange`, `defaultOpen`, `onOpenChange(false) → submit`; the trigger is a
  `DateInput` via `CalendarTrigger`.
- `FilterInput/.../FilterInputDateValueMenu.tsx:105-128`: `open` (always), `closeOnSelect={false}`,
  `defaultValue`, **controlled `focusedValue`** derived from typed filter text, no `CalendarContent`
  (inline inside a DropdownMenu); its `ApplyButton.tsx:11-22` reads Ark's context
  (`DatePicker.Context` → `api.value`) directly.
- `Dialog/Dialog.stories.tsx` (`WithNestedCalendar`); lab README notes the lab Dialog has no such
  story until a lab Calendar exists (`LAB/README.md:256`).
- `TemporalCore/utils.ts:1` imports `MONTH_NAMES`.

### 1.5 Stories (`DS/Calendar.stories.tsx`, title `Inputs Date/Calendar`, tag `alpha`)

Single (closeOnSelect false) :50 · Range (defaultValue 2025-01-15..2025-02-10) :71 · RangeWithPresets :96 ·
RangeWithInput :117 · RangeWithFooter (controlled, `CalendarResetButton onClick={() => setValue([])}`) :138 ·
RangeFullFeatured :167 · SingleWithInput :200 · SingleWithDateTime (`showTime`) :221 ·
SingleWithPresets (defaults) :242 · RangeWithDisabledDates (weekends, inline fn) :263 ·
RangeDisallowDisabled (controlled) :290 · RangeControlled (open+value controlled, label from
`toString()`) :326 · SingleCustomPresets (children `CalendarPresetItem`, values from `new Date()`) :364 ·
RangeReadonly / RangeReadonlyWithPresets / SingleReadonly (**`defaultOpen`**) :421, :445, :470.
Story-rule violations to fix in the lab copy: inline arrow callbacks in JSX (`onClick={() => setValue([])}`,
`isDateUnavailable={date => …}`), and the three readonly stories start open (DS e2e screenshots
depend on that, so the lab twin keeps `defaultOpen` there for the parity probe, or opens them in the
lab e2e; decision D9).

### 1.6 Unit tests (`DS/Calendar.test.tsx`)

Attribute pass-through on Trigger/Apply/Reset/PresetItem (:69-106); click resolution via
`captureAnalyticsClicks` (:108-122); handler composition PresetItem/Apply (:124-158); day-cell gap
(:160-175, queries `[data-part="table-cell-trigger"]` — Ark DOM, rewrite to test ids); showTime
promotion: controlled `CalendarDateTime 2026-06-15 14:30`, click day 20 → emitted value keeps 14:30
(:177-232). Time-only header commit is not unit-testable through react-aria (:229-231).

### 1.7 E2E (`DS/Calendar.e2e.ts`, 11 screenshot baselines, clock fixed 2026-07-08 12:00)

- Visual (11): readonly ×3 (no open step; `defaultOpen`), opened Single, Range, RangeWithPresets,
  RangeWithInput, RangeFullFeatured, SingleWithInput, SingleWithPresets, SingleWithDateTime.
- Interactions: opens on trigger click; "readOnly segments not tabbable" on **Single Readonly, which has
  no input header** — passes vacuously (oracle test gap).
- A11y: readonly popover contains "January" and "2025".
- Locators are Ark (`[data-scope="date-picker"][data-part="trigger"|"content"]`, :21-26) and break at
  swap → move to test ids (`{id}--trigger`, `{id}--content`), per test-id rules.

## 2. Runtime behavior of the current engine (oracle)

### 2.1 DOM / ARIA

- Trigger: `button` gets `aria-label="Open calendar"|"Close calendar"` (overrides the visible text
  unless the consumer passes `aria-label`), `aria-haspopup="grid"`, `aria-expanded`, `aria-controls`,
  `data-state`, `data-placeholder-shown` (`ZAG/connect.mjs:754-774`, translations
  `ZAG/utils.mjs` `trigger(open)`). Wrapped in `div[data-part=control]`, which is the **positioning
  anchor** (`ZAG/machine.mjs:703`), not the button.
- Content: `role="application"`, `aria-roledescription="datepicker"`, `aria-label="calendar"`,
  `tabIndex=-1`, `hidden` when closed, `data-state` (`ZAG/connect.mjs:381-396`). Ark presence has
  `lazyMount` off by default, so **the content and everything in it is mounted while closed**
  (`ARK/presence/use-presence.js:20`, `ARK/date-picker/date-picker-content.js:10-20`).
- Placement: `positioning` default `{ placement: 'bottom' }` (`ZAG/machine.mjs:113-116`), zag popper
  defaults otherwise; dismissable layer with `exclude: [inputs, trigger, clear]`
  (`ZAG/machine.mjs:718-737`).
- Grid per month: `DatePicker.View[data-view=day]` (hidden attr if view differs), `table[role=grid]`
  with `aria-roledescription="calendar month"`, `aria-multiselectable` (range), `aria-readonly`
  (never: readOnly not passed), `tabIndex=-1`, **keydown handled on the table**
  (`ZAG/connect.mjs:397-473`). `thead` is `aria-hidden` (:474-483); weekday `th` text = Ark
  `weekDays[i].short` (`Sun`..`Sat`, en-US).
- Day cell: `td[role=gridcell]` with `aria-selected="true|false"` (selected **or in range**),
  `aria-disabled`, `aria-current="date"` (today in **UTC**), `data-value` (`ZAG/connect.mjs:535-547`);
  inside it the trigger `div[role=button]` with `tabIndex` 0 only on the focused date,
  `aria-label` "Choose …"/"Selected date. …"/"Starting range from …"/"In range. …"/"Not available. …",
  and `data-selectable|selected|today|focus|unavailable|range-start|range-end|in-range|outside-range|
  weekend|in-hover-range|hover-range-start|hover-range-end|disabled` (:548-596). `data-selected` is
  only the picked dates (range endpoints), `data-in-range` covers start..end **plus the hover
  preview** (`inRange: isInSelectedRange || isInHoveredRange`, :207), `data-disabled = !selectable`
  = out of min/max **or unavailable** (:191-205).
- DS renders three cell kinds (`DS/CalendarGrid.tsx:67-237`): (a) range mode, a day outside the grid's
  month on the far side (trailing on the left grid, leading on the right grid) → empty
  `td.w-40.h-40` (:93-95); (b) any other outside-month day → Ark `TableCell` with a plain `div`, no
  trigger, styled from `getDayTableCellState` (selected / inRange / inHoveredRange) (:101-131);
  (c) `readonly` → same non-interactive cell for in-month days plus the today dot (:134-180);
  (d) interactive → `TableCellTrigger` (:182-236).
- Today dot: DS computes "today" from local `new Date()` at render (`DS/CalendarGrid.tsx:69-72`), Ark's
  own `data-today` is UTC; DS CSS uses neither attribute, only its own boolean.

### 2.2 data-* / selectors the DS CSS reads (twin must emit these on the same element)

On the day trigger (parent of the inner span): `[data-selected]`, `[data-in-range]`,
`[data-outside-range]`, `[data-disabled]`, `:focus-visible`, `[data-selected]:focus-visible`
(`DS/CalendarGrid.tsx:198-216`, `220-227`). On content: `data-[state=open|closed]` animate classes,
`--layer-index` var for z-index (`DS/CalendarContent.tsx:28-40`). Nothing else in DS CSS reads
Ark attributes. Table class `w-280 border-collapse focus:outline-none`.

### 2.3 Keyboard (focus on a day trigger; keydown on the table)

| Key | Oracle (zag) | Source |
| --- | --- | --- |
| ←/→ | ±1 day (RTL swap via `getEventKey`), turns the page when leaving the visible range | `ZAG/connect.mjs:429-434`, `machine.mjs:868-877`, `ZU/pagination.mjs getAdjustedDateFn` |
| ↑/↓ | ±1 week | `machine.mjs:878-887` |
| PageUp/PageDown | ±1 month; Shift ±1 year; view page-aligned | `machine.mjs:596-601,920-947`, `ZU/pagination.mjs getNextSection` |
| Home / End | **first day of the first visible month / last day of the last visible month** (not week start/end; range: spans both months) | `machine.mjs:602-627,912-919` |
| Enter | select focused date unless unavailable; range: 1st press sets start (+focus next day), 2nd sets end | `connect.mjs:416-428`, `machine.mjs:488-543` |
| Space | **nothing** (div[role=button], not in keymap) — APG violation | `connect.mjs:415-453` |
| Escape | dismissable: focus first selected date, close, focus trigger (uncontrolled open) | `machine.mjs:478-487,730-735` |
| Tab | native; only one day has `tabIndex=0` | — |

Moves clamp to min/max (`constrainValue` in `setFocusedValue`, `machine.mjs:1183-1195`). Range keyboard
while picking the end sets `hoveredValue` = focused date (preview follows keys,
`machine.mjs:1045-1049`). Paging with 2 months: past the end → new start = month of focus (jumps 2),
before the start → start = focus month − 1 (`ZU/constrain.mjs alignStart/alignEnd`) = UI SDK
`pageBy: 'page'` (`UI/components/calendar/calendar-model.ts:226-244`).

### 2.4 Pointer

- Click a selectable trigger → `CELL.CLICK` (`connect.mjs:576-581`). Single: set value, close if
  `closeOnSelect` and focus the input/trigger (`machine.mjs:443-455,1063-1076`). Range: 1st click =
  start (activeIndex→1), 2nd = end, **auto-sorted** (`adjustStartAndEndDate`, `utils.mjs:6-12`), close
  if `closeOnSelect`; a click with a complete range starts over (`resetSelection`, `machine.mjs:398-401`).
- Range hover while picking the end: `pointermove` sets `hoveredValue` **and moves DOM focus to the
  hovered day** (`focus: !isActiveElement`, `connect.mjs:582-594`, `machine.mjs:458-467`); leaving the
  table clears the preview (`:468-471`). Touch ignored.
- Outside-month days are not triggers in DS → not clickable (despite `outsideDaySelectable`).
- Prev/Next (single grid, or right grid in range): ±visibleDuration = **±2 months in range** and the
  focused date moves with it (`machine.mjs:888-911`, `ZU/pagination.mjs getNextPage`); disabled past
  min/max (`connect.mjs:705-738`). Jump-to-today (DS): `api.setFocusedValue(today local)`, shown only
  when today's month isn't visible; icon flips by past/future (`DS/CalendarHeader.tsx:54-80,94-115`).
- Outside press closes; focus goes to trigger only if the pressed target is not focusable
  (`machine.mjs:641-655,726-729`).

### 2.5 Open / focus management

- On open (trigger click or controlled): reset view, focus = first selected date (if any), then
  `raf` focus the focused cell (`machine.mjs:321-341,785-789,1031-1037`). Without a value the focused
  date is whatever it last was (initially `value[0]` → today **UTC**, `machine.mjs:80-81`); it
  persists across close/open.
- `readonly`: Ark stays interactive (readOnly not passed); DS just renders no triggers, hides arrows
  and jump (`DS/CalendarHeader.tsx:44-45`), disables presets and header inputs. Opening focuses
  nothing in the grid (no `[data-focus]` trigger), focus stays on the trigger.
- Close via Apply → `CLOSE` → `idle` **without focus restore** (`machine.mjs:656-665`).
- Live region: `assertive` announcement of the selected value text on every change
  (`machine.mjs:223-225,754-774`), e.g. range partial announces the start only.

### 2.6 Controlled props and events

- `onValueChange` fires after **every** grid pick, including the first range click (`[start]`): the DS
  `onChange` emits partial ranges (`ZAG/machine.mjs:144-154`, `DS/Calendar.tsx:179-210`).
- DS `handleValueChange` refuses (does not call `onChange`) when end < start (only reachable from the
  input header, the grid auto-sorts) or when `disallowDisabledDatesInRange` and the span holds an
  unavailable day (`DS/Calendar.tsx:179-210`). **Uncontrolled, Ark already stored the value**, so the
  veto does nothing (doc says "requires controlled", `DS/Calendar.tsx:64-67`). After a refused end
  click the activeIndex is back to 0, so the next click starts a new range; `closeOnSelect` still
  closes (invokeOnClose runs regardless).
- `onOpenChange(open)` bare boolean (`DS/Calendar.tsx:212-217`).
- `focusedValue` controlled with no change callback: the bindable never stores internal changes, so
  arrows/Prev/Next/PageUp do nothing visible while it's set (suspected; probe P14). FilterInput sets
  it whenever the filter text parses.
- `setValue` from presets/header: `constrainValue` to min/max, **not sorted**, no
  unavailable check (`connect.mjs:273-276`, `machine.mjs:815-819`), no close.
- `showTime` (single only): grid emits date-only; `useCalendarTime` keeps `{hour, minute}` in a ref
  (default 00:00) and promotes picks to `CalendarDateTime`; a time-only header edit bypasses Ark because
  Ark dedupes same-day values (`DS/useCalendarTime.ts:23-60`, `DS/CalendarInputHeader.tsx:39-56`).
  Ark's `preserveTime` also keeps time across picks (`machine.mjs:1163-1182`).

### 2.7 Presets

- `CalendarPresetItem` click → `api.setValue(value)` or `api.getRangePresetValue(name)` (no close,
  readonly → disabled) (`DS/CalendarPresetItem.tsx:54-66`).
- Named presets come from `getDateRangePreset(name, locale, 'UTC')` (`ZU/preset.mjs:12-50`).
- `CalendarPresets` registers a **document** `keydown` listener for shortcut letters while mounted
  (`DS/CalendarPresets.tsx:24-52`). Because content is mounted while closed (2.1), **shortcuts fire
  with the calendar closed**, from anywhere on the page, for every calendar on the page, ignoring
  modifiers (Ctrl/Cmd+T/W/L…) and `contenteditable`; only `input`/`textarea` targets are skipped.
  The input header is safe only because it `stopPropagation`s React keydown (`DS/CalendarInputHeader.tsx:68,153`).
- Default preset data bugs (`DS/Calendar.tsx:85-105`): range `'Today'` → `last3Days` (3 days),
  `'Last 3 months'` → `lastQuarter` (previous calendar quarter), `'This month'` and all single presets
  are **evaluated once at module load** (stale after midnight / month change in a long-lived tab);
  named presets use UTC "today".

## 3. UI SDK equivalent and portability

| UI SDK | Lines | Portable? |
| --- | --- | --- |
| `UI/foundation/date/plain-date.ts` (ISO arithmetic, Hinnant civil days, `monthGrid`, `clampDate`, `startOfWeek`…) | 322 | yes, verbatim (the user asked for exactly this) |
| `UI/foundation/date/format.ts` (`dateFormatter` cache, `formatDate`, `formatDateRange`, `monthNames`, `weekdayNames`, `todayDate(timeZone)`) | 186 | yes |
| `UI/foundation/date/parse.ts` (`parseDate`, `datePattern` by locale) | 325 | yes (needed by the DateInput twin, not by the grid) |
| `UI/foundation/date/week.ts` (`firstDayOfWeek(locale)`, CLDR table) | 80 | yes |
| `UI/components/calendar/calendar-model.ts` (matchers, `moveDate`, `pressRange`, `monthToShow`, `gridWeeks`) | 324 | yes, pure |
| `UI/components/calendar/calendar-api.ts` (state, `calendarApi`, `calendarSlots`) | 985 | yes with adaptation (see §4: deps `createFocusRecovery`, `selects`, `dispatch`, `bindPageLocale`, `watchFormDisabled`) |
| `UI/components/calendar/calendar.ts` (definePrimitive, options, types, controller) | 518 | yes; drop controller (deferred, §12) |
| `UI/components/date-picker/*` (popup, input parsing, presets, clear, hidden inputs, sheet) | 1380 | partial: preset slot semantics (`preset-press`, `aria-pressed`, `data-selected`) and `closeOnSelect`; the popup is the lab popover |
| `packages/react/src/calendar.tsx` (React parts) | 431 | as a shape reference; lab uses its own `createParts` |
| `packages/core/test/calendar.test.ts` (52 tests), `date.test.ts`, `date-picker.test.ts` | 2028 | port the model and keyboard tests, re-expecting the oracle deltas below |

UI SDK behaviors that **differ from the oracle** (keep oracle, or name the bug):

| # | UI SDK | Oracle (DS/Ark) | Recommendation |
| --- | --- | --- | --- |
| U1 | Home/End = week start/end (APG) (`calendar-model.ts:197-200`) | first/last day of the visible range | named oracle bug OB-C1, take APG (UI SDK) |
| U2 | Space selects (`calendar-api.ts:685-693`) | Space does nothing | OB-C2, take UI SDK |
| U3 | Range value changes once both ends are picked; anchor separate (`onAnchorChange`) | `onChange([start])` after the first click | keep oracle shape: emit `[start, null]` (D2) |
| U4 | Escape first drops a range anchor (`calendar-api.ts:695-703`) | Escape closes | keep oracle (closing also drops it) — or name OB-C3 if taking UI SDK; recommend oracle |
| U5 | `data-selected` on every day in a range; `data-range-middle`, `data-preview` | `data-selected` endpoints only, `data-in-range` incl. hover | lab emits the **Ark set** (§2.2) on the day element |
| U6 | day itself is `gridcell` with tabindex; weekday headers are `columnheader` with full-name `aria-label`; heading `aria-live=polite` | `td[gridcell] > div[role=button]`, `thead aria-hidden`, assertive live region on value | take UI SDK a11y (OB-C4: buttons inside gridcells + hidden headers); keep the look by putting the Ark data-* on the focusable day element and keeping the `td` wrapper as layout |
| U7 | Prev/Next keep the tab stop on the preferred date | Prev/Next move the focused date by the page | cosmetic; take UI SDK (no visible change, focus stays on the button) |
| U8 | Range refuses an end the rules forbid and keeps the start; preview stops at forbidden ends | DS refuses only after Ark stored it (uncontrolled broken), preview ignores rules | OB-C5: twin enforces in the primitive (works uncontrolled) |
| U9 | `today` in the browser time zone (`todayDate()`) | Ark today/focus default in UTC; DS dot/jump in local | OB-C6: one local "today" everywhere |
| U10 | locale defaults to page `lang`, then browser (`bindPageLocale`) → week start from locale | always `en-US`, Sunday | **lab default `locale='en-US'`** for 1:1 look; `locale` / `weekStartsOn` props additive (D6) |
| U11 | range pointer hover does not move DOM focus | hover moves focus to the hovered day | OB-C7 (focus theft on hover); take UI SDK |
| U12 | outside days of other months are pressable and turn the month | DS renders them inert | keep oracle (render inert); `showOutsideDays` semantics: DS hides far-side outside days in range = UI SDK `gridWeeks` first/last rule (`calendar-model.ts:270-292`) — identical |

## 4. Kernel fit

Exists:
- `definePrimitive` / slots / controlled keys (`B/kernel/definePrimitive.ts:50`), `createChange`
  (`B/kernel/createChange.ts`), `ChangeDetails` with `cancel()`.
- Roving focus with `move` (custom key → key), `items` data mode and **late-mount focus**
  (`focusWhenMounted`, `B/behaviors/rovingFocus.ts:34-47,339-364`) — covers "arrow into a month that is
  not rendered yet".
- Popover primitive: layers, dismiss reasons (`escape`, `outside-press`, `focus-outside`,
  `trigger-press`, `parent-close`), `autoPosition`, `proxyTab`, initial focus
  (`B/primitives/popover/popoverPrimitive.ts:1-60`); lab `Popover` content/positioner, z-index and
  portal container (`LAB/Popover/*`).
- `toLocale`, `userLocale` (`B/text/locale.ts`); `announce` (`B/behaviors/announce.ts`) for the live region.
- Lab `ScrollArea` (presets panel; `MIGRATION.md:266-267` already lists `CalendarPresets.tsx` under
  `scroll-area-api`), lab `Tooltip` (header buttons), DS `Button`/`Kbd` (Ark-free).

Missing (proposed):
- `B/date/` (or `B/text/date/`): `plainDate.ts`, `format.ts`, `parse.ts`, `week.ts` ported from
  `UI/foundation/date`, plus a small `time.ts` for `HH:mm` / `HH:mm:ss` and `YYYY-MM-DDTHH:mm`
  (`isISOTime`, `isISODateTime`, `splitDateTime`, `joinDateTime`) — UI SDK has no datetime helper.
  Export from `B/index.ts`: `isISODate`, `addDays`, `addMonths`, `startOfMonth`, `endOfMonth`,
  `todayDate`, `formatDate`, `parseDate`, `firstDayOfWeek`, … ("Parsing helpers ship from the kernel",
  `API_CONVENTIONS.md:197-199`).
- `B/primitives/calendar/{calendarModel,calendarPrimitive}.ts`: port of `calendar-model.ts` +
  `calendar-api.ts` + `calendar.ts`, with: mode `'single'|'range'` (keep `'multiple'` in the model,
  it's free), `pageBy:'page'` default when `months>1` (oracle), Ark-compatible day attrs (§2.2),
  partial range value, `closeOnSelect` hook (`picked`), a `today` that is local.
  Dependencies to map: `createFocusRecovery` → rovingFocus `items`/late mount; `selects` (per-day
  render narrowing) → not needed in React adapter v1 (perf: 42–84 days re-render on focus move;
  acceptable, measure); `dispatch(…'onFocusedChange')` → drop `onFocusedChange`/`onAnchorChange`
  (additive later); `bindPageLocale` → only if `locale` is left undefined (D6);
  `watchFormDisabled` → skip (no `disabled`/form in DS Calendar).
- Popup composition: either a `datePicker` primitive = popover + calendar (UI SDK way), or lab
  `Calendar` root owning a popover instance and a calendar instance sharing one store. Recommend the
  latter in the lab (less code): `usePrimitive(popover)` + `usePrimitive(calendar)` in `Calendar`,
  wiring `picked → hide({reason: 'item-press'})`, and on-open focus to the tab-stop day.
- `presetShortcuts` behavior: bind `keydown` on the **content** (or document only while open),
  ignore modifiers/editable targets — use `B/behaviors/shortcut.ts` `matchesKey`.

## 5. Forward-looking public API (per `LAB/API_CONVENTIONS.md`)

Note on value shape: the task text says ranges are `{start,end}`; `API_CONVENTIONS.md:197-199` (binding)
says "a range is `[start, end]` with `null` ends", and UI SDK uses `[ISODate, ISODate] | null`
(`UI/components/calendar/calendar-model.ts:35-40`). This recon follows §6: tuple.

```ts
type CalendarMode = 'single' | 'range';
type CalendarSingleValue = string | null;                 // 'YYYY-MM-DD', or 'YYYY-MM-DDTHH:mm' with showTime
type CalendarRangeValue = [start: string, end: string | null] | null; // partial while picking (oracle U3)
type CalendarValue = CalendarSingleValue | CalendarRangeValue;

interface CalendarProps extends TestableProps {
  mode?: CalendarMode;                                    // was `type`
  value?: CalendarValue; defaultValue?: CalendarValue;
  onValueChange?: (value: CalendarValue, details: CalendarValueChangeDetails) => void; // was onChange(DateValue[])
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: CalendarOpenChangeDetails) => void;
  month?: string; defaultMonth?: string;                  // 'YYYY-MM'; replaces focusedValue
  onMonthChange?: (month: string, details: CalendarMonthChangeDetails) => void;
  min?: string; max?: string;                             // was minDate / maxDate
  isDateUnavailable?: (date: string) => boolean;          // ISO arg instead of DateValue
  allowUnavailableInRange?: boolean;                      // default FALSE? see D4
  closeOnSelect?: boolean;                                // true
  readOnly?: boolean;                                     // was `readonly`
  showTime?: boolean;
  positioning?: PositionOptions;                          // additive, lab popover default
  children: ReactNode;
}
// reasons (kernel vocabulary): value: 'item-press' | 'preset-press'(new kernel word, UI SDK) |
//   'input-change' | 'clear-press'; open: 'trigger-press' | 'item-press' | 'action-press' (Apply) |
//   'escape' | 'outside-press' | 'focus-outside' | 'parent-close'; month: 'previous-press' |
//   'next-press' | 'list-navigation'(kernel spelling to check) | 'item-press' | 'input-change'
```

Parts keep DS names and nesting (`CalendarTrigger`, `CalendarContent`, `CalendarPresets`,
`CalendarPresetItem`, `CalendarBody`, `CalendarInputHeader`, `CalendarGrids`, `CalendarFooter`,
`CalendarFooterControls`, `CalendarKeyboardHints`, `CalendarResetButton`, `CalendarApplyButton`), each
with `data-slot='calendar-…'` and test id `{id}--{slot}` (new). `CalendarPresetItem value:
string | [string, string] | CalendarRangePreset | (() => value)`; Apply/Reset `onClick(event)` native.

Breaks vs DS, one migration entry `calendar-api` (plus report-only lines):

| # | DS | Lab | Recipe |
| --- | --- | --- | --- |
| C1 | `value/defaultValue: DateValue[]` | ISO string / `[start, end\|null]` / `null` | codemod for literals `[]`→`null`; report the rest (`CalendarDate` construction sites, `toString()` reads — `CalendarDate.toString()` already yields ISO, so `v.toString()` → `v`) |
| C2 | `onChange(DateValue[])` | `onValueChange(value, details)` | rename attr; report handlers (shape changed) |
| C3 | `type` | `mode` | rename attr (D1) |
| C4 | `minDate` / `maxDate: DateValue` | `min` / `max: string` | rename + report value expressions |
| C5 | `isDateUnavailable(date: DateValue)` | `(date: string)` | report; recipe: `new Date(d.year, d.month-1, d.day).getDay()` → `weekday(d)` kernel helper or `new Date(d + 'T00:00').getDay()` |
| C6 | `disallowDisabledDatesInRange` | refusal is the default; `allowUnavailableInRange` opt-out (UI SDK `allowUnavailable`) | delete `disallow…`; add `allowUnavailableInRange` where it was absent/false? (D4) |
| C7 | `readonly` | `readOnly` | rename |
| C8 | `focusedValue: DateValue` | `month`/`defaultMonth: 'YYYY-MM'` + `onMonthChange` | rewrite literal; report (FilterInput moves in-repo) |
| C9 | `onOpenChange(open)` | `onOpenChange(open, details)` | none (extra arg) |
| C10 | `showKeyboardHints` (dead) | removed | delete attr (report-only) |
| C11 | `CalendarProvider`, `useCalendarContext`, `CalendarGrid`, `CalendarHeader`, `CalendarDayName`, `DAY_NAMES` exports | removed (§12; dead parts) | report; `MONTH_NAMES` → kernel `monthNames('en-US')` (TemporalCore moves with DateInput twin) |
| C12 | `PresetConfig.value: DateValue[] \| DateRangePreset` | ISO tuple / name / function | codemod names unchanged; report arrays |
| C13 | `DEFAULT_*_PRESETS` computed at import | computed at press time (functions) | none for users of the constants; OB-C8 |
| C14 | Ark DOM (`data-scope/part`, `role=application`, trigger `aria-label="Open calendar"`) | kernel DOM | report e2e/test selectors; recipe: test ids |
| C15 | showTime value `CalendarDateTime` | `'YYYY-MM-DDTHH:mm'` | report (InlineEditDateTime moves in-repo) |

## 6. Parity checks for a Storybook :6007 probe (DS story vs lab story, same names)

Clock fixed (`page.clock.setFixedTime('2026-07-08T12:00:00')`), viewport as e2e.

| id | Story | Check |
| --- | --- | --- |
| P1 | all 11 e2e stories | screenshot diff after open (readonly: no open) |
| P2 | Single | trigger click → focus on today's day (2026-07-08), `tabIndex=0` count 1; computed bg/colors of selected/today/hover |
| P3 | Single | ←/→/↑/↓ across month edges, PageUp/Down (+Shift), Home/End (expect OB-C1 delta) — record focused `data-value` + heading text |
| P4 | Single | Enter selects + closes when `closeOnSelect` true (story sets false: stays open); Space (OB-C2 delta) |
| P5 | Range | 1st click → emitted `[start, null]`/DS `[start]`; hover preview `data-in-range` on the span; 2nd click before start auto-sorts; `aria-selected` on in-range cells |
| P6 | Range | Next arrow advances **2** months; left grid hides trailing days, right grid hides leading days; jump-to-today icon/visibility |
| P7 | RangeWithDisabledDates | weekends line-through, focusable by arrows, Enter/click ignored |
| P8 | RangeDisallowDisabled | span over a weekend refused; next click starts new range; popover stays (closeOnSelect false) |
| P9 | RangeWithPresets / SingleWithPresets | preset click sets value, no close; shortcut letter with calendar open; shortcut with calendar **closed** (OB-C9 delta); Ctrl+T (OB-C9) |
| P10 | RangeWithFooter / RangeControlled | Reset clears; Apply closes; focus after Apply (oracle: not restored) |
| P11 | Escape / outside press | close + focus trigger; outside press on a focusable target leaves focus there |
| P12 | SingleWithDateTime | grid pick keeps time; time-only edit commits (needs lab DateInput) |
| P13 | Readonly ×3 | no focusable day, presets disabled, arrows hidden, header text "January 2025" |
| P14 | FilterInput date menu (DS) | confirm controlled `focusedValue` freezes Prev/Next/arrows (suspected OB-C10) |
| P15 | a11y tree | trigger name, grid name/roledescription, cell names ("Choose Wednesday, July 8, 2026"?) — record oracle text, lab names per U6 |

## 7. Risks and decisions (with recommendations)

| id | Decision | Recommendation |
| --- | --- | --- |
| D1 | `type` → `mode` | rename (UI SDK + §6 "mode" vocabulary; `type` reads as an HTML attr). Cheap codemod |
| D2 | Partial range | `[start, null]` emitted after the first click (oracle 1:1, FilterInput's Apply reads length today); UI SDK anchor model rejected |
| D3 | showTime value | `'YYYY-MM-DDTHH:mm'` (what `<input type="datetime-local">` submits); add to §6 of API_CONVENTIONS |
| D4 | unavailable inside a range | refuse by default (UI SDK) vs oracle allow-by-default. 1:1 says allow by default: keep **allow** default, prop `disallowUnavailableInRange`? Recommend UI SDK default (refuse) as OB-C5-adjacent product decision **for the user**; if not, keep DS name and fix only the uncontrolled bug |
| D5 | Home/End, Space, hover focus theft, a11y structure | take UI SDK/APG, named OB-C1/C2/C7/C4 |
| D6 | locale / week start | hard default `en-US` (look parity: Sunday start, English names); no `locale` prop now (additive). Do **not** use page/browser locale by default |
| D7 | Today | local time zone everywhere (OB-C6); dates stay plain strings, never `Date` midnight |
| D8 | Presets | named presets computed from local today at press time; fix `'Today'`→`today..today`? It changes visible behavior — name OB-C8 and **ask** (labels are product copy); shortcuts only while open, no modifiers (OB-C9) |
| D9 | Readonly stories open by default | keep `defaultOpen` in those three lab stories for the probe (rule exception, as DS baselines need it) |
| D10 | CalendarInputHeader | blocked on lab DateInput/TemporalCore twin (react-aria banned). Order: kernel date → DateInput twin → Calendar header; ship grid/presets/footer first |
| D11 | `focusedValue` | drop for `month` triad (OB-C10 if P14 confirms) |
| D12 | DOM element for data-* | day element = focusable `gridcell` carrying Ark-named data-* (selected/in-range/outside-range/disabled) so the DS class strings copy verbatim |
| D13 | Content mount | unmount while closed (kernel presence) — kills OB-C9's closed-calendar shortcuts; FilterInput's inline use (no Content) needs a `CalendarContent`-less inline mode: root with `open` but no popover → render children inline (UI SDK `calendar` vs `date-picker` split) |
| D14 | noArk gate | extend `LAB/testing/arkReach.ts:43` regex: `@internationalized\/date`, `@react-aria\/`, `react-aria(\/\|$)`, `@react-stately\/`, `react-stately(\/\|$)`, `date-fns`; note the gate skips type-only imports — fine for runtime, but props must not leak those types (review rule) |
| D15 | THIRD_PARTY_NOTICES | add UI SDK `foundation/date/*` and `components/calendar/*` entries; each file header `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` |

Risks: R1 two kernel instances (popover + calendar) on one root must agree on open/focus; R2 roving
focus across 2 grids with late-mounted months (UI SDK solved with focus recovery; kernel `items` mode
must be checked with 84 days); R3 DS `Tooltip` inside the header is Ark — use lab Tooltip in the lab
header; R4 per-render cost of `Intl.DateTimeFormat` → port the formatter caches; R5 FilterInput and
InlineEdit depend on Ark context (`ApplyButton.tsx`) and `DateValue` casts — they swap in the same go
and need their own twins/migration lines.

## Named oracle bugs (OB-C*)

OB-C1 Home/End go to visible-range ends, not week ends · OB-C2 Space doesn't select · OB-C3 (only if
UI SDK Escape adopted) · OB-C4 thead `aria-hidden`, buttons inside gridcells, assertive value
announcements · OB-C5 `disallowDisabledDatesInRange` ignored uncontrolled; hover preview ignores it ·
OB-C6 UTC "today"/initial focus vs local dot · OB-C7 range hover steals DOM focus · OB-C8 default
presets: module-load evaluation, `'Today'`=3 days, `'Last 3 months'`=previous quarter · OB-C9 preset
shortcuts global, active while closed, ignore modifiers and contenteditable, every calendar answers ·
OB-C10 controlled `focusedValue` without callback freezes navigation (probe) · OB-C11
`showKeyboardHints` dead · OB-C12 e2e "readOnly segments" test vacuous · OB-C13 no data-slot / testid
cascade / ANALYTICS_GAPS doc · OB-C14 Apply close doesn't restore focus to the trigger.
