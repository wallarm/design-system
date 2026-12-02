# Behaviors Lab step 13 (older twins meet `API_CONVENTIONS.md`): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** bring the 22 twins built before step 9b to `packages/design-system/src/lab/API_CONVENTIONS.md`.
- Their public APIs change only. Behavior and look stay 1:1 with DS.
- The kernel reason vocabulary loses its synonyms.
- Every break is a row in its `<component>-api` section of `packages/design-system/src/lab/MIGRATION.md`.
- At the end, the conventions backlog is closed and a conformance test keeps it closed.
- The DS components are not touched.

**Architecture:**
- **Kernel first** (Tasks 1–2): a shared `changeDetails` export, the reason renames, and the `imperative`-for-user-action fixes. Lab types narrow kernel unions, so these land before the component tasks.
- **One task per component group** (Tasks 3–15). Each task covers the kernel option it needs (group form props, the NumberInput value model, the fileInput `form`), the lab types, the tests, `API.md`, its `MIGRATION.md` section and its stories.
- **Final task** (16): `API_CONVENTIONS.md`, the README and `lab/conventions.test.ts`.
- **Order (R200):** run Tasks 0, 1 and 2 in order. Tasks 3–15 are independent of each other once 1–2 are in, with three exceptions: Task 9 runs after Task 8 (both edit `Select/index.ts`); Task 8 runs after Tasks 6 and 7 (it deletes the shared "Existing lab overlays" section); Task 13 runs after Tasks 9 and 11 (it edits the `error=` lines in `Select/SelectSearchInput.tsx` and `Slider/SliderInput.tsx`, which Tasks 9 and 11 leave alone). Task 16 runs last. Each task ends with green gates and its own commit.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom.

**Spec (binding):** `docs/superpowers/specs/2026-12-02-behaviors-lab-step13-conventions-design.md`.
- Use §3 for the target APIs, §4 for the break tables, which are copied into `MIGRATION.md` verbatim, and §7 for rulings R200–R220.
- The header corrections override the recon.
- Earlier rulings (R56, R67, R71, R73, R74, R97, R132–R199) come from the step 1–12 specs in the same folder.
- `packages/design-system/src/lab/API_CONVENTIONS.md` is binding (R133).
- The **Interfaces** blocks below override spec §3 where they differ.

**Recon:** `$RECON/violations.md`, where `$RECON` is `docs/superpowers/specs/2026-12-02-behaviors-lab-step13-recon` (copied into the repo by Task 0).
- `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. The original is `$SP/step13-recon/violations.md`.
- Row ids (A1, X3, SEL4, …) refer to it.
- Line numbers are against commit `a713e5c1`. If a line has moved, find it by its code. Its `API.md` line numbers are stale: find each row by its text.

**Paths:** `$L` = `packages/design-system/src/lab`, `$B` = `packages/behaviors/src`, `$DS` = `packages/design-system/src/components` (read only).

**Ledger:** `.superpowers/sdd/2026-12-02-behaviors-lab-step13-conventions/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test or docs only. The header is at most 100 characters, for example `refactor(design-system): key the lab Checkbox and Switch details types`. The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
  - When the code disagrees with the recon, say so in the body (R218).
- **Untouched files.**
  - No diff under `$DS/**` or `packages/design-system/src/theme/**`: `git diff --stat a713e5c1 -- packages/design-system/src/components packages/design-system/src/theme` must print nothing.
  - Also untouched (swap-time): `packages/migrator`, `packages/claude-design`, `packages/gen-ui`, `packages/mcp`, `src/guidelines/**`, `*.figma.ts`, `packages/design-system/src/index.ts`, `packages/design-system/package.json`, `src/patternBaseline.test.tsx` and its snapshot.
- **No Ark, no Zag source, no new dependencies.**
  - `lab/noArk.test.ts` stays green.
  - DS files are imported by file path only, and only if they are Ark-free.
  - Zag connect files may be **read** for exact attributes (R213), never imported or copied.
- **No behavior change.**
  - Every existing test that asserts DOM, ARIA, keys, pointer, timing, focus, formatting or look passes, with only renamed identifiers or reason strings edited.
  - A test edit that changes an expected value other than a name or a reason is a red flag. Stop and report it to the controller.
  - Restored DS props (CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form`, `keepMounted`) are pinned against the DS component in jsdom (R213, R207). Only props the DS component really has are restored: CheckboxGroup `required` / `form` and SegmentedControl `invalid` / `required` / `readOnly` / `form` have no DS oracle and are deferred (R213, R214).
- **Conventions.**
  - Callback props use property syntax.
  - Cancelable details are the kernel object passed through as is, never spread. Notification details are a fresh `{ reason, event?, …extra }`.
  - Each public reason union is exactly what its public senders send. Narrow it with **one typed cast per callback** at the lab boundary, as Popover does (`Popover/Popover.tsx:8-15`):
    ```ts
    export type XOpenChangeReason = Exclude<KernelReason, 'imperative'>;
    export type XOpenChangeDetails = ChangeDetails<XOpenChangeReason>;
    type KernelOpenChange = (open: boolean, details: ChangeDetails<KernelReason>) => void;
    // … <Root onOpenChange={onOpenChange as KernelOpenChange | undefined} />
    ```
  - Each public reason union is built from its senders: grep every call that reaches the callback (`setValue(`, `setOpen(`, `highlight(`, `change(`, …) and list the words they pass. Never type a public union as `Exclude<…, 'imperative'>` without that grep: an `imperative` that a user path still sends must get a real word first (Task 2), not a cast that hides it.
  - Every renamed type and every new reason union is pinned with `Equals` from `$L/testing/typeEquals.ts` (lab) or `$B/testing/typeEquals.ts` (kernel, created in Task 1). Every removed prop is pinned with `// @ts-expect-error` on a JSX use, or with `Equals<Extract<keyof P, 'x'>, never>`.
- **Old-name gates scan non-test code only.** Every "the old-name grep prints nothing" gate in this plan runs with `--include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx'`. History rows in `.md` files may name old types: the `API.md` today → lab tables (R217), `MIGRATION.md` before → after rows and the `API_CONVENTIONS.md` violation tables (until Task 16 rewrites them). Test files are excluded because the old-name `@ts-expect-error` import pins name the old types on purpose; any other test use of a removed name fails the typecheck, which covers them.
- **`MIGRATION.md` placement.** Each "add section `<id>`" inserts `## <id> (<Component>)` immediately **before** `## At the swap (DS-internal edits)`, in task order. Copy the rows from spec §4 with the header `| id | Before → after | Codemod | Consumer uses |` and ids `` `<id>` #n ``. Rows that run a shared transform say so in the Codemod cell ("transform `error-to-invalid`: …", R201). End the section with a "Not breaking:" paragraph. The "At the swap" bullets from spec §4 are appended to the end of the `## At the swap (DS-internal edits)` section (not to the component section), each prefixed `<id>: …`.
- **`API.md`.**
  - Rename the heading `## Migration (today → lab)` to `` ## Migration (`MIGRATION.md` → `<id>`) `` (R217).
  - Update each row to the new names.
  - Fix stale rows named in the task.
  - In every code block and prose line, rename the old type and prop names. The grep in the task's gate must find none.
- **Stories.**
  - Stories change only where an old name appears.
  - No wrapper components, and no inline arrow callbacks in JSX (handlers are named before `return`). Overlays start closed.
  - A lab story that feeds the same args to the DS half maps `invalid` → `error` for DS, as `$L/InputOTP/OTPInput.stories.tsx:40-64` does.
- **Tests.**
  - Rstest only. Locate by `data-testid`; `getByRole` is fine. Never use `data-slot`, `data-scope` or `data-part`.
  - Each fix (X3, R206, R207, R213, R216) gets a test that **fails without it**. Run it red first and note that in the ledger.
  - Restore mocks in `afterEach`.
- **K-gates (kernel).** Run from the repo root unless shown. `pnpm test` is watch mode; do not use it.
  - `cd packages/behaviors && npx rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, 0 bailouts
  - `pnpm exec biome check <changed files>`
  - `pnpm --filter @wallarm-org/behaviors build` (DS resolves `@wallarm-org/behaviors` types through `dist`)
- **L-gates (lab).**
  - `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, no new bailouts (the one in `src/utils/syncLayerZIndex.ts` already exists)
  - `pnpm exec biome check <changed files>` (the 2 warnings in `lab/FileUpload` already exist)
  - the `git diff --stat a713e5c1 -- …components …theme` check above prints nothing
- A task that touches the kernel runs the K-gates, then the L-gates. A lab-only task runs the L-gates.

## Review Focus

1. **No behavior drift.** Diffs in existing test files touch only identifiers and reason strings. Any changed expectation other than those is justified by a named ruling (R206, R207, R213, R216). Pinned in every task.
2. **Exact reason unions (R202, R203).**
   - Every public union lists only words a public sender sends, built from a grep of its senders (never `Exclude<…, 'imperative'>` alone). `imperative` is gone from every older twin's union, except `CanvasViewportChangeReason`, whose sender is the mount auto-fit (R222).
   - The kernel has no synonyms left. The **synonym gate** is two greps over code (tests included), both printing nothing:
     ```sh
     grep -rnE "(reason|Reason)[^;]*'(item-select|clear|apply|cancel|key|escape-key|remove|rangeOverflow|rangeUnderflow)'" packages/behaviors/src packages/design-system/src/lab --include='*.ts' --include='*.tsx'
     grep -rnE "item-select|escape-key|rangeOverflow|rangeUnderflow" packages/behaviors/src packages/design-system/src/lab --include='*.ts' --include='*.tsx'
     ```
     The first is scoped to reason positions, so the native `'cancel'` event (`fileInputPrimitive.ts:193,204`), `{ type: 'cancel' }` (`behaviors/connect.ts:31,160`, `connect.test.tsx:348`), `Pick<KeyboardEvent, 'key' | …>` (`imageCropperGeometry.ts:207`), `seg('clear')` (`DateRangeInput.test.tsx`) and `data-testid='cancel'` (`Drawer.test.tsx`) are not reason literals and are never renamed. A line it still prints that is not a reason (a multi-line match) is listed in the ledger with why, never renamed to pass. The second catches the unambiguous words anywhere in code (composite strings like `'invalid:rangeOverflow:11'`). `.md` reason quotes are fixed by the component tasks and checked in Task 16.
   - Pinned in Tasks 1, 2 and each component task.
3. **Cancelable vs notification.** Cancelable details pass the kernel object through as is (a spread breaks `cancel()`). `onValueCommit`, `onValueInvalid`, `onFileReject` and `onFocusChange` get fresh objects with no `cancel`. Pinned in Tasks 11, 12 and 14.
4. **NumberInput round-trip (R216).** A controlled `number | null` parent keeps `1.`, `-`, `0.0` and pasted partial text while typing. Display, formatting, clamping, stepping and callback timing are unchanged: `onValueChange` still fires on every accepted text change, including `1` → `1.` where the number does not change. Pinned in Task 12.
5. **Restored DS behavior (R207, R213).** CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form` and `keepMounted` match the DS component in a side-by-side jsdom test. Pinned in Tasks 3, 4 and 5.
6. **Ledger completeness (R201, R217).**
   - Every spec §4 row is in `MIGRATION.md` under its id, and each older `API.md` points to it.
   - The "Existing lab overlays" section is gone.
   - §15 lists ids and transforms separately.
   - Pinned in each task and in Task 16.
7. **Conformance test (R219).** It fails on an unkeyed details name, on an `error?:` prop, and on a method-syntax callback. A self-test plants each one in a temp dir. Pinned in Task 16.

---

### Task 0: Recon into the repo and the gate baseline

**Files:**
- Create `docs/superpowers/specs/2026-12-02-behaviors-lab-step13-recon/violations.md`, an exact copy of `$SP/step13-recon/violations.md` (`cp`, then `cmp` to check).
- Create the ledger `.superpowers/sdd/2026-12-02-behaviors-lab-step13-conventions/progress.md`, with one line per task and the baseline below.

**Steps:**
- [ ] Copy the recon, `git add -f` it together with the spec and this plan.
- [ ] Run the K-gates and the L-gates on `a713e5c1`, and record in the ledger the test counts (behaviors, DS lab) and the bailout and warning counts. Every later task compares against these.
- [ ] Record the output of both synonym-gate greps (Review Focus 2) as the "before" list (on `a713e5c1` the reason-position grep prints 35 lines and the plain grep 38).
- [ ] Record `grep -rnE "^\s*on[A-Z]\w*\?\(" packages/behaviors/src packages/design-system/src/lab --include='*.ts' --include='*.tsx'` (method-syntax callbacks): avatar, fileInput and numberInput primitives, plus `contract/adapterContract.ts` and `tests/togglePrimitive.ts` (exempt, R219).

**Commit:** `docs(behaviors): add the step 13 conventions spec, plan and recon`.

---

### Task 1: Kernel shared `changeDetails` and the reason renames (R202)

**Files:**
- Create `$B/kernel/changeDetails.ts` and `$B/kernel/changeDetails.test.ts`.
- Create `$B/testing/typeEquals.ts`, the same 3-line `Equals` as `$L/testing/typeEquals.ts` (behaviors cannot import the DS one; behaviors `tsc --noEmit` includes test files, so the kernel pins are checked).
- Modify:
  - `$B/index.ts` (export `changeDetails`);
  - `$B/primitives/menu/menuPrimitive.ts`, `$B/primitives/select/selectPrimitive.ts`, `$B/primitives/slider/sliderPrimitive.ts`, `$B/primitives/canvas/canvasPrimitive.ts`, `$B/primitives/fileInput/fileInputPrimitive.ts` and `$B/primitives/numberInput/numberInputPrimitive.ts`;
  - `$B/primitives/menu/Menu.tsx:138-158` (the adapter's `selectDetails()` returns `'item-select'`, and `RadioItemGroupProps.onValueChange` is typed `ChangeDetails<'item-select'>`; the lab DropdownMenuRadioGroup sits on it);
  - `$B/primitives/avatar/avatarPrimitive.ts:11` (method syntax only);
  - their tests: `$B/primitives/menu/Menu.test.tsx` (`:350,354,941`), `$B/primitives/select/Select.test.tsx`, `$B/primitives/slider/Slider.test.tsx`, `$B/primitives/canvas/Canvas.test.tsx`, `$B/primitives/fileInput/FileInput.test.tsx`, `$B/primitives/numberInput/NumberInput.test.tsx` (reason strings at `:273` and the composite log string `'invalid:rangeOverflow:11'` at `:342` → `'invalid:range-overflow:11'`, plus the comments at `:329,336`);
  - lab files that name an old word: `$L/DropdownMenu/DropdownMenuRadioGroup.tsx:6`, `$L/primitives/FileInput.stories.tsx` (method → property options, `remove` → `remove-press`), and every `$L/**` test or story that asserts one (find them with the synonym gate); check the `fileInput` mentions in `$L/README.md` with the same greps.

**Interfaces:**
```ts
// kernel/changeDetails.ts: the body of menuPrimitive.ts:176 (identical to selectPrimitive.ts:301)
export function changeDetails<R extends string>(reason: R, event?: Event): ChangeDetails<R>;
```
- menu: in `MenuReason`, `'item-select'` → `'item-press'`. The item option `onSelect?: (details: ChangeDetails<'item-press'>) => void` (`:142`) and `onSelect?: (value, details: ChangeDetails<'item-press'>)` (`:60`) change with it, and so do the senders at `:395,400`. In the adapter `Menu.tsx`, delete `selectDetails()` and call the shared `changeDetails('item-press')` (the comment there says the helper sits outside the component because React Compiler bails out on object getters; the shared kernel function satisfies that); `RadioItemGroupProps.onValueChange` takes `ChangeDetails<'item-press'>`.
- select:
  - In `SelectReason`, replace `'item-select' | 'apply' | 'cancel' | 'clear'` with `'item-press' | 'action-press' | 'clear-press'`. Senders: `:716,753,754,763,764,768,809,1213,1519`. Doc comments: `:206,208`.
- slider: `SliderReason = 'drag' | 'track-press' | 'step-key' | 'imperative'` (`:18`; senders `:328-329`).
- canvas: `CanvasSelectionReason = 'item-press' | 'escape' | 'lasso' | 'imperative'` (`:33`; sender `:244`).
- fileInput:
  - `FileInputReason = 'picker' | 'drop' | 'remove-press' | 'reset' | 'imperative'` (`:19`; sender `:172`).
  - Its method-syntax options (`onValueChange?(…)`, `onReject?(…)`) become property syntax. The `onReject` signature does not change yet (Task 14).
- avatar: `AvatarOptions.onStatusChange?(status, details): void` becomes `onStatusChange?: (status: 'loaded' | 'error', details: ChangeDetails<AvatarReason>) => void` (method syntax → property syntax; type-compatible with the lab Avatar). After this task the only method-syntax options left are numberInput's (Task 12) and the exempt `contract/` / `tests/` fixtures (R219).
- numberInput: the `onValueInvalid` reason becomes `'range-overflow' | 'range-underflow'` (`:41,307`). Task 12 reshapes the callback; here only the strings change.
- Delete the two private `changeDetails` copies and import the shared one.

**Tests:**
- `changeDetails.test.ts` checks the reason and the event, that `cancel()` sets `canceled`, and that `canceled` is readonly at the type level (`// @ts-expect-error` on assignment).
- In each primitive's existing tests, rename the reason strings only.
- Add a type test per primitive with `Equals` from `$B/testing/typeEquals.ts`: `Equals<MenuReason, …new union…>` and likewise for `SelectReason`, `SliderReason`, `CanvasSelectionReason` and `FileInputReason`.

**Docs:** none here. Each component task documents its reasons (and fixes the quoted old reasons in its `API.md`, for example `Canvas/API.md` `'escape-key'`, `DropdownMenu/API.md` and `Select/API.md` `'item-select'`, `NumberInput/API.md` `'rangeOverflow'`), and Task 16 updates conventions §4.

**Gates:**
- Both synonym-gate greps (Review Focus 2) print nothing.
- Run the K-gates, then the L-gates. The lab still compiles, because its types reference the kernel unions by name. Fix any lab literal the grep found.

**Commit:** `refactor(behaviors): one changeDetails and no reason synonyms in the kernel`.

---

### Task 2: User actions stop reporting `imperative` (R203, R221, R222)

**Files:**
- Modify:
  - `$B/primitives/select/selectPrimitive.ts` (`SelectReason` + `'remove-press'`; `SelectHighlightReason` + `'close'`; the highlight senders `:710,715,746,1168,1199`; `select` callers `:808,1514`);
  - `$L/Select/SelectInputTags.tsx:30-33`;
  - `$B/primitives/slider/sliderPrimitive.ts:273-309`;
  - `$L/Slider/SliderInput.tsx:59`;
  - `$B/behaviors/disclosure.ts:4,63-64`;
  - `$B/behaviors/treeNavigation.ts:64,70,76` (the data-driven Tree's main keyboard path: `treePrimitive.ts:416` `navigation.keydown` → `createTreeNavigation`; `expanded` is the `Disclosure` from `disclosure.ts`, so its type follows the `disclosure` change);
  - `$B/primitives/tree/treePrimitive.ts:503,506` (the JSX-children row fallback);
  - `$B/primitives/menu/menuPrimitive.ts:151-154,394` (checkbox item) and `:506` (close-time highlight clear; `MenuHighlightReason` + `'close'`);
  - `$B/primitives/canvas/canvasPrimitive.ts:155,209,229,269,448,463,469,475` and `$B/behaviors/viewport.ts:18-25` (`CanvasEdgesReason` + `'remove-press'`; `ViewportReason` + `'zoom-press' | 'fit-press'`; `showAll(details?)`);
  - their tests: `$B/primitives/select/Select.test.tsx`, `$B/primitives/slider/Slider.test.tsx`, `$B/behaviors/disclosure.test.ts`, `$B/behaviors/treeNavigation.test.tsx`, `$B/primitives/tree/Tree.test.tsx`, `$B/primitives/menu/Menu.test.tsx`, `$B/primitives/canvas/Canvas.test.tsx`, `$L/Select/Select.test.tsx`, `$L/Slider/Slider.test.tsx`, `$L/Tree/Tree.test.tsx`, `$L/DropdownMenu/DropdownMenu.test.tsx`, `$L/Canvas/Canvas.test.tsx`.

**Step 1: find every user path that sends `imperative`.** Before editing, grep each primitive this task touches for calls that pass no reason (or pass `'imperative'`) and reach a public callback:
```sh
grep -nE "highlight\((null|[a-z]+)\)|highlight\([^,]*, [^)]*'imperative'|setOpen\(false\)|setValue\([^,]*\)|\.open\(key, event\)|\.close\(key, event\)|removeEdge\([^,]*\)|zoomBy\([0-9.]+\)|showAll\(\)" $B/primitives/{select,menu,tree,canvas,slider} $B/behaviors/{treeNavigation,disclosure,viewport}.ts
```
Every hit on a user path gets the word below; every hit left as `imperative` is a real api call with no user event and is listed in the ledger with its sender. The list below is the result on `a713e5c1`; a hit it misses is added the same way and recorded in the commit body (R218).

**Interfaces:**
```ts
// select
type SelectReason = … | 'remove-press' | …;          // SelectInputTag: api.setValue(next, 'remove-press', event.nativeEvent)
type SelectHighlightReason = 'pointer' | 'keyboard' | 'typeahead' | 'filter' | 'close' | 'imperative';
// :1168 (close, in the store subscriber): highlight(null, 'close')
// select(value, event): the content-row / unpickable-branch / picked-branch highlights (:710, :715, :746)
//   pass the word of the press that picked: `event instanceof KeyboardEvent ? 'keyboard' : event ? 'pointer' : 'imperative'`
//   (callers: :808 Enter in data mode → keyboard; :1514 row click → pointer; the api with no event stays imperative)
// :1199 (open-time highlight of the selected row): `keyboard ? 'keyboard' : 'pointer'`
//   (pending is set only by openOn: 'first' / 'last' from trigger keys, 'selected' from the trigger press :1296)
// menu
type MenuHighlightReason = 'pointer' | 'keyboard' | 'typeahead' | 'close' | 'imperative';
// :506 (close, in the store subscriber): highlight(null, 'close')
// slider
type SliderReason = 'drag' | 'track-press' | 'step-key' | 'input-commit' | 'imperative';
setThumbValue(index: number, value: number, reason: 'input-commit' | 'track-press', event?: Event): void;
// markerClick → setThumbValue(nearest, value, 'track-press', event); SliderInput → (index, next, 'input-commit', event)
// set(…, reason, event); end(reason, event)   (was 'imperative' twice)
// disclosure
export type DisclosureReason = 'trigger-press' | 'trigger-key' | 'imperative';
open(item, event?, reason: DisclosureReason = 'imperative'); close(item, event?, reason: DisclosureReason = 'imperative');
// treeNavigation (data-driven Tree, the default path): ArrowRight :64 expanded.open(key, event, 'trigger-key');
//   ArrowLeft :70 expanded.close(key, event, 'trigger-key'); `*` :76 expanded.open(siblings, event, 'trigger-key')
// treePrimitive row fallback (JSX children): :503 / :506 the same 'trigger-key'
// menu checkbox / radio item
onCheckedChange?: (checked: boolean, details: ChangeDetails<'item-press'>) => void;
// :394: onCheckedChange gets its OWN changeDetails('item-press', event); onSelect keeps its own `details`.
//   A shared object would let `cancel()` in onCheckedChange (which cannot veto: the parent owns `checked`)
//   set `canceled`, which select() reads to skip closeChain — a hidden coupling DS never had.
// canvas
export type CanvasEdgesReason = ConnectReason | 'delete-key' | 'remove-press' | 'imperative';
type ViewportReason = 'wheel' | 'drag' | 'pinch' | 'zoom-key' | 'zoom-press' | 'fit-press' | 'focus-in' | 'find-in-page' | 'imperative';
showAll(details: ViewportDetails = { reason: 'imperative' }): boolean;   // passed to viewport.fit
// unlink press :448   api.removeEdge(props.value, { reason: 'remove-press', event })
// zoom-in / zoom-out :463,469   api.viewport.zoomBy(f, undefined, { reason: 'zoom-press', event })
// fit :475            api.showAll({ reason: 'fit-press', event })
// key `1` :229        api.showAll({ reason: 'zoom-key', event })
// mount auto-fit :269 api.showAll()  stays 'imperative': the component's own call with no user event (R222)
```

**Tests:** each of these must fail before its change, and each asserts `details.reason`.
- Select (lab, `Select.test.tsx`): close a tag by its test id `--tag` close button. `onValueChange` gets `details.reason === 'remove-press'`.
- Select highlight (lab): open by pointer with a selected value → `onHighlightChange` gets `'pointer'`; close by Escape after a highlight → `onHighlightChange(null, details)` with `'close'`; click a branch row in a cascade → `'pointer'`, Enter on a content row in data mode → `'keyboard'`.
- DropdownMenu highlight (lab): hover an item, then Escape → `onHighlightChange(null, details)` with `'close'`.
- Slider (lab): commit a SliderInput with Enter. `onValueChange` and the end callback get `'input-commit'`. A mark click gets `'track-press'` on the change that lands the mark (the press before it keeps its own `track-press`).
- Tree (lab, data-driven `items={…}` as in `Tree.test.tsx:1264`, the default non-bubbled path): ArrowRight on a closed branch, ArrowLeft on an open one, and `*` → `onExpandedChange` gets `'trigger-key'` each time. A click still gets `'trigger-press'`.
- Tree (lab, JSX children): ArrowRight / ArrowLeft through the row fallback get `'trigger-key'`.
- disclosure unit test: the default reason stays `'imperative'`.
- Menu (kernel test): a checkbox item press calls `onCheckedChange(next, details)` with `details.reason === 'item-press'` and `details.event` the press event; calling `details.cancel()` there does not stop the menu from closing with `closeOnSelect`.
- Canvas (lab): the unlink button → `onEdgesChange` gets `'remove-press'`; Zoom in / Zoom out → `onViewportChange` gets `'zoom-press'`; Fit → `'fit-press'`; key `1` on a node → `'zoom-key'`; the mount auto-fit still reports `'imperative'`.

**Gates:** K-gates, then L-gates.

**Commit:** `refactor(behaviors): report the user action, not imperative, on every user path`.

---

### Task 3: Checkbox, CheckboxGroup, Switch (`checkbox-api`, `switch-api`; R211, R213)

**Files:**
- Modify:
  - `$B/primitives/checkbox/checkboxPrimitive.ts:185-200` and its test;
  - `$L/Checkbox/{Checkbox.tsx,CheckboxGroup.tsx,index.ts,Checkbox.test.tsx,Checkbox.stories.tsx,API.md}`;
  - `$L/Switch/{Switch.tsx,index.ts,Switch.test.tsx,API.md}`;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
// Checkbox
export type CheckboxCheckedChangeReason = CheckboxReason;            // 'press' | 'reset'
export type CheckboxCheckedChangeDetails = ChangeDetails<CheckboxCheckedChangeReason>;  // was CheckboxChangeDetails
export type CheckboxGroupValueChangeReason = CheckboxGroupReason;    // 'item-press' | 'reset'
export type CheckboxGroupValueChangeDetails = ChangeDetails<CheckboxGroupValueChangeReason>; // was CheckboxGroupChangeDetails
// CheckboxGroupProps adds
readOnly?: boolean;
// kernel CheckboxGroupOptions adds `readOnly`; items read it from the group state.
// No group `required` / `form`: DS CheckboxGroup is Ark `UseCheckboxGroupProps` (defaultValue, value, name,
// onValueChange, disabled, readOnly, invalid, maxSelectedValues), so they have no oracle. Deferred (R213, R214).
// Switch
export type SwitchCheckedChangeReason = SwitchReason;                // 'press' | 'reset'
export type SwitchCheckedChangeDetails = ChangeDetails<SwitchCheckedChangeReason>;      // was SwitchChangeDetails
```

**Behavior (R213):**
- The group `readOnly` logic lives in Ark, not Zag: read `node_modules/.pnpm/@ark-ui+react@5.39.2*/node_modules/@ark-ui/react/dist/components/checkbox/use-checkbox-group.js` (`getItemProps` passes `readOnly` to each item), then the Zag checkbox connect (`node_modules/.pnpm/@zag-js+checkbox@*/…/checkbox.connect.mjs`) for what an item's `readOnly` sets: `data-readonly`, `aria-readonly`, and the press and Space no-op. The DS `CheckboxGroup` (`$DS/Checkbox/CheckboxGroup.tsx`) is the oracle.
- Each lab item ORs its own `readOnly` with the group's (the item's own `readOnly` already works).

**Tests:**
- Type: `Equals` pins for the four new names and the two reason unions. `// @ts-expect-error` on importing `CheckboxChangeDetails`, `CheckboxGroupChangeDetails` and `SwitchChangeDetails` from `./index`, and on `<CheckboxGroup required>` / `<CheckboxGroup form='f'>` (absent, deferred).
- Parity (fails before): render DS `CheckboxGroup readOnly` with two items, and the lab one with the same props and test ids. For each item compare `data-readonly` and `aria-readonly`, and that a click and Space leave the value unchanged.
- The `readOnly` item's focus stays.
- The Switch indicator keeps the test id `{base}--control` (R211): an existing assertion, or a new one.

**Docs:**
- `Checkbox/API.md`: reverse the group "readOnly gone" row (R213); a group `required` / `form` row says "absent in DS and lab; deferred (R214)"; the heading points to `checkbox-api`; rename the types.
- `Switch/API.md`: point to `switch-api`; rename the types.
- `MIGRATION.md`: add the sections `checkbox-api` and `switch-api` (spec §4).

**Stories:** `Checkbox.stories.tsx:11,281` `CheckboxChangeDetails` → `CheckboxCheckedChangeDetails`.

**Gates:**
- `grep -rn --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' "CheckboxChangeDetails\|CheckboxGroupChangeDetails\|SwitchChangeDetails" packages/design-system/src/lab` prints nothing.
- K-gates, then L-gates.

**Commit:** `refactor(design-system): key the lab Checkbox and Switch details and restore group readOnly`.

---

### Task 4: RadioGroup, SegmentedControl (`radio-group-api`, `segmented-control-api`; R204, R213)

**Files:**
- Modify:
  - `$B/primitives/radioGroup/radioGroupPrimitive.ts:10-30` and its test;
  - `$L/RadioGroup/{RadioGroup.tsx,index.ts,RadioGroup.test.tsx,API.md}`;
  - `$L/SegmentedControl/{SegmentedControl.tsx,index.ts,SegmentedControl.test.tsx,API.md}`;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type RadioGroupValueChangeReason = RadioGroupReason;   // 'item-press' | 'list-navigation' | 'reset'
export type RadioGroupValueChangeDetails = ChangeDetails<RadioGroupValueChangeReason>;  // was RadioGroupChangeDetails
// RadioGroupProps adds: readOnly?: boolean; form?: string;   (kernel RadioGroupOptions adds both)
export type SegmentedControlValueChangeReason = RadioGroupReason;
export type SegmentedControlValueChangeDetails = ChangeDetails<SegmentedControlValueChangeReason>; // was SegmentedControlChangeDetails
// SegmentedControlProps: no new props. DS SegmentedControl is HTMLAttributes<div> + value / defaultValue /
//   onChange / fullWidth, with no invalid / required / readOnly / form, so there is no oracle. Deferred (R213, R214).
```

**Behavior (R213):**
- RadioGroup: read the Zag `radio-group` connect for `readOnly` (`data-readonly` on root and items, `aria-readonly`?, click and arrows no-op, focus kept) and `form` (on each input). Ark `RadioGroup.RootProps` has both, so DS `RadioGroup` is the oracle.

**Tests:**
- Type pins and `@ts-expect-error` on the old names, as in Task 3. `@ts-expect-error` on `<SegmentedControl readOnly>` (absent, deferred).
- Parity (fails before): DS vs lab `RadioGroup readOnly form='f'`. Compare the attributes, that a click and ArrowDown keep the value, and the `form` on the inputs.

**Docs:**
- `RadioGroup/API.md`: reverse "readOnly gone, form per item".
- `SegmentedControl/API.md`: a line "`invalid` / `required` / `readOnly` / `form`: absent in DS and lab; deferred (R214)".
- Both headings point to their ids.
- `MIGRATION.md`: add the sections `radio-group-api` and `segmented-control-api`.

**Gates:**
- The old-name grep (`RadioGroupChangeDetails`, `SegmentedControlChangeDetails`; code only) prints nothing.
- K-gates, then L-gates.

**Commit:** `refactor(design-system): key the lab RadioGroup and SegmentedControl details and restore radio form props`.

---

### Task 5: Accordion, Tabs, SegmentedTabs (`accordion-api`, `tabs-api`, `segmented-tabs-api`; R204, R207)

**Files:**
- Modify:
  - `$L/Accordion/{Accordion.tsx,index.ts,Accordion.test.tsx,Accordion.stories.tsx,API.md}`;
  - `$L/Tabs/{Tabs.tsx,TabsContent.tsx,TabsButton.tsx,index.ts,Tabs.test.tsx,Tabs.stories.tsx,API.md}`;
  - `$L/SegmentedTabs/{SegmentedTabs.tsx,SegmentedTabsContent.tsx,SegmentedTabsTriggerButton.tsx,index.ts,SegmentedTabs.test.tsx,API.md}`;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type AccordionValueChangeReason = 'trigger-press';
export type AccordionValueChangeDetails = ChangeDetails<AccordionValueChangeReason>;  // was AccordionChangeDetails
export type TabsValueChangeReason = 'item-press' | 'list-navigation';
export type TabsValueChangeDetails = ChangeDetails<TabsValueChangeReason>;            // was TabsChangeDetails
export type SegmentedTabsValueChangeReason = TabsValueChangeReason;
export type SegmentedTabsValueChangeDetails = TabsValueChangeDetails;                 // was SegmentedTabsChangeDetails
// TabsContentProps (and SegmentedTabsContentProps = TabsContentProps) add:
/** Children mount on the panel's first selection and then stay mounted while hidden (DS `unmountOnExit={false}`). */
keepMounted?: boolean;
// Tabs/index.ts exports `type TabsSize, type TabsVariant` (today declared in Tabs.tsx:21-22 from the DS types, not exported; §13)
// One polymorphism prop per part (§8, R223): Button-derived parts drop DS Button's `as`
export interface TabsButtonProps extends Omit<ButtonBaseProps, 'as'> { … }                     // was ButtonBaseProps
export type SegmentedTabsTriggerButtonProps = Omit<ButtonProps<'span'>, 'children' | 'variant' | 'color' | 'size' | 'tabIndex' | 'as'> & { ref?: Ref<HTMLElement> };
```

**Behavior (R207):** `TabsContent` keeps a `visited` state.
```tsx
const [visited, setVisited] = useState(false);
const shown = selected === value;
if (keepMounted && shown && !visited) setVisited(true);   // render-time update, no effect, no ref
… {props.asChild || shown || (keepMounted && visited) ? children : null}
```
- The panel element is already always rendered and hidden; only the children change.
- Do not pass `keepMounted` to the kernel part.

**Tests:**
- Type pins, including `Equals<TabsSize, …>` / `Equals<TabsVariant, …>` against the DS `components/Tabs/types` unions. `@ts-expect-error` on the old names. `@ts-expect-error` on `<Tabs lazyMount>` and `<Tabs unmountOnExit>`: they stay absent, and this pins it. `@ts-expect-error` on `<TabsButton as='a'>` and `<SegmentedTabsTriggerButton as='a'>`.
- `keepMounted` (fails before):
  - A child with an input in tab A. Type into it, switch to B, switch back: the input value is kept, and the child stays in the DOM (hidden) while B is selected.
  - Without `keepMounted` it unmounts (the existing behavior).
  - Tab B's child is not mounted before its first selection (lazy).
- Parity: render DS `Tabs unmountOnExit={false}` and lab `Tabs` + `TabsContent keepMounted` through the same sequence, and compare whether each child exists after each step.

**Docs:**
- `Tabs/API.md`: the `lazyMount` / `unmountOnExit` row becomes "removed; `unmountOnExit={false}` → `keepMounted` on each content", and "no consumer passes either" is deleted (wrong, recon T3). Add a `keepMounted` prop line.
- `SegmentedTabs/API.md`: the same.
- `Accordion/API.md`: the heading and the types.
- `MIGRATION.md`: add the sections `accordion-api`, `segmented-tabs-api` and `tabs-api` (including their `lazyMount` codemod wording and the `as` rows, spec §4), plus the "At the swap" `tabs-api` bullet.

**Stories:** `Accordion.stories.tsx:11,283` and `Tabs.stories.tsx:17,264` get the new type names.

**Gates:**
- The old-name grep (`AccordionChangeDetails`, `TabsChangeDetails`, `SegmentedTabsChangeDetails`; code only) prints nothing.
- L-gates.

**Commit:** `refactor(design-system): key the lab Accordion and Tabs details and add TabsContent keepMounted`.

---

### Task 6: Tooltip, Popover, OverflowTooltip (`tooltip-api`, `popover-api`, `overflow-tooltip-api`; R220)

**Files:**
- Modify:
  - `$L/Tooltip/{Tooltip.tsx,index.ts,Tooltip.test.tsx,API.md}`;
  - `$L/Popover/{Popover.tsx,index.ts,Popover.test.tsx,API.md}`;
  - `$L/OverflowTooltip/API.md`;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type TooltipOpenChangeReason = Exclude<TooltipReason, 'imperative'>;
export type TooltipOpenChangeDetails = ChangeDetails<TooltipOpenChangeReason>;   // was TooltipChangeDetails
// onOpenChange?: (open: boolean, details: TooltipOpenChangeDetails) => void;  one typed cast to the kernel callback
// Popover: delete `PopoverChangeDetails` (Popover.tsx:12-13) and its index export
```
- The internal `handleOpenChange` keeps the kernel-typed details, because its suppressed branch calls `details.cancel()` on kernel reasons.

**Tests:**
- Type pins for `TooltipOpenChangeReason`, with `imperative` absent: `Equals<Extract<TooltipOpenChangeReason, 'imperative'>, never>`.
- `@ts-expect-error` on `TooltipChangeDetails` and `PopoverChangeDetails`.
- The existing suppressed-tooltip test still shows no `onOpenChange` for the `imperative` close.

**Docs:**
- Update the `API.md` headings and types.
- `MIGRATION.md`:
  - Add the sections `tooltip-api`, `popover-api` and `overflow-tooltip-api`.
  - Move the Popover paragraph and the `parent-close` sentence for Popover and Tooltip from `## Existing lab overlays without a section (…)` into their "Not breaking:" lines.
  - Remove Popover and Tooltip from that heading, leaving `(Select, DropdownMenu)`.

**Gates:** the old-name grep prints nothing; L-gates.

**Commit:** `refactor(design-system): key the lab Tooltip details and drop the Popover alias`.

---

### Task 7: DropdownMenu (`dropdown-menu-api`; R203, R206)

**Files:**
- Modify:
  - `$L/DropdownMenu/{DropdownMenu.tsx,DropdownMenuRadioGroup.tsx,DropdownMenuItem.tsx,DropdownMenuCheckboxItem.tsx,DropdownMenuRadioItem.tsx,DropdownMenuInput.tsx,index.ts,DropdownMenu.test.tsx,DropdownMenu.stories.tsx,API.md}`;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type DropdownMenuOpenChangeReason = Extract<MenuReason, …the words the setOpen senders pass…>;
export type DropdownMenuOpenChangeDetails = ChangeDetails<DropdownMenuOpenChangeReason>;           // was DropdownMenuChangeDetails
export type DropdownMenuHighlightChangeReason = Extract<MenuHighlightReason, 'pointer' | 'keyboard' | 'typeahead' | 'close'>;
export type DropdownMenuHighlightChangeDetails = ChangeDetails<DropdownMenuHighlightChangeReason>; // was DropdownMenuHighlightDetails
export type DropdownMenuRadioGroupValueChangeReason = 'item-press';
export type DropdownMenuRadioGroupValueChangeDetails = ChangeDetails<DropdownMenuRadioGroupValueChangeReason>; // was …RadioGroupChangeDetails
export type DropdownMenuItemSelectDetails = ChangeDetails<'item-press'>;
export type DropdownMenuCheckboxItemCheckedChangeDetails = ChangeDetails<'item-press'>;
// DropdownMenuProps
//   - modal?: boolean                                          (removed)
highlightedValue?: string | null;         // null = controlled, nothing highlighted (R206); passed through, no `?? undefined`
defaultHighlightedValue?: string | null;  // new, passed to the kernel option
// DropdownMenuItemProps / …RadioItemProps / …CheckboxItemProps
onSelect?: (details: DropdownMenuItemSelectDetails) => void;
// DropdownMenuCheckboxItemProps
onCheckedChange?: (checked: boolean, details: DropdownMenuCheckboxItemCheckedChangeDetails) => void;
// index exports (X7): DropdownMenuContentProps, DropdownMenuFooterProps, DropdownMenuGroupProps,
//   DropdownMenuInputProps (add `export` to the interface), DropdownMenuItemContentProps,
//   DropdownMenuItemDescriptionProps, DropdownMenuItemIconProps, DropdownMenuItemIndicatorProps,
//   DropdownMenuItemTextProps, DropdownMenuShortcutProps
//   (a part with no own Props type exports `ComponentProps<typeof Part>` under that name, declared in its file)
```
- Build both unions from the senders, as Task 8 does for Select: grep every `setOpen(` / `closeChain(` and every `highlight(` call in `menuPrimitive.ts` (and the lab DropdownMenu parts), confirm after Task 2 that none on a user path passes no reason or `'imperative'`, and list exactly the words sent. Pin each list with `Equals`. Never `Exclude<…, 'imperative'>`.

**Tests:**
- Type pins. `@ts-expect-error` on `<DropdownMenu modal>` and on the old names.
- R206 (fails before):
  - Render with `highlightedValue={null}` and an `onHighlightChange` spy that does not update state: hovering an item calls the spy with `(value, details)`, but no item gets `data-highlighted`, because the parent stays at `null`.
  - `defaultHighlightedValue='b'` opens with b highlighted.
  - The existing `undefined` cases are unchanged.
- `onSelect` receives `details.reason === 'item-press'` and `details.event`.
- A checkbox item's `onCheckedChange` receives `(next, details)` with `details.reason === 'item-press'` (its own details object, not the `onSelect` one, Task 2).

**Docs:**
- `DropdownMenu/API.md`:
  - The `highlightedValue` line drops "null: uncontrolled".
  - The `modal` row becomes "removed".
  - The heading points to `dropdown-menu-api`.
- `MIGRATION.md`:
  - Add the section `dropdown-menu-api`, with its "Not breaking:" line including the moved `parent-close` sentence.
  - Remove DropdownMenu from the "Existing lab overlays" heading.

**Stories:** `DropdownMenu.stories.tsx:35` drops the "`modal` is kept" text; rename any old type names.

**Gates:** the old-name grep plus `grep -n "modal" $L/DropdownMenu/*.tsx` (only the story text about Ark measurements may remain); L-gates.

**Commit:** `refactor(design-system): key the lab DropdownMenu details, drop modal and make null highlight controlled`.

---

### Task 8: Select root and FilterCascade (`select-api`; R203, R206, R214)

**Files:**
- Modify:
  - `$L/Select/{Select.tsx,index.ts,Select.test.tsx,API.md}`;
  - `$L/Select/SelectButton.tsx:31` (`as` omitted);
  - any `$L/Select/*` part that names `SelectChangeDetails` or `SelectHighlightDetails` (grep);
  - `$L/Select/Select.stories.tsx` if it names them;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type SelectValueChangeReason = Extract<SelectReason,
  'item-press' | 'action-press' | 'clear-press' | 'remove-press' | 'trigger-key' | 'typeahead' | 'content-commit' | 'reset'>;
  // 'trigger-key': closedKey's ArrowRight / ArrowLeft / Home / End on a closed single trigger (selectPrimitive.ts:982-988 via pick → setValue :976)
export type SelectValueChangeDetails = ChangeDetails<SelectValueChangeReason>;
export type SelectOpenChangeReason = Extract<SelectReason,
  'trigger-press' | 'trigger-key' | 'item-press' | 'escape' | 'outside-press' | 'focus-outside' | 'tab'
  | 'arrow-left' | 'action-press' | 'content-commit' | 'parent-close'>;
  // no 'typeahead': openOn is called only with 'trigger-key' (:1009,1013) and 'trigger-press' (:1296)
export type SelectOpenChangeDetails = ChangeDetails<SelectOpenChangeReason>;          // replaces SelectChangeDetails (both callbacks)
export type SelectHighlightChangeReason = Extract<SelectHighlightReason, 'pointer' | 'keyboard' | 'typeahead' | 'filter' | 'close'>;
export type SelectHighlightChangeDetails = ChangeDetails<SelectHighlightChangeReason>; // was SelectHighlightDetails (cancelable)
export type SelectHighlightDetails = ListHighlightDetails;                             // freed name, for onHighlight (R214)
export interface SelectLoadChildrenDetails { signal: AbortSignal }                     // was inline at Select.tsx:104 (§4)
// SelectProps
highlightedValue?: string | null;          // null = controlled none (R206): drop `?? undefined` at Select.tsx:372
defaultHighlightedValue?: string | null;   // new, passed to the kernel
onHighlight?: (value: string | null, details: SelectHighlightDetails) => void;
loadChildren?: (item: T, path: string[], details: SelectLoadChildrenDetails) => Promise<T[]>;
// SelectButtonProps: Omit<ButtonProps, 'variant' | 'color' | 'size' | 'disabled' | 'id' | 'as'> & …  (§8, R223; SelectApply precedent)
// index Props exports (X7): SelectButtonTagValueProps, SelectContentProps, SelectGroupProps,
//   SelectGroupLabelProps, SelectHeaderProps, SelectOptionDescriptionProps, SelectOptionIndicatorProps, SelectOptionTextProps;
//   plus `type SelectLoadChildrenDetails`
```
- The lists above are the result of the sender grep on `a713e5c1` plus Task 2. Re-run it before writing them: every `setValue(` / `setOpen(` / `highlight(` call in `selectPrimitive.ts` and the lab Select parts, keeping only the words actually sent (spec §3.2). After Task 2 no user-path `highlight(` call passes no reason or `'imperative'`. Pin the final lists with `Equals`. Never `Exclude<…, 'imperative'>`.
- Apply and Cancel (R202): Apply calls `setValue` only when a draft exists (`:763`), and `setValue` skips an unchanged value, so an Apply that commits nothing reports only `onOpenChange(false, 'action-press')`, exactly as Cancel. Do not claim otherwise in `API.md`.

**Tests:**
- Type pins. `@ts-expect-error` on `SelectChangeDetails`.
- `Equals<SelectHighlightDetails, ListHighlightDetails>`.
- R206 (fails before): the same three cases as in Task 7, on Select.
- One test per value reason with a public sender asserts it: item press, Apply, clear trigger, tag close (already in Task 2), form reset, and a closed single Select with ArrowRight on the trigger (`details.reason === 'trigger-key'`).
- Apply with no change and Cancel both give only `onOpenChange(false, { reason: 'action-press' })` and no `onValueChange`.
- `@ts-expect-error` on `<SelectButton as='a'>`; `Equals<Parameters<NonNullable<SelectProps['loadChildren']>>[2], SelectLoadChildrenDetails>`.

**Docs:**
- `Select/API.md`:
  - The `highlightedValue` line changes.
  - The `defaultHighlightedValue` rows (`:397`, `:700`) become "kept (R206)".
  - The types are renamed, and the heading points to `select-api`.
- `MIGRATION.md`:
  - Add the section `select-api` with rows #1–#3 and #5–#7. Row #4 is added by Task 9, below #3.
  - Move the Select `parent-close` sentence into its "Not breaking:" line.
  - **Delete** the now-empty `## Existing lab overlays without a section` section.
  - Add the "At the swap" metadata bullet.

**Gates:** the old-name grep (`SelectChangeDetails`; `SelectHighlightDetails` only as the alias; code only), and `grep -n "Existing lab overlays" $L/MIGRATION.md` prints nothing; L-gates.

**Commit:** `refactor(design-system): key the lab Select details and make null highlight controlled`.

---

### Task 9: SelectSearchInput and SelectCheckboxItem (`select-api` #4; R205)

**Files:**
- Modify:
  - `$L/Select/{SelectSearchInput.tsx,SelectSection.tsx,index.ts,Select.test.tsx,API.md}`;
  - every `$L/**` story or test that renders `<SelectSearchInput … onChange=` (grep);
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type SelectSearchInputValueChangeReason = 'input-change' | 'clear-press';
export type SelectSearchInputValueChangeDetails = ChangeDetails<SelectSearchInputValueChangeReason>;
export interface SelectSearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>,
    'children' | 'onChange' | 'color' | 'size' | 'type' | 'value' | 'defaultValue'>, TestableProps {
  value: string;
  onValueChange?: (value: string, details: SelectSearchInputValueChangeDetails) => void;
  ref?: Ref<HTMLInputElement>;
}   // `onChange` and `onClear` removed
// handleChange: onValueChange?.(event.target.value, changeDetails('input-change', event.nativeEvent))
// handleClear:  onValueChange?.('', changeDetails('clear-press', event.nativeEvent))
export type SelectCheckboxItemCheckedChangeReason = 'press';
export type SelectCheckboxItemCheckedChangeDetails = ChangeDetails<SelectCheckboxItemCheckedChangeReason>;
// SelectCheckboxItemProps: onCheckedChange?: (checked: boolean, details: SelectCheckboxItemCheckedChangeDetails) => void;
```
- `changeDetails` comes from `@wallarm-org/behaviors` (Task 1).
- Leave the `error={false}` line in `SelectSearchInput.tsx:77` alone: Task 13 renames it.
- `useSelectSearch` is unchanged (R205): `onValueChange={search.onSearchChange}` type-checks. Add a type test for it.

**Tests:**
- Typing calls `onValueChange('ab', { reason: 'input-change' })`.
- The clear button calls `onValueChange('', { reason: 'clear-press' })` once. Before, it called `onClear` and then `onChange`.
- `@ts-expect-error` on `onChange` and on `onClear`.
- A checkbox item click gives `(true, { reason: 'press' })`.

**Docs:**
- `Select/API.md`: update the SelectSearchInput and SelectCheckboxItem sections; the `useSelectSearch` note cites R205.
- `MIGRATION.md`: add `select-api` row #4 (spec §4) in its place.

**Gates:** `grep -rn --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' "<SelectSearchInput[^>]*onChange=\|onClear" $L` prints nothing (the `@ts-expect-error` pins in tests and the `API.md` history rows name them on purpose); L-gates.

**Commit:** `refactor(design-system): give the lab SelectSearchInput onValueChange with details`.

---

### Task 10: Listbox, Tree, ToggleGroup, Canvas (`tree-api`; lab-only names; R214)

**Files:**
- Modify:
  - `$L/Listbox/{Listbox.tsx,index.ts,Listbox.test.tsx,API.md}`;
  - `$L/Tree/{Tree.tsx,index.ts,Tree.test.tsx,API.md}`;
  - `$L/ToggleGroup/{ToggleGroup.tsx,index.ts,ToggleGroup.test.tsx,API.md}`;
  - `$L/Canvas/{Canvas.tsx,index.ts,Canvas.test.tsx,API.md}` and `$L/Canvas/examples/*.stories.tsx` if they name the old types;
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type ListboxValueChangeReason = ListboxReason;               // 'item-press' | 'select-all'
export type ListboxValueChangeDetails = ChangeDetails<ListboxValueChangeReason>;   // was ListboxChangeDetails
export type ListboxHighlightDetails = ListHighlightDetails;
export type TreeValueChangeReason = 'item-press';      export type TreeValueChangeDetails = ChangeDetails<TreeValueChangeReason>;       // was TreeSelectDetails
export type TreeCheckedChangeReason = 'item-press';    export type TreeCheckedChangeDetails = ChangeDetails<TreeCheckedChangeReason>;   // was TreeCheckDetails
export type TreeExpandedChangeReason = 'trigger-press' | 'trigger-key';
export type TreeExpandedChangeDetails = ChangeDetails<TreeExpandedChangeReason>; // was TreeExpandDetails; one typed cast (kernel keeps 'imperative')
export type TreeHighlightDetails = ListHighlightDetails;
export type ToggleGroupValueChangeReason = ToggleGroupReason;       // 'item-press'
export type ToggleGroupValueChangeDetails = ChangeDetails<ToggleGroupValueChangeReason>; // was ToggleGroupChangeDetails
// ToggleGroup/index.ts adds: type ToggleGroupVariant, ToggleGroupSize, ToggleGroupColor (from ToggleGroupContext)
// Canvas: export the four reasons and re-point each details type to its own reason (today they alias the raw
//   kernel unions: `ChangeDetails<MoveReason>` etc., Canvas.tsx:47-50), with one typed cast per callback:
export type CanvasPositionsChangeReason = Extract<MoveReason, …senders…>;          // 'drag' | 'move-key' unless a public api sends imperative
export type CanvasPositionsChangeDetails = ChangeDetails<CanvasPositionsChangeReason>;
export type CanvasEdgesChangeReason = Extract<CanvasEdgesReason, …senders…>;       // incl. 'remove-press' (Task 2), 'delete-key', the connect words
export type CanvasEdgesChangeDetails = ChangeDetails<CanvasEdgesChangeReason>;
export type CanvasSelectionChangeReason = Extract<CanvasSelectionReason, …senders…>; // 'item-press' | 'escape' | 'lasso'
export type CanvasSelectionChangeDetails = ChangeDetails<CanvasSelectionChangeReason>;
export type CanvasViewportChangeReason = Extract<ViewportReason, …senders…>;      // incl. 'zoom-press' | 'fit-press' | 'zoom-key' and 'imperative' (mount auto-fit, R222)
export type CanvasViewportChangeDetails = ChangeDetails<CanvasViewportChangeReason>;
```
- `onLoadMore` and the `onHighlight` reason are deferred (R214). Leave a one-line note in each `API.md`.
- Canvas: build each union from its senders (grep `change(` / `removeEdge(` / `addEdge(` / `zoomBy(` / `zoomTo(` / `panBy(` / `fit(` / `showAll(` in `canvasPrimitive.ts`, `behaviors/{move,viewport,connect,lasso}.ts` and the lab Canvas parts). After Task 2 the user paths send real words. Also check whether the lab exports any api that sends `imperative` (a `ref` handle, or an exported hook returning kernel api). `imperative` stays only in `CanvasViewportChangeReason`, for the mount auto-fit (`canvasPrimitive.ts:269`), documented in `Canvas/API.md` as its sender (the SearchModal D2 precedent, R222), plus any union a found public api reaches (say which api in `API.md`).

**Tests:**
- Type pins for every new name, including the four Canvas reasons and details.
- `@ts-expect-error` on the old names.
- `Equals<Extract<TreeExpandedChangeReason, 'imperative'>, never>` (true only after Task 2's `treeNavigation.ts` fix; the Task 2 data-driven test pins the senders).

**Docs:**
- `Listbox/API.md`, `ToggleGroup/API.md` and `Canvas/API.md`: rename the types. These twins have no DS twin, so their headings stay and they get no ledger section.
- `Tree/API.md`: the heading points to `tree-api`.
- `MIGRATION.md`: add the section `tree-api`, plus its "At the swap" metadata bullet.

**Gates:** the old-name grep prints nothing; L-gates.

**Commit:** `refactor(design-system): key the lab Listbox, Tree, ToggleGroup and Canvas details`.

---

### Task 11: Slider (`slider-api`; R203, R210, R224)

**Files:**
- Modify:
  - `$B/primitives/slider/sliderPrimitive.ts:31,144,201` and `$B/primitives/slider/Slider.test.tsx` (the kernel option `onValueChangeEnd` → `onValueCommit`, R224);
  - `$L/Slider/{Slider.tsx,index.ts,Slider.test.tsx,Slider.stories.tsx,API.md}`;
  - `$L/MIGRATION.md`.
- Leave `SliderInput.tsx:88` (`error={invalid}` on the lab Input) alone: Task 13 renames it.

**Interfaces:**
```ts
export type SliderValueChangeReason = Exclude<SliderReason, 'imperative'>;   // 'drag' | 'track-press' | 'step-key' | 'input-commit'
export type SliderValueChangeDetails = ChangeDetails<SliderValueChangeReason>;  // was SliderChangeDetails
export type SliderValueCommitReason = SliderValueChangeReason;
export interface SliderValueCommitDetails { reason: SliderValueCommitReason; event?: Event }  // was SliderEndDetails
// SliderProps
onValueChange?: (value: number[], details: SliderValueChangeDetails) => void;   // one typed cast
onValueCommit?: (value: number[], details: SliderValueCommitDetails) => void;   // was onValueChangeEnd; same timing (Ark: on release and after every handled key)
invalid?: boolean;                                                             // was error; OR'ed with the Field's invalid, as before
// kernel SliderOptions (R224): onValueChangeEnd → onValueCommit, same signature and timing; `options: ['onValueCommit', 'largeStep']`.
//   Slider.tsx passes `onValueCommit={onValueCommit}` by name (no mapping).
```
- Before narrowing, confirm that the lab never calls the kernel `setValue` (`sliderPrimitive.ts:332`, `imperative`) from a public path (grep `$L/Slider`). The recent controlled-snap commit `83af20a8` may. If it does, that `imperative` change must not reach `onValueChange`: assert it with a test, or keep `imperative` and document why.

**Tests:**
- Type pins.
- `@ts-expect-error` on `onValueChangeEnd`, `error`, `SliderChangeDetails` and `SliderEndDetails`.
- The existing end-callback tests are renamed to `onValueCommit` with unchanged expectations. `invalid` repaints the thumb as `error` did.

**Docs:**
- `Slider/API.md`: the heading points to `slider-api`; rename; add "no `required` (R210)".
- `MIGRATION.md`: add the section `slider-api`.

**Stories:**
- `Slider.stories.tsx:21,34`: `onValueChangeEnd` → `onValueCommit` in the text and in `argTypes`.
- If the DS half shares args, map `invalid` → `error` for it (OTPInput precedent).

**Gates:** `grep -rn --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' "onValueChangeEnd\|SliderEndDetails\|SliderChangeDetails" $L $B` prints nothing; K-gates, then L-gates.

**Commit:** `refactor(design-system): give the lab Slider onValueCommit and invalid`.

---

### Task 12: NumberInput value model (`number-input-api`; R216)

**Files:**
- Modify:
  - `$B/primitives/numberInput/numberInputPrimitive.ts`;
  - `$B/primitives/numberInput/NumberInput.test.tsx` (the kernel adapter test: reads of the value become the number or `valueAsString`);
  - `$B/index.ts` (type exports, including `NumberInputFocusDetails`);
  - `$L/NumberInput/{NumberInput.tsx,index.ts,NumberInput.test.tsx,NumberInput.stories.tsx,API.md}`;
  - `$L/primitives/NumberInput.stories.tsx` (`:51` `useState('99.99')` passed as `value` → `useState<number | null>(99.99)`, the handler stores the number);
  - `$L/Field/Field.stories.tsx` (`:265,593,598-607`: `defaultValue='1000'` etc. → numbers);
  - `$L/MIGRATION.md`.

**Interfaces (kernel):**
```ts
export type NumberInputChangeDetails = ChangeDetails<NumberInputReason> & { valueAsString: string };  // was & { valueAsNumber }
export interface NumberInputCommitDetails { reason: NumberInputReason; event?: Event; valueAsString: string }
export interface NumberInputInvalidDetails { reason: 'range-overflow' | 'range-underflow'; event?: Event; valueAsString: string }
export interface NumberInputFocusDetails { event: FocusEvent }
export interface NumberInputOptions {
  value?: number | null;            // was string
  defaultValue?: number | null;     // was string; empty is null
  onValueChange?: (value: number | null, details: NumberInputChangeDetails) => void;
  onValueCommit?: (value: number | null, details: NumberInputCommitDetails) => void;
  onValueInvalid?: (value: number | null, details: NumberInputInvalidDetails) => void;
  onFocusChange?: (focused: boolean, details: NumberInputFocusDetails) => void;
  // …rest unchanged, all callbacks in property syntax
}
// state: { value: number | null, text: string, … }
//   value: controlled key (controlled: ['value'] stays), so createChange still calls `onValueChange` by key name
//   text: uncontrolled, the typed / formatted text that drives the DOM; `valueOf(text)` = the parsed number, or null for '' / a partial number
```

**Kernel mechanics (R216).** The kernel `createChange` (`kernel/createChange.ts`) calls `on<Key>Change` by key name, skips the callback when `Object.is(store[key], value)` unless `force`, and never writes a controlled key; `definePrimitive` copies each defined controlled option over the store after `sync` (`definePrimitive.ts:142-157`). So:
- The store keeps two keys. `value: number | null` stays the controlled key (`controlled: ['value']`). `text: string` is new and uncontrolled.
- `set` keeps `createChange` for the value and passes `force` when the text changed, so `onValueChange` fires on every accepted text change, as today (`1` → `1.` keeps the number `1` but still calls `onValueChange(1, { …, valueAsString: '1.' })`). It writes `text` whenever the change is accepted, controlled or not.
- `sync(options, stored)` reconciles a controlled value with the text: when `options.value !== undefined` and `options.value` differs from `valueOf(stored.text)` (`null` matches the empty or a partial text), it returns `{ text: options.value === null ? '' : textOf(options.value, stored) }`; otherwise it leaves `text`. A parent that accepts keeps the typed text; a parent that rejects (stays at the old number) reformats to it on the next render.

`set` (`numberInputPrimitive.ts:313-324`), before → after:
```ts
// before
const set = (value: string, reason: NumberInputReason, event?: Event) => {
  const before = store.get();
  const wasOut = outOfRange(asNumber(before.value), before);
  const valueAsNumber = asNumber(value);
  const details = { reason, event, valueAsNumber };
  raw = reason === 'input-change';
  const done = change('value', value, details);
  if (!done) return false;
  if (value === '' || !Number.isNaN(valueAsNumber)) settled = value;
  if (reason !== 'input-change' && !wasOut) invalidCheck(value);
  return true;
};
// after
const set = (text: string, reason: NumberInputReason, event?: Event) => {
  const before = store.get();
  const wasOut = outOfRange(asNumber(before.text), before);
  const details = { reason, event, valueAsString: text };
  raw = reason === 'input-change';
  const done = change('value', valueOf(text), details, text !== before.text);
  if (!done) return false;
  store.set({ text });
  if (text === '' || !Number.isNaN(asNumber(text))) settled = text;
  if (reason !== 'input-change' && !wasOut) invalidCheck(text);
  return true;
};
```
- `initial` (`:287`) and `settled` (`:289`) hold the text: `const initial = store.get().text`. A form reset still runs `set(initial, 'reset', event)` (`:414`).
- The subscriber (`:385-394`) compares and reads `state.text` where it read `state.value` (`changed`, `settled`), and `show` writes `raw ? text : format(asNumber(text))`.
- The initial state: `text` is `textOf(options.value ?? options.defaultValue)` when that is a number, else `''`; `value` is `valueOf(text)`.
- Every other `store.get().value` read that meant the text (`:347,353` commit, `:371`, the steppers) reads `text`.
- `invalidCheck(text)` calls `onValueInvalid(valueOf(text), { reason, event, valueAsString: text })`, a fresh object (no `cancel`).
- `onFocusChange(focused, { event })` with the focus / blur event (`focusChange` at `:459-462`; the blur path through `commit` passes it too).

**Interfaces (lab):**
```ts
export type NumberInputValueChangeReason = Exclude<NumberInputReason, 'imperative'>;   // after the sender grep (Global Constraints)
export type NumberInputValueChangeDetails = ChangeDetails<NumberInputValueChangeReason> & { valueAsString: string };
export type NumberInputValueCommitReason = NumberInputValueChangeReason;
export interface NumberInputValueCommitDetails { reason: NumberInputValueCommitReason; event?: Event; valueAsString: string }
export type NumberInputValueInvalidReason = 'range-overflow' | 'range-underflow';
export interface NumberInputValueInvalidDetails { reason: NumberInputValueInvalidReason; event?: Event; valueAsString: string }
export interface NumberInputFocusChangeDetails { event: FocusEvent }   // §4: no inline details types in props
export interface NumberInputProps extends Omit<HTMLAttributes<HTMLDivElement>, …own keys | 'className' | 'dir'>,
    VariantProps<typeof numberInputRootVariants>, TestableProps {
  value?: number | null; defaultValue?: number | null;   // default 0 (was '0')
  onValueChange?: (value: number | null, details: NumberInputValueChangeDetails) => void;
  onValueCommit?: (value: number | null, details: NumberInputValueCommitDetails) => void;
  onValueInvalid?: (value: number | null, details: NumberInputValueInvalidDetails) => void;
  onFocusChange?: (focused: boolean, details: NumberInputFocusChangeDetails) => void;
  invalid?: boolean;                                      // was error
  // min, max, step, largeStep, smallStep, allowMouseWheel, allowOverflow, formatOptions…, disabled, readOnly, required, name, form: declared here, same types as today
  ref?: Ref<HTMLDivElement>;
}
```
- The lab declares its props itself and no longer extends `NumberInputOptions` (NI2). One typed cast per callback.

**Tests:**
- Kernel:
  - Under a controlled parent that stores the number: type `1.` → the input shows `1.` and the parent got `1`; type `-` → shows `-`, parent got `null`; type `0.0` → shows `0.0`, parent got `0`; paste `12.` → shows `12.`.
  - Typing `1` then `.` calls `onValueChange` twice: `(1, { valueAsString: '1' })` then `(1, { valueAsString: '1.' })` (timing unchanged).
  - A parent that sets `5` from outside reformats to `5`; a parent that ignores a typed `7` (stays at `5`) shows `5` again.
  - `onValueInvalid` is called with `(11, { reason: 'range-overflow', event: undefined, valueAsString: '11' })`, and `'cancel' in details === false`.
  - `onFocusChange` gets `(true, { event })` with the focus event.
  - These fail before, because the value is a string.
- Existing tests: every text and DOM expectation is unchanged. Only reads of `value` / `valueAsNumber` change to the number or `valueAsString`, and existing call-count assertions on `onValueChange` stay as they are.
- Lab:
  - Type pins, including `Equals<NumberInputFocusChangeDetails, NumberInputFocusDetails>`.
  - `@ts-expect-error` on `value='1'` and on `error`.
  - `defaultValue` defaults to `0`: the input shows `0`, as today.

**Docs:**
- `NumberInput/API.md`: the value model, the details types, and the heading points to `number-input-api`.
- `MIGRATION.md`: add the section `number-input-api`.

**Stories:**
- Every `value='…'` / `defaultValue='…'` becomes a number, in `NumberInput.stories.tsx`, `$L/primitives/NumberInput.stories.tsx` and `$L/Field/Field.stories.tsx`.
- Handlers read the number.
- The DS half maps `invalid` → `error` and number → string args, if args are shared.

**Gates:** K-gates, then L-gates (the DS typecheck covers the stories through `tsconfig.storybook.json`).

**Commit:** `refactor(behaviors): make the NumberInput value a number and the text internal`.

---

### Task 13: Input, Textarea, PasswordInput (`input-api`, `textarea-api`, `password-input-api`; R215)

**Files:**
- Modify:
  - `$L/Input/{Input.tsx,index.ts,Input.test.tsx,Input.stories.tsx,API.md}`;
  - `$L/Textarea/{Textarea.tsx,index.ts,Textarea.test.tsx,API.md}` and its stories if any;
  - `$L/PasswordInput/{PasswordInput.tsx,index.ts,PasswordInput.test.tsx,API.md}`;
  - `$L/Field/Field.stories.tsx:425` (`<Input … error />` → `invalid`);
  - `$L/Slider/SliderInput.tsx:88` (`error={invalid}` → `invalid={invalid}`) and `$L/Select/SelectSearchInput.tsx:77` (`error={false}` → `invalid={false}`): both pass `error` to the lab Input on their own line, so a single-line `<Input … error` grep misses them. Tasks 9 and 11 leave these lines alone; this task runs after them;
  - every other `$L/**` use of `<Input`, `<Textarea` or `<PasswordInput` with `error` (grep multi-line: `grep -rnE "^\s*error(=|\s*$|\s*/?>)" $L --include='*.tsx'`, then check each hit's element);
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, TestableProps {
  size?: InputSize;                     // NonNullable<VariantProps<typeof inputVariants>['size']>, exported as InputSize
  invalid?: boolean;                    // was error (cva VariantProps, boolean | null)
  ref?: Ref<HTMLInputElement>;
}
export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'>, TestableProps {
  size?: TextareaSize; invalid?: boolean; minRows?: number; maxRows?: number; ref?: Ref<HTMLTextAreaElement>;
  // plus every non-variant key today's DS TextareaProps has: read $DS/Textarea/Textarea.tsx:12-30 and copy them
}
export interface PasswordInputProps extends Omit<InputProps, 'type'> {}
// bodies: `const invalid = invalidProp ?? field?.invalid ?? false; inputVariants({ error: invalid, size })`
```
- No DS Props import remains in these three files.
- The cva key `error` stays internal.

**Tests:**
- `@ts-expect-error` on `<Input error />`, `<Textarea error />` and `<PasswordInput error />`.
- `Equals<Extract<keyof InputProps, 'error'>, never>` and the same for the other two.
- `invalid` gives the same classes and `aria-invalid` that `error` gave (an existing assertion, renamed).
- The R56 Field-wins rule is unchanged.

**Docs:**
- The three `API.md` headings point to their ids and rename `error` → `invalid`.
- `MIGRATION.md`: add the sections `input-api`, `textarea-api` and `password-input-api`.

**Stories:** `Input.stories.tsx:27` `error` argType → `invalid`; the DS half maps it back.

**Gates:** `grep -rnE "\berror\??:" $L/Input $L/Textarea $L/PasswordInput --include='*.ts' --include='*.tsx' | grep -v '\.stories\.tsx'` prints nothing (a story's DS half may keep an `error` arg, the OTPInput precedent); L-gates.

**Commit:** `refactor(design-system): own the lab Input-family props and rename error to invalid`.

---

### Task 14: FileUpload (`file-upload-api`; R208)

**Files:**
- Create `$L/FileUpload/lib/formatRejection.ts` (a copy of `$DS/FileUpload/lib/formatRejection.ts`, keyed by kernel reason) and `$L/FileUpload/lib/formatRejection.test.ts`.
- Modify:
  - `$B/primitives/fileInput/fileInputPrimitive.ts` and its test (`form`, `onReject` details);
  - `$L/FileUpload/{FileUpload.tsx,FileUploadError.tsx,FileUploadItemReplaceTrigger.tsx,FileUploadContext.tsx,lib/checkFile.ts,index.ts,FileUpload.test.tsx,FileUpload.stories.tsx,API.md}`;
  - `$L/FileUpload/{FileUploadTrigger.tsx,FileUploadItemAction.tsx,FileUploadItemDeleteTrigger.tsx}` and `FileUploadItemReplaceTrigger.tsx` Props: `Omit<ButtonProps, 'as'>` (§8, R223);
  - `$L/primitives/FileInput.stories.tsx` (`onReject` details, `form`);
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
// kernel
export interface FileInputOptions extends FileRules {
  …;
  form?: string;                                           // on the hidden input
  onReject?: (rejections: FileRejection[], details: { reason: 'picker' | 'drop'; event?: Event }) => void;
}
// lab
export type FileUploadRejectionReason = FileRejectionReason;                       // kernel union incl. (string & {})
export interface FileUploadRejection { file: File; reasons: FileUploadRejectionReason[] }   // was errors: FileUploadErrorCode[]
export type FileUploadValueChangeReason = Exclude<FileInputReason, 'imperative'>;  // 'picker' | 'drop' | 'remove-press' | 'reset'
export type FileUploadValueChangeDetails = ChangeDetails<FileUploadValueChangeReason>;
export type FileUploadFileRejectReason = 'picker' | 'drop';   // a Replace is a picker: its rejection reports 'picker', as its success does (R202)
export interface FileUploadFileRejectDetails { reason: FileUploadFileRejectReason; event?: Event }
// FileUploadProps
onValueChange?: (files: File[], details: FileUploadValueChangeDetails) => void;
onFileReject?: (rejections: FileUploadRejection[], details: FileUploadFileRejectDetails) => void;
invalid?: boolean;   // was error
form?: string;
// FileUploadError children?: (rejection: FileUploadRejection, reason: FileUploadRejectionReason) => ReactNode
// index: drop FileUploadErrorCode; export FileUploadRejectionReason, the details and reason types
// FileUploadTriggerProps, FileUploadItemActionProps, FileUploadItemDeleteTriggerProps, FileUploadItemReplaceTriggerProps
//   = Omit<ButtonProps, 'as'>   (was ButtonProps: `as` and `asChild` on one part, §8)
```
- Delete `CODES` / `toCode` / `toRejections` (`FileUpload.tsx:72-82`). The kernel rejections pass through.
- Filter `'file-exists'` where `'FILE_EXISTS'` was filtered (`:152,179`).
- The lab `checkFile` returns kernel reasons. The ReplaceTrigger pushes `'file-exists'` and reports `{ reason: 'picker', event }` (its success already commits with `'picker'`, `FileUpload.tsx:340`; no new kernel word).
- `formatRejection(name, reason, limits, size)` returns the DS message for the matching DS code, string for string.
- Before narrowing `onValueChange`, confirm the lab exposes no api that sends the kernel `imperative` (`addFiles` / `setFiles`).

**Tests:**
- Lab `formatRejection` (fails before; the file is new): for each kernel reason and a custom string, the message equals the DS `formatRejection` for the mapped code. That test imports DS `lib/formatRejection.ts` by file path; it is Ark-free.
- Rejections carry `reasons`, and the rendered messages are unchanged (the existing tests, with `.errors` → `.reasons` and code literals renamed).
- `onFileReject` gets details with no `cancel`; a rejected Replace gets `reason: 'picker'` and the change event.
- `form` reaches the hidden input.
- `@ts-expect-error` on `error`, on importing `FileUploadErrorCode`, and on `as='a'` for each of the four Button-derived parts.

**Docs:**
- `FileUpload/API.md`: the rejection shape, the details, and the heading points to `file-upload-api`.
- `MIGRATION.md`: add the section `file-upload-api`, plus its "At the swap" bullet.

**Stories:** `FileUpload.stories.tsx:63` `error: false` → `invalid: false`; map it for the DS half.

**Gates:** `grep -rn --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' "FILE_INVALID_TYPE\|FILE_EXISTS\|FileUploadErrorCode\|\.errors\b" $L/FileUpload` prints nothing outside the parity test; K-gates, then L-gates (the 2 existing FileUpload warnings are allowed).

**Commit:** `refactor(design-system): give the lab FileUpload kernel rejection reasons and invalid`.

---

### Task 15: Field (`field-api`; R209)

**Files:**
- Modify:
  - `$L/Field/{FieldAction.tsx,index.ts,Field.test.tsx,Field.stories.tsx,API.md}`;
  - every `$L/**` file that imports `definedProps` or `FieldControlScope` from `'../Field'` (switch it to `'../Field/FieldContext'`; grep first, possibly none);
  - `$L/MIGRATION.md`.

**Interfaces:**
```ts
export type FieldActionColor = NonNullable<VariantProps<typeof linkVariants>['type']>;  // was FieldActionType
export interface FieldActionProps extends FieldActionNativeProps {
  asChild?: boolean;
  color?: FieldActionColor;   // was type; the native `type` stays omitted (the button is always type="button")
  ref?: Ref<HTMLButtonElement>;
}
// body: linkVariants({ type: color, weight: 'medium', size: 'sm' })
// index: remove definedProps, FieldControlScope; rename FieldActionType → FieldActionColor;
//   add FieldContentProps, FieldGroupProps, FieldSeparatorProps, FieldSetProps, FieldTitleProps, FieldIndicatorProps
//   (ComponentProps<typeof X> aliases declared in a lab file, or the DS file's exported type if it has one)
```

**Tests:**
- `@ts-expect-error` on `<FieldAction type='…'>`, on importing `definedProps` / `FieldControlScope` / `FieldActionType` from `./index`.
- `color='…'` gives the classes that `type='…'` gave.
- A runtime `Object.keys` check of `./index` has no `definedProps` and no `FieldControlScope`.

**Docs:**
- `Field/API.md`: the heading points to `field-api`; rename `FieldAction`; the exports list.
- `MIGRATION.md`: add the section `field-api`, plus its "At the swap" bullet.

**Gates:** L-gates.

**Commit:** `refactor(design-system): rename the lab FieldAction color and stop exporting Field internals`.

---

### Task 16: Close the backlog: conventions, README and the conformance test (R201, R214, R219)

**Files:**
- Create `$L/conventions.test.ts`.
- Modify `$L/API_CONVENTIONS.md`, `$L/README.md` and `$L/MIGRATION.md` (header only).

**`API_CONVENTIONS.md`:**
- **Status header:** "The violation tables record the survey before step 9b. Steps 9b–12 fixed their twins; step 13 fixed the rest (spec `2026-12-02-behaviors-lab-step13-conventions-design.md`). What remains is additive and listed under §16 Deferred."
- **§1–§13:** under each "Violations" heading, replace the table or paragraph with "Fixed in step 9b / step 13; see `MIGRATION.md` `<ids>`", keeping a single line per former row. Each line names the component and its recon id, never the old type name (so the final old-name grep stays clean even if `.md` were included). Do not delete the rules or the "Why" text.
- **§4 vocabulary:**
  - Add `remove-press`, `trigger-key`, `track-press`, `step-key`, `input-commit`, `range-overflow`, `range-underflow`, `zoom-press`, `fit-press` and the highlight word `close`.
  - Add the sentence "`escape` is the only dismiss word; specific keys are `<name>-key` (`step-key`, `zoom-key`, `move-key`, `delete-key`, `connect-key`, `trigger-key`)" (R202).
  - Add the rule "`imperative` is a kernel api call with no user event, never a user action" (R203).
- **§5:** the `useSelectSearch` keep (R205).
- **§15 (R201):** retitle it "Migration ledger and transforms".
  - Table 1: every `<component>-api` id (and `date-values`), one row each, including the 20 new ones.
  - Table 2: the transforms `lab-callback-value-first`, `error-to-invalid`, `slider-commit`, `number-input-value`, `select-search-input-onvaluechange`, `dropdown-menu-modal-removed`, `details-type-names`, each with what it rewrites and which ids run it.
  - Update the naming paragraph.
- **New §16 "Deferred (additive)":** the R214 list, one line each with its recon id, including CheckboxGroup `required` / `form` and SegmentedControl `invalid` / `required` / `readOnly` / `form` (no DS oracle, R213). CheckboxGroup `required`, when it lands, means "at least one checked" (custom validity on one input while the value is empty), never `required` on every input.
- **§8:** add "Button-derived parts omit DS Button's `as` (R223)".
- `MIGRATION.md` header: one sentence that rule-wide names are transforms (R201).

**`README.md`:** add `## Conventions (step 13)` after `## Image cropper (step 12)`, at most 12 lines:
- the spec link;
- the kernel vocabulary changes;
- `imperative` means only api calls;
- the restored group form props and `keepMounted`;
- the NumberInput number model;
- FileUpload kernel reasons;
- the conformance test.

Fix any README row that names an old type or prop (grep the old names from Tasks 3–15).

**`conventions.test.ts` (R219):** a source scan in the style of `noArk.test.ts`, with no TypeScript program.
```ts
// (a) every type name exported from $L/*/index.ts (parse `export … type X` / `type X,` inside export braces)
//     that ends in `Details` matches one of two forms: a state key with a REQUIRED verb, or a verb-less
//     action / notification name:
//     /^[A-Z][A-Za-z]*?(?:(?:Value|Open|Checked|Expanded|Status|Page|PageSize|Step|Month|Zoom|Crop|Query|
//       Positions|Edges|Selection|Viewport|Width|Focus|Highlight)(?:Change|Commit|Invalid)
//       |Highlight|ResizeStart|ItemSelect|FileReject|LoadChildren)Details$/
//     Keys, each with a comment naming its component in the test: Width (Drawer), Focus (NumberInput),
//     Highlight (DropdownMenu, Select; verb-less = the ListHighlightDetails aliases of Listbox, Tree, Select),
//     ResizeStart (Drawer), ItemSelect (DropdownMenu, SearchModal), FileReject (FileUpload),
//     LoadChildren (Select), and the §1 state keys of every twin. A verb-less `FooValueDetails` fails.
//     Before committing, run the regex over `grep -rhoE '\b[A-Z][A-Za-z]*Details\b' $L/*/index.ts | sort -u`:
//     every name must pass; then over the old names (`CheckboxChangeDetails`, `TreeSelectDetails`,
//     `SliderEndDetails`, `SliderChangeDetails`, …): every one must fail. (`DropdownMenuHighlightDetails` passes
//     the verb-less Highlight form; the final grep below catches it.)
// (b) no non-test, non-story .ts/.tsx under $L declares an optional `error` member: /^\s*error\?:/m.
//     Only `error?:` (a declared optional prop), never `error:` — that is an object key, not a prop:
//     Toast/Toast.tsx:42 (an icon map), Field/Field.tsx:105,128 (kernel `ids` options), and story argTypes
//     (`error: { control: 'boolean' }`, which a story's DS half still needs, the OTPInput precedent).
//     `*.stories.tsx` files are skipped.
// (c) no non-test .ts/.tsx under $L, packages/behaviors/src/primitives or packages/behaviors/src/behaviors declares
//     /^\s*on[A-Z]\w*\?\(/m (method syntax). Exempt with a comment: packages/behaviors/src/contract/** and
//     packages/behaviors/src/tests/** (adapterContract.ts:17,101, tests/togglePrimitive.ts:10): adapter-contract
//     fixtures, not primitive options a component exposes.
```
- Self-tests write a temp dir with one offender each: an `index.ts` exporting `FooChangeDetails` and one exporting `FooValueDetails`, a `Foo.tsx` with `error?: boolean`, and an options file with `onFoo?(x: string): void`. Each check must flag its offender. Negative cases that must not be flagged: a `Bar.tsx` with `error: { component: Icon }` and `error: () => ids.errorText` (the Toast / Field shapes), and a `Bar.stories.tsx` with `error: { control: 'boolean' }`. Then each check runs on the real tree and expects `[]`.
- Run it red first by reverting one Task 3 rename locally; do not commit that.

**Gates:**
- K-gates and L-gates, in full.
- Both synonym-gate greps (Review Focus 2) print nothing. The quoted reasons in `.md` files are fixed too: `grep -rnE "'(item-select|escape-key|rangeOverflow|rangeUnderflow)'" packages/design-system/src/lab --include='*.md'` prints only `MIGRATION.md` before → after cells.
- `grep -rnE --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' "\b(Checkbox|CheckboxGroup|Switch|RadioGroup|SegmentedControl|SegmentedTabs|Tabs|Tooltip|Accordion|ToggleGroup|Listbox|Slider|DropdownMenuRadioGroup)ChangeDetails\b|Tree(Select|Check|Expand)Details|SliderEndDetails|PopoverChangeDetails|DropdownMenuChangeDetails|SelectChangeDetails|DropdownMenuHighlightDetails|FileUploadErrorCode|FieldActionType" packages/design-system/src/lab packages/behaviors/src` prints nothing (non-test code only, Global Constraints). Spec and recon files are excluded by path.
- Record the final test counts in the ledger against the Task 0 baseline. The only deltas are added tests.

**Commit:** `docs(design-system): close the lab conventions backlog and add a conformance test`.
