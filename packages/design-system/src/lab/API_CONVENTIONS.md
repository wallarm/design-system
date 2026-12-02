# Lab-wide public API conventions (step 9b)

Binding for every lab twin (step 9b spec R133). Swap-time migrations: `MIGRATION.md`.

Scope: every lab twin in `packages/design-system/src/lab/*`, the API that DS gets when it swaps to
the twins in one go. Behavior and look stay 1:1 with DS; the public API is the best
forward-looking one, breaking where that pays, with one migration entry per break.

Sources surveyed: all 30 lab `API.md` + component sources, `lab/README.md`, step 1 spec §5.6 (the
original ten rules), step 9 spec R115, kernel `packages/behaviors/src/kernel/types.ts`
(`ChangeDetails`), UI SDK 220c1a0 `contributing/api-guide.md` (cited as "UI SDK §n") and
`.agents/experts/react/decisions.md`, `docs/metrics/contract.md`, `docs/test-id-pattern.md`, and
1150 consumer files importing the DS (core-frontend 759, rules-frontend 101, deployment-mgmt 88,
discovery 83, security-testing-ui 50, flow-mgmt 36, ip-acl 33; `.claude/worktrees` and `dist`
excluded).

Paths below are relative to `packages/design-system/src/lab/`.

**Status.** The violation tables record the survey before step 9b; their file:line references are
from that survey. The rows for Pagination, Stepper, Avatar, Progress, HoverCard and OTPInput are
fixed in step 9b: each twin's `API.md` has its final API and `MIGRATION.md` its breaks. The rest
is the backlog, step 9b spec §6 (F1–F13).

## 0. How decisions were made

1. **Break now or never.** The swap is the one free breaking window. A decision that would be
   breaking later is decided here; anything additive (a new optional prop, a generic, a
   controller, an extra part) is deferred. It can ship any time without a migration.
2. **Rename only to remove an inconsistency inside the lab or a real defect.** Matching UI SDK is
   a tiebreaker, not a reason. Each rename costs a codemod rule and consumer churn.
3. **UI SDK wins ties** because the kernel is ported from it: its callback shape, details object,
   reason vocabulary and value rules are already what the primitives speak, so following them
   means less adapter code in each twin.
4. **Consumer counts decide the hard cases.** Where UI SDK and today's DS disagree and consumers
   lean on the DS form heavily (`asChild` 312 uses, `positioning=` 82, `TooltipTrigger` 103), the
   DS form stays.

## 1. Controlled state: one triad per state key

**Rule.** Every piece of state a user can control gets `x` / `defaultX` / `onXChange`. The key is
`value`, `checked` or `open`; a different key only for genuinely different state, named for what
it holds: `expanded` (Tree), `page` / `pageSize` (Pagination), `step` (Stepper), `status` (Avatar,
read-only state: callback only). Never fire on mount. Never a type-level controlled/uncontrolled
union. `undefined` means uncontrolled; "nothing selected" is `null`.

**Why.** One spelling per idea lets a consumer (or an agent) write any widget from memory; domain
keys where `value` would be ambiguous (Pagination has two states, page and page size) read better
than `value` + `pageSizeValue`.

**UI SDK.** §2 "Keys are `open`, `value` or `checked`. Use another key only for genuinely new
state". Its Pagination uses `page` / `defaultPage` / `onPageChange` (`core/.../pagination.ts:75-87`).

**Violations.**

| Where | Today | Fix |
| --- | --- | --- |
| `HoverCard/HoverCard.tsx:29-30` | `open` + `onOpenChange`, no `defaultOpen` | add `defaultOpen` (additive) |
| `DropdownMenu/DropdownMenuRadioGroup.tsx:13-18` | `value` only, no `defaultValue`, `value: string` (no `null`) | add `defaultValue`; type `string \| null` (additive) |
| `DropdownMenu/DropdownMenuCheckboxItem.tsx:16` | `checked` required (controlled only) | optional + `defaultChecked` (additive, widening) |
| `Pagination/Pagination.tsx:29` | `count` = number of items, while Stepper `count` (`Stepper/Stepper.tsx:32`) = number of steps | rename to `total` (the kernel and UI SDK name). **Breaking**; 3 consumer call sites (wallarm-cloud-console, plus a worktree copy), all codemod-able |

## 2. Callback shape: `(value, details)`, always

**Rule.** Every state callback is `on<Key>Change(next, details)`. The new value comes first, bare;
`details` is the kernel `ChangeDetails<Reason>` (`reason`, `event?`, `cancel()`, `canceled`) plus
named extra keys (`pageSize`, `valueAsNumber`, `index`, ...). No callback receives only an object,
and none receives only the value with no details. Action handlers (`onSelect`) get
`(details)` with at least `event`.

Notification callbacks get `(value, { reason, event?, ...extra })` with **no** `cancel()` /
`canceled`: read-only state (Avatar `onStatusChange`), commits (`onValueCommit`) and rejected
input (`onValueInvalid(char, { index, event? })`). A veto there either means nothing or leaves the
UI wrong (a loaded photo kept hidden). The lab wrapper builds a fresh `{ reason, event }` object
for these; for cancelable callbacks it passes the kernel's details object through **as is**
(`cancel()` / `canceled` close over kernel state, so a spread copy breaks the veto).

All callback props use property syntax (`onX?: (value, details) => void`), never method syntax
(`onX?(…)`), so `strictFunctionTypes` checks handlers contravariantly.

**Why.** `onValueChange={setValue}` works with no wrapper; `cancel()` gives every widget a veto
(unsaved changes before switching tab); `reason` feeds analytics without DOM listeners. Steps 1–8
already do this; step 9 reverted to DS shapes only to postpone the decision (R115: "decided at
swap time"). This is that decision. A mixed lab (half `(value, details)`, half `({ value })`) is
the worst outcome: consumers can never guess.

**UI SDK.** §2 "The new value comes first, then the details... Every callback that hears about a
value gets a details object, even one with only `event`". §3 for `ChangeDetails`.

**Consumer cost.** Today DS `onValueChange` / `onCheckedChange` mostly take Ark details:
`details => f(details.value)` (116 `details.value` reads, 91 `({ value })` / `e.value` reads,
68 `onCheckedChange`). `onOpenChange` is already bare boolean in DS (197 of 677 are
`onOpenChange={setOpen}`), so it does not move. Codemod: for an inline arrow whose parameter is
only read as `p.value` / `p.checked` / `{ value }`, rewrite to `(value) => ...`; report the rest
(handlers passed by name, `p` passed on).

**Violations (all breaking).**

| Where | Today | Becomes |
| --- | --- | --- |
| `Pagination/Pagination.tsx:42` | `onPageChange({ page, pageSize, reason })` | `onPageChange(page, { pageSize, reason, event, cancel })` |
| `Pagination/Pagination.tsx:43` | `onPageSizeChange({ pageSize, reason })` | `onPageSizeChange(pageSize, details)` |
| `Stepper/useStepper.ts:30`, `Stepper/Stepper.tsx:80` | `onStepChange({ step, reason })` | `onStepChange(step, details)` (the kernel shape at `Stepper.tsx:35` already) |
| `Avatar/Avatar.tsx:33` | `onStatusChange({ status, reason })` | `onStatusChange(status, details)` |
| `HoverCard/HoverCard.tsx:30` | `onOpenChange(open)` | `onOpenChange(open, details)` (additive in practice: an extra arg) |
| `InputOTP/OTPInput.tsx:38` | `onValueChange({ value, valueAsString, reason })` | `onValueChange(value, details)`; see §6 for `value` |
| `InputOTP/OTPInput.tsx:40` | `onValueInvalid({ value, index })` | `onValueInvalid(char, { index, event })` |
| `FileUpload/FileUpload.tsx:45` | `onValueChange(files)` | `onValueChange(files, details)` (extra arg: non-breaking) |
| `FileUpload/FileUpload.tsx:47` | `onFileReject(rejections)` | `onFileReject(rejections, details)` (extra arg). Name kept: one component, 1 consumer use |
| `DropdownMenu/DropdownMenuCheckboxItem.tsx:17` | `onCheckedChange(checked)` | `onCheckedChange(checked, details)` (extra arg) |
| `DropdownMenu/DropdownMenuItem.tsx:16`, `...CheckboxItem.tsx:23`, `...RadioItem.tsx:21` | `onSelect()` | `onSelect(details)` with `event` (extra arg; 108 consumer `onSelect=`, none break) |

## 3. Commit callbacks: `on<Key>Commit`

**Rule.** "The user finished changing the value" is `onValueCommit(value, details)` on every
widget that has it. `…End` / `…Complete` are not used for interactions.

**Why.** Three spellings of one idea live in the lab today.

**UI SDK.** §1 "`on<Key>Commit` when the user finishes changing a value: Slider's `onValueCommit`";
§2 "OTPInput when every slot is filled".

**Violations (breaking).** `Slider/Slider.tsx:27` `onValueChangeEnd` → `onValueCommit`.
`InputOTP/OTPInput.tsx:39` `onValueComplete({ value, valueAsString })` → `onValueCommit(value,
details)`. NumberInput already uses `onValueCommit` (kernel `numberInputPrimitive.ts:35`). 0
consumer uses of either old name.

## 4. Details and reason types: one named type per callback

**Rule.** Export `<Component><Key>ChangeDetails` and `<Component><Key>ChangeReason` per callback,
**always keyed, even when the component has one callback** (`SelectValueChangeDetails`,
`SelectOpenChangeDetails`, `HoverCardOpenChangeDetails`, `StepperStepChangeDetails`). Commit and
other notification callbacks follow the same pattern with their own verb
(`OTPInputValueCommitDetails` / `OTPInputValueCommitReason`). Reasons come from the kernel
vocabulary as the kernel spells it today (`item-press`, `trigger-press`, `previous-press`,
`next-press`, `close-press`, `press`, `outside-press`, `escape`, `pointer`, `focus`,
`input-change`, `paste`, `imperative`, `shortcut`, `clear-press`, `action-press`, `preset-press`,
`target-missing`, `parent-close`, `zoom-input`, `aspect-ratio-change`, ...), never a
component-private synonym. `parent-close` is a layer reason: the kernel sends it to an open overlay
whose logical parent layer closes. `zoom-input` is a zoom set from outside the crop surface, such as
a slider driving a controlled `zoom`; `zoom-input` and `aspect-ratio-change` keep their UI SDK
spellings. Renaming a kernel
reason (e.g. `escape` → UI SDK `escape-key`) is a kernel-wide decision, never a per-component one.
No inline `{ ... }` details types in props.

A reason union lists **exactly** the reasons that callback can send through the lab's public API
today. `imperative` appears only where something public sends it (OTPInput commit when a
controlled `value` fills the code); it joins the other unions with the controllers (§12).
Widening a reason union later is a minor change: document that handlers `switch` on `reason`
with a `default`. The kernel keeps its wider union; the lab narrows it at the boundary with one
typed cast per callback.

**Why.** One type for two callbacks means its `reason` union claims reasons the callback can
never send (`Select` open reasons on a value change). Keyed names are also what DS exports today
(`AccordionValueChangeDetails`, `AvatarStatusChangeDetails`, `PaginationPageChangeDetails`,
`TourStepChangeDetails`, `FilterDropdownOpenChangeDetails`), and consumers import them
(`AccordionValueChangeDetails` in sessions-api, agentic-layer and a cloud-console worktree), so
an unkeyed lab name is itself a break; a keyed name never needs a second rename when a second
callback appears.

**UI SDK.** §2 "it's a named, exported type"; §3 "Export a reason union per callback".

**Violations (type-only).** `Select/Select.tsx:46,61` share `SelectChangeDetails` (`:18`).
Unkeyed names to rename: `TabsChangeDetails`, `TooltipChangeDetails`,
`DropdownMenuChangeDetails`, `DropdownMenuRadioGroupChangeDetails`, `AccordionChangeDetails`
(back to the DS name `AccordionValueChangeDetails`), `CheckboxChangeDetails`,
`CheckboxGroupChangeDetails`, `SwitchChangeDetails`, `RadioGroupChangeDetails`,
`ToggleGroupChangeDetails`, `ListboxChangeDetails`, `SegmentedControlChangeDetails`,
`SliderChangeDetails` / `SliderEndDetails`, `TreeSelectDetails` / `TreeCheckDetails` /
`TreeExpandDetails`. None of them exports a `…Reason` type yet. Inline details:
`InputOTP/OTPInput.tsx:39-40`, `FileUpload` (none yet). Only names DS exported need a
migration (codemod renames type imports); lab-only names are free.

## 5. `onChange` is the native event, nothing else

**Rule.** `onChange` only ever means the DOM `ChangeEvent` of a native `input` / `textarea` the
part renders (Input, Textarea, PasswordInput, SliderInput). Any value-level callback is
`on<Key>Change`.

**Why.** A consumer spreading `register()` from a form library onto a part expects the native
event; a same-named callback with a string breaks silently.

**UI SDK.** §10 React: "Omit the element props that clash: `value`, `defaultValue`, `onChange`".

**Violations (breaking).** `Select/SelectSearchInput.tsx:17-18` `value` + `onChange(value:
string)` → `value` + `onValueChange(value, details)`; `useSelectSearch`'s result
(`Select/useSelectSearch.ts:32`) is spread into it, so rename `onSearchChange` →
`onValueChange` there too, or return `{ value, onValueChange }` under a `searchProps` key. 30
consumer mentions of `SelectSearchInput`; codemod renames the JSX attribute.

## 6. Value types

**Rule.**

- Selection: `string` single, `string[]` with `multiple`, `null` for none (discriminated by
  `multiple`). Object values only on Select (`V` generic, `itemToValue`).
- Numbers are `number`, empty is `null`. The text a user is typing is internal state, not the
  value.
- A code / token entry is the joined `string` (OTP), never an array of cells.
- Files are `File[]`.
- Dates and times are ISO strings, never `@internationalized/date` objects (R172): a calendar date
  is `YYYY-MM-DD`; a time is `HH:mm` / `HH:mm:ss` by granularity; a local date-time is
  `YYYY-MM-DDTHH:mm[:ss]` (the `datetime-local` value; hour granularity `THH:00`), with no zone; a
  month is `YYYY-MM`. A calendar range is `[start, end | null]` (a `null` end while the end is
  being picked), a range field's value is `[start, end]`, and no range is `null`. Instant display
  props (`FormatDateTime`, charts) take `string | Date | number` and are not calendar values.
  Helpers (`isISODate`, `addDays`, `isoTime`, `withTime`, `toLocalDateTime`, `dateRangePreset`, …)
  ship from the kernel `date/` module.
- A value with three or more shapes uses `mode` (`'single' | 'multiple' | 'range'`) instead of
  `multiple`.

**Why.** Plain JSON values serialize into URLs, forms and query keys with no adapter and can be
compared with `===`. Zag's string number exists because Zag has no internal text state; the
kernel can keep the text itself (UI SDK does).

**UI SDK.** §2 "`value` is `string`... Nothing selected is `null`"; "Formatted values use their
standard string: dates `YYYY-MM-DD`, times `HH:mm`"; §14 Calendar "values are ISO strings";
NumberInput `value?: number | null` (`core/.../number-input.ts:99`); OTPInput `value?: string`
(`otp-input-api.ts:59`).

**Violations (breaking).**

| Where | Today | Becomes | Consumers |
| --- | --- | --- | --- |
| `NumberInput/NumberInput.tsx:27` (kernel `numberInputPrimitive.ts:29-36`) | `value: string`, `details.valueAsNumber` | `value: number \| null`; text internal; `details.valueAsString` kept for display | 3 `<NumberInput` |
| `InputOTP/OTPInput.tsx:20,38` | `value: string[]`, `valueAsString` | `value: string` (cells derived) | 2 (core-auth) + 1 test mock |
| DS `DateInput` / `DateRangeInput` / `TimeInput` / `Calendar` (step 11) | `DateValue`, `RangeValue`, `DateValue[]`, `onChange` | ISO strings and tuples + `onValueChange` | 4 `<DateInput`, 7 files import `@internationalized/date` helpers |

NumberInput needs a kernel change (the primitive holds the text and exposes the number); flag
it for the twin's next step rather than this step if the kernel work is not scheduled.

## 7. Open state and overlays

**Rule.** `open` / `defaultOpen` / `onOpenChange(open, details)` on every overlay root
(Popover, Tooltip, HoverCard, DropdownMenu, Select). Placement is one `positioning` object
(kernel `PositionOptions`: `placement`, `offset`, `gutter`, `flip`, `sameWidth`, ...), not flat
props. Timers are `openDelay` / `closeDelay`. No dead props.

**Why.** `positioning` with `placement:` appears 82 / 70 times in consumers and is already
Ark-compatible, so it survives the swap untouched. UI SDK's flat `side` / `align` would rewrite all
of them for no behavior gain.

**UI SDK.** Same triad (§2). It uses flat `side`, `align`, `sideOffset` (§5) and `delay` /
`closeDelay` (§1). **Not adopted**: consumer cost, no defect.

**Violations.** `HoverCard/HoverCard.tsx:29-30` (§1, §2). `DropdownMenu/DropdownMenu.tsx:22-25`
`modal` "kept, does nothing" → remove (report-only migration; 0 consumer uses on one line).
HoverCard has no `positioning` (pinned by design, fine) and no `openDelay` / `closeDelay`
(pinned; additive later).

## 8. Parts and composition

**Rule.**

- Flat named exports, `<Component><Part>`; no namespaces (unchanged, user's decision).
- Fixed part names: `Trigger` opens something, `Content` (overlay and tab/accordion body),
  `Item`, `Indicator`, `Label`, `Description`, `Group`, `GroupLabel`, `Separator`, `Control`
  (the editable element inside an `…Input`), `Error`.
- A feature that needs its own element is a part, not a boolean (`SelectSearchInput`,
  `SwitchIndicator variant='icons'` instead of `a11yMode`).
- A part never takes what it can infer from context (`AccordionContent` takes no `value`).
- **`asChild` is the only polymorphism.** No `as` prop. `className` / `style` are plain (no
  render-function `className`).
- Data APIs (`items`) only for collections (Listbox, Tree, Select).

**Why.** `asChild` has 312 consumer uses and is what DS already documents; switching to UI SDK's
`render` prop would touch every one for no behavior gain. Two polymorphism props on one part is
the actual defect.

**UI SDK.** §4 parts (it names tab bodies `Panel`, not `Content`, and tabs `TabsTab`: **not
adopted**, rename-only churn on 14 `TabsContent` + 3 `AccordionContent` files). §4 "A feature that
needs its own element is a part"; "Inferable props". React decisions: "`render` is the only way...
No `as`, no `asChild`" — **not adopted** (consumer cost); the "no `as`" half is.

**Violations.** `Avatar/Avatar.tsx:36-45` `as: 'span' | 'button'` beside `asChild` → drop `as`;
`as='button'` becomes `asChild` + `<button>` child (breaking; 1 consumer `as=` on Avatar,
core-frontend `AvatarRow.tsx`, codemod-able; the DS's own FileUploadTrigger / NavRail callers
move). `OTPInput`, `NumberInput`, `FileUpload` render
their editable cells internally (R71 wrapper-level analytics): exporting `…Control` parts is the
composition seam the metrics contract asks for (§"Auto-rendered interactive defaults") — additive,
defer.

## 9. Size, variant, color

**Rule.** `size`, `variant`, `color` on the root, read by parts through context; per-item override
only where DS has one. Value vocabularies are the DS ones as they are today (they are the Figma
names; renaming them is a design-token decision, not an API one). Booleans that pick a mode become
a string union when a third mode appears.

**Why.** Look must stay 1:1; these props are the look switches and consumers use them everywhere.

**UI SDK.** None (it is unstyled: "A look is a class", §4). The lab keeps DS's props because
this is the styled layer.

**Violations.** None that need a break. Noted, not changed: `Tabs` sizes `'small' | 'medium'`
vs `Avatar` sizes `'sm' | 'md' | 'lg'` vs `Progress` `'xs'…` (DS token names, out of scope);
`Select/SelectInput.tsx:19` and `Toolbar/ToolbarItem.tsx:127` carry `'inline-edit'` as a size
(a DS shape; leave).

## 10. Form props and field state

**Rule.**

- Validity is **`invalid`**, everywhere. `error` is not a prop name (the `FieldError` part is the
  message).
- Every form control takes the whole set: `name`, `form`, `required`, `readOnly`, `disabled`,
  `invalid`, with `data-disabled` / `data-readonly` / `data-required` / `data-invalid`. A group
  (RadioGroup, CheckboxGroup, SegmentedControl) takes them for all its items.
- Own prop wins over the lab `Field`, key by key; `undefined` never erases the Field's value (R56,
  unchanged).
- `disabled` means what the pattern says, documented per part (composite items stay focusable;
  options and radios are skipped; form controls are natively disabled).

**Why.** `invalid` is what the Field, `aria-invalid`, Checkbox, RadioGroup, Select and UI SDK all
say; `error` survives only on the controls that were ported with DS props. Half the form controls
spelling it one way is the inconsistency consumers hit.

**UI SDK.** §5 "Form props, matching HTML: `name`, `value`, `form`, `required`, `readOnly`,
`disabled`. Every form control takes the whole set"; field state `invalid`.

**Violations.**

| Where | Fix | Breaking? | Consumers |
| --- | --- | --- | --- |
| `Input` (DS `InputProps`, `Input/Input.tsx:13`), `Textarea/Textarea.tsx:15`, `PasswordInput/PasswordInput.tsx:16`, `Slider/Slider.tsx:41`, `NumberInput/NumberInput.tsx:32`, `InputOTP/OTPInput.tsx:49`, `FileUpload/FileUpload.tsx:65` | `error` → `invalid` | yes, attribute rename codemod | `<Input … error` 28, `<Textarea … error` 9, `<NumberInput … error` 2, `<DateInput … error` 2 (DS-side future twins: `DateInput`, `FilterInput`, `TemporalCore`) |
| `RadioGroup/RadioGroup.tsx:16-31` | add `readOnly`, `form` (API.md says `readOnly` "gone", `form` per item) | no (additive) | — |
| `Checkbox/CheckboxGroup.tsx:16-27` | add `required`, `readOnly`, `form` | no | — |
| `SegmentedControl/SegmentedControl.tsx:25-35` | add `invalid`, `required`, `readOnly`, `form` | no | — |

## 11. ids, test ids, analytics

**Rule.**

- `ref` and all consumer `data-*` / `aria-*` / `id` / event props land on the real interactive
  element (metrics contract criteria 1–9, unchanged). `className`, `style` and `data-testid` stay
  on the visual wrapper. Wrapper-level components keep their `ANALYTICS_GAPS.md` (R71).
- `data-testid` cascades through `TestableProps` / `TestIdProvider` / `useTestId` with
  `{base}--{slot}` (test-id pattern, unchanged; e2e locators survive the swap).
- No `ids` prop. Part ids derive from the root `id` (else `useId()`); an author `id` on a part
  wins for that part.
- No analytics props, no Ark/Zag types in props, no `dir` (read from the DOM).

**Why.** Analytics and test ids are the two contracts consumers and e2e already rely on; they are
the reason the API may break elsewhere but not here. `ids` was an Ark escape hatch for wiring
parts across roots; the kernel wires them.

**UI SDK.** §4 "The author's value wins for... `id`, `aria-label`..."; §1 "No `dir` prop".

**Violations (breaking, report-only).** `Stepper/Stepper.tsx:23` and `Stepper/useStepper.ts:74`
keep `ids` (README says `ids` is gone lab-wide). 9 consumer files pass `ids=` (Ark components);
the migration reports each for manual review.

## 12. Hooks, context and render props

**Rule.** No public component-context hooks and no `RootProvider` + `use<Component>()` pairs.
Custom parts style by `data-*` attributes. Exported hooks are allowed only as integration seams
that are not the component's own state:

- `useField`, `useFieldControl`, `useFieldSet` (a third-party control joining a lab Field),
- data hooks: `useSelectSearch`, `useAsyncOptions`, `useVirtualizer`, `useFilePreviewUrl`,
  `useClientPagination`.

Driving a component from outside is controlled props today; a `create<Name>Controller()` API is
additive and deferred. Render functions only where the content is per-row data (`SelectLevels`
`renderContent`, level render functions).

**Why.** Context hooks freeze the internal state shape into public API; UI SDK found the same.
Consumers use none of them (0 uses of `useStepper`, `StepperRootProvider`, `useStepperContext`,
`usePaginationSizeContext`).

**UI SDK.** §8 "Component contexts stay internal. No public `use<Component>()` hooks"; §8
controllers.

**Violations (breaking, 0 consumers).** `Stepper/index.ts:9-18,34` exports `StepperRootProvider`,
`useStepper`, `useStepperContext`, `useStepperItemContext` → drop (Ark's RootProvider pattern).
`Pagination/index.ts:2` `usePaginationSizeContext` → drop.

## 13. Exported types naming

**Rule.** Every part exports `<Component><Part>Props`. Callback types per §4. Variant unions as
`<Component>Variant` / `<Component>Size` / `<Component>Color`. Root state type, if ever exported,
is `<Component>State`. No `Ark*`, no `Ds*` aliases in public names.

**Why / UI SDK.** §7 render state naming; lab already follows it except below.

**Violations.** `Pagination/Pagination.tsx:7-10` imports DS details as `DsPagination…` and
re-exports widened ones under the DS names: fine internally, but the exported
`PaginationPageChangeDetails` changes shape with §2 (the details no longer carry `page`) — the
migration entry for `onPageChange` covers it.

## 14. Deliberately not adopted from UI SDK

| UI SDK | Lab keeps | Reason |
| --- | --- | --- |
| `render` prop, no `asChild` | `asChild` | 312 consumer uses |
| `side` / `align` / `sideOffset` | `positioning` object | 82 consumer uses, Ark-compatible |
| `data-open` / `data-checked` presence attrs | `data-state` | DS CSS and look parity key on it |
| `TabsTab`, `TabsPanel`, `AccordionPanel` | `TabsTrigger`, `TabsContent`, `AccordionContent` | rename-only churn |
| `delay` | `openDelay` | rename-only churn |
| controllers, `T extends string` generics on value roots, `source` in details, `dismissible` / `onDismissAttempt`, `pending` actions | — | additive; defer until asked |

## 15. Migration ledger (one `@wallarm-org/migrator` entry each)

Naming: a component whose swap carries several breaks gets one entry `<component>-api`; a
cross-component rule gets a rule name.

| id | Component | Change | Codemod |
| --- | --- | --- | --- |
| `lab-callback-value-first` | Accordion, Checkbox, CheckboxGroup, RadioGroup, Switch, SegmentedControl, Tabs, SegmentedTabs, Select, Slider, ToggleGroup, Tree | Ark details → `(value, details)` | rewrite inline arrows reading `.value` / `.checked`; report named handlers |
| `pagination-api` | Pagination | `onPageChange({page,pageSize})` → `(page, {pageSize})`; same for `onPageSizeChange`; `count` → `total`; `type` / `getPageUrl` / `PaginationEllipsis index` / `usePaginationSizeContext` removed; `useClientPagination` returns `total`; root `id` verbatim | rewrite + rename (3 call sites ×2); report the rest |
| `stepper-api` | Stepper | `onStepChange({step})` → `(step, details)`; `StepperPrevTrigger` / `StepperNextTrigger` → `StepperPrevious` / `StepperNext` (+ `data-slot`, test-id slot); `ids` removed; `StepperRootProvider` / `useStepper*` removed | rewrite (2 call sites ×7 files) + rename; report `ids`, removed exports, `--prev-trigger` strings |
| `avatar-api` | Avatar | `onStatusChange({status})` → `(status, details)`; `as` removed; button attrs move to the child | rewrite both (1 file, `AvatarRow`) |
| `progress-api` | Progress | `showLabel` → `showValue`; `value` required; `ProgressColorEnum` unexported; `data-slot` `progress-label` → `progress-value`; Ark markup gone | rename; report the rest |
| `hover-card-api` | HoverCard | `ids` removed; trigger `value?: string`; Ark DOM attrs gone | remove trigger-only `ids` (+ nested Tooltip `ids`); report the rest |
| `otp-input-api` | OTPInput | `value: string[]` → `string`; `onValueChange` → `(value, details)`; `onValueComplete` → `onValueCommit`; `onValueInvalid` → `(char, {index,event})`; `error` → `invalid` (`error={false}` deleted); Ark `asChild`/`ids`/`dir` gone | partial rewrite; report state, named handlers, `vi.mock`s (2 core-auth sites + 1 mock) |
| `number-input-value` | NumberInput | `value` string → `number \| null` | report (3 consumers) |
| `slider-commit` | Slider | `onValueChangeEnd` → `onValueCommit` | rename |
| `error-to-invalid` | Input, Textarea, PasswordInput, NumberInput, Slider, FileUpload, DateInput, TimeInput, DateRangeInput | `error` → `invalid` | rename attribute (OTPInput has its own rule in `otp-input-api`) |
| `select-search-input-onvaluechange` | SelectSearchInput, `useSelectSearch` | `onChange(string)` → `onValueChange` | rename attribute / key |
| `dropdown-menu-modal-removed` | DropdownMenu | `modal` removed | report-only |
| `details-type-names` | every lab component with a callback | unkeyed `<C>ChangeDetails` → `<C><Key>ChangeDetails` (§4) | rename type imports of DS-exported names; lab-only names need nothing |
| `date-values` | DS barrel, package | `@internationalized/date` re-exports → the kernel `date/` helpers (ISO strings); `parseDate` returns an ISO string; the `@internationalized/date` peer dependency dropped | rewrite `today(getLocalTimeZone())`, `new CalendarDate`, `.add` / `.subtract`, `new Time`; report the rest |
| `date-input-api` | DateInput | ISO value, `onChange` → `onValueChange(value, details)`, `minValue` / `maxValue` → `min` / `max`, `isRequired` → `required`, `placeholderValue` removed, segment emission rules | literals and renames; report the rest |
| `time-input-api` | TimeInput | as `date-input-api`, value `HH:mm[:ss]` | literals and renames; report the rest |
| `calendar-api` | Calendar | `type` → `mode`, ISO single / `[start, end \| null]` values, `onValueChange`, `min` / `max`, `month` triad, presets as ISO or names, removed context exports | renames and `[]` literals; report the rest |
| `date-range-input-api` | DateRangeInput | `{ start, end }` → `[start, end]` ISO tuple, `onValueChange`, removed sub-part exports | report |
| `format-date-time-api` | FormatDateTime, DS formatters | a date-only string is local midnight; `1 month ago` inside a month | report-only |
| `inline-edit-date-api` | InlineEdit `Date` / `DateTime` / `Time` | value casts (`dateValueCast.ts`) removed | at the swap (0 consumers) |
| `image-cropper-api` | ImageCropper | `ImageCropperContext` / `ImageCropperApi` removed → `zoom` triad + `onCropChange` + `cropImage`; `outputSize` → `aspectRatio`; `ImageCropperExportOptions` → `CropImageOptions`; Zag markup gone (root `dir="ltr"` included) | `aspectRatio` from a literal or same-file const; rename the type; report the rest |

Non-breaking additions (no migration): HoverCard `defaultOpen` and `HoverCardOpenChangeDetails` /
`…Reason`; Progress rest props on the progressbar, `ProgressSize`; Avatar `AvatarImage id`,
`AvatarSize`, `AvatarStatus`; DropdownMenuRadioGroup
`defaultValue` / `null`; DropdownMenuCheckboxItem `defaultChecked`; extra `details` arg on
HoverCard / FileUpload / DropdownMenu item callbacks; group form props (§10).
