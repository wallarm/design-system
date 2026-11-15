# Behaviors Lab step 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eleven widgets plus Tabs/SegmentedTabs built twice on the behaviors kernel — an unstyled primitive with example stories, and a DS-styled lab component with a redesigned API — viewable locally in Storybook under «Behaviors Lab».

**Architecture:** New framework-agnostic behaviors land first in `packages/behaviors/src/behaviors/`; each widget then gets `packages/behaviors/src/primitives/<name>/` (config + unstyled parts) and `packages/design-system/src/lab/<Name>/` (styled component, look/behavior parity tests, side-by-side stories). `src/lab` never reaches the DS `dist`; lab stories load only with `STORYBOOK_LAB=1`.

**Tech Stack:** React 19 + React Compiler, Rslib, Rstest + jsdom, Testing Library, Storybook 10 (storybook-react-rsbuild), Tailwind + CVA, Biome.

**Spec:** `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md` (parent: `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`).

## Global Constraints

- Commits: only `refactor|test|docs|build|chore` with scope `behaviors` or `design-system`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never `feat`/`fix`. Never push.
- No `@ark-ui`/`@zag-js` import in `packages/behaviors` or in any non-story file under `src/lab/`; stories may import the DS (Ark) counterpart for comparison.
- `packages/behaviors` `.` entry stays React-free (`check:types` enforces); `compiler:audit` 0 bailouts in both packages; `src/lab/**` is audited (not in the audit ignore list) but absent from DS `dist`.
- Lab components follow spec §5.6 API rules 1–10; exports are **flat named only** (`AccordionItem`), no `Accordion.Item` namespace.
- Lab components follow every DS rule: CVA in the file (or `classes.ts` when shared), `cn()`, root `data-slot` kebab-case, `displayName`, `ref` prop to the interactive element, `index.ts` exporting component + Props type, test-id cascade per `docs/test-id-pattern.md`, metrics contract, tokens only, no `React.memo/useMemo/useCallback`, no `forwardRef`, no default exports, no `useEffect` for derived state.
- Stories: `import type { Meta, StoryFn } from 'storybook-react-rsbuild'`, `satisfies Meta<typeof X>`, no local wrapper components, named handlers before `return`, `data-testid` on rendered elements, overlays n/a. Titles: `Behaviors Lab/Primitives/<Name>`, `Behaviors Lab/Components/<Name>`.
- Tests locate by `data-testid` or role, never `data-slot`.
- DS typecheck is `pnpm --filter @wallarm-org/design-system typecheck` (the four `tsc -p` runs); never run e2e locally.
- Every primitive: `checkPattern` 0 problems, zero `STRICTER_THAN_APG` exemptions, plus one break-it-on-purpose test.

## Review Focus

1. A controlled `value` that points at a key no item has (or an item removed while selected/focused) → no crash, the tab stop falls to the first enabled item, `value` is not silently rewritten.
2. Nothing selected (`value: null`) in Tabs/RadioGroup/SegmentedControl/Listbox → the first enabled item is the tab stop.
3. Every item disabled → no tab stop in the group, keyboard does nothing, no error.
4. Items added/removed after mount (TreeView children appear on expand, Listbox filtered) → selection, expansion and focus keep their keys.
5. Checkbox/Switch/RadioGroup inside a `<form>`: submit carries `name=value` only when checked/selected, `form.reset()` restores the default.

Owning tests: (1)(2)(3) in Task 2 `createSelection` and in every selection widget's primitive test; (4) in Task 4 tree roving and Task 17 TreeView; (5) in Tasks 10, 11, 12, 13.

---

### Task 1: Lab plumbing

**Files:**
- Move: `packages/behaviors/src/pilots/tabs/*` → `packages/behaviors/src/primitives/tabs/` (`tabsPrimitive.ts`, `Tabs.tsx`, `Tabs.test.tsx`); delete `src/pilots/`; drop the pilots excludes from `rslib.config.ts` / `tsconfig.build.json`.
- Modify: `packages/behaviors/src/index.ts` (export `tabs` config), `packages/behaviors/src/react/index.ts` (export unstyled parts as `TabsRoot`, `TabsList`, `TabsTrigger`, `TabsContent` from a new `src/react/primitives.ts` re-export file).
- Modify: `packages/design-system/rslib.config.ts` (add `'!./src/lab/**'`), `packages/design-system/tsconfig.app.json` exclude (`"src/lab"`), keep `scripts/compiler-audit.ts` unchanged (lab is audited).
- Create: `packages/design-system/tsconfig.lab.json` (includes `src/lab/**` minus stories) and add `tsc -p tsconfig.lab.json --noEmit` to the DS `typecheck` script.
- Modify: `packages/design-system/.storybook/main.ts` — `stories` = default globs with `'!../src/lab/**'` semantics (Storybook has no negation: use a function that lists `../src/components/**`, other top-level dirs, and adds `../src/lab/**/*.stories.tsx` only when `process.env.STORYBOOK_LAB === '1'`).
- Modify: `packages/design-system/package.json` — script `"storybook:lab": "STORYBOOK_LAB=1 storybook dev --no-open -p 6007"`.
- Create: `packages/design-system/src/lab/primitives/Tabs.stories.tsx` (unstyled pilot examples) as the smoke story.
- Create: `packages/design-system/scripts/check-no-lab.ts` + script `check:no-lab` (fails if `dist/lab` exists or any `dist/**/*.js` imports `@wallarm-org/behaviors`).

**Interfaces:**
- Produces: `@wallarm-org/behaviors` exports `tabs`; `@wallarm-org/behaviors/react` exports unstyled `TabsRoot/TabsList/TabsTrigger/TabsContent`. Pattern every later widget follows: config `<name>` from `.`, unstyled parts `<Name><Part>` from `./react` via `src/react/primitives.ts`.

- [ ] **Step 1:** Move the pilot; run `pnpm --filter @wallarm-org/behaviors test:run` → 236 pass.
- [ ] **Step 2:** Add exports; extend `src/index.test.ts` to assert `tabs` is exported from `.` and the parts from `./react`; run → PASS; `check:types` still clean.
- [ ] **Step 3:** DS build exclusion + `check:no-lab`; run `pnpm --filter @wallarm-org/design-system build && pnpm --filter @wallarm-org/design-system check:no-lab` → exits 0 with the smoke story present.
- [ ] **Step 4:** Storybook flag. Verify `STORYBOOK_LAB=1 pnpm --filter @wallarm-org/design-system build-storybook -o /tmp/sb-lab` → `index.json` contains `behaviors-lab-primitives-tabs`; without the flag → it does not.
- [ ] **Step 5:** Commit `build(design-system): add the behaviors lab, local-only in Storybook and kept out of dist`.

### Task 2: `createSelection` behavior

**Files:** Create `packages/behaviors/src/behaviors/selection.ts`, `selection.test.ts`; export from `src/index.ts`.

**Interfaces:**
- Consumes: `collections/selectionModel` (`createKeySelection`), `collections/listboxRange` (`rangeSelection`, `toggledKeys`), kernel `createChange`, `ChangeDetails`.
- Produces:
  ```ts
  type SelectionMode = 'single' | 'multiple';
  interface SelectionOptions<S> {
    key: keyof S & string;               // state key holding string | null (single) or string[] (multiple)
    mode: () => SelectionMode;
    deselect?: () => boolean;            // single: pressing the selected item clears it (ToggleGroup)
    followFocus?: () => boolean;         // selection follows roving focus (RadioGroup, automatic Tabs)
  }
  interface Selection {
    isSelected(key: string): boolean;
    press(key: string, event?: Event, modifiers?: { shift?: boolean; meta?: boolean }): boolean;
    focusMoved(key: string, event?: Event): boolean;   // no-op unless followFocus
    selectAll(keys: string[], event?: Event): boolean;
    keysOf(): string[];
  }
  function createSelection<S>(ctx: PrimitiveContext<…>, options: SelectionOptions<S>): Selection;
  ```
  Reasons emitted: `'item-press' | 'list-navigation' | 'select-all'`.

- [ ] **Step 1: Failing tests** — `single press selects`, `single press on selected keeps it unless deselect`, `multiple press toggles`, `shift-press selects the range from the anchor`, `followFocus selects on focusMoved`, `cancel() in onValueChange keeps the old value`, `controlled value pointing at an unknown key is kept as-is` (Review Focus 1), `null value selects nothing` (2).
- [ ] **Step 2:** Run `pnpm --filter @wallarm-org/behaviors exec rstest run src/behaviors/selection.test.ts` → FAIL.
- [ ] **Step 3:** Implement on top of `createKeySelection`/`rangeSelection`; all writes through `createChange` so controlled mode and `cancel()` work.
- [ ] **Step 4:** Run → PASS. **Step 5:** Commit `refactor(behaviors): add a selection behavior`.

### Task 3: `createDisclosure` behavior

**Files:** Create `packages/behaviors/src/behaviors/disclosure.ts`, `disclosure.test.ts`; export.

**Interfaces:**
- Produces:
  ```ts
  interface DisclosureOptions<S> { key: keyof S & string; multiple: () => boolean; collapsible: () => boolean }
  interface Disclosure { isOpen(key: string): boolean; toggle(key: string, event?: Event): boolean; open(key: string, event?: Event): boolean; close(key: string, event?: Event): boolean }
  ```
  Reasons: `'trigger-press' | 'imperative'`. The state key holds `string[]` always (single mode keeps ≤1 entry).

- [ ] **Step 1: Failing tests** — `single mode opening one closes the other`, `non-collapsible single keeps the last open item open`, `multiple opens independently`, `controlled`, `cancel()`.
- [ ] **Steps 2–5:** run FAIL → implement via `createChange` → PASS → commit `refactor(behaviors): add a disclosure behavior`.

### Task 4: Typeahead in roving, tree roving

**Files:** Modify `packages/behaviors/src/behaviors/rovingFocus.ts` (+ test); Create `packages/behaviors/src/behaviors/treeNavigation.ts`, `treeNavigation.test.tsx`.

**Interfaces:**
- `RovingFocusOptions` gains `typeahead?: () => boolean` and items register an optional `label` (defaults to `textOf(el)`); `keydown` handles printable keys through `createTypeahead`, skipping disabled items.
- Produces:
  ```ts
  interface TreeNavigationOptions { roving: RovingFocus; rows: () => TreeRow[]; expanded: Disclosure }
  interface TreeNavigation { keydown(event: KeyboardEvent): string | undefined }  // Right: expand / to first child; Left: collapse / to parent; '*': expand siblings; Home/End; Up/Down through visible rows
  function createTreeNavigation(options: TreeNavigationOptions): TreeNavigation;
  ```

- [ ] **Step 1: Failing tests** — `typing "b" focuses the next item starting with b`, `typeahead skips disabled`, `typeahead off by default`; tree: `Right expands a closed node`, `Right on an open node focuses its first child`, `Left on a child focuses its parent`, `* expands all siblings`, `rows added after expand are reachable by Down` (Review Focus 4), `focused row removed → focus moves to its parent` (1).
- [ ] **Steps 2–5:** FAIL → implement (`visibleTreeRows` from `collections/treeCollection`) → PASS → commit `refactor(behaviors): add typeahead to roving focus and a tree navigation behavior`.

### Task 5: Checked state + `toggle-group` pattern

**Files:** Create `packages/behaviors/src/behaviors/checked.ts`, `checked.test.ts`; Modify `packages/behaviors/src/testing/checkPattern.ts` (+ a `toggleGroup` checker file next to the others, + test).

**Interfaces:**
- Produces:
  ```ts
  type CheckedState = boolean | 'indeterminate';
  function nextChecked(state: CheckedState): boolean;                       // indeterminate → true
  function groupChecked(all: string[], value: string[]): CheckedState;        // parent "select all"
  function toggleAll(all: string[], value: string[]): string[];
  ```
  `Pattern` gains `'toggle-group'`: checks group has an accessible name, exactly one tab stop among items, every item `aria-pressed` is `"true"|"false"`, arrows move focus, Space/Enter toggles `aria-pressed`.

- [ ] **Step 1: Failing tests** — `indeterminate toggles to true`, `groupChecked all/none/some`, `toggleAll from some selects all`; checker: a correct fixture → `''`; a fixture without `aria-pressed` → a problem naming it.
- [ ] **Steps 2–5:** FAIL → implement → PASS → commit `refactor(behaviors): add checked-state helpers and a toggle-group pattern check`.

### Task 6: Lab test harness

**Files:** Create `packages/design-system/src/lab/testing/lookParity.tsx`, `lookParity.test.tsx`, `packages/design-system/src/lab/testing/typeEquals.ts`.

**Interfaces:**
- Produces:
  ```ts
  // Renders both trees, pairs elements by data-slot (+ data-testid when a slot repeats), compares
  // sorted class tokens and the attributes DS CSS selects on: data-state, data-disabled,
  // data-orientation, data-selected, data-highlighted, aria-selected/checked/pressed/expanded/disabled.
  function lookParity(lab: ReactElement, ark: ReactElement, opts?: { ignoreSlots?: string[] }): string; // '' = equal, else a diff report
  type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
  ```
- [ ] **Step 1: Failing tests** — identical trees → `''`; a class differing on one slot → report names the slot and both class lists; a missing slot → reported.
- [ ] **Steps 2–5:** FAIL → implement → PASS → commit `test(design-system): add the lab look-parity harness`.

### Widget tasks (7–17)

Each widget task has the same shape; the table gives what differs. Order matters only where noted.

**Files per widget `<Name>` (`<name>` = camelCase):**
- `packages/behaviors/src/primitives/<name>/<name>Primitive.ts`, `<Name>.tsx` (unstyled parts via `createParts`), `<Name>.test.tsx`; export config from `src/index.ts`, parts from `src/react/primitives.ts`.
- `packages/design-system/src/lab/primitives/<Name>.stories.tsx` (one story per spec §5.3 "must cover" item).
- `packages/design-system/src/lab/<Name>/`: `API.md` (sketch + migration note), component files, `classes.ts` if shared, `index.ts`, `<Name>.test.tsx`, `<Name>.stories.tsx`.

**Steps per widget:**
- [ ] **Step 1: API sketch** — write `API.md`: parts (flat names), Props per part, a usage example, and a migration table "today → lab" for every public prop/sub-component of the counterpart (or "new" for Toolbar/ToggleGroup/Listbox). Must satisfy spec §5.6 rules 1–10. Commit `docs(design-system): sketch the lab <Name> API`.
- [ ] **Step 2: Primitive tests (failing)** — `passes checkPattern <pattern>`, `breaking <attr> is reported` (remove one required attribute via a prop override, expect a non-empty `patternProblems`), keyboard, controlled/uncontrolled, disabled, and the Review Focus items the table lists.
- [ ] **Step 3:** Implement primitive on the Task 2–5 behaviors (hand-writing logic a behavior covers is a review finding). Run `pnpm --filter @wallarm-org/behaviors test:run` → PASS. Commit `refactor(behaviors): add the <name> primitive`.
- [ ] **Step 4:** Primitive stories. Commit `docs(design-system): add <Name> primitive stories`.
- [ ] **Step 5: Lab tests (failing)** — every scenario of the counterpart's `*.test.tsx` ported to the new API (list dropped Zag-internal ones at the top of the file in a comment); `Equals<…>` type tests pinning each Props; `lookParity` = `''` for every counterpart story's state (each side through its own API); `checkPattern` 0; test-id cascade; `data-analytics-id` lands on the interactive node.
- [ ] **Step 6:** Implement the lab component (look from the counterpart's CVA/`classes.ts` — import shared recipes, copy only file-private ones, rewriting `[data-part=…]` selectors to `data-slot`/`data-state`). Run `pnpm --filter @wallarm-org/design-system exec rstest run src/lab/<Name>` → PASS; DS typecheck; DS `compiler:audit` 0.
- [ ] **Step 7:** Side-by-side stories (one per counterpart story; lab-only stories for new widgets). Commit `refactor(design-system): add the lab <Name> component`.

| Task | Widget | Pattern | Counterpart (tests to port) | Behaviors | Review Focus |
|---|---|---|---|---|---|
| 7 | Tabs | `tabs` | `components/Tabs` (8) | selection(followFocus when automatic), roving | 1, 2, 3 |
| 8 | SegmentedTabs | `tabs` | `components/SegmentedTabs` (14) | reuses the `tabs` primitive, no new primitive | 2 |
| 9 | Accordion | `accordion` | `components/Accordion` (8) | disclosure | 3 |
| 10 | Checkbox + CheckboxGroup | `checkbox` | `components/Checkbox` (12) | checked | 5 |
| 11 | RadioGroup | `radio-group` | `components/Radio` (10) | selection(followFocus), roving | 1, 2, 3, 5 |
| 12 | Switch | `switch` | `components/Switch` (10) | checked | 5 |
| 13 | SegmentedControl | `radio-group` | `components/SegmentedControl` (16) | reuses the `radioGroup` primitive | 2, 5 |
| 14 | ToggleGroup | `toggle-group` | none (look from `components/ToggleButton`) | selection(deselect), roving | 3 |
| 15 | Toolbar | `toolbar` | none (look from `Button`/`ToggleButton`) | roving; nests a ToggleGroup without a second tab stop | 3 |
| 16 | Listbox | `listbox` | none (look from `SelectOption`/`List` items) | selection(single/multiple, range), roving + typeahead | 1, 2, 3, 4 |
| 17 | TreeView | `tree` | `components/TreeView` (52, hand-written) | treeNavigation, disclosure, selection, checked/`treeChecked` | 1, 4 |

Task 8 depends on 7, 13 on 11, 15 on 14.

### Task 18: Close-out

**Files:** Modify spec §8 (kernel additions actually made, e.g. `usePart` if a widget needed it); Create `packages/design-system/src/lab/README.md` (how to run `storybook:lab`, the widget list, per-widget "differs from Ark" and "hand-written instead of a behavior" lists).

- [ ] **Step 1:** Run every gate: behaviors `lint typecheck test:run build check:types compiler:audit`; DS `lint`, `typecheck`, `exec rstest run src/lab src/patternBaseline.test.tsx`, `compiler:audit`, `build && check:no-lab`; `STORYBOOK_LAB=1 build-storybook` lists every lab story, without the flag none. All exit 0.
- [ ] **Step 2:** Write §8 and the README. Commit `docs(behaviors): record the lab step 1 kernel additions`.

**Ruling recorded here:** spec §5.1 says to exclude `src/lab` from `compiler-audit.ts` too; the plan keeps lab in the audit (stricter: lab components must be Compiler-clean), excluding it only from the build and `tsconfig.app.json`.
