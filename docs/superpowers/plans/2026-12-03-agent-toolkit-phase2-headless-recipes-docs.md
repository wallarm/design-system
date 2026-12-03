# Agent toolkit phase 2 (agent-ready headless, recipes, docs, skill, publishable package) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give an agent everything it needs to build a component DS lacks, with DS behavior and look, in this repo and in a consumer repo: public `usePart`/`useNearest`, data-driven lists, a layer-scoped shortcut registry, an awaitable `confirm()`, a framework-free testing kit with `checkComponent`, `@wallarm-org/design-system/recipes`, a styles guideline, generated docs and `behaviors.json`, the `wallarm-ui` skill, MCP tools, the repo rule changes, and a packable (not published) behaviors package.

**Architecture:**
- Headless additions first (Tasks 0–4), each a port from UI SDK at `64223f12` where upstream has one, adapted at the seams the task names: our `createParts`, our layers (`behaviors/layers.ts`), our controller and the R274 overlay registry.
- The testing kit (Tasks 5–9) is X-04 → X-05 → X-02 → L4-01: `mount` and the input kit, then table-driven `checkServer`/`checkDirection` over every primitive, then coverage matrices on both sides, then `checkComponent` (tier 1, in `./testing`) and `pnpm check:component` (tier 2, a repo script).
- Recipes (Tasks 10–13): pure moves of class recipes out of Ark files into `classes.ts`, the lab importing them instead of copies, then an Ark-free re-export barrel `src/recipes/index.ts` (strings stay under `src/components`, so `@source "../components"` keeps generating them), recipe metadata, and the guideline `foundations/custom-components.md`.
- Docs (Tasks 14–17): one generator, `scripts/docs.ts`, builds `docs/**` and `dist/metadata/behaviors.json` (with the L3-01 part reference) from the TS program and the runtime exports; hand-written guides and the `wallarm-ui` skill ship in the package; MCP reads `behaviors.json` and DS `components.json`.
- Plumbing and packaging (Tasks 18–20), then the phase exit (Task 21): a fresh agent in a scratch consumer app builds a component from the skill alone and passes `checkComponent`.

**Tech Stack:** TypeScript 7.0.2 (`tsc` binary only), React 19.3 with React Compiler, Rslib/Rsbuild, Rstest + jsdom, RTL + user-event, Storybook 10 (`storybook-react-rsbuild`), Tailwind 4 + CVA, `@modelcontextprotocol/sdk` + zod (MCP), pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md` (§7.2 headless additions, §7.3, §7.4 docs/skill/discovery/MCP/`check:component`, §7.5 testing kit, §8 phase 2, §9, §9a). Row ids (L2-01, X-04…) are from `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`; C1–C9 from `docs/superpowers/specs/2026-12-03-uisdk-upstream-triage/PORT-LIST.md`. Recon: `…-recon/{recipes,docs-skill,publish-mcp}.md`. Rulings R244–R299 of phase 1 and the upstream sync stay in force.

**Paths:** `$B` = `packages/behaviors`, `$L` = `packages/design-system/src/lab`, `$DS` = `packages/design-system`, `$C` = `$DS/src/components`, `$UR` = `.superpowers/oracle/uisdk` (detached at `64223f12`), `$U` = `$UR/packages/core`, `$UX` = `$UR/packages/react`.

**Ledger:** `.superpowers/sdd/2026-12-03-agent-toolkit-phase2/progress.md` (rulings, port map, exemption rows, the exit run).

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

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R300 Oracle.** Same clone as R284 (`$UR`, detached at `64223f12`); Setup creates it if it is still missing. `$UX` (react) is read for adapter-level ports (`use-primitive.tsx`, `list-items.tsx`, `shortcuts.ts`, `overlays.tsx`).
- **R301 L2-01 shape.** `usePart(target: Primitive | PrimitiveHandle, slot, slotProps, props?, tag?)` returns the element, as upstream. Each `createParts` call keeps its own Handle/Options/Scope contexts for its generated parts and its `useRoot`, unchanged: separate part sets of one primitive stay isolated (lab Dialog/Drawer/SearchModal each call `createDialogParts`; lab Calendar's `popoverParts` sits beside the behaviors Popover parts; lab DateInput/DateRangeInput beside the behaviors ones). In addition, every Root provides its handle and options into a per-primitive context from `scopeOf(primitive)` (module `WeakMap<Primitive, { Handle, Options, Scope }>`), read only by the public `usePart`/`useNearest`. The internal `usePart(handle, part, …)` is renamed `useSlot` so it doesn't clash with the public export. Public `usePart` computes `inherit(...)` from the per-primitive scope and, when `partScopeSlots(primitive)` includes the slot, wraps its element in that scope provider exactly as a generated Part does, so a generated `ListboxItemIndicator` inside a hand-written item inherits its `value`. DEV: a consumer `role` that differs from the slot's role warns `WDS-B028`.
- **R302 L2-02 scope.** `ListData`/`MenuData` (upstream shapes, string values only), `listDataProblems`/`menuDataProblems` and their JSON Schemas live in layer 1 (`collections/listData.ts`); `ListItems`/`MenuItems` in `./react` take the parts to render with. No primitive gains an `items` option and no lab twin gains `items`: lab Select is already collection-driven, and DS DropdownMenu is JSX-only (parity). The MCP serves the schemas (Task 17: `get_primitive({ name: 'list-data' | 'menu-data', section: 'schema' })`). Data fields map only onto slot props the item slot declares (R329); `MenuItems` is a port of upstream `$UX/src/menu.tsx:550` `MenuItems`.
- **R303 Shortcut registry (L1-09, C1).** Port `foundation/shortcuts/{create-shortcuts,shortcut-order,shortcuts}.ts` and the platform half of `foundation/platform/platform.ts` (`formatShortcut`, `ariaKeyshortcuts`, multi-key `matchedShortcut`, `hasCommandModifier`, `setPlatform`, `initialApple`, `isApple`, `adoptPlatform`). Seams: `findLayer(el)` → `layerOf(el)` with order `index() + 1` (page 0); `blocking` and `escapesLayerAbove` read an internal `layerFlags(layer): { modal: boolean; takesEscape: boolean }` in `layers.ts`, which reads `(layer as Entry).options` (`modal?.() ?? false`, `dismissOnEscape?.() ?? true`). `LayerOptions.modal` already exists (layers.ts:39) and dialog already passes it (dialogPrimitive.ts:273), and every copy's entry carries `options`, so `layers.ts` gains only `layerFlags` and the public `Layer` type and `dialogPrimitive.ts` don't change. `inPersistentLayer` → `persistentLayers().some(p => p.contains(el))`; `inPopupElement` → `() => false` (closed lab contents unmount; ponytail comment naming keepMounted R257a), so upstream's `a shortcut that belongs to a closed popup still in the page doesn't run` (shortcuts.test.ts:284) is ported as `it.skip` with that reason and a port-map row. `ShortcutOptions` gains `owner?: string` (a test id), reported by `list()`. A duplicate warns `WDS-B060` (R260: warnings never throw), not MATRIX's "throws". `bindShortcut` stays as is: lab SearchModal keeps DS's raw-listener parity. The `shortcut.ts` re-sync keeps two local changes, listed in the port map: the B1 guard (`typeof event.key !== 'string'`) and our `name` normalization (`key.length === 1 ? key.toUpperCase() : key`, so public `matchesKey(event, 'k')` still matches Cyrillic `л` on the K key); the existing `matchesKey` tests stay.
- **R304 L2-07 scope.** `useShortcut(keys, handler, options)` and `useShortcutHint(keys)` in `./react` (ports). Triggers of dialog, popover and menu take a `shortcut?: string` slot prop that registers `open` through `bindPartShortcut` and writes `aria-keyshortcuts`; a menu item takes a `shortcut?: string` slot prop that registers select with `layer` set to its menu content (runs only while that menu is open) and writes `aria-keyshortcuts`, and `MenuItems` passes `item.shortcut` to it. Dialog, popover and menu state gains `apple: initialApple()`, adopted after mount through `bindPartShortcut`'s `store` argument (upstream `adoptPlatform`), so server and first client render match. The `onProps` seam: the part's `bind` creates the binding and stores its updater in a module `WeakMap<HTMLElement, () => void>`; the slot's `update(el)` (run after every commit) calls it; `onProps` is `listener => { map.set(el, listener); return () => map.delete(el) }`. No `Shortcut` display part and no lab twin prop: an app renders `useShortcutHint(keys).text` in a DS `Kbd`; DS wiring is L3-02 (P1, later).
- **R305 Awaitable confirm (L2-06, C8).** Port `components/dialog/alert-dialog.ts` (`createAlertDialogController`, `createConfirm`, `confirm`) onto our dialog (`role: 'alertdialog'`, modal, no outside dismiss) as `primitives/dialog/confirm.ts`; `OverlayHost` in `./react` renders `confirm` entries only (toasts keep their region, R274) through a `confirm` component prop defaulting to an unstyled `HostedConfirm`. `DialogClose` gains a `value?: string` slot prop that closes with `{ returnValue: value }`. `ConfirmOptions` = upstream's plus `tone?: 'default' | 'destructive'` and `requiresHuman?: boolean`; `requiresHuman` puts `data-agent-human={title}` on the agreeing Close (R268). StrictMode seam: our `openResult` settles a pending `open()` with `reason: 'unmount'` when the instance disconnects, which StrictMode's simulated unmount does (upstream keeps instances through it); `createConfirm`'s `ask` treats `'unmount'` as not answered yet (`opened = false`, no resolve), the next effect run reopens, and `done()`'s `!opened → resolve(false)` still covers a real unmount. Hosts count per entry type: `Overlays` gains `attachHost(type?: string)` / `hasHost(type?: string)` (no type = every type, as older copies call them); ToastRegion attaches `'toaster'`, OverlayHost `'confirm'`, and the `WDS-B040` timer checks hosts of the entry's type. The realm record's shape doesn't change (new optional parameters only). C8: `controller.subscribe` ported; our apis have no `subscribe`, so `connectController` takes the instance store and forwards `subscribe` to `store.subscribe` when the api has none. The lab `ConfirmHost` is built on the internal `dialogParts.Root` (`$L/Drawer/internal/parts`) inside the PanelContext the lab Dialog sets; the lab Dialog's public props stay DS's. `highlight()` already exists on command and select (listbox waits for L1-18).
- **R306 C9 skipped (R288).** Zag positioning hides a detached popup (`hideWhenDetached`), it never closes it, so close-with-`anchor-hidden` would change what a person sees in a lab twin. Logical inline sides are P4. Swap backlog row.
- **R307 Testing kit (X-04, C7).** Port `testing/{markup,schema,mount,input}.ts` onto our kernel: the schema reads `primitive.schema` and each slot's `props` with `specs`; the renderer applies `slotAttrs`, `def.on`, `def.press`, `def.bind`/`update` and `def.present` with no framework. Input events are marked trusted (`trustedEvent`). The renderer connects the instance and attaches each part through the same kernel instance part API that `createParts`' internal `useSlot` uses (detaching on disconnect), so the kernel's `watchWhileKept` registers it with the agent registry: `createAgent()` sees a mounted primitive, and the kit doubles as the bridge's test double (§7.5, X-04). The agent source is `mounted.asAgent(run)`, which runs `run` inside `withSource('agent', …)`. Upstream's `type` export is named `typeText` (a bare `type` export reads as a type-only re-export).
- **R308 `checkServer`/`checkDirection` (X-05).** Ports, run as two table tests over `FIXTURES` (`$B/src/tests/fixtures.ts`, outside the build: rslib excludes `src/tests/**`) for every primitive; a primitive that fails goes to the shrink-only exemption list with a ledger row. The Storybook `dir` toolbar is skipped (DS Storybook config; phase 4 with L3-06).
- **R309 Coverage matrix (X-02).** Two halves: `$B/src/coverage.test.ts` per primitive (keyed by its `.` export name, e.g. `radioGroup`, `otpInput`; a parts test: a `*.test.tsx` in a `src/react/parts/*/` folder whose non-test `.tsx` calls `createParts(<exportName>,`, and which contains `checkPattern(`; a `FIXTURES` row; `horizontal` with keys or a `'not horizontal'` exemption; an agent key: `primitive.config.agent !== undefined`; primitives are the `.` exports with `config` and `create`) and `$L/coverage.test.ts` per twin (`lookParity`, a story, a `data-analytics` test, a `data-testid` test, an `.e2e.ts`); exemptions in `$B/src/tests/coverageExemptions.ts` and `$L/coverageExemptions.ts`, shrink-only (an exemption the check no longer needs fails the test). e2e rows are all exempt until L3-06.
- **R310 R260a closed.** `checkComponent` runs `checkPattern`, which already reports missing required ARIA and parts, so the kernel `checkAria`/`warnMissing` are not ported; `WDS-B012`/`B013` stay retired, never reused. Ledger backlog row closed.
- **R311 `checkComponent` tier 1.** It renders through the caller (`render(extra)`), so it needs no framework or runner: it passes `data-testid` and `data-analytics-id` in `extra` and checks where they land. Checks: `pattern`, `name`, `testid`, `analytics`, `conventions`, `server`, `direction`; the last two run only when `spec.primitive` is given. Conventions outside DS: no `dark:` class, no arbitrary color (`[#…]`, `rgb(`), no inline `style` except CSS variables and geometry (`width`, `height`, `transform`, `top`, `left`, `right`, `bottom`), a `data-slot` on the root.
- **R312 Tier 2.** `scripts/check-component.mjs` at the repo root (`pnpm check:component <path>`), plain Node so it runs before any build: it finds the owning package and its `checkComponent` tests, runs them with `npx rstest run`, then `compiler:audit` (when the package has it) and `biome check <path>`; axe reports `skip` until X-06 (phase 4).
- **R313 Pure-move proof.** Before each move, a `classes.test.ts` beside the new `classes.ts` asserts the exact class strings of today's inline definition for every variant combination the DS uses. The DS component then imports the moved recipe; DS tests and lab `lookParity` stay green. No screenshot run (e2e runs in CI only).
- **R314 Recipe names.** The barrel exports exactly the names in Task 12's table; other `classes.ts` exports stay internal.
- **R315 Recipe metadata.** `get_recipe` reads an optional `recipes[]` in DS `components.json` (name, kind, role, variants, defaults, source), not `behaviors.json`: behaviors may not know DS. `designSystemMetadataSchema` keeps `recipes` optional for older DS versions.
- **R316 Guideline name.** `foundations/custom-components.md` (spec §7.3), not the recon's `recipes.md`.
- **R317 Docs layout.** Generated `$B/docs/**` is gitignored and built by `build` (`rslib build && tsx scripts/docs.ts`); `docs:check` runs the generator with `--check` and writes nothing. Hand-written guides are tracked in `$B/guides/*.md` and copied to `docs/guides/`. Examples come only from `@example` TSDoc, never from lab stories (behaviors must not read the lab). No storage page: behaviors has no storage module.
- **R318 L3-01 for behaviors primitives.** The part reference (per slot: role, `data-*` states, CSS variables) is read from each slot's `attrs` object literals with the TS AST, following one level of spread into kernel helpers; the drift test renders every `FIXTURES` entry with `mount`, drives its `keys`, and fails when a part shows a `data-*` attribute or `--var` its reference lacks.
- **R319 Snippet check.** Fenced `ts`/`tsx` blocks in `$B/guides/*.md` compile in a test (paths map `@wallarm-org/behaviors*` to `src`); a block whose first line is `// not checked` is skipped. Skill references import DS recipes, so they are proven by the exit run (Task 21), and a structure test checks their links and imported names.
- **R320 Skill.** `wallarm-ui`, installed with `npx skills@latest add wallarm/design-system --skill wallarm-ui` or read from `node_modules/@wallarm-org/behaviors/skills/wallarm-ui/SKILL.md`. Report-a-bug target: GitHub issues on `wallarm/design-system` with the `behaviors` label (owner call, forward-looking: the repo is public).
- **R321 MCP tools.** `search_primitive`, `get_primitive`, `get_behaviors_guide`, `get_recipe`, and `check_component` (§9a: it returns the checklist and the exact command, never runs anything). `behaviors.json` resolves like DS metadata (CLI `--behaviors-path`, `import.meta.resolve`, node_modules walk, workspaces, bundled snapshot).
- **R322 G5 plumbing while unpublished.** DS keeps behaviors as a devDependency. `check:no-lab` narrows (§7.1) to "no `dist/lab`, no import of lab code, and an import of `@wallarm-org/behaviors` only while it is in `dependencies`", so the first behaviors-based DS component fails the DS build until behaviors is published and moved. Claude Design aliases `react/compiler-runtime$` to `react-compiler-runtime`. The MF note and the release-order rule go to the behaviors README and `RELEASE.md`.
- **R323 `#dev` (C2).** `package.json` `imports` maps `#dev` to `./src/kernel/dev.ts` (`development`) and `./src/kernel/devStub.ts` (`default`); `prepare-publish` rewrites `imports` targets from `./src/<x>.ts(x)` to `./dist/<x>.js`. Every source imports dev helpers from `#dev`; the layer gate maps `#dev` to `kernel/dev.ts` (rank 0). The leak check bundles `.`, `./react` and `./agent` from the packed tarball in production with Rsbuild and fails on `__WDS__`, `wds.devtools.history@1` or `console.warn`.
- **R324 `sideEffects`.** Task 20 sets `"sideEffects": ["*.css"]` only after its audit test proves every module-level statement in `src` (outside tests) is a declaration, an import/export, or an idempotent realm install (`globalThis[Symbol.for(…)] ??= …`); otherwise it stays unset and the README checklist item stays open.
- **R325 npm dry run.** `check:packed` (prepare-publish → `pnpm pack` → restore) is the dry-run pack §9a asks for; no separate `npm pack --dry-run`.
- **R326 R282 stays backlog.** A caller-declared source on history restores waits for L1-31 (phase 4): no consumer needs a person's undo reported as theirs yet.
- **R327 Exit component.** A `Rating` (APG radio group, 5 stars, keyboard, `value/defaultValue/onValueChange`), which DS lacks and UI SDK left out on purpose.
- **R328 Notices test covers non-TS ports.** Before the first `.md`/`.css` port (Task 15), `noticesProblems` reads `.md` and `.css` tokens too, scans the `src/`, `guides/` and `skills/` roots, and accepts the wrapped header forms `<!-- // Ported from … -->` and `/* Ported from … */` on line 1 (so Tasks 15, 16 and 20's ports can't drift silently).
- **R329 List data onto our slots.** `ListItems` passes only `value`, `disabled` and `children={label}`, plus `valueText={label}` where the item slot declares `valueText` (select, menu); `keywords` is dropped (no item slot takes it; noted in the port header). `Separator` (and `Positioner` in the submenu parts) is optional: absent, a separator entry renders nothing. Only menu has a separator slot, and behaviors Select needs `items: () => PathNode[]`, so the `ListItems` test runs on Listbox and Command. `MenuItems` maps `shortcut` to the item's `shortcut` slot prop (R304); `destructive` and anything else visual go through an optional `itemProps?(entry): Record<string, unknown>` (the lab maps `destructive` to `variant='destructive'`); radio `name` is only the group's key and the first argument of `onValueChange`; controlled `checked` / radio `value` pair with `onCheckedChange(value, checked)` / `onValueChange(name, value)` props on `MenuItems`.
- **R330 Testing helpers stay generic.** `checkServer`/`checkDirection` are generic like `mount` (`<O, S, A, Slots>(primitive: Primitive<O, S, A, Slots>, …)`): `Primitive<O, unknown, unknown, unknown>` rejects real primitives (TS2345, `controlled`/`options`/`agent` keep `S`/`A` invariant). Heterogeneous tables (`FIXTURES`, `ComponentSpec.primitive`) hold closed-over records from a generic helper `fixture(primitive, options, markup, keys)` → `{ name: string; keys: string[]; server(): string; direction(): Promise<void>; mount(): Mounted<unknown, unknown> }`: no `any`, no unsound cast.

## Setup

- [ ] **Step 0: Oracle and ledger.** If `.superpowers/oracle/uisdk` is missing: `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk-main .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui`), then `git -C .superpowers/oracle/uisdk checkout --detach 64223f12`. Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `64223f12`. Create the ledger with the phase start commit (`git rev-parse HEAD`), rulings R300–R330, and a port-map table (one row per upstream file this plan ports, with its task). Nothing to commit.

---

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

### Task 1: Data-driven lists (L2-02)

**Files:**
- Create: `$B/src/collections/listData.ts`, `$B/src/collections/listData.test.ts`, `$B/src/react/ListItems.tsx`, `$B/src/react/ListItems.test.tsx`
- Modify: `$B/src/index.ts`, `$B/src/react/index.ts`, `$B/src/kernel/dev.ts` (`WDS-B006`), `$B/THIRD_PARTY_NOTICES.md`, `$L/DropdownMenu/DropdownMenu.test.tsx`

**Interfaces:**
- Produces (`.`, `@experimental`):
  - `type ListItemData = { value: string; label: string; disabled?: boolean; keywords?: string[] }`; `type ListData = (string | ListItemData | { type: 'separator' } | { type: 'group'; label?: string; items: ListData })[]`.
  - `type MenuData = (string | (ListItemData & { type?: 'item'; closeOnSelect?: boolean; shortcut?: string; destructive?: boolean }) | { type: 'separator' } | { type: 'group'; label?: string; items: MenuData } | { type: 'checkbox'; value: string; label: string; checked?: boolean; defaultChecked?: boolean; disabled?: boolean; closeOnSelect?: boolean } | { type: 'radio-group'; name: string; label?: string; value?: string | null; defaultValue?: string | null; items: { value: string; label: string; disabled?: boolean }[] } | { type: 'submenu'; label: string; items: MenuData; disabled?: boolean })[]` (upstream's, `value` narrowed to `string`; each field maps per R329).
  - `listDataProblems(data: unknown): string[]`, `menuDataProblems(data: unknown): string[]` — messages `items[<i>]…: <what>`, e.g. `items[3].value duplicates items[1].value`, `items[2].items is missing`, `items[0].value must be a string`, `items[4].type "seperator" is not separator, group…` (with `closest`, imported from `kernel/closest.ts` after Task 19 moves it; until then from `kernel/dev.ts`).
  - `LIST_DATA_SCHEMA`, `MENU_DATA_SCHEMA`: JSON Schema draft 2020-12 objects (`$id` `https://wallarm.github.io/design-system/schemas/list-data.json` / `menu-data.json`).
- Produces (`./react`, `@experimental`): `ListItems(props: { items: ListData; parts: { Item; Group; GroupLabel; Separator? } }): ReactNode` and `MenuItems(props: { items: MenuData; parts: { Item; Group; GroupLabel; Separator?; CheckboxItem; RadioGroup; RadioItem; TriggerItem; Root; Positioner?; Content }; itemProps?: (entry: MenuData[number]) => Record<string, unknown>; onCheckedChange?: (value: string, checked: boolean) => void; onValueChange?: (name: string, value: string) => void }): ReactNode` (R329). Both compute the problems and the filtered entries during render (pure) and warn `WDS-B006` with every problem in `useEffect(() => …, [items])`, guarded by a module `WeakSet` of arrays already warned for, so StrictMode's second effect run is a no-op; a bad entry renders nothing, the rest render.

- [ ] **Step 1: Write the failing tests.** `listData.test.ts`: port `$U/test/menu-data.test.ts` (titles upstream's), plus each message above from its input; a valid nested `ListData` and every `MenuData` kind give `[]`; the schemas validate the same fixtures (a 30-line structural validator in the test, no new dependency: `type`, `required`, `enum`, `items`, `oneOf` only). `ListItems.test.tsx` on behaviors Listbox and Command parts (not Select, R329): port `$UX/test/placed-content-late-items.test.tsx` where it applies; upstream has no `list-items` test, so the rest are ours (port-map row); `a separator entry without a Separator part renders nothing`; `keywords never reach the DOM`; the Review Focus test, rendered under `<StrictMode>`, `malformed data from a model renders what it can and names every bad entry`: `items = ['a', { value: 'a', label: 'A2' }, { type: 'group' }, { value: 2, label: 'Two' }, { type: 'seperator' }]` renders one option `a`, throws nothing, and DEV prints exactly one warning containing `(WDS-B006)`, `items[1].value duplicates items[0]`, `items[2].items is missing`, `items[3].value must be a string` and `items[4].type`. In `$L/DropdownMenu/DropdownMenu.test.tsx`: `MenuItems renders data with the lab parts` (a group, a checkbox, a radio group and a submenu, located by role; the uncontrolled checkbox toggles; a controlled `checked` toggles through `onCheckedChange`; `destructive` reaches the lab item as `variant='destructive'` through `itemProps`; no `name`/`destructive`/`shortcut` attribute in the DOM).
- [ ] **Step 2: Run.** Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** `listData.ts` (ours, after upstream's types), `ListItems.tsx` (port of `$UX/src/list-items.tsx`, keyed by `value`, groups by label) and `MenuItems` (port of `$UX/src/menu.tsx:550` `MenuItems`, in `ListItems.tsx`), both mapped onto our slots per R329. The `shortcut` field takes effect once Task 3 adds the menu item slot prop; until then `MenuItems` doesn't pass it. NOTICES lines for both ports.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): render lists and menus from data with a schema check`.

### Task 2: Shortcut registry (L1-09, C1)

**Files:**
- Create: `$B/src/behaviors/shortcuts.ts` (port of `$U/src/foundation/shortcuts/{create-shortcuts,shortcut-order,shortcuts}.ts`), `$B/src/behaviors/shortcuts.test.ts`
- Modify: `$B/src/behaviors/shortcut.ts` (re-sync the platform half at `64223f12`: header and NOTICES line flip; keeps the B1 guard and our `name` normalization, R303), `$B/src/behaviors/layers.ts` (internal `layerFlags`, R303), `$B/src/behaviors/layers.test.ts`, `$B/src/kernel/dev.ts` (`WDS-B060`), `$B/src/index.ts`, `$B/src/testing/index.ts` (`setPlatform`), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`): `type ShortcutHandler = (event: KeyboardEvent) => void`; `type ShortcutKeys = string | (() => string | null | undefined)`; `type ShortcutOptions = { scope?: string; layer?: Element | (() => Element | null | undefined); allowInInput?: boolean | 'modifier'; repeat?: boolean; when?: () => boolean; description?: string; owner?: string }`; `type ShortcutInfo = { keys: string; hint: string; ariaKeyshortcuts: string; description?: string; scope?: string; owner?: string }`; `createShortcuts(): Shortcuts` with `register(keys, handler, options?): () => void`, `list(): ShortcutInfo[]`, `setScope(name: string, active: boolean): void`, `isScopeActive(name: string): boolean`, `destroy(): void`; `shortcuts: Shortcuts` at `Symbol.for('wds.shortcuts@1')`; `registerShortcut(keys, handler, options?)`; `formatShortcut(shortcut: string, apple?: boolean): string`; `ariaKeyshortcuts(shortcut: string, apple?: boolean): string`.
- Internal for Task 3: `bindPartShortcut(keys: () => string | null | undefined, handler, options, onProps: (listener: () => void) => () => void, store?: Store<{ apple: boolean }>): () => void` (`store` adopts the platform after mount, upstream `adoptPlatform`).
- Internal for Task 3, exported from `$B/src/behaviors/shortcut.ts` (not public): `isApple(): boolean`, `initialApple(): boolean` (`platformOverride === 'apple'`, as upstream, so the server and first client render match), `adoptPlatform(store)`.
- Internal in `$B/src/behaviors/layers.ts`: `layerFlags(layer: Layer): { modal: boolean; takesEscape: boolean }` (reads `(layer as Entry).options`, which every copy's entry carries).
- `./testing`: `setPlatform(platform: 'apple' | 'other'): void`.

- [ ] **Step 1: Write the failing tests** in `shortcuts.test.ts`: port `$U/test/{shortcuts,shortcut-keys,shortcut-repeat,shortcut-escape-layer}.test.ts` (titles upstream's; popups through our `pushLayer`; `a shortcut that belongs to a closed popup still in the page doesn't run` as `it.skip` with the R303 reason), plus:
  - `layers.test.ts`: `layerFlags reads modal and escape from a layer's options` (a dialog layer with `modal: () => true` → `{ modal: true, takesEscape: true }`; a popover with `dismissOnEscape: () => false` → `{ modal: false, takesEscape: false }`).
  - Review Focus 1, `two copies share one registry, and a page shortcut pauses under the other copy's modal`, on the `layers.test.ts:339` pattern: never delete the realm symbol after copy A loaded; `rs.resetModules(); const copy: typeof import('./shortcuts') = await import('./shortcuts'); const copyLayers: typeof import('./layers') = await import('./layers');`; assert `copy.shortcuts === shortcuts` first; copy A registers `mod+k` (page); `copyLayers.pushLayer({ preset: 'dialog', modal: () => true, … })` holds an element with a copy B shortcut `mod+s` on `layer`; `mod+k` does not run, `mod+s` runs; after `remove()`, `mod+k` runs; both copies' `list()` are equal.
  - `a letter shortcut stays quiet while typing in a field, mod+k still runs`: focus an `<input>`; `j` with `allowInInput` unset does nothing; `mod+k` runs.
  - `a duplicate in one scope warns WDS-B060 and the newest wins`.
  - `list reports owner`: `register('?', h, { owner: 'help' })` → `list()[0].owner === 'help'`.
  - `formatShortcut puts Apple modifiers in order`: `formatShortcut('shift+mod+k', true)` is upstream's expected string; `formatShortcut('mod+shift+z mod+y', false)` shows the first binding.
- [ ] **Step 2: Run.** Expected: FAIL, module missing.
- [ ] **Step 3: Implement** the port with the R303 seams. `matchesKey` keeps our B1 guard (`typeof event.key !== 'string'`) and our `name` normalization line; both are port-map rows (kept local changes); the existing `matchesKey` tests stay. NOTICES: the new file at `64223f12`; flip `shortcut.ts`'s line.
- [ ] **Step 4: Run all gates** (DS lab included: `layers.ts` changed). Expected: green; `SearchModal` lab tests unchanged.
- [ ] **Step 5: Commit** `refactor(behaviors): port the layer-scoped shortcut registry`.

### Task 3: `useShortcut`, `useShortcutHint` and trigger shortcuts (L2-07)

**Files:**
- Create: `$B/src/react/useShortcut.ts` (port of `$UX/src/shortcuts.ts`), `$B/src/react/useShortcut.test.tsx`
- Modify: `$B/src/primitives/{dialog/dialogPrimitive,popover/popoverPrimitive,menu/menuPrimitive}.ts` (trigger `shortcut` slot prop, menu item `shortcut` slot prop, `apple` state), `$B/src/react/ListItems.tsx` (`MenuItems` passes `item.shortcut`), `$B/src/react/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Task 2's `shortcuts`, `bindPartShortcut`, `formatShortcut`, `ariaKeyshortcuts`, `isApple`, `initialApple`, `adoptPlatform`.
- Produces (`./react`, `@experimental`): `useShortcut(keys: string | null | undefined, handler: ShortcutHandler, options?: Omit<ShortcutOptions, 'layer'> & { layer?: ShortcutOptions['layer'] | RefObject<Element | null> }): void`; `useShortcutHint(keys: string): { text: string; ariaKeyshortcuts: string }`. Trigger slot prop `shortcut?: string` on `DialogTrigger`, `PopoverTrigger`, `MenuTrigger`: registers `api.setOpen(true, 'trigger-press')`-equivalent open with the primitive's own reason, writes `aria-keyshortcuts` from `state.apple`. Menu item slot prop `shortcut?: string` (item, checkbox and radio items): registers select with `layer` = its menu content, writes `aria-keyshortcuts`. Dialog, popover and menu state gains `apple: boolean` (`initialApple()`).
- The `onProps` seam (R304): a module `WeakMap<HTMLElement, () => void>`; `bind` creates the binding and stores its updater; the slot's `update(el)` calls it.

- [ ] **Step 1: Write the failing tests**: port `$U/test/{part-shortcut,shortcut-slot}.test.ts` and `$UX/test/menu-shortcut-platform.test.tsx` (titles upstream's); upstream has no React `useShortcut` test, so the hook tests are ours (port-map row). Plus:
  - `a dialog trigger with shortcut opens on its keys and says so`: `<DialogTrigger shortcut="mod+k" data-testid="t">`; the trigger has `aria-keyshortcuts="Control+K"` (`setPlatform('other')`); `ctrl+k` opens; `onOpenChange` details have `source: 'keyboard'`.
  - `the hint adopts the platform after mount`: no override and `navigator.platform` stubbed to `'MacIntel'`: the first render shows `Ctrl+K`, the next tick `⌘K`; with `setPlatform('apple')`, `⌘K` at once.
  - `changing shortcut rebinds`: `mod+k` → `mod+j` on rerender; `ctrl+k` no longer opens, `ctrl+j` does.
  - `a menu item with shortcut selects on its keys while open and says so`: `<MenuItem value="dup" shortcut="mod+d">`; closed menu: `ctrl+d` does nothing; open: `ctrl+d` selects `dup` and the item has `aria-keyshortcuts="Control+D"`; `MenuItems` with `{ value: 'dup', label: 'Duplicate', shortcut: 'mod+d' }` behaves the same.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the hooks (port; `useRef` writes moved into `useLayoutEffect` as upstream, React Compiler clean), the `apple` state with `adoptPlatform` through `bindPartShortcut`'s `store`, and the trigger and menu item props through `bind`/`update` + `bindPartShortcut` with the R304 `onProps` seam. The open reason is each primitive's existing trigger reason; a menu item's select uses its existing select reason (no new reason value).
- [ ] **Step 4: Run all gates.** Expected: green; lab twins unchanged (no lab file passes `shortcut`; the new `apple` state key renders nothing in the lab).
- [ ] **Step 5: Commit** `refactor(behaviors): add useShortcut, useShortcutHint and trigger shortcuts`.

### Task 4: Awaitable `confirm()` with `requiresHuman` (L2-06, C8)

**Files:**
- Create: `$B/src/primitives/dialog/confirm.ts`, `$B/src/primitives/dialog/confirm.test.ts`, `$B/src/react/OverlayHost.tsx`, `$B/src/react/OverlayHost.test.tsx`, `$L/Dialog/ConfirmHost.tsx`, `$L/Dialog/ConfirmHost.test.tsx`
- Modify: `$B/src/kernel/controller.ts` (`subscribe`, C8; `connectController` takes the store), `$B/src/kernel/controller.test.tsx`, every `connectController(` caller (pass `ctx.store`), `$B/src/behaviors/overlays.ts` + `overlays.test.ts` (hosts by type), `$B/src/primitives/toast/toastRegionPrimitive.ts` (`attachHost('toaster')`), `$B/src/primitives/toast/toaster.ts` (`hasHost('toaster')`), `$B/src/primitives/dialog/dialogPrimitive.ts` (`close` slot `value`), `$B/src/index.ts`, `$B/src/react/index.ts`, `$L/Dialog/index.ts`, `$L/Dialog/Dialog.stories.tsx` (story `Confirm`), `$L/API_CONVENTIONS.md` (§16 confirm line, §17 one sentence), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: R259 `open({ payload })` / `OpenResult.returnValue`; `overlays` (R274); `data-agent-human` (R268).
- Produces (`.`, `@experimental`): `type ConfirmOptions = { title: string; description?: string; confirmLabel?: string; cancelLabel?: string; tone?: 'default' | 'destructive'; requiresHuman?: boolean }`; `type ConfirmEntry<P = ConfirmOptions> = { controller: DialogApi; payload?: P; open(): void; done(): void }`; `createAlertDialogController<P = unknown>(): DialogApi` (a `createController<DialogApi>()`); `createConfirm<P = ConfirmOptions>(options?: { overlays?: Overlays }): ((payload?: P) => Promise<boolean>) & { controller: DialogApi }`; `confirm = createConfirm()`.
- Controller (C8): every controller gains `subscribe(listener: () => void): () => void`, kept across attach/detach; it forwards to the attached api's `subscribe` when it has one, else to the attached instance's `store.subscribe` (`connectController(ctx, api)` reads `ctx.store`), and calls `listener` on attach and detach.
- `Overlays`: `attachHost(type?: string): () => void`, `hasHost(type?: string): boolean` (no type = every type; R305). The realm record keeps its shape.
- `./react`: `OverlayHost(props: { overlays?: Overlays; confirm?: ComponentType<{ entry: ConfirmEntry }> }): ReactNode` (`@experimental`; attaches `'confirm'`). `DialogClose` slot prop `value?: string`.
- Lab: `ConfirmHost(props: TestableProps): ReactNode` renders `OverlayHost` with a lab-styled confirm built on the internal `dialogParts.Root` (`../Drawer/internal/parts`) inside the same `PanelContext` the lab `Dialog` sets, with `controller={entry.controller}`, `role='alertdialog'`, `closeOnOutsidePress={false}` and `onOpenChangeComplete`; it renders the lab `DialogContent`/`DialogTitle`/`DialogFooter`, and the buttons as `DialogClose asChild value=…` around `Button` `variant='primary'` with `color={tone === 'destructive' ? 'destructive' : 'brand'}` and `Button variant='outline'` for cancel (`PanelClose` forwards rest to `parts.Close`); test ids `${testId}--confirm`, `--cancel`. The lab `Dialog`'s public props don't change.

- [ ] **Step 1: Write the failing tests.** `controller.test.tsx`: port `$U/test/controller-swap.test.ts`'s subscribe case (2433a836, `a controller's subscribers hear its instance attach, change and leave, and the next one too`) rewritten from carousel onto dialog, title upstream's. `confirm.test.ts`: port `$U/test/alert-dialog.test.ts` (titles upstream's; upstream has no `*confirm*` test file). `overlays.test.ts`: `a toast region alone doesn't silence a confirm's WDS-B040`; `hasHost() with no type counts every host`. `OverlayHost.test.tsx`:
  - Review Focus 3a, `two questions asked at once are answered in order`: `const a = confirm({ title: 'One' }); const b = confirm({ title: 'Two' });` → the dialog shows `One`; click Continue → `a` resolves `true`; the dialog then shows `Two`; Escape → `b` resolves `false`.
  - Review Focus 3b, `an agent can't answer a requiresHuman confirm, a person can`: `confirm({ title: 'Delete?', requiresHuman: true })`; `createAgent().act({ steps: [{ ref: <confirm ref from snapshot>, action: 'press' }] })` → `outcome.ok === false` and `outcome.error?.message === 'Needs a person: Delete?'`, the dialog stays open and the promise is pending; `user.click(confirm button)` resolves `true`; the confirm button carries `data-agent-human="Delete?"`.
  - `confirm() stays pending under StrictMode and resolves true on Continue`: the host inside `<StrictMode>`; after mount effects settle the promise is pending and the dialog is open; Continue → `true`.
  - `with no host mounted, DEV warns WDS-B040 and the question waits`.
  - `the dialog is an alertdialog that an outside press doesn't close`.
  `ConfirmHost.test.tsx`: `ConfirmHost renders the lab dialog look` (`lookParity` against a hand-rendered lab `Dialog` with the same title and buttons), `a destructive tone colors the confirm button destructive`, test ids cascade.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the port (`confirm.ts`, with R305's StrictMode `'unmount'` seam in `ask`), hosts by type in `overlays.ts`, the Close `value` (`setOpen(false, 'close-press', event, { returnValue: value })`), `OverlayHost` (port of `$UX/src/overlays.tsx`, confirm branch only), the controller `subscribe` port, and the lab `ConfirmHost` with its story (closed by default; a button with a named `handleDelete` handler calls `confirm`). `API_CONVENTIONS.md`: §16 gains "`confirm()` renders through `ConfirmHost`; no lab controller is exported (L2-06)"; §17 gains "`requiresHuman` marks the agreeing button `data-agent-human`, so an agent step on it is refused".
- [ ] **Step 4: Run all gates** (DS lab + typecheck). Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add an awaitable confirm with requiresHuman and an overlay host`.

### Task 5: Framework-free `mount` and input kit (X-04, C7)

**Files:**
- Create: `$B/src/testing/{markup,schema,mount}.ts` (ports), `$B/src/testing/mount.test.ts`
- Modify: `$B/src/testing/input.ts` (re-sync at `64223f12`: `click`, `typeText`, `hover`, `drag`, `nativeKey`), `$B/src/testing/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`./testing`, `@experimental`):
  - `mount<O, S, A>(primitive: Primitive<O, S, A, unknown>, options: O, markup: string): Mounted<S, A>`
  - `interface Mounted<S, A> { container: HTMLElement; readonly state: S; api: A; part(slot: string, key?: string): HTMLElement | null; changes: { key: string; value: unknown; details: ChangeDetails }[]; announced: string[]; keys(...names: string[]): Promise<void>; typeText(text: string): Promise<void>; click(target: Element | string): Promise<void>; hover(target: Element | string): Promise<void>; drag(target: Element | string, to: { x: number; y: number }): Promise<void>; asAgent(run: () => unknown): Promise<void>; rerender(options: Partial<O>): void; unmount(): void }` — a string target is `'slot'` or `'slot:key'`.
  - `click`, `typeText`, `hover`, `drag`, `keys`, `nativeKey(el: HTMLInputElement, key: string): void`, `settle`.
  - internal `parseMarkup(markup: string): MarkupNode[]`, `slotSchema(primitive): Record<string, Record<string, PropKind>>`.

- [ ] **Step 1: Write the failing tests** in `mount.test.ts`: port `$U/test/{testing-kit,testing-settle,mount-announcements,mounted-open-focus}.test.ts` cases (mount, input and `nativeKey` cases; the `checkServer`/`checkDirection` cases of `testing-kit.test.ts` go to Task 6) for primitives we have (checkbox, tabs, slider, listbox, menu, radioGroup; titles upstream's; R292 skips in the port map), plus:
  - `mount wires a primitive without React`: `mount(tabs, { defaultValue: 'a' }, '<root><list><trigger value="a">A</trigger><trigger value="b">B</trigger></list></root>')`; `await m.keys('Tab', 'ArrowRight')` → `m.state.value === 'b'`, `m.changes[0].details.source === 'keyboard'`.
  - `asAgent reports the agent source`: a fresh mount with `defaultValue: 'a'`; `await m.asAgent(() => m.api.selection.set(['b']))` → `m.changes.at(-1)?.details.source === 'agent'` and `m.state.value === 'b'`.
  - `createAgent acts on a mounted tabs`: `createAgent().act({ steps: [{ ref: <tabs ref>, action: 'setValue', args: ['b'] }] })` → `m.state.value === 'b'`, `m.changes.at(-1)?.details.source === 'agent'`, exactly one `wds:agent-action` event.
  - `unmount removes the container and disconnects` (and the agent snapshot no longer lists it).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the ports per R307 (parts attach through the kernel instance part API, so the agent registry sees them). Markup tags are slot names (`root`, `list`, `trigger`…) or plain tags; attributes parse by the slot schema kinds (`boolean` → presence, `number` → `Number`, `list` → space-split).
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): port the framework-free mount and input testing kit`.

### Task 6: `checkServer`, `checkDirection` and their tables (X-05, X-02 part 1)

**Files:**
- Create: `$B/src/testing/{checkServer,checkDirection}.ts` (ports), `$B/src/testing/fixture.ts`, `$B/src/testing/checkServer.test.ts`, `$B/src/tests/fixtures.ts`, `$B/src/tests/serverTable.test.ts`, `$B/src/tests/directionTable.test.ts`, `$B/src/coverage.test.ts`, `$B/src/tests/coverageExemptions.ts` (fixtures and exemptions under `src/tests/`, which the build excludes)
- Modify: `$B/src/testing/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Task 5 `mount`, `parseMarkup`, `slotSchema`.
- Produces (`./testing`, `@experimental`): `checkServer<O, S, A, Slots>(primitive: Primitive<O, S, A, Slots>, options: O, markup: string): string` (returns HTML; throws one error listing every problem); `checkDirection<O, S, A, Slots>(primitive: Primitive<O, S, A, Slots>, options: O, markup: string): Promise<void>` (R330).
- Produces (`./testing`, `@experimental`, in `src/testing/fixture.ts`): `fixture<O, S, A, Slots>(primitive: Primitive<O, S, A, Slots>, options: O, markup: string, keys?: string[]): PrimitiveFixture` with `type PrimitiveFixture = { name: string; keys: string[]; server(): string; direction(): Promise<void>; mount(): Mounted<unknown, unknown> }` (R330).
- Produces (internal, `src/tests/fixtures.ts`): `export const FIXTURES: Record<string, PrimitiveFixture>`, keyed by the `.` export name, one entry for every primitive `.` exports; `keys` is `['ArrowRight','ArrowLeft','Home','End']` for a horizontal one, `[]` otherwise. Tasks 8 and 14 read it.
- `src/tests/coverageExemptions.ts`: `export const PRIMITIVE_EXEMPTIONS: Record<string, { check: 'pattern' | 'server' | 'direction' | 'agent'; why: string }[]>`.

- [ ] **Step 1: Write the failing tests.** `checkServer.test.ts`: port the `checkServer`/`checkDirection` cases of `$U/test/testing-kit.test.ts`, and `$U/test/{server-references,server-references-everywhere,server-kept-work,tabs-indicator-direction}.test.ts` for primitives we have (titles upstream's; skips in the port map). `serverTable.test.ts`: `it.each(Object.entries(FIXTURES))('%s renders on a server with no browser read', (_, f) => f.server())`. `directionTable.test.ts`: `it.each(Object.entries(FIXTURES).filter(([, f]) => f.keys.length))('%s mirrors its arrows right to left', (_, f) => f.direction())`. `coverage.test.ts` (mapping per R309): `every primitive has a checkPattern test, a fixture, keys or a "not horizontal" reason, and an agent key`; `every exemption is still needed (shrink-only)`.
- [ ] **Step 2: Run.** Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the ports and the fixtures (markup from each primitive's smallest existing test render). A primitive that fails a table row gets an exemption with a one-line `why` and a ledger row (R308); fixing it is out of scope unless the fix is one guard in our own file (R287).
- [ ] **Step 4: Run all gates.** Expected: green; the ledger lists every exemption.
- [ ] **Step 5: Commit** `test(behaviors): check every primitive on a server and in both directions`.

### Task 7: Lab coverage matrix (X-02 part 2)

**Files:**
- Create: `$L/coverage.test.ts`, `$L/coverageExemptions.ts`

**Interfaces:**
- Produces: `export const TWIN_EXEMPTIONS: Record<string, { check: 'look' | 'story' | 'analytics' | 'testid' | 'e2e'; why: string }[]>` keyed by lab folder name.

- [ ] **Step 1: Write the failing test** `$L/coverage.test.ts`: for every lab folder with an `index.ts` (excluding `lib`, `testing`, `primitives`): `lookParity` is called in one of its tests, it has a `.stories.tsx`, a test asserts a `data-analytics-id` lands, a test locates by `data-testid`, and a `.e2e.ts` exists — minus `TWIN_EXEMPTIONS`; and `every exemption is still needed (shrink-only)`.
- [ ] **Step 2: Run.** `cd packages/design-system && npx rstest run src/lab/coverage.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the scan (file reads only; it covers only lab folders with an `index.ts`, so `$L/FilterInput`, which has only `FilterInputMenu/`, is not a row) and the exemptions as measured today: every twin `e2e` (`why: 'L3-06, phase 4'`), Canvas `look`/`analytics`, Field/FormatDateTime/Toast `analytics`, OverflowTooltip `story`/`look`/`analytics`, each re-measured by the test.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `test(design-system): add the lab coverage matrix with shrink-only exemptions`.

### Task 8: `checkComponent`, tier 1 (L4-01)

**Files:**
- Create: `$B/src/testing/checkComponent.ts`, `$B/src/testing/checkComponent.test.tsx`
- Modify: `$B/src/testing/index.ts`

**Interfaces:**
- Consumes: `patternProblems` (existing), `collectNameWarnings`, `hasAccessibleName`, Task 6 `fixture`/`checkServer`/`checkDirection`.
- Produces (`./testing`, `@experimental`):
  - `type CheckName = 'pattern' | 'name' | 'testid' | 'analytics' | 'conventions' | 'server' | 'direction'`
  - `interface CheckProps { 'data-testid': string; 'data-analytics-id': string }`
  - `interface ComponentSpec { name: string; pattern?: Pattern; exempt?: readonly string[]; act?: PatternOptions['act']; primitive?: PrimitiveFixture }` (Task 6's `fixture(primitive, options, markup, keys?)`, R330)
  - `interface ComponentReport { ok: boolean; problems: { check: CheckName; message: string }[]; ran: CheckName[] }`
  - `checkComponent(render: (extra: CheckProps) => Element | Promise<Element>, spec: ComponentSpec): Promise<ComponentReport>` — `extra` is `{ 'data-testid': kebab(spec.name), 'data-analytics-id': `${kebab(spec.name)}-check` }`.
  - `formatReport(report: ComponentReport): string` (one line per check: `PASS|FAIL|SKIP <check>: …`).

- [ ] **Step 1: Write the failing tests** on a small hand-written `Rating` built from behaviors `radioGroup` parts in the test file:
  - `a good component passes every check it ran`: `report.ok === true`, `ran` is all seven with `spec.primitive` given.
  - `an unnamed control fails name`, `a root without the test id fails testid`, `a child test id not prefixed with the root's fails testid` (`rating--star-1` passes, `star-1` fails), `analytics on a wrapper div, not the radio, fails analytics`, `a dark: class and an inline color fail conventions`, `a pattern problem is reported, not thrown`, `without spec.primitive, server and direction are skipped`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** per R311. Analytics: the element carrying `data-analytics-id` is the pattern's interactive element (a role from `FOCUSABLE_ROLES`, a native control, or the APG container role for composites), else `analytics: data-analytics-id is on <tag> (wrapper), not on the control`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add checkComponent to the testing kit`.

### Task 9: `pnpm check:component`, tier 2 (L4-01)

**Files:**
- Create: `scripts/check-component.mjs`, `scripts/check-component.test.mjs`
- Modify: `package.json` (`"check:component": "node scripts/check-component.mjs"`, `test:harness` glob adds `scripts/check-component.test.mjs`)

**Interfaces:**
- Produces (exported for the test): `planFor(target: string, root: string): { pkgDir: string; pkgName: string; tests: string[]; steps: { name: 'checkComponent' | 'compiler:audit' | 'biome' | 'axe'; cmd: string[] | null; why?: string }[] }`; `formatSummary(results: { name: string; status: 'pass' | 'fail' | 'skip'; detail: string }[]): string`; the CLI exits 1 when any step fails or no test calls `checkComponent(`.

- [ ] **Step 1: Write the failing tests** (`node --test`): `planFor` on `packages/design-system/src/lab/Dialog/ConfirmHost.tsx` finds `@wallarm-org/design-system`, its sibling tests, `compiler:audit` present; on a file whose tests never call `checkComponent(` the plan's first step has `cmd: null, why: 'no test calls checkComponent'`; `axe` is always `{ cmd: null, why: 'axe runs from phase 4 (X-06)' }`; `formatSummary` prints one line per step and `check:component: 1 failed` on a failure.
- [ ] **Step 2: Run.** `pnpm test:harness`. Expected: FAIL.
- [ ] **Step 3: Implement** per R312 (`child_process.spawnSync`, `stdio: 'inherit'`).
- [ ] **Step 4: Run** `pnpm test:harness` and the behaviors gates. Expected: green. Smoke: `pnpm check:component packages/behaviors/src/testing/checkComponent.test.tsx` prints a summary with `PASS checkComponent`.
- [ ] **Step 5: Commit** `build: add pnpm check:component for a component's one-shot checks`.

### Task 10: Recipe moves out of Ark files, part 1: Field, ScrollArea, Tabs, Toast (K-recipes)

**Files:**
- Create: `$C/Field/classes.ts`, `$C/ScrollArea/classes.ts`, `$C/Toast/classes.ts`, each with `classes.test.ts`; `$C/Tabs/classes.test.ts`
- Modify: `$C/Field/Field.tsx` and the `$C/Field/Field*.tsx` parts whose classes the lab redrew (label, description, error, indicator, legend, action), `$C/ScrollArea/ScrollAreaScrollbar.tsx`, `$C/Tabs/classes.ts`, `$C/Tabs/TabsList/{TabsList,TabsListIndicator,TabsListScrollButton}.tsx`, `$C/Toast/Toast.tsx`; lab `$L/Field/{Field,FieldAction}.tsx`, `$L/ScrollArea/ScrollAreaScrollbar.tsx`, `$L/Tabs/{TabsList,TabsIndicator,TabsListScrollButton}.tsx`, `$L/Toast/{Toast,Toaster}.tsx`, `$L/README.md` (rows: Tabs scroll overflow, `fieldVariants`, Field parts)

**Interfaces:**
- Produces (internal names in `classes.ts`, exported): `fieldVariants`, plus the label/description/error/indicator/legend/action class strings the lab redrew, under the names the DS parts use (`fieldLabelClassNames`, …, read from the DS part files); `scrollAreaScrollbarVariants`, `scrollAreaScrollbarThumbVariants`; `tabsListVariants`, `tabsListIndicatorVariants`, `tabsScrollButtonVariants`, `tabsScrollGradientVariants`; `toastVariants`.

- [ ] **Step 1: Write the failing tests**: each `classes.test.ts` (R313) imports the recipe from `./classes` and asserts, per variant combination the DS renders, the exact class string copied from today's inline definition (`expect(fieldVariants({ … })).toBe('…')`).
- [ ] **Step 2: Run.** `cd packages/design-system && npx rstest run src/components/{Field,ScrollArea,Tabs,Toast}`. Expected: the new tests FAIL (module or export missing).
- [ ] **Step 3: Move** each recipe verbatim into `classes.ts`, import it back in the DS file; replace each lab copy with an import from `../../components/<X>/classes`; delete the README rows the imports resolve.
- [ ] **Step 4: Run all gates** (DS component tests of the four, lab, typecheck, `compiler:audit`). Expected: green; `lookParity` green for Field, ScrollArea, Tabs, SegmentedTabs, Toast.
- [ ] **Step 5: Commit** `refactor(design-system): move the field, scrollbar, tabs and toast recipes into classes.ts`.

### Task 11: Recipe moves, part 2: Dialog panel, Overlay backdrop, Tour, FilterCascade, and the Ark-free inline recipes

**Files:**
- Create: `$C/Dialog/classes.ts`, `$C/Overlay/classes.ts`, `$C/Tour/classes.ts`, `$C/FilterCascade/classes.ts`, `$C/Button/classes.ts`, `$C/Separator/classes.ts`, `$C/Kbd/classes.ts`, `$C/Skeleton/classes.ts`, `$C/Tag/classes.ts`, `$C/InputGroup/classes.ts`, each with `classes.test.ts`
- Modify: `$C/Dialog/{DialogContent,DialogPositioner}.tsx`, `$C/Overlay/Overlay.tsx` (the backdrop recipe is inline there; `DrawerOverlay` only wraps `<Overlay/>`), `$C/Tour/{TourBody,TourContent,TourMedia,TourFooter,TourSpotlight,TourPositioner}.tsx`, `$C/FilterCascade/{FilterCascadeContent,FilterCascadeItem,FilterCascadeLevel,FilterCascadeSection}.tsx`, `$C/Button/Button.tsx`, `$C/Separator/Separator.tsx`, `$C/Kbd/Kbd.tsx`, `$C/Skeleton/Skeleton.tsx`, `$C/Tag/Tag.tsx`, `$C/InputGroup/{InputGroup,InputGroupAddon}.tsx`; lab `$L/Dialog/DialogContent.tsx`, `$L/Tour/*` (where it copies), `$L/Select/{SelectLevelParts,SelectLevels,SelectSection,SelectCheckboxItem,SelectPositioner}.tsx`, `$L/ToggleGroup` (loader markup stays: not a recipe), `$L/README.md` (FilterCascade rows)

**Interfaces:**
- Produces: `dialogPositionerClassNames`, `dialogContentClassNames` (Dialog/classes); `overlayClassNames` (Overlay/classes, a verbatim move of `Overlay.tsx`'s `cn(...)` string, which `Overlay.tsx` then imports); `tour*Variants` (moved names); `filterCascadePanelClassNames`, `filterCascadeItemClassNames`, `filterCascadeEmptyClassNames`, `filterCascadeSkeletonClassNames`, `filterCascadeErrorClassNames`, `filterCascadeSectionClassNames`, `filterCascadePositionerClassNames`; `buttonVariants`, `separatorVariants`, `kbdVariants`, `skeletonVariants`, `tagVariants`, `inputGroupVariants` (moved from the component file), `inputGroupAddonVariants`.

- [ ] **Step 1: Write the failing tests** (R313), as Task 10.
- [ ] **Step 2: Run.** Expected: the new tests FAIL.
- [ ] **Step 3: Move** verbatim; `InputGroup/index.ts` keeps exporting `inputGroupVariants` from its new home; lab copies become imports; delete the resolved README rows (FilterCascade panel/row/empty, skeleton/error, group label, section/checkbox, positioner overrides).
- [ ] **Step 4: Run all gates** (DS tests of every touched component, lab, typecheck). Expected: green; `lookParity` green for Dialog, Drawer, Overlay, Tour, Select (levels), SearchModal.
- [ ] **Step 5: Commit** `refactor(design-system): move dialog, tour, filter cascade and inline recipes into classes.ts`.

### Task 12: `@wallarm-org/design-system/recipes` (K-recipes)

**Files:**
- Create: `$DS/src/recipes/index.ts`, `$DS/src/recipes/recipes.test.ts`, `$DS/src/recipes/__snapshots__/recipes.test.ts.snap`, `$DS/scripts/metadata/parse-recipes.ts`, `$DS/scripts/metadata/__tests__/parse-recipes.test.ts`
- Modify: `$DS/package.json` (`"./recipes"` before `"./*"`: `development` `./src/recipes/index.ts`, `types` `./dist/recipes/index.d.ts`, `import`/`require`/`default` `./dist/recipes/index.js`), `$DS/scripts/metadata/generate.ts` (`recipes[]`), `packages/mcp-core/src/schema.ts` (optional `recipes`), `$L/testing/arkReach.ts` → move to `$DS/src/testUtils/arkReach.ts` (re-export from the old path for the lab)

**Interfaces:**
- Produces (public, `@experimental` in JSDoc on each line): exactly these names (R314), each with a one-line JSDoc naming its visual role:

| Export | Kind | Source file | Source symbol |
| --- | --- | --- | --- |
| `surfaceClasses` | classes | `Popover/classes` | `popoverSurfaceClassNames` |
| `menuPanelClasses` | classes | `DropdownMenu/classes` | `dropdownMenuClassNames` |
| `menuItemRecipe` | recipe | `DropdownMenu/classes` | `dropdownMenuItemVariants` |
| `menuItemIndicatorClasses` | classes | `DropdownMenu/classes` | `dropdownMenuItemIndicatorClassName` |
| `menuGroupLabelRecipe` | recipe | `DropdownMenu/classes` | `dropdownMenuLabelVariants` |
| `buttonBaseRecipe` | recipe | `ButtonBase/classes` | `buttonBaseVariants` |
| `buttonRecipe` | recipe | `Button/classes` (Task 11) | `buttonVariants` |
| `inputRecipe` | recipe | `Input/classes` | `inputVariants` |
| `inputGroupRecipe` | recipe | `InputGroup/classes` (Task 11) | `inputGroupVariants` |
| `inputGroupAddonRecipe` | recipe | `InputGroup/classes` (Task 11) | `inputGroupAddonVariants` |
| `textareaPaddingRecipe` | recipe | `Textarea/classes` | `textareaPaddingVariants` |
| `textareaHeightRecipe` | recipe | `Textarea/classes` | `textareaHeightVariants` |
| `fieldRecipe` | recipe | `Field/classes` (Task 10) | `fieldVariants` |
| `field…Classes` (one per Field part string Task 10 moves) | classes | `Field/classes` (Task 10) | the matching `field…ClassNames` |
| `tooltipRecipe` | recipe | `Tooltip/classes` | `tooltipContentVariants` |
| `drawerPanelRecipe` | recipe | `Drawer/classes` | `drawerContentVariants` |
| `dialogPanelClasses` | classes | `Dialog/classes` (Task 11) | `dialogContentClassNames` |
| `backdropClasses` | classes | `Overlay/classes` (Task 11) | `overlayClassNames` |
| `scrollbarRecipe` | recipe | `ScrollArea/classes` (Task 10) | `scrollAreaScrollbarVariants` |
| `scrollbarThumbRecipe` | recipe | `ScrollArea/classes` (Task 10) | `scrollAreaScrollbarThumbVariants` |
| `separatorRecipe` | recipe | `Separator/classes` (Task 11) | `separatorVariants` |
| `kbdRecipe` | recipe | `Kbd/classes` (Task 11) | `kbdVariants` |
| `skeletonRecipe` | recipe | `Skeleton/classes` (Task 11) | `skeletonVariants` |
| `tagRecipe` | recipe | `Tag/classes` (Task 11) | `tagVariants` |
| `badgeRecipe` | recipe | `Badge/classes` | `badgeVariants` |
| `cardRecipe` | recipe | `Card/classes` | `cardVariants` |
| `tabsTriggerRecipe` | recipe | `Tabs/classes` | `tabsTriggerVariants` |
| `segmentedControlRecipe` | recipe | `SegmentedControl/classes` | `segmentedControlVariants` |
| `segmentedControlIndicatorClasses` | classes | `SegmentedControl/classes` | `segmentedControlIndicatorClassNames` |
| `segmentedControlItemClasses` | classes | `SegmentedControl/classes` | `segmentedControlItemClassNamesBase` |
| `treeRowRecipe` | recipe | `TreeView/classes` | `treeViewRowVariants` |
| `focusRingClasses` | classes | `src/recipes/index.ts` | new constant `'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary'`, a literal that also appears in `$C/**` (`focus.md`), so no `@source` change |
| `cn` | util | `utils/cn` | `cn` |
| `type VariantProps` | type | `class-variance-authority` | `VariantProps` |

Composition notes (JSDoc on the export): a textarea is `cn(inputRecipe(…), textareaPaddingRecipe(…), textareaHeightRecipe(…), '[scrollbar-width:thin]')`, as `Textarea.tsx` composes it; a dialog panel is `cn(drawerPanelRecipe(…), dialogPanelClasses)`, as `DialogContent.tsx` does.

- `parseRecipes(indexFile: string): RecipeMetadata[]` with `RecipeMetadata = { name: string; kind: 'recipe' | 'classes' | 'util'; role: string; variants: Record<string, string[]>; defaults: Record<string, string>; source: string; import: '@wallarm-org/design-system/recipes' }`.

- [ ] **Step 1: Write the failing tests.** `recipes.test.ts`: `no Ark or Zag is reachable from ./recipes` (`arkReach(['src/recipes/index.ts'])` is `[]`); `the export names are the public recipe API` (`expect(Object.keys(recipes).sort()).toMatchSnapshot()`, the header comment says renaming or removing a name is breaking and needs a migration); `every …Recipe export is a function and every …Classes export is a string`; `recipes return literal classes` (only names ending in `Recipe` or `Classes`: each recipe called with no args returns a string with no `${` (`textareaPaddingRecipe`'s base is `''`), each classes string is non-empty with no `${`); `focusRingClasses appears in a scanned component file`. `parse-recipes.test.ts`: `menuItemRecipe` has `variants.variant` `['default','brand','destructive']` and `kind: 'recipe'`; `surfaceClasses` has `kind: 'classes'`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the barrel (aliases only, plus the one constant), the export key, `parseRecipes` (ts-morph, as the other parsers), `recipes` in `components.json`, and the optional zod field.
- [ ] **Step 4: Run all gates**, plus `pnpm --filter @wallarm-org/design-system build && pnpm --filter @wallarm-org/design-system check:no-lab` (dist has `recipes/index.js`, still no lab) and `pnpm --filter @wallarm-org/mcp test:run`. Expected: green.
- [ ] **Step 5: Commit** `refactor(design-system): publish Ark-free visual recipes as ./recipes`.

### Task 13: Styles guideline `foundations/custom-components.md` (§7.3)

**Files:**
- Create: `$DS/src/guidelines/foundations/custom-components.md`
- Modify: `$DS/scripts/metadata/__tests__/` guideline tests only if a fixture count changes

**Interfaces:**
- Consumes: Task 12's names. Produces: guideline slug `custom-components` (kind `foundation`), read by MCP `get_guideline` and the skill's `styles.md`.

- [ ] **Step 1: Write the failing test** in the existing guidelines test file: `custom-components is a foundation under budget whose recipe names all exist` — parse the guideline, its word count ≤ 700, and every backticked `…Recipe`/`…Classes` name is a key of `$DS/src/recipes/index.ts`; and `custom-components has the four foundation sections` (H1 `Custom components`; `## What you use`, `## Rules`, `## Examples`, `## Reference`, which `parse-guidelines.ts:25` requires of every foundation).
- [ ] **Step 2: Run.** Expected: FAIL (no such guideline).
- [ ] **Step 3: Write** the guideline with frontmatter (`title: Custom components`, `description: Use when building a component DS doesn't ship, to style it like DS: setup, recipes by role, sizes, state attributes and contrast.`, `components: []` or the closest real names the parser accepts, `keywords`, `order`) and the layout `parse-guidelines.ts` requires: `# Custom components`; `## What you use`: Setup (3 imports; `tw-animate-css`; a library package ships `styles.css` with `@source "./"`; an MF remote takes classes from the host's stylesheet, so new classes need `@source inline(...)`; never build class names dynamically; import `@wallarm-org/behaviors/layer.css` first; `@source` for the DS dist) and the Recipes-by-role table (need → recipe → not; tokens point at the foundations under Reference); `## Rules`: sub-bullets for Sizes (24/28/32/36 = `small`/`inline-edit`/`medium`/`default`; menu panel `p-8 gap-1 min-w-128`, rows `px-8 py-6 rounded-6`; surface `p-12 rounded-12`), State attributes (`data-state`, `data-side`, `data-highlighted`, `data-disabled`, `data-invalid`/`aria-invalid`, `data-selected`, `data-placeholder`, `data-orientation`, `data-focus-visible`; `data-slot` is a CSS hook, tests use `data-testid`), Contrast (text 4.5:1, 3:1 large; edges, rings and state fills 3:1; a state reads on its own; jsdom can't measure, check in a browser) and Don'ts (no `dark:`, no inline styles but geometry, no copied recipes); `## Examples`: one `tsx` fence importing from `@wallarm-org/design-system/recipes`; `## Reference`: links to the six foundations (`color`, `focus`, `layering`, `radius-elevation`, `spacing`, `typography`).
- [ ] **Step 4: Run** `pnpm --filter @wallarm-org/design-system generate-metadata` (budget enforced) and the gates. Expected: green.
- [ ] **Step 5: Commit** `docs(design-system): add the custom-components styles guideline`.

### Task 14: Docs generator, `behaviors.json` and the part reference (K-docs, L3-01, C5 skeleton)

**Files:**
- Create: `$B/src/tests/docs/{model,partReference,render}.ts`, `$B/src/tests/docs/{model,partReference,render}.test.ts`, `$B/src/tests/docs/partDrift.test.ts`, `$B/scripts/docs.ts`
- Modify: `$B/package.json` (`build`: `rslib build && tsx scripts/docs.ts`; `docs:check`: `tsx scripts/docs.ts --check`), `$B/src/react/createParts.tsx` (internal `PARTS_INFO` symbol: `{ slot, displayName, dataSlot }[]`), `.gitignore` (`packages/behaviors/docs/`), primitive and behavior files whose header or Options TSDoc `--check` reports missing

**Interfaces:**
- Consumes: Task 6 `FIXTURES`, Task 5 `mount`; Task 1 schemas.
- Produces:
  - `interface PartRef { slot: string; component: string; dataSlot: string; role?: string; states: string[]; vars: string[] }`
  - `interface PrimitiveDoc { name: string; summary: string; stability: 'stable' | 'experimental'; example?: string; options: { name: string; kind?: PropKind; doc: string }[]; api: { name: string; doc: string }[]; reasons: string[]; parts: PartRef[]; agent?: { actions: string[]; closed: boolean; reveals: boolean; secret: boolean } }`
  - `interface BehaviorDoc { name: string; file: string; summary: string; exports: { name: string; kind: 'function' | 'const' | 'type' | 'interface' | 'class'; signature: string; doc: string; stability: 'stable' | 'experimental' }[] }`
  - `interface BehaviorsMetadata { version: string; primitives: PrimitiveDoc[]; behaviors: BehaviorDoc[]; guides: { topic: string; title: string; text: string }[]; schemas: { listData: object; menuData: object } }`
  - `buildMetadata(root: string): Promise<BehaviorsMetadata>`; `missingDocs(root: string): string[]` (primitive/behavior header TSDoc and primitive Options members); `partReference(primitiveFile: string, slot: string): Pick<PartRef, 'role' | 'states' | 'vars'>`; `renderLlms(meta): string`, `renderPrimitive(p: PrimitiveDoc): string`, `renderBehavior(b: BehaviorDoc): string`, `renderReadme(meta): string`.
  - Output: `docs/llms.txt`, `docs/README.md`, `docs/primitives/<name>.md`, `docs/behaviors/<name>.md`, `docs/guides/*.md` (copied in Task 15), `dist/metadata/behaviors.json`.

- [ ] **Step 1: Write the failing tests.** `model.test.ts`: `every primitive . exports has a doc with parts and options`; `listbox's item part names its role option and states` (`role: 'option'`, `states` ⊇ `['data-highlighted','data-selected','data-disabled']`); `stability comes from @stable/@experimental`. `render.test.ts`: `llms.txt stays under 30 000 bytes and links every page`; `each page stays under 15 000 bytes`; `README links the skill at ../skills/wallarm-ui/SKILL.md`. `partReference.test.ts`: `a spread kernel helper's attributes are followed one level` (overlay content: `data-state`, `--layer-index`). `partDrift.test.ts`: `it.each(Object.entries(FIXTURES))('%s shows only the data attributes and variables its part reference names', …)` — `f.mount()`, press the fixture's `keys` plus `Tab`/`Enter`, collect each `[data-slot]` element's `data-*` and `--*` (from `style`), and expect each in that slot's `PartRef`. `missingDocs` returns `[]` for today's tree after Step 3's TSDoc fixes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with `typescript` (`ts.createProgram` on `src/index.ts`, `src/react/index.ts`; `checker.getExportsOfModule`, `getDocumentationComment`, `getJSDocTags`) and runtime `import()` of the entries via tsx (primitives are the exports with `config` and `create`). Fill missing header/Options TSDoc found by `--check`. Pages render tables as lists (UI SDK's page skeleton: summary, import line, parts with states and vars, options, api, reasons, agent, example). Port header on `render.ts` (skeleton after `apps/docs/lib/page-markdown.ts`, C5) with a NOTICES line.
- [ ] **Step 4: Run all gates** plus `pnpm --filter @wallarm-org/behaviors docs:check` and `build`. Expected: green; `docs/llms.txt` size printed.
- [ ] **Step 5: Commit** `refactor(behaviors): generate docs, llms.txt and behaviors.json with a part reference`.

### Task 15: Hand-written guides (X-16, C5)

**Files:**
- Create: `$B/guides/{define-a-primitive,compose-behaviors,build-a-component,customize-a-behavior,overlays-from-other-code,platform,text,number,testing,forms,controllers,agents}.md`, `$B/src/tests/docs/snippets.test.ts`
- Modify: `$B/src/conventions.test.ts` (`noticesProblems` per R328, first), `$B/scripts/docs.ts` (copy guides, list them in llms.txt and `guides[]`), `$B/package.json` (`files` adds nothing: guides ship inside `docs/`)

**Interfaces:**
- Consumes: Tasks 0–8 APIs (every guide snippet uses them), Task 14 render. Produces: guide topics = file basenames (MCP `get_behaviors_guide(topic)`).

- [ ] **Step 1: Write the failing tests.** First, in `conventions.test.ts` (R328, before any non-TS port): its temp-root unit tests gain `a guides/x.md listed in NOTICES with an HTML-comment header passes`, `a guides/x.md listed in NOTICES without the header fails (no header)`, `a .css port with a CSS-comment header passes`, and `an unlisted skills/**/*.md with a header is reported unlisted`. Then `snippets.test.ts` (R319): every fenced `ts`/`tsx` block of `guides/*.md` compiles with `tsc --noEmit --strict` against `paths` → `src`; `build-a-component.md` ends with a `checkComponent` call, a `data-testid` cascade and a `data-analytics-id` pass-through; every guide is ≤ 15 000 bytes.
- [ ] **Step 2: Run.** Expected: FAIL (no guides).
- [ ] **Step 3: Extend** `noticesProblems` (R328): `.md`/`.css` tokens (`src/`, `guides/`, `skills/` prefixes), scan the three roots, accept the wrapped header forms. **Write** the guides: `define-a-primitive` (`definePrimitive`, the triad, `createChange` with reasons, slots `attrs/press/on/bind`, `agent: { actions }`); `compose-behaviors` (roving focus, selection, layers, presence on one primitive); `build-a-component` (spec before code, after UI SDK's create-component checklist; primitive → `createParts` → recipes → `checkComponent`); `customize-a-behavior` and `overlays-from-other-code` (`bindPersistentLayer`) from C5's upstream pages; `platform` (shortcuts, `formatShortcut`, modality); `text`, `number` (parsers and formatters); `testing` (`mount`, input kit, `checkPattern`, `checkServer`, `checkDirection`, `checkComponent`, the mutation check, jsdom stubs); `forms` (field, `formControl`, `nativeField`); `controllers` (`createController`, `open()`, `confirm`); `agents` (the bridge, marks, `wds:agent-action`, `isAgentEvent`). Adapted guides carry the port header as an HTML comment and a NOTICES line.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `docs(behaviors): add the define, compose and build-a-component guides`.

### Task 16: The `wallarm-ui` skill and its discovery (K-docs, X-16, L4-06, C6)

**Files:**
- Create: `$B/skills/wallarm-ui/SKILL.md`, `$B/skills/wallarm-ui/references/{build-from-ds,create-component,styles,agent-ready,testing,patterns,report-a-bug}.md`, `skills.sh.json` (repo root: `{ "paths": ["./packages/behaviors/skills"] }`), `.claude/skills/wallarm-ui` (symlink → `../../packages/behaviors/skills/wallarm-ui`), `$B/CLAUDE.md`, `$B/src/tests/skill.test.ts`
- Modify: `CLAUDE.md` (skills table row), `$B/README.md` (consumer setup and the AGENTS.md snippet), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Task 12 names, Task 13 slug, Tasks 14–15 doc paths. Produces: `skills/wallarm-ui/**` (shipped by `files`, required by Task 20's manifest), the skill name `wallarm-ui`.

- [ ] **Step 1: Write the failing test** `skill.test.ts`: `SKILL.md has name wallarm-ui and a "Use when" description`; `every reference SKILL.md links exists, and SKILL.md links every reference`; `every relative or node_modules/@wallarm-org/behaviors/docs link resolves to a guide or a generated page name` (the generated names from `buildMetadata`); `every name imported from @wallarm-org/behaviors(/react|/testing|/agent) in a code block is a runtime export of that entry`; `every name imported from @wallarm-org/design-system/recipes is a key of $DS/src/recipes/index.ts` (file read); `the .claude/skills symlink points at the package skill`; `styles.md names the offline guideline path, and it resolves after a DS build` (`node_modules/@wallarm-org/design-system/dist/guidelines/foundations/custom-components.md`, checked against `$DS/dist/guidelines/foundations/custom-components.md`; skipped with a message when `$DS/dist` is absent).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Write** the skill from upstream's HEAD text (`$U/skills/ui-sdk/**`, ported and adapted; port header as an HTML comment, NOTICES line), per the docs-skill recon §4.1 outline: what it is; Read first (`node_modules/@wallarm-org/behaviors/docs/llms.txt`, the DS MCP for DS components, never `dist/*.js`, in this repo read `src` TSDoc and `guides/`); Pick your path (1 build from DS, 2 build on behaviors + recipes, then 3 agent-ready, 4 test); Rules (triad and `(value, details)`, name every control, test-id cascade, the 5-line analytics digest, no hand-written `role` where a primitive ships one, tokens and `cn`, React Compiler rules); When done (typecheck, tests incl. `checkComponent` and the agent test, mutation check, report commands and exit codes). `build-from-ds.md` delegates props to the MCP and includes the step that wires `@wallarm-org/mcp` (`.mcp.json` entry with key `@wallarm-org/mcp`). `styles.md` gives the offline path `node_modules/@wallarm-org/design-system/dist/guidelines/foundations/custom-components.md` next to the MCP route (`get_guideline('custom-components')`), since an agent without the MCP can't reach the slug. `report-a-bug.md` targets R320. `$B/CLAUDE.md`: port header and NOTICES upkeep, layer rule, gates, docs generator, skill location. CLAUDE.md row (the table is `Command | Description`, slash commands): `| /wallarm-ui | Build a component DS lacks on @wallarm-org/behaviors + DS recipes, make it agent-ready and check it (shipped skill, packages/behaviors/skills) |`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `docs(behaviors): add the wallarm-ui skill, its manifest and repo discovery`.

### Task 17: MCP tools for primitives, guides, recipes and `check_component` (§7.4, L4-04 part)

**Files:**
- Create: `packages/mcp/src/behaviors.ts` (resolver), `packages/mcp/src/tools/{search-primitive,get-primitive,behaviors-guide,get-recipe,check-component}.ts`, `packages/mcp/src/__tests__/behaviors.test.ts`, `packages/mcp/src/__tests__/fixtures/behaviors.json`
- Modify: `packages/mcp/src/index.ts` (register five tools, a `ds://behaviors` resource holding the index: primitive names with summaries, guide topics and the two schema names, read from `behaviors.json`; the instructions sentence), `packages/mcp/src/tools/guidelines.ts` (`buildInstructions` sentence), `packages/mcp/rslib.config.ts` (copy `../behaviors/dist/metadata/behaviors.json` to `metadata/`), `packages/mcp/package.json` (devDependency `@wallarm-org/behaviors: workspace:*`), `packages/mcp-core/src/{schema,index}.ts` (`behaviorsMetadataSchema`, types)

**Interfaces:**
- Consumes: Task 14 `BehaviorsMetadata`, Task 12 `recipes[]`, Task 8 names.
- Produces: `loadBehaviors(args?: string[]): Promise<{ metadata: BehaviorsMetadata; source: MetadataSource } | null>`; tools `search_primitive({ query })`, `get_primitive({ name, section?: 'parts' | 'options' | 'api' | 'agent' | 'example' | 'schema' })` (`name: 'list-data' | 'menu-data'` with `section: 'schema'` returns `metadata.schemas.listData` / `menuData` as JSON, R302; `search_primitive` lists both names), `get_behaviors_guide({ topic?, page? })` (no topic lists topics: guides plus `skill`, `skill/<reference>`), `get_recipe({ name? })` (no name lists recipes by role), `check_component({ path, repo: 'consumer' | 'design-system' })` returning the checklist, a `checkComponent` test snippet for the path's component, and `pnpm check:component <path>` (design-system) or `npx rstest run <test>` (consumer). Instructions sentence: "For a component the DS lacks, build it with @wallarm-org/behaviors and DS recipes: read get_behaviors_guide (the wallarm-ui skill), get_primitive and get_recipe, and verify with check_component."

- [ ] **Step 1: Write the failing tests** in `behaviors.test.ts`: each tool on the fixture (`get_primitive listbox parts lists option states`, `get_recipe menuItemRecipe lists its variants`, `check_component names the command for each repo and spawns nothing`, `search_primitive finds tabs from "tab list"`, `get_primitive menu-data schema returns MENU_DATA_SCHEMA with its $id`); Review Focus 4, `primitive tools answer from the bundled snapshot when behaviors isn't installed`: a temp cwd with only DS metadata → `loadBehaviors` returns the bundled snapshot with `source.kind === 'bundled'`, `get_primitive` text ends with the bundled-source line, and server start still registers `search_component`; `budget.test.ts` gains the five tools under the per-response limit, the `menu-data` schema response included.
- [ ] **Step 2: Run.** `pnpm --filter @wallarm-org/mcp test:run`. Expected: FAIL.
- [ ] **Step 3: Implement** (R321), following `metadata.ts`' resolution order and `paginate`.
- [ ] **Step 4: Run** the MCP gates (`test:run`, `typecheck`, `build`) and the behaviors gates. Expected: green.
- [ ] **Step 5: Commit** `refactor(mcp): serve behaviors primitives, guides, recipes and the component checklist`.

### Task 18: Repo rules for new components and the G5 plumbing (§7.4 discovery, §9a)

**Files:**
- Modify: `.claude/rules/component-development.md`, `.claude/skills/new-component/SKILL.md` (Step 0 branch), `.claude/agents/component-architect.md` (Pattern 4 → "Primitive source"; the rule at :327), `.claude/agents/design-system.md` (:9, :19, :201), `$DS/docs/adding-components.md` (Step 5, :463 row), `$DS/scripts/check-no-lab.ts` (R322; imports `noLabProblems` and keeps the CLI body), `$DS/scripts/noLabProblems.ts` (create, pure), `$DS/scripts/check-no-lab.test.ts` (create), `packages/claude-design/src/bundle/rslib-build.ts` (alias; export a pure `aliasMap(runtimeDir)` that `runtimeAliases()` uses), `packages/claude-design/src/bundle/react18-shim.test.ts`, `$B/README.md` (Module Federation section; release order), `RELEASE.md` (release order), `$L/README.md` (one line: the agent guide is the `wallarm-ui` skill; the "inputs for the v1.5 agent guide" sentence goes)

**Interfaces:**
- Produces: `noLabProblems(dist: string, pkg: { dependencies?: Record<string, string> }): string[]` exported from `$DS/scripts/noLabProblems.ts` (`check-no-lab.ts` runs at top level and calls `process.exit`, so the test must not import it); `aliasMap(runtimeDir: string): Record<string, string>` exported from `rslib-build.ts`; messages `dist/lab exists`, `<file> imports lab code`, `<file> imports @wallarm-org/behaviors, which is not in dependencies (publish it first, see packages/behaviors/README.md)`.
- The rule text (exact, §9a): "New DS components are built on `@wallarm-org/behaviors` and DS recipes once behaviors is published (see `packages/behaviors/README.md` → Publish checklist); until then they stay on Ark. Existing DS components stay on Ark until the swap; don't migrate them piecemeal. A component built outside `src/components` (the lab or a consumer repo) uses behaviors and recipes now, following the `wallarm-ui` skill."

- [ ] **Step 1: Write the failing tests.** `check-no-lab.test.ts` (imports `./noLabProblems`): the three messages from temp dist trees; a dist importing behaviors passes when `dependencies` has it. `react18-shim.test.ts`: `react/compiler-runtime resolves to react-compiler-runtime in the canvas build` (`aliasMap(dir)['react/compiler-runtime$'] === require.resolve('react-compiler-runtime')`; the existing `'react-compiler-runtime$'` key stays).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the narrowing and the alias; edit the rules, skill, agents and docs with the exact rule text (each file links `packages/behaviors/skills/wallarm-ui/SKILL.md`); README MF section: behaviors joins the same `sharedDesignSystem` version group as DS, and its realm records (`wds.*@1`) keep two copies consistent; release order: behaviors is on npm before any DS release that imports it, then DS moves it to `dependencies`.
- [ ] **Step 4: Run** DS build + `check:no-lab`, `pnpm --filter @wallarm-org/claude-design test:run`, `pnpm test:harness`, behaviors gates. Expected: green.
- [ ] **Step 5: Commit** `docs: point new components at behaviors and recipes once published`.

### Task 19: Development code out of production builds (C2)

**Files:**
- Create: `$B/src/kernel/devStub.ts`, `$B/src/kernel/devStub.test.ts`, `$B/src/kernel/closest.ts` (`closest` moved out of `dev.ts`), `packages/configs/publishing/rewrite-imports.ts` (side-effect free), `packages/configs/publishing/rewrite-imports.test.mjs`
- Modify: `$B/package.json` (`imports`, devDependency `@rsbuild/core: catalog:`), every `$B/src/**` import of `kernel/dev` (→ `#dev`), `$B/src/layers.test.ts` (`#dev` → `kernel/dev.ts`), `$B/src/kernel/dev.ts` (header comment), `$B/rstest.config.ts` and `$DS/rstest.config.ts` (only if Step 2 shows `#dev` resolving to the stub), `packages/configs/publishing/prepare-publish.ts` (imports `rewriteImports`; it calls `prepareForPublish()` at module top level on `process.cwd()`, so tests never import it), every importer of `closest` (→ `kernel/closest.ts`, imported directly, not through `#dev`), `$B/scripts/checkPacked.ts` (leak check)

**Interfaces:**
- Produces: `devStub.ts` with exactly `dev.ts`'s runtime export names (minus `closest`, now in `kernel/closest.ts`), `DEV: boolean = false`, every function a no-op (`devError` returns `new Error(message)`), plus `export type { DevCode, DevChange } from './dev';` (type-only, no runtime pull); `rewriteImports(imports: Record<string, unknown>): Record<string, unknown>` in `rewrite-imports.ts`; `checkPacked` prints `check:packed: no dev code in production bundles`.

- [ ] **Step 1: Write the failing tests.** `devStub.test.ts`: `the stub has dev's export names`; `DEV is true under rstest` (import from `#dev`); `listDataProblems names the closest type with the stub` (with `#dev` mocked to the stub, `items[0].type "seperator"` still names `separator`). `rewrite-imports.test.mjs` (Node 24 strips types; imports only `./rewrite-imports.ts`; the existing `test:harness` glob covers `*.test.mjs` there): `rewriteImports maps ./src/kernel/dev.ts to ./dist/kernel/dev.js under each condition`. Layers test: `#dev resolves to kernel/dev.ts`.
- [ ] **Step 2: Run.** Expected: FAIL; if `DEV is true under rstest` fails after the switch, add `resolve: { conditionNames: ['development', '...'] }` to both rstest configs.
- [ ] **Step 3: Implement** R323; the leak check bundles a page importing every runtime export of `.`, `./react`, `./agent` from the extracted tarball with Rsbuild `mode: 'production'` and greps the output for `__WDS__`, `wds.devtools.history@1`, `console.warn`. Note C2 in the dev.ts NOTICES line (`fixes from 64223f12: 64223f12`).
- [ ] **Step 4: Run all gates** plus `pnpm --filter @wallarm-org/behaviors check:packed` and the DS lab. Expected: green; storybook:lab not run (DEV path covered by the DS lab tests).
- [ ] **Step 5: Commit** `build(behaviors): keep development checks out of production bundles via #dev`.

### Task 20: Publishable package: `layer.css`, side effects and the packed checks (K-pub, C3, C4)

**Files:**
- Create: `$B/src/layer.css`, `$B/src/layer.test.ts`, `$B/src/tests/sideEffects.test.ts`, `$B/scripts/fixtures/consumer-primitive.ts`
- Modify: `$B/src/behaviors/modal.ts` (export `guardRule`), `$B/src/index.ts`, `$B/rslib.config.ts` (`output.copy` `src/layer.css` → `layer.css`), `$B/package.json` (`"./layer.css": { "development": "./src/layer.css", "default": "./dist/layer.css" }`; `sideEffects` per R324), `$B/src/tests/packedManifest.ts` + test, `$B/scripts/checkPacked.ts`, `$B/README.md` (checklist items resolved here ticked)

**Interfaces:**
- Produces: `guardRule: string` (`.`, `@experimental`); `PackedManifest` gains `dependencies?`, `peerDependencies?`; `manifestProblems` adds `missing file: docs/llms.txt`, `missing file: docs/README.md`, `missing file: skills/wallarm-ui/SKILL.md`, `missing file: dist/layer.css`, `dependency <name>: <spec> is a workspace or catalog spec`.

- [ ] **Step 1: Write the failing tests.** `layer.test.ts`: `layer.css declares the layer first and holds guardRule` (first statement `@layer wds-behaviors;`, contains `guardRule` verbatim). `sideEffects.test.ts` (R324): `every module-level statement is a declaration, an import or export, or a realm install`. `packedManifest.test.ts`: each new message. Review Focus 5 lives in `checkPacked`: the fixture `consumer-primitive.ts` is consumer code: it imports only `@wallarm-org/behaviors` and `@wallarm-org/behaviors/react`, defines a primitive with `definePrimitive`, renders it with `createParts`, exports both; its unit test `the fixture defines a primitive and its parts` (in `packedManifest.test.ts`) imports the fixture and renders it with RTL, the two specifiers resolving by package self-reference (`development` → `src` under rstest).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**: `layer.css` (UI SDK's shape with our layer name and our guard rule, port header as a CSS comment, NOTICES line); `checkPacked` adds `exactOptionalPropertyTypes: true` to both modes, a third `declaration` run (`emitDeclarationOnly`, `outDir` temp, over the fixture under `node16`), and the manifest checks. Every exports-key pass (the tsc `index.ts` in both modes, the declaration run and the Node import) uses `keys.filter(k => !k.endsWith('.css'))`: `layer.css` has no declarations, so `import * as` it would fail TS2307; the CSS is checked by the manifest only (`missing file: dist/layer.css`). If self-reference doesn't resolve under rstest, add `resolve.alias` for `@wallarm-org/behaviors` and `@wallarm-org/behaviors/react` → `src` in `$B/rstest.config.ts`. The fixture is outside `tsconfig` `include: ["src"]`; `checkPacked`'s consumer runs typecheck it against the tarball.
- [ ] **Step 4: Run all gates** plus `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:packed`. Expected: `check:packed: 4 exports keys clean (bundler, node16, declaration); layer.css shipped` and the leak line.
- [ ] **Step 5: Commit** `build(behaviors): ship layer.css and check the packed package like a strict consumer`.

### Task 21: Phase exit: a component from the skill alone in a scratch consumer (§8)

**Files:**
- Create: `$B/scripts/scratchConsumer.ts`
- Modify: the ledger (the run), `$B/skills/wallarm-ui/**` and `$B/guides/**` only for gaps the run finds (each a ledger row)

**Interfaces:**
- Consumes: everything above. Produces: `pnpm --filter @wallarm-org/behaviors scratch-consumer <dir>` (script `scratch-consumer`): builds and packs behaviors (via `check:packed`'s pack steps) and DS (`pnpm --filter @wallarm-org/design-system build`, then `pnpm exec prepare-publish` → `pnpm pack` → `pnpm exec restore-package` in `try`/`finally`, as `checkPacked` does, so the tarball's `development` conditions don't point at unshipped `./src/*`), creates `<dir>` with `package.json` (the two tarballs) and links, listed explicitly: `checkPacked`'s `PEERS` (React 19 and the rest), `class-variance-authority`, `clsx`, `tailwind-merge` from `packages/design-system/node_modules`, and the test tools `@rstest/core`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `tailwindcss`, `tw-animate-css` from the repo's `node_modules`; a strict `tsconfig.json`, an `rstest.config.ts` (jsdom) and an empty `src/` (no `src/styles.css`: writing it is part of what the skill must teach).

- [ ] **Step 1: Write the failing check.** `<dir>/src/Rating.test.tsx` is absent, so `npx rstest run` in `<dir>` finds no tests: FAIL (exit 1).
- [ ] **Step 2: Create the app.** `pnpm --filter @wallarm-org/behaviors scratch-consumer /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/exit-app`. Expected: the app typechecks empty (`npx tsc --noEmit`), and `node -e "import('@wallarm-org/design-system/recipes')"` in `<dir>` exits 0.
- [ ] **Step 3: Dispatch a fresh agent** (no conversation context) with exactly: "In `<dir>`, build a `Rating` component (R327: 5 stars, radio-group pattern, `value`/`defaultValue`/`onValueChange(value, details)`, DS look) and its test. Follow `node_modules/@wallarm-org/behaviors/skills/wallarm-ui/SKILL.md`. Read only files under `<dir>` (including its `node_modules`). Finish when `npx tsc --noEmit` and `npx rstest run` pass and the test calls `checkComponent` from `@wallarm-org/behaviors/testing` with `spec.primitive` set. Report every place the skill or docs left you guessing."
- [ ] **Step 4: Verify.** In `<dir>`: `npx tsc --noEmit` exits 0; `npx rstest run` exits 0; the test's `formatReport` output shows `PASS` for all seven checks; the component imports a recipe from `@wallarm-org/design-system/recipes` and no class string it copied; the agent wrote `src/styles.css` with `@source` for the DS dist and imported `@wallarm-org/behaviors/layer.css` first. Record the agent's guess list in the ledger; fix each skill or guide gap and re-run Step 3 with a new agent until the guess list names no missing fact. Then `pnpm --filter @wallarm-org/behaviors check:packed` green (the §8 packed-consumer exit).
- [ ] **Step 5: Commit** `docs(behaviors): close the skill gaps the scratch-consumer run found` (with `scripts/scratchConsumer.ts` and the ledger).
