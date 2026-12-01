# Behaviors Lab step 9b (lab API conventions on the six step 9 twins): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** commit the lab-wide API conventions and a swap-time migration ledger, then move the six step 9 lab twins (Pagination, Stepper, Avatar, Progress, HoverCard, OTPInput) from the DS public API to their final forward-looking API. Behavior and look stay 1:1 with DS, and the DS components stay untouched.

**Architecture:**
- **Docs** (Task 0): `packages/design-system/src/lab/API_CONVENTIONS.md` (the binding rules) and `packages/design-system/src/lab/MIGRATION.md` (the ledger every lab task appends to).
- **Kernel** (`packages/behaviors`, Tasks 1–3): three small changes only (R143): Pagination `setPageSize` takes an event, Stepper `prev` → `previous` renames, OTP reasons/commit/invalid (K1–K3).
- **Lab** (`packages/design-system/src/lab/<Folder>`, Tasks 4–9): each twin's public API, tests, stories, `API.md`, and its `MIGRATION.md` section.
- **Order** (R145): Task 0 first. Tasks 1–3 are independent of each other, and so are 4–6. Task 7 needs Task 1, Task 8 needs Task 2, Task 9 needs Task 3. Task 10 last.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom.

**Spec (binding):** `docs/superpowers/specs/2026-12-01-behaviors-lab-step9b-api-design.md`. Its §3 holds each component's final API and break table, §5 the ledger, §6 the backlog, §7 rulings R132–R145. Earlier rulings (R56, R71, R115–R131) come from the step 1–9 specs in the same folder.

**Design files:** `$SP/step9b-api/{conventions,summary,Pagination,Stepper,Avatar,Progress,HoverCard,InputOTP}.md`, where `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. They are read-only. Each component file has the verified facts, the test changes with test-file line numbers, and the rejected ideas. If a line number has moved, find it again by its code.

**Ledger:** `.superpowers/sdd/2026-12-01-behaviors-lab-step9b-api/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test or docs only. The header is at most 100 characters, and the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
- **Untouched files.** No diff under `packages/design-system/src/components/**` or `packages/design-system/src/theme/**`: `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` must print nothing. Also untouched in this step (swap-time, spec §5): `packages/migrator`, `packages/claude-design`, `packages/gen-ui`, `packages/mcp`, `src/guidelines/**`, `*.figma.ts`.
- **No Ark and no new dependencies.** `lab/noArk.test.ts` stays green. Ark-free DS files are imported by file path, never through a DS `index.ts`.
- **Conventions** (`lab/API_CONVENTIONS.md` after Task 0, R133). In short:
  - every callback is `on<Key>Change(value, details)` (or `onValueCommit` / `onValueInvalid`), in property syntax (`onX?: (…) => void`);
  - **cancelable** details are the kernel's `ChangeDetails` object passed through **as is** (never spread or copied: `cancel()` / `canceled` close over kernel state); the lab only retypes it with one typed cast per callback where it hands the prop to the kernel root (R134, R135);
  - **notification** details (Avatar status, OTP commit, OTP invalid) are a fresh `{ reason, event?, …extra }` with no `cancel` / `canceled`;
  - details and reason types are keyed (`<C><Key>ChangeDetails`, `<C><Key>ChangeReason`) and a public reason union lists only what the public API sends.
- **Behavior and look stay 1:1 with DS.** Every existing `lookParity` case stays `''`. A renamed `data-slot` is paired with the DS one through `lookParity`'s `aliases` option, which renames slots on both sides (Stepper: `{ 'stepper-prev-trigger': 'stepper-previous', 'stepper-next-trigger': 'stepper-next' }`; Progress: `{ 'progress-label': 'progress-value' }`). Probes are not rerun: no markup changes except those renames.
- **Type tests (replace R115 parity, R132).** Per lab component:
  - pin each changed prop or callback with `Equals` (from `lab/testing/typeEquals.ts`), e.g. `Equals<Parameters<NonNullable<P['onX']>>, [V, XDetails]>`;
  - pin each public reason union with `Equals<…Reason, '…' | '…'>`;
  - pin each removed prop with `// @ts-expect-error` on a JSX use, or `Equals<Extract<keyof P, 'removed' | …>, never>`;
  - keep `Equals` against DS for every unchanged key (`Pick<LabProps, K>` vs `Pick<DSProps, K>`);
  - the exports test lists the exact value names, and a compile-time `import type { … } from './index'` lists every exported type name.
- **Migration ledger (R136).** Each lab task appends one section to `packages/design-system/src/lab/MIGRATION.md`, in the Task 0 format: one row per break with `id`, `before → after`, codemod-able (`yes` / `partial` / `report`, with the rule in one line), and the consumer count from spec §3. It also appends its swap-time DS-internal edits from spec §5 under "At the swap". It writes no migrator code.
- **Tests.** Rstest only. Locate by `data-testid`; `getByRole` is fine for a11y assertions. No `checkPattern` for these six widgets. No hand-memoizing, no new React Compiler bailouts.
- **Stories.** No wrapper components, no inline arrow callbacks in JSX (named handlers at module scope or before `return`), overlays start closed. The DS half stays embedded unchanged.
- **K-gates (kernel).** Run all of these from `packages/behaviors` (`pnpm test` is watch mode, do not use it):
  - `cd packages/behaviors && npx rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, with 0 bailouts
  - `pnpm exec biome check <changed files>`
  - then `pnpm --filter @wallarm-org/behaviors build`, because DS resolves `@wallarm-org/behaviors` types through `dist`.
- **L-gates (lab).** Run all of these:
  - `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, with no new bailouts under `src/lab`
  - `pnpm exec biome check <changed files>`
  - `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`, which must print nothing

## Review Focus

1. **A copied details object.** A spread or rebuilt cancelable details makes `cancel()` a no-op and freezes `canceled`. Every cancelable callback (Pagination page and page size, Stepper step, HoverCard open, OTP change) gets a test where the consumer calls `details.cancel()` in uncontrolled mode and the state does not move. Pinned in Tasks 6, 7, 8 and 9.
2. **HoverCard veto mid-exit.** Open, leave, wait past the close delay, re-hover with a consumer that cancels `open: true`: the content has no `animate-none!`, `el.animate` is not called, and it unmounts at `animationend`. A vetoed close leaves an in-flight reopen animation alone. Pinned in Task 6.
3. **OTP string boundary.** `value` round-trips through `split('')` / `join('')`; a controlled `value` the parent refuses leaves every cell's DOM value equal to the parent's; a controlled `value` that fills the code fires `onValueCommit(value, { reason: 'imperative' })` and a typed fill reports `'input-change'`. Pinned in Tasks 3 and 9.
4. **Notification details have no veto.** Avatar `onStatusChange` details have no `cancel` / `canceled` key, and a handler that tries cannot keep a loaded photo hidden; the OTP commit details likewise. Pinned in Tasks 5 and 9.
5. **Pagination reset reason.** Page 12, then size 50 through `PaginationPageSize`: `onPageSizeChange(50, { reason: 'item-press', event })`, then exactly one `onPageChange(1, { pageSize: 50, reason: 'page-size-reset' })`; never on mount; `cancel()` on the reset leaves the out-of-range page. Pinned in Tasks 1 and 7.


## Non-goals

- **Task 11, swap time only (not this step):**
  - migrator entries `pagination-api`, `stepper-api`, `avatar-api`, `progress-api`, `hover-card-api`, `otp-input-api` in `packages/migrator/src/migrations/`, with the fixtures each `MIGRATION.md` section lists;
  - DS-internal call sites: `Pagination.figma.ts`, `guidelines/patterns/create-edit-forms.*`, `guidelines/templates/rule-editor.stories.tsx`, `auth-page.{stories.tsx,md}`, `Table.stories.tsx:357`, `attack-events.stories.tsx`, gen-ui `Progress.tsx`;
  - `packages/claude-design/src/docs/consuming.ts:4` (HoverCard → `DEFAULT_OPEN`);
  - DS e2e locators `--next-trigger` → `--next`.
- The F1–F13 backlog for the step 1–8 twins (spec §6, R144).
- Every additive idea the design files defer (controllers, `pageCount`, default children, compound Progress parts, `OTPInputControl`, HoverCard `openDelay` / `positioning`, Avatar `src: null`, …).
- New probes or screenshots: behavior and look do not change.

---

### Task 0: Commit the lab API conventions and the migration ledger skeleton

**Context:** spec §1, §2, §5 and R133/R136; design file `$SP/step9b-api/conventions.md`.

**Files:**
- Create `packages/design-system/src/lab/API_CONVENTIONS.md` (a copy of `conventions.md`).
- Create `packages/design-system/src/lab/MIGRATION.md`.
- Modify `packages/design-system/src/lab/README.md` (link both).

**Interfaces (produces):**
- `API_CONVENTIONS.md`: the full `conventions.md` text (§0–§15), with these edits only:
  - no scratchpad paths, no absolute or home-relative paths into consumer repos (`~/Projects/…`, `/Users/…`): name a consumer by repo and file name only (`core-frontend AvatarRow.tsx`);
  - no `figma.com` URL (there is none today; check);
  - the "Sources surveyed" paragraph says "UI SDK 220c1a0" without a local path;
  - §15: merge the stray first table (the lone `lab-callback-value-first` row) into the main ledger table, under the "Naming" sentence;
  - a first line: "Binding for every lab twin (step 9b spec R133). Swap-time migrations: `MIGRATION.md`."
- `MIGRATION.md`:
  - a title "Lab swap migration ledger", one paragraph: "Every lab break against DS, one `@wallarm-org/migrator` entry per id (one `<component>-api` id per component; rule-wide ids keep rule names). Written at the swap from this file; see `API_CONVENTIONS.md` §15";
  - the row format, as an empty table header: `| id | Before → after | Codemod | Consumer uses |`;
  - an "At the swap (DS-internal edits)" heading with no entries yet.
- `README.md`: in the Layout/intro area, one line linking `API_CONVENTIONS.md` ("the public API rules every twin follows") and `MIGRATION.md` ("the swap-time migration ledger").

- [ ] **Step 1. Copy and scrub.** `grep -nE '/Users/|~/|/private/|figma\.com|scratchpad' packages/design-system/src/lab/API_CONVENTIONS.md` prints nothing.
- [ ] **Step 2. Write `MIGRATION.md` and the README links.**
- [ ] **Step 3. Gates** (Markdown only, so no biome or typecheck): `cd packages/design-system && npx rstest run src/lab/noArk.test.ts` stays green, and the untouched-files diff prints nothing.
- [ ] **Step 4. Commit:** `docs(design-system): add lab API conventions and the migration ledger`.

### Task 1: Kernel Pagination `setPageSize` event

**Context:** spec §3.1 "Kernel" and R137/R143; design file `$SP/step9b-api/Pagination.md` "Kernel changes" and "Test changes".

**Files:**
- Modify `packages/behaviors/src/primitives/pagination/paginationPrimitive.ts` (interface `:56`, implementation `:129`).
- Modify `packages/behaviors/src/primitives/pagination/Pagination.test.tsx`.

**Interfaces (produces):**
- `PaginationApi.setPageSize(size: number, reason?: PaginationReason, event?: Event): void`. It passes `{ reason, event }` to `change('pageSize', …)`. The default reason stays `'imperative'`. `PaginationReason` is unchanged (not split).

- [ ] **Step 1. Write the failing tests.**
  - `setPageSize(25, 'item-press', event)` → `onPageSizeChange(25, expect.objectContaining({ reason: 'item-press', event }))`.
  - `setPageSize(25)` → `reason: 'imperative'`, `event: undefined`.
  - **Review Focus 5 (kernel):** page 12 of 120 items, `setPageSize(50, 'item-press', event)` → one `onPageChange(1, expect.objectContaining({ reason: 'page-size-reset', pageSize: 50 }))` after the commit; a consumer `cancel()` on that reset leaves page 12.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Run the K-gates. Commit:** `refactor(behaviors): pass the event through pagination setPageSize`.

### Task 2: Kernel Stepper renames

**Context:** spec §3.2 "Kernel" and R138/R143; design file `$SP/step9b-api/Stepper.md` §3 and §5 (kernel part).

**Files:**
- Modify `packages/behaviors/src/primitives/stepper/stepperPrimitive.ts`, `primitives/stepper/Stepper.tsx` (`:12-13`), `primitives/stepper/Stepper.test.tsx`, `src/react/primitives.ts` (`:179-180`), `src/react/index.ts` (`:133-134`).
- Modify `packages/design-system/src/lab/primitives/Stepper.stories.tsx` (uses the kernel names).
- Modify `packages/design-system/src/lab/Stepper/StepperPrevTrigger.tsx` and `StepperNextTrigger.tsx` **only** to import the renamed kernel parts (the lab rename is Task 8), so the L-gates stay green.

**Interfaces (produces):**
- `type StepperReason = 'item-press' | 'previous-press' | 'next-press' | 'imperative'` (`'prev-press'` gone; `imperative` stays: `setStep` and `reset` default to it).
- `StepperApi.previous(event?)` replaces `prev(event?)`; `next`, `setStep`, `current`, `reset` unchanged.
- Slots `'previous'` and `'next'` replace `'prev-trigger'` and `'next-trigger'`, so the `data-slot`s are `stepper-previous` / `stepper-next`.
- React exports `StepperPrevious` and `StepperNext` replace `StepperPrevTrigger` and `StepperNextTrigger` (`Previous as StepperPrevious`, `Next as StepperNext`).

- [ ] **Step 1. Update the tests first.** In `Stepper.test.tsx`: test ids `st--prev-trigger` → `st--previous` (`:57`) and `--next-trigger` → `--next`; `reason: 'prev-press'` → `'previous-press'` (`:123`); the `data-slot` list asserts `stepper-previous` / `stepper-next` and no `stepper-prev-trigger` / `stepper-next-trigger`. Run them and see them fail.
- [ ] **Step 2. Implement the renames.** `grep -rn 'prev-trigger\|prev-press\|PrevTrigger\|NextTrigger\|\.prev(' packages/behaviors/src` prints nothing afterwards.
- [ ] **Step 3. Run the K-gates (with the build), then the L-gates** (the lab Stepper still uses its own `StepperPrevTrigger` names until Task 8; its `data-slot` assertions for prev/next change to the new kernel slots, and its look-parity map gets the `aliases` from Global Constraints so DS pairing stays `''`).
- [ ] **Step 4. Commit:** `refactor(behaviors): rename the stepper prev parts and reason to previous`.

### Task 3: Kernel OTP reasons, commit and invalid (K1–K3)

**Context:** spec §3.6 "Kernel" and R142/R143; design file `$SP/step9b-api/InputOTP.md` "Verified facts", "Kernel changes" and "Test changes" (kernel part).

**Files:**
- Modify `packages/behaviors/src/primitives/otpInput/otpInputPrimitive.ts` (`:11`, `:23`, `:25`, `:165`, `:197-206`, `:221`, `:257`, `:318`, `:340`, `:373`, `:379`, `:392`) and `OTPInput.test.tsx`.
- Modify `packages/design-system/src/lab/InputOTP/OTPInput.tsx` **only** to keep compiling against the renamed kernel options, keeping the current lab public API (the lab change is Task 9): map kernel `onValueCommit` to the lab's `onValueComplete({ value, valueAsString })` and kernel `onValueInvalid(value, { index })` to `onValueInvalid({ value, index })`.

**Interfaces (produces):**
- K1: `type OtpInputReason = 'input-change' | 'paste' | 'imperative'`. Typing, Backspace and Delete all report `'input-change'` (the event tells them apart); `spliceFocused` and `commit(next, …)` use it.
- K2: `onValueCommit?: (value: string[], details: { valueAsString: string; reason: OtpInputReason; event?: Event }) => void` replaces `onValueComplete`. `commit()` records `last = { reason, event }`; the store subscriber fires only on the transition into complete (unchanged timing) and hands `last` to the commit, then clears it; with no `last` (the parent's controlled `value` filled the code) it sends `{ reason: 'imperative' }`. Add `// ponytail: a refused controlled change leaves \`last\` set, so a later programmatic fill reports the stale user reason; clear \`last\` on refusal if that matters`.
- K3: `onValueInvalid?: (value: string, details: { index: number; event?: Event }) => void`; `invalid(text, event)` receives the `beforeinput` / `paste` event.
- All option callbacks use property syntax.

- [ ] **Step 1. Write the failing tests** (`OTPInput.test.tsx`):
  - `:124-188`: `onValueInvalid('A', expect.objectContaining({ index: 0 }))`, with `event` an `InputEvent` for typing and a `ClipboardEvent` for paste.
  - `:199-215`: `onValueComplete` → `onValueCommit`; typing the last cell → `reason: 'input-change'`; a paste that completes → `'paste'`; a controlled `value` set by the parent that fills the code → `'imperative'`, no `event`.
  - Backspace and Delete call `onValueChange` with `reason: 'input-change'` and a `KeyboardEvent` `event`.
  - **Review Focus 3 (kernel):** no `onValueCommit` on mount with a complete default; it fires again after un-completing and re-completing.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Run the K-gates (with the build), then the L-gates.** The lab OTP tests stay green on the old lab API, except assertions of the old kernel reasons (`'input'`, `'backspace'`, `'delete'`), which change to `'input-change'`.
- [ ] **Step 4. Commit:** `refactor(behaviors): report otp commit and invalid with reason and event`.

### Task 4: Lab Progress

**Context:** spec §3.4 and R140; design file `$SP/step9b-api/Progress.md` (all of it).

**Files:**
- Modify in `packages/design-system/src/lab/Progress/`: `Progress.tsx`, `index.ts`, `Progress.test.tsx`, `Progress.stories.tsx`, `API.md`.
- Modify `packages/design-system/src/lab/MIGRATION.md` (append the `progress-api` section).

**Interfaces (produces):** exactly spec §3.4:
```ts
// index.ts
export { Progress, type ProgressProps } from './Progress';
export type { ProgressColor, ProgressSize } from '../../components/Progress/types';
export { progressRangeVariants, progressTrackVariants } from '../../components/Progress/classes';

export interface ProgressProps
  extends Omit<ComponentProps<'div'>, 'children' | 'role' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow'>,
    TestableProps {
  value: number | null;
  min?: number; max?: number; size?: ProgressSize; color?: ProgressColor;
  showValue?: boolean;
  className?: string; style?: CSSProperties; ref?: Ref<HTMLDivElement>; 'data-testid'?: string;
}
```
- `ref`, `className`, `style`, `data-testid` on the root; all other rest props on the track (`role=progressbar`), spread first; then `role` and `aria-value{min,max,now}`; then
  ```ts
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;
  'aria-label': rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : text || 'loading...'),
  'aria-valuetext': rest['aria-valuetext'] ?? (named && text ? text : undefined),
  ```
- The value span: `data-slot="progress-value"`, rendered when `showValue`.
- `ProgressColorEnum` is no longer exported from the lab `index.ts`.

- [ ] **Step 1. Write the failing tests** (`Progress.test.tsx`):
  - replace `forwards the rest props to the root (new, R120)` with `forwards the rest props to the progressbar`: `data-analytics-id`, `id`, `aria-describedby` and `onClick` on the track, none on the root; `style` and `className` on the root;
  - name/valuetext matrix: no name → `aria-label="70%"`, no `aria-valuetext`; `aria-label='Upload'` → that label, `aria-valuetext="70%"`; `aria-labelledby` → no `aria-label`, `aria-valuetext="70%"`; indeterminate and named → no `aria-valuetext`; author `aria-valuetext='3 of 10 files'` wins;
  - `showLabel` → `showValue` in all renders; `progress-label` → `progress-value` in the `parts()` helper;
  - exports: lab values = DS values minus `ProgressColorEnum`; `import type { ProgressProps, ProgressColor, ProgressSize } from './index'`;
  - types: `Equals<ProgressProps['showValue'], boolean | undefined>`, `Equals<ProgressProps['value'], number | null>`, `Equals<Extract<keyof ProgressProps, 'role' | 'aria-valuenow' | 'aria-valuemin' | 'aria-valuemax' | 'showLabel'>, never>`; keep `Equals<ProgressColor, DsIndex.ProgressColor>` and the `id`, `style`, `aria-label`, `onClick`, `ref` pins; drop the `Pick<…, keyof DsProps>` equality and `role` from `Sample`;
  - look parity: every existing case gets `aliases: { 'progress-label': 'progress-value' }` and stays `''`;
  - stories test: lab stories = DS stories plus `Values` and `Named`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories.** `showLabel` → `showValue`; color options from `Object.values(ProgressColorEnum)` imported from `../../components/Progress/constants`; add `Named` (a visible `Text` with an `id`, `aria-labelledby` on the Progress).
- [ ] **Step 4. `API.md`.** Parts table (rest → track; `ref`, `className`, `style`, `data-testid` → root, as a one-line wrapper-level decision), props block, exports, OB-2 now fixed, the migration table `progress-api` rows 1–5.
- [ ] **Step 5. `MIGRATION.md`.** Append `## progress-api (Progress)` with rows 1–5 of spec §3.4, and under "At the swap": gen-ui `Progress.tsx` `showLabel=` → `showValue=`; DS stories `args.showLabel` → `showValue`; MCP / claude-design metadata regenerate.
- [ ] **Step 6. Run the L-gates. Commit:** `refactor(design-system): apply the lab API conventions to Progress`.

### Task 5: Lab Avatar

**Context:** spec §3.3 and R139; design file `$SP/step9b-api/Avatar.md` (all of it; §5 lists the test lines).

**Files:**
- Modify in `packages/design-system/src/lab/Avatar/`: `Avatar.tsx`, `AvatarImage.tsx`, `index.ts`, `Avatar.test.tsx`, `Avatar.stories.tsx` (`:26`, `:351`, `:430`, `:526`), `API.md`.
- Modify `packages/design-system/src/lab/FileUpload/FileUploadTrigger.tsx` (`:14`, JSDoc only: `Avatar asChild` + `<button>` instead of `as='button'`).
- Modify `packages/design-system/src/lab/MIGRATION.md`.

**Interfaces (produces):** exactly spec §3.3:
```ts
export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'loading' | 'loaded' | 'error';
export type AvatarStatusChangeReason = 'image-load' | 'image-error';
export interface AvatarStatusChangeDetails { reason: AvatarStatusChangeReason; event?: Event }
export interface AvatarProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;
  size?: AvatarSize;   // 'lg'
  asChild?: boolean;   // false
  onStatusChange?: (status: Exclude<AvatarStatus, 'loading'>, details: AvatarStatusChangeDetails) => void;
}
export interface AvatarImageProps extends ImgHTMLAttributes<HTMLImageElement> { ref?: Ref<HTMLImageElement> }
```
- `index.ts` adds `type AvatarSize`, `type AvatarStatus`, `type AvatarStatusChangeReason`; everything else unchanged.
- `Avatar.tsx`: delete `as`, `AvatarRootProps` and the button-attribute union. The kernel callback is wrapped as `(status, d) => onStatusChange?.(status, { reason: d.reason, event: d.event })`. Role: `props.role ?? (ariaLabel && !asChild && !hasContent ? 'img' : undefined)`. The span root keeps dropping `disabled` / `name` / `value` / `form` read from the untyped rest; under `asChild` they reach the child.
- `AvatarImage.tsx`: drop `Omit<…, 'id'>` and its comment.

- [ ] **Step 1. Write the failing tests** (`Avatar.test.tsx`):
  1. Callback calls (`:135`, `:145`, `:334`): `toHaveBeenLastCalledWith('loaded', expect.objectContaining({ reason: 'image-load' }))`, the same for `error` / `image-error` and the no-`src` case; `details.event` is an `Event` after a dispatched load/error and `undefined` when known at bind.
  2. **Review Focus 4:** `'cancel' in details === false` and `'canceled' in details === false`; a handler that calls `(details as { cancel?: () => void }).cancel?.()` leaves the image visible.
  3. Replace `describe('as="button"')` (and `:492`, `:570-626`, `:649`, `:673`, `:773`, `:862`, `:914`) with `asChild` + `<button type='button'>`: `data-slot="avatar"`, test-id cascade and ref on the button; no `role="img"`; child `disabled` disables it; `onClick` fires; overlay `group-*` classes apply.
  4. A span root drops a cast `disabled` / `name` / `value` / `form`.
  5. Types: `// @ts-expect-error` on `<Avatar as='button'>` and on `<Avatar disabled>`; `Equals<Parameters<NonNullable<AvatarProps['onStatusChange']>>, ['loaded' | 'error', AvatarStatusChangeDetails]>`; `Equals<AvatarStatusChangeReason, 'image-load' | 'image-error'>`; exports list plus `import type { AvatarSize, AvatarStatus, AvatarStatusChangeReason, … } from './index'`.
  6. Nested Slot parity: lab `FileUploadTrigger asChild` → `Avatar asChild` → `<button type='button'>`: the trigger's `data-slot` and `type`, the trigger id and `aria-describedby`, `disabled` from `FileUpload`, the merged ref (`avatarRef.current.focus()` works), `aria-busy`, and the `onClick` chain that opens the picker.
  7. `AvatarContent` inside an asChild `<button>`: no role, and the button still matches `has-[>[data-slot=avatar-content]]`.
  8. `AvatarImage id='x'` lands on the `<img>`, and the status still works.
  - Existing `lookParity` cases stay `''`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** move from `as='button'` to `asChild` + `<button type='button'>`, and the handlers to `(status) => …`.
- [ ] **Step 4. `API.md`:** props, exports, the notification-details rule, the role rule, the migration table `avatar-api` B1–B4.
- [ ] **Step 5. `MIGRATION.md`.** Append `## avatar-api (Avatar)` with rows B1–B4 of spec §3.3, including the B1 and B2 rewrite rules in one line each; under "At the swap": DS `AvatarOverlay` JSDoc; fixture `avatar-api/avatar-row.input.tsx` → `.output.tsx` from core-frontend `AvatarRow.tsx` (B1 + B2 + B4), plus report fixtures for dynamic `as`, an imported handler, `as` beside `asChild`.
- [ ] **Step 6. Run the L-gates. Commit:** `refactor(design-system): apply the lab API conventions to Avatar`.

### Task 6: Lab HoverCard

**Context:** spec §3.5 and R141; design file `$SP/step9b-api/HoverCard.md` (all of it; §5 lists the test lines).

**Files:**
- Create `packages/design-system/src/lab/HoverCard/HoverCardContentRefContext.ts` (moved out of `HoverCard.tsx`; not exported from `index.ts`).
- Modify in `packages/design-system/src/lab/HoverCard/`: `HoverCard.tsx`, `HoverCardContent.tsx` (import the context from the new file), `HoverCardTrigger.tsx`, `index.ts`, `HoverCard.test.tsx`, `HoverCard.stories.tsx` if a handler changes, `API.md`.
- Modify `packages/design-system/src/lab/MIGRATION.md`.

**Interfaces (produces):** exactly spec §3.5:
```ts
export type HoverCardOpenChangeReason = 'pointer' | 'focus' | 'escape' | 'outside-press';
export type HoverCardOpenChangeDetails = ChangeDetails<HoverCardOpenChangeReason>;
export interface HoverCardProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: HoverCardOpenChangeDetails) => void;
}
export interface HoverCardTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'value'>, TestableProps {
  children: ReactElement;
  value?: string;
}
```
- `HoverCard.tsx`: forward `defaultOpen` to `HoverCardRoot`. The named `handleOpenChange(next, details)`:
  ```ts
  onOpenChange?.(next, details); // the kernel object itself: cancel()/canceled stay live
  if (details.canceled) return;
  // then the existing reopenFrom logic (reads details.reopen)
  ```
  The prop-typed handler reaches `HoverCardRoot` through one typed cast (the kernel union also has `'imperative'`).
- `HoverCardTrigger.tsx`: the props above; delete the `value as string | undefined` cast.
- `index.ts`: add `type HoverCardOpenChangeDetails`, `type HoverCardOpenChangeReason`.

- [ ] **Step 1. Write the failing tests** (`HoverCard.test.tsx`):
  - parity block (`:1004-1028`) becomes "keeps the DS props…": `Equals<Parameters<NonNullable<HoverCardProps['onOpenChange']>>, [boolean, HoverCardOpenChangeDetails]>`; `Equals<HoverCardOpenChangeReason, 'pointer' | 'focus' | 'escape' | 'outside-press'>`; a DS `(open: boolean) => void` is still assignable; `Exclude<keyof HoverCardProps, keyof DsHoverCardProps>` is `'defaultOpen'`; trigger key-set pins unchanged except `Equals<HoverCardTriggerProps['value'], string | undefined>`;
  - `defaultOpen` mounts the content with no hover; a pointer leave plus 300 ms unmounts it with `onOpenChange(false, expect.objectContaining({ reason: 'pointer' }))`;
  - reasons: hover open `'pointer'`, focus `'focus'`, Escape `'escape'`, outside press `'outside-press'`; no public path reports `'imperative'`;
  - **Review Focus 1:** `details.cancel()` on open keeps the card unmounted; on Escape keeps it open;
  - **Review Focus 2:** open, leave, advance past 300 ms so the exit plays, re-hover with a consumer that cancels `open: true` → no `animate-none!` on the content, `el.animate` not called, content unmounts at `animationend`;
  - H1 (`:741`) still `not.toHaveBeenCalled()`; analytics and testid suites unchanged; existing `lookParity` cases `''`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. `API.md`:** replace the Props block; add `defaultOpen`, the details argument and the veto note to the Migration table (`hover-card-api` rows 1–4).
- [ ] **Step 4. `MIGRATION.md`.** Append `## hover-card-api (HoverCard)` with rows 1–4 of spec §3.5 (agentic-console 2 files, unaffected); under "At the swap": `packages/claude-design/src/docs/consuming.ts:4` moves HoverCard from `CONTROLLED_OPEN` to `DEFAULT_OPEN`; keep `components/HoverCard/HoverCardContext.ts` through the swap (both `AvatarName` files read it); the DS story `HoverCard.stories.tsx:491-492` `ids`.
- [ ] **Step 5. Run the L-gates. Commit:** `refactor(design-system): apply the lab API conventions to HoverCard`.

### Task 7: Lab Pagination

**Context:** spec §3.1 and R137; design file `$SP/step9b-api/Pagination.md` (all of it). Needs Task 1.

**Files:**
- Create `packages/design-system/src/lab/Pagination/useClientPagination.ts`.
- Modify in `packages/design-system/src/lab/Pagination/`: `Pagination.tsx`, `PaginationList.tsx`, `PaginationEllipsis.tsx`, `PaginationPageSize.tsx`, `index.ts`, `Pagination.test.tsx` (43 `count=`), `Pagination.stories.tsx` (`:238-251`), `API.md`.
- Modify `packages/design-system/src/lab/MIGRATION.md`.

**Interfaces (produces):** exactly spec §3.1:
```ts
export type PaginationPageChangeReason = 'item-press' | 'previous-press' | 'next-press' | 'page-size-reset';
export type PaginationPageSizeChangeReason = 'item-press';
export type PaginationPageChangeDetails = ChangeDetails<PaginationPageChangeReason> & { pageSize: number };
export type PaginationPageSizeChangeDetails = ChangeDetails<PaginationPageSizeChangeReason>;
export type PaginationSize = 'medium' | 'small';
export type PaginationAlign = 'left' | 'center' | 'right';
export type PaginationPage = { type: 'page'; value: number } | { type: 'ellipsis' };
// PaginationProps: spec §3.1 block verbatim (total, page, defaultPage, pageSize, defaultPageSize,
// siblingCount, boundaryCount, onPageChange(page, details), onPageSizeChange(pageSize, details),
// size, align, 'aria-label', className, children, ref; extends Omit<ComponentProps<'nav'>, …>)

export const useClientPagination: <T>(data: T[], initialPageSize?: number /* 10 */) => {
  total: number; page: number; pageSize: number; pageData: T[];
  onPageChange: (page: number, details: PaginationPageChangeDetails) => void;
  onPageSizeChange: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
};
```
- `Pagination.tsx`: `total` → kernel `total`; `onPageChange` / `onPageSizeChange` pass straight to `PaginationRoot` through one typed cast each (the adapters and the `DsPagination…` aliases go). Types move into the lab (no `Ds*` imports in public names).
- `PaginationPageSize.tsx`: props `options: number[]`, `label?` (`'Rows per page'`), `className?`, `data-testid?`, rest `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className' | 'value' | 'defaultValue' | 'onChange'>` and `ref?: Ref<HTMLButtonElement>`; rest and `ref` spread onto `SelectButton` after its defaults `size='medium' aria-label={label}`; the Select change handler is `(value, details) => api?.setPageSize(Number(value), 'item-press', details.event)`.
- `PaginationList.tsx`: props add `Omit<HTMLAttributes<HTMLUListElement>, 'children'>`; rest spread onto the list part; ellipsis key stays `ellipsis-${index}`.
- `PaginationEllipsis.tsx`: `HTMLAttributes<HTMLDivElement> & { ref? }`, no `index`.
- `useClientPagination.ts`: page = `min(requested, max(1, ceil(total / pageSize)))`; a size change resets to page 1.
- `index.ts`: export the lab `useClientPagination`, the four details/reason types, `PaginationSize`, `PaginationAlign`, `PaginationPage` and every `…Props`; drop `usePaginationSizeContext` (parts keep using it internally).

- [ ] **Step 1. Write the failing tests** (`Pagination.test.tsx`):
  - rename every `count=` to `total=`;
  - `onPageChange` called as `(page, expect.objectContaining({ pageSize, reason }))` for item (`'item-press'`), previous (`'previous-press'`) and next (`'next-press'`) presses, with `event` defined; never on mount;
  - **Review Focus 1:** uncontrolled, a consumer `cancel()` keeps the page and `aria-current` does not move;
  - **Review Focus 5:** controlled page 12 of 120, pick 50 in `PaginationPageSize` → `onPageSizeChange(50, expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }))`, then exactly one `onPageChange(1, expect.objectContaining({ pageSize: 50, reason: 'page-size-reset' }))`; a consumer cancelling the reset leaves page 12;
  - `PaginationPageSize`: `data-analytics-id` and `ref` on the `role="combobox"`; `className` on the wrapper; `{id}--page-size` unchanged;
  - `PaginationList`: `data-analytics-id` and `aria-*` on the `ul`;
  - `PaginationEllipsis`: keep the no-`index` attribute test (`:302`); add `// @ts-expect-error` on `<PaginationEllipsis index={0} />`;
  - lab `useClientPagination` (via `renderHook`): returns `total`; `onPageChange(3, details)` slices page 3; `onPageSizeChange` resets to page 1; a shrinking `data` clamps the page; `<Pagination {...pagination} />` type-checks;
  - exports: `usePaginationSizeContext` absent; `import type { …every exported type… } from './index'`;
  - types: `Equals<PaginationPageChangeReason, 'item-press' | 'previous-press' | 'next-press' | 'page-size-reset'>`, `Equals<PaginationPageSizeChangeReason, 'item-press'>`, `Equals<Parameters<NonNullable<PaginationProps['onPageChange']>>, [number, PaginationPageChangeDetails]>`, `Equals<Extract<keyof PaginationProps, 'count' | 'type' | 'getPageUrl'>, never>`;
  - unchanged: O2–O5 parity tests, O6/O7 tests, `lookParity` cases `''`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** (`:238-251`): named handlers `(page: number) => setPage(page)` and `(size: number) => setPageSize(size)`; `count=` → `total=`.
- [ ] **Step 4. `API.md`:** rewrite Props and Migration to spec §3.1 (`pagination-api` #1–#9).
- [ ] **Step 5. `MIGRATION.md`.** Append `## pagination-api (Pagination)` with rows #1–#9 of spec §3.1 (3 call sites ×2, all codemod-able; the `nextPage` non-shadowing rule); under "At the swap": `Pagination.figma.ts:25` `count={120}` → `total={120}`; `Table.stories.tsx:357` and `attack-events.stories.tsx` (spreads, no change needed); fixtures: the 3 real consumer shapes, a shadowed outer `page`, a named handler (report), `type='button'` deletion, the `index` drop.
- [ ] **Step 6. Run the L-gates. Commit:** `refactor(design-system): apply the lab API conventions to Pagination`.

### Task 8: Lab Stepper

**Context:** spec §3.2 and R138; design file `$SP/step9b-api/Stepper.md` (all of it; §5 lists the test lines). Needs Task 2.

**Files:**
- Rename `packages/design-system/src/lab/Stepper/StepperPrevTrigger.tsx` → `StepperPrevious.tsx` and `StepperNextTrigger.tsx` → `StepperNext.tsx` (`git mv`).
- Modify in `packages/design-system/src/lab/Stepper/`: `Stepper.tsx`, `useStepper.ts`, `StepperContext.ts`, `StepperTrigger.tsx`, `index.ts`, `Stepper.test.tsx`, `Stepper.stories.tsx` (handlers `:233`, `:328`, `:492`; parameters text `:38`), `API.md`.
- Modify `packages/design-system/src/lab/primitives/Stepper.stories.tsx` if it still names the lab parts.
- Modify `packages/design-system/src/lab/MIGRATION.md`.

**Interfaces (produces):** exactly spec §3.2:
```ts
export type StepperStepChangeReason = 'item-press' | 'previous-press' | 'next-press';
export type StepperStepChangeDetails = ChangeDetails<StepperStepChangeReason>;
// StepperProps: count (required), step?, defaultStep? (0), onStepChange?: (step: number, details: StepperStepChangeDetails) => void,
// statusLabels?, id?, data-testid?, ref?: Ref<HTMLDivElement>, children, rest Omit<ComponentPropsWithoutRef<'div'>, 'children'>
// StepperPreviousProps / StepperNextProps: the old Prev/Next trigger props (asChild?, children, button attrs)
```
- `index.ts` exports exactly: `Stepper`, `StepperList`, `StepperItem`, `StepperTrigger`, `StepperIndicator`, `StepperTitle`, `StepperDescription`, `StepperSeparator`, `StepperContent`, `StepperPrevious`, `StepperNext`; every `…Props` of those; `StepperStepChangeDetails`, `StepperStepChangeReason`; `StepperItemStatus`, `StepperVisualStatus`, `StepperStatusLabels` (re-exported from the DS `types`). Nothing else.
- `Stepper.tsx`: pass the kernel `(step, details)` through (one typed cast); delete the `{ step, reason }` adapter (`:96-97`), the `ids` branch of `StepperRootImpl`, `StepperRootProvider` and its props. Root `id` (else `useId()`) seeds `${id}:trigger:${i}` / `${id}:content:${i}`.
- `useStepper.ts`: only the guards (clamp and the DS warnings). `useStepper`, `StepperIds`, `StepperItemState`, `UseStepper*` go.
- `StepperContext.ts`: internal only; drop `useStepperContext`, `listId` and the `ids` lookups.
- `StepperPrevious` / `StepperNext`: kernel `StepperPrevious` / `StepperNext` parts; test-id slots `'previous'` / `'next'`.
- `StepperTrigger.tsx`: the dev warning for a consumer `id` reads "set the root `id`; the trigger ids derive from it".

- [ ] **Step 1. Write the failing tests** (`Stepper.test.tsx`):
  - callbacks: `toHaveBeenLastCalledWith(n, expect.objectContaining({ reason }))`; fix `:234` (`(step) => setStep(step)`), `:680` (`([s]) => s`), `:663` (`'previous-press'`);
  - delete `describe('Stepper — hooks')` (`:957+`); its "never past the last step" case moves to a controlled root (a `step` past the end is clamped, `onStepChange` never reports `count`);
  - delete the `ids` cases (`:1366-1393`); add: root `id='flow'` gives `flow:trigger:i` / `flow:content:i` and a matching `aria-labelledby`; a `StepperList id` lands; the trigger-id warning names the root `id`;
  - rename every `StepperPrevTrigger` / `StepperNextTrigger` and the test ids `--prev-trigger` / `--next-trigger` → `--previous` / `--next`; the look-parity map keys (`:1790-1791`) → `stepper-previous` / `stepper-next`, with the `aliases` from Global Constraints so DS pairing stays `''`;
  - public API block (`:1856+`): `Equals<Pick<StepperProps, K>, Pick<DsStepperProps, K>>` for `K = Exclude<keyof DsStepperProps, 'ids' | 'onStepChange'>`; `Equals<Parameters<NonNullable<StepperProps['onStepChange']>>, [number, StepperStepChangeDetails]>`; `Equals<StepperStepChangeReason, 'item-press' | 'previous-press' | 'next-press'>`; the runtime export list equals the list above, so `StepperRootProvider`, `useStepper`, `useStepperContext`, `useStepperItemContext`, `StepperPrevTrigger`, `StepperNextTrigger` are absent;
  - **Review Focus 1:** uncontrolled `details.cancel()` keeps the step and `aria-current`; controlled `cancel()` changes nothing;
  - `details.event` is the click event; `onStepChange={setStep}` drives a controlled root;
  - `StepperTrigger disabled` stays natively disabled and fires nothing;
  - analytics attributes land on `StepperPrevious` / `StepperNext`, plain and `asChild`;
  - unchanged: Q1 (count shrink) and Q2 (`type="submit"` child stays `button`).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories** follow the renames and the `(step) => …` handlers.
- [ ] **Step 4. `API.md`:** rewrite to spec §3.2; drop the old Migration table and the D4 note; add the `stepper-api` table B1–B5.
- [ ] **Step 5. `MIGRATION.md`.** Append `## stepper-api (Stepper)` with rows B1, B1t, B2–B5 of spec §3.2 (2 distinct call sites ×7 files, both automatic); under "At the swap": DS `Stepper.e2e.ts`, `Stepper.testid.test.tsx`, `Stepper.analytics.test.tsx`, `Stepper.a11y.test.tsx:228` (`ids.triggerId` → root `id`); `guidelines/patterns/create-edit-forms.{stories.tsx,md,e2e.ts:103}` (`--next-trigger` → `--next`); `guidelines/templates/rule-editor.stories.tsx`; `src/index.ts:989-992`.
- [ ] **Step 6. Run the L-gates.** Then `grep -rn 'PrevTrigger\|NextTrigger\|prev-trigger\|next-trigger\|prev-press' packages/design-system/src/lab` prints only the `aliases` / DS-pairing lines and `MIGRATION.md` / `API.md` before-columns. **Commit:** `refactor(design-system): apply the lab API conventions to Stepper`.

### Task 9: Lab OTPInput

**Context:** spec §3.6 and R142; design file `$SP/step9b-api/InputOTP.md` (all of it; "Test changes" lists the lines, "Migration recipes" the core-auth rewrites). Needs Task 3.

**Files:**
- Modify in `packages/design-system/src/lab/InputOTP/`: `OTPInput.tsx`, `index.ts`, `OTPInput.test.tsx`, `OTPInput.stories.tsx` (`:11-13`, `:24-30`, `:141`), `API.md`, `ANALYTICS_GAPS.md` (Workaround line).
- Modify `packages/design-system/src/lab/MIGRATION.md`.

**Interfaces (produces):** exactly spec §3.6 (the `OTPInputValueChangeReason`, `OTPInputValueChangeDetails`, `OTPInputValueCommitReason`, `OTPInputValueCommitDetails`, `OTPInputValueInvalidDetails`, `OTPInputTranslations` types, the `OwnKeys` list and `OTPInputProps` block, copied verbatim; property syntax throughout).
- `index.ts` exports `OTPInput` and the types `OTPInputProps`, `OTPInputValueChangeReason`, `OTPInputValueChangeDetails`, `OTPInputValueCommitReason`, `OTPInputValueCommitDetails`, `OTPInputValueInvalidDetails`, `OTPInputTranslations`.
- Adapter: `value?.split('')` and `defaultValue?.split('')` into the kernel (never `Array.from`); kernel `onValueChange(cells, d)` → `onValueChange?.(d.valueAsString, d)` with `d` passed through unchanged (one typed cast); kernel `onValueCommit(cells, { valueAsString, reason, event })` → `onValueCommit?.(valueAsString, { reason, event })`; kernel `onValueInvalid(value, { index, event })` passes through; `invalid ?? field?.invalid`; `error` removed.

- [ ] **Step 1. Write the failing tests** (`OTPInput.test.tsx`):
  - fixtures `defaultValue: ['A','B']` / `value={['1','2']}` → strings (`:320`, `:360`, `:370`);
  - `:332-344`: `onValueChange` calls are `['A', objectContaining({ reason: 'input-change' })]` then `['AB', …]`; `onValueCommit('AB', objectContaining({ reason: 'input-change' }))`;
  - **Review Focus 1:** `details.cancel()` keeps the code, uncontrolled and controlled cells unchanged;
  - **Review Focus 3:** controlled `value='12'` with a handler that refuses: after typing, every cell's DOM value equals the parent's; the parent setting `value='123456'` fires `onValueCommit('123456', { reason: 'imperative' })` with no `event`; a paste fill reports `'paste'`;
  - **Review Focus 4:** commit details have no `cancel` / `canceled`;
  - `:347-353`: `onValueInvalid('A', objectContaining({ index: 0, event: expect.any(Event) }))`;
  - `:380-431`: `error` → `invalid` (`META` args, and "own `invalid={false}` wins over an invalid Field");
  - `:480-500` becomes a breaking-change type test: `Equals<Extract<keyof OTPInputProps, 'error' | 'onValueComplete' | 'asChild' | 'ids' | 'dir'>, never>`; `Equals<OTPInputProps['value'], string | undefined>`; `Equals<Parameters<NonNullable<OTPInputProps['onValueChange']>>[0], string>`; `Equals<OTPInputValueChangeReason, 'input-change' | 'paste'>`; `Equals<OTPInputValueCommitReason, 'input-change' | 'paste' | 'imperative'>`; exports test and `import type` list;
  - existing `lookParity` cases `''`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** description (`:11-13`); args `error` → `invalid`, `onValueComplete` → `onValueCommit` (`:24-30`); the controlled handler (`:141`) `(value: string) => setValue(value)`.
- [ ] **Step 4. `API.md` and `ANALYTICS_GAPS.md`.** `API.md`: props, exports, the `otp-input-api` table B1–B8, O1/O2/O4 behavior notes. `ANALYTICS_GAPS.md` Workaround: `details.reason` (`'input-change'` / `'paste'`), `details.event` (a `KeyboardEvent` key or an `InputEvent` `inputType`) for Backspace vs Delete, and `onValueCommit` for a finished code.
- [ ] **Step 5. `MIGRATION.md`.** Append `## otp-input-api (OTPInput)` with rows B1–B8 of spec §3.6 (2 core-auth sites + 1 mock), one line noting the manual recipes live in the spec's design input `InputOTP.md` "Migration recipes" and go into the migration's report text; under "At the swap": `components/InputOTP/OTPInput.stories.tsx` args; `guidelines/patterns/auth-page.stories.tsx:471` (named handler) and `auth-page.md:59` ("set `invalid` on the `Field` and add a `FieldError`"); fixtures per B-row (array literal default, inline `valueAsString` arrow rewritten, inline `.value` arrow reported, named handler reported, `error={false}` deleted, `error={x}` renamed, `onValueComplete` renamed, `vi.mock` reported).
- [ ] **Step 6. Run the L-gates. Commit:** `refactor(design-system): apply the lab API conventions to OTPInput`.

### Task 10: Lab README and final gates

**Context:** spec §1, §5, §7; every `API.md` touched in Tasks 4–9; `packages/design-system/src/lab/MIGRATION.md`.

**Files:**
- Modify `packages/design-system/src/lab/README.md`.
- Modify `packages/design-system/src/lab/noArk.test.ts` only if it names a renamed file (`StepperPrevTrigger.tsx`, `StepperNextTrigger.tsx`).

**Interfaces (produces):**
- The "Differs" Callbacks bullet: replace "Step 9 twins keep the DS callback shapes (R115); earlier twins keep `(value, details)` until the swap…" with: every twin uses `(value, details)` per `API_CONVENTIONS.md`; the step 9 twins' DS-shape callbacks were decided in step 9b (R132), and each break is in `MIGRATION.md`.
- The "Step 9 twins" bullet: "Each has the DS export names, parts, props, defaults and callback shapes (R115), so the swap is an import change" becomes "Each has the step 9b API (`API_CONVENTIONS.md`); its breaks against DS are listed in `MIGRATION.md`". Per-widget sub-bullets: Stepper's Prev/Next are `StepperPrevious` / `StepperNext`; Progress uses `showValue` and the `progress-value` slot; nothing else in the sub-bullets changes.
- The "Each `API.md` carries its migration table" sentence also names `MIGRATION.md` as the cross-component ledger.
- The backlog: one line "Older twins' convention gaps: step 9b spec §6 (F1–F13)".

- [ ] **Step 1. Edit the README.** `grep -n 'R115\|import change' packages/design-system/src/lab/README.md` shows no line that still claims DS-equal APIs for the step 9 twins.
- [ ] **Step 2. Run the K-gates and the L-gates on the whole tree**, and the untouched-files diff (prints nothing). `grep -rn 'PrevTrigger\|onValueComplete\|showLabel\|usePaginationSizeContext' packages/design-system/src/lab packages/behaviors/src` prints only test pins, `aliases`, `API.md` / `MIGRATION.md` before-columns and the internal `usePaginationSizeContext` use.
- [ ] **Step 3. Commit:** `docs(design-system): point the lab README at the step 9b API conventions`.
