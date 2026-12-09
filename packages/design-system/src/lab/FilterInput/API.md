# Lab FilterInput — API

DS `components/FilterInput` on `@wallarm-org/behaviors`: the same props, parts, `data-slot`s (but
FI-6), test ids, classes and keyboard model (`useKeyboardNav` window capture, `useFocusManagement`), with every
Ark-backed piece swapped for a lab twin. No Ark, Zag or date library is reachable
(`lab/noArk.test.ts`). Not on tokenInput / triggerMenu (plan D2: that rewrite cannot keep DS
behavior 1:1; it stays a backlog row behind the same tests).

## Sketch

```tsx
<FilterInput
  fields={fields}            // FieldMetadata[] (DS types, imported as is)
  value={expr}               // ExprNode | null
  onValueChange={setExpr}    // DS onChange
  invalid={rejected}         // DS error
  externalErrors={['status']}
  onErrorsChange={setShown}
/>
```

## What it is built on

| DS piece (Ark) | Lab |
| --- | --- |
| DropdownMenu (field, operator, value, nested value + submenu, connector chip, date) | lab `DropdownMenu`; DS `onRequestDismiss={keepOpenOnMenuHandoff}` → `onOpenChange` veto (`lib/dom.ts` `vetoMenuHandoff`); DS `positioning.getAnchorRect` → the kernel menu `anchor` (a virtual rect, read on every compute; `lib/dom.ts` `toKernelPositioning`); `onHighlightChange(value)` and a `null` controlled-empty highlight (DS `''`) |
| Field-menu description popover (`ArkUiPopover.Root`) | kernel `PopoverRoot` + lab `PopoverContent`: `initialFocus='none'`, no Escape or outside close, a virtual `anchor` (K2) |
| Tooltip (chip attribute description, Expand / Collapse) | lab `Tooltip` |
| ScrollArea (expanded field) | lab `ScrollArea` |
| Errors `AlertTitle` (Ark OverflowTooltip) | a local title: DS `Text` in the lab `OverflowTooltip`; DS `Alert`, `AlertContent`, `AlertIcon` |
| Date value menu (Ark DatePicker, `parseDate`) | lab menu below (lab `Calendar`) |
| `CheckboxCheckedState` (Ark type) | lab `Checkbox`'s |
| Button, Separator | lab `Button`, lab `Separator`; the rest DS (Ark-free leaves) |

Kernel additions (behaviors): `menu` option `anchor?: Element | VirtualReference | null` (wins over
the trigger; a point still wins), `popover` `anchor` widened to `Element | VirtualReference`. A root
menu mounted with `open` already true takes focus a frame later, as Zag's initial-state `focusMenu`
(the operator and value menus mount open: without it focus fell to the body after a field pick and
typing went nowhere; `FilterInput`'s focus guard then hands it to the chip input, as in DS). The lab
`DropdownMenu` takes `anchor`.

Imported from DS unchanged (Ark-free, no React): `types.ts`, the `lib/*` leaves (not `index.ts`,
`dom.ts`, `menuFilterText.ts`), `parseExpression`, `statusCode`, `country`,
`useFilterInputExpression/expression.ts`, `useFilterInputSelection/lib/{constants,dom}.ts`, the date
menu `constants.ts`, `stories/backendFieldsFixture.ts`. Their DS unit tests stay in DS.

React Compiler: no hand memo (137 `useMemo` / `useCallback` dropped), no render-time ref writes
(moved to `useLayoutEffect`), the `try / finally` re-entry guards through `lib/guarded.ts`,
`useResizeTracker` takes refs (read after commit), `useValueMenuDisplayValues` keeps its option
memory in state (only unseen options are added). 0 bailouts.

## Named items

| Id | What | Lab |
| --- | --- | --- |
| FI-1 | `FilterInputProps.error` → `invalid` (API_CONVENTIONS §10) | `filter-input-api` #1 |
| FI-2 | `FilterInputChipProps.error` → `invalidSegment` | `filter-input-api` #2 |
| FI-3 | `onChange` → `onValueChange` (§5); no `details`, no `defaultValue` yet | `filter-input-api` #3 |
| FI-4 | Zag captured `getAnchorRect` once, so DS returned a new `positioning` object per dependency; the kernel reads the anchor on every compute, so a dependency change pokes a recompute (`useFloatingRecomputeOn`) | not breaking |
| FI-5 | Tab with a menu open, focus on open (lab `menu` focuses its content, DS Ark too, then FilterInput's guard sends it back), highlight vs a resting pointer | scenarios; browser checks pending (plan R1–R3) |
| FI-6 | the field menu content shows the kernel's `data-slot='menu-content'`, not DS's `filter-input-field-menu` (no CSS reads it; look parity aliases the two) | `filter-input-api` #5 |

#### Stories

`Behaviors/Components/FilterInput/{FilterInput, FilterInputChip, Composition, FilterInputFieldMenu,
FilterInputOperatorMenu}`: the DS story files and export names, each lab story above the DS story of
the same name (`stories/withDs.tsx`). `lab-a11y` pairs them by story file name.

## Date value menu (internal)

DS `FilterInputMenu/FilterInputDateValueMenu` on the lab `DropdownMenu` and an **inline** lab
`Calendar` (R176), mounted by `FilterInputMenu.tsx` as in DS.

#### Tree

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
FilterInput twin gives), the lab DropdownMenu and Calendar cascade: `T--content`, `T--grid`,
`T--day`, `T--presets`, `T--preset-item`, `T--previous`, `T--next`, `T--reset`, `T--apply`.

#### Props

DS's (the same `positioning` shape since the twin landed):

```ts
interface FilterInputDateValueMenuProps {
  open: boolean;
  onSelect: (value: string) => void;                  // 'YYYY-MM-DD'
  onRangeSelect?: (from: string, to: string) => void;
  onOpenChange?: (open: boolean) => void;
  onEscape?: () => void;
  positioning?: FilterInputMenuPositioning;           // DS's Ark shape, mapped by toKernelPositioning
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

#### Behavior

- **Pending value.** The menu owns it (controlled `value` + `onValueChange`), seeded from
  `initialValue` / `initialRangeValue` (a lone `initialValue` in range mode is a start, `[d, null]`,
  as DS `[d]`), and reset when the initial value changes (DS `key`). Apply is disabled until it is
  complete (single: a date; range: both ends) and emits ISO through `onSelect` / `onRangeSelect`.
  Reset clears it. A grid end before its start sorts the ends, as DS's uncontrolled Ark calendar.
- **View.** The typed text (else the range start, else the initial value) only sets where the view
  starts: Prev / Next and the arrow keys move from there. A new parsed month remounts the grid on it;
  the pending value lives above, so it stays.
- **Escape** on the content: `preventDefault`, `stopPropagation`, then `onEscape()` (else
  `onOpenChange(false)`). The lab menu's own `escape-key` close is vetoed for a target inside the
  content, so Escape never closes twice. Escape elsewhere (focus in the FilterInput input) is the
  lab menu's: `onOpenChange(false)`, no `onEscape`, as Ark's dismissable layer in DS.
- **Hand-off.** DS `onRequestDismiss={keepOpenOnMenuHandoff}` becomes an `onOpenChange` veto:
  `details.cancel()` when an `outside-press` / `focus-out` target is inside another
  `[data-filter-input-menu]` (lab `lib/dom.ts` `vetoMenuHandoff`, shared with the other menus).
- **Preset keys** answer only with focus in the calendar (a day, a button): the lab Calendar listens
  on its root (inline), so the FilterInput text input never fires one.

#### Named items

| Id | What | Lab |
| --- | --- | --- |
| OB-F1 | a controlled `focusedValue` (an existing chip, typed text) froze the arrows and Prev / Next (Task 0 P14) | **fixed**: `defaultMonth`, a starting point |
| OB-F2 | the default preset dates were computed once at module import ("Today" stale past midnight) | **fixed** in the lab Calendar presets (resolved at the press, OB-D2 / OB-C8) |
| OB-F3 | preset keys were a document listener: two mounted calendars both reacted | **fixed** in the lab Calendar presets (OB-C9: the calendar's root) |
| T17-R1 | DS: arrow keys moved the tab stop but DOM focus stayed on the first focused day, and PageDown dropped focus to `body` (probe FM8) | **fixed**: the lab Calendar moves DOM focus with the tab stop |
| T17-R2 | DS's typed text set the tab stop on the typed day; the lab passes only its month, so the tab stop is the selected day in view, else the 1st (probe FM4) | named; the typed day is not a value, and a day focus would need a controlled tab stop |
| FM9 | on open the lab menu focuses its first tabbable (preset `Today`); DS FilterInput keeps focus in its text input with its own guard | the twin's `useFocusManagement` guard now skips `[data-slot="calendar"]` (DS: `[data-scope="date-picker"]`); browser check pending |
| backlog | `parseDate(text, 'en-US')` (kernel) instead of the native `new Date` fallback: it rejects `2026-02-30` instead of rolling to March 1, and is engine-independent | not done (parity, R176) |
| gap | the lab DropdownMenu had no `onRequestDismiss` and no `getAnchorRect` | **done**: the veto above, and the kernel menu `anchor` (K1) |

Ruling: Apply is the lab `CalendarApplyButton` (inline: it only calls `onClick`) with `disabled`,
not a bare DS `Button`. Why: the same DS Button and classes, plus the `--apply` test id. Cost if
wrong: a Button import.

Ruling: the calendar sits in an inner component keyed by the initial value, and the Calendar itself
is keyed by the view's month. Why: DS's `key` reset, and a typed month must move a `defaultMonth`
view without freezing it. Cost if wrong: a controlled `month` with a derived-state reset.

#### Tests

`FilterInputDateValueMenu.test.tsx`: DS `__tests__/dateValueMenuUtils.test.ts` on the lab utils
(plus `2026-02-30` → `2026-03-01` under `TZ=America/New_York`), `useDateRange`, recon `consumers.md`
§1.6 items 1–7 as jsdom rows, the `FilterInput.test.tsx:300-317` focus analogue, the hand-off veto,
and the DS `index.ts` value names. Stories: `Behaviors/Components/FilterInput/FilterInput` →
`DateField`, `DateRangeField` (no DS pair; the standalone date menu story is gone).
