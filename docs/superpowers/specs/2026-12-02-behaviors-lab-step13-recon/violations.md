# Step 13 recon: older lab components vs API_CONVENTIONS.md

Repo: `packages/design-system/src/lab` (paths below relative to it unless they start with
`behaviors/` = `packages/behaviors/src/`). Read-only recon, 2026-12-02, branch
`ispashkov/feat-behaviors` @ a713e5c1.

Consumer counts: grep over 2175 consumer files that import `@wallarm-org/design-system` under
`~/Projects/wallarm` (worktree copies `rules-frontend-wt`, `wallarm-cloud-console-agl-155`,
`node-wt`, `api-specs-AGL-249`, plus `node_modules`, `dist`, `build`, `.claude` excluded; core-frontend
782, cloud-console 493, agentic-layer 288, sessions-api 164, rules-frontend 104, deployment-mgmt
90, discovery 74, security-testing-ui 50, flow-mgmt 37, ip-acl 33, core-auth 29, ip-lists 23).
Counts are single-line regex hits (`<X ... prop` on one line), so attribute counts are lower bounds
where JSX wraps; `core-frontend/packages/{ip-acl,rules-lib}` are copies of `ip-acl-frontend` /
`rules-frontend` and double-count. Where API_CONVENTIONS already measured a number, it is quoted.

Codemod column: **C** = migrator can rewrite, **R** = report only, **C/R** = rewrite the simple
shapes, report the rest, **—** = no consumer action (lab-only / additive).

---

## 0. Cross-cutting findings (read first)

### X1. The ledger has no entry for any older component (structural)

`MIGRATION.md` has `<component>-api` sections only for step 9b-12 twins (progress, avatar,
hover-card, pagination, stepper, otp-input, scroll-area, dialog, drawer, search-modal, toast,
tour, date-*, calendar, format-date-time, image-cropper). The 22 older twins each carry a
"Migration (today → lab)" table in their `API.md`, but none is in the ledger, and the §15 rule ids
(`lab-callback-value-first`, `error-to-invalid`, `slider-commit`, `number-input-value`,
`select-search-input-onvaluechange`, `dropdown-menu-modal-removed`, `details-type-names`) have no
section either. The standing instruction is one id per component (`<component>-api`).

- Proposed ruling: the §15 rule ids become **shared codemod transforms** (named helpers inside the
  migrator), not ledger ids; each component's `<component>-api` entry lists which transforms it
  runs. Update `API_CONVENTIONS.md` §15 (table + naming paragraph) to say so.
- New sections to write: `accordion-api`, `checkbox-api` (Checkbox + CheckboxGroup), `switch-api`,
  `radio-group-api`, `segmented-control-api`, `segmented-tabs-api`, `tabs-api`, `tooltip-api`,
  `popover-api` (absorbs the "Existing lab overlays" paragraph), `overflow-tooltip-api`
  (report-only), `dropdown-menu-api`, `select-api` (Select + FilterCascade + SelectSearchInput),
  `tree-api` (TreeView → Tree), `slider-api`, `number-input-api`, `input-api`, `textarea-api`,
  `password-input-api`, `file-upload-api`, `field-api`. New widgets with no DS counterpart
  (Listbox, ToggleGroup, Toolbar, Canvas) need none.

### X2. Kernel reason synonyms (§4 "never a component-private synonym")

| Kernel today | File | Target | Who sees it |
| --- | --- | --- | --- |
| `item-select` | `behaviors/primitives/menu/menuPrimitive.ts:23`, `select/selectPrimitive.ts:38`; lab `DropdownMenu/DropdownMenuRadioGroup.tsx:6` | `item-press` (every other primitive, incl. Popover, Calendar, SearchModal, Tree, Tabs) | DropdownMenu, Select |
| `clear` | `select/selectPrimitive.ts:46,768` | `clear-press` (Calendar, DateInput, Command, SearchModal) | Select |
| `apply`, `cancel` | `select/selectPrimitive.ts:44-45,763-764,1213` | `action-press` (Calendar's Apply closes with it; Popover, Tour) | Select |
| `key` | `slider/sliderPrimitive.ts:18,328-329` | `step-key` (NumberInput, DateInput, Calendar) | Slider |
| `escape-key` | `canvas/canvasPrimitive.ts:33` | `escape` (F13) | Canvas |
| `remove` | `fileInput/fileInputPrimitive.ts:19` | `remove-press` (new kernel word, shared with the Select tag close, X3) | FileUpload (once F8 exposes details) |
| `rangeOverflow` / `rangeUnderflow` | `numberInput/numberInputPrimitive.ts:41` | `range-overflow` / `range-underflow` (kebab like every reason) | NumberInput `onValueInvalid` |

Kernel-wide decision (§4 last sentence), free: no DS consumer reads a reason today (DS callbacks
carry Ark details with no reason). Update the §4 vocabulary list with `remove-press`,
`input-commit`, `trigger-key`, `track-press`, `range-overflow`, `range-underflow`.

### X3. `imperative` sent for user actions (defects, §4 "lists exactly the reasons")

| Where | Today | Target | Kernel change |
| --- | --- | --- | --- |
| `Select/SelectInputTags.tsx:30-33` (tag close button) | `api.setValue(…, 'imperative', event)` | `remove-press` | add `remove-press` to `SelectReason` |
| `behaviors/primitives/slider/sliderPrimitive.ts:273-276` `setThumbValue` (SliderInput commit, mark click) | `'imperative'` | `input-commit` from `SliderInput`, `track-press` from a mark | `setThumbValue(index, value, reason, event)`; add both to `SliderReason` |
| `behaviors/primitives/tree/treePrimitive.ts:503,506` (ArrowRight / ArrowLeft open / close) via `behaviors/behaviors/disclosure.ts:63-64` | `'imperative'` | `trigger-key` (Menu / Select spelling) | `disclosure.open/close(item, event, reason = 'imperative')`; `TreeExpandReason = 'trigger-press' \| 'trigger-key' \| 'imperative'` |

Each needs a test that fails without it (assert `details.reason`).

### X4. Reason unions that claim `imperative` with no public sender (F12)

After X3, narrow at the lab boundary (one typed cast per callback, as Popover / Calendar do):
Tooltip (`TooltipReason`: the lab's own `imperative` close is unreported, `Tooltip/API.md`
SuppressTooltips row), DropdownMenu open + highlight, Select open + value + highlight, Slider,
Tree expanded, NumberInput (no public api), Canvas edges / selection (+ `MoveReason`,
`ViewportReason` audit). Checkbox, Switch, RadioGroup, SegmentedControl, Tabs, Listbox,
ToggleGroup, Accordion already send no `imperative`.

### X5. `onHighlight` details carry no `reason` and no keyed type (§2, §4)

`behaviors/kernel/types.ts:17` `ListHighlightDetails = { index, event? }`, used by
`Listbox/Listbox.tsx:77`, `Tree/Tree.tsx:84`, `Select/Select.tsx:71`. §2: notification callbacks get
`(value, { reason, event?, ...extra })`. Kernel: add `reason` (`'keyboard' | 'imperative'` for a
controlled `highlightedValue`, `'filter'` on Select). Lab: export keyed aliases
`ListboxHighlightDetails`, `TreeHighlightDetails`, `SelectHighlightDetails` (+ `…Reason`); this
frees `SelectHighlightDetails`, today taken by the cancelable `onHighlightChange` (see SEL1).
Additive (an extra key), lab-only names: no migration.

### X6. Action callbacks with no details (§2 "Action handlers get `(details)` with at least `event`")

`onLoadMore?: () => void` (`Listbox/Listbox.tsx:95`, `Tree/Tree.tsx:99`, `Select/Select.tsx:123`),
`SelectSearchInput onClear?: () => void` (`Select/SelectSearchInput.tsx:20`, see SEL4),
DropdownMenu item `onSelect?: () => void` (F8). Target `onLoadMore(details: { reason:
'keyboard' | 'scroll' | 'retry-press'; event? })`. Extra argument: non-breaking, no migration.

### X7. Missing `<Component><Part>Props` exports (§13)

Additive, no migration. DropdownMenu (`DropdownMenu/index.ts:11,16-18,20-24,33`): Content, Footer,
Group, Input (its `DropdownMenuInputProps` is not even `export`ed from the file), ItemContent,
ItemDescription, ItemIcon, ItemIndicator, ItemText, Shortcut. Select (`Select/index.ts:14,17,21-23,41,43-44`):
ButtonTagValue, Content, Group, GroupLabel, Header, OptionDescription, OptionIndicator, OptionText.
Field (`Field/index.ts:1-5,20`): Content, Group, Separator, Set, Title, Indicator. ToggleGroup:
`ToggleGroupVariant` / `ToggleGroupSize` / `ToggleGroupColor` exist in `ToggleGroupContext.ts` but
are not in `ToggleGroup/index.ts`.

### X8. Highlight triad (§1, Select + DropdownMenu)

`highlightedValue` with `null` = uncontrolled (`Select/Select.tsx:62-63`,
`DropdownMenu/DropdownMenu.tsx:30-31`) and no `defaultHighlightedValue`: breaks "`undefined` means
uncontrolled; nothing selected is `null`" and the triad. Target: `highlightedValue?: string | null`
(`null` = controlled, nothing highlighted), `defaultHighlightedValue?: string | null`, callback
name kept `onHighlightChange` (Ark / DS name, both lab overlays agree; renaming to
`onHighlightedValueChange` is rename-only churn, §0.2). Kernel: menu and select primitives must
treat a `null` option as controlled. Consumers: 6 `highlightedValue` / 3 files (rules-lib
`StepMenu` ×3 copies) pass `highlightedId` that can be `null` → report (semantics change). DS
Select's `defaultHighlightedValue` (dropped in the lab today, `Select/API.md:235`) comes back: 0
consumer uses.

---

## 1. Accordion (`accordion-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | §4 (F3) | `Accordion/Accordion.tsx:14`, `index.ts:10` | `AccordionChangeDetails` → `AccordionValueChangeDetails` + `AccordionValueChangeReason = 'trigger-press'` | — | `AccordionValueChangeDetails` imported 3 files (sessions-api statistics-panel, agentic-layer reasoning/tool) | name restored = DS name, removes a break | — |
| A2 | §2 (F1) | `Accordion.tsx:33,42` | DS Ark `onValueChange({ value })` → `(value, details)` | — | 16 `<Accordion` / 14 files; 3 files type the param as `AccordionValueChangeDetails` | rewrite inline `({ value }) =>` / `d => d.value` | C/R |
| A3 | §6 | `Accordion.tsx:29-31` | single `value` / `defaultValue` DS `string[]` → `string \| null` (`multiple` keeps `string[]`) | — | same 16; `d.value.includes(ITEM)` in agentic `tool.tsx:64` | single: `['x']` literal → `'x'`, `[]` → `null`; `.includes(x)` on the value → `=== x` only when provably single; else report | C/R |
| A4 | ledger | `Accordion/API.md:93-19` | `AccordionTrigger` loses `disabled` / `value`, heading wrapper, `data-part` CSS | — | — | report `disabled` on `AccordionTrigger` | R |

## 2. Checkbox, CheckboxGroup (`checkbox-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | §4 (F3) | `Checkbox/Checkbox.tsx:11`, `CheckboxGroup.tsx:10` | `CheckboxChangeDetails` → `CheckboxCheckedChangeDetails` + `…Reason = 'press' \| 'reset'`; `CheckboxGroupChangeDetails` → `CheckboxGroupValueChangeDetails` + `…Reason = 'item-press' \| 'reset'` | — | 0 (lab-only names) | — | — |
| C2 | §2 (F1) | `Checkbox.tsx:22`, `CheckboxGroup.tsx:19` | Ark `onCheckedChange({ checked })` → `(checked, details)`; group `onValueChange(value)` → `(value, details)` (extra arg) | — | 51 `<Checkbox` / 46 files, 7 `<CheckboxGroup`; 68 `onCheckedChange` (§2 count) | rewrite inline `({ checked })`; report named | C/R |
| C3 | §10 (F10) | `CheckboxGroup.tsx:12-27`; `Checkbox/API.md:44` says `readOnly` gone | add `required`, `readOnly`, `form` on the group (reverse the API.md "gone") | `behaviors/primitives/checkbox/checkboxPrimitive.ts:185` `CheckboxGroupOptions` has no `readOnly` / `required` / `form` → add | DS group had `readOnly` | — (additive; the DS `readOnly` now keeps working instead of being dropped) | — |
| C4 | ledger | `Checkbox/API.md:35-39` | `ids`, label `asChild` removed; `ref` → `<input>`; `maxSelectedValues` gone | — | `ids=` on checkboxes: core-frontend `DestinationEventsMasterCheckbox.tsx:34`, `DestinationEventSelectCell.tsx:37` | report `ids`, `asChild`, `ref` typed `HTMLLabelElement` | R |

## 3. Switch (`switch-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | §4 (F3) | `Switch/Switch.tsx:9` | `SwitchChangeDetails` → `SwitchCheckedChangeDetails` + `…Reason = 'press' \| 'reset'` | — | 0 | — | — |
| S2 | §2 (F1) | `Switch.tsx:20` | Ark `({ checked })` → `(checked, details)` | — | 53 `<Switch` / 45 files | as C2 | C/R |
| S3 | §8 ledger, **not in any backlog** | `Switch/API.md:282,286` | `SwitchControl` → `SwitchIndicator`; `SwitchContext` / `SwitchContextValue` / `a11yMode` removed (`variant='icons'` on the indicator) | — | **`<SwitchControl` 53 / 45 files** (109 mentions / 50 files with imports); `a11yMode` 0; `SwitchContext` (inside the 109) | rename import + JSX `SwitchControl` → `SwitchIndicator`; report `SwitchContext` | C |
| S4 | §11 note | `Switch/API.md:292` | the indicator keeps test-id slot `--control` (e2e survives), unlike Stepper which renamed slots with parts | — | e2e locators `--control` | keep; record the ruling in `switch-api` | — |
| S5 | ledger | `Switch/API.md:281-285` | `ids`, `label`, `dir`, `getRootNode`, label `asChild` gone; `ref` → `<input>` | — | — | report | R |

## 4. RadioGroup (`radio-group-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | §4 (F3) | `RadioGroup/RadioGroup.tsx:10` | `RadioGroupChangeDetails` → `RadioGroupValueChangeDetails` + `…Reason = 'item-press' \| 'list-navigation' \| 'reset'` | — | 0 | — | — |
| R2 | §2 (F1) | `RadioGroup.tsx:19` | Ark `({ value })` → `(value, details)` | — | (in the 17 `<Radio` files) | as A2 | C/R |
| R3 | §10 (F10) | `RadioGroup.tsx:12-31`; `RadioGroup/API.md:166-167` says `readOnly` gone, `form` per item | add `readOnly`, `form` on the root | `behaviors/primitives/radioGroup/radioGroupPrimitive.ts:19-23` has no `readOnly` / `form` → add | — | DS `readOnly` / `form` keep working | — |
| R4 | §8 ledger, **not in any backlog** | `RadioGroup/API.md:171-178` | `Radio` → `RadioGroupItem`; `RadioIndicator` / `RadioLabel` / `RadioDescription` → `RadioGroup…`; item `invalid`, `asChild` gone; `ref` → `<input>` | — | `<Radio` 17 / 11 files; parts 45 / 11 files | rename imports + JSX; report item `invalid` / `asChild` | C/R |

## 5. SegmentedControl (`segmented-control-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SC1 | §5, **missed by F1-F13** | `SegmentedControl/API.md:192` | DS root `onChange(value)` → `onValueChange(value, details)` | — | 50 `<SegmentedControl` / 47 files (the 75 one-line `<Tabs\|SegmentedTabs\|SegmentedControl … onChange=` hits are mostly these three) | rename attribute; the handler already takes the bare value | C |
| SC2 | §4 (F3) | `SegmentedControl.tsx:19` | `SegmentedControlChangeDetails` (= `RadioGroupReason`) → `SegmentedControlValueChangeDetails` + `…Reason` | — | 0 | — | — |
| SC3 | §10 (F10) | `SegmentedControl.tsx:21-35` | add `invalid`, `required`, `readOnly`, `form` | radioGroup `readOnly` / `form` (R3) | — | — | — |
| SC4 | ledger | `SegmentedControl/API.md:196-198` | item `ref` → `<input>`, `onKeyDown` on the input | — | — | report | R |

## 6. SegmentedTabs (`segmented-tabs-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ST1 | §5, **missed by F1-F13** | `SegmentedTabs/API.md:213` | `onChange(value)` → `onValueChange(value, details)` | — | 37 `<SegmentedTabs` / 37 files | rename attribute | C |
| ST2 | §4 (F3) | `SegmentedTabs/SegmentedTabs.tsx:5` | `SegmentedTabsChangeDetails` → `SegmentedTabsValueChangeDetails` / `…Reason` (aliases of the Tabs ones) | — | 0 | — | — |
| ST3 | behavior parity, **API.md claim wrong** | `SegmentedTabs/API.md:215` | `lazyMount` / `unmountOnExit` removed; but agentic `AgentDrawer.tsx:245-246` passes `unmountOnExit={false}` (panels stay mounted): the lab cannot do that today | add `keepMounted?: boolean` on `TabsContent` / `SegmentedTabsContent` (additive; Base UI name), shared with Tabs | 1 `unmountOnExit={false}`; `lazyMount` 1 | delete `lazyMount` and `unmountOnExit` (true); `unmountOnExit={false}` → `keepMounted` on each content (report if contents are not static) | C/R |

## 7. Tabs (`tabs-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | §5, **missed by F1-F13** | `Tabs/API.md:301` | `onChange(value)` → `onValueChange(value, details)` | — | 33 `<Tabs` / 24 files (e.g. core-frontend `UserDetailDrawer.tsx:122` `onChange={setActiveTab}`) | rename attribute | C |
| T2 | §4 (F3) | `Tabs/Tabs.tsx:9` | `TabsChangeDetails` → `TabsValueChangeDetails` + `TabsValueChangeReason = 'item-press' \| 'list-navigation'` | — | 0 | — | — |
| T3 | ledger, **API.md claim wrong** | `Tabs/API.md:303` ("no consumer passes either") | `lazyMount` removed | (ST3 `keepMounted`) | `<Tabs … lazyMount` in agentic `CaseBody.tsx:197`, `RunDrawerBody.tsx:107`, `ArtifactView.tsx:433` | delete `lazyMount` (equals the lab default) | C |
| T4 | ledger | `Tabs/API.md:313-324` | `TabsList data-testid` lands on the inner tablist; parent CSS on `data-part` | — | DS-internal 3 call sites (listed in API.md) | at the swap | — |

## 8. Tooltip (`tooltip-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TT1 | §4 (F3, F12) | `Tooltip/Tooltip.tsx:7` | `TooltipChangeDetails` → `TooltipOpenChangeDetails` + `TooltipOpenChangeReason` = kernel minus `imperative` (unreported, API.md) | — | 0 (DS exports none) | — | — |
| TT2 | §11 ledger | `Tooltip/API.md:377` | `ids={{ trigger }}` removed | — | core-frontend `NotificationsInbox.tsx:19-20` (Popover + Tooltip pair), agentic `AgentCard.tsx:72` | nest triggers with `asChild`; report each `ids` | R |
| TT3 | §2 | `Tooltip.tsx:14` | DS `onOpenChange(open)` → `(open, details)` | — | — | extra arg | — |

## 9. Popover (`popover-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | §4 | `Popover/Popover.tsx:12-13`, `index.ts:4` | drop the deprecated `PopoverChangeDetails` alias ("kept for one step", step 11) | — | 0 | — | — |
| P2 | §11 ledger | `Popover/API.md:151` | `ids` removed | — | `NotificationsInbox.tsx:19` | report | R |
| P3 | ledger | `MIGRATION.md:396-405` | move the "Existing lab overlays" paragraph into `popover-api` / `tooltip-api` / `select-api` / `dropdown-menu-api` | — | — | — | — |

## 10. OverflowTooltip (`overflow-tooltip-api`, report-only)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OT1 | §7, §11 (additive, defer) | `OverflowTooltip/OverflowTooltip.tsx:5-9` | an overlay root with no `open` / `defaultOpen` / `onOpenChange`, no `openDelay` / `closeDelay`, no `TestableProps` | — | 39 / 32 files, none pass those | — | — |
| OT2 | ledger | `OverflowTooltip/API.md:55` | Ark Tooltip underneath → lab Tooltip (nesting with Ark overlays) | — | — | none | R |

## 11. DropdownMenu (`dropdown-menu-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DM1 | §4 (F3) | `DropdownMenu/DropdownMenu.tsx:12-13`, `DropdownMenuRadioGroup.tsx:6` | `DropdownMenuChangeDetails` → `DropdownMenuOpenChangeDetails` / `…Reason`; `DropdownMenuHighlightDetails` → `DropdownMenuHighlightChangeDetails` / `…Reason`; `DropdownMenuRadioGroupChangeDetails` → `DropdownMenuRadioGroupValueChangeDetails` / `…Reason` | — | 0 | — | — |
| DM2 | §4 (X2, F12) | `behaviors/primitives/menu/menuPrimitive.ts:19-34` | `item-select` → `item-press`; narrow `imperative` out of open and highlight unions | rename in the menu primitive | 0 | — | — |
| DM3 | §7 (F7) | `DropdownMenu.tsx:21-25` | `modal` (dead) removed | — | 0 `<DropdownMenu … modal` | delete attribute | C |
| DM4 | §2, **missed by F1-F13** (F1 lists value roots only) | `DropdownMenu.tsx:33`; DS `components/DropdownMenu/DropdownMenu.tsx:19` | DS `onHighlightChange(details: Menu.HighlightChangeDetails)` → `(value, details)` | — | 3 (rules-lib `StepMenu` ×3 copies: `d => d.highlightedValue && onHighlight(d.highlightedValue)`) | inline arrow reading only `.highlightedValue` → `value =>` | C/R |
| DM5 | §2, **missed by F1-F13** | `DropdownMenuRadioGroup.tsx:18`; DS `…RadioGroup.tsx:9` | DS `onValueChange({ value })` → `(value, details)` | — | 5 / 4 files: 2 inline `({ value })` (agentic `ArtifactView.tsx:134`, `UploadDialog.tsx:142`), 3 named (core-frontend `SidebarModeSubmenu.tsx:64`, `AppearanceSubmenu.tsx:85,101`) | rewrite inline; report named | C/R |
| DM6 | §1 (F9) | `DropdownMenuRadioGroup.tsx:13-18`, `DropdownMenuCheckboxItem.tsx:16` | radio group `defaultValue` + `string \| null`; checkbox item `checked` optional + `defaultChecked` | — | — | additive | — |
| DM7 | §2 (F8) | `DropdownMenuItem.tsx:16`, `DropdownMenuCheckboxItem.tsx:17,23`, `DropdownMenuRadioItem.tsx:21` | `onSelect(details)`, `onCheckedChange(checked, details)` | — | 108 `onSelect=` (§2), none break | extra arg | — |
| DM8 | §1 (X8) | `DropdownMenu.tsx:30-33` | highlight triad, `null` semantics | menu primitive | 3 files | report `highlightedValue` that can be `null` | R |
| DM9 | §11 ledger | `DropdownMenu/API.md:63-65` | `ids`, part `id`s, `onRequestDismiss` removed | — | agentic `AgentCard.tsx:151` `ids={{ trigger }}`; rules-lib `StepMenu` ×3 `ids={{ content }}` | report | R |
| DM10 | §13 (X7) | `DropdownMenu/index.ts` | 10 parts without exported Props | — | — | additive | — |

## 12. Select, SelectSearchInput, useSelectSearch, FilterCascade (`select-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SEL1 | §4 (F3) | `Select/Select.tsx:18-19,46,61,65` | one `SelectChangeDetails` for two callbacks → `SelectValueChangeDetails` / `…Reason` + `SelectOpenChangeDetails` / `…Reason`; `SelectHighlightDetails` (the cancelable one) → `SelectHighlightChangeDetails` / `…Reason` | — | 0 (DS exports none for Select; `FilterCascadeValueChangeDetails` imported by 0) | — | — |
| SEL2 | §4 (X2) | `behaviors/primitives/select/selectPrimitive.ts:35-52` | `item-select` → `item-press`, `clear` → `clear-press`, `apply` / `cancel` → `action-press`; value union lists only value reasons, open union only open reasons | rename in the select primitive | 0 | — | — |
| SEL3 | §4 (X3) | `Select/SelectInputTags.tsx:30-33` | tag close sends `imperative` → `remove-press` | add to `SelectReason` | 0 | — | — |
| SEL4 | §5 (F4) | `Select/SelectSearchInput.tsx:17-20,57` | `onChange(value: string)` → `onValueChange(value, details)` with `reason: 'input-change' \| 'clear-press'`; drop `onClear` (the `clear-press` reason says it) | — | 20 `<SelectSearchInput` / 20 files, all `value={x} onChange={setX}` shape; `onClear` 0 | rename attribute | C |
| SEL5 | §5 ruling | `Select/useSelectSearch.ts:30-32,71` | F4 suggested renaming `onSearchChange` → `onValueChange`: **ruling: keep** `searchValue` / `onSearchChange` (a hook result, not a prop of an element with a native `onChange`; §5 does not apply; rename-only churn §0.2) | — | `onSearchChange` 36 / 12 files, `useSelectSearch(` 6 | none | — |
| SEL6 | §1 | `SelectSearchInput.tsx:17` | `value` required, no `defaultValue` → optional + `defaultValue` (uncontrolled search) | — | — | additive | — |
| SEL7 | §1, §2 | `Select/SelectSection.tsx:53-60` | `SelectCheckboxItem` `checked` required, `onCheckedChange(checked)` no details, no `defaultChecked` → triad + `(checked, details)` with `reason: 'press'`, `SelectCheckboxItemCheckedChangeDetails` | — | `<FilterCascadeCheckboxItem` 2 / 2 files (move to it via the FilterCascade report) | — | — |
| SEL8 | §1 (X8) | `Select.tsx:62-63` | highlight triad; `defaultHighlightedValue` back | select primitive | 0 `defaultHighlightedValue` | — | — |
| SEL9 | §2 (X5, X6) | `Select.tsx:71,123` | `onHighlight` details reason; `onLoadMore(details)` | `ListHighlightDetails` | — | additive | — |
| SEL10 | §13 (X7) | `Select/index.ts` | 8 parts without exported Props | — | — | additive | — |
| SEL11 | §2 §6 ledger, **no ledger entry** | `Select/API.md:229-251` | single `value` `['x']` → `'x'` / `null`; Ark `onValueChange({ value, items })`, `onOpenChange({ open })`, `onHighlightChange({ highlightedValue })` → `(v, details)`; `createListCollection` from the lab; `ids`, `onSelect`, `loopFocus`, `onInteractOutside`, `SelectPositioner contentProps` removed; FilterCascade → Select + `SelectLevels` | — | 159 `<Select` / 113 files; `<FilterCascade` 2; `ids=` on selects ~5 (DestinationForm, EnforcementFormDrawer, create-preview-rule-step) | single-literal rewrite when `multiple` is absent; inline `({ value })` with `value[0]` → `value`; report named handlers, `items`, FilterCascade, `ids` | C/R |

## 13. Listbox (new widget, no DS twin, no ledger)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | §4 (F3) | `Listbox/Listbox.tsx:33` | `ListboxChangeDetails` → `ListboxValueChangeDetails` + `…Reason = 'item-press' \| 'select-all'` | — | 0 | — | — |
| L2 | §2 §4 (X5, X6) | `Listbox.tsx:77,95` | `onHighlight` reason + `ListboxHighlightDetails`; `onLoadMore(details)` | `ListHighlightDetails` | 0 | — | — |

## 14. Tree (`tree-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TR1 | §4 (F3) | `Tree/Tree.tsx:35-37`, `index.ts:4-8` | `TreeSelectDetails` / `TreeCheckDetails` / `TreeExpandDetails` → `TreeValueChangeDetails` / `TreeCheckedChangeDetails` / `TreeExpandedChangeDetails` + `…Reason` each | — | 0 | — | — |
| TR2 | §4 (X3) | `behaviors/primitives/tree/treePrimitive.ts:503,506`, `behaviors/behaviors/disclosure.ts:63-64` | Arrow open / close reports `imperative` → `trigger-key`; then `TreeExpandedChangeReason = 'trigger-press' \| 'trigger-key'` | disclosure takes a reason | 0 | — | — |
| TR3 | §2 (X5, X6) | `Tree.tsx:84,99` | `onHighlight` reason + `TreeHighlightDetails`; `onLoadMore(details)` | as L2 | 0 | — | — |
| TR4 | ledger, **no entry** | `Tree/API.md:389-404` | `TreeView` / `TreeView.Item` → `Tree` / `TreeItem`; `multiSelect` → `multiple`; `selectedIds` → `value` (`string \| null` single); `onSelectionChange(ids)` → `onValueChange(value, details)`; per-item `open` / `onOpenChange` → root `expanded` / `onExpandedChange`; `TREE_VIEW_INDENT_STEP` not exported | — | `<TreeView` 2 files, `TreeView.Item` / `TreeViewItem` 10 / 2 files | rename components + `multiSelect`; report the rest (per-item open state moves to the root) | C/R |

## 15. Slider (`slider-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SL1 | §3 (F5) | `Slider/Slider.tsx:17-21,31` | `onValueChangeEnd` + `SliderEndDetails` → `onValueCommit(value, SliderValueCommitDetails)` + `…Reason` (notification: no `cancel`) | — | 0 `onValueChangeEnd` | rename attribute | C |
| SL2 | §4 (F3) | `Slider.tsx:15` | `SliderChangeDetails` → `SliderValueChangeDetails` + `…Reason` | — | 0 | — | — |
| SL3 | §4 (X2) | `behaviors/primitives/slider/sliderPrimitive.ts:18,328-329` | `key` → `step-key` | rename | 0 | — | — |
| SL4 | §4 (X3) | `sliderPrimitive.ts:273-276`; `Slider/SliderInput.tsx:56` (`api.setThumbValue`) | SliderInput commit and mark click send `imperative` → `input-commit` / `track-press`; then narrow out `imperative` (`setValue` at `:334` is the kernel api, not public) | `setThumbValue` takes a reason | 0 | — | — |
| SL5 | §10 (F2) | `Slider.tsx:44-45` | `error` → `invalid` | — | 2 `<Slider` / 2 files, 0 with `error` | rename attribute, delete `error={false}` | C |
| SL6 | §10 ruling | `Slider.tsx:23-55` | no `required`: **ruling: exempt** (`aria-required` is not allowed on role `slider`; a range input is never "missing") | — | — | — | — |
| SL7 | ledger | `Slider/API.md:257-268` | `getAriaValueText({ value, index })` → `(value, index)`; `thumbCollisionBehavior` removed; `onValueChange(value)` gains `details` | — | 0 / 0 / 2 | rewrite inline `({ value, index })`; report | C/R |

## 16. NumberInput (`number-input-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NI1 | §6 (F6) | `NumberInput/NumberInput.tsx:23-35,46`; `behaviors/primitives/numberInput/numberInputPrimitive.ts:28-36,85` | `value` / `defaultValue` `string` (default `'0'`) → `number \| null` (default `0`); typed text internal; `details.valueAsString` for display | **yes**: primitive keeps the text in state and exposes the number (UI SDK `number-input.ts:99`) | 8 `<NumberInput` / 5 files: all `value={String(x)}` / `value={x.toString()}` / `toPercentString(...)` + `onValueChange={details => …details.value…}` | `value={String(e)}` / `e.toString()` → `value={e}`; inline handler reading `.valueAsNumber` → the first param; `.value` (string) → report; `toPercentString` → report | C/R |
| NI2 | §2 (property syntax), §11 | `NumberInput.tsx:23-29` inherits kernel `NumberInputOptions` (method syntax `onValueChange?(…)` etc. at `numberInputPrimitive.ts:34-46`) | lab declares its own props with property syntax; kernel options switch to property syntax too | yes (types) | — | — | — |
| NI3 | §2 | `numberInputPrimitive.ts:41-45` | `onValueInvalid({ reason, value, valueAsNumber })` (object only) → `onValueInvalid(value, NumberInputValueInvalidDetails)` with `{ reason: 'range-overflow' \| 'range-underflow', event? }` (notification) | yes | 0 | — | — |
| NI4 | §2 | `numberInputPrimitive.ts:46` | `onFocusChange(focused)` → `(focused, { event })` | yes | 0 | extra arg | — |
| NI5 | §4 | `NumberInput/index.ts:1`, `numberInputPrimitive.ts:25,37` | no details / reason exports; inline commit details → export `NumberInputValueChangeDetails` / `…Reason`, `NumberInputValueCommitDetails` / `…Reason`, `NumberInputValueInvalidDetails`; narrow `imperative` (no public api) | — | 0 | — | — |
| NI6 | §10 (F2) | `NumberInput.tsx:31-32` | `error` → `invalid` | — | 2 `<NumberInput … error` (§10 count) | rename attribute | C |
| NI7 | §8 (F11) | — | `NumberInputControl`-style composition parts | — | — | additive, defer | — |

## 17. Input, Textarea, PasswordInput (`input-api`, `textarea-api`, `password-input-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IN1 | §10 (F2) | `Input/Input.tsx:4,8,13`, `Textarea/Textarea.tsx:5,11,15`, `PasswordInput/PasswordInput.tsx:4,10,16` | `error` → `invalid` | — | `<Input … error` 28, `<Textarea … error` 9 (§10 counts), PasswordInput 0 | rename attribute; `error={false}` deleted | C |
| IN2 | §13 / §11 | same lines | the lab re-exports the DS Props types (`components/Input/Input.tsx` imports `@ark-ui/react/field`; `error` comes from the cva `VariantProps`, typed `boolean \| null`) → the lab owns `InputProps` / `TextareaProps` / `PasswordInputProps` (needed for IN1 anyway) | — | — | — | — |
| IN3 | ledger | `Input/API.md:57`, `Textarea/API.md:55`, `PasswordInput/API.md:46` | DS Field → lab Field; `<Input id>` now named by the label | — | — | none | R |

## 18. FileUpload (`file-upload-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU1 | §10 (F2) | `FileUpload/FileUpload.tsx:64-65` | `error` → `invalid` | — | 5 `<FileUpload` / 5 files, 0 with `error` | rename | C |
| FU2 | §2 §4 (F8) | `FileUpload.tsx:45,47` | `onValueChange(files, FileUploadValueChangeDetails)` (cancelable, `reason: 'picker' \| 'drop' \| 'remove-press' \| 'reset'`), `onFileReject(rejections, FileUploadFileRejectDetails)` (notification) | `fileInput` `remove` → `remove-press` (X2) | 1 `onFileReject` (core-frontend `AvatarFileUpload.tsx:47`, reads nothing) | extra arg | — |
| FU3 | §10 | `FileUpload.tsx:37-70` | add `form` | `behaviors/primitives/fileInput/fileInputPrimitive.ts:28-35` has no `form` → add | — | additive | — |
| FU4 | §11 (no Zag types), §0.2 | `components/FileUpload/types.ts` (re-exported, `FileUpload/index.ts:5-9`), the mapping at `FileUpload.tsx:71-82` | Zag `FILE_INVALID_TYPE` … codes → the kernel's `file-type` / `file-too-large` / `file-too-small` / `too-many-files` / `file-exists` (drop the `CODES` adapter); `FileUploadRejection` `{ file, errors }` → `{ file, reasons }` (kernel `FileRejection`). **Ruling: break now**: 0 consumers read the codes | — | `FILE_*` codes 0; the 1 `onFileReject` reads nothing | report `errors` reads / code literals | R |
| FU5 | §8 (F11) | — | `…Control` parts | — | — | additive, defer | — |

## 19. Field (`field-api`)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FD1 | §12 | `Field/index.ts:9-18` | exports internal helpers `definedProps` and `FieldControlScope` → unexport (DS never exported them; only `useField` / `useFieldControl` / `useFieldSet` + their value types are seams) | — | 0 | — | — |
| FD2 | §9 | `Field/FieldAction.tsx:13-18` | `type` means the link color and shadows the native button `type` (forced `button`) → `color`; `FieldActionType` → `FieldActionColor` | — | `<FieldAction` 4 / 3 files, 0 pass `type`; not in the DS package root | rename attribute | C |
| FD3 | §13 (X7) | `Field/index.ts:1-5,20` | 6 parts without Props exports | — | — | additive | — |
| FD4 | ledger | `Field/API.md:415-423` | `useFieldContext` (Ark) → `useField`; a Field's `disabled` now reaches `Select`; `FieldAction` `type=button` | — | `useFieldContext` 0 | report | R |

## 20. ToggleGroup, Toolbar (new widgets, no ledger)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TG1 | §4 (F3) | `ToggleGroup/ToggleGroup.tsx:15` | `ToggleGroupChangeDetails` → `ToggleGroupValueChangeDetails` + `…Reason = 'item-press'` | — | 0 | — | — |
| TG2 | §13 (X7) | `ToggleGroup/index.ts` | export `ToggleGroupVariant` / `Size` / `Color` | — | — | additive | — |

Toolbar: no violation (`ToolbarItem` `size: 'inline-edit'` is the §9 noted DS shape).

## 21. Canvas (lab-only, no ledger)

| # | Rule | File:line | Today → target | Kernel | Consumers | Recipe | Codemod |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CV1 | §4 (F13) | `behaviors/primitives/canvas/canvasPrimitive.ts:33` | `escape-key` → `escape` | rename | 0 | — | — |
| CV2 | §4 (F12) | `Canvas/Canvas.tsx:46-49` | `CanvasEdgesReason` / `CanvasSelectionReason` (+ `MoveReason`, `ViewportReason`) carry `imperative` with no public api → narrow; export `CanvasPositionsChangeReason` / `CanvasEdgesChangeReason` / `CanvasSelectionChangeReason` / `CanvasViewportChangeReason` | — | 0 | — | — |

---

## 22. Step 10-12 twins: drift check

Swept Dialog, Drawer, SearchModal, Toast, Tour, ScrollArea, DateInput, TimeInput, DateRangeInput,
Calendar, FormatDateTime, ImageCropper and the step 9b six for: keyed `…Details` + `…Reason`
exports, property-syntax callbacks, `(value, details)`, `invalid`, `onChange`, `ids` / `as` /
`dir`, Props exports, Trigger / Previous / Next names. All clean except:

| # | Where | Finding | Action |
| --- | --- | --- | --- |
| D1 | `Popover/Popover.tsx:12-13` (touched in step 11) | deprecated `PopoverChangeDetails` alias still exported | remove (= P1) |
| D2 | `SearchModal/SearchModal.tsx:21,71` | `SearchModalQueryChangeReason` keeps `imperative`, sent by the component itself when it opens (SM-B4), not by a public api | keep; documented in `SearchModal/API.md:58`. Optional: rename to the kernel `reset` (form-reset word) — not worth a kernel word |
| D3 | `Drawer/DrawerResizeHandle.tsx:16,22` | `DrawerResizeStartDetails = { event: MouseEvent }` (no reason; fine for an action handler) | none |
| D4 | `FilterInput/FilterInputMenu/FilterInputDateValueMenu/FilterInputDateValueMenu.tsx:26-29` | internal (no index), but `onSelect(value)` / `onRangeSelect(from, to)` / `onOpenChange(open)` without details, `onEscape()` | none now; conform when a public FilterInput twin is built |
| D5 | `Select/SelectClearTrigger`, `FileUpload/FileUploadItemDeleteTrigger` (older, noted here) | §8 "Trigger opens something" — these clear / delete | **ruling: keep** (DS / Ark names; `FileUploadItem*Trigger` 12 / 4 files; StepperTrigger precedent in 9b) |

## 23. Rulings to record (standing instruction: forward-looking option)

1. §15 rule ids are codemod transforms; the ledger is one `<component>-api` per component (X1).
2. Kernel reason words: `item-select` → `item-press`, `clear` → `clear-press`, `apply` / `cancel`
   → `action-press`, Slider `key` → `step-key`, Canvas `escape-key` → `escape`, `remove` →
   `remove-press`, NumberInput invalid reasons kebab; new words `remove-press`, `input-commit`,
   `trigger-key`, `track-press` (X2, X3).
3. `onChange` → `onValueChange` on Tabs, SegmentedTabs, SegmentedControl is part of each
   component's entry (codemod), though F1-F13 missed it (SC1, ST1, T1).
4. `useSelectSearch` keeps `searchValue` / `onSearchChange` (SEL5); `SelectSearchInput` drops
   `onClear` for the `clear-press` reason (SEL4).
5. Highlight: `null` = controlled none, `defaultHighlightedValue` added, `onHighlightChange` name
   kept (X8).
6. Tabs-family `keepMounted` on the content parts replaces `unmountOnExit={false}` (ST3).
7. FileUpload switches to the kernel rejection codes and shape now (FU4).
8. FieldAction `type` → `color` (FD2); `definedProps` / `FieldControlScope` unexported (FD1).
9. Slider is exempt from `required` (SL6).
10. Switch keeps test-id slot `--control` under `SwitchIndicator` (S4).
11. Keep `SelectClearTrigger` / `FileUploadItem*Trigger` names (D5).
12. RadioGroup / CheckboxGroup get root `readOnly` / `form` (`required` for CheckboxGroup):
    reverse the "gone" lines in their API.md (C3, R3).

## 24. Counts

| Component | Breaking (needs ledger row) | Non-breaking / lab-only | Kernel change |
| --- | --- | --- | --- |
| Accordion | 3 (A2-A4) | 1 | — |
| Checkbox / CheckboxGroup | 2 (C2, C4) | 2 | checkboxGroup readOnly/required/form |
| Switch | 3 (S2, S3, S5) | 2 | — |
| RadioGroup | 2 (R2, R4) | 2 | radioGroup readOnly/form |
| SegmentedControl | 2 (SC1, SC4) | 2 | (R3) |
| SegmentedTabs | 2 (ST1, ST3) | 1 | — |
| Tabs | 2 (T1, T3) | 2 | — |
| Tooltip | 1 (TT2) | 2 | — |
| Popover | 1 (P2) | 2 | — |
| OverflowTooltip | 1 (OT2) | 1 | — |
| DropdownMenu | 5 (DM3, DM4, DM5, DM8, DM9) | 5 | menu reasons, null highlight |
| Select family | 4 (SEL4, SEL8 via X8, SEL11, SEL7 via FilterCascade) | 7 | select reasons, tag reason, null highlight |
| Listbox | 0 | 2 | ListHighlightDetails reason |
| Tree | 1 (TR4) | 3 | disclosure reason |
| Slider | 3 (SL1, SL5, SL7) | 4 | slider reasons, setThumbValue |
| NumberInput | 2 (NI1, NI6) (+NI3 type-only) | 5 | numberInput value model, syntax, invalid |
| Input / Textarea / PasswordInput | 2 (IN1, IN3) | 1 | — |
| FileUpload | 2 (FU1, FU4) | 3 | fileInput form, `remove-press` |
| Field | 2 (FD2, FD4) | 2 | — |
| ToggleGroup / Toolbar | 0 | 2 | — |
| Canvas | 0 | 2 | canvas reasons |
| Cross-cutting | X1 (ledger), X8 | X2-X7 | X2, X3, X5 |
| Step 10-12 drift | 0 | 5 noted (1 action: D1) | — |

Totals: 93 rows in sections 1-21 (A-CV), 8 cross-cutting (X1-X8), 5 drift notes (D1-D5);
38 rows need consumer action (codemod C / C/R / report R) and a `<component>-api` ledger line,
across 20 new ledger sections; 9 kernel primitives to touch (menu, select, slider, tree/disclosure, numberInput, checkbox group,
radioGroup, fileInput, canvas, plus `ListHighlightDetails`); 12 rulings.
Biggest consumer impacts: Select 159 tags / 113 files, `onChange` → `onValueChange` on
Tabs-family ~120 tags, `SwitchControl` 53 / 45 files, Checkbox 51 / 46, Switch 53 / 45,
`<Input error` 28, SelectSearchInput 20 / 20.
