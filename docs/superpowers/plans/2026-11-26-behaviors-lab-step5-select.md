# Behaviors Lab step 5 (Select, flat and nested): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a kernel `select` primitive and a lab `Select` on it. With flat items it looks and behaves 1:1 like DS `Select` (Ark/Zag `select`). With nested items it behaves like DS `FilterCascade` (Zag `cascade-select`). Both modes offer single or multiple selection, search and an Apply commit, and no Ark is reachable from lab code.

**Architecture:**
- **Value.** One model for both modes: the kernel stores the selection as **paths** (`string[][]`); a flat item's path is `[value]`.
- **Lab mapping.** The lab maps paths to `string | null`, `string[]` or `string[][]` by `multiple` and `valueMode`.
- **Data.** Items arrive as data, through a lab `createListCollection`. It is Ark-free and has the subset of the Ark collection API the DS stories use; items may have `children`. Option elements register through slots for ids, highlight and the active descendant, as in the step-4 menu.
- **Popup.** One positioner and one layer. Levels are panels side by side inside the content, as in FilterCascade.
- **Helpers.** `text/pathSearch.ts` flattens a tree query into matches with ancestor paths. Apply mode keeps a draft in the primitive's state.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, `@floating-ui/dom`, Storybook `storybook:lab` on :6007 as the oracle, probed with headless Playwright.

**Spec:** `docs/superpowers/specs/2026-11-26-behaviors-lab-step5-select-design.md`. Read the step-4 spec §3 and `docs/superpowers/plans/2026-11-18-behaviors-lab-step4-menu.md` Global Constraints too.

**Recon** (read the one your task names): `$SP/step5-recon/`:
- `ds-select-api.md`: every DS part, prop, story and testId slot;
- `ds-select-usage.md`: consumer weights;
- `kernel-pieces.md`: kernel APIs to reuse;
- `uisdk-sources.md`: what to port;
- `zag-select-behavior.md`: the Zag select source map.

## Rulings made while planning (spec §6 left them to the builder)

- **R1. Paths everywhere.** Kernel `value: string[][]`; flat is the zero-depth case. `valueMode` and `multiple` exist only at the lab edge.
- **R2. Items are data.** Lab `createListCollection({ items, itemToString?, groupBy?, isItemDisabled? })` returns `{ items, size, firstValue, group(), filter(fn), find(value), stringify(value) }` with the Ark semantics the DS stories use. Its items may carry `children`. Flat options stay consumer JSX (`collection.items.map(…)`), as today. Nested levels render through `SelectLevels`. Migration: change the import, and `collection` stays the prop name.
- **R3. Search stays a consumer hook for flat** (`useSelectSearch(collection, { filterFn })` → `{ searchValue, onSearchChange, filteredCollection }`, unchanged API). Nested uses the same hook: with a query, `filteredCollection` is the flat list of `pathSearch` matches, and `SelectLevels` renders that list with path labels instead of panels.
- **R4. One layer.** Levels never become layers. Outside-press and Escape are handled once at the content.
- **R5. Apply mode** turns on when a `SelectApply` registers with the root (`api.registerApply()` → unregister). It is not a prop.
- **R6. Measurements are committed** in `docs/superpowers/specs/2026-11-26-behaviors-lab-step5-ark-measurements.md`. Every later number comes from it, and a task that finds a contradiction reports it instead of guessing.

## Global Constraints

- **Branch, commits, stash, e2e, license, UI SDK clone, no new dependency, no Ark/Zag reachable, figma, stories:** exactly as the step-4 plan's Global Constraints (`docs/superpowers/plans/2026-11-18-behaviors-lab-step4-menu.md`).
  - Commits use type `refactor|test|docs|build|chore`, never `feat` or `fix`.
  - The header is ≤ 100 characters.
  - The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Use `git add -f` under `docs/superpowers/`.
- **`$SP`** = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.
- **UI SDK clone:** `$SP/uisdk` at `220c1a0d`. Re-clone it if it is gone: `git clone --filter=blob:none https://github.com/vercel-labs/ui $SP/uisdk && git -C $SP/uisdk checkout 220c1a0`.
- **Behavior parity:** "Не должно быть отличий в поведении".
  - Flat is checked against DS `Select`, nested against DS `FilterCascade`.
  - Do not copy a clear oracle bug; name it in the overview, in `API.md` and in the report.
  - Two Zag bugs are fixed, not copied:
    - Enter and the arrows go dead when the highlighted item is filtered out;
    - a selected value the search hides drops out of the hidden `<select>`.
- **ARIA:**
  - trigger `role=combobox aria-haspopup=listbox aria-expanded aria-controls`;
  - content `role=listbox` with `aria-activedescendant` and `aria-multiselectable` when multiple;
  - flat options are `role=option aria-selected`;
  - nested: each level is `role=group aria-level`, options are `role=treeitem`, and a branch has `aria-haspopup aria-expanded aria-controls`.
- **Search path separator** is `' › '`.
- **DS defaults, copied verbatim:**
  - positioning `{ offset: { mainAxis: 4 }, gutter: 4, overflowPadding: 4 }` merged under the consumer's;
  - `lazyMount` and `unmountOnExit`.
- **Lab API** follows step 1 §5.6:
  - `open/defaultOpen/onOpenChange(open, details)`;
  - `value/defaultValue/onValueChange(value, details)` with `details.cancel()`;
  - `highlightedValue/onHighlightChange(value, details)`;
  - no Ark types, no `ids`, no `readOnly`, no `invalid`-from-Field. `invalid`, `disabled`, `required`, `name`, `form` and `id` are plain props.
- **Not built:** content levels, lazy levels, `search: 'top'`, a parent option row, sections, a lab Field, virtualization, moving consumers, exports/e2e/screenshots for lab stories.
- **Gates:** the step-4 plan's gate list, unchanged. All must exit 0.

## Review Focus

1. **A search that hides the highlighted option.** Enter and the arrows act on the first visible match, unlike Zag. Pinned in Task 4 (`filtering out the highlighted option moves the highlight to the first match`).
2. **A selected value hidden by the search** stays in the form value. Pinned in Task 4 (`hidden select keeps a selected value the search hides`).
3. **Escape or an outside press with a dirty draft** drops the draft; reopening shows the committed value. Pinned in Task 6 (`dismissing drops the draft`).
4. **A nested selection deep in level 3 while levels 2 and 3 are open,** then the value changes from outside (controlled): the open path follows the new value on the next open, not the stale highlight. Pinned in Task 7 (`controlled value change re-opens on the new path`).
5. **Form reset** restores `defaultValue`, in both flat and nested. Pinned in Task 5 (`form reset restores defaultValue`).

---

### Task 1: Measure Ark Select and FilterCascade

**Files:** create `docs/superpowers/specs/2026-11-26-behaviors-lab-step5-ark-measurements.md` and `$SP/select-probe.cjs` (not committed).

- [ ] **Step 1:** confirm Storybook answers on :6007. If it does not, report NEEDS_CONTEXT; the controller starts it.
- [ ] **Step 2:** probe with the repo's `playwright`:
  - DS `Select` stories: `Basic`, `Multiple`, `Grouped`, `Disabled`, `WithSearch`, `WithSelectInput`, `WithFooter`.
  - DS `FilterCascade` stories: every story with levels and search.
- [ ] **Step 3:** record each item of spec §5.1 as a row with its value and its source (probe, or Zag source file:line).
  - **Flat:**
    - trigger keys, open and closed: Enter, Space, ArrowUp, ArrowDown, Alt+ArrowDown, ArrowLeft/Right, Home/End, typeahead letters (timeout, repeat letters);
    - which option is highlighted on open; whether the highlight loops;
    - Tab inside the popup; Escape; focus after an outside press on a button;
    - pointer highlight after leaving the content; click on a disabled option;
    - `closeOnSelect` for single and multiple; `deselectable`;
    - `scrollIntoView` on open and on keyboard highlight; scroll on exit;
    - `sameWidth`, `data-placement`, gutter;
    - with a search field: where focus lands on open, and what Space, Home/End, ArrowUp/Down and Enter do in the field;
    - `SelectInput` chips: Backspace, the clear button, focus.
  - **Nested:**
    - what opens a level (hover with its delay, click, ArrowRight), and what ArrowLeft does;
    - a diagonal pointer path from the opener to the next panel over a sibling (keeps or switches);
    - Home/End and typeahead inside a level;
    - Enter and Space on a branch and on a leaf;
    - closing on select;
    - panel alignment (`PANEL_INSET` 9);
    - search: which levels it matches, the result label (path and `<mark>`?), Enter on a result;
    - ARIA as rendered.
- [ ] **Step 4:** commit `docs(behaviors): record Ark Select and FilterCascade measurements` (`git add -f`).

### Task 2: Kernel housekeeping found in recon

**Files:**
- Add the UI SDK header to every ported file in `packages/behaviors/src/collections/*`, `src/text/*`, `primitives/menu/menuPrimitive.ts` and `behaviors/safeArea.ts`. Use `git log` and the step-1–4 plans to tell which files are ports; a file written from scratch gets no header.
- Extend `THIRD_PARTY_NOTICES.md` to list them.
- In `primitives/menu/menuPrimitive.ts`, the `item-group` slot gives `aria-labelledby` only while its label is mounted, as `listboxPrimitive.ts` does (`labelled[]`).

- [ ] **Step 1:** failing test in `Menu.test.tsx`: `a group without a mounted label has no aria-labelledby`.
- [ ] **Step 2:** fix it, run the behaviors gates, and commit `refactor(behaviors): label menu groups only by a mounted label` and `docs(behaviors): credit UI SDK on every ported kernel file`.

### Task 3: Path search and the lab collection

**Files:**
- Create `packages/behaviors/src/text/pathSearch.ts` and its `.test.ts`. Export them from `src/index.ts`.
- Create `packages/design-system/src/lab/Select/collection.ts` and `collection.test.ts`.

**Interfaces:**
- Produces:
  ```ts
  export interface PathNode { value: string; label: string; disabled?: boolean; children?: PathNode[] }
  export interface PathMatch { value: string; path: string[]; labels: string[]; ranges: [number, number][] }
  /** Leaves (and branches when `branches`) whose label matches, in tree order, each with root-first path. */
  export function pathSearch(nodes: PathNode[], query: string,
    opts?: { mode?: 'contains' | 'startsWith'; branches?: boolean; match?: (label: string, node: PathNode) => boolean }): PathMatch[];
  export const PATH_SEPARATOR = ' › ';
  ```
  - `ranges` index into the leaf `label`, from `matchRanges`.
  - The default mode is `'contains'`, folded case- and diacritic-insensitive (`text/match.ts`).
  - An empty query returns `[]`.
- Produces in the lab `collection.ts`:
  ```ts
  export interface SelectDataItem { value: string; label: string; disabled?: boolean; description?: string;
    category?: string; icon?: …; leading?: …; children?: SelectDataItem[] } // same fields as components/Select/types.ts + children
  export interface ListCollection<T extends SelectDataItem> { items: T[]; size: number; firstValue: string | null;
    group(): [string, T[]][]; filter(fn: (itemString: string, index: number, item: T) => boolean): ListCollection<T>;
    find(value: string): T | undefined; stringify(value: string): string; isItemDisabled(item: T): boolean;
    /** The tree, for nested levels and pathSearch. */ tree: PathNode[] }
  export function createListCollection<T extends SelectDataItem>(opts: { items: T[]; itemToString?: (item: T) => string;
    groupBy?: (item: T) => string; isItemDisabled?: (item: T) => boolean }): ListCollection<T>;
  ```
  - `group()` keeps first-seen group order, as Ark does. Port the Ark semantics the DS stories rely on (`ds-select-api.md`).

- [ ] **Step 1:** tests:
  - `pathSearch finds leaves at every depth with root-first paths`;
  - `pathSearch ranges point into the leaf label`;
  - `pathSearch folds case and diacritics`;
  - `pathSearch skips branches unless branches: true`;
  - `pathSearch treats a disabled node as FilterCascade does` (Task 1 row; returned or skipped, pinned either way);
  - `createListCollection group keeps first-seen order`;
  - `filter returns a collection whose size counts matches`.
- [ ] **Step 2:** implement, run the gates, and commit `refactor(behaviors): add path search over a tree of items` and `refactor(design-system): add an Ark-free list collection for the lab Select`.

### Task 4: `select` primitive, flat

**Files:**
- Create `packages/behaviors/src/primitives/select/selectPrimitive.ts`, `Select.tsx`, `Select.test.tsx`.
- Export through `index.ts`, `react/primitives.ts` and `react/index.ts` as `Select<Part>`, as menu.

**Interfaces:**
- Produces:
  ```ts
  export type SelectReason = 'trigger-press' | 'trigger-key' | 'item-select' | 'escape' | 'outside-press' | 'focus-outside'
    | 'tab' | 'apply' | 'cancel' | 'clear' | 'typeahead' | 'imperative';
  export interface SelectOptions {
    items: () => PathNode[];            // the tree; flat = no children
    multiple?: boolean;
    value?: string[][]; defaultValue?: string[][]; onValueChange?: (value: string[][], details: ChangeDetails<SelectReason>) => void;
    open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: ChangeDetails<SelectReason>) => void;
    highlightedValue?: string | null; defaultHighlightedValue?: string | null;
    onHighlightChange?: (value: string | null, details: ChangeDetails<…>) => void;
    closeOnSelect?: boolean;            // default !multiple
    deselectable?: boolean; disabled?: boolean; loop?: boolean;
    positioning?: PositionOptions;
    allowParentSelection?: boolean;     // Task 7
    onSelect?: (value: string, details: ChangeDetails<SelectReason>) => void;
  }
  export interface SelectState extends OverlayState { value: string[][]; highlighted: string[]; draft: string[][] | null }
  export interface SelectApi { setOpen(open, reason?, event?): boolean; setValue(value: string[][], reason?, event?): boolean;
    select(value: string, event?: Event): void; clear(event?: Event): void; highlight(value: string | null, reason?): void;
    registerApply(): () => void; apply(event?: Event): void; cancel(event?: Event): void; layer(): Layer | null }
  ```
  - `highlighted` is the open path: one entry per open level, the last one the active descendant.
  - Slots: `root`, `trigger`, `value-text`, `clear-trigger`, `positioner`, `content`, `level` (Task 7), `item`, `item-text`, `item-indicator`, `item-group`, `item-group-label`, `hidden-select`.
- Consumes: the step-4 menu patterns (`createParts`, `whileOpen`/`contentUpdate`, `pushLayer`, `autoPosition`, `createTypeahead`, the `enabled()` DOM-order list over registered items, `FIELD_KEYS` handling for an input in the content).

- [ ] **Step 1:** failing tests, each value from the measurements. Port each test's intent from the step-4 `Menu.test.tsx` style:
  - `trigger is a combobox wired to the listbox`;
  - `Enter/Space/ArrowDown open on the selected option, else the first`;
  - `ArrowUp opens on the selected, else the last`;
  - `Alt+ArrowDown opens with no highlight`;
  - `click opens with the selected option highlighted only`;
  - `closed single select: ArrowLeft/Right, Home/End and typeahead change the value`;
  - `content holds focus (or the search field) and aria-activedescendant names the option`;
  - `arrows do not loop (measured); loop wraps`;
  - `Enter and Space select; single closes, multiple stays`;
  - `deselectable clears on a second select (single only)`;
  - `Tab as measured`;
  - `Escape closes and focuses the trigger`;
  - `outside press closes, focus stays on the pressed focusable`;
  - `pointer move highlights and the highlight persists after leave`;
  - `disabled option: skipped, not selectable`;
  - `open scrolls the highlight into view; only keyboard moves scroll`;
  - `filtering out the highlighted option moves the highlight to the first match` (Review Focus 1);
  - `details.cancel() in onValueChange and onOpenChange`;
  - `content absent before first open and unmounts after the exit animation`;
  - `checkPattern(root, 'combobox') and 'listbox' give 0 problems`.
- [ ] **Step 2:** implement until they pass. Write it from Zag's behavior (`zag-select-behavior.md`) on the kernel. Where the UI SDK select fits, port it (`select-api.ts`, `select-keyboard.ts`) with the header.
- [ ] **Step 3:** run the behaviors gates and commit `refactor(behaviors): add a select primitive with flat options`.

### Task 5: `select` primitive: forms, clear, value text

**Files:** `selectPrimitive.ts`, `Select.tsx`, `Select.test.tsx`.

**Interfaces:**
- Produces:
  - Root options `name`, `form`, `required`, `autoComplete`, `invalid`.
  - The `hidden-select` slot renders a `<select hidden aria-hidden tabindex=-1>` with one `<option selected>` per selected value, from `items()`, not from the DOM.
  - The `value-text` slot gets `placeholder`; `formatValue?: (labels: string[]) => string`, with the default from UI SDK `listbox-value.ts` `formatLabels`.
- [ ] **Step 1:** tests:
  - `form submit carries the value`;
  - `form reset restores defaultValue` (Review Focus 5);
  - `fieldset disabled disables the trigger`;
  - `hidden select keeps a selected value the search hides` (Review Focus 2);
  - `clear trigger clears and focuses the trigger`;
  - `value text shows labels and the placeholder`.
- [ ] **Step 2:** implement, run the gates, and commit `refactor(behaviors): give the select a form value, a clear trigger and value text`.

### Task 6: Apply commit

**Files:** `selectPrimitive.ts`, `Select.tsx`, `Select.test.tsx`.

**Interfaces:**
- Consumes `registerApply`, `apply`, `cancel`, and `state.draft` from Task 4.
- While apply mode is on:
  - selecting writes `draft` (starting from `value` on open) and never closes;
  - `apply()` commits the draft through `onValueChange` (reason `'apply'`) and closes the chain;
  - `cancel()`, Escape and an outside press drop the draft and close;
  - indicators and `aria-selected` show the draft.
- [ ] **Step 1:** tests:
  - `rendering an apply part switches to the draft`;
  - `select edits the draft and keeps the popup open`;
  - `apply commits once with reason apply and closes`;
  - `dismissing drops the draft` (Review Focus 3);
  - `canceled onValueChange on apply keeps the popup open and the draft`;
  - `unmounting the apply part returns to immediate commit`.
- [ ] **Step 2:** implement, run the gates, and commit `refactor(behaviors): add an apply commit to the select`.

### Task 7: Nested levels

**Files:**
- `selectPrimitive.ts` (or a `selectLevels.ts` beside it, whichever keeps flat the zero-depth case);
- `Select.tsx`, `Select.test.tsx`;
- `packages/behaviors/src/testing/patternPopups.ts`: an additive `checkCascade`, run by `combobox` when the listbox holds `treeitem`s.

**Interfaces:**
- Produces:
  - the `level` slot (`role=group`, `aria-level`, `id` per opener);
  - branch items with `aria-haspopup`, `aria-expanded` and `aria-controls`;
  - a `SelectLevels`-ready React hook: `useSelectLevels(): { levels: { parent: string | null; items: PathNode[] }[] }`, built from `state.highlighted`.
- Behavior from the measurements:
  - which input opens a level, ArrowLeft back, Home/End and typeahead in the current level;
  - Enter and Space on a branch: open (or select, with `allowParentSelection`);
  - a leaf selects its full path;
  - multiple: independent leaves, and the branch state from `treeCheckedStates` (`leaf` strategy) on `data-state="checked|indeterminate"`;
  - RTL swaps the arrows;
  - the step-4 safe area only if Task 1 measured one.
- [ ] **Step 1:** tests:
  - `ArrowRight on a branch opens its level and highlights its first item; ArrowLeft returns`;
  - `hover opens a level as measured`;
  - `leaf select stores the root-first path`;
  - `branch is not selectable unless allowParentSelection`;
  - `multiple: a branch is indeterminate with some leaves, checked with all`;
  - `controlled value change re-opens on the new path` (Review Focus 4);
  - `open with a value highlights along its path`;
  - `search results select their full path`;
  - `right to left swaps the arrows`;
  - `checkPattern combobox with levels gives 0 problems`.
- [ ] **Step 2:** implement, keep every flat test and every existing `checkPattern` test green, and commit `refactor(behaviors): open nested levels in the select`.

### Task 8: Lab Select, flat parts and the DS tests

**Files:**
- Create `packages/design-system/src/lab/Select/`: one file per part of `components/Select/index.ts` (22), plus `index.ts`, `API.md`, `Select.test.tsx`, `useSelectSearch.ts` and `collection.ts` (Task 3).
- Parts that do not reach Ark (`arkReach`) are re-exported from `components/Select`, as lab DropdownMenu does. The rest are redrawn on the primitive with the same recipes (`components/Select/classes.ts`).
- `SelectSearchInput`: use the DS `SearchInput` only if it is Ark-free; otherwise use a plain `<input>` with the same recipes, as `DropdownMenuInput` does.
- `SelectInput` uses `OverflowList` under the same rule.

**Interfaces:**
- Lab `Select` props:
  - `collection`;
  - `multiple`; `value`, `defaultValue`, `onValueChange(value, details)`, where `value` is `string | null` (single) or `string[]` (multiple);
  - `valueMode?: 'leaf' | 'path'` (Task 9);
  - `open`, `defaultOpen`, `onOpenChange`;
  - `highlightedValue`, `onHighlightChange`;
  - `closeOnSelect`, `deselectable`, `loading`, `disabled`, `invalid`, `required`, `name`, `form`, `id`;
  - `positioning: PositionOptions`;
  - `allowParentSelection`;
  - `data-testid`.
- `API.md` lists each dropped Ark prop, and a migration table from today's import.
- [ ] **Step 1:** port every scenario of `components/Select/Select.test.tsx` and `__tests__/*` to `lab/Select/Select.test.tsx`, dropping none. That includes analytics forwarding to the button, each option, the clear trigger and the search `<input>`, and every testId slot. Add `lookParity` against the DS `Select` for `Basic`, `Multiple` and `WithSelectInput`, plus `checkPattern`.
- [ ] **Step 2:** implement the parts until the tests pass. Run the DS gates, including `noArk` and compiler 0 bailouts.
- [ ] **Step 3:** commit `refactor(design-system): add the lab Select on the select primitive`.

### Task 9: Lab nested levels and Apply parts

**Files:**
- Create `lab/Select/SelectLevels.tsx`, `SelectApply.tsx` and `SelectCancel.tsx`, and extend `useSelectSearch`, `index.ts`, `API.md` and `Select.test.tsx`.

**Interfaces:**
- `SelectLevels`: `{ renderItem?: (item: SelectDataItem, state: { branch: boolean; checked: boolean | 'indeterminate' }) => ReactNode }`.
  - Without a query it draws panels with the FilterCascade level classes, aligned to their opener as `FilterCascadeContent` does (`PANEL_INSET` 9).
  - With a query it draws a flat list. Each row shows `labels.join(PATH_SEPARATOR)`, with the match marked as FilterCascade does.
- With nested items, `useSelectSearch` filters through `pathSearch`.
- `SelectApply` and `SelectCancel` are DS `Button`s (if Ark-free; otherwise the same recipe) that register with and call the root api.
- `valueMode`:
  - `'leaf'` (default) maps a path to its last key;
  - `'path'` maps it to `string[]`, or `string[][]` when multiple.
- [ ] **Step 1:** tests:
  - `nested Select opens levels beside each other`;
  - `search shows full paths and selects one`;
  - `valueMode path gives the path, leaf gives the key`;
  - `Apply and Cancel`;
  - `nested multiple shows indeterminate branches`;
  - `checkPattern`.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add nested levels and Apply to the lab Select`.

### Task 10: Stories, README and the parity probe

**Files:**
- Create `lab/Select/Select.stories.tsx` and `lab/primitives/Select.stories.tsx`.
- Modify `lab/README.md` (table row, section, deferred items).

- [ ] **Step 1:** stories.
  - One story per DS `Select` story (16), with the lab above the DS, in the same state. `WithFormField` wires `id`, `invalid` and `required` by hand and names the lab Field gap.
  - Lab-only stories, each beside the closest FilterCascade story: `Nested`, `NestedMultiple`, `NestedSearch`, `NestedParentSelection`, `ApplyFlat`, `ApplyNested`.
  - An overview naming every oracle bug fixed, and every gap.
  - No wrappers; named handlers before `return`; overlays start closed.
- [ ] **Step 2:** parity probe `$SP/select-parity.cjs`. Compare lab with Ark on every flat story, and lab with FilterCascade on the nested ones: keys, pointer, focus, `data-state`, scroll and the exit animation. Report a ✓/✗ table. Fix each ✗ that is not a named oracle bug or story content.
- [ ] **Step 3:** run all gates and commit `docs(design-system): show the lab Select side by side and record its parity`.
