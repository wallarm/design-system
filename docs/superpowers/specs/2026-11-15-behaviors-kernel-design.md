# Behaviors kernel — design spec

- **Package:** new `packages/behaviors` → `@wallarm-org/behaviors` (working name).
- **Prior art studied:** [vercel-labs/ui](https://github.com/vercel-labs/ui) ("UI SDK", `0.1.0-beta.2`, studied at commit `220c1a0`). Full per-subsystem study: kept out of the repo; findings that matter are folded in below.
- **Related:** `packages/design-system/src/zagLockstep.test.ts`, `src/utils/syncLayerZIndex.ts`, `src/lib/portal/*`, `src/hooks/useArrowNav.ts`, `docs/test-id-pattern.md`, `docs/metrics/contract.md`, `packages/mcp`, `packages/configs/publishing/releaserc.mjs`.

## 1. Intent

Agents in product repos must be able to build a component the DS does not have yet, **in exactly the DS shape**, so the DS can later take it over without a rewrite. Today the DS behaviors live inside Zag.js (47 of 120 components, via Ark UI) and react-aria (dates); an agent outside the DS has nothing to build on except copying Ark.

We also want out of Zag's ceilings. Concrete pains:

1. **Layers** — Zag keeps the layer stack, focus trap and scroll lock as module singletons; stacking/nesting bugs, and a second Zag copy silently breaks nested overlays (`zagLockstep.test.ts`).
2. **Nested Select** — a Select whose options open sub-levels like `DropdownMenuTriggerItem` was impossible.
3. **Dates** — had to come from react-aria.

So we build **our own behaviors kernel**: a `definePrimitive` + slots model (after UI SDK) plus behaviors (roving focus, selection, layers, …). DS components get rebuilt on it over time; agents get it as a public package plus guidance and a mechanical gate.

## 2. Goals, non-goals, anti-goals

**Goals**
- G1. One component shape for DS and agent-built components: state + api + slots, with `data-slot`, roles, focus, test-id cascade and `cn()` styling enforced by the kernel, not by discipline.
- G2. Zag, Ark and react-aria never appear in the public API or `.d.ts` of the new package (or of DS components once migrated).
- G3. Behaviors we own end to end, so the three pains above become solvable.
- G4. An agent in a product repo can import the package, read the shipped guide, build a component and prove it with a gate (§8).

**Non-goals**
- Vue/Svelte/Solid/Web Components — React only.
- WebMCP / `createAgent`, observe/history, devtools, SSR hydration tricks beyond "attrs are pure".
- A big-bang migration of the 47 Zag components.

**Anti-goals** (failure even if it works)
- Zag (or UI SDK) types leaking through our types.
- A second/third runtime layer stack that fights the existing one (nested overlays breaking during migration).
- A kernel that fights React Compiler (reads mutable store in render, hooks in loops).
- Silent a11y regressions while replacing Zag — hence the pattern checker comes first.

## 3. Constraints

- React 19, TypeScript strict, React Compiler on everywhere (Rules of React; no `ref.current` in render). The kernel must also work **without** the Compiler — product repos may not have it.
- Metrics contract (`docs/metrics/contract.md`): consumer props land on the real interactive node, consumer handler runs first and its `preventDefault` cancels built-in behavior; no blanket `stopPropagation`.
- Test-id cascade (`docs/test-id-pattern.md`): no derived `data-testid` when the root got none.
- Ark/Zag overlays keep working unchanged while the new layer stack exists next to them.
- Browser minimum is **unknown** — nothing may require the Popover API / top layer for now (§6.4).
- Breaking changes to DS components ship migrator migrations (CLAUDE.md).

## 4. Approaches

| | Approach | Trade-off | Outcome |
|---|---|---|---|
| A | **Own kernel after UI SDK** (`definePrimitive` + slots + own behaviors) | Most work; we own a11y/keyboard correctness | **Chosen.** Only option where the kernel enforces the DS shape (G1) and ceilings are ours to lift (G3) |
| B | Hooks-only behaviors (react-aria style, prop getters, no kernel) | Simpler, close to `useArrowNav` | Rejected: no enforced shape — every agent composes differently, defeats "take it into DS later" |
| C | Our names over Zag (facade) | Cheap | Rejected: the pains are in Zag's models, not its API |
| D | Depend on / fork `@ui-sdk/core` | Ready behaviors | Rejected: beta, its own global layer stack (`ui-sdk.layers@2`) would be a third stack, its types would leak, its React adapter breaks React Compiler, ~80% of the code serves 5 frameworks/SSR/WebMCP |

**What we take from UI SDK:** the primitive model (rewritten), selected pure algorithm files (ported), the layer-stack design (rewritten), the APG pattern checker (ported). The React adapter is ours.

## 5. Package

- `packages/behaviors` → `@wallarm-org/behaviors`, ESM, built with Rslib like `packages/mcp-core`/`migrator`, released by semantic-release through `packages/configs/publishing/releaserc.mjs` like `mcp`/`migrator`.
- **Private in v1** (builder-check call). Nothing outside the monorepo consumes it until the agent guide and gate exist (v1.5), so in v1 it is `"private": true` and the DS does not depend on it yet (the pilot is local, §9) — no release plumbing, no versions, no effect on DS semver. Publishing starts in v1.5. Why not `0.x`: semantic-release has no 0.x semantics (first release is 1.0.0, breaking = major) and the current `releaserc.mjs` has no path filter, so a breaking behaviors commit would also cut a DS major and `pr-title.yml` would demand a migration.
- **Release rules at publish time (v1.5):** own `tagFormat` (`behaviors-v${version}`) like `mcp`; behaviors commits use scope `behaviors`, and the DS release config ignores that scope so it never bumps the DS. Whether behaviors breaking changes need migrator migrations is decided then (open question 5).
- Subpaths: `.` (framework-agnostic kernel + behaviors + collections + text, no React), `./react` (React adapter: `createParts`, `usePrimitive`, `useSlotState`, `Slot`, merge helpers), `./testing` (pattern checker + helpers), `./guidelines` (agent guide markdown, shipped in the tarball so it matches the installed version).
- `@wallarm-org/design-system` depends on it with a `^` range; product repos may also depend on it directly.
- **Single-copy safety:** shared runtime state (the layer stack, later the shortcut registry) lives in `globalThis[Symbol.for('wds.layers@1')]`. The key is a **protocol** version, not a package version — two copies with the same protocol share one stack (the reason UI SDK keys by protocol). A lockstep test (like `zagLockstep.test.ts`) asserts one resolved version inside this monorepo.
- Runtime deps: `@floating-ui/dom` for positioning (already transitive via Zag). Nothing else in v1.
- Upstream sync is manual (diff the ported files occasionally); no automation.

## 6. Design

### 6.1 Kernel (`src/kernel`) — rewritten after UI SDK `foundation/kernel`

- `definePrimitive({ name, options, state, sync, controlled, api, slots })` → a primitive factory. Instance = store (`get/set/subscribe`) + api + parts.
- **Options schema** with kinds `string | number | boolean | value | callback | id | key` (from UI SDK; `list/action` only if a pilot needs them).
- **`createChange(ctx)`** → `change(key, value, { reason, event })`: calls `on<Key>Change(value, details)` first; writes the store only if the key is uncontrolled and the callback didn't `cancel()`. Callback shape is `onValueChange(value, details)` everywhere (not Ark's `{ value }` object).
- **Slots** (`slot<Props, State>({...})`): pure `present`, `attrs`, `state` (render-safe); client-only `press`, `on`, `bind(el) → cleanup`; declared `role`, `focus` (`roving | tab-stop | active-descendant | native | none`), `keys`. A focusable/activating role without `focus`/`press`/`keys` is a type error (role-typed slots).
- **`data-slot` is produced by the kernel**: root = primitive `name`, part = `name-slot`. Primitive `name` = the kebab component name; slot names = our test-id suffixes (`trigger`, `item`, …). Dev check: a slot's `attrs` may not override `data-slot`.
- **Dev checks** behind a `development` export condition with a no-op fallback. Builder must confirm Rslib and consumer bundlers resolve the condition (if not, use `process.env.NODE_ENV`).
- Dropped from UI SDK: `follow/view/preview`, `asleep`, `features`, `agent`, devtools, `live/commits` unless a pilot needs them.

### 6.2 React adapter (`src/react`) — ours

UI SDK's adapter (`packages/react/src/use-primitive.tsx`) is unusable here: reads mutable store in render without `useSyncExternalStore`, mutates in render (`instance.part(...)`, `takeOwnId`), `useId` in a loop.

- `usePrimitive(primitive, props)` → `{ api, instance }`; `usePart(handle, slot, props)`; `createParts(primitive, { root: 'div', item: 'button', ... })` → typed React components.
- **State via `useSyncExternalStore` with per-part selectors** — moving a highlight must not re-render every row.
- Controlled values computed purely in render as `{ ...store, ...sync(props) }`; `setOptions` in `useLayoutEffect`.
- Element registration in ref callbacks with cleanup, never in render. Initial roving stop computed from data on the root, not "first to render".
- **Conventions built in:**
  - `className` is a plain pass-through prop; state is styled via `data-*` attrs (`data-selected:`), never a function of state.
  - Root reads `data-testid` and wraps children in `TestIdProvider`; each part defaults to `useTestId(slotName)`; an explicit prop wins; no testid on root → clean DOM.
  - `ref` as a prop (React 19), merged.
  - Consumer handlers run before built-ins; `preventDefault` cancels the built-in (UI SDK `part.ts:328–354`). Author-owned attrs (`aria-label`, `title`, …) are never overwritten (UI SDK `yieldToAuthor`). `data-analytics-*` passes through untouched.
  - `createParts` sets `displayName` from the Pascal name.
  - **`asChild` is part of the shape** (builder-check call: 227 DS files use it). Every part accepts `asChild`; the kernel merges its attrs, handlers (consumer first), `className` (concatenated), `style` and refs onto the child with **its own slot (no Radix)** — `cloneElement` + prop merge + ref merge (logic of DS `utils/mergeRefs`; React 19 reads the child's ref from `child.props.ref`). The behaviors package has no Radix dependency; the DS's existing `@radix-ui/react-slot` / `react-compose-refs` usage goes away as components migrate. With `asChild` the consumer's node *is* the real node, so the metrics and author-attr rules apply to it unchanged.
  - Measurement for things like a tab indicator is a `bind(el)` slot writing CSS vars (`--indicator-left/width`) in effects, never in render.
- `compiler:audit` must report zero bailouts in `packages/behaviors/src`.

### 6.3 Behaviors in v1 (`src/behaviors`)

| Behavior | Source | Notes |
|---|---|---|
| `createRovingFocus` / roving slot focus | rewrite after `foundation/focus/roving-focus.ts`; port `focus/collection.ts` | UI SDK's `tabIndex()` mutates a closure via `claim()` in render — fix that. Replaces `src/hooks/useArrowNav.ts` |
| Selection (single/multi/range, anchor model) | port `selection/listbox-range.ts`, `selection-model.ts` (without its store) | |
| Typeahead + text match | port `text/typeahead.ts`, `text/match.ts` (`Intl.Collator`) | |
| Tree collection + tri-state | port `lists/tree-collection.ts`, `lists/tree-checked.ts` (strategies `leaf/trunk/branch/independent`) | Needed later by nested menus / TreeView |

Ported files lose UI SDK's `any` (`Props = any` in `roving-focus.ts`, `focus-recovery.ts`).

### 6.4 Layers (v2) — rewritten after `foundation/platform/layers.ts`, `popups/modal.ts`, `popup-behavior.ts`, `motion/presence.ts`

- One stack in `globalThis[Symbol.for('wds.layers@1')]`: `Layer` records with a logical `parent` (nesting independent of DOM), UI SDK's `plan()` algorithm, Escape to the top layer only, outside press via window-capture `pointerdown`, deferred click-dismiss, consume/shield.
- Modality = Tab trap + `inert` outside, both ref-counted; scroll lock ref-counted. Presets `dialog | popover | menu | select | combobox | tooltip`.
- React surface: `useLayer(preset, …)` hook, not a raw `bindLayer`.
- **z-order strategy is internal and swappable.** v2 uses `--layer-index` (existing `calc(50 + var(--layer-index) * 20)` keeps working, `syncLayerZIndex` stays). A top-layer strategy (`popover="manual"`) is added later in one release, once the browser minimum is known and the last Ark overlay is gone. Nothing outside the stack knows which strategy runs.
- **Zag bridge: dropped** (2026-11-16, user). All DS overlays migrate to the new stack at once, so the two stacks never meet in the DS; see `2026-11-16-behaviors-lab-step3-layers-design.md` §4. Original plan, kept for history: one internal DS file `src/lib/layers/zagBridge.ts` (the behaviors package never imports Zag); deleted with the last Ark overlay:
  1. Our layer registers with Zag via `trackDismissableElement(node, { pointerBlocking: modal, onRequestDismiss })` (no `onDismiss`), as `CodeSnippetFrame.tsx:96–121` already does, so Zag sees it as nested-on-top; modal also pauses Zag's trap with `trapFocus(node)`; non-modal uses `trackDismissableBranch`.
  2. Our modal Dialog/Drawer provide `PortalContainerContext` = their content so Ark children portal inside (needs an unclipped portal slot beside the scroll area).
  3. Our `inert` auto-keeps `[data-scope][data-part=positioner]` so Ark portals stay alive.
  4. Our triggers always set `aria-expanded` + `aria-controls` (Zag's trap follows them into portals).
  5. Toaster moves early, or Ark toasts end up under our modals and inert.
- Coexistence is proven by Playwright tests (ours inside Ark, Ark inside ours, Escape/outside-press/close order) before any DS overlay migrates.
- Positioning: thin wrapper over `@floating-ui/dom` emitting `data-side`, `--available-width/height`, `--transform-origin`. UI SDK's `position.ts` is not ported.

### 6.5 Nested Select (v2, after layers + menu)

Decided: it behaves like **DropdownMenu with nested levels** — an item with children opens an adjacent sub-popup (like `DropdownMenuTriggerItem`), the chosen leaf shows in the trigger.

- Semantics: a listbox cannot contain submenus, so this is the APG **menu button with selection**: `menu` + `menuitemradio` / `menuitemcheckbox` + submenus, value shown on the trigger. It is a menu primitive with selection state, not a listbox.
- Needs: layers with `parent` nesting, submenu pointer intent (safe triangle), roving inside each level, selection behavior, tree collection for the item model.
- UI SDK has nothing here (its listbox groups are one level deep, `listbox-engine.ts:33`).

**A level can hold arbitrary content, not only items.** Motivating case: a period Select with «Неделя», «Месяц», «Кастомное значение»; hovering «Кастомное значение» opens a level with a Calendar inside. So a sub-level is one of:

- **items level** — `role="menu"`, roving, typeahead, as above;
- **content level** — a non-modal popup (`role="dialog"`, labelled by its trigger item) whose content is any component with its own composite keyboard model (Calendar grid, inputs, Apply/Cancel).

Rules the content level adds:

- Opens on hover intent like a submenu; ArrowRight/Enter/Space on the trigger item opens it **and moves focus into it** (first focusable, or the content's own initial focus — Calendar's selected/today cell). ArrowLeft is *not* "close" inside content (the grid owns arrows); Escape closes the level and returns focus to its trigger item; a second Escape closes the menu.
- While focus or an active pointer interaction (drag-select of a range) is inside the content level, hover-out of the safe triangle does **not** close it.
- Its own popups (e.g. a month/year picker) are child layers with `parent` = the content level, so outside-press inside them doesn't close the chain.
- The menu stays open after selecting inside content until the content commits (e.g. Calendar range complete or Apply); commit closes the whole chain.
- **Value shape** (decided): one selection, exposed either as the **leaf** or as the **path** of levels to it — `valueMode: 'leaf' | 'path'`:
  - `leaf` → `value: Key` (`'berlin'`, `'week'`);
  - `path` → `value: Key[]` from root to leaf (`['europe', 'germany', 'berlin']`).
  Internally the primitive always stores the path (the leaf is its last element), so both modes share one model and the trigger can render either the leaf label or a breadcrumb.
- **Custom values**: a content level contributes the last element instead of a key — `'leaf'`: `value: Key | Custom`; `'path'`: `[...keys, Custom]` (e.g. `['period', 'custom', { start, end }]`). The Select primitive treats `Custom` as opaque (`value` kind) — it does not know dates; the trigger renders it through a consumer formatter.
- The content can stay on today's Calendar (react-aria) — it is not a layer itself, so it needs no bridge; dates migration (§6.6) is independent.
- a11y model "menu item opens a dialog" needs a VoiceOver/NVDA check; `checkPattern` gets a rule set for it (menu checks on the items level, dialog checks on the content level).

### 6.6 Dates (later, v4)

UI SDK's date models are good (ISO strings, zero deps, Intl-driven, correct Russian) but Gregorian-only, no time zones, no segmented range input. Decision deferred: port `foundation/date/*`, `date-input-model.ts`, `calendar-model.ts` **if** wall-clock Gregorian is enough; otherwise keep `@internationalized/date` as the value type and port only the segment model. Changing DS public values to ISO strings is breaking (migration). Must be settled before agents build date components on the kernel.

## 7. Pattern checker (`./testing`) — first deliverable

Port UI SDK `core/src/testing/{check-pattern,pattern-*,composite,aria,input}.ts` + `text/accessible-name.ts` (~2.7k LOC). DOM-only, so it checks **today's Zag components too** — run it on existing Select, DropdownMenu, Tabs, Dialog, DateInput to get a regression baseline before migration.

- `checkPattern(container, pattern)` for Rstest (jsdom/happy-dom), `patternProblems(page, pattern)` helper for Playwright.
- Rules stricter than APG (mandatory Home/End, `aria-modal`, tablist name) go to a per-rule exemption list that may only shrink, so the baseline doesn't fail falsely.

## 8. What an agent in a product repo gets

1. **The package** `@wallarm-org/behaviors`: kernel, `createParts`, v1 behaviors; later `useLayer`.
2. **The guide** at `@wallarm-org/behaviors/guidelines/create-component.md` (after UI SDK `skills/ui-sdk/references/create-component.md`): spec first (APG pattern, focus on open/Tab, selection vs focus, who owns Escape, `aria-disabled` vs `disabled`); DS-shape checklist (CVA/`cn`, `data-slot`, `displayName`, `ref`, named exports + Props type, test-id cascade, metrics, tokens only, Compiler purity); "don't hand-write what a behavior covers"; ends with a **gap report** (what had to be hand-written) — the signal for what to promote into the kernel.
3. **MCP:** new guideline kind `authoring` in `guidelineKindSchema` (`packages/mcp-core/src/schema.ts`), served by the existing `get_guideline`; ROUTING in `packages/mcp/src/tools/guidelines.ts` gets "no component fits → `get_guideline authoring/create-component` before writing code". No new tool. A skill file in the tarball is optional.
4. **The gate** (in `./testing`): dev warnings strict; `checkPattern` = 0 problems + one "break it on purpose" test; test-id cascade test; `data-analytics-id` on the interactive node; Playwright `patternProblems === ''`. Passing the gate = movable into the DS without rework.

## 9. Phases

| Phase | Scope | Done when |
|---|---|---|
| **v1** | Private package scaffold; pattern checker + baseline on current Zag components; kernel; React adapter; roving, selection, typeahead/match, tree collection; **local pilot Tabs** on the kernel | Pilot Tabs passes `checkPattern` (`tabs`), the behavioral scenarios of DS `Tabs.test.tsx` (keyboard, controlled/uncontrolled, disabled, test-id cascade, analytics forwarding), zero compiler bailouts, no Zag in its types |
| v1.5 | Agent guide + MCP `authoring` kind + gate; layer stack + `zagBridge.ts` spike on Tooltip/Popover with coexistence tests | An agent builds a sample component (e.g. Rating) that passes the gate |
| v2 | Menu primitive (DropdownMenu) on layers → **nested Select**; Toaster | Nested Select shipped |
| v3 | Dialog/Drawer (bridge item 2); drop `@zag-js/focus-trap` from `CodeSnippetFrame` | |
| v4 | Dates (per §6.6), NumberInput, Field | |
| v5 | Remove bridge, `syncLayerZIndex`, Ark/Zag/react-aria; optional top-layer strategy; optional `reorder` instead of dnd-kit | |

**The v1 pilot is local only** (decided): it lives inside `packages/behaviors` as a test fixture (styled with DS classes, no CVA parity required), is not exported from the DS, and the shipped DS `Tabs` stays on Ark. Its job is to prove the kernel, not to ship. Consequently v1 needs no `lazyMount`/presence helper and no indicator measurement; DS `Tabs` moves for real in a later phase.

Each DS component moved onto the kernel that changes public behavior/types/`data-state` is a breaking change with a migration. To soften CSS breakage, migrated components keep an Ark-compatible `data-state` for one major.

## 10. Open questions (do not block v1)

1. Browser minimum — decides when the top-layer strategy can replace `--layer-index` (§6.4).
2. Nested Select: search across levels; commit model of content levels (auto on range complete vs explicit Apply)? Multi-select of several leaves is out of scope until asked for. (v2)
3. Dates: is wall-clock Gregorian enough, ISO strings in public API acceptable? (v4)
4. Breaking-change rhythm: one major for all migrated components vs one per group.
5. Once published (v1.5): do breaking changes in `@wallarm-org/behaviors` itself need migrator migrations, or only a changelog?

## 11. Left to the builder

- Exact file layout inside `packages/behaviors/src`, test placement, Rslib config details.
- Which UI SDK option kinds / slot fields beyond those listed are needed by the Tabs pilot.
- How the dev-check export condition is wired (§6.1), as long as production builds carry no checks.
- Package name, if `@wallarm-org/behaviors` collides with anything.

## 12. v1.5 backlog (left open by the v1 implementation)

Still open:
- Options kinds schema, a public `usePart` and slot `keys` are not implemented.
- Slot `attrs` that read `ctx.options()` through the api during render see the committed options, one render behind; sync the value into the store (as Tabs does with `orientation`). Parts and `useSlotState(handle, select, options)` get this render's options; a caller holding only the handle cannot.
- The DS baseline still reports Dialog Escape (`checkEscape` already settles after the key): a Zag gap or a jsdom artifact, not yet told apart.

Done in the v1 backlog wave:
- Exports: `.` is the framework-agnostic core, the React adapter is `./react`; `check:types` fails when `dist/index.{js,d.ts}` reaches React.
- `dev.ts` reads the literal `process.env.NODE_ENV` (the expression bundlers replace) inside a try/catch: without `process` (unbundled ESM) DEV is off instead of throwing; `check:types` asserts the built `dev.js` keeps the literal.
- Ids: `partId` encodes keys into valid idref tokens (a literal `_` escaped too, so distinct keys never share an id); Root `ids` overrides generated ids per slot (every id goes through `view.id`); a consumer `id` on a part with a generated id is a dev error.
- Role↔focus pairing is a type error (§6.1), with the dev runtime check kept; `searchbox` counts as focusable.
- `Parts` typing: slot inputs declared with `slotProps<…>()` type `view.props` and the part's props (required where required).
- Without React Compiler the part's host ref stays identity-stable (`bind` no longer re-runs every render); a consumer ref swap is applied in a layout effect.
- Slot events: `on.focus` / `on.blur` fire only for the part itself; unknown event names are a dev error; `on.click` runs, then `press` unless it was prevented; `press` fires on Enter/Space for elements that don't activate natively.
- Slot `disabled` on a non-form element becomes `aria-disabled="true"` (`asChild` included).
- Roving: focus moves to the new stop when the focused item unmounts; arrows step from a focused disabled item; `remembered` clears on unregister; detached elements sort last, stably; with no stop every enabled item is tabbable (SSR) until items register.
- `createChange` returns whether the value is now in effect (a no-op returns true, a nested revert false); a controlled key going to `undefined` warns once in development and keeps its last value.
- Parts render from this render's options (separate options context, whose value changes only when an option does); `onConnect` registered after connecting runs at once.
- `checkPattern` takes an `act` option (every key and focus move runs inside it); `textOf` / `labelOf` are tested; the DS baseline uses it and normalizes every `useId` format (the Menu ArrowDown entry was a timing artifact and is gone).
- `react` / `react-dom` are optional peers; only `./react` needs them.
- CI quality job runs the behaviors `build`, `check:types` and `compiler:audit`.
- Adapter contract: `src/contract/adapterContract.ts` is a framework-agnostic suite (two contract primitives, DOM-only scenarios) that an adapter test runs with its own parts; `src/react/adapterContract.test.tsx` runs it on React.
