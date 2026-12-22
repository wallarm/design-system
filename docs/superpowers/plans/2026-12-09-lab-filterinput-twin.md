# Lab FilterInput twin: recon and build plan

Date: 2026-12-09. Branch `ispashkov/feat-behaviors`. This is recon only: nothing is edited yet.
User request: show the twin as the reworked FilterInput, a full twin rather than separate pieces.
The partial twin `lab/FilterInput/FilterInputMenu/FilterInputDateValueMenu` becomes an internal
part, and its standalone story `Behaviors/Components/FilterInputDateValueMenu` is removed.

Paths below are relative to `packages/design-system/src` unless absolute.

## 0. Numbers

| What | Count |
| --- | --- |
| DS source files (no tests or stories) | 147 `.ts/.tsx`, about 14.4k lines (lib 2.0k, hooks 5.1k, menus 3.2k, field 1.8k) |
| Files that reach Ark (measured with `lab/testing/arkReach`) | 69 of 147. **78 are Ark-free** |
| Direct Ark imports | 6 (section 3) |
| `useMemo` / `useCallback` to drop | 137 |
| Render-time `ref.current =` writes (React Compiler) | 13, in 8 files |
| `flushSync` call sites | 4 files (fine: react-dom, not Ark) |
| Unit test files | 35 (about 6.9k lines) |
| e2e files | 8. There are 97 `test()` calls: **76 behavior scenarios** (what `dsScenarios('FilterInput')` returns) and 21 visual ones |
| DS story files | 5 (FilterInput 17, FilterInputChip 22, Composition 4, FieldMenu 11, OperatorMenu 8) |

**Root cause of most of the Ark reach is a barrel, not the code itself.** About 40 pure hooks and lib
files reach Ark only because they import `SEGMENT_VARIANT` / `ChipSegment` from the
`FilterInputField/FilterInputChip` barrel (`index.ts`). That barrel re-exports `FilterInputConnectorChip`,
which uses the DS DropdownMenu (Ark). `lib/index.ts` reaches Ark the same way, through `lib/menuFilterText.ts`.
In the twin these files import `./segmentVariant` directly. DS is not changed.

## 1. Decisions (defaults; change one before Task 1 if you disagree)

- **D1: copy or import.** The twin **copies** every React file (components, hooks, context) and every
  file that reaches Ark. Copies drop `useMemo`/`useCallback`, fix render-time ref writes and rewire
  imports. It **imports from DS by leaf path** every Ark-free module that is not React and needs no edit:
  `types.ts`, `lib/*` (except `index.ts`, `dom.ts` and `menuFilterText.ts`), `lib/parseExpression/*`,
  `lib/statusCode/*`, `lib/country/*`, `hooks/useFilterInputExpression/expression.ts`,
  `hooks/useFilterInputSelection/lib/{constants,dom}.ts` and `FilterInputDateValueMenu/constants.ts`.
  There is precedent: the date menu already re-exports DS `constants.ts`, and `ImageCropperGrid` is re-exported.
  At the swap those modules stay where they are.
- **D2: no tokenInput / triggerMenu.** The README backlog row "FilterInput twin on tokenInput +
  triggerMenu" is **not** this step. Moving the 5k-line state machine onto a new engine cannot keep
  behavior 1:1 (the user wants DS behavior today). The twin keeps DS's hooks and keyboard model
  (`useKeyboardNav` window capture) and swaps only the Ark-backed UI. tokenInput stays a later rewrite
  behind the same tests.
- **D3: API.** The twin keeps the DS API **except where a lab gate forces a change**:
  - `conventions.test.ts` §10 fails on any lab source line `error?:`. That hits `FilterInputProps.error`
    (`boolean`, which becomes `invalid`, using the existing transform `error-to-invalid`) and `FilterInputChipProps.error`
    (`ChipErrorSegment`, which becomes `invalidSegment`). These are the only forced changes.
  - Recommended but not forced (API_CONVENTIONS §1, §2 and §5): `onChange(expr)` becomes `onValueChange(expr, details)`
    plus `defaultValue`. Menu `onOpenChange(open)` becomes `(open, details)`. The rest (`onSelect`, `onCommit`, `onEscape`,
    `onErrorsChange`, `onRemove`) stays as it is: they are not state-key callbacks.
  - **Default: forced changes only, plus `onChange` → `onValueChange`** (§5 is a written rule, and every
    other twin followed it). Each change gets a row in `MIGRATION.md → filter-input-api`.
  - The public menus keep `positioning?: Record<string, unknown>` (the same loose type). The twin maps
    `{ placement, gutter, getAnchorRect }` to the kernel shape internally (section 4), so there is no break.
- **D4: kernel additions** (in behaviors, not DS; section 4): a virtual `anchor` on `menu` and on
  `popover`. They are small, and they are the only way to match DS's `getAnchorRect` geometry (flip and shift
  against the full anchored rect, not against a point).
- **D5: tests that stay in DS.** A DS unit test whose subject the twin imports unchanged (D1) is **not**
  copied. It already runs on the same code (13 files, section 8). Every other test is copied as
  `*.ds.test.ts(x)`, where only the import lines change.
- **D6: stories mirror DS files and names.** `lab:a11y` pairs stories by display name inside the twin's
  folder, and DS FilterInput reuses names across its 5 story files (`Default` ×4, `Interactive` ×2).
  `scripts/lab-a11y.ts → storyPairs` must also match the story file basename (a script fix, section 9).

## 2. DS file map

Legend: **C** = copy to lab and rewire (drop memo, no render-time ref writes). **I** = import from DS as is.
**R** = replace with the lab equivalent. **D** = drop.

```
FilterInput.tsx                         C  (memo; Errors → lab)
index.ts                                C  public surface (D3 renames only)
types.ts                                I
*.figma.ts (3)                          D  (Code Connect stays DS-only)
FilterInputContext/*  (6)               C  (useFilterInputContextValue: useMemo; types.ts imports ChipSegment from the barrel)
FilterInputErrors/FilterInputErrors.tsx C  DS AlertTitle → local title on lab OverflowTooltip + DS Text (AlertTitle reaches Ark via OverflowTooltip)
FilterInputErrors/parseFilterInputErrors.ts C (barrel import only)
FilterInputErrors/index.ts              C
FilterInputField/
  FilterInputField.tsx                  C  ScrollArea → lab ScrollArea; inputVariants from DS Input/classes (I, clean)
  FilterInputFieldActions.tsx           C  Tooltip → lab Tooltip; Button → lab Button
  FilterInputSearch.tsx, ChipsWithGaps.tsx, classes.ts      C
  hooks/{useChipsSplitting,useExpandCollapse,useSegmentEditKeyboard}.ts  C
  InsertionGap/*                        C
  FilterInputChip/
    FilterInputChip.tsx                 C  Tooltip → lab Tooltip (asChild trigger, disabled); error → invalidSegment (D3)
    ChipSearchInput, Segment, MultiValueSegment, PairSeparator, FilterInputRemoveButton  C
    applyEditCaret, classes, constants, segmentVariant      C (small, siblings import them; or I, see note)
    context/EditingContext.tsx, model/useSizerWidth.ts       C
    index.ts                            C  (barrel without ConnectorChip re-export; ConnectorChip re-exported from its own folder)
  FilterInputConnectorChip/*            C  DropdownMenu (+ Trigger) → lab DropdownMenu; positioning → anchor (section 4)
FilterInputMenu/
  FilterInputMenu.tsx                   C
  FilterInputOperatorMenu.tsx           C  DropdownMenu → lab; onRequestDismiss → onOpenChange veto
  MenuEmptyState.tsx                    C
  hooks/{useKeyboardNav,useFieldMenuNavItems,useMenuScrollHighlightSync}.ts  C (useKeyboardNav: 2 render-time ref writes)
  FilterInputFieldMenu/
    FilterInputFieldMenu.tsx            C  lab DropdownMenu; highlight adapter; popover anchor
    FieldMenuSections.tsx               C  lab DropdownMenu parts
    FieldMenuPopover.tsx                R  lab Popover (virtual anchor, passive), section 3 #1
    index.ts                            C
  FilterInputValueMenu/
    FilterInputValueMenu, FlatValueMenu, NestedValueMenu, NestedValueMenuItem, ValueMenuItem  C (lab DropdownMenu parts; DS Badge/Checkmark/Text/Loader I)
    useValueMenuState, useNestedValueMenuState, useValueMenuDisplayValues  C (render-time ref writes)
    ValueMenuFooterHints, highlightMatch, valueOptionSearchText, index.ts  C
  FilterInputDateValueMenu/             R  already in lab (FilterInputDateValueMenu.tsx, hooks.ts, utils.ts, index.ts); constants.ts I; ApplyButton.tsx D (lab CalendarApplyButton)
  index.ts                              C
hooks/
  index.ts                              C
  useAutoCleanupDetachedElement, useResizeTracker  C (clean, but React)
  useFloatingRecomputeOn.ts             C  (keeps the window `resize` poke: kernel autoPosition uses floating-ui autoUpdate)
  useFilterInputPositioning.ts          C  returns the kernel shape + a VirtualReference (section 4)
  useFilterInputAutocomplete/**  (21)   C  (useMenuPositioning: render-time ref write; useFocusManagement: `[data-scope="date-picker"]` → `[data-slot="calendar"]`)
  useFilterInputExpression/{useFilterInputExpression,buildChips,applyExternalErrors,index}.ts  C ; expression.ts I
  useFilterInputSelection/**            C ; lib/{constants,dom}.ts I
lib/
  index.ts                              C  lab barrel: re-exports DS leaf files + lab menuFilterText + lab dom
  dom.ts                                C  isMenuRelated / toAnchorBounds / buildAnchoredRect kept; keepOpenOnMenuHandoff → vetoMenuHandoff (section 3 #2)
  menuFilterText.ts                     C  (barrel import only)
  everything else (applyAcceptChar … validation, parseExpression/*, statusCode/*, country/*)  I
stories/backendFieldsFixture.ts         I  (data)
stories/mockFilterInputContext.tsx      C  into lab stories (it builds a FilterInputContext value)
```

Note: `segmentVariant.ts`, `constants.ts`, `classes.ts` and `applyEditCaret.ts` are clean, so they could be imported.
Copy them anyway: the chip files import them by relative path, and the copies are small. Copying keeps the
lab chip folder self-contained for the swap.

## 3. The 6 Ark imports and their replacements

| # | DS file | Ark import | What it does | Lab replacement |
| --- | --- | --- | --- | --- |
| 1 | `FilterInputMenu/FilterInputFieldMenu/FieldMenuPopover.tsx` | `Popover as ArkUiPopover` from `@ark-ui/react` | Passive description popover beside the field menu: `open` controlled, `positioning { placement: 'right-start', gutter: 4, flip, overflowPadding: 8, getAnchorRect }` (a virtual rect: menu x/width, highlighted row y/height), `autoFocus={false}`, no outside or Escape close, non-modal, lazy mount, `data-filter-input-menu` marker | lab `Popover` + `PopoverContent` with `initialFocus='none'`, `closeOnEscape={false}`, `closeOnOutsidePress={false}`, and a **virtual `anchor`** (kernel addition K2). Keep the marker (the hand-off veto reads it). Keep the rAF scroll poke (`window.dispatchEvent(new Event('resize'))`) unless autoUpdate with `contextElement` (the menu) makes it redundant; measure first. If the lab Popover adds `role=dialog` semantics DS lacks, lookParity / lab:a11y decides, else accept them in `scripts/lab-a11y/accepted.ts` |
| 2 | `lib/dom.ts` | `type { Menu }` from `@ark-ui/react/menu` | Types `keepOpenOnMenuHandoff(event)`, the Ark `onRequestDismiss` that ignores a dismiss sent by another FilterInput menu's layer (zag 1.43.1 hand-off bug) | `vetoMenuHandoff(open, details)`: `if (!open && (details.reason === 'outside-press' \|\| details.reason === 'focus-out') && isMenuRelated(target)) details.cancel()`, the recipe the lab date menu already uses (inlined there; move it to lab `lib/dom.ts` and import it in all 4 menus + ConnectorChip). The DS unit test `keepOpenOnMenuHandoff.test.ts` is rewritten against it (header says so) |
| 3 | `FilterInputMenu/FilterInputDateValueMenu/utils.ts` | `parseDate` from `@ark-ui/react/date-picker` | `tryParseDateValue`: typed text to a `DateValue` | **Done**: lab `utils.ts` (`isISODate` / `toISODate`, ISO in and out) |
| 4 | `FilterInputMenu/FilterInputDateValueMenu/ApplyButton.tsx` | `DatePicker`, `type UseDatePickerReturn` from `@ark-ui/react` | Apply button reading the Ark date-picker context | **Done**: lab `CalendarApplyButton` (inline, `disabled`), inside the lab date menu |
| 5 | `FilterInputMenu/FilterInputValueMenu/NestedValueMenuItem.tsx` | `type CheckboxCheckedState` from `@ark-ui/react/checkbox` | Tri-state of a nested category row → DS `Checkmark checkedState` | `type CheckboxCheckedState` from `lab/Checkbox` (the same union, `boolean \| 'indeterminate'`). DS `Checkmark` stays (its own Ark import is type-only, which `arkReach` skips) |
| 6 | `FilterInputMenu/FilterInputValueMenu/useNestedValueMenuState.ts` | same type | Computes each category's tri-state | same as #5 |

**DS components that reach Ark indirectly** (the other 63 Ark-reaching files):

| DS dependency | Used in | Lab |
| --- | --- | --- |
| `DropdownMenu` (+ `Content`, `Footer`, `Group`, `Item`, `ItemText`, `ItemIcon`, `Label`, `Separator`, `Trigger`) | OperatorMenu, FieldMenu, FieldMenuSections, Flat/NestedValueMenu, (Nested)ValueMenuItem, ConnectorChip, DateValueMenu | `lab/DropdownMenu`. `Label`/`Footer`/`ItemText`/`ItemIcon` are the DS parts re-exported. Gaps: no `onRequestDismiss` (use the veto, #2) and no `getAnchorRect` (K1). `onHighlightChange(value, details)` replaces `({highlightedValue})`, and `null` means controlled-empty, where DS `null` meant uncontrolled (see R3). `onOpenChange(open, details)`. Content `tabindex=-1` (Ark `0`). Tab closes the menu by default (`tab: 'close'`), where Ark traps it (check R2). `modal={false}` already |
| `Tooltip` (+ `Content`, `Trigger`) | FilterInputChip (attribute description, `disabled` while editing the attribute), FilterInputFieldActions (Expand/Collapse) | `lab/Tooltip`: `asChild` trigger, `disabled`, `openDelay` 400 as Ark |
| `ScrollArea` (+ `Scrollbar`, `Viewport`) | FilterInputField (the expanded multi-row field) | `lab/ScrollArea` (`ScrollAreaScrollbar`, `ScrollAreaViewport` exist). Check `scrollAreaParity` |
| `PopoverContent` | FieldMenuPopover | `lab/Popover` (#1) |
| `Calendar` (+ 8 parts), `DateValue` | DateValueMenu | **Done** (lab Calendar, ISO strings; `calendar-api` rows in MIGRATION) |
| `Alert/AlertTitle` → `OverflowTooltip` → Tooltip | FilterInputErrors | Local title: DS `Text` in lab `OverflowTooltip` (as DS AlertTitle); DS `Alert`, `AlertContent`, `AlertIcon` are clean (I) |

**Ark-free DS leaves the twin imports as is** (all verified clean): `Button` (or lab Button, see below), `Kbd`, `KbdGroup`, `Badge`
(+ `BadgeColor` type), `Text`, `Checkmark`, `Loader`, `Separator` (or lab), `Input/classes`
(`inputVariants`), `AgentGlyph`, `Skeleton` (stories), `icons/*`, `utils/cn`, `utils/testId`,
`utils/mergeRefs`. Default: the lab `Button` / `Separator` where a twin exists (the README lists both), DS
for the rest. lookParity decides if the lab ones differ.

## 4. Kernel additions (behaviors)

- **K1, menu virtual anchor.** `menuPrimitive.ts` `bindPositioner` (around line 1013) picks
  `anchorPoint ?? contextPoint → trigger ?? triggerItem`. Add the option `anchor?: Element | VirtualReference | null`,
  which wins over the trigger (a point still wins over all). Add a lab `DropdownMenu` prop `anchor`.
  `onAnchorHidden` stays element-only (it needs `getClientRects`).
  Without K1 the twin could pass `anchorPoint` at the rect's bottom-left: `bottom-start` lands on the same spot,
  but flip and shift would then measure against a zero-size point. A flipped menu would then cover the chip.
- **K2, popover virtual anchor.** `popoverPrimitive.ts` changes `anchor?: Element | null` to
  `Element | VirtualReference | null` (line 293 already passes it to `autoPosition`, which takes both).
  Add the lab `Popover` prop.
- Mapping in the twin (`hooks/useFilterInputPositioning.ts`): DS `{ placement, gutter, getAnchorRect }` becomes
  `positioning = { placement, gutter }` + `anchor = { getBoundingClientRect: () => getAnchorRect() ?? container rect, contextElement: container }`.
  `contextElement` makes autoUpdate follow the query bar's scroll parents. DS zag had none, so this is a possible
  improvement; parity is checked in a browser.
- Each addition needs a behaviors unit test, `metadata/behaviors.json` regenerated
  (`pnpm --filter @wallarm-org/behaviors build`), and a README line in the step's section.

## 5. Target tree (`lab/FilterInput/`)

```
FilterInput/
  index.ts                         public surface = DS index.ts (D3 renames)
  API.md                           sketch, parts/test ids, behavior notes, named items, migration table
  ANALYTICS_GAPS.md                only if a target stays closed (e.g. the field-menu popover)
  FilterInput.tsx
  FilterInputContext/              FilterInputContext.ts, FilterInputProvider.tsx, index.ts, types.ts,
                                   useFilterInputContext.ts, useFilterInputContextValue.ts
  FilterInputErrors/               FilterInputErrors.tsx, parseFilterInputErrors.ts, index.ts
  FilterInputField/                FilterInputField.tsx, FilterInputFieldActions.tsx, FilterInputSearch.tsx,
                                   ChipsWithGaps.tsx, classes.ts, index.ts, hooks/(3), InsertionGap/(3),
                                   FilterInputChip/(…, context/, model/), FilterInputConnectorChip/(3)
  FilterInputMenu/                 FilterInputMenu.tsx, FilterInputOperatorMenu.tsx, MenuEmptyState.tsx, index.ts,
                                   hooks/(3), FilterInputFieldMenu/(4), FilterInputValueMenu/(11),
                                   FilterInputDateValueMenu/   (existing: FilterInputDateValueMenu.tsx, hooks.ts, utils.ts,
                                                                index.ts, API.md → folded into ../../API.md as a section)
  hooks/                           index.ts, useAutoCleanupDetachedElement.ts, useResizeTracker.ts,
                                   useFloatingRecomputeOn.ts, useFilterInputPositioning.ts,
                                   useFilterInputAutocomplete/(…), useFilterInputExpression/(4), useFilterInputSelection/(…)
  lib/                             index.ts (lab barrel), dom.ts, menuFilterText.ts
  stories/                         FilterInput.stories.tsx, FilterInputChip.stories.tsx, FilterInputComposition.stories.tsx,
                                   FilterInputFieldMenu.stories.tsx, FilterInputOperatorMenu.stories.tsx,
                                   mockFilterInputContext.tsx
  FilterInput.test.tsx             lab-own: API types (typeEquals vs DS props minus D3), lookParity per story,
                                   data-analytics-id passthrough, checkPattern? (none: FilterInput has no APG pattern; the
                                   menus run `menu` only if the input-focused model allows — likely exempt, see R1)
  FilterInput.scenarios.test.tsx   + FilterInputChip / Composition / Editing / FieldMenuGrouping / FieldMenuPopover /
                                   MenuPositioning / ValueSubmenu .scenarios.test.tsx (one per DS e2e file, titles verbatim)
  __tests__/*.ds.test.ts(x)        22 copied DS unit tests (section 8)
  filterTokensFit.test.ts          stays
```

Deleted: `FilterInputMenu/FilterInputDateValueMenu/FilterInputDateValueMenu.stories.tsx`. Its
`FilterInputDateValueMenu.test.tsx` stays as an internal-part test: it already holds the DS
`dateValueMenuUtils.test.ts` cases. Its `API.md` content moves into `FilterInput/API.md → Date value menu`.

## 6. Rewiring table (import → twin import)

| DS import (in copied files) | Twin import |
| --- | --- |
| `'../FilterInputField/FilterInputChip'` / `'../../FilterInputField/FilterInputChip'` (SEGMENT_VARIANT, ChipSegment) | `…/FilterInputField/FilterInputChip/segmentVariant` (value) and `…/FilterInputChip/FilterInputChip` (type) |
| `'../lib'`, `'../../lib'`, `'../../../lib'` | lab `lib` barrel (re-exports DS leaves + lab `dom`, `menuFilterText`) |
| `'../lib/<leaf>'` (applyKnownFieldHelpers, constants, fields, validation, serializeExpression, parseExpression, statusCode, buildValueMenuSections, buildFieldMenuSections, collapseValuesToLabels, applyFieldValueTransforms) | `components/FilterInput/lib/<leaf>` |
| `'../lib/menuFilterText'`, `'../lib/dom'` | lab `lib/…` |
| `'../types'` | `components/FilterInput/types` |
| `'../../DropdownMenu'`, `'../../../DropdownMenu/DropdownMenuTrigger'` | `lab/DropdownMenu` |
| `'../../Tooltip'`, `'../../Tooltip/Tooltip*'` | `lab/Tooltip` |
| `'../../ScrollArea'` | `lab/ScrollArea` |
| `'../../../Popover'` + `@ark-ui/react` Popover | `lab/Popover` |
| `'../../../Calendar'` | `lab/Calendar` (done) |
| `'../../Alert/AlertTitle'` | local title (lab `OverflowTooltip` + DS `Text`) |
| `'../../Alert/{Alert,AlertContent,AlertIcon}'`, `Kbd`, `Badge`, `Text`, `Checkmark`, `Loader`, `Input/classes`, `icons/*`, `utils/*` | `components/…` (unchanged, clean) |
| `'../../Button'`, `'../../Separator'` | `lab/Button`, `lab/Separator` (default; DS if lookParity disagrees) |
| `@ark-ui/react/checkbox` `CheckboxCheckedState` | `lab/Checkbox` |
| `hooks/useFilterInputExpression/expression`, `useFilterInputSelection/lib/{constants,dom}` | `components/FilterInput/…` |
| `FilterInputDateValueMenu/constants` | `components/FilterInput/…/constants` (as today) |

Lab DropdownMenu call-site changes in each menu:
- `onRequestDismiss={keepOpenOnMenuHandoff}` becomes `onOpenChange={(open, d) => { vetoMenuHandoff(open, d); if (!d.cancelled) onOpenChange?.(open) }}`.
  Write it as a named handler, not inline (stories rule; also readable).
- `highlightedValue` / `onHighlightChange({ highlightedValue })` become `highlightedValue={value ?? null}` / `onHighlightChange(value)`.
  The `null` semantics differ (controlled-empty in lab), so `useKeyboardNav`'s `-1` maps to `null`.
- `positioning={getAnchorRect-shape}` becomes `positioning` + `anchor` (K1).

## 7. Known risk areas

- **R1: focus while a menu is open (highest).** The lab `menu` focuses its content on open (APG). DS's
  Ark menu does the same, and FilterInput fights it in two ways: a document `focusin` handler in
  `useFocusManagement` sends focus back to the input or segment input, and `useKeyboardNav` intercepts arrows,
  Enter and Escape at the window capture phase. In the lab, focus leaving the content can be read as
  `focus-out` and close the menu. Every menu therefore needs the veto: cancel `focus-out` / `outside-press`
  whose target is inside the query bar (`QUERY_BAR_SELECTOR`) or `[data-filter-input-menu]`, extending #2.
  Kernel typeahead runs only while the content has focus, so the redirect must win before a printable key
  lands. Measure the DS sequence first (Task 0: `document.activeElement` after open, after an arrow, after typing,
  on field → operator → value hand-off, in the date menu, where FM9 says the lab focuses `Today`).
  Expected outcome: a lab DropdownMenu `initialFocus`-like opt-out (kernel menu option `focusOnOpen: false`),
  if the redirect flickers or loses a keystroke.
- **R2: hand-off between chained menus** (`keepOpenOnMenuHandoff`). DS works around the zag 1.43.1
  layer-stack bug. The kernel layer stack has no "dismiss from the layer below" event, so most of the bug
  disappears. The veto still covers the field-menu popover (it sits between menus) and the
  ConnectorChip menu. Tab: the lab default `tab: 'close'` closes the menu where Ark traps it; FilterInput's
  Tab flow (`Should focus the input via Tab key`, `Should be keyboard navigable through entire flow`)
  needs `tab='trap'` or the input-focus model. Pin it with the scenarios.
- **R3: highlight ownership.** DS drives the highlight from `useKeyboardNav` (`activeIndex`, controlled
  `highlightedValue`) and accepts Ark's `onHighlightChange` from pointer hovers, with
  `suppressHighlightRef` around Cmd+Arrow multi-select. The lab reports `item-hover` / `list-navigation`
  and scrolls a controlled highlight into view (R98). DS also scrolls with `scrollIntoView` in rAF;
  doing both is harmless (`nearest`). Scenario: "keyboard navigation is not hijacked by a resting pointer
  during scroll" (browser).
- **R4: inline chip edit.** `ChipSearchInput`, `useSegmentEditKeyboard`, `useChipEditing`, `applyEditCaret`
  and `useSizerWidth` are plain DOM and copy 1:1. The risk is only the menu interplay (R1) while a segment
  input has focus, and the Tooltip `disabled` toggle on the attribute segment while editing
  (lab reason `'disabled'` closes it with no event, matching Ark).
- **R5: positioning.** `getAnchorRect` is re-read on every compute, and the DS comments say zag captured it
  once, hence `anchorStateRef`. The kernel calls `getBoundingClientRect` on each compute too, so the
  reference reads state through a ref written in an effect (not in render). The DS recompute pokes
  (`useFloatingRecomputeOn`: `window` `resize`) still reach floating-ui `autoUpdate`. `MENU_CHIP_GUTTER_OFFSET`
  stays in the rect, not in `gutter`. Browser scenarios: Backspace repositioning, the popover to the right,
  row realignment and scroll-follow.
- **R6: React Compiler.** 13 render-time `ref.current =` writes (useMenuPositioning, useFilterInputSelection,
  DateValueMenu hooks (done), useValueMenuState, FilterInputFieldMenu, NestedValueMenu, useKeyboardNav,
  useNestedValueMenuState) move to `useLayoutEffect` or effect-event style. The "latest callback" refs
  (`stateRef` in useKeyboardNav) are read only in listeners, which is fine. Run `pnpm compiler:audit`
  (the lab must stay at 0 bailouts).
- **R7: story pairing.** Duplicate story names across DS files (D6). Without the script fix, lookParity and
  lab:a11y compare the wrong stories without saying so.
- **R8: the coverage gate turns on with `index.ts`.** `coverage.test.ts` ignores a folder with no `index.ts`,
  and `finds the twins` asserts `not.toContain('FilterInput')`. Add `index.ts` and flip that assert **last**,
  in the integration task, once all 76 scenarios (or their `browser` exemptions) exist.
- **R9: conventions gate** (D3): `error?:` on any lab source line fails `conventions.test.ts`.
- **R10: noArk through DS imports.** Every `I` import must stay a leaf (never `lib/index.ts`, never
  `FilterInputField/FilterInputChip/index.ts`). `noArk.test.ts` catches a slip with the full chain.

## 8. Tests

### Unit (35 DS files)

Stay in DS (subject imported unchanged, D5), 13 files: `applyFieldValueTransforms`, `applyKnownFieldHelpers`,
`buildFieldMenuSections`, `buildValueMenuSections`, `collapseValuesToLabels`, `constants`,
`dateConstants`, `expression`, `fields`, `findOptionByValue` (subject `lib/fields.ts`), `parseExpression`,
`serializeExpression`, `statusCodeSuggestions`.

Copied as `__tests__/<name>.ds.test.ts(x)` (header: `// The DS oracle: components/FilterInput/__tests__/<file>, run on the lab twin; only imports change.`), 22 files:
`FilterInput.test.tsx` (64 cases, 1.5k lines), `FilterInputChip.test.tsx` (26), `FilterInputFieldMenu.test.tsx` (20),
`FilterInputOperatorMenu.test.tsx` (17), `FilterInput.passthrough.test.tsx` (7), `FilterInputErrors.test.tsx` (5),
`EditingContext.test.tsx` (9), `Segment.test.tsx` (9), `ValueMenuItemIcon.test.tsx` (3), `useBlurCommit.test.ts` (8),
`useFilterInputExpression.test.ts` (26), `useSizerWidth.test.ts` (3), `useValueMenuDisplayValues.test.ts` (9),
`buildChips.test.ts` (36), `applyExternalErrors.test.ts` (6), `parseFilterInputErrors.test.ts` (15),
`deriveAutocompleteValues.test.ts` (18), `valueCommitHelpers.test.ts` (52), `menuFilterText.test.ts` (14),
`valueOptionSearchText.test.ts` (4), `keepOpenOnMenuHandoff.test.ts` (3, **rewritten** for `vetoMenuHandoff`, documented in its header),
`dateValueMenuUtils.test.ts` (8, already folded into `FilterInputDateValueMenu.test.tsx`; no new file).

Watch-outs: tests that query `role=menuitem` (FilterInput.test 8, FieldMenu 1, OperatorMenu 6,
ValueMenuItemIcon 1) see the same role on the lab. `FilterInput.passthrough` asserts `data-slot` values
(`filter-input`, `filter-input-condition-chip`); keep those slots. ValueMenuItemIcon renders DS
`DropdownMenu` around a DS item; the import moves to lab. No test uses `data-scope` / `data-part`.

### Scenarios (8 e2e files → 8 `*.scenarios.test.tsx`, 76 titles verbatim)

| e2e file | scenarios | visual (not ported) | likely `browser` exemptions (`scripts/lab-a11y/scenarios.ts`) |
| --- | --- | --- | --- |
| FilterInput.e2e.ts | 22 | 3 | "Should cap the paired chip width when the value is very long", "reveals and removes the left chip via its × when a sibling follows" |
| FilterInputChip.e2e.ts | 5 | 15 | — |
| FilterInputComposition.e2e.ts | 19 | 0 | — |
| FilterInputEditing.e2e.ts | 8 | 0 | — |
| FilterInputFieldMenuGrouping.e2e.ts | 5 | 1 | — |
| FilterInputFieldMenuPopover.e2e.ts | 11 | 0 | "opens the popover to the right of the field menu", "realigns to the newly highlighted row when moving between described fields", "follows the row under the cursor when the list scrolls beneath it", "keyboard navigation is not hijacked by a resting pointer during scroll" |
| FilterInputMenuPositioning.e2e.ts | 1 | 0 | "Should reposition dropdown to follow the input when a chip is removed via Backspace" |
| FilterInputValueSubmenu.e2e.ts | 5 | 2 | — |
| **total** | **76** | **21** | ~7 |

Visual tests become `lookParity` rows against the same DS stories (FilterInput.test.tsx).

### The 4 independent chunks

Each chunk owns disjoint files, needs only the built twin (Tasks 1–4 below), and adds its scenarios
before `index.ts` exists, so the coverage gate stays off until integration.

| Chunk | e2e → scenarios files | Unit `.ds.test` files | Size |
| --- | --- | --- | --- |
| **A: root and chips** | FilterInput (22), FilterInputChip (5) | FilterInputChip, Segment, EditingContext, useSizerWidth, FilterInput.passthrough, FilterInputErrors, parseFilterInputErrors, applyExternalErrors | 27 sc, 8 files |
| **B: build/edit flows** | FilterInputComposition (19), FilterInputEditing (8), FilterInputMenuPositioning (1) | FilterInput.test (64 cases), useBlurCommit | 28 sc, 2 files (the biggest single file) |
| **C: menus** | FilterInputFieldMenuGrouping (5), FilterInputFieldMenuPopover (11), FilterInputValueSubmenu (5) | FilterInputFieldMenu, FilterInputOperatorMenu, ValueMenuItemIcon, useValueMenuDisplayValues, valueOptionSearchText, menuFilterText, keepOpenOnMenuHandoff (rewrite) | 21 sc, 7 files |
| **D: expression model and lookParity** | — | useFilterInputExpression, buildChips, deriveAutocompleteValues, valueCommitHelpers; plus lab-own `FilterInput.test.tsx` (typeEquals, lookParity for all 5 story files, analytics) | 4 files + lab test |

Each chunk adds the `BROWSER_SCENARIOS` entries and `SCENARIO_EXEMPTIONS` (`why: 'browser'`) for its own titles.
The `coverage.test.ts` check "lab:a11y runs the scenarios exempt as browser" must stay consistent, so the
exemptions land together with the entries.

## 9. Stories

- 5 lab story files under `lab/FilterInput/stories/`, titled `Behaviors/Components/FilterInput/<Sub>`
  (`FilterInput`, `FilterInputChip`, `Composition`, `FilterInputFieldMenu`, `FilterInputOperatorMenu`), with the
  **same export names** as DS, each rendering the lab twin above the DS one (lab convention).
- Rules: no wrapper components, no inline JSX arrow callbacks (named handlers before `return`), overlays
  closed by default (DS `FilterInputFieldMenu`/`OperatorMenu` stories with `open` default `true` start
  closed in lab and get a trigger; the e2e/scenarios open them), no figma URLs, `data-testid` on roots.
- Fold the removed `FilterInputDateValueMenu` story: add `DateField` and `DateRangeField` stories to
  `lab/…/stories/FilterInput.stories.tsx` (a `type: 'date'` field, from `backendFieldsFixture` or Composition's date field;
  one preset `between` chip for the range). Their cases are already pinned by `FilterInputDateValueMenu.test.tsx`.
  The new names have no DS pair, so look parity skips them. That is fine.
- Script fix (R7): `scripts/lab-a11y.ts → storyPairs` and the scenario `goto` also match the story file
  basename (`…/stories/FilterInputChip.stories.tsx` ↔ `components/FilterInput/stories/FilterInputChip.stories.tsx`)
  when the twin has several story files. Add a unit test next to `scripts/e2eScenarios.test.ts`.

## 10. Build order

0. **Task 0: Ark measurements** (`docs/superpowers/specs/2026-12-09-filterinput-ark-measurements.md`),
   playwright-core against DS stories (per memory: Playwright MCP may not connect): focus trail (R1), Tab
   behavior with a menu open (R2), highlight versus pointer (R3), menu rect and flip near edges (R5), popover
   placement. These are the oracle numbers the twin is checked against.
1. **K1 + K2** in behaviors, with tests and regenerated metadata.
2. **Copy-and-rewire pass**: lib barrel/dom/menuFilterText, context, hooks (no UI yet).
   Gate: `npx rstest run src/lab/noArk.test.ts`, `pnpm typecheck` (tsconfig.lab).
3. **UI pass**: field and chips (lab Tooltip, ScrollArea), menus (lab DropdownMenu + veto + anchor),
   FieldMenuPopover (lab Popover), Errors, root `FilterInput.tsx`. The date menu plugs in as is
   (its `positioning` gets the K1 anchor). Drop its standalone story.
4. **Stories** (section 9) + the lab-a11y pairing fix.
5. **Chunks A–D in parallel** (section 8).
6. **Integration**: `index.ts`; flip `coverage.test.ts` (`toContain('FilterInput')`); `API.md` (date menu folded in);
   `MIGRATION.md → filter-input-api` (D3 rows; the existing `calendar-api` FilterInput row updated to say the move
   is done); README (Widgets table row "FilterInput | none of its own: lab DropdownMenu, Popover, Tooltip,
   ScrollArea, Calendar, OverflowTooltip | menu | components/FilterInput (Ark)"; replace the "first FilterInput
   piece" lines and the R342 backlog wording); `agentViewExemptions` if needed.
   Run `npx rstest run src/lab`, `pnpm compiler:audit`, `pnpm typecheck`. Do not run e2e or `pnpm test`.
   `lab:a11y` runs when the user starts `storybook:lab`.
   Note: `docs/superpowers/` is gitignored, so add new plans and specs with `git add -f` when committing.
