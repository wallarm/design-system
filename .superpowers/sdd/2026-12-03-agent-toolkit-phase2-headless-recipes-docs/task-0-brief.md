## Global Constraints

- DS components do not change in behavior or look. The only edits under `$C` are the pure recipe moves of Tasks 10–11 (cut a recipe into `classes.ts`, import it back, class strings byte-identical). Every touched component's DS unit tests pass unchanged; no screenshot baseline changes (no `[update-screenshots]`). `git diff --stat <phase-start> -- $DS/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS. A lab edit either replaces a copied recipe with the DS import (Tasks 10–11, `lookParity` green) or adds a lab-only piece with no DS counterpart (Task 4 `ConfirmHost`). `$L/API_CONVENTIONS.md` stays binding; this phase edits only §17 (Task 4, one sentence) and §16 (Task 4, the confirm line).
- No new runtime dependency in behaviors (devDependencies are fine: Task 19 adds `@rsbuild/core` from the catalog). No Ark or Zag in behaviors, the lab or `$DS/src/recipes` (`$L/noArk.test.ts` and the Task 12 recipes test green). Layer gate (X-01) green: layer 1 never imports layer 2; nothing in behaviors imports DS or the lab.
- New ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.` on line 1, and their `$B/THIRD_PARTY_NOTICES.md` line carries ``(at `64223f12`)`` (R285). A file re-synced whole flips its header and line; a cherry-picked fix into a `220c1a0` file appends `; fixes from 64223f12: <shas>`. Port, don't rewrite. Non-TS ports wrap the same header: `<!-- // Ported from … -->` in `.md`, `/* Ported from … */` in `.css`; the notices-sync test (`noticesProblems` in `$B/src/conventions.test.ts`) covers them from Task 15 on (R328).
- `details.source` is `'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'`. Reason unions do not change.
- New realm records: `Symbol.for('wds.shortcuts@1')` (the shared registry, Task 2). Each record's shape is a protocol between package copies: change it only with a new key.
- Package: keep `"private": true`, publish nothing (§9a). Behaviors stays a DS devDependency. The packed tarball ships `dist`, `docs`, `skills`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `README.md`.
- Public recipe names: `…Recipe` for a cva function, `…Classes` for a static string; variant keys unchanged (§7.3). Recipe class strings stay literal and live under `$C/**/classes.ts`.
- Docs budgets: `docs/llms.txt` ≤ 30 000 bytes; each generated page ≤ 15 000 bytes; the guideline ≤ 700 prose words (the DS build enforces it).
- React Compiler rules: render stays pure; no hand memoization; registry writes only in effects and ref callbacks.
- Tests locate elements by `data-testid` or role, never `data-slot`. Stories: no wrapper components, no inline arrow callbacks in JSX (named handlers before `return`), overlays start closed.
- Commits: `refactor(behaviors)` for behaviors code, `test(…)` for test-only, `docs(…)` for docs and skills, `refactor(design-system)` for recipe moves and lab edits, `build(…)`/`chore(…)` for package plumbing; never `feat`, never `!`. The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push; never a bare `git stash`. The add step of every commit: `git add <the task's non-ignored paths>` then `git add -f .superpowers/sdd/2026-12-03-agent-toolkit-phase2/progress.md` (and `-f` for `docs/superpowers/**`), never `-f` on a package path.
- Pre-existing, not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, 2 biome warnings in `lab/FileUpload`.
- Gates for every task (green before its commit):
  - `cd packages/behaviors && npx rstest run` (never `pnpm test`, watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`;
  - `pnpm biome check <changed files>`;
  - when behaviors src, `$L` or `$DS` changed: rebuild behaviors, then `cd packages/design-system && npx rstest run src/lab`, `npx rstest run <each touched src/components/<X>>` and `pnpm --filter @wallarm-org/design-system typecheck`;
  - from Task 14 on: `pnpm --filter @wallarm-org/behaviors docs:check`; Tasks 17–18: `pnpm --filter @wallarm-org/mcp test:run` and `typecheck`; Task 18 also `pnpm test:harness`.

## Review Focus

1. **Two copies of behaviors on one page** (core-frontend Module Federation) with a modal open. A page shortcut registered by copy A must pause while copy B's modal dialog is open, and copy B's dialog shortcut runs. Pinned in Task 2, test `two copies share one registry, and a page shortcut pauses under the other copy's modal`.
2. **An LLM-written `items` array** (duplicate values, a group with no `items`, a number where a string goes, a `type` typo). Rendering must not throw; DEV prints one `WDS-B006` warning naming every bad path (`items[3].value`), and `listDataProblems` returns them. Pinned in Task 1, test `malformed data from a model renders what it can and names every bad entry`.
3. **`confirm()` asked twice from one double-click, and an agent pressing a `requiresHuman` confirm.** Each promise gets its own answer in order; the agent's press is refused, the dialog stays open, and the person's click resolves `true`. Pinned in Task 4, tests `two questions asked at once are answered in order` and `an agent can't answer a requiresHuman confirm, a person can`.
4. **A consumer whose DS MCP runs with no `@wallarm-org/behaviors` installed** (every consumer today). The server starts, `get_primitive` answers from the bundled snapshot and says so, and `search_component` still works. Pinned in Task 17, test `primitive tools answer from the bundled snapshot when behaviors isn't installed`.
5. **A strict consumer that defines its own primitive** (`exactOptionalPropertyTypes`, `declaration: true`, `node16` resolution, React 19 types). The packed package must typecheck and emit portable declarations with no TS2742/TS2883. Pinned in Task 20, the `check:packed` fixture `consumer-primitive.ts` and its unit test `the fixture defines a primitive and its parts`.


### Task 0: Public `usePart` and `useNearest` (L2-01)

**Files:**
- Modify: `$B/src/react/createParts.tsx`, `$B/src/react/index.ts`, `$B/src/kernel/dev.ts` (`WDS-B028`), `$B/THIRD_PARTY_NOTICES.md`
- Test: `$B/src/react/usePart.test.tsx`

**Interfaces:**
- Produces (`./react`, `@experimental`):
  - `usePart<O, S, A, T extends Tag = 'div'>(target: Primitive<O, S, A, unknown> | PrimitiveHandle<O, S, A>, slot: string, slotProps?: Record<string, unknown>, props?: PartProps<T>, tag?: T): ReactElement | null`
  - `useNearest<O, S, A>(primitive: Primitive<O, S, A, unknown>): PrimitiveHandle<O, S, A> | undefined`
  - internal `scopeOf(primitive)` returning `{ Handle, Options, Scope }` contexts (one per primitive object), provided by every Root in addition to its own `createParts` contexts and read only by the public pair (R301).
  - the internal `usePart(handle, part, …)` in `createParts.tsx` is renamed `useSlot`.
- `DEV_CODES['WDS-B028'] = "A hand-written part sets a role other than its slot's."`

- [ ] **Step 1: Write the failing tests** in `usePart.test.tsx` (port header; port `$UX/test/compose-popover.test.tsx`, `slot-events.test.tsx` and the `usePart` cases of `concurrent.test.tsx` onto our checkbox, listbox and popover parts, titles upstream's), plus:
  - `a hand-written item inside a generated Root binds like a generated one`: `function Star({ value }) { return usePart(listbox, 'item', { value }, { 'data-testid': `star-${value}` }, 'li'); }` inside `<ListboxRoot data-testid="stars">` with values `a`, `b`; after `ArrowDown` from `a`, `document.activeElement === getByTestId('star-b')` (listbox is roving focus, no highlight state); `instance.parts` holds `item:a` and `item:b`. The `a` star contains a generated `<ListboxItemIndicator data-testid="ind-a"/>` with no `value` prop, which gets `data-selected` once `a` is selected (scope inherited through the hand-written item).
  - `useNearest returns the enclosing instance and undefined outside`: a probe component renders `String(useNearest(listbox)?.api.roving.keys())`: `'a,b'` inside the Root, `'undefined'` outside.
  - `a generated part inside another part set's Root of the same primitive still binds to its own Root`: parts A = `createParts(popover, …)`, parts B = `createParts(popover, …)`; A's `Trigger` rendered inside B's Root, both inside A's Root, toggles A, not B; `A.useRoot` there reads A's state.
  - `usePart outside a Root throws WDS-B026`.
  - `a role other than the slot's warns WDS-B028 once`: `usePart(listbox, 'item', { value: 'a' }, { role: 'button' }, 'li')` → one warning containing `(WDS-B028)`.
- [ ] **Step 2: Run.** `cd packages/behaviors && npx rstest run src/react/usePart.test.tsx`. Expected: FAIL, `usePart` is not exported.
- [ ] **Step 3: Implement** per R301: rename the internal hook `useSlot`; keep each `createParts` call's contexts for its generated parts and `useRoot`; add `scopeOf` (module `WeakMap`), have every Root (and every scope-slot Part) also provide into it, and export the public pair, whose `usePart` inherits from and (for scope slots) provides the per-primitive scope as a generated Part does. A target that is a primitive takes the nearest handle (`useNearest`) and throws `WDS-B026` without one; a target that is a handle is used directly. Port header on the new test only (the code is ours on our `usePart`); NOTICES line for the test file.
- [ ] **Step 4: Run all gates.** Expected: green; every existing `createParts` test unchanged.
- [ ] **Step 5: Commit** `refactor(behaviors): make usePart and useNearest public for hand-written parts`.

