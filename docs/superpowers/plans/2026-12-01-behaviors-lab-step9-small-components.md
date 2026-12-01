# Behaviors Lab step 9 (Pagination, Stepper, Avatar, Progress, HoverCard, InputOTP): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** add Ark/Zag-free lab twins of six DS components, each on a kernel primitive where it has behavior. Each twin must behave and look 1:1 like its DS oracle. The six DS components are not touched, and the later swap must be an import change.

**Architecture:**
- **Kernel** (`packages/behaviors`): first one `createParts` fix (R127, Task 0: an `asChild` component child's host tag is resolved from the bound element; the tooltip trigger sets `type` only on a `button` host). Then five new primitives, `pagination`, `stepper`, `avatar`, `hoverCard` and `otpInput`. Each primitive ships its unstyled React parts, its exports and a primitive story.
- **Lab** (`packages/design-system/src/lab/<DS folder>`): each twin keeps the DS export names, props, defaults and callback shapes (R115). It reuses Ark-free DS files (classes, constants, types, contexts, Ark-free parts) by importing them file by file, never through a DS `index.ts`.
- **Progress** has no primitive (R123).
- **Order** (R131): Task 0 (kernel fix), then Pagination, Stepper, Avatar, Progress, HoverCard, InputOTP. Each twin ships with green gates and is probed before the next one starts.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook on `:6007`, and `playwright-core` for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-small-components-design.md`. Its §6 holds rulings R115–R131. Earlier rulings (R56, R62, R67, R71, R75, R93, R97, R99) come from the step 1–8 specs in the same folder.

**Recon:** `$SP/step9-recon/{pagination,stepper,avatar,progress,hovercard,inputotp}.md`, where `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.
- In each file, §1 is the DS API, the stories and the tests, §2 the runtime behavior Ark/Zag give, §4 the kernel fit, §5 the probe checklist and §6 the open decisions (the spec's rulings settle them).
- Line numbers are against commit `96729bcc`. If a line has moved, find it again by its code.

**Ledger:** `.superpowers/sdd/2026-12-01-behaviors-lab-step9-small-components/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test, docs, build or chore only.
  - The header is at most 100 characters, and the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
- **Untouched files.** No diff under `packages/design-system/src/components/**` or `packages/design-system/src/theme/**`. That includes `theme/components/progress.css`. The check, per task and in the final task, is against the step 9 base: `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` must print nothing. (`main` has moved on, and earlier steps changed 6 files there, so a diff against `main` is not the gate.)
- **No Ark and no new dependencies.**
  - No Ark, Zag or `@tanstack/*` is reachable from `packages/behaviors` or `src/lab` sources. `lab/noArk.test.ts` must stay green.
  - No new runtime dependency.
  - Ark-free DS files are imported by file path, never through a DS `index.ts` or `lib/index.ts`.
- **Ported code (R116).** Only `paginationRange` and the avatar image status are ported from UI SDK.
  - Each ported file starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry.
  - `stepper`, `hoverCard` and `otpInput` are written from Zag semantics, so they carry no header.
  - The UI SDK clone is at `$SP/uisdk-220c1a0`. Task 1 makes it.
- **Public API (R115).** A lab component equals its DS counterpart: export names, parts, props, defaults and callback shapes.
  - The callback shapes are `onPageChange({page,pageSize})`, `onPageSizeChange({pageSize})`, `onStepChange({step})`, `onStatusChange({status})`, `onOpenChange(open)` and `onValueChange/onValueComplete({value,valueAsString})`.
  - A details object may gain extra keys (`reason`). Primitives keep the kernel's `(value, details)`.
- **Type parity test, per lab component.** `Equals` (from `lab/testing/typeEquals.ts`) is exact, and a lab Props type may add keys on purpose (`ComponentProps<'nav'>` on Pagination, div props on Progress and OTP). So the check is per key:
  - `Equals<Pick<LabProps, Exclude<keyof DSProps, Drops>>, Omit<DSProps, Drops>>`, where `Drops` is the callbacks plus the named drops;
  - an assignability check that `Omit<DSProps, Drops>` extends `LabProps`;
  - the added keys listed explicitly, each pinned with a per-key `Equals`, in the style of `lab/RadioGroup/RadioGroup.test.tsx:130-154`.
  - A handler typed with the DS details type also compiles as the lab callback.
- **Exports test, per lab component.**
  - Values: a runtime `Object.keys` test that imports both `index.ts` files and compares the names.
  - Types: a compile-time check in the lab test, `import type { …every type name exported from the DS index.ts… } from './index'`, so `typecheck` (an L-gate) fails when one is missing. For example `PaginationAlign`, `PaginationPage`, `PaginationPageChangeDetails`, `PaginationPageSizeChangeDetails`, `PaginationSize`, `StepperItemContextValue`, `UseStepperContextReturn`, `UseStepperProps`, `UseStepperReturn`, `StepperItemStatus`, `StepperStatusLabels`, `StepperVisualStatus`, `AvatarStatusChangeDetails`, `AgentItemSize`, `ProgressColor` and every `*Props`.
- **Look and markup.**
  - Twins do not emit `data-scope`, `data-part`, `dir` or Zag ids. They use no inline `style` prop. A CSS variable is set through `el.style.setProperty`, as `paintVars` does in the slider.
  - They do not hand-memoize, and they add no React Compiler bailouts.
- **Tests.**
  - Rstest only. Locate elements by `data-testid`; `getByRole` is fine for a11y assertions.
  - DS tests are ported as lab tests on the twin. A DS test that pins Ark internals is replaced by a lab test, and the replacement is named in the test file.
  - No `checkPattern`: these widgets have no APG pattern. Unit tests and probes pin them instead.
- **Stories.**
  - Title `Behaviors Lab/Components/<Name>`. There is one lab story per DS story: the lab half sits above the DS half, which is embedded unchanged through `import * as ArkStories from '../../components/<X>/<X>.stories'`.
  - Overlays start closed. No wrapper components. No inline arrow callbacks in JSX: handlers are named, at module scope or before `return`.
  - Primitive stories go in `lab/primitives/<Name>.stories.tsx`, titled `Behaviors Lab/Primitives/<Name>`.
- **Probes.**
  - Headless `playwright-core` scripts against `http://localhost:6007`. Scripts live in `$SP/step9/probes/`, never in the repo.
  - Do not start or stop Storybook. If a new story does not show up (indexer break), report it to the controller.
  - Never run the repo e2e or e2e:docker suites, and commit no screenshots (R97).
  - Record results in `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md`.
- **K-gates (kernel).** Run all of these:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, with 0 bailouts
  - `pnpm exec biome check <changed files>`
- **L-gates (lab).** Run all of these:
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, with no new bailouts under `src/lab`
  - `pnpm exec biome check <changed files>`
  - `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`, which must print nothing

## Review Focus

1. **Pagination page size reset.** In the controlled Playground, page 12 then size 50 fires `onPageChange({page:1,pageSize:50})` exactly once, after the commit. It never fires on mount and never on a `count` change (R117). Pinned in Tasks 1 and 2.
2. **Avatar under StrictMode, and cached images.**
   - A complete image at bind: right after `render()` returns, the image has no `hidden`, the fallback has `hidden`, and `onStatusChange` was called once with `loaded`. (The first DOM commit still has the fallback visible; the synchronous re-render keeps it from being painted. The no-painted-frame check is the browser probe's, with a rAF-sampled first frame.)
   - With no `src`, exactly one `error` callback fires even with StrictMode's double bind.
   - Removing `AvatarImage` gives `error` with no callback (R122).
   
   Pinned in Task 5.
3. **HoverCard with a controlled `open`, and reopening mid-exit.**
   - When the parent sets `open`, the content mounts and positions. `open={false}` unmounts it after the exit.
   - A re-hover during the exit reopens at 0 ms without unmounting.
   - No `onOpenChange(false)` fires for a card that never opened (R124, R125).
   
   Pinned in Tasks 8 and 10.
4. **OTP controlled value with a rejected change.** The cells' DOM values stay equal to the parent's `value`. A paste into a middle cell follows Zag's left/right maths: `99999999` into cell 1 of `1234` gives `199999` with focus on cell 5 (R128). Pinned in Task 11.
5. **Stepper count shrink while uncontrolled.** With step 3 and count shrinking to 2, exactly one `aria-current` is shown, on the last step, and no trigger has `data-state="open"` (it reads the raw step, as Zag). Prev steps back from the shown step. A click on the shown step fires `onStepChange({step:1})` (Q1, R121). Pinned in Tasks 3 and 4.

---

### Task 0: Kernel `asChild` host resolution, and the tooltip trigger `type` only on a button host (R127)

Runs first: Tasks 2, 4, 9 and 10 consume it.

**Context:** read the plan's Global Constraints (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec R127, recon `$SP/step9-recon/hovercard.md` §6 D9, and `packages/behaviors/src/react/createParts.tsx` around `:257-266` (the `disabled` tag resolution) and its test `createParts.test.tsx:553-590`. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Modify:
  - `packages/behaviors/src/kernel/types.ts` (`SlotBehavior`);
  - `src/react/createParts.tsx`, around the `tag` resolution near `:257-266`;
  - `src/primitives/tooltip/tooltipPrimitive.ts`, the trigger slot near `:322-330`;
  - `src/primitives/tooltip/Tooltip.test.tsx` and `src/react/createParts.test.tsx`;
  - `packages/design-system/src/lab/Tooltip/Tooltip.test.tsx` (the `Link` and `OwnSlot` cases).

**Interfaces (produces):**
- **Host resolution.** Hoist the tag resolution that `disabled` already uses into one `host` value per render: the part's tag; or, for `asChild`, a string child type; or, for a component child (unknown tag), the bound element's `tagName.toLowerCase()`, recorded in per-part state from `bind` (one re-render in the same commit when it changes). Before the first bind of a component child, `host` is unknown.
- **`disabled` by host.** Known disableable host (`DISABLEABLE`): native `disabled` only. Known other host: `aria-disabled="true"` only. Unknown host (before bind): both, as today. So a DS `Button` asChild child ends with native `disabled` only, as Ark (Pagination and Stepper Prev/Next), and a `<div>` child with `aria-disabled` only.
- **`SlotBehavior.typeOnButtonHost?: boolean`.** When true, the adapter drops the slot's built-in `type` unless `host === 'button'`. An unknown host keeps it until bind, then the resolved host decides. Only the tooltip `trigger` sets the flag.
- The existing test `createParts.test.tsx:577` ("a component asChild child gets both") changes: `Plain` renders a `<button>`, so after bind it has native `disabled` and no `aria-disabled`. Add a component child that renders a `<span>`: `aria-disabled` only after bind.

- [ ] **Step 1. Probe the oracle first.** In `$SP/step9/probes/tooltip-type.mjs`, open DS `overlay-hovercard--with-tooltip` and a DS Tooltip story whose trigger is an `<a>`. Record whether the Ark tooltip trigger `<a>` carries `type`. Also record, on DS `navigation-pagination--full` at page 1, that Previous has `disabled` and no `aria-disabled`.
  - Expected: no `type`, no `aria-disabled`. Proceed.
  - If either differs, stop and report to the controller (R127 says the fix is made only after the probe confirms).
- [ ] **Step 2. Write the failing tests.**
  - Tooltip `TooltipTrigger asChild` on `<a href>` → no `type` attribute. On `<button>` → `type="button"`. On the default part → `type="button"`.
  - Tooltip `TooltipTrigger asChild` on the DS `Link` (`components/Link`, a component child that renders `<a>`, the `HoverCard.stories.tsx:493-497` case) → the `<a>` has no `type`.
  - Lab `TooltipTrigger asChild` on a child with a `data-slot` (it goes through `OwnSlot`, a component child) that renders `<a>` → no `type`.
  - In `createParts`, a slot with the flag on a `span` host drops `type`. A disabled part `asChild` on a component that renders `<button>` → `disabled`, no `aria-disabled`; on one that renders `<span>` → `aria-disabled`, no `disabled`.
  - All existing tooltip tests stay green.
- [ ] **Step 3. Run the tests and see them fail. Implement. Run them again and see them pass.**
- [ ] **Step 4. Run the K-gates and the L-gates** (the lab Tooltip, OverflowTooltip and PasswordInput tests must stay green). An earlier twin whose markup changes on a component child must change toward Ark: update that test with the reason and its `API.md` named item if it described the old both-attributes behavior; any other change, stop and report. **Commit:** `refactor(behaviors): resolve an asChild host from the bound element`.

### Task 1: Kernel `pagination` primitive

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Pagination, §3 and R117–R120, and recon `$SP/step9-recon/pagination.md` §2–§4. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/behaviors/src/primitives/pagination/`:
  - `paginationRange.ts` and `paginationRange.test.ts` (ported);
  - `paginationPrimitive.ts`, `Pagination.tsx` and `Pagination.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Pagination.stories.tsx`.
- Modify `packages/behaviors/src/index.ts`, `src/react/primitives.ts` and `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
- `paginationRange({ page, pageCount, siblings, boundaries }): (number | 'ellipsis-start' | 'ellipsis-end')[]`. This is a verbatim port of UI SDK `pagination-range.ts:48-79`. Do not port `pageCountOf`, which floors at 1.
- `type PaginationReason = 'item-press' | 'previous-press' | 'next-press' | 'page-size-reset' | 'imperative'`.
- `type PaginationEntry = { type: 'page'; value: number } | { type: 'ellipsis' }`.
- `PaginationOptions`:
  - `page?`, `defaultPage?` (default 1);
  - `onPageChange?(page: number, details: ChangeDetails<PaginationReason> & { pageSize: number })`;
  - `total?` (default 1);
  - `pageSize?`, `defaultPageSize?` (default 10);
  - `onPageSizeChange?(pageSize: number, details: ChangeDetails<PaginationReason>)`;
  - `siblings?` and `boundaries?` (default 1 each).
- `PaginationState { page; pageSize; total; siblings; boundaries }`. `controlled: ['page', 'pageSize']`. `pageCount = Math.ceil(total / pageSize)`, which may be 0 (O4).
- `PaginationApi`:
  - getters `getPage()`, `getPageCount()`, `getPageSize()` and `items(): PaginationEntry[]`;
  - `setPage(page, reason?, event?): boolean`, which does nothing outside `[1, pageCount]`;
  - `next(event?)` and `previous(event?)`, guarded by `page < pageCount` / `page > 1` and clamped to the range;
  - `setPageSize(size, reason?)`.
- Slots, built with `createParts(pagination, { root: 'nav', list: 'ul', item: 'button', previous: 'button', next: 'button', ellipsis: 'div' })`, name `pagination`. No part has a `role` attribute. There is **no `li` slot**: `attrs` may not set or clear `data-slot` (`kernel/slotAttrs.ts:25` throws in dev), so the lab `PaginationList` renders a plain `<li>`, as DS `PaginationList.tsx:27` does.
  - `item` (the button) takes `slotProps<{ value: number }>`, so its `data-slot` is `pagination-item`, as the DS `PaginationItem`. Its attrs are `type="button"`, `data-index`, `aria-current="page"` and `data-selected=""` (only when `value === page`), and `aria-label` "page N", or "last page, page N" when `pageCount > 1 && N === pageCount`. Press: `setPage(value, 'item-press')`, which does nothing on the current page.
  - `previous` / `next`: `type="button"`, `aria-label` "previous page" / "next page". Previous has `disabled: page === 1 || undefined` and `data-disabled` likewise (Zag `isFirstPage = page === 1`, so a controlled page of 0 or below leaves it enabled); Next has `disabled: page >= pageCount || undefined` and `data-disabled` likewise. Emitting `undefined` off the bound lets a consumer or child `disabled` win there, as Ark's asChild does (the kernel `mergeProps` keeps any defined built-in value). The press keeps the `page > 1` / `page < pageCount` guards. The page is raw, not clamped (R117).
  - `ellipsis`: `aria-hidden="true"`.
  - Root: the page size watch lives in `bind` + `update`. `bind` records the page size. `update` runs after every later commit; when the page size differs from the recorded one and `page ∉ [1, pageCount]`, it calls `change('page', 1, { reason: 'page-size-reset', pageSize })`. Nothing runs on mount, and nothing runs on a `total` change (O5).
- React exports: `PaginationRoot`, `PaginationList`, `PaginationItem` (the button; there is no `PaginationLink`), `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis` and `usePaginationState`. Root exports: `pagination`, `paginationRange` and the types above.

- [ ] **Step 0. Clone UI SDK.** Run `git clone https://github.com/vercel-labs/ui "$SP/uisdk-220c1a0" && git -C "$SP/uisdk-220c1a0" checkout 220c1a0`. If there is no network, use the fetched copies in `$SP/step9-recon/uisdk-pagination/`.
- [ ] **Step 1. Write the failing tests.**
  - **`paginationRange.test.ts`.** Port UI SDK `packages/core/test/pagination.test.ts` (the range cases) and add these exact cases:
    - `{page:1,pageCount:20}` → `[1,2,3,4,5,'ellipsis-end',20]`;
    - `{page:25,pageCount:50}` → `[1,'ellipsis-start',24,25,26,'ellipsis-end',50]`;
    - `{page:2,pageCount:12}` → `[1,2,3,4,5,'ellipsis-end',12]`;
    - `{page:6,pageCount:50}` → `[1,'ellipsis-start',5,6,7,'ellipsis-end',50]`;
    - pageCount 0 → `[]`, and pageCount 1 → `[1]`;
    - a one-page gap renders that page, not an ellipsis;
    - **the Zag grid fixture:** a hard-coded table, generated in Step 4 from Zag `getRange`, of every case with pageCount 0..12, siblings 0..2, boundaries 0..2 and page 0..pageCount+1, asserted equal to the port. This is the committed grid test R117 asks for.
  - **`Pagination.test.tsx`** on the unstyled parts:
    1. `total=0` → no links, and both steps are disabled.
    2. Link attributes as listed under Interfaces, including the label rule for `pageCount === 1`.
    3. Pressing page 3 → `onPageChange(3, {reason:'item-press', pageSize:10})`. Pressing the current page → no call.
    4. Next on the last page → no call.
    5. Controlled `page=99` with 12 pages: no `aria-current`, Previous is enabled, Next is disabled, and Previous → `onPageChange(12, …)`. Controlled `page=0`: Previous is enabled (no `disabled`, no `data-disabled`), and its press calls nothing.
    6. Controlled `page` stays put until the parent updates it.
    7. **Review Focus 1.** Page 12, then `setPageSize(50)`: exactly one `onPageChange(1, {reason:'page-size-reset', pageSize:50})`, after the commit. Mounting with an out-of-range page → no call. A `total` shrink → no call.
    8. No `role` attribute on `nav` or `ul`. The ellipsis has `aria-hidden`. `data-slot` is on the root (`pagination`), list (`pagination-list`), item button (`pagination-item`), previous, next and ellipsis. In the test fixture the `li` is plain markup, with no `data-slot`.
    9. A consumer `disabled` on Next on a middle page leaves it disabled. A child `disabled={false}` (asChild) on Previous at page 1 leaves it disabled.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.**
  - Port the range file with the header.
  - Write the primitive from Zag semantics. Use `createChange` for both keys, and give `onPageChange` details the current `pageSize`.
  - Add the `THIRD_PARTY_NOTICES.md` entry: "`src/primitives/pagination/paginationRange.ts` and `paginationRange.test.ts`, from `packages/core/src/components/pagination/pagination-range.ts` and `packages/core/test/pagination.test.ts` (the range cases)".
- [ ] **Step 4. Check equality with Zag, outside the repo.**
  - Write `$SP/step9/range-cmp.mjs`. It imports Zag's `getRange` from `node_modules/.pnpm/@zag-js+pagination@1.43.3/node_modules/@zag-js/pagination/dist/pagination.utils.mjs` and the compiled port (run it through `tsx`).
  - Compare every case with pageCount 0..30, siblings 0..3, boundaries 0..3, and page 0..pageCount+1, mapping the ellipsis to `{type:'ellipsis'}`.
  - Expected output: `0 diffs` over 7456+ cases. Record the count in the commit body.
  - Also emit a compact JSON fixture of Zag's output for the smaller grid (pageCount 0..12, siblings and boundaries 0..2, page 0..pageCount+1) and paste it into `paginationRange.test.ts` as the hard-coded table from Step 1. The test asserts the port equals it, so range drift fails the repo suite.
- [ ] **Step 5. Add the primitive story** `lab/primitives/Pagination.stories.tsx`: unstyled parts, uncontrolled, with 120 items.
- [ ] **Step 6. Run the K-gates and the DS `typecheck`. Commit:** `refactor(behaviors): add the pagination primitive with UI SDK paginationRange`.

### Task 2: Lab Pagination

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Pagination and R115–R120, and recon `$SP/step9-recon/pagination.md` (all of it; §1 lists every DS test by line). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/Pagination/`: `Pagination.tsx`, `PaginationList.tsx`, `PaginationItem.tsx`, `PaginationEllipsis.tsx`, `PaginationPrevious.tsx`, `PaginationNext.tsx`, `PaginationPageSize.tsx`, `index.ts`, `API.md`, `Pagination.test.tsx` and `Pagination.stories.tsx`.
- Create `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md`, with a header plus a Pagination section.
- Reuse by file path: `components/Pagination/{classes,constants,types,PaginationContext}` and `components/Pagination/lib/useClientPagination`. Never `lib/index` (it pulls in the Ark collection).

**Interfaces:**
- Consumes the Task 1 parts and the Task 0 host resolution.
- Produces the DS export set:
  - `Pagination`, `PaginationList`, `PaginationItem`, `PaginationEllipsis`, `PaginationPrevious`, `PaginationNext`, `PaginationPageSize`, `usePaginationSizeContext` and `useClientPagination`;
  - the types `PaginationProps`, `PaginationListProps`, `PaginationItemProps`, `PaginationEllipsisProps`, `PaginationPreviousProps`, `PaginationNextProps`, `PaginationPageSizeProps`, `PaginationAlign`, `PaginationPage`, `PaginationPageChangeDetails`, `PaginationPageSizeChangeDetails` and `PaginationSize`.
- `PaginationProps`:
  - the DS props without `type` / `getPageUrl` (R118, O1);
  - plus `ComponentProps<'nav'>`, so `id`, `data-*` and `aria-*` land on the nav (R120, O7);
  - `count` maps to `total`, `siblingCount` to `siblings` and `boundaryCount` to `boundaries`;
  - `onPageChange({ page, pageSize, reason })` and `onPageSizeChange({ pageSize, reason })`;
  - `aria-label` defaults to `PAGINATION_ROOT_LABEL` from constants.
- Parts honour a consumer `data-testid` (R120: O6 is not copied). Without one, they use the cascade `{id}--list`, `--item`, `--ellipsis`, `--previous`, `--next` and `--page-size`.
- `PaginationList` takes the DS render prop `children?: (page: PaginationPage, index: number) => ReactNode`. It renders each entry in a plain `<li key=…>` (no `data-slot`), as the DS does. Keys are `page-${value}` / `ellipsis-${index}`.
- `PaginationItem` is the kernel `item` part (the button).
- `PaginationEllipsisProps` keeps the DS `index: number` as **required**. It is accepted, not forwarded to the DOM, and used only for the React key.
- `PaginationPrevious` / `PaginationNext` are the kernel parts `asChild` on the DS `Button` (`variant=ghost`, `color=neutral`, `size` from the size context), with the DS icons and default text. This is the `lab/Select/SelectApply.tsx` precedent. The DS `Button` is a component child; Task 0 resolves its host to `button` after bind, so at a bound it gets native `disabled` only, with no `aria-disabled`, as Ark.
- `PaginationPageSize` is the lab `Select` with the lab `createListCollection`, using the DS composition (recon §1 Parts table). Its `onValueChange(value)` calls `setPageSize(Number(value[0]))` through `usePaginationState`.

- [ ] **Step 1. Write the failing tests.** Port all of DS `Pagination.test.tsx` onto the lab parts:
  - root `:13-71`, size `:73-115`, item `:117-191`, ellipsis `:193-207`, list `:209-293`, prev/next `:295-372`, uncontrolled `:374-387`, composition `:389-406` and page size `:408-437`;
  - the e2e scenarios `Pagination.e2e.ts:66-93`, as unit tests.
  
  Then add:
  - the type parity test and the exports test (Global Constraints);
  - `lookParity(lab, ds)` on the Full and Sizes fixtures (page 2), and on Full at page 1 (Previous disabled) and at the last page (Next disabled), with `labOnlyAttrs` empty. Expect `''`;
  - O6: a consumer `data-testid` on Item wins;
  - O7: `id` and `data-analytics-id` on the root land on the `nav`;
  - **Review Focus 1, end to end:** a controlled harness at page 12 picks size 50 through the page size Select. Expect one `onPageChange({page:1, pageSize:50, reason:'page-size-reset'})`, and the list reads `[1] 2 3`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement the parts.** No `useMemo`: the collection is built during render.
- [ ] **Step 4. Write the stories** `Pagination.stories.tsx`, one per DS story: Full, Simple, LinksOnly, WithPageSize, Sizes, Alignment, ManyPages, Playground and InTable.
  - Playground and InTable use hooks in the story function with named handlers. InTable uses the DS Table, which is allowed in stories.
  - The lab half uses `data-testid` prefix `lab-`.
- [ ] **Step 5. Write `API.md`:**
  - a sketch;
  - the migration table: imports only, except `type='link'` / `getPageUrl` (gone, O1);
  - the named oracle bugs and quirks O1–O7, saying for each whether it is copied or not (R117–R120). O2 and O3 are copied and flagged for UI SDK `keepFocus` / `aria-disabled` later (R119).
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–11 with `$SP/step9/probes/pagination.mjs`, DS `navigation-pagination--*` against `behaviors-lab-components-pagination--*`. Expectations:
  - tab order;
  - focus after Enter on Next onto the last page is `BODY` (O3, copied);
  - range sequences equal across siblings/boundaries 0..3;
  - computed sizes 32/24 and `transition-colors` 150 ms.
  
  Record the results in the measurements doc. Fix any failing check in the owning code, with a test, before you record it as passing.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab Pagination on the pagination primitive` (use `git add -f` for the measurements doc).

### Task 3: Kernel `stepper` primitive

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Stepper and R121, and recon `$SP/step9-recon/stepper.md` §2 and §4. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/behaviors/src/primitives/stepper/`: `stepperPrimitive.ts`, `Stepper.tsx` and `Stepper.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Stepper.stories.tsx`.
- Modify `src/index.ts` and `src/react/primitives.ts`. No NOTICES entry (R116).

**Interfaces (produces):**
- `type StepperReason = 'item-press' | 'prev-press' | 'next-press' | 'imperative'`.
- `StepperOptions { count: number; step?: number; defaultStep?: number /* 0 */; onStepChange?(step: number, details: ChangeDetails<StepperReason>): void }`.
- `StepperState { step: number /* raw, never clamped when stored */; count: number }`. `controlled: ['step']`, and `count` is synced from options.
- `clampStep(step: number, count: number): number`, defined as `min(max(step, 0), max(count - 1, 0))` and exported.
- `StepperApi`:
  - `current(): number`, which is the clamped step;
  - `setStep(step, reason?, event?): boolean`. It drops `step > count - 1` and `step < 0`, and calls `change('step', step, …)`; the raw stored step makes Q1 natural;
  - `next(event?)` and `prev(event?)`, from `current()`, never reaching `count`;
  - `reset()`, which goes to 0.
- Slots (name `stepper`, kebab keys, so the `data-slot`s equal the DS ones):
  - `root`, `list`;
  - `item`, `trigger`, `indicator`, `separator` and `content`, each with `slotProps<{ index: number }>`;
  - `'prev-trigger'` and `'next-trigger'`.
- Slot details:
  - `root`, `list`, `item`, `trigger`, `content` and `separator` carry `data-orientation="horizontal"`, as Zag (it is in `LOOK_ATTRS`).
  - `trigger`: `focus: 'native'`, attrs `type="button"`, `tabIndex: 0`, `aria-current: 'step'` when `index === current()` (clamped, as the DS), and `data-state` = `index === state.step ? 'open' : 'closed'` (raw, as Zag `steps.connect.mjs:102`, which the DS does not override). **No `id` and no role.** Press: `setStep(index, 'item-press')`.
  - `indicator`: `aria-hidden`.
  - `separator`: `present: index < count - 1`, `aria-hidden`.
  - `content`: `role: 'group'`, `hidden` unless current, `data-state`. No `id`, no `aria-labelledby` (the lab passes them, R121) and no tabIndex.
  - `prev-trigger` / `next-trigger`: `type="button"`, `disabled: atBound || undefined` and `data-disabled` likewise, at the clamped bound. Off the bound the kernel emits `undefined`, so a consumer `disabled` (DS `<StepperNextTrigger disabled>`, test `:708`) or a child `disabled` (DS `<Button disabled>` on a middle step, test `:594`) lands, as the DS folds them in (`StepperPrevTrigger.tsx:52`, `StepperNextTrigger.tsx:49`). At the bound the built-in `true` wins. Press re-checks the bound, which covers a `<div>` asChild child.
- React exports: `StepperRoot`, `StepperList`, `StepperItem`, `StepperTrigger`, `StepperIndicator`, `StepperSeparator`, `StepperContent`, `StepperPrevTrigger`, `StepperNextTrigger` and `useStepperState`.

- [ ] **Step 1. Write the failing tests** (`Stepper.test.tsx`):
  1. Uncontrolled press moves `aria-current`. Controlled press calls `onStepChange(2, {reason:'item-press'})`, and nothing moves until the parent updates.
  2. A press on the current step → no call.
  3. Next ×6 with count 4 gives `[1,2,3]` and never 4. Prev is disabled at 0, Next at `count-1`.
  4. **Review Focus 5:** uncontrolled step 3, then count shrinks 4 → 2. Exactly one `aria-current`, on index 1, and no trigger has `data-state="open"` (raw step 3). Prev → `onStepChange(0)`. A press on index 1 → `onStepChange(1)` (Q1).
  5. A `<div>` asChild Next on the last step: press → no call, and it has `aria-disabled="true"` (named difference, R121). A component child that renders a `<button>` gets native `disabled` and no `aria-disabled` (Task 0).
  5b. A consumer `disabled` on Next on a middle step leaves it disabled. A child `disabled={false}` on Next at the last step leaves it disabled.
  6. A consumer `onClick` that calls `preventDefault` cancels navigation on the trigger and on Prev/Next.
  7. The separator is absent on the last item. The content is `role=group` and `hidden` unless current, with no `tabindex`. The trigger has `type=button` and `tabindex=0`, and no `role` or `id`.
  8. `data-slot`s: `stepper`, `stepper-list`, `stepper-item`, `stepper-trigger`, `stepper-indicator`, `stepper-separator`, `stepper-content`, `stepper-prev-trigger` and `stepper-next-trigger`. `data-orientation="horizontal"` on root, list, item, trigger, content and separator.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement** the primitive and the parts.
- [ ] **Step 4. Add the primitive story** (4 steps, Prev/Next).
- [ ] **Step 5. Run the K-gates and the DS `typecheck`. Commit:** `refactor(behaviors): add the stepper primitive`.

### Task 4: Lab Stepper

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Stepper and R115/R119/R121, and recon `$SP/step9-recon/stepper.md` (all of it; §1.5 lists every DS test by line, §6 the decisions). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/Stepper/`:
  - the parts: `Stepper.tsx` (root and `StepperRootProvider`), `StepperContext.ts`, `StepperList.tsx`, `StepperItem.tsx`, `StepperTrigger.tsx`, `StepperIndicator.tsx`, `StepperTitle.tsx`, `StepperDescription.tsx`, `StepperSeparator.tsx`, `StepperContent.tsx`, `StepperPrevTrigger.tsx`, `StepperNextTrigger.tsx` and `useStepper.ts`;
  - `index.ts`, `API.md`, `Stepper.test.tsx` and `Stepper.stories.tsx`.
- Reuse by file path: `components/Stepper/{classes,types,constants}` (`STEPPER_MAX_STEPS`, `DEFAULT_STEPPER_STATUS_LABELS`, never the `ARK_*_RESET` constants), DS `NumericBadge`, the `Check` icon and `lab/OverflowTooltip`. Do not import `components/Stepper/StepperContext.tsx`, which is Ark.

**Interfaces:**
- Consumes the Task 3 parts and `clampStep`, and the Task 0 host resolution (a DS `Button` asChild child of Prev/Next gets native `disabled` only).
- Produces the DS export set (recon §1.1): every part, `useStepper`, `useStepperContext`, `useStepperItemContext` and the DS types.
- Callbacks: `onStepChange({ step, reason })`. `ids?: { root?; list?; triggerId?(i); contentId?(i) }` is kept, and every key is mapped:
  - `baseId` is the consumer root `id` prop, falling back to `useId()`;
  - `ids.root`, when given, is the root DOM `id` (else the root `id` prop lands as is), and `ids.list`, when given, the `StepperList` DOM `id`;
  - `` ids?.triggerId?.(i) ?? `${baseId}:trigger:${i}` `` (and the same for content). They are passed as consumer `id`, and as `aria-labelledby` on the content. A consumer trigger `id` lands, with the DS dev warn (R121).
- Parts take `index={index}` (the Task 3 `slotProps<{ index: number }>`).
- `useStepper(props)` keeps the raw step in `useState` (or forwards a controlled `step`), applies `useStepperGuards`, and returns `{ value, count, percent, hasNextStep, hasPrevStep, isCompleted: false, goToNextStep, goToPrevStep, resetStep, setStep, getItemState }`, without Zag prop getters (named, D4). `getItemState({ index })` is a state reader, kept from Ark's `UseStepsReturn`: it returns `{ index, first, last, current, completed, incomplete, triggerId, contentId }` from the clamped step and the computed ids.
- `StepperRootProvider` renders `<StepperRoot count={value.count} step={value.value} onStepChange={handleStepChange}>`, where the named `handleStepChange(step)` calls `value.setStep(step)`. So the raw-step rule (Q1) and the guards apply on this path too.
- The DS guards and warnings are ported verbatim: `useStepperGuards`, the out-of-range warn, the `count > 6` and `count < 1` warns, `onStepChange` dropped past the last step, the `[Stepper] X must be used inside…` errors, and the warn for an Item outside a List.
- Kept: trigger `data-state` (raw step, Task 3) and `data-orientation="horizontal"` (Task 3 parts). Dropped and named: `data-complete`, `data-current`, `data-incomplete`, root `--percent`, `dir` and Zag ids.

- [ ] **Step 1. Write the failing tests.** Port every case in DS `Stepper.test.tsx`, `Stepper.a11y.test.tsx`, `Stepper.testid.test.tsx` and `Stepper.analytics.test.tsx` (recon §1.5).
  - Replace the Ark-only cases `a11y :45`, `test :764` and `test :789` with: "`useStepperContext().setStep(count)` is dropped and a step is still current".
  - Add the e2e scenarios `Stepper.e2e.ts:102-181` that make sense in jsdom: step click, Next → completed, submit swap with focus on submit, only the current body visible, and no form submit.
  - Add **Review Focus 5** at component level.
  - Add Q2: a child `type="submit"` on Next stays `type="button"` and never submits.
  - Add the type parity test (omitting `onStepChange` and the `useStepper` return type) and the exports test.
  - Add `ids`: `ids.root` and `ids.list` land on the root and list; a root `id` seeds the trigger and content ids.
  - Add: `useStepper().goToNextStep()`, called from a button rendered outside `StepperRootProvider`, moves `aria-current`. `getItemState({ index: 1 })` returns the listed shape.
  - Add `lookParity(lab, ds)` for the StepTypes, WithDescription and CustomIndicator fixtures, and for Navigation at step 0 and at the last step (Prev/Next `asChild` on a DS `Button`, one disabled). Expect `''`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement the parts.** The status label rule is `item.statusLabel ?? root.statusLabels[visual] ?? default`. The visual status is `'active'` when current, else `status ?? 'upcoming'`.
- [ ] **Step 4. Write the stories**, one per DS story: Basic, StepTypes, WithDescription, Navigation, InDrawer, LongLabel, SixSteps, WithFooter, CustomIndicator and AnalyticsAndTestIds.
  - Use named handlers and no wrappers. SixSteps renders both widths inline.
  - InDrawer uses the DS Drawer with the lab Stepper. The lab root's `TestIdProvider` feeds `stepper--footer`.
- [ ] **Step 5. Write `API.md`:**
  - a sketch;
  - migration: imports only, except `useStepper`, whose return has no prop getters;
  - named items Q1 (copied), Q2 (not copied), Q3 (native `disabled`, copied; R119), D5 (`aria-disabled` on a non-disableable asChild host such as a `<div>`; a DS `Button` resolves to `button` and gets none), and the dropped attributes;
  - U7: the lab OverflowTooltip opens on the first hover.
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–14 with `$SP/step9/probes/stepper.mjs`, DS `navigation-stepper--*` against the lab stories. Record the results in the measurements doc, and fix any failure with a test first.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab Stepper on the stepper primitive`.

### Task 5: Kernel `avatar` primitive

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Avatar and R116/R122, and recon `$SP/step9-recon/avatar.md` §2–§4. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. UI SDK sources: `$SP/uisdk-220c1a0/packages/core/src/components/avatar/{avatar,image-status}.ts` and `core/test/avatar.test.ts`. Clone 220c1a0 there if it is missing, or use `$SP/uisdk-avatar-dl/`.

**Files:**
- Create in `packages/behaviors/src/primitives/avatar/`: `avatarPrimitive.ts` (ported) and `Avatar.tsx`, `Avatar.test.tsx` (ported).
- Create `packages/design-system/src/lab/primitives/Avatar.stories.tsx`.
- Modify `src/index.ts`, `src/react/primitives.ts` and `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
- `type AvatarStatus = 'loading' | 'loaded' | 'error'`.
- `type AvatarReason = 'image-load' | 'image-error'`.
- `AvatarOptions { onStatusChange?(status: 'loaded' | 'error', details: ChangeDetails<AvatarReason>): void }`.
- `AvatarState { status: AvatarStatus }`: initially `'loading'`, with no `idle`. `controlled: []`.
- `AvatarApi { getStatus(): AvatarStatus; watchImage(img: HTMLImageElement): () => void }`.
- Status rules (R122):
  - At bind, `imageStatus` checks the image now. If `complete`, it is `loaded` when `naturalWidth && naturalHeight` (Zag's height check added), else `error`. That gives `error` at mount without a `src`.
  - Native `load` / `error` listeners.
  - A MutationObserver on `src` and `srcset` sets `loading` (no callback), then at once runs the same check as at bind (`imageStatus(img, hasSource)`, the UI SDK helper, with the `naturalHeight` check added), as Zag's `loading` entry action `checkImageStatus` does (`avatar.machine.mjs:19-20,57-62`). If there is no source or the image is `complete`, it settles at once to `loaded` / `error` through `createChange`; otherwise it waits for `load` / `error`. A removed `src` fires no browser event, so without this check the avatar would stay `loading` for good.
  - A change into `loaded` / `error` goes through `createChange` (one callback per transition, none on a repeat).
  - On unbind, a microtask checks: if no image is bound, set `error` directly on the store, with no callback.
- Slots: `createParts(avatar, { root: null, image: 'img', fallback: 'span' })`.
  - `image` attrs: `hidden` unless loaded, `data-state` visible/hidden. Its `bind` is `watchImage`.
  - `fallback` attrs: the inverse.
- React exports: `AvatarRoot`, `AvatarImage`, `AvatarFallback` and `useAvatarState`.

- [ ] **Step 1. Write the failing tests** (`Avatar.test.tsx`, with the ported header). Port UI SDK `core/test/avatar.test.ts` (3 cases, adapted to Zag rules), then add recon §2 "Edge cases to pin" 1–6:
  1. No `src` → `error` and exactly one callback.
  2. `src` attribute removed after load (as the DS story's `src={undefined}` does), with **no** `load` / `error` event dispatched → `error` and a callback.
  2b. A `src` swap to an image that is already `complete` with a non-zero natural size → `loaded` at once, with no fallback frame (fallback `hidden` right after the mutation is flushed).
  3. A `src` change → fallback back (`loading`), no callback until the new image settles, then `loaded`.
  4. A repeated error → one callback.
  5. `AvatarImage` unmounted → fallback visible, no callback.
  6. A `complete` image with a non-zero natural size at bind (stub `complete`, `naturalWidth` and `naturalHeight` on the element): right after `render()` returns, the image has no `hidden`, the fallback has `hidden`, and `onStatusChange` was called once with `loaded`. (The first DOM commit still shows the fallback; that it is never painted is left to the browser probe, check 10, with a rAF-sampled first frame.)
  
  Then **Review Focus 2**: cases 1 and 6 again under `<StrictMode>`, with one callback.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.**
  - Port with the header.
  - Add the NOTICES entry: "`src/primitives/avatar/avatarPrimitive.ts` and `Avatar.test.tsx`, from `components/avatar/avatar.ts`, `components/avatar/image-status.ts` and `test/avatar.test.ts`, with Zag's status rules: back to loading on a src change, no idle, removal → error without a callback, `src`/`srcset` only, no delay".
  - No inline style, no `aria-hidden` on the image, and no fallback `delay` or `present`.
- [ ] **Step 4. Add the primitive story** with a photo, a broken `src` and no `src`.
- [ ] **Step 5. Run the K-gates and the DS `typecheck`. Commit:** `refactor(behaviors): port the UI SDK avatar image status with Zag rules`.

### Task 6: Lab Avatar, and `lookParity` extra attributes

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Avatar and R115/R122/R130, and recon `$SP/step9-recon/avatar.md` (all of it; §1 lists every DS test by line). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/Avatar/`: `Avatar.tsx`, `AvatarImage.tsx`, `AvatarFallback.tsx`, `AvatarName.tsx`, `AvatarDescription.tsx`, `index.ts`, `API.md`, `Avatar.test.tsx` and `Avatar.stories.tsx`.
- Modify `src/lab/testing/lookParity.tsx` and `lookParity.test.tsx`.
- Reuse by file path: `components/Avatar/{classes,AvatarContext,AvatarContent,AvatarOverlay,AgentItem}`, `components/HoverCard/HoverCardContext` (`HoverCardTriggerSideContext`), `utils/getInitials`, `lab/OverflowTooltip`, and `Slot` from `@wallarm-org/behaviors/react`.

**Interfaces:**
- Consumes the Task 5 parts.
- `lookParity` gains `opts.extraAttrs?: string[]`. These attributes are compared on both sides for this call, on top of `LOOK_ATTRS`, which stays unchanged. When `extraAttrs` includes `'hidden'`, hidden elements are compared instead of skipped.
- The lab exports equal the DS `index.ts`: `Avatar`, `AvatarImage`, `AvatarFallback`, `AvatarName` and `AvatarDescription` (lab files), plus `AvatarContent`, `AvatarOverlay` and `AgentItem` re-exported from the DS files, with all their Props types and `AvatarStatusChangeDetails = { status: 'loaded' | 'error' }`.
- `Avatar`:
  - It is a hand-written root (`Tag` / `Slot`) inside the kernel `AvatarRoot`, which has `root: null`.
  - `data-slot='avatar'` goes before the rest spread, so an incoming `data-slot` wins.
  - `id` lands verbatim. The DS role rule and the button-attribute rule are ported from `Avatar.tsx:49-112`.
  - It provides `TestIdProvider` and `AvatarSizeProvider`.
  - `onStatusChange({ status, reason })`.
- `AvatarName` / `AvatarDescription` sit on the lab `OverflowTooltip`. On the trigger side (DS `HoverCardTriggerSideContext` is true) they drop the tooltip, as the DS does.
- Dropped and named: `dir="ltr"`, Zag ids, `data-scope` and `data-part`. Differences named in API.md: D3 (the asChild merge order) and D6 (`loading='lazy'` under `hidden`, as in the oracle).

- [ ] **Step 1. Write the failing tests.**
  - `lookParity.test.tsx`: `extraAttrs: ['data-invalid']` reports a `data-invalid` difference. `extraAttrs: ['hidden']` compares a hidden pair. Existing cases stay unchanged.
  - `Avatar.test.tsx`: port every case of DS `Avatar.test.tsx`, `Avatar.a11y.test.tsx`, `Avatar.testid.test.tsx`, `Avatar.analytics.test.tsx`, `Avatar.upload.test.tsx` (on the lab `FileUpload` + `FileUploadTrigger asChild`) and `AgentItem.test.tsx`. Recon §1 lists them by line.
  - Add the type parity test (omitting `onStatusChange`) and the exports test.
  - Add `lookParity(lab, ds, { extraAttrs: ['hidden'] })` on the Sizes, Fallback (broken image settled) and ClickToUpload fixtures. Expect `''`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement** the `lookParity` option and the parts.
- [ ] **Step 4. Write the stories**, one per DS story: Basic, Sizes, WithName, WithDescription, Agent, Fallback, CustomIcon, Branded, ClickToUpload, WithActions and Uploading.
  - The upload stories use lab `FileUpload`, `useFilePreviewUrl` and lab `Field`.
  - Add a probe-only story `StatusCallback`: buttons switch `src` between none, a photo, a slow URL and a broken one, mount or unmount `AvatarImage`, and log `onStatusChange` into a `data-testid='lab-status-log'` list. Named handlers.
- [ ] **Step 5. Write `API.md`** with a sketch, the migration (imports only) and the named items.
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–13 with `$SP/step9/probes/avatar.mjs`. Check 10 runs on `StatusCallback`, lab only; the oracle row cites the DS unit test. Record the results in the measurements doc.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab Avatar on the avatar primitive`.

### Task 7: Lab Progress (no primitive)

**Context:** read the plan's Global Constraints (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 Progress and R123, and recon `$SP/step9-recon/progress.md` (all of it; §2 has the value table). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/Progress/`: `Progress.tsx`, `index.ts`, `API.md`, `Progress.test.tsx` and `Progress.stories.tsx`.
- Reuse by file path: `components/Progress/{classes,constants,types}`.

**Interfaces (produces):**
- Exports equal the DS ones: `Progress`, `ProgressProps`, `ProgressColorEnum`, `ProgressColor`, `progressTrackVariants` and `progressRangeVariants`.
- `ProgressProps`:
  - the DS props: `value?: number | null`, `min = 0`, `max = 100`, `size = 'xs'`, `color = 'brand'`, `showLabel = false`, `className`, `data-testid` and `ref`;
  - plus `Omit<ComponentProps<'div'>, 'children'>` forwarded to the root (new, additive, R120).
- Value model (R123):
  - `value === undefined` → `(min + max) / 2`;
  - `percent = (value - min) / (max - min) * 100`, unclamped;
  - `state = value == null ? 'indeterminate' : value === max ? 'complete' : 'loading'`;
  - `text = new Intl.NumberFormat('en-US', { style: 'percent' }).format(percent / 100)`, or `'loading...'` while indeterminate;
  - no throw on an out-of-range value (OB-1 not copied);
  - no `data-value` for `NaN` (OB-7 not copied).
- DOM:
  - Root `div[data-slot=progress]` with `data-state`, `data-orientation="horizontal"`, and `data-value` when determinate.
  - Inside it, `div[data-slot=progress-track]` with `role=progressbar`, `aria-label={text}`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` (absent when null), `data-state` and `data-orientation="horizontal"`.
  - Inside the track, `div[data-slot=progress-range]` with `data-state` and `data-orientation="horizontal"`.
  - `data-orientation` is kept on all three because Zag sets it there and it is in `LOOK_ATTRS`; it costs nothing and gives exact parity.
  - With `showLabel`, a sibling `span[data-slot=progress-label]` with `aria-live=polite` and the text, empty while indeterminate.
- Range width: the classes `w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]`. `--progress-value` is set with `el.style.setProperty` in a layout effect keyed on the percent, never through a `style` prop.

- [ ] **Step 1. Write the failing tests.** There is no DS unit test, so pin recon §2 instead:
  - one test per row of "Edge cases": no value, 0, 100, 99.995, 30 in `[20,40]`, `min==max`, 150, -5 and NaN. Each asserts attributes, text, `--progress-value` and the absence of a throw;
  - the `indeterminate` DOM;
  - `className`, `data-testid` and `ref` on the root;
  - the rest props on the root;
  - the type parity test and the exports test;
  - `lookParity(lab, ds, { labOnlyClasses: { 'progress-range': '<the width classes>' } })` for each size, for 3 colors and for indeterminate. Expect `''`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement** in about 60 lines of plain elements.
- [ ] **Step 4. Write the stories:** Basic, Sizes, WithLabel, Colors and Indeterminate, plus a probe-only `Values` story listing the edge values.
- [ ] **Step 5. Write `API.md`** with a sketch, the migration (imports only), and the named items OB-1–OB-7 and the dropped attributes (`id`, `dir`, `data-max`, `--percent`; R123).
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–11 with `$SP/step9/probes/progress.mjs`. Include the transition samples: 70 → 10 on 280 px every 60 ms, expecting `173,94,55,38,27,25 ±2`. Also check the indeterminate animation under `reducedMotion: 'reduce'` (it still runs, OB-6). Record the results.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab Progress`.

### Task 8: Kernel `hoverCard` primitive

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 HoverCard and R124/R125, and recon `$SP/step9-recon/hovercard.md` §2 (the Zag state table is the contract) and §4. Template: `packages/behaviors/src/primitives/tooltip/tooltipPrimitive.ts` (timers, phase, touch guard) and `primitives/popover/{popoverPrimitive.ts,Popover.tsx}` (layer, `LayerParentContext`). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/behaviors/src/primitives/hoverCard/`: `hoverCardPrimitive.ts`, `HoverCard.tsx` and `HoverCard.test.tsx`.
- Create `packages/design-system/src/lab/primitives/HoverCard.stories.tsx`.
- Modify `src/index.ts` and `src/react/primitives.ts`. No NOTICES entry: names are borrowed, no code is copied (R116).

**Interfaces (produces):**
- `type HoverCardReason = 'pointer' | 'focus' | 'escape' | 'outside-press' | 'imperative'`.
- `HoverCardOptions`:
  - `open?`, `defaultOpen?`;
  - `onOpenChange?(open: boolean, details: ChangeDetails<HoverCardReason> & { reopen: boolean })`, where `reopen` is true when it opens while `mounted && !open` (mid-exit; the lab reads it, Task 10);
  - `openDelay?` (600) and `closeDelay?` (300);
  - `positioning?: PositionOptions`, default `{ placement: 'bottom' }`.
- `HoverCardState extends OverlayState { pointer: boolean }`.
- `HoverCardApi`, the `PopoverApi` shape (`popoverPrimitive.ts:107-116`):
  - `setOpen(open, reason?, event?): boolean`;
  - `layer(): Layer | null`;
  - `bindTrigger(el)`;
  - `bindPositioner(el)`, with `autoPosition` `whileOpen` (it gives the `data-side` / `data-placement` test 9 asserts);
  - `bindContent(el, parent: () => Layer | null)`.
- Phases `closed / opening / open / closing` (R124):
  - **Enter on the trigger or the content.** In `closed`, go to `opening` and set `pointer`. The delay is `openDelay`, or **0 while `mounted && !open`** (reopen mid-exit). In `closing`, go back to `open` and set `pointer`. **In `open`, set `pointer` and change nothing else** (Zag `open: POINTER_ENTER → setIsPointer`), so a focus-opened card the pointer then enters survives the trigger blur. In `opening`, ignore it (`pointer` stays as it was).
  - **Leave.** In `opening`, go to `closed` with **no callback** (R125). In `open`, go to `closing` and close after `closeDelay`.
  - **Focus.** Any focus: in `closed`, go to `opening`; in `closing`, go back to `open`.
  - **Blur.** Only when `!pointer`: in `opening`, go to `closed` with no callback; in `open`, close at once.
  - **Layer.** `pushLayer` with `preset 'popover'`, `inside: () => (trigger ? [trigger] : [])` and `dismissOnFocusOutside: () => false`. Escape and outside press close only from `open`, and are ignored in `closing` (copied).
  - **Touch.** Every enter and leave returns early for `pointerType === 'touch'`.
  - **Clearing.** `pointer` is cleared on close.
  - **Unmount.** After the exit animation (`whenExitEnds`).
- Slots: `createParts(hoverCard, { root: null, trigger: 'button', positioner: 'div', content: 'div' })`, with primitive **`name: 'hover-card'`** (the `file-upload` / `tree-view` precedent), so the slots are `hover-card-trigger`, `hover-card-positioner` and `hover-card-content`, as Ark's scope and part. The DS CSS selects on `hover-card-content`, and `lookParity` pairs the positioner by it.
  - `trigger` attrs: `data-state` only. No `type`, `id` or ARIA. The kernel always emits `data-slot="hover-card-trigger"` on it; the lab `HoverCardTrigger` clears it (Task 10, `OwnSlot`).
  - `content`: no role. Attrs `tabIndex: -1`, `data-state` and `data-floating-content`. `update: contentUpdate`. Pointer enter and leave handlers.
  - `Content` provides `LayerParentContext`, as Popover does.
- React exports: `HoverCardRoot`, `HoverCardTrigger`, `HoverCardPositioner`, `HoverCardContent` and `useHoverCardState`.

- [ ] **Step 1. Write the failing tests** (fake timers for `setTimeout` / `clearTimeout`):
  1. Pointerenter: nothing at 599 ms, content at 600 ms. `.focus()`: the same.
  1b. Focus the trigger, advance 600 ms (`open`), pointerenter the content, blur the trigger → still `open`.
  2. Leave: still `open` at 299 ms, `closed` at 300 ms, unmounted after `animationend`.
  3. Trigger → content within 300 ms: stays open for 1000 ms. Content → trigger: stays open.
  4. Leave during `opening` → nothing mounts, and **no `onOpenChange` call** (R125).
  5. Blur of a focus-opened card closes it at once. Blur after a pointer enter → it stays open.
  6. Escape and outside pointerdown close from `open`. Both are ignored in `closing`, and the card closes at 300 ms.
  7. Touch enter → nothing for 1200 ms.
  8. **Reopen mid-exit:** a leave, then at 300 ms + 50 ms a re-enter → `open` with a 0 ms delay, and the content is never unmounted.
  9. **Controlled `open` (Review Focus 3):** `open={true}` from the parent mounts and positions the content (`data-side`, `data-placement`). `open={false}` unmounts after the exit. A pointer leave asks `onOpenChange(false)` and waits for the parent.
  10. `onOpenChange` runs before `data-state` flips (read the content's `data-state` inside the callback).
  11. Trigger `<a>` asChild has no `type`, `id` or `aria-*`. Content has `tabindex=-1` and no role. `data-slot`s: positioner `hover-card-positioner`, content `hover-card-content`.
  12. A reopen mid-exit reports `onOpenChange(true, { reopen: true, … })`; a normal open reports `reopen: false`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.**
- [ ] **Step 4. Add the primitive story** (a link trigger and a card; it starts closed).
- [ ] **Step 5. Run the K-gates and the DS `typecheck`. Commit:** `refactor(behaviors): add the hoverCard primitive with Zag timing`.

### Task 9: Lab Tooltip `SuppressTooltipsContext` (R126)

**Context:** read the plan's Global Constraints (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec R126, recon `$SP/step9-recon/hovercard.md` §1.2 "Cross-component coupling" and §4 Missing 2, and DS `packages/design-system/src/components/Tooltip/Tooltip.tsx:28-80` (the rule to mirror). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create `packages/design-system/src/lab/Tooltip/SuppressTooltipsContext.ts`.
- Modify `lab/Tooltip/Tooltip.tsx`, `lab/Tooltip/TooltipTrigger.tsx`, `lab/Tooltip/Tooltip.test.tsx`, `lab/Tooltip/API.md` (the "not ported" row) and `lab/README.md` (the "`SuppressTooltipsContext` is not ported" line).

**Interfaces (produces):**
- `export const SuppressTooltipsContext = createContext(false)`. It is internal and not exported from `lab/Tooltip/index.ts`, as in the DS.
- The lab `Tooltip` reads it **without changing the tooltip's control mode**. (`open={suppressed ? false : open}` would flip an uncontrolled tooltip to controlled and back, and `warnUncontrolled`, `definePrimitive.ts:121-139`, would warn "`open` is switching from controlled to uncontrolled"; Task 13 allows no lab warnings.) Instead:
  - while suppressed, its `onOpenChange` wrapper calls `details.cancel()` on an open request and does not forward it;
  - an internal child under the tooltip root reads the context and, when it turns true while the tooltip is open, calls `api.setOpen(false, 'imperative')`.
- `TooltipTrigger` with `asChild` always renders the child through `OwnSlot`, passing `data-slot={child.props['data-slot']}` even when that is `undefined`. That clears the kernel's `tooltip-trigger`, as Ark sets none, so a child with no `data-slot` (a DS `Link`) gains none, and a child's own `data-slot` stays. WithTooltip nests a `TooltipTrigger` and a `HoverCardTrigger` on one child, so both must do this.

- [ ] **Step 1. Write the failing tests.**
  - Under `SuppressTooltipsContext value={true}`, hovering for 1000 ms opens nothing, and `onOpenChange` is never called.
  - An open tooltip closes when the context turns true.
  - After the context goes back to false, the next hover opens it at 400 ms.
  - Under an outer `true` with an inner `false` provider, the tooltip opens.
  - No `console.warn` across suppress, then unsuppress, then hover (spy on `console.warn`).
  - `TooltipTrigger asChild` on a DS `Link` → the `<a>` has no `data-slot`; on a lab `Avatar` (Task 6) → it keeps `data-slot="avatar"`.
- [ ] **Step 2. Run the tests and see them fail. Implement. Run them again and see them pass.**
- [ ] **Step 3. Update the docs.** `API.md`: "ported (HoverCard holds tooltips closed)". In `README.md`, drop the "not ported" clause.
- [ ] **Step 4. Run the L-gates. Commit:** `refactor(design-system): hold lab tooltips closed under SuppressTooltipsContext`.

### Task 10: Lab HoverCard

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 HoverCard and R124–R126, and recon `$SP/step9-recon/hovercard.md` (all of it; §1.4 lists every DS test by line, §4 the lab parts table, §6 the decisions). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/HoverCard/`: `HoverCard.tsx`, `HoverCardTrigger.tsx`, `HoverCardContent.tsx`, `HoverCardTitle.tsx`, `HoverCardDescription.tsx`, `index.ts`, `API.md`, `HoverCard.test.tsx` and `HoverCard.stories.tsx`.
- Reuse by file path:
  - `components/HoverCard/{HoverCardContext,HoverCardHeader,HoverCardAction}`, re-exported from the lab index;
  - `components/Popover/classes` (`popoverSurfaceClassNames`);
  - `lab/Popover/usePortalContainer`, `lab/OverflowTooltip` and `lab/Tooltip/SuppressTooltipsContext`;
  - `Portal` from `@wallarm-org/behaviors/react`.

**Interfaces:**
- Consumes Task 8 (primitive, incl. `reopen` in the open-change details), Task 9 (context, `OwnSlot` rule), Task 6 (lab Avatar, for the stories) and Task 0 (host resolution, for the `<a>` `type`).
- Exports equal the DS ones: `HoverCard`, `HoverCardTrigger`, `HoverCardContent`, `HoverCardHeader`, `HoverCardTitle`, `HoverCardDescription` and `HoverCardAction`, with their Props types.
- `HoverCardProps`: `children`, `open?`, `onOpenChange?(open: boolean)` and `data-testid`. `ids` is dropped (R126): nest `TooltipTrigger asChild` instead.
- The root passes `openDelay` 600 and `closeDelay` 300, and `positioning { placement: 'bottom-start', offset: { mainAxis: 12 } }`. It provides `TestIdProvider`, DS `HoverCardReopenContext` (the captured exit frame) and DS `HoverCardTriggerSideContext` (`true`).
- The lab `HoverCard` renders `HoverCardRoot`, so it cannot read the primitive state itself. It renders an internal child under `HoverCardRoot` that reads `useHoverCardState(s => s.open || s.mounted)` and provides it as the lab `SuppressTooltipsContext`.
- An internal `HoverCardContentRefContext` (a ref object made in the root, not exported) is filled by `HoverCardContent` with its content element.
- **Reopen animation.** In the root's named `onOpenChange` handler, when `open && details.reopen`, read `getComputedStyle(contentRef.current).{opacity, transform}` (never `getElementById`) into state. Then, in a layout effect, run `el.animate([from, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'ease' })` on the same element. While the animation is set, the content has `animate-none!`. The consumer `onOpenChange(open)` is called with the boolean only.
- `HoverCardTrigger` is always `asChild`, with testid `--trigger`. It renders its child through the `OwnSlot` pattern of `lab/Tooltip/TooltipTrigger.tsx`, always, passing `data-slot={child.props['data-slot']}` even when `undefined`. That clears the kernel's `hover-card-trigger` (Ark's trigger sets none), so a DS `Link` child gains no `data-slot` and a lab `Avatar` child keeps `avatar`.
- `HoverCardContent` renders `Portal > HoverCardPositioner > content` with the DS classes verbatim. Inside, it resets both contexts to `false`. Its testid is `--content`.
- `HoverCardTitle` / `HoverCardDescription` copy the DS ones, on the lab `OverflowTooltip`, with tooltip scopes `X--title--content` / `X--description--content`.

- [ ] **Step 1. Write the failing tests.** Port every case of DS `HoverCard.test.tsx`, `HoverCard.testid.test.tsx` and `HoverCard.analytics.test.tsx` (recon §1.4), with the lab Tooltip and the lab Avatar.
  - The shared-trigger cases nest `HoverCardTrigger > TooltipTrigger asChild > a` in both orders, instead of `ids`.
  - The z-index case asserts the lab classes and `--layer-index`.
  
  Then add:
  - **Review Focus 3** at component level: a controlled `open`, and reopen mid-exit with `el.animate` called once from the exit frame, with no unmount in between;
  - trigger `data-slot`: a `<Link>` child has none; a lab `<Avatar>` child keeps `avatar`. Root `data-slot`s: content `hover-card-content`, positioner `hover-card-positioner`;
  - the e2e scenarios `HoverCard.e2e.ts:99-243` that run in jsdom (timings, stays-open-over-card, Escape keeps focus on the trigger, touch, `tabindex=-1`, no `aria-haspopup`);
  - the type parity test (omitting `ids` and `onOpenChange`) and the exports test;
  - `lookParity(lab, ds, { prepare: <hover + advance 600 ms> })` on the WithoutAction and LongValues fixtures. Expect `''`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.**
- [ ] **Step 4. Write the stories**, one per DS story: Agent, User, WithoutAction, Loading, Unavailable, LongValues, InTable, WithTooltip and Analytics.
  - The lab root testids are distinct (`lab-agent-card` and so on), because portaled content escapes the wrapper.
  - The lab Avatar and lab Tooltip are used inside the lab half. All stories start closed. Named handlers only.
- [ ] **Step 5. Write `API.md`:**
  - migration: imports only, except `ids`, which is gone;
  - named items: H1 / R125 (no stray close callback); D4 (any focus opens, as Zag); D5 (Escape ignored in `closing`, copied); D6 (one Escape closes the in-card tooltip first); no bridge or safe area; the dropped attributes.
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–24 with `$SP/step9/probes/hovercard.mjs`, DS `overlay-hovercard--*` against the lab stories, using `page.clock.install()` for the timing rows.
  - Check 16 confirms that the Task 0 fix left no `type` on the `<a>`.
  - Check 19 is deferred until there is a lab Dialog; record it as deferred.
  - Record the results.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab HoverCard on the hoverCard primitive`.

### Task 11: Kernel `otpInput` primitive

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 InputOTP and R128/R129, and recon `$SP/step9-recon/inputotp.md` §2 (the full Zag contract) and §4. Zag source: `node_modules/.pnpm/@zag-js+pin-input@1.43.3/node_modules/@zag-js/pin-input/dist/{pin-input.machine,pin-input.connect,pin-input.utils}.mjs`. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/behaviors/src/primitives/otpInput/`: `otpInputPrimitive.ts`, `OTPInput.tsx` and `OTPInput.test.tsx`.
- Create `packages/design-system/src/lab/primitives/OTPInput.stories.tsx`.
- Modify `src/index.ts` and `src/react/primitives.ts`. No NOTICES entry (R116).

**Interfaces (produces):**
- `type OtpInputReason = 'input' | 'paste' | 'backspace' | 'delete' | 'imperative'`.
- `OtpInputOptions`:
  - `value?: string[]`, `defaultValue?: string[]`;
  - `onValueChange?(value: string[], details: ChangeDetails<OtpInputReason> & { valueAsString: string })`;
  - `onValueComplete?(value: string[], details: { valueAsString: string })`;
  - `onValueInvalid?(details: { value: string; index: number })`;
  - `count` (6); `type?: 'numeric' | 'alphanumeric' | 'alphabetic'` (`'numeric'`); `pattern?: string`; `sanitizeValue?(value: string): string`;
  - `mask?`, `otp?`, `placeholder?` (`'○'`, as Zag);
  - `selectOnFocus?`, `blurOnComplete?`, `autoSubmit?`, `autoFocus?`;
  - `disabled?`, `readOnly?`, `required?`, `invalid?`, `name?`, `form?`;
  - `translations?: { inputLabel?(index: number, count: number): string }`, default `pin code ${i+1} of ${n}`.
- `OtpInputState { value: string[]; focusedIndex: number /* -1 */ }`. `controlled: ['value']`.
- `OtpInputApi { setValue(value: string[]): void; setValueAtIndex(index: number, char: string): void; clearValue(): void; focus(): void }`.
- Primitive **`name: 'pin-input'`** (the `file-upload` precedent), with kebab slot keys, so the `data-slot`s are `pin-input`, `pin-input-control`, `pin-input-input` and `pin-input-hidden-input`. The lab root `div[data-slot=pin-input]` (Task 12) comes from this name; a consumer `data-slot` cannot override the kernel's.
- Slots:
  - `root`, with `data-disabled`, `data-invalid`, `data-complete` and `data-readonly`;
  - `control`;
  - `input`, with `slotProps<{ index: number }>`, `focus: 'native'`, and every attribute and handler in recon §2 "DOM" and "Input path";
  - `'hidden-input'`: `aria-hidden`, `tabIndex -1`, `maxLength`, the joined value, `name` / `form` / `required` / `readOnly` / `disabled`, and a bubbling `input` event per change. It has no inline style; the lab adds `sr-only`. Its **`focus` handler moves focus, on a microtask as Zag does, to the tab-stop cell `min(filled, count-1)`**. That fixes O2 (R129) for any `<label for=hidden input id>`, including the lab `FieldLabel`. There is no `label` slot.
- Behavior (R128, all Zag):
  - Focus moves on a microtask, clamped to `min(i, min(filled, count-1))`.
  - The tab stop is `focusedIndex`, or `min(filled, count-1)` when idle.
  - Handled keys `preventDefault`.
  - `beforeinput` validates the whole string through an unanchored `new RegExp(pattern)`; an invalid one is rejected with `onValueInvalid`.
  - A key equal to the cell's char advances.
  - Backspace and Delete splice. ArrowRight stops at the first empty cell. End goes to the last filled cell. Home goes to 0.
  - Keys are skipped with Ctrl/Alt/Meta and during IME composition (`keyCode 229`).
  - Enter submits through `requestSubmit` when complete and `name` is set.
  - Paste: validate the whole string. Invalid → reject it whole. Valid → apply one `requestAnimationFrame` later, using `start = min(focused, filled)`.
  - `onValueComplete` fires only on the transition into complete.
  - **`readOnly` blocks typing, Backspace, Delete and paste** (O4 is not copied, R129).

- [ ] **Step 1. Write the failing tests.** One test per row of recon §2, flushing `await Promise.resolve()` for focus and `requestAnimationFrame` for paste:
  - type `A` → cell 1 is focused after the microtask, not synchronously;
  - `5A1W0B` fills all cells;
  - `ABC`, Backspace on cell 1 → `AC____` with focus 0. Backspace on an empty cell 1 with value `C` → `______`;
  - Delete at 0 on `AC` → `C`;
  - a click on cell 5 with `ABC` → cell 3;
  - ArrowRight is capped. End on `AC` → cell 1;
  - typing `C` over `C` advances, and the value is unchanged;
  - numeric rejects `A`, with `onValueInvalid({value:'A', index:0})`;
  - `pattern` is unanchored over the whole string;
  - paste `1234` in cell 0 → nothing in the same tick, then `1234__` with focus 4 after one frame;
  - **Review Focus 4:** `99999999` into cell 1 of `1234` → `199999` with focus 5;
  - `12 34` is rejected whole;
  - `onValueComplete` does not fire on mount with a complete default; it fires again after un-completing and re-completing;
  - the hidden input fires an `input` event per change;
  - `readOnly` blocks Backspace, Delete and paste;
  - **Review Focus 4 (controlled):** with `value` controlled and `onValueChange` not updating it, after typing every cell's DOM `.value` equals the parent's value;
  - Ctrl+key does nothing; Enter with `name` submits when complete;
  - a native `<label for={hidden input id}>` click (and a direct `.focus()` on the hidden input) focuses the tab-stop cell after the microtask;
  - `data-slot`s: root `pin-input`, control `pin-input-control`, cells `pin-input-input`, hidden input `pin-input-hidden-input`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Write cell DOM values imperatively when the value changes, as Zag does.
- [ ] **Step 4. Add the primitive story** (6 cells, a native `<label for>` on the hidden input, a hidden input).
- [ ] **Step 5. Run the K-gates and the DS `typecheck`. Commit:** `refactor(behaviors): add the otpInput primitive with the Zag pin-input model`.

### Task 12: Lab InputOTP

**Context:** read the plan's Global Constraints (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §2 InputOTP and R115/R128/R129, recon `$SP/step9-recon/inputotp.md` (all of it), and `packages/design-system/src/lab/NumberInput/` (Field wiring, R56/R70/R71, `ANALYTICS_GAPS.md`, story layout). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create in `packages/design-system/src/lab/InputOTP/`: `OTPInput.tsx`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `OTPInput.test.tsx` and `OTPInput.stories.tsx`.
- Reuse by file path: `components/InputOTP/classes.ts`, and `lab/Field/FieldContext` (`useField`, `useFieldControl`, `definedProps`).

**Interfaces:**
- Consumes Task 11 and the Task 6 `lookParity` `extraAttrs` option.
- Exports equal the DS ones: `OTPInput` and `OTPInputProps`.
- `OTPInputProps`:
  - the DS prop set from recon §1, minus the Ark-only `asChild` and `ids`, which are named as dropped (README rule);
  - `translations` is kept and forwarded to `otpInput` (`translations.inputLabel`), so a consumer's i18n labels still type-check at the swap;
  - `id` is kept: it lands verbatim on the root div. Named in API.md: the DS root id is `pin-input:${id}` and the cells `pin-input:${id}:${i}`; the lab cells get kernel ids;
  - plus `Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'dir'>` on the root. `dir` is omitted, so the dropped R5 prop fails type-checking instead of landing as an inert attribute;
  - DS defaults: `count 6`, `groupSize 2`, `separator '—'`, `placeholder ''`;
  - `error` maps to `invalid = error ?? field.invalid` (O1 is not copied);
  - `onValueChange({ value, valueAsString, reason })` and `onValueComplete({ value, valueAsString })`; `onValueInvalid({ value, index })` as in the DS.
- DOM: root `div[data-slot=pin-input]` with `cn('flex flex-col gap-4', className)`, `data-testid` and the rest props (wrapper-level analytics, R71). Inside the control (`flex items-center gap-8`), the groups of cells, with separators `span[aria-hidden]` between groups. Then the hidden input with `sr-only`.
- Field wiring (R129):
  - the hidden input `id` is the lab Field control id;
  - `disabled`, `readOnly` and `required` come from the Field unless the prop is defined (R56);
  - the description sits on the hidden input (O3, copied and named);
  - a FieldLabel click focuses the tab-stop cell (O2 fixed; the `for` attribute is unchanged). The mechanism is the Task 11 hidden input `focus` handler: the native label click focuses the hidden input, and the handler moves focus on a microtask to `min(filled, count-1)`.
- No `useMemo`: groups are computed in render.

- [ ] **Step 1. Write the failing tests.** There is no DS unit test. Port the DS e2e scenarios `OTPInput.e2e.ts:47-127` as unit tests on the lab twin, then add:
  - the DOM attribute set per story fixture (recon §5 check 1);
  - inside a lab `Field`: `required` on the hidden input; Field `invalid` → `aria-invalid` on the cells (O1); a label click → cell 0 focused and typing fills the cells (O2);
  - `groupSize` 0 / 3 and `count` 5, where the last group is short;
  - a custom `separator` node;
  - the type parity test on the shared prop keys and the exports test;
  - `translations.inputLabel` reaches the cells' `aria-label`; `id` lands on the root;
  - `lookParity(lab, ds, { extraAttrs: ['data-invalid'], ignoreSlots: ['pin-input-hidden-input'] })` for Basic, Disabled, WithError and Masked. Expect `''`. (The Ark hidden input has no `data-scope` / `data-part`, `pin-input.connect.mjs:79-90`, so it has no slot on the DS side.)
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.**
- [ ] **Step 4. Write the stories:** Basic, Disabled, WithError, Numeric, Masked and WithField. Use the NumberInput side-by-side layout with shared args, no decorator wrapper, and named handlers. Add a probe-only `Controlled` story and a `ReadOnly` arg.
- [ ] **Step 5. Write `API.md` and `ANALYTICS_GAPS.md`.**
  - `API.md`: a sketch; migration (imports only, except the dropped Ark props `asChild` and `ids`); named items O1, O2, O4 (not copied), O3 (copied), R5 (`dir` dropped, a type error), and the root/cell id difference.
  - `ANALYTICS_GAPS.md`: analytics sit at wrapper level on the root (R71).
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe.** Run recon §5 checks 1–12 with `$SP/step9/probes/otp.mjs`, DS `inputs-otpinput--*` against the lab stories. Check 11 confirms O4 on the DS half through its `readOnly` behavior, where reachable. Record the results.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab OTPInput on the otpInput primitive`.

### Task 13: Final parity probes, measurements and lab docs

**Context:** read the plan's Global Constraints and Review Focus (`docs/superpowers/plans/2026-12-01-behaviors-lab-step9-small-components.md`; it defines the K-gates and L-gates), spec §3 (lab README requirements) and §6, the measurements doc `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md` written by Tasks 2–12, and every `src/lab/<Name>/API.md` from this step. `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Modify:
  - `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md`;
  - `packages/design-system/src/lab/README.md` (the Widgets table, Differs per widget, the Callbacks bullet);
  - `packages/behaviors/README.md`, if it lists primitives;
  - any step 9 `API.md` whose named items the rerun changes.
- No new source files.

- [ ] **Step 1. Rerun every probe on the final tree.** Run all six widget scripts plus `tooltip-type.mjs` from `$SP/step9/probes/` against `:6007`, the lab half against the DS half per story.
  - Add a pixel diff per story pair (screenshots in `$SP/step9/shots/`, never committed). Report the changed pixel count per story, with reduced motion for HoverCard.
  - Check the browser console in both halves: there must be no lab warnings beyond the DS-equivalent `[Stepper]` ones.
- [ ] **Step 2. Fix regressions.** A check that passed in its own task but fails now is a regression from a later task. Fix it in the owning code with a test before you record it.
- [ ] **Step 3. Finish the measurements doc.** Each widget gets a table with the scenario, the DS result, the lab result, and either "equal" or the named item (O*/Q*/OB-*/H1/D*), plus the oracle row (DS test or e2e `file:line`). Add a summary line per widget, and the list of deferred checks (HoverCard check 19).
- [ ] **Step 4. Update the lab README.**
  - Widget rows:
    - Pagination: `pagination`, none (navigation landmark), `components/Pagination` (Ark).
    - Stepper: `stepper`, none, `components/Stepper` (Ark).
    - Avatar: `avatar`, none, `components/Avatar` (Ark).
    - Progress: none (R123), none (`progressbar`), `components/Progress` (Ark).
    - HoverCard: `hoverCard`, none, `components/HoverCard` (Ark).
    - InputOTP: `otpInput`, none (native textboxes), `components/InputOTP` (Ark).
  - Add the "Differs" bullets per widget from each `API.md`.
  - The Callbacks bullet gains: "Step 9 twins keep the DS callback shapes (R115); earlier twins keep `(value, details)` until the swap".
  - Add the no-`checkPattern` note for the six widgets.
- [ ] **Step 5. Run the K-gates and the L-gates once more on the whole tree.** Also run `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` (the step 9 base), which must print nothing.
- [ ] **Step 6. Commit:** `docs(behaviors): record step 9 parity probes and update the lab README` (use `git add -f` for the measurements doc).
