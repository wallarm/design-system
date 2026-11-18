# Behaviors Lab step 4 (menu, DropdownMenu): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a kernel `menu` primitive with submenus, and a lab `DropdownMenu` on it that looks and behaves 1:1 like the DS (Ark) `DropdownMenu`, with no Ark reachable from lab code.

**Architecture:**
- A new framework-agnostic behavior, `behaviors/safeArea.ts`, is ported from UI SDK.
- Typeahead is already shared: `text/typeahead.ts` (`createTypeahead`) is the APG typeahead that `rovingFocus` uses. The menu calls it directly (see Ruling R2).
- The `menu` primitive (`primitives/menu/`) is built on `definePrimitive` slots, the step-3 layer stack, `autoPosition`, `contentUpdate`/`whileOpen` (presence) and `Portal`. A submenu is a nested menu Root that finds its parent menu through a React context. Its layer's logical `parent` is the parent menu's layer.
- The lab `DropdownMenu` (`design-system/src/lab/DropdownMenu/`) styles the primitive with the DS recipes in `components/DropdownMenu/classes.ts`.
- A DS test walks the import graph of every lab file and fails if it reaches `@ark-ui` or `@zag-js`.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, `@floating-ui/dom` (already a dependency), and Storybook `storybook:lab` on port 6007 as the parity oracle, probed with headless Playwright.

**Spec:** `docs/superpowers/specs/2026-11-17-behaviors-lab-step4-menu-design.md`. It carries over step 1 §3 and §5.1–§5.6, step 3 §3 and §5.4, and step 2 §3. Read those sections too.

## Rulings made while planning (spec §6–§7 left them to the builder)

- **R1. Port from `components/menu/` only.** UI SDK's `components/trigger-menu/` is the slash-command menu typed in a text editor (`trigger-menu-levels.ts` tracks editor matches), not submenus. Submenus, the safe area and typeahead live in `components/menu/menu-api.ts`. So the spec's "trigger-menu-levels / trigger-menu-keyboard" goal reads as "the levels logic of `menu-api.ts`".
- **R2. No new typeahead module.** `packages/behaviors/src/text/typeahead.ts` already is the shared behavior, with the APG rules for repeated letters and a 500 ms timeout. Task 2 diffs it against UI SDK `foundation/text/typeahead.ts`, ports any behavior difference, and adds the missing tests. Listbox and Tree already use it through `rovingFocus`, so nothing moves.
- **R3. Highlight model: focus stays on the content, and the highlighted item is marked with `aria-activedescendant` and `data-highlighted`, as in Ark.**
  - The DS tests port unchanged this way: they assert "focuses the menu content".
  - `DropdownMenuInput` can hold focus while arrows still move the highlight.
  - `checkPattern('menu')` accepts this model.
  - Task 1 measures this on Ark. If the measurement contradicts it, the implementer reports it and the controller re-rules.
- **R4. Context trigger and trigger item are their own slots** (`contextTrigger`, `triggerItem`), not options on `trigger`, since their ARIA and events differ.
- **R5. Ark measurements are committed** in `docs/superpowers/specs/2026-11-18-behaviors-lab-step4-ark-measurements.md`, so later tasks and a resumed controller read the same numbers.

## Global Constraints

- **Branch** `ispashkov/feat-behaviors`.
  - Never push or merge.
  - Never run bare `git stash`.
  - Never run the repo's e2e suites (`e2e`, `e2e:docker`). Headless Playwright probes against http://localhost:6007 are fine.
- **Commits:**
  - type `refactor|test|docs|build|chore`, scope `(behaviors)` or `(design-system)`. Never `feat` or `fix`;
  - header ≤ 100 characters;
  - body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - stage with `git add <paths>`, never `-A`. Use `git add -f` for files under `docs/superpowers/`.
- **License:** every file ported from UI SDK starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`
- **UI SDK source:** `$SP/ui-sdk-src/packages/core/src/`, at commit `220c1a0d`. Never copy it into the repo.
  - `$SP` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.
  - If the clone is gone, re-clone it: `git clone --filter=blob:none --no-checkout https://github.com/vercel-labs/ui.git ui-sdk-src && git -C ui-sdk-src checkout 220c1a0`.
- **No new runtime dependency.**
- **No Ark or Zag** may be reachable from any non-test, non-story file under `packages/design-system/src/lab/` or `packages/behaviors/src/`, directly or through a DS module. Stories and tests may import the Ark DS `DropdownMenu` for comparison.
- **`DropdownMenuInput`** renders a plain `<input>` with the `Input` and `InputGroup` recipes, as `lab/Slider/SliderInput.tsx` does. Never the DS `Input` component.
- **Behavior parity:** "Не должно быть отличий в поведении". There must be no difference from DS `DropdownMenu` under keyboard, mouse, hover, focus and animation.
  - Measure Ark first, then match it.
  - Do not copy a clear Ark bug; name it in the story overview and in the task report.
  - May differ: the API, ARIA wiring that changes nothing the user does, test ids.
- **Lab API** follows step 1 §5.6:
  - the state triad is `open` / `defaultOpen` / `onOpenChange(open, details)`, and `details.cancel()` vetoes;
  - flat named exports;
  - `ref` on the interactive element;
  - no third-party types in Props; `positioning` is the DS-owned type from step 3;
  - the test-id cascade.
- **DS defaults, copied verbatim:**
  - `ROOT_POSITIONING = { placement: 'bottom-start', gutter: 4, overflowPadding: 4 }`;
  - `SUB_POSITIONING = { placement: 'right-start', gutter: 4, offset: { crossAxis: -9 } }`;
  - `lazyMount` and `unmountOnExit`: content is absent until first open and unmounts after its exit animation.
- **Stories:** no local wrapper components, named handlers before `return`, overlay stories start closed.
- **No figma.com URLs** in any file.
- **Not built** (spec non-goals):
  - the Select and content levels;
  - modality (Tab trap, `inert`, scroll lock). If Ark's menu is modal, the overview names the gap;
  - Menubar and NavigationMenu;
  - moving DS consumers onto the lab menu;
  - exports, e2e or screenshots for lab stories.
- **Gates** (run from the repo root). Each must exit 0:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`. This includes the no-Ark gate.
  - `pnpm --filter @wallarm-org/design-system typecheck`. Run it after the behaviors build.
  - `pnpm --filter @wallarm-org/design-system compiler:audit`
  - `pnpm exec biome check packages/behaviors packages/design-system/src/lab`. Read its full output.

## Review Focus

1. **A diagonal pointer path from a trigger item to its open submenu that crosses a sibling item keeps the submenu open.** Resting on the sibling then switches. Pinned in Task 5 (`safe area: crossing a sibling on the way keeps the submenu` and `resting on the sibling switches after the rest timeout`).
2. **Selecting an item two levels deep closes the whole chain and returns focus to the root trigger.** No layer is left on the stack. Pinned in Task 5 (`select in a nested submenu closes the chain, focus on root trigger, topLayer() undefined`).
3. **Unmounting a root menu while a submenu is open removes both layers.** Pinned in Task 5 (`unmount with an open submenu removes every layer`).
4. **Typing in a `DropdownMenuInput` puts the letters in the input and does not run typeahead.** Arrow keys do what Task 1 measured. Pinned in Task 6 (`typing in DropdownMenuInput fills it and leaves the highlight`).
5. **Disabled items:** arrows skip them, Enter and click do nothing, and pointer highlight behaves as measured. Pinned in Task 3 (`disabled item: skipped by arrows, click and Enter do not select`).

---

### Task 1: No-Ark gate and Ark measurements

**Files:**
- Create `packages/design-system/src/lab/testing/arkReach.ts`, a Node-only helper used by tests.
- Create `packages/design-system/src/lab/noArk.test.ts`.
- Create `docs/superpowers/specs/2026-11-18-behaviors-lab-step4-ark-measurements.md`.
- Create `$SP/menu-probe.cjs`, not committed.

**Interfaces:**
- Produces:
  ```ts
  /** Each entry file whose static, non-type imports reach a forbidden package, with the chain that got there. */
  export function arkReach(entries: string[], forbidden?: RegExp /* default /^@(ark-ui|zag-js)\// */):
    { entry: string; chain: string[] }[];
  ```
  - It follows relative imports, resolving `.ts`, `.tsx` and `/index.ts(x)`.
  - It follows `@wallarm-org/behaviors` and `@wallarm-org/behaviors/react` into `packages/behaviors/src/index.ts` and `react/index.ts`.
  - It skips `import type` and `export type`. Other bare packages are leaves.
- The measurements file is the source of the numbers in Tasks 3–7.

- [ ] **Step 1: Write the failing test** in `noArk.test.ts`.
  - `arkReach flags a chain through a relative import`: build a fixture of three files in `os.tmpdir()`, `a.ts → b.ts → '@ark-ui/react/menu'`. Expect `[{ entry: a, chain: [a, b, '@ark-ui/react/menu'] }]`.
  - `arkReach skips type-only imports`: in the fixture, a file with `import type { X } from '@ark-ui/react'` yields `[]`.
  - `no lab or behaviors module reaches Ark`: run `arkReach` on every `*.ts(x)` under `src/lab/` and `packages/behaviors/src/` that is not `*.test.*`, `*.stories.*` or under `testing/`. Expect `[]`, and print the chains on failure.
- [ ] **Step 2: Run it.** Command: `pnpm --filter @wallarm-org/design-system exec rstest run src/lab/noArk.test.ts`. Expected: FAIL, because `arkReach` is not defined.
- [ ] **Step 3: Implement `arkReach`.** Read imports with a regex over `import … from '…'`, `export … from '…'` and `import('…')`. The repo has no parser dependency for this, and a regex is enough.
- [ ] **Step 4: Run it.** Expected: PASS, with the repo check green as of `fd1b1db1`.
- [ ] **Step 5: Measure Ark.** Storybook must answer on :6007; if it does not, the controller starts it. Write `$SP/menu-probe.cjs` with the repo's `playwright` package. Probe `Components/DropdownMenu` stories `Basic`, `Context`, `WithCheckboxItems` and `WithRadioGroup`, and record every item of spec §5.2 in the measurements file:
  - Enter, Space, ArrowDown and ArrowUp on the trigger: does it open, and which item is highlighted;
  - where DOM focus sits, and whether `aria-activedescendant` is set (R3);
  - whether arrows loop; Home and End;
  - whether the menu is modal: does Tab close it, where does focus go, is the page `inert` or the scroll locked;
  - the typeahead timeout and repeated letters;
  - the highlight when the pointer leaves the content, and whether disabled items take a pointer highlight;
  - whether checkbox and radio items close the menu by default;
  - the submenu hover open delay, and the close delay after the pointer leaves;
  - the safe area: a diagonal path across a sibling keeps the submenu (sample with `page.mouse.move` in 10 steps);
  - `data-side`, `data-placement` and the submenu box relative to its trigger item;
  - right-click position against the content box, and whether a second right-click elsewhere moves the open menu;
  - touch long-press: read the hold time from `node_modules/@zag-js/menu` source, since a mouse probe cannot press it;
  - what typing in `DropdownMenuInput` does to typeahead, and what the arrows do there (story `WithFooter` or a test render; name the source).
- [ ] **Step 6: Commit** `test(design-system): gate lab code against reaching Ark` (the test and the helper). Then commit `docs(behaviors): record Ark menu measurements` (the measurements file, added with `-f`).

### Task 2: Safe area and typeahead in the kernel

**Files:**
- Create `packages/behaviors/src/behaviors/safeArea.ts`, a port of `foundation/popups/safe-area.ts`.
- Test in `packages/behaviors/src/behaviors/safeArea.test.ts`.
- Modify `packages/behaviors/src/text/typeahead.ts` only if the UI SDK diff finds a behavior difference.
- Modify `packages/behaviors/src/text/typeahead.test.ts`.
- Modify `packages/behaviors/src/index.ts` to export `createSafeArea` and `type SafeArea`.

**Interfaces:**
- Produces:
  ```ts
  type Point = { x: number; y: number };
  interface SafeArea {
    start(point: Point, popup: HTMLElement, along?: 'x' | 'y'): void;
    stop(): void;
    active(): boolean;
    /** True when the move should be ignored; `onRest` runs if the pointer rests inside. */
    contains(point: Point, onRest: () => void): boolean;
  }
  function createSafeArea(options?: { restTimeout?: number /* default 300, or Task 1's measured value */ }): SafeArea;
  ```
  - The triangle runs from the exit point to the popup's near edge, padded by 8 px. A move counts only while it progresses toward the popup, as in UI SDK.
  - If Task 1 measured a different shape on Ark, match the measurement and note it in the file header.

- [ ] **Step 1: Write failing tests** (`rstest.useFakeTimers()`, popup `getBoundingClientRect` stubbed to `{left: 200, right: 300, top: 0, bottom: 200}`):
  - `a move inside the triangle toward the popup is contained`;
  - `a move outside the triangle is not`;
  - `a move away from the popup is not, even inside the triangle`;
  - `resting inside calls onRest after restTimeout, then active() is false`;
  - `stop() clears it`;
  - `a popup on the left mirrors the near edge`;
  - `along 'y' uses top/bottom`.
  - In typeahead: `repeated letter cycles items starting with it`, `query clears after the timeout`, and `Space continues a query but does not start one`. Add only what is missing, and list the ones that already existed in the report.
- [ ] **Step 2: Run them.** Command: `pnpm --filter @wallarm-org/behaviors exec rstest run src/behaviors/safeArea.test.ts src/text/typeahead.test.ts`. Expected: FAIL on the safe-area tests.
- [ ] **Step 3: Port `safeArea.ts`.** Diff `text/typeahead.ts` against `$SP/ui-sdk-src/packages/core/src/foundation/text/typeahead.ts`, and port each behavior difference with a test. If Task 1 measured a different Ark typeahead timeout, the menu passes it to `createTypeahead(timeout)`; the shared default does not change.
- [ ] **Step 4: Run all behaviors tests.** Expected: PASS, with listbox and tree untouched.
- [ ] **Step 5: Commit** `refactor(behaviors): port the submenu safe area`.

### Task 3: Menu primitive, one level

**Files:**
- Create `packages/behaviors/src/primitives/menu/menuPrimitive.ts`, ported in part from `components/menu/menu-api.ts` and `menu-parts.ts`, with the license line.
- Create `packages/behaviors/src/primitives/menu/Menu.tsx`.
- Test in `packages/behaviors/src/primitives/menu/Menu.test.tsx`.
- Modify `packages/behaviors/src/index.ts` and `packages/behaviors/src/react/primitives.ts` to export `Menu<Part>`, `useMenuState` and the types.

**Interfaces:**
- Consumes:
  - `pushLayer` and `Layer`;
  - `autoPosition` and `PositionOptions`;
  - `whileOpen`, `contentUpdate`, `stopExit` and `OverlayState` (`primitives/overlay.ts`);
  - `createTypeahead`, `isTypeaheadKey` and `labelOf`;
  - `createChange`, `LayerParentContext` and `Portal`.
- Produces:
  ```ts
  type MenuReason =
    | 'trigger-press' | 'trigger-key' | 'context-menu' | 'item-select'
    | 'escape' | 'outside-press' | 'focus-outside' | 'trigger-hover' | 'pointer-leave'
    | 'submenu-switch' | 'arrow-left' | 'parent-close' | 'imperative';
  interface MenuOptions {
    open?: boolean; defaultOpen?: boolean;
    onOpenChange?: (open: boolean, details: ChangeDetails<MenuReason>) => void;
    positioning?: PositionOptions;
    anchorPoint?: { x: number; y: number } | null;
    highlightedValue?: string | null; defaultHighlightedValue?: string | null;
    onHighlightChange?: (value: string | null, details: ChangeDetails<'pointer' | 'keyboard' | 'typeahead' | 'imperative'>) => void;
    closeOnSelect?: boolean;          // default true
    closeOnInteractOutside?: boolean; // default true; covers outside press and focus outside
    loop?: boolean;                   // default = Task 1 measurement
    onSelect?: (value: string, details: ChangeDetails<'item-select'>) => void;
    /** Set by a nested Root from MenuParentContext; Task 5. */
    parent?: MenuApi | null;
  }
  interface MenuState extends OverlayState { highlighted: string | null }
  interface MenuApi {
    setOpen(open: boolean, reason?: MenuReason, event?: Event): boolean;
    highlight(value: string | null, reason?: 'pointer' | 'keyboard' | 'typeahead' | 'imperative'): void;
    layer(): Layer | null;
    /** Closes this menu and every ancestor; used by item selection. */
    closeChain(reason: MenuReason, event?: Event): void;
  }
  ```
  - **Parts** (`createParts`): `Root` (null), `Trigger` (button), `Positioner` (div), `Content` (div), `Item` (div), `ItemGroup` (div), `ItemGroupLabel` (div), `Separator` (div). Task 4 adds `CheckboxItem`, `RadioItemGroup`, `RadioItem`, `ItemIndicator` and `ContextTrigger`. Task 5 adds `TriggerItem`.
  - **Item props:** `value: string`, `disabled?`, `valueText?` (the typeahead label), `closeOnSelect?`, `onSelect?`.
  - **ARIA:**
    - Content: `role="menu"`, `id`, `tabIndex: -1`, `aria-activedescendant`, `data-state`, `data-floating-content`.
    - Trigger: `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` while mounted, `data-state`.
    - Item: `role="menuitem"`, `id`, `data-highlighted`, `aria-disabled` and `data-disabled`, `data-value`.
    - Separator: `role="separator"`. ItemGroup: `role="group"` with `aria-labelledby` set to its label.

- [ ] **Step 1: Write failing tests.** Use Task 1's measured values for every "measured" below.
  - `trigger click toggles`;
  - `Enter / Space / ArrowDown open and highlight the first item`; `ArrowUp opens and highlights the last item` (as measured);
  - `focus is on the content and aria-activedescendant names the highlighted item` (R3);
  - `ArrowDown/ArrowUp move and skip disabled`, with the measured loop behaviour; `Home/End`;
  - `typeahead highlights the next item by label`, using `valueText` when given;
  - `pointer move highlights; leaving the content does what was measured`;
  - `controlled highlightedValue + onHighlightChange`;
  - `Enter and click select: onSelect(value), the menu closes, focus returns to the trigger`;
  - `closeOnSelect false (root and per item) keeps it open`;
  - `Escape closes and focuses the trigger`;
  - `outside press closes; closeOnInteractOutside false keeps it`;
  - Tab behaviour (measured);
  - `details.cancel() keeps it closed`;
  - `content absent before first open, stays until the exit animation ends, then unmounts`;
  - `unmount while open removes the layer`;
  - `disabled item: skipped by arrows, click and Enter do not select` (Review Focus 5);
  - `a Tooltip primitive inside an item nests: Escape closes the tooltip first`;
  - `checkPattern(root, 'menu')` gives 0 problems.
- [ ] **Step 2: Run them.** Command: `pnpm --filter @wallarm-org/behaviors exec rstest run src/primitives/menu`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Follow `popoverPrimitive.ts` for open, presence, layer, positioning and focus return.
  - Follow `menu-api.ts` for highlight, keys, typeahead and select.
  - Items register in document order, as `rovingFocus` does, so arrows and typeahead read the list.
  - With an `anchorPoint`, position against a virtual element at that point.
- [ ] **Step 4: Run them.** Expected: PASS. Then run all behaviors tests.
- [ ] **Step 5: Commit** `refactor(behaviors): add the menu primitive`.

### Task 4: Checkbox and radio items, context trigger

**Files:**
- Modify `packages/behaviors/src/primitives/menu/menuPrimitive.ts`, `Menu.tsx` and `Menu.test.tsx`.
- Modify the exports in `index.ts` and `react/primitives.ts`.

**Interfaces:**
- Consumes Task 3.
- Produces:
  - **`CheckboxItem`** props: `value`, `checked?`, `defaultChecked?`, `onCheckedChange?(checked: boolean)`, `disabled?`, `closeOnSelect?`. It renders `role="menuitemcheckbox"`, `aria-checked` and `data-state="checked|unchecked"`.
  - **`RadioItemGroup`** props: `value?`, `defaultValue?`, `onValueChange?(value: string)`. It renders `role="group"`.
  - **`RadioItem`** props: `value`, `disabled?`, `closeOnSelect?`. It renders `role="menuitemradio"`, `aria-checked` and `data-state`.
  - **`ItemIndicator`** renders only while its item is checked, as Ark's does.
  - **`ContextTrigger`** (div): `contextmenu` opens the menu at `{x: clientX, y: clientY}` and prevents the native menu. A touch hold of the measured duration does the same. It has no `aria-haspopup`, as Ark's has none; check this in Task 1's measurements.

- [ ] **Step 1: Write failing tests.**
  - `checkbox toggles on click and Enter`, closing or not as measured;
  - `controlled checked`;
  - `radio selects one value in its group`;
  - `ItemIndicator shows only when checked`;
  - `contextmenu opens at the pointer and prevents default`;
  - `a second contextmenu while open moves it` (as measured);
  - `touch long-press opens after the measured hold, a short tap does not` (fake timers, pointer events with `pointerType: 'touch'`);
  - `checkPattern(root, 'menu')` on a menu with checkbox and radio items gives 0 problems.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all behaviors tests.** Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add menu checkbox, radio and context trigger`.

### Task 5: Submenus

**Files:**
- Modify `packages/behaviors/src/primitives/menu/menuPrimitive.ts`, `Menu.tsx` and `Menu.test.tsx`.
- Modify `packages/behaviors/src/testing/patternPopups.ts` and `checkPattern.test.ts`, only if submenu rules are missing.

**Interfaces:**
- Consumes Tasks 2–4: `createSafeArea`, `MenuApi.closeChain` and `MenuOptions.parent`.
- Produces:
  - **`MenuParentContext`** (React): Content provides its menu's `MenuApi`. A `Root` inside it sets `parent` from it, so its layer's `parent` is the parent menu's layer.
  - **`TriggerItem`** (div): the first part inside a nested Root. It has `role="menuitem"`, `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` and `data-state`, and is highlighted in the parent's list like an item.
  - **Behaviour:**
    - hover opens after the measured delay, and leaving closes after the measured delay unless the safe area holds;
    - ArrowRight, Enter and Space open the submenu and highlight its first item;
    - ArrowLeft and Escape close one level and re-highlight the trigger item, with focus on the parent content;
    - selecting in any level closes the chain;
    - an outside press closes the chain;
    - opening one submenu closes a sibling's (`submenu-switch`).
  - **Checker:** a menu with a trigger item passes `checkPattern('menu')`, and `checkPattern` also checks the submenu: ArrowRight opens it with focus or the active descendant inside, and ArrowLeft returns. Add these rules additively, ported from UI SDK testing where it has them. Every existing `checkPattern` test and `src/patternBaseline.test.tsx` stay green unchanged.

- [ ] **Step 1: Write failing tests** (fake timers; stub rects for the safe area):
  - `hover on trigger item opens after the delay`;
  - `leaving closes after the close delay`;
  - `ArrowRight opens and highlights first; ArrowLeft closes and re-highlights trigger item`;
  - `Escape closes one level at a time`;
  - `safe area: crossing a sibling on the way keeps the submenu` (Review Focus 1);
  - `resting on the sibling switches after the rest timeout` (Review Focus 1);
  - `select in a nested submenu closes the chain, focus on root trigger, topLayer() undefined` (Review Focus 2);
  - `unmount with an open submenu removes every layer` (Review Focus 3);
  - `outside press closes the chain`;
  - `press inside a submenu keeps the parent open`;
  - `submenu positioning defaults pass through` (the `placement` reaches `autoPosition`);
  - `checkPattern(root, 'menu')` with a submenu gives 0 problems;
  - in `checkPattern.test.ts`: `a hand-made menu whose submenu does not open on ArrowRight fails`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**, following `menu-api.ts` lines ~470–930: levels, `closes`, the safe area on pointer leave, and `submenu-switch`.
- [ ] **Step 4: Run all behaviors tests and** `pnpm --filter @wallarm-org/design-system exec rstest run src/patternBaseline.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** `refactor(behaviors): add menu submenus with a safe area`.

### Task 6: Lab DropdownMenu

**Files:**
- Create `packages/design-system/src/lab/DropdownMenu/`, with one file per DS part, named as in `components/DropdownMenu/`:
  - `DropdownMenu.tsx`, `DropdownMenuTrigger.tsx`, `DropdownMenuContextTrigger.tsx`, `DropdownMenuContent.tsx`;
  - `DropdownMenuItem.tsx`, `DropdownMenuItemContent.tsx`, `DropdownMenuItemText.tsx`, `DropdownMenuItemDescription.tsx`, `DropdownMenuItemIcon.tsx`, `DropdownMenuShortcut.tsx`;
  - `DropdownMenuGroup.tsx`, `DropdownMenuLabel.tsx`, `DropdownMenuSeparator.tsx`, `DropdownMenuFooter.tsx`;
  - `DropdownMenuCheckboxItem.tsx`, `DropdownMenuRadioGroup.tsx`, `DropdownMenuRadioItem.tsx`, `DropdownMenuItemIndicator.tsx`;
  - `DropdownMenuTriggerItem.tsx`, `DropdownMenuInput.tsx`;
  - `DropdownMenuContext.ts`, `index.ts`, `API.md`, `DropdownMenu.test.tsx`.
- Modify `packages/design-system/src/lab/README.md` to add a DropdownMenu section.
- Modify `packages/design-system/src/lab/testing/lookParity.test.tsx` to add DropdownMenu rows.

**Interfaces:**
- Consumes `Menu<Part>`, `useMenuState` and the types from `@wallarm-org/behaviors/react` and `@wallarm-org/behaviors`, plus the step-3 `Portal` and `PortalContainerContext`.
- **Classes:** `components/DropdownMenu/classes.ts` as is (`dropdownMenuClassNames`, `dropdownMenuItemVariants`, `dropdownMenuItemIndicatorClassName`, `dropdownMenuLabelVariants`). Copy any class string that lives inline in a DS part file verbatim, or move it into `classes.ts` with no visual change.
- **Props:** each lab part keeps every DS prop. `DropdownMenu` changes only these:
  - `onOpenChange(open, details)`, the §5.6 triad;
  - `onHighlightChange(value, details)`;
  - `positioning: PositionOptions`;
  - `onRequestDismiss` and `ids` are dropped, each listed in `API.md` with the reason. `onRequestDismiss` has no lab layer event yet.
  - Root and submenu defaults are `ROOT_POSITIONING` and `SUB_POSITIONING` (Global Constraints). Nesting is detected through `DropdownMenuContext`, as in the DS.
  - `modal` is kept as a prop. If Task 1 measured Ark as modal, `API.md` names what the lab lacks.
- **`DropdownMenuItem`** without `value` uses `useId()`, as the DS does.
- **`DropdownMenuInput`:** a plain `<input type="text">` with `inputVariants` (`components/Input/classes`) inside the `InputGroup` recipe classes and the `Search` icon. Typing does not run typeahead: menu key handling ignores events whose target is an `input` or `textarea`, except the keys Task 1 measured.

- [ ] **Step 1: Write failing tests** in `lab/DropdownMenu/DropdownMenu.test.tsx`.
  - Port all 14 scenarios of `components/DropdownMenu/DropdownMenu.test.tsx` to the lab API. Drop none.
  - Add `typing in DropdownMenuInput fills it and leaves the highlight` (Review Focus 4).
  - Add a type-level Props test with `lab/testing/typeEquals.ts`.
  - Add look-parity rows for each DS story's markup: the class list and the `data-state`, `data-highlighted` and `aria-*` attributes per `data-slot`, lab against Ark.
- [ ] **Step 2: Run them.** Command: `pnpm --filter @wallarm-org/design-system exec rstest run src/lab/DropdownMenu src/lab/testing`. Expected: FAIL.
- [ ] **Step 3: Implement the parts.**
- [ ] **Step 4: Run** `rstest run src/lab src/patternBaseline.test.tsx`. Expected: PASS, including `noArk.test.ts`.
- [ ] **Step 5: Commit** `refactor(design-system): add lab DropdownMenu`.

### Task 7: Stories

**Files:**
- Create `packages/design-system/src/lab/DropdownMenu/DropdownMenu.stories.tsx`.
- Create `packages/design-system/src/lab/primitives/Menu.stories.tsx`.

**Interfaces:**
- Consumes Task 6's exports and the DS `DropdownMenu` (Ark) for the right-hand half.

- [ ] **Step 1: Write the lab stories.**
  - Title `Behaviors Lab/Components/DropdownMenu`. Lab sits in `[data-testid=lab]` and Ark in `[data-testid=ark]`.
  - One story per DS story, with the same content: Basic, Context, WithDescriptions, WithIcons, WithAgents, WithFooter, WithDescriptionAndIcons, WithCheckboxItems, WithRadioGroup and WithMixedSelectionItems.
  - The lab-only `NestedLayers`: an item with a lab `Tooltip`, and a submenu two levels deep. It has no Ark half; the overview says why.
  - The overview names every Ark bug not copied and, if measured, the modality gap.
- [ ] **Step 2: Write the primitive story.** Title `Behaviors Lab/Primitives/Menu`. It is unstyled, with a submenu, checkbox and radio items, and a context trigger.
- [ ] **Step 3: Check both render.** Open each story on :6007 with the probe, with no console errors. Run `biome check` on the files.
- [ ] **Step 4: Commit** `docs(design-system): add lab DropdownMenu stories`.

### Task 8: Parity run and fixes

**Files:**
- Create `$SP/menu-parity.cjs`, not committed.
- Fixes go in the Task 2–7 files, each pinned by a test in the owning task's test file.
- Modify `packages/design-system/src/lab/README.md` with the parity result line, as the step 2 and 3 sections have one.

- [ ] **Step 1: Write `menu-parity.cjs`.** It runs the same script on the lab and Ark halves of each `Behaviors Lab/Components/DropdownMenu` story and diffs the results:
  - open by click, Enter, Space, ArrowDown and ArrowUp; record the highlighted item, the focused element and `aria-activedescendant`;
  - arrows to both ends, Home and End, typeahead;
  - hover over items, then leave;
  - hover a trigger item, sampling submenu visibility every 50 ms for 1000 ms;
  - the diagonal path across a sibling;
  - ArrowRight and ArrowLeft;
  - Escape twice, checking focus after each;
  - an outside press; Tab;
  - select in a submenu, checking focus afterwards;
  - `data-state`, `data-side` and the content box against the trigger;
  - the exit animation: frames between `data-state=closed` and unmount;
  - in Context, right-click position.
- [ ] **Step 2: Run it.** Every row must be ✓, or each ✗ must be named as story content or as an Ark bug in the overview.
- [ ] **Step 3: Fix and re-run** until Step 2 holds.
- [ ] **Step 4: Run every gate** in Global Constraints. Each exits 0.
- [ ] **Step 5: Commit** each fix as `refactor(behaviors|design-system): match Ark … in lab DropdownMenu`. Then commit the README result as `docs(behaviors): record lab step 4 results`.
