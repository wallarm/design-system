# Behaviors Lab, step 11: measurements

Spec: [`2026-12-02-behaviors-lab-step11-dates-design.md`](./2026-12-02-behaviors-lab-step11-dates-design.md).
Recon: [`2026-12-02-behaviors-lab-step11-recon/`](./2026-12-02-behaviors-lab-step11-recon/).

## Method

- **Date:** 2026-12-02.
- **Commit:** `0c26aee5` for the oracle baseline (DS components unchanged since `96729bcc`); each
  twin's rows on its task's commit; every probe rerun on the final tree in Task 18 (base `0df886c3`,
  § Final rerun).
- **Storybook:** dev server on `http://localhost:6007` (this worktree), stories loaded through
  `iframe.html?viewMode=story&id=<story>[&args=…]`.
- **Browser:** headless `playwright-core` 1.63.0, Chromium 153.0.8010.12, viewport 1280×720, a new
  context per row (`locale`, `timezoneId` as the row says; `en-US` and the host zone otherwise).
- **Clock:** `page.clock.setFixedTime('2026-07-08T12:00:00')` (the e2e value) unless a row says
  otherwise. Playwright parses a time string without an offset in the **Node process zone** (the
  host here is `Asia/Tbilisi`, +04:00), not in the context's `timezoneId`. Every row that names a
  zone therefore passes an explicit offset (`2026-12-02T00:30:00+09:00`). The midnight rows load
  the story before midnight and call `setFixedTime` again after it, with no reload (the same effect
  on `Date` as `page.clock.runFor`, and like it no `visibilitychange`); the user's next action
  (a preset click) comes after the jump.
- **Probes:** scratchpad scripts in `step11/probes/` (`p14.mjs`, `obr8.mjs`, `presets.mjs`,
  `calrows.mjs`, `dirows.mjs`, `fdt-oracle.mjs`) and the recon's `step11-recon/probe/p1-p3.mjs`
  (rerun, outputs beside them), never committed (R97). Task 18 adds `final18.mjs` (pixels and
  console), `cross18.mjs` (cross-widget rows), `presets18.mjs` and `calzones18.mjs` (the lab
  columns of PR2, PR3, PR6 and C8, C9).
- Each row: scenario, DS result, lab result, verdict ("equal" or the named item), oracle row.
  The lab columns are filled by the tasks that build each twin.

## Oracle baseline

### Decisive probes (run first)

#### P14 / OB-C10 / OB-F1: a controlled `focusedValue` freezes the calendar

Story `inputs-filterinput-composition--default`: `Last Seen` → `=` (`is`), so the date value menu
opens with an inline DS Calendar. Without text, `focusedValue` is undefined. Typing `Mar 6, 2026`
into the value text makes it the controlled `focusedValue` (`2026-03-06`).

| # | Scenario | DS, no text (uncontrolled) | DS, `Mar 6, 2026` (controlled) | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|---|
| F1 | Initial view | `July 2026`, tab stop `2026-07-08` | `March 2026`, tab stop `2026-03-06` | text `Mar 6, 2026`: `March 2026`; tab stop the value in view, else the 1st (`03-01`, jsdom), not the typed day | OB-F1 (fix); T17-R2 | recon `consumers.md` §1.2 |
| F2 | Focus the tab-stop day, ArrowRight ×3 | tab stop `07-09`, `07-10`, `07-11` | tab stop stays `2026-03-06` (frozen) | from chip `03-15`: `03-16`, `03-17`; DOM focus follows | OB-F1 (fix); T17-R1 | probe only |
| F3 | then ArrowDown | tab stop `07-18` | stays `03-06` | `03-24`, focused | OB-F1 (fix) | probe only |
| F4 | then PageDown | `August 2026`, tab stop `08-18` | `April 2026`, **no tab stop** in the grid | `April 2026`, `04-24` focused (DS: focus to `body`) | OB-F1 (fix); T17-R1 | probe only |
| F5 | Next button ×3 (fresh menu) | `August` → `September` → `October 2026`, tab stop follows (`08-08`, `09-08`, `10-08`) | `April 2026` after the first, then stays `April 2026`; no tab stop | text `Mar 6, 2026` / `2026-02-30`: `April` → `May 2026` | OB-F1 (fix) | probe only |
| F6 | then Previous | `September 2026` | `February 2026` (one month before the frozen `03-06`), no tab stop | Prev moves one month (jsdom `3.` row) | OB-F1 (fix) | probe only |

**Result: confirmed.** A controlled `focusedValue` freezes keyboard navigation (arrows do nothing)
and lets Prev/Next move the view only one page away from the frozen date, with no tab stop left in
the grid. OB-C10 / OB-F1 stay named: the lab `month` triad (`month` / `defaultMonth` /
`onMonthChange`) fixes them (Tasks 13 and 17 keep the item in `API.md`).

Side observation (both cases): in the FilterInput menu, arrow keys move the tab stop
(`tabindex=0`) but DOM focus stays on the day first focused, and PageDown drops focus to `body`.
The standalone `inputs-date-calendar--single` story moves DOM focus normally (its open focuses the
day). Recorded for Task 17; not yet named.

#### OB-R8: a mouse pick in the TimeDropdown drops focus

Args `granularity:minute;showTimeDropdown:!true`. Click the hour segment (opens the list), then
click the fourth option.

| # | Story, field | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| R1 | `inputs-date-daterangeinput--basic`, end hour | picks `01:30` → `8 Jul, 2026 01:30 AM` (today anchor), list closes, `activeElement` = **`body`** | `8 Jul, 2026 01:30 AM`, list closes, focus **stays on `end:hour`** (lab story, `dri16/p2-lab.out`) | OB-R8 (fix) | recon `date-range-input.md` §2.7 |
| R2 | `inputs-date-daterangeinput--basic`, start hour | same: value set, focus on **`body`** | same value rule; focus stays on the segment (jsdom `DateRangeInput.test.tsx` "a mouse pick … keeps focus") | OB-R8 (fix) | probe only |
| R3 | `inputs-date-timeinput--time-dropdown-steps`, hour | picks `12:45 AM`, focus **stays** on the hour segment | same (§ TimeDropdown, P12 mouse) | equal | probe only |
| R4 | `inputs-date-dateinput--basic`, hour | picks `01:30` → `8 Jul, 2026 01:30 AM`, focus **stays** on the hour segment | focus stays (`TimeDropdown.test.tsx` "a mouse pick … keeps focus"); labels `01:30 AM` (OB-DI4) | equal | probe only |

**Result: reproduces in DateRangeInput only.** The lab "mouse pick keeps focus" fix is a named
item (OB-R8) for DateRangeInput (Task 16); DateInput and TimeInput already keep focus, so for them
it is plain parity, not a fix. Option labels default to 24 h (`01:30`) while the field shows
`AM` (en-US 12 h), which matches recon D4.

### DateRangeInput (recon `date-range-input.md` §2.4–§2.7, p1–p3 rerun)

The recon probes were rerun unchanged on this commit (real clock, today = 2026-12-02); every line
matches the recon text. Golden sequences (focus `field:segment`, then the field texts):

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| D1 | click start day, type `15` | `start:month`; `15 mm, yyyy` | same | equal | p1 |
| D2 | type `3` | `start:year`; `15 Mar, yyyy` | same | equal | p1 |
| D3 | type `2026` | **`end:day`** (crosses fields); `15 Mar, 2026` | same (`end:day`) | equal | p1 |
| D4 | end `10`, `3`, `2026` (reversed) | `end:year`; `15 Mar, 2026 \| 10 Mar, 2026`; 6 segments `aria-invalid`, no slot `aria-invalid`, no red border | same text; 6 segments `aria-invalid`, the group and both fields too (9 slotted), red border, nothing emitted | B6 / O1: OB-R1 (fix) | p1 |
| D5 | Tab, Shift+Tab | Clear button; back to `end:year` | same | equal | p1 |
| D6 | Backspace ×2 on the year | `202`, then `20` | same | equal | p1 |
| D7 | ArrowUp, ArrowLeft, Home, End, PageUp | year `21`; `end:month`; `Jan`; `Dec`; `Feb` | same (`21`: the shared `dsSegmentText` strips the kernel's `0021` padding, Task 16) | equal | p1 |
| D8 | Clear (mouse) | both fields empty, Clear `disabled`, focus `body` | both fields empty, Clear `disabled`, focus **`start:day`** | OB-R11 (fix) | p1 |
| D9 | Tab order, empty | start d/m/y, end d/m/y, then `body` | start d/m/y, end d/m/y, then the next field on the page (the embedded DS half; disabled Clear skipped) | equal | p2 |
| D10 | click the separator; click the group's right edge | `start:day` both | `start:day` both | equal | p2 |
| D11 | `a` in month | ignored | ignored | equal | p2 |
| D12 | ArrowUp on empty month, then empty day | `Dec`; day `2` (today) | `Jul`; day `8` (today, fixed clock 2026-07-08) | equal | p2 |
| D13 | ArrowDown; `4`; `3` then `5` | `1 Dec`; `4` advances; `3` waits, `5` → `5`, advance | same (`7 Jul`; `4` advances; `3` waits, `5` → `5`, advance) | equal | p2 |
| D14 | minute + dropdown: click day, Enter, pick | list opens on the day click; Enter opens; pick → `2 Dec, 2026 12:30 AM`, focus on `start:day` | same: list opens on the day click; pick → `8 Jul, 2026 12:30 AM`, focus `start:day` | equal | p2 |
| D15 | end hour mouse pick | `2 Dec, 2026 01:30 AM`, focus **`body`** | `8 Jul, 2026 01:30 AM`, focus stays on `end:hour` | OB-R8 (fix) | p2 |
| D16 | `.focus()` the end hour after the pick, type `5` | the focus reopens the list, so the digit passes through: `2 Dec, 2026 05:30 AM` (the closed-list swallow is not reached here) | focus was kept, so `.focus()` fires no focus and the closed list swallows the digit: `01:30 AM` stays | T16-R3 | p2 |
| D17 | Escape | list closes | list closes | equal | p2 |
| D18 | `granularity:second` 12 h literals | `day " " month ", " year " " hour ":" minute ":" second U+2069 " " dayPeriod` (stray U+2069, O10) | same without U+2069: `… second " " dayPeriod`; each time field 0.5 px narrower (one `gap-0.5` less) | OB-R10 (fix) | p2 |
| D19 | partial `1`, blur | Clear enabled and visible; placeholder stays hidden | same (Clear enabled and visible after `1`; placeholder hidden) | equal | p3 |
| D20 | Backspace on empty end day | `start:year` (crosses back) | `start:year` | equal | p3 |
| D21 | ArrowLeft on start day; ArrowRight on end year | stays; stays | stays; stays | equal | p3 |
| D22 | Delete | clears the segment, no move | same | equal | p3 |
| D23 | keyboard Enter on Clear | fields empty, focus stays on the now-disabled button | fields empty, focus **`start:day`** | OB-R11 (fix) | p3 |
| D24 | type `01012026` `09` `30` `p` | `start:dayPeriod` → `p` → `09:30 PM`, focus `end:day` | same, without U+2069 | equal (OB-R10) | p3 |

### Calendar presets (OB-D1, OB-D2, OB-C8)

Stories `inputs-date-calendar--single-with-presets` (`CalendarPresets` defaults) and
`--range-with-presets` (`DEFAULT_RANGE_PRESETS`). Each preset clicked in turn, the value read from
the grid's `data-selected` endpoints (paging Next to find a far range end), Escape between
presets.

| # | Zone, clock | Single (local `today()`, evaluated at module load) | Range (Zag presets, UTC today, at press) | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|---|
| PR1 | UTC, `2026-12-02T10:00Z` | Today `12-02`, Yesterday `12-01`, 1 week ago `11-25`, 2 weeks ago `11-18`, 1st of this month `12-01`, 1st of last month `11-01`, 1 month ago `11-02`, 3 months ago `09-03` | Today `11-30..12-02`, Last week `11-22..11-28`, Last 2 weeks `11-19..12-02`, This month `12-01..12-31`, Last month `11-01..11-30`, Last 3 months `07-01..09-30`, Last 90 days `09-04..12-02` | as DS (`calendar14.out`) | equal | recon `date-core.md` §3.3 |
| PR2 | Tokyo, `2026-12-02T10:00+09:00` | as PR1 | as PR1 | as PR1 (`presets18.out`) | equal | probe only |
| PR3 | LA, `2026-12-02T10:00-08:00` | as PR1 | as PR1 | as PR1 (`presets18.out`) | equal | probe only |
| PR4 | Tokyo, `2026-12-02T00:30+09:00` (UTC 12-01 15:30) | as PR1 (local) | **one day behind**: Today `11-29..12-01`, Last 2 weeks `11-18..12-01`, Last 90 days `09-03..12-01`; the rest as PR1 | the local day: every preset as PR1, range Today `11-30..12-02` (`calendar14.out`) | OB-D1 (fix) | probe only |
| PR5 | LA, `2026-12-02T00:30-08:00` (UTC 12-02 08:30) | as PR1 | as PR1 (same UTC day) | as PR1 (`calendar14.out`) | equal | probe only |
| PR6 | LA, `2026-12-01T17:00-08:00` (UTC 12-02 01:00) | local 12-01: Today `12-01`, Yesterday `11-30`, 1 week ago `11-24`, 2 weeks ago `11-17`, 1 month ago `11-01`, 3 months ago `09-02` | **one day ahead** of local: as PR1 | local 12-01 both: single as DS; range Today `11-29..12-01`, Last 2 weeks `11-18..12-01`, Last 90 days `09-03..12-01` (`presets18.out`) | OB-D1 (fix) | probe only |
| PR7 | UTC, load `2026-12-02T23:50Z`, then `2026-12-03T00:30Z` without reload | **stale**: as PR1 (Today `12-02`) | moves: Today `12-01..12-03`, Last 2 weeks `11-20..12-03`, Last 90 days `09-05..12-03`; This month and the rest unchanged | both move: single Today `12-03`, range Today `12-01..12-03` (`calendar14.out`) | OB-D2 (fix) | probe only |
| PR8 | Tokyo, load `2026-12-02T23:50+09:00`, then `2026-12-03T00:30+09:00` | **stale**: as PR1 | as PR1 (UTC is still 12-02 15:30) | both move: single Today `12-03`, range Today `12-01..12-03` | OB-D1, OB-D2 (fix) | probe only |

Also confirmed (OB-C8): range `Today` is 3 days (`last3Days`) and `Last 3 months` is the previous
calendar quarter (`07-01..09-30`), not the last 3 months.

### Calendar grid

Story `inputs-date-calendar--single`, opened by the trigger click, paged with Prev/Next.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| C1 | Week rows: Feb / Mar / Jul / Aug 2026 | 4 / 5 / 5 / 6 (no fixed weeks) | 4 / 5 / 5 / 6 | equal (Task 13 §8.6) | probe only |
| C2 | Weekday header | `Sun Mon Tue Wed Thu Fri Sat`, `thead aria-hidden="true"` | same, `thead aria-hidden` | OB-C4 (copied) | probe only |
| C3 | Heading | two spans `July` / `2026` | same two spans | equal | probe only |
| C4 | Grid | `role=grid`, `aria-roledescription="calendar month"`, no `aria-label` | `role=grid`, `calendar month`, `aria-label="July 2026"` | named (lab a11y, `Calendar/API.md`) | probe only |
| C5 | Day trigger `aria-label` (tab stop at open) | `Choose Wednesday, July 8, 2026`; the `td` has no label | same label, the `td` none | equal (P15) | probe only |
| C5a | Value announcement (assertive) | Zag `formatSelectedDate` over the long day format: a single date `Friday, July 10, 2026`; a range split where `Intl` shares the separator, `Friday, July 10 – Tuesday, July 14, 2026`; a range's start alone while its end is picked (from source, not probed) | the same text, assertive, through kernel `announce` | equal | Task 11 jsdom test (`Calendar.test.tsx` "announces the value"), `date-utils/format.mjs:26-35` |
| C6 | Open at `2026-07-08T12:00` host | DOM focus on the `07-08` trigger; `td[aria-current=date]` `07-08`; `data-today` `07-08`; today dot `07-08` | all four `07-08` | equal (P2) | probe only (e2e clock) |
| C7 | Tokyo `2026-07-08T00:30+09:00` (UTC 07-07) | `aria-current`, `data-today`, tab stop and focus on **`07-07`**; today dot on **`07-08`** | all four on **`07-08`** (`calzones.out`) | OB-C6 (fix) | probe only |
| C8 | LA `2026-07-07T17:30-07:00` (UTC 07-08) | `aria-current`, `data-today`, focus on **`07-08`**; today dot on **`07-07`** | all four on **`07-07`** (`calzones18.out`) | OB-C6 (fix) | probe only |
| C9 | UTC `2026-07-08T12:00Z` | all four on `07-08` | all four `07-08` (`calzones18.out`) | equal | probe only |

### DateInput and TimeInput, `en-US` vs `ru-RU`

Context `locale` only (no provider unless the story has one). Literal text shown with code points
for anything outside ASCII.

| # | Scenario | `en-US` | `ru-RU` | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|---|
| L1 | `dateinput--basic`, empty, day | `dd` ` ` `mm` `, ` `yyyy` | `дд` ` ` `мм` `, ` `гггг` | same in both | equal | recon `date-input.md` §2.1 |
| L2 | type `01`, `2`, `2026` | `1` ` ` `Feb` `, ` `2026` | `1` ` ` `Feb` `, ` `2026` (English month) | same in both | equal (OB-D7 copied) | probe only |
| L3 | `dateinput--basic`, `granularity:minute`, empty, no provider | `… yyyy` ` ` `––` `:` `––` U+2069 ` ` `AM` (12 h) | `… гггг` ` ` `––` `:` `––` U+2069 (24 h, no day period) | same without U+2069 | equal (OB-R10) | recon D6 |
| L4 | `dateinput--filled` (four inputs) | `1 Jan, 2026`; `1 Jan, 2026 22:00`+U+2069 (24 h provider); `1 Jan, 2026 10:00`+U+2069+` PM` (12 h provider); `1 Jan, 2026` | identical | same without U+2069, both locales | equal (OB-R10) | probe only |
| L5 | Day-period literal before `AM`/`PM` | U+0020 (a plain space, not U+202F) | U+0020 | U+0020 | equal | probe only |
| L6 | `timeinput--filled` | U+2066 `22:00` U+2069; U+2066 `10:00` U+2069 ` PM` | identical | `22:00`; `10:00 PM`, both locales | equal (OB-R10) | probe only |
| L7 | `timeinput--basic`, empty | U+2066 `––:––` U+2069 ` AM` | U+2066 `––:––` U+2069 (24 h) | `––:–– AM`; `––:––` | equal (OB-R10) | probe only |

U+2066 / U+2069 are the bidi isolates react-aria's `Intl` parts leave in the literals (O10); the
lab drops them, and text parity normalizes them away.

### FormatDateTime (OB-D4, OB-D5)

No FormatDateTime story takes a `value` arg (every story hard-codes its values, and the meta args
feed no story), so these rows are the DS unit-level oracle: the real
`src/utils/formatDateTime.ts` (date-fns 4.4.0) run in Node 26 with `TZ` set, `value` read as
FormatDateTime does (`new Date(value)`).

| # | Scenario | LA | Berlin | UTC | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|---|---|
| FD1 | `value='2026-01-05'`, `format='date'` (now in 2026) | **`4 Jan`** (`new Date` reads a date-only string as UTC midnight) | `5 Jan` | `5 Jan` | `5 Jan` in LA (jsdom, `TZ=America/Los_Angeles`) | OB-D4 | node oracle |
| FD2 | relative, value `2026-03-01T12:00`, now `2026-03-29T12:00` | `0 months ago` | `0 months ago` | `0 months ago` | `1 month ago` (jsdom, LA) | OB-D5 | node oracle |
| FD3 | control: now `2026-03-30T12:00` | `0 months ago` | `0 months ago` | `0 months ago` | `1 month ago` (lab formatter parity test, Task 3) | OB-D5 | node oracle |

OB-D5 is not a DST artefact: from 28 days up to the first whole calendar month, `days < 150`
takes the month rung while `differenceInMonths` is still 0.

## Date core

Kernel `packages/behaviors/src/date/` (Tasks 1–2); no story renders it alone, so its rows are unit
tests, and the rendered effects are the PR, C and today rows above.

| # | Scenario | DS / oracle | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| K1 | plain-date arithmetic, week, parse, format (UI SDK `date.test.ts` ported per file) | UI SDK | `plainDate`, `week`, `parse`, `format` tests | equal | `date-core.md` §9 |
| K2 | no local-midnight `Date` in kernel arithmetic | — | `noLocalMidnight.test.ts` (grep gate) | equal | R166 |
| K3 | time and zone: DST gap and overlap (`Europe/Berlin`, `America/New_York`) | — | `time.test.ts`, `zone.test.ts` under `TZ` | equal | `date-core.md` §9 |
| K4 | the 13 range presets vs Zag `getDateRangePreset` at a fixed today | Zag (UTC today) | `datePresets.oracle.test.ts`, `presets.test.ts`: equal at a local today equal to UTC; the local day otherwise | equal; OB-D1 (fix) | `date-core.md` §9 |
| K5 | `todayDate()` under two `TZ` values in one file (no cached default-zone formatter) | — | `format.test.ts` "today without a zone follows a later process.env.TZ change" | equal | R179 |
| K6 | no date library reachable, type-only imports included | — | `lab/noArk.test.ts` over `packages/behaviors/src` and `src/lab` | equal | R167 |

## Formatter

Lab `lab/lib/formatDateTime.ts` (Task 3) against the DS `utils/formatDateTime.ts` and the chart
formatters (date-fns 4.4.0), and the rendered FormatDateTime rows (§ FormatDateTime).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| FF1 | every formatter over a 7 h 13 min sweep plus boundary rows (over 300k rows per zone; UTC, Berlin, LA, Tokyo) | date-fns | `formatDateTime.parity.test.ts` | equal, except OB-D4 and OB-D5 | R178 |
| FF2 | OB-D4 date-only string in LA; OB-D5 28–30 days inside a month | `4 Jan`; `0 months ago` | `5 Jan`; `1 month ago` | OB-D4, OB-D5 (fix) | FD1–FD3 |
| FF3 | charts unpadded `2:32 PM`, FormatDateTime padded `02:32 PM` | both | both | equal | `date-core.md` §8 row 5 |

## DateInput

Task 6, probe `step11/probes/dateinput.mjs` (+ `dateinput-buffer.mjs`), outputs beside them. DS
`inputs-date-dateinput--<story>` against the lab half (`[data-testid=lab]`) of
`behaviors-lab-components-dateinput--<story>`; `en-US` unless the row says; clock
`2026-07-08T12:00`. Text columns drop U+2069 on the lab side (OB-R10).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| row 9 | empty placeholders, `en-US` / `ru-RU`, day and minute (Basic), both orders (Date Order Comparison) | `dd mm, yyyy` / `mm dd, yyyy`, `––:–– AM`; `дд мм, гггг`, `––:––` (24 h) | same | equal | `date-core.md` §8 row 9 |
| P1 | group class, `aria-invalid`, `aria-disabled`, `data-readonly`, un-slotted parent, `data-size` (States, Read Only) | `flex items-center gap-0.5 h-full` (+ `cursor-not-allowed` read-only) | same | equal; lookParity on States / Sizes / Filled / ReadOnly `''` (jsdom) | recon P1 |
| P2 | segment ARIA (Filled, 12 h) | labels, `aria-value*`, `01 – January`, `10 PM`, `tabindex=0`, contenteditable, `enterkeyhint=next`; describedby on the month | same; describedby on the day; AM/PM `inputmode=text` | T6-R1, T6-R3 | recon P2 |
| P3 | typing: day `3`, `35`, `0`, `05`; month `1`, `13`; year 4 digits; hour h12 `1`, `12`; `/x`; `a` / `p` | text and focus per row | same (a typed time digit padded `01`, `03`, `00`, fixed in `dsSegmentText`) | equal | recon P3 |
| P4 | retype the year of `1 Jan, 2026` → `2027`; type `01012026` | 4 commits (`…, 2` `…, 20` `…, 202` `…, 2027`); 4 commits | 1 commit each | OB-DI11 (fix) | recon P4 |
| P4 desc | value description text | `Selected Date: January 01, 2026` | `January 1, 2026` | T6-R2 | probe only |
| P5 | empty day ↑; empty hour ↑ (12 h); minute `07` PageUp / PageDown; month PageUp; hour Home / End (12 h); day End in Feb, Tab out | `8`; `12 AM`; `15` / `00`; `Mar`; `12` / `11`; `31 Feb` stays | same, but Tab out → `28 Feb` | OB-DI1 (fix) | recon P5 |
| P6 | Backspace day `1`, Delete month, Backspace year; `15` → `1` → empty → focus | `dd Jan` > `dd mm` > `202`; `1` > empty > day | same | equal | recon P6 |
| P7 | `30 Feb` then Tab out | `30 Feb, 2026` shown, description `February 28` | `28 Feb, 2026` | OB-DI1 (fix) | recon P7 |
| P8 | controlled snap-back | — (no DS story ignores `onChange`) | jsdom only | jsdom `DateInput.test.tsx` P8 | recon P8 |
| P9 | Clear | empty, focus `<body>`, Clear gone | empty, focus day, Clear gone | OB-DI8 (fix) | recon P9 |
| P10 | press the `, ` literal (filled / empty); click the icon | month / day; nothing | same | equal | recon P10 |
| P11 | Tab order, Shift+Tab | day > month > year > Clear > next; back to Clear | same | equal | recon P11 |
| P12 | TimeDropdown | see § TimeDropdown | see § TimeDropdown | see § TimeDropdown | recon P12 |
| P13 | providers (Filled, Date Order Comparison) | `1 Jan, 2026 10:00 PM`, `Jan 1, 2026 22:00` | same | equal | recon P13 |
| P14 | disabled: spinbuttons `aria-disabled`, no tabindex, Clear disabled; read-only | read-only segments `aria-hidden`, no role | read-only `role=spinbutton aria-readonly`, no tabindex | OB-DI15 (fix) | recon P14 |
| P15 | announcements | — | kernel jsdom test (Task 5) | — | recon P15 |
| P16 | InlineEdit padding selectors | — | waits for the InlineEdit twin; the un-slotted div is pinned in jsdom | — | recon P16 |
| P17 | `autoFocus` | — (no story) | jsdom only | — | recon P17 |
| CE1 | `page.keyboard.insertText('5')` into the day; CDP `Input.imeSetComposition` `ｓ`, then an empty commit, on the month | `5`, focus month; text unchanged | same | equal | R168 |
| CE2 | Safari, Android composition | — | manual (headless Chromium cannot drive them) | manual | R168 |


## TimeInput

Task 7, probe `step11/probes/timeinput.mjs` → `timeinput.out`. DS `inputs-date-timeinput--<story>`
against the lab half (`[data-testid=lab]`) of `behaviors-lab-components-timeinput--<story>`;
`en-US` unless the row says; clock `2026-07-08T12:00`. Text columns drop U+2066 / U+2069 on the DS
side (OB-R10).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| L1 | Basic empty, `en-US` / `ru-RU` (locale hour cycle) | `––:–– AM`; `––:––` | same | equal | recon P13 |
| L2 | Basic type `0930`, `en-US` / `ru-RU` | `09:30 AM`, focus AM/PM; `09:30`, focus minute | same | equal | recon P3 |
| P13 | Filled (24 h / 12 h provider), Granularity (hour / minute / second × 12 h / 24 h), Read Only (locale / 12 h / 24 h), both locales | `22:00` / `10:00 PM`; `–– AM` … `––:––:––`; `10:00 PM` (`22:00` in `ru-RU`) / `10:00 PM` / `22:00` | same | equal | recon P13 |
| P1 | group class, `aria-invalid`, `aria-disabled`, `data-readonly`, `data-size`, wrapper `min-w-156` (States, Read Only) | `flex items-center gap-0.5 h-full` (+ `cursor-not-allowed` read-only) | same | equal; lookParity on States / Sizes / Filled / ReadOnly `''` (jsdom) | recon P1 |
| P2 | segment ARIA (Filled, 12 h) | `hour` 1–12 `10 PM`, `minute` 0–59 `00`, `AM/PM` 0–1 `PM`; `tabindex=0`; describedby on the hour; AM/PM no `inputmode` | same; AM/PM `inputmode=text` | T6-R3 | recon P2 |
| P3 | hour h12 `1` then `2`; hour h24 `3`; `a` / `p`; `/x` in the minute | `01:00 PM` waits > `12:00 PM` → minute; `03:00` → minute; AM > PM; minute unchanged | same | equal | recon P3 |
| P5 | empty hour ↑ / ↓ (12 h); hour ↑, PageUp; minute `07` PageUp / PageDown (24 h); hour Home / End (12 h) | `12:–– AM` / `12:–– AM`; `23:00`, `01:00`; `01:15` / `01:00`; `12` / `11` | same | equal | recon P5 |
| P6 | hour typed `01` then Backspace; minute typed `05` then Backspace (24 h); `22` Backspace ×2 | `––:00` (one press), focus hour; `––:––`, focus minute; `02:00` > `––:00` | same | equal | recon P6 |
| P6 AM/PM | Backspace on a filled `PM` (12 h) | empties (placeholder `AM`) **and** focus moves to the minute | same (kernel `remove` moves back after clearing AM/PM) | equal | probe `timeinput.out` P6 + unit (TimeInput, DateInput hour / minute) |
| P9 | Clear | empty, focus `<body>`, Clear gone | empty, focus hour, Clear gone | OB-DI8 (fix) | recon P9 |
| P11 | Tab order, Shift+Tab (Filled 12 h) | hour > minute > AM/PM > Clear > next; back to Clear | same (the next control is the DS half below) | equal | recon P11 |
| P14 | disabled: spinbuttons `aria-disabled`, no tabindex, Clear disabled, literals `:` and ` ` not faded | same | same | equal | recon P14 |
| P14 ro | read-only segments | `aria-hidden`, no role, no Clear, not focusable | `role=spinbutton aria-readonly`, no tabindex, no Clear, not focusable | OB-DI15 (fix) | e2e `TimeInput.e2e.ts:100-110` |
| P12 | TimeDropdown (Time Dropdown Steps) | see § TimeDropdown | see § TimeDropdown | see § TimeDropdown | recon P12 |
| P17 | `autoFocus` | — (no story) | jsdom only | — | recon P17 |

## TimeDropdown

Task 8, probe `step11/probes/timedropdown.mjs` → `timedropdown.out` (+ `tdtab.mjs` for the Tab
row's focused node). DS `inputs-date-timeinput--time-dropdown-steps` (fields 0–2 12 h at 15 / 30 /
60, 3–5 24 h) and `inputs-date-dateinput--basic` / `inputs-date-timeinput--basic` with args, against
the lab half (`[data-testid=lab]`) of the lab stories; `en-US`; clock `2026-07-08T12:00`. The
highlight is read as the option with the class `bg-states-primary-hover` on both sides.

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| row 10 | options: field 1 (12 h, 30), field 0 (12 h, 15), field 4 (24 h, 30) | 48 `12:00 AM`..`11:30 PM`; 96 `12:00 AM`..`11:45 PM`; 48 `00:00`..`23:30` | same (options `div`, DS `button`) | equal; OB-DI7 (fix) | `date-core.md` §8 row 10 |
| row 10 | closest highlight: type `10:44` (field 4), blur, refocus | highlight `10:30`, list scrolled | same | equal | `date-core.md` §8 row 10 |
| P12 open | focus the minute opens; blur closes | open; closed | same | equal | recon P12 |
| P12 keys | ↓, ↑, ↑ from no highlight | `00:00` > `23:30` > `23:00`, hour unchanged | same | equal | recon P12, `useTimeDropdownKeyCapture.ts:34-53` |
| P12 ←/→ | → while open | focus stays on the hour | same | equal | recon P12 |
| P12 Enter | ↓↓ Enter | `00:30`, closed, focus hour | same | equal | recon P12 |
| P12 Escape | Escape, then `5` and ↑, then Enter | closed; `––:––` (swallowed); open | same | OB-DI5 (copied) | recon P12, D5 |
| P12 Tab | Tab from the last segment while open (D7) | focus `<body>` (the option button takes it, then unmounts) | the next field's hour; the viewport is `tabindex=-1` (Chromium makes a bare scroller a Tab stop) | OB-DI7 (fix) | recon P12, D7 |
| P12 mouse | click `14:30` (OB-R8) | `14:30`, focus hour, closed | same | equal (OB-R8 not reproduced here, Task 0) | Task 0 `obr8.out` |
| P12 scroll | `22:00`, refocus | highlight and selected `22:00`, scrolled | same | equal | recon P12 |
| P12 ARIA | ↓ while open: the focused hour | no `aria-*` for the list | `aria-activedescendant`, `aria-expanded="true"` (+ `aria-controls`) | OB-DI6 (fix) | recon P12, D6 |
| D4 | TimeInput Basic + `showTimeDropdown`, no provider (segments `––:–– AM`) | labels `00:00`..`23:30` | `12:00 AM`..`11:30 PM` | OB-DI4 (fix) | recon D4 |
| D13 | DateInput Basic `granularity:second`, typed `1 Jan, 2026 02:21:53 AM`, refocus, ↓ Enter | highlight `02:30`, `1 Jan, 2026 03:00:00 AM` | same (labels `02:30 AM`, OB-DI4) | OB-DI13 (copied) | recon D13 |
| D13 empty | empty DateInput (second), hour ↓↓ Enter, then ↓ Enter | `8 Jul, 2026 12:30:00 AM` (today), again the same | same | equal | `DateInputInternal.tsx:101-121` |

## Calendar

Task 12, probes `step11/probes/calendar.mjs` → `calendar.out`, `calshot.mjs` → `calshot.out`,
`calzones.mjs` → `calzones.out`. Lab stories `behaviors-lab-components-calendar--single` / `--range`:
the lab half (`[data-testid=calendar--trigger]`) and the embedded DS story (`[data-testid=ds]`), each
opened by a click in its own context; viewport 1280×1600 (so the lower DS half does not flip); `en-US`;
clock `2026-07-08T12:00` unless a row names a zone. P7, P8 and P13 need the RangeWithDisabledDates,
RangeDisallowDisabled and read-only lab stories, which land in Task 13; their jsdom rows pass
(`lab/Calendar/Calendar.test.tsx`).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| P1 | Single / Range open: content size, side, gap to the trigger, centre offset | 306×282 / 598×282, below, 8 px, 0 | same (placed against `calendar-control`) | equal | recon P1, `Calendar.e2e.ts:43-57` |
| P1 | Pixels of the open content (canvas diff, threshold 30) | — | Single 0, Range 0 differing pixels | equal | recon P1 |
| P1 | Headings, rows, empty `td`s, header buttons, today dot | `July 2026`, 5 rows, 0 empty, Prev / Next, dot `07-08`; Range `January 2025` / `February 2025`, 5 / 5 rows, 1 / 6 empty (far-side days), Jump / Prev / Next, no dot | same | equal | recon P1, P6 |
| P2 | Focus and tab stop after open | Single `07-08`, one stop; Range `2025-01-15`, one stop, selected / in-range sets | same | equal | recon P2 |
| P2 | Computed look (stop, selected, in range, plain day) | `rgb(255, 68, 28)` / white / 450 selected; in-range `oklab(… / 0.16)`; plain transparent | same | equal | recon P2 |
| P2 zone | Tokyo `00:30+09:00` (UTC 07-07): focus, `aria-current`, dot | `07-07`, `07-07`, `07-08` | `07-08`, `07-08`, `07-08` | OB-C6 (fix) | baseline C7 |
| P2 zone | Los Angeles `00:30-07:00` (UTC 07-08) | all `07-08` | all `07-08` | equal | baseline C8 |
| P2 midnight | Tokyo: load at `23:59`, `setFixedTime` `00:01` (no reload, no `visibilitychange`), open | focus / `aria-current` `07-08`, dot `07-09` | all `07-09` (today re-read on open) | OB-C6 (fix) | Review Focus 2 |
| P3 | Single key trail from `07-08`: → ↓ End → Home ← PageDown Shift+PageUp PageUp ↑ | `07-09`, `07-16`, `07-31`, `08-01` (Aug), `08-01`, `07-31` (Jul), `08-31`, `2025-08-31`, `2025-07-31`, `2025-07-24` | same | equal (Home / End = visible range ends, OB-C1 copied) | recon P3 |
| P4 | Single (`closeOnSelect={false}`): → Enter, then → Space | Enter selects `07-09`, stays open; Space does nothing | Enter the same; Space selects `07-10` | OB-C2 (fix) | recon P4 |
| P5 | Range: click `2025-01-10`, hover `01-14`, click `01-06` | start `01-10`; preview `01-10`..`01-14`; **focus moves to `01-14`**; sorted `01-06`/`01-10`; `aria-selected` on `01-06`..`01-10` | same, focus **stays on `01-10`** | OB-C7 (fix) | recon P5 |
| P6 | Range: Next, then Jump to today | `January`/`February 2025` → `March`/`April 2025`; jump shown; after it `July`/`August 2026`, **focus on `<body>`** | same, focus on `07-08` | OB-C17 (fix) | recon P6 |
| P11 | Single: Escape | closed, focus on the trigger | same | equal | recon P11 |
| P7, P8, P13 | Weekends unavailable; `allowUnavailable={false}`; read-only | — | probed in Task 13 (below) | see Task 13 | recon P7, P8, P13 |

Not probed, named for `API.md` (Task 13): the trigger gets the kernel popover's
`aria-haspopup="dialog"` and keeps its own name (Ark: `aria-haspopup="grid"`, `aria-label="Open
calendar"`, C12); the grid carries `aria-label` (`July 2026`; DS none, C4) as a lab a11y addition; a
read-only open is expected to put focus on the content (the kernel popover's initial focus with
nothing tabbable), where DS leaves it on the trigger (recon §2.5; to probe with the Task 13 read-only
stories); mixed pointer and keyboard while picking an end start keyboard moves
from the focused day, not the hovered one (OB-C7 consequence, Task 11 review).

Task 13, probes `step11/probes/calendar13.mjs` → `calendar13.out` and `calro13.mjs` → `calro13.out`,
same setup as Task 12 (DS read-only stories open by `defaultOpen`, the lab ones by a click; `calro13`
re-opens the DS ones by two trigger clicks to compare a click open).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| P10 | RangeWithFooter / RangeControlled: pick `07-10`, Reset | value `[]`, open, focus on the trigger behind the popover (`Close calendar`) | value `null`, open, focus on today `07-08` | OB-C16 (fix) | recon P10 |
| P10 | then pick `07-10`, Apply | closed, focus `<body>` | closed, focus on the trigger | OB-C14 (fix) | recon P10 |
| P10 | RangeControlled label after a start | `2026-07-10` | `2026-07-10` | equal | recon P10 |
| P7 | RangeWithDisabledDates: Sat `07-11` look; → ×3 from `07-08`; Enter and a click on it | `line-through`, focus `07-11`, `data-disabled` + `data-unavailable`, nothing selected | same | equal | recon P7 |
| P8 | RangeDisallowDisabled: `07-10` then `07-14` (over a weekend), then `07-13` | refused (`07-10` stays), then **`07-13` starts a new range**, open | refused, then `07-13` is refused too (the start `07-10` is kept), open | OB-C5 (fix: a refused end keeps the start, UI SDK U8) | recon P8, `calendar.md` §2.6 |
| P13 | RangeReadonly / SingleReadonly: headings, focusable days, header buttons | `January 2025` (+ `February 2025`), 0, none | same | equal | recon P13 |
| P13 | focus after a click open | the trigger (`calro13`) | the content (popover initial focus, nothing tabbable) | named in `Calendar/API.md` (lab a11y) | recon §2.5 |
| P15 | Single: trigger | `aria-haspopup="grid"`, `aria-label="Close calendar"` over the text `Select date` | `aria-haspopup="dialog"`, no label (name `Select date`) | named (C12, label-in-name) | recon P15 |
| P15 | grid / content / focused day | grid no label, `calendar month`; content `role=application` `datepicker`; `Choose Wednesday, July 8, 2026` | grid `July 2026`, `calendar month`; content `role=dialog`; same day label | named (C4 grid label, C12) | recon P15 |
| §8.6 | Single: Jul / Feb / Mar / Aug 2026 header spans, weekdays, rows, dot | `July`/`2026`, `Sun … Sat`, 5 / 4 / 5 / 6, dot `07-08` (Jul only) | same | equal | `date-core.md` §8 row 6 |
| §8.8 | range `lastWeek` on a Sunday and a Saturday | — | needs the presets (Task 14) | closed in Task 14 (below) | `date-core.md` §8 row 8 |
| Look | lookParity of the open Single, Range and RangeWithFooter (jsdom) | — | `''` (footer parts by class against the DS story) | equal | Task 13 `Calendar.test.tsx` |
| Look | RangeControlled story | presets + input header + grids + footer | grids + footer only (presets, input header are Task 14) | closed in Task 14 (below) | DS `Calendar.stories.tsx:328-366` |

Task 14, probes `step11/probes/calendar14.mjs` → `calendar14.out`, `calendar14b.mjs` →
`calendar14b.out`, `calendar14c.mjs` → `calendar14c.out` (same setup: viewport 1280×1600, clock
`2026-07-08T12:00` unless shown, DS the embedded story, lab the lab half).

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| P9 | RangeWithPresets / SingleWithPresets: click `Last week` / `Yesterday` | `06-28 .. 07-04` / `07-07`, stays open | same | equal | recon P9 |
| P9 | the key `w` / `y` with focus on today's day | value set, focus `07-08` | same | equal | recon P9 |
| P9 | Ctrl+`w`, Meta+`w` (and `y`) | value set | nothing | OB-C9 (fix) | recon P9 |
| P9 | the key with the calendar closed, then open | value set (content mounted, document listener) | nothing | OB-C9 / OB-C15 (fix) | recon P9 |
| P9 | RangeFullFeatured: `w` in the start day segment | nothing | nothing | equal | recon P9 |
| P9 | RangeWithPresets: `Last 3 months` from the July view | `March 2026`, `April 2026` (start before the view shows last) | same | equal | Zag `getAdjustedDateFn` |
| P12 | SingleWithDateTime: pick 15th, type hour `9`, pick 20th | header `15 Jul 2026 12 00 AM` → `09 00 AM` → `20 Jul 2026 09 00 AM`, `07-20` selected | same | equal | recon P12 |
| P12 | focus the hour: the list opens; ↓ Enter | list shown, `12 30 AM` | same | equal | recon P12 |
| P12 | RangeWithInput: type the start `01/15/2025`, then the end `03/10/2025` | grids `January` / `February 2025` both times | `December 2024` / `January 2025` both times | named (R169): DS emits per keystroke (year `2`, `20`, `202`, `2025`), so its last move is forward and aligns the start first; the lab emits once when the year is finished, a backward move, aligned last as Zag's `VALUE.SET` (same as the preset row above) | recon P12, `Calendar/API.md` |
| P12 | Backspace in the start day of `[07-06, 07-14]` | header `dd Jul 2026`, both days still selected | same | equal (the partial-induced `null` writes nothing) | spec §3.2 header mapping |
| P12 | type the end day `05` into `[07-10, 07-14]`, uncontrolled (RangeWithInput) | Ark sorts to `[07-05, 07-10]` (the DS guard runs only in `onChange`, so it only refuses controlled) | refused: `[07-10, 07-14]` | named: the DS guard, uncontrolled too (`Calendar/API.md`) | DS `Calendar.tsx:186-198` |
| P12 | the same, controlled (RangeFullFeatured) | refused, header back to `14 Jul 2026` | same | equal | DS `Calendar.tsx:186-198` |
| §8.7 | presets, lab: UTC `2026-12-02T10:00`, `00:30` in Tokyo and LA, across a midnight without reload (UTC, Tokyo) | `presets.out` (Task 0): range presets one day behind in Tokyo at `00:30` (OB-D1), every preset stale after midnight (OB-D2) | the local day in every row; after the midnight every preset reads `2026-12-03` (`Today=2026-12-03`, range `Today=2026-12-01 .. 2026-12-03`) | OB-D1 / OB-D2 / OB-C8 (fix); 10:00 rows equal | `date-core.md` §8 row 7 |
| §8.8 | range `Last week` on Sunday `07-05` and Saturday `07-11` | start `06-28` (Sunday weeks; the end is off view) | same | equal | `date-core.md` §8 row 8 |
| P14 | FilterInput `focusedValue` freeze | Task 0 confirmed (OB-C10) | no `focusedValue`: the `month` triad (jsdom tests, Task 12); the FilterInput menu fixture (Task 17, rows F1–F6 above) moves freely | OB-C10 / OB-F1 (fix) | recon P14 |
| Look | lookParity of the open RangeWithPresets, RangeWithInput, RangeFullFeatured, RangeControlled, SingleWithInput, SingleWithDateTime, SingleWithPresets (jsdom) | — | `''` (presets panel, items, chips and range header by class against DS RangeFullFeatured) | equal | Task 14 `Calendar.test.tsx` |
| Look | RangeControlled story | presets + input header + grids + footer | same (Task 13 carry-over closed) | equal | DS `Calendar.stories.tsx:328-366` |

## DateRangeInput

Task 16: the lab stories `behaviors-lab-components-daterangeinput--*` (lab half above, the DS story
embedded below) against the DS stories, clock `2026-07-08T12:00`. Scripts in
`$SP/step11/probes/daterangeinput.mjs` (items 1, 2, 8, 10, 11) and `$SP/step11/probes/dri16/`
(the recon `p1–p3` rerun against both story ids: `p<n>-ds.out` / `p<n>-lab.out`; the D rows above,
whose DS column keeps the Task 0 real-clock dates (`2 Dec`); the reruns of both sides use the fixed
clock and read `8 Jul`, the DS rerun matching the lab everywhere except the named items).

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| R-1a | pixel diff per input (lab half vs DS half, same page, each input snapped to whole pixels) | — | Basic 0 px; the others 900–2500 px of anti-aliasing (max channel Δ ≤ 160, no shape), the time stories 1 px narrower | see R-1b | recon §6 item 1 |
| R-1b | geometry and computed look (colour, background, border, opacity, font, padding, height, shadow, cursor) of every group, addon, field, segment, separator, button and svg, every input of all 9 stories | — | equal for Basic, WithIcon, States, Sizes and every date-only input; time inputs: each element after the first time segment 0.5 px left per field (no U+2069 span, one `gap-0.5` less) | equal / OB-R10 | recon §6 item 1 |
| R-1c | focus highlight (States, start day clicked) | — | geometry and computed look equal (pixel Δ ≤ 47) | equal | e2e `:66-74` |
| R-2 | text per field (U+2069 stripped on the DS side): Filled, DateOrderComparison | `1 Jan, 2026 \| 16 Jan, 2026`, `1 Jan, 2026 22:00 \| …`, `Jan 1, 2026 \| Jan 16, 2026`, `… 10:00 PM` | identical | equal (OB-R10) | recon §6 item 2 |
| R-3 | Tab order (empty, filled) | D9 / D5 | D9 / D5 | equal | recon §6 item 3 |
| R-4 | golden key scripts | D1–D7, D11–D13, D20–D24 | same | equal; D4 OB-R1 | recon §6 item 4 |
| R-4b | reversed range (`15 Mar 2026` → `10 Mar 2026`), blur, InputGroup `border-top-color` | `rgb(202, 213, 226)` (no border), group no `aria-invalid` | `rgb(231, 0, 11)` (danger), group `aria-invalid=true` (`dri16/reversed.out`) | OB-R1 (fix) | recon §6 item 4 |
| R-5 | press on the separator / the group's right edge | `start:day` | `start:day` | equal | recon §6 item 5, D10 |
| R-6 | placeholder: initial, focus, partial blur, after Clear + blur | shown, hidden, hidden, shown | same (`p3`, jsdom "overlay …") | equal | recon §6 item 6 |
| R-7 | Clear: empty invisible + disabled; enabled after `1`; emits `null` once only from a complete range | same | same (jsdom) ; focus to `start:day` | equal; OB-R11 | recon §6 item 7 |
| R-8 | disabled / error / read-only attributes (States #3, #5, ReadOnly #0) | group `aria-disabled data-disabled=true`, opacity 0.5 × 0.5; `aria-invalid` group + fields; read-only day `aria-hidden`, no role | same; read-only day `role=spinbutton aria-readonly=true`, no tabindex | equal; OB-R4 | recon §6 item 8 |
| R-9 | time list per field (minute + `showTimeDropdown`) | D14–D17 | D14–D17 | equal; OB-R8, T16-R3 | recon §6 item 9 |
| R-10 | ARIA: `role=group`, fields `role=presentation`, `aria-valuemin/max`, segment label | `day, Start Date, ` | same roles and bounds; `day, Start date` | T16-R1 | recon §6 item 10 |
| R-10b | a lab `Field` label names the group | no Field naming | `getByRole('group', { name })` is the group (jsdom) | added | recon §6 item 10 |
| R-11 | DS e2e scenarios as probe steps on the lab stories: focus highlight, separator `→`, typed `10`, Read Only no button (both), read-only day not focusable / no tabindex, ArrowRight start year → end day | pass | pass; the read-only day has `aria-readonly="true"` and no `aria-hidden` (the e2e line changes at the swap) | equal; OB-R4 | e2e `DateRangeInput.e2e.ts:64-131` |
| R-12 | IME / Safari contenteditable rows | — | not drivable headless; the kernel binding prevents every `beforeinput` and reverts composition (Task 5 jsdom) | manual | Review Focus 4 |

## FormatDateTime

Task 17, `probes/consumers-fdt.mjs` (`consumers-fdt.out`): DS `data-display-formatdatetime--<story>`
vs the `[data-testid=lab]` half of `behaviors-lab-components-formatdatetime--<story>`, clock
`2026-07-08T12:00` local in `UTC`, `Asia/Tokyo` and `America/Los_Angeles` (explicit offsets), en-US.
Per `<time>`: text, `dateTime`, class list; the first `<time>`'s hover tooltip for the tooltip stories.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| FT1 | `Date Format`, `Datetime Format`, `Datetime Layout`, `With Description`, `Null Value`, `Date Order And Hour Cycle`, three zones | 3 / 3 / 6 / 2 / 2 / 12 `<time>`s | identical text, `dateTime`, classes in every zone | equal | `date-core.md` §8 row 1; e2e `FormatDateTime.e2e.ts:16-44` |
| FT2 | `Relative` (9 rungs) and `Future Date`, frozen clock, three zones; tooltip | rungs `Just now` … `8 Jul, 2024`; tooltip `8 Jul, 2026 11:59:50 GMT-7` (LA) | identical, tooltip identical | equal | `date-core.md` §8 row 2 |
| FT2b | the story fixture `subDays(now, 200)` across DST | 12:00 local (date-fns calendar days) | first run: a 24 h step gave 11:00 in LA (`dateTime` off by 1 h); the lab story now steps calendar days | equal (story fixed) | probe only |
| FT3 | D5 fixture (now `03-29`, value `03-01`) and D4 (`2026-01-05` in LA) | `0 months ago`; `4 Jan` | `1 month ago`; `5 Jan` (no story takes a value: jsdom `FormatDateTime.test.tsx` under `TZ=America/Los_Angeles`) | OB-D5, OB-D4 (fix) | `date-core.md` §8 rows 2–3, FD1–FD3 |
| FT4 | NotificationCenter compact time | — | no twin in step 11; `formatCompactRelativeTime` parity is the Task 3 sweep | n/a (twin waits) | `date-core.md` §8 row 4 |
| FT5 | charts `2:32 PM` vs FormatDateTime `02:32 PM` | both | both kept (Task 3 parity; `DateOrderAndHourCycle` 12 h rows above) | equal | `date-core.md` §8 row 5 |

## FilterInput date menu

Task 17, `probes/consumers-fim.mjs` (`consumers-fim.out`): DS `inputs-filterinput-composition--default`
(`Last Seen` → `is`) vs `behaviors-lab-components-filterinputdatevaluemenu--single` / `--range`
(chip `2026-03-15` / `2026-03-10 – 2026-03-20`), clock `2026-07-08T12:00`. The DS story offers no
`between` for `Last Seen` (operators `> >= < <= = != in`), so the DS range rows come from DS source
and jsdom.

| # | Scenario | DS result | Lab result | Verdict | Oracle row |
|---|---|---|---|---|---|
| FM1 | grid and presets render, `data-filter-input-menu`, range months | `July2026` grid, `Yesterday` preset, attr `true`; range: 2 months (source `Calendar.tsx`) | grid, preset, attr `true`; range `March 2026`, `April 2026` | equal | `consumers.md` §1.6 item 1 |
| FM2 | Apply disabled until 1 / 2 dates, emits `YYYY-MM-DD` | disabled → enabled after a pick; chip `Jul 15, 2026` | same; `2026-07-15`; range disabled after 1 pick, enabled after 2, `2026-07-10 – 2026-08-03` | equal | item 2 |
| FM3 | an existing chip opens on its month; Prev / Next | (Task 0 F1–F6) frozen | `March 2026`, `03-15` selected, Next `April` → `May` | OB-F1 (fix) | item 3 |
| FM4 | typed `Mar 6, 2026` / `2026-02-30` | `March2026`, tab stop `03-06` / `03-02` | `March 2026` both; tab stop the selected chip day (`03-15`), not the typed day | OB-F1 (fix); T17-R2 | item 4 |
| FM5 | `y` on a focused day; `Y` in the filter input | `2026-07-07`; nothing | `2026-07-07`; nothing (jsdom: an input outside the menu) | equal | item 5 |
| FM6 | Escape | `onEscape`, every menu closed, focus `body` | `onEscape` (the story closes), focus `body`; `onOpenChange` not called (jsdom) | equal | item 6 |
| FM6b | Reset | value cleared, `July2026`, focus on Reset | value cleared, `July 2026`, focus on today's day | OB-C16 (fix, Task 13) | item 6 |
| FM6c | a range end before its start (`20`, then `10`) | not reachable in the story; DS's uncontrolled Ark calendar sorts (Task 14 ruling) | `07-10 – 07-20`, Apply enabled | equal (source) | item 6 |
| FM7 | focus after Next / Apply | Next: on Next, in the menu; Apply: FilterInput refocuses its input | Next: on Next, in the menu; Apply: in the menu (jsdom `7.`), the twin's input refocus is FilterInput's | equal | item 7, `FilterInput.test.tsx:300-317` |
| FM8 | arrow keys in the menu (Task 0 side observation) | tab stop moves, DOM focus stays on the first day; PageDown drops focus to `body` | DOM focus follows the tab stop, PageDown too | T17-R1 (fix) | probe only |
| FM9 | focus on open | FilterInput keeps it in its text input (its focus guard) | the lab menu focuses its first tabbable (preset `Today`); the FilterInput twin's guard decides | FilterInput twin | probe only |
| FM10 | chip label `2026-03-04` → `Mar 4, 2026`; typed `Mar 6, 2026` → `2026-03-06` | both | `formatDateForChip` is the DS file (shared); `tryParseDateValue('Mar 6, 2026') = '2026-03-06'` (jsdom) | equal | `date-core.md` §8 row 11 |

## Final rerun (Task 18)

Every probe of Tasks 0–17 rerun on the final tree (base `0df886c3`, Storybook `:6007`, clock
`2026-07-08T12:00` unless a row says otherwise), output compared line by line with the task's own
output (`step11/orig/` vs `step11/rerun/`).

| Probe | Rows | Result |
|---|---|---|
| `p14`, `obr8`, `presets`, `calrows`, `dirows` (Task 0 baseline) | oracle | identical |
| `fdt-oracle` (run per `TZ`: LA, Berlin, UTC) | FD1–FD3 | identical |
| `dateinput`, `dateinput-buffer` (Task 6) | L1–L7, P1–P17, CE1 | identical once the lab Basic gets `granularity:day;showTimeDropdown:!false` (its meta args are the Task 8 TimeDropdown fixture; the DS half keeps its defaults); a probe fixture change, not a regression |
| `timeinput` (Task 7), `timedropdown` (Task 8) | L1–P17, row 10, P12, D4, D13 | identical |
| `calendar`, `calshot`, `calzones` (Task 12) | P1–P6, P11, zones, midnight | identical |
| `calendar13`, `calro13` (Task 13), `calendar14` + `b` + `c` (Task 14) | P7–P15, §8.6–§8.8, presets per zone | identical |
| `drprimitive15` (Task 15), `daterangeinput` and `dri16/p1–p3`, `reversed` (Task 16) | D1–D24, R-1…R-12 | identical, except DS react-aria ids and one DS timing row: `p3-ds` read Clear right after typing `1` and saw it still disabled (3 of 3 runs, the host under load); with a 300 ms wait DS and lab both show it enabled (D19 stands) |
| `consumers-fdt`, `consumers-fim` (Task 17) | FT1–FT5, FM1–FM10 | identical |

No regressions: no check that passed in its task fails now.

### Pixels (`final18.mjs`)

Each lab story's lab half against its DS half, element by element (the half's second child; for a
calendar the open content, opened by a click on each side in its own context), animations disabled,
caret hidden, the element snapped to whole pixels, a pixel counted when the RGB channel sum differs
by more than 30. Screenshots in `$SP/step11/shots/` (never committed).

| Widget | Stories with 0 changed pixels | Stories with changes (changed pixels) | Verdict |
|---|---|---|---|
| Calendar | all 16 DS pairs (Single 306×282 … RangeFullFeatured 780×418, the read-only three opened by click) | — | equal |
| FormatDateTime | all 8 | — | equal |
| DateInput | Basic, WithIcon, States, Sizes, Granularity, WithFieldComponents, DateOrderComparison | Filled 131, HourCycleByContext 274, ReadOnly 131 | equal; the changes sit on the time fields only: OB-R10 (no U+2069 span, 0.5 px narrower) |
| TimeInput | Basic, TimeDropdownSteps | States 1164, Icon 791, Sizes 1155, Filled 635, Granularity 42, ReadOnly 999 | equal on empty fields; filled times OB-R10 (the time text starts 0.5 px off without the U+2066 isolate) |
| DateRangeInput | Basic, WithIcon, States, Sizes | Filled 718, Granularity 3294, DateOrderComparison 8078, HourCycleByContext 3647, ReadOnly 1062 | OB-R10: each time field is 0.5 px narrower, so a column beside one shifts (Task 16 R-1b measured every element) |

### Console (`final18.mjs`)

Warnings and errors of each lab story page against its DS story page (no interaction): the lab
adds none on any of the 51 pairs. Both pages carry react-aria's "If you do not provide a visible
label…" warning wherever a DS DateInput, TimeInput or DateRangeInput renders (the DS half). No lab
story feeds an invalid ISO value, so the dev warning does not fire.

### Cross-widget rows

| # | Scenario | DS | Lab | Verdict | Oracle row |
|---|---|---|---|---|---|
| X1 | Calendar in a nested Dialog (`dialog--with-nested-calendar`, new lab story): open L1, L2, the calendar | focus on today `07-08`; the grid is `aria-hidden` (Zag's modal hides the portalled popover) | focus on `07-08`; the grid neither `inert` nor `aria-hidden` | named T18-R1 (fix) | `cross18.out`; jsdom `Dialog.test.tsx` |
| X2 | then → | `07-09` | `07-09` | equal | `cross18.out` |
| X3 | then Escape; Escape | the calendar closes, focus on "Open calendar", both dialogs stay; then L2 closes, focus on "Open nested dialog" | same | equal | `cross18.out` |
| X4 | DateInput with the TimeDropdown in an open Drawer: the list | inline in the field (no portal), not inert | same (jsdom: inside the drawer content, not inert; ↓ Enter picks `10:30`, focus stays) | equal | `TimeDropdown.test.tsx` "Inside a lab Drawer" |
| X5 | then Escape with the list open | the drawer closes too (Zag's Escape listener runs at document capture, before the field's key capture; jsdom oracle on the DS Drawer + DS DateInput) | the drawer closes too (the kernel layer listens at the same phase) | T18-R2 (copied) | jsdom (DS oracle run in Task 18, not committed); `TimeDropdown.test.tsx` |
| X6 | Calendar input header (RangeWithInput): → ← ↑ ↓ PageDown Home End in the start day | the segment only (`dd`→`8`→`7`→`31`→`1`→`31`); grid months, tab stop `07-08` and focus stay | same | equal | `cross18.out` |
| X7 | two mounted calendars: a preset key | every mounted calendar (document listener) | the focused calendar only | OB-C9 (fix) | jsdom `Calendar.test.tsx` "two mounted calendars" |

Not probed headless: the list's clipping inside a scrolled drawer body (no DS story holds a
DateInput in a Drawer); the DOM placement is DS's, so it scrolls with the body as DS's does.

### Summary

Every recon checklist row (`date-core.md` §8, `date-input.md` §6, `date-range-input.md` §6,
`calendar.md` §6, `consumers.md` §1.6, `kernel-fit.md` §9) is equal or a named item: fixes
(OB-DI1–3, 8–11, 14, 15, 17, OB-DI4, 6, 7, OB-R1, 2, 4, 5, 8, 10, 11, OB-C2, 5–10, 13–17, OB-D1,
2, 4, 5, OB-F1, T17-R1, T18-R1), copied oracle behavior (OB-DI5, 13, 16, OB-R6, OB-C1, 4, OB-D3, 6,
7, 8, 9, T18-R2) and lab rulings (T6-R1–R3, T16-R1–R4, T17-R2, FM9, the Calendar a11y and header
items in `Calendar/API.md`). Pixels: 0 on every calendar and FormatDateTime story and on every
date-only field; time fields differ by OB-R10 only. Console: nothing lab-only.

### Deferred

- IME composition on Android, Safari contenteditable and VoiceOver reading of the segments: manual
  device checks (headless Chromium drives only `insertText` and CDP composition, row CE1).
- APG Home / End (week ends) and UI SDK's Escape-drops-the-range-anchor: backlog rows (R174);
  the lab keeps Zag's visible-range Home / End and Escape-closes.
- `parseDate` in the FilterInput menu (R176): the menu keeps DS's parse (an ISO date, else
  `new Date(text)`, which rolls `2026-02-30` to Mar 1); the kernel `parseDate(text, 'en-US')`, which
  rejects it, is a backlog upgrade.
- OB-D3 labels: range "Today" is the last 3 days and "Last 3 months" the previous quarter (DS copy,
  kept); a label decision for the user.
- Twins not built in step 11: InlineEdit `Date` / `DateTime` / `Time`, NotificationCenter time,
  SimpleCharts formatters (the formatter parity covers their functions), the FilterInput twin (FM9,
  its focus guard).

