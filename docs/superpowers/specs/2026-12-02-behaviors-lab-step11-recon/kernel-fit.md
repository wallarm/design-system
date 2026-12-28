# Step 11 recon: kernel fit for dates

Scope: what `packages/behaviors/src` already gives a dependency-free date stack, what's missing,
and the exact primitives to add (with UI SDK names), plus how lab Popover composes them into
the DS Calendar (date picker). Read-only recon on branch `ispashkov/feat-behaviors` (HEAD `1a8a32fb`).

Abbreviations:
- `B/` = `packages/behaviors/src/`
- `DS/` = `packages/design-system/src/components/`
- `LAB/` = `packages/design-system/src/lab/`
- `U/` = UI SDK clone `.../scratchpad/uisdk/packages/core/` (commit `220c1a0d`)
- `Z/` = `node_modules/.pnpm/@zag-js+date-picker@1.43.3_.../dist/`
- `ZU/` = `@zag-js+date-utils@1.43.3/dist/`
- `RA/` = `node_modules/.pnpm/react-aria@3.50.0_.../dist/private/datepicker/` (the version `@react-aria/datepicker@3.17.1` links to)

---

## 0. TL;DR

1. **Nothing date-shaped is in the kernel today.** The only i18n helper is `B/text/locale.ts`
   (`toLocale`, `userLocale`, 26 lines). `pageLocale` / `bindPageLocale` / `localeOf` from UI SDK
   `U/src/foundation/text/locale.ts:47-64` were not ported.
2. **UI SDK has everything to port**, split as model (pure) + api (behavior) + parts (slots):
   - `foundation/date` (982 lines): `plain-date`, `format`, `parse`, `week`.
   - `components/calendar` (1827 lines).
   - `components/date-input` (1962 lines, date + time).
   - `components/date-picker` (1380 lines).
   - Tests: `U/test/date.test.ts` 411, `calendar.test.ts` 1159, `date-input.test.ts` 636,
     `date-picker.test.ts` 458.
3. **One kernel gap blocks a 1:1 port.** `createRovingFocus`'s custom `move` drops a target key
   that isn't mounted (`B/behaviors/rovingFocus.ts:426`
   `const found = mounted.find(...); if (!found) return;`). Late focus (`focusWhenMounted`,
   `:341`) runs only in data mode (`:364`). UI SDK's `move` explicitly allows "the first day of
   next month" (`U/src/foundation/focus/roving-focus.ts:71-80`, `moveTo` with `setTimeout`
   `:208-227`). Fix it in the kernel. ArrowRight off the last day of a month is the oracle's most
   basic key.
4. **The DS oracle is not locale-ordered.**
   - Date segment order comes from `DateFormatProvider` `order: 'day-first' | 'month-first'`
     with fixed literals `' '` and `', '` (`DS/TemporalCore/TemporalSegmentGroup.tsx:47-168`).
   - Month shows hardcoded English `Jan..Dec` (`DS/TemporalCore/utils.ts:1-17`).
   - The calendar is Zag's default `en-US` (`Z/date-picker.machine.mjs:61`).
   - So the segmented-field primitive must take an explicit **layout** (UI SDK computes it from
     `Intl` `formatToParts`, `U/src/components/date-input/date-input-model.ts:119-162`). The
     `Intl` layout stays the default; the lab twin passes the DS layout.
5. **Zag ≠ UI SDK on calendar keys and paging.** These are parity-critical:
   - Home/End go to the first/last day of the *visible range*, not the week.
   - PageUp/PageDown step ±1 month (Shift: ±1 year).
   - Prev/Next step a whole page (2 months in range mode).
   - Arrows past the edge align the target month to the start (forward) or end (backward).
   - `data-in-range` includes the hover preview.
   - After a complete range, the next press starts a new one.

   Port UI SDK's model and override these in `calendarModel` (§4.2 table).
6. **Value shapes.** `API_CONVENTIONS.md:197-199` says a range is `[start, end]` with `null`
   ends. The task brief says `{start, end}`. Recommend the tuple (binding text, matches Zag's
   partial `[start]` emission and UI SDK `[ISODate, ISODate] | null`). This needs a ruling, see
   §8 D1.
7. **SSR.** Read `today` and the page locale on connect only (UI SDK `bindRoot`,
   `U/src/components/calendar/calendar-api.ts:531-539`). DS computes "today" with `new Date()`
   in render (`DS/Calendar/CalendarGrid.tsx:69-72`) and default presets at module load
   (`DS/Calendar/Calendar.tsx:16-37,85-104`). Both are hydration and midnight bugs; name them as
   oracle bugs.

---

## 1. What the kernel has today (reusable as is)

| Need | Kernel piece | Where | Fit |
| --- | --- | --- | --- |
| Primitive shape (state/sync/controlled/api/slots) | `definePrimitive` | `B/kernel/definePrimitive.ts:47-104`; default controlled keys `open`/`value`/`checked` `:108` | Full. `month` must be listed in `controlled` explicitly. |
| Cancelable change + reason | `createChange` | `B/kernel/createChange.ts` (56 l.), `ChangeDetails` `B/kernel/types.ts:9-14` | Full: `onValueChange(value, details)`, `onMonthChange(month, details)`. |
| Per-part re-render on attr change | `usePart` string snapshot | `B/react/createParts.tsx:230-236` | Good for 42–84 day cells. Each store change runs every day's `attrs` and `JSON.stringify`, so cache per-grid derived state (UI SDK `gridState` cache, `calendar-api.ts:331-363`). |
| Part keyed by value | `value` prop → `view.key` | `B/react/createParts.tsx:209-211` | `<CalendarDay value="2026-07-08" />`, `<DateFieldSegment value="month" />`. |
| Watch a non-attr state change | `track` + `update` | `B/kernel/types.ts:107-116` | Used to write segment text into a contenteditable span outside React (like UI SDK `write`). |
| Lifetime / StrictMode | `usePrimitive` connect/disconnect | `B/react/usePrimitive.ts:29-55` | Reversible; `today`/locale reads belong in `onConnect` or root `bind`. |
| SSR-safe store read | `useSyncExternalStore(subscribe, get, get)` | `B/react/usePrimitive.ts:66` | The server and the first client snapshot are the same state, so anything time- or locale-dependent must be `null` until connect. |
| Roving tab stop + custom 2D move | `createRovingFocus({ move })` | `B/behaviors/rovingFocus.ts:14-58,412-432` | **Partial**: an unmounted target is dropped (gap G1). |
| Late focus for unmounted rows | data mode `items` + `focusWhenMounted` | `B/behaviors/rovingFocus.ts:47,341-355,364` | Data mode only. The calendar's days aren't a flat data list (gap G1). |
| Hold-to-repeat (for prev/next held?) | `holdToRepeat` | `B/behaviors/repeat.ts` | Not needed: Zag prev/next don't repeat. |
| Popover (trigger, positioner, content, layers, Tab proxy, restore focus) | `popover` primitive | `B/primitives/popover/popoverPrimitive.ts` (227 l.), `Popover.tsx`; lab `LAB/Popover/Popover.tsx` | Full for the date-picker shell (§5). |
| Global preset shortcuts | `bindShortcut` / `matchesKey` | `B/behaviors/shortcut.ts:66-108` | Replaces DS's raw `document.addEventListener('keydown')` in `DS/Calendar/CalendarPresets.tsx` `KeyboardShortcutHandler`. |
| Listbox (time dropdown) | `listbox` primitive | `B/primitives/listbox/listboxPrimitive.ts:98` | Candidate for TimeDropdown (focus stays in the segment, so `active-descendant`). See §4.4. |
| Locale tag cleanup | `toLocale` / `userLocale` | `B/text/locale.ts:5-24` | Keep; add `pageLocale` / `bindPageLocale` / `localeOf` (G3). |
| Locale digits / number parse | `parseNumber`, `isPartialNumber`, `numberFormatter` | `B/text/number.ts` (193 l.) | Segment typing could use `isPartialNumber`. UI SDK's parser has its own `toLatinDigits` (`parse.ts:297-317`); keep that self-contained. |
| Segment-like cells precedent | `otpInput` (Zag pin-input model) | `B/primitives/otpInput/otpInputPrimitive.ts` (504 l.): `writeValue` via prototype setter `:121-124`, microtask focus `:180-186`, `beforeinput` | Precedent for "text the DOM owns, the store decides". Not reusable code. |
| Focusable role check | `FOCUSABLE_ROLES` incl. `gridcell`, `button`, `spinbutton` | `B/kernel/roles.ts:2-20` | A `gridcell` slot must declare `focus`: Zag's `<td>` isn't focused (its inner `role=button` div is), so `focus: { none: '…' }`. |
| Hidden form input pattern | `formControl.ts` `VISUALLY_HIDDEN`, otp `bindHidden` | `B/behaviors/formControl.ts:29`; otp `:97` | Reuse for `DateField` `name`/`form`. |

## 2. Gaps (what's missing)

| # | Gap | Evidence | Proposed fix |
| --- | --- | --- | --- |
| G1 | `move` can't target an unmounted key (next/prev month's day) | `B/behaviors/rovingFocus.ts:419-432` (`found` among `mounted` only); `focusWhenMounted` gated by `data()` `:364` | `move` may return any key. If it isn't mounted: `moveTo(to, undefined, event)` sets the stop, `pending = to`, and `register` calls `focusWhenMounted` whenever `pending === key` (drop the `data()` gate for pending). Port UI SDK's "untouched" rule (`roving-focus.ts:236-253`: focus only if `activeElement` is still the old item, `null` or `<body>`). Add an option `reveal(key)` for "turn the month". The calendar uses its own `reveal` in `move`. One kernel change, R-numbered, and its own unit test (an unmounted target focuses after register; a focus moved elsewhere meanwhile wins). |
| G2 | No date module | none in `B/` | `B/date/` port (§3). |
| G3 | No page-locale reading | `B/text/locale.ts` has only `toLocale`/`userLocale` | Port `pageLocale`, `bindPageLocale`, `localeOf` (`U/src/foundation/text/locale.ts:1-64`). Default `'en-US'` until connect (SSR-stable). |
| G4 | No ISO time helpers (`HH:mm`, `HH:mm:ss`) | UI SDK keeps them inside `date-input-model.ts:416-551` (`partsOf`, `normalizeValue`, `compareTo`) | Lift into `B/date/time.ts` (`isISOTime`, `timeParts`, `isoTime`, `compareTime`), since TimeInput, TimeDropdown and the Calendar time header all need them. |
| G5 | No segmented-field primitive | — | `dateField` (§4.3). |
| G6 | No calendar primitive | — | `calendar` (§4.2). |
| G7 | `noArk` gate doesn't ban date libs | `LAB/testing/arkReach.ts:43` regex `/^(@(ark-ui\|zag-js)\/\|@tanstack\/react-virtual(\/\|$))/` | Extend: `^(@(ark-ui\|zag-js\|internationalized\|react-aria\|react-stately)\/\|react-aria(\/\|$)\|react-stately(\/\|$)\|date-fns(\/\|$)\|@tanstack\/react-virtual(\/\|$))`. Add one `arkReach` unit case per new family (the `LAB/noArk.test.ts:50-60` pattern). Note `FormatDateTime` uses `date-fns` (`DS/FormatDateTime/FormatDateTime.tsx:2`, `DS/../utils/formatDateTime.ts:1-11`), so its twin needs an `Intl.RelativeTimeFormat` port too. |
| G8 | Popover reasons lack "a pick closed it" | `PopoverReason` `B/primitives/popover/popoverPrimitive.ts:11-18` | The date picker closes with `'imperative'` (lab-internal), or the calendar-in-popover composite owns `open` and reports its own reason `'item-press'` (§5). No kernel change needed if the lab twin owns the reason mapping. |

## 3. Date core: `B/date/` (port of `U/src/foundation/date`)

Every file starts `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and
gets a `THIRD_PARTY_NOTICES.md` bullet (format: `packages/behaviors/THIRD_PARTY_NOTICES.md:9-40`).

| New file | From | Exports (UI SDK names, unchanged) | Notes |
| --- | --- | --- | --- |
| `B/date/plainDate.ts` | `U/src/foundation/date/plain-date.ts` (322 l.) | `type ISODate`, `type DateParts`, `isISODate`, `dateParts`, `isoDate`, `toISODate`, `daysInMonth`, `addDays`, `addMonths`, `addYears`, `daysBetween`, `weekday`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `isSameMonth`, `clampDate`, `monthGrid` | Pure; Hinnant day numbers, no `Date`. `monthGrid` defaults to `fixedWeeks: true` (6 rows), which matches Zag's fixed 6-week grid. Verify in the probe: Zag `getMonthDays` pads to 6 weeks by default. |
| `B/date/format.ts` | `format.ts` (186 l.) | `dateFormatter`, `formatDate`, `formatDateRange`, `formatDateToParts`, `monthNames`, `weekdayNames`, `todayDate` | Formats ISO dates as UTC midnight in UTC: TZ-proof. `todayDate(timeZone?)` reads `Date.now()` through `Intl`, so Playwright `page.clock.setFixedTime` (`DS/Calendar/Calendar.e2e.ts:34`) still controls it. |
| `B/date/parse.ts` | `parse.ts` (325 l.) | `datePattern`, `parseDate`, `type DateField`, `type DatePattern` | Paste into a field (UI SDK `date-input-api.ts:453-470`). Reads `new Date().getFullYear()` lazily (not at import). |
| `B/date/week.ts` | `week.ts` (80 l.) | `firstDayOfWeek` | CLDR fallback table plus `getWeekInfo`/`weekInfo`. For `en-US`, 0 = Sunday, the Zag default. |
| `B/date/time.ts` | new, lifted from `date-input-model.ts:416-551` | `type ISOTime`, `isISOTime`, `timeParts`, `isoTime`, `compareTime` | G4. |
| `B/date/index.ts` | `index.ts` | re-exports | Export from `B/index.ts` (root entry, like `text/number`, `B/index.ts:493`). A separate `./date` subpath export isn't needed: the root is tree-shakable. |
| `B/text/locale.ts` (+) | `U/src/foundation/text/locale.ts:25-64` | `pageLocale`, `bindPageLocale`, `localeOf` | G3. |

Tests: port `U/test/date.test.ts` (411 l.) as `B/date/*.test.ts`. Node 24 has full ICU and
`Intl.Locale#getWeekInfo`, so it runs in Rstest/jsdom as is. Add a test that the module never
constructs `new Date(y, m, d)` (local midnight). A grep-style test is enough.

## 4. Primitives

### 4.1 How UI SDK structures each (machine/connect split)

UI SDK has no Zag-style machine. Each component is three files:

- **model**: pure functions of plain values, testable without DOM. Examples:
  `calendar-model.ts` (`moveDate`, `pressRange`, `monthToShow`, `gridWeeks`), and
  `date-input-model.ts` (`layoutOf`, `segmentsOf`, `typeDigit`, `stepField`, `valueOf`).
- **api**: `calendarApi(ctx, hooks)` builds roving, recovery and change from the kernel context
  and returns a public api plus `internal` entry points. `dateInputApi`.
- **parts/slots**: `calendarSlots(slot)` / `dateInputSlots(slot)`.
- `definePrimitive` assembles them (`date-input.ts:111-119`).

Date Picker **reuses** the calendar state/api/slots by spreading: `State = PopupState &
CalendarModelState & {...}` (`date-picker-api.ts:46-62`), plus `asCalendar(calendarSlots(slot))`,
which keeps `data-slot="calendar-*"` (`date-picker-parts.ts:364-382`).

Our kernel's `definePrimitive(config)` has the same shape (`state`, `sync`, `controlled`, `api`,
`slots` object instead of a slot factory). The port is mechanical:

- `slot<P,S>({...})` → a slots entry plus `slotProps<P>({...})`.
- `focus: (state) => ...` dynamic → static `focus`. Our `RoleFocus` is static; a day's
  "outside → none" becomes a separate part or `tabindex` omitted in `attrs`.
- `selects` (render-skipping) is dropped: our string snapshot already skips unchanged parts.
- `dispatch(context, 'onX')` → `ctx.options().onX?.(...)`.
- `createChange(context)` → ours.

### 4.2 `calendar`: calendar grid primitive

Files:
- `B/primitives/calendar/calendarModel.ts`: port of `calendar-model.ts` (324 l.) plus the Zag
  overrides below.
- `calendarPrimitive.ts`: api and slots, from `calendar-api.ts` (985 l.).
- `Calendar.tsx` (unstyled parts via `createParts`) and tests (port of `U/test/calendar.test.ts`).

**Options** (UI SDK names, `U/src/components/calendar/calendar.ts`):

| Option | Notes |
| --- | --- |
| `mode: 'single' \| 'range'` | Plus `'multiple'` from UI SDK at zero cost. DS has no multiple, so that's additive. |
| `value`, `defaultValue`, `onValueChange(value, details)` | Reasons `'item-press' \| 'list-navigation'(n/a) \| 'preset' \| 'clear' \| 'imperative'`. |
| `month: ISOMonth ('YYYY-MM')`, `defaultMonth`, `onMonthChange(month, details)` | `controlled: ['value', 'month']`. Replaces Zag `focusedValue` as the "view" control; the focused date stays internal. |
| `onAnchorChange?` | UI SDK (range start picked). Internal for now. |
| `min`, `max` (ISO) | |
| `unavailable: DateMatchers` | Data or a function; replaces `isDateUnavailable`. |
| `allowUnavailable` | Default `true` for DS parity. Zag allows a range across unavailable days; DS `disallowDisabledDatesInRange` → `allowUnavailable={false}`. |
| `minDays` / `maxDays` | Additive. |
| `months` | 1 or 2 (DS: `type==='range' ? 2 : 1`, `DS/Calendar/Calendar.tsx:153`). |
| `pageBy` | `'page'` for Zag parity (Prev/Next move `numOfMonths`, `Z/date-picker.machine.mjs:286-309` → `focusNextPage`). |
| `weekStartsOn`, `locale`, `timeZone`, `today` | |
| `fixedWeeks` | Zag: 6 rows. |
| `showOutsideDays` | |
| `readOnly`, `disabled` | |

**State:** `value`, `month`, `focused: ISODate|null` (roving stop), `anchor`, `hover`,
`today: ISODate|null` (null until connect), `pageLocale: string|null`, plus settings. Same as
`CalendarModelState` (`calendar-api.ts:59-90`).

**Slots** (data-slot `calendar-*` for the lab CSS; the DS look keys on Zag `data-*` names, listed
under Attrs below):

| Slot | Element / role | Attrs / behavior |
| --- | --- | --- |
| `root` | div | `data-disabled`, `data-readonly`; `bind`: `bindPageLocale`, `today` (client only). |
| `heading` | div, `aria-live=polite` | state `{ month, label }`; DS splits `"January 2025"` into month (medium) and year (secondary) (`DS/Calendar/CalendarHeader.tsx:51-54`). Expose `monthLabel`/`yearLabel` in state instead of splitting a string. |
| `previous` / `next` | button | `aria-label 'Previous month'/'Next month'`, `aria-disabled`+`data-disabled` past min/max (Zag `isPrevVisibleRangeValid`). Press steps a page. |
| `grid` | table, `role=grid` | props `{ offset: number }` (0, 1); `aria-label` month+year, `aria-multiselectable` (range), `aria-readonly`, `aria-disabled`. Zag also has `aria-roledescription` (`Z/date-picker.connect.mjs:404`). |
| `weekdays` / `weekday` | tr / th `columnheader` | props `{ index }`; text `weekdayNames(locale,'short',weekStart)[index]`, which matches Zag `weekDays[].short` (`ZU/date-month.mjs:39-58`). |
| `week` | tr `row` | |
| `day` | **td `gridcell`** (Zag `getDayTableCellProps`, `Z/date-picker.connect.mjs:535-547`) | props `{ value: ISODate, offset }`; `aria-selected` (= selected \|\| inRange, Zag), `aria-disabled` (= !selectable), `aria-invalid` (outside min/max), `aria-current="date"`, `data-value`; `focus: { none: 'its day-trigger takes focus' }`. |
| `day-trigger` | **div `role=button`** (Zag `getDayTableCellTriggerProps`, `:548-596`) | `focus: 'roving'`; `tabindex` from roving (`-1` when disabled); `aria-label` = `formatDate(value, locale)` (Zag `dayCell` translation is the long date); full Zag attr set: `data-disabled` (= !selectable, i.e. disabled \|\| unavailable), `data-selectable`, `data-selected`, `data-value`, `data-view="day"`, `data-today`, `data-focus`, `data-unavailable`, `data-range-start`, `data-range-end`, `data-in-range` (**selected range ∪ hover preview**, `Z/...connect.mjs:207`), `data-outside-range`, `data-weekend`, `data-in-hover-range`, `data-hover-range-start/end`. Press → pick; `pointermove` (not touch) → hover when picking an end (`:582-595`); grid `pointerleave` clears hover (`Z/...machine.mjs:467-470`). |
| `month-select` / `year-select` | native select | UI SDK has them; DS doesn't. Additive; skip (YAGNI). |

**Why two day slots instead of UI SDK's one focusable gridcell:** DS look and ARIA put
`tabindex`/`:focus-visible` on the inner trigger div and style via `[[data-selected]_&]`
ancestors (`DS/Calendar/CalendarGrid.tsx:182-219`). Moving focus to the `<td>` would change both
the tab target and the focus ring. Parity wins; UI SDK's single-cell form is noted as the
alternative.

**Outside days:**
- DS renders the other months' days in single mode as **display-only** cells: `TableCell`
  without a trigger, no click, no focus (`DS/Calendar/CalendarGrid.tsx:105-138`), even though
  `outsideDaySelectable` is set (`Calendar.tsx:245`).
- In range mode, the left grid's trailing and the right grid's leading days are empty `<td>`
  (`:75-103`). That's exactly UI SDK `gridWeeks(...).hidden` (`calendar-model.ts:283-301`) with
  `first`/`last`.
- Readonly days are also trigger-less (`:140-180`).
- The kernel gives each cell `outside`/`hidden` in `day` state; the lab twin renders `day-trigger`
  only for in-month, non-readonly cells. Without a trigger there's no click, which is the
  oracle's behavior.

**Keyboard and paging: Zag oracle vs UI SDK (override in `calendarModel.moveDate`)**

| Key / act | Zag 1.43.3 (DS oracle) | UI SDK | Lab |
| --- | --- | --- | --- |
| ←/→/↑/↓ | ±1 day / ±7 days (`machine.mjs:546-595`, `focusNextDay` etc.), clamped to min/max (`ZU/pagination.mjs:9-14`) | same (`calendar-model.ts:189-203`) | same |
| Home / End | **first day of visible range / last day of visible range** (`focusSectionStart` = `startValue`, `focusSectionEnd` = `endValue`, `machine.mjs:912-919`); range mode = 1st of left month / last of right month | start/end of week (`calendar-model.ts:204-207`) | **Zag** (named override) |
| PageUp / PageDown | ±1 month (`getUnitDuration({months:n})` → `{months:1}`, `ZU/duration.mjs:2-6`, `pagination.mjs:129-176`); Shift: ±1 year | same | same |
| Focus leaves visible range | forward → target month becomes the **first** visible (`alignStart`); backward → **last** (`alignEnd`) (`ZU/pagination.mjs:15-29`) | `monthToShow` with `pageBy` (`calendar-model.ts:228-245`) | `pageBy:'page'` doesn't reproduce "forward aligns start" in a 2-month view. Add `align: 'zag'` semantics to `monthToShow`: forward → `target`, backward → `target - (months-1)`. Probe it. |
| Prev / Next buttons | ±`numOfMonths` (page) | `pageBy` | `pageBy:'page'` |
| Enter / Space | select focused (`TABLE.ENTER`) | same | same |
| Escape while picking range end | Zag: no anchor-drop (Escape closes the popover) | drops the anchor first (`calendar-api.ts:689-700`) | **Zag**: let Escape reach the popover layer. UI SDK's anchor-drop is better UX but a deviation; log it as a candidate, not default. |
| Click when a complete range is selected | starts a new range (`resetSelection`, `machine.mjs:398-401`) | `pressRange` with `anchor===null` starts a new one | same |
| Range end before start | Zag sorts (`adjustStartAndEndDate`, `Z/date-picker.utils.mjs:6-12`), so DS's "end < start → ignore" guard (`DS/Calendar/Calendar.tsx:186-198`) is **dead code** | `rangeTo` sorts | sort. Oracle note: the dead guard. |
| Range over unavailable days | allowed; DS `disallowDisabledDatesInRange` drops the `onChange` only, so **uncontrolled mode still commits** (doc admits "requires controlled", `Calendar.tsx:62-66`) | `allowUnavailable:false` refuses the end (stays anchored, `refusedEnd` disables cells) | `allowUnavailable` option; DS's uncontrolled leak = **named oracle bug** |
| First click in range | emits `onValueChange([start])` (partial) | emits nothing until the end (`onAnchorChange`) | **Zag** (emit `[start, null]`). This is what DS consumers see today (`onChange([start])`); also what §6 "null ends" encodes. |
| Hover preview | only while picking the end, non-touch, `pointermove` (`connect.mjs:582-595`) and also moves focus (`setFocusedDate`, `machine.mjs:463-466`) | `pointerenter` sets `hover` only | **Zag**: hover also moves the stop. Probe whether that's visible (focus-visible ring on hovered cell? no: `focus` not called, only `focusedValue`, so only `tabindex`). |
| Today mark | DS draws its own dot by `new Date()` in render (`CalendarGrid.tsx:69-72`), not Zag `data-today` | `today` state, client-only | use `data-today` from client `today`. DS render-time `new Date()` = **oracle bug** (SSR / midnight). |

**Roving** (G1 fixed): `createRovingFocus(ctx, { key: 'focused', move: (e, {from, rtl}) => calendarModel.moveDate(...) and reveal(month), skipDisabled: false, preferred: preferredDate })`.

- Unavailable/disabled days stay focusable: Zag `tabIndex: disabled ? -1 : focused ? 0 : -1` is
  the *calendar* disabled, and `setFocusedValue` clamps only to min/max.
- `preferred` = selected date if visible, else today, else the first pickable
  (`calendar-api.ts:205-233`). Zag's initial `focusedValue` is the value or today; same.

**Picked hook:** `calendarApi(ctx, { picked })` (`calendar-api.ts:398-411`) runs when a single
date or a range's end completes. The date picker (§5) uses it for `closeOnSelect`.

### 4.3 `dateField`: segmented date/time field primitive

Files: `B/primitives/dateField/dateFieldModel.ts` (port of `date-input-model.ts`, 580 l.),
`dateFieldPrimitive.ts` (from `date-input-api.ts` 679 l. and `date-input-parts.ts` 403 l.),
`DateField.tsx`. UI SDK names it `dateInput` / `timeInput`. Recommend one primitive
`dateField` with `kind: 'date' | 'time'`, as UI SDK does internally (`initialDateInputState(
"date"|"time")`). Lab `DateInput`/`TimeInput` are styled twins on it.

**Options:**

| Option | Notes |
| --- | --- |
| `value`, `defaultValue`, `onValueChange(value, details)` | ISO `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm[:ss]`, or `HH:mm[:ss]`; `null` while empty or partial. Like react-stately and UI SDK, it fires only on complete, then `null` when a segment empties. |
| `granularity` | `'day'\|'hour'\|'minute'\|'second'` |
| `hourCycle` | `12\|24` |
| `locale` | |
| `layout?: readonly SegmentLayoutItem[] \| ((types) => SegmentLayoutItem[])` | **new**; default = Intl `layoutOf` (`date-input-model.ts:119-162`) |
| `monthText?: (month: number) => string` | **new**; DS shows `Jan..Dec` while typing digits |
| `min`, `max`, `unavailable` | |
| `name`, `form`, `required`, `readOnly`, `disabled`, `invalid` | |

**DS layout (twin passes it):** `day ' ' month ', ' year` or `month ' ' day ', ' year`, then
`' ' hour ':' minute [':' second] [' ' dayPeriod]` from react-aria's locale time literals
(`TemporalSegmentGroup.tsx:47-168`).

Display quirks, all lab-side via `monthText` and an `attrs` override:
- The day segment strips a leading zero when filled (`:84-90`).
- `dayPeriod` is uppercased (`TemporalSegment.tsx:14-16`).
- Month shows `getMonthSegmentText` = English 3-letter (`utils.ts:3-17`).

**State:** `fields: Record<type, number|null>`, `buffer: {type, text}|null` (typing buffer),
`value` (committed ISO), `pageLocale`. Same as UI SDK.

**Slots:**

| Slot | Element | Attrs / behavior |
| --- | --- | --- |
| `root` | div `role=group` | `data-disabled`, `data-readonly`, `data-required`, `data-invalid`, `data-empty`, `aria-invalid`, `aria-disabled` (DS sets both on the segment group, `DateInputInternal.tsx:146-160`) |
| `segment` | **span** (see decision D3) | props `{ type }`; editable: `role=spinbutton`, `contenteditable`, `inputmode=numeric` (`text` for dayPeriod), `tabindex=0` (**every segment is a tab stop**, `RA/useDateSegment.mjs:359`), `aria-label` = field name, `aria-valuenow/min/max`, `aria-valuetext` (month: `"4 – April"`, `RA/useDateSegment.mjs:57-60`; empty: react-aria `"Empty"`), `aria-readonly`, `aria-invalid`, `enterkeyhint=next`, `autocorrect=off`, `spellcheck=false`, `caret-color: transparent` (react-aria inline style, `:332`; lab: a Tailwind class), `data-segment=<type>` and `data-placeholder` (DS attrs, `TemporalSegment.tsx:97-110`). Literal: `aria-hidden`, no role. **Readonly**: DS renders editable segments as aria-hidden, non-focusable spans (`TemporalSegment.tsx:72-91`, e2e `DateInput.e2e.ts:107`, `Calendar.e2e.ts:113-120`). Parity says: readonly → no tabindex, no role. |
| `hidden-input` | input hidden | `name`/`form`/value; reset to `defaultValue` (otp `bindHidden` precedent). DS's react-aria `useDateField` renders its own hidden input when `name` is set: probe. |

**Keyboard and typing** (react-aria oracle; `RA/useDateSegment.mjs`, react-stately `DateFieldState`):

- Digit: appended to the buffer while it fits, else restarts with the digit. Auto-advances
  (`focusNext`) when `Number(text+'0') > max` or the length reaches `max`'s length (`:214-232`).
  UI SDK `typeDigit` is equivalent (`date-input-model.ts:304-331`) except its done-rule is
  `text.length >= digitsOf(type)`: year is 4 digits in both. Check month "1" then wait: both keep
  the buffer.
- Letters in `dayPeriod`: `a`/`p` (locale `startsWith`) set AM/PM, then advance (`:199-204`).
- Backspace/Delete: on a placeholder segment → focus previous; else drop the last digit and clear
  when empty (`:113-123`). UI SDK `remove` (`date-input-api.ts:440-466`) is equivalent; its
  "Delete empties" variant differs slightly, so probe it.
- ↑/↓: ±1 with wrap. PageUp/PageDown: react-stately page steps (year 5, month 2?, day 7, hour 2,
  minute 15, second 15). **Probe**: UI SDK's `pageSteps` (`date-input-model.ts:376-385`: year 5,
  month 3, day 7, hour 3, minute 15) may not equal react-stately's. Home/End → min/max.
  An empty segment starts from `placeholderValue` (react-stately: today/now). UI SDK `startOf`
  (`date-input-api.ts:341-354`) = today, matching react-stately.
- ←/→: previous/next editable segment, `focusManager` over the field. In DS **DateRangeInput**,
  ArrowRight from the start's last segment enters the end field (e2e
  `DateRangeInput.e2e.ts:120`), because `useDateRangePicker` wraps both fields in one group.
- Ctrl/⌘+A prevented (`:124-125`); modifiers bail.
- `beforeinput` drives all edits (`:255-290`); `selectionchange` collapses the selection
  (Android composition guard).
- **TimeDropdown key capture** (DS-only, `DS/TemporalCore/useTimeDropdownKeyCapture.ts:23-56`):
  - Dropdown open: ↑/↓/Enter/Escape go to the list; ←/→ are blocked.
  - Closed: Enter opens it; ↑/↓ and digits are **blocked on time segments** (so with
    `showTimeDropdown` you can't type a time).
  - Keep it as a lab-level composition (D5).

**Range** (DateRangeInput): one `dateField` instance per end, composed under one lab root
`role=group`. Segment ←/→ moves over every editable segment in the **root group's DOM order**,
not per instance. Alternatives: a `group` option (an element whose `[data-segment]` order
defines navigation), or UI SDK's two-input date-picker form. Recommend the first: one line in
`moveFocus` (UI SDK `segmentElements()` already queries the root, `date-input-api.ts:320-336`).

### 4.4 Time dropdown (TimeDropdown)

DS (`DS/TemporalCore/TimeDropdown.tsx`):
- An absolutely positioned (not portaled) `role=listbox` of `<button role=option>`.
- `mousedown` is prevented so focus stays in the segment; `aria-selected` = current value.
- Keyboard index lives in React state; ↑/↓ wrap; Enter picks; Escape closes.
- `scrollIntoView({block:'nearest'})`; options every `timeStep` minutes over 24 h, labels
  `"02:30 PM"` / `"14:30"`.

Kernel fit: no new primitive. Either reuse `listbox` with `focus: 'active-descendant'` driven
from the segment (the listbox `aria-activedescendant` would sit on the segment, which isn't a
combobox), or keep it a lab-local component on `B/date/time.ts` helpers. **Recommend
lab-local**: its ARIA is already non-standard, DS parity is the goal, and a listbox port would
change roles. Name the ARIA gap as an oracle bug: the options are buttons with `role=option`, and
the segment doesn't reference the listbox.

## 5. Date picker = lab Popover + calendar (+ dateField header)

DS `Calendar` is Ark `DatePicker.Root` with `numOfMonths`, `closeOnSelect` (default `true`),
`open`/`defaultOpen`/`onOpenChange`, and the trigger, positioner and content portaled
(`DS/Calendar/Calendar.tsx:232-251`, `CalendarContent.tsx:22-45`).

Composition (no new kernel primitive; UI SDK merges them into `datePicker`, which we don't need
because DS's picker has no text input of its own):

```
<Calendar>                       // lab root: TestIdProvider + PopoverRoot(open triad, positioning) + CalendarRoot(value triad, month triad)
  <CalendarTrigger asChild>      // = PopoverTrigger
  <CalendarContent>              // = Portal > PopoverPositioner > PopoverContent (z-index/animation classes from DS)
    <CalendarPresets/> <CalendarBody> <CalendarInputHeader/> <CalendarGrids/> <CalendarFooter>…
```

How the pieces connect:

- **closeOnSelect**: the lab wires the calendar's `picked` hook (exposed as an option, e.g.
  `onValueCommit(value, details)` per API_CONVENTIONS §3) to `setOpen(false)`.
  - Zag closes after a single pick or a range's end (`machine.mjs:402-455`) and moves focus to
    the input/trigger (`focusInputElement`).
  - Our popover's `restoresFocus` (`popoverPrimitive.ts:77-90`) returns focus to the trigger for
    a non-outside reason.
  - Report the close as reason `'item-press'`. That needs `PopoverReason` widened, or the lab
    root maps it (G8).
- **Apply** (`CalendarApplyButton`) = `onClick` then `setOpen(false)`. **Reset** = `setValue(null
  / [null,null], 'clear')` then `onClick`.
- **Presets**: `calendar.api.setValue(preset, {reason:'preset'})` without closing. Shortcuts via
  `bindShortcut` on `document` while open (DS binds whenever mounted, which is only while open
  since the content unmounts; ignores keys from `input`/`textarea` but **not** from
  contenteditable segments: a DS bug once segments are spans; mirror it, or name it as a bug and
  skip `[contenteditable]`).
  - DS default range preset `'Today'` maps to `'last3Days'` (`Calendar.tsx:98`): **oracle bug**
    (label/value mismatch).
  - Single presets are computed at module load (`:85-94`), so they go stale after midnight and
    hit SSR. In the lab, compute them lazily from `todayDate()`.
- **Input header**: `dateField` instances bound to the calendar value. `onKeyDown
  stopPropagation` (`CalendarInputHeader.tsx:68,159`) keeps grid/preset keys out. The single
  `showTime` variant stores time in a ref plus a render-time sync (`useCalendarTime.ts:36-44`)
  and bypasses Ark for time-only edits. With ISO strings, value = `YYYY-MM-DDTHH:mm`: the
  calendar works on the date part and the lab keeps the time part in calendar state (no ref).
  That removes the `timeRef` hack and its React Compiler hazard (a ref written in render).
- **Readonly**: hides arrows and jump-to-today (`CalendarHeader.tsx:41-44`); days are
  trigger-less; presets are disabled; segments aren't focusable.
- **Jump to today**: `setMonth(monthOf(today))` plus focus. DS uses `api.setFocusedValue(today)`,
  which moves the stop too.
- **Layer z-index**: DS reads `--layer-index` set by Zag (`CalendarContent.tsx:34-37`). The lab
  Popover already solved this for Popover/Select (step 10). Reuse the same classes.

## 6. Forward public API (per `LAB/API_CONVENTIONS.md`) and breaks vs DS

Consumer usage (non-worktree files in 10 consumer repos, grep today):
- `design-system/Calendar` imports: 10
- `DateInput`: 2
- `DateFormatProvider`: 18
- `FormatDateTime`: 60
- `@internationalized/date` direct: 7
- `CalendarInputHeader` mentions: 6; `CalendarPresets`: 6; `CalendarPresetItem`: 4
- `focusedValue`: 1; `minDate`: 3
- No `DateRangeInput`/`TimeInput` imports found.

| Component | DS today | Lab | Break → migration (`@wallarm-org/migrator` id) |
| --- | --- | --- | --- |
| Calendar | `type: 'single'\|'range'` | `mode: 'single'\|'range'` (§6 last bullet) | rename attr (`calendar-api`) |
| Calendar | `value/defaultValue: DateValue[]`, `onChange(DateValue[])` | single: `string \| null`; range: `[string \| null, string \| null] \| null`; `onValueChange(value, details)` | **report** + partial codemod: `onChange` → `onValueChange`; values need manual review (7 `@internationalized/date` files) |
| Calendar | `minDate`/`maxDate: DateValue` | `min`/`max: string` | rename + report value (3 uses) |
| Calendar | `isDateUnavailable(DateValue)` | `unavailable: DateMatchers` (fn takes ISO) | report |
| Calendar | `disallowDisabledDatesInRange` | `allowUnavailable={false}` | rename + invert |
| Calendar | `readonly` | `readOnly` (§10) | rename |
| Calendar | `focusedValue: DateValue` | `month: 'YYYY-MM'` + `defaultMonth` + `onMonthChange` | report (1 use) |
| Calendar | `showTime` + `CalendarDateTime` value | `granularity='minute'` on the root, value `YYYY-MM-DDTHH:mm` | report |
| Calendar | presets `value: DateValue[] \| DateRangePreset` | `value: string \| [string,string] \| DateRangePreset`; presets computed lazily | report |
| Calendar | `DateValue` type export (`Calendar/types.ts:3`) | removed; `ISODate` from kernel | report (type imports in consumers seen: `CredentialCreateDialog`) |
| Calendar | `DEFAULT_SINGLE_PRESETS`/`DEFAULT_RANGE_PRESETS` arrays (module-time dates) | factory or lazy | report if exported publicly |
| Calendar | no test-id cascade on the root | `data-testid` on root + `{base}--trigger`, `--content`, `--grid`, `--day` (§11) | additive |
| DateInput/TimeInput | `value: DateValue/TimeValue`, `onChange` | ISO strings + `onValueChange(value, details)` | report + `onChange` rename |
| DateInput/TimeInput | `minValue`/`maxValue`/`placeholderValue` | `min`/`max`; `placeholderValue` dropped (start = today) | rename / report |
| DateInput/TimeInput | `error`, `isRequired` | `invalid`, `required` (§10) | rename (`error-to-invalid` already lists `<DateInput … error` ×2) |
| DateRangeInput | value `{start,end}` (react-stately `RangeValue`) | `[start, end]` tuple (§6) **or** `{start,end}` (brief) | see D1 |
| DateFormatProvider | `order`, `hourCycle` | keep; lab twins read it (18 consumer files) | none |
| e2e locators | `[data-scope="date-picker"][data-part="trigger"\|"content"]` (`Calendar.e2e.ts:22-25,106`) | `data-testid` | e2e rewrite (test-id rule; data-scope is Ark-only) |

## 7. SSR, StrictMode, React Compiler

- **SSR / today / time zone**:
  - `today` and `pageLocale` are `null`/`'en-US'` in initial state. They're set in the root
    `bind` (client), as in UI SDK (`calendar-api.ts:531-539`, `locale.ts:56-62`).
  - The server and the first client render agree; no `new Date()` in `attrs`, `state` or render.
  - `initialMonth` falls back to `todayDate(timeZone)` *in `state()`* (`calendar-api.ts:302-317`):
    a server-time read. It's acceptable only when `value`/`month` is given. Otherwise the server
    and client may disagree on the month across midnight or time zones. Recommend: when neither
    is given, render with `month` from `todayDate()` but document "pass `defaultMonth` for SSR",
    or the twin's stories always pass one.
  - DS ships no SSR (Storybook only), but core-frontend MF hosts may render server-side later.
  - Formatting is UTC-on-UTC (`format.ts:73-84`); no TZ drift.
  - `formatDateRange` strips thin spaces for hydration (`:107-110`).
- **Time zone of "today"**: `todayDate(timeZone?)`. DS uses `getLocalTimeZone()` everywhere.
  Lab default = runtime zone, with an optional `timeZone` option (additive).
- **StrictMode**:
  - `usePrimitive` connect/disconnect is reversible (`B/react/usePrimitive.ts:49-53`).
  - Roving `register` cleanup handles a StrictMode rebind (`rovingFocus.ts:376-377`).
  - `bindPageLocale` with `queueMicrotask` is idempotent.
  - The G1 change must keep `pending` tolerant of an unregister/register pair of the same key
    (StrictMode double ref).
- **React Compiler**:
  - Module-level caches written during render (`dateFormatter`, `datePattern`, `layoutOf`, grid
    caches) are idempotent memo tables in non-component modules. The compiler doesn't see them,
    and the pattern is already in UI SDK.
  - No ref reads or writes in render. This retires DS's render-time `timeRef.current =` write
    (`useCalendarTime.ts:39-44`) and `bumpTime` reducer (`CalendarInputHeader.tsx:29`).
  - Stories: no inline arrows in JSX, named handlers. Run `pnpm compiler:audit` in both packages.
- **contenteditable + React**: React must not own the segment's text node. Write the text in
  `bind`/`update` (UI SDK `write`, `date-input-parts.ts:331-339`) and render the segment with no
  React children. Or render children and rely on `beforeinput` `preventDefault` so the DOM never
  diverges. react-aria does the latter (React renders `segment.text`, and every input is
  prevented). The latter is simpler and React-safe as long as every input type is prevented;
  composition (`insertCompositionText`) is the exception react-aria handles by resetting the DOM
  (`RA/useDateSegment.mjs:263-290`). Port that.

## 8. Decisions and risks (recommendations)

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | Range value shape: `[start, end]` tuple (API_CONVENTIONS §6, `API_CONVENTIONS.md:197-199`; UI SDK; Zag partial) vs `{start, end}` (task brief; react-stately `RangeValue`, DS `DateRangeInput`) | **Tuple** `[string \| null, string \| null] \| null`, since §6 is binding. The brief's `{start,end}` contradicts it. Ask the user once; if `{start,end}` wins, amend §6 in the same change. |
| D2 | Calendar paging/Home/End: Zag or UI SDK | Zag (oracle), as `calendarModel` overrides. Each UI SDK difference is a test row. |
| D3 | Segment element: `<input>` per segment (UI SDK: native typing pre-hydration, mobile keypad, no contenteditable) vs `span contenteditable role=spinbutton` (react-aria and DS) | **span**: look parity (text-width spans, `focus:bg-bg-fill-brand` on the span, e2e focus screenshots). Inputs would need `size`/width CSS and change `:focus` painting. |
| D4 | Escape while picking a range end | Zag (close). UI SDK's anchor-drop goes in a "better behavior" backlog row, not shipped. |
| D5 | TimeDropdown | Lab-local on `B/date/time.ts`; ARIA gap named, not fixed. |
| D6 | Locale | Calendar labels `en-US` by default (Zag default); field hourCycle default = browser locale (react-aria `useLocale`) unless `DateFormatProvider.hourCycle`. Both are DS facts; keep them, documented. |
| D7 | `multiple` mode, month/year selects, `minDays`/`maxDays` | Port the model (free); don't surface in the lab API (YAGNI, additive later). |
| R1 | G1 touches shared roving used by Listbox, Tree, Menu and Select | Gate the new branch on "target not mounted and not data mode"; existing tests stay green. |
| R2 | 84 day parts × attrs per store change (hover moves on every `pointermove`) | Skip `store.set` when `hover` is unchanged (Zag returns early, `connect.mjs:586`); cache per-grid state. |
| R3 | react-stately page-step and placeholder semantics aren't read here in full | The probe (below) covers PageUp/Down per segment, an empty-segment ↑, Backspace across segments. |
| R4 | DS `DateRangeInput` ArrowRight crosses fields | needs the root-group navigation (§4.3). |
| R5 | `noArk` extension may flag DS-shared modules the lab imports (e.g. `../../utils/...` that pull `date-fns`) | `FormatDateTime` twin must not import `DS/../utils/formatDateTime.ts`. |

## 9. Parity probe (Storybook :6007, DS story vs lab story)

Freeze the clock (`page.clock.setFixedTime('2026-07-08T12:00:00')`, as `Calendar.e2e.ts:34`).
Run each pair with the same `defaultValue`; diff DOM attrs, focus and `onValueChange` logs.

Calendar (`Single`, `Range`, `RangeWithPresets`, `RangeWithInput`, `RangeFullFeatured`,
`SingleWithInput`, `SingleWithDateTime`, `SingleWithPresets`, `RangeWithDisabledDates`,
`RangeDisallowDisabled`, `RangeControlled`, `SingleCustomPresets`, three Readonly):

1. Trigger click opens; Tab order trigger → content (proxyTab); focus lands on the
   selected/today day (`tabindex=0` exactly one per grid set).
2. Arrows across a month edge in single mode: next month shows, focus is on the 1st, heading
   updates. In range mode: forward from the right grid → the target month on the **left**.
3. Home/End: range start/end of the visible range. PageUp/PageDown ±1 month; Shift ±1 year.
   Prev/Next: ±1 / ±2 months.
4. Day attrs on the trigger div: `data-selected`, `data-in-range`, `data-range-start/end`,
   `data-outside-range`, `data-disabled`, `data-unavailable`, `data-today`, `data-focus`. On the
   `td`: `aria-selected`, `aria-disabled`, `aria-current`.
5. Range: click A → `onChange([A])`; hover B → `data-in-range` on A..B, focus stop moves to B;
   click B → `[A,B]`, popover closes (closeOnSelect), focus to the trigger; a third click
   restarts.
6. `RangeDisallowDisabled`: across unavailable days, controlled vs uncontrolled (oracle bug row).
7. Presets: click and shortcut keys set the value without closing; `'Today'` in range = 3 days
   (bug row).
8. Input header: typing in segments updates the grid month; time-only edit in `SingleWithDateTime`
   keeps the date.
9. Escape: closes, restores focus; mid-range Escape (D4).
10. Readonly: no triggers, no focusable segments (`[data-segment][tabindex="0"]` count 0).

DateInput / TimeInput / DateRangeInput (all stories incl. `day-first`/`month-first`,
12h/24h under `DateFormatProvider`):

1. Tab enters the first segment; each segment is a tab stop; ←/→ move; ArrowRight crosses
   start → end in range.
2. Type `1`,`5` into day → `15`, auto-advance; month `4` → `Apr` and advance; `1` then `2` → Dec.
3. ↑/↓ on an empty segment start from today; wrap at bounds; PageUp/Down step per segment type;
   Home/End.
4. Backspace: digit by digit, then to the previous segment from a placeholder.
5. AM/PM: `a`/`p`, uppercase display.
6. `onValueChange`: only when complete; `null` when a segment is cleared.
7. Time dropdown: focus opens; ↑/↓/Enter/Escape; digits blocked on time segments; mouse pick
   keeps focus.
8. Read-only: no clear button, no focusable segments. Disabled: no tab stops.
9. ARIA: `role=spinbutton`, `aria-valuenow/min/max/text`, `aria-label` per segment, group
   `aria-invalid`.
