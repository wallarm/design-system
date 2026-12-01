# Lab swap migration ledger

Every lab break against DS, one `@wallarm-org/migrator` entry per id (one `<component>-api` id per
component; rule-wide ids keep rule names). Written at the swap from this file; see
`API_CONVENTIONS.md` §15.

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |

## progress-api (Progress)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `progress-api` #1 | `<Progress value={v} showLabel />` → `<Progress value={v} showValue />` | yes: rename the JSX attribute on `Progress` from `@wallarm-org/design-system/Progress`, any value expression | 1 (gen-ui) + DS stories; 0 external |
| `progress-api` #2 | `value` required (type only): `<Progress />` → `value={null}` or a number | report: the intent is unknown; `tsc` flags each site | 0 |
| `progress-api` #3 | `ProgressColorEnum` no longer exported: `color={ProgressColorEnum.WOrange}` → `color='w-orange'` | yes: member access → its literal (static map from `constants.ts`), drop the import specifier; report dynamic uses (`Object.values(ProgressColorEnum)`) | 0 |
| `progress-api` #4 | `data-slot` `progress-label` → `progress-value` | report: grep CSS, `querySelector` and test locators | 0 |
| `progress-api` #5 | Ark markup gone (root auto `id`, `dir`, `data-max`, `data-scope` / `data-part`, `--percent`, the range's inline `width`): `[data-scope=progress][data-part=range]` → `[data-slot=progress-range]` | report | 0 |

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

Not breaking: `onOpenChange(open)` → `onOpenChange(open, details)` (an extra argument with
`reason`, `event`, `cancel()`, `canceled`; `onOpenChange={setOpen}` and `(open: boolean) => void`
still type-check), the new `defaultOpen`, and the new `HoverCardOpenChangeDetails` /
`HoverCardOpenChangeReason` types.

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

Not breaking: `details.event`, `details.cancel()` (vetoes an uncontrolled move), the new
`StepperStepChangeReason` type, and the kernel reason `prev-press` → `previous-press` (DS had no
`reason`).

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
