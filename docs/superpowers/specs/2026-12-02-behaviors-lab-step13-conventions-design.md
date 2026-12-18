# Behaviors Lab, step 13: the older twins meet `API_CONVENTIONS.md`

Parent specs: steps 1–12 in this folder. Step 12: `2026-12-02-behaviors-lab-step12-image-cropper-design.md` (R183–R199). Its layout, story, gate and no-Ark rules carry over unchanged, and [`lab/API_CONVENTIONS.md`](../../../packages/design-system/src/lab/API_CONVENTIONS.md) (R133) is binding for every API below.

Recon: `2026-12-02-behaviors-lab-step13-recon/violations.md` in this folder (copied from the session scratchpad by plan Task 0, `git add -f`). Its row ids (A1, C2, X8, SEL4, …) are used below. Line numbers are against commit `a713e5c1`. The recon claims were checked in code; these were wrong or need a correction, and the spec wins:

- **X8 needs no kernel change.** The menu and select primitives already treat a `null` `highlightedValue` as controlled (they test `=== undefined`: `menuPrimitive.ts:266,339,355`, `selectPrimitive.ts:410,666,1133`) and already take `defaultHighlightedValue` (`menuPrimitive.ts:262`, `selectPrimitive.ts:376`). The lab maps `null` to `undefined` (`DropdownMenu/DropdownMenu.tsx:77`, `Select/Select.tsx:372`), copying DS (`components/DropdownMenu/DropdownMenu.tsx:84` passes it only when `!= null`). The fix is lab-only.
- **`input-commit` is not a new word.** `numberInputPrimitive.ts:17` already sends it. The new kernel words are `remove-press` (Select tags, Canvas unlink), `trigger-key` (new for Tree; the menu already has it, `menuPrimitive.ts:21`), `track-press` (already in `SliderReason`, `sliderPrimitive.ts:18`, newly sent by a mark click), `zoom-press` / `fit-press` (Canvas buttons), the highlight word `close`, `range-overflow` and `range-underflow`.
- **Several "breaks" are already implemented in lab code** and need only their ledger row: Tabs / SegmentedTabs / SegmentedControl `onChange` → `onValueChange` (SC1, ST1, T1: the lab roots already omit `onChange`, `Tabs/Tabs.tsx:12,18`), `SwitchControl` → `SwitchIndicator` (S3), `Radio*` → `RadioGroup*` (R4), `TreeView.Item` → the flat `TreeViewItem` export (TR4; `TreeView` / `TreeViewItem` keep their DS names, R227).
- **`API.md` line numbers in the recon are stale** (for example `Switch/API.md:282`; the file has 98 lines). Tasks find each claim by its `## Migration (today → lab)` row, not by line.
- **Tooltip's `imperative` close is real but unreported** (`Tooltip/Tooltip.tsx:46` sends it; `:66` swallows it while suppressed), as the recon says. So the public union drops `imperative`, and the kernel keeps it.
- **The recon missed more `imperative` user paths (X3).** Menu and Select clear the highlight on every close with `highlight(null)` (`menuPrimitive.ts:506`, `selectPrimitive.ts:1168`); a Select content or branch row click highlights with no reason (`selectPrimitive.ts:710,715,746`), and opening by pointer highlights the selected row with `'imperative'` (`:1199`). The data-driven Tree's main keyboard path is `behaviors/treeNavigation.ts` (`treePrimitive.ts:416` → `createTreeNavigation`), whose ArrowRight / ArrowLeft / `*` (`:64,70,76`) send `imperative`; `treePrimitive.ts:503,506` is only the JSX-children row fallback. Canvas sends `imperative` for the unlink press (`canvasPrimitive.ts:448`), the Zoom in / out and Fit buttons (`:463,469,475`) and the `1` key (`:229`). All of them are fixed in the kernel step (R203, R221, R222).
- **Group form props: only CheckboxGroup `readOnly` and RadioGroup `readOnly` / `form` have a DS oracle.** DS `CheckboxGroup` is Ark `UseCheckboxGroupProps` (no `required`, no `form`), and DS `SegmentedControl` is `HTMLAttributes<div>` + `value` / `defaultValue` / `onChange` / `fullWidth`. The rest is additive and deferred (R213, R214).
- **Menu item details already exist in the kernel.** `menuPrimitive.ts:142` calls `onSelect(details)`. The lab types it `() => void` (`DropdownMenuItem.tsx:16`). DM7 for `onSelect` is a retype; only the checkbox item's `onCheckedChange` (`menuPrimitive.ts:154,394`) needs a kernel argument.

## 1. Intent

The goal of the whole effort is an Ark/Zag-free twin of every DS component, built on `packages/behaviors`, that behaves and looks 1:1 like the DS component it replaces. The DS component is the oracle.

The user's standing decisions:

> "да делай все по порядку но пока не уберай текущие компоненты а скалдывай все новые в Lab, в моменте заменим просто"

> "если что мы сделаем breaking change это не страшно, делай так что бы было максимально хорошо и продуманно на перед"

Steps 9b–12 built their twins against `API_CONVENTIONS.md`. The 22 twins built before step 9b (Accordion, Checkbox, Switch, RadioGroup, SegmentedControl, SegmentedTabs, Tabs, Tooltip, Popover, OverflowTooltip, DropdownMenu, Select with FilterCascade, Listbox, Tree, Slider, NumberInput, Input, Textarea, PasswordInput, FileUpload, Field, ToggleGroup, and Canvas) still carry the backlog F1–F13 (conventions header) and violations that F1–F13 missed. None of them has a `MIGRATION.md` section. Step 13 is an **API-only** step:

- each older twin's public API is brought to `API_CONVENTIONS.md`;
- every break gets one row in its `<component>-api` section of `MIGRATION.md`;
- the kernel reason vocabulary loses its synonyms;
- `API_CONVENTIONS.md` closes its backlog, and a conformance test keeps it closed.

Behavior and look stay 1:1 with DS. The only behavior the step adds is DS behavior the lab had dropped (CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form`, Tabs `unmountOnExit={false}`). The reason words a user path reports change from `imperative` to the user action (R203); that is a reason fix, not a behavior change.

## 2. Today vs the conventions (summary)

The recon §0–§22 holds every row with its `file:line`. In short:

| Rule | Violation | Where |
| --- | --- | --- |
| §15 ledger | no `<component>-api` section for any older twin; the §15 rule ids have no section either | `MIGRATION.md` (X1) |
| §4 vocabulary | kernel synonyms `item-select`, `clear`, `apply`, `cancel`, `key`, `escape-key`, `remove`, `rangeOverflow` / `rangeUnderflow` | menu, select, slider, canvas, fileInput, numberInput primitives (X2) |
| §4 exactness | user actions reported as `imperative` | Select tag close, Slider input commit and mark click, Tree Arrow open / close and `*`, Menu / Select close-time highlight clear, Select row-click and pointer-open highlight, Canvas unlink / zoom / fit buttons and `1` key (X3) |
| §4 exactness | public unions list `imperative` with no public sender | Tooltip, DropdownMenu, Select, Slider, Tree, NumberInput, Canvas (X4) |
| §4 names | unkeyed `<C>ChangeDetails`, `TreeSelectDetails` / `TreeCheckDetails` / `TreeExpandDetails`, `SliderEndDetails`, no `…Reason` exports | 16 twins (F3) |
| §2 shape | method-syntax kernel options; `onValueInvalid(object)`; `onFocusChange(focused)`; `onSelect()`; `onCheckedChange(checked)`; `onLoadMore()` | NumberInput, DropdownMenu, Select, Listbox, Tree (F8, X6) |
| §3 | `onValueChangeEnd` | Slider (F5) |
| §5 | `SelectSearchInput onChange(string)` | Select (F4) |
| §6 | NumberInput `value: string` | kernel + lab (F6) |
| §1 | `highlightedValue={null}` means uncontrolled; no `defaultHighlightedValue` | Select, DropdownMenu (X8) |
| §7 | dead `modal` | DropdownMenu (F7) |
| §10 | `error` instead of `invalid`; DS group form props missing | Input, Textarea, PasswordInput, Slider, NumberInput, FileUpload; CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form`, FileUpload `form` (F2, F10) |
| §11 | Zag rejection codes in public types | FileUpload (FU4) |
| §12 | `definedProps` / `FieldControlScope` exported | Field (FD1) |
| §9 | `FieldAction type` is a color and shadows the native button `type` | Field (FD2) |
| §13 | parts without `<C><Part>Props`; ToggleGroup and Tabs variant unions not exported | DropdownMenu, Select, Field, ToggleGroup, Tabs (X7) |
| §8 | two polymorphism props on one part (DS Button's `as` plus `asChild`) | FileUploadTrigger, FileUploadItemAction, FileUploadItemDeleteTrigger, FileUploadItemReplaceTrigger, SelectButton, SegmentedTabsTriggerButton, TabsButton |
| §4 | inline details type in a prop | Select `loadChildren(item, path, { signal })` |
| §4 drift | deprecated `PopoverChangeDetails` alias | Popover (D1) |

## 3. Goals

### 3.1 Kernel (`packages/behaviors/src`)

- **Shared details factory.** The two private `changeDetails` copies (`menuPrimitive.ts:176`, `selectPrimitive.ts:301`) move to `kernel/changeDetails.ts`. It is exported from the root as `changeDetails<R extends string>(reason: R, event?: Event): ChangeDetails<R>`, so lab parts with no primitive (SelectSearchInput, SelectCheckboxItem) build kernel-shaped details (R205).
- **Reason renames (R202).** These are renames only, with no change in when a reason is sent.
  - menu: `item-select` → `item-press` (`MenuReason`, item `onSelect`, radio and checkbox items, `closeChain`).
  - select: `item-select` → `item-press`; `clear` → `clear-press`; `apply` and `cancel` → `action-press` (Calendar's Apply / Cancel already share it). An Apply that commits a changed draft also reports `onValueChange` with `action-press`; an Apply that commits nothing (no draft, or an unchanged one: `setValue` skips it, `selectPrimitive.ts:763`) is indistinguishable from Cancel, both giving only `onOpenChange(false, 'action-press')`.
  - slider: `key` → `step-key`.
  - canvas: `escape-key` → `escape`.
  - fileInput: `remove` → `remove-press`.
  - numberInput invalid: `rangeOverflow` / `rangeUnderflow` → `range-overflow` / `range-underflow`.
- **User actions stop reporting `imperative` (R203).**
  - Select tag close: `remove-press` (new in `SelectReason`).
  - Slider: `setThumbValue(index, value, reason: 'input-commit' | 'track-press', event?)`. SliderInput sends `input-commit` and `markerClick` sends `track-press`. `SliderReason` gains `input-commit`.
  - Tree: `disclosure.open(item, event, reason = 'imperative')` / `close(…)` take a reason, and the tree's ArrowRight / ArrowLeft / `*` pass `trigger-key`, on both paths: `behaviors/treeNavigation.ts:64,70,76` (the data-driven Tree, the default path) and `treePrimitive.ts:503,506` (the JSX-children row fallback). `DisclosureReason` gains `trigger-key`.
  - Highlight (R221): `MenuHighlightReason` and `SelectHighlightReason` gain `close`, sent by the close-time clear (`menuPrimitive.ts:506`, `selectPrimitive.ts:1168`). The Select content / branch row highlights (`:710,715,746`) send the word of the press that picked (`keyboard` for Enter, `pointer` for a click; `imperative` only for the api with no event). The pointer-open highlight of the selected row (`:1199`) sends `pointer`.
  - Canvas (R222): the unlink press sends `remove-press` (`CanvasEdgesReason` gains it); Zoom in / out send `zoom-press`, Fit sends `fit-press`, the `1` key sends `zoom-key` (`ViewportReason` gains the two press words; `showAll(details?)` takes details). The mount auto-fit keeps `imperative`: it is the component's own call with no user event (the SearchModal D2 precedent).
- **Menu checkbox item.** `onCheckedChange(checked, details: ChangeDetails<'item-press'>)` gets its own details object, not the one the item's `onSelect` gets: the parent owns `checked`, so a `cancel()` there cannot veto anything, and a shared object would let it set the `canceled` that `select()` reads to skip closing the menu.
- **Group form props (R213).** Only the props the DS component has:
  - `CheckboxGroupOptions` gains `readOnly` (Ark `use-checkbox-group.js` passes it to each item).
  - `RadioGroupOptions` gains `readOnly` and `form` (Ark `RadioGroup.RootProps`).
  - Their semantics copy the DS (Ark) groups: `readOnly` keeps focus and makes a press and Space do nothing, sets `data-readonly` on the root and items, and sets `aria-readonly` where Ark sets it. `form` is passed to every radio input. The tasks read Ark's `use-checkbox-group.js` and Zag's `checkbox` / `radio-group` connect for the exact attributes, and a parity test renders DS and lab side by side.
  - CheckboxGroup `required` / `form` and SegmentedControl `invalid` / `required` / `readOnly` / `form` have no DS oracle and are deferred (R214). CheckboxGroup `required` must mean "at least one checked" when it lands, not native `required` on every input.
- **FileUpload.**
  - `FileInputOptions` gains `form`, set on the hidden input.
  - `onReject(rejections, details: { reason: 'picker' | 'drop'; event?: Event })` becomes a notification with details. A rejected Replace reports `picker`, as its success does.
  - The method syntax becomes property syntax.
- **NumberInput value model (R216).**
  - State keeps the typed `text` (uncontrolled) next to `value: number | null` (the controlled key, derived from the text; UI SDK `number-input.ts:99`). The kernel `createChange` calls `on<Key>Change` by key name and skips an unchanged value unless forced, so `set` calls `change('value', valueOf(text), { reason, event, valueAsString: text }, textChanged)` and writes `text` whenever the change is accepted; `sync(options, stored)` reformats the text only when a controlled `value` differs from `valueOf(stored.text)`.
  - `NumberInputOptions`:
    - `value?: number | null`, `defaultValue?: number | null`;
    - `onValueChange: (value: number | null, details: NumberInputValueChangeDetails) => void`, where the details are `ChangeDetails<NumberInputValueChangeReason> & { valueAsString: string }`;
    - `onValueCommit: (value: number | null, details: { reason; event?; valueAsString }) => void`;
    - `onValueInvalid: (value: number | null, details: { reason: 'range-overflow' | 'range-underflow'; event?; valueAsString }) => void`;
    - `onFocusChange: (focused: boolean, details: NumberInputFocusDetails) => void`, with `NumberInputFocusDetails = { event: FocusEvent }` exported (no inline details type, §4);
    - all of them in property syntax.
  - A controlled `value` that equals the number the text parses to keeps the text, so `1.` and `-` stay while typing. Any other controlled value reformats the text.
  - The displayed text, formatting, clamping, stepping and event timing do not change: `onValueChange` still fires on every accepted text change, including `1` → `1.` where the number stays `1`. The existing kernel tests pin them and must pass unchanged, except for the reads of `value` and `valueAsNumber`.

### 3.2 Lab (`packages/design-system/src/lab`)

Each older twin's target API is given below; only the changed public surface is shown. Every `…Details` is `ChangeDetails<…Reason>` unless it is marked as a notification. Every `…Reason` is exported from the twin's `index.ts`. "Narrowed" means one typed cast at the lab boundary from the kernel union (§4).

- **Accordion** (A1–A4):
  - `AccordionValueChangeDetails` (renamed from `AccordionChangeDetails`; this is the DS name again) and `AccordionValueChangeReason = 'trigger-press'`.
- **Checkbox / CheckboxGroup** (C1–C4):
  - `CheckboxCheckedChangeDetails` / `CheckboxCheckedChangeReason = 'press' | 'reset'`.
  - `CheckboxGroupValueChangeDetails` / `CheckboxGroupValueChangeReason = 'item-press' | 'reset'`.
  - `CheckboxGroup` gains `readOnly?` (no `required` / `form`: no DS oracle, deferred).
- **Switch** (S1–S5): `SwitchCheckedChangeDetails` / `SwitchCheckedChangeReason = 'press' | 'reset'`. The test-id slot stays `--control` (R211).
- **RadioGroup** (R1–R4):
  - `RadioGroupValueChangeDetails` / `RadioGroupValueChangeReason = 'item-press' | 'list-navigation' | 'reset'`.
  - The root gains `readOnly?` and `form?`.
- **SegmentedControl** (SC1–SC4):
  - `SegmentedControlValueChangeDetails` / `SegmentedControlValueChangeReason` (= the radio union).
  - No new props: DS has no `invalid` / `required` / `readOnly` / `form` (R213, deferred R214).
- **Tabs / SegmentedTabs** (T1–T4, ST1–ST3):
  - `TabsValueChangeDetails` / `TabsValueChangeReason = 'item-press' | 'list-navigation'`.
  - `SegmentedTabsValueChangeDetails` / `SegmentedTabsValueChangeReason` are aliases of those.
  - `TabsContent` / `SegmentedTabsContent` gain `keepMounted?: boolean` (R207).
  - `Tabs/index.ts` exports `TabsSize` and `TabsVariant` (§13).
  - `TabsButton` and `SegmentedTabsTriggerButton` omit DS Button's `as` (R223).
- **Tooltip** (TT1–TT3): `TooltipOpenChangeDetails` / `TooltipOpenChangeReason = Exclude<TooltipReason, 'imperative'>`.
- **Popover** (P1–P3): the deprecated `PopoverChangeDetails` alias is removed (D1).
- **OverflowTooltip** (OT1–OT2): no API change; a report-only section.
- **DropdownMenu** (DM1–DM10):
  - `DropdownMenuOpenChangeDetails` / `DropdownMenuOpenChangeReason` (the kernel `MenuReason` minus `imperative`).
  - `DropdownMenuHighlightChangeDetails` / `DropdownMenuHighlightChangeReason = 'pointer' | 'keyboard' | 'typeahead' | 'close'`, built from the `highlight(` senders after the kernel fix (R221), never `Exclude<…, 'imperative'>`.
  - `DropdownMenuRadioGroupValueChangeDetails` / `DropdownMenuRadioGroupValueChangeReason = 'item-press'`.
  - `modal` is removed.
  - `highlightedValue?: string | null`, where `null` is controlled with nothing highlighted; plus `defaultHighlightedValue?: string | null` (R206).
  - Items: `onSelect?: (details: DropdownMenuItemSelectDetails) => void`, with `DropdownMenuItemSelectDetails = ChangeDetails<'item-press'>`.
  - Checkbox item: `onCheckedChange?: (checked: boolean, details: DropdownMenuCheckboxItemCheckedChangeDetails) => void`.
  - Props exports for Content, Footer, Group, Input, ItemContent, ItemDescription, ItemIcon, ItemIndicator, ItemText and Shortcut.
- **Select family** (SEL1–SEL11):
  - `SelectValueChangeDetails` / `SelectValueChangeReason`: the value words of the renamed `SelectReason`, each confirmed by a `setValue` sender: `'item-press' | 'action-press' | 'clear-press' | 'remove-press' | 'trigger-key' | 'typeahead' | 'content-commit' | 'reset'` (`selectPrimitive.ts:753,763,768,1245,1329`, the tag close, and `closedKey`'s `pick` at `:976`: ArrowRight / ArrowLeft / Home / End on a closed single trigger send `trigger-key`, `:982-988`, typeahead sends `typeahead`).
  - `SelectOpenChangeDetails` / `SelectOpenChangeReason`: the `setOpen` words, `'trigger-press' | 'trigger-key' | 'item-press' | 'escape' | 'outside-press' | 'focus-outside' | 'tab' | 'arrow-left' | 'action-press' | 'content-commit' | 'parent-close'`, each confirmed by a sender (`:754,764,956,962,1213,1246,1295,1375,1519`). There is no `typeahead` (`openOn` is called only with `trigger-key`, `:1009,1013`, and `trigger-press`, `:1296`) and no `imperative`.
  - `SelectHighlightChangeDetails` / `SelectHighlightChangeReason = 'pointer' | 'keyboard' | 'typeahead' | 'filter' | 'close'` (after R221).
  - `SelectLoadChildrenDetails = { signal: AbortSignal }` replaces the inline type in `loadChildren?: (item, path, details) => Promise<T[]>` (§4).
  - `SelectButton` omits DS Button's `as` (R223; `SelectApply` / `SelectCancel` already do).
  - `SelectHighlightDetails` is freed, then reused as the keyed alias of `ListHighlightDetails` for `onHighlight`.
  - Highlight follows DropdownMenu (R206).
  - `SelectSearchInput`: `value: string` and `onValueChange?: (value: string, details: SelectSearchInputValueChangeDetails) => void`, with reason `'input-change' | 'clear-press'`. `onChange` and `onClear` are removed (R205).
  - `useSelectSearch` is unchanged.
  - `SelectCheckboxItem`: `onCheckedChange?: (checked: boolean, details: SelectCheckboxItemCheckedChangeDetails) => void`, reason `'press'`.
  - Props exports for ButtonTagValue, Content, Group, GroupLabel, Header, OptionDescription, OptionIndicator and OptionText.
  - All three lists are exact. Task 8 greps every `setValue` / `setOpen` / `highlight` call and drops any word with no public sender.
- **Listbox** (L1–L2):
  - `ListboxValueChangeDetails` / `ListboxValueChangeReason = 'item-press' | 'select-all'`.
  - `ListboxHighlightDetails` (an alias of `ListHighlightDetails`).
- **TreeView** (TR1–TR4; the DS names `TreeView` / `TreeViewItem` / `TreeViewCheckbox` stay, R227):
  - `TreeViewValueChangeDetails` / `TreeViewValueChangeReason = 'item-press'`.
  - `TreeViewCheckedChangeDetails` / `TreeViewCheckedChangeReason = 'item-press'`.
  - `TreeViewExpandedChangeDetails` / `TreeViewExpandedChangeReason = 'trigger-press' | 'trigger-key'`.
  - `TreeViewHighlightDetails`.
- **ToggleGroup** (TG1–TG2):
  - `ToggleGroupValueChangeDetails` / `ToggleGroupValueChangeReason = 'item-press'`.
  - Exports `ToggleGroupVariant`, `ToggleGroupSize` and `ToggleGroupColor`.
- **Canvas** (CV1–CV2):
  - Exports `CanvasPositionsChangeReason`, `CanvasEdgesChangeReason`, `CanvasSelectionChangeReason` and `CanvasViewportChangeReason`, each built from its senders after the kernel fix (R222). `CanvasEdgesChangeReason` includes `remove-press`; `CanvasViewportChangeReason` includes `zoom-press`, `fit-press`, `zoom-key` and `imperative` (the mount auto-fit, documented in `API.md`).
  - Each `Canvas*ChangeDetails` is re-pointed from the raw kernel union (`ChangeDetails<MoveReason>` etc., `Canvas.tsx:47-50`) to its `Canvas*ChangeReason`, with one typed cast per callback.
- **Slider** (SL1–SL7):
  - `SliderValueChangeDetails` / `SliderValueChangeReason = 'drag' | 'track-press' | 'step-key' | 'input-commit'`.
  - `onValueCommit?: (value: number[], details: SliderValueCommitDetails) => void`, where `SliderValueCommitDetails = { reason: SliderValueCommitReason; event?: Event }` is a notification. The kernel option is renamed with it (R224).
  - `onValueChangeEnd` and `SliderEndDetails` are removed.
  - `error` → `invalid`.
  - No `required` (R210).
- **NumberInput** (NI1–NI7):
  - The lab declares its own props: `value?: number | null`, `defaultValue?: number | null` (default `0`), and the four callbacks of §3.1.
  - Exports `NumberInputValueChangeDetails` / `…Reason`, `NumberInputValueCommitDetails` / `…Reason`, `NumberInputValueInvalidDetails` / `…Reason` and `NumberInputFocusChangeDetails = { event: FocusEvent }` (for `onFocusChange`). `imperative` is narrowed out.
  - `error` → `invalid`.
- **Input / Textarea / PasswordInput** (IN1–IN3): the lab owns `InputProps`, `TextareaProps` and `PasswordInputProps` (R215). Each has `invalid?: boolean` and no `error`, and no Ark or cva-derived types in its props.
- **FileUpload** (FU1–FU5):
  - `error` → `invalid`.
  - `form?: string`.
  - `onValueChange?: (files: File[], details: FileUploadValueChangeDetails) => void`, reason `'picker' | 'drop' | 'remove-press' | 'reset'`.
  - `onFileReject?: (rejections: FileUploadRejection[], details: FileUploadFileRejectDetails) => void`, a notification with reason `'picker' | 'drop'`. A rejected Replace (`FileUploadItemReplaceTrigger`'s own check) reports `picker`, as a successful Replace already does (`FileUpload.tsx:340`); there is no `replace-press` word.
  - `FileUploadTrigger`, `FileUploadItemAction`, `FileUploadItemDeleteTrigger` and `FileUploadItemReplaceTrigger` omit DS Button's `as` (R223).
  - `FileUploadRejection = { file: File; reasons: FileUploadRejectionReason[] }`, where `FileUploadRejectionReason` = the kernel `FileRejectionReason` (`'file-type' | 'file-too-large' | 'file-too-small' | 'too-many-files' | 'file-exists' | (string & {})`) (R208).
  - `FileUploadErrorCode` is removed.
  - `FileUploadError` children: `(rejection, reason: FileUploadRejectionReason) => ReactNode`.
- **Field** (FD1–FD4):
  - `FieldAction color?: FieldActionColor` replaces `type?: FieldActionType` (R209).
  - `definedProps` and `FieldControlScope` are no longer exported from `Field/index.ts`.
  - Props exports for Content, Group, Separator, Set, Title and Indicator (aliases of the DS part props).

### 3.3 Docs

- `MIGRATION.md` gains one `<component>-api` section per twin with breaks (§4). Each section is inserted before `## At the swap (DS-internal edits)`. The `## Existing lab overlays without a section` paragraph is split into the popover, tooltip, dropdown-menu and select sections and then deleted.
- Each older `API.md` heading `## Migration (today → lab)` becomes `` ## Migration (`MIGRATION.md` → `<id>`) `` (the Dialog precedent). Its rows are updated to the new names, and the stale "gone" rows for group `readOnly` / `form` and Tabs `lazyMount` are corrected (R217).
- In `API_CONVENTIONS.md`:
  - §4 gets the new vocabulary.
  - §15 becomes "one `<component>-api` id per component; the old rule ids are migrator transforms" (R201).
  - The violation tables become "fixed in step 13", or "deferred: additive" with the R214 list.
  - The Status header is updated.
- `lab/README.md` gets a short "Conventions (step 13)" section.

## 4. Breaking changes vs DS

Counts are consumer uses in `~/Projects/wallarm` (recon header; worktree copies excluded, single-line regex, so lower bounds). "Report" means the migrator reports each site for a manual edit. "Transform" names the shared codemod helper (R201) a row runs.

None of these components already has a `MIGRATION.md` section, so every section is new. The `otp-input-api`, `date-input-api`, `time-input-api` and `date-range-input-api` sections already cite `error-to-invalid` / `lab-callback-value-first` in their rows and keep them; R201 only renames what those ids are (transforms, not entries).

### `accordion-api` (Accordion)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onValueChange={({ value }) => …}` (Ark details) → `onValueChange={(value, details) => …}` | transform `lab-callback-value-first`: rewrite inline arrows reading `.value`; report named handlers | 16 / 14 files; 3 files type the param |
| 2 | single mode `value` / `defaultValue` `string[]` → `string \| null` (`multiple` keeps `string[]`) | single literal `['x']` → `'x'`, `[]` → `null`; `.includes(x)` → `=== x` only when provably single; else report | same 16 |
| 3 | `AccordionValueChangeDetails` = Ark `{ value: string[] }` → `{ reason, event?, cancel(), canceled }`; annotate the value with `string \| null` / `string[]` | through #1; report leftovers | 3 files |
| 4 | `AccordionTrigger` loses `disabled` / `value`; the heading wrapper and `data-part` CSS are gone | report | — |

### `checkbox-api` (Checkbox, CheckboxGroup)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onCheckedChange={({ checked }) => …}` → `(checked, details)`; group `onValueChange(value)` gains `details` (not breaking) | transform `lab-callback-value-first` | 51 `<Checkbox` / 46 files; 68 `onCheckedChange` |
| 2 | `ids` and label `asChild` removed; `ref` lands on the `<input>`; `maxSelectedValues` is gone | report | 2 `ids=` (core-frontend `DestinationEventsMasterCheckbox.tsx:34`, `DestinationEventSelectCell.tsx:37`) |

### `switch-api` (Switch)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onCheckedChange={({ checked }) => …}` → `(checked, details)` | transform `lab-callback-value-first` | 53 `<Switch` / 45 files |
| 2 | `SwitchControl` → `SwitchIndicator`; `a11yMode` → `<SwitchIndicator variant='icons'>`; `SwitchContext` / `SwitchContextValue` removed | yes: rename the import and the JSX; report `SwitchContext`, `a11yMode` | `<SwitchControl` 53 / 45 files; `a11yMode` 0 |
| 3 | `ids`, `label`, `dir`, `getRootNode` and label `asChild` gone; `ref` lands on the `<input>` | report | 0 known |

### `radio-group-api` (RadioGroup)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onValueChange={({ value }) => …}` → `(value, details)` | transform `lab-callback-value-first` | in the 17 `<Radio` files |
| 2 | `Radio` → `RadioGroupItem`; `RadioIndicator` / `RadioLabel` / `RadioDescription` → `RadioGroupIndicator` / `RadioGroupLabel` / `RadioGroupDescription` | yes: rename the imports and the JSX | `<Radio` 17 / 11 files; parts 45 / 11 files |
| 3 | item `invalid` and `asChild` gone; `ref` lands on the `<input>` | report | 0 known |

### `segmented-control-api` (SegmentedControl)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onChange={fn}` → `onValueChange={…}` with a `null` guard (the lab value is `string \| null`, DS passed only a truthy `string`; R228) | transform `segmented-control-onvaluechange` | 50 / 47 files |
| 2 | item `ref` lands on the `<input>`; `onKeyDown` lands on the input | report | 0 known |

### `segmented-tabs-api` (SegmentedTabs)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onChange={fn}` → `onValueChange={fn}` | yes: rename the attribute | 37 / 37 files |
| 2 | root `lazyMount` / `unmountOnExit` removed. `unmountOnExit={false}` (with `lazyMount`) → `keepMounted` on each `SegmentedTabsContent`; bare `lazyMount` / `lazyMount={true}` and `unmountOnExit` / `unmountOnExit={true}` are deleted (that is the lab default). `lazyMount={false}` (eager mount of every panel, which the lab cannot express) and any non-literal expression are reported, never deleted | yes for the literal cases when every content is static JSX in the same file; else report | 1 (agentic `AgentDrawer.tsx:245-246`) |
| 3 | `SegmentedTabsTriggerButton as` removed (DS Button's polymorphism; the part keeps `asChild`, §8, R223) | report each `as=` | 0 known |

### `tabs-api` (Tabs)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onChange={fn}` → `onValueChange={fn}` | yes: rename the attribute | 33 / 24 files |
| 2 | `lazyMount` / `unmountOnExit` removed, as `segmented-tabs-api` #2 (delete only bare `lazyMount` / `lazyMount={true}` and `unmountOnExit` / `unmountOnExit={true}`; report `lazyMount={false}` and non-literal expressions) | as `segmented-tabs-api` #2 | `lazyMount` 3 (agentic `CaseBody.tsx:197`, `RunDrawerBody.tsx:107`, `ArtifactView.tsx:433`) |
| 3 | `TabsList data-testid` lands on the inner tablist; parent CSS on `data-part` is gone | at the swap (DS-internal) | 3 DS call sites |
| 4 | `TabsButton as` removed (DS ButtonBase's polymorphism; §8, R223) | report each `as=` | 0 known |

### `tooltip-api` (Tooltip)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `ids={{ trigger }}` removed: nest the triggers with `asChild` | report each `ids` | core-frontend `NotificationsInbox.tsx:19-20`, agentic `AgentCard.tsx:72` |

Not breaking: `onOpenChange(open)` → `(open, details)`; `TooltipOpenChangeDetails` / `…Reason`; the `parent-close` reason (moved from "Existing lab overlays").

### `popover-api` (Popover)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `ids` removed | report | `NotificationsInbox.tsx:19` |

Not breaking: the keyed `PopoverOpenChangeDetails` / `…Reason` (DS exported no Popover details type); `imperative`, `item-press` and `action-press` are absent from the public union; `parent-close` (moved from "Existing lab overlays").

### `overflow-tooltip-api` (OverflowTooltip, report-only)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | Ark Tooltip underneath → the lab Tooltip (nesting with Ark overlays changes) | report text | 39 / 32 files, unaffected |

### `dropdown-menu-api` (DropdownMenu)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `modal` removed (it did nothing) | transform `dropdown-menu-modal-removed`: delete the attribute | 0 |
| 2 | `onHighlightChange={d => … d.highlightedValue …}` → `(value, details)` | inline arrow reading only `.highlightedValue` → `value =>`; report the rest | 3 (rules-lib `StepMenu` ×3 copies) |
| 3 | `DropdownMenuRadioGroup onValueChange={({ value }) => …}` → `(value, details)` | rewrite inline; report named | 5 / 4 files (2 inline, 3 named) |
| 4 | `highlightedValue={null}` now means "controlled, nothing highlighted" (was: uncontrolled); `defaultHighlightedValue` added | report every `highlightedValue` whose expression can be `null` | 3 files (`StepMenu`) |
| 5 | `ids`, part `id`s and `onRequestDismiss` removed | report | agentic `AgentCard.tsx:151`; rules-lib `StepMenu` ×3 `ids={{ content }}` |

Not breaking: the extra `details` argument on item `onSelect` and on checkbox item `onCheckedChange`; keyed type names (DS exported none); `parent-close`; the Props exports.

### `select-api` (Select, SelectSearchInput, FilterCascade)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | single `value` / `defaultValue` `['x']` → `'x'` / `null` | rewrite the literal when `multiple` is absent; report the rest | 159 `<Select` / 113 files |
| 2 | Ark `onValueChange({ value, items })`, `onOpenChange({ open })`, `onHighlightChange({ highlightedValue })` → `(v, details)` | transform `lab-callback-value-first`; inline `({ value })` with `value[0]` → `value`; report named handlers and `items` reads | same |
| 3 | `createListCollection` comes from the lab; `ids`, `onSelect`, `loopFocus`, `onInteractOutside` and `SelectPositioner contentProps` removed | rename the import; report the rest | `ids=` ~5 (DestinationForm, EnforcementFormDrawer, create-preview-rule-step) |
| 4 | `SelectSearchInput onChange={fn}` → `onValueChange={fn}`; `onClear` removed (`details.reason === 'clear-press'`) | transform `select-search-input-onvaluechange`: rename the attribute; report `onClear` | 20 / 20 files; `onClear` 0 |
| 5 | highlight: as `dropdown-menu-api` #4; DS `defaultHighlightedValue` kept | report a `null`-able `highlightedValue` | 0 |
| 6 | `FilterCascade` → `Select` + `SelectLevels`; `FilterCascadeCheckboxItem` → `SelectCheckboxItem` | report | `<FilterCascade` 2; checkbox item 2 / 2 files |
| 7 | `SelectButton as` removed (DS Button's polymorphism; §8, R223) | report each `as=` | 0 known |

Not breaking: keyed type names (DS exported none for Select; `FilterCascadeValueChangeDetails` has 0 imports), `SelectCheckboxItem` details, `onHighlight` aliases, `SelectLoadChildrenDetails`, the Props exports, `parent-close`. Apply and Cancel share `action-press`; an Apply that commits a changed draft also reports `onValueChange`, but an Apply that commits nothing is indistinguishable from Cancel (neither reported a reason in DS).

### `tree-api` (TreeView)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `TreeView.Item` → `TreeViewItem`; `multiSelect` → `multiple`; `TreeView` / `TreeViewItem` keep their names (R227) | yes: rename | `<TreeView` 2 files; items 10 / 2 files |
| 2 | `selectedIds` → `value` (`string \| null` single); `onSelectionChange(ids)` → `onValueChange(value, details)`; per-item `open` / `onOpenChange` → root `expanded` / `onExpandedChange`; `TREE_VIEW_INDENT_STEP` unexported | report (per-item open state moves to the root) | same 2 files |

### `slider-api` (Slider)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `onValueChangeEnd` → `onValueCommit` | transform `slider-commit`: rename the attribute | 0 |
| 2 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | 2 `<Slider`, 0 with `error` |
| 3 | `getAriaValueText({ value, index })` → `(value, index)`; `thumbCollisionBehavior` removed; `onValueChange(value)` gains `details` | rewrite inline `({ value, index })`; report the rest | 0 / 0 / 2 |

### `number-input-api` (NumberInput)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `value` / `defaultValue` `string` → `number \| null`; `onValueChange(details)` (Ark, `details.value` string, `details.valueAsNumber`) → `(value: number \| null, details)` with `details.valueAsString` | transform `number-input-value`: `value={String(e)}` / `e.toString()` → `value={e}`; an inline handler reading `.valueAsNumber` → the first param; report `.value` reads and `toPercentString(...)` | 8 / 5 files |
| 2 | `error` → `invalid` | transform `error-to-invalid` | 2 |
| 3 | `onValueInvalid({ reason, value, valueAsNumber })` → `(value, { reason: 'range-overflow' \| 'range-underflow', event?, valueAsString })` | report | 0 |
| 4 | `onValueCommit({ value, valueAsNumber })` → `(value: number \| null, { reason, event?, valueAsString })`; `onFocusChange({ focused })` → `(focused, { event })` (Ark shapes → lab) | report | 0 |
| 5 | Ark `ids`, `asChild`, `dir`, `translations.valueText` removed (final review minor 7) | report | 0 known |

### `input-api` (Input), `textarea-api` (Textarea), `password-input-api` (PasswordInput)

Each id is its own section with the same two rows.

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | `<Input … error` 28, `<Textarea … error` 9, PasswordInput 0 |
| 2 | inside a DS Field → the lab Field; `<Input id>` is named by the label | report text | — |

### `file-upload-api` (FileUpload)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `error` → `invalid` | transform `error-to-invalid` | 0 with `error` (5 `<FileUpload`) |
| 2 | `FileUploadRejection.errors` (Zag codes `FILE_INVALID_TYPE`, `FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `TOO_MANY_FILES`, `FILE_EXISTS`) → `reasons` (`file-type`, `file-too-large`, `file-too-small`, `too-many-files`, `file-exists`); `FileUploadErrorCode` → `FileUploadRejectionReason`; the `FileUploadError` render-prop's second argument is a reason | report each `.errors` read, code literal and `FileUploadErrorCode` import | 0 code reads; the 1 `onFileReject` (core-frontend `AvatarFileUpload.tsx:47`) reads nothing |
| 3 | `FileUploadTrigger` / `FileUploadItemAction` / `FileUploadItemDeleteTrigger` / `FileUploadItemReplaceTrigger` `as` removed (DS Button's polymorphism; §8, R223) | report each `as=` | 0 known |

Not breaking: `form`, the `details` arguments (a rejected Replace reports `picker`, as its success does).

### `field-api` (Field)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `FieldAction type='…'` (link color) → `color='…'`; `FieldActionType` → `FieldActionColor` | yes: rename the attribute and the type | 4 / 3 files, 0 pass `type` |
| 2 | `useFieldContext` (Ark) → `useField`; a Field's `disabled` now reaches `Select`; `FieldAction` renders `type="button"` | report | `useFieldContext` 0 |

### Lab-only, no section

Listbox, ToggleGroup, Toolbar and Canvas have no DS twin. Their renames are free, and §15 lists them as "no migration".

### At the swap (DS-internal, appended to `MIGRATION.md` "At the swap")

- `tabs-api`: the 3 DS call sites that pass a test id to `TabsList` (listed in `Tabs/API.md`).
- `switch-api`, `radio-group-api`, `select-api`, `tree-api`: regenerate the MCP and claude-design metadata (renamed exports).
- `field-api`: `components/Field` stories using `FieldAction type=` → `color=`.
- `file-upload-api`: the DS `lib/formatRejection.ts` and `lib/checkFile.ts` are replaced by the lab copies keyed by kernel reason; the DS `FileUploadError` tests move to reasons.

## 5. Non-goals

- Any behavior or look change, any new oracle bug fix, or any Storybook probe. The step is API-only, and existing tests that assert behavior pass unchanged except for renamed names.
- Additive items (§0.1), deferred and listed in `API_CONVENTIONS.md` (R214):
  - X5 `onHighlight` `reason`;
  - X6 `onLoadMore(details)`;
  - SEL6 `SelectSearchInput defaultValue`;
  - SEL7 and DM6 checkbox-item `defaultChecked` / radio-group `defaultValue` / `null`;
  - NI7 / FU5 `…Control` parts;
  - OT1 OverflowTooltip open triad and delays;
  - CheckboxGroup `required` / `form` and SegmentedControl `invalid` / `required` / `readOnly` / `form` (no DS oracle, R213; CheckboxGroup `required` means "at least one checked" when it lands);
  - controllers;
  - a DS `Link` twin (`Link type` stays, R209).
- Renaming `useSelectSearch`'s `searchValue` / `onSearchChange` (SEL5), `SelectClearTrigger` / `FileUploadItem*Trigger` (D5), and SearchModal's `imperative` query reason (D2).
- Writing the migrator (`packages/migrator`) or touching DS components: both happen at the swap.

## 6. Anti-goals

- **No behavior change.** Behavior stays 1:1 with DS: same DOM, ARIA, keys, pointer, timing, focus, formatting and look. The restored DS props (CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form`, `keepMounted`) copy DS behavior, and each is pinned by a DS-vs-lab test. A prop with no DS oracle is not "restored"; it is additive and deferred.
- Any diff under `packages/design-system/src/components/**` or `src/theme/**`.
- Ark, Zag, `@tanstack/*`, a date library or a new runtime dependency reachable from lab or behaviors code (`noArk.test.ts`).
- A component-private reason synonym, an `imperative` in a public union with no public sender, an `imperative` sent by a user path and hidden by an `Exclude<…, 'imperative'>` cast, an unkeyed details name, an inline details type, a method-syntax callback, an `error` prop, or `as` and `asChild` on one part. The conformance test (R219) fails on the checkable ones.
- `ref.current` in render, hand memoization, or new React Compiler bailouts.
- Kernel renames in one primitive only. A word is renamed in every primitive and every lab test that asserts it.

## 7. Decisions (numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R200 | Order: (0) the recon is copied and the gate baseline recorded; (1) the shared `changeDetails` and the kernel reason renames; (2) the `imperative`-for-user-action fixes; (3–15) one task per component group, each with its ledger section; (16) conventions, README and the conformance test. Kernel tasks go first because lab types narrow kernel unions. Each component task is self-contained and ends green. No probes, because no behavior changes; restored DS props are pinned by a jsdom test that renders DS and lab side by side (R213). | Low. |
| R201 | Ledger shape: one `<component>-api` id per component (X1). The §15 rule ids (`lab-callback-value-first`, `error-to-invalid`, `slider-commit`, `number-input-value`, `select-search-input-onvaluechange`, `dropdown-menu-modal-removed`, `details-type-names`) become names of shared migrator transforms. Each component row names the transform it runs, and §15 lists the transforms separately from the ids. `date-values` stays an id, because it is package-wide, not a component. | Low: naming only. |
| R202 | Kernel vocabulary (X2). `item-select` → `item-press`; `clear` → `clear-press`; `apply` / `cancel` → `action-press` (Calendar's precedent). Apply with a changed draft also reports `onValueChange` with `action-press`; an Apply that commits nothing is indistinguishable from Cancel, which is accepted (DS reported no reason at all; a consumer that must tell them apart reads its own draft). Slider `key` → `step-key`; Canvas `escape-key` → `escape` (the layer word); fileInput `remove` → `remove-press`; numberInput `range-overflow` / `range-underflow` (kebab like every reason). New words: `remove-press` (Select tags, Canvas unlink), `trigger-key` (Tree), `input-commit` on Slider (already a NumberInput word), `zoom-press` / `fit-press` (Canvas, R222) and the highlight word `close` (R221). No `replace-press`: a Replace is a picker, and its success and its rejection both report `picker`. The `…-key` words for a specific key (`zoom-key`, `move-key`, `delete-key`, `connect-key`, `step-key`) stay; `escape` stays a bare word because it is a dismiss reason shared by every layer. | Low: no DS consumer reads a reason (Ark details carry none). |
| R203 | `imperative` means "a kernel api call with no user event", never a user action (X3). The Select tag close sends `remove-press`; the SliderInput commit sends `input-commit`; a Slider mark click sends `track-press`; Tree ArrowRight / ArrowLeft / `*` send `trigger-key` on the data-driven path (`behaviors/treeNavigation.ts:64,70,76`) and the JSX-children fallback (`treePrimitive.ts:503,506`); highlights follow R221 and Canvas follows R222. The kernel task first greps every call that reaches a public callback with no reason (or `'imperative'`) and gives each the user word behind it. Each fix gets a test asserting `details.reason` that fails before the change. After that, each public union is built from its senders (never `Exclude<…, 'imperative'>` alone) and drops `imperative` unless a public api or the component itself with no user event sends it, with one typed cast per callback (X4). The kernel unions keep it. | Low. |
| R204 | Tabs, SegmentedTabs and SegmentedControl `onChange` → `onValueChange` are ledger rows with a codemod (SC1, ST1, T1). The lab code already has the new name; F1–F13 missed the ledger rows. | Low. |
| R205 | `SelectSearchInput` takes `value` + `onValueChange(value, details)`, with reasons `input-change` / `clear-press`, and drops `onClear` (the reason says it). `value` stays required, so details are the kernel shape built with the shared `changeDetails`, and `cancel()` has nothing to keep (as on every controlled kernel widget). `defaultValue` is additive and deferred. `useSelectSearch` keeps `searchValue` / `onSearchChange`: it is a hook result, so §5 does not apply, and the rename is churn (§0.2). `onValueChange={onSearchChange}` type-checks, since the extra argument is ignored. | Low. |
| R206 | Highlight: `highlightedValue={null}` is controlled with nothing highlighted, and `undefined` is uncontrolled (§1). `defaultHighlightedValue` is added (the kernel already takes it). The name `onHighlightChange` is kept (Ark / DS; a rename is churn). This is a lab change only (the header correction). The break is reported, because `StepMenu` passes a `null`-able id; with its handler (`d => d.highlightedValue && onHighlight(…)`) the pointer and keyboard still move the highlight. | Medium: a consumer that relied on `null` = uncontrolled sees a frozen highlight; the report names each site. |
| R207 | `keepMounted?: boolean` on `TabsContent` / `SegmentedTabsContent` replaces DS root `unmountOnExit={false}`. The children mount on the panel's first selection and then stay mounted while hidden: DS `lazyMount` + `unmountOnExit={false}`, the only combination a consumer uses. It sits on the content part (per-panel), as Radix `forceMount` / Base UI `keepMounted` do. The "visited" flag is set in render (`if (keepMounted && selected && !visited) setVisited(true)`), with no effect and no ref. | Low: 1 consumer. |
| R208 | FileUpload switches to the kernel rejection reasons and shape now (FU4): `{ file, reasons }` with `file-type` …. The `CODES` adapter is deleted. The lab gets its own `FileUpload/lib/formatRejection.ts`, keyed by reason, with the DS messages verbatim, and the lab `lib/checkFile.ts` returns reasons. The rendered messages stay identical; a test pins each message against the DS `formatRejection` for the mapped code. | Low: 0 consumers read the codes. |
| R209 | `FieldAction type` → `color` (FD2): on a `<button>`, `type` is the native attribute, and the lab forces `type="button"`. DS `Link` keeps `type` (no lab twin; the rename is recorded for its future twin). `definedProps` and `FieldControlScope` are unexported from `Field/index.ts`; internal imports from `./FieldContext` are unaffected (FD1). | Low. |
| R210 | Slider is exempt from `required` (§10). `aria-required` is not allowed on role `slider`, and a range input is never "missing". | Low. |
| R211 | `SwitchIndicator` keeps the test-id slot `--control`, so e2e locators survive the swap. This differs from Stepper, which renamed its slots with its parts. | Low. |
| R212 | `SelectClearTrigger`, `FileUploadItemDeleteTrigger` and `FileUploadItemReplaceTrigger` keep their names (D5). §8 says "`Trigger` opens something", but these names are DS / Ark ones with 12 uses, and the 9b `StepperTrigger` is the precedent. | Low. |
| R213 | Group form props come back with DS semantics, only where DS has them. CheckboxGroup gains `readOnly` (Ark `UseCheckboxGroupProps` has no `required` / `form`); RadioGroup gains `readOnly` / `form` (Ark `RadioGroup.RootProps`). SegmentedControl gains nothing (DS has no `invalid` / `required` / `readOnly` / `form`). The missing ones are additive and deferred (R214); CheckboxGroup `required`, when it lands, means "at least one checked" (custom validity on one input while the value is empty), never native `required` on every input. The kernel options are added in the same task as the lab prop. The exact attributes and the press / key behavior come from Ark's `use-checkbox-group.js` and Zag's connect (read, never copied) and are pinned by a DS-vs-lab jsdom test (render both with the prop, then compare `data-readonly` / `aria-readonly` / `form` and whether a click changes the value). The `API.md` "gone" rows are reversed. | Medium: a wrong `readOnly` lets a read-only form change; the parity test pins it. |
| R214 | Deferred additive items (§0.1; any time, no migration): X5 `onHighlight` `reason`; X6 `onLoadMore(details)`; SEL6; SEL7 / DM6 triads; NI7 / FU5 `…Control` parts; OT1; CheckboxGroup `required` / `form`; SegmentedControl `invalid` / `required` / `readOnly` / `form` (R213). The keyed aliases (`ListboxHighlightDetails`, `TreeViewHighlightDetails` (R227), `SelectHighlightDetails`) ship now, because they are names, and names are what break later. `API_CONVENTIONS.md` gets a "Deferred (additive)" list so the backlog is closed, not lost. | Low. |
| R215 | The lab owns `InputProps` / `TextareaProps` / `PasswordInputProps` (IN2) and no longer re-exports DS types. They are the native props minus `size`, plus `size`, `invalid`, `ref` and `TestableProps`. The cva variant key `error` stays an internal style input (`inputVariants({ error: invalid })`). | Low. |
| R216 | NumberInput's value is `number \| null` (§6, F6). The kernel holds the text (an uncontrolled `text` key) next to the controlled `value` key and derives the number, and the empty text is `null`. `set` keeps `createChange` and forces the change when the text changed, so `onValueChange` fires on every accepted text change as today; it writes `text` whenever accepted, and `sync` reformats only when a controlled value differs from the parsed text. The default `0` keeps the DS lab default (`'0'`). A controlled value equal to the parsed text keeps the text (so typing `1.` survives a round trip), and any other value reformats. `details.valueAsString` carries the display text. All callbacks use property syntax. `onValueInvalid` becomes `(value, { reason, event?, valueAsString })`, a notification. `onFocusChange(focused, details: NumberInputFocusDetails)` with `{ event }`, an exported type (the lab exports `NumberInputFocusChangeDetails`). Existing kernel tests keep their text assertions and call counts. | Medium: the kernel round-trip is the subtle part; Task 12 pins typing `1.`, `-`, `0.0` and paste under a controlled parent. |
| R217 | Each older `API.md` points at its ledger id (the Dialog precedent: `` ## Migration (`MIGRATION.md` → `<id>`) ``). It keeps its full today → lab table (including non-breaking rows), and `MIGRATION.md` holds only the breaks. Stale rows are fixed in the same task as their component. | Low. |
| R218 | The recon corrections in the header bind. Where the recon and the code disagree, the code wins, and the task records it in its commit body. | Low. |
| R219 | A conformance test, `lab/conventions.test.ts`, is a source scan with no TypeScript program, cheap like `noArk.test.ts`. It runs three checks: (a) every type exported from a lab `*/index.ts` whose name ends in `Details` is either `<Prefix><Key>(Change\|Commit\|Invalid)Details` with the verb required and the key from an allowlist (the §1 state keys plus `Width` for Drawer and `Focus` for NumberInput), or one of the verb-less action / notification forms `<Prefix>HighlightDetails` (the `ListHighlightDetails` aliases), `<Prefix>ResizeStartDetails`, `<Prefix>ItemSelectDetails`, `<Prefix>FileRejectDetails`, `<Prefix>LoadChildrenDetails`; the regex is checked against every current `index.ts` export and every old name before it is committed; (b) no lab non-test, non-story `.ts` / `.tsx` source declares an optional `error?:` member (object keys such as `Toast.tsx:42`'s icon map and `Field.tsx:105,128`'s `ids`, and story argTypes, are not props); (c) no `on[A-Z]\w*\?\(` method-syntax member in lab sources or in `packages/behaviors/src/primitives/**` and `behaviors/**` (`contract/**` and `tests/**` are adapter-contract fixtures and exempt, with a comment). A name it flags that the conventions allow joins its allowlist with a comment. The test uses no `data-slot`. | Low. |
| R220 | Step 10–12 drift: D1 (the Popover alias) is removed in the Popover task; D2 (SearchModal `imperative`, sent by the component itself on open) is kept and documented; D3 and D4 need nothing (FilterInput is internal and conforms when its twin is built). | Low. |
| R221 | Highlight reasons follow R203. The close-time clear (`menuPrimitive.ts:506`, `selectPrimitive.ts:1168`) sends the new highlight word `close`: it runs in the store subscriber, where the close reason is out of scope, a controlled `open={false}` reaches it too, and "the highlight went because the layer closed" is what a consumer needs. A Select content / branch row highlight from `select(value, event)` (`:710,715,746`) sends `keyboard` for a key event, `pointer` for a click, `imperative` only for the api with no event. The pointer-open highlight of the selected row (`:1199`) sends `pointer`. `DropdownMenuHighlightChangeReason` / `SelectHighlightChangeReason` are built from these senders and pinned with `Equals`. | Low: no DS consumer reads a highlight reason. |
| R222 | Canvas user paths stop sending `imperative`: the unlink press sends `remove-press`, Zoom in / out `zoom-press`, Fit `fit-press`, the `1` key `zoom-key` (`showAll` takes details). The mount auto-fit keeps `imperative` and is documented as the sender in `Canvas/API.md` (the SearchModal D2 precedent), so `CanvasViewportChangeReason` keeps `imperative`. Each `Canvas*ChangeDetails` is keyed to its own `Canvas*ChangeReason`. | Low: lab-only (no DS twin). |
| R223 | Button-derived parts drop DS Button's `as` and keep `asChild` (§8: one polymorphism prop per part; the Avatar precedent; `SelectApply` / `SelectCancel` already omit `as`): `FileUploadTrigger`, `FileUploadItemAction`, `FileUploadItemDeleteTrigger`, `FileUploadItemReplaceTrigger`, `SelectButton`, `SegmentedTabsTriggerButton` (`Omit<ButtonProps…, 'as'>`) and `TabsButton` (`Omit<ButtonBaseProps, 'as'>`). Each is pinned with `@ts-expect-error` on `as=` and gets a report row in its id. Done now, because removing `as` after the swap would be a break of its own. The final review (minor 1) found `SegmentedTabsButton`, `CalendarApplyButton`, `CalendarResetButton` and the re-exported `SegmentedControlButton` / `HoverCardAction` (now typed lab aliases of the DS components); `conventions.test.ts` pins every Button-derived part. | Low: 0 known uses. |
| R224 | The Slider kernel option is renamed with the lab prop: `onValueChangeEnd` → `onValueCommit` (`sliderPrimitive.ts:31,144,201`), same signature and timing, so the lab passes it by name and the kernel matches §3 like NumberInput's `onValueCommit`. | Low: lab-internal. |
| R225 | `imperative` senders (§4) are listed in full: OTPInput commit, the Canvas mount auto-fit (R222), the SearchModal query reset on each open (R220 D2, kept: it is the component's own reset; the open's cause is reported by `onOpenChange`, and a new word for one sender is churn) and Tour open / step changes from a step `effect` (already in `Tour/API.md`). Code, unions and `API.md`s already agreed; only §4's list was short (final review minor 5). | Low: docs only. |
| R226 | §11's "an author `id` on a part wins" is corrected to the code (final review minor 4): every non-root part with a kernel id throws in dev on a consumer `id` (`createParts.tsx`, kernel-wide, e.g. `TabsTrigger`, `AccordionTrigger`), and the lab omits `id` where it types the part (dropdown-menu-api #5, calendar-api 14). Adding author ids is not cheap: the kernel would have to re-derive every aria reference from them. It is additive, so it joins §16. A root or single-element control `id` still lands on the element. | Low: docs only; no consumer passes a part `id` the lab accepts today. |
| R227 | The lab tree twin keeps the DS names `TreeView` / `TreeViewItem` and adds `TreeViewCheckbox` (folder `lab/TreeView`); the interim lab names `Tree` / `TreeItem` / `TreeCheckbox` and the keyed `Tree…Details` types become `TreeView…` (final review, confirmed: tree-api clash). DS `components/Tree` is a different, still-needed concept: a presentational rail and indent layout (`indent` / `gap`, per-item collapse, no selection, keys or `role=tree`; its own story sends selecting users to `TreeView`) exported from the root barrel as `Tree`, `TreeItem`, `TreeItemContent`, `TreeItemHeader`, `useTreeDepth`, `useTreeIndent`. Taking its names would be an unrelated break of a component with no lab twin and a duplicate export in `src/index.ts`; `TreeView` is the DS / Ark name of the interactive widget. Only `TreeView.Item` (flat exports) and `multiSelect` remain as `tree-api` #1. | Low: a later rename of DS `Tree` (e.g. to a layout name) would free `Tree`, at the cost of its own ledger id. |
| R228 | A renamed callback is a pure rename only when the lab value type is assignable to every DS handler (final review, confirmed: segmented-control-api #1). SegmentedControl keeps `string \| null` (a form reset back to a `null` first value reports `null`; narrowing to `string` would lie), so `segmented-control-onvaluechange` renames and wraps the handler in a `null` guard (`v => { if (v !== null) fn(v); }`; an inline arrow gets `if (v === null) return;`), which is 1:1 with DS, whose `onChange` fired only for a truthy value. Checked with tsc against a `useState('a')` setter and a `string`-typed handler. The scan of every other renamed callback: Tabs / SegmentedTabs (`string` → `string`), SelectSearchInput (`string`), Slider `onValueCommit` (`number[]`) and OTPInput `onValueCommit` (B2 rule) stay as written; Calendar #3 and DateRangeInput #2 already report handlers; DateInput #2 and TimeInput #2 now report every handler (the value changes from `DateValue` / `TimeValue` to ISO strings, so a typed parameter or setter fails, not only `.hour` reads). | Low. |

## 8. Constraints

Everything in steps 1–12 applies:
- the lab layout and the `index.ts` / `API.md` / test / story set per widget; `API_CONVENTIONS.md` binding;
- `noArk.test.ts`; React Compiler with 0 new bailouts (`pnpm compiler:audit` in both packages; the pre-existing DS bailout in `src/utils/syncLayerZIndex.ts` and the 2 biome warnings in `lab/FileUpload` are not ours); no new dependencies;
- `data-testid` locators only, never `data-slot` or `data-scope`; every fix gets a test that fails without it; mocks are restored in `afterEach`;
- stories: no wrapper components, no inline arrow callbacks in JSX (named handlers before `return`), overlays start closed. Stories change only where a renamed prop or callback appears in them;
- type tests use `Equals` from `lab/testing/typeEquals.ts` for each renamed type, each new reason union, and each removed prop (`// @ts-expect-error` on a JSX use);
- behaviors tests with `cd packages/behaviors && npx rstest run <path>`; after a kernel change the lab imports, `pnpm --filter @wallarm-org/behaviors build` before the DS typecheck; DS with `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`;
- the DS components stay untouched; the swap happens later in one go.
