# Lab FilterInput date value menu — API

DS `FilterInput/FilterInputMenu/FilterInputDateValueMenu` on the lab `DropdownMenu` and an **inline**
lab `Calendar` (R176). **Lab-internal**: not exported from the lab or the package, the first piece of
the FilterInput twin, which mounts it as DS `FilterInputMenu.tsx:196-209` does. No Ark, Zag or date
library is reachable (`lab/noArk.test.ts`). Its edges were already ISO strings, so FilterInput
consumers see no date break.

## Tree

```
DropdownMenu  open, closeOnSelect={false}, positioning, onOpenChange (veto below)
  DropdownMenuContent  ref=menuRef, w-fit + className, data-filter-input-menu="true", Escape handler
    Calendar  inline (no CalendarContent), key = the initial value (as DS), then the view's month
              single: value={pendingDate}; range: mode='range' value={pendingRange}   (two JSX branches)
              defaultMonth = the month of (typed text ?? range start ?? initial value), closeOnSelect={false}
      div.flex > CalendarPresets (defaults by mode) + CalendarBody >
        CalendarInputHeader, CalendarGrids,
        CalendarFooter > CalendarFooterControls > CalendarResetButton + CalendarApplyButton
```

Test ids: none of its own (DS had none). Under a test-id base `T` (a `TestIdProvider`, as the
FilterInput twin will give), the lab DropdownMenu and Calendar cascade: `T--content`, `T--grid`,
`T--day`, `T--presets`, `T--preset-item`, `T--previous`, `T--next`, `T--reset`, `T--apply`.

## Props

DS's, except `positioning`:

```ts
interface FilterInputDateValueMenuProps {
  open: boolean;
  onSelect: (value: string) => void;                  // 'YYYY-MM-DD'
  onRangeSelect?: (from: string, to: string) => void;
  onOpenChange?: (open: boolean) => void;
  onEscape?: () => void;
  positioning?: PositionOptions;                      // kernel shape (lab DropdownMenu); DS Record<string, unknown> (Ark)
  range?: boolean;
  initialValue?: string;
  initialRangeValue?: [string, string];
  filterText?: string;
  menuRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}
```

`utils.ts` `tryParseDateValue(text): string | undefined` (ISO in, ISO out: `isISODate(text) ? text :
toISODate(new Date(text))` behind the 6-character guard), `hooks.ts` `useDateRange` (DS's, without the
render-time ref write and `useCallback`), `index.ts` re-exports DS `constants.ts` (date-library-free,
imported by file path) as DS's `index.ts` does.

## Behavior

- **Pending value.** The menu owns it (controlled `value` + `onValueChange`), seeded from
  `initialValue` / `initialRangeValue` (a lone `initialValue` in range mode is a start, `[d, null]`,
  as DS `[d]`), and reset when the initial value changes (DS `key`). Apply is disabled until it is
  complete (single: a date; range: both ends) and emits ISO through `onSelect` / `onRangeSelect`.
  Reset clears it. A grid end before its start sorts the ends, as DS's uncontrolled Ark calendar.
- **View.** The typed text (else the range start, else the initial value) only sets where the view
  starts: Prev / Next and the arrow keys move from there. A new parsed month remounts the grid on it;
  the pending value lives above, so it stays.
- **Escape** on the content: `preventDefault`, `stopPropagation`, then `onEscape()` (else
  `onOpenChange(false)`). The lab menu's own `escape` close is vetoed for a target inside the
  content, so Escape never closes twice. Escape elsewhere (focus in the FilterInput input) is the
  lab menu's: `onOpenChange(false)`, no `onEscape`, as Ark's dismissable layer in DS.
- **Hand-off.** DS `onRequestDismiss={keepOpenOnMenuHandoff}` becomes an `onOpenChange` veto:
  `details.cancel()` when an `outside-press` / `focus-outside` target is inside another
  `[data-filter-input-menu]` (DS's `isMenuRelated`, inlined: `FilterInput/lib/dom.ts` imports Ark
  types). The step 10 recipe; the lab DropdownMenu has no `onRequestDismiss`.
- **Preset keys** answer only with focus in the calendar (a day, a button): the lab Calendar listens
  on its root (inline), so the FilterInput text input never fires one.

## Named items

| Id | What | Lab |
| --- | --- | --- |
| OB-F1 | a controlled `focusedValue` (an existing chip, typed text) froze the arrows and Prev / Next (Task 0 P14) | **fixed**: `defaultMonth`, a starting point |
| OB-F2 | the default preset dates were computed once at module import ("Today" stale past midnight) | **fixed** in the lab Calendar presets (resolved at the press, OB-D2 / OB-C8) |
| OB-F3 | preset keys were a document listener: two mounted calendars both reacted | **fixed** in the lab Calendar presets (OB-C9: the calendar's root) |
| T17-R1 | DS: arrow keys moved the tab stop but DOM focus stayed on the first focused day, and PageDown dropped focus to `body` (probe FM8) | **fixed**: the lab Calendar moves DOM focus with the tab stop |
| T17-R2 | DS's typed text set the tab stop on the typed day; the lab passes only its month, so the tab stop is the selected day in view, else the 1st (probe FM4) | named; the typed day is not a value, and a day focus would need a controlled tab stop |
| FM9 | on open the lab menu focuses its first tabbable (preset `Today`); DS FilterInput keeps focus in its text input with its own guard | FilterInput twin (the guard lives there) |
| backlog | `parseDate(text, 'en-US')` (kernel) instead of the native `new Date` fallback: it rejects `2026-02-30` instead of rolling to March 1, and is engine-independent | not done (parity, R176) |
| gap | the lab DropdownMenu has no `onRequestDismiss` and no `getAnchorRect`: the FilterInput twin keeps `open` controlled (the veto above) and maps DS's Ark `positioning` (`getAnchorRect`) to the kernel shape / an anchor | FilterInput twin |

Ruling: Apply is the lab `CalendarApplyButton` (inline: it only calls `onClick`) with `disabled`,
not a bare DS `Button`. Why: the same DS Button and classes, plus the `--apply` test id. Cost if
wrong: a Button import.

Ruling: the calendar sits in an inner component keyed by the initial value, and the Calendar itself
is keyed by the view's month. Why: DS's `key` reset, and a typed month must move a `defaultMonth`
view without freezing it. Cost if wrong: a controlled `month` with a derived-state reset.

## Tests

`FilterInputDateValueMenu.test.tsx`: DS `__tests__/dateValueMenuUtils.test.ts` on the lab utils
(plus `2026-02-30` → `2026-03-01` under `TZ=America/New_York`), `useDateRange`, recon `consumers.md`
§1.6 items 1–7 as jsdom rows, the `FilterInput.test.tsx:300-317` focus analogue, the hand-off veto,
and the DS `index.ts` value names. Story: `Behaviors Lab/Components/FilterInputDateValueMenu`
(`Single`, `Range`; starts closed).
