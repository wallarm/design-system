# Behaviors Lab, step 4: Menu (DropdownMenu)

Parent specs:
- `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`, §6.4 Layers and §6.5 Nested Select. Phase v2 is "Menu primitive (DropdownMenu) on layers → nested Select". This step is its first half.
- `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md`. Its layout, story, gate and API rules carry over unchanged.
- `docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md`. Its layer stack, positioning, presence, `Portal` and lab Popover are used here.
- `docs/superpowers/specs/2026-11-17-behaviors-lab-step2-drag-canvas-design.md`. Its license and oracle-probe practice carry over.

## 1. Intent

The kernel gets a menu primitive, and a lab `DropdownMenu` is built on it. The lab menu looks and behaves 1:1 like the DS `DropdownMenu` (Ark). The user then checks it by hand in Storybook, as in earlier steps.

The menu is the base for step 5, the nested Select (kernel spec §6.5). That Select is "a menu primitive with selection state", with submenus and a safe-triangle pointer intent. So everything a nested level needs is built and proven here on the DS menu first.

**Order (decided by the user):** depth first. Step 4 is DropdownMenu, step 5 is the Select with nested levels. After that come the breadth steps: Field with the input family, HoverCard and the simple components.

## 2. Goals, non-goals, anti-goals

### Goals

- **Kernel, framework-agnostic** (`packages/behaviors/src/behaviors/`), ported from UI SDK `packages/core/src/` at `220c1a0` where UI SDK has it:
  - **typeahead:** today it is a `typeahead` option inside the `listbox` and `tree` primitives. Promote it to a shared behavior the menu also uses, ported from `foundation/text/typeahead.ts` where that differs. Listbox and Tree switch to it only if their tests stay green unchanged.
  - **submenu pointer intent (safe area):** from `foundation/popups/safe-area.ts`. While the pointer travels from a trigger item toward its open submenu, crossing other items does not switch the submenu.
  - **Menu logic** from `components/menu/` and `components/trigger-menu/` (`trigger-menu-levels.ts`, `trigger-menu-keyboard.ts`): levels, open and close of submenus by key and by hover, and item activation. Port only what the DS menu uses. Leave out `trigger-menu-select.ts` and `trigger-match.ts` (step 5 territory) unless the menu needs them.
  - Layers, positioning, presence and roving focus are reused from earlier steps. Each submenu is a layer whose logical `parent` is the menu that opened it.
- **Primitive** `menu` (`packages/behaviors/src/primitives/menu/`), with an unstyled example story. It covers:
  - trigger, context trigger (right-click and touch long-press), content, item, group, label, separator;
  - checkbox items, and radio groups with radio items;
  - a trigger item that opens a nested `menu` as a submenu;
  - open state as a triad, `closeOnSelect`, `closeOnInteractOutside`, an `anchorPoint`, and a controlled highlighted item.
- **Lab component** `DropdownMenu` (`packages/design-system/src/lab/DropdownMenu/`), with every part the DS exports:
  - `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContextTrigger`, `DropdownMenuContent`;
  - `DropdownMenuItem`, `DropdownMenuItemContent`, `DropdownMenuItemText`, `DropdownMenuItemDescription`, `DropdownMenuItemIcon`, `DropdownMenuShortcut`;
  - `DropdownMenuGroup`, `DropdownMenuLabel`, `DropdownMenuSeparator`, `DropdownMenuFooter`;
  - `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuItemIndicator`;
  - `DropdownMenuTriggerItem`, used as in the DS: a nested `<DropdownMenu>` whose first child is the trigger item;
  - `DropdownMenuInput`.
  - It is styled with the DS recipes (`components/DropdownMenu/classes.ts`). The API follows step 1 §5.6: the state triad is `open` / `defaultOpen` / `onOpenChange(open, details)`, and `details.cancel()` vetoes the change. `positioning` is the DS-owned type from step 3.

### Non-goals

- **The Select**, nested levels with content (Calendar), `valueMode`, and search across levels. These are step 5.
- **Modality:** the Tab trap, `inert` outside and scroll lock. These are step 5 or later, with Dialog. Measure whether the Ark menu is modal by default. If it is, name what the lab menu lacks in the overview, and do not build modality here.
- **`Menubar`, `NavigationMenu`,** and the UI SDK menu features DS does not use.
- **Moving DS consumers** of `DropdownMenu` (Tabs, Table, FilterInput, Select, …) onto the lab menu. Changing a shipped DS component, and exports, e2e or screenshots for lab stories, are out as in step 1.

### Anti-goals

- **Any Ark or Zag code reachable from a lab or `behaviors` module,** directly or through a DS component. The user's rule since step 2: no Ark UI inside the lab.
  - `DropdownMenuInput` must not render the DS `Input`, which reads Ark's Field context. It draws a plain `<input>` with the `Input` and `InputGroup` recipes, as the lab `SliderInput` does.
  - Only stories and tests may import Ark DS components, for the side-by-side comparison.
- A menu that only works alone. Nesting a lab Tooltip or lab Popover inside a lab menu item, and the reverse, must work through the shared layer stack.

## 3. Constraints

- All the constraints of step 1 §3, step 3 §3 and step 2 §3 apply.
- No new runtime dependency.
- **License:** each file ported from UI SDK starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`
- **Behavior parity**, as in step 3 §3: measure the Ark menu with Playwright against the dev Storybook on :6007 first, then match it. Do not copy a clear Ark bug; name each one in the story overview and in the report. The API, ARIA wiring that changes nothing the user does, and test ids may differ.
  - Example: Ark keeps DOM focus on the content and marks the highlighted item with `aria-activedescendant`. The lab Listbox moves focus into the option instead. Either is fine for the menu if what the user sees and hears is the same. Measure what Ark does and pick the cheaper one that matches.
- **The no-Ark gate.** A check fails when any non-test, non-story file under `packages/design-system/src/lab/` reaches `@ark-ui` or `@zag-js` through its imports, directly or through a DS module. It runs with the DS tests. The user asked for this rule after step 2, and DropdownMenu is where the first new transitive leak would come in.
  - It is strict and repo-wide, with no allowlist. Today it is green: a trace after commit `fd1b1db1` found no lab file reaching Ark. The DS recipe files the lab uses, such as `classes.ts`, `cn` and icons, do not reach Ark either.
  - The prototype trace is `ark-trace.cjs` in the session scratchpad. It resolves relative imports from each lab file and skips type-only imports. Rewrite it as a repo script or test.
- **UI SDK source.** A local clone of vercel-labs/ui at `220c1a0` sits in the session scratchpad (`ui-sdk-src/`). If it is gone, re-clone it there: shallow-fetch that commit, as step 3 §6 describes. It is never copied into the repo.

## 4. Approaches (decided)

- **Split the v2 phase into two steps** (decided by the user): Menu now, the nested Select next. One step for both would build the Select on a menu nobody had checked by hand.
- **Build like step 3** (decided by the user): kernel behaviors plus a primitive in `behaviors`, and the lab component in the DS, with Ark as the oracle.
- **Port the menu logic from UI SDK rather than write it** (builder's call, kernel spec §5). UI SDK has a full menu with submenus, safe-area intent and typeahead, and test specs for them (`tests/specs/menu.*.spec.ts`, `trigger-menu.spec.ts`). Writing our own would repeat known bugs.

## 5. Design

### 5.1 Layout

As in step 1 §5.1.
- `packages/behaviors/src/behaviors/` gains `typeahead.ts` (unless one exists) and `safeArea.ts`.
- `packages/behaviors/src/primitives/` gains `menu/`.
- `packages/design-system/src/lab/` gains `DropdownMenu/`, plus its primitive story.

### 5.2 Behavior to match (measure each on Ark, then pin it with a test)

**Opening and closing**
- Click on the trigger toggles the menu. Enter, Space and ArrowDown on the trigger open it and highlight the first item. ArrowUp opens it and highlights the last item. Measure Enter and Space.
- Right-click on a context trigger opens the menu at the pointer (`anchorPoint`). Touch long-press does the same. Measure the hold time.
- Escape closes the top menu only and returns focus to its trigger: the trigger item for a submenu, the trigger for the root.
- An outside press closes the whole chain, unless `closeOnInteractOutside` is false. Tab: measure whether Ark closes the menu and where focus goes.
- Selecting an item closes the whole chain, unless `closeOnSelect` is false. Checkbox and radio items follow the same rule. Measure whether Ark keeps the menu open for them by default.

**Moving inside a level**
- ArrowUp and ArrowDown move the highlight and skip disabled items. Measure whether it loops at the ends. Home and End go to the first and last item.
- Typeahead jumps to the next item whose text starts with what was typed. Measure the timeout and how it treats repeated letters.
- The pointer highlights the item under it. Measure what happens to the highlight when the pointer leaves the content.
- `highlightedValue` and `onHighlightChange` control and report the highlight.

**Submenus**
- Hovering a trigger item opens its submenu after a delay. Measure the delay, and how long a submenu stays open after the pointer leaves.
- ArrowRight, Enter and Space on a trigger item open the submenu and highlight its first item. ArrowLeft in a submenu closes it and goes back to the trigger item.
- While the pointer moves from a trigger item toward its submenu, crossing a sibling item does not close the submenu (the safe area). Measure the shape on Ark and match it.
- The submenu is placed `right-start` with `gutter: 4` and `offset.crossAxis: -9`, the DS default. It flips at the viewport edge.

**Look**
- `data-state`, `data-side` and `data-highlighted` drive the DS classes. The exit animation plays in full before the content unmounts (`lazyMount` and `unmountOnExit`, as in the DS).
- `--layer-index` stacks a submenu above its parent and a tooltip above the menu.
- `DropdownMenuInput` keeps focus when the menu opens (DS test "still focuses a DropdownMenuInput when the menu opens"). Measure what typing in it does to typeahead and to arrow keys.

**ARIA**
- `role="menu"` on the content and `aria-haspopup="menu"` with `aria-expanded` on the trigger.
- `menuitem`, `menuitemcheckbox` and `menuitemradio` with `aria-checked`.
- A trigger item has `aria-haspopup="menu"` and `aria-expanded`.
- Disabled items have `aria-disabled`.

### 5.3 Stories

There is one lab story per DS story, lab and Ark side by side, as in step 1 §5.4:
- Basic, Context, WithDescriptions, WithIcons, WithAgents, WithFooter, WithDescriptionAndIcons, WithCheckboxItems, WithRadioGroup and WithMixedSelectionItems.
- Basic and Context hold a submenu ("Invite users").

Add one lab-only story beyond the DS set: a menu item with a lab Tooltip, and a submenu two levels deep. This shows the layer nesting the DS stories do not exercise.

### 5.4 Gates

The gates are those of step 1 §5.5 and step 3 §5.4, plus:
- **`checkPattern`** with the `menu` pattern (menu button) on the lab menu and on a submenu. If the checker lacks submenu rules, add them, ported from UI SDK's testing where it has them. Additions to the shared checker must be additive: every existing `checkPattern` test and the DS baseline stay green unchanged.
- **Every scenario of DS `DropdownMenu.test.tsx`,** ported to the lab menu. Drop none.
- **Kernel unit tests:**
  - typeahead, including repeated letters and the timeout;
  - the safe area: a pointer path inside it keeps the submenu, one outside closes it;
  - submenu open and close by key and by hover delay;
  - Escape closes one level at a time.
- **The no-Ark gate** from §3.
- **Parity:** the Playwright probe compares lab and Ark on keys, hover with delays, the submenu path, outside press, Escape, focus return, `data-state` and the exit animation. Every story shows ✓, or each ✗ is named as an Ark bug or as story content.

## 6. Calls made while writing the spec (open to correction)

- **Highlight model:** focus moving versus `aria-activedescendant` is left to measurement and cost (§3), not fixed here.
- **`DropdownMenuInput`** gets the plain-input treatment of the lab `SliderInput`. It does not wait for a lab Field.
- **The no-Ark gate** joins this step instead of being a separate change. DropdownMenu is the first component that would leak Ark through `Input`.
- **`modal`:** the DS prop is kept as an API. If Ark's default is modal, the lab menu documents the gap until the Dialog step and does not fake it.

## 7. Left to the builder

- Which UI SDK menu files to port and how to cut them. The test is: everything in §5.2, nothing for step 5.
- Whether the context trigger and the trigger item are separate slots or options on one.
- The shape of the safe area (triangle or polygon), as long as it matches Ark's behavior on the probe.
- The internal shape of the levels model, as long as step 5 can add selection and content levels without rewriting it.
