# Behaviors Lab, step 1 — primitives and DS components without layers

Parent spec: `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md` (kernel v1 + v1.5 backlog wave, done on branch `ispashkov/feat-behaviors`).

## 1. Intent

The kernel has one consumer (the local Tabs pilot). Before layers and Menu are built on it, it must carry a range of real widgets, and the user wants to **check them by hand in Storybook**, not only by tests. Two things are built in parallel per widget:

- a **primitive** — `definePrimitive` config + unstyled React parts, with an unstyled example story (checks behavior);
- a **lab component** — the same primitive styled like the DS component, shown next to today's Ark version where one exists (checks that it can replace Ark).

This is step 1 of a staged roadmap (decided: approach A — one spec per step, the user reviews each step in Storybook before the next is built on it):

| Step | Scope |
|---|---|
| **1 (this spec)** | Widgets that need no layers and no pointer dragging |
| 2 | Canvas after UI SDK `foundation/canvas`, `direct-manipulation`, `selection/lasso` (viewport pan/zoom, move/resize, connect ports, lasso); Slider joins here (shares pointer drag) |
| 3 | Layers + `zagBridge.ts`, Tooltip, Popover |
| 4 | Menu, then nested Select with content levels |
| 5 | Dialog, Drawer, Toaster |

## 2. Goals, non-goals, anti-goals

Goals
- Primitives: Accordion, Checkbox (with tri-state), CheckboxGroup, RadioGroup, Switch, SegmentedControl, ToggleGroup, Toolbar, Listbox (single/multi, typeahead), TreeView (expand/collapse, typeahead, optional tri-state checks). Tabs moves from `src/pilots/` into the same place.
- Kernel behaviors these need that don't exist yet (see §5.2), promoted into `src/behaviors/`, framework-agnostic.
- Every primitive passes `checkPattern` for its APG pattern with **zero** `STRICTER_THAN_APG` exemptions.
- Lab components keep their counterpart's **look and behavior 1:1** but get a **redesigned API** (decided by the user; principles in §5.6). Every lab component ships a migration note: old API → new API, so the move into the DS later is a planned breaking change with a migration.

Non-goals
- Replacing any shipped DS component, exporting lab components, or changing DS public API — no breaking change, no migration.
- Overlays, Slider, canvas (later steps).
- E2E/screenshot tests for lab stories (Storybook is a manual check here; e2e comes when a component actually moves).
- Ark's internal attributes (`data-scope`, `data-part`, Zag ids). Lab elements carry the DS `data-slot`s and the `data-state` values DS CSS relies on, not Zag's markup.

Anti-goals
- Any Zag/Ark import in `packages/behaviors` or in a lab component's own code (stories may import the Ark DS component for comparison).
- A lab component reaching into DS component internals beyond shared `classes.ts` / CVA recipes and utilities.
- Lab code ending up in the published DS `dist`.

## 3. Constraints

- All repo rules apply to lab components as to DS components: CVA + `cn()`, `data-slot`, `displayName`, `ref` prop, named exports + Props type, test-id cascade (`docs/test-id-pattern.md`), metrics contract (`docs/metrics/contract.md`), tokens only, React Compiler purity, stories per `feedback_stories_no_wrappers` (no local wrapper components, named handlers before return), `satisfies Meta<typeof X>`.
- Behaviors package stays React-free at `.`; `check:types` and `compiler:audit` stay green.
- Commits: only `refactor|test|docs|build|chore(behaviors|design-system)` — never `feat`/`fix` (semantic-release would cut a DS release).

## 4. Approaches (decided)

How the work is staged: A (one spec per step, Storybook review between steps) over B (one spec and one run for the whole roadmap) — B would build layers and Menu on a kernel API nobody has used by hand yet. Where lab lives: `packages/design-system/src/lab/` (decided by the user), Storybook section «Behaviors Lab».

## 5. Design

### 5.1 Layout

```
packages/behaviors/src/
  behaviors/          rovingFocus + new behaviors (§5.2)
  primitives/<name>/  <name>Primitive.ts (definePrimitive), <Name>.tsx (unstyled parts), <Name>.test.tsx
packages/design-system/src/lab/
  primitives/<Name>.stories.tsx     unstyled examples (import parts from @wallarm-org/behaviors)
  <Name>/                           lab component: <Name>.tsx + sub-components, classes.ts, index.ts,
                                    <Name>.test.tsx, <Name>.stories.tsx (side by side with Ark)
```

- `src/pilots/tabs` moves to `src/primitives/tabs`; `pilots/` disappears.
- Behaviors exports stay two entries: primitive configs from `.` (framework-agnostic), unstyled parts from `./react`.
- DS: `src/lab/**` is excluded from the published build in `rslib.config.ts` (entry) and `tsconfig.app.json` (exclude), and still audited by `scripts/compiler-audit.ts` (lab components must be Compiler-clean; plan Task 18 ruling) — but still typechecked (a separate tsconfig include or the existing check covers it; builder's call) and still compiled by Storybook and Rstest. `@wallarm-org/behaviors` stays a DS **devDependency**.
- Storybook titles: `Behaviors Lab/Primitives/<Name>` and `Behaviors Lab/Components/<Name>`.
- **Lab stories are local only** (decided): `.storybook/main.ts` adds the `src/lab/**` story glob only when an env flag is set (e.g. `STORYBOOK_LAB=1`, with a `storybook:lab` script). The default glob excludes `src/lab/**`, so the deployed Storybook (`deploy-site.yml`), the e2e Storybook build and the Claude Design export never see the lab.

### 5.2 New kernel behaviors

Promote, don't hand-write per primitive. Each is framework-agnostic in `src/behaviors/`, tested on its own:

| Behavior | Used by | Built from |
|---|---|---|
| `createSelection` (single / multiple, anchor + range, select-follows-focus option) | Listbox, RadioGroup, ToggleGroup, SegmentedControl, TreeView, Tabs | existing `collections/selectionModel` + `listboxRange`; after UI SDK `selection/` |
| `createTypeahead` wired into roving (type to move focus) | Listbox, TreeView, (Toolbar off) | existing `text/typeahead` |
| `createDisclosure` (open set, single/multiple, collapsible) | Accordion, TreeView expand | after UI SDK `foundation/kernel/details.ts` |
| Tri-state toggle (`checked: boolean \| 'indeterminate'`), group parent-child derivation | Checkbox, CheckboxGroup, TreeView checks | existing `collections/treeChecked` for the tree; a small helper for flat groups |
| Tree roving (Left/Right expand-collapse-parent-child, `*` expand siblings) | TreeView | `rovingFocus` + `collections/treeCollection` |

The §12 leftovers of the parent spec (options kinds schema, public `usePart`, slot `keys`) are built **only if** a primitive here needs them; each one added gets a line in this spec's §8.

### 5.3 Per-primitive scope

| Primitive | APG pattern | Must cover | DS counterpart |
|---|---|---|---|
| Accordion | `accordion` | single/multiple, collapsible, disabled item, heading level | `Accordion` (Ark) |
| Checkbox | `checkbox` | tri-state, disabled, required, native form participation (hidden input) | `Checkbox` (Ark) |
| CheckboxGroup | `checkbox` | value array, parent "select all" with indeterminate | `CheckboxGroup` (Ark) |
| RadioGroup | `radio-group` | roving, select-follows-focus, disabled item, orientation, form value | `RadioGroup` (Ark) |
| Switch | `switch` | checked, disabled, form value | `Switch` (Ark) |
| SegmentedControl | `radio-group` | as RadioGroup, segmented look | `SegmentedControl` (Ark) |
| ToggleGroup | `role="group"` of buttons with `aria-pressed` (as Ark/Radix), roving | single/multiple, roving, deselect | none (look from `ToggleButton`) |
| Toolbar | `toolbar` | roving across mixed controls, orientation, separators | none (look composed from `Button` / `ToggleButton`) |
| Listbox | `listbox` | single/multi, range (Shift), typeahead, groups, disabled options, `aria-activedescendant` **not** used (roving) | none (look from the `SelectOption` / `List` item recipes) |
| Tree (was TreeView) | `tree` | expand/collapse, single/multi select, optional tri-state checks, keyed like today's TreeView | `TreeView` (hand-written, not Ark) — compared against it |
| Tabs | `tabs` | as in the v1 pilot | `Tabs` (Ark) |
| SegmentedTabs | `tabs` | as Tabs, segmented look | `SegmentedTabs` (Ark) |

### 5.4 Storybook

- Primitive stories: one story per must-cover row, unstyled (plain elements, a few utility classes for readability), each with `data-testid`.
- Lab component stories: one per counterpart story, rendering the lab component and the DS (Ark) component side by side in the same state (each through its own API); Toolbar/ToggleGroup/Listbox get their own stories. Overview text names any difference left (should be none).
- Stories obey the story rules (no wrappers, named handlers).

### 5.5 Gates per widget

- Primitive: `checkPattern(pattern)` = 0 problems + one "break it on purpose" test (e.g. drop `aria-controls`, expect a problem); behavioral tests (keyboard, controlled/uncontrolled, disabled).
- Lab component:
  - **API**: follows §5.6; a type-level test pins the public Props of every part; no `@ark-ui`/`@zag-js` type anywhere in the lab Props.
  - **Behavior parity**: every scenario in the counterpart's unit test file is ported to the new API (same user-visible expectation, new props). A scenario that only asserts Zag internals is dropped and listed.
  - **Look parity**: for each counterpart story's args, a jsdom test renders lab and Ark and compares, per `data-slot` element, the class list and the `data-state`/`aria-*` attributes DS CSS selects on. Differences fail.
  - `checkPattern` = 0 (an Ark counterpart failing the same check is fine: the lab must be better, not equal).
- Repo gates: behaviors lint/typecheck/test/build/check:types/compiler:audit; DS lint, `tsc --build tsconfig.app.json --noEmit` (the DS `typecheck` script is a no-op), lab unit tests, DS compiler audit, Storybook builds with the lab flag and lists every lab story, and without it lists none, DS `dist` contains no `lab/`.

### 5.6 API principles for lab components

Found in today's APIs (the reason for each rule):

| Today | Problem |
|---|---|
| `onValueChange(details)` (Accordion, Ark details), `onChange(value)` (Tabs, SegmentedTabs, SegmentedControl), `onSelectionChange(ids)` + `selectedIds` (TreeView), `onCheckedChange(details)` (Checkbox) | Four spellings of one idea; Ark's details type is public |
| `CheckboxProps extends ArkUiCheckbox.RootProps`, `RadioGroupProps = Omit<ArkUiRadioGroup.RootProps,…>`, `SwitchProps extends ArkUiSwitch.RootProps` | Zag leaks into the DS public types — the thing this whole effort removes |
| 41 class selectors like `[&_[data-part=root]]` across these components | Styling keyed to Ark's markup; breaks on any Ark change |
| `Switch a11yMode`, Checkbox `ref` on the `<label>` | One-off props; ref not on the interactive node (metrics contract) |

Rules:

1. **One state triad per state**, named after what it holds: `value` / `defaultValue` / `onValueChange` (selection: Tabs, RadioGroup, SegmentedControl, ToggleGroup, Listbox, TreeView, Accordion's open items), `checked` / `defaultChecked` / `onCheckedChange` (Checkbox, Switch), `expanded` / `defaultExpanded` / `onExpandedChange` (TreeView's open nodes).
2. **Callbacks are `(value, details)`**, where `details` is the kernel's `ChangeDetails` (`reason`, `event`, `cancel()`). The value comes first so `onValueChange={setValue}` just works; `cancel()` lets a consumer veto (e.g. unsaved changes before switching tab).
3. **Value shape follows multiplicity**: `multiple` absent → `value: string | null`; `multiple` → `value: string[]` (discriminated union in the types). No array for single-select.
4. **No third-party types** in public Props: only DS-owned types and DOM element props of the part's host.
5. **Same part names everywhere**: `Root`, `Item`, `Trigger`, `Content`, `Indicator`, `Label`, `Description`, `Group`, `Separator`; **flat named exports only** (`AccordionItem`, decided by the user) — no `Accordion.Item` namespace. `disabled` works on `Root` and on `Item`.
6. **`ref` and consumer props land on the interactive element** (the `button`, the `input`, the `role="tab"`), per the metrics contract; layout wrappers get their own part if consumers need them.
7. **`asChild` on every part**; `className` and `style` pass through; no render-function `className`.
8. **Styling keys on our attributes**: `data-slot`, `data-state`, `data-disabled`, `data-orientation`, `aria-*` — never `data-part`.
9. **Every mode is a prop, not a component**: `variant`, `size`, `orientation`, `fullWidth`; one-off flags like `a11yMode` either become a general behavior or go.
10. **Test ids** cascade as today (`TestableProps`, `--slot` suffixes) — unchanged, so e2e locators keep working after migration.

Per widget, the implementer writes a short API sketch (parts, props, a usage example, the migration note) as the first thing in its task; the task reviewer checks it against these rules before code review.

## 6. Delivery

Done when every widget in §5.3 has its primitive, its lab component and both stories, all gates in §5.5 pass, and the user can open «Behaviors Lab» in a local Storybook (port 6007 if 6006 is taken by another worktree) and step through each widget. The run ends with a list per widget: what differs from Ark, and what had to be hand-written instead of coming from a behavior (input for the agent guide in v1.5).

Size: the counterparts total about 4k lines of source and ~140 unit tests (Accordion 491/8, Checkbox 358/12, Radio 362/10, Switch 276/10, SegmentedControl 554/16, SegmentedTabs 504/14, Tabs 732/8, TreeView 708/52); SegmentedTabs joins the list as Tabs' sibling.

## 7. Left to the builder

- Exact behavior APIs and file names inside `src/behaviors/`.
- How lab typecheck is wired, as long as `src/lab` is typechecked and absent from `dist`.
- Order of widgets; parallelism between widgets as long as behaviors land before the primitives that use them.
- Which DS `classes.ts` recipes to reuse vs copy into the lab folder (reuse preferred; copy only when the recipe is private to the Ark component file).

## 7a. Calls made by the spec author (check while reading)

- ToggleGroup is `role="group"` like Ark/Radix, not `toolbar`, so it nests inside a Toolbar. `checkPattern` gets a small `toggle-group` pattern (group name, roving with one tab stop, `aria-pressed` on every item) — added to `./testing` in this step.
- The DS `TreeView` (hand-written) counts as a counterpart: the lab Tree is compared with it in stories.
- Toolbar, ToggleGroup and Listbox have no DS component; their look is composed from existing recipes (`Button`, `ToggleButton`, `SelectOption`/`List` items).

## 8. Kernel additions made in this step

Of the parent spec's §12 leftovers, the step needed only a narrow `usePart` stand-in
(`createParts(...).useRoot`, below). The options kinds schema and slot `keys` were not built. Toolbar keys
keyless items from `useId` instead, which is listed in `src/lab/README.md` among the code written by hand
instead of a behavior. That README also holds the per-widget lists of differences from Ark (spec §6).
Compiler and dist gates at close-out: behaviors `compiler:audit` 0 bailouts; the DS audit has 0 bailouts
under `src/lab` (the 91 in other files were there before the lab); `check:no-lab` is clean.

- `createSelection` (`src/behaviors/selection.ts`): single/multiple selection in one state field through `createChange`, Shift ranges from the anchor (`meta` adds to the earlier selection), `deselect`, `followFocus`, `selectAll`. Beyond the plan's interface it takes `order()` (list order for ranges) and `disabled(key)`.
- `createDisclosure` (`src/behaviors/disclosure.ts`): the open items as one `string[]` state field through `createChange`; single mode keeps at most one, `collapsible` lets single close its last item (multiple always closes). `toggle` emits `'trigger-press'`, `open`/`close` emit `'imperative'`. Interface as planned; no `disabled` option — the primitive guards disabled triggers.
- Typeahead in `createRovingFocus`: `typeahead?: () => boolean` (off by default); items register `RovingItem { disabled, label?, fallback? }` — `label` defaults to `labelOf(el)`, `fallback` is the item that takes focus when this one unmounts while focused (a tree row's parent). `focus(key)` now returns whether it moved; `keyOf(el)` added for behaviors on top.
- `createTreeNavigation` (`src/behaviors/treeNavigation.ts`): `{ roving, rows, expanded }` → `keydown`. Right/Left open/close or go to child/parent (swapped in rtl), `*` opens sibling branches, Up/Down/Home/End over `rows()` (no wrap), other keys to `roving.keydown`. `createDisclosure.open` now also takes several keys in one change (needed by `*` under a controlled `expanded`).
- Checked state (`src/behaviors/checked.ts`): `CheckedState`, `nextChecked` (indeterminate → true), `groupChecked(all, value)` and `toggleAll(all, value)` for a flat parent "select all"; values outside `all` are ignored by `groupChecked` and kept by `toggleAll`. Interface as planned.
- `checkPattern(root, 'toggle-group')` (`src/testing/patternToggleGroup.ts`): named `role="group"`, `aria-pressed` `"true"|"false"` on every button, one tab stop (none when every item is disabled), arrows by `data-orientation` (default horizontal, rtl-swapped; `role="group"` takes no `aria-orientation`), Space and Enter toggle and toggle back. Home/End not required. Problems cite APG toolbar/button, since the APG has no toggle-group pattern.
- `createParts(...).useRoot(select)` (`src/react/createParts.tsx`, type `PartsRoot`): `select(state, api)` of the nearest Root (this render's options over the store), `undefined` outside one. Needed by Checkbox: the lab indicator draws its icon from `checked`, and a `checkbox` Root inside a `checkboxGroup` Root takes its checked state, name and disabled from the group (`primitives/checkbox/Checkbox.tsx`). Published as `useCheckboxState`. A narrow stand-in for the parent spec's public `usePart`.
- `checkbox` / `checkboxGroup` primitives: a native `input type="checkbox"` in a `label`; hover/press/focus-visible tracked in the primitive (`data-hover`/`data-active`/`data-focus-visible` on the control, as Ark) — a shared interaction behavior is not built yet.
- `radioGroup` primitive (`primitives/radioGroup/`): native `input type="radio"`s in labels on `createRovingFocus` (`orientation: 'both'`, loop, `remember: false`, the value preferred) and `createSelection` (single, `followFocus`); every part but Root takes its item's `value`/`disabled` (as Accordion). Hover/press/focus-visible tracked per group in the primitive, as in checkbox; only the main button presses, Space shows the press until keyup, and a keyboard move marks focus visible. Published `useRadioGroupState` (`useRoot`) and, from `./react`, `TestIdProvider`: a styled item resets the cascade base to its own test id, so items without one get no derived test ids (as Ark). No React-side input sync: React restores controlled radios after an ignored click and after a form reset.
- `lookParity(…, { aliases })` (DS `lab/testing`): renames slots on both sides, for an Ark part whose `data-scope` is not its widget's (`RadioDescription` renders `data-scope="radio"`, so it reads as `radio-description`, while Ark's item classes select it in the `radio-group` scope).
- `switchPrimitive` (`primitives/switch/`): the `checkbox` config (state, api, slots, form reset, hover/press/focus-visible) with `name: 'switch'`, a `thumb` slot and `role: 'switch'` (`focus: 'native'`) on the input; options and state narrowed to `checked: boolean` by one documented cast (from boolean options the checkbox toggle and reset only produce booleans). Published `useSwitchState` (`useRoot`). No new kernel API.
- `lookParity(…, { classAliases })` (DS `lab/testing`): reads an Ark class token as the lab token drawing the same thing, Ark side only. Needed by SegmentedControl: Ark focuses the `tabindex=0` label (`focus-visible:ring-3`), the lab the radio inside it, so the label's ring is `has-focus-visible:ring-3`. The lab `TabsIndicator` takes `selected`/`slot` so the SegmentedControl pill reuses its measuring. No new kernel API; SegmentedControl is the `radioGroup` primitive.
- `createRovingFocus` with `remember` (the default): an item focused by a click or `el.focus()` now takes the stop too, not only arrow moves, so Tab back returns to it (needed by ToggleGroup; Accordion, the other `remember` user, gains it too).
- `toggleGroup` primitive (`primitives/toggleGroup/`): `button`s with `aria-pressed` and `data-state="on"|"off"` in a `role="group"` on `createRovingFocus` (orientation from the option, loop by default, preferred = the first key of the value) and `createSelection` (`multiple` → multiple, else single with `deselect` from `deselectable`, default true). Options typed as a union on `multiple` (`string | null` vs `string[]`). Published `useToggleGroupState` (`useRoot`); the lab item draws its pressed look from it. No new kernel API.
- `toolbar` primitive (`primitives/toolbar/`): `role="toolbar"` (`aria-orientation`/`data-orientation`) on `createRovingFocus` (orientation from the option, loop by default, `remember`, no preferred: the first enabled item), items with no `press` (each control acts natively), a `separator` slot across the orientation. The React `Item` fills its roving key from `useId` unless given a `value`. `toggleGroup` gains `rovingFocus` (default `true`; `false` skips its roving, so each toggle item wrapped in a `ToolbarItem asChild` roves with the toolbar, as Radix). `checkPattern(root, 'toolbar')` now allows no tab stop when every control is disabled (as `toggle-group`). Published `useToolbarState` (`useRoot`); the lab ToggleGroup detects a toolbar through it. No new kernel API.
- `listbox` primitive (`primitives/listbox/`): `role="option"`s in a `role="listbox"` (`aria-orientation`, `aria-multiselectable`) on `createRovingFocus` (orientation from the option, no loop by default, typeahead on, `remember: false`, preferred = the first key of the value) and `createSelection` (`multiple` → multiple, else single with `deselectable`, default false). Shift+click / Shift+Space / Shift+arrow ranges, Ctrl/Cmd+A selects all (multiple). `item-text` / `item-description` / `item-indicator` repeat the option's state as Ark's select item parts do; `group` is labelled by a mounted `group-label` (the React `Group` keys it from `useId`). Published `useListboxState` (`useRoot`). Kernel additions: `RovingFocus.keys()` (reachable keys in document order, the order for ranges and select-all) and `Selection.press(…, { from })` (where a Shift range starts before any anchor). `checkPattern(root, 'listbox')` now allows no tab stop when every option, or the listbox, is disabled (as toolbar and toggle-group).
- `lookParity(…, { classAliases })` accepts `''`: an Ark state class the lab never sets is read as nothing (Listbox: `data-highlighted:` — Ark highlights an option it doesn't focus; the lab focuses it, drawn by the recipe's `focus:`).
- `tree` primitive (`primitives/tree/`, was `treeView`; React parts `Tree*`, `useTreeState`, `useTreeItem`; `data-slot` stays `tree-view-*`): nested `role="treeitem"`s, each branch's children in a `role="group"` inside it, kept mounted and `inert` while closed (so today's collapse animation stays). Keyed like the DS `TreeView`, measured in Storybook (the user's no-behavior-differences rule): each branch, or in a selectable tree each selectable row, is a tab stop (`focus: 'tab-stop'`, no roving, no `createTreeNavigation`); Enter/Space press it, Right opens and Left closes a branch, and a key a row doesn't take bubbles to its ancestor rows, which take it for themselves; no Up/Down/Home/End, `*` or typeahead; a toggle click leaves focus on the toggle. `createDisclosure` (`expanded`, always multiple) and `createSelection` (`multiple` → each press toggles, no Shift ranges; else single that clears on a second press, as today). Checks: `checked` / `onCheckedChange` with `toggleTreeChecked` / `treeCheckedStates` over a collection built from the mounted rows (`checkStrategy`, default `leaf`); the `Checkbox` part is a `role="checkbox"` tab stop with `aria-checked`, checked by a click or Space (today's row takes Space from its Checkbox: not copied). An Item takes `selectable={false}` (today's id-less row). No new kernel API. `checkPattern(root, 'tree')` allows no tab stop when every shown item, or the tree, is disabled (as listbox); the lab tests exempt the APG keys today's TreeView doesn't have.
- `lookParity(…, { labOnlyAttrs })` (DS `lab/testing`): per slot, attributes the lab adds that Ark lacks (the lab Tree's `aria-checked` on its check box, which Ark puts on a hidden input): required on the lab side, left out of the comparison.
