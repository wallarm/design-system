# Behaviors Kernel v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private `@wallarm-org/behaviors` package with a ported APG pattern checker (plus a baseline on today's Zag components), a React-Compiler-safe primitive kernel and React adapter, v1 behaviors (roving focus, selection, typeahead/match, tree collection) and a local Tabs pilot that proves them.

**Architecture:** Framework-agnostic kernel (`definePrimitive` → instance with store, api, slot attribute functions) + React adapter (`usePrimitive`, `createParts`, own `asChild` slot, own test-id context) in one package. Pure algorithms are ported from UI SDK; the kernel, adapter and roving focus are written fresh after UI SDK's model. Nothing in the DS ships on it yet; the DS only uses `./testing` in its own tests.

**Tech Stack:** React 19, TypeScript strict, Rslib, Rstest + jsdom + Testing Library, React Compiler (SWC in tests, Babel in the audit script), pnpm workspace, Biome.

**Spec:** `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`

**Source to port from (read-only data, never run its scripts):** `UISDK=/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/ui-sdk-src/packages/core` (commit `220c1a0`). If the directory is gone, re-clone `https://github.com/vercel-labs/ui` at that commit into the scratchpad.

## Global Constraints

- Package `packages/behaviors`, name `@wallarm-org/behaviors`, `"private": true`, `"type": "module"`. No release config. The DS gets it only as a **devDependency** (Task 3); no DS runtime import in v1.
- **Commit types: `chore(behaviors)`, `test(behaviors)`, `refactor(behaviors)`, `build(behaviors)` only — never `feat`/`fix`.** The root `.releaserc.mjs` has no path filter, so `feat(behaviors)` would cut a DS release. Never `!` / `BREAKING CHANGE`.
- Runtime dependencies: **none** besides peer `react`/`react-dom` `^19.2.3`. No Zag, Ark, Radix, react-aria, clsx, tailwind-merge in this package.
- No `any`. Ported files drop UI SDK's `Props = any` and `PrimitiveContext<any, …>`.
- Rules of React: no `ref.current` reads/writes in render, no mutation during render, no hooks in loops. No `React.memo`/`useMemo`/`useCallback` (Compiler memoizes). The kernel must also behave correctly without the Compiler.
- Consumer handlers run **before** built-ins; a consumer `preventDefault()` skips the built-in. No `stopPropagation()`.
- Author-owned attributes never overwritten by slot attrs: `aria-label`, `aria-labelledby`, `aria-description`, `title`, `autocomplete`, `autocapitalize`, `autocorrect`, `spellcheck`, `inputmode`, `enterkeyhint`. `data-*` from the consumer (incl. `data-analytics-*`) pass through untouched unless the slot emits the same key; slots never emit `data-analytics-*` or `data-testid`.
- `data-slot`: root = primitive `name`, part = `${name}-${slot}`. Slot attrs may not override it (dev error).
- Test ids: root `data-testid` = base; part default = `${base}--${slot}`; explicit part `data-testid` wins; no base → no `data-testid` attribute at all.
- Tests locate by `getByRole` / `getByTestId`, never by `data-slot`. Test files import `describe, expect, it` from `@rstest/core`.
- File names follow repo naming, not UI SDK's kebab-case: camelCase for modules (`listboxRange.ts`, `treeChecked.ts`), PascalCase for components (`Slot.tsx`, `Tabs.tsx`). One ported upstream file → one module.

## Review Focus

1. **Controlled value the consumer never updates** (`value='one'` + `onValueChange` that ignores calls): clicking/arrowing to another tab must call `onValueChange` but leave `aria-selected` on `one`. → Task 8 test `controlled value stays when consumer ignores change`.
2. **Selected tab disappears or `value` names no tab**: exactly one tab keeps `tabindex="0"` (first enabled), no throw. → Task 7 test `stop falls back to first enabled when the stop item unmounts`, Task 8 test `value that names no tab leaves first enabled tab as tab stop`.
3. **All items disabled**: no item has `tabindex="0"`, arrows do nothing, no throw. → Task 7 test `no tab stop when every item is disabled`.
4. **Consumer `onKeyDown` calls `preventDefault()`**: arrow navigation does not happen. → Task 8 test `consumer preventDefault on keydown cancels navigation`.
5. **`<StrictMode>` double render/effects**: one instance, exactly one `tabindex="0"`, `onValueChange` fires once per user action. → Task 8 test `StrictMode keeps one tab stop and single change calls`.

---

### Task 1: Package scaffold

**Files:**
- Create: `packages/behaviors/package.json`, `tsconfig.json`, `tsconfig.build.json`, `rslib.config.ts`, `rstest.config.ts`, `rstest.setup.ts`, `src/index.ts`, `src/testing/index.ts`, `src/index.test.ts`
- Modify: `pnpm-lock.yaml` (via `pnpm install`)

**Interfaces:**
- Produces: import paths `@wallarm-org/behaviors` and `@wallarm-org/behaviors/testing`, each with a `development` condition pointing at `./src/index.ts` / `./src/testing/index.ts`.

- [ ] **Step 1: Create the package files**, copying `packages/gen-ui`'s shape:
  - `package.json`: exports `"."` and `"./testing"` as `{ "development": "./src/….ts", "types": "./dist/….d.ts", "default": "./dist/….js" }`; scripts `build: rslib build`, `dev: rslib build --watch`, `test: rstest watch`, `test:run: rstest run`, `typecheck: tsc --noEmit`, `lint: biome check`, `lint:fix: biome check --fix`; peerDeps `react`, `react-dom` `^19.2.3`; devDeps (all `catalog:` unless noted) `@rsbuild/plugin-react`, `@rslib/core`, `@rstest/core`, `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`, `@types/node`, `@types/react`, `@types/react-dom`, `jsdom`, `react`, `react-dom`, `typescript`, `@wallarm-org/rstest-config: workspace:*`, `@wallarm-org/typescript-config: workspace:*`. If `@testing-library/jest-dom` is not in the catalog, use the exact version from `packages/design-system/package.json`.
  - `tsconfig.json` / `tsconfig.build.json`: same as `packages/gen-ui`'s.
  - `rslib.config.ts`: gen-ui's, plus `output: { target: 'web' }`, entries `index` and `testing/index`.
  - `rstest.config.ts`: `defineConfig(mergeRstestConfig(reactConfig, { setupFiles: ['./rstest.setup.ts'] }))`.
  - `rstest.setup.ts`: `expect.extend(matchers)` from `@testing-library/jest-dom/matchers` and `afterEach(cleanup)` (as `packages/design-system/rstest.setup.ts`); add a `rstest-env.d.ts` like `packages/design-system/src/testUtils/rstest-env.d.ts` for matcher types.
  - `src/index.ts`, `src/testing/index.ts`: `export {};`

- [ ] **Step 2: Write a smoke test** `src/index.test.ts`: `it('loads', async () => { expect(await import('./index')).toBeDefined(); })`.

- [ ] **Step 3: Install and verify**

Run: `pnpm install && pnpm --filter @wallarm-org/behaviors test:run && pnpm --filter @wallarm-org/behaviors typecheck && pnpm --filter @wallarm-org/behaviors lint && pnpm --filter @wallarm-org/behaviors build`
Expected: all exit 0; `packages/behaviors/dist/index.js` and `dist/testing/index.js` exist.

- [ ] **Step 4: Commit**

```bash
git add packages/behaviors pnpm-lock.yaml
git commit -m "chore(behaviors): scaffold private behaviors package"
```

---

### Task 2: Pattern checker (`./testing`)

**Files:**
- Create: `packages/behaviors/src/testing/{checkPattern.ts,patternContext.ts,patternControls.ts,patternLists.ts,patternPopups.ts,composite.ts,aria.ts,input.ts,accessibleName.ts}`
- Modify: `packages/behaviors/src/testing/index.ts`
- Test: `packages/behaviors/src/testing/checkPattern.test.ts`, `accessibleName.test.ts`

Port from `$UISDK/src/testing/{check-pattern,pattern-context,pattern-controls,pattern-lists,pattern-popups,composite,aria,input}.ts` and `$UISDK/src/foundation/text/accessible-name.ts`. Cuts:
- `isDisabledElement` → local one-liner `(el: Element) => el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'` (do not port `foundation/forms/form.ts`).
- `input.ts`: keep only `keys` and `settle` and what they need; delete `center`, `pointer`, `focusTarget`, `click`, `hover`, `drag`, `type` (this removes `dragThreshold`).
- `trustSent`: delete (we have no trusted-event check).

**Interfaces:**
- Produces:
  ```ts
  export type Pattern = 'listbox' | 'menu' | 'menubar' | 'tabs' | 'radio-group' | 'toolbar' | 'tree'
    | 'dialog' | 'alertdialog' | 'disclosure' | 'accordion' | 'combobox' | 'slider' | 'switch' | 'checkbox';
  export interface PatternOptions { exempt?: readonly string[] } // substrings; a problem containing any is dropped
  export function patternProblems(root: Element, pattern: Pattern, options?: PatternOptions): Promise<string[]>;
  export function checkPattern(root: Element, pattern: Pattern, options?: PatternOptions): Promise<void>; // throws upstream's message when problems remain
  export const STRICTER_THAN_APG: readonly string[]; // exemption substrings, see Step 3
  ```

- [ ] **Step 1: Port the upstream tests** `$UISDK/test/check-pattern.test.ts` and `$UISDK/test/accessible-name.test.ts` to Rstest (drop `// @vitest-environment`, swap `vitest` imports for `@rstest/core`, drop cases that use `mount`/`checkDirection`/`checkServer` or UI SDK components; keep the hand-written-DOM fixtures). Add:

```ts
it('patternProblems returns problems instead of throwing', async () => {
  document.body.innerHTML = '<div role="tablist"><button role="tab">A</button></div>';
  const problems = await patternProblems(document.body, 'tabs');
  expect(problems.some(p => p.includes('has no accessible name'))).toBe(true);
});
it('exempt drops matching problems', async () => {
  document.body.innerHTML = '<div role="tablist"><button role="tab" aria-selected="true" tabindex="0">A</button></div>';
  const problems = await patternProblems(document.body, 'tabs', { exempt: ['has no accessible name'] });
  expect(problems.some(p => p.includes('has no accessible name'))).toBe(false);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `pnpm --filter @wallarm-org/behaviors test:run src/testing`
Expected: FAIL, modules not found.

- [ ] **Step 3: Port the files** with the cuts above; split upstream `checkPattern` into `patternProblems` (returns `[...context.problems]`, then filters by `exempt`) and `checkPattern` (calls it, throws upstream's `checkPattern found N problem(s) with the <pattern> pattern:\n- …` message). `STRICTER_THAN_APG` = the substrings for: Home/End required (`'Home should move focus to the first'`, `'End should move focus to the last'`), `'has no aria-modal="true"'`, and the tablist name rule (`'has no accessible name; give it aria-label or aria-labelledby (APG tabs)'`). Copy the exact substrings from the ported code.

- [ ] **Step 4: Run tests**

Run: `pnpm --filter @wallarm-org/behaviors test:run src/testing && pnpm --filter @wallarm-org/behaviors typecheck`
Expected: PASS.

- [ ] **Step 5: Commit** — `test(behaviors): port APG pattern checker`

---

### Task 3: Baseline on current DS components

**Files:**
- Modify: `packages/design-system/package.json` (devDependency `"@wallarm-org/behaviors": "workspace:*"`), `pnpm-lock.yaml`
- Create: `packages/design-system/src/patternBaseline.test.tsx` (+ its `__snapshots__`)

**Interfaces:**
- Consumes: `patternProblems`, `STRICTER_THAN_APG` from `@wallarm-org/behaviors/testing` (Task 2).

- [ ] **Step 1: Write the baseline test.** One `it` per component, rendering the minimal existing story-like fixture with `data-testid`s, opening overlays first (`userEvent.click` on the trigger), then `expect(await patternProblems(root, pattern, { exempt: STRICTER_THAN_APG })).toMatchSnapshot()`:
  - `Tabs` (3 triggers, one disabled) → `'tabs'` on `getByTestId('tabs')`
  - `DropdownMenu` (3 items, opened) → `'menu'` on the menu content. **Item handlers must be no-ops** — the check presses Enter on an item.
  - `Dialog` (opened) → `'dialog'` on the content
  - `Select` (opened) → `'listbox'` on the content
  DateInput is skipped (no spinbutton pattern) — note it in a comment.

- [ ] **Step 2: Run it**

Run: `pnpm --filter @wallarm-org/design-system test:run src/patternBaseline.test.tsx`
Expected: PASS, snapshot written. If `@wallarm-org/behaviors/testing` fails to resolve, add `resolve: { conditionNames: ['development', 'import', 'default'] }` to `packages/design-system/rstest.config.ts` (or the shared `reactConfig` if gen-ui needs the same) and re-run.

- [ ] **Step 3: Review the snapshot** — every recorded problem is a real current a11y gap (that is the point). Do not fix components in this task.

- [ ] **Step 4: Commit** — `test(behaviors): pattern baseline for Zag-based Tabs, Menu, Dialog, Select`

---

### Task 4: Pure algorithms

**Files:**
- Create: `packages/behaviors/src/collections/{collection.ts,listboxRange.ts,selectionModel.ts,treeCollection.ts,treeChecked.ts}`, `packages/behaviors/src/text/{typeahead.ts,match.ts,locale.ts}`
- Test: matching `*.test.ts` next to each
- Modify: `packages/behaviors/src/index.ts`

Port from `$UISDK/src/foundation/{focus/collection,selection/listbox-range,selection/selection-model,lists/tree-collection,lists/tree-checked,text/typeahead,text/match}.ts`. Cuts:
- `selectionModel.ts`: port `createKeySelection` as-is; **do not** port the store-bound `createSelection` (Tabs doesn't need multi-select; it comes back with Select in v2).
- `treeCollection.ts`: inline `sameValue` (Object.is, or same-length arrays with Object.is items; no `changedInPlace` WeakSet).
- `match.ts`: copy `userLocale`/`toLocale` into `locale.ts`.
- Add explicit return types to every export (upstream has none in `collection.ts`).

**Interfaces:**
- Produces (exact upstream names and signatures, see upstream files): `orientationOf, stepFor, radioStep, rovingStop, moveIndex, inOrder, type RovingCandidate` (collection); `keysBetween, rangeSelection, toggledKeys, allToggled, isSameKeys, type RangeAnchor` (listboxRange); `createKeySelection` (selectionModel); `createTreeCollection, treeDataNodes, treeFromPaths, visibleTreeRows, type TreeCollection, type TreeCollectionNode, type TreeItemData, type TreeRow` (treeCollection); `treeCheckedStates, toggleTreeChecked, type TreeCheckStrategy, type TreeCheckedState` (treeChecked); `createTypeahead, isTypeaheadKey, textOf, labelOf, normalize` (typeahead); `matchRanges, matchSegments, foldText, createFolder, setMatchLocale, type MatchRange, type MatchSegment` (match). All re-exported from `src/index.ts`.

- [ ] **Step 1: Port upstream tests** `$UISDK/test/{listbox-range,match,typeahead,tree-collection,tree-checked}.test.ts` and the pure-function cases of `$UISDK/test/roving.test.ts` that hit `collection.ts` (`stepFor`, `moveIndex`, `rovingStop`) to Rstest. Drop cases that need a primitive/mount.
- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors test:run src/collections src/text` — Expected: FAIL (modules missing).
- [ ] **Step 3: Port the files** with the cuts above.
- [ ] **Step 4: Run** the same command + `typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** — `chore(behaviors): port collection, selection, typeahead, match and tree algorithms`

---

### Task 5: Kernel

**Files:**
- Create: `packages/behaviors/src/kernel/{types.ts,store.ts,definePrimitive.ts,createChange.ts,slotAttrs.ts,dev.ts}`
- Test: `packages/behaviors/src/kernel/{store,createChange,definePrimitive,slotAttrs}.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // types.ts
  export interface Store<S> { get(): S; set(patch: Partial<S>): void; subscribe(listener: () => void): () => void }
  export interface ChangeDetails<R extends string = string> { reason: R; event?: Event; cancel(): void; readonly canceled: boolean }
  export interface PrimitiveContext<O, S> { id: string; store: Store<S>; options(): O; onDestroy(cleanup: () => void): void }
  export type Focus = 'roving' | 'tab-stop' | 'active-descendant' | 'native' | { none: string };
  export interface SlotView<A> { id: string; key: string | undefined; props: Record<string, unknown>; api: A }
  export interface SlotEventContext<S, A> extends SlotView<A> { el: HTMLElement; store: Store<S> }
  export type Attrs = Record<string, string | number | boolean | undefined>;
  export interface SlotDefinition<S, A, Pub = unknown> {
    role?: string;
    focus?: Focus;
    present?(state: S, view: SlotView<A>): boolean;
    attrs?(state: S, view: SlotView<A>): Attrs;
    state?(state: S, view: SlotView<A>): Pub;
    press?(ctx: SlotEventContext<S, A>, event?: Event): void;
    on?: { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K], ctx: SlotEventContext<S, A>) => void };
    bind?(el: HTMLElement, ctx: SlotEventContext<S, A>): void | (() => void);
  }
  // definePrimitive.ts
  export interface PrimitiveConfig<O, S, A, Slots extends Record<string, SlotDefinition<S, A>>> {
    name: string; state(options: O): S; sync?(options: O): Partial<S>; controlled?: (keyof S & string)[];
    api(ctx: PrimitiveContext<O, S>): A; slots: Slots;
  }
  export interface Instance<O, S, A> { id: string; store: Store<S>; api: A; setOptions(options: O): void; destroy(): void }
  export interface Primitive<O, S, A, Slots> { name: string; config: PrimitiveConfig<O, S, A, Slots>; create(options: O, id: string): Instance<O, S, A> }
  export function definePrimitive<O, S, A, Slots extends Record<string, SlotDefinition<S, A>>>(config: PrimitiveConfig<O, S, A, Slots>): Primitive<O, S, A, Slots>;
  export function readState<O, S>(primitive: Primitive<O, S, unknown, unknown>, stored: S, options: O): S; // { ...stored, ...sync(options) } — pure, used by the adapter in render
  // createChange.ts
  export function createChange<O, S>(ctx: PrimitiveContext<O, S>): <K extends keyof S & string>(key: K, value: S[K], details: { reason: string; event?: Event }) => boolean;
  // slotAttrs.ts
  export const AUTHOR_OWNED: readonly string[]; // the 10 names from Global Constraints
  export function slotAttrs<S, A>(name: string, slot: string, def: SlotDefinition<S, A>, state: S, view: SlotView<A>, given: Record<string, unknown>): Attrs;
  ```
- `slots` is a plain object (not upstream's `slot => ({})` builder) — the builder only existed for role-typed generics; role/focus pairing is a dev check here (Step 3).

- [ ] **Step 1: Write failing tests**

```ts
// createChange.test.ts — names and assertions
it('calls on<Key>Change before writing and writes when uncontrolled', ...)        // onValueChange called with ('b', {reason:'item-press', cancel, canceled:false}); store.get().value === 'b'
it('does not write when controlled (option defined)', ...)                         // options().value='a' → store unchanged, returns true
it('cancel() prevents the write and returns false', ...)
it('same value is a no-op and does not call the callback', ...)
it('nested change of the same key inside the callback wins', ...)                   // callback calls change('value','c') → final 'c'
// slotAttrs.test.ts
it('sets data-slot to name on root and name-slot on parts', ...)                    // 'tabs' / 'tabs-trigger'
it('declared role beats attrs.role', ...)
it('author-owned attrs given by the consumer are dropped from slot attrs', ...)     // given {'aria-label':'x'} → result has no aria-label key
it('throws in development when attrs override data-slot', ...)
it('throws in development when a focusable role has no focus', ...)                // role 'tab' without focus
// definePrimitive.test.ts
it('initial state is state(options) merged with sync(options)', ...)
it('setOptions re-applies sync and notifies subscribers once', ...)
it('destroy runs onDestroy cleanups', ...)
// store.test.ts
it('set notifies subscribers only when a value changes (Object.is)', ...)
```

- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors test:run src/kernel` — Expected: FAIL.
- [ ] **Step 3: Implement.** `createChange` follows upstream `kernel/change.ts` `changeFrom` steps 1–7 (re-entrancy guard per key; `isControlled = options()[key] !== undefined`; callback name `on${Key[0].toUpperCase()}${Key.slice(1)}Change`). `dev.ts` exports `const DEV = process.env.NODE_ENV !== 'production'`; dev checks throw `Error('[behaviors] <name>-<slot>: …')`. Focusable roles needing `focus`: `tab, option, menuitem, menuitemradio, menuitemcheckbox, treeitem, radio, gridcell, button, link, switch, checkbox, slider, spinbutton, combobox, textbox`.
- [ ] **Step 4: Run** tests + `typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** — `chore(behaviors): primitive kernel`

---

### Task 6: React adapter

**Files:**
- Create: `packages/behaviors/src/react/{Slot.tsx,mergeProps.ts,testId.tsx,usePrimitive.ts,createParts.tsx}`
- Test: `packages/behaviors/src/react/{mergeProps,Slot,createParts}.test.tsx`
- Modify: `packages/behaviors/src/index.ts`

**Interfaces:**
- Consumes: Task 5 (`Primitive`, `Instance`, `readState`, `slotAttrs`, `SlotEventContext`).
- Produces:
  ```ts
  export function mergeProps(builtIn: Record<string, unknown>, user: Record<string, unknown>): Record<string, unknown>;
  //   on*: user first, built-in only if !event.defaultPrevented; className: `${user} ${builtIn}` trimmed (no tailwind-merge — DS wrappers call cn());
  //   style: { ...builtIn, ...user }; ref: merged (both called, cleanup returns honored); other keys: builtIn wins except AUTHOR_OWNED, id and data-* not emitted by builtIn.
  export function Slot(props: { children: ReactElement; [k: string]: unknown }): ReactElement; // cloneElement with mergeProps(slotProps, child.props); reads child ref from child.props.ref
  export const TestIdProvider: Provider<string | undefined>;
  export function useTestId(slot?: string, override?: string): string | undefined; // same semantics as DS src/utils/testId.ts
  export interface PrimitiveHandle<O, S, A> { instance: Instance<O, S, A>; api: A; options: O }
  export function usePrimitive<O, S, A>(primitive: Primitive<O, S, A, unknown>, options: O): PrimitiveHandle<O, S, A>;
  export function useSlotState<O, S, A, T>(handle: PrimitiveHandle<O, S, A>, select: (state: S) => T): T; // useSyncExternalStore over readState(primitive, store.get(), options)
  export type PartProps<E extends keyof JSX.IntrinsicElements, SlotProps = {}> =
    ComponentPropsWithRef<E> & SlotProps & { asChild?: boolean; 'data-testid'?: string };
  //   className is a plain pass-through prop; state styling goes through data-* attrs (data-selected:, data-disabled:).
  export function createParts<O, S, A, Slots>(primitive: Primitive<O, S, A, Slots>, elements: { [K in keyof Slots]: keyof JSX.IntrinsicElements }): { [K in keyof Slots as Capitalize<K & string>]: ComponentType<PartProps<…>> };
  ```
- Root part = the `root` slot: takes primitive options as props (controlled `value`, `defaultValue`, `onValueChange`, …) plus element props; creates the instance with `const id = useId(); const [instance] = useState(() => primitive.create(options, id));`; calls `instance.setOptions(options)` in `useLayoutEffect`; provides the handle via context and `TestIdProvider value={props['data-testid']}`. Non-root parts read the handle from context (throw `[behaviors] <Part> must be inside <Root>` if missing).
- Each part: `key` = `props.value ?? props.id`; registers in a **ref callback** returning cleanup (runs `bind`, wires `on`/`press`); attrs via `slotAttrs(...)` from `useSlotState`-selected state (select only what that slot's `attrs`/`state`/`present` read — at minimum select `def.attrs(state, view)` serialized result so unrelated changes don't re-render); `present === false` → render `null`; `displayName` = `${Pascal(name)}${Pascal(slot)}`; root default test id = base, parts `useTestId(slot)`.

- [ ] **Step 1: Write failing tests**

```ts
// mergeProps.test.ts
it('runs user handler first and skips built-in when user prevented default', ...)
it('concatenates className and merges style with user winning', ...)
it('keeps author-owned and consumer data-* attributes', ...)        // user {'aria-label':'x','data-analytics-id':'A'} survive built-in {'aria-label':'y'}
// Slot.test.tsx
it('asChild puts attrs, handlers and ref on the consumer element', ...) // <Part asChild><a href="#">x</a></Part> → <a> has role/data-slot; both onClick fire, user first; ref receives the <a>
// createParts.test.tsx — with a tiny 'toggle' test primitive (state {pressed}, root slot role 'button' focus 'native' press→change)
it('renders root with data-slot and role', ...)
it('uncontrolled press toggles state; controlled value is honored', ...)
it('cascades data-testid to parts and renders none without a base', ...)  // root 'x' → part 'x--item'; no base → no attribute
it('sets displayName from primitive and slot names', ...)
it('throws a readable error when a part renders outside its root', ...)
```

- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors test:run src/react` — Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** tests + `typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** — `chore(behaviors): React adapter with createParts, asChild and test-id cascade`

---

### Task 7: Roving focus behavior

**Files:**
- Create: `packages/behaviors/src/behaviors/rovingFocus.ts`
- Test: `packages/behaviors/src/behaviors/rovingFocus.test.tsx`
- Modify: `packages/behaviors/src/index.ts`

**Interfaces:**
- Consumes: `stepFor`, `moveIndex`, `rovingStop`, `RovingCandidate` (Task 4); `PrimitiveContext`, `Store` (Task 5).
- Produces:
  ```ts
  export interface RovingFocusOptions<S> {
    key: keyof S & string;                                  // state field holding the stop key (string | null)
    orientation?: () => 'horizontal' | 'vertical' | 'both'; // default 'vertical'
    loop?: () => boolean;                                   // default false
    skipDisabled?: boolean;                                 // default true (DS/Ark parity)
    preferred?: (state: S) => string | null;                // e.g. selected value
  }
  export interface RovingFocus {
    register(key: string, el: HTMLElement, item: { disabled: boolean }): () => void; // call from slot bind
    update(key: string, item: { disabled: boolean }): void;                          // call when props change
    tabIndex(stop: string | null, key: string): 0 | -1;                               // PURE
    keydown(event: KeyboardEvent): string | undefined;                                // returns the key moved to (and focuses it), preventDefault when moved
    focus(key: string): void;
  }
  export function createRovingFocus<O, S>(ctx: PrimitiveContext<O, S>, options: RovingFocusOptions<S>): RovingFocus;
  ```
- Algorithm (fixes upstream `claim()` render mutation): `tabIndex` only compares `stop === key`. The stop lives in the store; it is (re)computed **outside render** — in `register`/unregister cleanup/`update` and on store changes of `preferred` — as `rovingStop(candidates in document order, current stop)` where candidates are registered items (`disabled` items are non-enabled; with `skipDisabled` they are not focusable either), `preferred` marks the preferred item. Document order: sort registered elements with `compareDocumentPosition` when computing. RTL: `getComputedStyle(event.currentTarget).direction === 'rtl'`. Keydown ignores `defaultPrevented`, Alt/Ctrl/Meta, and `event.isComposing`.

- [ ] **Step 1: Write failing tests** (render a minimal list primitive built with Tasks 5–6 in the test file)

```ts
it('exactly one item has tabindex 0 and it is the preferred one', ...)
it('ArrowRight/ArrowLeft move in horizontal, Home/End jump', ...)
it('loop wraps at the ends, no loop clamps', ...)
it('skips disabled items when skipDisabled', ...)
it('swaps arrows in rtl', ...)                                   // dir="rtl" on container
it('stop falls back to first enabled when the stop item unmounts', ...)
it('no tab stop when every item is disabled', ...)
it('ignores keydown with modifier keys or during composition', ...)
```

- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors test:run src/behaviors` — Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** tests + `typecheck` — Expected: PASS.
- [ ] **Step 5: Commit** — `chore(behaviors): roving focus behavior`

---

### Task 8: Tabs pilot

**Files:**
- Create: `packages/behaviors/src/pilots/tabs/{tabs.ts,Tabs.tsx}`
- Test: `packages/behaviors/src/pilots/tabs/Tabs.test.tsx`
- Not exported from `src/index.ts` (pilot only).

**Interfaces:**
- Consumes: Tasks 5–7.
- Produces (pilot-local):
  ```ts
  interface TabsOptions { value?: string; defaultValue?: string; onValueChange?: (value: string, details: ChangeDetails<'item-press' | 'list-navigation'>) => void; orientation?: 'horizontal' | 'vertical'; activationMode?: 'automatic' | 'manual'; loop?: boolean }
  interface TabsState { value: string | null; focused: string | null }
  export const tabs: Primitive<TabsOptions, TabsState, …>; // name 'tabs'; slots root, list, trigger, content
  export const { Root, List, Trigger, Content } = createParts(tabs, { root: 'div', list: 'div', trigger: 'button', content: 'div' });
  ```
- Slots: `list` role `tablist`, `aria-orientation`; `trigger` role `tab`, focus `roving`, props `value`, `disabled` → `id=${id}-trigger-${value}`, `aria-selected`, `aria-controls=${id}-content-${value}`, `tabindex` from roving, `data-selected`/`data-disabled` (present-or-absent, empty string), `data-focus="true"` while focused (DS `classes.ts` keys on these), native `disabled`; press → `change('value', value, {reason:'item-press'})` unless disabled; keydown → roving, then in automatic mode `change('value', moved, {reason:'list-navigation'})`; `content` role `tabpanel`, `id`, `aria-labelledby`, `hidden` when not selected, `tabindex=0`. Defaults: horizontal, automatic, `loop` true.

- [ ] **Step 1: Write failing tests**

```ts
it('passes checkPattern tabs', async () => { render(<Fixture aria-label='Sections' />); await checkPattern(screen.getByTestId('tabs'), 'tabs'); });
it('click selects and shows only its panel', ...)
it('ArrowRight/ArrowLeft move and select (automatic), Home/End jump', ...)
it('manual activation selects only on Enter/Space', ...)
it('disabled tab is skipped by arrows and not selectable by click', ...)
it('controlled value stays when consumer ignores change', ...)       // Review Focus 1
it('value that names no tab leaves first enabled tab as tab stop', ...) // Review Focus 2
it('consumer preventDefault on keydown cancels navigation', ...)      // Review Focus 4
it('StrictMode keeps one tab stop and single change calls', ...)       // Review Focus 5
it('cascades data-testid: tabs, tabs--list, tabs--trigger, tabs--content', ...)
it('forwards data-analytics-id and data-analytics-props to the trigger button', ...) // captureAnalyticsClicks pattern from docs/metrics/testing-examples.md §1, §5 (write a local helper: document click listener → closest('[data-analytics-id]'))
it('composes consumer onClick and onFocus', ...)                     // §6
it('asChild trigger renders the consumer element with tab semantics', ...)
it('does not render data-slot-overriding or zag attributes', ...)     // no data-scope / data-part attributes in the DOM
```

- [ ] **Step 2: Run** `pnpm --filter @wallarm-org/behaviors test:run src/pilots` — Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** tests + `typecheck` — Expected: PASS; `checkPattern` passes with **no** exemptions.
- [ ] **Step 5: Commit** — `test(behaviors): Tabs pilot on the kernel`

---

### Task 9: Gates — Compiler audit and no-Zag types

**Files:**
- Create: `packages/behaviors/scripts/compilerAudit.ts` (copy of `packages/design-system/scripts/compiler-audit.ts`; `ROOT` resolves to the behaviors package), `packages/behaviors/scripts/checkPublicTypes.ts`
- Modify: `packages/behaviors/package.json` (scripts `compiler:audit: tsx scripts/compilerAudit.ts`, `check:types: tsx scripts/checkPublicTypes.ts`; devDeps `@babel/core`, `@babel/preset-typescript`, `babel-plugin-react-compiler`, `glob`, `tsx` at the versions in `packages/design-system/package.json`)

- [ ] **Step 1: Write `checkPublicTypes.ts`**: after `build`, scan `dist/**/*.d.ts`; exit 1 listing any line matching `/@zag-js|@ark-ui|@radix-ui|react-aria|@react-stately/`.
- [ ] **Step 2: Run the gates**

Run: `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types && pnpm --filter @wallarm-org/behaviors compiler:audit`
Expected: `check:types` exits 0; `compiler:audit` reports 0 bailouts for `src/**` (pilots included). Fix any bailout at its source, never with `'use no memo'`.

- [ ] **Step 3: Full package check in parallel**

Run: `pnpm --filter @wallarm-org/behaviors lint & pnpm --filter @wallarm-org/behaviors typecheck & pnpm --filter @wallarm-org/behaviors test:run & pnpm --filter @wallarm-org/design-system test:run src/patternBaseline.test.tsx & wait`
Expected: all pass.

- [ ] **Step 4: Commit** — `build(behaviors): compiler audit and public types gate`

---

## Deviations from the spec (decided while planning)

- `className` is a plain pass-through prop (no function-of-state form, no `cn()`): parts emit no classes, state is styled via `data-*`. The only merge is `asChild` (part + child className, concatenated); DS wrappers keep calling `cn()`.
- The behaviors package owns its own test-id context with DS-identical semantics (it cannot import the DS). When DS components move onto the kernel, `packages/design-system/src/utils/testId.ts` will re-export it so both share one context.
- The Playwright `patternProblems(page, …)` helper (§7) moves to v1.5 with the agent gate — v1 has no Playwright consumer.
- Store-bound `createSelection` is not ported in v1 (only `createKeySelection`); it returns with Select in v2.
- The pilot is unstyled but emits the DS Tabs data attributes, so DS `classes.ts` will apply unchanged later.
