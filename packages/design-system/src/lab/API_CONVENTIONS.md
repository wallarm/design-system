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

**Status.** The violation tables record the survey before step 9b. Steps 9b–12 fixed their twins;
step 13 fixed the rest (spec `2026-12-02-behaviors-lab-step13-conventions-design.md`). What
remains is additive and listed under §16 Deferred. Each "Violations" heading below keeps one line
per former row: the component, its recon id (step 13 recon `violations.md`, or the step 9b
backlog) and the `MIGRATION.md` id that records the fix. `lab/tests/conventions.test.ts` (R219) checks
§2 property syntax, §4 keyed details names and §10 `invalid`.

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
it holds: `expanded` (TreeView), `page` / `pageSize` (Pagination), `step` (Stepper), `status` (Avatar,
read-only state: callback only). Never fire on mount. Never a type-level controlled/uncontrolled
union. `undefined` means uncontrolled; "nothing selected" is `null`.

**Why.** One spelling per idea lets a consumer (or an agent) write any widget from memory; domain
keys where `value` would be ambiguous (Pagination has two states, page and page size) read better
than `value` + `pageSizeValue`.

**UI SDK.** §2 "Keys are `open`, `value` or `checked`. Use another key only for genuinely new
state". Its Pagination uses `page` / `defaultPage` / `onPageChange` (`core/.../pagination.ts:75-87`).

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- HoverCard `defaultOpen`: fixed in step 9b, `hover-card-api` (not breaking).
- DropdownMenu radio group and checkbox item triads (DM6): deferred, §16.
- Pagination `count` → `total`: fixed in step 9b, `pagination-api`.
- DropdownMenu and Select highlight triads (DM8, SEL8, X8): fixed in step 13, `dropdown-menu-api`,
  `select-api`.

## 2. Callback shape: `(value, details)`, always

**Rule.** Every state callback is `on<Key>Change(next, details)`. The new value comes first, bare;
`details` is the kernel `ChangeDetails<Reason>` (`reason`, `event?`, `source`, `cancel()`,
`canceled`) plus
named extra keys (`pageSize`, `valueAsNumber`, `index`, ...). No callback receives only an object,
and none receives only the value with no details. Action handlers (`onSelect`) get
`(details)` with at least `event`.

Notification callbacks get `(value, { reason, event?, source, ...extra })` with **no** `cancel()` /
`canceled`: read-only state (Avatar `onStatusChange`), commits (`onValueCommit`) and rejected
input (`onValueInvalid(char, { index, event? })`). A veto there either means nothing or leaves the
UI wrong (a loaded photo kept hidden). The lab wrapper builds a fresh `{ reason, event, source }`
object for these; for cancelable callbacks it passes the kernel's details object through **as is**
(`cancel()` / `canceled` close over kernel state, so a spread copy breaks the veto).

`source` says how the user caused it (`mouse`, `touch`, `pen`, `keyboard`, `virtual`,
`programmatic`, `agent`; UI SDK's union), for analytics and focus choices, never for behavior. Every
exported `…Details` type carries it (gate: `conventions.test.ts`). Keep the source after an
`await`: wrap the later change in `withSource(details.source, …)` (`@wallarm-org/behaviors`).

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

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Pagination `onPageChange` / `onPageSizeChange`: fixed in step 9b, `pagination-api`.
- Stepper `onStepChange`: fixed in step 9b, `stepper-api`.
- Avatar `onStatusChange`: fixed in step 9b, `avatar-api`.
- HoverCard `onOpenChange` details: fixed in step 9b, `hover-card-api`.
- OTPInput `onValueChange` / `onValueInvalid`: fixed in step 9b, `otp-input-api`.
- FileUpload `onValueChange` / `onFileReject` details (FU2): fixed in step 13, `file-upload-api`.
- DropdownMenu checkbox item `onCheckedChange` and item `onSelect` details (DM7): fixed in step 13,
  `dropdown-menu-api`.
- Ark-details roots (A2, C2, S2, R2, SEL11, TR4, DM4, DM5): fixed in step 13, `accordion-api`,
  `checkbox-api`, `switch-api`, `radio-group-api`, `select-api`, `tree-api`, `dropdown-menu-api`.
- NumberInput property-syntax callbacks and fresh notification details (NI2–NI4): fixed in step
  13, `number-input-api`.
- `onHighlight` reason and `onLoadMore(details)` (X5, X6): deferred, §16.

## 3. Commit callbacks: `on<Key>Commit`

**Rule.** "The user finished changing the value" is `onValueCommit(value, details)` on every
widget that has it. `…End` / `…Complete` are not used for interactions.

**Why.** Three spellings of one idea live in the lab today.

**UI SDK.** §1 "`on<Key>Commit` when the user finishes changing a value: Slider's `onValueCommit`";
§2 "OTPInput when every slot is filled".

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Slider `onValueChangeEnd` (SL1): fixed in step 13, `slider-api` (transform `slider-commit`).
- OTPInput `onValueComplete`: fixed in step 9b, `otp-input-api`.

## 4. Details and reason types: one named type per callback

**Rule.** Export `<Component><Key>ChangeDetails` and `<Component><Key>ChangeReason` per callback,
**always keyed, even when the component has one callback** (`SelectValueChangeDetails`,
`SelectOpenChangeDetails`, `HoverCardOpenChangeDetails`, `StepperStepChangeDetails`). Commit and
other notification callbacks follow the same pattern with their own verb
(`OTPInputValueCommitDetails` / `OTPInputValueCommitReason`). Reasons come from the kernel
vocabulary, UI SDK's words (`item-press`, `trigger-press`, `trigger-hover`, `trigger-focus`,
`item-hover`, `list-navigation`, `previous-press`, `next-press`, `close-press`, `press`,
`outside-press`, `escape-key`, `focus-out`, `focus-in`, `input-change`, `paste`, `imperative`,
`shortcut`, `clear-press`, `action`, `anchor-hidden`, `parent-close`, `remove-press`,
`track-press`, `step-key`, `input-commit`, `item-removed`, `page-hide`, ...; see the generated
`docs/reasons.md`) plus a few of ours (`preset-press`, `zoom-input`, `aspect-ratio-change`,
`range-overflow`, `range-underflow`, `zoom-press`, `fit-press`, `content-commit`, and the
highlight word `close`), never a component-private synonym. `escape-key` is the dismiss word
(ArrowLeft closing a submenu too); arrows, Home, End and typeahead are `list-navigation`; a key
that opens is `trigger-press`; other specific keys are `<name>-key` (`step-key`, `zoom-key`,
`move-key`, `connect-key`) (R202). `imperative` is a

kernel api call with no user event, never a user action (R203). `source` is not part of the
reason; never encode `agent` into a reason (R203). `parent-close` is a layer reason:
the kernel sends it to an open overlay whose logical parent layer closes. `zoom-input` is a zoom
set from outside the crop surface, such as a slider driving a controlled `zoom`; `zoom-input` and
`aspect-ratio-change` keep their UI SDK spellings. Renaming a kernel reason (e.g. `escape-key` → UI
SDK `escape-key`) is a kernel-wide decision, never a per-component one. No inline `{ ... }`
details types in props.

A reason union lists **exactly** the reasons that callback can send through the lab's public API
today. `imperative` appears only where something public sends it: OTPInput commit when a
controlled `value` fills the code; Canvas viewport on the mount auto-fit (R222); Command query
reset on each open (R220 D2: the component's own reset, also after a user's open, whose reason
`onOpenChange` reports); Tour open and step changes from a step `effect`'s `show` / `next` /
`goto` / `dismiss` (R225). It joins the other unions with the controllers (§12).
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

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Select shared details (SEL1): fixed in step 13, `select-api`.
- Unkeyed details names and missing `…Reason` types, Tabs (T2), SegmentedTabs (ST2), Tooltip
  (TT1), Popover alias (P1), DropdownMenu (DM1), Accordion (A1), Checkbox and CheckboxGroup (C1),
  Switch (S1), RadioGroup (R1), SegmentedControl (SC2), Slider (SL2, SL1), TreeView (TR1): fixed in
  step 13, each in its `<component>-api` "Not breaking" paragraph. ToggleGroup (TG1) and Listbox
  (L1) have no DS twin, so no ledger section.
- Kernel reason synonyms (X2, DM2, SEL2, SL3) and `imperative` sent for user actions (X3, SEL3,
  TR2, SL4): fixed in step 13 in the kernel; the public unions list only what their senders send
  (X4).
- NumberInput details and reason exports (NI5): fixed in step 13, `number-input-api`.
- OTPInput inline details: fixed in step 9b, `otp-input-api`.
- FileUpload details (FU2) and kernel rejection reasons (FU4): fixed in step 13,
  `file-upload-api`.

## 5. `onChange` is the native event, nothing else

**Rule.** `onChange` only ever means the DOM `ChangeEvent` of a native `input` / `textarea` the
part renders (Input, Textarea, PasswordInput, SliderInput). Any value-level callback is
`on<Key>Change`.

**Why.** A consumer spreading `register()` from a form library onto a part expects the native
event; a same-named callback with a string breaks silently.

**UI SDK.** §10 React: "Omit the element props that clash: `value`, `defaultValue`, `onChange`".

`useSelectSearch` keeps `searchValue` / `onSearchChange` (R205): it is a hook result, not a
prop of an element with a native `onChange`, so this rule does not apply, and the rename would be
churn (§0.2). `onValueChange={onSearchChange}` type-checks, since the extra argument is ignored.

**Violations.** Fixed in step 13; see `MIGRATION.md`:

- SelectSearchInput `onChange` (SEL4): `select-api` #4 (transform
  `select-search-input-onvaluechange`); `useSelectSearch` kept (SEL5, R205).
- SegmentedControl `onChange` (SC1): `segmented-control-api`.
- SegmentedTabs `onChange` (ST1): `segmented-tabs-api`.
- Tabs `onChange` (T1): `tabs-api`.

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

**Violations.** Fixed in steps 9b, 11 and 13; see `MIGRATION.md`:

- NumberInput `number | null` value with internal text (NI1): fixed in step 13,
  `number-input-api` (transform `number-input-value`).
- OTPInput `string` value: fixed in step 9b, `otp-input-api`.
- DateInput, DateRangeInput, TimeInput, Calendar ISO values: fixed in step 11, `date-values`,
  `date-input-api`, `date-range-input-api`, `time-input-api`, `calendar-api`.
- Accordion single value `string | null` (A3) and Select single value (SEL11): fixed in step 13,
  `accordion-api`, `select-api`.

## 7. Open state and overlays

**Rule.** `open` / `defaultOpen` / `onOpenChange(open, details)` on every overlay root
(Popover, Tooltip, HoverCard, DropdownMenu, Select). Placement is one `positioning` object
(kernel `PositionOptions`: `placement`, `offset`, `gutter`, `flip`, `sameWidth`, ...), not flat
props. Besides the physical sides, `placement` takes `inline-start` and `inline-end` (with `-start` and
`-end`), which swap right to left; `data-side` always names the physical side. A Tour step takes the
physical sides only, as DS. Timers are `openDelay` / `closeDelay`. No dead props.

Dialog, Drawer and Popover take `dismissible` (default true) and `onDismissAttempt(details)`:
`dismissible={false}` while it holds unsaved work refuses Escape, an outside press, focus leaving and
an agent's close, and the app asks "Discard changes?" in `onDismissAttempt` (`details.reason` is
`escape-key`, `outside-press` or `imperative`; focus leaving is refused without it). Triggers, close
parts, a parent's close and the app's own `open` always close it.

A Dialog's or Drawer's close part takes `action(event, details)`: it runs on the press, which then
closes the panel. While the Promise it returns is running, the part has `data-pending` and
`aria-busy`, and only a parent's close and the app's own `open` close the panel; "Loading" is
announced after a second. When it fails, the panel stays open and the root's `onActionError(error)`
hears why. Any other async button uses `useAction` (`@wallarm-org/behaviors/react`).

A close that gives focus back gives it to the trigger, else what had focus before, as DS does. When
neither can take it (a row deleted from its own menu, a button disabled meanwhile), focus goes where
the overlay it opened from would return, else to what followed the trigger, never to the page. An
overlay an agent opened leaves the person's focus where it is. An overlay built outside the lab gets
the same from `createReturnFocus`, and the Dialog, Popover, Menu and Select primitives take
`finalFocus`.

**Why.** `positioning` with `placement:` appears 82 / 70 times in consumers and is already
Ark-compatible, so it survives the swap untouched. UI SDK's flat `side` / `align` would rewrite all
of them for no behavior gain.

**UI SDK.** Same triad (§2). It uses flat `side`, `align`, `sideOffset` (§5) and `delay` /
`closeDelay` (§1). **Not adopted**: consumer cost, no defect.

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- HoverCard triad and details: fixed in step 9b, `hover-card-api`. Its pinned `positioning` and
  delays stay pinned (additive later).
- DropdownMenu `modal` (DM3): fixed in step 13, `dropdown-menu-api` #1 (transform
  `dropdown-menu-modal-removed`).
- OverflowTooltip open triad and delays (OT1): deferred, §16.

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
- Button-derived parts omit DS Button's `as` (R223).
- Data APIs (`items`) only for collections (Listbox, TreeView, Select).

**Why.** `asChild` has 312 consumer uses and is what DS already documents; switching to UI SDK's
`render` prop would touch every one for no behavior gain. Two polymorphism props on one part is
the actual defect.

**UI SDK.** §4 parts (it names tab bodies `Panel`, not `Content`, and tabs `TabsTab`: **not
adopted**, rename-only churn on 14 `TabsContent` + 3 `AccordionContent` files). §4 "A feature that
needs its own element is a part"; "Inferable props". React decisions: "`render` is the only way...
No `as`, no `asChild`" — **not adopted** (consumer cost); the "no `as`" half is.

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Avatar `as`: fixed in step 9b, `avatar-api`.
- Button-derived parts' `as` (R223): fixed in step 13, `file-upload-api` #3, `select-api` #7,
  `segmented-tabs-api` #3 / #4, `tabs-api` #4, `segmented-control-api` #3, `hover-card-api` #5,
  `calendar-api` 15; `conventions.test.ts` pins every part.
- Switch `SwitchControl` → `SwitchIndicator` (S3) and RadioGroup part names (R4): fixed in step
  13, `switch-api`, `radio-group-api`.
- `…Control` parts for OTPInput, NumberInput (NI7) and FileUpload (FU5): deferred, §16.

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

**Violations.** Fixed in step 13 (and step 11 for the date fields); see `MIGRATION.md`:

- `error` → `invalid` (IN1, SL5, NI6, FU1): `input-api`, `textarea-api`, `password-input-api`,
  `slider-api`, `number-input-api`, `file-upload-api` (transform `error-to-invalid`; OTPInput has
  its own row in `otp-input-api`, the date fields run the transform in their step 11 ids). The lab owns the Input-family props (IN2).
- RadioGroup `readOnly` / `form` (R3): restored with DS semantics (R213), `radio-group-api`.
- CheckboxGroup `readOnly` (C3): restored with DS semantics (R213), `checkbox-api`;
  `required` / `form` deferred, §16.
- SegmentedControl `invalid` / `required` / `readOnly` / `form` (SC3): deferred, §16 (no DS
  oracle, R213).
- FileUpload `form` (FU3): added in step 13, `file-upload-api` (not breaking).
- Slider `required` (SL6): exempt (R210): `aria-required` is not allowed on role `slider`.

## 11. ids, test ids, analytics

**Rule.**

- `ref` and all consumer `data-*` / `aria-*` / `id` / event props land on the real interactive
  element (metrics contract criteria 1–9, unchanged). `className`, `style` and `data-testid` stay
  on the visual wrapper. Wrapper-level components keep their `ANALYTICS_GAPS.md` (R71).
- `data-testid` cascades through `TestableProps` / `TestIdProvider` / `useTestId` with
  `{base}--{slot}` (test-id pattern, unchanged; e2e locators survive the swap).
- No `ids` prop. The kernel derives part ids (`useId()`) and owns every id another part
  references: a part with a kernel id takes no author `id`. The lab omits `id` from such a part's
  props where it types them (Popover, Tooltip, DropdownMenu, Command, Calendar, Drawer, Select
  parts), and the kernel throws in dev on one passed anyway (`createParts.tsx`, e.g. `TabsTrigger`,
  `AccordionTrigger`). An `id` on a root or a single-element control (Checkbox's input) lands on
  the element (R226).
- No analytics props, no Ark/Zag types in props, no `dir` (read from the DOM).

**Why.** Analytics and test ids are the two contracts consumers and e2e already rely on; they are
the reason the API may break elsewhere but not here. `ids` was an Ark escape hatch for wiring
parts across roots; the kernel wires them.

**UI SDK.** §4 "The author's value wins for... `id`, `aria-label`..."; §1 "No `dir` prop".

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Stepper `ids`: fixed in step 9b, `stepper-api`.
- `ids` on the Ark-backed twins (C4, S5, TT2, P2, DM9, SEL11): reported by `checkbox-api`,
  `switch-api`, `tooltip-api`, `popover-api`, `dropdown-menu-api`, `select-api`.

## 12. Hooks, context and render props

**Rule.** No public component-context hooks and no `RootProvider` + `use<Component>()` pairs.
Custom parts style by `data-*` attributes. Exported hooks are allowed only as integration seams
that are not the component's own state:

- `useField`, `useFieldControl`, `useFieldSet` (a third-party control joining a lab Field),
- data hooks: `useSelectSearch`, `useAsyncOptions`, `useVirtualizer`, `useFilePreviewUrl`,
  `useClientPagination`.
- `usePopoverOpen` (`{ open, close }` of the enclosing Popover, for a part built inside it, as
  DS NotificationCenter and ChatPermissions use Ark `usePopoverContext()`; no other state).

Driving a component from outside is controlled props today; a `create<Name>Controller()` API is
additive and deferred. Render functions only where the content is per-row data (`SelectLevels`
`renderContent`, level render functions).

**Why.** Context hooks freeze the internal state shape into public API; UI SDK found the same.
Consumers use none of them (0 uses of `useStepper`, `StepperRootProvider`, `useStepperContext`,
`usePaginationSizeContext`).

**UI SDK.** §8 "Component contexts stay internal. No public `use<Component>()` hooks"; §8
controllers.

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Stepper RootProvider and context hooks: fixed in step 9b, `stepper-api`.
- Pagination `usePaginationSizeContext`: fixed in step 9b, `pagination-api`.
- Field internals `definedProps` / `FieldControlScope` (FD1): unexported in step 13, `field-api`.

## 13. Exported types naming

**Rule.** Every part exports `<Component><Part>Props`. Callback types per §4. Variant unions as
`<Component>Variant` / `<Component>Size` / `<Component>Color`. Root state type, if ever exported,
is `<Component>State`. No `Ark*`, no `Ds*` aliases in public names.

**Why / UI SDK.** §7 render state naming; lab already follows it except below.

**Violations.** Fixed in step 9b / step 13; see `MIGRATION.md`:

- Pagination details shape: fixed in step 9b, `pagination-api` #4.
- Missing part Props exports for DropdownMenu (DM10), Select (SEL10) and Field (FD3): added in
  step 13, `dropdown-menu-api`, `select-api`, `field-api` (not breaking).
- FieldAction `type` → `color` and its type (FD2): fixed in step 13, `field-api` #1.

## 14. Deliberately not adopted from UI SDK

| UI SDK | Lab keeps | Reason |
| --- | --- | --- |
| `render` prop, no `asChild` | `asChild` | 312 consumer uses |
| `side` / `align` / `sideOffset` | `positioning` object | 82 consumer uses, Ark-compatible |
| `data-open` / `data-checked` presence attrs | `data-state` | DS CSS and look parity key on it |
| `TabsTab`, `TabsPanel`, `AccordionPanel` | `TabsTrigger`, `TabsContent`, `AccordionContent` | rename-only churn |
| `delay` | `openDelay` | rename-only churn |
| controllers, `T extends string` generics on value roots | — | additive; defer until asked |

## 15. Migration ledger and transforms

Naming (R201): one `@wallarm-org/migrator` entry `<component>-api` per component with breaks;
`date-values` is the one package-wide id. Rule-wide names (`error-to-invalid`, …) are not ids:
they are shared migrator transforms, and each `MIGRATION.md` row names the transform it runs.
The rows themselves live in `MIGRATION.md`; this section is the index.

| id | Component | Step |
| --- | --- | --- |
| `progress-api` | Progress | 9b |
| `avatar-api` | Avatar | 9b |
| `hover-card-api` | HoverCard | 9b |
| `pagination-api` | Pagination | 9b |
| `stepper-api` | Stepper | 9b |
| `otp-input-api` | OTPInput | 9b |
| `scroll-area-api` | ScrollArea | 10 |
| `dialog-api` | Dialog | 10 |
| `drawer-api` | Drawer | 10 |
| `command-api` | Command | 10 |
| `toast-api` | Toast | 10 |
| `tour-api` | Tour | 10 |
| `date-values` | DS barrel, package | 11 |
| `format-date-time-api` | FormatDateTime, DS formatters | 11 |
| `date-input-api` | DateInput | 11 |
| `time-input-api` | TimeInput | 11 |
| `calendar-api` | Calendar | 11 |
| `date-range-input-api` | DateRangeInput | 11 |
| `image-cropper-api` | ImageCropper | 12 |
| `checkbox-api` | Checkbox, CheckboxGroup | 13 |
| `switch-api` | Switch | 13 |
| `radio-group-api` | RadioGroup | 13 |
| `segmented-control-api` | SegmentedControl | 13 |
| `accordion-api` | Accordion | 13 |
| `segmented-tabs-api` | SegmentedTabs | 13 |
| `tabs-api` | Tabs | 13 |
| `tooltip-api` | Tooltip | 13 |
| `popover-api` | Popover | 13 |
| `overflow-tooltip-api` | OverflowTooltip (report-only) | 13 |
| `dropdown-menu-api` | DropdownMenu | 13 |
| `select-api` | Select, SelectSearchInput, FilterCascade | 13 |
| `tree-api` | TreeView | 13 |
| `slider-api` | Slider | 13 |
| `number-input-api` | NumberInput | 13 |
| `input-api` | Input | 13 |
| `textarea-api` | Textarea | 13 |
| `password-input-api` | PasswordInput | 13 |
| `file-upload-api` | FileUpload | 13 |
| `field-api` | Field | 13 |

The `inline-edit-date-api` changes (value casts removed, 0 consumers) are DS-internal and sit under
"At the swap"; their consumer row is `inline-edit-api` #4. Listbox, ToggleGroup, Toolbar and Canvas have no DS twin: their renames need no
migration.

| Transform | Rewrites | Run by |
| --- | --- | --- |
| `lab-callback-value-first` | Ark details → `(value, details)`: inline arrows reading `.value` / `.checked` / `{ value }` become the first parameter; named handlers are reported | `checkbox-api`, `switch-api`, `radio-group-api`, `accordion-api`, `select-api` |
| `error-to-invalid` | the `error` attribute → `invalid`; `error={false}` deleted | `input-api`, `textarea-api`, `password-input-api`, `slider-api`, `number-input-api`, `file-upload-api`, `date-input-api`, `time-input-api`, `date-range-input-api` (`otp-input-api` has its own `error={false}` row) |
| `slider-commit` | the `onValueChangeEnd` attribute → `onValueCommit` | `slider-api` |
| `number-input-value` | `value={String(e)}` / `e.toString()` → `value={e}`; an inline handler reading `.valueAsNumber` → the first parameter; reports the rest | `number-input-api` |
| `select-search-input-onvaluechange` | `SelectSearchInput` `onChange` → `onValueChange`; reports `onClear` | `select-api` |
| `segmented-control-onvaluechange` | `SegmentedControl` `onChange` → `onValueChange`, guarding `null` (`v => { if (v !== null) fn(v); }`) unless the handler's parameter accepts `null` (R228) | `segmented-control-api` |
| `dropdown-menu-modal-removed` | deletes the DropdownMenu `modal` attribute | `dropdown-menu-api` |
| `details-type-names` | type imports of a renamed DS-exported details name | none today: every renamed details name was lab-only, and `AccordionValueChangeDetails` keeps the DS name with a new shape (`accordion-api` #3) |

## 16. Deferred (additive)

Additive, so any time and with no migration (R214). Each line names its recon id.

- X5: `onHighlight` details carry a `reason` (Listbox, TreeView, Select). The keyed aliases
  `ListboxHighlightDetails` / `TreeViewHighlightDetails` / `SelectHighlightDetails` already ship.
- X6: `onLoadMore(details)` (Listbox, TreeView, Select).
- SEL6: `SelectSearchInput` `defaultValue` (uncontrolled search).
- SEL7: `SelectCheckboxItem` `defaultChecked` triad.
- DM6: DropdownMenu radio group `defaultValue` / `null`, checkbox item `defaultChecked`.
- NI7: NumberInput `…Control` parts.
- FU5: FileUpload `…Control` parts.
- OT1: OverflowTooltip open triad, `openDelay` / `closeDelay`, `TestableProps`.
- C3: CheckboxGroup `required` / `form` (no DS oracle, R213). `required`, when it lands, means "at
  least one checked" (custom validity on one input while the value is empty), never `required` on
  every input.
- SC3: SegmentedControl `invalid` / `required` / `readOnly` / `form` (no DS oracle, R213).
- Controllers (`create<Name>Controller()`, §12); a DS `Link` twin (`Link type` stays, R209).
- L2-06: `confirm()` renders through `ConfirmHost`; no lab controller is exported.
- An author `id` on a part with a kernel id, with the kernel re-deriving the aria references from
  it (§11, R226).

## 17. Agent surface

Every behaviors primitive a lab twin renders (`packages/behaviors/src/primitives/**/*Primitive.ts`)
declares an `agent` key (`AgentSurface`, `@wallarm-org/behaviors`), so an AI agent reads and
changes a lab component the way a person does, and nothing a person sees changes.
`packages/behaviors/src/agent/agentKeys.test.tsx` fails on a `definePrimitive` there without one.
Lab-local `*.primitive.ts` files (the Canvas story examples)
are not scanned and need none: without an `agent` key the bridge offers them no actions (D1).

- Adapters take UI SDK's verbs (`setValue`, `setOpen`, `setChecked`, `open`, `close`, `next`,
  `previous`, `goto`, `select`, `setAll` on a checkbox group, which checks or unchecks every
  enabled checkbox, `run` on a command, which clicks one command the page shows, `setValue` on an
  autocomplete, which writes the text, `setQuery` on a combobox, which writes the text and filters,
  `insert(text or token)` and `removeToken(id)` on a token input, `insert(text or token)` on a
  trigger menu, which writes into its editor, and `setOpen`, and `remove` on a file input), one `set<Key>` per controlled key an agent may change (history
  restores through `set<Key>`). `{}` declares that an agent changes nothing. A file input takes
  only `remove(name)`, one file it holds by its name, and never adds files, since a person picks
  them.
- An adapter takes the agent's arguments after the api and validates them: it throws a message the
  model can act on (a menu's `setChecked` on a closed menu says to open it first).
- `read(state, api)` projects what the model can't read raw, like a select's value as its leaves'
  labels; state it can't use stays out (a select's draft and highlight).
- `items` gives a list's items as data, with collapsed branches, when they aren't rendered;
  `closed: true` refuses a label the list doesn't have; `reveals: true` marks a component whose
  closed items hide other components (accordion, tabs, pagination), which a step opens to look
  behind and puts back; `secret: true` never shows the value (OTP).
- `expect` is a read-only step every component takes: it checks the value, checked state or row
  text a component has now and changes nothing, so no adapter declares it.
- A step that changes a key its component commits (a slider's or a number input's `value`) fires
  `on<Key>Commit` once as the step ends, with `source: 'agent'`; a change that didn't take commits
  nothing. `commitsItself: true` marks a component that fires its own commit (OTP, once its last
  cell fills), so a step adds none.
- An agent change has reason `imperative` where the api takes one, else the pressed part's own
  (`press` for a checkbox, `item-press` for a list's item), with `source: 'agent'`. A reason union
  never gains `agent`.
- An agent's `setOpen(false)` on a Dialog, Drawer or Popover is a dismissal (`api.dismiss()`):
  `dismissible={false}` refuses it and tells `onDismissAttempt` with `source: 'agent'`. A button the
  agent presses inside, like Save, still closes it.
- `preview(value)` shows an option without choosing it, and `null` puts the page back
  (`createPreview`). The preview is its own controlled key beside `value`, with `onPreviewChange`:
  a form and the history see only the value, which changes once a person keeps the preview.
- `requiresHuman` marks the agreeing button `data-agent-human`, so an agent step on it is refused.
