# Lab swap migration ledger

Every lab break against DS, one `@wallarm-org/migrator` entry per id (one `<component>-api` id per
component, plus the package-wide `date-values`); rule-wide names such as `error-to-invalid` are
shared migrator transforms that the rows run, not ids (R201). Written at the swap from this file;
see `API_CONVENTIONS.md` §15. One section per component, one row per break; DS-internal edits for
the swap are under "At the swap" at the end.

## progress-api (Progress)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `progress-api` #1 | `<Progress value={v} showLabel />` → `<Progress value={v} showValue />` | yes: rename the JSX attribute on `Progress` from `@wallarm-org/design-system/Progress`, any value expression | 1 (gen-ui) + DS stories; 0 external |
| `progress-api` #2 | `value` required (type only): `<Progress />` → `value={null}` or a number | report: the intent is unknown; `tsc` flags each site | 0 |
| `progress-api` #3 | `ProgressColorEnum` no longer exported: `color={ProgressColorEnum.WOrange}` → `color='w-orange'` | yes: member access → its literal (static map from `constants.ts`), drop the import specifier; report dynamic uses (`Object.values(ProgressColorEnum)`) | 0 |
| `progress-api` #4 | `data-slot` `progress-label` → `progress-value` | report: grep CSS, `querySelector` and test locators | 0 |
| `progress-api` #5 | Ark markup gone (root auto `id`, `dir`, `data-max`, `data-scope` / `data-part`, `--percent`): `[data-scope=progress][data-part=range]` → `[data-slot=progress-range]` | report | 0 |
| `progress-api` #6 | Behavior: the `progress` primitive clamps (OB-3/4/7 fixed): a value above `max` reads `max` ("100%", `aria-valuenow=max`, `complete`), below `min` reads `min`, `NaN` reads `0`, `min == max` is 100%; `complete` starts at `value >= max` | report: grep `value` expressions that can leave `[min, max]` | 0 |

## avatar-api (Avatar)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `avatar-api` B1 | `onStatusChange={({ status }) => f(status)}` / `(d) => f(d.status)` → `onStatusChange={status => f(status)}` | yes: inline arrow or same-file function (incl. `useCallback`): `{ status }` → `status`, `p.status` → first param, `p.reason` / `p.event` → `details.*` (add a second param), annotation `AvatarStatusChangeDetails` → `AvatarStatus` (fix the import); report imported handlers, pass-on of `p`, spreads | 1 (core-frontend `AvatarRow.tsx`) |
| `avatar-api` B2 | `<Avatar as="button" …>{kids}</Avatar>` → `<Avatar asChild …><button type="button">{kids}</button></Avatar>` | yes for literals: wrap the children in `<button type={avatarType ?? "button"}>`, move `disabled` / `name` / `value` / `form` / `type` onto it, delete `as="span"`, delete `as` beside `asChild`; report dynamic `as={x}` and spreads | 1 (core-frontend `AvatarRow.tsx`) |
| `avatar-api` B3 | typed button attributes on the root (`<Avatar asChild disabled>`, `<Avatar as="button" type="submit">`) → on the child element | yes (part of the B2 rewrite); report a non-JSX child | 0 |
| `avatar-api` B4 | `AvatarStatusChangeDetails = { status }` → `{ reason, event? }`; annotate the status with `AvatarStatus` | yes through B1; report leftovers (`tsc` fails on `{ status }` destructured from a string) | 1 (core-frontend `AvatarRow.tsx`) |

Not breaking: the new type exports (`AvatarSize`, `AvatarStatus`, `AvatarStatusChangeReason`),
`AvatarImage id`, `details.event`, the dropped Zag markup (`dir`, `data-scope` / `data-part`,
`avatar:` ids). Type only, no row: `size` no longer admits `null` (cva `VariantProps`); 0 known uses.

## hover-card-api (HoverCard)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `hover-card-api` #1 | `<HoverCard ids={{ trigger: id }}>` + `<Tooltip ids={{ trigger: id }}>` → no `ids`: nest `HoverCardTrigger` and `TooltipTrigger asChild` on the one element, either order | yes for an object literal with only `trigger`: drop it and the matching `ids` on the nested `<Tooltip>`, leave an orphaned `useId()` to lint; report every other shape (`ids.content`, a spread, a variable) | 0 in apps; 1 in-repo DS story |
| `hover-card-api` #2 | `HoverCardTrigger` props = Ark `Trigger` props, `value: string \| number \| readonly string[]` → button props, `value?: string` (the `TooltipTrigger` shape) | report: a non-string `value` on `HoverCardTrigger` (`tsc` flags it) | 0 |
| `hover-card-api` #3 | Ark DOM gone: trigger `id`, `dir`, `data-scope` / `data-part`, `data-ownedby`, `data-placement` / `data-side`; content `id`, `dir`, `data-scope` / `data-part`, inline `--nested-layer-count` and `pointer-events:auto`; positioner `id` → content `data-floating-content` / `data-align`, positioner `data-placement` / `data-side` / `data-align` | report: `[data-scope="hover-card"]`, `[data-part=…]` and `hover-card:` ids in CSS or tests | 0 found |
| `hover-card-api` #4 | behavior fixes: no `onOpenChange(false)` for a card that never opened (Zag H1); one Escape closes an in-card tooltip, not the card too; the title and description tooltips open on the first hover; a DS Tooltip under the card is no longer held closed (the lab Tooltip is) | report text only | 2 (agentic-console `AgentHoverCard.tsx`, `AgentHoverCard.test.tsx`): unaffected, `setOpen` is idempotent and neither passes `ids` or a trigger `value` |
| `hover-card-api` #5 | `HoverCardAction as` removed (DS Button's polymorphism; the part keeps `asChild`, §8, R223) | report each `as=` | 0 known |
| `hover-card-api` #6 | behavior (UI SDK, accepted): the card closes when the window loses focus (`window-blur`) and when its trigger stops rendering (`anchor-hidden`). The twin keeps `tab='native'` (focus never enters the card, as the DS e2e pins); UI SDK's Tab `flow` is the primitive's opt-in | report text only | 0 known |

Not breaking: `onOpenChange(open)` → `onOpenChange(open, details)` (an extra argument with
`reason`, `event`, `cancel()`, `canceled`; `onOpenChange={setOpen}` and `(open: boolean) => void`
still type-check), the new `defaultOpen`, and the new `HoverCardOpenChangeDetails` /
`HoverCardOpenChangeReason` types.

Not breaking: the open-change reason union widened by `parent-close`; a nested overlay now gets one close callback when its logical parent (a lab Dialog or Drawer) closes (step 10).

## pagination-api (Pagination)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `pagination-api` #1 | `<Pagination count={n}>` → `<Pagination total={n}>` | yes: rename the JSX attribute on `Pagination` from `@wallarm-org/design-system` or `/Pagination`; report a spread object with a `count` key | 3 (wallarm-cloud-console, ×2 with the worktree copy) |
| `pagination-api` #2 | `onPageChange={d => f(d.page)}`, `({ page, pageSize }) => …` → `onPageChange={nextPage => f(nextPage)}`, `(page, { pageSize }) => …` | yes for an inline arrow whose parameter is only read as `.page` / `.pageSize` or destructured; the first parameter gets a non-shadowing name (`nextPage` when an outer `page` is in scope, as in `crown-jewels-section.tsx`); never eta-reduce to `f`; report named handlers and a parameter passed on whole | 3 (×2), all inline |
| `pagination-api` #3 | `onPageSizeChange={({ pageSize }) => …}` → `onPageSizeChange={pageSize => …}` | yes, the #2 rule | 0 |
| `pagination-api` #4 | `PaginationPageChangeDetails` has `page`, `PaginationPageSizeChangeDetails` has `pageSize` → neither carries the value; both gain `reason`, `event`, `cancel()`, `canceled`; new `PaginationPageChangeReason` / `PaginationPageSizeChangeReason` | report: type imports and annotated handlers (`tsc` flags `.page` on a `number`) | 0 (DS: lab stories) |
| `pagination-api` #5 | `type`, `getPageUrl` → removed (O1, never worked) | yes: delete `type='button'` (a no-op); report `type='link'` and `getPageUrl` | 0 |
| `pagination-api` #6 | `<PaginationEllipsis index={i} />` → `<PaginationEllipsis />` | yes: drop the attribute | 0 |
| `pagination-api` #7 | `usePaginationSizeContext` export → removed | report the import | 0 |
| `pagination-api` #8 | `useClientPagination()` returns `count` and `(details) =>` handlers → `total` and `(value, details)` handlers | a spread needs no change; rename a destructured `count` to `total`; report direct calls of the returned handlers | 0 (DS: `Table.stories.tsx:357`, `attack-events.stories.tsx`, both spread) |
| `pagination-api` #9 | root `id` was the Zag scope (`pagination:${id}`) → lands on the `nav` as given | report (behavior fix) | 0 |
| `pagination-api` #10 | `count={0}` showed no pages, and a page past the end marked none current → `total={0}` shows page 1, and a page past the end reads as the last (the kernel's UI SDK semantics) | report (behavior change) | 0 |

Not breaking: the root takes all `nav` props, a part's own `data-testid` wins (O6), and
`PaginationList` / `PaginationPageSize` forward rest props and `ref`.

## stepper-api (Stepper)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `stepper-api` B1 | `onStepChange={({ step: next }) => goTo(next)}` / `(d) => goTo(d.step)` → `onStepChange={next => goTo(next)}` / `(step) => goTo(step)` | yes for an inline arrow whose parameter is only destructured as `{ step[: x] }` or only read as `p.step`: it becomes a positional `step` / `x`; report named handlers, a parameter passed on whole, `{ step, ...rest }` | 2 distinct (7 files: core-frontend `CreatePolicyDrawer.tsx`, `RuleEditorDrawer.tsx` and their copies), both automatic |
| `stepper-api` B1t | lab `StepperStepChangeDetails` `{ step, reason }` (not in DS) → `ChangeDetails<StepperStepChangeReason>` (`reason`, `event`, `cancel()`, `canceled`) | report: type imports and annotated handlers (`tsc` flags `{ step }` on a `number`) | 0 |
| `stepper-api` B2 | `StepperPrevTrigger` / `StepperNextTrigger` (+ `…Props`), `data-slot` `stepper-prev-trigger` / `stepper-next-trigger`, test ids `--prev-trigger` / `--next-trigger` → `StepperPrevious` / `StepperNext` (+ `…Props`), `stepper-previous` / `stepper-next`, `--previous` / `--next` | yes for import specifiers, JSX tags and type names; report the string literals `--prev-trigger` / `--next-trigger` / `stepper-prev-trigger` / `stepper-next-trigger` (e2e locators, CSS) | 0 (DS-internal only, see below) |
| `stepper-api` B3 | `<Stepper ids={{ root, list, triggerId, contentId }}>` → `<Stepper id='wiz'>` (seeds `${id}:trigger:${i}` / `${id}:content:${i}`) + `<StepperList id>` | report: `ids.root` → `id`, `ids.list` → `StepperList id`; custom trigger/content ids cannot be ported | 0 |
| `stepper-api` B4 | `useStepper()`, `StepperRootProvider`, `UseStepperProps`, `UseStepperReturn`, `StepperRootProviderProps` → removed; a controlled `step` with `onStepChange={setStep}` | report | 0 |
| `stepper-api` B5 | `useStepperContext`, `useStepperItemContext`, `UseStepperContextReturn`, `StepperItemContextValue` → removed; `StepperPrevious` / `StepperNext asChild`, a controlled `step`, `data-status` styling | report | 0 |
| `stepper-api` B6 | `id` as the Zag scope (root `steps:${id}`, list `steps:${id}:list`, `steps:${id}:trigger:${i}` / `steps:${id}:content:${i}`) and Ark `getRootNode` → `id` verbatim on the root, kernel ids `${id}:trigger:${i}` / `${id}:content:${i}`, no list id unless `StepperList id`; `getRootNode` removed | report `steps:` strings and `getRootNode` | 0 |

Not breaking: `details.event`, `details.cancel()` (vetoes an uncontrolled move), the new
`StepperStepChangeReason` type, and the kernel reason `prev-press` → `previous-press` (DS had no
`reason`).

## otp-input-api (OTPInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `otp-input-api` B1 | `value` / `defaultValue: string[]` → `string` (`['1','2']` → `'12'`) | partial: array literals of string literals → joined; report variables and state (`useState<string[]>`, `.join`, `.split`, `.some`) | 1 (core-auth `verify-form` `value=`) + 1 mock; DS stories 1 |
| `otp-input-api` B2 | `onValueChange={(d) => set(d.valueAsString)}` → `onValueChange={(value) => set(value)}` | partial: an inline arrow reading only `p.valueAsString` / `{ valueAsString }` → `(value) => …`; report `.value` reads and named handlers | 2 (core-auth `otp.tsx`, `verify-form.tsx`; both read `.value`: reported) + 1 mock; auth-page named handler 1 |
| `otp-input-api` B3 | `onValueComplete({ value, valueAsString })` → `onValueCommit(value, { reason, event })` | yes: rename the attribute + the B2 arrow rule; report `.value` reads | 0; DS stories 1 |
| `otp-input-api` B4 | `onValueInvalid({ value, index })` → `onValueInvalid(value, { index, event })` | yes for an inline arrow (destructuring or `p.value` / `p.index` reads); report otherwise | 0 |
| `otp-input-api` B5 | `error?: boolean` → `invalid?: boolean` | yes: a literal `error={false}` is deleted (no-op in DS; `invalid={false}` would block the Field, O1); bare / `{true}` → `invalid`; `{expr}` → `invalid={expr}` | 2 (both `{false}`: deleted); DS stories 2, `auth-page.md:59` |
| `otp-input-api` B6 | Ark `asChild`, `ids`, `dir`, `getRootNode` → removed | report | 0 |
| `otp-input-api` B7 | `id` as `pin-input:${id}`, cell ids, `data-scope` / `data-part` → `id` verbatim, kernel ids, `data-slot` | report `pin-input:` strings, `[data-scope="pin-input"]` and `[data-part=` selectors | 0 |
| `otp-input-api` B8 | `vi.mock('@wallarm-org/design-system/InputOTP')` with the old shape → — | report every mock (it keeps compiling and silently tests the old contract) | 1 (`verify-form.test.tsx`) |

The manual recipes for the 2 core-auth sites and the mock live in the spec's design input
`InputOTP.md` ("Migration recipes") and go into the migration's report text. OTPInput leaves the
`error-to-invalid` entry (its own `error={false}` rule). Behavior notes only: O1, O2, O4.

## scroll-area-api (ScrollArea)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `scroll-area-api` #1 | Ark markup gone: `[data-scope=scroll-area]`, `[data-part=root\|viewport\|content\|scrollbar\|thumb\|corner]`, Ark ids (`scroll-area-…:viewport`), `data-ownedby`, root `dir="ltr"` → `[data-slot=scroll-area(-…)]` | report: grep CSS selectors, `querySelector` and test locators | 6 sites (sessions-api `attack-preview/drawer/model/lib.ts:18-19`, cloud-console `app/ui/app-theme/index.css:176-177`, 2× `PointSelector/StepMenu.tsx`) |
| `scroll-area-api` #2 | root `id` lands verbatim (was `scroll-area-${id}`); `ids` removed | report | 0 |
| `scroll-area-api` #3 | `asChild` removed on all parts | report | 0 |
| `scroll-area-api` #4 | the root no longer re-provides the cascade: with no `data-testid` it does not reset it, and with one, children keep the outer cascade (DS DrawerBody/DialogBody passed `{id}--body`, so a cascading part in the body, e.g. a default close, goes from `{id}--body--close` to `{id}--close`); parts derive from a private context | report; the DS workarounds become no-ops | descendants gain or change derived ids |
| `scroll-area-api` #5 | behavior fixes O1 (RTL follows the page), O2 (tab stop while an axis overflows and nothing inside is focusable), O4 (content growth), O5 (late bars get wheel forwarding), O6 (nested CSS scoped), O7 (no first-frame overflow flags), O8 (`deltaMode`) (R156) | report text | StepMenu `tabindex` hack redundant |
| `scroll-area-api` #6 | props no longer extend Ark types (`ScrollArea.RootProps`, `ids`, `asChild`); NotificationCenterBody's `Omit<ScrollAreaProps,'children'>` follows | `tsc` | 0 external type imports |
| `scroll-area-api` #7 | new, additive: `stickToEnd` / `stickThreshold` on the kernel root and a `ScrollToEnd` part (UI SDK), on `createStickToBottom`. A Conversation moved onto it smooth-scrolls toward a moving end (`scrollTo` smooth) instead of the DS spring; the 70 px re-stick, the pause during a text selection and the upward-intent release are the same | none | 0 (the twin passes neither) |

Not breaking: `className` on `ScrollAreaViewport` and `ScrollAreaScrollbar`, `style` on
`ScrollAreaScrollbar`, the `--thumb` test id, thumb `data-*`, the thumb vars written on the
scrollbar instead of the root (0 readers outside lab). Content `min-width: fit-content` stays (O3).

## dialog-api (Dialog)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `dialog-api` #1 | `closeOnOutsideClick` → `closeOnInteractOutside` | yes: rename the attribute on `Dialog` | 4 on Dialog |
| `dialog-api` #2 | `minWidth` / `maxWidth` removed (dead, O3) | yes: delete | 0 |
| `dialog-api` #3 | `kind` removed | yes: delete | 0 |
| `dialog-api` #4 | `onInteractOutside` / `onEscapeKeyDown` removed → `onOpenChange(open, d)` with `d.reason`, `d.event`, `d.cancel()`. Recipes: `onInteractOutside={e => { if (c(e)) e.preventDefault() }}` → `onOpenChange={(open, d) => { if (!open && (d.reason === 'outside-press' \|\| d.reason === 'focus-out') && c(d.event)) { d.cancel(); return; } setOpen(open); }}` (Ark's covers focus-outside too); `onEscapeKeyDown={e => e.preventDefault()}` (unconditional) → `closeOnEscape={false}`; a conditional one → `onOpenChange={(open, d) => { if (!open && d.reason === 'escape-key' && editing) { d.cancel(); return; } setOpen(open); }}`. With a controlled `open`, return before your own `setOpen(false)`: `d.cancel()` only vetoes the kernel's uncontrolled state change, so the parent's close still runs | `={preventDialogLayerDismissal}` deleted; report the rest with the recipe | 0 on Dialog |
| `dialog-api` #5 | `DialogPositioner` removed (O6) | yes: unwrap `<DialogPositioner>{x}</DialogPositioner>`, drop the import | 2 files |
| `dialog-api` #6 | a consumer `data-slot` on `DialogContent` no longer lands | report: `className` or the content test id | same 2 files |
| `dialog-api` #7 | Ark DOM gone (`data-scope/part`, `dialog:` ids, `data-ownedby`, `data-nested`, `--nested-layer-count`, body `data-inert` / `data-scroll-lock`, `data-aria-hidden`); new `data-slot`s `dialog-content`, `dialog-positioner`, `dialog-backdrop`, `dialog-trigger`, `drawer-footer-controls`; the page is `inert`, not `aria-hidden` (R147) | report: `:is([data-slot=dialog-content],[data-slot=drawer-content])` | 12 files match `data-scope="dialog"` (Dialog + Drawer) |
| `dialog-api` #8 | close label `Close drawer` → `Close dialog` (O4) | report: role/label locators | ~2 |
| `dialog-api` #9 | `DialogContent data-testid` wins (O1); `DialogClose asChild` cascades `--close` (O5) | report (fix) | 2 |
| `dialog-api` #10 | `width` reactive (O2); no dangling aria refs (O7); only logical children close with a parent (O8); scroll lock keeps existing padding / uses `scrollbar-gutter` (OB-M2) | report text | — |
| `dialog-api` #11 | test ids under `DialogBody` lose the `--body` segment (`scroll-area-api` #4) | report | per test-id locator |
| `dialog-api` #12 | `id` on `DialogTrigger` / `DialogTitle` / `DialogDescription` no longer lands (the kernel owns those ids; the root `id` seeds them); `DialogTrigger` / `DialogClose` `value` is `string` only | report: move the id to the root `id` | 0 known |

Not breaking: `(open, details)`, `defaultOpen`, `id` on the root, exported Props and details types
(`DialogOpenChangeDetails`, `DialogOpenChangeReason`, `<Part>Props`), `className` / rest on the
inner parts, the `--overlay` and `--positioner` test ids.

Not breaking: a Dialog that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## drawer-api (Drawer)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `drawer-api` #1 | `width={x}` → `defaultWidth={x}` (today's read-once semantics); `width` becomes controlled | yes: rename the attribute on `Drawer` | ≈59 |
| `drawer-api` #2 | `useDrawerContext()` removed → controlled `width` + `onWidthChange`, `onResizeStart` + `onWidthCommit`, or CSS `[data-resizing]` (on the content and the handle) | report | 8 / 4 files |
| `drawer-api` #3 | `DrawerResizeHandle onResizeEnd(width)` → root `onWidthCommit(width, details)` (the last accepted width; equal to `onResizeEnd` when nothing cancels) | yes when the root is in the same file; report otherwise | 5 / 2 files |
| `drawer-api` #4 | `onInteractOutside` / `onEscapeKeyDown` removed → veto in `onOpenChange(open, d)` with the `dialog-api` #4 recipes: `onInteractOutside={e => { if (c(e)) e.preventDefault() }}` → `onOpenChange={(open, d) => { if (!open && (d.reason === 'outside-press' \|\| d.reason === 'focus-out') && c(d.event)) { d.cancel(); return; } setOpen(open); }}`; `onEscapeKeyDown={e => e.preventDefault()}` (unconditional) → `closeOnEscape={false}`; a conditional one → `onOpenChange={(open, d) => { if (!open && d.reason === 'escape-key' && editing) { d.cancel(); return; } setOpen(open); }}`. With a controlled `open`, return before your own `setOpen(false)`: `d.cancel()` only vetoes the kernel's uncontrolled state change, so the parent's close still runs | `={preventDialogLayerDismissal}` deleted (logical children are inside by design); report the rest with the recipe | 26 + 2 |
| `drawer-api` #5 | `DrawerInteractOutsideEvent` removed | report | 4 / 2 files |
| `drawer-api` #6 | `closeOnOutsideClick` → `closeOnInteractOutside` | yes: rename the attribute | 30 / 22 files (Drawer + Dialog) |
| `drawer-api` #7 | `kind` removed | report: `<Drawer kind="dialog">` → `<Dialog>` | 2 |
| `drawer-api` #8 | `DrawerPositioner`, `DrawerOverlay`, `DrawerPortal`, `drawerContentVariants`, `drawerPositionerVariants`, `useNestedSameKindCount`, `DrawerKind`, `DrawerAncestorIdsProvider`, `DrawerPositionerProps` removed | report imports | 7 / 3 files |
| `drawer-api` #9 | Ark DOM gone, as `dialog-api` #7; new `data-slot`s `drawer-content`, `dialog-positioner`, `dialog-backdrop`, `dialog-trigger`, `drawer-footer-controls`; the page is `inert` | report: `:is([data-slot=dialog-content],[data-slot=drawer-content])` | 3 + helper |
| `drawer-api` #10 | `DrawerTrigger value` is a native attribute only (no multi-trigger) | report | 0 |
| `drawer-api` #11 | behavior fixes: the resize handle is named "Resize" (O1); the Dialog/Drawer fixes of R154 (content test id wins, `DrawerClose asChild` cascades `--close`, content `data-slot`, no dangling aria refs, only logical children close with a parent) | report text | — |
| `drawer-api` #12 | test ids under `DrawerBody` lose the `--body` segment (`scroll-area-api` #4) | report | per test-id locator |
| `drawer-api` #13 | the content carries `data-side="right"` and `data-snap-point` (the behaviors `drawer` primitive), and the positioner an inline `pointer-events: none` with `pointer-events: auto` on the content, so a press beside the panel reaches the backdrop | report: CSS or tests on `[data-slot=dialog-positioner]` pointer events | 0 |

Not breaking: `onResizeStart()` gets a `{ event }` details argument (an extra arg); `(open, details)`,
`defaultOpen`, `id` on the root, `onWidthChange`, exported details types (`DrawerOpenChange…`,
`DrawerWidthChange…`, `DrawerWidthCommit…`, `DrawerResizeStartDetails`) and
`DrawerResizeHandleProps`, `className` / rest on the inner parts, the `--overlay` and
`--positioner` test ids.

Not breaking: a Drawer that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## command-api (Command)

DS renamed SearchModal to Command on main (`feat(command)!`, the `command-rename` migrator codemod:
parts, `useCommandContext`, the `/Command` subpath, `command*` data-slots); this section is
written against the renamed DS, so its ids start from DS `Command`, not `SearchModal`.

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `command-api` S1 | `useCommandContext` removed. Recipes: `setActiveIndex(-1)` on query change → `<Command autoHighlight={false}>`; `inputRef.current?.focus()` after a row press → delete (focus never leaves the input); `query` → the root `query` / `onQueryChange`; `close()` → `open` state (or `closeOnSelect`) | report each import with the recipe | 2 files (core-frontend `SearchWallarmHighlightReset.tsx`: delete it and its `<… key>` in `SearchWallarm.tsx`, add `autoHighlight={false}`; `SearchWallarmTenantSwitchItem.tsx`: drop the `inputRef` focus) |
| `command-api` S2 | rows leave the Tab order (`tabIndex=-1`; focus stays in the input, SM-B3): Tab in the dialog reaches nothing else | report text | behavior (core-frontend `SearchWallarm.test.tsx` keys the textbox, unaffected) |
| `command-api` S3 | `CommandTrigger value` is a native attribute only (no Ark multi-trigger), `string` | report a non-string `value` | 0 |
| `command-api` S4 | Ark DOM gone: `data-scope` / `data-part`, `dialog:<id>:*` ids, `dir`, inline `--nested-layer-count` / `--z-index`, body `data-scroll-lock` / `data-inert`, `data-aria-hidden` (the page is `inert`, R147); `data-search-item` → `data-slot=command-item`; `data-highlighted` added; the `<input>` gets `data-slot=command-input-field`; the kernel owns the ids (`id` is not a prop of Trigger, Content, Body, GroupLabel; on Input and Item it throws in DEV); item `value` is the row's key, not a DOM attribute; Input `defaultValue` removed (the root `defaultQuery`); a consumer `data-testid` wins on every part (DS: the cascade overwrote it) except `CommandFooter`, DS's part reused as is: it always takes the cascaded `--footer` id and drops a consumer one | report `[data-scope=dialog]`, `[data-search-item]`, `dialog:` ids in CSS and tests; `defaultValue` → root `defaultQuery` | 0 found |
| `command-api` S5 | behavior fixes SM-B1…B14 (`Command/API.md`). The hotkey matches the physical K on non-Latin layouts and with Caps Lock (SM-B5), toggles an uncontrolled modal (SM-B6), ignores auto-repeat (SM-B10), and (SM-B14) no longer toggles when another handler already called `preventDefault` (an editor binding Ctrl+K) or during IME composition | report text; **flag** a local `keydown` fallback on `code === 'KeyK'` next to a `Command`: with both, Cyrillic Ctrl+K toggles twice (a no-op) | core-frontend `useSearchHotkeyLayoutFallback.ts` (delete it and its call in `SearchWallarm.tsx`) |

Not breaking: `onOpenChange(open, details)`, `onSelect(details)` and `onQueryChange(query, details)`
(extra args), `defaultOpen`, `query` / `defaultQuery`, `autoHighlight`, item `value`, content
`aria-label` (default "Search"), a consumer `onChange` on `CommandInput`, exported Props and
details types.

Not breaking: a Command that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## toast-api (Toast)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `toast-api` 1 | `useToast().update({ id, ...o })` → `update(id, o)` (the shape DS's exported `toaster` already has) | yes (an object literal with `id`); report anything else | 0 |
| `toast-api` 2 | `useToast().dismiss({ id })` / `dismiss()` → `dismiss(id)` / `dismiss()` | yes | 2 (wallarm-cloud-console) |
| `toast-api` 3 | `remove`, `getCount`, `pause` / `resume`, `expand` / `collapse`, `promise`, the typed shortcuts (`success` / `error` / `info` / `warning` / `loading`), `getVisibleToasts`, `isDismissed`, `subscribe`, `attrs`, `__arkToaster` removed | report; `remove(id)` → `dismiss(id)`, then advance `REMOVE_DELAY` (200 ms) in tests | 2 (core-frontend `AppUpdateNotice.test.tsx:33,86`) |
| `toast-api` 4 | `priority` option removed (Zag internal) | delete the key | 0 |
| `toast-api` 5 | `Toast` renderer no longer exported (root and subpath) | report | 0 |
| `toast-api` 6 | Ark DOM gone: `[data-scope="toast"][data-part="root"\|"group"]`, `toast:<id>` element ids, `data-placement` / `side` / `align` / `sibling` / `overlap` → `data-slot=toast` / `toast-region` (`data-mounted`, `data-state`, `data-type`, `data-first`, `data-stack`, `data-paused` and the stack vars kept) | report: grep CSS, `closest()`, test locators; the outside-press guards on `[data-scope="toast"]` become dead code (the region is a persistent layer) | 4 code (core-frontend `useDetailDrawerClose.ts:30`, sessions-api `use-preview-drawer-close.ts:20`, agentic-console `isIgnoredOutside.ts:3` + its test) + 3 e2e locators (wallarm-cloud-console `e2e/ui/attacks-new/toast-helpers.ts:10`, `bulk-mark.spec.ts:235,267`) |
| `toast-api` 7 | behavior fixes O1–O4, O6, O8, O9, O11–O16 (`Toast/API.md`): real title ids, a hidden page pauses, the region named "Notifications" with `aria-keyshortcuts`, Escape respects `closable`, toasts past three wait with timers stopped, the bar follows the timer (a CSS animation; none on a toast that never expires), one region per page, focus restored after a removal, per-reason pauses, touch ignored, only keyboard focus pauses and expands, a toast closing under the pointer keeps the stack open | report text | — |
| `toast-api` 8 | `UseToastReturn`, `CreateToastOptions`, `UpdateToastOptions`, `DismissToastOptions` → `ToasterApi`, `ToastOptions`, `ToastUpdateOptions` | rename type imports | 16 `vi.mock(… design-system/Toast)` factories to check |

Not breaking: `toaster.create` / `update(id, o)` / `dismiss(id?)` / `isVisible`, `useToast()` (now
the same object), `Toaster`, `ToastActions` (+ the new `ToastActionsProps`), every option key but
`priority`, the `{id}--icon|title|description|actions|close` test ids, upsert by `id`.

Not breaking: the 4th toast slides in from its stack slot as the front one starts closing instead of
popping in; toasts past three are rendered hidden (`visibility: hidden`, out of the a11y tree), as DS does
since #566.

## tour-api (Tour)

All rows report-only: 0 consumer uses (recon `tour.md`).

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `tour-api` T1 | `useTour({…})` + `<Tour tour>` → `<Tour steps defaultOpen={autoStart} defaultStep={stepId} closeOnInteractOutside …>`; `tour.start()` → `setOpen(true)`; `next` / `prev` / `setStep` → the controlled `step`; `tour.open` → your `open` state | report | 0 |
| `tour-api` T2 | `onNext` / `onPrev({ stepIndex, stepId })` → `onStepChange(step, d)` with `d.reason` (`next-press` / `previous-press`) or an `index` compare | report | 0 |
| `tour-api` T3 | `onFinish` / `onSkip` / `onDismiss` / `onStatusChange({ status })` → `onOpenChange(open, d)` with `d.status`; `onStatusChange` `'started'` → run that code where `open` is set to true (no callback reports a start; `'started'` is not in `TourStatus`) | report | 0 |
| `tour-api` T4 | `onStepChange({ stepId, stepIndex, totalSteps, complete, progress })` → `onStepChange(step, { index, total, reason, event, cancel })` | report | 0 |
| `tour-api` T5 | `TourStepDetails` → `TourStep`; `TourStepChangeDetailsExtended`, `TourStatusChangeDetails` removed; `TourStepChangeDetails` keeps its name with a new shape (`{ stepIndex, stepId }` → `{ index, total, reason, … }`, the second argument of `onStepChange`); `TourStepAction`, `TourStepEffectArgs` keep their names with changed shapes | rename `TourStepDetails`; report each import | 0 |
| `tour-api` T6 | step `meta.mediaSrc` / `meta.mediaAlt` → `media: { src, alt }`; `meta.shape` → `spotlight` (`meta` is consumer data, never read) | yes on object literals; report the rest | 0 |
| `tour-api` T6b | step `placement` / `offset` → `positioning: { placement, offset }` (conventions §7) | yes on object literals | 0 |
| `tour-api` T7 | action `'prev'` → `'previous'`; the Zag `attrs` field removed (attributes sit on the action itself); a function action's `prev` → `previous` | `'prev'` literal: yes; report the rest | 0 |
| `tour-api` T8 | `TourProps` Ark render-strategy props (`lazyMount`, `unmountOnExit`, `present`, `immediate`, `skipAnimationOnMount`, `onExitComplete`) and `tour` removed | report | 0 |
| `tour-api` T9 | step `arrow`, `type: 'floating'`, `placement: 'center'`, effect `update` removed (O6) | report | 0 |
| `tour-api` T10 | Ark markup gone: `[data-scope=tour][data-part=…]`, `tour-*` element ids, `dir`; the actions' `aria-label`s (O4); new `--progress` test id | report CSS / test locators | 0 |
| `tour-api` T11 | behavior fixes of R159 (`Tour/API.md`): O1 `next()` on the last step completes, O2 one status per close, O3 Skip reports `skipped`, O5 fixed backdrop, O7 effective count, O8 focus return, O9 no dangling aria refs; Tab reaches the target (OB-T1); `--layer-index` z (OB-M11) | report text | — |
| `tour-api` T12 | step `title` / `description`: Zag's required `any` → optional `ReactNode`; step `meta`: `Record<string, any>` → `Record<string, unknown>` (narrow a read value); `TourCloseProps` loses Ark `asChild` | report | 0 |

Not breaking: `beaconStepEffect`, `BeaconStepEffectOptions`, `waitForStepEvent`,
`WaitForStepEventOptions`, `TourClose` / `TourCloseProps` (but `asChild`, T12), `closeOnInteractOutside`, a
`<TourClose>` child replacing the default X, native attributes on actions, the DS test ids.

Not breaking: a Tour that closes after what it started from was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## date-values (DS barrel, package)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `date-values` V1 | the barrel re-exports `CalendarDate`, `CalendarDateTime`, `ZonedDateTime`, `Time`, `today`, `getLocalTimeZone`, `parseDate`, `parseDateTime`, `parseTime`, `parseZonedDateTime` → removed; the barrel re-exports the kernel `date/` helpers and types | yes: `today(getLocalTimeZone())` → `todayDate()`, `new CalendarDate(y, m, d)` → `isoDate(y, m, d)!`, `x.add({ days: n })` → `addDays(x, n)`, `x.subtract({ days: n })` → `addDays(x, -n)` (likewise `{ months }` → `addMonths`), `new Time(h, m)` → `isoTime(h, m)!`; report the rest | 0 from the DS barrel; 18 files import `@internationalized/date` directly |
| `date-values` V2 | `parseDate` from the barrel returns an ISO string (or `undefined`), not a `CalendarDate`; ISO input still parses | report each call | 0 from the barrel |
| `date-values` V3 | `@internationalized/date` peer dependency dropped | report-only: direct importers add their own dependency or migrate by V1 | 18 files / 5 repos |
| `date-values` V4 | consumers' `as unknown as DateValue` casts become dead (one value type) | report | core-frontend, sessions-api ×2, cloud-console ×2, agentic-layer, ip-acl |

## format-date-time-api (FormatDateTime, and the formatters at the swap)

Report-only: no prop or signature changes; `lab/lib/formatDateTime.ts` replaces `utils/formatDateTime.ts`
and the SimpleCharts formatters 1:1 without date-fns (R178).

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `format-date-time-api` F1 | a date-only string is local midnight (was UTC midnight: west of UTC it showed the previous day), as the chart formatters already do (OB-D4) | report-only | 118 `<FormatDateTime>` sites pass instants; date-only strings not seen |
| `format-date-time-api` F2 | 28–30 days inside one calendar month read `1 month ago` (was `0 months ago`) (OB-D5) | report-only | — |
| `format-date-time-api` F3 | an impossible date-only string (`2026-02-30`) renders `—` with no tooltip, as any invalid value (was rolled over by `new Date`: `2 Mar`, `1 Mar` west of UTC); the chart formatters' `parseISO` already rejected it, and the lab treats an invalid consumer date as no date (R166) (OB-D10) | report-only | date-only strings not seen |

Not breaking: props, output for every other input (the parity sweep `lab/lib/formatDateTime.parity.test.ts`
pins it). Copied and named: null `—` with the "No data" tooltip vs invalid `—` without (OB-D8), the
relative ladder dropping the year under one year (OB-D9), 12 h padded in FormatDateTime and unpadded in charts.

## date-input-api (DateInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `date-input-api` 1 | `value` / `defaultValue: DateValue` → ISO string or `null` | literals `new CalendarDate(y,m,d)` → `'YYYY-MM-DD'`, `new CalendarDateTime(…)` → `'YYYY-MM-DDTHH:mm'`; report the rest (`v.toString()` is already ISO for `CalendarDate`) | 1 (ip-acl `ExpirationFields.tsx`, a `ZonedDateTime`: recipe `toLocalDateTime(iso)` in, `fromLocalDateTime(v).toISOString()` out; never `new Date(v)`, which reads a date-only string as UTC midnight) |
| `date-input-api` 2 | `onChange(v)` → `onValueChange(v, details)` | rename the attribute; report every handler: its value is now an ISO string (row 1), so a `DateValue` setter or a parameter typed `DateValue` fails typecheck after the rename (R228). Recipes: `.hour` → `timeParts(v)!.hour`; `.toDate(tz)` → `fromLocalDateTime(v)`, local midnight for a date-only value | 1 (ip-acl) |
| `date-input-api` 3 | `error` → `invalid` | joins `error-to-invalid` (DateInput is already in that rule's component list, `API_CONVENTIONS.md` §15) | 0 consumers; DS stories 3 JSX uses + the `error` arg and argType |
| `date-input-api` 4 | `isRequired` → `required`; `minValue` / `maxValue` → `min` / `max` (ISO) | rename + row 1 | 0 |
| `date-input-api` 5 | `placeholderValue` removed (an empty segment starts from today / 00:00) | report | 0 |
| `date-input-api` 6 | `ZonedDateTime` values (zone segment) unsupported | report | 1 (ip-acl, row 1 recipe) |
| `date-input-api` 7 | consumer `id` / `aria-label` / `aria-labelledby` / `aria-describedby` move from the wrapper to the segment group | report selectors on the wrapper | 0 |
| `date-input-api` 8 | value emission: one change per finished segment (no `0002…2026`), `null` when a committed value becomes partial, blur constrains and emits (`30 Feb` → `28 Feb`), out of range is `aria-invalid` on the group (red border), `name` submits, Clear focuses the first segment, read-only segments are `role=spinbutton aria-readonly` (not `aria-hidden`), paste of ISO or locale text works, a locale that writes AM/PM before the hour (ko, ja, zh-TW h12) gets its day-period segment (OB-DI17), TimeDropdown labels follow the input's hour cycle (12 h in en-US without a provider; DS: 24 h, OB-DI4) | report text | behavior |
| `date-input-api` 9 | react-aria DOM gone: ids, the U+2069 literal, `data-react-aria-pressable`; TimeDropdown options are `div role=option` with `aria-activedescendant` on the focused segment | report | e2e `[data-segment]` locators keep working; the read-only `aria-hidden` e2e assertion changes (at the swap) |
| `date-input-api` 10 | Enter in a segment submits the form like a native date input (UI SDK 4c25b938): it clicks the default button, or submits a form with at most one other text field; react-aria did nothing. Also TimeInput and DateRangeInput | report text | 0 |
| `date-input-api` 11 | The open TimeDropdown's ARIA is fixed (a11y bug): the focused segment points at the list with `aria-controls` and `aria-activedescendant`, with no `aria-expanded`, which a `spinbutton` can't take (axe `aria-allowed-attr`; DS had none of the three). Also TimeInput | report-only (a11y fix) | e2e/tests reading `aria-expanded` on a segment |

Not breaking: `granularity` no longer a type-level union with `showTimeDropdown` (widening),
`name` / `form` / `reset`, the `paste` reason, the new test ids (`--segment-<type>`, `--clear`,
`--time-dropdown`, `--time-dropdown--option`). Behavior notes in `DateInput/API.md` (OB-DI1,
OB-DI2, OB-DI3, OB-DI4, OB-DI6, OB-DI7, OB-DI8–OB-DI11, OB-DI14, OB-DI15, OB-DI17 fixed; OB-DI5,
OB-DI13, OB-DI16 / OB-D7, OB-D6 and the caseless-script placeholders copied).

## time-input-api (TimeInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `time-input-api` 1 | `value` / `defaultValue: TimeValue` → ISO time (`'HH:mm'` / `'HH:mm:ss'`, `'hour'` → `'HH:00'`) or `null` | literals `new Time(h,m)` → `'HH:mm'` (`new Time(h,m,s)` → `'HH:mm:ss'`); report the rest | 1 (agentic-layer `CronBuilder.tsx`) |
| `time-input-api` 2 | `onChange(v)` → `onValueChange(v, details)` | rename the attribute; report every handler: its value is now an ISO time (row 1), so a `TimeValue` setter or a parameter typed `TimeValue` fails typecheck after the rename (R228). Recipe `.hour` → `timeParts(v)!.hour` | 1 (agentic-layer) |
| `time-input-api` 3 | `error` → `invalid` | joins `error-to-invalid` (TimeInput is in that rule's component list, `API_CONVENTIONS.md` §15) | 0 consumers; DS stories 2 JSX uses + the `error` arg and argType |
| `time-input-api` 4 | `isRequired` → `required`; `minValue` / `maxValue` → `min` / `max` (ISO times) | rename + row 1 | 0 |
| `time-input-api` 5 | `placeholderValue` removed (an empty segment starts from 00:00) | report | 0 |
| `time-input-api` 6 | `ZonedDateTime` values (zone segment) unsupported | report | 0 (a TimeInput takes no zone) |
| `time-input-api` 7 | consumer `id` / `aria-label` / `aria-labelledby` / `aria-describedby` move from the wrapper to the segment group | report selectors on the wrapper | 0 |
| `time-input-api` 8 | value emission: one change per finished segment, `null` when a committed value becomes partial, out of range is `aria-invalid` on the group (red border), `name` submits, Clear focuses the hour, read-only segments are `role=spinbutton aria-readonly` (not `aria-hidden`), paste of ISO or locale text works, a locale that writes AM/PM before the hour (ko, ja, zh-TW h12) keeps its day-period segment (OB-DI17), TimeDropdown labels follow the input's hour cycle (12 h in en-US without a provider; DS: 24 h, OB-DI4) | report text | behavior |
| `time-input-api` 9 | react-aria DOM gone: ids, the U+2066 / U+2069 literals, `data-react-aria-pressable`; TimeDropdown options are `div role=option` with `aria-activedescendant` on the focused segment | report | e2e `[data-segment]` locators keep working; the read-only `aria-hidden` e2e assertion changes (at the swap) |

Not breaking: `name` / `form` / `reset`, the `paste` reason, the new test ids (`--segment-<type>`,
`--clear`, `--time-dropdown`, `--time-dropdown--option`). Behavior notes in `TimeInput/API.md` (the
DateInput fixes that apply to a time: OB-DI2, OB-DI3, OB-DI4, OB-DI6, OB-DI7, OB-DI8–OB-DI11,
OB-DI15, OB-DI17; OB-DI5, OB-DI13, OB-D6 and the 12 hour Home / End copied).

## calendar-api (Calendar)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `calendar-api` 1 | `type` → `mode` | rename the attribute; a computed `type={range ? 'range' : 'single'}` becomes two JSX branches (or a cast to `CalendarProps`), since the props are a union discriminated by `mode` (report) | 4 DS `<Calendar` in consumers + FilterInput, InlineEdit |
| `calendar-api` 2 | `value` / `defaultValue: DateValue[]` → single `string \| null`, range `[start, end \| null] \| null` (`[]` → `null`, `[a]` → `a` or `[a, null]`) | rewrite literals `[]`; report the rest (recipes `consumers.md` §6: `v.toString()` → `v`, `.compare(x) === 0` → `===`, unix seconds via local `Date`) | 4 |
| `calendar-api` 3 | `onChange(DateValue[])` → `onValueChange(value, details)` | rename the attribute; report handlers | 4 |
| `calendar-api` 4 | `minDate` / `maxDate` → `min` / `max` (ISO) | rename + report values | 3 |
| `calendar-api` 5 | `isDateUnavailable(date: DateValue)` → `(date: string)` | report; recipe `new Date(d.year, d.month − 1, d.day).getDay()` → `weekday(d)` | DS story only |
| `calendar-api` 6 | `disallowDisabledDatesInRange` → `allowUnavailable={false}` (default stays allow) | rewrite (invert) | 0 |
| `calendar-api` 7 | `readonly` → `readOnly` | rename | 0 |
| `calendar-api` 8 | `focusedValue` → `month` / `defaultMonth` (`'YYYY-MM'`) + `onMonthChange` | report (1 site: core-frontend `CredentialExpirationField`); FilterInput moves in-repo | 1 |
| `calendar-api` 9 | `showTime` value `CalendarDateTime` → `'YYYY-MM-DDTHH:mm'`; `showTime` on `mode='range'` removed (it was a no-op in range) | report | InlineEditDateTime (in-repo) |
| `calendar-api` 10 | `PresetConfig.value: DateValue[] \| DateRangePreset` → ISO / tuple / preset name / `(today) => …`; default preset lists computed at press time | named presets unchanged; report arrays | 1 (`CredentialExpirationField` custom items) |
| `calendar-api` 11 | `showKeyboardHints` (dead), `CalendarProvider`, `useCalendarContext`, `CalendarGrid`, `CalendarHeader`, `CalendarDayName`, `DAY_NAMES`, `MONTH_NAMES` (→ kernel `monthNames('en-US', 'short')`), `DateValue` type removed; `type CalendarType` → `CalendarMode` (same union `'single' \| 'range'`, rename); `type PresetValue` → `PresetConfig['value']`; `type CalendarContextValue` removed. `type DateRangePreset` stays exported (kernel re-export) | delete the attribute; rename `CalendarType`; report the other imports | 0 consumers (DS-internal: `TemporalCore/utils.ts`, FilterInput `ApplyButton`) |
| `calendar-api` 12 | Ark DOM gone (`data-scope` / `data-part`, `role=application`, `aria-roledescription=datepicker`, trigger `aria-label="Open calendar"`, content mounted while closed) → kernel DOM, `data-slot=calendar-…`, content unmounted while closed | report: test ids (`--trigger`, `--content`, `--day`) | DS e2e + InlineEdit e2e |
| `calendar-api` 13 | behavior fixes (R174, R175): one local "today" everywhere, presets never stale, Space selects, hover never moves DOM focus, the unavailable-in-range veto works uncontrolled and the preview respects it (a refused end keeps the start), preset shortcuts only while focus is in the calendar and never with modifiers or in editable targets, Apply returns focus to the trigger, Reset and jump-to-today focus the today day (OB-C16, OB-C17), header `onValueChange` forwards the DateInput reason (`step-key`, `paste`, `item-press`, `clear-press`) instead of one reason | report text | — |
| `calendar-api` 14 | `CalendarTrigger` takes no `id` (the kernel popover owns the trigger id; DS forwarded it through Ark's slot merge) | report an `id` on `CalendarTrigger` (use `data-testid` / `data-analytics-id`) | 0 |
| `calendar-api` 15 | `CalendarApplyButton` / `CalendarResetButton` `as` removed (DS Button's polymorphism; the parts keep `asChild`, §8, R223) | report each `as=` | 0 known |

Not breaking: `onOpenChange(open, details)` (extra arg), `defaultMonth`, the inline mode, `data-slot`s
and the test-id cascade, `allowUnavailable` default, `CalendarResetButton` / `CalendarApplyButton`
`onClick` now the native handler (gets the event; a `() => void` still fits), `CalendarPresets` and
`CalendarInputHeader` take div attributes and `data-testid`. Behavior notes in
`Calendar/API.md` (OB-C2, OB-C5–OB-C17 and OB-D2 fixed; OB-C1, OB-C4, OB-D3 and the R174
conventions copied; the read-only stories start closed).

Not breaking: a Calendar popover that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## date-range-input-api (DateRangeInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `date-range-input-api` 1 | `{ start, end }` (`RangeValue<DateValue>`) → `[start, end]` ISO tuple or `null` | report; `ZonedDateTime` recipe in: `dateOf(toLocalDateTime(z.toDate()))` for `granularity="day"` (RunScopeDialog), `toLocalDateTime(z.toDate())` for time granularities; out: `fromLocalDateTime(start)` / `fromLocalDateTime(end)` | 2 (agentic-layer `RunScopeDialog.tsx`) |
| `date-range-input-api` 2 | `onChange(range)` → `onValueChange(value, details)` (`details.field`: the end that changed) | rename the attribute; report the handler | 2 |
| `date-range-input-api` 3 | `error` → `invalid` | joins `error-to-invalid` (DateRangeInput is in that rule's component list, `API_CONVENTIONS.md` §15) | 2; DS stories 2 JSX uses + the `error` arg and argType |
| `date-range-input-api` 4 | `DateRangeProvider`, `useDateRangeContext`, `DateRangeStartValue`, `DateRangeEndValue`, `DateRangeSeparator` (+ Props) removed; with them per-field consumer `data-*` / `aria-*` targets go (analytics wrapper-level; derive per field from `details.field`; start / end parts are an additive follow-up, `DateRangeInput/ANALYTICS_GAPS.md`) | report | 0 |
| `date-range-input-api` 5 | a reversed range is invalid (red border) and not emitted; one change per finished segment; a controlled `null` clears a partial; read-only segments reach AT (`aria-readonly`); the U+2069 literal is gone; Clear focuses the first start segment (OB-R11); a mouse pick from a time list keeps focus (OB-R8) | report text | 1 file (already validates itself) |
| `date-range-input-api` 6 | react-aria DOM gone (ids, pressable attrs, "Selected Range" node wording, `aria-label` "day, Start Date, " → "day, Start date") | report | 0 |
| `date-range-input-api` 7 | consumer `id` / `aria-label` / `aria-labelledby` / `aria-describedby` move from the wrapper `div[data-slot=date-range-input]` to the segment group (`role=group`, the element a lab `Field` labels); `className`, `style`, `data-testid`, other `data-*` and events stay on the wrapper | report selectors on the wrapper; recipe: a `#id` / `[aria-label=…]` selector or a test that reads the wrapper's `aria-*` now finds the group, so locate the wrapper by `data-testid` and the group by `getByRole('group', { name })` | 0 (RunScopeDialog passes only `data-testid`, which stays on the wrapper) |

Not breaking: `name` / `startName` / `endName` / `form` / `required`, the new test ids (`--start`,
`--end`, `--start--segment-<type>`, `--clear`, `--start--time-dropdown`, …), `granularity` no
longer a type-level union with `showTimeDropdown` / `timeStep` (widening). Behavior notes in
`DateRangeInput/API.md` (OB-R1, OB-R2, OB-R4, OB-R5, OB-R8, OB-R10, OB-R11 fixed; OB-R3 added;
OB-R6 and the double disabled opacity copied; OB-R7 moot; T16-R1–T16-R4).

## image-cropper-api (ImageCropper)

Counts are consumer uses in `~/Projects/wallarm` (worktree copies excluded). "Report" means the
migrator reports each site for a manual edit.

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `image-cropper-api` 1 | `<ImageCropperContext>{api => …}</ImageCropperContext>` and the types `ImageCropperContextProps` and `ImageCropperApi` are removed (conventions §12). `api.zoom` / `api.setZoom` → a controlled `zoom` + `onZoomChange`. `api.ready` → `onCropChange` into state and `crop !== null`. `api.getCroppedImage(o)` → `cropImage(img, crop, { width: W, height: H, ...o })`, where `img` is the cropper's loaded `<img>` (a `ref` on `ImageCropperImage`): drawn as is, never re-decoded, as `getCroppedImage` did. A `File` source also works, but it decodes a new image, so a test that asserts `drawImage` received the preview `<img>` (or runs where `decode()` is missing) must change | report: new state and an image ref are needed, and the shape varies per consumer (recipe below) | 1 (core-frontend `AvatarCropDialog.tsx` + `AvatarCropDialogContent.tsx`; with the `<img>` ref its test passes unchanged: `drawImage(preview, 100, 0, 200, 200, 0, 0, 512, 512)` and the `toBlob` mock) |
| `image-cropper-api` 2 | `outputSize={{ width: W, height: H }}` → `aspectRatio={W / H}`; W × H moves to the `cropImage` call | yes for a literal or a same-file `const` (`OUTPUT_SIZE`): emit `aspectRatio`, keep the const for the export, and report the export site | 1 |
| `image-cropper-api` 3 | `api.reset()` removed → remount with `key` (re-centres and resets zoom), or set a controlled `zoom` | report | 0 (DS story only) |
| `image-cropper-api` 4 | type `ImageCropperExportOptions` → `CropImageOptions` (adds optional `width` / `height`; `quality` default 0.92 kept) | rename type imports | 0 |
| `image-cropper-api` 5 | type `ImageCropperSize` removed (no prop takes it) | report: inline `{ width: number; height: number }` | 0 |
| `image-cropper-api` 6 | `ImageCropperViewport` `style` now lands on the frame (it used to land on the inner viewport, merged with the computed width / height). `className` already did | report | 0 |
| `image-cropper-api` 7 | Zag markup gone: `data-scope` / `data-part`, `image-cropper:` ids (the root `id` is verbatim), root `dir="ltr"` (children now inherit the page direction, OB-IC14), root `aria-live` (OB-IC10), `data-fixed` / `data-shape` / `data-pinch` / `data-dragging` / `data-measured` / `data-ready` / `data-flip-*` / `data-ownedby`, viewport and selection `data-disabled` (OB-IC2), root `--crop-*` / `--image-*` variables | report: grep CSS and tests for `[data-scope="image-cropper"]`, `--image-zoom`, `--crop-` | 0 found |
| `image-cropper-api` 8 | Behavior fixes OB-IC1, OB-IC3–OB-IC9, OB-IC11, OB-IC14–OB-IC16: the grabbing cursor, no zoom-out on a horizontal swipe, browser zoom keys pass through, the pinch anchor after a scroll, `pointercancel`, a resize or aspect change keeps zoom and pan, the exact export rect, consumer handlers can veto, a source change resets to `defaultZoom`, RTL arrows, a working pinch plus wheel and keys during a pan, and a loading description during a swap or an error. Named deviations: T8-R1, a controlled wheel burst before one commit compounds (1.5 → 1.8; DS applies one, 1.6); T8-R2, an `<img>` with no `src` is `data-state=error` with one `onCropChange(null, { reason: 'image-error' })` on mount (DS stays `loading` until a source arrives; a later `src` loads normally) | report text | 1 (unaffected by the fixes; T8-R1 applies once the recipe's controlled `zoom` is in) |

Not breaking: `onZoomChange(zoom)` → `(zoom, details)` (an extra argument), `onCropChange`,
`cropImage`, the new types, and the `data-panning` attribute on the viewport. Behavior notes in
`ImageCropper/API.md` (OB-IC1–OB-IC11 and OB-IC14–OB-IC16 fixed; OB-IC12 and OB-IC13 copied;
T8-R1 and T8-R2 named deviations, row 8).

Recipe (core-frontend `AvatarCropDialog.tsx` + `AvatarCropDialogContent.tsx`), before:

```tsx
const OUTPUT_SIZE = { width: 512, height: 512 };
const handleSave = async (api: ImageCropperApi) => {
  if (!api.ready || savingRef.current) return;
  const blob = await api.getCroppedImage({ type: 'image/webp', quality: 0.9 });
  // …
};
<ImageCropper outputSize={OUTPUT_SIZE} minZoom={1} maxZoom={3} className="contents">
  <ImageCropperContext>{api => <AvatarCropDialogContent api={api} onSave={handleSave} … />}</ImageCropperContext>
</ImageCropper>
// AvatarCropDialogContent
<Slider value={[api.zoom]} min={1} max={3} step={0.1} disabled={isSaving || !api.ready}
  onValueChange={([zoom]) => { if (zoom !== undefined) api.setZoom(zoom); }}>…</Slider>
<Button disabled={isSaving || !api.ready} onClick={() => onSave(api)}>Save</Button>
```

After (the dialog owns `zoom`, `crop` and a ref on the preview `<img>`; `cropImage` draws that
loaded element, as `getCroppedImage` did, so the core-frontend test's `drawImage(preview, …)` and
`toBlob` assertions hold unchanged):

```tsx
const OUTPUT_SIZE = { width: 512, height: 512 };
const [zoom, setZoom] = useState(1);
const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
const imageRef = useRef<HTMLImageElement>(null);
const handleSave = async () => {
  const image = imageRef.current;
  if (!crop || !image || savingRef.current) return;
  const blob = await cropImage(image, crop, { ...OUTPUT_SIZE, type: 'image/webp', quality: 0.9 });
  // … unchanged: null / size checks, extension from blob.type, onUpload
};
<ImageCropper
  aspectRatio={OUTPUT_SIZE.width / OUTPUT_SIZE.height}
  minZoom={1}
  maxZoom={3}
  zoom={zoom}
  onZoomChange={setZoom}
  onCropChange={setCrop}
  className="contents"
>
  <AvatarCropDialogContent imageRef={imageRef} zoom={zoom} onZoomChange={setZoom} ready={crop !== null} onSave={handleSave} … />
</ImageCropper>
// AvatarCropDialogContent
const handleZoom = ([next]: number[]) => {
  if (next !== undefined) onZoomChange(next);
};
<ImageCropperImage ref={imageRef} src={src} alt="Avatar preview" onError={onImageError} />
<Slider value={[zoom]} min={1} max={3} step={0.1} disabled={isSaving || !ready} onValueChange={handleZoom}>…</Slider>
<Button disabled={isSaving || !ready} onClick={onSave}>Save</Button>
```

A new `File` (`setSource`) re-centres and asks `onZoomChange(1, { reason: 'image-load' })`, and
`onCropChange(null)` disables Save until the new image loads, as `api.ready` did.

## checkbox-api (Checkbox, CheckboxGroup)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `checkbox-api` #1 | `onCheckedChange={({ checked }) => …}` → `(checked, details)`; group `onValueChange(value)` gains `details` (not breaking) | transform `lab-callback-value-first` | 51 `<Checkbox` / 46 files; 68 `onCheckedChange` |
| `checkbox-api` #2 | `ids` and label `asChild` removed; `ref` lands on the `<input>`; `maxSelectedValues` is gone | report | 2 `ids=` (core-frontend `DestinationEventsMasterCheckbox.tsx:34`, `DestinationEventSelectCell.tsx:37`) |

Not breaking: the keyed type names `CheckboxCheckedChangeDetails` / `CheckboxCheckedChangeReason`
(`'press' | 'reset' | 'restore' | 'imperative'`) and `CheckboxGroupValueChangeDetails` /
`CheckboxGroupValueChangeReason` (`'item-press' | 'reset' | 'restore' | 'imperative'`) are new (DS exported no details type; the lab's unkeyed
`CheckboxChangeDetails` / `CheckboxGroupChangeDetails` never shipped). `CheckboxGroup` `readOnly`
keeps the DS behavior (R213: every item read-only, a press and Space do nothing, focus stays),
and a read-only checkbox's `<input>` now carries `aria-readonly="true"` (UI SDK; Ark puts nothing there).
`CheckboxGroup` `required` / `form` are absent in DS and lab alike; deferred (R214) in the twin (the
behaviors group has them, with `CheckboxGroupInput`). New, additive: `Checkbox` `parent` and
`CheckboxGroup` `parentCounts` / `allValues`, a select all inside the group that can replace a DS
`SelectionAll` (one difference: selected disabled items keep their state on its press, where DS
`selectAll`/`clear` drop them); a checkbox takes a state the browser restored before hydration
(reason `restore`) instead of writing over it.

## switch-api (Switch)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `switch-api` #1 | `onCheckedChange={({ checked }) => …}` → `(checked, details)` | transform `lab-callback-value-first` | 53 `<Switch` / 45 files |
| `switch-api` #2 | `SwitchControl` → `SwitchIndicator`; `a11yMode` → `<SwitchIndicator variant='icons'>`; `SwitchContext` / `SwitchContextValue` removed | yes: rename the import and the JSX; report `SwitchContext`, `a11yMode` | `<SwitchControl` 53 / 45 files; `a11yMode` 0 |
| `switch-api` #3 | `ids`, `label`, `dir`, `getRootNode` and label `asChild` gone; `ref` lands on the `<input>` | report | 0 known |
| `switch-api` #4 | the input gains `role="switch"` (DS's Ark input was a plain checkbox to AT); `getByRole('checkbox')` locators / ARIA snapshots of switches → `getByRole('switch')` / `switch "…"` | report: grep `getByRole('checkbox'` near Switch | 0 known |

Not breaking: the keyed type names `SwitchCheckedChangeDetails` / `SwitchCheckedChangeReason`
(`'press' | 'reset'`) are new (DS exported no details type; the lab's unkeyed `SwitchChangeDetails`
never shipped). The indicator keeps the test id `{id}--control` (R211), so e2e locators survive.

## radio-group-api (RadioGroup)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `radio-group-api` #1 | `onValueChange={({ value }) => …}` → `(value, details)` | transform `lab-callback-value-first` | in the 17 `<Radio` files |
| `radio-group-api` #2 | `Radio` → `RadioGroupItem`; `RadioIndicator` / `RadioLabel` / `RadioDescription` → `RadioGroupIndicator` / `RadioGroupLabel` / `RadioGroupDescription` | yes: rename the imports and the JSX | `<Radio` 17 / 11 files; parts 45 / 11 files |
| `radio-group-api` #3 | item `invalid` and `asChild` gone; `ref` lands on the `<input>` | report | 0 known |

Not breaking: the keyed type names `RadioGroupValueChangeDetails` / `RadioGroupValueChangeReason`
(`'item-press' | 'list-navigation' | 'reset'`) are new (DS exported no details type; the lab's
unkeyed `RadioGroupChangeDetails` never shipped). `RadioGroup` `readOnly` and `form` keep the DS
behavior (R213, Zag's connect): `readOnly` sets `aria-readonly` on the group and `data-readonly` on
the item parts and disables every radio, so a click or an arrow changes nothing; `form` lands on
every radio input.

## segmented-control-api (SegmentedControl)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `segmented-control-api` #1 | `onChange={fn}` → `onValueChange={…}`. The lab value is `string \| null` (a form reset back to a `null` first value reports `null`); DS called `onChange` only with a truthy value, so a bare rename fails typecheck for a `string` setter or a handler typed `string` (R228). Recipe: `onChange={fn}` → `onValueChange={v => { if (v !== null) fn(v); }}`; an inline arrow `(v) => body` → `(v) => { if (v === null) return; body }` | transform `segmented-control-onvaluechange`: rename and add the guard (a non-shadowing parameter name); only rename when the handler's parameter is typed to accept `null` | 50 / 47 files |
| `segmented-control-api` #2 | item `ref` lands on the `<input>`; `onKeyDown` lands on the input | report | 0 known |
| `segmented-control-api` #3 | `SegmentedControlButton as` removed (DS ButtonBase's polymorphism; the part keeps `asChild`, §8, R223) | report each `as=` | 0 known |

Not breaking: the keyed type names `SegmentedControlValueChangeDetails` /
`SegmentedControlValueChangeReason` (the radio union) are new (DS exported no details type; the
lab's unkeyed `SegmentedControlChangeDetails` never shipped). `invalid` / `required` / `readOnly` /
`form` are absent in DS and lab alike; deferred (R214).

## accordion-api (Accordion)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `accordion-api` #1 | `onValueChange={({ value }) => …}` (Ark details) → `onValueChange={(value, details) => …}` | transform `lab-callback-value-first`: rewrite inline arrows reading `.value`; report named handlers | 16 / 14 files; 3 files type the param |
| `accordion-api` #2 | single mode `value` / `defaultValue` `string[]` → `string \| null` (`multiple` keeps `string[]`) | single literal `['x']` → `'x'`, `[]` → `null`; `.includes(x)` → `=== x` only when provably single; else report | same 16 |
| `accordion-api` #3 | `AccordionValueChangeDetails` = Ark `{ value: string[] }` → `{ reason, event?, cancel(), canceled }`; annotate the value with `string \| null` / `string[]` | through #1; report leftovers | 3 files |
| `accordion-api` #4 | `AccordionTrigger` loses `disabled` / `value`; the heading wrapper and `data-part` CSS are gone | report | — |

Not breaking: `AccordionValueChangeReason` (`'trigger-press'`) is new; the lab's unkeyed
`AccordionChangeDetails` never shipped, and `AccordionValueChangeDetails` keeps the DS name with
the new shape (#3).

## segmented-tabs-api (SegmentedTabs)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `segmented-tabs-api` #1 | `onChange={fn}` → `onValueChange={fn}` | yes: rename the attribute | 37 / 37 files |
| `segmented-tabs-api` #2 | root `lazyMount` / `unmountOnExit` removed. `unmountOnExit={false}` (with `lazyMount`) → `keepMounted` on each `SegmentedTabsContent`; bare `lazyMount` / `lazyMount={true}` and `unmountOnExit` / `unmountOnExit={true}` are deleted (that is the lab default). `lazyMount={false}` (eager mount of every panel, which the lab cannot express) and any non-literal expression are reported, never deleted | yes for the literal cases when every content is static JSX in the same file; else report | 1 (agentic `AgentDrawer.tsx:245-246`) |
| `segmented-tabs-api` #3 | `SegmentedTabsTriggerButton as` removed (DS Button's polymorphism; the part keeps `asChild`, §8, R223) | report each `as=` | 0 known |
| `segmented-tabs-api` #4 | `SegmentedTabsButton as` removed (DS ButtonBase's polymorphism; the part keeps `asChild`, §8, R223) | report each `as=` | 0 known |

Not breaking: the keyed type names `SegmentedTabsValueChangeDetails` /
`SegmentedTabsValueChangeReason` (`'item-press' | 'list-navigation'`, the Tabs union) are new (DS
exported no details type; the lab's unkeyed `SegmentedTabsChangeDetails` never shipped).
`SegmentedTabsContent` `keepMounted` keeps the DS `unmountOnExit={false}` behavior (R207): the
panel mounts on its first selection and then stays mounted while hidden (the primitive's
`keepMounted: 'visited'`). Without it a closed panel is out of the page, as Ark's; a tab then has
no `aria-controls` (Ark kept one pointing at a missing id).

## tabs-api (Tabs)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `tabs-api` #1 | `onChange={fn}` → `onValueChange={fn}` | yes: rename the attribute | 33 / 24 files |
| `tabs-api` #2 | `lazyMount` / `unmountOnExit` removed, as `segmented-tabs-api` #2 (delete only bare `lazyMount` / `lazyMount={true}` and `unmountOnExit` / `unmountOnExit={true}`; report `lazyMount={false}` and non-literal expressions) | as `segmented-tabs-api` #2 | `lazyMount` 3 (agentic `CaseBody.tsx:197`, `RunDrawerBody.tsx:107`, `ArtifactView.tsx:433`) |
| `tabs-api` #3 | `TabsList data-testid` lands on the inner tablist; parent CSS on `data-part` is gone | at the swap (DS-internal) | 3 DS call sites |
| `tabs-api` #4 | `TabsButton as` removed (DS ButtonBase's polymorphism; §8, R223) | report each `as=` | 0 known |

Not breaking: the keyed type names `TabsValueChangeDetails` / `TabsValueChangeReason`
(`'item-press' | 'list-navigation'`) are new (DS exported no details type; the lab's unkeyed
`TabsChangeDetails` never shipped). `TabsSize` / `TabsVariant` are now exported with the DS unions.
`TabsContent` `keepMounted` keeps the DS `unmountOnExit={false}` behavior (R207), pinned by a
DS-vs-lab jsdom test (the primitive's `keepMounted: 'visited'`); without it a closed panel is out of
the page, as Ark's, and its tab has no `aria-controls`. The twin passes `autoSelect={false}` (Ark
selects nothing without a default) and the primitive's indicator (Ark's inline position, move-only
transition) replaces the lab-only `TabsIndicator`. The root, list, tabs, panels and indicator gain
`data-activation-direction`, and the indicator `data-moving` while it slides; no DS class reads them.

## tooltip-api (Tooltip)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `tooltip-api` #1 | `ids={{ trigger }}` removed: nest the triggers with `asChild` | report each `ids` | core-frontend `NotificationsInbox.tsx:19-20`, agentic `AgentCard.tsx:72` |
| `tooltip-api` #2 | behavior (UI SDK, accepted): the tooltip closes when the window loses focus (`window-blur`) and when its trigger stops rendering (`anchor-hidden`). The twin passes no `type`, so the trigger stays described only while open, as the DS | report text only | 0 known |
| `tooltip-api` #3 | a `<button>` trigger with no `type` of its own is `type="button"` (the tooltip primitive sets it): inside a `<form>` it no longer submits (a fix; Ark set no `type`, so e.g. the DS `AlertClose` / `BannerClose` submitted). A consumer `type` on the trigger or its `asChild` child still wins (the slot's `typeYieldsToUser`), so `ChatInputSubmit` stays `submit` | report: tooltip-wrapped buttons with no `type` inside forms | 0 known |

Not breaking: `onOpenChange(open)` → `(open, details)`; the keyed `TooltipOpenChangeDetails` /
`TooltipOpenChangeReason` are new (DS exported no Tooltip details type; the lab's unkeyed
`TooltipChangeDetails` never shipped). The public reason union has no `imperative`: the only
`imperative` close left is the lab's own SuppressTooltips close, which is unreported. The two
other closes that sent `imperative` now send their own words: `tooltip-switch` (another tooltip
opened) and `disabled` (`disabled` turned on while open). The `parent-close` reason: a tooltip
gets one close callback when its logical parent (a lab Dialog or Drawer) closes (step 10).

## popover-api (Popover)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `popover-api` #1 | `ids` removed | report | `NotificationsInbox.tsx:19` |

Not breaking: `onOpenChange(open)` → `(open, details)`; the keyed `PopoverOpenChangeDetails` /
`PopoverOpenChangeReason` (DS exported no Popover details type, so the removed lab alias
`PopoverChangeDetails` needs no codemod); `imperative`, `item-press` and `action` (a date
picker closing on a pick or an action) are absent from the public union, since no public Popover
API sends them; the `parent-close` reason: a popover gets one close callback when its logical
parent (a lab Dialog or Drawer) closes (step 10).

Not breaking: a Popover that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## overflow-tooltip-api (OverflowTooltip, report-only)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `overflow-tooltip-api` #1 | Ark Tooltip underneath → the lab Tooltip (nesting with Ark overlays changes) | report text | 39 / 32 files, unaffected |

Not breaking: the names and props (`OverflowTooltip`, `OverflowTooltipTrigger`,
`OverflowTooltipContent`; `forceTooltip`, `positioning`) are unchanged.

## dropdown-menu-api (DropdownMenu)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `dropdown-menu-api` #1 | `modal` removed (it did nothing) | transform `dropdown-menu-modal-removed`: delete the attribute | 0 |
| `dropdown-menu-api` #2 | `onHighlightChange={d => … d.highlightedValue …}` → `(value, details)` | inline arrow reading only `.highlightedValue` → `value =>`; report the rest | 3 (rules-lib `StepMenu` ×3 copies) |
| `dropdown-menu-api` #3 | `DropdownMenuRadioGroup onValueChange={({ value }) => …}` → `(value, details)` | rewrite inline; report named | 5 / 4 files (2 inline, 3 named) |
| `dropdown-menu-api` #4 | `highlightedValue={null}` now means "controlled, nothing highlighted" (was: uncontrolled); `defaultHighlightedValue` added | report every `highlightedValue` whose expression can be `null` | 3 files (`StepMenu`) |
| `dropdown-menu-api` #5 | `ids`, part `id`s and `onRequestDismiss` removed | report | agentic `AgentCard.tsx:151`; rules-lib `StepMenu` ×3 `ids={{ content }}` |
| `dropdown-menu-api` #6 | behavior (UI SDK, accepted): a root menu closes when the window loses focus (`window-blur`, like a click into an iframe; Ark kept it open) and any menu when its trigger stops rendering (`anchor-hidden`); neither moves focus. The twin opts out of UI SDK's `modal: 'pointer'` and `tab: 'close'` (passes `modal={false}`, `tab='trap'`), so outside presses and Tab stay as in the DS | report text only | 0 known |
| `dropdown-menu-api` #7 | behavior (UI SDK `bindHold`, accepted): a touch or pen long press on `DropdownMenuContextTrigger` swallows the click its lift would send, and Escape during the press cancels it without reaching the page; the 700 ms delay and the cancel on any move stay (`tolerance: 0`) | report text only | 0 known |

Not breaking: the extra `details` argument on item `onSelect` (`DropdownMenuItemSelectDetails`,
`details.cancel()` keeps the menu open) and on checkbox item `onCheckedChange`
(`DropdownMenuCheckboxItemCheckedChangeDetails` / `…Reason`, its own object); the keyed type names
`DropdownMenuOpenChangeDetails` / `…Reason`, `DropdownMenuHighlightChangeDetails` / `…Reason` and
`DropdownMenuRadioGroupValueChangeDetails` / `…Reason` are new (DS exported no DropdownMenu details
type; the lab's unkeyed `DropdownMenuChangeDetails`, `DropdownMenuHighlightDetails` and
`DropdownMenuRadioGroupChangeDetails` never shipped). The public reason unions list only the words
their senders pass: no `imperative` (only the kernel api with no reason sends it, and the lab
exposes no api); the highlight clears on close with `close`. The `parent-close` reason: a menu gets
one close callback when its parent menu or its logical parent (a lab Dialog or Drawer) closes
(step 10). Every part exports its `…Props` type
(`DropdownMenuContentProps`, `…FooterProps`, `…GroupProps`, `…InputProps`, `…ItemContentProps`,
`…ItemDescriptionProps`, `…ItemIconProps`, `…ItemIndicatorProps`, `…ItemTextProps`,
`…ShortcutProps`).

Not breaking: a DropdownMenu that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

## select-api (Select, SelectSearchInput, FilterCascade)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `select-api` #1 | single `value` / `defaultValue` `['x']` → `'x'` / `null` | rewrite the literal when `multiple` is absent; report the rest | 159 `<Select` / 113 files |
| `select-api` #2 | Ark `onValueChange({ value, items })`, `onOpenChange({ open })`, `onHighlightChange({ highlightedValue })` → `(v, details)` | transform `lab-callback-value-first`; inline `({ value })` with `value[0]` → `value`; report named handlers and `items` reads | same |
| `select-api` #3 | `createListCollection` comes from the lab; `ids`, `onSelect`, `loopFocus`, `onInteractOutside` and `SelectPositioner contentProps` removed | rename the import; report the rest | `ids=` ~5 (DestinationForm, EnforcementFormDrawer, create-preview-rule-step) |
| `select-api` #4 | `SelectSearchInput onChange={fn}` → `onValueChange={fn}`; `onClear` removed (`details.reason === 'clear-press'`) | transform `select-search-input-onvaluechange`: rename the attribute; report `onClear` | 20 / 20 files; `onClear` 0 |
| `select-api` #5 | highlight: as `dropdown-menu-api` #4 (`highlightedValue={null}` is controlled with nothing highlighted; `undefined` is uncontrolled); DS `defaultHighlightedValue` kept | report a `null`-able `highlightedValue` | 0 |
| `select-api` #6 | `FilterCascade` stays `FilterCascade` (the lab twin, `filter-cascade-api` below); `Select` + `SelectLevels` is the lower-level form | none | `<FilterCascade` 2; checkbox item 2 / 2 files |
| `select-api` #7 | `SelectButton as` removed (DS Button's polymorphism; §8, R223) | report each `as=` | 0 known |
| `select-api` #8 | `SelectSeparator` inside a Select is the kernel `separator`: `role="none"` and `aria-hidden` (DS: an `<hr>`, an implicit `role=separator` inside the listbox, which may hold only options and groups); alone it stays a plain `<hr>` | report-only (a11y fix) | e2e/tests reading `getByRole('separator')` in an open Select |
| `select-api` #9 | The open Select's ARIA is fixed (DS a11y bug): the popup (`select-content`) is `role="presentation"` and holds the listbox, the kernel's List (`data-slot="select-listbox"`, `{id}--listbox`), which takes the focus, `aria-activedescendant` and the name; the search field, the footer (Apply, Cancel, Clear), a section and the paging rows sit beside it, not inside a listbox. With levels (`SelectLevels`, `FilterCascade`) it is a `tree` (`aria-haspopup="tree"`): the levels are its groups, each `treeitem` has `aria-level` (DS: on the group, in a listbox), and a content level is a dialog beside it | report-only (a11y fix) | e2e/tests reading `getByRole('listbox')` with levels, focus on `--content`, or `aria-level` on a group |

Not breaking: the keyed type names `SelectValueChangeDetails` / `SelectValueChangeReason`,
`SelectOpenChangeDetails` / `SelectOpenChangeReason` and `SelectHighlightChangeDetails` /
`SelectHighlightChangeReason` are new (DS exported none for Select; the lab's unkeyed
`SelectChangeDetails` never shipped, and `FilterCascadeValueChangeDetails` has 0 imports).
`SelectHighlightDetails` is now `onHighlight`'s details (`ListHighlightDetails`, R214), and
`SelectLoadChildrenDetails` (`{ signal }`) names `loadChildren`'s third argument. The public
reason unions list only the words their senders pass: no `imperative` (only the kernel api with no
user event sends it, and the lab exposes no api), no Tab close (Tab never closes the list) and no
`list-navigation` on open. `SelectSearchInputValueChangeDetails` / `SelectSearchInputValueChangeReason` and
`SelectCheckboxItemCheckedChangeDetails` / `SelectCheckboxItemCheckedChangeReason` (`press`;
`onCheckedChange` gains a second argument, which a one-argument handler ignores), and the Props exports (`SelectButtonTagValueProps`,
`SelectContentProps`, `SelectGroupProps`, `SelectGroupLabelProps`, `SelectHeaderProps`,
`SelectOptionDescriptionProps`, `SelectOptionIndicatorProps`, `SelectOptionTextProps`) are new.
The `parent-close` reason: a Select gets one close callback when its logical parent (a lab Dialog
or Drawer) closes (step 10). Apply and Cancel share
`action`; an Apply that commits a changed draft also reports `onValueChange`, but an Apply
that commits nothing is indistinguishable from Cancel (neither reported a reason in DS).

Not breaking: a Select that closes after its trigger was removed or disabled moves
focus to what followed it; DS drops focus to the page (R357).

Not breaking: a click on a Field's label opens the Select list, as UI SDK's: the trigger takes
the Field's control id, so the label's `for` names it and the browser clicks it (a `SelectInput`
trigger, a `div` that `for` cannot name, is focused and clicked by the Field, as the browser
would). DS labels the hidden `<select>`: Chrome opens its native picker, other browsers only focus
the trigger.

Not breaking: `highlightOnOpen` is new (default true, the DS Select's); FilterCascade passes
`false`, which is DS FilterCascade's keyboard open.

Not breaking: `SelectFilterButton` and `SelectFilterClear` are new (DS has no such Select part):
any Select as the 36px filter pill, read from its value (a path, a multiple or a single value).
`FilterCascadeTrigger` / `FilterCascadeClear` and `FilterDropdownTrigger` / `FilterDropdownClear`
are thin wrappers over them, unchanged.

## filter-dropdown-api (FilterDropdown)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `filter-dropdown-api` #1 | `collection` from Ark's `createListCollection` → the lab's (as `select-api` #3) | rename the import | every `<FilterDropdown` |
| `filter-dropdown-api` #2 | the menu content, options, groups and the "Selected" group keep the Select's `data-slot` (`select-content`, `select-item`, `select-item-group`, `select-item-group-label`), not `filter-dropdown-*`; the root, control, trigger, ✕, search, empty, footer and footer Clear keep theirs | report `[data-slot=filter-dropdown-option]`-style selectors | 0 known (tests locate by `data-testid`) |
| `filter-dropdown-api` #3 | «All» and the "Selected" rows are kernel rows (`clears`, `alias`) instead of internal Ark values: the value, the form and the highlight never see `__all__` / `__selected__:` | none | 0 (DS kept them internal) |

Not breaking: `onValueChange` / `onOpenChange` details gain `reason`, `event` and `source` (§2);
`FilterDropdownClear`, `FilterDropdownFooterClear` and Backspace report `clear-press`.
`FilterDropdownSearch` names the highlighted row through the kernel's `activeId`, as DS through Zag.

## filter-cascade-api (FilterCascade)

Not breaking: `onValueChange` details gain `reason`, `event` and `source` (§2), and `onOpenChange`
a second argument, the Select's details; the ✕ and Backspace report `clear-press`.

The lab twin keeps DS's exports, props, parts, `data-slot`s and test ids. What changes is the DS
bugs it does not copy, each a behavior consumers may have worked around:

| id | DS → lab | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `filter-cascade-api` #1 (R8) | the closed trigger drops the arrow, Home, End and typeahead keys → they change the value, as the flat Select's | none | 0 |
| `filter-cascade-api` #2 (R9) | Space does nothing in a level → acts as Enter | none | 0 |
| `filter-cascade-api` #3 (R10) | Enter on a search result stores one un-split key → picks the full path, as a click | none | 0 |
| `filter-cascade-api` #4 (R26) | `aria-level` counts from 0, leaves get `aria-expanded="false"` → from 1, leaves have none | report tests reading them | 0 known |
| `filter-cascade-api` #5 | the exit animation never runs → it plays | none | 0 |
| `filter-cascade-api` #6 | Tab leaves the open popup for the page and skips the list from the search to a section row → Tab stays in the popup, in DS order | none | 0 |
| `filter-cascade-api` #7 (R44) | a loading or failed level hides its parent option, still named by `aria-activedescendant` → the parent option stays above the outlines and Retry | none | 0 |
| `filter-cascade-api` #8 (R45) | `aria-busy` on an inner div → on the level's `role=group` | none | 0 |
| `filter-cascade-api` #9 | a click onto a fresh branch loads it twice → once | none | 0 |
| `filter-cascade-api` #10 (E2) | Retry drops the focus to the page and is a submit button → keeps the focus in the popup, `type=button` | none | 0 |
| `filter-cascade-api` #11 (E4) | Enter after ArrowRight on a failed branch picks its unmounted parent option → the one on screen | none | 0 |
| `filter-cascade-api` #12 | the ✕ and Backspace drop the focus to the page (the trigger remounts as the tooltip goes) → the focus stays on the trigger | none | 0 |
| `filter-cascade-api` #13 | the control's `data-state` is the menu's while set → the tooltip's; the menu's pressed look also reads `data-open` | report `[data-slot=filter-cascade-control][data-state]` selectors | 0 known |

Not breaking: a value may repeat across levels (kernel keys are whole paths; the lab Select
needed tree-unique values, R27); `onValueChange` details add `reason`, `event` and `source`, and
`onOpenChange` gets the Select's details as a second argument (§2); a next panel stays inside the
window. DS's double-click closing the menu is kept.

## tree-api (TreeView)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `tree-api` #1 | `TreeView.Item` → `TreeViewItem` (flat exports only); `multiSelect` → `multiple`. `TreeView` / `TreeViewItem` keep their names: DS `Tree` (`components/Tree`) is a different component and keeps its own (R227) | yes: rename `TreeView.Item` and add the `TreeViewItem` import; rename the attribute | `<TreeView` 2 files; items 10 / 2 files |
| `tree-api` #2 | `selectedIds` → `value` (`string \| null` single); `onSelectionChange(ids)` → `onValueChange(value, details)`; per-item `open` / `onOpenChange` → root `expanded` / `onExpandedChange`; `TREE_VIEW_INDENT_STEP` unexported | report (per-item open state moves to the root) | same 2 files |

Not breaking: the keyed type names `TreeViewValueChangeDetails` / `TreeViewValueChangeReason`,
`TreeViewCheckedChangeDetails` / `TreeViewCheckedChangeReason`, `TreeViewExpandedChangeDetails` /
`TreeViewExpandedChangeReason`, `TreeViewHighlightDetails` and the `TreeViewCheckbox` part are new
(DS `TreeView` exported no details type; the lab's unkeyed `TreeSelectDetails`, `TreeCheckDetails`
and `TreeExpandDetails`, and its interim `Tree` / `TreeItem` / `TreeCheckbox` names, never
shipped). DS `Tree` / `TreeItem` / `TreeItemContent` / `TreeItemHeader` / `useTreeDepth` /
`useTreeIndent` (the presentational rail and indent layout, no selection or keys) are untouched by
this swap. `TreeViewExpandedChangeReason` is `item-press` (a branch row's own press, UI SDK's;
it was `trigger-press` before the c0159a7b tree port, lab-only) | `trigger-press` (the toggle) |
`list-navigation`: no `imperative` (only the kernel api and `current` send it, and the lab exposes
neither). The tree primitive's `onAction`, `current`, `loadChildren` and `navigation: 'apg'` are
not passed by the twin: DS TreeView keeps a tab stop per pressable row. The lab-only twins Listbox, ToggleGroup and
Canvas renamed their details types too (`ListboxValueChangeDetails`, `ToggleGroupValueChangeDetails`,
keyed `Canvas*ChangeReason`s): no DS twin, so no ledger section.

## slider-api (Slider)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `slider-api` #1 | `onValueChangeEnd` → `onValueCommit` | transform `slider-commit`: rename the attribute | 0 |
| `slider-api` #2 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | 2 `<Slider`, 0 with `error` |
| `slider-api` #3 | `getAriaValueText({ value, index })` → `(value, index)`; `thumbCollisionBehavior` removed; `onValueChange(value)` gains `details` | rewrite inline `({ value, index })`; report the rest | 0 / 0 / 2 |

Not breaking: the keyed type names `SliderValueChangeDetails` / `SliderValueChangeReason`
(`drag` | `track-press` | `step-key` | `input-commit`; no `imperative`: only the kernel api
`setValue` sends it, and the lab exposes no api) and `SliderValueCommitDetails` /
`SliderValueCommitReason` are new (DS `Slider` exported no details type; the lab's unkeyed
`SliderChangeDetails` / `SliderEndDetails` never shipped). `onValueCommit` keeps the timing of the
DS `onValueChangeEnd`: on release, and after every handled key. No `required` (R210). The kernel
option `onValueChangeEnd` is renamed `onValueCommit` with it (R224, lab-internal).

## number-input-api (NumberInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `number-input-api` #1 | `value` / `defaultValue` `string` → `number \| null`; `onValueChange(details)` (Ark, `details.value` string, `details.valueAsNumber`) → `(value: number \| null, details)` with `details.valueAsString` | transform `number-input-value`: `value={String(e)}` / `e.toString()` → `value={e}`; an inline handler reading `.valueAsNumber` → the first param; report `.value` reads and `toPercentString(...)` | 8 / 5 files |
| `number-input-api` #2 | `error` → `invalid` | transform `error-to-invalid` | 2 |
| `number-input-api` #3 | `onValueInvalid({ reason, value, valueAsNumber })` → `(value, { reason: 'range-overflow' \| 'range-underflow', event?, valueAsString })` | report | 0 |
| `number-input-api` #4 | `onValueCommit({ value, valueAsNumber })` → `(value: number \| null, { reason, event?, valueAsString })`; `onFocusChange({ focused })` → `(focused, { event })` (Ark shapes → lab) | report | 0 |
| `number-input-api` #5 | Ark root props `ids`, `asChild`, `dir` and `translations.valueText` removed (the kernel owns the part ids; no RTL mirroring; DS sets no `aria-valuetext`). Recipe: an `ids` entry read for aria → `data-testid` / the root `id`; `dir` and `valueText` have no replacement | report each attribute (`translations={{ valueText }}` by key) | 0 known |

Not breaking: the keyed type names `NumberInputValueChangeDetails` / `NumberInputValueChangeReason`
(`input-change` | `input-commit` | `step-key` | `increment-press` | `decrement-press` | `wheel` |
`reset`; no `imperative`: only the kernel api `increment` / `decrement` / `setValue` send it, and
the lab exposes no api), `NumberInputValueCommitDetails` / `NumberInputValueCommitReason`
(`input-commit`), `NumberInputValueInvalidDetails` / `NumberInputValueInvalidReason` and
`NumberInputFocusChangeDetails` (`{ event }`, the second argument of `onFocusChange`) are new (DS
`NumberInput` exported no details type). The default stays zero (`0`, DS's `'0'`). The displayed
text, formatting, clamping, stepping and callback timing do not change: `onValueChange` still fires
on every accepted text change, also `1` → `1.` where the number stays 1, and a controlled value
equal to the typed text's number keeps that text (`1.`, `-`, `0.0`) (R216). The kernel options
change with it (lab-internal): `value` / `defaultValue` are numbers, the text is an internal `text`
state key, the four callbacks are properties, and `onValueCommit` / `onValueInvalid` /
`onFocusChange` take a fresh details object (`event` included).

## input-api (Input)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `input-api` #1 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | `<Input … error` 28 |
| `input-api` #2 | inside a DS Field → the lab Field; `<Input id>` is named by the label | report text | — |

Not breaking: the lab owns `InputProps` (R215) and adds `InputSize`; `size` loses the cva `null` (DS
never reads a `null` size). Classes, `aria-invalid` / `aria-disabled` and the Field
precedence (R56) do not change. On the behaviors `input` primitive the `<input>` gains
`data-filled`, `data-disabled`, `data-readonly` and `data-required`, which no DS class reads, a form
reset returns it to `defaultValue` (a controlled one with no default keeps its value), and an
agent's `setValue` in the focused field is one undoable edit, as before.

## textarea-api (Textarea)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `textarea-api` #1 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | `<Textarea … error` 9 |
| `textarea-api` #2 | inside a DS Field → the lab Field; `<Textarea id>` is named by the label | report text | — |

Not breaking: the lab owns `TextareaProps` (R215) and adds `TextareaSize`; `size` loses the cva `null`.
`className` / `children` stay omitted, as in DS. Classes, DS's own auto-resize (`useAutoResize`,
row-based heights; the primitive's `autoResize` stays off) and the Field precedence (R56) do not
change. On the behaviors `textarea` primitive the `<textarea>` gains `data-slot="textarea-control"`
(DS's `textarea` is the wrapper) and the primitive's `data-*` states, which no DS class reads.

## password-input-api (PasswordInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `password-input-api` #1 | `error` → `invalid` (`error={false}` deleted) | transform `error-to-invalid` | 0 |
| `password-input-api` #2 | inside a DS Field → the lab Field; `<PasswordInput id>` is named by the label | report text | — |

| `password-input-api` #3 | a pointer press on the toggle keeps focus and the caret in the field (UI SDK's); DS moved focus to the toggle | report (behavior) | — |
| `password-input-api` #4 | the control gets `autocomplete="current-password"`, `spellcheck="false"`, `autocorrect` and `autocapitalize` `off` unless `autoComplete` says otherwise; `name`, `form`, `required`, `readOnly` and `autoComplete` reach the `<input>` through the primitive | report text | — |

Not breaking: `PasswordInputProps` is `Omit<InputProps, 'type'>` over the lab `InputProps` (R215).
On the behaviors `passwordInput` primitive: the toggle stays out of the Tab order (`tabIndex={-1}`)
and keeps DS's changing label ("Show password" / "Hide password"), so the twin passes
`pressedState={false}` and the toggle has no `aria-pressed` (the primitive's default is a static
label with `aria-pressed`, APG). A shown password hides again when its form submits or resets and
on `pagehide`, with cancelable reasons, so the browser never saves or caches it as text; DS left it
shown. Its parts gain `data-visible`, `data-capslock`, `data-filled`, `data-disabled`, which no DS
class reads, and an agent never reads its value.

## input-group-api (InputGroup, InputGroupAddon, InputGroupText)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `input-group-api` #1 | a press anywhere on the group's own text, icons or padding focuses the field (`focusFromSurroundings`); DS focused it only from an addon and skipped only buttons, the lab also skips links, inputs, labels and `[tabindex]` | report (behavior) | — |

Not breaking: on the behaviors `inputGroup` primitive the group keeps `role="group"`, `data-size`
and the DS classes and gains `data-filled`, `data-disabled`, `data-readonly`, which no DS class
reads. `clearOnEscape` is new (an `InputClear` inside the group only).

## search-input-api (SearchInput)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `search-input-api` #1 | the clear button puts focus back in the field (UI SDK's); DS left focus on the button | report (behavior) | — |
| `search-input-api` #2 | Escape in a filled field clears it (`onClear()` is not called; `onChange('')` is), like a native search field; DS did nothing | report (behavior) | — |

Not breaking: the clear button is the behaviors `InputClear`, kept in place while hidden
(`keepMounted="inert"`, also `inert` and `data-hidden`), with DS's classes, label and `tabindex`;
`onClear()` still runs before `onChange('')`.

## toggle-button-api (ToggleButton)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `toggle-button-api` #1 | inside a `<form>`, a ToggleButton with no `type` submitted it → it is `type="button"` and never submits (a fix; the behaviors `toggle` hard-codes it) | report: a `ToggleButton` inside a `<form>` that relied on submitting | 0 known |
| `toggle-button-api` #2 | a consumer `className` was dropped (the variants replaced it) → merged after the toggle classes | report: each `ToggleButton className=` (it now applies) | 0 known |

Not breaking: the button gains `aria-pressed` and `data-pressed` (SearchPanel's own
`aria-pressed` is the same value, so it can go); `loading` keeps the button focusable with
`aria-disabled` and `aria-busy` instead of native `disabled`, and looks the same
(`toggleButtonPartRecipe`); `disabled` stays native. Table's expand button and FeedbackPulse's
`role="radio"` scale are not toggles: at the swap they take `toggleButtonRecipe` on a disclosure
button and a radio group, not this component.

## file-upload-api (FileUpload)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `file-upload-api` #1 | `error` → `invalid` | transform `error-to-invalid` | 0 with `error` (5 `<FileUpload`) |
| `file-upload-api` #2 | `FileUploadRejection.errors` (Zag codes `FILE_INVALID_TYPE`, `FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `TOO_MANY_FILES`, `FILE_EXISTS`) → `reasons` (`file-type`, `file-too-large`, `file-too-small`, `too-many-files`, `file-exists`); `FileUploadErrorCode` → `FileUploadRejectionReason`; the `FileUploadError` render-prop's second argument is a reason | report each `.errors` read, code literal and `FileUploadErrorCode` import | 0 code reads; the 1 `onFileReject` (core-frontend `AvatarFileUpload.tsx:47`) reads nothing |
| `file-upload-api` #3 | `FileUploadTrigger` / `FileUploadItemAction` / `FileUploadItemDeleteTrigger` / `FileUploadItemReplaceTrigger` `as` removed (DS Button's polymorphism; §8, R223) | report each `as=` | 0 known |

Not breaking: `form` (on the hidden input) and the `details` arguments are new.
`onValueChange(files, details)` gets the cancelable `FileUploadValueChangeDetails` /
`FileUploadValueChangeReason` (`picker` | `drop` | `remove-press` | `reset`; no `imperative`: only
the kernel api `addFiles` / `setFiles` send it by default, and the lab exposes no api).
`onFileReject(rejections, details)` gets the notification `FileUploadFileRejectDetails` /
`FileUploadFileRejectReason` (`picker` | `drop`; a rejected Replace reports `picker`, as its
success does; no `cancel()`). The default rejection messages are the DS ones, string for string
(the lab `lib/formatRejection.ts`, R208).

## field-api (Field)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `field-api` #1 | `FieldAction type='…'` (link color) → `color='…'`; `FieldActionType` → `FieldActionColor` | yes: rename the attribute and the type | 4 / 3 files, 0 pass `type` |
| `field-api` #2 | `useFieldContext` (Ark) → `useField`; a Field's `disabled` now reaches `Select`; `FieldAction` renders `type="button"` | report | `useFieldContext` 0 |

Not breaking: `definedProps` and `FieldControlScope` leave the lab `Field/index.ts` (they never
shipped from DS; lab controls import them from `Field/FieldContext`). New props types for the parts
DS left unnamed: `FieldContentProps`, `FieldGroupProps`, `FieldSeparatorProps`, `FieldSetProps`,
`FieldTitleProps`, `FieldIndicatorProps` (aliases of the DS part props).

## button-api (Button, ButtonBase)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `button-api` #1 | `<Button as='a' href={h}>{kids}</Button>` → `<Button asChild><a href={h}>{kids}</a></Button>` (also `ButtonBase`); `ButtonProps<C>` / `ButtonBaseProps<C>` lose the element parameter | yes for a literal tag: wrap the children in it and move the element's own attributes (`href`, `target`, `rel`, `download`) onto it; report dynamic `as={x}` and spreads | 0 in apps known; 1 DS test |
| `button-api` #2 | `loading` is `aria-busy` + `aria-disabled` (focus kept, presses refused), not native `disabled` (`:disabled` CSS and `toBeDisabled()` on a loading button no longer match; `data-loading` stays) | report: grep `:disabled`/`toBeDisabled` next to `loading` | 0 known |
| `button-api` #3 | a disabled or loading Button's `onClick` never runs, also when the page clicks it from a script; an `onClick` that returns a Promise makes the Button pending until it settles | report (behavior) | — |

Not breaking: `type` stays `submit` by default (the twin passes it; the `button` primitive's own
default is `button`, UI SDK's) unless the Button is a Tooltip trigger with no `type` of its own
(`tooltip-api` #3), `focusableWhenDisabled` is new, and the root gains
`data-slot="button"`, `data-disabled` and, pending, `data-pending`, which no DS class reads. A
consumer `aria-disabled`, `disabled` or `type` no longer beats the primitive's.

## link-api (Link)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `link-api` #1 | a disabled `Link` with `href` no longer navigates (its press is prevented; the DS only dropped `onClick`) | report (fix) | — |
| `link-api` #2 | a `Link` without `href` (an action dressed as a link) is `role="button"` with `tabindex="0"`, pressed by Enter and Space | report (fix): prefer a `Button` for an action | — |

Not breaking: the same classes, `aria-disabled` and `tabindex="-1"` when disabled; the `<a>` gains
`data-slot="button"` and `data-disabled`, which no DS class reads.

## chain-of-thought-api (ChainOfThought, ChainOfThoughtStep)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `chain-of-thought-api` #1 | a closed step's content was a 0-height grid box with an `inert` child → the `collapsible` panel, kept mounted and `hidden` once its closing transition ends; focus inside a closing step moves to its row | report (fix): a test that reads the closed content's text or `inert` reads `hidden` | 0 |
| `chain-of-thought-api` #2 | a consumer `id` on a collapsible step's row goes through the root's `ids` (the row keeps it); the content's id is the primitive's `<id>-panel` | none | 0 |

Not breaking: the same props (`Equals` pinned), classes, `data-state` on the `li` and the content,
`aria-expanded` / `aria-controls` on the row; the row, `li` and content gain the kernel's
`data-open` / `data-closed`, which no DS class reads. New: an agent opens a step with `setOpen`.

## tree-outline-api (Tree, TreeItem, TreeItemHeader, TreeItemContent)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `tree-outline-api` #1 | a collapsible header's `<button>` had no state → `aria-expanded` and `aria-controls` (APG disclosure), `data-slot="tree-item-trigger"` | report (fix) | 0 |
| `tree-outline-api` #2 | a closed item's content stayed a 0-height box whose links were still in the tab order → `hidden` once its closing transition ends | report (fix): a test that reads the closed content's text | 0 |
| `tree-outline-api` #3 | a consumer `id` on a collapsible item's `TreeItemContent` → still lands on the content, handed to the panel through the item's `ids`, so the button's `aria-controls` names it | none | 0 |

Not breaking: the same props (`Equals` pinned), classes and `data-state` on the header and the
content; `Tree` is the DS one. The item and content gain `data-open` / `data-closed`.

## selection-api (Selection, SelectionItem, SelectionAll, SelectionBulkBar)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `selection-api` #1 | an item's checkbox had no accessible name → it is named by the item's content (`aria-labelledby`) | report (fix): a test that finds an item's checkbox by role with no name | 0 |
| `selection-api` #2 | `data-slot="selection-all"` sat on the checkbox's label → on its input | none | 0 |
| `selection-api` #3 | with nothing selected, the bulk bar stayed in the DOM, `hidden` (Ark `Presence` keeps it mounted) → it isn't rendered until something is selected, and unmounts after its exit animation | report: a test that finds the closed bar by test id | 0 |

Not breaking: the same props (`Equals` pinned), classes, context and Shift-range rule.

## feedback-pulse-api (FeedbackPulse)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `feedback-pulse-api` #1 | the scale's arrow keys were heard on the radiogroup and never flipped → they are the focused radio's (`rating`), and Left / Right swap in right-to-left text (UI SDK); Up / Down and the arrows with no score keep DS's direction | report: a test that fires keys on the radiogroup element fires them on the focused radio | 0 |
| `feedback-pulse-api` #2 | Escape was a document listener that skipped a `defaultPrevented` key → the card's non-modal layer takes it while focus is in it or no other layer is open; a layer opened over it keeps it | none | 0 |
| `feedback-pulse-api` #3 | a closed card stayed in the DOM, `hidden` (Ark `Presence`) → it isn't rendered while closed, and unmounts after its exit animation | report: a test that finds the closed card by test id | 0 |

Not breaking: the same props (`Equals` pinned), classes, `data-state`, roles and test ids.

## inline-edit-api (InlineEdit)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `inline-edit-api` #1 | after Enter or Escape (or the Save / Cancel buttons) focus was left on the body → it goes back to the value (`createInlineEdit`'s `returnFocus`, an a11y fix), except under `activationMode='focus'`, where focusing the value would start editing again; a blur still leaves focus where it went | report: a test that expects `document.body` focused after an edit | 0 |
| `inline-edit-api` #2 | the "Edit" tooltip opened under the pointer → under the value | none | 0 |
| `inline-edit-api` #3 | `useInlineEdit().error` (the failed commit's message) → `errorMessage` (§10: `error` names no field state) | yes: rename the member read off `useInlineEdit()` | 0 |
| `inline-edit-api` #4 | `InlineEditDate` / `InlineEditDateTime` / `InlineEditTime` drafts and committed values `DateValue` / `TimeValue` → ISO strings or `null` (`'YYYY-MM-DD'`, `'YYYY-MM-DDTHH:mm'`, `'HH:mm'`); `toCalendarDateValue`, `toReactAriaDateValue`, `withMinuteGranularity` removed (one value type); a trigger `DateInput`'s `onChange` → `onValueChange` | literals as `date-values` V1, `date-input-api` 1, `time-input-api` 1; the attribute as `date-input-api` 2; report the helper calls (unwrap the argument) | 0 |
| `inline-edit-api` #5 | `InlineEditSelect collection` from Ark's `createListCollection` → the lab's | as `select-api` #3 | 0 |

Not breaking: the same props, the other context fields (two added: `keydown`, `focusOut`), classes and test
ids; the DS tests run unchanged on the twin (the editors' with the value literals and Ark DOM checks of
the rows above). `InlineEditSelect`'s draft stays `string[]` for a single select. Copyable, OverflowList and ParameterPath twins have no
break (their `API.md`).

## editable-cell-api (EditableTextCell, EditableSelectCell)

Only #4 is left: #1 (focus back to the cell), #2 (F2 and typing start editing), #3 (Escape stopped
at the input) and #5 (a Tab stop on the select cell) were removed, since the twin now behaves as the
DS (the ids are not reused).

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `editable-cell-api` #4 | `EditableSelectCell`: Ark markup gone (`data-scope` / `data-part`, `select:` ids, the Ark positioner's inline width) → the lab Select's (a hidden form `<select>`, `data-slot` parts, the popup width as a content class) | report: `[data-scope=select]` / `[data-part=…]` selectors near an editable cell | 1 (core-frontend `MicrofrontendNavigationLocationEditableCell.tsx`: unaffected, no selectors) |

Not breaking: the same props, classes, `data-slot`s and test ids; the DS tests run unchanged on the
twin.

## filter-input-api (FilterInput, FilterInputChip)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `filter-input-api` #1 | `FilterInput` `error?: boolean` → `invalid` (API_CONVENTIONS §10) | transform `error-to-invalid` | to count |
| `filter-input-api` #2 | `FilterInputChip` `error?: ChipErrorSegment` → `invalidSegment` (the same union) | rename the attribute | to count |
| `filter-input-api` #3 | `FilterInput` `onChange(expr)` → `onValueChange(expr)` (§5; no `details` argument yet) | rename the attribute | to count |
| `filter-input-api` #4 | Ark markup gone on the menus, the description popover, tooltips and the scroll area (`data-scope` / `data-part`, Ark ids) → the lab twins' | report: `[data-scope=menu]` / `[data-part=…]` selectors near a filter input | 0 known |

Not breaking: the same `data-slot`s, test ids, classes and keyboard model; the menus keep DS's
`positioning?: Record<string, unknown>` (`getAnchorRect` mapped to the kernel `anchor`).

## ip-api (Ip, IpAddress, IpCountry, IpList, IpPort, IpProvider)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `ip-api` #1 | The vertical `IpList`'s "+N addresses" was the DS `Link`, an `<a>` without `href` (no tab stop) → a `<button type="button">` with the same `linkVariants` classes: a tab stop, Enter / Space open the popover (an a11y fix) | report: grep `a` selectors / `getByRole('link')` on "+N addresses", and tests that count Tab stops | 0 known |
| `ip-api` #2 | `IpAddress` dropped its `className` (`cn('truncate')`) → merged onto the `code` | report: grep `<IpAddress className=` | 0 known |
| `ip-api` #3 | Ark markup gone on the "+N" triggers and popovers (`data-scope` / `data-part`, Ark ids) → `data-slot='popover-trigger'` / the lab Popover's | report: grep `[data-scope=popover]` near `ip-list` | 0 |

Not breaking: the same props, classes, `data-slot`s on the Ip parts and test ids
(`{id}-overflow-trigger` / `-content`). `InlineCodeSnippet` (folder `CodeSnippet`): see
`code-snippet-api`.

## code-snippet-api (CodeSnippet, InlineCodeSnippet)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `code-snippet-api` #1 | `CodeSnippetTab` props are the lab `TabsTriggerProps` (button props, `value`, `disabled`, `asChild`), not Ark's trigger props; its markup is the lab Tabs' (`tabs-api` #3) | report: `tsc` flags Ark-only trigger props | not counted |
| `code-snippet-api` #2 | `CodeSnippetCopyButton` / `CodeSnippetFullscreenButton` props are the lab `ButtonProps`: no `as`; `onClick` gets the press details as a second argument, and one that returns a Promise makes the button pending (`button-api` #1, #3) | report each `as=` on them | not counted |
| `code-snippet-api` #3 | Ark / Zag markup gone: tabs, tooltips and the scroll area lose `data-scope` / `data-part` (`[data-part=viewport]` → `[data-slot=scroll-area-viewport]`), and fullscreen inside a modal Drawer / Dialog leaves the page `inert` around it, not `pointer-events: none` on `<body>` | report: grep `[data-scope=` / `[data-part=` under `code-snippet` and `body.style.pointerEvents` in tests | not counted |

Not breaking: the same exports, props, classes, `data-slot`s and test ids; the DS unit tests run on
the twin (`*.ds.test.tsx`; two document a changed oracle). Fullscreen is a kernel layer (logical
parent: the overlay around it) with a kernel focus trap: Escape that an inner handler prevented
still keeps fullscreen, the backdrop and Escape leave it, and the parent closing leaves it too, as
in DS; focus then returns to what had it on entry, as Zag's trap. An overlay open inside (a
tooltip) is a nested layer, so Escape closes it first. The highlighting adapters, the show-more button and the inline snippet's API are unchanged.

## resizable-api (ResizablePanelGroup, ResizablePanel, ResizableHandle)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `resizable-api` #1 | `autoSaveId` was only the rrp group's `id` (rrp v4 saves only through `useDefaultLayout`) → the layout is saved to `localStorage` under `wds-resizable:<autoSaveId>` when an interaction ends, and restored on mount (UI SDK) | report (fix): a group with `autoSaveId` now opens at its last layout | 0 |
| `resizable-api` #2 | rrp reported the first layout through `onLayoutChange` / `onLayoutChanged` (`isUserInteraction: false`) → the primitive reports changes only; read the first layout from `groupRef.getLayout()` | report: grep `onLayoutChanged` handlers that wait for the mount call | 0 |
| `resizable-api` #3 | `aria-valuenow` after a pointer drag was unrounded (`59.95`) → whole percent (UI SDK) | none | 0 |
| `resizable-api` #4 | rrp markup gone: `data-group`, `data-panel`, the rrp `id` / `data-testid` fallback on the group and handle (`_r_0_`), the panel's DOM `id` = its `id` prop → the group's `<id>-panel-<id>`; a panel's `data-testid` still falls back to its `id` | report: grep `#<panel id>` selectors and `data-group` / `data-panel` | 0 |
| `resizable-api` #5 | `groupResizeBehavior` (`'preserve-pixel-size'`) → taken and ignored: pixel `minSize` / `maxSize` still hold as the group resizes | report | 0 |
| `resizable-api` #6 | Enter on a handle toggled the panel before it only → the one after too, when only it is collapsible (UI SDK); a handle of a disabled group or beside a disabled panel leaves the tab order with `aria-disabled` (rrp kept it focusable, its keys dead), and a disabled panel between two others stops both its handles (rrp moved the panels around it) | none | 0 |
| `resizable-api` #7 | Where handles of nested groups meet, rrp dragged only the outer one (`ew-resize`) → both drag together with a `move` cursor (UI SDK's shared hit area; checked on the Nested story) | none | 0 |
| `resizable-api` #8 | Right to left, ArrowRight grew the first panel (rrp ignores `dir`) → Left and Right follow the screen, so ArrowRight moves the line right (UI SDK) | none | 0 |

Not breaking: the same props (`Equals` pinned), classes, `data-slot`s and `data-separator`
(`active`, `hover`, `disabled`, `inactive`; `focus` is left to `:focus-visible`), keys (5 % steps, Home,
End, Enter, F6) and double-click reset, checked in a browser against the DS stories. The parts add
`data-orientation`, `data-dragging`, `data-hovering` and `data-collapsed`, which no DS class reads.
`react-resizable-panels` leaves the DS dependencies at the swap.

## empty-state-api (EmptyState)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `empty-state-api` #1 | `EmptyStateLink` sits on the lab `Link` (behaviors `button` primitive): its `<a>` carries `data-slot="button"` (the kernel owns the slot) instead of `empty-state-link`, and gains `data-disabled`; a disabled link no longer navigates (`link-api` #1) | report: grep `[data-slot=empty-state-link]` selectors | 0 (no DS CSS reads it) |

Not breaking: the other parts are the DS files re-exported; the classes, `size='md'` default and test id `{id}--link` are the same.

## country-api (Country, CountryFlag, CountryName)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `country-api` #1 | `CountryName` dropped every prop (`className`, `id`, `data-*`, `aria-*`, handlers, `ref`) → they land on the `<p>` (analytics contract) | report: grep `<CountryName ` with props | 0 known |
| `country-api` #2 | Ark markup gone on the name tooltip (`data-scope` / `data-part`, Ark ids) → the lab OverflowTooltip's; the first hover opens it (U7) | report: grep `[data-scope=tooltip]` near `country-name` | 0 |

Not breaking: the same exports, props, classes, `data-slot`s and test ids (`--flag`, `--name`). `Country` and `CountryFlag` are the DS files.

## banner-api (Banner, report-only)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `banner-api` #1 | `BannerClose` is `type="button"` (`tooltip-api` #3): inside a `<form>` it no longer submits; the DS button had no `type` (a fix) | report: a `BannerClose` inside a `<form>` | 0 known |
| `banner-api` #2 | Ark markup gone on `BannerTitle` / `BannerDescription` / `BannerClose` (`data-scope` / `data-part`, Ark `id`, `dir`, `data-ownedby`); `BannerLink` and `BannerClose` gain `data-slot="button"` and, disabled, `data-disabled` | report: `[data-scope=tooltip]` / `[data-part=trigger]` selectors under a banner | 0 known |
| `banner-api` #3 | behavior: the title and description tooltips open on the first hover (lab OverflowTooltip; DS U7); a disabled `BannerLink` no longer navigates (`link-api` #1) | report text | — |

Not breaking: Banner, BannerIcon, BannerContent and BannerControls are the DS files re-exported; the props, classes and test ids are the same.

## breadcrumbs-api (Breadcrumbs, BreadcrumbsScopeSwitcher)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `breadcrumbs-api` #1 | `BreadcrumbsScopeSwitcher` button `aria-haspopup="dialog"` → `"menu"` (the popup is a `menu`; DS's child attribute won over Ark's trigger) | report: grep `[aria-haspopup=dialog]` locators near breadcrumbs | 4 render sites (rules-frontend `RulesBreadcrumb`; core-frontend host `TrailCrumb`, rules `RulesBreadcrumb`, deployment-management `DeploymentBreadcrumb`), 0 locators found |
| `breadcrumbs-api` #2 | Ark markup gone from the scope switcher button (`data-scope=menu` / `data-part=trigger`, `dir`, `data-uid`, `data-controls`, `menu:…:trigger` id, open-state `data-placement` / `data-side`); `data-slot="breadcrumbs-scope-switcher"` and the test id stay | report | 0 found |

## message-actions-api (MessageActions)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `message-actions-api` #1 | `MessageAction` sits on the lab `Button` (behaviors `button` primitive): its `<button>` carries `data-slot="button"` (the kernel owns the slot) instead of `message-action`, and gains `data-disabled` when disabled; the Ark `ids={{ trigger }}` on its Tooltip and the auto `useId` id on the button are gone (the behaviors tooltip binds the trigger element; a consumer `id` or a menu trigger's id still lands) | report: grep `[data-slot=message-action]` selectors | 0 (no DS CSS reads it) |

Not breaking: `MessageActions` and `MessageTimestamp` are the DS files re-exported; classes, `visible`, the test ids (`--actions`, `--action`, `--timestamp`, `<action>--content`) and the props are the same.

## chat-input-api (ChatInput, ChatInputSubmit, ChatInputTextarea)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `chat-input-api` #1 | the `ChatInputSubmit` `<button>` carries `data-slot="button"` (the kernel owns the slot) instead of `chat-input-submit` | report: grep `[data-slot=chat-input-submit]` selectors | 0 (no DS CSS reads it) |
| `chat-input-api` #2 | a consumer `id` on `ChatInputSubmit` stays on the button, and the lab tooltip binds the node instead of Ark's `ids={{ trigger }}`; without a consumer `id` there is no automatic `id` | none | 0 |

Not breaking: ChatInput and ChatInputTextarea are the DS files re-exported. Send stays `type="submit"` (the consumer `type` beats the tooltip trigger's, `tooltip-api` #3). Esc while running still stops the run without closing a lab Drawer or Dialog: the window-capture claim prevents the Escape, and the behaviors layer skips a prevented Escape (`escapeTop`). Under `escape-routing` #1 the claim is no longer needed at the swap, but it is kept for 1:1.

## chat-api (ChatTrigger)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `chat-api` #1 | `ChatTrigger` sits on the lab Button and Tooltip: its `<button>` carries `data-slot="button"` (the kernel owns the slot) instead of `chat-trigger`, and gains `data-disabled`; the tooltip anchors to the button node, so no `id` is forced onto the button (the DS always set one through `useId`, for Ark `ids={{ trigger }}`); a consumer or `DrawerTrigger asChild` id is kept | report: grep `[data-slot=chat-trigger]` selectors | 0 (no DS CSS reads it) |

Not breaking: every other Chat part is the DS file re-exported; the props, classes and test ids (`{id}--icon`, the tooltip's `{id}--content`) are the same.

## code-editor-api (CodeEditor, report-only)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `code-editor-api` #1 | CodeEditor inherits `code-snippet-api` #1–#3 (lab chrome props, Ark markup gone, fullscreen in a modal Drawer makes the page inert instead of `pointer-events: none` on `<body>`) and `escape-routing` #1; the search panel's input and buttons gain `data-slot` and kernel data attributes; no API change | report: as `code-snippet-api` #3 | 0 |

## chat-permissions-api (ChatPermissions, ChatPermissionsTrigger, ChatPermissionsContent, ChatPermissionsItem)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `chat-permissions-api` #1 | `onOpenChange(open)` → `onOpenChange(open, details)` (popover-api); `defaultOpen` added | none (a bare setter still works) | 0 outside DS (WallyAssistant `WallyPermissionsMenu`) |
| `chat-permissions-api` #2 | Item `onCheckedChange({ checked, name })` → `onCheckedChange(checked, { name, reason, event, source, cancel() })` (§2; the kernel details object with `name` added, so `cancel()` vetoes) | transform `lab-callback-value-first`; report named handlers | 0 outside DS |
| `chat-permissions-api` #3 | Item `ref` and consumer `data-*` / `aria-*` / handlers land on the switch `<input>`, not the `<label>` (lab Switch, switch-api #3); Item `ids`, `label`, `dir`, `getRootNode` gone; `className` / `data-testid` stay on the label; a click on the row still resolves to its `data-analytics-id` | report | 0 |
| `chat-permissions-api` #4 | `data-slot`s are the kernel's: trigger `button` (was `chat-permissions-trigger`), content `popover-content` (was `chat-permissions-content`), item `switch` (was `chat-permissions-item`); Ark `ids={{ trigger }}` shared id gone (the tooltip binds the node) | report: grep `[data-slot=chat-permissions-*]` | 0 (no DS CSS reads them) |

Not breaking: placement, classes, label default and hiding, tooltip text and its disabling while open, Item `a11yMode` (kept; draws the indicator's `variant='icons'`), test ids (`--trigger`, `--tooltip`, `--content`, `--item`, `--item--label`, `--item--control`; new `--item--input`).

## notification-center-api (NotificationCenter)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `notification-center-api` #1 | the kernel parts keep their own `data-slot`: `NotificationCenterTrigger` and `NotificationCenterHeaderAction` → `button`, `NotificationCenterContent` → `popover-content`, `NotificationCenterTitle` → `popover-title`, `NotificationCenterBody` → `scroll-area` (were `notification-center-trigger` / `-header-action` / `-content` / `-title` / `-body`) | report: grep `[data-slot=notification-center-(trigger\|header-action\|content\|title\|body)]` | 0 (no DS CSS reads them) |
| `notification-center-api` #2 | the root's `useId` + Ark `ids={{ trigger }}` shared between Popover and Tooltip is gone: the lab Tooltip anchors to the bell node (`tooltip-api` #1, `popover-api` #1) | none | 0 (no consumer renders the NotificationCenter root or bell; core-frontend `NotificationsInbox.tsx:14,19-20` hand-builds its inbox on Popover + Tooltip with `ids`, covered by `tooltip-api` #1 / `popover-api` #1) |
| `notification-center-api` #3 | `NotificationCenterItemTime` reads a date-only `YYYY-MM-DD` as local midnight (OB-D4, `format-date-time-api` F1) and formats with the lab formatter | report-only | 1 (agentic-console `NeedsApprovalInbox.tsx:144` passes ISO instants: unaffected) |

Not breaking: `onOpenChange(open)` → `(open, details)` (`details.reason`, `cancel()`), and `defaultOpen` is new; the item title closes with `close-press`. Escape is layered: with focus back on the bell and its tooltip shown, the first Escape closes the tooltip and the second the panel (DS closed both at once; as `hover-card-api` #4). List, Item, ItemDescription and ItemActions are the DS file re-exported; classes, props and test ids are the same.

## table-of-contents-api (TableOfContents)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `table-of-contents-api` #1 | the view toggle `<button>` carries `data-slot="button"` (the lab Button's kernel owns the slot) instead of `table-of-contents-toggle` | report: grep `[data-slot=table-of-contents-toggle]` selectors | 0 (no DS CSS reads it) |
| `table-of-contents-api` #2 | the Minimized popover carries `data-slot="popover-content"` (kernel-owned, as `popover-api`) instead of `table-of-contents-popover`; Ark markup (`data-scope` / `data-part`, Zag ids) gone | report: grep `[data-slot=table-of-contents-popover]`; use the `--popover` test id or `className` | 0 (no DS CSS reads it) |
| `table-of-contents-api` #3 | the header row has no auto `id` (DS: `useId` for Ark `ids.anchor`); the popover anchors to the element | none | 0 |

Not breaking: same props, item and classes (the item is the DS file). The popover still opens on hover (100 ms) or tap, closes 300 ms after the mouse leaves, on Escape, outside press, focus out or an item click; a press on the dashes is the toggle, not an outside press (`details.cancel()` in place of Ark `persistentElements`); focus stays where it is on open and is not restored on close.

## conversation-api (ConversationScrollButton)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `conversation-api` #1 | `ConversationScrollButton` sits on the lab Button and Tooltip: its `<button>` carries `data-slot="button"` (the kernel owns the slot) instead of `conversation-scroll-button`, and gains `data-disabled` when disabled; the tooltip anchors to the button node, so no `id` is forced onto the button (the DS always set one through `useId`, for Ark `ids={{ trigger }}`); a consumer `id` is kept. Ark markup is gone on the button and its tooltip (`data-scope` / `data-part`, `dir`, `data-ownedby`); the tooltip content gains the lab `data-slot="tooltip-content"` | report: grep `[data-slot=conversation-scroll-button]` and `[data-scope=tooltip]` / `[data-part=trigger]` selectors near a conversation | 0 (no DS CSS reads it) |

Not breaking: Conversation, ConversationContent and ConversationEmptyState are the DS files re-exported; the stick-to-bottom engine, the `conversation-scroll-button-anchor` wrapper, props, classes and test ids (`{id}--scroll-button`, `--body`, `--end`, `--empty-state`, the tooltip's `--content`) are the same.

## assistant-message-api (AssistantMessage)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `assistant-message-api` #1 | `AssistantMessageMarkdownLink` sits on the lab `Link` (behaviors `button` primitive as its `<a>`): it carries `data-slot="button"` (the kernel owns the slot) instead of `assistant-message-markdown-link`; the link's behavior follows `link-api` | report: grep `[data-slot=assistant-message-markdown-link]` selectors | 0 (no DS CSS reads it) |

Not breaking: `AssistantMessage`, `AssistantMessageContent`, `AssistantMessageLoader`, `AssistantMessageError` and `AssistantMessageMarkdownTable` are the DS files re-exported; the markdown renderer, its props, `components` overrides and test ids (`--code-block`, `--code-block--copy-button`, `--inline-code`, `--link`, `--table`) are the same. Code block and inline code differences are the lab CodeSnippet's (`code-snippet-api`).

## wally-assistant-api (WallyAssistant)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `wally-assistant-api` #1 | `ChatToolPermission.attributes` and `WallyPermissionsMenu` row props land on the switch `<input>`, not the row `<label>`; the row's `data-testid` stays on the label (new `--item-N--input`); a click still resolves to its `data-analytics-id` (chat-permissions-api #3) | report | 0 |
| `wally-assistant-api` #2 | inherited, no code change: kernel `data-slot`s on the trigger, submit, scroll, message-action, permissions parts and the lab Button (`button`) (chat-api #1, chat-permissions-api #4); a closed chain-of-thought step's content is `hidden` instead of an `inert` 0-height box (chain-of-thought-api #1) | report text only | 0 |
| `wally-assistant-api` #3 | default timestamps use the date-fns-free lab `formatRelativeTime`; same output except 28–30 days inside one month read `1 month ago` (OB-D5, `format-date-time-api` F2) | report-only | 0 |

Not breaking: test ids, classes, props, callbacks and the Drawer story (`defaultWidth` is the lab Drawer's name for the DS `width`).

RemoteShell has no section of its own: its API is unchanged, and its differences are `tooltip-api` #3 (`type="button"` on the header actions), `button-api`, `breadcrumbs-api` #1 and #2 and `link-api`.

## escape-routing (every overlay twin, report-only)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `escape-routing` #1 | Zag takes Escape at document capture, before anything inside the overlay → the kernel layer hears it on its content after the content's children, then on the document while bubbling (UI SDK f29cbc41, K8). A handler inside that calls `preventDefault()` on Escape now wins: one Escape closes a TimeDropdown list, cancels an InlineEdit / EditableCell, closes CodeMirror's autocomplete or empties a filled `SearchInput`, and the next closes the Drawer / Dialog / Popover around it (DS: one Escape closes both). A handler that calls `stopPropagation()` keeps the key from the document, as in UI SDK | report: grep Escape handlers inside overlay content that call `preventDefault` or `stopPropagation` | 0 known; DS's CodeSnippet fullscreen frame works around Zag the same way |
| `escape-routing` #2 | the lab Dialog, Drawer and Command pass `outsidePress='pointerdown'`, and Dialog / Drawer `escapeWithFocusOutside`, keeping Ark's outside press and Escape; the `dialog` primitive's own defaults are UI SDK's (an outside press closes on release; a non-modal dialog takes Escape only with focus inside) | none: no twin change | 0 |

## Reason vocabulary (all twins)

The kernel's change reasons now use UI SDK's words. Not breaking: DS exported no reason or details
types, and every lab reason union is new, so no migrator row; a consumer that compares
`details.reason` with an old word gets a `tsc` error on the keyed union.

| Old word | Now | Twins |
| --- | --- | --- |
| `escape`, `arrow-left` (a submenu's close key) | `escape-key` | Dialog, Drawer, Popover, Menu, Select, Tooltip, HoverCard, Tour, Calendar, Canvas, Command |
| `focus-outside`, `tab` | `focus-out` | the same |
| `trigger-key` | `trigger-press` (a key that opens), `list-navigation` (a tree's arrows, a closed select's arrows) | DropdownMenu, Select, TreeView |
| `context-menu` | `trigger-press` | DropdownMenu |
| `pointer-leave` | `trigger-hover` | DropdownMenu |
| `pointer`, `focus` (open), `focus` (close), `pointer-down` | `trigger-hover`, `trigger-focus`, `focus-out`, `trigger-press` | Tooltip, HoverCard |
| `pointer`, `keyboard`, `typeahead` (highlight) | `item-hover`, `list-navigation`; a press's highlight `item-press`, an open's `trigger-press` | DropdownMenu, Select |
| `filter` (highlight) | `item-removed` | Select |
| `typeahead`, `select-all`, `keyboard` | `list-navigation` | Select, Listbox, Calendar, Tour |
| `action-press` | `action` | Select, Calendar, Popover, Tour |
| `target-missing` | `anchor-hidden` | Tour |
| `delete-key` | `remove-press` | Canvas |

An agent's `setValue` / `setChecked` now reports `imperative`, not `item-press` or `press`, so
the Checkbox, Switch, CheckboxGroup, RadioGroup, SegmentedControl, ToggleGroup, Listbox, TreeView,
Tabs and SegmentedTabs unions gain `imperative`. `ChangeDetails<R>` is a union per reason, so
checking `details.reason` narrows `details.event`; `isDismissal(reason)` and `ChangeOptions` are
new behaviors exports.

## At the swap (DS-internal edits)

- `progress-api`: gen-ui `packages/gen-ui/src/components/Progress.tsx` `showLabel=` → `showValue=`.
- `progress-api`: DS `components/Progress/Progress.stories.tsx` `args.showLabel` / `showLabel` → `showValue`.
- `progress-api`: regenerate the MCP and claude-design metadata (drops `ProgressColorEnum`);
  `Progress.figma.ts` needs no change.
- `avatar-api`: `as='button'` → `Avatar asChild` + `<button type='button'>` in the DS
  `components/Avatar/AvatarOverlay.tsx` and `components/FileUpload/FileUploadTrigger.tsx:14` JSDoc,
  and in the DS Avatar stories (`ClickToUpload`, `Uploading`) if they are not replaced by the lab ones.
- `avatar-api`: migrator fixture `avatar-api/avatar-row.input.tsx` → `.output.tsx` from core-frontend
  `AvatarRow.tsx` (B1 + B2 + B4), plus report fixtures for a dynamic `as`, an imported handler, and
  `as` beside `asChild`.
- `avatar-api`: regenerate the MCP and claude-design metadata.
- `hover-card-api`: `packages/claude-design/src/docs/consuming.ts:4` moves `HoverCard` from
  `CONTROLLED_OPEN` to `DEFAULT_OPEN` (`build-docs.test.ts:103-111` checks it).
- `hover-card-api`: keep `components/HoverCard/HoverCardContext.ts` (Ark-free) through the swap:
  the DS and lab `AvatarName` files both read `HoverCardTriggerSideContext`.
- `hover-card-api`: the DS story `components/HoverCard/HoverCard.stories.tsx:491-492` drops `ids`
  (#1 rewrite: nest the two asChild triggers).
- `pagination-api`: `components/Pagination/Pagination.figma.ts:25` `count={120}` → `total={120}`.
- `pagination-api`: `components/Table/Table.stories.tsx:357` and
  `guidelines/templates/attack-events.stories.tsx` spread `useClientPagination(...)`: no change.
- `pagination-api`: migrator fixtures: the 3 real consumer shapes (`attack-paths/index.tsx`,
  `ranked-list-section.tsx`, `crown-jewels-section.tsx`), a shadowed outer `page`
  (`crown-jewels-section`, → `nextPage`), a named handler (report), `type='button'` deletion, and the
  `PaginationEllipsis` `index` drop.
- `stepper-api`: `src/index.ts:989-1009` re-exports `StepperNextTrigger` / `StepperPrevTrigger`
  (+ `…Props`) → `StepperNext` / `StepperPrevious`, and drops `StepperRootProvider`, `useStepper`,
  `useStepperContext`, `useStepperItemContext` and their types.
- `stepper-api`: DS `components/Stepper/Stepper.e2e.ts`, `Stepper.testid.test.tsx`,
  `Stepper.analytics.test.tsx` (`--prev-trigger` / `--next-trigger` → `--previous` / `--next`)
  and `Stepper.a11y.test.tsx:228` (`ids.triggerId` → the root `id`).
- `stepper-api`: `guidelines/patterns/create-edit-forms.stories.tsx` and
  `guidelines/templates/rule-editor.stories.tsx` (`StepperPrevTrigger` / `StepperNextTrigger` →
  `StepperPrevious` / `StepperNext`), `create-edit-forms.md:70` (the part name), and
  `create-edit-forms.e2e.ts:103` (`--next-trigger` → `--next`).
- `stepper-api`: migrator fixtures from the 2 real call sites (`CreatePolicyDrawer.tsx`
  `({ step: next }) => goTo(next)`, `RuleEditorDrawer.tsx` `(d) => goTo(d.step)`), plus report
  fixtures for a named handler, an `ids` prop and a `--next-trigger` string.
- `otp-input-api`: DS `components/InputOTP/OTPInput.stories.tsx` args (`error` → `invalid`,
  `onValueComplete` → `onValueCommit`, the array `defaultValue: ['1', …, '6']` → `'123456'`).
- `otp-input-api`: `guidelines/patterns/auth-page.stories.tsx:471` named handler
  `(details: { valueAsString: string }) => setCode(details.valueAsString)` → `(value: string) =>
  setCode(value)` (or `onValueChange={setCode}`), and `auth-page.md:59` → "set `invalid` on the
  `Field` and add a `FieldError`".
- `otp-input-api`: migrator fixtures, one per B-row: an array literal default (rewritten), an
  inline `valueAsString` arrow (rewritten), an inline `.value` arrow (reported), a named handler
  (reported), `error={false}` (deleted), `error={x}` (renamed), `onValueComplete` (renamed), a
  `vi.mock` (reported).
- `scroll-area-api`: the DS files that render ScrollArea swap with it (11 components):
  `Calendar/CalendarPresets.tsx`, `CodeSnippet/CodeSnippetContent.tsx`, `Drawer/DrawerBody.tsx`
  (and `Dialog/DialogBody.tsx` through it), `DropdownMenu/DropdownMenuContent.tsx`,
  `FilterInput/FilterInputField/FilterInputField.tsx`, `NotificationCenter/NotificationCenterBody.tsx`,
  `Select/SelectContent.tsx`, `Table/TableInner/TableInnerContainer.tsx`,
  `Table/TableInner/TableInnerWindow.tsx`, `TemporalCore/TimeDropdown.tsx`. DrawerBody and the
  Select list take the internal `ScrollAreaRoot slot` (`drawer-body`, `select-list`); Select and
  DropdownMenu pass `tabStop={false}`; DropdownMenuContent's inline `position: static` becomes `static`.
- `scroll-area-api`: their `[data-part=viewport]` CSS → `[data-slot=scroll-area-viewport]`:
  `Drawer/classes.ts:23-31`, `CodeSnippet/CodeSnippetContent.tsx:146-148`,
  `DropdownMenu/classes.ts:23`, `NotificationCenter/NotificationCenterBody.tsx:37`.
- `scroll-area-api`: delete `theme/index.css:40-45` (the `[data-scope=scroll-area][data-part=viewport]`
  native-bar rule; the viewport hides it with classes).
- `scroll-area-api`: `components/ScrollArea/ScrollArea.e2e.ts:23` locator
  `[data-scope="scroll-area"][data-part="viewport"]` → `getByTestId('…--viewport')` (give the story
  root a `data-testid`); the 3 baselines regenerate.
- `scroll-area-api`: the DS cascade workarounds become no-ops and can go:
  `DropdownMenu/DropdownMenuContent.tsx:38` (`cascadeBase` re-provided), `FilterInputField.tsx:52`,
  `FilterDropdown/FilterDropdownContent.tsx:67`, `InlineEdit/InlineEditSelect.tsx:29`, and the Table
  e2e comments `Table/Table.e2e.ts:551,604`.
- `dialog-api`: `components/Dialog/Dialog.e2e.ts` `[data-scope="dialog"][data-part=…]` locators →
  test ids (`--content`, `--overlay`, `--positioner`); its backdrop retry loop can go (R151).
- `dialog-api`: `Dialog.figma.ts`, the `patternBaseline` Dialog snapshot (its jsdom artifacts go
  away), the guideline stories (`guidelines/patterns/confirmation-dialogs`, `create-edit-forms`,
  `filtering`, `guidelines/templates/*`), and the Toast / InlineEdit / Tooltip stories that open a
  Dialog.
- `dialog-api`: Tooltip `WithNestedDialog` and HoverCard check 19 become possible on lab overlays.
- `dialog-api`: every `@zag-js/*` / Ark overlay import in `components/` and `lib/` moves in the same
  release, `CodeSnippetFrame` (Zag `dismissable` + `focus-trap`) included (R155): an Ark popup
  inside a lab modal is inert and cannot be clicked.
- `drawer-api`: `components/Drawer/Drawer.e2e.ts` `[data-scope="dialog"]` locators (`:116,118,219,345`)
  → test ids (`--content`); its backdrop and page-click retry loops can go (R151).
- `drawer-api`: `Drawer.figma.ts` (`width` → `defaultWidth`), the guideline stories (`complex-drawer`,
  `detail-drawer`, `create-edit-forms`, `confirmation-dialogs`), and the lab Stepper `InDrawer`
  story moves to the lab Drawer.
- `drawer-api`: core-frontend `<Drawer kind="dialog">` ×2 (`DestinationForm.tsx:107`,
  `ChannelForm.tsx:91`): review by hand (`<Dialog>` with the same width; the look changes to a
  centered dialog).
- `command-api`: `guidelines/foundations/layering.md:45` (the "Never open Command from
  inside a Drawer or Dialog" rule goes, SM-B12) and `:112` (the box is no longer a fixed z 41).
- `command-api`: `packages/claude-design/src/docs/consuming.ts:4` moves `Command` from
  `CONTROLLED_OPEN` to `DEFAULT_OPEN` (it takes `defaultOpen` now; `build-docs.test.ts` checks it).
- `command-api`: `components/AppShell/story-content/_storyCommand.tsx` (its query reset in
  `onOpenChange` becomes redundant, SM-B4) and `Command.figma.ts`.
- `command-api`: core-frontend `apps/host/CLAUDE.md:51` (the hotkey layout fallback note).
- `toast-api`: `components/Toast/Toast.e2e.ts:17` and `ToastTheme.e2e.ts` `[data-scope="toast"]`
  locators → test ids (give the story toasts an `id`; the region a `data-testid`); the baselines
  regenerate.
- `toast-api`: `.storybook/preview.tsx:10-26,132` `SingletonToaster` → the lab `Toaster` (it is
  single by itself, O9), and the root `src/index.ts:1107` exports (`Toast` goes, `ToastActionsProps`
  and the types join).
- `toast-api`: `Toast.figma.ts`, the guideline stories (`guidelines/patterns/feedback-toasts`,
  `create-edit-forms`, `settings-page`: `update({ id, … })` / `dismiss({ id })` shapes) and
  `Copyable/stories/ClickToCopy.stories.tsx:68-75` (its second `<Toaster />` goes).
- `toast-api`: the 16 consumer `vi.mock(… design-system/Toast)` factories: rename the type
  imports; a `useToast` mock typed as `ToasterApi` also needs `isVisible`, and its `update` /
  `dismiss` take `(id, o)` / `(id?)`.
- `tour-api`: `components/Tour/Tour.e2e.ts:12-35` locators on `data-scope` / `data-part` → test ids
  (`--content`, `--overlay`, `--close`, `--progress`; actions by role and their visible name, O4;
  the beacon by its `.animate-pulse` body div without a test id); the 6 baselines regenerate.
- `tour-api`: `Tour.figma.ts` (`useTour` → `<Tour steps …>` props) and the DS story docs text
  (`Tour.stories.tsx` DESCRIPTION mentions `useTour({ steps })`).
- `tour-api`: the root barrel `src/index.ts:1127-1140` gains `TourClose` / `TourCloseProps` (O10)
  and the new types, and drops `useTour`, `TourStepDetails`, `TourStepChangeDetailsExtended`,
  `TourStatusChangeDetails`.
- `date-values`: the DS barrel (`src/index.ts`) drops the `@internationalized/date` re-exports and
  re-exports the kernel `date/` helpers and types instead (spec §4 V1).
- `date-values`: `@internationalized/date` leaves `peerDependencies` in `packages/design-system/package.json`.
- `format-date-time-api`: `utils/formatDateTime.ts`, `FormatDateTime`, `NotificationCenterItemTime`,
  `Chart/lib/timeFormatters.tsx` and `WallyAssistant/views/ChatMessageView.tsx` move to the lab
  formatter (`lab/lib/formatDateTime.ts`; `withTimezoneChip` stays with Chart on it).
- `format-date-time-api`: `date-fns` leaves `packages/design-system/package.json`.
- `date-input-api`: `components/TemporalCore/*` and `components/DateInput/*` (`DateInput.tsx`,
  `internal/DateInputInternal.tsx`) are replaced by the lab DateInput and its `lib/` body.
- `date-input-api`: `components/DateInput/DateInput.e2e.ts` read-only test: `aria-hidden="true"` on
  the day segment → `aria-readonly="true"` (OB-DI15; no tabindex and not focusable still hold).
- `date-input-api`: `components/DateFormatProvider/{context.ts,DateFormatProvider.tsx}` docs drop
  the per-input `hourCycle` prop they promise (it never existed, OB-DI12).
- `time-input-api`: `components/TimeInput/*` (`TimeInput.tsx`, `index.ts`) is replaced by the lab
  TimeInput on the shared `lab/components/DateInput/lib/` body.
- `time-input-api`: `components/TimeInput/TimeInput.e2e.ts` read-only test: `aria-hidden="true"` on
  the hour segment → `aria-readonly="true"` (OB-DI15; no tabindex and not focusable still hold).
- `time-input-api`: InlineEdit `Time` (`InlineEditTime.tsx`, its `TimeValue` story and tests) moves
  to ISO times with the lab TimeInput (`inline-edit-date-api`, 0 consumers).
- `calendar-api`: `components/Calendar/*` (every source, `const.ts`, `types.ts`, `dateValue.ts`,
  `useCalendarTime.ts`) is replaced by the lab Calendar.
- `calendar-api`: `components/Calendar/Calendar.e2e.ts` Ark locators
  (`[data-scope="date-picker"][data-part="trigger"|"content"]`) → test ids (`--trigger`, `--content`;
  give the stories a root `data-testid`); the three read-only stories (`RangeReadonly`,
  `RangeReadonlyWithPresets`, `SingleReadonly`) gain an open click, since they start closed (R182).
- `calendar-api`: the vacuous "read-only segments not tabbable" e2e test moves to a read-only story
  with an input header (OB-C12).
- `calendar-api`: `Calendar.figma.ts` (`type` → `mode`, ISO values).
- `calendar-api`: `components/TemporalCore/utils.ts` drops its `MONTH_NAMES` import (kernel
  `monthNames('en-US', 'short')`).
- `calendar-api`: the lab Dialog `WithNestedCalendar` story holds the lab Calendar (added in step 11
  Task 18; the lab README note is gone).
- `inline-edit-date-api`: InlineEdit `Date` / `DateTime` (`InlineEditDate.tsx`,
  `InlineEditDateTime.tsx`) and `dateValueCast.ts` move to ISO values on the lab Calendar
  (`toCalendarDateValue`, `toReactAriaDateValue`, `withMinuteGranularity` removed, 0 consumers),
  and their e2e Ark locators move to test ids.
- `date-range-input-api`: `components/DateRangeInput/*` (every source, `DateRangeContext/*`,
  `types.ts`, `index.ts`) is replaced by the lab DateRangeInput on the `dateRangeInput` primitive.
- `date-range-input-api`: `components/DateRangeInput/DateRangeInput.e2e.ts` read-only test:
  `aria-hidden="true"` on the start day segment → `aria-readonly="true"` (OB-R4; no tabindex and not
  focusable still hold).
- `date-range-input-api`: the DS Basic story text "The end cannot precede the start" was false (the
  DS accepted and emitted a reversed range, OB-R1); it is true on the lab twin, so it stays.
- `format-date-time-api`: `components/FormatDateTime/FormatDateTime.tsx` is replaced by the lab
  FormatDateTime (lab Tooltip, lab formatter; props unchanged); its unit test's Ark
  `data-part='trigger'` assertion becomes the hover-opened tooltip check.
- FormatDuration: `components/FormatDuration/FormatDuration.tsx` is replaced by the lab
  FormatDuration (lab Tooltip; props, markup and `utils/formatDuration` unchanged); its unit test's
  Ark `data-part='trigger'` assertions become hover-opened tooltip checks.
- `filter-input-api` (and `calendar-api`'s FilterInput row): `components/FilterInput` is replaced by
  `lab/components/FilterInput` (the date menu is inside it: `ApplyButton.tsx` goes, `constants.ts` and the
  other DS leaves the twin imports stay where they are, with their DS unit tests);
  `__tests__/dateValueMenuUtils.test.ts` moves to the lab date menu test, `keepOpenOnMenuHandoff.test.ts`
  becomes a `vetoMenuHandoff` test.
- `format-date-time-api`: the SimpleCharts formatters wait for their
  own twins (`NotificationCenterItemTime` has one in `lab/components/NotificationCenter`) (the formatter and the Calendar / DateInput / TimeInput APIs they need exist); InlineEdit's
  date modes have theirs (`lab/components/InlineEdit`, `inline-edit-date-api` rows above).
- `image-cropper-api`: `components/ImageCropper/*` is replaced by the lab files; `ImageCropperGrid.tsx`
  moves into the lab folder.
- `image-cropper-api`: `useCropperMachine.ts`, `ImageCropperProvider.tsx`, `ImageCropperContext.tsx`,
  `lib/exportCrop.ts` (→ kernel `cropImage`) and `lib/geometry.ts` (→ kernel geometry) are deleted, with
  their tests; the `exportCrop.test.ts` cases live on in the kernel `cropImage` tests.
- `image-cropper-api`: the DS e2e keeps its story names and test ids; the unit test's CSS-variable
  assertions go (the lab tests replace them with the image `transform` and the selection ARIA).
- `image-cropper-api`: the story docs text drops `ImageCropperContext`.
- `image-cropper-api`: `@radix-ui/react-compose-refs` leaves `package.json` if nothing else imports it.
- `image-cropper-api`: the core-frontend migration follows row 1 (the recipe above).
- `image-cropper-api`: the recipe feeds the cropper's float zoom (`1 + 0.1 + 0.1`) into the Slider;
  the lab Slider snaps a controlled value to `step` as Ark does (S1, fixed: the thumb reads `1.2`).
  Keep that snapping when the lab Slider replaces `components/Slider`.
- lab Slider OB-SL1 (S2, open): with the lab zoom Slider on the page, the Landscape cropper's grid
  lines blend 1 level differently from DS (517 px, Δ1; 0 with both Sliders hidden), so the step 12
  P1 "0 changed pixels" bar holds for the cropper but not for that whole story frame. Find the lab
  thumb's compositing layer (`Slider/API.md` § Behavior notes) and re-shoot the Landscape frame.
- `switch-api`: regenerate the MCP and claude-design metadata (renamed exports: `SwitchControl` →
  `SwitchIndicator`, `SwitchContext` / `SwitchContextValue` gone).
- `radio-group-api`: regenerate the MCP and claude-design metadata (renamed exports: `Radio` →
  `RadioGroupItem`, `RadioIndicator` / `RadioLabel` / `RadioDescription` → `RadioGroupIndicator` /
  `RadioGroupLabel` / `RadioGroupDescription`).
- `code-snippet-api`: DS `CodeEditor` (`CodeEditorRoot.tsx`, `CodeEditorContent.tsx`) renders the
  DS `CodeSnippetFrame`; it moves to the lab frame (`lab/components/CodeSnippet/lib/CodeSnippetFrame.tsx`)
  in the same release (`dialog-api`, R155).
- `tabs-api`: the 3 DS call sites listed in `Tabs/API.md` → "Parent CSS that selects on Ark parts"
  (`NotificationCenterTabs.tsx`, `CodeSnippetTabs.tsx`, `Drawer/classes.ts`): move their
  `data-part` / `data-scope` selectors to `data-slot`; a `TabsList data-testid` now lands on the
  inner tablist (`--list` stays on the outer wrapper).
- `select-api`: regenerate the MCP and claude-design metadata (renamed exports: the keyed
  details types, the part `…Props` types, `FilterCascade` → `Select` + `SelectLevels`).
- `tree-api`: regenerate the MCP and claude-design metadata (`TreeView.Item` gone, the keyed
  details types and `TreeViewCheckbox` new, `TREE_VIEW_INDENT_STEP` gone). The lab folder is
  `lab/components/TreeView` and replaces `components/TreeView`; `components/Tree` (the outline) is replaced
  by `lab/components/Tree` (`tree-outline-api`).
- `file-upload-api`: the DS `lib/formatRejection.ts` and `lib/checkFile.ts` are replaced by the lab
  copies keyed by kernel reason; the DS `FileUploadError` tests move to reasons.
- `field-api`: `components/Field` stories using `FieldAction type=` → `color=`.
- `notification-center-api`: `components/NotificationCenter/*` is replaced by `lab/components/NotificationCenter`
  (the DS `NotificationCenterItem.tsx` stays); the `tabs-api` and `scroll-area-api` items for
  `NotificationCenterTabs.tsx` and `NotificationCenterBody.tsx` are done in the twin.

## nav-rail-keys (NavRail)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `nav-rail-keys` #1 | the rail's keys move from the DS `useArrowNav` (a `MutationObserver` re-syncing `tabindex`) to a roving-focus primitive: the same one tab stop on the active item, Up/Down wrap, Home/End, the last arrowed item kept, ArrowRight into the panel, Enter clicks | none | 0 |
| `nav-rail-keys` #2 | `shortcut` sequences run through the shared behaviors shortcuts (`'g then d'`): a step is handled only when it matches (DS prevented every matching key too), a held key's repeats are not steps, Shift with a letter is no longer that letter (DS lower-cased `event.key`; Caps Lock still matches), and a modal dialog pauses them as it pauses every page shortcut | report text only | AppShell hosts |

