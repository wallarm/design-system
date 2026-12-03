# Agent toolkit phase 0 (guardrails) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the cheap gates that stop drift before the agent kernel lands: a layer import gate (X-01), `@stable`/`@experimental` on every public export (X-08 stability part), a runtime accessible name with a DEV name check (L1-05), one `isComposing` helper (L1-16), and a packed-consumer typecheck with the publish-ready manifest, without publishing (X-03).

**Architecture:**
- Every gate is a source scan run by Rstest in `packages/behaviors`: no TypeScript API (TS 7.0.2 ships none), regex over sources like `lab/noArk.test.ts`. They live in `src/layers.test.ts` (Task 0) and `src/conventions.test.ts` (Tasks 2–4). The shared import parser is in `src/tests/imports.ts`, which the build already excludes.
- The runtime pieces are small: `src/kernel/accessibleName.ts` (moved), `src/kernel/nameCheck.ts`, `src/kernel/events.ts` (`isComposing`). The DEV name check hooks into `createParts` once, so every part is covered.
- The packed check is a script (`pnpm check:packed`). It runs the repo's own `prepare-publish`, then `pnpm pack`, then `restore-package`. It extracts the tarball into an offline scratch app and runs `tsc` twice, with `bundler` and with `node16` resolution.
- Order: Tasks 0→5 in sequence. Task 0 moves files that later tasks edit; Task 4 tags the exports Tasks 1–2 add.

**Tech Stack:** TypeScript 7.0.2 (`tsc` binary only), React 19.3 with React Compiler, Rslib, Rstest + jsdom, pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md`. Use §7.1, §7.5 and §9a. Row ids (X-01, L1-05…) are from `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`.

**Paths:** `$B` = `packages/behaviors`, `$L` = `packages/design-system/src/lab`, `$O` = the durable UI SDK oracle at `.superpowers/oracle/uisdk/packages/core` under the repo root (git-ignored, commit 220c1a0; made in Setup step 0, R242).

**Ledger:** `.superpowers/sdd/2026-12-03-agent-toolkit-phase0/progress.md`.

## Global Constraints

- No change to the behavior or look of `packages/design-system/src/components/**`. `git diff --stat HEAD -- packages/design-system/src/components packages/design-system/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS. `$L/API_CONVENTIONS.md` stays binding and is not edited in this phase, because the design schedules its `source` and `agent` changes for phase 1 (R240).
- No new runtime dependency in behaviors. No Ark or Zag in behaviors or the lab. `$L/noArk.test.ts` stays green.
- UI SDK ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` on line 1 and get a `$B/THIRD_PARTY_NOTICES.md` entry. Port, don't rewrite.
- React Compiler rules: no ref reads or writes in render. No hand memoization.
- Tests locate elements by `data-testid` or role, never `data-slot`.
- Package manifest (§7.1, §9a):
  - keep `"private": true` and publish nothing;
  - `"license": "MIT AND Apache-2.0"`;
  - peers `react` / `react-dom` `^19.0.0`;
  - `@floating-ui/dom` `^1.8.0`;
  - `files` adds `docs` and `skills`.
- No `./agent` export in this phase. It is left for phase 1 (R239).
- Commits:
  - types `refactor|test|docs|build|chore`, with scope `behaviors` (or `design-system` for lab-only edits);
  - the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - never push, never use a bare `git stash`, and use `git add -f` for `docs/superpowers/**`.
- Pre-existing failures that are not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, and 2 biome warnings in `lab/FileUpload`.
- Gates for every task:
  - `cd $B && npx rstest run` (never `pnpm test`, which is watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`;
  - `pnpm biome check <changed files>`;
  - when `$L` or DS files are touched, or after any kernel change: rebuild behaviors first, then run `cd packages/design-system && npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck`.

## Review Focus

1. **A consumer bundler that sets the `development` condition** (Vite dev, webpack dev). The packed manifest must not carry a `development` condition or any `./src/` target, or the consumer resolves files the tarball lacks. Pinned in Task 5, test `flags a development condition and a src target`.
2. **Safari's final IME keydown** (`keyCode: 229`, `isComposing: false`). It must not dismiss a layer, fire a shortcut or select a Command item. Pinned in Task 2, with one test in each of `layers.test.ts`, `shortcut.test.ts` and `Command.test.tsx`.
3. **A type-only import that reaches up a layer** (`import type … from '../react/…'` in a primitive). The import is erased at runtime but still couples the public types, so the gate flags it. Pinned in Task 0, test `flags a type-only upward import`.
4. **Named controls the name check must not flag:**
   - an `asChild` icon button named by its child's `aria-label`;
   - an input whose `<label for>` renders after it in the same commit;
   - a hidden form input.

   None of them warns. Pinned in Task 1, test `does not warn for asChild aria-label, a later label, or a hidden input`.
5. **Destructured parts and aliased re-exports** (`export const { Root, Item } = createParts(…)` re-exported as `Root as AccordionRoot` through `react/primitives.ts`). The stability scan reads the tag of the enclosing statement across the alias chain, and it reports an untagged one. Pinned in Task 4, test `follows aliases into a destructured declaration`.

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R229 Layers.**
  - Ranks: `kernel` 0; `behaviors`, `collections`, `text`, `date` and `image` 1; `primitives`, `testing` and the root `index.ts` 2; `react` 3.
  - An edge is allowed when the target's rank is less than or equal to the source's.
  - Nothing outside `testing/` imports `testing/`. A bare `react`, `react-dom` or `react/*` import needs rank 3.
  - Nothing imports `@wallarm-org/design-system*` or `@wallarm-org/behaviors*`, or leaves `$B/src` by a relative path.
  - A file in a directory with no rank is a problem (phase 1 ranks `agent/` on purpose).
  - Type-only imports count. `*.test.*`, `*.d.ts` (ambient declarations, no runtime edges, e.g. `src/rstest-env.d.ts`), `src/tests/**` and `src/contract/**` are exempt.
  - The lab rung: no `$L` source reaches `$B/src` by a relative path. Package `exports` already blocks deep specifiers.
- **R230 React parts move.**
  - Every `.tsx` under `$B/src/primitives/<p>/`, tests included, moves to `$B/src/react/parts/<p>/`. After that, `primitives/` holds only framework-free `.ts`.
  - The DS lab method-callback scan (`packages/design-system/src/lab/conventions.test.ts`) adds `join(BEHAVIORS, 'react')` to its roots, so the moved parts stay scanned.
  - `resize.ts` gets its own one-line `clamp`. No shared helper for three lines.
- **R231 Import scanner.** The import scanner is a behaviors-side copy of `arkReach`'s `specifiers` / `resolveRelative`, because behaviors must not import DS, even in tests. `$L/testing/arkReach.ts` is unchanged.
- **R232 Name check.**
  - `accessibleName.ts` and `nameCheck.ts` live in `kernel/` per design §7.2 ("accessible name moves into the kernel") and MATRIX L1-05. `accessibleName.ts` has no imports, so it fits rank 0, and phase 1 kernel code (`definePrimitive`'s `agent.read`, the watchers, `nativeField`) can reach it.
  - `checkName` is a port of UI SDK's `checkName` (`name-check.ts`): it gets the port header and a NOTICES entry.
  - `createParts` calls it in DEV from a ref, one microtask after commit. A microtask, not UI SDK's `setTimeout`, so it lands before `afterEach`.
  - Known limit (DEV only): in a real browser a default-lane render runs passive effects in a later task, so a name set in a `useEffect` or a passive-effect re-render can draw a false warning. Tests never see it (RTL's `act` flushes everything). The upgrade, recorded as a `ponytail:` comment in `nameCheck.ts`: outside tests, re-check once in `setTimeout` before warning. No behavior change in phase 0.
  - Each element is checked once (`WeakSet`), so React 19 StrictMode's ref detach/re-attach does not double the warning.
  - UI SDK's `nameFrom` is skipped: no part is named by another part yet.
  - Tests fail through `collectNameWarnings()` in each package's rstest setup.
- **R233 Unnamed lab elements.** If the lab twin renders an unnamed element that its DS original renders too, it goes into a shrink-only `KNOWN_UNNAMED` map in `packages/design-system/rstest.setup.ts`, with a reason. A fixture that simply forgot a name gets the name.
  - No automated shrink test: Rstest isolates test files, so a cross-file "seen" set is not cheap. Instead each `KNOWN_UNNAMED` value names the lab test file and case that trigger it, so a reviewer can delete a stale key by hand. Record this in the ledger.
- **R234 isComposing.** `isComposing` is ported from `$O/src/foundation/kernel/events.ts` into `src/kernel/events.ts` and stays `@experimental`, as upstream marks it.
- **R235 Testing kit headers.** The testing kit (commit `af26be07`, "port APG pattern checker") is a UI SDK port with no headers and no NOTICES entries. Found while planning; Task 3 adds both.
- **R236 License banner and file.**
  - Every emitted `.js` and `.d.ts` file gets one package-wide `/*! */` banner. A per-file banner would need per-file build config.
  - `$B/LICENSE` (MIT) is added, because the repo has no license file to ship.
- **R237 Stability tags.**
  - `@stable`: a declaration that existed in `src/kernel/` before phase 0, or any name the lab imports from a behaviors entry. One lab-used name makes its whole statement stable.
  - Exports added in phase 0 (`isComposing`, `accessibleName`, `hasAccessibleName`, `collectNameWarnings`) are `@experimental` unless the lab imports them (today it imports none of them).
  - `@experimental`: everything else.
  - Existing tags are kept.
  - The scan lives in behaviors (`src/conventions.test.ts`), not in the lab conventions test, because behaviors owns the entries.
- **R238 Packed check.**
  - The packed check runs what `pnpm publish` runs (`prepare-publish`, then pack, then `restore-package`), so it tests the real tarball.
  - The scratch app is offline: dependencies are symlinked from `$B/node_modules`. React 19 types only.
  - It is not wired into CI; that is a publish-checklist item.
- **R239 Deferred.**
  - `./agent` waits for phase 1.
  - `sideEffects: false` waits too. It needs an import side-effect audit, and the phase 1 overlay registry is an import side effect. It is a publish-checklist item.
- **R240 API_CONVENTIONS.md** is unchanged in phase 0.
- **R241 Name-check tests drain on purpose.** Tests that expect a name warning spy `console.warn` with `.mockImplementation(() => {})`, so the message never reaches the setup's `collectNameWarnings` drain. Only `nameWarnings.test.ts`, which tests the drain itself, lets warnings through, and it empties the drain (the same module-level buffer) before it ends.
- **R242 Durable oracle.** Per §9a, the UI SDK clone moves out of the session scratchpad to `<repo>/.superpowers/oracle/uisdk` (git-ignored by `.superpowers/`), checked out at 220c1a0. `$O` points there.
- **R243 IME case in checkPattern** (MATRIX L1-16). It lives in `patternContext.ts`' `press`, the one place every pattern's keys pass through, rather than in `checkPattern.ts`, which drives no keys.

## Setup

- [ ] **Step 0: Durable oracle (R242).**
  - Run: `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui` if the scratchpad is gone), then `git -C .superpowers/oracle/uisdk checkout --detach 220c1a0`.
  - Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `220c1a0`, and `git check-ignore .superpowers/oracle/uisdk` prints the path.
  - Record the path as ruling R242 in the ledger. Nothing to commit.

---

### Task 0: Layer import gate and the two known violations (X-01)

**Files:**
- Create: `$B/src/tests/imports.ts`, `$B/src/layers.test.ts`
- Move (`git mv`): every `$B/src/primitives/<p>/*.tsx` → `$B/src/react/parts/<p>/` (32 sources and 33 `*.test.tsx`, 65 files; `TooltipFocusAccessor.test.tsx` has no source of its own)
- Modify: `$B/src/behaviors/resize.ts:7`, `$B/src/react/primitives.ts`, `$B/src/react/index.ts` (any direct part import), `$B/src/index.test.ts:112-367` (dynamic import paths), the imports inside each moved file, `$B/THIRD_PARTY_NOTICES.md` (each moved file named by its full new path), and `packages/design-system/src/lab/conventions.test.ts:199-203` (the method-callback roots, R230)

**Interfaces:**
- Produces:
  - `importsOf(file: string): { spec: string; typeOnly: boolean }[]` in `src/tests/imports.ts`. It copies `specifiers` from `$L/testing/arkReach.ts`, with comments stripped and `export … from` and `import()` counted.
  - `resolveImport(from: string, spec: string): string | undefined` in `src/tests/imports.ts`. Relative specs only; it tries `''`, `.ts`, `.tsx`, `/index.ts` and `/index.tsx`.
  - The React parts path `src/react/parts/<p>/<Name>.tsx`.

- [ ] **Step 1: Write the failing tests** in `src/layers.test.ts`.
  - Define the test-local `layerProblems(src: string): string[]` and `labRelativeImports(lab: string, behaviorsSrc: string): string[]`.
  - Each problem is `` `${from} -> ${to}: ${reason}` ``. `from` and `to` are relative to `src`, or `to` is the bare spec.
  - The file filter skips the R229 exemptions: `*.test.*`, `*.d.ts`, `tests/**` and `contract/**`.
  - The reasons are `higher layer`, `imports testing`, `react below rank 3`, `imports design-system`, `self-import`, `leaves src` and `no layer`.
  - Fixtures go in an `mkdtempSync` tree, like `noArk.test.ts`:

```ts
it('flags an upward import', () => {
  const src = temp({ 'kernel/a.ts': "import { b } from '../behaviors/b';\n", 'behaviors/b.ts': 'export const b = 1;\n' });
  expect(layerProblems(src)).toEqual(['kernel/a.ts -> behaviors/b.ts: higher layer']);
});
it('flags a type-only upward import', () => {
  const src = temp({ 'primitives/p/pPrimitive.ts': "import type { X } from '../../react/x';\n", 'react/x.ts': 'export type X = 1;\n' });
  expect(layerProblems(src)).toEqual(['primitives/p/pPrimitive.ts -> react/x.ts: higher layer']);
});
it('allows lateral and downward imports', () => {
  const src = temp({ 'behaviors/a.ts': "export { t } from '../text/t';\nimport { k } from '../kernel/k';\n", 'text/t.ts': 'export const t = 1;\n', 'kernel/k.ts': 'export const k = 1;\n' });
  expect(layerProblems(src)).toEqual([]);
});
it('flags react below rank 3, testing from production code, design-system, self-imports and unranked dirs', () => {
  const src = temp({
    'primitives/p/x.ts': "import { useState } from 'react';\n",
    'behaviors/a.ts': "import { t } from '../testing/t';\nimport { B } from '@wallarm-org/design-system';\nimport { c } from '@wallarm-org/behaviors/react';\n",
    'testing/t.ts': 'export const t = 1;\n',
    'agent/x.ts': 'export const x = 1;\n',
    'x.d.ts': "declare const y: import('./react/r').R;\n",
  });
  expect(layerProblems(src).sort()).toEqual([
    'agent/x.ts -> agent/x.ts: no layer',
    'behaviors/a.ts -> @wallarm-org/behaviors/react: self-import',
    'behaviors/a.ts -> @wallarm-org/design-system: imports design-system',
    'behaviors/a.ts -> testing/t.ts: imports testing',
    'primitives/p/x.ts -> react: react below rank 3',
  ]);
});
it('flags a lab file reaching behaviors src by a relative path', () => { /* lab/a.tsx imports '../../behaviors/src/kernel/k' → ['a.tsx -> kernel/k.ts'] */ });
```

  - Add the gate tests:
    - `layerProblems(BEHAVIORS_SRC)`, minus the keys of `const ALLOWED: Record<string, string> = {}` (problem → reason), equals `[]`;
    - every `ALLOWED` key is still produced (shrink-only);
    - `labRelativeImports($L, BEHAVIORS_SRC)` equals `[]`.

- [ ] **Step 2: Run the tests and watch the gate fail.**
  - Run: `cd packages/behaviors && npx rstest run src/layers.test.ts`.
  - Expected: the fixture tests pass once the helpers exist. `rstest-env.d.ts` is exempt (`*.d.ts`, R229) and is not listed. The gate fails, listing exactly:
    - `behaviors/resize.ts -> primitives/slider/sliderValues.ts: higher layer`;
    - the `primitives/*/*.tsx -> react/...` edges and the `react below rank 3` edges of the 18 `.tsx` files that import `react`.
  - Record the count in the ledger.

- [ ] **Step 3: Fix `resize.ts`.** Replace the import with a local `const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);`.

- [ ] **Step 4: Move the React parts** with `git mv` to `src/react/parts/<p>/`.
  - Rewrite the relative imports in the moved files by one rule: resolve each relative import against the file's old location, then re-relativize it from the new location; a target that is itself a moved `.tsx` resolves to its new path. That covers `../../react/…`, `./xPrimitive`, `../../{kernel,behaviors,testing,text,date,collections,image}/…` → `../../../…`, `../overlay` → `../../../primitives/overlay`, and `../<otherPrimitive>/…` (moved `.tsx` → `../<otherPrimitive>/…` under `react/parts`, staying `.ts` → `../../../primitives/<otherPrimitive>/…`). A small scratchpad script does it; typecheck confirms.
  - Update `react/primitives.ts`, `react/index.ts`, the `index.test.ts` dynamic imports and any test elsewhere that imports a moved file.
  - Rewrite every NOTICES mention of a moved file, including bare names such as `FileInput.tsx` or `DateInput.test.tsx`, to its full `src/react/parts/...` path.
  - In `packages/design-system/src/lab/conventions.test.ts`, append `join(BEHAVIORS, 'react')` to the method-callback roots, and update the comment and the test title (`no lab, primitive, React part or behavior source …`).

- [ ] **Step 5: Run all gates** (Global Constraints), including DS `src/lab` and the DS typecheck. Expected: all green, and `layers.test.ts` passes with `ALLOWED` empty.

- [ ] **Step 6: Commit**

```bash
git add packages/behaviors packages/design-system/src/lab/conventions.test.ts
git commit -m "refactor(behaviors): gate layer imports and move React parts out of primitives"
```

### Task 1: Runtime accessible name and the DEV name check (L1-05)

**Files:**
- Move: `$B/src/testing/accessibleName.ts` and `accessibleName.test.ts` → `$B/src/kernel/` (R232)
- Create: `$B/src/kernel/nameCheck.ts`, `$B/src/kernel/nameCheck.test.tsx`, `$B/src/testing/nameWarnings.ts`, `$B/src/testing/nameWarnings.test.ts`
- Modify:
  - `$B/src/testing/aria.ts:4`;
  - `$B/src/testing/index.ts` (re-export from `../kernel/accessibleName` and add `collectNameWarnings`);
  - `$B/src/index.ts` (export `accessibleName` and `hasAccessibleName`);
  - `$B/src/react/createParts.tsx` (the DEV ref);
  - `$B/rstest.setup.ts`;
  - `packages/design-system/rstest.setup.ts`;
  - `$L/noArk.test.ts:43` (the testing entry's first import becomes `'../kernel/accessibleName'`);
  - `$B/THIRD_PARTY_NOTICES.md` (the `nameCheck` entry);
  - fixtures that the measure step finds.

**Interfaces:**
- Consumes: Task 0's `src/react/parts/**` layout.
- Produces:
  - `accessibleName(el: Element): string`, `hasAccessibleName(el: Element): boolean` and `roleOf(el: Element): string`, with signatures unchanged, now at `src/kernel/accessibleName.ts`. `accessibleName` and `hasAccessibleName` are exported from `.` and `./testing`; `roleOf` stays off the entries (as today).
  - `checkName(el: HTMLElement, part: string): void` in `src/kernel/nameCheck.ts`. It is internal and not an entry export.
  - The warning texts, exact:
    - `` `[behaviors] ${part} has no accessible name. Add text, aria-label or aria-labelledby.` ``;
    - `` `[behaviors] ${part} labels nothing: no element has id "${htmlFor}".` ``
  - `collectNameWarnings(): () => string[]` in `src/testing/nameWarnings.ts`, exported from `./testing`. It wraps `console.warn` once (module-level), keeps calling the original, and returns a drain that hands back and clears the `[behaviors]` name and label warnings seen so far. Calling it again returns the same drain over the same buffer.
  - The `part` string is `` `${primitive.name}.${partName}` ``, for example `accordion.trigger`.

- [ ] **Step 1: Write the failing tests** in `src/kernel/nameCheck.test.tsx`. Each one spies `console.warn` with `rs.spyOn(console, 'warn').mockImplementation(() => {})` (R241: the expected warning must not reach the setup drain Step 4 adds) and awaits one microtask (`await Promise.resolve()`) after `render`.
  - `warns for an unnamed control part`: an `AccordionTrigger` with no content warns with exactly `[behaviors] accordion.trigger has no accessible name. Add text, aria-label or aria-labelledby.`, once.
  - `does not warn for asChild aria-label, a later label, or a hidden input`:
    - an `asChild` trigger whose `<button aria-label="Close">` holds only an `<svg aria-hidden>`;
    - a field control whose `<label htmlFor>` renders after it;
    - `<input type="hidden">` and an element inside `[aria-hidden="true"]`.

    None of them calls `console.warn`.
  - `warns for a label part that labels nothing`: a field label whose `htmlFor` points at no element warns with exactly the `labels nothing` text.
  - `skips an element unmounted before the check`: render, then unmount synchronously. No warning.
  - `is silent for non-control roles`: a `div` part with no role does not warn.
  - `warns once under StrictMode`: the unnamed `AccordionTrigger` inside `<StrictMode>` warns exactly once (React 19 detaches and re-attaches the ref).
  - In `src/testing/nameWarnings.test.ts`: `collectNameWarnings` drains the name warnings only and passes every message on to the original `console.warn`. The test calls `collectNameWarnings()` (the same drain the setup holds), emits, and asserts on what the drain returns, which leaves it empty for the setup's `afterEach`.
  - If any case is taken from upstream `test/field-control-name.test.ts` or `test/accessible-name.test.ts`, the test file gets the port header and Step 3's NOTICES entry names that upstream file.

- [ ] **Step 2: Run them.**
  - Run: `cd packages/behaviors && npx rstest run src/kernel/nameCheck.test.tsx src/testing/nameWarnings.test.ts`.
  - Expected: FAIL, because `checkName` and `collectNameWarnings` do not exist yet.

- [ ] **Step 3: Implement.**
  - `git mv` the two accessibleName files and fix their importers.
  - `src/kernel/nameCheck.ts` starts with the port header on line 1. Add a NOTICES entry: `` `src/kernel/nameCheck.ts`, from `packages/core/src/foundation/text/name-check.ts` (`checkName` only; `nameFrom` skipped, role list and label-for check added, microtask instead of setTimeout) ``.
  - Module-level `const checked = new WeakSet<Element>()`. `checkName` runs `queueMicrotask`; in it, it returns if `checked.has(el)` or `!el.isConnected`, adds `el` to `checked`, then warns when all of these hold:
    - `el.isConnected`;
    - the element is not inside `[hidden], [aria-hidden="true"], [inert]`, and is not `input[type=hidden]`;
    - `NAMED_ROLES.has(roleOf(el)) || el.matches('input, textarea, select')`;
    - `!hasAccessibleName(el)`.
  - `NAMED_ROLES` is `button`, `checkbox`, `switch`, `radio`, `slider`, `spinbutton`, `textbox`, `searchbox`, `combobox`, `link`, `tab`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `option`, `treeitem`, `dialog` and `alertdialog`.
  - A `label` element with a `for` that matches no element gets the `labels nothing` warning.
  - Above the `queueMicrotask`, a `// ponytail:` comment naming R232's limit and upgrade (outside tests, re-check once in `setTimeout` before warning).
  - In `createParts`' `usePart`, always call the hook and always merge it (no conditional hook, so React Compiler and the DEV/prod hook order stay intact):

```ts
const [nameRef] = useState(() =>
  DEV ? (el: HTMLElement | null) => { if (el) checkName(el, label); } : undefined,
);
```

    `label` is the Interfaces' `part` string, built from `usePart`'s own primitive and part names (e.g. `accordion.trigger`). Nest `nameRef` into the existing `useMergedRef` chain (it already accepts `undefined`).

- [ ] **Step 4: Measure, then make tests fail on it.**
  - Add `const drain = collectNameWarnings(); afterEach(() => { expect(drain()).toEqual([]); });` to `$B/rstest.setup.ts` and to `packages/design-system/rstest.setup.ts`.
    - In the DS setup, filter with `drain().filter(m => !Object.keys(KNOWN_UNNAMED).some(p => m.startsWith(`[behaviors] ${p} `)))`, where `KNOWN_UNNAMED: Record<string, string>` maps a part to a reason that names the lab test file and case that trigger it (R233).
    - No automated shrink test (R233).
  - Run the full behaviors suite and `src/lab`, and list each failing test and part in the ledger.
  - Fix each one:
    - a test fixture that forgot a name gets `aria-label` or text;
    - a lab twin that matches DS goes into `KNOWN_UNNAMED` with its reason.
  - Never change a lab twin's markup.

- [ ] **Step 5: Run all gates**, DS included. Expected: green.

- [ ] **Step 6: Commit**

```bash
git add packages/behaviors packages/design-system/rstest.setup.ts packages/design-system/src/lab
git commit -m "refactor(behaviors): move the accessible name to the kernel and fail tests on unnamed parts"
```

### Task 2: `isComposing` with Safari's keyCode 229, and the scan ban (L1-16)

**Files:**
- Create: `$B/src/kernel/events.ts`, `$B/src/kernel/events.test.ts` (ported from `$O/test/is-composing.test.ts`), `$B/src/conventions.test.ts`
- Modify:
  - `$B/src/index.ts`;
  - `$B/THIRD_PARTY_NOTICES.md`;
  - the bare checks: `primitives/otpInput/otpInputPrimitive.ts:319`, `primitives/command/commandPrimitive.ts:157`, `primitives/numberInput/numberInputPrimitive.ts:484,522`, `primitives/select/selectPrimitive.ts:1272`, `behaviors/shortcut.ts:114`, `behaviors/layers.ts:290`, `behaviors/treeNavigation.ts:99`, `behaviors/rovingFocus.ts:434`;
  - tests: `behaviors/layers.test.ts`, `behaviors/shortcut.test.ts`, `react/parts/command/Command.test.tsx`;
  - the IME case in checkPattern (R243): `$B/src/testing/patternContext.ts` and `$B/src/testing/checkPattern.test.ts`.

**Interfaces:**
- Produces:
  - `type ComposingEvent = { isComposing?: boolean; keyCode?: number } | { nativeEvent: Event | { isComposing?: boolean; keyCode?: number } }`;
  - `isComposing(event: ComposingEvent): boolean`, `@experimental`, exported from `.`. It is UI SDK's body, ported.
  - `scanSources(roots: string[], pattern: RegExp, exempt: string[]): string[]` in `src/conventions.test.ts`. It returns `path:line` for each non-test `.ts`/`.tsx` line matching `pattern`. Exempt entries and returned paths are both relative to the root that contains the file. Tasks 3–4 add to this file.

- [ ] **Step 1: Write the failing tests.**
  - `kernel/events.test.ts`: port the three upstream cases verbatim. The KeyboardEvent cases assert `isComposing: true` → true, `keyCode: 229` → true, a bare event and `keyCode: 13` → false. Then the `nativeEvent` case and the InputEvent case.
  - `layers.test.ts`: `an Escape keydown with keyCode 229 does not dismiss` uses `pressEscape({ keyCode: 229 })`. The top layer is still open and `onDismiss` was not called.
  - `shortcut.test.ts`: `a matching keydown with keyCode 229 does not run the shortcut`.
  - `Command.test.tsx`: `Enter with keyCode 229 does not select` uses `fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })`. `onSelect` was not called and the item stays highlighted.
  - `checkPattern.test.ts`, `an IME Enter or Escape that acts fails`: a hand-made listbox whose Escape and Enter handlers ignore composition (`keyCode: 229` clears the selection) fails with the IME problem below; the existing hand-made passes stay green.
  - `conventions.test.ts`:
    - the fixture test `flags a bare isComposing read and a 229 check`: for a fixture `a.ts` with `e.isComposing` on line 1 and `e.keyCode === 229` on line 2, `scanSources([dir], BARE_COMPOSING, [])` equals `['a.ts:1', 'a.ts:2']`, and with `['a.ts']` exempt equals `[]`;
    - the gate `no bare composition check outside kernel/events.ts`: with `BARE_COMPOSING = /\.isComposing\b|keyCode\s*===?\s*229/`, `scanSources([$B/src, $L], BARE_COMPOSING, ['kernel/events.ts'])` equals `[]`.

- [ ] **Step 2: Run them.**
  - Run: `cd packages/behaviors && npx rstest run src/kernel/events.test.ts src/behaviors/layers.test.ts src/behaviors/shortcut.test.ts src/react/parts/command src/conventions.test.ts`.
  - Expected:
    - FAIL: `isComposing` is missing; the three 229 cases act on the key; the gate lists the 9 sites; the IME checkPattern fixture passes because the case is not there yet. Run `src/testing/checkPattern.test.ts` too.

- [ ] **Step 3: Implement.**
  - Port `isComposing` with the header and its TSDoc, including `@experimental`.
  - Add a NOTICES entry: `` `src/kernel/events.ts` and `src/kernel/events.test.ts`, from `packages/core/src/foundation/kernel/events.ts` (`isComposing` only) and `packages/core/test/is-composing.test.ts` ``.
  - Replace every bare check with `isComposing(event)`.
  - IME case (R243): in `patternContext.ts`' `press(key)`, when `key` is `Enter` or `Escape`, first snapshot the state, dispatch a `keydown` of that key with `keyCode: 229` (`isComposing: false`, Safari's final IME keydown; define `keyCode` on the event as `fireEvent` does if the init dict drops it) on the focused element inside `act`, then compare. The snapshot is `doc.activeElement` plus, for every element in the watched scopes, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-pressed`, `aria-valuenow`, `aria-activedescendant`, `open`, `hidden` and an input's `value`. Any change records `` `${key} with keyCode 229 (IME composing) changed the widget; a composing keydown never acts.` `` on the focused element. Then the real press runs as today. Every pattern that presses Enter or Escape gets the case with no per-pattern code.
  - Re-run every behaviors and `src/lab` `checkPattern` caller; a primitive that now fails gets `isComposing`, never an exemption.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): read IME composition through isComposing, Safari 229 included"
```

### Task 3: Legal: notices sync, testing-kit headers, the build banner and LICENSE (§7.1)

**Files:**
- Create: `$B/LICENSE` (MIT, `Copyright (c) Wallarm`), `$B/scripts/banner.ts`
- Modify:
  - `$B/src/conventions.test.ts`;
  - `$B/THIRD_PARTY_NOTICES.md`;
  - line 1 of the testing-kit ports: `src/kernel/accessibleName.ts` and its test, and `src/testing/{aria,checkPattern,composite,input,patternContext,patternControls,patternLists,patternPopups}.ts` plus their tests;
  - `$B/rslib.config.ts`;
  - `$B/scripts/checkPublicTypes.ts`.

**Interfaces:**
- Produces:
  - `export const BANNER = '/*! @wallarm-org/behaviors | MIT AND Apache-2.0 | includes code ported from UI SDK (vercel-labs/ui), Apache-2.0: see THIRD_PARTY_NOTICES.md */';` in `scripts/banner.ts`.
  - `noticesProblems(pkgRoot: string): string[]` in `src/conventions.test.ts`.

- [ ] **Step 1: Write the failing tests** in `conventions.test.ts`. `noticesProblems` parses NOTICES like this:

```ts
// For each line, look only at the text before the first ' from ' (that part names our files).
// Backticked tokens ending in .ts/.tsx, with one {a,b} group expanded. Only two kinds are package
// files: a `src/…` token, which also sets the line's current directory, and a bare file name (no
// '/'), which resolves against it. Any other token with a '/' (e.g. a design-system path) is ignored.
```

  - It returns these problems:
    - `` `missing: ${p}` `` for a named path that is not on disk;
    - `` `unlisted: ${p}` `` for a file under `src` whose line 1 is the header but which is not named;
    - `` `no header: ${p}` `` for a named file whose line 1 is not the header.
  - Fixture test `flags a missing, an unlisted and a headerless file, and expands braces and bare names` covers a temp package with `src/a/x.ts` (header), `src/a/x.test.ts` (header), `src/a/y.ts` (no header) and `src/a/z.ts` (header, unnamed). Its NOTICES line is ``- `src/a/{x,y}.ts` and `x.test.ts`, from `foo/bar.ts` `` plus ``- `src/gone.ts`, from `q.ts` ``. Expected sorted: `['missing: src/gone.ts', 'no header: src/a/y.ts', 'unlisted: src/a/z.ts']`.
  - Gate test: `noticesProblems($B)` equals `[]`.

- [ ] **Step 2: Run it.**
  - Run: `cd packages/behaviors && npx rstest run src/conventions.test.ts`.
  - Expected: the gate fails. It reports at least `unlisted` for `src/date/{plainDate,week,format,parse}.test.ts`, `src/primitives/toast/toaster.test.ts` and `toastTimers.test.ts`, whose NOTICES lines say "their tests", and for `src/behaviors/focusTrap.test.ts`, which its line names only after the first ` from `. The `Virtualizer.stories.tsx` design-system token is ignored, not `missing`.

- [ ] **Step 3: Fix the notices and headers.**
  - Name those tests explicitly.
  - Reword the focusTrap line so both files come first: ``- `src/behaviors/focusTrap.ts` and `focusTrap.test.ts`, from `packages/core/src/foundation/popups/popup.ts` (the Tab wrap from the trap mode) and `packages/core/test/focus-trap.test.ts` (the radio-group cases)``.
  - Compare each testing-kit file with `$O/src/testing/<kebab>.ts` and `$O/test/*`. Add the header to each file derived from upstream, with one NOTICES entry per file pair (R235).
  - Add a header to each bare-named file the gate reports as `no header` that does hold ported cases.

- [ ] **Step 4: Add the banner and its check.**
  - `rslib.config.ts`: `banner: { js: BANNER, dts: BANNER }` on the lib.
  - `checkPublicTypes.ts`: a hit for every `dist/**/*.{js,d.ts}` that does not start with `BANNER`.

- [ ] **Step 5: Run all gates.**
  - Expected: green.
  - `head -1 packages/behaviors/dist/behaviors/drag.js` prints the banner.

- [ ] **Step 6: Commit**

```bash
git add packages/behaviors
git commit -m "build(behaviors): sync third-party notices with port headers and emit license banners"
```

### Task 4: `@stable` / `@experimental` on every public export (X-08 stability part)

**Files:**
- Modify: `$B/src/conventions.test.ts`, plus the TSDoc of each exported declaration reachable from `src/index.ts`, `src/react/index.ts` and `src/testing/index.ts`

**Interfaces:**
- Consumes:
  - the entries' `development` targets in `$B/package.json` `exports`;
  - `resolveImport` from Task 0;
  - the exports Tasks 1–2 added (`accessibleName`, `hasAccessibleName`, `collectNameWarnings`, `isComposing`).
- Produces: `stabilityProblems(pkgRoot: string): string[]` in `src/conventions.test.ts`. It returns `` `${entryKey} ${name}: untagged (${file})` `` or `` `${entryKey} ${name}: no declaration (${file})` ``.

- [ ] **Step 1: Write the failing tests.**
  - The algorithm:
    1. Take every name of every `export { … }` / `export type { … }` list in the entry, `type ` prefixes and `a as b` aliases included.
    2. A list with `from` recurses into the resolved file under the original name. A local alias maps to the original name.
    2a. A name in a from-less `export { … }` list that is an `import { … }` binding of that file (e.g. `initialFocus` in `primitives/popover/popoverPrimitive.ts`, `accessibleName` in `testing/aria.ts`) recurses into the import's resolved module under the imported (original) name.
    3. Find the declaration: `^(export\s+)?(declare\s+)?(async\s+)?(function\*?|const|let|class|interface|type|enum)\s+NAME\b`, or `export const {` … `NAME` … `} =` across lines.
    4. Read the `/** … */` block that ends just before it (whitespace only between). `@stable` or `@experimental` passes.
  - `${file}` in a problem is relative to `pkgRoot`.
  - Fixture test `follows aliases into a destructured declaration` uses four files:
    - `package.json`: `{"exports":{".":{"development":"./index.ts"}}}`;
    - `index.ts`: `export { Root as XRoot, Item as XItem } from './parts';`;
    - `parts.ts`: `export { Root, Item } from './x';`;
    - `x.ts`: `/** @stable */\nexport const { Root, Item } = make();`

    Expected `[]`. Then remove the tag: expected `['. XItem: untagged (x.ts)', '. XRoot: untagged (x.ts)']`.
  - Fixture tests:
    - `reads a function, an interface and a local alias`;
    - `follows an import-then-export binding`: `index.ts` `export { y } from './b';`, `b.ts` `import { y } from './c';\nexport { y };`, `c.ts` `/** @experimental */\nexport function y() {}` gives `[]`, and `untagged (c.ts)` without the tag;
    - `reports an untagged type export`.
  - Gate test: `stabilityProblems($B)` equals `[]`.

- [ ] **Step 2: Run it.**
  - Run: `cd packages/behaviors && npx rstest run src/conventions.test.ts`.
  - Expected: the fixture tests pass, and the gate lists the untagged exports. Record the count in the ledger.

- [ ] **Step 3: Tag the declarations** by rule R237.
  - Do it with a one-off codemod kept in the scratchpad, not committed.
  - Append the tag as the last line of an existing TSDoc, or add `/** @stable */` above a declaration that has none.
  - Keep existing tags.

- [ ] **Step 4: Run all gates.** Expected: green. `git diff --stat` shows only comment lines in `src/**`: check with `git diff -U0 -- packages/behaviors/src ':!packages/behaviors/src/conventions.test.ts' | grep '^[+-][^+-]' | grep -v '^\s*[+-]\s*\(/\*\*\|\*\)'`, which prints nothing.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "docs(behaviors): mark every public export @stable or @experimental"
```

### Task 5: Packed-consumer typecheck, publish-ready manifest, README with the Publish checklist (X-03)

**Files:**
- Create: `$B/src/tests/packedManifest.ts`, `$B/src/tests/packedManifest.test.ts`, `$B/scripts/checkPacked.ts`, `$B/README.md`
- Modify: `$B/package.json`, `pnpm-lock.yaml`

**Interfaces:**
- Consumes: `BANNER` (Task 3), `$B/LICENSE` (Task 3), and the bins `prepare-publish` and `restore-package` from `@wallarm-org/publish-scripts`.
- Produces:
  - `interface PackedManifest { name: string; license?: string; exports: Record<string, Record<string, string> | string>; files?: string[] }`;
  - `manifestProblems(pkg: PackedManifest, files: readonly string[]): string[]`. `files` holds the tarball paths without the `package/` prefix.
  - The `check:packed` script.

- [ ] **Step 1: Write the failing tests** in `packedManifest.test.ts`. Build them on a valid fixture: three keys whose targets exist, `LICENSE`, `THIRD_PARTY_NOTICES.md` and `README.md` present, and license `MIT AND Apache-2.0`. That fixture returns `[]`. Then:
  - `flags a development condition and a src target`: `exports['.'].development = './src/index.ts'` gives `` `. development: condition must not ship` `` and `` `. development: ./src/index.ts is outside dist` ``.
  - `flags a target missing from the tarball`: `'./react' types: ./dist/react/index.d.ts missing`.
  - `flags a missing legal file and a wrong license`: `missing file: LICENSE` and `license: expected "MIT AND Apache-2.0", got "MIT"`.
  - `flags shipped tests or sources`: a `dist/x.test.js` gives `shipped: dist/x.test.js`, and a `src/a.ts` gives `shipped: src/a.ts`.

- [ ] **Step 2: Run it.**
  - Run: `cd packages/behaviors && npx rstest run src/tests/packedManifest.test.ts`.
  - Expected: FAIL, because the module does not exist yet.

- [ ] **Step 3: Implement `manifestProblems`, then `scripts/checkPacked.ts`.** The script:
  1. Fails if `dist/index.js` is missing ("run build first").
  2. Runs, in `$B` in a `try`/`finally`: `pnpm exec prepare-publish`, `pnpm pack --pack-destination <tmp>`, then always `pnpm exec restore-package`.
  3. Runs `tar -xzf` into `<tmp>/app/node_modules/@wallarm-org/behaviors` with `--strip-components=1`. Runs `manifestProblems` on the extracted `package.json` and on the `tar -tzf` listing.
  4. Symlinks into `<tmp>/app/node_modules`, from `$B/node_modules`: `react`, `react-dom`, `@types/react`, `@types/react-dom` and `@floating-ui/dom`.
  5. Writes `<tmp>/app/package.json` (`{"type":"module"}`). Writes `index.ts` with one `import * as m<i> from '<name><key without leading .>'` per `exports` key and `export const all = [m0, …];`, so new keys are covered without edits.
  6. Writes two tsconfigs, both with `strict: true`, `skipLibCheck: false`, `noEmit: true`, `jsx: "react-jsx"`, `lib: ["dom","esnext"]` and `types: []`:
     - `bundler`: `module: "esnext"`, `moduleResolution: "bundler"`;
     - `node16`: `module: "node16"`, `moduleResolution: "node16"`.
  7. Runs `$B/node_modules/.bin/tsc -p` on each. It exits 1 on any manifest problem or tsc error and prints `check:packed: <n> exports keys clean (bundler, node16)`.

- [ ] **Step 4: Edit `package.json`.**
  - `license`: `"MIT AND Apache-2.0"`.
  - `files`: `["dist", "docs", "skills", "LICENSE", "THIRD_PARTY_NOTICES.md"]`.
  - `@floating-ui/dom`: `"^1.8.0"`.
  - peers `react` / `react-dom`: `"^19.0.0"`.
  - scripts: `"check:packed": "tsx scripts/checkPacked.ts"`, `"prepublishOnly": "prepare-publish"`, `"postpublish": "restore-package"`.
  - devDependency `"@wallarm-org/publish-scripts": "workspace:*"`.
  - `"private": true` stays.
  - Run `pnpm install`, which changes only the lockfile specifiers.

- [ ] **Step 5: Write `$B/README.md`** (before the packed check, which requires it).
  - Start with one paragraph on what the package is. List the entries (`.` layer 1, `./react` layer 2, `./testing`) and the layer rule from R229. Add a license line pointing to `LICENSE` and `THIRD_PARTY_NOTICES.md`.
  - Then a `## Publish checklist` section, from §9a, R238 and R239, with one checkbox each:
    - [ ] Get the user's go-ahead, a Jira key in the branch and title, and run `/vestige-audit`.
    - [ ] Drop `"private": true`. Add `publishConfig` `{ "access": "public", "registry": "https://registry.npmjs.org/" }` and `repository.directory`.
    - [ ] Add a semantic-release config with `behaviors-v*` tags, cloned from `packages/gen-ui`. The first version is `1.0.0`.
    - [ ] Add scope `releaseRules` so that `feat(behaviors)` bumps neither DS nor MCP. Verify that `release: false` overrides `breaking: true`.
    - [ ] Make `require-migration` skip behaviors-only breaks, which get a behaviors CHANGELOG entry instead. Tie `@stable` removals to that entry.
    - [ ] Set up npm Trusted Publishing (OIDC) for `@wallarm-org/behaviors`.
    - [ ] Wire `pnpm --filter @wallarm-org/behaviors check:packed` into CI before release.
    - [ ] Audit import side effects, then decide on `"sideEffects": false`.
    - [ ] Release order: behaviors is on npm before any DS release that imports it. Then move behaviors from DS `devDependencies` to `dependencies`.

- [ ] **Step 6: Run the packed check.**
  - Run: `shasum packages/behaviors/package.json > <scratchpad>/pkg.before && pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:packed`.
  - Expected: `check:packed: 3 exports keys clean (bundler, node16)`. Afterwards `shasum -c <scratchpad>/pkg.before` prints `OK` and `test ! -e packages/behaviors/package.json.backup` succeeds, which proves `restore-package` ran.
  - If a `.d.ts` error shows up under `skipLibCheck: false`, fix the source type. Never loosen the scratch tsconfig.

- [ ] **Step 7: Run all gates and the packed check again.** Expected: green.

- [ ] **Step 8: Commit**

```bash
git add packages/behaviors pnpm-lock.yaml
git commit -m "build(behaviors): make the package publishable and typecheck it as a packed consumer"
```

---

**Phase exit (design §8):**
- all gates are green;
- `layers.test.ts` passes with an empty `ALLOWED`;
- `check:packed` is clean;
- nothing is pushed.
