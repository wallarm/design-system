# Behaviors Lab step 10 (modality, ScrollArea, Dialog, Drawer, SearchModal, Toast, Tour): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** add modality to the kernel (Tab trap, `inert` outside, scroll lock, a `dialog` layer preset, persistent layers, cascade to logical children) and Ark/Zag-free lab twins of ScrollArea, Dialog, Drawer, SearchModal, Toast and Tour. Each twin behaves and looks 1:1 like its DS oracle, except named oracle bugs. Its public API follows `packages/design-system/src/lab/API_CONVENTIONS.md`, and every break against DS is a row in `packages/design-system/src/lab/MIGRATION.md`. The DS components are not touched.

**Architecture:**
- **Kernel** (`packages/behaviors/src`): `behaviors/tabbable.ts`, `behaviors/focusTrap.ts`, `behaviors/modal.ts`, `behaviors/shortcut.ts` (UI SDK ports); additive `behaviors/layers.ts` and `behaviors/position.ts` fields; a per-part `data-slot` override in `react/createParts.tsx`; the primitives `dialog`, `scrollArea`, `command`, `toast` (store, timers, region) and `tour`. Each primitive ships its React parts in `react/primitives.ts`, its root exports in `src/index.ts`, and a primitive story in `packages/design-system/src/lab/primitives/`.
- **Lab** (`packages/design-system/src/lab/<DS folder>`): `ScrollArea`, `Dialog` (thin skin), `Drawer` (with the shared panel core in `lab/Drawer/internal/`), `SearchModal`, `Toast`, `Tour`. Each has `index.ts`, `API.md`, `<Name>.test.tsx`, `<Name>.stories.tsx`, and its `MIGRATION.md` section.
- **Order (R146):** Tasks 0–3 kernel modality, Task 4–5 ScrollArea, Task 6 Dialog + panel core, Task 7 Drawer, Tasks 8–9 SearchModal, Tasks 10–12 Toast, Tasks 13–15 Tour, Task 16 final probes and README. Task 4 needs only Task 0 (`bindTabStop`), so it may run beside Tasks 1–3; Task 5 needs Tasks 3 and 4; everything else runs in order. Each task ends with green gates; each lab task is probed before the next starts.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook on `:6007`, `playwright-core` for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-overlays-design.md`. §3 holds the final APIs, §4 the break tables, §7 rulings R146–R164. Earlier rulings (R93, R97, R99, R132–R145) come from the step 1–9b specs in the same folder. `packages/design-system/src/lab/API_CONVENTIONS.md` is binding (R133).

**Recon:** `$RECON/{modal-kernel,dialog,drawer,searchmodal,scrollarea,toast,tour}.md`, where `$RECON` is `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-recon` (in the repo; Task 0 Step 0 copies it from `$SP/step10-recon/`). Every "recon `<file>.md`" below means `$RECON/<file>.md`. `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`; only the UI SDK clone, the probe scripts (R97: never committed; the SearchModal `$SP/step10-recon/probe/{probe,probe2}.mjs` included, their **[probe]** numbers are copied into the measurements doc by Task 0) and probe outputs live there. Each recon file's parity section is the probe checklist and its risks section the open decisions; spec §7 settles them. Where two recon files disagree (inert vs `aria-hidden`, the outside-press prop name, `width`), spec §7 wins. Line numbers are against commit `32b5972e`; if a line moved, find it by its code.

**UI SDK clone:** `$SP/uisdk` at `220c1a0` (`packages/core/src/{components,foundation}`, `packages/core/test`, `packages/react`, `examples/components`). If a file a task names is missing (the clone was pruned once), re-clone: `git clone https://github.com/vercel-labs/ui "$SP/uisdk-220c1a0" && git -C "$SP/uisdk-220c1a0" checkout 220c1a0` and read from there (R162).

**Zag machines (read, never import or copy):** `node_modules/.pnpm/@zag-js+<pkg>@1.43.3/node_modules/@zag-js/<pkg>/dist/`.

**Ledger:** `.superpowers/sdd/2026-12-01-behaviors-lab-step10-overlays/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test or docs only. The header is at most 100 characters; the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
- **Untouched files.** No diff under `packages/design-system/src/components/**` or `packages/design-system/src/theme/**`: `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` must print nothing. Also untouched (swap-time, R163): `packages/migrator`, `packages/claude-design`, `packages/gen-ui`, `packages/mcp`, `src/guidelines/**`, `*.figma.ts`, `src/patternBaseline.test.tsx` and its snapshot.
- **No Ark, no Zag source, no new dependencies.**
  - `lab/noArk.test.ts` stays green: no Ark, Zag or `@tanstack/*` reachable from `packages/behaviors/src` or `src/lab` sources.
  - No new runtime dependency (`@floating-ui/dom` is already a kernel dependency).
  - Ark-free DS files are imported by file path, never through a DS `index.ts`. Before importing a DS file, check its import chain (`arkReach` in `noArk.test.ts` does it for you on the next gate run). Known Ark-free files: `components/Drawer/{classes,constants}.ts`, `components/Drawer/{DrawerFooter,DrawerFooterControls}.tsx`, `components/Dialog/constants.ts`, `components/Overlay/Overlay.tsx`, `components/SearchModal/{classes.ts,SearchModalEmpty.tsx,SearchModalFooter.tsx}`, `components/Toast/{ToastIcon,ToastActions}.tsx`, `components/Tour/const.ts`, `components/Tour/lib/waitForDebouncedEvent.ts`, plus `Button`, `Kbd`, `Text`, `Heading`, `HStack`, `Loader` and the icons. Known Ark-reaching (copy the look, never import): `Drawer/{DrawerHeader,DrawerClose,DrawerBody,DrawerResizeHandle,DrawerNestingContext}` (the last uses hand memo), `Toast/{ToastTitle,ToastDescription}` (DS OverflowTooltip), `Tour/types.ts`, `Tour/lib/{beaconStepEffect,getDefaultActions,prepareActions,waitForStepEvent}`.
  - Zag-derived logic is written fresh from observed behavior and carries no header (R162).
- **Ported code (R162).** Every file with UI SDK code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md` (format: "`src/<file>`, from `packages/core/src/<file>`"). UI SDK names are kept.
- **Conventions (`lab/API_CONVENTIONS.md`).**
  - Every callback is `on<Key>Change(value, details)` (commit: `on<Key>Commit`), in property syntax.
  - **Cancelable details are the kernel `ChangeDetails` object passed through as is** (never spread or copied: `cancel()` / `canceled` close over kernel state). The lab narrows the kernel reason union with one typed cast per callback where it hands the prop to the kernel root (R134, R135). Notification details are a fresh `{ reason, event?, … }` with no `cancel`.
  - Details and reason types are keyed (`<C><Key>ChangeDetails`, `<C><Key>ChangeReason`); a public reason union lists exactly what the public API sends.
- **Behavior and look 1:1 with DS.** Any deviation is a named item (O*, OB-M*, SM-B*, or a ruling number) in the twin's `API.md` and the measurements doc.
- **Markup.**
  - No `data-scope`, `data-part`, `dir`, or Zag ids. `data-slot` on every part: the kernel gives `<name>-<slot>`; a lab part that must keep a DS slot uses the Task 3 `createParts` override.
  - Inline `style` / CSS variables only for runtime geometry (R160): virtual rows, scroll-area thumb and corner vars, Dialog/Drawer `width`, toast stack vars, Tour clip path / spotlight / beacon, `autoPosition` output. Set them with `el.style.setProperty` in a `bind` where the value is measured; a `width` prop may go through the React `style` prop. Everything else is Tailwind.
  - No hand memoization (`useMemo`, `useCallback`, `React.memo`), no ref reads in render, no new React Compiler bailouts.
- **Tests.**
  - Rstest only. Locate by `data-testid`; `getByRole` is fine for a11y assertions. Never `data-slot`, `data-scope` or `data-part`.
  - Every DS unit test and every DS e2e scenario of the twin is ported as an Rstest test on the twin (jsdom; layout via `lab/testing/stubScrollers.ts` or stubbed rects). A DS test that pins Ark internals is replaced by a lab test, and the replacement is named in a comment.
  - Type tests per lab component (R132): `Equals` from `lab/testing/typeEquals.ts` pins each changed prop and callback (`Equals<Parameters<NonNullable<P['onX']>>, [V, XDetails]>`), each public reason union, each removed prop (`// @ts-expect-error` on a JSX use or `Equals<Extract<keyof P, 'x'>, never>`), and `Equals` against DS for each unchanged key.
  - Exports test per lab component: a runtime `Object.keys` test of the lab `index.ts` against the exact value-name list, and a compile-time `import type { …every exported type… } from './index'`.
  - `lookParity` (`lab/testing/lookParity.tsx`) per open story fixture, `''` expected; slot renames go through `aliases`, lab-only a11y attributes through `labOnlyAttrs`, Zag markup no look reads through `ignoreAttrs` / `ignoreSlots`.
  - `checkPattern` (from `@wallarm-org/behaviors/testing`): `dialog` on Dialog / Drawer content, `dialog` + `combobox` on SearchModal, `alertdialog` on the Tour content; 0 problems.
- **Stories.**
  - Title `Behaviors Lab/Components/<Name>` (ids `behaviors-lab-components-<name>--<story>`); one lab story per DS story, the lab half above the DS half, which is embedded unchanged through `import * as ArkStories from '../../components/<X>/<X>.stories'`.
  - Overlays start closed (the Tour `BeaconTriggered` auto-start is the beacon's closed state, named). No wrapper components (the DS `ContentPlaceholder`, `Box`, `SearchTriggerButton` are not copied). No inline arrow callbacks in JSX: named handlers at module scope or before `return`. Placeholders use a real `…` character, never the `…` escape in a JSX string.
  - Lab modal stories hold lab overlays only (lab Select, DropdownMenu, Popover, Tooltip, Tabs); an Ark overlay inside a lab modal is inert and unclickable (R155). WithNestedCalendar is omitted and named until a lab Calendar exists.
  - Primitive stories: `lab/primitives/<Name>.stories.tsx`, titled `Behaviors Lab/Primitives/<Name>`.
- **Probes.**
  - Headless `playwright-core` against `http://localhost:6007`, DS story vs lab story. Scripts in `$SP/step10/probes/`, never in the repo. Do not start or stop Storybook; if a new story is missing (indexer break), report it to the controller.
  - Toast and Tour: DS and lab in separate story loads (R164). Trap, beacon and exit rows run in real time, not on a paused clock.
  - Never run the repo e2e or e2e:docker suites; commit no screenshots (R97).
  - Record results in `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-measurements.md` (Task 0 creates it): per row the scenario, the DS result, the lab result, "equal" or the named item, and the oracle row (DS test or e2e `file:line`).
- **K-gates (kernel).** From the repo root unless shown; `pnpm test` is watch mode, do not use it:
  - `cd packages/behaviors && npx rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, 0 bailouts
  - `pnpm exec biome check <changed files>`
  - `pnpm --filter @wallarm-org/behaviors build` (DS resolves `@wallarm-org/behaviors` types through `dist`)
  - `cd packages/design-system && npx rstest run src/lab/noArk.test.ts` (it also scans `packages/behaviors/src`)
  - a task that adds a `lab/primitives/*.stories.tsx` also runs `pnpm --filter @wallarm-org/design-system typecheck` and `pnpm exec biome check` on that story
- **L-gates (lab).**
  - `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, no new bailouts under `src/lab`
  - `pnpm exec biome check <changed files>`
  - `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`, prints nothing

## Review Focus

1. **The layer wall and the cascade (R149).** A press outside a modal dismisses only layers above the top modal and the modal itself, never a layer below it. Removing a layer sends `parent-close` to its open logical descendants only, never to an unrelated layer above it (O8: a Dialog closing while a sibling Drawer mounts keeps the Drawer). `closeOnEscape=false` still consumes Escape. Pinned in Tasks 1, 3, 6 and 7.
2. **Focus (R150).** Initial focus one frame after open by Zag's rule; Tab wraps; a capture `focusin` outside is pulled back unless it lands in a logical child layer (a lab Select inside a Dialog) or a persistent layer; return focus goes to `finalFocus` → trigger → the element focused when the trap activated, only when focus is on body, inside the closing content or inside an active trap (`insideActiveTrap`), with `focusVisible` only after the keyboard. Non-modal Drawer return follows the seven DS `useNonModalFocusReturn` cases (`Drawer.test.tsx:579-748`) and replaces the modal rule. Trap and freeze frames are cancelled by an early release (StrictMode, open-then-close). Pinned in Tasks 0, 3, 7 and 14.
3. **Freeze and release (R147, R148, R151).** `lockScroll` and `inertOutside` are ref-counted across nested modals and fully released after the last close (no leftover `inert`, `overflow`, padding, `scrollbar-gutter`, `--scrollbar-width`). Live regions, `[data-announcer]` and persistent layers are never inert. A lab popover opened after the freeze is kept (`Layer.keep`). Pinned in Tasks 1, 2, 3 and 12.
4. **A copied details object.** Every cancelable callback (Dialog/Drawer open, Drawer width, SearchModal open and query, Tour open and step) gets a test where the consumer calls `details.cancel()` in uncontrolled mode and nothing moves. Pinned in Tasks 6, 7, 9 and 15.
5. **Toast timers (R158).** `Number.MAX_SAFE_INTEGER` and `Infinity` persist (no `setTimeout` overflow). Hover, focus and a hidden page pause with the remaining time kept. Only a `type` or `duration` change restarts the timer. Toasts past 3 wait with timers stopped. Pinned in Tasks 10 and 11.
6. **Tour status (R159).** One status per close: `completed` only from a next/dismiss action on the last step; Escape or X on the last step is `dismissed`; default Skip is `skipped`; `next()` on the last step completes instead of wrapping. The previous step stays visible until an effect calls `show()`. Pinned in Tasks 13 and 15.
7. **Drawer width (R153).** `defaultWidth` is read once (today's `width` semantics); a controlled `width` follows the prop; `onWidthCommit` gets the last accepted width (equal to DS `onResizeEnd` when nothing cancels). Width lives in `lab/Drawer/internal/drawerWidth.primitive.ts`, so `onWidthChange` details come from `createChange`. Pinned in Task 7.

---

### Task 0: Oracle baseline, kernel `tabbable.ts` and `focusTrap.ts` (R150, R164)

**Context:** read the plan's Global Constraints (`docs/superpowers/plans/2026-12-01-behaviors-lab-step10-overlays.md`; they define the K-gates and the probe rules), spec §2 "Modal machinery", R150, R162, R164, and recon `modal-kernel.md` §2–§4. UI SDK: `$SP/uisdk/packages/core/src/foundation/focus/tabbable.ts` (all of it, including `bindTabStop`) and the `trap` branch of the `keydown` handler in `foundation/popups/popup.ts:1269-1350`; tests `packages/core/test/tab-stop.test.ts` and `focus-trap.test.ts`. Zag `focus-trap` (`isSafeToOverrideFocus`, `focus-trap.mjs:591-596`; read only). Kernel: `packages/behaviors/src/primitives/popover/popoverPrimitive.ts:33-106` (`FOCUSABLE`, `tabbables`, `initialFocus`, `isFocusable`, `proxyTab`, `restoresFocus`). `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.

**Files:**
- Create `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-measurements.md` (header, method, an "Oracle baseline" section).
- Create `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-recon/` (the seven recon `.md` files copied from `$SP/step10-recon/`; `git add -f`).
- Create in `packages/behaviors/src/behaviors/`: `tabbable.ts`, `tabbable.test.ts`, `focusTrap.ts`, `focusTrap.test.ts`.
- Modify `packages/behaviors/src/primitives/popover/popoverPrimitive.ts` (delete the moved bodies, re-export them), `packages/behaviors/src/index.ts`, `packages/behaviors/THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
// behaviors/tabbable.ts, ported; UI SDK names and signatures
export function isTabbable(el: Element): el is HTMLElement;
export function tabbables(root: ParentNode): HTMLElement[];   // tab order; positive tabindex first; one stop per radio group
export function nextTabbable(node: Node, skip?: Element): HTMLElement | null;
export function positiveTabStops(stops: HTMLElement[], root: Element): HTMLElement[];  // UI SDK tabbable.ts:68
export function radioGroup(/* UI SDK signature */);
export function focusables(root: ParentNode): HTMLElement[];
export function bindTabStop(el: HTMLElement, wanted: () => boolean, options?: { skipWhenHolding?: boolean }); // UI SDK return shape
// moved from popoverPrimitive.ts, signatures unchanged, re-exported there for existing callers:
export function isFocusable(el: Element): el is HTMLElement;   // a type guard, as in popoverPrimitive.ts:38
export function initialFocus(content: HTMLElement): HTMLElement; // [data-autofocus],[autofocus] → first tabbable without [data-no-autofocus] → content

// behaviors/focusTrap.ts
export interface TrapFocusOptions {
  /** Focus on activation when focus is not already inside a container. Default: initialFocus(containers()[0]). */
  initialFocus?: () => HTMLElement | null;
  /** Nodes that count as inside for the focusin pull-back (a logical child layer). Default: inside a container or a persistent layer. */
  contains?: (node: Node) => boolean;
  /** Runs at activation (the rAF) with the element focused just before it; the dialog records its return-focus fallback here. */
  onActivate?: (focusedBefore: Element | null) => void;
}
export function trapFocus(
  containers: () => readonly (HTMLElement | null)[],
  options?: TrapFocusOptions,
): () => void;
/** True when the node is inside a container of any trap on the `wds.focusTrap@1` stack (Zag `isSafeToOverrideFocus`). */
export function insideActiveTrap(node: Node | null): boolean;
```
- UI SDK `tabbable.ts` imports `isAfter` from `kernel/order` and `modal.ts` imports `on` from `kernel/events`; neither exists in behaviors. Inline them in the ported files: `isAfter` as `a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING`, `on` as `addEventListener` returning its release.
- `trapFocus` activates one `requestAnimationFrame` after the call (Zag). A release before activation calls `cancelAnimationFrame`, and activation checks a `released` flag (React 19 StrictMode runs bind → cleanup → bind; an open-then-close in one frame does the same), so no stale frame pushes a trap. On activation it calls `onActivate(document.activeElement)`, then focuses `initialFocus()` unless `document.activeElement` is already inside a container (Zag `focus-trap.mjs:226-240`).
- The default `contains` also accepts `persistentLayers().some(el => el.contains(n))` (Task 1), so a toast keeps focus while a modal is open (Alt+T, Tab or click on a toast Close). The Task 0 baseline records what DS does; a DS pull-back makes this a named fix.
- Document capture `keydown` Tab / Shift+Tab, only when the event target is inside a container: the next stop over the containers' `tabbables` in container order, wrapping at the ends; positive tabindex and radio groups as the UI SDK trap. A Tab whose target is in a child layer (not a container) is left to that layer.
- Document capture `focusin` outside every container and outside `contains`: refocus the last node focused inside (else `initialFocus()`), Zag's pull-back.
- One active trap, the newest: a stack on `Symbol.for('wds.focusTrap@1')` (`??=`, read with `?.`). A newer trap pauses the older; releasing it resumes the one below without moving focus. Release is idempotent. Return focus is not the trap's job (the dialog primitive does it).
- `index.ts` exports all of the above.

- [ ] **Step 0. Recon into the repo, then the oracle baseline (R164, run first).** Copy `$SP/step10-recon/*.md` to `$RECON/` (`git add -f`, committed with the measurements doc); if the scratchpad is gone, stop and report. Then write `$SP/step10/probes/baseline.mjs` against `:6007`:
  - Alt+T and a Tab or click to a DS toast's Close while a DS Dialog is open: record whether focus stays in the toast or is pulled back into the dialog (decides the trap `contains` default above; a pull-back makes the lab behavior a named fix).
  - M4: open DS `overlay-drawer--basic`, fire a DS toast from `messaging-toast--basic` in the same page if a story combines them (DS `messaging-toast--with-nested-overlays`), click the toast's Close: record whether the Drawer closes.
  - R148: in Chromium with a classic scrollbar (launch with `--disable-features=OverlayScrollbar` and a page taller than the viewport, e.g. DS `overlay-drawer--non-modal` scrolled), open DS `overlay-dialog--basic` and `overlay-drawer--basic`: record `getComputedStyle(html|body)` `overflow`, `padding-right`, `scrollbar-gutter`, `--scrollbar-width`, `documentElement.clientWidth` before/after, and the backdrop / positioner / content `getBoundingClientRect().width`.
  - Copy the SearchModal recon probe numbers (`searchmodal.md` rows marked **[probe]**) as the SearchModal baseline (it has no tests).
  - Write the measurements doc header (date, commit, Storybook `:6007`, Chromium version, viewport 1280×720, classic-scrollbar flag) and the "Oracle baseline" section.
- [ ] **Step 1. Write the failing tests.**
  - `tabbable.test.ts`: port `$SP/uisdk/packages/core/test/tab-stop.test.ts` and the other cases that cover `tabbable` (grep `tabbables\|isTabbable\|bindTabStop`), plus: hidden, `inert`, `disabled`, `tabindex=-1`, `contenteditable`, `details>summary`; positive tabindex order; a radio group gives one stop (the checked radio, else the first); `initialFocus` order (`data-autofocus` beats the first tabbable; `data-no-autofocus` skipped; content fallback); `bindTabStop` adds `tabindex=0` when `wanted()` and nothing inside is focusable, removes it when something focusable appears.
  - `focusTrap.test.ts`: port the applicable cases of `$SP/uisdk/packages/core/test/focus-trap.test.ts`, plus: a release before the frame, then advancing timers, leaves no stack entry and a Tab is not prevented; `onActivate` gets the element focused at the frame, not at the call; `insideActiveTrap` is true inside any stacked trap's container and false in an open non-trap popover; focus moved into a `bindPersistentLayer` element stays (per the Step 0 result); Tab from the last stop wraps to the first, Shift+Tab from the first to the last (default prevented); two containers `[content, target]` cycle in container order; activation waits one frame and leaves focus where it is when already inside; a `focusin` on a page button is pulled back to the last focused node; a `focusin` in a node `contains` accepts stays; a newer trap pauses the older, its release resumes the older without a focus move; release removes every listener (a Tab after release is not prevented).
  - The existing popover, menu, select, hover-card and tooltip tests stay green with the re-exports.
- [ ] **Step 2. Run them and see them fail. Implement** (port `tabbable.ts`, write `trapFocus` with the UI SDK trap branch). **Run them and see them pass.**
- [ ] **Step 3. `THIRD_PARTY_NOTICES.md`:** "`src/behaviors/tabbable.ts` and `tabbable.test.ts`, from `packages/core/src/foundation/focus/tabbable.ts`"; "`src/behaviors/focusTrap.ts`, the Tab wrap from the trap mode of `packages/core/src/foundation/popups/popup.ts`".
- [ ] **Step 4. Run the K-gates, and the L-gates** (no lab change is expected; a lab test that changes because `tabbables` now skips radio-group members is a stop-and-report). **Commit:** `refactor(behaviors): port tabbable and add a focus trap`, then `docs(behaviors): record the step 10 oracle baseline and recon` for the measurements doc and `$RECON/` (`git add -f`). The trap's persistent-layer default needs Task 1's `persistentLayers`; if Task 1 has not landed, read the `wds.layers@1` realm field with `?.` (empty when absent) and pin it in Task 1.

### Task 1: Kernel layer extensions and reasons (R149, R161)

**Context:** read the plan's Global Constraints and Review Focus 1 and 3, spec §3.1 `layers.ts`, R149, R161, recon `modal-kernel.md` §4 item 4 and §5, `drawer.md` §2.3 and §4 item 1, `toast.md` §2 "Dismissable branch". Kernel: `packages/behaviors/src/behaviors/layers.ts` (all of it), `react/LayerParentContext.ts`, `primitives/menu/menuPrimitive.ts:25-35, 500-515` (its own `parent-close`). UI SDK `foundation/platform/layers.ts:80-180` (`bindPersistentLayer`, `persistentLayers`, `keep`). Zag `dom-query/dist/controller.mjs:5-37` (the controlled-element rule, read only). `$SP` as above.

**Files:**
- Modify `packages/behaviors/src/behaviors/layers.ts`, `layers.test.ts`, `src/index.ts`, `primitives/menu/menuPrimitive.ts` (only if its reason type must import `DismissReason`), `THIRD_PARTY_NOTICES.md`.
- Modify `primitives/popover/popoverPrimitive.ts` (`PopoverReason` += `'parent-close'`; `restoresFocus('parent-close')` returns false), `primitives/select/selectPrimitive.ts` (`SelectReason` += `'parent-close'`), `primitives/hoverCard/hoverCardPrimitive.ts` (`HoverCardReason` += `'parent-close'`; drop the `as HoverCardReason` cast at `:148`), `primitives/tooltip/tooltipPrimitive.ts` (`TooltipReason` += `'parent-close'`; `:258` maps `parent-close` through instead of to `'escape'`), and their tests.
- Modify the lab Popover, Tooltip, HoverCard, Select and DropdownMenu public open-change reason unions, their `Equals` type tests, their `API.md`, and their `MIGRATION.md` sections (the "Not breaking" line of spec §4 "Existing lab overlays").
- Modify `packages/design-system/src/lab/API_CONVENTIONS.md` §4: the kernel vocabulary list gains `shortcut`, `clear-press`, `action-press`, `target-missing`, `parent-close` (R161; `parent-close` is now a layer reason).

**Interfaces (produces), additive in `wds.layers@1` (new realm fields created with `??=`, read with `?.`):**
```ts
export type LayerPreset = 'popover' | 'tooltip' | 'dialog';
export type DismissReason = 'escape' | 'outside-press' | 'focus-outside' | 'parent-close';
export interface LayerOptions {
  // …existing fields unchanged, except:…
  /** The logical parent. A getter is resolved lazily (in `owns()`, the cascade and `keep`), so a parent that binds later in the same commit still counts. */
  parent?: Layer | null | (() => Layer | null);
  /** A wall: the outside-press walk stops at it, and focus-outside is ignored while it is true. Default false. */
  modal?: () => boolean;
  /** Elements that mirror `--layer-index` (Zag `layerStyleTargets`): a backdrop and a positioner. Nulls are skipped. */
  styleTargets?: () => readonly (Element | null)[];
  /** Exempts an element from this layer's inert-outside; set by a modal owner. */
  keep?: (el: HTMLElement) => () => void;
  onDismiss(reason: DismissReason, event?: Event): void;   // event is absent for parent-close
}
export interface Layer {
  // …existing…
  /** Delegates to `options.keep`; a no-op release when there is none. */
  keep(el: HTMLElement): () => void;
  /** Writes `--layer-index` to the element and the style targets now (a target that binds after the push calls it). */
  sync(): void;
}
export function bindPersistentLayer(el: Element): () => void;  // UI SDK body; idempotent release
export function persistentLayers(): readonly Element[];
/** The top-most registered layer that owns the node, if any. */
export function layerOf(node: Node): Layer | undefined;
/** Marks a dialog content as exiting (closed, still mounted): focus landing inside it is focus-outside for no layer. */
export function holdExiting(el: Element): () => void;
```
- **Defaults (`byDefault`):** outside press dismisses when `entry.preset !== 'tooltip'` (today only `'popover'`, so a bare `'dialog'` layer would never close on a backdrop press); focus-outside dismisses when `preset === 'popover' || (preset === 'dialog' && !entry.options.modal?.())`. Escape dismisses (a refusing dialog still takes the key, as popover).
- **Wall:** the outside-press walk from the top layer down dismisses each layer the press is outside of and stops after the first layer whose `modal?.()` is true. A press inside a layer stops the walk as today. Focus-outside is never sent to a layer at or below the top modal.
- **Focus-outside re-check:** at the rAF, `dismissOutside` for `focus-outside` returns when `document.activeElement` is no longer outside the entry (`owns(entry, document.activeElement)`): a trap that pulled focus back (Tour: non-modal layer + trap) dismisses nothing. It also returns when the target is inside any `holdExiting` element (DS `ignoreProgrammaticFocusOutside`, `Drawer.test.tsx:553-576`).
- **`styleTargets`:** `sync()` writes `--layer-index` to the element and to each non-null style target. `remove()` does not clear it: the element and its targets keep their last value through the exit (Zag keeps the index until unmount, so a nested D2's backdrop does not drop under D1's positioner mid-fade) and unmount with it; a lower layer's removal re-syncs the survivors.
- **Cascade:** `remove()` first sends `onDismiss('parent-close')` to every still-registered layer whose resolved `parent` chain reaches the removed one (deepest first), then removes it. Unrelated layers above are untouched (O8 fixed). Every preset gets it (popover, select, hover card, tooltip, menu; their unions gain `parent-close`, Files above). The menu primitive's own child close (`menuPrimitive.ts:508`) runs first, so a submenu gets exactly one close. A descendant that survives (vetoed with `details.cancel()`, or controlled) is re-parented to the removed entry's parent, so `owns()` and the wall still see it under its real ancestor. `remove()` also runs on unmount-while-open and on a content rebind; those send the same notification (accepted: one close callback during deletion).
- **`keep`:** `pushLayer` calls `keep(options.element)` and `keep(t)` for each style target on every layer below whose `modal?.()` is true, and releases them on `remove()`.
- **Persistent layers (UI SDK `platform/layers.ts:80-91`):** `bindPersistentLayer(el)` adds `el` to the set and calls `layer.keep(el)` on every registered layer that has a `keep` (a region that already existed when a modal froze the page loses `inert`); the release removes it and runs every collected keep release. A press or focus inside any `persistentLayers()` element counts as inside every layer (no outside-press, no focus-outside). Escape is not affected (Zag parity).
- **Controlled elements in `owns()`:** a node inside an element whose id is named by `aria-controls` of an element with `aria-expanded="true"` that the layer owns counts as inside, when the target's role is one of `menu | listbox | dialog | grid | tree | region | application` and it has no `aria-modal="true"`.

- [ ] **Step 1. Write the failing tests** (`layers.test.ts`):
  - wall: popover P (top-level) → modal dialog D → popover C (child of D). A press on the page closes C and D, not P; a press on D's content closes C only; with D non-modal the same press closes C, D and P;
  - focus-outside: a focus move to the page does not close D (modal) and does not reach P; a non-modal D closes with `focus-outside`;
  - defaults: a bare `{ preset: 'dialog' }` layer with no `dismissOn*` options closes on an outside press, and on focus-outside only when not modal;
  - `styleTargets` get `--layer-index` on push and on a lower layer's removal; targets keep their last index after their own layer's removal (through the exit); a `null` target is skipped; a target bound after the push gets the index from `layer.sync()`;
  - cascade: D1 with logical child D2 and an unrelated layer U pushed after D2: `D1.remove()` → D2 gets `parent-close` exactly once (deepest first), U gets nothing; `onDismiss` for `parent-close` receives no event; a D2 that vetoes stays registered with D1's parent as its parent (a press in D2 counts as inside that ancestor), and the same for a controlled D2;
  - lazy parent: a child pushed with `parent: () => d1` before D1 is pushed resolves to D1 once it is;
  - `layerOf(node)` returns the top-most owning layer, `undefined` on the page;
  - focus-outside: a trap-like listener that refocuses inside synchronously → no `focus-outside` at the rAF; focus landing inside a `holdExiting` element → no `focus-outside` for any layer, and after its release it is outside again;
  - reasons: a popover, a select, a hover card and a tooltip whose parent layer is removed each get `onOpenChange(false, { reason: 'parent-close' })` (the tooltip not as `'escape'`); a popover closed by `parent-close` does not refocus its trigger;
  - menu: closing a menu with an open submenu fires one `parent-close` on the submenu (existing menu test, plus a count);
  - `keep`: a layer pushed above a modal calls that modal's `keep` with its element and each style target; `remove()` calls every release;
  - persistent: a press inside a `bindPersistentLayer` element dismisses nothing; focus into it is not focus-outside; Escape still closes the top layer; the release unregisters; push a modal layer with a `keep` spy, then `bindPersistentLayer(el)`: `keep` is called with `el`, and the release calls its release;
  - controlled elements: an Ark-like trigger inside D with `aria-expanded=true aria-controls=x` and `#x[role=listbox]` portaled to body: a press in `#x` does not dismiss D; with `aria-expanded=false`, `role=tooltip` or `aria-modal=true` on `#x`, it does;
  - the realm keeps working when an older copy's record (no new fields) is already on `globalThis`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.** Every existing kernel and lab overlay test stays green, except the lab reason-union type tests, which are updated to include `parent-close` (each lab Popover / Tooltip / HoverCard / Select / DropdownMenu test file also gets a runtime case: the overlay inside a kernel dialog-preset parent layer closes with `parent-close` when the parent is removed).
- [ ] **Step 3. `THIRD_PARTY_NOTICES.md`:** "the `bindPersistentLayer`, `persistentLayers` and `keep` additions to `src/behaviors/layers.ts`, from `packages/core/src/foundation/platform/layers.ts`" (add the header line to `layers.ts`).
- [ ] **Step 4. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): add the dialog layer preset, the modal wall and persistent layers`.

### Task 2: Kernel `modal.ts` (scroll lock, inert outside) and the runtime-geometry rule (R147, R148, R160)

**Context:** read the plan's Global Constraints and Review Focus 3, spec R147, R148, R160, recon `modal-kernel.md` §2 (`remove-scroll`, `aria-hidden`), §3, §4 M1–M3 and M12. UI SDK `foundation/popups/modal.ts` (all), `foundation/platform/style.ts` (`setStyle`, `writeStyle`, `afterPaint`), `foundation/platform/env.ts` (`isIOS`). No UI SDK test names `lockScroll` / `inertOutside`; they are exercised by the modal cases of `packages/core/test/popup.test.ts` (scroll lock, inert outside, keep), which are the port source. Kernel `behaviors/announce.ts:20-35` (`[data-announcer]`). Task 0 measurements doc (R148 DS widths). `$SP` as above.

**Files:**
- Create `packages/behaviors/src/behaviors/modal.ts`, `modal.test.ts`.
- Modify `packages/behaviors/src/index.ts`, `THIRD_PARTY_NOTICES.md`.
- Modify `packages/design-system/src/lab/README.md`: the R93 inline-style rule (`README.md:105`) grows to R160 "runtime geometry" with the list from the Global Constraints.

**Interfaces:**
- Consumes `persistentLayers()` from Task 1 (`behaviors/layers.ts`).
- Produces (UI SDK names; realm `Symbol.for('wds.modal@1')` for the lock holders and the inert ref counts):
```ts
export function lockScroll(doc?: Document, modal?: HTMLElement): () => void;
export function measureScrollerEarly(doc: Document): void;
export function inertOutside(keep: HTMLElement[]): (() => void) & { keep(el: HTMLElement): () => void };
export function scrollLockStyles(/* UI SDK signature */);   // exported for tests, as in UI SDK
export function touchOwner(/* UI SDK signature */);         // exported for tests
// internal, ported from platform/style.ts and env.ts: setStyle, writeStyle, afterPaint, isIOS
```
- `lockScroll`: ref-counted per document; the scroller is `<html>` when it overflows, else `<body>`; `overflow:hidden`; `scrollbar-gutter: stable` when supported, else `padding-right` = existing padding + scrollbar width (OB-M2); `--scrollbar-width` on `<html>`; `scroll-behavior:auto` while locked; iOS uses the touch guard, never `position:fixed` (OB-M1). Release restores every value and leaves `scrollY` unchanged. No `data-scroll-lock` (R147).
- `inertOutside(keep)`: `inert` on every sibling along each kept element's ancestor path (through shadow roots), ref-counted per element; never on live regions (`[aria-live]:not([aria-live=off])`, `[role=status|alert|log]`, `output`), `[data-announcer]` or `persistentLayers()`; `.keep(el)` exempts a later element and returns its release. No `aria-hidden`, no `data-aria-hidden`, no body `pointer-events` (OB-M3).

- [ ] **Step 1. Write the failing tests** (`modal.test.ts`): port the modal cases of UI SDK `popup.test.ts` as `lockScroll` / `inertOutside` unit cases (`modal.ts` imports `on` from `kernel/events`, absent in behaviors: inline it), then add:
  - freeze with `inertOutside([content])`, then `bindPersistentLayer(region)` on a region that already existed as a body sibling (its layer's `keep` wired to the inert release): the region loses `inert`; its release restores it;
  - two nested locks: the second release restores, the first does not; existing `padding-right: 10px` becomes `10px + width` without gutter support (stub `CSS.supports`) and is restored after;
  - `inertOutside([content])` with content in a body-level portal: page siblings `inert`, the portal not; an `[aria-live=polite]`, a `[data-announcer]` and a `bindPersistentLayer` element are not inert; two overlapping calls keep a shared sibling inert until both release;
  - `.keep(popover)` after the freeze removes `inert` from the popover's portal branch; its release restores it;
  - no `aria-hidden`, `data-aria-hidden`, `data-inert` or `data-scroll-lock` anywhere.
- [ ] **Step 2. Run them and see them fail. Port. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/behaviors/modal.ts` and `modal.test.ts`, from `packages/core/src/foundation/popups/modal.ts`, `foundation/platform/style.ts` and `foundation/platform/env.ts`".
- [ ] **Step 4. README** R160 rule edit.
- [ ] **Step 5. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): port the scroll lock and inert-outside modal helpers`.

### Task 3: Kernel `dialog` primitive and the `createParts` slot override (R150, R151)

**Context:** read the plan's Global Constraints and Review Focus 1–3, spec §3.1 `primitives/dialog/`, R147–R151, R154, recon `dialog.md` §2 and §4.2, `drawer.md` §2.1–§2.3 and §2.8, `modal-kernel.md` §2 and §4 items 5–6. Kernel templates: `primitives/popover/popoverPrimitive.ts` (all), `primitives/overlay.ts`, `behaviors/presence.ts`, `react/createParts.tsx`, `react/LayerParentContext.ts`, `kernel/createChange.ts`, `primitives/checkbox/checkboxPrimitive.ts:160-170` (the `labelled` / `described` pattern), `testing/patternPopups.ts:265-361`. DS `components/Drawer/useNonModalFocusReturn.ts`, `Drawer.test.tsx:507-576` (focus-outside: modal ignores a programmatic focus-out, non-modal closes on it, focus inside an exiting dialog layer) and `Drawer.test.tsx:579-748` (the seven non-modal focus-return cases, ported here as a bind). Kernel `primitives/popover/Popover.tsx` (the `Content` wrapper that provides `LayerParentContext`). `$SP` as above.

**Files:**
- Create in `packages/behaviors/src/primitives/dialog/`: `dialogPrimitive.ts`, `Dialog.tsx`, `Dialog.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Dialog.stories.tsx`.
- Modify `packages/behaviors/src/react/createParts.tsx`, `createParts.test.tsx` and `kernel/slotAttrs.ts` (the slot override), `react/primitives.ts`, `react/index.ts` (`createDialogParts`), `src/index.ts`.

**Interfaces:**
- Consumes Task 0 `trapFocus` (`onActivate`), `insideActiveTrap`, `initialFocus`, `tabbables`; Task 1 `pushLayer` with `preset: 'dialog'`, a getter `parent`, `modal`, `styleTargets`, `keep`, `Layer.sync`, `layerOf`, `holdExiting`, `DismissReason` incl. `parent-close`; Task 2 `lockScroll`, `inertOutside`, `afterPaint`; the existing `whileOpen`, `contentUpdate`, `stopExit`, `whenExitEnds`, `createChange`.
- **`createParts` slot override (produces):** an `elements` value may be `{ as: Tag; slot: string }`; `slot` replaces the `${name}-${slot}` `data-slot` of that part (the test-id slot stays the kernel slot). Used by the lab Dialog/Drawer (`drawer-*`), SearchModal (`search-modal-*`), Toast (`toast`, `toast-region`) and ScrollArea (`drawer-body`, `select-list`). Implementation in `react/createParts.tsx`:
  - `type PartSpec = Tag | null | { as: Tag; slot: string }` and `type TagOf<T> = T extends { as: infer A } ? A : T`; the generic becomes `E extends { [K in keyof Slots]: PartSpec } & Record<string, PartSpec>`, and `Parts` uses `TagOf<E[K]>` for the root and every part (so a `{ as: 'div', slot }` root is not `BareProps` and keeps DOM props and `ref`, and a part is not `PartProps<never>`).
  - normalise each spec to `PartConfig { tag, dataSlot? }` at `createParts` time; `usePart` keeps using `part.tag` for the element and the `host` / `DISABLEABLE` / `typeOnButtonHost` checks;
  - `kernel/slotAttrs.ts` gains a `dataSlot?: string` parameter that replaces the default `${name}-${slot}`.
  - Pin it in `createParts.test.tsx`: the override lands; a consumer `data-slot` is still dropped; a type test that a `{ as: 'div', slot }` root accepts `className` and `ref`.
- **Primitive (produces):**
```ts
export type DialogReason =
  | 'trigger-press' | 'close-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close'
  | 'shortcut' | 'item-press' | 'imperative';   // shortcut / item-press: SearchModal (R161)
export interface DialogOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<DialogReason>) => void;   // property syntax (conventions §2)
  modal?: boolean;                // default true
  closeOnEscape?: boolean;        // default true; false still consumes the key
  closeOnOutsidePress?: boolean;  // default true; also gates non-modal focus-outside
  role?: 'dialog' | 'alertdialog'; // default 'dialog'; kernel only
  initialFocus?: () => HTMLElement | null;
  finalFocus?: () => HTMLElement | null;
}
export type DialogState = OverlayState & { labelled: boolean; described: boolean };  // controlled: ['open']
export interface DialogApi {
  isOpen(): boolean;
  setOpen(open: boolean, reason?: DialogReason, event?: Event): boolean;
  /** The content's layer while open (as popover's `api.layer`), for `LayerParentContext`. */
  layer(): LayerParent | null;
}
export const dialog; // definePrimitive, name 'dialog'

// primitives/dialog/Dialog.tsx, re-exported from `@wallarm-org/behaviors/react`
export function createDialogParts<E extends DialogElements>(elements: E): DialogParts<E>;
// = createParts(dialog, elements) with the slot overrides, whose Content is wrapped as Popover.tsx does:
//   const parent = useLayerParent(); const layer = parts.useRoot((_, api) => api.layer());
//   <LayerParentContext value={layer ?? parent}><parts.Content {...props} parentLayer={parent} /></LayerParentContext>
// (content slot `props: slotProps({ parentLayer: true })`). The Root provides nothing.
```
- Slots and attributes (`createDialogParts({ root: null, trigger: 'button', backdrop: 'div', positioner: 'div', content: 'div', title: 'h2', description: 'div', close: 'button' })`; every parts set, here and in Tasks 6 and 9, has `root: null` and goes through `createDialogParts`, never a raw `createParts(dialog, …)`):
  - `trigger`: `type=button`, `aria-haspopup=dialog`, `aria-expanded`, `data-state`, `aria-controls` = content id only while mounted; press → toggle with `trigger-press`.
  - `backdrop`: its own presence (mounted while open or exiting its own animation), `data-state`, style target; its `bind` calls `layer.sync()` when a layer exists (a backdrop that binds after the content's push, or `overlay` toggled while open, still gets `--layer-index`).
  - `positioner`: inline `pointer-events:none` while closing or when non-modal; style target; its `bind` calls `layer.sync()` the same way.
  - `content`: `role` (option), `tabIndex=-1`, `aria-modal` = `modal`, `data-state`, `aria-labelledby` / `aria-describedby` only while the title / description part is bound (no one-frame dangle, O7), inline `pointer-events:auto` when non-modal; `hidden`/present via `contentUpdate`.
  - `title`, `description`: ids from `view.id`; their `bind` sets `labelled` / `described`.
  - `close`: `type=button`; click → `stopPropagation` and `setOpen(false, 'close-press')`.
- Content `bind`, inside `whileOpen`:
  1. `pushLayer({ preset: 'dialog', element: content, parent: () => parentLayer, inside: () => [trigger], modal: () => modal, styleTargets: () => [backdrop, positioner], keep: el => inert?.keep(el) ?? remember(el), onDismiss })` from open (listeners from open, not a frame late; a first-frame press works, named). `parentLayer` is the content slot input from the `createDialogParts` wrapper; the getter resolves it lazily, so a popover and a dialog that open in one commit (both `defaultOpen`; React binds the child ref first) still nest. `onDismiss`: `escape` → `closeOnEscape ? setOpen(false, 'escape', e) : nothing` (the key is still taken); `outside-press` / `focus-outside` → only when `closeOnOutsidePress`; `parent-close` → `setOpen(false, 'parent-close')`.
  2. Modal: `trapFocus(() => [content], { initialFocus, contains: n => layer.contains(n), onActivate: el => (focusedBefore = el) })`; one frame after open (R151, M12) `lockScroll(document, content)` then `inertOutside([content, backdrop, positioner])`, re-applying remembered `keep`s. The freeze frame is cancelled by `cancelAnimationFrame` when the bind is released first, and checks a `released` flag (StrictMode double bind, open-then-close in one frame, a `details.cancel()` race): no lock token or inert count is taken that no release undoes. Non-modal: initial focus one frame after open by the same rule, `focusedBefore` recorded in that same frame, no trap, no lock, no inert.
  3. **Modal only.** Return focus on close (Zag `isSafeToOverrideFocus`, `setTimeout(0)`): target = `finalFocus?.()` ?? the trigger ?? `focusedBefore` (recorded when the trap activated, one rAF after open: a DropdownMenu item that opens a Dialog has already returned focus to the menu trigger by then, so the fallback is the menu trigger, not the unmounted item; recon `dialog.md` §6 check 12); only when `document.activeElement` is body, inside the closing content, or `insideActiveTrap(document.activeElement)` (another trap; focus in an open non-trap lab Popover or Select is left alone); `preventScroll`; `focusVisible: true` only when the last interaction was the keyboard.
  4. **Non-modal only** (replaces step 3). DS `useNonModalFocusReturn` as a bind: track the last page opener while open (capture `focusin` where `layerOf(target)` is undefined); on close, refocus it (else the trigger) with `preventScroll` only if focus was lost (body, inside the content, or inside a `holdExiting` content); never after a pointer press on the page; a `modal` flip while open keeps it open.
  5. On close, `holdExiting(content)` until `whenExitEnds` (or at once without an animation): focus landing in this exiting content is focus-outside for no layer (Task 1; DS `Drawer.test.tsx:553-576`).
- React (`react/primitives.ts`): `DialogRoot`, `DialogTrigger`, `DialogBackdrop`, `DialogPositioner`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `useDialogState`, `createDialogParts`. Root exports: `dialog`, `DialogReason`, `DialogOptions`, `DialogState`, `DialogApi`. `DialogContent` (the wrapper) provides `LayerParentContext` with `layer ?? parent`, as `Popover.Content` does; the Root provides nothing, so an overlay rendered beside the content inside the root (DS `Drawer.test.tsx:444-476`) is not a logical child.

- [ ] **Step 1. Write the failing tests** (`Dialog.test.tsx`, unstyled parts):
  1. ARIA on open and closed (trigger, content, `aria-controls` only while mounted, `aria-labelledby` absent without a title part, present with one, removed when the title unmounts).
  2. Initial focus after one frame: `[autofocus]`, then the first tabbable, then the content; Tab and Shift+Tab wrap (modal); Tab leaves (non-modal).
  3. Escape closes with `escape`; `closeOnEscape=false` keeps it open and a parent popover under it stays open; outside press closes with `outside-press`; `closeOnOutsidePress=false` keeps it.
  4. Modal: a focus move to the page is pulled back, not a close; non-modal: focus-outside closes with `focus-outside`.
  5. Freeze one frame after open: page siblings `inert`, scroll locked; nested dialog D2: both released only after both close; a popover opened inside D1 after the freeze is not inert and can be pressed; a Dialog and a nested Popover both `defaultOpen` (one commit): the popover is D1's logical child, not inert, a press in it does not close D1, and Escape closes the popover first; open and close within one frame: no `inert`, no `overflow`, no `--scrollbar-width` left behind.
  6. Cascade: closing D1 closes its logical child D2 (rendered inside D1's content) with `parent-close`; a Root containing Content plus a sibling Dialog rendered beside the Content: closing the first leaves the sibling open (DS `Drawer.test.tsx:444-476`); the hand-off: D1 closing in the same commit as a sibling D3 opening leaves D3 open (port `Drawer.test.tsx:389-505`); a popover inside D1, closing D1: focus lands on D1's trigger (the popover's `parent-close` does not refocus its own trigger).
  7. Return focus: to the trigger after Escape / close / outside press; to the element focused when the trap activated when there is no trigger (controlled open); a kernel Menu item (the lab DropdownMenu's primitive; Task 6 repeats it with the lab DropdownMenu) opens a controlled Dialog with no DialogTrigger, the menu restores focus to its trigger, the Dialog closes: focus is on the menu trigger; not when the user moved focus to another open layer: focus in an open lab Popover at close stays there; `focusVisible` only after a keyboard close; a non-modal dialog closed by a page press does not focus the trigger (step 4 replaces step 3).
  8. Focus-outside (`Drawer.test.tsx:507-576`): modal keeps open on a programmatic focus-out; non-modal closes on it; a non-modal dialog stays open when focus lands inside another dialog content still in its exit (`holdExiting`; mirrors `:553`).
  9. Non-modal return: the seven cases of `Drawer.test.tsx:579-748`, ported one by one: `:621` returns focus to the opener, `:637` leaves focus where the user moved it, `:650` no return after a page click, `:662` returns to the page element that last retargeted the drawer, `:677` returns to the trigger when a press did not focus it, `:704` leaves focus in another open drawer, `:737` a `modal` change keeps it open with focus inside.
  10. StrictMode: the modal dialog mounted under `<StrictMode>` opens, traps, and after close leaves no trap entry, `inert` or lock.
  11. `details.cancel()` on each reason keeps the state (uncontrolled); controlled `open` stays until the parent changes it; `setOpen(true, 'shortcut')` and `setOpen(false, 'item-press')` typecheck and report those reasons.
  12. Exit: content and backdrop stay mounted with `data-state=closed` until their `animationend`; positioner `pointer-events:none` during the exit; backdrop and positioner keep their `--layer-index` through it; a backdrop mounted after open (`overlay` toggled) gets the index; no animation → unmount at once.
  13. `checkPattern(content, 'dialog')` = 0 problems (modal).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Primitive story** `lab/primitives/Dialog.stories.tsx`: modal and non-modal, unstyled, closed by default, named handlers.
- [ ] **Step 4. Run the K-gates and the L-gates. Commit:** `refactor(behaviors): add the dialog primitive and a createParts slot override`.

### Task 4: Kernel `scrollArea` primitive (R156)

**Context:** read the plan's Global Constraints, spec §3.1 `primitives/scrollArea/`, R156, R160, recon `scrollarea.md` §2 (all), §3, §4, §7. UI SDK `components/scroll-area/{scroll-area-model,scroll-area-pointer,scroll-area-view,scroll-area}.ts`, `packages/react/src/scroll-area.tsx`, `packages/core/test/scroll-area.test.ts`. Kernel: `behaviors/drag.ts` (`createDragSession`), `behaviors/paintStyle.ts`, `kernel/definePrimitive.ts`, Task 0 `bindTabStop`. Lab hand copy `packages/design-system/src/lab/DropdownMenu/DropdownMenuScrollArea.tsx` (what it does today). `$SP` as above.

**Files:**
- Create in `packages/behaviors/src/primitives/scrollArea/`: `scrollAreaModel.ts`, `scrollAreaModel.test.ts`, `scrollAreaPrimitive.ts`, `ScrollArea.tsx`, `ScrollArea.test.tsx`.
- Create `packages/design-system/src/lab/primitives/ScrollArea.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces:**
- Consumes Task 0 `bindTabStop`, the existing `createDragSession`.
- Produces:
```ts
// scrollAreaModel.ts, ported with Zag constants
export const MIN_THUMB_SIZE = 20;
export function overflows(client: number, scroll: number): boolean;            // strict: scroll > client
export function thumbGeometry(metrics: AxisMetrics, track: number, min?: number): { size: number; offset: number };
export function draggedPosition(/* start scroll, delta px, metrics, track, thumb */): number;
export function jumpPosition(/* pointer offset in track, metrics, track, thumb */): number;  // thumb centred on the pointer
export function scrollSides(el: { scrollTop; scrollLeft; scrollHeight; scrollWidth; clientHeight; clientWidth }, rtl: boolean):
  { top: boolean; bottom: boolean; left: boolean; right: boolean };              // 1 px rule; ≤1 px overflow → neither
export function wheelPixels(event: WheelEvent, lineHeight: number, page: number): { x: number; y: number }; // deltaMode (O8)
// scrollAreaPrimitive.ts
export type ScrollAreaState = { overflowX: boolean; overflowY: boolean };   // starts false/false (O7); no controlled keys
export interface ScrollAreaOptions { tabStop?: boolean }                     // kernel only, default true
export const scrollArea; // name 'scroll-area'; slots root, viewport, content, scrollbar (props: orientation), thumb, corner
```
- Rendered attrs: `data-overflow-x|y` on root, viewport, content, scrollbar and corner; `data-orientation` on scrollbar and thumb. Everything per frame is written in `bind` without a render: viewport `data-at-top|bottom|left|right` and `--scroll-area-overflow-{x,y}-{start,end}`; `data-hover` (root `pointerenter` and every `pointermove`, any pointer type, cleared on `pointerleave` unless `relatedTarget` is inside) on scrollbar, thumb and corner; `data-scrolling` (cleared 1000 ms after the last scroll); `data-dragging`; corner `data-state` and `--corner-width|height`; thumb `--thumb-width|height` and `transform` written on the scrollbar and thumb, never the root.
- Measure: before paint on mount (O7); viewport `scroll`; a `ResizeObserver` on the root, the viewport and the content's children plus a `MutationObserver` on the content (O4); one `IntersectionObserver` pass for a mount while hidden. Guard a missing `ResizeObserver` / `IntersectionObserver` (no throw).
- Pointer: thumb drag through `createDragSession` with `capture:false`, no Escape cancel, document text selection disabled while dragging, a mouse move with `buttons===0` ends it; track press (button 0, on the bar itself) jumps then drags; wheel over a bar scrolls that bar's axis by `wheelPixels`, `preventDefault` unless at that edge, ignores `ctrlKey`, bound per bar in its own `bind` (O5).
- Viewport tab stop: `bindTabStop(viewport, () => tabStop && (overflowX || overflowY))` (O2), where `tabStop` is a kernel-only root option (default true). UI SDK `takesFocus` needs `tabIndex >= 0`, so active-descendant options and `tabindex=-1` menu items do not count; the lab Select list and DropdownMenu pass `tabStop: false` (no new Tab stop or initial-focus candidate; DS marks those viewports `data-no-autofocus`, recon `scrollarea.md` D2). No `dir` attribute (O1): RTL follows the page, x math by sign.
- React: `ScrollAreaRoot`, `ScrollAreaViewport`, `ScrollAreaContent`, `ScrollAreaScrollbar`, `ScrollAreaThumb`, `ScrollAreaCorner`, `useScrollAreaState`.

- [ ] **Step 1. Write the failing tests.**
  - `scrollAreaModel.test.ts`: the UI SDK model cases with Zag constants (min thumb 20, strict overflow), Zag's at-sides cases (≤1 px overflow gives neither side), RTL negative `scrollLeft`, `wheelPixels` for pixel / line / page modes.
  - `ScrollArea.test.tsx` (stub layout with `lab/testing/stubScrollers.ts`-style helpers inside the kernel test): first render has no `data-overflow-*`; flags after mount; `data-at-*` after scroll; `data-scrolling` set then cleared at 1000 ms; hover sets `data-hover` on bar, thumb and corner and leave clears it; thumb size `max(20, track × client/scroll)` and offset formula; drag 50 px → Δ scrollTop formula; track press jumps; wheel over a late-mounted bar scrolls; content child growth re-measures; viewport gets `tabindex=0` when it overflows and holds nothing focusable, none when it holds a button, none with `tabStop: false`; no `ResizeObserver` → no throw.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/primitives/scrollArea/scrollAreaModel.ts`, `scrollAreaModel.test.ts` and the view binds in `scrollAreaPrimitive.ts`, from `packages/core/src/components/scroll-area/*` and `packages/core/test/scroll-area.test.ts`".
- [ ] **Step 4. Primitive story** (vertical, both axes, nested; unstyled).
- [ ] **Step 5. Run the K-gates** (with the primitive-story typecheck and biome). **Commit:** `refactor(behaviors): add the scrollArea primitive`.

### Task 5: Lab ScrollArea, and DropdownMenu / Select on it (`scroll-area-api`)

**Context:** read the plan's Global Constraints, spec §3.2 ScrollArea, §4 `scroll-area-api`, R156, R160, recon `scrollarea.md` (all of it; §1 lists every DS test and e2e, §6 the probe checklist). DS `components/ScrollArea/*`. Lab `DropdownMenu/{DropdownMenuScrollArea,DropdownMenuContent}.tsx`, `Select/SelectContent.tsx`, their `lookParity` configs (`DropdownMenu.test.tsx:727-740`, `Select.test.tsx:1594-1610`), `lab/README.md:468,480` (backlog rows). `$SP` as above.

**Files:**
- Create in `packages/design-system/src/lab/ScrollArea/`: `ScrollArea.tsx`, `ScrollAreaRoot.tsx` (internal), `ScrollAreaViewport.tsx`, `ScrollAreaContent.tsx`, `ScrollAreaScrollbar.tsx`, `ScrollAreaCorner.tsx`, `index.ts`, `API.md`, `ScrollArea.test.tsx`, `ScrollArea.stories.tsx`.
- Delete `lab/DropdownMenu/DropdownMenuScrollArea.tsx`; modify `lab/DropdownMenu/DropdownMenuContent.tsx`, `lab/Select/SelectContent.tsx`, their tests' parity configs, `lab/README.md` (drop the two backlog rows), `lab/MIGRATION.md`.

**Interfaces:**
- Consumes the Task 4 parts and model; the Task 3 `createParts` slot override (`{ as, slot }`).
- Produces exactly spec §3.2:
```ts
interface ScrollAreaProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaViewportProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaContentProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaScrollbarProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  orientation?: 'vertical' | 'horizontal'; // default 'vertical'
}
interface ScrollAreaCornerProps extends ComponentPropsWithRef<'div'>, TestableProps {}
```
- Exports: `ScrollArea`, `ScrollAreaViewport`, `ScrollAreaContent`, `ScrollAreaScrollbar`, `ScrollAreaCorner` and the five Props types.
- The exported `ScrollArea` is typed `(props: ScrollAreaProps) => ReactElement` and renders `ScrollAreaRoot`. `ScrollAreaRoot` (in `lab/ScrollArea/ScrollAreaRoot.tsx`, not in `index.ts`) takes `ScrollAreaProps & { slot?: 'scroll-area' | 'drawer-body' | 'select-list'; tabStop?: boolean }` and is what DrawerBody, SelectContent and DropdownMenuContent import. Each `slot` value is a parts set built once at module scope with `createParts(scrollArea, { root: { as: 'div', slot }, … })`; the root picks the set and provides it in a lab context the other parts read (if parts of two sets cannot share an instance, stop and report). `tabStop` goes to the kernel root option (Task 4).
- Look: DS classes (root `h-full outline-none` + the visibility rules rewritten on `data-slot` with child combinators, O6; viewport `h-full outline-none` + `className`; bar/thumb classes; the DS inline `top/bottom/left/right: 4px` as Tailwind `top-4 bottom-4` / `left-4 right-4 bottom-4`), the viewport native bar hidden by a Tailwind arbitrary variant (the DS `theme/index.css:40-45` rule reads `data-scope`). Content `min-width: fit-content` always (O3 not fixed). Zag's inline geometry, which the look depends on, becomes Tailwind:
  - root `relative` (without it the bars position against the nearest positioned ancestor); the lab DropdownMenu keeps DS DropdownMenuContent's `static` override on its root;
  - viewport `overflow-auto`;
  - scrollbar `absolute touch-none select-none`, plus `end-0` (vertical) or `start-0` (horizontal);
  - corner `absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)`;
  - thumb `h-(--thumb-height)` (vertical) / `w-(--thumb-width)` (horizontal).
- Hand-copy mapping (`DropdownMenuScrollArea` props used at `DropdownMenuContent.tsx:71` and `SelectContent.tsx:131`): `className` → `ScrollAreaRoot`; `viewportClassName` → `ScrollAreaViewport className`; `viewportRef` → `ScrollAreaViewport ref`; `loadMore` → `ScrollAreaViewport data-load-more`; `contentClassName` → `ScrollAreaContent className`; `slot` → the internal `slot`; both pass `tabStop={false}` and keep `data-no-autofocus` on the viewport.
- Test ids: root `{id}`; `--viewport`, `--content`, `--scrollbar` (both bars), `--thumb` (new), `--corner`. A root without `data-testid` does not reset the cascade (#4).

- [ ] **Step 1. Write the failing tests** (`ScrollArea.test.tsx`): port `components/ScrollArea/ScrollArea.test.tsx` by test id (ref forwarding: viewport ref is the scroller, scrollbar ref, root ref; cascade; consumer test id wins; `data-analytics-id` on the viewport); port the three e2e scenarios as unit checks (hover + wheel → thumb `data-hover` and moved transform); add: `className` on viewport and scrollbar lands; `style` on scrollbar lands; root `id` verbatim; no `dir`; nested areas: the outer root's visibility rules do not match the inner thumb (O6, by class/selector check); the `slot` internal prop of `ScrollAreaRoot` gives `drawer-body` / `select-list` on the root; class assertions for the Zag geometry above (root `relative`, viewport `overflow-auto`, scrollbar `absolute touch-none select-none end-0` / `start-0`, corner `absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)`, thumb `h-(--thumb-height)` / `w-(--thumb-width)`); viewport ref callback cleanup runs on unmount (moved from `DropdownMenu.test.tsx:1001`); type tests (the five Props, `Extract<keyof ScrollAreaProps, 'asChild' | 'ids' | 'dir'>` is `never`, `// @ts-expect-error` on `<ScrollArea slot='drawer-body' />`); exports test; `lookParity` Vertical, Horizontal and both-axes fixtures against DS with `aliases` from Ark parts to the lab slots and `labOnlyAttrs` for the thumb test id.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Replace `DropdownMenuScrollArea`** in lab DropdownMenu and Select (Select with `slot='select-list'`) through `ScrollAreaRoot`, by the hand-copy mapping above. Delete the `DropdownMenuScrollArea` import at `DropdownMenu.test.tsx:20` and move its `describe` at `:1001` ("viewportRef cleanup") to `ScrollArea.test.tsx`. The rest of both test files and their `lookParity` cases stay green; update only the parity `aliases` to the new slot names, with a comment. Add to `Select.test.tsx` and `DropdownMenu.test.tsx`: with an overflowing list, the viewport has no `tabindex`, initial focus is unchanged, and Tab from inside the popup moves as before.
- [ ] **Step 4. Stories:** Vertical, Horizontal, Virtualized (kernel `useVirtualizer`, rows precomputed), plus lab-only Both, Nested and RTL. No `Box` wrapper.
- [ ] **Step 5. `API.md`** (sketch, named items O1, O2, O4–O8 fixed, O3 copied, the cascade change) and **`MIGRATION.md`**: append `## scroll-area-api (ScrollArea)` with rows 1–6 of spec §4; under "At the swap": the 11 DS components that render ScrollArea and their `[data-part=viewport]` CSS (`Drawer/classes.ts:23-31`, `CodeSnippetContent.tsx:146-148`, `DropdownMenu/classes.ts:23`, `NotificationCenterBody.tsx:37`), `theme/index.css:40-45`, `ScrollArea.e2e.ts:23` locator → test id, and the DS cascade workarounds that become no-ops.
- [ ] **Step 6. Run the L-gates.**
- [ ] **Step 7. Probe** recon `scrollarea.md` §6 checks 1–13 (check 2 includes a bar-geometry assertion: each bar's and the corner's `getBoundingClientRect()` relative to the root, DS vs lab) with `$SP/step10/probes/scrollarea.mjs`, DS `layout-scrollarea--*` against the lab stories, and lab DropdownMenu / Select long lists against their DS halves. Record results.
- [ ] **Step 8. Commit:** `refactor(design-system): add the lab ScrollArea and move DropdownMenu and Select onto it`.

### Task 6: Lab panel core and lab Dialog (`dialog-api`)

**Context:** read the plan's Global Constraints and Review Focus 1–4, spec §2 Dialog, §3.2 Dialog/Drawer, §4 `dialog-api`, R147–R155, recon `dialog.md` (all of it; §1.5 and §1.6 list every DS test and e2e, §6 the probe checklist) and `drawer.md` §1.3, §2.4, §2.6. DS `components/Dialog/*`, `components/Drawer/{classes.ts,constants.ts,DrawerHeader.tsx,DrawerClose.tsx,DrawerBody.tsx,DrawerFooter.tsx,DrawerFooterControls.tsx,DrawerNestingContext.tsx,DrawerTitle.tsx,DrawerDescription.tsx}`, `components/Overlay/Overlay.tsx`, `theme/components/{drawer,dialog}.css`. Lab: `Popover/usePortalContainer.ts`, `Tooltip/*` (the close tooltip), `Tabs/*` (WithTabs), `Select/*`, `DropdownMenu/*`. `$SP` as above.

**Files:**
- Create in `packages/design-system/src/lab/Drawer/internal/`: `parts.ts` (the two parts sets), `PanelContext.ts`, `NestingContext.tsx` (DS `DrawerNestingContext` rewritten without hand memo), `PanelContent.tsx`, `PanelHeader.tsx`, `PanelTitle.tsx`, `PanelDescription.tsx`, `PanelBody.tsx`, `PanelFooter.tsx`, `PanelFooterControls.tsx`, `PanelClose.tsx`, `PanelTrigger.tsx`.
- Create in `packages/design-system/src/lab/Dialog/`: `Dialog.tsx`, `DialogTrigger.tsx`, `DialogContent.tsx`, `DialogHeader.tsx`, `DialogTitle.tsx`, `DialogDescription.tsx`, `DialogBody.tsx`, `DialogFooter.tsx`, `DialogFooterControls.tsx`, `DialogClose.tsx`, `index.ts`, `API.md`, `Dialog.test.tsx`, `Dialog.stories.tsx`.
- Modify `lab/MIGRATION.md`.
- Conditional (Step 6 R148 fallback only): `packages/behaviors/src/behaviors/modal.ts` and `modal.test.ts`, in a separate commit `refactor(behaviors): fall back to padding-only scroll lock`.

**Interfaces:**
- Consumes Task 3 (`createDialogParts` with `{ as, slot }`, whose `Content` wrapper provides `LayerParentContext` and passes `parentLayer`; `DialogReason`), Task 5 internal `ScrollAreaRoot` with `slot='drawer-body'`, lab `Tooltip`, `usePortalContainer`, DS `Button`, `Kbd`, `Overlay` (by path).
- **Parts sets** (`internal/parts.ts`): `dialogParts = createDialogParts({ root: null, trigger: 'button', backdrop: 'div', positioner: 'div', content: { as: 'div', slot: 'dialog-content' }, title: { as: 'h2', slot: 'drawer-title' }, description: { as: 'div', slot: 'drawer-description' }, close: { as: 'button', slot: 'drawer-close' } })`; `drawerParts` the same with `content: { as: 'div', slot: 'drawer-content' }` (Task 7 uses it). The lab `Dialog` / `Drawer` root renders `parts.Root`. Trigger, backdrop and positioner keep the kernel slots (`dialog-trigger`, `dialog-backdrop`, `dialog-positioner`). `PanelContext` carries `{ kind: 'dialog' | 'drawer'; parts; closeOnEscape; overlay; modal; width }`.
- **Core parts** (each a component with `displayName`, props `ComponentPropsWithRef<tag> & TestableProps`, `className` and rest forwarded, `data-slot` kept from DS): `PanelHeader` (`drawer-header`; groups Title + Description in a column; auto-renders `PanelClose` unless a `PanelClose` is a direct child), `PanelTitle`, `PanelDescription`, `PanelBody` (`ScrollAreaRoot slot='drawer-body'` with test id `--body` > viewport > content `data-slot='drawer-scroll-area-content'`, `min-w-0!`, the DS border-on-scroll classes rewritten from `[data-part=viewport]` to `[data-slot=scroll-area-viewport]`; children keep the outer cascade, so a cascading part inside the body derives `{id}--x`, not DS `{id}--body--x`: `scroll-area-api` #4, `dialog-api` #11, `drawer-api` #12), `PanelFooter` (`drawer-footer`), `PanelFooterControls` (`placement`, `drawer-footer-controls`), `PanelClose` (default: ghost/neutral/small DS `Button` with `X`, `aria-label` `Close dialog` / `Close drawer` by kind, lab Tooltip "Close" + `<Kbd>ESC</Kbd>` when `closeOnEscape`, focus swallowed in capture so the tooltip opens on hover only; `asChild` gives a bare close that still gets the cascaded `--close` test id, O5), `PanelTrigger` (`asChild`, `value?: string` native only).
- **Nesting:** `NestingContext` counts open same-kind descendants transitively through the React tree; the content gets `data-has-nested-same` and `--nested-same-kind-count` (written with `style.setProperty` in a ref callback, not a `style` prop).
- **Dialog API (produces), exactly spec §3.2:**
```ts
export type DialogOpenChangeReason = 'trigger-press' | 'close-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close';
export type DialogOpenChangeDetails = ChangeDetails<DialogOpenChangeReason>;
export interface DialogProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  modal?: boolean; overlay?: boolean; closeOnEscape?: boolean;   // default true
  closeOnInteractOutside?: boolean;                              // default true; → kernel closeOnOutsidePress
  width?: number | string;                                       // default 560; reactive
  id?: string;
}
```
  Parts and Props: `DialogTrigger(+Props)`, `DialogContent(+Props)` (div props, `ref`, `asChild`; a consumer `data-testid` wins over `--content`, O1), `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter`, `DialogFooterControls`, `DialogClose` (+Props each; the inner ones alias the core parts). `index.ts` also exports `DialogOpenChangeDetails`, `DialogOpenChangeReason`.
- `DialogContent` DOM: kernel `Portal` (container from `usePortalContainer`) > `{overlay && <Backdrop asChild><Overlay /></Backdrop>}` + `Positioner` (`drawerPositionerVariants` classes + `fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0`) > `Content` (`drawerContentVariants` + `flex flex-col min-h-0`, slide from bottom 25 %, `origin-top`, the y-axis push-back classes, the header padding override, `width` through `style`). Test ids `--positioner` and `--overlay` (the backdrop; new, named as DS `TourOverlay` and the lab Tour).

- [ ] **Step 1. Write the failing tests** (`Dialog.test.tsx`):
  - port every case of `components/Dialog/Dialog.test.tsx` by test id: pass-through on content / trigger / asChild trigger / default close / asChild close / footer buttons; `role=dialog`; explicit close suppresses the auto close; the auto close is labelled `Close dialog` (O4, the DS test says "Close drawer": replaced and named); ghost/neutral styling; analytics across open/close; header grouping; `aria-describedby` only with a description and never dangling (O7); nesting replaced by the `NestingContext` count test (the DS `DrawerAncestorIdsContext` test is replaced and named, R152);
  - port `Dialog.e2e.ts` interactions as unit tests: trigger opens; backdrop press closes (no retry); close button closes; nested trigger opens level 2; Escape closes; `closeOnEscape=false` keeps it; WithNested level 1 has `data-has-nested-same` and count 1 with level 2 open, 2 with level 3; a lab Select and DropdownMenu inside a nested dialog open, are not inert, and choosing an option closes the popup only; Escape with the Select open closes the Select only;
  - `width` change after mount re-renders the width (O2); `closeOnInteractOutside=false` keeps it open on a backdrop press;
  - **Review Focus 4:** `details.cancel()` on `escape`, `outside-press` and `close-press` keeps it open (uncontrolled);
  - `DialogClose asChild` gets the cascaded `--close` (O5); a consumer `data-slot` on `DialogContent` does not land (#6);
  - a default `DialogClose` placed inside `DialogBody` of `<Dialog data-testid='d'>` derives `d--close` (DS: `d--body--close`; #11);
  - a lab DropdownMenu item that opens a controlled lab Dialog (no `DialogTrigger`): after close, focus is on the menu trigger (recon `dialog.md` §6 check 12);
  - mounted under `<StrictMode>`: open, close, then no `inert`, lock or trap left;
  - type tests: the Props above; `Equals<DialogOpenChangeReason, …>`; removed `closeOnOutsideClick`, `minWidth`, `maxWidth`, `kind`, `onInteractOutside`, `onEscapeKeyDown` (`@ts-expect-error`); `DialogPositioner` not exported; exports test;
  - `checkPattern(content, 'dialog')` = 0 problems;
  - `lookParity` for Basic, WithFooter, WithDescription, WithFooterLeftActions, Scrollable, NoOverlay and WithTabs open, against DS, with `aliases` / `labOnlyAttrs` for the new slots (`dialog-content`, `dialog-positioner`, `dialog-backdrop`, `dialog-trigger`) and `ignoreAttrs` for Ark-only attributes.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** one lab story per DS story: Basic, WithFooter, WithDescription, WithFooterLeftActions, Sizes, CustomSizes, Scrollable, WithInputAtEdge, WithInputAtEdgeScrollable, WithNestedSelect (lab Select + lab DropdownMenu), Controlled, NoClosableOnEsc, NoOverlay, WithNested, WithTabs (lab Tabs); WithNestedCalendar omitted (named in `API.md`); WithNestedDrawer lands in Task 7. All closed, named handlers, no `ContentPlaceholder`.
- [ ] **Step 4. `API.md`** (sketch; migration table; named items O1, O2, O4, O5, O6, O7, O8 fixed; OB-M2, OB-M3, OB-M5, M12; the first-frame press; close tooltip on hover only and non-modal Escape copied; `--layer-index` counting tooltips). **`MIGRATION.md`:** append `## dialog-api (Dialog)` with rows 1–11 of spec §4 (row 4 with its recipes) and the "Not breaking" line; under "At the swap": `Dialog.e2e.ts` `[data-scope="dialog"]` locators → test ids, `Dialog.figma.ts`, the `patternBaseline` Dialog snapshot, guideline stories (confirmation-dialogs, create-edit-forms, filtering, templates), Toast / InlineEdit / Tooltip stories that open a Dialog, Tooltip `WithNestedDialog` and HoverCard check 19, `CodeSnippetFrame` and every `@zag-js/*` / Ark overlay import in `components/` and `lib/` in the same release (R155).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `dialog.md` §6 checks 1–15 and `modal-kernel.md` §7 checks 1–6, 8–11 with `$SP/step10/probes/dialog.mjs` (classic scrollbar as in Task 0). R148: if backdrop / positioner widths differ from the Task 0 DS numbers, switch `lockScroll` to padding only (delete the gutter branch in `behaviors/modal.ts`, update its test, rerun the K-gates, commit it separately as `refactor(behaviors): fall back to padding-only scroll lock`) and record it. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab Dialog on the dialog primitive with a shared panel core`.

### Task 7: Lab Drawer (`drawer-api`)

**Context:** read the plan's Global Constraints and Review Focus 1, 2, 4 and 7, spec §2 Drawer, §3.2, §4 `drawer-api`, R149, R150, R152–R155, recon `drawer.md` (all of it; §1.6–§1.7 list every DS test and e2e, §6 the probe checklist). DS `components/Drawer/*` (`DrawerResizeHandle.tsx`, `DrawerPositioner.tsx`, `DrawerContent.tsx`, `useNonModalFocusReturn.ts`, `Drawer.test.tsx`, `Drawer.e2e.ts`, `Drawer.stories.tsx`). Task 6 files in `lab/Drawer/internal/` and `lab/Dialog/`. Kernel `kernel/definePrimitive.ts`, `kernel/createChange.ts`, and the lab precedent `lab/Canvas/examples/resize.primitive.ts`. `$SP` as above.

**Files:**
- Create `packages/design-system/src/lab/Drawer/internal/drawerWidth.primitive.ts` (+ its cases in `Drawer.test.tsx`).
- Create in `packages/design-system/src/lab/Drawer/`: `Drawer.tsx`, `DrawerTrigger.tsx`, `DrawerContent.tsx`, `DrawerHeader.tsx`, `DrawerTitle.tsx`, `DrawerDescription.tsx`, `DrawerBody.tsx`, `DrawerFooter.tsx`, `DrawerFooterControls.tsx`, `DrawerClose.tsx`, `DrawerResizeHandle.tsx`, `index.ts`, `API.md`, `Drawer.test.tsx`, `Drawer.stories.tsx`.
- Modify `lab/Dialog/Dialog.stories.tsx` (add WithNestedDrawer), `lab/Dialog/Dialog.test.tsx` (Dialog > Drawer push-back case), `lab/MIGRATION.md`.

**Interfaces:**
- Consumes Task 6: `drawerParts`, `PanelContext` (`kind: 'drawer'`), `NestingContext`, the core parts; Task 3 non-modal focus return (built into the primitive).
- Produces exactly spec §3.2:
```ts
export type DrawerOpenChangeReason = DialogOpenChangeReason;   // same members, own name
export type DrawerOpenChangeDetails = ChangeDetails<DrawerOpenChangeReason>;
export type DrawerWidthChangeReason = 'drag';
export type DrawerWidthChangeDetails = ChangeDetails<DrawerWidthChangeReason>;
export type DrawerWidthCommitReason = 'drag';
export type DrawerWidthCommitDetails = { reason: DrawerWidthCommitReason; event?: Event };   // notification
export type DrawerResizeStartDetails = { event: MouseEvent };
export interface DrawerProps extends Omit<DialogProps, 'width' | 'onOpenChange'> {
  onOpenChange?: (open: boolean, details: DrawerOpenChangeDetails) => void;
  width?: number | string; defaultWidth?: number | string;                     // default 640
  onWidthChange?: (width: number, details: DrawerWidthChangeDetails) => void;
  onWidthCommit?: (width: number, details: DrawerWidthCommitDetails) => void;  // the last accepted width
  minWidth?: number; maxWidth?: number;                                        // 400 / 1130
}
export interface DrawerResizeHandleProps extends Omit<ComponentPropsWithRef<'button'>, 'children'>, TestableProps {
  onResizeStart?: (details: DrawerResizeStartDetails) => void;   // conventions §2: action handlers get details
}

// internal/drawerWidth.primitive.ts (lab-only definePrimitive, Canvas examples precedent; no DOM slots)
export type DrawerWidthState = { width: number | string | undefined };   // controlled: ['width']
export interface DrawerWidthOptions {
  width?: number | string; defaultWidth?: number | string;
  onWidthChange?: (width: number, details: ChangeDetails<'drag'>) => void;
}
export interface DrawerWidthApi { width(): number | string | undefined; setWidth(width: number, reason: 'drag', event?: Event): boolean }
export const drawerWidth; // name 'drawer-width'; setWidth runs createChange('width', …), so details have cancel()/canceled
```
  Parts as Dialog (`Drawer`, `DrawerTrigger`, `DrawerContent` with `data-slot='drawer-content'`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, `DrawerFooterControls`, `DrawerClose`, `DrawerResizeHandle`, each with Props) plus the details types above, `DrawerResizeStartDetails` included.
- `width` is a triad (§1) in `drawerWidth`, composed under the Drawer root: uncontrolled from `defaultWidth` read once; controlled `width` follows the prop; `onWidthChange` details are the kernel `createChange` object passed through as is (R134), so `details.cancel()` keeps the width. A string width (`'50%'`, `'900px'`) becomes px on the first drag move. `behaviors/resize.ts` `createResize` and `bindDrag` are not used: they start on `pointerdown`, which the DS mousedown contract below rules out.
- `DrawerContent` DOM: Portal > `{overlay && backdrop}` + positioner (`drawerPositionerVariants({ isResizing })` (gives `transition-transform` when not resizing, as DS) + `fixed inset-0 flex justify-end p-8`; non-modal adds `pointer-events-none [&>*]:pointer-events-auto`) > content (`drawerContentVariants`, `h-full`, slide right 25 %, `origin-left`, x-axis push-back, `transition-none` while resizing).
- `DrawerResizeHandle`: a `<button aria-label="Resize">` (O1 / #11) at the left edge with the DS classes (`w-12`, brand bar on hover or drag), lab Tooltip "Drag to resize" `placement='left'`, open only while hovered and not dragging. The drag starts from the handle's `onMouseDown`, as DS (`DrawerResizeHandle.tsx:111-130`): call the consumer `onMouseDown` first and stop if it called `preventDefault`; then `preventDefault` the mousedown (focus does not move to the handle, no text selection starts); then document `mousemove` / `mouseup` with rAF coalescing (≈ the 16 ms throttle). Mouse only: touch and pen do not resize (DS parity; there is no mousedown for them). Start width = the content's `offsetWidth`; width = `clamp(start + (startX − x), min, max)`; `data-resizing` on the handle and the content while dragging; press → `onResizeStart({ event })`; each move → `drawerWidth.setWidth(w, 'drag', e)` → `onWidthChange(w, details)` (cancelable); release → `onWidthCommit(lastAccepted, { reason: 'drag', event })`, where `lastAccepted` is the last width not canceled, not the last pointer width. No keyboard resizing (non-goal).

- [ ] **Step 1. Write the failing tests** (`Drawer.test.tsx`):
  - port every case of `components/Drawer/Drawer.test.tsx` by test id: pass-through and handler composition (trigger, close asChild, handle `onMouseDown` `:132`); the veto hooks replaced by `onOpenChange` details (`reason` `escape` / `outside-press` / `focus-outside`, `details.cancel()`), named; resize start/commit (`onResizeStart({ event })` on mousedown, `onWidthCommit(width)` on mouseup, equal to what DS `onResizeEnd` would get); header grouping and `aria-describedby`; the overlay hand-off cases `:389-505` pass by design (logical parents), including `:444-476` (a Drawer beside the closing `DialogContent` stays open, because only `DialogContent` provides `LayerParentContext`); the focus-outside cases `:507-576` (modal ignores a programmatic focus-out, non-modal closes on it, and `:553` focus inside an exiting dialog layer keeps a non-modal Drawer open, through `holdExiting`); the seven non-modal focus-return cases `:579-748` (`:621`, `:637`, `:650`, `:662`, `:677`, `:704`, `:737`, as Task 3 test 9); the `--layer-index` fallback (`:750-757`);
  - resize handle (DS mousedown contract): a consumer `onMouseDown` that calls `preventDefault` leaves the width unchanged and fires no `onResizeStart`; `document.activeElement` does not move on press; the mousedown is `defaultPrevented`; a touch or pen `pointerdown` does not resize; the positioner has `transition-transform` except while resizing;
  - port `Drawer.e2e.ts` interactions: no push-back when a Dialog opens inside (`data-has-nested-same` absent); a lab Select and DropdownMenu above a nested drawer are interactive; open; overlay press closes (no retry); close button; nested open; a 400 px drag widens within `[min, max]` with the `data-resizing` handshake; non-modal Escape returns focus to the trigger; the close button returns focus without scrolling; a page press dismisses without refocus; `:235` a drag resize changes the content width a child `ResizeObserver` sees (stubbed `ResizeObserver`, ResizableWithOverflowList); `:277` the `drawer-scroll-area-content` keeps `min-w-0!` and the body content classes, so a long value truncates (LongValues, class assertion);
  - **Review Focus 7:** `defaultWidth={800}` then a prop change → unchanged; controlled `width` follows; a drag with `onWidthChange` calling `details.cancel()` keeps the width (uncontrolled) and `onWidthCommit` reports the last accepted width; `details.canceled` is true after `cancel()`; `'50%'` → px on the first move;
  - type tests: `Equals<Parameters<NonNullable<DrawerResizeHandleProps['onResizeStart']>>, [DrawerResizeStartDetails]>`;
  - **Review Focus 4:** `details.cancel()` on open-change reasons;
  - Dialog > Drawer and Drawer > Dialog: no push-back; Drawer > Drawer ×3: counts 1 and 2;
  - type tests (removed: `closeOnOutsideClick`, `kind`, `onInteractOutside`, `onEscapeKeyDown`, `DrawerResizeHandle onResizeEnd`; not exported: `useDrawerContext`, `DrawerPositioner`, `DrawerOverlay`, `DrawerPortal`, `drawerContentVariants`, `drawerPositionerVariants`, `useNestedSameKindCount`, `DrawerKind`, `DrawerAncestorIdsProvider`, `DrawerInteractOutsideEvent`); exports test;
  - `checkPattern(content, 'dialog')` = 0 problems (the handle has a name now);
  - `lookParity` for Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions, Resizable, Scrollable, NoOverlay and WithTabs open.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** one per DS story (Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions, Sizes, CustomSizes, Resizable with `defaultWidth` 800 / `'900px'` / `'50%'`, ResizableWithOverflowList, LongValues, Scrollable, Controlled, NoClosableOnEsc, NoOverlay, NonModal, WithNested, WithNestedDialog, WithNestedSelect with lab Select + DropdownMenu, WithTabs with lab Tabs; if a DS part a story needs reaches Ark, use its lab twin or omit the story and name it). Add Dialog `WithNestedDrawer`.
- [ ] **Step 4. `API.md`** (migration table; named items O1–O5 of `drawer.md` §7, R153, R154; non-modal Escape closes whatever has focus, copied). **`MIGRATION.md`:** append `## drawer-api (Drawer)` with rows 1–12 of spec §4 (row 4 with the `dialog-api` #4 recipes) and the "Not breaking" line (`onResizeStart()` gets a details argument); under "At the swap": `Drawer.e2e.ts` `[data-scope="dialog"]` locators (`:116,118,219,345`) → test ids, `Drawer.figma.ts`, guideline stories (complex-drawer, detail-drawer, create-edit-forms, confirmation-dialogs), the lab Stepper `InDrawer` story moves to the lab Drawer, core-frontend `<Drawer kind="dialog">` ×2 review.
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `drawer.md` §6 checks 1–21 with `$SP/step10/probes/drawer.mjs` (and `modal-kernel.md` §7 check 7, 10, 11), plus the two DS e2e scenarios with no unit oracle: `Drawer.e2e.ts:235` (ResizableWithOverflowList reflows when dragged wider) and `:277` (LongValues truncates). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab Drawer with a width triad on the shared panel core`.

### Task 8: Kernel `shortcut.ts` and `command` primitive (R157, R161)

**Context:** read the plan's Global Constraints, spec §3.1 `shortcut.ts` and `primitives/command/`, R157, recon `searchmodal.md` §2 "Hotkey" and "List engine", §3, §4, §7 D1, D5, D7, D9–D11. UI SDK `foundation/platform/platform.ts:200-270` (`matchesKey`, `matchesShortcut`, `isApple`), `components/command/{command,command-api,command-parts}.ts`, `foundation/focus/press-keeps-focus.ts`, tests `packages/core/test/{shortcuts,command}.test.ts`. Kernel templates: `primitives/select/selectPrimitive.ts:1430-1460` (`aria-activedescendant`, item `focus: 'active-descendant'`), `collections/collection.ts`, `behaviors/scrollToItem.ts`. `$SP` as above.

**Files:**
- Create `packages/behaviors/src/behaviors/shortcut.ts`, `shortcut.test.ts`.
- Create in `packages/behaviors/src/primitives/command/`: `commandPrimitive.ts`, `Command.tsx`, `Command.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Command.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
// shortcut.ts, ported
export function isApple(): boolean;
export function matchesKey(event: KeyboardEvent, key: string): boolean;  // event.key first; event.code only when the typed char is not a Latin letter or digit
export function matchesShortcut(event: KeyboardEvent, shortcut: string, apple?: boolean): boolean;
export function bindShortcut(doc: Document, match: (event: KeyboardEvent) => boolean, handler: (event: KeyboardEvent) => void): () => void;
// bindShortcut: document keydown (bubble), skips event.repeat, event.defaultPrevented and event.isComposing; calls preventDefault before handler
// (for the SearchModal hotkey, skipping defaultPrevented / isComposing is SM-B14: DS checks only `repeat`)

// commandPrimitive.ts (slim UI SDK command: keyboard, ARIA, highlight, query; no filter, items, pages, pending, controller)
export type CommandReason = 'input-change' | 'clear-press' | 'item-press' | 'keyboard' | 'pointer' | 'imperative';
export interface CommandOptions {
  query?: string; defaultQuery?: string;
  onQueryChange?: (query: string, details: ChangeDetails<CommandReason>) => void;   // property syntax (conventions §2)
  autoHighlight?: boolean;   // default true: the first enabled item is highlighted whenever the list or query changes
  loop?: boolean;            // default true
}
export type CommandState = { query: string; highlighted: string | null };   // controlled: ['query']
export interface CommandApi { setQuery(q: string, reason?: CommandReason, event?: Event): boolean; highlight(key: string | null): void; highlighted(): string | null }
export const command; // name 'command'; slots root, input, list, item (props: value, disabled), group, groupLabel, empty
```
- `input`: `role=combobox`, `aria-expanded=true`, `aria-autocomplete=list`, `aria-controls` = list id, `aria-activedescendant` = highlighted item id; ArrowDown/Up move the highlight over enabled items in mounted order, wrapping when `loop` (none when there are none); Enter (not while `isComposing`) `.click()`s the highlighted item element; typing → `setQuery(value, 'input-change')` and re-highlights the first item. The input handles **only** ArrowUp, ArrowDown and Enter. Not ported from UI SDK `onInputKeyDown` (`command-api.ts:270-281`): Escape (its `setQuery('', 'escape-key')` ignores `defaultPrevented`; Escape is left to the dialog layer, which closes and leaves the query, DS), PageUp/PageDown, Home/End and Cmd+Arrow (they stay with the input caret, recon `searchmodal.md` check 6).
- Item keys: an item's key is `value ?? view.id('item', <mount order>)`; `highlighted()` returns that key, `highlight(key)` takes it.
- `list`: `role=listbox`, `aria-labelledby` = input id. `group`: `role=group`, `aria-labelledby` the mounted label. `empty`: plain.
- `item`: `role=option`, `id`, `tabIndex=-1`, `aria-selected` and `data-highlighted` when highlighted, `aria-disabled` + `data-disabled` when disabled, `focus: 'active-descendant'`; `pointerdown` `preventDefault` (focus stays in the input, `pressKeepsFocus`); `pointermove` highlights (never `pointerenter`; never scrolls); a keyboard highlight scrolls into view `block: 'nearest'`; a click on a disabled item is prevented (a disabled `asChild` link does not navigate). Item order comes from mounted items, never render-time DOM queries.
- React: `CommandRoot`, `CommandInput`, `CommandList`, `CommandItem`, `CommandGroup`, `CommandGroupLabel`, `CommandEmpty`, `useCommandState`.

- [ ] **Step 1. Write the failing tests.**
  - `shortcut.test.ts`: port the UI SDK `shortcuts.test.ts` match cases; add `key:'л' code:'KeyK'` and `key:'K'` (Caps Lock) match `k`; Dvorak `key:'k' code:'KeyV'` matches `k` and `key:'v' code:'KeyK'` does not; `bindShortcut` ignores `repeat`, `defaultPrevented`, `isComposing` (a keydown another listener already `preventDefault`ed does not reach the handler).
  - `Command.test.tsx`: ARIA wiring; items with no `value` get distinct keys, `highlighted()` returns the highlighted one's key and `highlight(key)` moves to it; Escape, PageUp/PageDown, Home/End and Cmd+ArrowDown on the input change neither the highlight nor the query and are not `defaultPrevented` by the command; autoHighlight on mount and after typing; ArrowDown/Up wrap and skip disabled; Enter clicks the highlighted item (a consumer `onClick` runs; an `<a href>` item gets a click); Enter during composition does nothing; pointermove highlights, pointerenter alone does not; pointerdown keeps focus in the input; a disabled link click is prevented; `autoHighlight=false` highlights nothing until an arrow; controlled `query` stays until the parent changes it; `details.cancel()` on `input-change` keeps the query; `checkPattern(input, 'combobox')` = 0 problems.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/behaviors/shortcut.ts` and `shortcut.test.ts`, from `packages/core/src/foundation/platform/platform.ts` and `packages/core/test/shortcuts.test.ts`"; "`src/primitives/command/*` and its `pressKeepsFocus` item rule, from `packages/core/src/components/command/*` and `foundation/focus/press-keeps-focus.ts`". `ponytail:` note on the primitive naming what is skipped (filter, items, pages, pending, controller) and when to add it.
- [ ] **Step 4. Primitive story.** **Run the K-gates** (with the primitive-story typecheck and biome). **Commit:** `refactor(behaviors): add a shortcut matcher and the command primitive`.

### Task 9: Lab SearchModal (`search-modal-api`)

**Context:** read the plan's Global Constraints and Review Focus 2–4, spec §2 SearchModal, §3.2 SearchModal, §4 `search-modal-api`, R157, recon `searchmodal.md` (all of it; §2 has the probed oracle bugs SM-B1…B13, §6 the probe checklist) and its probe scripts `$SP/step10-recon/probe/{probe,probe2}.mjs` (scratchpad only, R97; if gone, rebuild from §6 and the baseline numbers in the measurements doc). DS `components/SearchModal/*`. Task 0 measurements "Oracle baseline" (SearchModal numbers). Lab `Dialog/` and `Drawer/internal/` for the portal/backdrop pattern. `$SP` as above.

**Files:**
- Create in `packages/design-system/src/lab/SearchModal/`: `SearchModal.tsx`, `SearchModalTrigger.tsx`, `SearchModalContent.tsx`, `SearchModalInput.tsx`, `SearchModalBody.tsx`, `SearchModalGroup.tsx`, `SearchModalGroupLabel.tsx`, `SearchModalItem.tsx`, `SearchModalEmpty.tsx`, `SearchModalFooter.tsx`, `parts.ts`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `SearchModal.test.tsx`, `SearchModal.stories.tsx`.
- Modify `lab/MIGRATION.md`.

**Interfaces:**
- Consumes Task 3 `createDialogParts` (slot overrides; its Content provides `LayerParentContext`), Task 3 `createParts` override for the command set, Task 8 `command`, `bindShortcut`, `matchesKey`, the kernel `Slot`, `Portal`, lab `usePortalContainer`, DS `Overlay`, `Kbd`, `Loader`, `Text`, icons, `components/SearchModal/classes.ts` (by path).
- Produces exactly spec §3.2:
```ts
export type SearchModalOpenChangeReason = 'trigger-press' | 'shortcut' | 'escape' | 'outside-press' | 'close-press' | 'item-press' | 'parent-close';
export type SearchModalOpenChangeDetails = ChangeDetails<SearchModalOpenChangeReason>;
export type SearchModalQueryChangeReason = 'input-change' | 'clear-press' | 'imperative';
export type SearchModalQueryChangeDetails = ChangeDetails<SearchModalQueryChangeReason>;
export type SearchModalItemSelectDetails = { event: Event };
export interface SearchModalProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SearchModalOpenChangeDetails) => void;
  query?: string; defaultQuery?: string;
  onQueryChange?: (query: string, details: SearchModalQueryChangeDetails) => void;
  autoHighlight?: boolean;   // default true
}
export interface SearchModalItemProps extends Omit<ComponentPropsWithRef<'button'>, 'onSelect'>, TestableProps {
  asChild?: boolean; disabled?: boolean; closeOnSelect?: boolean; value?: string;
  onSelect?: (details: SearchModalItemSelectDetails) => void;
}
export interface SearchModalInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'>, TestableProps {
  loading?: boolean;
}
```
  Other parts and Props: `SearchModalTrigger`, `SearchModalContent` (`aria-label` default `'Search'`, author wins), `SearchModalInput` (as above; `ref`, rest props incl. a consumer `data-testid` and analytics attributes, `className`, and a consumer `onChange` (native event, composed with the kernel handler, conventions §5) land on the `<input>`, as DS; the cascaded `--input` test id stays on the wrapper div), `SearchModalBody`, `SearchModalGroup`, `SearchModalGroupLabel`, `SearchModalEmpty`, `SearchModalFooter`. No context hook.
- Parts set (`parts.ts`): `createDialogParts({ root: null, … })` with `trigger: { as: 'button', slot: 'search-modal-trigger' }`, `content: { as: 'div', slot: 'search-modal-content' }`; `command` with `input: { as: 'input', slot: 'search-modal-input-field' }` (new, named), `list: { as: 'div', slot: 'search-modal-body' }`, `item: { as: 'button', slot: 'search-modal-item' }`, `group`, `groupLabel`, `empty` with the DS `search-modal-*` slots.
- Root: `<div class="contents" data-slot="search-modal" data-testid>` (kept, D6) around the dialog root (`closeOnEscape`, `closeOnOutsidePress` true) and the command root. Hotkey: `bindShortcut(document, e => (e.metaKey || e.ctrlKey) && matchesKey(e, 'k'), toggle)` with reason `shortcut`; it toggles uncontrolled state too (SM-B6); Shift / Alt are not checked (DS parity); a keydown already `defaultPrevented` (e.g. an editor's Ctrl+K) or composing does not toggle (SM-B14, named in `API.md`, the measurements doc and `MIGRATION.md` S5). The dialog is the logical child of an enclosing lab Drawer/Dialog content, so the parent's close reaches it as `parent-close`. Escape closes the dialog and leaves the query (the command input does not handle Escape, Task 8).
- Query: on each open, an uncontrolled query resets to `defaultQuery ?? ''`; a non-empty controlled query gets `onQueryChange('', { reason: 'imperative' })` (SM-B4).
- Content: positioner `fixed inset-0 flex items-start justify-center pt-[10vh]` with z from `--layer-index` (backdrop + 1, SM-B12); the DS content classes; the dialog's initial focus lands on the input.
- Input: the DS wrapper div (`data-slot='search-modal-input'`, test id `--input`) with the Search icon or `Loader`, the kernel input, Clear (`tabIndex=-1`, `aria-label="Clear search"`, `clear-press`, refocuses the input) and Close (`tabIndex=-1`, `aria-label="Close"`, `Kbd ESC`, `close-press`).
- Item: `onClick` (consumer) → `onSelect({ event })` → close with `item-press` when `closeOnSelect` (default true); `asChild` via the kernel `Slot`.

- [ ] **Step 1. Write the failing tests** (`SearchModal.test.tsx`; DS has no tests, so every recon §6 row is a unit test):
  - open paths: trigger click, trigger Enter/Space, Ctrl+K and Meta+K toggle (also with focus in the input), `key:'л' code:'KeyK'` and `key:'K'` open (SM-B5), a `repeat` keydown toggles nothing (SM-B10), uncontrolled hotkey works (SM-B6); reasons `trigger-press` / `shortcut`;
  - focus: the input is focused after open; Tab and Shift+Tab stay on the input (rows `tabIndex=-1`, S2); focus returns to the trigger on Escape, outside press and item select, and to the opener button with no trigger;
  - keys: row 0 highlighted after a keyboard open (`data-highlighted`, `aria-activedescendant`; SM-B1); ArrowDown → row 1, wraps; disabled rows skipped; Enter runs the highlighted row (`location.hash` on an `<a>` item, consumer `onClick` once); Enter during composition does nothing (SM-B11); typing re-highlights row 0;
  - pointer: pointermove highlights, a mount under a resting cursor does not (SM-B2); no scroll on pointer highlight (SM-B13); click → `onClick` → `onSelect` → close; `closeOnSelect=false` stays open with focus in the input; a disabled `asChild` link does not navigate (SM-B8);
  - query: Clear empties and refocuses (`clear-press`); reopen after typing shows `''` and fires `onQueryChange('', { reason: 'imperative' })` for a controlled non-empty query (SM-B4);
  - z: positioner z follows `--layer-index` inside a lab Drawer (SM-B12); closing that parent Drawer closes the SearchModal with `onOpenChange(false, { reason: 'parent-close' })` (InDrawer);
  - Escape with a non-empty query closes the SearchModal and fires no `onQueryChange`; Home/End in the input do not change the highlight;
  - a Ctrl+K keydown that another listener already `preventDefault`ed does not toggle (SM-B14);
  - `SearchModalInput` pass-through: `ref`, `className`, a consumer `data-testid`, `data-analytics-id` and a consumer `onChange` (native event; the query still updates) land on the `<input>`, the cascaded `--input` on the wrapper; `Equals` on `SearchModalInputProps` keys against DS, with `onChange` and `defaultValue` named;
  - **Review Focus 4:** `details.cancel()` on open `escape` and on `input-change`;
  - test ids `search--trigger|content|input|body|group|group-label|item|empty|footer` on the DS elements; analytics attributes on trigger, input, item, content;
  - content `aria-label` `Search` by default, author wins (SM-B7);
  - type tests and exports test (`useSearchModalContext` absent);
  - `checkPattern(content, 'dialog')` and `checkPattern(input, 'combobox')` = 0 problems;
  - `lookParity` for Basic, Scrollable, DisabledItems and EmptyRecents open, `ignoreSlots` for the new `search-modal-input-field` and the dialog backdrop / positioner slots.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** Basic, EmptyRecents, SubList, ItemsAsLinks, DisabledItems, CloseOnSelectFalse, Controlled, Scrollable; plus lab-only InDrawer (SM-B12). No `SearchTriggerButton` wrapper, named handlers, real `…`.
- [ ] **Step 4. `API.md`** (SM-B1…B14, S1–S5, D6 kept root div) and **`ANALYTICS_GAPS.md`** (Clear and Close are internal closed targets; seam deferred). **`MIGRATION.md`:** append `## search-modal-api (SearchModal)` with S1–S5 and the "Not breaking" line, S5 flagging local `code === 'KeyK'` fallbacks; under "At the swap": `guidelines/foundations/layering.md:45,112` (the "Never" and z 41), `packages/claude-design/src/docs/consuming.ts:4` `CONTROLLED_OPEN`, `AppShell/story-content/_storySearchModal.tsx`, `SearchModal.figma.ts`, core-frontend `apps/host/CLAUDE.md:51`.
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `searchmodal.md` §6 checks 1–11 with `$SP/step10/probes/searchmodal.mjs` (start from `$SP/step10-recon/probe/probe2.mjs`), DS `navigation-searchmodal--*` against the lab stories; the Task 0 baseline is the DS column. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab SearchModal on the dialog and command primitives`.

### Task 10: Kernel toast store and timers (R158)

**Context:** read the plan's Global Constraints and Review Focus 5, spec §2 Toast, §3.1 `primitives/toast/`, R158, recon `toast.md` §1 "Store", §2 "Store" and "Toast machine", §3, §7 R1, D3. UI SDK `components/toast/{toaster,toast-timers}.ts`, `packages/core/test/toast.test.ts`. DS `components/Toast/{Toaster.tsx:56-112,useToast.ts}`. `$SP` as above.

**Files:**
- Create in `packages/behaviors/src/primitives/toast/`: `toaster.ts`, `toaster.test.ts`, `toastTimers.ts`, `toastTimers.test.ts`.
- Modify `src/index.ts`, `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
// toaster.ts, ported and modified; the shared default lives on Symbol.for('wds.toaster@1')
export interface ToastRecord<C = unknown> {
  id: string; content: C;                 // the lab's options object
  type: string; duration: number;         // as resolved by the lab; persistence is derived from both at timer time, never stored
  state: 'open' | 'closed';               // 'closed' during the 200 ms removeDelay
  version: number;                        // bumps on every update
  timerKey: string;                       // `${type}|${duration}`: a change restarts the timer
}
export interface ToastStore<C = unknown> {
  create(input: { id?: string; type?: string; duration: number; content: C }): string;   // upsert; new ids are `toast:<uuid>`; newest first
  update(id: string, patch: Partial<{ type: string; duration: number; content: C }>): string; // = create on a missing id (O7)
  dismiss(id?: string): void;             // animated: state 'closed', removed after REMOVE_DELAY; no id = all
  isVisible(id: string): boolean;         // present and not closed
  toasts(): readonly ToastRecord<C>[];
  subscribe(listener: () => void): () => void;
}
export const REMOVE_DELAY = 200;
export function createToastStore<C>(): ToastStore<C>;
export function sharedToastStore<C>(): ToastStore<C>;   // the realm default

// toastTimers.ts, ported; pause reasons 'hover' | 'focus' | 'page-hidden'
export type ToastPauseReason = 'hover' | 'focus' | 'page-hidden';
export function createToastTimers(expire: (id: string) => unknown, now?: () => number): {
  show(toasts: readonly { id: string; duration: number; timerKey: string }[]): void; // shown = the first 3; others stopped (O6)
  pause(reason: ToastPauseReason): void;
  resume(reason: ToastPauseReason): void;
  remaining(id: string): number;          // for the progress bar
  startedAt(id: string): number;          // restarts with the timer (O8)
  dispose(): void;
};
```
- Persistence is derived when a timer is armed, from the record's current `type` and `duration` (Zag: `type === 'loading' || duration === Infinity`, plus non-finite / above `2**31 - 1`); the store never encodes `loading` as a stored `Infinity`, so a loading → success update starts a real countdown.
- Timers: a countdown per shown toast; any pause reason stops all with the remaining time kept; a remaining time that is non-finite or above `2**31 - 1` never arms `setTimeout` (persistent); only a `timerKey` change restarts at the full duration; a content-only update or a same-id `create` with the same type and duration does not.

- [ ] **Step 1. Write the failing tests:** port the UI SDK `toast.test.ts` queue and timer cases that apply (skip swipe, promise, typed shortcuts, `onDismiss`); add: `MAX_SAFE_INTEGER` and `Infinity` never expire (fake timers far past 2^31); pause by hover then resume keeps the remaining time; `page-hidden` pauses; a 4th toast's timer does not run until one of the first 3 leaves; `update` with a new `type` restarts, with only content does not; a `loading` record is persistent and its update to `success` with a finite duration expires; `update` after removal recreates (O7); `dismiss()` sets `closed` then removes at 200 ms; two package copies share the realm store.
- [ ] **Step 2. Run them and see them fail. Port. Run them and see them pass.**
- [ ] **Step 3. Notices:** "`src/primitives/toast/toaster.ts`, `toastTimers.ts` and their tests, from `packages/core/src/components/toast/{toaster,toast-timers}.ts` and `packages/core/test/toast.test.ts`".
- [ ] **Step 4. Run the K-gates. Commit:** `refactor(behaviors): port the toast store and timers`.

### Task 11: Kernel toast region primitive (R158)

**Context:** read the plan's Global Constraints and Review Focus 5, spec R158, recon `toast.md` §2 "Group (region) machine", "Toast DOM", the stack-var table, §6 the probe checklist, §7 R4, R7. UI SDK `components/toast/{toast-dom,toast-api}.ts` (`watchAttention`, `naturalHeight` + ResizeObserver measure). Zag `toast/dist/{toast.utils,toast-group.connect,toast.connect}.mjs` (read the var math, write it fresh). DS `components/Toast/Toaster.tsx:114-152` (the class string reading the vars). Task 10 store and timers. Task 1 `bindPersistentLayer`. `$SP` as above.

**Files:**
- Create in `packages/behaviors/src/primitives/toast/`: `toastRegionPrimitive.ts`, `ToastRegion.tsx`, `ToastRegion.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Toast.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`, `THIRD_PARTY_NOTICES.md` (attention / measure helpers).

**Interfaces:**
- Consumes Task 10 (`ToastStore`, `createToastTimers`, `REMOVE_DELAY`), Task 1 (`bindPersistentLayer`).
- Produces:
```ts
export interface ToastRegionOptions { store: ToastStore; label?: string /* default 'Notifications' */; gap?: number /* 12 */; max?: number /* 3 */ }
export type ToastRegionState = { expanded: boolean; paused: boolean };
export const toastRegion; // name 'toast'; slots root (the region: takes the options, owns the instance), toast (props: value = toast id), title, description, close
```
- Slots: the region is the `root` slot (it takes `store` / `label` / `gap` / `max` and creates the instance and its HandleContext), rendered as a `div` with the Task 3 override `{ as: 'div', slot: 'toast-region' }`; the per-toast part is the `toast` slot with a `value` slot input (the toast id), kernel `data-slot` `toast-toast`, overridden to `{ as: 'div', slot: 'toast' }`. `title`, `description`, `close` read the enclosing toast's id.
- `region` (the `root` slot): `role=region`, `tabIndex=-1`, `aria-label` = label, `aria-keyshortcuts="Alt+T"` (O3), `aria-live=polite`, `aria-relevant="additions text"`, `aria-atomic=false`; inline Zag bottom-placement geometry (fixed, flex column, centred, `bottom: max(env(safe-area-inset-bottom,0px), 1rem)`, insets 1rem, `pointer-events:none` when empty, `--gap`, `--first-height`); `bindPersistentLayer(region)` for the region's whole mounted lifetime (not only while it has toasts: a region that exists when a modal freezes the page is kept through Task 1's `keep` call, M4); document capture Alt + `code==='KeyT'` focuses the region (microtask). Pointer enter / focus in → expanded + `pause('hover'|'focus')`; leave / blur (pointer out) → collapse, resume, restore focus to the remembered `relatedTarget` (Zag rule); the region re-collapses (expanded false, resume) when the toast count drops to ≤1 (Zag `collapsedIfEmpty`); `visibilitychange` hidden → `pause('page-hidden')` (O2); one frame of ignored mouse events after a removal.
- `toast` (per toast): two ghost elements per toast (Zag `toast.utils.mjs:149-172`, written fresh; inline geometry is runtime geometry under R160): **ghost-before** keeps pointer events on a closing front toast; **ghost-after** is the hover bridge across the gap (Zag's inline geometry, incl. `bottom:100%; height: calc(var(--gap) + 2px)`; copy every declaration from `toast.utils.mjs`), so moving the pointer from one expanded toast to the next never crosses empty space, fires no region `pointerleave`, and neither collapses nor resumes. `role=status`, `aria-atomic=true`, `tabIndex=0`, `aria-labelledby` / `aria-describedby` to the real title / description ids only while bound (O1), `data-state`, `data-type`, `data-first` (index 0), `data-stack` (expanded), `data-paused`, `data-mounted` after one frame; inline `position:absolute; bottom:0; pointer-events:auto` and the vars `--opacity`, `--remove-delay`, `--duration`, `--initial-height`, `--offset`, `--index`, `--z-index` (count − index), `--lift-amount`, `--sign`, `--lift`, `--y`, `--x`, `--base-scale`, `--scale`, `--height` re-derived 1:1 from Zag (mounted, stacked, collapsed sibling, closing front / sibling). Heights measured with `naturalHeight` + a ResizeObserver. Only the first `max` toasts render visible; later ones stay queued (O6). Escape on the focused root dismisses unless `defaultPrevented` or the toast is not closable (O4; closability passed per root).
- `close`: `type=button`, press → `store.dismiss(id)`.
- React: `ToastRegion` (= the `root` part), `ToastRoot` (= the per-toast `toast` part), `ToastTitle`, `ToastDescription`, `ToastClose`, `useToastRegionState`.

- [ ] **Step 1. Write the failing tests** (`ToastRegion.test.tsx`): region ARIA and label; `data-slot` `toast-region` on the region and `toast` per toast; in an expanded stack, a pointer move from one toast across the gap onto the ghost-after bridge keeps `data-stack` and the pause; removing toasts down to one clears `expanded`; a modal kernel dialog frozen first, then a toast created: the region is not inert; Alt+T focuses the region; hover expands, pauses every toast, leave resumes with the remaining time; focus in pauses, blur with the pointer out restores focus; page hidden pauses; three toasts collapsed: `--index` 0/1/2, `--z-index` 3/2/1, `data-first` on the newest; expanded: `--offset` = heights + gaps; closing: `data-state=closed`, removed at 200 ms; a 4th toast is not rendered until one leaves and its timer has not started; Escape dismisses a closable toast, not a non-closable one, not when `defaultPrevented`; a press in a toast while a kernel popover layer is open does not dismiss the popover; `aria-labelledby` resolves only when the title part is bound.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Primitive story** (unstyled region with buttons that create typed toasts). **Notices** for the attention / measure helpers.
- [ ] **Step 4. Run the K-gates** (with the primitive-story typecheck and biome). **Commit:** `refactor(behaviors): add the toast region primitive`.

### Task 12: Lab Toast (`toast-api`)

**Context:** read the plan's Global Constraints and Review Focus 3 and 5, spec §2 Toast, §3.2 Toast, §4 `toast-api`, R158, recon `toast.md` (all of it; §1 "E2E" lists every DS e2e scenario, §6 the probe checklist). DS `components/Toast/*`, `.storybook/preview.tsx:10-26,132` (`SingletonToaster`), `Copyable/stories/ClickToCopy.stories.tsx:68-75` (O9). Lab `OverflowTooltip`, `Tooltip`, `Drawer`, `Dialog`, `Popover`. Tasks 10–11. `$SP` as above.

**Files:**
- Create in `packages/design-system/src/lab/Toast/`: `toaster.ts`, `Toaster.tsx`, `Toast.tsx` (internal renderer), `ToastActions.tsx` (lab-owned: DS `ToastActions` is `FC<PropsWithChildren>` with no Props export), `ToastTitle.tsx`, `ToastDescription.tsx`, `ToastClose.tsx`, `ToastProgress.tsx`, `types.ts`, `index.ts`, `API.md`, `ANALYTICS_GAPS.md`, `Toast.test.tsx`, `Toast.stories.tsx`.
- Modify `lab/MIGRATION.md`.

**Interfaces:**
- Consumes Task 10 (`sharedToastStore`, `REMOVE_DELAY`), Task 11 parts, lab `OverflowTooltip`, lab `Tooltip`, DS `Text`, `Button`, `Loader`, `components/Toast/ToastIcon.tsx` (by path; DS `ToastActions` is not imported, only used as the type oracle in a test).
- Produces exactly spec §3.2:
```ts
export interface ToasterApi {
  create(options: ToastOptions): string;
  update(id: string, options: ToastUpdateOptions): string;
  dismiss(id?: string): void;
  isVisible(id: string): boolean;
}
export const toaster: ToasterApi;
export const useToast: () => ToasterApi;          // returns the same object
export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
export type ToastVariant = 'simple' | 'extended';
export interface ToastOptions { id?: string; title?: string; description?: string; type?: ToastType; variant?: ToastVariant;
  icon?: ReactNode; actions?: ReactNode; closable?: boolean; duration?: number }
export type ToastUpdateOptions = Omit<ToastOptions, 'id'>;
export interface ToasterProps extends TestableProps {}
// ToastActions.tsx (lab-owned): the same `div` (`flex items-center gap-4`) and `useTestId('actions')` as DS
export interface ToastActionsProps { children?: ReactNode }
export const ToastActions: (props: ToastActionsProps) => ReactElement;
```
- `toaster.create`: `type` omitted or explicitly `undefined` → `'info'` (O5); variant = `description ? 'extended' : variant ?? 'simple'`; duration = `options.duration ?? (extended ? 10000 : 5000)`; `loading` persists. `toaster.update` follows Zag `create({ ...toast, ...data })`: a `duration` key that is absent keeps the stored duration; a `duration` key that is present but `undefined` (`'duration' in options`) takes the Zag type default (success 2000, loading Infinity, otherwise 5000), as DS `UpdateLoadingToSuccess` (`Toast.stories.tsx:224-239`) gets. Persistence is derived from the current type and duration at timer time (Task 10). A second `<Toaster>` on the same store renders nothing (O9).
- `Toaster` DOM: kernel `Portal` > region with the DS class string, selector `[data-scope=toast][data-part=root]` → `[data-slot=toast]` (only change), `data-slot='toast-region'`, `!z-(--toast-z-index)`. Each toast: root `data-slot='toast'` (slot override), `data-testid={id}`, the DS `toastVariants`, icon via `ToastIcon` (custom icon color by the `'text-'` substring test, O10), title / description with real ids (lab OverflowTooltip), actions, close (ghost `neutral-alt` small `Button aria-label='Close'` + lab Tooltip "Close"), progress bar driven by the kernel timer (`startedAt` / `remaining`; restarts with the timer, O8; frozen while `data-paused`; not for `loading`).

- [ ] **Step 1. Write the failing tests** (`Toast.test.tsx`): port every `Toast.e2e.ts` scenario by test id (6 types render and close via Close; update loading → success; description keeps extended; simple / extended with 1–2 actions; long text clamps; custom icon own color / no color; Close by keyboard Enter; non-closable has 0 buttons; nested overlays: a toast fired while a lab Drawer and a nested lab Dialog are open is not inert and its Close is clickable, and the Drawer stays open, M4); `ToastTheme.e2e.ts` color rules as class assertions; durations (simple 5000, extended 10000, `MAX_SAFE_INTEGER` and `Infinity` persist; create `loading` with no duration, then `update(id, { type: 'success', duration: undefined })` expires at 2000 ms; an update with no `duration` key keeps the stored one); `ToastActionsProps` pinned: `Equals<ToastActionsProps, …>` checks `ComponentProps<typeof DsToastActions>` is assignable both ways (DS type imported by path in the test only); `useToast() === toaster`; a second `<Toaster />` renders nothing; type tests (`update(id, o)`, `dismiss(id?)`, removed `remove`, `getCount`, `priority`, `Toast`, `UseToastReturn` etc. absent) and exports test; `lookParity` for each type, simple and extended, collapsed stack of 3.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** Basic, WithNestedOverlays (lab Drawer + Dialog), UpdateLoadingToSuccess, DescriptionKeepsExtended, SimpleWithActions, ExtendedWithActions, LongText, WithoutCloseButton, CustomIcon, CustomIconColors; each lab story renders the lab `<Toaster />` once; the DS half relies on the preview `SingletonToaster` (separate story loads, R164).
- [ ] **Step 4. `API.md`** (O1–O4, O6, O8, O9 fixed; O5, O7, O10 copied) and **`ANALYTICS_GAPS.md`** (the auto-rendered Close). **`MIGRATION.md`:** append `## toast-api (Toast)` with rows 1–8 of spec §4; under "At the swap": `Toast.e2e.ts:17` / `ToastTheme.e2e.ts` `[data-scope="toast"]` locators → test ids, `.storybook/preview.tsx` `SingletonToaster` → lab `Toaster`, `Toast.figma.ts`, the root `src/index.ts:1107` exports, guideline stories (`feedback-toasts`, `create-edit-forms`, `settings-page`), `ClickToCopy.stories.tsx` second `<Toaster />`, the 16 consumer `vi.mock(… design-system/Toast)` factories.
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `toast.md` §6 checks 1–11 with `$SP/step10/probes/toast.mjs`, DS `messaging-toast--*` and lab stories in separate loads; plus M4 on the lab (toast Close with a lab Drawer open keeps the Drawer). Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab Toast on the toast primitives`.

### Task 13: Kernel tour machine, `insideRect` and `position.onUpdate` (R159)

**Context:** read the plan's Global Constraints and Review Focus 6, spec §2 Tour, §3.1 `primitives/tour/` and `position.ts`, `layers.ts` `insideRect`, R159, R161, recon `tour.md` §2.1–§2.3, §2.7–§2.10, §4 K2–K4, §5, §7. Zag `tour/dist/{tour.machine,tour.connect,utils/step}.mjs` (read; write fresh). Kernel `behaviors/position.ts`, `behaviors/layers.ts` (Task 1 state), `kernel/createChange.ts`. `$SP` as above.

**Files:**
- Modify `packages/behaviors/src/behaviors/position.ts` + test, `behaviors/layers.ts` + test.
- Create in `packages/behaviors/src/primitives/tour/`: `tourPrimitive.ts` (state, options, api, machine; slots land in Task 14), `tourMachine.test.ts`.
- Modify `src/index.ts`.

**Interfaces (produces):**
```ts
// position.ts, additive
interface PositionOptions { /* … */ onUpdate?: (info: { placement: Placement; reference: { x: number; y: number; width: number; height: number } }) => void }  // after each compute, floating-ui rects.reference; property syntax
// layers.ts, additive
interface LayerOptions { /* … */ insideRect?: () => { left: number; top: number; right: number; bottom: number } | null }  // a press inside counts as inside

// tourPrimitive.ts
export type TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found';   // kernel; the lab drops 'started'
export type TourOpenReason = 'imperative' | 'close-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'target-missing';
export type TourStepReason = 'next-press' | 'previous-press' | 'keyboard' | 'action-press' | 'imperative';
// Named *Change, not *Details: the kernel never exports a `TourStepDetails` (DS uses that name for the step config)
export type TourOpenChange = ChangeDetails<TourOpenReason> & { status: TourStatus; step: string | null };
export type TourStepChange = ChangeDetails<TourStepReason> & { index: number; total: number };
export interface TourStepConfig {
  id: string; type?: 'dialog' | 'tooltip' | 'wait'; target?: () => HTMLElement | null;
  positioning?: Pick<PositionOptions, 'placement' | 'offset' | 'gutter' | 'flip'>; backdrop?: boolean;   // conventions §7
  effect?: (args: { show(): void; next(): void; goto(id: string): void; dismiss(): void; target?: () => HTMLElement | null }) => void | (() => void);
}
export interface TourOptions {
  steps: readonly TourStepConfig[];
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: TourOpenChange) => void;
  step?: string | null; defaultStep?: string; onStepChange?: (step: string | null, details: TourStepChange) => void;
  closeOnInteractOutside?: boolean;   // default true
  closeOnEscape?: boolean;            // default true
  keyboardNavigation?: boolean;       // default true
}
export type TourPhase = 'idle' | 'resolving' | 'scrolling' | 'active' | 'waiting';
export type TourState = { open: boolean; mounted: boolean; step: string | null; phase: TourPhase };   // controlled: ['open', 'step']
export interface TourApi {
  start(step?: string): void; next(reason?: TourStepReason, event?: Event): void; previous(reason?: TourStepReason, event?: Event): void;
  goto(id: string, reason?: TourStepReason): void; dismiss(reason: TourOpenReason, event?: Event): void; skip(event?: Event): void;
  current(): TourStepConfig | null; index(): number; effectiveTotal(): number; progressText(): string;   // "N of M" over non-wait steps (O7)
}
```
- Normalised step type: target and no type → `tooltip` (backdrop default true); no target or `dialog` → `dialog` (backdrop true); `wait` invisible. Duplicate ids or a step with neither `target` nor `type` → dev error.
- Opening (re)starts at `step ?? defaultStep ?? steps[0]` with status `started`; no `onStepChange` for the null reset (zag noise dropped).
- Routing: a target fn returning null → `resolving` (`open` reported false, content hidden): a `MutationObserver` on the document retries; after 3000 ms → close with `target-missing` / status `not-found`. A resolved target → `scrolling`: `scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' })`, 100 ms → `active`. `wait` → `waiting`. Dialog → `active`. `data-tour-highlighted=""` on the active target, removed on step change and close.
- Effects: a step with `effect` runs it and keeps the previous step shown until `show()`; the cleanup runs on leaving; a throwing effect logs and stops the transition. `wait` steps get `show()` themselves.
- Status (R159): `next()` on the last step closes with `completed` (O1); a `dismiss` action on the last step is `completed`, every other close (X, Escape, outside, effect `dismiss`) is `dismissed` (O2); `skip()` is `skipped`; exactly one `onOpenChange(false)` per close. `previous()` on the first step does nothing. Every transition is cancelable through `details.cancel()`, except `target-missing`: its `cancel()` is ignored and the tour closes anyway (there is no target to show; documented in `API.md`).
- Reason table (R159): default Next / Back actions → step change `next-press` / `previous-press`; ArrowRight / ArrowLeft → `keyboard`; a custom action function's `next` / `previous` / `goto` → step change `action-press`, its `dismiss` / `skip` → close `action-press`; effect `next` / `goto` / `dismiss` and `TourApi` calls with no reason → `imperative`; the last-step Next → close with `action-press`, status `completed`.

- [ ] **Step 1. Write the failing tests:** `position.onUpdate` called with placement and reference rect after compute; `insideRect` press inside → no dismiss, outside → dismiss; `tourMachine.test.ts` (headless, primitive store + fake timers): start/status `started`; next/previous over dialog, tooltip and wait steps; `next()` on the last completes (O1); the status table above (O2, O3 via `skip`); target resolution via mutation and the 3000 ms `not-found`; scroll then 100 ms to `active`; effect keeps the previous step until `show()`, cleanup on leave; `data-tour-highlighted` set and removed; controlled `step` / `open` stay until the parent changes them; `details.cancel()` on a step change and on a close; `cancel()` on `target-missing` is ignored (the tour closes, status `not-found`); the reason table above, one case per row; `progressText` over non-wait steps (O7); the kernel exports `TourOpenChange` / `TourStepChange` and no `TourStepDetails` (a `// @ts-expect-error` on `import type { TourStepDetails } from '../../index'`).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Run the K-gates. Commit:** `refactor(behaviors): add the tour machine, insideRect and position onUpdate`.

### Task 14: Kernel tour view: slots, spotlight, trap and layer (R159)

**Context:** read the plan's Global Constraints and Review Focus 2 and 6, spec R159, R160, recon `tour.md` §2.4–§2.8, §4 K1, K5, §6 checks 2–4, 10–12, 21. Zag `tour/dist/{tour.connect,utils/clip-path,utils/rect,tour.dom}.mjs` (read; write fresh). Task 13 machine; Task 0 `trapFocus`; Task 1 `pushLayer` (`dialog` preset, `insideRect`); `behaviors/position.ts` (`autoPosition`, `VirtualReference`, `onUpdate`). `$SP` as above.

**Files:**
- Modify `packages/behaviors/src/primitives/tour/tourPrimitive.ts` (slots).
- Create `packages/behaviors/src/primitives/tour/spotlightPath.ts` + test, `Tour.tsx`, `Tour.test.tsx`.
- Create `packages/design-system/src/lab/primitives/Tour.stories.tsx`.
- Modify `react/primitives.ts`, `src/index.ts`.

**Interfaces:**
- Consumes Task 13 (`TourState`, `TourApi`, options), Task 0 `trapFocus`, Task 1 `pushLayer` + `insideRect`, `autoPosition` + `onUpdate`.
- Produces:
```ts
export function spotlightPath(rect: { x: number; y: number; width: number; height: number }, size: { width: number; height: number }, radius: number): string; // outer rect + reversed rounded inner rect (nonzero hole)
export const SPOTLIGHT_OFFSET = 8; export const SPOTLIGHT_RADIUS = 8;
// slots: backdrop, spotlight, positioner, content, title, description, close, action (props: action), progress
```
- `backdrop`: `hidden` when closed or `step.backdrop === false`, `data-state`, `data-type`; tooltip steps get `clip-path: path(spotlightPath(...))` with the boundary `{ visualViewport.width ?? innerWidth, documentElement.scrollHeight }`; `position` per Zag (`absolute` on tooltip steps) unless the Task 15 probe reproduces O5, then `fixed` with a viewport-relative path.
- `spotlight`: hidden when closed or no target; inline `left/top/width/height` = target rect ± `SPOTLIGHT_OFFSET`, from `onUpdate`; `pointer-events:none`; z `calc(var(--drawer-positioner-z-index)+var(--layer-index,0)*var(--drawer-level-ratio))` (the lab look, replacing DS fixed `z-50`; equal at the top level).
- `positioner`: tooltip steps `autoPosition` against a `VirtualReference` of the target grown by `SPOTLIGHT_OFFSET`, `step.positioning` with defaults `placement: 'bottom'`, `gutter: 10`; z the same formula as the spotlight (OB-M11, 50 at the top level). The backdrop keeps the DS `Overlay` formula (`40 + var(--layer-index,0)*20`).
- `content`: `role=alertdialog`, `aria-modal=true`, `aria-live=polite`, `aria-atomic=true`, `tabIndex=-1`, `data-state`, `data-type`, `data-step`, `data-placement`, `data-side`; `aria-labelledby` / `aria-describedby` only while title / description are bound (O9); keydown ArrowRight / ArrowLeft → next / previous with `keyboard` (guarded at the ends, skipped when `defaultPrevented` or `!keyboardNavigation`), swapped when the content's computed `direction` is `rtl` (Zag, recon `tour.md` §2.6).
- While open: `pushLayer({ preset: 'dialog', parent: null, modal: () => false, insideRect: () => spotlight rect, inside: () => [target], styleTargets: () => [backdrop, positioner, spotlight], onDismiss })` (no logical parent: the Tour is page-level, so no `parent-close` reaches it, R159; the three style targets get `--layer-index`, so a Tour over a lab Drawer or Dialog stacks above it: the same class of bug as SM-B12) (Escape → `dismiss('escape')` when `closeOnEscape`; a nested tooltip layer takes Escape first, named; outside press / focus-outside → only when `closeOnInteractOutside`); `trapFocus(() => [content, target])` rebuilt per step, keeping focus already inside; no scroll lock, no inert. On close, focus returns to the element focused at start (O8), `focusVisible` after the keyboard.
- `close`: `type=button`, `aria-label="close tour"` (icon-only X keeps it), press → `dismiss('close-press')`. `action`: `type=button`, no `aria-label` (O4); `next` / `previous` → step change `next-press` / `previous-press`; `dismiss` / `skip` → close `action-press`; a function is called with `{ next, previous, dismiss, skip, goto }` bound to reason `action-press` (Task 13 reason table); the last-step `next` closes with `action-press`, status `completed`; next / previous disabled at the ends. `progress`: `progressText()`.
- React: `TourRoot`, `TourBackdrop`, `TourSpotlight`, `TourPositioner`, `TourContent`, `TourTitle`, `TourDescription`, `TourClose`, `TourAction`, `TourProgress`, `useTourState`.

- [ ] **Step 1. Write the failing tests:** `spotlightPath` exact strings for a rect and a zero rect; `Tour.test.tsx`: content ARIA, no dangling refs; Tab cycles content + target and stays inside; focus returns to the start element on close; Escape closes; with a lab tooltip open inside, the first Escape closes the tooltip only; a press inside the spotlight ring does not dismiss, a press on the backdrop does (with `closeOnInteractOutside`); arrows navigate and stop at the ends; with `dir='rtl'` on an ancestor, ArrowLeft goes next and ArrowRight previous; actions have no `aria-label`; the X has `close tour`; backdrop, spotlight and positioner get `--layer-index` 0 at the top level and 1 over a kernel dialog-preset layer (the z values are pinned in Task 15); page code that focuses an outside element while the tour is open: the trap pulls focus back and the tour stays open (Task 1 re-check); a custom action fn calling `next()` reports `action-press`; `checkPattern(content, 'alertdialog')` = 0 problems.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Primitive story.** **Run the K-gates** (with the primitive-story typecheck and biome). **Commit:** `refactor(behaviors): add the tour view parts with a spotlight, trap and layer`.

### Task 15: Lab Tour (`tour-api`)

**Context:** read the plan's Global Constraints and Review Focus 4 and 6, spec §2 Tour, §3.2 Tour, §4 `tour-api`, R159, R160, recon `tour.md` (all of it; §1.9–§1.10 list every DS test and e2e, §6 the probe checklist). DS `components/Tour/*` (`TourInner.tsx`, `TourContent.tsx`, `TourFooter.tsx`, `TourMedia.tsx`, `TourSpotlight.tsx`, `lib/*`, `Tour.test.tsx`, `Tour.e2e.ts`, `Tour.stories.tsx`). Tasks 13–14. Lab `Tooltip`, `OverflowTooltip`. `$SP` as above.

**Files:**
- Create in `packages/design-system/src/lab/Tour/`: `Tour.tsx`, `TourClose.tsx`, `TourContent.tsx`, `TourMedia.tsx`, `TourFooter.tsx`, `classes.ts`, `types.ts`, `lib/defaultActions.ts`, `lib/beaconStepEffect.ts`, `lib/waitForStepEvent.ts`, `lib/waitForEvent.ts`, `index.ts`, `API.md`, `Tour.test.tsx`, `Tour.stories.tsx`.
- Modify `packages/design-system/src/lab/index.ts` only if the lab has a root barrel (O10 `TourClose` export); otherwise record O10 as a swap row. Modify `lab/MIGRATION.md`.

**Interfaces:**
- Consumes Tasks 13–14 parts and types; DS `Button`, `Heading`, `Text`, `HStack`, `Overlay`, `components/Tour/const.ts`, `components/Tour/lib/waitForDebouncedEvent.ts` (by path); lab `Tooltip`, `OverflowTooltip`.
- Produces exactly spec §3.2:
```ts
export type TourStatus = 'completed' | 'skipped' | 'dismissed' | 'not-found';   // no 'started': no callback reports a start (T3)
export type TourOpenChangeReason = 'imperative' | 'close-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'target-missing';
export type TourOpenChangeDetails = ChangeDetails<TourOpenChangeReason> & { status: TourStatus; step: string | null };
export type TourStepChangeReason = 'next-press' | 'previous-press' | 'keyboard' | 'action-press' | 'imperative';
export type TourStepChangeDetails = ChangeDetails<TourStepChangeReason> & { index: number; total: number };   // same name as DS, new shape (T5)
export interface TourProps extends TestableProps {
  steps: TourStep[];
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: TourOpenChangeDetails) => void;
  step?: string | null; defaultStep?: string; onStepChange?: (step: string | null, details: TourStepChangeDetails) => void;
  closeOnInteractOutside?: boolean;   // default true
  children?: ReactNode;               // <TourClose> only
}
export interface TourStep {
  id: string; type?: 'dialog' | 'tooltip' | 'wait'; target?: () => HTMLElement | null;
  title?: ReactNode; description?: ReactNode;
  positioning?: Pick<PositionOptions, 'placement' | 'offset' | 'gutter' | 'flip'>;   // T6b, conventions §7
  backdrop?: boolean; spotlight?: 'rect' | 'circle'; media?: { src: string; alt?: string };
  actions?: TourStepAction[]; effect?: (args: TourStepEffectArgs) => void | (() => void); meta?: Record<string, unknown>;
}
export type TourActions = { next(): void; previous(): void; dismiss(): void; skip(): void; goto(id: string): void };
export type TourStepAction = { label: string; action: 'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void) }
  & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>;
export type TourStepEffectArgs = { show(): void; next(): void; goto(id: string): void; dismiss(): void; target?: () => HTMLElement | null };
```
  Exports `Tour`, `TourClose` (+ `TourProps`, `TourCloseProps`), `beaconStepEffect`, `BeaconStepEffectOptions`, `waitForStepEvent`, `WaitForStepEventOptions`, and the types above.
- Rendering (DS `TourInner` order, all in the kernel `Portal`): backdrop (`Overlay` look), spotlight (DS spotlight classes; `circle` → `rounded-full!`), positioner (dialog: `fixed inset-0 flex items-center justify-center`; tooltip: positioned), content (DS cva per type), media (`/\.(mp4|webm|ogg)$/i` → `<video autoPlay loop muted playsInline>`, else `<img alt={media.alt ?? ''}>`), body (title Heading lg / medium clamp 2, description Text sm clamp 4, both in lab OverflowTooltip), footer (progress when `effectiveTotal > 1`; actions hidden while the step has an `effect`; last button `primary/brand`, others `ghost`; size `large` on dialog, `small` on tooltip), close (custom `<TourClose>` child replaces the default).
- Default actions on the effective count (O7): one step `Got it` (dismiss); first `Skip` (**skip**, O3) + `Start` (next); last `Back` (previous) + `Finish` (dismiss); otherwise `Back` + `Next`.
- Focus per step: the last action gets `focus({ focusVisible: true })` (fallback to plain focus) when the step has no effect; ArrowRight is blocked (capture `preventDefault`) while the step has an effect.
- `waitForStepEvent`: `show()`, one frame later listen (lab `waitForEvent`, or `waitForDebouncedEvent` with `delay`), on a match `next()`; target focus at +150 ms; no internal focus guard (R159). `beaconStepEffect`: body div with the spotlight classes, rAF loop syncing geometry (`ponytail:` note: switch to `autoUpdate` if the loop ever matters), click on the target removes it and calls `show()`, a module `WeakSet` skips the beacon on revisit.
- Test ids: DS slots (`--overlay`, `--spotlight`, `--positioner`, `--content`, `--body`, `--title`, `--description`, `--media`, `--footer`, `--close`) plus `--progress`. `data-tour-highlighted` stays on the target.

- [ ] **Step 1. Write the failing tests** (`Tour.test.tsx`): port `components/Tour/Tour.test.tsx` (analytics on action buttons, custom `TourClose` replaces the default exactly once, consumer `onClick` once and the dismiss still unmounts, `closest()` capture, attrs survive next → back, `defaultOpen` renders the first step, positioner z by `--layer-index`); port every `Tour.e2e.ts` interaction and a11y scenario by test id (Back, Skip → `skipped`, Finish → `completed`, close → `dismissed`, beacon pulse → click target → content → close, wait-for-click chain, wait-for-input "J" + 2 s stays and "John" advances (fake timers for the debounce only), ArrowRight / ArrowLeft, Escape, 5× Tab stays inside content + target, ArrowRight blocked during an effect); **Review Focus 6** status table; **Review Focus 4** `details.cancel()` on a step change and on Escape; focus returns to the Start button after close (O8); type tests (removed `useTour`, `tour` prop, `TourStepDetails`, `meta.mediaSrc`, action `'prev'`, step `placement` / `offset` (`positioning` instead); `Equals<Extract<TourStatus, 'started'>, never>`; `Equals<TourStepChangeReason, …>` with `action-press`) and exports test; z classes: backdrop (DS `Overlay`), spotlight and positioner carry the `--layer-index` formulas (40 / 50 / 50 at index 0), and with the Tour opened over a lab Drawer their `--layer-index` is above the drawer's; `lookParity` per step type of Basic.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Stories:** Basic, Placement, BeaconTriggered (auto-start named), WaitForInteraction, WaitForInput; lab-only TallPage (scroll, O5 check), MissingTarget (3 s `not-found`), OutsidePress (`closeOnInteractOutside` true). Start buttons with named handlers; the DS half behind its own start button.
- [ ] **Step 4. `API.md`** (O1–O4, O7–O10 fixed; O5 per the probe; O6 dropped; OB-M11 incl. the spotlight z formula; Escape with a nested tooltip; RTL arrow swap; the reason table; `target-missing` not cancelable). **`MIGRATION.md`:** append `## tour-api (Tour)` with T1–T11 and T6b (all report-only, 0 uses); under "At the swap": `Tour.e2e.ts` locators → test ids, `Tour.figma.ts` (`useTour` → props), the story docs text, the root barrel `TourClose` (O10).
- [ ] **Step 5. Run the L-gates.**
- [ ] **Step 6. Probe** recon `tour.md` §6 checks 1–25 with `$SP/step10/probes/tour.mjs`, DS `overlay-tour--*` and lab stories in separate loads, real time. If check 20 reproduces O5, apply the Task 14 `fixed` backdrop with a test and rerun the K-gates. Record results.
- [ ] **Step 7. Commit:** `refactor(design-system): add the lab Tour on the tour primitive`.

### Task 16: Final parity probes, measurements and lab README

**Context:** read the plan's Global Constraints and Review Focus, spec §3.2 (README requirements), §3.3, R155, R160, R164, the measurements doc written by Tasks 0–15, every `src/lab/<Name>/API.md` of this step, and `packages/design-system/src/lab/README.md` (Widgets table, "Differs" section, the "does not nest with Ark overlays" notes at `:237,259,330`, the backlog). `$SP` as above.

**Files:**
- Modify `docs/superpowers/specs/2026-12-01-behaviors-lab-step10-measurements.md`, `packages/design-system/src/lab/README.md`, and any step 10 `API.md` whose named items the rerun changes.
- No new source files.

- [ ] **Step 1. Rerun every probe on the final tree:** `baseline.mjs`, `scrollarea.mjs`, `dialog.mjs`, `drawer.mjs`, `searchmodal.mjs`, `toast.mjs`, `tour.mjs` from `$SP/step10/probes/` against `:6007`, the lab story against its DS story (separate loads for Toast and Tour; real time for trap, beacon and exit rows).
  - Add a pixel diff per story pair with animations disabled (screenshots in `$SP/step10/shots/`, never committed); report the changed pixel count per story.
  - Check the browser console in both halves: no lab warnings or errors beyond DS-equivalent ones.
  - Rerun the cross-widget rows: a lab DropdownMenu item that opens a lab Dialog (final focus), a toast over a lab Drawer + Dialog, a SearchModal inside a lab Drawer, lab ScrollArea inside DrawerBody (edge borders).
- [ ] **Step 2. Fix regressions.** A check that passed in its own task and fails now is a regression from a later task: fix it in the owning code with a test, rerun its gates, then record it.
- [ ] **Step 3. Finish the measurements doc:** per widget a table (scenario, DS, lab, equal or named item, oracle row), a summary line, and the deferred list (WithNestedCalendar, iOS lock M1 as a manual device check, HoverCard check 19 / Tooltip `WithNestedDialog` now possible at the swap).
- [ ] **Step 4. Update the lab README.**
  - Widget rows: ScrollArea (`scrollArea`, none, `components/ScrollArea` (Ark)); Dialog (`dialog`, `dialog`, `components/Dialog` (Ark)); Drawer (`dialog`, `dialog`, `components/Drawer` (Ark)); SearchModal (`dialog` + `command`, `dialog` + `combobox`, `components/SearchModal` (Ark)); Toast (`toast` store + region, none, `components/Toast` (Ark)); Tour (`tour`, `alertdialog`, `components/Tour` (Ark)).
  - "Differs" bullets per widget from each `API.md`.
  - The "does not nest with Ark overlays" note grows to the modal case: a lab overlay inside an Ark modal cannot be clicked (Zag body `pointer-events:none`); an Ark overlay inside a lab modal is inert; lab stories hold lab overlays only (R155).
  - A Modality section: the kernel pieces (`tabbable`, `focusTrap`, `modal`, the `dialog` layer preset, the wall, persistent layers, `parent-close`), `inert` instead of `aria-hidden` (OB-M3), the scroll-lock choice (gutter or padding, per the Task 6 probe), `--layer-index` counting tooltips.
  - Confirm the R160 runtime-geometry rule (Task 2) lists every inline-style user of this step.
- [ ] **Step 5. Run the K-gates and the L-gates once more on the whole tree**, the untouched-files diff (prints nothing), and `grep -rn "data-scope\|data-part" packages/design-system/src/lab packages/behaviors/src --include=*.ts --include=*.tsx | grep -v "test\|stories\|lookParity\|API.md"` (no runtime hit).
- [ ] **Step 6. Commit:** `docs(behaviors): record step 10 parity probes and update the lab README` (use `git add -f` for the measurements doc).
