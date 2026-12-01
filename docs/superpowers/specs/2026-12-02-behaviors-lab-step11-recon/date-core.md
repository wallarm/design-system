# Step 11 recon: date core (kernel `date/` vs what DS uses today)

Read-only. Paths: `UISDK` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk` (HEAD `220c1a0d`),
`DS` = `packages/design-system/src`, `BEH` = `packages/behaviors/src`, `ZAG` =
`node_modules/.pnpm/@zag-js+date-picker@1.43.3_…/node_modules/@zag-js/date-picker/dist`, `ZDU` = the
`@zag-js+date-utils@1.43.3` dist, `DFNS` = `node_modules/.pnpm/date-fns@4.4.0/node_modules/date-fns`.

Scope note: this file owns the date **core** (values, arithmetic, parsing, formatting, today, week,
presets, instants). Segment editing, the calendar machine and the time dropdown keyboard are other
recon files; they are mentioned here only for the date operations they need.

---

## 0. TL;DR

- UI SDK `foundation/date` (982 lines, 6 files) covers ~70 % of what DS needs: ISO plain dates
  with day-number arithmetic (no `Date`), month grid, week start from `Intl` + CLDR table,
  `Intl` formatters pinned to UTC, locale-aware text parsing, `todayDate(timeZone)`. Port all of it
  verbatim (UI SDK names) to `BEH/date/`.
- Missing and must be written: ISO **time** and **date-time** values (UI SDK keeps them private in
  `components/date-input/date-input-model.ts`, lift `partsOf` / `valueOf` / `compareTo` /
  `hourCycleOf`), **instant ↔ local** conversion (`parseAbsoluteToLocal` / `toDate(tz)` users),
  **range presets** (Zag `getDateRangePreset`, 13 names), a time-option list, and DS's English
  display ladders (relative/compact/absolute/chart), which replace `date-fns` and live in the lab,
  not the kernel.
- DS today pulls dates from 4 libraries: `@internationalized/date` (Calendar, DateInput,
  DateRangeInput, TimeDropdown, InlineEdit, barrel re-export of 10 names, **peerDependency**),
  `@react-aria/datepicker` + `@react-stately/datepicker` + `@react-aria/i18n` (segment inputs),
  `date-fns` (all display formatting, charts, stories), Zag `date-utils` via Ark (Calendar grid,
  presets, visible range text).
- Engine facts the twins must copy: Zag runs with **`locale: 'en-US'`, `timeZone: 'UTC'`** (DS passes
  neither, `ZAG/date-picker.machine.mjs:61-62`), week starts **Sunday**, **variable** week rows
  (`fixedWeeks` unset); react-aria uses **`navigator.language`** for placeholders and the default
  hour cycle; `date-fns` `format` is English (`enUS`) everywhere.
- 9 named oracle bugs (D1–D9, §4), two of them time-zone bugs from Zag's UTC default, one a
  `"0 months ago"` label (verified with date-fns under TZ=Europe/Berlin).
- Biggest public-API decisions: the range shape (API_CONVENTIONS §6 says `[start, end]` with
  `null` ends, UI SDK uses `[ISODate, ISODate] | null`, the step brief says `{start, end}`), the
  `parseDate` name collision in the DS barrel, and dropping the `@internationalized/date`
  peerDependency (15 consumer files import it directly).

---

## 1. UI SDK `foundation/date`, every file

### 1.1 `plain-date.ts` (322 lines): ISO date strings, whole-day arithmetic

- `type ISODate = string` (`:9`), `type DateParts = {year, month, day}` (`:15`).
- Bounds: years 1–9999 as day numbers `firstDay` / `lastDay` (`:18-19`); all arithmetic clamps there.
- `isISODate(v)` (`:25`), `dateParts(date)` (`:33`, regex `^(\d{4})-(\d{2})-(\d{2})$` + real-date
  check, `undefined` on `"2026-02-30"`), `isoDate(y, m, d)` (`:51`, `undefined` if not real),
  `toISODate(ISODate | Date | DateParts)` (`:62`, a `Date` reads its **local** y/m/d; NaN →
  `undefined`; Temporal.PlainDate-like objects accepted).
- `daysInMonth(y, m)` (`:81`, 0 for an invalid month), `addDays` (`:91`), `addMonths` (`:99`,
  day clamped to month end: Jan 31 + 1 → Feb 28/29), `addYears` (`:122`, Feb 29 → Feb 28),
  `daysBetween(from, to)` (`:130`, `to - from`), `weekday` (`:138`, 0 = Sunday, 1970-01-01 =
  Thursday), `startOfWeek(date, weekStartsOn = 0)` (`:147`), `endOfWeek` (`:155`), `startOfMonth`
  (`:163`, string slice), `endOfMonth` (`:171`), `isSameMonth` (`:180`), `clampDate(date, min?,
  max?)` (`:188`, string compare; ISO sorts lexically), `monthGrid(month, {weekStartsOn = 0,
  fixedWeeks = true})` (`:204`, 6×7 ISO dates or only the touched weeks when `fixedWeeks: false`).
- Internals: Howard Hinnant civil-from-days (`:228-261`), `partsOf` throws `RangeError` on a bad
  ISO (`:267`) → every arithmetic helper **throws** on garbage (test `date.test.ts:133`).
- No `Date` anywhere in arithmetic: DST cannot shift a day.

### 1.2 `week.ts` (80 lines)

- `firstDayOfWeek(locale?)` (`:36`): `-u-fw-xxx` extension wins (`:55`), then
  `Intl.Locale#getWeekInfo()` / `weekInfo` (`:63`, `firstDay % 7`), then CLDR region table
  (`:9-22`), else Monday; invalid tag → 1 (`:50`). Cached per locale.

### 1.3 `format.ts` (186 lines)

- `dateFormatter(locale?, options)` (`:28`): cached `Intl.DateTimeFormat` forced to
  `timeZone: 'UTC'`; a non-Gregorian-month calendar (e.g. `fa-IR` Persian) falls back to
  `calendar: 'gregory'` (`:12-18`, `:36-42`).
- `formatDate(date, locale?, options = long weekday date)` (`:66`), `formatDateRange(start, end,
  locale?, options = medium)` (`:78`, thin spaces → plain spaces for SSR parity),
  `formatDateToParts` (`:95`), `monthNames(locale?, 'long'|'short'|'narrow')` (`:110`, stand-alone
  form), `weekdayNames(locale?, width = 'short', weekStartsOn = 0)` (`:123`), `todayDate(timeZone?)`
  (`:139`, `en-US-u-ca-gregory-nu-latn` formatter in the zone → ISO; cached per zone).
- `utc(date)` uses `setUTCFullYear` so years < 100 survive (`:51-60`).

### 1.4 `parse.ts` (325 lines)

- `datePattern(locale?)` (`:46`) → `{fields, separator, placeholder, example}`; placeholder letters
  from `Intl.DisplayNames(type: 'dateTimeField')`, first letter when the script has case, else
  `Y/M/D` (`:85-100`). en-US → `MM/DD/YYYY`, de → `TT.MM.JJJJ`, ru → `ДД.ММ.ГГГГ`.
- `parseDate(text, locale?, {referenceDate?})` (`:112`): strips bidi marks, native digits → Latin
  (`:299`), ISO passthrough (`:124`), locale field order with any separator, digits-only 6/8
  (`:154`), month names long/short in both grammatical forms with unambiguous 3+ letter prefix
  (`:214-252`), pattern words and weekday names ignored (`:260`), two-digit year pivot `ref+20`
  (`:197`), calendar year offset (Buddhist 543, Japanese era treated Gregorian, `:178-194`).
  Returns ISO or `undefined`.

### 1.5 `date.ts` (41 lines) vs `index.ts` (28 lines)

- `date.ts` is the public `@ui-sdk/core/date` surface; `index.ts` is the internal import-layer list
  and omits `dateParts`, `toISODate`, `startOfMonth`, `endOfMonth`, `isSameMonth`,
  `formatDateToParts`, `DateField`, `DatePattern`. **Port the `date.ts` list.**

### 1.6 Time helpers UI SDK keeps outside `foundation/date`

`UISDK/packages/core/src/components/date-input/date-input-model.ts`:

- `type HourCycle = 12 | 24` (`:30`), `hourCycleOf(locale)` (`:105`, `Intl` `resolvedOptions().hourCycle`
  h11/h12 → 12, cached).
- `partsOf(value)` (`:426`): accepts `YYYY-MM-DD`, `HH:mm[:ss[.fff]]`, `YYYY-MM-DDTHH:mm[:ss]`;
  rejects hour > 23 etc.
- `valueOf(fields, format)` (`:390`): builds `YYYY-MM-DD`, `HH:mm[:ss]` or `YYYY-MM-DDTHH:mm[:ss]`
  (12 h → 24 h via `dayPeriod`).
- `normalizeValue` (`:509`), `sortKey` (`:517`), `compareTo(value, bound)` (`:534`, a date-only
  bound compares dates only, so `max: '2026-12-31'` admits any time that day), `dateOf` (`:550`).
- Name clash to avoid: this file's private regex is also called `datePattern` (`:423`).

### 1.7 Tests

`UISDK/packages/core/test/date.test.ts` (411 lines, vitest): ISO validity, parts, `Date` in any
zone, month lengths, arithmetic across DST and bounds, weekday, week start, month end, clamp,
throws (`:32-136`); month grids (`:138-168`); first day of week incl. engines without week info
(deletes `Intl.Locale.prototype.getWeekInfo`, `:184-201`); labels in any TZ, Persian → Gregorian,
range spaces, month/weekday names, `todayDate` with fake timers in UTC/Tokyo/LA (`:208-287`);
parsing per locale, ISO, digits, two-digit years, month names, pasted weekday labels, Korean/Spanish
words, Thai Buddhist years, Arabic-Indic digits, invalid text (`:289-411`). Ports 1:1 to rstest
(`vi.useFakeTimers` → `rs.useFakeTimers`).

---

## 2. What DS does with dates today (inventory)

### 2.1 Library entry points (every non-test import)

| File:line | Import | Used for |
| --- | --- | --- |
| `DS/index.ts:18-29` | `@internationalized/date`: `CalendarDate, CalendarDateTime, getLocalTimeZone, parseDate, parseDateTime, parseTime, parseZonedDateTime, Time, today, ZonedDateTime` | public barrel re-export |
| `DS/../package.json` peerDeps | `"@internationalized/date": "^3.12.0"` | consumers must install it |
| `DS/components/Calendar/Calendar.tsx:3-9` | Ark `DatePicker`; `CalendarDate, endOfMonth, getLocalTimeZone, startOfMonth, today` | presets, range checks |
| `DS/components/Calendar/CalendarHeader.tsx:3,57` | `today(getLocalTimeZone())` | jump-to-today visibility, icon direction |
| `DS/components/Calendar/dateValue.ts:1-26` | `CalendarDateTime` | `withTime`, `sameDate`, Ark↔react-aria casts |
| `DS/components/Calendar/types.ts:1-3` | Ark `DatePicker.DateValue` | public `DateValue` |
| `DS/components/Calendar/CalendarPresetItem.tsx:55-58` | Ark `api.getRangePresetValue` | named range presets (Zag) |
| `DS/components/Calendar/CalendarGrid.tsx:50,69-72` | Ark `api.weekDays`, `api.weeks`, `api.getOffset`; local `new Date()` | grid, weekday header, today dot |
| `DS/components/TemporalCore/TimeDropdown.tsx:12-13,48-58,64-75,80-97` | `Time` | 24 h option list by step, 12/24 label, closest option |
| `DS/components/TemporalCore/TemporalSegment.tsx:2-3` | `useDateSegment` | segment editing |
| `DS/components/TemporalCore/utils.ts:1-17` | `Calendar/const` `MONTH_NAMES` | English 3-letter month segment text |
| `DS/components/DateInput/DateInput.tsx:2-6,88-106` | `createCalendar`, `useDateField`, `useLocale`, `useDateFieldState` | date field (`shouldForceLeadingZeros: true`) |
| `DS/components/DateInput/internal/DateInputInternal.tsx:2,53-56` | `now(getLocalTimeZone())`, `CalendarDateTime` | anchor a dropdown time to today |
| `DS/components/DateRangeInput/DateRangeSegmentGroup.tsx:13-19,218-221` | same + `useDateRangePicker` | range field, anchor to today |
| `DS/components/TimeInput/TimeInput.tsx:3-5,80-97` | `useTimeField`, `useLocale`, `useTimeFieldState` | time field |
| `DS/components/InlineEdit/dateValueCast.ts:1-40` | `CalendarDateTime` | casts; promote date → midnight date-time |
| `DS/components/FilterInput/FilterInputMenu/FilterInputDateValueMenu/utils.ts:1-28` | Ark `parseDate` + native `Date` | parse ISO or `"Mar 6, 2026"`, to ISO |
| `DS/components/FilterInput/FilterInputMenu/FilterInputDateValueMenu/constants.ts:26-52` | `toLocaleDateString('en-US', …)` | chip label `"Mar 4, 2026"` |
| `DS/utils/formatDateTime.ts:1-11` | `date-fns` `differenceIn{Seconds,Minutes,Hours,Days,Weeks,Months,Years}, format, isValid` | every relative/absolute label |
| `DS/components/FormatDateTime/FormatDateTime.tsx:2` | `date-fns` `isValid` | validity |
| `DS/components/NotificationCenter/NotificationCenterItemTime.tsx:2` | `date-fns` `isValid` | validity |
| `DS/components/SimpleCharts/lib/timeFormatters.tsx:2` | `date-fns` `format, isValid, parseISO` | chart axis/tooltip labels |
| stories only | `date-fns` `sub*` (`FormatDateTime.stories.tsx:1`), `format` (`InlineEdit.stories.tsx:3`), `today` (`Calendar.stories.tsx:3`) | demo values |

`DateFormatProvider` (`DS/components/DateFormatProvider/*`) has **no** library import: context of
`{order: 'day-first' | 'month-first', hourCycle?: 12 | 24}`, default `{order: 'day-first'}`
(`useDateFormat.ts:4`). It can be reused by the lab as is (arkReach stays green).

### 2.2 Every date operation DS needs, with its kernel replacement

| # | Operation | Where today | Exact semantics to keep | Kernel / lab replacement |
| --- | --- | --- | --- | --- |
| O1 | Today, local | `Calendar.tsx:17-35`, `CalendarHeader.tsx:57`, `CalendarGrid.tsx:69-72` (`new Date()` local) | local calendar day | `todayDate()` (runtime zone) |
| O2 | Today, Zag | Zag `getTodayDate('UTC')` (focus default `machine.mjs:80`, `data-today`, presets `preset.mjs:12`, `focusToday`) | **UTC** day (D1) | `todayDate()`; D1 fixed or copied (decision R3) |
| O3 | Now (date-time) | `DateInputInternal.tsx:54`, `DateRangeSegmentGroup.tsx:219` | local y/m/d, then the picked h:m, seconds 0 | `todayDate()` + `withTime` |
| O4 | Add/subtract days, months | `Calendar.tsx:23,35` (`subtract({days})`, `{months: 1}`), Zag presets, Zag paging | `@internationalized` month add clamps day (= UI SDK `addMonths`) | `addDays`, `addMonths`, `addYears` |
| O5 | Start/end of month | `Calendar.tsx:17-36`, presets | | `startOfMonth`, `endOfMonth` |
| O6 | Start/end of week | Zag presets `thisWeek`/`lastWeek` with `locale='en-US'` | Sunday start | `startOfWeek(d, 0)`, `endOfWeek(d, 0)` |
| O7 | Compare / equality | `Calendar.tsx:151-160` (`compare`), `dateValue.ts:22-26` `sameDate`, `CalendarHeader.tsx:63-77`, Zag `isSameDay` | | ISO `<`/`===`, `isSameMonth`, `compareTemporal` |
| O8 | Iterate a range | `Calendar.tsx:143-152` (`hasUnavailableDateInRange`, day by day) | inclusive | `addDays` loop or `daysBetween` |
| O9 | Month grid + weekday header | Zag `getMonthDays(from, 'en-US', undefined, startOfWeek)`, `getWeekDays` (`connect.mjs:80-81,260`) | Sunday start, **variable rows** (Feb 2026 = 4 rows), header `Sun…Sat` (`DateFormatter en-US weekday short`) | `monthGrid(m, {weekStartsOn: 0, fixedWeeks: false})`, `weekdayNames('en-US', 'short', 0)` |
| O10 | Visible month text | Zag `visibleRangeText.start` = `"January 2026"` (`connect.mjs:247-253`), split on space (`CalendarHeader.tsx:51-54`) | `{month: 'long', year: 'numeric'}` en-US in UTC | `formatDate(\`${m}-01\`, 'en-US', {month: 'long', year: 'numeric'})` |
| O11 | Range presets (13 names) | `ZDU/preset.mjs:12-47` via `CalendarPresetItem.tsx:55-58` | formulas below (§3.3) | new `dateRangePreset(preset, {today, weekStartsOn})` |
| O12 | Relative single presets | `Calendar.tsx:85-94` (`today - n days`, 1st of this/last month) | evaluated **at module load** (D2) | lazy, through `addDays`/`startOfMonth`/`addMonths` |
| O13 | Unavailable / min / max | Calendar `isDateUnavailable(DateValue)`, `minDate`/`maxDate`; docs suggest `new Date(y, m-1, d).getDay()` (`Calendar.tsx:56-61`) | | `(date: ISODate) => boolean`, `weekday(date)`, `clampDate` |
| O14 | Date → date-time promotion | `dateValue.ts:19-20` `withTime`, `dateValueCast.ts:34-38`, `useCalendarTime.ts` | date + `{hour, minute}`, seconds dropped | `withTime(date, 'HH:mm')` → `YYYY-MM-DDTHH:mm` |
| O15 | Time option list | `TimeDropdown.tsx:48-58` | `0 … 24h-step` by `timeStep` minutes (default 30 → 48 options) | `timeOptions(stepMinutes)` → `HH:mm[]` |
| O16 | Time label | `TimeDropdown.tsx:64-75` | 24 h `HH:mm`; 12 h `hh:mm AM/PM` **zero-padded hour** | DS-specific, lab |
| O17 | Closest time | `TimeDropdown.tsx:80-97` | min \|Δminutes\|, first wins | lab (or `timeParts` + 3 lines) |
| O18 | Parse free text → date | `FilterInputDateValueMenu/utils.ts:5-24` (Ark `parseDate` ISO, else `new Date(text)` local) | ≥ 6 chars | `parseDate(text, 'en-US')` (superset; R6) |
| O19 | Segment text | `TemporalSegment.tsx:8-16`, `TemporalSegmentGroup.tsx:85-94`, `TemporalCore/utils.ts:4-16` | month = English 3 letters, day leading zero stripped, dayPeriod upper-case, placeholders from react-aria (§3.2) | `monthNames('en-US', 'short')`; placeholders §3.2 |
| O20 | Default hour cycle | react-aria (`navigator.language`) for inputs; **24** for `FormatDateTime` (`formatDateTime.ts:34-37`) and charts (`useChartTimeFormatters.ts:30`) | D6 | `hourCycleOf(userLocale())` vs 24 |
| O21 | Instant validity / parse | `FormatDateTime.tsx:40-43,77`, `NotificationCenterItemTime.tsx:32-33` (`new Date(value)`, `isValid`) | ISO without zone = local, date-only = **UTC** (D4), number = epoch ms | lab `toInstant(value)` |
| O22 | Relative ladder | `formatDateTime.ts:57-90` | §3.4 | lab `formatRelativeTime` |
| O23 | Compact ladder | `formatDateTime.ts:97-117` | `now / Nm / Nh / Nd / Nw`, then `formatAbsoluteDate` | lab |
| O24 | Absolute date/time | `formatDateTime.ts:123-160` | `d MMM` / `MMM d`, `, yyyy`; `HH:mm[:ss]` / `hh:mm[:ss] a`; same-calendar-year drops the year | lab, `Intl` `en-US` parts |
| O25 | Zone label | `formatDateTime.ts:165-174` | `UTC` / `GMT+2` / `GMT+5:30` from `getTimezoneOffset()` of that instant | lab (3 lines; `Intl` `shortOffset` says `GMT` not `UTC`) |
| O26 | Chart labels | `timeFormatters.tsx:15-71` | date-only string = local midnight (`parseISO`), 12 h is **`h:mm a` (unpadded)** unlike O24 | lab |
| O27 | Chip label | `FilterInputDateValueMenu/constants.ts:27-46` | ISO via UTC → `"Mar 4, 2026"`, else local | `formatDate(iso, 'en-US', {month: 'short', day: 'numeric', year: 'numeric'})` |
| O28 | `<time dateTime>` | `FormatDateTime.tsx:87`, `NotificationCenterItemTime.tsx:41` | `date.toISOString()` (UTC instant) | unchanged |
| O29 | Instant ↔ local date-time (consumers) | `ip-acl-frontend/…/ExpirationFields.tsx:30-37` (`toAbsoluteString`, `toDate(tz).toISOString()`, `parseAbsoluteToLocal`), `core-frontend/…/useCredentialExpirationField.ts:53` (`toDate(getLocalTimeZone())`) | | new `toLocalDateTime(instant, timeZone?)`, `fromLocalDateTime(local, timeZone?)` |

---

## 3. Runtime behavior of the current engines (the parity contract)

### 3.1 Zag (Calendar)

- Defaults: `locale = 'en-US'`, `timeZone = 'UTC'`, `outsideDaySelectable: false`, `closeOnSelect: true`
  (`ZAG/date-picker.machine.mjs:61-93`); DS overrides `outsideDaySelectable` and `closeOnSelect`
  (`Calendar.tsx:242-247`) and passes **no** `locale`, `timeZone`, `startOfWeek`, `fixedWeeks`.
- `startOfWeek` unset → `getMonthDays(…, locale)` uses en-US Sunday; `fixedWeeks` unset → only the
  weeks the month touches (`connect.mjs:80-81`).
- Value constrain + sort on init (`machine.mjs:76-79`); focused value defaults to the first value,
  else **today in UTC** (`:80`).
- Cell `valueText` = `getDayFormatter('en-US', 'UTC')` (long label, `connect.mjs:176,199`); `today`
  flag = `isToday(value, 'UTC')` (`:196`); weekend flag en-US.
- Default text `format` = `DateFormatter(locale, {day: '2-digit', month: '2-digit', year: 'numeric'})`
  (`machine.mjs:94-103`) → `MM/DD/YYYY`; DS does not use Zag's input part.
- Announcements on select: `formatSelectedDate` (`ZDU/format.mjs:24-33`, `start – end` with en dash).

### 3.2 react-aria (DateInput / TimeInput / DateRangeInput)

- Locale = `useLocale()` = `navigator.language` (no `I18nProvider` anywhere in DS).
- Segment placeholders (`react-stately/dist/private/datepicker/placeholders.mjs:409-416`): y/m/d from a
  per-locale table (`en`: `yyyy` / `mm` / `dd`, `ru`: `гггг` / `мм` / `дд`, `de`: `jjjj` / `mm` /
  `tt`), `dayPeriod` shows its real value, hour/minute/second show `––` (two U+2013).
  Parity trick: UI SDK `fieldNames` (`parse.ts:85-100`) **lower-cased** gives exactly the en, ru
  and de rows; it differs only for scripts without case (ja `年/月/日` vs `y/m/d`).
- `shouldForceLeadingZeros: true` (`DateInput.tsx:106`, `TimeInput.tsx:97`): day/month/hour 2 digits;
  DS then strips the day's leading zero for display (`TemporalSegmentGroup.tsx:85-89`) and
  replaces the month number with English 3 letters (`TemporalCore/utils.ts:4-16`) regardless of
  locale, and upper-cases dayPeriod (`TemporalSegment.tsx:12-14`).
- Segment order is DS-owned: `day ' ' month ', ' year ' ' time…` or `month ' ' day ', ' year …`
  (`TemporalSegmentGroup.tsx:41-55,107-147`); time-only inputs keep react-aria order.
- Hour cycle: `DateFormatProvider.hourCycle` else the locale's (en-US → 12 h).

### 3.3 Zag range presets (`ZDU/preset.mjs:12-47`), `today` = UTC day, week = en-US Sunday

| preset | range |
| --- | --- |
| `thisWeek` | startOfWeek(today) … endOfWeek(today) |
| `thisMonth` | startOfMonth(today) … today |
| `thisQuarter` | startOfMonth(today) − ((month−1) % 3) months … today |
| `thisYear` | Jan 1 … today |
| `last3Days` / `last7Days` / `last14Days` / `last30Days` / `last90Days` | today − (n−1) … today |
| `lastMonth` | start … end of (today − 1 month) |
| `lastQuarter` | startOfMonth(today − ((m−1)%3) − 3 months) … endOfMonth(today − ((m−1)%3) − 1 months) |
| `lastWeek` | startOfWeek(today) − 7 … endOfWeek(today) − 7 |
| `lastYear` | Jan 1 … Dec 31 of last year |

DS labels (`Calendar.tsx:97-105`): `Today` → `last3Days` (D3), `Last week` → `lastWeek`,
`Last 2 weeks` → `last14Days`, `This month` → a fixed array from module load (D2),
`Last month` → `lastMonth`, `Last 3 months` → `lastQuarter` (D3), `Last 90 days` → `last90Days`.

### 3.4 date-fns semantics behind the ladders (`DFNS`)

- `differenceInSeconds/Minutes/Hours` = `trunc(Δms / unit)`.
- `differenceInDays` (`differenceInDays.js`): calendar-day difference in **local** time, minus 1 when the
  last day is not full (compares local y/m/d/h/m/s/ms), so DST days count as one day.
- `differenceInWeeks` = `trunc(differenceInDays / 7)`.
- `differenceInMonths`: calendar-month difference minus 1 when not full; Feb with day > 27 set to 30
  before subtracting; a later date on its month's last day with a one-month difference counts as full.
- `differenceInYears`: calendar-year difference minus 1 when partial (both moved to 1584).
- `format` with default `enUS`: `MMM` = `Jan…Dec` (verified equal to `Intl` `en-US` `{month: 'short'}`
  for all 12 months), `a` = `AM`/`PM`, `hh` 2-digit 12 h, `h` 1–2 digit.

Ladder (`formatDateTime.ts:57-90`): invalid → `—`; future or < 60 s → `Just now`; < 60 min →
`N min ago`; < 24 h → `1 hour ago` / `N hours ago`; days < 2 → `Yesterday, HH:mm` (24–47 h, not the
calendar yesterday); < 7 → `N days ago`; < 14 → `1 week ago`; < 28 → `N weeks ago`; < 150 days →
`1 month ago` / `N months ago`; years diff < 1 → `d MMM` (no year even across a new year); else
`d MMM, yyyy`. Compact (`:97-117`): < 1 min `now` (future too), `Nm`, `Nh`, `Nd`, `Nw` (< 28 days),
then `formatAbsoluteDate` (same calendar year → no year). Pinned by
`NotificationCenter.test.tsx:455-480` (10 cases + invalid).

---

## 4. Oracle bugs (named; each fixed or copied by ruling)

| id | Bug | Evidence | Recommendation |
| --- | --- | --- | --- |
| D1 | Calendar "today" is the **UTC** day inside Zag (focus default, `data-today`, presets, focus-today) but the **local** day in DS code (grid dot `CalendarGrid.tsx:69-72`, header `CalendarHeader.tsx:57`, single presets). East of UTC after local midnight, or west of UTC in the evening, the presets and the dot disagree by a day | `machine.mjs:62,80`, `connect.mjs:196`, `preset.mjs:12` | Fix: one `todayDate()` in the runtime zone, a `timeZone` prop for the rare caller |
| D2 | `DEFAULT_SINGLE_PRESETS` and `This month` are computed once at **module load** (`Calendar.tsx:85-105`); a tab left open over midnight offers yesterday's dates | `Calendar.tsx:15-36,86-101` | Fix: presets resolve at click |
| D3 | Label/value mismatch: `Today` selects 3 days (`last3Days`), `Last 3 months` selects the previous calendar quarter (`lastQuarter`) | `Calendar.tsx:98,103` | Copy values 1:1 (parity), ask the user; a label fix is a one-line follow-up |
| D4 | `FormatDateTime` reads a date-only string as **UTC** midnight (`new Date('2026-01-05')`), so west of UTC it shows the previous day; the chart formatters already fixed this (`timeFormatters.tsx:20-23`) | `FormatDateTime.tsx:40-43`, `NotificationCenterItemTime.tsx:32` | Fix: date-only = local midnight, as charts do |
| D5 | `"0 months ago"`: 28–30 days inside one calendar month (`2026-03-01 12:00` → `2026-03-29 12:00`: days 28, `differenceInMonths` 0) | verified with date-fns 4.4.0, TZ=Europe/Berlin | Fix: floor at `1 month ago` (or copy; decision) |
| D6 | Default hour cycle differs: inputs follow the browser locale (en-US → 12 h), `FormatDateTime` and charts default to 24 h | `formatDateTime.ts:34-37`, `useChartTimeFormatters.ts:30`, `DateInput.tsx:86-104` | Copy (provider-less apps are rare; all consumers mount `DateFormatProvider`); name it |
| D7 | Mixed locale in segments: placeholders follow `navigator.language` (`дд`), month text is always English (`Feb`) | §3.2 | Copy (decision R5) |
| D8 | `FormatDateTime` null → em dash **with** "No data" tooltip; invalid → em dash **without** tooltip | `FormatDateTime.tsx:60-84` | Copy; name |
| D9 | `formatRelativeTime` drops the year for anything < 1 year old even across a new year (`15 Jun` in January means last June) while `formatAbsoluteDate` uses the calendar year | `formatDateTime.ts:87` vs `:148` | Copy (it is the documented guide); name |

---

## 5. Kernel module proposal

### 5.1 Placement

`BEH/date/` (sibling of `BEH/text/`, which already holds the ported `locale.ts` and `number.ts`),
exported from the root barrel `BEH/index.ts` next to `formatNumber` (`index.ts:493`). No new package
subpath: the root barrel is how `text/number` ships and tree-shakes. Every ported file starts with
`// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a line in
`packages/behaviors/THIRD_PARTY_NOTICES.md` ("Ported files" list).

Locale default: UI SDK passes `locale?: string` (undefined = runtime). The kernel already has
`userLocale()` / `toLocale()` (`BEH/text/locale.ts:6-21`); the date functions keep the UI SDK
`locale?` signature and the lab passes `'en-US'` explicitly where DS is English (§3).

### 5.2 Files and exact exports

**Ported verbatim (UI SDK names, Biome style, `"` → `'`):**

| Kernel file | From | Exports |
| --- | --- | --- |
| `date/plainDate.ts` | `foundation/date/plain-date.ts` | `type ISODate`, `type DateParts`, `isISODate`, `dateParts`, `isoDate`, `toISODate`, `daysInMonth`, `addDays`, `addMonths`, `addYears`, `daysBetween`, `weekday`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `isSameMonth`, `clampDate`, `monthGrid` |
| `date/week.ts` | `week.ts` | `firstDayOfWeek` |
| `date/format.ts` | `format.ts` | `dateFormatter`, `formatDate`, `formatDateRange`, `formatDateToParts`, `monthNames`, `weekdayNames`, `todayDate` |
| `date/parse.ts` | `parse.ts` | `parseDate`, `datePattern`, `type DateField`, `type DatePattern` |
| `date/*.test.ts` | `test/date.test.ts` | split per file, `vi` → `rs` |

**Lifted from UI SDK `date-input-model.ts` into `date/time.ts` (ported, same names where public):**

```ts
type ISOTime = string;      // 'HH:mm' | 'HH:mm:ss'
type ISODateTime = string;  // 'YYYY-MM-DDTHH:mm' | 'YYYY-MM-DDTHH:mm:ss', local, no zone
type TimeParts = { hour: number; minute: number; second: number };
type HourCycle = 12 | 24;
function isISOTime(value: unknown): value is ISOTime;
function timeParts(value: ISOTime | ISODateTime | null | undefined): TimeParts | undefined; // from partsOf (:426)
function isoTime(hour: number, minute: number, second?: number): ISOTime | undefined;       // seconds only when given
function withTime(date: ISODate, time: ISOTime): ISODateTime;                                // DS dateValue.ts:19
function dateOf(value: ISODate | ISODateTime): ISODate | undefined;                          // from :550
function compareTemporal(a: string, b: string): -1 | 0 | 1;                                   // from compareTo (:534)
function hourCycleOf(locale?: string): HourCycle;                                             // from :105
function timeOptions(stepMinutes: number): ISOTime[];                                         // DS TimeDropdown.tsx:48
```

`normalizeValue` / `valueOf` / `fieldsOf` stay with the segment-input primitive (they need its
field model), not in `date/`.

**New, written (no UI SDK equivalent):**

```ts
// date/zone.ts — instants vs wall-clock values, Intl only
function toLocalDateTime(instant: Date | number | string, timeZone?: string): ISODateTime | undefined;
//   formatToParts with { timeZone, hourCycle: 'h23', year/month/day/hour/minute/second } pinned to
//   'en-US-u-ca-gregory-nu-latn' (same trick as todayDate, format.ts:139-160)
function fromLocalDateTime(value: ISODateTime | ISODate, timeZone?: string): Date | undefined;
//   runtime zone: new Date(y, m-1, d, h, mi, s) (DST gap moves forward like Date);
//   other zone: guess UTC, read the zone's offset at it via toLocalDateTime, correct once (twice at a DST edge)
// date/presets.ts — Zag getDateRangePreset semantics (§3.3) on ISO strings
type DateRangePreset = 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'lastQuarter'
  | 'thisYear' | 'lastYear' | 'last3Days' | 'last7Days' | 'last14Days' | 'last30Days' | 'last90Days';
function dateRangePreset(preset: DateRangePreset, options?: { today?: ISODate; weekStartsOn?: number }): [ISODate, ISODate];
//   today defaults to todayDate(), weekStartsOn to 0 (DS/Zag en-US)
```

Zag is MIT; the 13 formulas are a clean re-implementation on `addDays` / `addMonths` /
`startOfWeek` / `startOfMonth`; cite `@zag-js/date-utils/src/preset.ts` in a comment. If the team
prefers a verbatim-port reading, add an MIT notice block for Zag to `THIRD_PARTY_NOTICES.md`.

### 5.3 Lab layer (DS look, English, not kernel)

`DS/lab/date/` (one module, shared by the lab FormatDateTime, NotificationCenterItemTime, SimpleCharts
and segment twins), all on kernel + `Intl`:

- `toInstant(value: string | number | Date): Date | undefined` (D4 fix: `YYYY-MM-DD` → local midnight
  via `fromLocalDateTime`).
- Elapsed helpers with date-fns semantics (§3.4): `elapsedDays(later, earlier)` (local calendar days via
  `toISODate(Date)` + `daysBetween`, minus 1 if the later local time-of-day is earlier),
  `elapsedMonths`, `elapsedYears` (~30 lines; ponytail: only the ladder uses them, promote to the
  kernel when a second user appears).
- `formatRelativeTime`, `formatCompactRelativeTime`, `formatAbsoluteTime`, `formatAbsoluteDate`,
  `formatTimeOnly`, `formatTimezone` (same names/signatures as `DS/utils/formatDateTime.ts`, so the
  swap is an import change), `formatChartHour/Date/DateTime/Timezone`, `withTimezoneChip`.
  Month abbreviations from `monthNames('en-US', 'short')`; patterns composed from local getters
  (`d MMM`, `MMM d, yyyy`, `HH:mm`, `hh:mm a`, charts `h:mm a`); no `Intl` per-pattern formatter is
  needed because the patterns are fixed English.
- `segmentPlaceholder(field, locale)`: `fieldNames` lower-cased (§3.2) and `––` for time fields.

### 5.4 What exists in the kernel today

- `BEH/text/locale.ts` (`toLocale`, `userLocale`), `BEH/text/number.ts` (`numberFormatter`, digit and
  sign normalisation): reuse `userLocale()` for the react-aria-equivalent default locale.
- Nothing date-related: no `date/`, no time values, no `Intl.DateTimeFormat` cache. `behaviors`
  `dependencies` are only `@floating-ui/dom` (`packages/behaviors/package.json`).

---

## 6. Gaps in UI SDK (must be written)

1. Time and date-time as public values (`date/time.ts` above); UI SDK has them only inside the
   date-input component.
2. Instant ↔ wall clock in a zone (`date/zone.ts`); UI SDK has only `todayDate(timeZone)`.
3. Range presets (`date/presets.ts`); UI SDK has no presets.
4. Time option lists for a dropdown (`timeOptions`).
5. DS English ladders and chart labels (lab, §5.3).
6. react-aria-style lower-case segment placeholders (`segmentPlaceholder`, lab or input primitive).
7. A `weekStartsOn` that ignores the locale: DS is Sunday-fixed (en-US); UI SDK calendars default to
   `firstDayOfWeek(locale)`. Lab passes `weekStartsOn: 0` explicitly.

---

## 7. Forward public API (API_CONVENTIONS §6) and every break

Value types: `ISODate` `'YYYY-MM-DD'`, `ISOTime` `'HH:mm'` / `'HH:mm:ss'` (by granularity),
`ISODateTime` `'YYYY-MM-DDTHH:mm[:ss]'` (local, no zone, what `DateInput granularity='minute'`
produces today as `CalendarDateTime`), empty = `null`. Callbacks `onValueChange(value, details)`.

| # | Today | Becomes | Migration (`@wallarm-org/migrator`) |
| --- | --- | --- | --- |
| B1 | Barrel re-exports `CalendarDate, CalendarDateTime, ZonedDateTime, Time, today, getLocalTimeZone, parseDate, parseDateTime, parseTime, parseZonedDateTime` (`DS/index.ts:18-29`) | removed; barrel re-exports the kernel: `todayDate, isISODate, isoDate, toISODate, addDays, addMonths, addYears, daysBetween, startOfMonth, endOfMonth, startOfWeek, endOfWeek, weekday, clampDate, formatDate, parseDate, isISOTime, isoTime, withTime, toLocalDateTime, fromLocalDateTime, dateRangePreset` + types | `date-core-api` rule: rewrite `today(getLocalTimeZone())` → `todayDate()`, `new CalendarDate(y, m, d)` → `isoDate(y, m, d)!`, `x.add({days: n})` / `subtract` → `addDays(x, ±n)`, `{months}` → `addMonths`; `new Time(h, m)` → `isoTime(h, m)`; report everything else (`toDate(tz)`, `compare`, `ZonedDateTime`) |
| B2 | `parseDate` from the DS barrel = `@internationalized/date` ISO parser → `CalendarDate` | kernel `parseDate(text, locale?)` → `ISODate \| undefined` (passes ISO through, so `parseDate('2026-01-05')` still works, returns a string) | report every call site (return type changed). Alternative: export the kernel one as `parseDateText` to keep the name free (R2) |
| B3 | peerDependency `@internationalized/date ^3.12.0` | dropped | report-only: 15 consumer files import it directly (sessions-api attacks/access-log, ip-acl-frontend, core-frontend credential expiry); they add their own dependency or migrate by B1 |
| B4 | Calendar `value/defaultValue: DateValue[]`, `onChange(DateValue[])` | single `ISODate \| null` (`ISODateTime` with `showTime`), range per R1; `onValueChange(value, details)` | with the Calendar `calendar-api` entry (other recon) |
| B5 | Calendar `minDate`/`maxDate`/`focusedValue: DateValue`, `isDateUnavailable(DateValue)` | `min`/`max`/`focusedValue: ISODate`, `isDateUnavailable(date: ISODate)`; docs say `weekday(date)` instead of `new Date(…).getDay()` | rename props; report predicates (body reads `.year/.month/.day`) |
| B6 | `PresetConfig.value: DateValue[] \| DateRangePreset`; `DEFAULT_SINGLE_PRESETS` / `DEFAULT_RANGE_PRESETS` hold `DateValue` arrays | `value: ISODate \| [ISODate, ISODate] \| DateRangePreset \| ((today: ISODate) => ISODate \| [ISODate, ISODate])`, defaults lazy (D2) | report custom presets with object values; named presets unchanged |
| B7 | `DateValue` type (Ark) exported from Calendar | `ISODate` / `ISODateTime` | type rename, report |
| B8 | DateInput / DateRangeInput / TimeInput `value: DateValue / RangeValue<DateValue> / TimeValue`, `minValue`/`maxValue`/`placeholderValue`, `onChange` | ISO strings, `min`/`max`, `onValueChange`; `placeholderValue` → `placeholderDate?: ISODate` or dropped (other recon decides) | per-component entries (2 + 1 + 1 consumer files) |
| B9 | `TemporalCore` subpath exports taking react-stately state (`TemporalSegment`, `TemporalSegmentGroup`, `TimeDropdown value: TimeValue`) | lab segment primitives; `TimeDropdown value: ISOTime` | report-only (internal building blocks; no consumer hits found) |
| — | `FormatDateTime value: string \| Date \| number` (75 consumer files), `utils/formatDateTime` subpath (`formatRelativeTime(date: Date, …)` etc.), `SimpleCharts` `formatChart*`, `DateFormatProvider`, `useDateFormat`, `DateOrder`, `MONTH_NAMES`, `DAY_NAMES` | **unchanged** (instants are not calendar values; §6 does not apply). D4 changes output for date-only strings west of UTC: a named fix, not an API break | none |

Not adopted now (YAGNI, note for later): `DateFormatProvider` `locale` / `weekStartsOn` / `timeZone`
props. The consumer SDK already maps 5 formats onto a lossy `order`
(`deployment-management-frontend/src/lib/toDateFormatProviderProps.ts`, e.g. `YYYY-MM-DD` →
`month-first`); a `pattern` prop is the honest fix but is a feature, not part of the swap.

---

## 8. Parity checks for the Storybook :6007 probe (DS story vs lab story)

Run each in en-US and, where marked, ru-RU (`locale`) and three zones (`timezoneId`:
`UTC`, `Asia/Tokyo`, `America/Los_Angeles`) with `page.clock.setFixedTime`.

1. FormatDateTime `Date Format`, `Datetime Format`, `Datetime Layout`, `With Description`,
   `Null Value`, `Date Order And Hour Cycle`: text of every `<time>`, its `dateTime`, tooltip text
   on hover (relative), class lists (`flex-col` / `items-baseline gap-4`). Equal.
2. FormatDateTime `Relative` with a frozen clock: all 9 rungs equal; extra fixture
   `now = 2026-03-29T12:00`, value `2026-03-01T12:00` shows D5 (`0 months ago` vs lab ruling).
3. FormatDateTime `value='2026-01-05'` in LA: DS `4 Jan`, lab `5 Jan` (D4).
4. NotificationCenter time: the 10 compact cases of `NotificationCenter.test.tsx:462-473` in a story.
5. SimpleCharts axis/tooltip labels with 12 h provider: `2:32 PM` (unpadded) vs FormatDateTime
   `02:32 PM` (padded): both preserved.
6. Calendar single: header `January 2026` split, weekday row `Sun Mon … Sat`, rows per month
   (Feb 2026 = 4, Mar 2026 = 5, Aug 2026 = 6), today dot position, cell `aria-label` / long label.
7. Calendar presets: click each of the 8 single and 7 range presets, compare the committed value
   (as ISO) at `2026-12-02T10:00` local; then at `00:30` local in Tokyo (D1: DS range presets one
   day behind, single presets local) and after advancing the clock past midnight without reload (D2).
8. Calendar range `lastWeek` on a Sunday and on a Saturday (Sunday-start week).
9. DateInput empty placeholders in en-US (`dd mm, yyyy` order by provider, `––:––`) and ru-RU
   (`дд мм, гггг`, month value still `Feb`), 12 h default in en-US vs 24 h in en-GB (D6, D7).
10. TimeDropdown: option count (48 at step 30, 96 at 15), first/last labels (`00:00`/`23:30`,
    `12:00 AM`/`11:30 PM`), closest-option highlight for `10:44` at step 30 (`10:30`).
11. FilterInput date chip: `2026-03-04` → `Mar 4, 2026`; typed `Mar 6, 2026` → `2026-03-06`.

---

## 9. Tests and gates

- Kernel: port `UISDK/packages/core/test/date.test.ts` per file (`date/plainDate.test.ts`, …) with
  `rs.useFakeTimers` / `rs.setSystemTime`; new tests for `time.ts`, `zone.ts` (DST gap and overlap in
  `Europe/Berlin` and `America/New_York`), `presets.ts` (all 13 at a fixed today, Sunday week).
  Run `cd packages/behaviors && npx rstest run src/date`.
- Differential oracle tests (allowed: `noArk` `sources()` skips `*.test.*`, `noArk.test.ts:17-21`):
  kernel `dateRangePreset` vs `@zag-js/date-utils` `getDateRangePreset(p, 'en-US', tz)`; lab
  ladders vs `DS/utils/formatDateTime.ts` over a generated grid of (now, value) pairs, including DST
  weeks and month ends; `segmentPlaceholder` vs react-stately `getPlaceholder` for en/ru/de/fr/es.
- No TZ is pinned in any rstest or Playwright config (grep: nothing). Tests that read local time must
  set it (`process.env.TZ` before the first `Date`, or construct via `new Date(y, m, d)` and assert
  local fields) or they pass only on the author's machine.
- `noArk` extension: today `arkReach` bans `^(@(ark-ui|zag-js)\/|@tanstack\/react-virtual(\/|$))`
  (`DS/lab/testing/arkReach.ts:43`) and **skips type-only imports** (`noArk.test.ts:71-77`). Add
  `@internationalized\/`, `@react-aria\/`, `react-aria(\/|$)`, `@react-stately\/`,
  `react-stately(\/|$)`, `@react-types\/`, `date-fns(\/|$)`; and for these, do not skip type-only
  imports (a `import type { DateValue }` would leak the library into lab public types). Simplest:
  a second regex checked on all specifiers, type-only included, plus one `arkReach` case per new name.
- DS unit test rewrite: `FormatDateTime.test.tsx:9-12` asserts Ark's `data-part='trigger'`; the lab
  test asserts the lab Tooltip trigger (`aria-describedby` on hover or the trigger's test id) instead.

---

## 10. Risks and decisions

| id | Decision / risk | Recommendation |
| --- | --- | --- |
| R1 | Range shape: API_CONVENTIONS §6 (binding) says `[start, end]` with `null` ends; UI SDK `[ISODate, ISODate] \| null` (`calendar-model.ts:39`, `date-picker-api.ts:82`); the step brief says `{start, end}`; DS DateRangeInput uses `{start, end}` (`RangeValue`) and Calendar a 0–2 array | Follow §6: `type DateRange = [start: ISODate \| null, end: ISODate \| null]`, whole value `null` when empty. Ask the user only if `{start, end}` was a deliberate override of §6 |
| R2 | `parseDate` name collision in the DS barrel (B2) | Keep the UI SDK name in the kernel; in the DS barrel export it as `parseDate` too (ISO passthrough keeps most calls working) and report call sites |
| R3 | D1 / D2 change visible behavior near midnight | Fix both (they are bugs in every zone except UTC); state them in MIGRATION.md as named fixes |
| R4 | D5 changes a label | Fix (`1 month ago` floor); trivial to revert if the user wants 1:1 |
| R5 | Locale: DS display is English but react-aria placeholders/hour cycle follow the browser | Copy 1:1: lab inputs use `userLocale()` for placeholders and default hour cycle, `'en-US'` for month names and all labels |
| R6 | FilterInput fallback `new Date(text)` accepts anything V8 parses (`"6 March 2026 10:00"`, `"2026/3/6"`); `parseDate(text, 'en-US')` is stricter on some and wider on others | Use `parseDate` first, fall back to `toISODate(new Date(text))` (the same native fallback, no library) for 1:1 |
| R7 | `Intl` differences between Node ICU and browsers (thin spaces, `Sept` in en-GB) | Pin `'en-US'` for DS labels; keep UI SDK's thin-space normalisation in `formatDateRange` |
| R8 | `fromLocalDateTime` for a non-runtime zone needs offset iteration (DST edges) | Only the runtime zone is needed by DS twins; ship the zone parameter only if a consumer recipe (B1, ip-acl) needs it, else `timeZone` omitted (ponytail: runtime zone only, add when a zoned caller appears) |
| R9 | Kernel arithmetic throws on bad ISO (`partsOf`, `plain-date.ts:267`); DS components feed consumer values | Lab components validate at the boundary with `isISODate` / `timeParts` and treat invalid as `null` (dev warning through `BEH/kernel/dev.ts`) |
| R10 | Unbounded formatter caches keyed by locale/options (UI SDK design) | Accept (bounded in practice by a handful of locales) |
