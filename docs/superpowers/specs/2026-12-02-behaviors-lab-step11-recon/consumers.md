# Step 11 recon: DS components that use dates but are not date inputs

Scope: FilterInputDateValueMenu, InlineEdit (date modes), NotificationCenter, FormatDateTime,
SimpleCharts/lib, plus how consumer repos use the date components.
All paths are relative to `packages/design-system/src/` unless they say otherwise. Read-only recon:
nothing in the repo was edited.

## TL;DR

| Component | Date dependency today | Ark reach | Lab twin in step 11? | What step 11 must provide so it swaps cleanly |
| --- | --- | --- | --- | --- |
| FilterInputDateValueMenu (internal to FilterInput) | DS `Calendar` (Ark DatePicker), Ark `parseDate` (= Zag `parse` → `@internationalized/date` `parseDate`), `DatePicker.Context` in ApplyButton | yes | **No.** It ships with the FilterInput twin. | An inline lab Calendar (no trigger or popover) with `mode: 'single' \| 'range'`, uncontrolled `defaultValue`, a navigable `focusedValue` / `defaultFocusedValue`, a controlled `value` + `onValueChange` (so the menu holds the pending value and Apply reads it without a context hook), `CalendarPresets` / `CalendarInputHeader` / `CalendarGrids` / `CalendarResetButton` parts that work without `CalendarContent`, and the kernel `isISODate` / `parseDate` |
| InlineEdit `InlineEditDate` / `InlineEditDateTime` / `InlineEditTime` | DS `Calendar`, `DateInput` / `TimeInput` (react-aria), `@internationalized/date` (`dateValueCast.ts`) | yes (through Calendar; InlineEditSelect through Select) | **No.** It ships with the InlineEdit twin, after lab Calendar, DateInput and TimeInput exist. | A popover lab Calendar with `defaultOpen`, `closeOnSelect`, `showTime` that keeps the time when a day is picked, an open-change callback on outside click, no testid cascade of its own, and a lab DateInput / TimeInput with `size='inline-edit'`, `showIcon={false}` and `granularity` |
| NotificationCenterItemTime | `date-fns` (`isValid`, plus `formatCompactRelativeTime` / `formatAbsoluteTime` from `utils/formatDateTime.ts`) | yes (DS Tooltip; the center also uses Tabs and ScrollArea) | **No.** It ships with NotificationCenter. | A date-fns-free `formatCompactRelativeTime` / `formatAbsoluteTime` (shared with FormatDateTime) |
| FormatDateTime | `date-fns` (`isValid`, four formatters from `utils/formatDateTime.ts`) | yes (DS Tooltip only) | **Optional, cheap.** It is one file on lab Tooltip plus a new formatter module. Recommended as the step's smoke test of the new date formatting. | Lab `lib/formatDateTime.ts` (date-fns-free, byte-identical output) |
| SimpleCharts/lib `timeFormatters.tsx` | `date-fns` (`format`, `isValid`, `parseISO`) | lib: no; SimpleCharts: yes (Tooltip, Popover) | **No.** | The same formatter module (patterns `d MMM`, `h:mm a`, …) so the SimpleCharts twin can repoint `toDate` / `format` |

Every one of them reads `DateFormatProvider` (`components/DateFormatProvider/context.ts:1-27`). That
module is Ark-free and date-library-free, so **the lab imports it as is and must not twin it.**
That way one provider configures DS and lab during the swap.

## 1. FilterInputDateValueMenu

### 1.1 Public API, parts, wiring

- Not exported from the package root. It is internal to FilterInput, re-exported only from
  `components/FilterInput/FilterInputMenu/index.ts:2-4`. `FilterInput/lib/index.ts:3-6` re-exports
  `DATE_PRESETS`, `formatDateForChip`, `getDateDisplayLabel`, `isDatePreset`.
- Props (`FilterInputDateValueMenu.tsx:20-37`): `open`, `onSelect(iso)`,
  `onRangeSelect(from, to)`, `onOpenChange`, `onEscape`, `positioning`, `range`,
  `initialValue?: string`, `initialRangeValue?: [string, string]`, `filterText`, `menuRef`,
  `className`. **Its API is already plain strings (ISO `YYYY-MM-DD`) at both edges.** Only the
  inside uses `DateValue`.
- Mounted from `FilterInputMenu.tsx:196-209` when `selectedField.type === 'date'` (`:155`), with
  `range = isBetweenOperator(op)`, `initialValue = editingSingleValue`,
  `initialRangeValue = editingDateRange`, `filterText = valueFilterText`.
- Tree (`:86-130`): `DropdownMenu` (`open`, `onRequestDismiss={keepOpenOnMenuHandoff}`,
  `closeOnSelect={false}`, `positioning`) > `DropdownMenuContent` (`ref=menuRef`, `w-fit`,
  `data-filter-input-menu='true'`, Escape → `preventDefault` + `stopPropagation` + `onEscape`)
  > `Calendar` (`key` = value or range join `:106`, `open`, `closeOnSelect={false}`,
  `type`, `defaultValue`, `focusedValue`) > `<div class='flex'>` > `CalendarPresets` (defaults) +
  `CalendarBody` > `CalendarInputHeader`, `CalendarGrids`, `CalendarFooter` >
  `CalendarFooterControls` > `CalendarResetButton` + `ApplyButton`.
- **There is no `CalendarContent` or `CalendarTrigger`.** The parts render inline in the menu
  (comment at `:113-114`: this avoids presence-based remounts that reset uncontrolled state).
  wallarm-cloud-console `ip-dialogs/change-period/ui/period-calendar.tsx:38-55` uses the same inline
  pattern (`open` + parts with no Content). That is two places, so **the lab Calendar must have an
  inline mode.**
- `ApplyButton.tsx:7-24` reads `DatePicker.Context` → `api.value`. It is disabled until 1 date
  (single) or 2 dates (range) are picked, and emits `api.value`. `handleApply` (`:72-83`) turns the
  values into ISO through `dateValueToIso` (`utils.ts:27-29`).
- `hooks.ts` `useDateRange` is used by `useFilterInputAutocomplete.ts:4,103` (typed "between"
  flow, `deriveAutocompleteValues.ts:143`). It is pure string state with no date library, so it
  ports as is.
- Test ids: none of its own. Tests reach the menu by role (`menu`). No `data-testid` on calendar
  parts.
- Analytics: no wrapper-level decision. The Calendar parts are where analytics attributes land
  (Calendar's own contract).

### 1.2 Runtime behavior from the current engine (what the twin must reproduce)

- Parsing (`utils.ts:6-24`): strings shorter than `MIN_DATE_STRING_LENGTH = 6`
  (`constants.ts:2`) are dropped (`'7d'` stays a preset). Ark `parseDate` is Zag `parse`
  (`@ark-ui/react/dist/components/date-picker/index.js:34`), which calls
  `@internationalized/date` `parseDate` (`@zag-js/date-picker/dist/date-picker.parse.mjs`). It is
  strict: regex, then year 0–9999, month 1–12, day ≤ days in month, else it throws
  (`@internationalized/date/src/string.ts:57-74,205-212`). On a throw it falls back to
  `new Date(text)` local components.
  - Measured in V8 (TZ=America/New_York): `'2026-02-30'` → strict parse throws → `new Date`
    legacy parse → **2026-03-01**; `'2026-02-31'` → 03-02; `'2026-13-01'` → invalid;
    `'Mar 6, 2026'`, `'6 Mar, 2026'`, `'2026-3-6'`, `'03/06/2026'` → 2026-03-06. The fallback
    depends on the engine (Firefox and Safari parse less).
  - The chip display text (`formatDateForChip`, `constants.ts:24-43`) is hard-coded `en-US`
    `MMM d, yyyy`, so the fallback mainly re-reads its own chip label. The twin keeps
    `ISO → else new Date(...)`, which is not a date library and gives parity. The kernel
    `parseDate(text, 'en-US')` (UI SDK) is a possible upgrade; see risks.
- `focusedValue = parsedFilter ?? parsedRangeFrom ?? parsedInitial` (`:64`) is passed to Ark as
  **controlled** `focusedValue` (`Calendar.tsx:246`). Zag's `focusedValue` is a `bindable` with
  `value: prop("focusedValue")` (`@zag-js/date-picker/dist/date-picker.machine.mjs:130-142`). While
  the prop is defined, `set` only calls `onFocusChange`, and DS passes none. **Suspected oracle
  bug O-F1:** when the menu opens on an existing date chip (or the typed text parses), month
  arrows and grid arrow keys can't move the view. A new date value (`focusedValue` undefined)
  navigates freely. Confirm with the :6007 probe (1.6) before naming it. The lab should take a
  focused date only as the place the view starts, and let the user move from there.
- `key` remount (`:106`): every change of the initial value resets the uncontrolled calendar. The
  twin can keep the key, or own the value in the menu.
- Calendar defaults it inherits: `outsideDaySelectable` (`Calendar.tsx:245`). Single uses
  `numOfMonths = 1`, range uses 2. A range whose end is before its start is ignored, not swapped
  (`Calendar.tsx:186-198`).
- `CalendarPresets` with no props uses `DEFAULT_SINGLE_PRESETS` / `DEFAULT_RANGE_PRESETS`
  (`Calendar.tsx:85-106`). These are **absolute** dates (Today, Yesterday, 1 week ago, …), not
  the relative `DATE_PRESETS` (`'30m'`, `'1d'`; `constants.ts:13-21`), which are text-only
  autocomplete values. **Oracle bug O-F2:** the default preset values are computed once at module
  import (`getRelativeDate(0)` at `:86`), so "Today" goes stale in a tab left open past midnight.
  The lab should compute them at click time.
- Preset keyboard shortcuts are a **document-level `keydown`**
  (`CalendarPresets.tsx:24-48`), ignored only when the target is an `<input>` or `<textarea>`
  (`:31`). In the FilterInput menu the filter text input is an `<input>`, so typing never fires a
  preset. With focus on a grid cell or the Apply button, `T`/`Y`/`W`/`2`/`M`/`L`/`3`/`9` change the
  value. **Oracle quirk O-F3:** the listener is global, so two mounted Calendars both react. The
  twin can scope it to the calendar root with the kernel `bindShortcut` if parity allows. Check in
  the probe.
- Escape: handled on `DropdownMenuContent` (`:97-103`) before Ark's menu, so the calendar never sees
  it.
- Outside-dismiss: `keepOpenOnMenuHandoff` (`FilterInput/lib/dom.ts:23`) keeps the menu open while
  focus moves between FilterInput menus. **The lab DropdownMenu has no `onRequestDismiss`**
  (`lab/DropdownMenu/DropdownMenu.tsx:20-35` has `onOpenChange`, `positioning`, `closeOnSelect`;
  DS has it at `components/DropdownMenu/DropdownMenu.tsx:28`). That gap belongs to the FilterInput
  twin step, not step 11.
- Focus guard: `FilterInput.test.tsx:300-317` pins that a deliberate click on a button inside the
  menu (date picker Apply, calendar arrows) does not bounce focus back to the input.

### 1.3 Tests and e2e that pin it

- Unit: `__tests__/dateValueMenuUtils.test.ts` (parse/ISO round trip, `'7d'` → undefined,
  `'Mar 15, 2026'` → 2026-03-15, garbage → undefined); `__tests__/dateConstants.test.ts`
  (`isDatePreset`, `formatDateForChip('2026-03-15') === 'Mar 15, 2026'`, `getDateDisplayLabel`,
  7 presets); `FilterInput.test.tsx:555-640` (operator compatibility when switching to a `date`
  field, `between` is date-only).
- **No e2e scenario opens the date menu.** `grep` of every FilterInput `*.e2e.ts` finds no
  calendar step. The only story with a date field is `FilterInputComposition.stories.tsx:88-94`
  (`last_seen`, operators incl. `between`) under `Inputs/FilterInput/Composition` (`Default`,
  `:635`). `FilterInputOperatorMenu.stories.tsx:99-100` `DateType` covers the operator list only.

### 1.4 UI SDK fit

The UI SDK `calendar` component is inline-only (`packages/core/src/components/calendar/*`). Its
range value is `[start, end]` (`calendar-model.ts:32`, `calendar.ts:77,120`), and Escape drops a
half-picked range start (`calendar-api.ts:695`). The UI SDK date picker is that calendar in a
popover. This matches the two DS usages (inline in FilterInput and cloud-console, popover in
InlineEdit and core-frontend). `foundation/date` gives `isISODate`, `parseDate(text, locale)`,
`formatDate`, `todayDate`, `addDays`, `startOfMonth`… (`foundation/date/date.ts:5-41`). Together
they cover everything the menu needs except the Ark context read.

### 1.5 Forward-looking API (for the FilterInput twin; nothing public changes)

The menu's props stay as they are (ISO strings), so **FilterInput consumers see no break from
dates.** The twin:

```tsx
const [pending, setPending] = useState<CalendarValue>(initial);   // ISO | [s, e] | null
<Calendar mode={range ? 'range' : 'single'} value={pending} onValueChange={setPending}
          defaultFocusedValue={focused}>          {/* inline: no CalendarContent */}
  <CalendarPresets /> <CalendarBody> <CalendarInputHeader /> <CalendarGrids />
  <CalendarFooter><CalendarFooterControls><CalendarResetButton />
    <Button disabled={!complete(pending)} onClick={handleApply}>Apply</Button>
```

The menu owns `pending` (controlled), so no public `useCalendar()` hook is needed (§12 forbids
one). `dateValueToIso` / `tryParseDateValue` become `isISODate(s) ? s : fallback(s)`, which
returns ISO strings.

### 1.6 Probe (DS story vs lab story, :6007)

Use `Inputs/FilterInput/Composition` → Default. Pick `Last seen` → `=` and `between`.
1. Grid and presets render. `data-filter-input-menu` is on the content. Range shows 2 months.
2. Apply is disabled until 1 or 2 dates are picked. It emits `YYYY-MM-DD` and the chip reads
   `Mar 15, 2026`.
3. Edit an existing date chip: is the view on that month, and **do the prev/next arrows move
   (O-F1)?**
4. Type `Mar 6, 2026` and `2026-02-30` into the value text: does the view jump to 2026-03 and
   2026-03-01?
5. Focus a grid cell and press `Y`: the value becomes yesterday. Type `Y` in the filter input:
   nothing happens.
6. Escape discards (`onEscape`). Reset clears. A range with the end before the start is ignored.
7. Focus does not bounce to the input when clicking the calendar arrows or Apply.

## 2. InlineEdit date modes

### 2.1 Public API

- Exports (`InlineEdit/index.ts:1,12-13,22` and root `index.ts:590-619`): `InlineEditDate`,
  `InlineEditDateTime`, `InlineEditTime`, and the casts `toCalendarDateValue`,
  `toReactAriaDateValue`, `withMinuteGranularity` (`dateValueCast.ts:14-35`).
- `InlineEditDate` (`InlineEditDate.tsx:22-40`) **is** a prewired Calendar root:
  `type='single' defaultOpen closeOnSelect value={value ? [value] : []}
  onChange={next => setValue(next[0] ?? null)} onOpenChange={open => !open && submit()}`,
  `useInlineEditSubmitMode('none')`. `children` are ordinary Calendar parts
  (`CalendarTrigger > DateInput`, `CalendarContent > CalendarBody > CalendarGrids`).
- `InlineEditDateTime` (`InlineEditDateTime.tsx:24-44`): the same, with `showTime`,
  `closeOnSelect={false}`. It relies on Calendar's `useCalendarTime` promoting a grid pick to
  `CalendarDateTime` while keeping the time (comment `:35-36`).
- `InlineEditTime` (`InlineEditTime.tsx:16-43`): `TimeInput` with `granularity='minute'`,
  `showTimeDropdown`, `showIcon={false}`, `size='inline-edit'`, the testid slot `input`,
  `useInlineEditSubmitMode('blur')`. It relies on the time dropdown being inline, not portaled,
  with mousedown `preventDefault` (doc `:9-15`).
- Test ids: Calendar does **not** re-provide a cascade, so a `DateInput` placed inside resolves
  `useTestId('input')` from the ambient InlineEdit root (`InlineEditDate.tsx:15-18`,
  story `InlineEdit.stories.tsx:178-195`). **The lab Calendar must keep this: no TestIdProvider in
  Calendar, Popover root or content.**
- Value type: whatever the consumer puts into `InlineEdit value` (generic `useInlineEdit<T>`).
  Today that is `DateValue | null`, `CalendarDateTime | null`, `TimeValue | null`.

### 2.2 Behavior pinned by e2e (`InlineEdit.e2e.ts`)

- Visual: `Date Editor`, `Time Editor`, `Date Time Editor` (`:53-63`).
- `:156-162` a grid pick (`[data-part="table-cell-trigger"]` text `20`) followed by an outside click
  commits, and the preview reads `20 Jun, 2026`.
- `:164-174` in the date-time popover (`[data-scope="date-picker"][data-part="content"]`), typing
  `5` into the `spinbutton` named `hour` and clicking outside commits `5:30 PM`.
- `:176-183` picking day 20 keeps the time: `20 Jun, 2026 2:30 PM`.
- `:185-192` the Time editor commits on blur: `9:30`.
- **These e2e locators use Ark `data-scope` / `data-part`**, which breaks the "never data-slot,
  use data-testid" rule in spirit. When the InlineEdit twin lands, the lab Calendar's day cells
  and content need `data-testid` slots (or `getByRole('gridcell'/'button', {name})`). Record this
  as a locator migration in MIGRATION.md (`[data-part=table-cell-trigger]` → role or test id).
- Unit: `InlineEditDate.test.tsx:66-90`, `InlineEditDateTime.test.tsx:65-90` (open on mount,
  time-aware header, testid slot from the ambient root, `data-analytics-id` lands where the
  consumer puts it), `InlineEditTime.test.tsx:19-65` (testid slot, analytics on the wrapper and
  not the segments, blur submit mode, the 28px size).
- Stories format previews with **date-fns** (`InlineEdit.stories.tsx:398-401,443,478-481`). Lab
  stories must use `Intl` or the new lab formatter instead.

### 2.3 What step 11 must give the InlineEdit twin later

1. Lab Calendar (popover form): `defaultOpen`, `closeOnSelect`, `onOpenChange(false)` on outside
   pointer, `value` / `onValueChange` with ISO, `showTime` → value `YYYY-MM-DDTHH:mm` that keeps
   the time across day picks, and a time segment named `hour` (role `spinbutton`).
2. Lab DateInput (`granularity: 'day' | 'minute'`, `size='inline-edit'`, `showIcon`) and lab
   TimeInput (`showTimeDropdown`, inline non-portaled dropdown, `granularity`, `size`).
3. No testid cascade inside Calendar.

### 2.4 Breaks (for the InlineEdit twin; log in MIGRATION.md as `inline-edit-date-api`)

| # | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| D1 | `InlineEdit value` for `InlineEditDate`: `DateValue \| null` → `'YYYY-MM-DD' \| null` | report (the value lives in consumer state) | **0** |
| D2 | `InlineEditDateTime`: `CalendarDateTime` → `'YYYY-MM-DDTHH:mm' \| null` | report | 0 |
| D3 | `InlineEditTime`: `TimeValue` → `'HH:mm' \| null` (`'HH:mm:ss'` with `granularity='second'`) | report | 0 |
| D4 | `toCalendarDateValue`, `toReactAriaDateValue`, `withMinuteGranularity` removed (there is now one value type, so no cast is needed; the minute promotion is `` `${d}T00:00` ``) | delete the call and keep the argument | 0 |
| D5 | e2e locators `[data-part="table-cell-trigger"]`, `[data-scope="date-picker"][data-part="content"]` → role / test id | report | DS only |

## 3. NotificationCenter

- The only date code is `NotificationCenterItemTime.tsx:1-55`. `value: string | Date | number`
  (`:16`, an instant, not a calendar date). `date-fns` `isValid`, `formatCompactRelativeTime`
  (`now`/`3m`/`2h`/`5d`/`1w`, then the short date), and `formatAbsoluteTime` in a `Tooltip`
  (`disabled={!valid}`). `<time dateTime={iso}>` (`:38`) and `data-slot`
  `notification-center-item-time`. The testid slot `time` goes to both `Tooltip` and
  `TooltipTrigger` (`:33-34`).
- Pinned by `NotificationCenter.test.tsx:455-480` (a fixed `now`, 10 cases plus invalid → `—`).
  Stories use `Date.now() - n min` (`NotificationCenter.stories.tsx:83,122-271`), so screenshots
  depend on the clock only through these minute buckets (stable).
- Lab: there is no NotificationCenter twin (it also needs Tabs, ScrollArea, Tooltip, all of which
  have twins). **Step 11 provides only the formatter.** No API change: an instant stays
  `string | Date | number` (§6 covers calendar dates, not instants). Consumer: 1
  (agentic-layer `NeedsApprovalInbox.tsx:144`, `value={f.lastActivityTime}`, a string).

## 4. FormatDateTime

- `FormatDateTime.tsx:17-152`: `value: string | Date | number | null | undefined` (instant),
  `format: 'relative' | 'date' | 'datetime'`, `layout: 'stacked' | 'inline'`, `showSeconds`, `ref`
  on `<time>`, and the rest of the props (incl. `data-testid`, analytics) spread on `<time>`.
  - null → `—` with the tooltip "No data" (`:63-77`). Invalid → `—` with no tooltip (`:81-89`).
  - relative → a dashed underline span in `Tooltip` showing `formatAbsoluteTime`
    (`:94-109`). datetime → date + secondary time with tz, stacked or inline (`:114-132`). date →
    absolute date (`:135-147`).
  - Reads `useDateFormat()` (`:58`).
- Formatter semantics (`utils/formatDateTime.ts`):
  - relative buckets `:45-79` (Just now <60 s and in the future; `n min ago`; `1 hour ago` /
    `n hours ago`; `Yesterday, HH:mm` for 24–47 h; `n days ago` <7 d; `1 week ago` <14 d;
    `n weeks ago` <28 d; `1 month ago` / `n months ago` <150 d; `d MMM` <1 y; `d MMM, yyyy`).
  - `formatAbsoluteTime` `:111-123` → `d MMM, yyyy HH:mm:ss GMT+2`.
  - `formatAbsoluteDate` `:130-138` (omits the year when it is the current year).
  - `formatTimeOnly` `:145-148`. `formatTimezone` `:153-162` (`UTC`, `GMT+2`, `GMT+5:30`; no
    library).
  - 12 h uses **`hh:mm a`** (zero-padded, `:35-38`). Charts use `h:mm a` (see 5). This is an
    oracle inconsistency; keep both.
  - Exact date-fns semantics the port must copy (date-fns 4.4.0): `differenceInSeconds`,
    `differenceInMinutes` and `differenceInHours` are `trunc(ms / unit)`. `differenceInDays` is
    calendar-day difference in local time minus 1 if the last day is incomplete
    (DST-safe). `differenceInWeeks = trunc(days / 7)`. `differenceInMonths` uses the
    end-of-month rule (Feb > 27 → 30, last-day-of-month exception). `differenceInYears` compares
    with both years set to 1584. `isValid = !isNaN(+date)`. `format` tokens used: `d`, `MMM`
    (English, not localized), `yyyy`, `HH`, `hh`, `h`, `mm`, `ss`, `a` (`AM`/`PM`).
- Other users of the same util: `WallyAssistant/views/ChatMessageView.tsx:3,73`.
- e2e `FormatDateTime.e2e.ts:14-40`: 5 screenshot tests (`Date Format`, `Datetime Format`,
  `Datetime Layout`, `With Description`, `Null Value`). `Relative` and `Future Date` are listed but
  not screenshotted. Unit `FormatDateTime.test.tsx:8-85`: tooltip only for relative, layout, order
  (day-first default, month-first), hour cycle (24 default, 12).
- Stories use date-fns `subSeconds` / `subMinutes`… (`FormatDateTime.stories.tsx:43-86`). Lab
  stories must use plain `Date` arithmetic.
- Consumers: **118 `<FormatDateTime` in 9 repos** (core-frontend 55, agentic-layer 15,
  flow-management 14, deployment-management 11, ip-acl 9, sessions-api 5, ip-lists, rules,
  security-testing 3 each; agent worktrees excluded). Props seen: `format="datetime"` 54,
  `layout="inline"` 52, `format="relative"` 25, `format="date"` 16, `showSeconds` 3. Values are
  ISO instant strings from the API (`row.original.created`, `policy.updatedAt`, `entry.from`,
  `field.value.iso`), with a few numbers. No `Date` objects or calendar objects were seen.
- **Forward API:** unchanged. `value` stays `string | Date | number | null | undefined`: an
  instant, not a §6 calendar value. Changing it would break 118 sites for nothing. **0 breaks.**
  The twin is `lab/FormatDateTime/FormatDateTime.tsx` on lab Tooltip plus the lab formatter.

## 5. SimpleCharts/lib

- `lib/timeFormatters.tsx:1-98`: `formatChartHour` (`HH:mm` / `h:mm a`), `formatChartDate`
  (`d MMM` / `MMM d`, `withYear`), `formatChartDateTime`, `formatChartTimezone`,
  `withTimezoneChip`. `toDate` (`:17-28`) reads a date-only `YYYY-MM-DD` as **local midnight**
  through `parseISO`. Other strings and numbers go through `new Date`. Invalid → `''`.
- Exported from `SimpleCharts/index.ts:54,102-108` (+ `useChartTimeFormatters`,
  `hooks/useChartTimeFormatters.ts:28-48`, defaults day-first / 24 h). Used internally by
  `LineChart/LineChartZoomBrush.tsx:5,20` and `Metric/MetricSparkline.tsx:18,181`.
- Consumers: 38 hits in 4 repos (core-frontend 12, deployment-management 8, rules 4, cloud-console
  14), all pass chart `x` values (`unknown`: timestamps or ISO). No API change.
- What the port must replace: `format` (tokens as in 4), `isValid`, `parseISO` for date-only →
  `const [y, m, d] = …; const t = new Date(0); t.setFullYear(y, m - 1, d); t.setHours(0, 0, 0, 0)`
  (`setFullYear` keeps years < 100, the same as UI SDK `format.ts` `utc()`).
- Lab twin: none now. When the SimpleCharts twin comes, it imports the lab formatter. **0 breaks.**

## 6. Consumer repos: date component usage (drives Calendar / DateInput recipes)

Repos that depend on `@wallarm-org/design-system`: agentic-layer, core-auth, core-frontend,
deployment-management-frontend, discovery-frontend, flow-management-frontend, ip-acl-frontend,
ip-lists, my-remote, rules-frontend, security-testing-ui, sessions-api, wallarm-cloud-console.
Counts exclude `node_modules`, `dist`, `.claude/worktrees`, `*-wt`.

| Component | JSX uses (DS only) | Value types passed and the recipe |
| --- | --- | --- |
| `Calendar` | 4 DS uses: core-frontend `CredentialExpirationField.tsx:38` (single, popover, `minDate=today()`, controlled `focusedValue`, custom `CalendarPresetItem` values `[today().add({days})]`, `[]` for none); sessions-api `access-log/TimeRangeSelector.tsx:138` (range, `minDate` / `maxDate`, `Date` → `today().set({...})`); sessions-api `attacks/.../absolute-calendar.tsx:68` (range, `maxDate`, unix seconds ↔ `CalendarDate`, `model/lib.ts:11-40`); cloud-console `change-period/ui/period-calendar.tsx:38` (single, **inline `open`**, custom preset buttons) and `expiration-select-field/datepicker-dialog.tsx:59` (DS Calendar in a DS Dialog). The other 5 cloud-console `<Calendar` hits are the app's own `../../../calendar` or `@wallarm/core/components`, not DS. | Every one builds `@internationalized/date` objects and casts with `as unknown as DateValue` (two package copies). Recipe: `value={[a, b]}` → `value={[iso(a), iso(b)]}` or a single ISO; `today(getLocalTimeZone())` → kernel `todayDate()`; `.add({days})` → `addDays(iso, n)`; `.compare(x) === 0` → `a === b`; `.toDate(tz)` → `new Date(y, m - 1, d)` from `dateParts`; unix ↔ ISO through local `Date`. |
| `DateInput` | 1: ip-acl-frontend `AclFormDrawer/ExpirationFields.tsx:106` (the core-frontend copy is the same file in `packages/ip-acl`) | `granularity="minute"`, a `ZonedDateTime` from `parseAbsoluteToLocal(iso)`, read back with `toAbsoluteString()` / `toDate(tz).toISOString()` (`:27-39`). Recipe: `value={iso ? toLocalDateTime(iso) : null}` (`'YYYY-MM-DDTHH:mm'` from local `Date` getters) and `onValueChange={v => onChange(v ? new Date(v).toISOString() : '')}`. |
| `DateRangeInput` | 2: agentic-layer `RunScopeDialog.tsx:263,369` | `{ start, end }` of `ZonedDateTime` built from `now(getLocalTimeZone())` with a cast (`:117-122`), `granularity="day"` at `:263`. Recipe: `{ start, end }` object → `[startIso, endIso]` tuple (§6). |
| `TimeInput` | 1: agentic-layer `CronBuilder.tsx:190` | `new Time(h, m)` in, `{hour, minute} \| null` out (`:124-139`). Recipe: `` value={`${pad(h)}:${pad(m)}`} ``, `onValueChange={v => v && split(':')}`. |
| `FormatDateTime` | 118 | ISO instant strings / numbers. No change. |
| `NotificationCenterItemTime` | 1 | ISO string. No change. |
| chart formatters | 38 | `unknown` x values. No change. |
| `InlineEditDate` / `DateTime` / `Time`, `dateValueCast` helpers | **0** | |
| `FilterInput` (date fields) | 5 sites; `type: 'date'` fields in core-frontend `ActivityLogFilters.tsx:50`, cloud-console `rules-new/model/filter-fields.ts:36`, `api-discovery/.../use-apid-filter-fields.ts:60`, sessions-api attacks | Values are strings already (ISO or `Nd`). No date break. |
| DS barrel re-exports `CalendarDate`, `CalendarDateTime`, `ZonedDateTime`, `Time`, `parseDate`, `parseDateTime`, `parseTime`, `parseZonedDateTime`, `getLocalTimeZone`, `today` (`index.ts:1-29`) | **0** consumer imports from the DS barrel. Consumers import `@internationalized/date` directly (18 files across 5 repos). | Removing the re-export is a 0-consumer break. Log it as `date-values` in MIGRATION.md (report-only). |
| `DateFormatProvider` | 142 hits / 9 repos | Unchanged, shared by DS and lab. |

The consumers' `as unknown as DateValue` casts (core-frontend, sessions-api ×2, cloud-console ×2,
agentic-layer, ip-acl) exist only because DS pins its own `@internationalized/date`. ISO strings
remove every one of them. That is the main payoff to cite in the migration notes.

## 7. Kernel fit (what exists, what is missing)

- Exists: `behaviors/src/text/locale.ts` (`toLocale`, `userLocale`; ported from UI SDK) and
  `text/number.ts` (the cached Intl formatter pattern). That is precedent for a `text/date/`
  folder. Also `bindShortcut` (preset keys), `tooltip` (FormatDateTime), `menu`.
- Nothing date-related exists in `behaviors/src` today.
- Proposed (the port named in the brief, plus the minimum these consumers need):
  - `behaviors/src/date/{plainDate,parse,format,week}.ts`, ported from UI SDK
    `foundation/date/{plain-date,parse,format,week}.ts` (982 lines total) with the UI SDK header,
    plus a THIRD_PARTY_NOTICES entry. Exports: `ISODate`, `isISODate`, `isoDate`, `dateParts`,
    `addDays`, `addMonths`, `addYears`, `clampDate`, `daysBetween`, `daysInMonth`,
    `startOfMonth`, `endOfMonth`, `startOfWeek`, `endOfWeek`, `monthGrid`, `weekday`,
    `todayDate`, `dateFormatter`, `formatDate`, `formatDateRange`, `monthNames`, `weekdayNames`,
    `datePattern`, `parseDate`, `firstDayOfWeek`.
  - Missing in UI SDK and needed here: **time of day** (`isISOTime`, `timeParts`, for
    `'HH:mm[:ss]'`) and **local date-time** (`'YYYY-MM-DDTHH:mm'`: join and split). UI SDK has no
    time field (`grep HH:mm` finds only parse/date-input). These are small new kernel helpers.
  - **Not in the kernel:** the DS wording ("Just now", "3m", `d MMM, yyyy`, `GMT+2`). These are
    DS look, so they go in `lab/lib/formatDateTime.ts` (shared by the FormatDateTime,
    NotificationCenter and SimpleCharts twins). It needs a local `pattern(date, 'd MMM, yyyy')`
    for the tokens in 4 and `differenceIn*` copies with date-fns semantics. To match date-fns,
    month names must be pinned to `en-US` (`Intl` `en-GB` writes `Sept`). The simplest choice is a
    fixed English month array, since date-fns `MMM` is English-only without a locale.

## 8. noArk gate

`lab/testing/arkReach.ts:43` bans `^(@(ark-ui|zag-js)\/|@tanstack\/react-virtual(\/|$))`. Extend
it to also ban `@internationalized\/date`, `@react-aria\/`, `react-aria`, `@react-stately\/`,
`react-stately`, `date-fns` (each with `(\/|$)`). The walk follows relative imports, so **any
lab file importing DS `utils/formatDateTime.ts`, `components/Calendar`, `SimpleCharts/lib` or
`FilterInput/lib` (via `constants.ts` it is clean, via `utils.ts` it reaches Ark) will fail.**
`DateFormatProvider/*` stays clean. Tests are excluded from the walk, so lab parity tests may
import date-fns as the oracle (recommended, see 10).

## 9. Forward API decisions (API_CONVENTIONS §6)

- Calendar date `'YYYY-MM-DD'`, time `'HH:mm'` / `'HH:mm:ss'`: as §6 says.
- **Range shape conflict:** the step brief says `{start, end}`, but §6 (binding) says
  "a range is `[start, end]` with `null` ends", and UI SDK uses `[start, end]`
  (`calendar-model.ts:32`). FilterInput already uses `[from, to]` (`initialRangeValue`). DS
  `DateRangeInput` and agentic-layer use `{ start, end }`. **Recommendation: the tuple, per §6.**
  The agentic-layer migration is one recipe line.
- **Gap in §6: local date-time.** `InlineEditDateTime`, `Calendar showTime`, and
  `DateInput granularity='minute'` need one. Propose `'YYYY-MM-DDTHH:mm'` (`:ss` with second
  granularity): the HTML `datetime-local` value format, wall-clock with no zone. Consumers who
  store instants convert through `new Date(local).toISOString()` (ip-acl recipe). Add this to §6.
- Zoned values: drop them (ip-acl, agentic-layer). Recipe above. Zone display stays
  `formatTimezone`.
- Instants (`FormatDateTime`, `NotificationCenterItemTime`, charts) stay
  `string | Date | number`. Record in §6 that "instant display props are not calendar values".

## 10. Risks and recommendations

1. **Formatter drift (high: 118 FormatDateTime sites plus screenshots).** Port the
   `differenceIn*` semantics exactly and add a lab parity test that runs the date-fns oracle and
   the lab formatter over a sweep (every hour for 2 years back, two TZs including a DST zone and
   `Asia/Kolkata` for `GMT+5:30`). It must assert identical strings for all 5 formatters and the
   chart ones.
2. **O-F1 (controlled `focusedValue` freezes navigation).** Probe first. If confirmed, name it in
   MIGRATION as a behavior fix and implement `defaultFocusedValue` semantics. core-frontend
   `CredentialExpirationField` passes `focusedValue={selectedDate}` too, so it has the same
   freeze.
3. **O-F2 (stale default presets)** and **O-F3 (global preset shortcuts)**: fix in the lab and log
   as behavior fixes. O-F3 changes behavior only when two calendars are mounted.
4. **Native `new Date(text)` fallback** in the FilterInput parse is engine-specific. Keep it for
   parity in the twin, and note `parseDate(text, 'en-US')` from the kernel as an optional upgrade
   (it parses `Mar 6, 2026` in every engine but rejects `2026-02-30` instead of rolling to Mar 1).
   Recommendation: keep parity now and add a backlog note.
5. **InlineEdit e2e use Ark `data-part`.** When the twin lands, it needs role or test-id locators.
   Do not copy `data-scope` / `data-part` into the lab DOM just for these.
6. **Lab DropdownMenu lacks `onRequestDismiss`.** This blocks the FilterInput twin, not step 11.
   Flag it for that step.
7. **Scope:** no FilterInput, InlineEdit, NotificationCenter or SimpleCharts twin in step 11. Build
   the kernel date port, the lab formatter, and (optionally) the FormatDateTime twin as the smoke
   test. Make the lab Calendar's API satisfy 1.5 and 2.3 so those twins need no Calendar changes
   later.
