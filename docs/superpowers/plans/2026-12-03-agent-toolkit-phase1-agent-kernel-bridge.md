# Agent toolkit phase 1 (agent kernel + bridge) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every behaviors primitive agent-ready (change provenance, typed option schema with an explicit `agent` surface, watchers, layer and overlay enumeration, presence settle, `writeValue`, generic controllers, coded DEV checks, `nativeField`), then port UI SDK's agent bridge on top of it as `@wallarm-org/behaviors/agent`, with agent analytics events, human-only gates and a Storybook agent playground.

**Architecture:**
- Kernel first (Tasks 0–9), in MATRIX order L1-02 → L1-01 → L1-04 → watchers → L1-06 → L1-07 → L1-08 → L1-03 → L1-10 → `nativeField`. Every change still goes through `createChange` / `createCommit` / `dispatch` (plus `reportChange`, which runs `createChange`'s post-accept tail for the menu's checkbox items, R255); those are the only places that compute `details.source` and the only places that tell the watchers. `createChange` is a faithful port of UI SDK `changeFrom`: the callback and the `store.set` run inside one `withSource`, and a controlled key's source reaches the next `setOptions` through the `requested` map (R271).
- The bridge (Tasks 10–15) is a port of UI SDK `page/observe`, `page/agent` and `page/history` into `src/agent/`, adapted only at the seams listed in each task (bridge.md D1–D12). Its UI SDK tests are ported as the oracle and run on our React parts with RTL.
- Agent provenance, human-only gates and the playground (Tasks 16–18) sit on the bridge. The bridge acts only through each primitive's `agent.actions` adapters and real `click()` on buttons inside registered components, never through synthetic DOM editing. Every click the bridge makes is marked in a realm `WeakSet`, and `isAgentEvent(event)` (`./agent`) lets document-level analytics click capture skip it, so human click analytics and `wds:agent-action` never mix (R275).

**Tech Stack:** TypeScript 7.0.2 (`tsc` binary only), React 19.3 with React Compiler, Rslib, Rstest + jsdom, RTL + user-event, Storybook 10 (`storybook-react-rsbuild`), pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md` (§7.2 kernel part, §7.4 bridge, L4-02, L4-03, §9, §9a). Row ids (L1-01, L4-02…) are from `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`; D1–D12 and R1–R7 are from `…-recon/bridge.md`.

**Paths:** `$B` = `packages/behaviors`, `$L` = `packages/design-system/src/lab`, `$O` = the UI SDK oracle's `packages/core` at commit 220c1a0 (R244).

**Ledger:** `.superpowers/sdd/2026-12-03-agent-toolkit-phase1/progress.md` (rulings, measured counts, the oracle port map).

## Global Constraints

- No change to the behavior or look of `packages/design-system/src/components/**`. `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS; the bridge changes nothing a human can observe in a lab twin. `$L/API_CONVENTIONS.md` stays binding; this phase edits §2, §4, §14 (Task 1) and adds §17 (Task 14), nothing else.
- No new runtime dependency in behaviors. No Ark or Zag in behaviors or the lab (`$L/noArk.test.ts` green).
- UI SDK ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` on line 1 and get a `$B/THIRD_PARTY_NOTICES.md` entry naming the upstream file(s); the phase 0 notices-sync test enforces both. Port, don't rewrite: keep upstream names, comments and control flow; adapt only at the seams a task names.
- `details.source` is `'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'` (UI SDK's union). Reason unions do not change: an agent's api call reports `reason: 'imperative'` (or the action's own reason) with `source: 'agent'`. Never encode `agent` into a reason.
- The overlay registry lives at `Symbol.for('wallarm.overlays@1')` (the spec fixes that key); every other new realm record uses the existing `wds.*@1` prefix (`wds.layers@1`, `wds.toaster@1`, `wds.modal@1`): `wds.watchers@1`, `wds.agent.registry@1`, `wds.agent.marked@1`, `wds.agent.clicks@1`, `wds.cancels@1` (Task 16: the listeners a canceled change calls), `wds.controller.{attach,detach,attached}@1`, `wds.devtools.history@1` (R253). The analytics event is `wds:agent-action`, a bubbling, composed `CustomEvent` with `detail` exactly `{ source: 'agent', component, action, reason, ok, canceled }`, never args or values (§9a).
- Package: keep `"private": true`, publish nothing. Add the `./agent` export (`development` / `types` / `default`, like `./testing`). `sideEffects` stays unset (R239).
- React Compiler rules: render stays pure; registry writes happen only in ref callbacks and effects; stable callbacks through `useState`; no hand memoization.
- Tests locate elements by `data-testid` or role, never `data-slot`. Stories: no wrapper components, no inline arrow callbacks in JSX (named handlers before `return`), overlays start closed.
- Commits: `refactor(behaviors)` for code, `test(behaviors)` for test-only, `docs(…)` for docs; `design-system` scope for lab-only edits; never `feat` (R270). The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push; never a bare `git stash`; `git add -f` for `docs/superpowers/**`.
- Pre-existing, not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, and 2 biome warnings in `lab/FileUpload`.
- Gates for every task (all green before its commit):
  - `cd packages/behaviors && npx rstest run` (never `pnpm test`, which is watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`;
  - `pnpm biome check <changed files>`;
  - after any kernel change, or when `$L` / DS files are touched: rebuild behaviors first, then `cd packages/design-system && npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck`.

## Review Focus

1. **Two copies of behaviors on one page** (core-frontend Module Federation version groups). An agent created from one copy must list components another copy created, so `watchers` (Task 3) and the bridge registry state (Task 10) are realm-global like layers. Pinned in Task 3, test `two copies of the kernel share one watchers record`, and Task 10, test `an agent from a second copy lists components the first copy created`.
2. **A consumer handler that awaits, then changes another component.** The agent's `cause` is gone after the `await`; wrapping with `withSource(details.source, …)` keeps it, and `undoSource('agent')` reverts only that change. Pinned in Task 15, test `a change made after an await under withSource keeps the agent, and undoSource reverts only it`.
3. **React StrictMode and `<Activity>`** detach and re-attach refs and disconnect and reconnect the instance. The registry must hold one entry and one stable ref per component through both. Pinned in Task 10, test `StrictMode and Activity keep one entry and one ref per component`.
4. **An exit animation that never finishes** (an infinite animation or an ancestor turned `display: none`; transitions are ignored, R257). The content must still unmount after its computed duration plus 50 ms, and `onOpenChangeComplete(false)` fires once. Pinned in Task 5, test `a stuck exit animation unmounts after its computed duration`.
5. **A controlled component whose owner ignores the agent's change.** The step must not claim the change: its `changes` list nothing for that component and `values` keep the old value. Pinned in Task 12, test `a step on a controlled component its owner never updates reports no change`.

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R244 Oracle.** `$O` is `.superpowers/oracle/uisdk/packages/core` (R242). It does not exist yet: Setup step 0 creates it. Until then, the scratchpad clone named in the task brief is the same commit.
- **R245 Modality (L1-02).** Port `foundation/kernel/modality.ts` without `trackModality` and `modalityOf` (popup `data-modality` is not needed yet). No primitive's own `:focus-visible` check moves to `isFocusFromKeyboard` in this phase: that is a parity risk with no bridge benefit.
- **R246 Trusted events.** Port `foundation/kernel/trusted.ts`. Events from jsdom and user-event are untrusted, so they report `programmatic`; existing tests assert no source. A test that needs a person's source dispatches through `trustedEvent()` from `./testing`.
- **R247 Reason map.** `REASON_EVENTS` lists our kernel vocabulary (not UI SDK's), each reason with its event constructor names (`[]` for a reason that never carries an event); the reasons no person causes are listed in `PROGRAMMATIC_REASONS`. Highlight notifications (`onHighlight`, `onHighlightChange`) are not routed or sourced: they are transient and deferred with X5 (`API_CONVENTIONS.md` §16).
- **R248 Notification details.** One kernel type, `CommitDetails<R>` (UI SDK's name), for commits and every non-cancelable notification. `createCommit`, `dispatch` (cancelable, for action callbacks such as `onSelect`) and `notify` (non-cancelable) live in `kernel/dispatch.ts`, a port of `input-source.ts`.
- **R249 Option schema (L1-04).** `options` becomes a partial `OptionSchema<O & S>` record that names today's array keys plus the controlled state keys with their kinds (`checked: 'boolean'`, `value: 'number'`, `open: 'boolean'` …), because `valueFor` validates an agent's `set<Key>` argument by the state key's kind (R251). `primitive.options` (the DOM filter) is derived as the schema keys not in `controlled`, plus `ids` and `controller`, so it equals today's arrays and no prop starts or stops reaching the DOM (`isOption` already filters state keys). The completeness check (every own option named) waits for the phase 2 prop-table generator (L3-01). UI SDK's attribute-parser `PropSpec` variant is dropped (D7, no custom elements). `ids` and `controller` are kernel-own options.
- **R250 Slot inheritance.** A slot prop spec `{ kind, from, required? }` resolves through a context that `createParts` provides only for slots some `from` names, so primitives without inheritance render no extra providers. The context value is a slot → props record merged with the parent's (`{ ...useContext(Inherit), [slot]: props }`), so `from: 'group.id'` inside an `item` that also provides still reads the group.
- **R251 Agent surface.** Explicit adapters (D1), `read(state, api)` (D3; `api` added so `nativeField` reads the element). `valueFor` is kept, against the new schema kinds, instead of D2's "drop it": L1-04 now provides kinds, and keeping it keeps the oracle tests. Adapters use UI SDK's verbs; every controlled key `k` an agent may change has a `set<K>` adapter, because history restores through `setterOf(key)`.
- **R252 Parts always recorded.** `usePart` always writes `{ slot, key, props, el }` into `instance.parts`, not only while watchers are set: an agent created later (`agent-later`) needs the parts of instances made before it. Cost: one Map entry per bound part. A part's `key` is `typeof props.value === 'string' ? props.value : ''` (a slot without a string `value` prop keys `''`); registration rides the existing per-key `binding` ref, so a changed `value` moves the entry, and detach deletes only its own entry (`parts.get(mapKey)?.el === el`), as upstream `part.ts`.
- **R253 Realm-global watchers and registry.** `watchers` and the `earlier` set live at `Symbol.for('wds.watchers@1')`; the bridge registry state (`entries`, `byId`, `listeners`, `count`, `retired`, `offPage`, `partsOf`) lives at `Symbol.for('wds.agent.registry@1')`, so a second package copy whose `install()` returns early still sees the first copy's components. Each record's shape is a protocol between package copies: change it only with a new key. New keys use the repo's `wds.*@1` prefix; only `wallarm.overlays@1` keeps the spec's name.
- **R254 Per-instance change listeners.** `PrimitiveContext.onChange(listener)` hears every accepted change of the instance (from `createChange` and `reportChange`), with its details. `open()` results (Task 7) and agent-opened focus (Task 16) use it.
- **R255 Menu checkbox items.** They report through `reportChange` as key `checked` with value `{ value, checked }`. `reportChange` runs the same post-accept tail as `createChange`: `watchers.change`, the `ctx.onChange` listeners, the DEV `DevChange` record (Task 8) and `expectControlled` when the item is controlled; `checkEvent` runs where its details are built. The menu's `setChecked({ value, checked })` adapter calls the item's `onCheckedChange` with reason `imperative`. Item callbacks are item props, not root options, so they are not routed through `dispatch`: one `changeDetails('item-press', event)` object goes to `item.onCheckedChange`, `item.onSelect` and the root `onSelect` inside one `withSource(details.source, …)`, keeping today's shared cancel.
- **R256 Layers (L1-06).** `Layer` gains `owner?: string` (the primitive's name). `lastClosed()` returns the element of the layer removed last, until the task ends. Overlay registry entries keep UI SDK's `{ id, type, data }`; owner and reason, when a type needs them, live in `data`.
- **R257 Presence (L1-07).** Settle waits for the element's own CSS animations from `getAnimations()` (the subtree does not count, as Zag listens on the node), capped at the longest computed duration plus 50 ms. Transitions do not count (`!('transitionProperty' in animation)`): DS overlays use Zag presence, which waits for `animationend`/`animationcancel` only, so counting transitions would keep lab contents mounted longer than their DS originals. This deviates from upstream (which counts transitions) and MATRIX L1-07's "transitions count too"; the port header and NOTICES say so. Upstream's `measured(finish)` (a `#dev` hook) becomes a plain `finish()`. Without `getAnimations` (jsdom) the current `animationend` path runs unchanged. `onOpenChangeComplete` and `settled()` go on dialog, popover, menu, select, tooltip and hover card; Tour later.
- **R257a keepMounted and starting/ending styles deferred.** MATRIX L1-07 (and `gaps/page-react.md` #17) also ask for `keepMounted` and `data-starting-style` / `data-ending-style` beside `data-state`. Both move to phase 3/4 (ledger backlog row): new attributes and mount modes on lab content are a markup-parity risk with DS, and the bridge needs only `settled()`.
- **R258 writeValue.** The kernel's `writeValue` always writes through the prototype setter (what `otpInput` does today), where UI SDK's non-user path assigns `el.value`; `asUser` also dispatches `input`.
- **R259 Controllers (L1-03).** Symbols become `Symbol.for('wds.controller.attach@1')`, `wds.controller.detach@1`, `wds.controller.attached@1`. `open(options?: { payload?: unknown; signal?: AbortSignal }): Promise<OpenResult<Reason>>` goes on the six overlays of R257, ported from upstream `PopupResult`: `OpenResult<R, V = string>` carries `returnValue?: V`, which a close passes (`setOpen(false, reason, event, { returnValue })`); `payload` is stored for the open and readable from the api until the close (L2-06's row payload builds on it); an already-aborted `signal` resolves at once without opening (upstream `unopened`), and a later abort closes with `imperative`. Lab controllers stay deferred (`API_CONVENTIONS.md` §16).
- **R260 DEV codes (L1-10).** A code is a suffix, `… (WDS-B010)`, so every existing message prefix (and the DS `KNOWN_UNNAMED` `startsWith` match) keeps working.
- **R260a Role and part checks deferred.** MATRIX L1-10's `checkAria` / `warnMissing` (upstream `checkRoles`, `checkAria`, `warnMissing` inside `definePrimitive`) move to phase 2 with X-05: they need per-slot role and required-part specs our definitions don't declare yet, and they belong with the table-driven pattern checks. Codes `WDS-B012` (missing required ARIA) and `WDS-B013` (missing required part) are reserved in the ledger, not in `DEV_CODES` (the devCodes test requires every registered code to be used). Ledger backlog row.
- **R261 nativeField.** It joins through a hook (`useNativeField`) merged into the lab input's existing ref, not through `createParts`, so lab markup is byte-identical.
- **R262 Agent layer rank.** `agent/` is rank 2. It may import `kernel`, `text` and `behaviors` (announce); nothing imports it but tests and the entry.
- **R263 Bridge test harness.** Ported tests render behaviors React parts (`src/react/parts/**`) with RTL inside `$B`; behaviors cannot import the lab. Lab-level agent coverage is the playground test (Task 18).
- **R264 Port map.** The ledger holds a table of every upstream test in `agent*.test.ts`, `observe`, `history*` and `action-source`: ported (our file and title) or skipped (reason: no such primitive, Svelte, shadow DOM, verb guessing, object-valued items).
- **R265 Agent-opened popups (L4-02).** A non-modal overlay that an agent opened does not move focus in, and an agent close restores focus only when focus was inside. A modal dialog still takes focus: the page behind it is inert, so focus outside would be stranded.
- **R266 Announcements.** `createAgent({ announce })`, default true, calls `announce(text, 'polite')` once per step that changed something: `Agent set <label> to <value>` (secret values left out: `Agent set <label>`) or `Agent pressed <button>`.
- **R267 Analytics event.** Each `act` step that resolved a component dispatches `wds:agent-action` from `elementOf(ref)`. `reason` is the step's first change's reason, or `null` when nothing changed; `canceled` is true when a change callback canceled. A step that names nothing dispatches nothing.
- **R268 Human-only gates (L4-03).** A fourth mark, `data-agent-human`, refuses a step even with `allow` (`requiresHuman` confirms and hold-to-confirm buttons carry it until L2-06 and L1-32 set it themselves). Agent-dismiss refusal is the app's `details.cancel()` when `details.source === 'agent'`, reported as refused by the app.
- **R269 Playground.** `$L/primitives/AgentPlayground.stories.tsx`, title `Behaviors Lab/Primitives/Agent playground`, with `AgentPlayground.test.tsx` beside it rendering the story.
- **R271 Faithful `changeFrom`.** `createChange` ports upstream `changeFrom`: the callback and `store.set` run inside one `withSource(source, …)`, so store-subscriber cascades (a submenu closing with `parent-close`, focus restore, highlight reset) keep the source; a controlled accepted change records `{ value, source }` in a `requested` map, and `setOptions` applies its synced patch inside `withSource(requestedSource, …)` when the synced value equals the requested one. `trackInput()` runs once in the `createChange` and `createCommit` factory bodies (upstream `inputSource()`), so modality is tracked before the first interaction.
- **R272 Agent cause first.** `resolveSource` checks `cause === 'agent'` before `PROGRAMMATIC_REASONS`, as upstream: an agent's `imperative` call reports `agent`.
- **R273 Slider commit thumb.** Slider commit details gain `thumb: number` (the dragged or keyed thumb's index), as upstream, so the ported `onValueCommit names its thumb` test runs; `SliderCommitDetails` and the lab type gain it.
- **R274 Toaster joins the overlay registry.** `sharedToastStore` mounts each toast through `overlays.mount('toaster', toast, rendered)`, `rendered()` being true while a `ToastRegion` is connected, and `ToastRegion` calls `overlays.attachHost()` on connect, so the registry has a real consumer and B040 can fire. Layer queries (`activeLayers`, `layerCount`, `lastClosed`, `subscribeLayers`) stay in Task 4 as L1-06 (P0, phase 1) deliverables pinned by their tests; no phase 1 bridge code consumes them (ledger note), phase 2's overlay host (L2-06) does.
- **R275 Agent clicks are marked.** The bridge adds every `click()` it makes to a realm `WeakSet` (`wds.agent.clicks@1`; Task 12 ruling: `wds.agent.marked@1` already holds Task 10's checked-mark elements) during `perform`; `isAgentEvent(event)` (`./agent`, `@experimental`) reads it. The metrics contract says document-level click capture skips `isAgentEvent(e)` clicks; the DS `testUtils/captureAnalyticsClicks.ts` helper does so (it cannot skip untrusted clicks: user-event clicks are untrusted).
- **R276 Task 11 split.** The `createAgent` port is three tasks: 11 (`snapshot`, `query`, agent keys of six primitives), 12 (`act`, guard, refs, test-id refs), 13 (`agentTools`, WebMCP, agent-later, agent-server). Seam: upstream `partState(root).disabled` → `isDisabledElement(root.el)`.
- **R277 A press reports from its button (final review).** `wds:agent-action` for a `press` step is dispatched from the pressed button while it is on the page, so a toolbar's or dialog's button resolves its own `data-analytics-id`; a press that takes its button off the page (a menu item closing its menu) dispatches from the component's element, and `docs/metrics/contract.md` points item-level analytics at the marked click, whose target is the item. `detail` keeps R267's exact shape. Cost if wrong: one ternary in `tell` and two contract bullets.
- **R278 Agent clicks are marked while they dispatch.** `isAgentEvent` also holds for a click dispatching inside the bridge's `click()` (a realm counter, `wds.agent.clicking@1`), so a window capture listener registered before the bridge's mark listener reads it; the mark listener stays for readers that check after the click.
- **R279 Opening is by adapter only.** `openable` no longer falls back to `api.setOpen`: `act` opens through the `setOpen` adapter (D1), so snapshot and query no longer offer a press or an opening `setValue` that `act` cannot do. `settable`'s api fallback stays (it only shows items).
- **R280 Kernel clicks for keys keep the key's source.** `clickForKey(el, event, later?)` (`kernel/source.ts`) clicks under the key's source; menu and select Enter, command Enter and radio-group item Space/Enter use it, so a person's keyboard pick reports `keyboard`, not `programmatic`.
- **R281 nativeField mirrors before an edit.** The store is re-read from the element on `beforeinput` and before an agent `setValue`, and every `input` is a forced change, so a value the app set from code neither swallows the next edit nor gives it a wrong `previous`.
- **R282 History restores stay the agent's (review finding declined).** `seek` / `undo` / `undoSource` write through `agent.act` as upstream does (R251): the restore guard tells its own writes from a person's by `source === 'agent'`, and the gates must hold for an agent's undo tool. Reporting a person-initiated undo under another source needs a caller-declared source on the restore methods; ledger backlog row for phase 2.
- **R283 §17 scope.** `API_CONVENTIONS.md` §17's agent-key rule covers behaviors primitives (what `agentKeys.test.tsx` scans); lab-local `*.primitive.ts` files are internal or story examples and need no `agent` key.
- **R270 Commit types.** New kernel and bridge code uses `refactor(behaviors)`, not `feat`, so nothing bumps a DS or MCP release.

## Setup

- [ ] **Step 0: Durable oracle (R244).** If `.superpowers/oracle/uisdk` is missing: `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui`), then `git -C .superpowers/oracle/uisdk checkout --detach 220c1a0`. Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `220c1a0`. Record the phase start commit (`git rev-parse HEAD`) in the ledger. Nothing to commit.

---

### Task 0: Modality tracker and trusted events (L1-02)

**Files:**
- Create: `$B/src/kernel/modality.ts` (port of `$O/src/foundation/kernel/modality.ts`), `$B/src/kernel/trusted.ts` (port of `trusted.ts`), `$B/src/kernel/modality.test.ts`
- Modify: `$B/src/kernel/types.ts` (`ChangeSource`), `$B/src/testing/input.ts`, `$B/src/testing/index.ts`, `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces:
  - `type ChangeSource = 'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'` in `kernel/types.ts` (`@stable`).
  - `sourceOf(event?: Event): ChangeSource`, `isFocusFromKeyboard(): boolean`, `trackInput(): void`, `restoreFocus(el: HTMLElement): void`, `moveFocus(el: HTMLElement): void` in `kernel/modality.ts`. `.` exports `sourceOf`, `isFocusFromKeyboard` and `type ChangeSource` (`@experimental` except the type).
  - `trusted(event: Event): boolean` and `trustSent(sent: WeakSet<Event>): void` in `kernel/trusted.ts` (internal).
  - `trustedEvent<E extends Event>(event: E): E` in `testing/input.ts`, exported from `./testing`. `testing/input.ts` has no `sent` set today: add `const sent = new WeakSet<Event>(); trustSent(sent);` at module scope; `trustedEvent(e)` does `sent.add(e)` and returns `e`. `keys()` is unchanged (its events stay untrusted, R246).

- [ ] **Step 1: Write the failing tests** in `kernel/modality.test.ts` (port header; the `source` cases of `$O/test/details.test.ts` that need no component, with the same stand-in events `({ type, isTrusted: true, ...init }) as unknown as Event`):

```ts
expect(sourceOf(event('keydown'))).toBe('keyboard');
expect(sourceOf(event('pointerdown', { pointerType: 'mouse', width: 1, height: 1 }))).toBe('mouse');
expect(sourceOf(event('pointerup', { pointerType: 'touch', width: 20, height: 20 }))).toBe('touch');
expect(sourceOf(event('pointerdown', { pointerType: 'pen', width: 1, height: 1 }))).toBe('pen');
expect(sourceOf(event('click', { detail: 0 }))).toBe('virtual');
expect(sourceOf(event('pointerdown', { pointerType: 'touch', width: 0, height: 0, pressure: 0 }))).toBe('virtual');
expect(sourceOf(event('click', { isTrusted: false, detail: 1 }))).toBe('programmatic');
```

  Plus, in jsdom with real events:
  - `isFocusFromKeyboard is true after a key and false after a pointer press`: call `trackInput()` and `await Promise.resolve()` first (the listeners install in a microtask, so a keydown sent before it is missed and the test would depend on order), then dispatch `trustedEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))` on `document`, expect `true`; then `trustedEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }))`, expect `false`.
  - `restoreFocus and moveFocus never count as keyboard focus`: after a key, `isFocusFromKeyboard()` read inside a `focus` listener during `restoreFocus(button)` is `false`.
  - `trustedEvent marks only the events it is given`: `sourceOf(trustedEvent(new MouseEvent('click', { detail: 1 })))` is not `'programmatic'`; a plain `new MouseEvent('click', { detail: 1 })` is.

- [ ] **Step 2: Run them.** `cd packages/behaviors && npx rstest run src/kernel/modality.test.ts`. Expected: FAIL, `sourceOf` is not defined.

- [ ] **Step 3: Implement** the ports. Keep upstream bodies; replace `#dev` imports with nothing (no dev hooks here). NOTICES: `` `src/kernel/modality.ts`, `src/kernel/trusted.ts` and `src/kernel/modality.test.ts`, from `packages/core/src/foundation/kernel/{modality,trusted}.ts` (`trackModality` and `modalityOf` skipped) and `packages/core/test/details.test.ts` ``.

- [ ] **Step 4: Run all gates.** Expected: green; no existing test changes.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port the modality tracker and trusted-event marking"
```

### Task 1: Change provenance (L1-01)

**Files:**
- Create: `$B/src/kernel/source.ts`, `$B/src/kernel/reasons.ts`, `$B/src/kernel/dispatch.ts`, `$B/src/kernel/source.test.ts`, `$B/src/kernel/reasons.test.ts`, `$B/src/kernel/dispatch.test.ts`
- Modify: `$B/src/kernel/types.ts`, `createChange.ts`, `changeDetails.ts`, `definePrimitive.ts` (`setOptions` applies a synced patch under the requested source, R271), `$B/rstest.setup.ts` (reason-map warnings fail the test); every direct `options().on…?.(…)` call in `$B/src/primitives/**` except highlights (R247): `slider/sliderPrimitive.ts:205`, `otpInput/otpInputPrimitive.ts:228,283`, `menu/menuPrimitive.ts:397-404`, `numberInput/numberInputPrimitive.ts:396,456,458,570`, `select/selectPrimitive.ts:730`, `imageCropper/imageCropperPrimitive.ts:194`, `fileInput/fileInputPrimitive.ts:185`; `$B/src/index.ts`
- Modify (existing tests that compare details exactly; the new `source` key breaks them): list them with `grep -rnE "(CalledWith|toEqual|toStrictEqual)\(.*\{ ?reason: '" packages/behaviors/src packages/design-system/src/lab | grep -v objectContaining` plus hand-built details literals. Today: `$B/src/react/parts/imageCropper/ImageCropper.test.tsx` (lines 293, 328, 530, 626, 777, 874, 1033, 1101, 1113, 1125, 1154, 1229, 1249), `$L/FileUpload/FileUpload.lab.test.tsx:194`, `$L/InputOTP/OTPInput.test.tsx:495`, `$L/ImageCropper/ImageCropper.test.tsx:255,759`, and the hand-built `details` literal in `$L/Pagination/Pagination.test.tsx:1004` (when its type requires `source`). `$L/Pagination/Pagination.test.tsx:280` already uses `objectContaining` and stays.
- Modify (lab): the wrappers that rebuild notification details, found by `grep -rnE "reason: details\.reason|event: details\.event" $L` (today `Avatar/Avatar.tsx:83`, `InputOTP/OTPInput.tsx:156`, `FileUpload/FileUpload.tsx:212`, the `NumberInput/*` commit, invalid and focus details); their exported `…Details` types; the lab Slider commit details type (`thumb`, R273); `$L/API_CONVENTIONS.md` §2, §4, §14; `$L/conventions.test.ts`; `packages/design-system/rstest.setup.ts` (reason-map warnings fail the test)

**Interfaces:**
- Consumes: `ChangeSource`, `sourceOf`, `trackInput` (Task 0).
- Produces:
  - `ChangeDetails<R>` gains `readonly source: ChangeSource`.
  - `interface CommitDetails<R extends string = string> { reason: R; event?: Event; readonly source: ChangeSource }` in `kernel/types.ts`, `@stable`.
  - In `kernel/source.ts` (port of `details.ts:283-330` and `input-source.ts` `changeSource`): `withSource<T>(source: ChangeSource | undefined, run: () => T): T`; `resolveSource(reason: string, eventSource?: () => ChangeSource): ChangeSource`; `changeSource(reason: string, event?: Event): ChangeSource`; `currentCause(): ChangeSource | undefined`; `PROGRAMMATIC_REASONS: ReadonlySet<string>` = `imperative`, `image-load`, `image-error`, `reset`, `page-size-reset`, `target-missing`, `page-hidden`, `unmount`.
  - In `kernel/reasons.ts`: `REASON_EVENTS: Readonly<Record<string, readonly string[]>>` and `checkEvent(reason: string, event: Event | undefined, from: string): void` (DEV only, warns once per reason and event class, text `` `[behaviors] ${from} reported \`${reason}\` with a ${name} (\`${type}\`), which the reason map doesn't list.` ``).
  - In `kernel/dispatch.ts`:
    - `createCommit<O, S>(ctx: PrimitiveContext<O, S>): <K extends keyof S & string>(key: K, value: S[K], details: { reason: string; event?: Event; [extra: string]: unknown }) => void`, firing `on<Key>Commit(value, details & { source })` inside `withSource`; its factory body calls `trackInput()` once (R271);
    - `dispatch(ctx: { options(): unknown }, name: \`on${string}\`, value: unknown, details: { reason: string; event?: Event; source?: ChangeSource; [extra: string]: unknown }): boolean` (cancelable; returns `canceled`);
    - `notify(ctx: { options(): unknown }, name: \`on${string}\`, value: unknown, details: { reason?: string; event?: Event; [extra: string]: unknown }): void` (non-cancelable; `source` from `changeSource(details.reason ?? '', details.event)`).
  - `changeDetails<R>(reason: R, event?: Event, source?: ChangeSource): ChangeDetails<R>` (source defaults to `changeSource(reason, event)`).
  - Slider commit details gain `thumb: number` (R273).
  - `.` exports `withSource`, `createCommit`, `dispatch`, `notify`, `type CommitDetails` (`@experimental`, `CommitDetails` `@stable`).

- [ ] **Step 1: Write the failing tests.**
  - `kernel/source.test.ts` (port header; rest of `$O/test/details.test.ts` `source`):
    - `controllers, removed items and resets are programmatic, whatever the event`: for each of `PROGRAMMATIC_REASONS`, `changeSource(reason, event('keydown'))` is `'programmatic'`.
    - `a change without an event takes the source of the change that caused it`: `changeSource('parent-close')` is `'programmatic'`; inside `withSource('keyboard', …)` it is `'keyboard'`; `withSource('keyboard', () => changeSource('item-press', event('click', { isTrusted: false })))` is `'keyboard'`.
    - `an agent cause wins over every event`: `withSource('agent', () => changeSource('trigger-press', event('keydown')))` is `'agent'`.
    - `an agent cause wins over every programmatic reason`: `withSource('agent', () => changeSource('imperative'))` is `'agent'`, and the same holds for every entry of `PROGRAMMATIC_REASONS` (R272; upstream `resolveSource` checks `cause === 'agent'` first, so a port that checks programmatic reasons first fails here).
    - `closing a menu with a key closes its open submenu with the same source`: `const root = menu.create({ onOpenChange: rootSpy }, 'root'); root.connect(); const child = menu.create({ parent: root.api, onOpenChange: childSpy }, 'child'); child.connect();` (the child adopts itself in its `onConnect`), open the root and then the child, each with a trusted keydown, then `root.api.setOpen(false, 'escape', event('keydown', { key: 'Escape' }))`; both last `onOpenChange` details have `source: 'keyboard'` (the child's `parent-close` runs from a store subscriber during `store.set`, so it passes only when `store.set` runs inside `withSource`, R271).
    - `a controlled menu closes its submenu with the same source`: the same with the root controlled (`open` option, synced through `root.setOptions({ open: false, onOpenChange: rootSpy })` after the Escape): the child's `parent-close` details still have `source: 'keyboard'` (the `requested` map hands the source to the synced patch).
    - `the first Enter on a fresh instance is a key`: a freshly created test primitive whose trigger change uses the `click` event of a native button activated by a trusted `Enter` keydown (`click` with `detail: 0`) reports `source: 'keyboard'`, not `'virtual'` (`trackInput()` ran when `createChange` was created, R271).
    - `a cancel in an item's onSelect stops the close and the root onSelect sees it`: a menu item whose `onSelect` calls `details.cancel()`; the root `onSelect` receives the same details object with `canceled === true`, and the menu stays open.
    - `a change's details carry the source and run the callback under it`: `createChange` on a test primitive; the callback sees `details.source === 'keyboard'` for a trusted keydown, and `currentCause()` inside it equals the same value.
  - `kernel/dispatch.test.ts` (port header; `$O/test/observe.test.ts` "createCommit fires …", ported here; the Task 10 port map marks it so): `commit('value', 5, { reason: 'drag', event: trustedPointer, thumb: 0 })` calls `onValueCommit(5, { reason: 'drag', event, thumb: 0, source: 'mouse' })` and the details have no `cancel`. `dispatch` returns `true` when the callback cancels. `notify` passes `{ index: 2, event, source }`.
  - `kernel/reasons.test.ts`:
    - `every reason in an exported reason union has an event entry`: scan `$B/src/**/*.ts` (no tests) for `export type \w*Reason\b` declarations, collect their `'kebab-case'` literals, expect each in `REASON_EVENTS` (list the missing ones).
    - `programmatic reasons are in the map`: each `PROGRAMMATIC_REASONS` entry has a `REASON_EVENTS` entry; `imperative`, `reset` and `unmount` map to `[]`, `image-load` and `image-error` to `['Event']` (as upstream).
    - `checkEvent warns once for a mismatched event`: in DEV, `checkEvent('escape', new MouseEvent('click'), 'dialog')` twice warns once with the exact text above.
  - In `$L`: `Avatar.test.tsx` `onStatusChange details carry the source`: an image load reports `{ reason: 'image-load', source: 'programmatic' }`; `OTPInput.test.tsx` `onValueCommit details carry the source`: filling the last cell with `trustedEvent` key events reports `source: 'keyboard'`.
  - `$L/conventions.test.ts` `every exported details type carries source`: each `export (type|interface) \w+Details\b` declaration in `$L` either names `ChangeDetails<`, `CommitDetails<` or `ListHighlightDetails` (R247), or its body contains `source`.

- [ ] **Step 2: Run them.** `npx rstest run src/kernel` in `$B`, then `npx rstest run src/lab/Avatar src/lab/InputOTP src/lab/conventions.test.ts` in DS. Expected: FAIL (missing modules; details lack `source`).

- [ ] **Step 3: Implement.**
  - `source.ts` and `dispatch.ts` start with the port header; NOTICES entry `` `src/kernel/source.ts`, `src/kernel/dispatch.ts` and their tests, from `packages/core/src/foundation/kernel/details.ts` (`resolveSource`, `withSource`, `createDetails`) and `input-source.ts` (`changeSource`, `createCommit`, `dispatch`; `notify` added) ``.
  - `createChange` is a faithful port of upstream `change.ts` `changeFrom` (R271): its factory body calls `trackInput()` once (upstream `inputSource()`), each change builds `source` once and calls `checkEvent` in DEV, and the whole `try` block (the callback and the `store.set`) runs inside one `withSource(source, …)`. A controlled accepted change records `{ value, source }` in a `requested` map; the existing `onOptions(listener: () => void)` keeps its signature; `createChange` registers through a new internal `syncedSource(read: (synced: Partial<S>) => ChangeSource | undefined)` hook on the context (upstream's `onOptions` return value), and `setOptions` (`definePrimitive.ts`) applies the synced store patch inside `withSource(<the returned source>, …)` when the synced value equals the requested one. Our other `createChange` logic (asked/changing guards as they are today) does not change.
  - Route each listed call site through `createCommit` (slider, otp and numberInput `onValueCommit`; slider passes `thumb`), `dispatch` (the root-option callbacks: select `onSelect`) or `notify` (the rest). The menu's `select()` (`menuPrimitive.ts:393-409`) does not use `dispatch`, because `item.onCheckedChange` and `item.onSelect` are item props and `item.onSelect` takes `(details)`: build one `changeDetails('item-press', event)` (which now carries `source`), and call `item.onCheckedChange`, `item.onSelect(details)` and `options().onSelect?.(value, details)` inside one `withSource(details.source, …)`, so a cancel in either callback is still seen by the other and by `closeChain`'s `details.canceled` check (R255).
  - Update the exact-equality tests in the Modify list: add `source: '<expected>'` to each expected details object (e.g. `{ reason: 'image-load', source: 'programmatic' }`); add `source` to the hand-built literal.
  - `rstest.setup.ts` (behaviors and DS): collect `[behaviors] … reported` warnings (the `checkEvent` text) in the existing `afterEach` drain and fail the test with them, as for name warnings (a test expecting the warning spies `console.warn`).
  - Lab: each rebuilt notification adds `source: details.source`; each inline notification details type gains `source: ChangeSource` (import the type from `@wallarm-org/behaviors`).
  - `API_CONVENTIONS.md`:
    - §2: details are `reason`, `event?`, `source`, `cancel()`, `canceled`; notification details are `{ reason, event?, source, ...extra }`; add "Keep the source after an `await`: wrap the later change in `withSource(details.source, …)`".
    - §4: one sentence, "`source` is not part of the reason; never encode `agent` into a reason (R203)."
    - §14: delete `` `source` in details `` from the deferred row.
  - `REASON_EVENTS`: fill from the failing scan, then from the real call sites: run both suites (behaviors and `src/lab`) and add every event class the setup hook reports (`FocusEvent` for blur, `InputEvent` for `input-change`, `PointerEvent` from user-event clicks, …) until both run clean.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors packages/design-system/src/lab
git commit -m "refactor(behaviors): carry the change source in every details object"
```

### Task 2: Typed option schema and the `agent` surface on `definePrimitive` (L1-04)

**Files:**
- Modify: `$B/src/kernel/definePrimitive.ts`, `$B/src/kernel/types.ts`, `$B/src/react/createParts.tsx`, every `options: [...]` in `$B/src/primitives/**` (27 files), `$L/Canvas/examples/lassoPhotos.primitive.ts`, `$L/Canvas/examples/resize.primitive.ts`, `$B/src/index.ts`
- Create: `$B/src/kernel/schema.test.ts`, `$B/src/react/inheritance.test.tsx`

**Interfaces:**
- Produces (all in `kernel/types.ts` / `definePrimitive.ts`, `@experimental`):
  - `type PropKind = 'string' | 'number' | 'boolean' | 'list' | 'value' | 'callback' | 'action' | 'id' | 'key'`.
  - `type PropSpec = PropKind | { kind: PropKind; from: string; required?: boolean }`.
  - `type OptionSchema<O, S> = { readonly [K in (keyof O | keyof S) & string]?: PropSpec }`: today's option keys plus the controlled state keys with their kinds (`checked: 'boolean'`, `value: 'number'`, `open: 'boolean'`, `page: 'number'`, `zoom: 'number'` …), which `valueFor` reads to validate and coerce an agent's `set<Key>` argument (R249, R251).
  - `AgentSurface<S, A>` with method syntax, so handler params stay bivariant and a primitive with a concrete `A` still fits `Primitive<O, S, unknown, unknown>` (the same reason the `types.ts` slot handlers use method syntax):

```ts
interface AgentSurface<S, A> {
  actions?: Record<string, { bivarianceHack(api: A, ...args: never[]): unknown }['bivarianceHack']>;
  read?(state: S, api: A): Record<string, unknown>;
  items?(api: A, state: S): unknown;
  shown?(state: S): boolean;
  closed?: boolean;
  reveals?: boolean;
  secret?: boolean;
}
```

  - `PrimitiveConfig` gains `options?: OptionSchema<O, S>` (replaces the array), `commits?: (keyof S & string)[]`, `agent?: AgentSurface<S, A>`.
  - `Primitive` gains `schema: Readonly<Record<string, PropSpec>>` (the config record); `primitive.options` keeps its meaning and today's values: the schema keys not in `controlled`, plus `'ids'` and `'controller'`.
  - `Instance` gains `name: string` and `primitive: Primitive<O, S, A, unknown>`; `PrimitiveContext` gains `name: string` (set from `config.name` in `create`), so `createChange` can fill `DevChange.component` and `expectControlled`'s `info.component` (Task 8).
  - `slotProps<P extends object>(keys: Record<keyof P & string, true | PropSpec>): SlotProps<P>`; `SlotProps<P>` gains `readonly specs?: Readonly<Record<string, PropSpec>>` (only the non-`true` entries; the array itself is unchanged).

- [ ] **Step 1: Write the failing tests.**
  - `kernel/schema.test.ts`:
    - `each primitive keeps the option names it kept off the DOM`: for every primitive exported from `src/index.ts`, `primitive.options` equals a literal snapshot recorded in this step from today's arrays plus `'controller'` (the parity pin for R249); no entry of `primitive.controlled` is in it.
    - `schema kinds are readable at runtime`: `tabs.schema.orientation === 'string'`, `slider.schema.onValueCommit === 'callback'`, `checkbox.schema.checked === 'boolean'`, `slider.schema.value === 'number'` (state keys carry kinds for `valueFor`).
    - `a primitive with a concrete api fits the erased primitive type`: `const p: Primitive<unknown, unknown, unknown, unknown> = checkbox;` compiles (typecheck is the assertion; `AgentSurface` uses method syntax).
    - `a misspelled option is a type error`: `// @ts-expect-error` on `definePrimitive({ …, options: { orientaton: 'string' } })` for an `O` with `orientation`.
    - `the agent surface is typed by the api and state`: `// @ts-expect-error` on an adapter calling a method the api lacks; `instance.name === 'tabs'` and `instance.primitive === tabs`.
  - `react/inheritance.test.tsx` (test primitive with slots `item` (`slotProps<{ value: string }>({ value: true })`) and `trigger` (`slotProps<{ value: string }>({ value: { kind: 'string', from: 'item', required: true } })`)):
    - `a trigger inside an item takes its value`: `<Item value="a"><Trigger /></Item>` gives the trigger's `view.props.value === 'a'` (assert through an attr the slot writes, e.g. `data-value`, located by `data-testid`).
    - `an own prop wins over the inherited one`.
    - `a required inherited prop outside its slot throws in DEV`: message `[behaviors] TestTrigger must be inside <TestItem>.`
    - `inheritance reads the named slot through nested providers`: a test primitive with slots `group` (`id`), `item` (`value`, provides because some spec names `item`) and `trigger` (`groupId: { kind: 'string', from: 'group.id' }`, `value: { kind: 'string', from: 'item' }`); `<Group id="g"><Item value="a"><Trigger /></Item></Group>` gives the trigger `groupId === 'g'` and `value === 'a'`.
    - `no provider renders for a primitive without from`: `partScopeSlots(accordion)` equals `[]` and `partScopeSlots(testPrimitive)` equals `['item']` (`partScopeSlots` is an internal export of `createParts.tsx`).

- [ ] **Step 2: Run them.** `npx rstest run src/kernel/schema.test.ts src/react/inheritance.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - Convert each `options: [...]` to a record with the same keys plus each controlled state key, with their kinds: `callback` for `on…` functions, `action` for a function whose return value is used (`validate`, `requests`), `boolean` / `number` / `string` by type, `value` for objects, arrays and other functions.
  - `createParts`: compute the set of slots named by some `from` once per `createParts`; a Part of such a slot provides a slot → props record merged with its parent's (`{ ...useContext(Inherit), [slot]: props }`, R250); a part with an inherited spec reads `record[fromSlot][prop]` when its own prop is `undefined`; `from: 'group.id'` reads prop `id` of slot `group`, `from: 'item'` reads the same-named prop of slot `item`.
  - `primitive.options` = schema keys not in `controlled`, plus `ids` and `controller` (unchanged at runtime: `isOption` already filters state keys).
  - Export `partScopeSlots(primitive: Primitive<…>): string[]` from `createParts.tsx` (internal, not an entry export) for the test.

- [ ] **Step 4: Run all gates**, DS included (the lab's Canvas examples and the DS typecheck). Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors packages/design-system/src/lab/Canvas
git commit -m "refactor(behaviors): type the option schema and add the agent surface to definePrimitive"
```

### Task 3: Watchers, part registry and per-instance change listeners

**Files:**
- Create: `$B/src/kernel/watchers.ts` (port of `$O/src/foundation/kernel/watchers.ts`), `$B/src/kernel/watchers.test.tsx`
- Modify: `$B/src/kernel/definePrimitive.ts`, `createChange.ts`, `dispatch.ts`, `types.ts`, `$B/src/react/createParts.tsx` (`usePart`), `$B/src/primitives/menu/menuPrimitive.ts:397`, `slider`, `numberInput` and `otpInput` primitives (`commits: ['value']`), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `AgentSurface`, `PropSpec`, `Instance.name` (Task 2); `createCommit`, `dispatch` (Task 1).
- Produces (`kernel/watchers.ts`, internal unless noted):
  - `interface Part { slot: string; key: string; readonly props: Record<string, unknown>; el: HTMLElement }` (`@experimental`, exported from `.` as a type).
  - `interface WatchedDefinition { controlled: readonly string[]; commits: readonly string[]; agent?: AgentSurface<unknown, unknown>; schema: Readonly<Record<string, PropSpec>> }`.
  - `watchers: { add?: (instance: Instance<unknown, unknown, unknown>, parts: ReadonlyMap<string, Part>, definition: WatchedDefinition) => () => void; change?: (id: string, key: string, value: unknown, details: ChangeDetails, previous: unknown) => void; commit?: (id: string, key: string, value: unknown, details: CommitDetails) => void }`, read from `globalThis[Symbol.for('wds.watchers@1')]` (R253).
  - `watchEarlier(): void`.
  - `reportChange(ctx: PrimitiveContext<unknown, unknown>, key: string, value: unknown, details: ChangeDetails, previous: unknown): void` (for changes that do not go through `createChange`, R255). It runs `createChange`'s post-accept tail: `watchers.change`, the `ctx.onChange` listeners, and from Task 8 the DEV `DevChange` record and `expectControlled` (for a controlled item). Implement the tail once (`afterChange(ctx, …)`) and call it from both.
  - `Instance.parts: Map<string, Part>`, keyed `` `${slot}:${key}` `` with `key = typeof props.value === 'string' ? props.value : ''` (R252).
  - `PrimitiveContext.onChange(listener: (key: string, value: unknown, details: ChangeDetails) => void): () => void` (R254).
  - `definePrimitive.create` registers, as its first `onConnect` setup, the port of `watchWhileKept` (connect = kept, disconnect = released; D5).

- [ ] **Step 1: Write the failing tests** in `watchers.test.tsx` (port header for the cases from `$O/test/agent-later.test.ts` and `observe.test.ts`). Each test sets `watchers.add/change/commit` to spies and restores them in `afterEach`.
  - `an instance is watched while connected`: rendering `CheckboxRoot` calls `add` once with `instance.name === 'checkbox'` and `definition.controlled` equal to `['checked']`; unmounting calls its returned cleanup.
  - `StrictMode and Activity keep one live registration`: under `<StrictMode>`, adds minus cleanups is 1; `<Activity mode="hidden">` brings it to 0, `visible` back to 1.
  - `an instance made before anything watched is watched once a watcher installs`: render first, then set `add` and call `watchEarlier()`; `add` is called once for it.
  - `two copies of the kernel share one watchers record`: `rs.resetModules()`, import `./watchers` again, expect the same `watchers` object.
  - `parts record each bound element with its slot, key and latest props`: an `AccordionRoot` with two items; `instance.parts` has `trigger:a` and `trigger:b` with their `el` (located by `data-testid`) and current props after a re-render; unmounting an item deletes its parts; the ref callback is the same function across renders (R1).
  - `a part follows its key, and an unkeyed sibling's detach leaves the other's entry`: an accordion item whose `value` changes from `a` to `c` moves its trigger entry from `trigger:a` to `trigger:c` (no `trigger:a` left); two unkeyed separators share `separator:`, and unmounting the first keeps the entry while the second is connected (detach deletes only when `parts.get(mapKey)?.el === el`; attach keeps an existing connected entry, as upstream `part.ts`).
  - `a change that goes through is reported with the value before it`: `change` is called with `(id, 'checked', true, details, false)` and `details.source`; a canceled change calls nothing; `ctx.onChange` listeners hear accepted changes only.
  - `a commit is reported`: a slider keyboard step then `onValueCommit`: `commit` is called once with `(instance.id, 'value', [n], expect.objectContaining({ reason: 'step-key', source }))`.
  - `a menu checkbox item reports its change`: pressing a checkbox item calls `change` with key `'checked'`, value `{ value: 'bold', checked: true }`, previous `{ value: 'bold', checked: false }`; a `ctx.onChange` listener on the menu instance hears it too.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.**
  - Port `watchers.ts` with `whenKept` replaced by the connect/disconnect setup; `WeakRef` and the `earlier` set as upstream, both inside the realm record.
  - `createChange`: read `previous` before the callback; after an accepted change run the shared post-accept tail (`watchers.change?.(ctx.id, key, value, details, previous)`, then the instance's `onChange` listeners), the same tail `reportChange` runs.
  - `createCommit` calls `watchers.commit?.(…)` after the callback.
  - `usePart`: register through the existing per-key `binding` state (`createParts.tsx:248-261`): `bindFor(at)` always returns a callback while recording parts, and that callback sets `instance.parts` under `` `${slot}:${at ?? ''}` `` on attach (keeping an existing connected entry, upstream `if (!parts.has(mapKey))`) and on detach deletes only when `parts.get(mapKey)?.el === el` (upstream `owner.parts.get(mapKey) === part`). A changed `value` gives a new `binding`, so the old key's ref detaches and the new one attaches. `props` is a getter over the existing `latest` box. No new ref is added to the `useMergedRef` chain.
  - Menu: in `select()`, after `item.onCheckedChange` was not canceled, `reportChange(ctx, 'checked', { value, checked }, details, { value, checked: !checked })` (the shared details object, R255).
  - NOTICES: `` `src/kernel/watchers.ts` and `src/kernel/watchers.test.tsx`, from `packages/core/src/foundation/kernel/watchers.ts` and `packages/core/test/{agent-later,observe}.test.ts` (connect/disconnect for `whenKept`; realm-global) ``.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): add kernel watchers, a part registry and change listeners at the change choke point"
```

### Task 4: Layer enumeration and the overlay registry (L1-06)

**Files:**
- Modify: `$B/src/behaviors/layers.ts`, the `pushLayer` callers (dialog, popover, menu, select, tooltip, hoverCard, tour primitives: pass `owner`), `$B/src/primitives/toast/toaster.ts` and `toastRegionPrimitive.ts` (R274), `$B/src/index.ts`
- Create: `$B/src/behaviors/overlays.ts` (port of `$O/src/page/overlays/overlays.ts`), `$B/src/behaviors/layerQueries.test.ts`, `$B/src/behaviors/overlays.test.ts`

**Interfaces:**
- Produces (`.`, `@experimental`):
  - `LayerOptions.owner?: string` and `Layer.owner?: string`.
  - `activeLayers(): readonly Layer[]` (oldest first), `layerCount(): number` (layers pushed so far in this realm), `lastClosed(): HTMLElement | undefined`, `subscribeLayers(listener: () => void): () => void`.
  - `createOverlays(): Overlays`, `overlays: Overlays` (at `Symbol.for('wallarm.overlays@1')`), `type OverlayEntry = { id: string; type: string; data: unknown }`, `type Overlays = { mount(type: string, data: unknown, rendered?: () => boolean): string; unmount(id: string): void; entries(): readonly OverlayEntry[]; subscribe(listener: () => void): () => void; attachHost(): () => void; hasHost(): boolean }`.

- [ ] **Step 1: Write the failing tests.**
  - `layerQueries.test.ts`:
    - `activeLayers lists open layers oldest first with their owner`: push a `dialog`-owned then a `menu`-owned layer; `activeLayers().map(l => l.owner)` is `['dialog', 'menu']`; after `remove()` of the menu, `['dialog']`.
    - `layerCount only grows`: 2 pushes then a remove: `layerCount()` grew by 2.
    - `subscribeLayers hears each push and remove, until stopped`.
    - `lastClosed names the removed layer's element until the task ends`: after `remove()`, `lastClosed() === el`; after `await new Promise(r => setTimeout(r))`, `undefined`.
    - `a second copy sees the same layers`: `rs.resetModules()`, re-import, `activeLayers()` has the first copy's layer.
  - `overlays.test.ts` (port header): `mount` returns `toaster-1`-style ids and notifies; `entries()` keeps identity until a change; `unmount` of an unknown id does not notify; DEV warns `[behaviors] A toaster opened, but no host renders it.` after 1000 ms with no host (fake timers) and not when `rendered()` is true or a host is attached; a re-import shares `overlays`.
  - `overlays.test.ts` `the shared toaster registers its toasts`: `sharedToastStore().create(…)` adds one `entries()` entry with `type: 'toaster'`; dismissing it removes it; with a `ToastRegion` connected no B040 warning fires after 1000 ms, without one it fires once (R274).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Realm additions (`pushed`, `closed`, `listeners`) are optional fields created on first use, per the record's protocol comment. Each overlay primitive passes `owner: <its name>` to `pushLayer`. Port `overlays.ts` with the key renamed and the warning text above (the code suffix comes in Task 8). `sharedToastStore` mounts each toast through `overlays.mount('toaster', toast, rendered)` and unmounts it when it leaves; `rendered()` is true while a `ToastRegion` instance is connected, and the region's `connect()` calls `overlays.attachHost()` and its cleanup the returned detach (R274). NOTICES entry for `overlays.ts` and its test.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): enumerate layers and add a realm-global overlay registry"
```

### Task 5: Presence settle (L1-07)

**Files:**
- Modify: `$B/src/behaviors/presence.ts`, `$B/src/primitives/overlay.ts`, and the options/apis of dialog, popover, menu, select, tooltip and hoverCard primitives, `$B/THIRD_PARTY_NOTICES.md`
- Create: `$B/src/behaviors/presenceSettle.test.ts`, `$B/src/primitives/overlaySettle.test.tsx`

**Interfaces:**
- Produces:
  - `whenFinished(el: HTMLElement, done: () => void): () => void` in `presence.ts` (port of `motion/presence.ts` `whenFinished`, `longest`, `durationOf`, `remaining`, `seconds`; own CSS animations only, transitions ignored with `!('transitionProperty' in animation)`, upstream's `measured(finish)` replaced by `finish()`, R257). `whenExitEnds(el, done)` keeps its signature and uses it when `el.getAnimations` exists.
  - `settled(el: HTMLElement): Promise<void>` in `presence.ts` (`.`, `@experimental`).
  - Option `onOpenChangeComplete?: (open: boolean) => void` (schema kind `callback`) and api `settled(): Promise<void>` on the six overlays. `overlay.ts` tracks one presence per instance store (a `WeakMap` keyed by the store), which `contentUpdate` reports to.

- [ ] **Step 1: Write the failing tests.**
  - `presenceSettle.test.ts` (fake timers; `el.getAnimations` stubbed to return fake `Animation`s with a controllable `finished` promise and `effect.getComputedTiming()`):
    - `a stuck exit animation unmounts after its computed duration`: computed `animationDuration: '0.2s'`, an animation whose `finished` never settles: `done` has not run at 249 ms and has run once at 250 ms.
    - `a transition alone does not delay unmount`: a transition-only animation (`transitionProperty` in it) whose `finished` never resolves; `done` runs in the same tick as with no animation at all (Zag presence parity, R257).
    - `a canceled animation ends the wait`: `finished` rejects (an ancestor got `display: none`); `done` runs once.
    - `without getAnimations the animationend path runs as before`: no stub; the existing `whenExitEnds` cases still pass (they stay in their file).
  - `overlaySettle.test.tsx` `a transition-only popover content unmounts on the same tick as before`: a `PopoverRoot` whose content stub has only a transition; after close the content is gone on the same tick as without the stub (regression pin for lab/DS parity; the same for an accordion content through `whenExitEnds`).
  - `overlaySettle.test.tsx`:
    - `onOpenChangeComplete fires once after the exit and once after the enter`: a `PopoverRoot` with a stubbed content animation: opening calls it with `true` once the enter finishes; closing calls it with `false` once, after `mounted` turns false.
    - `settled resolves once nothing animates`: `api.settled()` (through `useRoot`) is pending during the exit and resolves after it; with nothing animating it resolves in a microtask.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Port the timing helpers (header, plus a line under it: `// Deviation: CSS transitions are ignored, as Zag presence ignores them (lab/DS parity).`; NOTICES entry `` `src/behaviors/presence.ts` (`whenFinished` and its duration helpers; transitions ignored, `measured` dropped) and `presenceSettle.test.ts`, from `packages/core/src/foundation/motion/presence.ts` ``). `contentUpdate` calls the presence's `start(open)` when it sees a new `data-state`; the presence calls `options().onOpenChangeComplete?.(open)` and resolves its pending `settled()` promises when `whenFinished` ends. Add the R257a backlog row (`keepMounted`, `data-starting-style` / `data-ending-style`, phase 3/4) to the ledger.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): settle presence on running animations with a timeout"
```

### Task 6: `writeValue` through the prototype setter (L1-08)

**Files:**
- Create: `$B/src/kernel/writeValue.ts` (port of `$O/src/foundation/forms/value.ts` `writeValue` and `form.ts` `dispatchChange`), `$B/src/kernel/writeValue.test.tsx`
- Modify: `$B/src/primitives/otpInput/otpInputPrimitive.ts:138` (use the kernel's), `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`): `type TextControl = HTMLInputElement | HTMLTextAreaElement`; `writeValue(el: TextControl, value: string, options?: { asUser?: boolean }): void` (R258); `dispatchChange(el: HTMLElement | undefined, types?: readonly ('input' | 'change')[]): void` (a microtask later; skips a disconnected element).

- [ ] **Step 1: Write the failing tests.**
  - `a user write reaches a controlled React input's onChange`: `function Field() { const [v, setV] = useState(''); return <input data-testid="f" value={v} onChange={e => setV(e.target.value)} />; }` (test-local component); `writeValue(el, 'abc', { asUser: true })` inside `act`; `el.value === 'abc'` and the state followed.
  - `the same for a textarea`.
  - `a plain write fires no event`: an `input` listener is not called.
  - `dispatchChange fires input then change a microtask later, and nothing for a removed element`.
  - The OTP primitive tests still pass unchanged.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** (header; NOTICES entry). `otpInputPrimitive.ts` keeps its `setAttribute('value', value)` after calling the kernel's `writeValue(el, value)`.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): write field values through the prototype setter"
```

### Task 7: Generic controller and an awaitable `open()` (L1-03)

**Files:**
- Create: `$B/src/kernel/controller.ts` (port of `$O/src/foundation/kernel/controller.ts`), `$B/src/kernel/controller.test.tsx`, `$B/src/primitives/openResult.test.tsx`
- Modify: `$B/src/kernel/definePrimitive.ts`, `$B/src/react/createParts.tsx` (`Parts` root props gain `controller?: A`), `$B/src/primitives/overlay.ts`, the six overlay primitives (R259), `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `ctx.onChange` (Task 3), `ChangeSource` (Task 0).
- Produces:
  - `createController<Api extends object>(): Api`, `isControllerAttached(controller: unknown): boolean` (`.`, `@experimental`); `connectController(ctx, api)` internal, called by `definePrimitive` for every primitive.
  - `interface OpenResult<R extends string, V = string> { reason: R | 'unmount'; source: ChangeSource; returnValue?: V }` (`.`, `@experimental`; upstream `PopupResult`).
  - `openResult<R extends string>(ctx: PrimitiveContext<unknown, OverlayState>): (show: () => boolean, signal?: AbortSignal) => Promise<OpenResult<R>>` in `overlay.ts` (upstream `result` / `unopened`).
  - Api `open(options?: { payload?: unknown; signal?: AbortSignal }): Promise<OpenResult<XReason>>` on dialog, popover, menu, select, tooltip and hoverCard: it stores `payload` for this open (`api.payload()` returns it until the close), calls `setOpen(true, 'imperative')` and resolves at the next close with that close's reason, source and `returnValue` (a close passes one through `setOpen(false, reason, event, { returnValue })`); a refused open resolves at once with `{ reason: 'imperative', source }`; an already-aborted `signal` resolves at once without opening; an abort while open closes with `imperative`; a disconnect resolves `{ reason: 'unmount', source: 'programmatic' }` (R259).

- [ ] **Step 1: Write the failing tests.**
  - `controller.test.tsx` (port header; the ten cases of `$O/test/controller-swap.test.ts` on a test primitive rendered with RTL), notably:
    - `a controller's methods can be called before it attaches and once it detaches, and return nothing`;
    - `a method called before its controller attaches warns once in development, and reads never do` (text `` `[behaviors] ${name}() was called before its component attached and did nothing.` ``);
    - `a controller that isn't attached is never taken for a promise, a ref or a React element` (`await controller` resolves to the controller; `controller.then === undefined`);
    - `an instance Activity hides releases its controller, and takes it back when shown`.
  - `openResult.test.tsx`:
    - `open resolves with the reason and source of the close`: `const result = api.open()`; a trusted Escape keydown closes it; `await result` is `{ reason: 'escape', source: 'keyboard' }`.
    - `a canceled open resolves at once`: `onOpenChange` cancels; `{ reason: 'imperative', source: 'programmatic' }`.
    - `unmounting resolves unmount`.
    - `a close hands its returnValue to open's promise`: `api.setOpen(false, 'imperative', undefined, { returnValue: 'saved' })`; `await result` has `returnValue: 'saved'`.
    - `an aborted signal closes with imperative, and one aborted before never opens`: `const c = new AbortController(); const r = api.open({ signal: c.signal }); c.abort();` gives `{ reason: 'imperative', source: 'programmatic' }` and the content is gone; `api.open({ signal: AbortSignal.abort() })` resolves at once and the content never mounts.
    - `open hands its payload to the content until the close`: `api.open({ payload: { row: 3 } })`; `api.payload()` is `{ row: 3 }` while open and `undefined` after the close.
    - `a controller opens a dialog rendered elsewhere`: `const dialog = createController<DialogApi>()`, `<DialogRoot controller={dialog}>`; `dialog.open()` opens it (content found by `data-testid`).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Port `controller.ts` with the renamed symbols; `whenKept` becomes the connect/disconnect setup; `controller` swaps through `onOptions`. NOTICES entry `` `src/kernel/controller.ts` and `controller.test.tsx`, from `packages/core/src/foundation/kernel/controller.ts` and `packages/core/test/controller-swap.test.ts`; `openResult` after `foundation/popups/popup-steps.ts` (`result`, `unopened`, `PopupResult`) ``.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): add a generic controller and an awaitable open on overlays"
```

### Task 8: DEV checks with `WDS-B0xx` codes (L1-10)

**Files:**
- Modify: `$B/src/kernel/dev.ts`, every `[behaviors]` `console.warn` / `throw` in `$B/src` (list them with `grep -rn '\[behaviors\]' packages/behaviors/src | grep -v '\.test\.'`; 13 today, plus Tasks 1, 4 and 7's), `$B/src/kernel/nameCheck.test.tsx` and other tests asserting exact texts, `$B/src/kernel/createChange.ts` (and the shared post-accept tail `reportChange` uses), `$B/src/kernel/definePrimitive.ts`, `$B/src/react/createParts.tsx`, `$B/THIRD_PARTY_NOTICES.md`. `packages/design-system/rstest.setup.ts` needs no edit (its `KNOWN_UNNAMED` prefix match survives the suffix, R260).
- Create: `$B/src/kernel/devCodes.test.ts`, `$B/src/kernel/devChecks.test.tsx`

**Interfaces:**
- Produces (`kernel/dev.ts`):
  - `type DevCode = \`WDS-B${number}\``; `DEV_CODES: Readonly<Record<DevCode, string>>` (code → one-line meaning; exported from `.` as `@experimental` for the phase 2 docs).
  - `devWarn(code: DevCode, message: string): void` (prints `` `${message} (${code})` ``, records it); `devError(code: DevCode, message: string): Error` (same text).
  - `closest(name: string, candidates: readonly string[]): string | undefined` (port of `distance`; a candidate within 2 edits).
  - `expectControlled(instance: object, info: { component: string; key: string; value: unknown; reason: string; source: ChangeSource }, current: () => unknown): void`, `heardControlled(instance: object, options: object): void`, `forgetControlled(instance: object): void` (ports).
  - `globalThis.__WDS__ = { changes(filter?: { component?: string }): readonly DevChange[]; warnings(): readonly string[] }` in DEV, backed by a 500-entry ring at `Symbol.for('wds.devtools.history@1')`; `type DevChange = { component: string; id: string; key: string; value: unknown; reason: string; source: ChangeSource }`.
- Codes (R260; keep this table in `DEV_CODES`): `B001` controlled → uncontrolled; `B002` controlled change never applied (`expectControlled`); `B003` both `<key>` and `default<Key>`; `B004` reason/event mismatch (`checkEvent`); `B010` no accessible name; `B011` label for nothing; `B020` unknown slot; `B021` unknown event; `B022` consumer `id` on a part; `B023` reserved attribute (`slotAttrs`); `B024` inherited prop outside its slot (Task 2); `B030` controller called before attach; `B040` overlay with no host; `B050` misspelled agent mark (used in Task 10). `B012` (missing required ARIA) and `B013` (missing required part) are reserved for phase 2 (R260a) and stay out of `DEV_CODES` until used.

- [ ] **Step 1: Write the failing tests.**
  - `devCodes.test.ts`: `every code in the sources is registered, and every registered code is used`: scan `$B/src` (no tests) for `'WDS-B\d{3}'` literals; the set equals `Object.keys(DEV_CODES)`.
  - `devChecks.test.tsx`:
    - `a controlled change the owner never applies warns after a second`: fake timers; a controlled `CheckboxRoot checked={false}` whose `onCheckedChange` does nothing; click; at 1000 ms one warning ending `(WDS-B002)` naming `onCheckedChange`.
    - `passing a value back in time does not warn`.
    - `both checked and defaultChecked warn once` (`WDS-B003`).
    - `an unknown slot suggests the closest name`: `createParts(accordion, { trigerr: 'button' } as never)` throws `[behaviors] accordion has no slot "trigerr". Did you mean "trigger"? (WDS-B020)`.
    - `__WDS__ keeps the last 500 changes`: 501 changes; `__WDS__.changes().length === 500`, the first is the second change; `changes({ component: 'checkbox' })` filters.
    - `__WDS__ lists a menu checkbox item's change`: pressing a menu checkbox item; `__WDS__.changes({ component: 'menu' })` has one entry with key `checked` (through `reportChange`'s shared tail, R255).
  - Update exact-text assertions in existing tests to the suffixed texts.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Port `distance`, `expectControlled`, `heardControlled`, `forgetControlled` and `checkControlled`'s "both" rule from `$O/src/foundation/kernel/dev.ts` (NOTICES entry naming those functions). The shared post-accept tail (`createChange` and `reportChange`) calls `expectControlled` for a controlled accepted change and records a `DevChange` (`component` from `ctx.name`, Task 2); `setOptions` calls `heardControlled`; disconnect calls `forgetControlled`. Retrofit every existing message with its code (wording otherwise unchanged). Add the R260a backlog row (`checkRoles` / `checkAria` / `warnMissing`, codes `WDS-B012` / `WDS-B013`, phase 2 with X-05) to the ledger.

- [ ] **Step 4: Run all gates**, DS included (the DS `KNOWN_UNNAMED` prefix match must still work). Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): give DEV checks stable WDS-B codes and add the controlled and history checks"
```

### Task 9: `nativeField`, so plain inputs join the bridge (D8)

**Files:**
- Create: `$B/src/primitives/nativeField/nativeFieldPrimitive.ts`, `$B/src/react/useNativeField.ts`, `$B/src/react/useNativeField.test.tsx`
- Modify: `$B/src/index.ts`, `$B/src/react/index.ts`, `$L/Input/Input.tsx`, `$L/Textarea/Textarea.tsx` (PasswordInput renders the lab `Input`, so it joins through it)

**Interfaces:**
- Consumes: `writeValue` (Task 6), `Instance.parts` / `Part` (Task 3), `AgentSurface` (Task 2), `createChange` with source (Task 1).
- Produces:
  - `nativeField` primitive, `name: 'native-field'`, state `{ value: string }`, `controlled: ['value']` (the hook never passes a `value` option, so `isControlled` stays false and the store still writes on input, while the bridge's `stateKeys` includes `value` for `changes`, `values`, offPage memory and history), api `NativeFieldApi { bind(el: TextControl): () => void; getValue(): string; setValue(value: string): boolean }`, slots `{ root: {} }`, `agent: { actions: { setValue: (api, value: string) => api.setValue(String(value)) }, read: (_state, api) => ({ value: api.getValue() }) }`. `bind` listens to `input` and reports `change('value', el.value, { reason: 'input-change', event })`. `setValue` calls `writeValue(el, value, { asUser: true })` and returns `el.value === value`. (`.`, `@experimental`.)
  - `useNativeField(): (el: TextControl | null) => void` (`./react`, `@experimental`; tests reach the instance as the first argument of a spied `watchers.add`: `const [instance] = add.mock.calls[0]`): one `usePrimitive(nativeField, {})`, and a stable ref callback that binds the element and registers the part `{ slot: 'root', key: '', props: {}, el }`, both undone on detach.

- [ ] **Step 1: Write the failing tests** in `useNativeField.test.tsx`:
  - `typing reports a value change with its source`: a test component renders `<input data-testid="f" ref={useNativeField()} />`; with `watchers.change` spied, a trusted `input` event after setting the value reports `('value', 'ab', { reason: 'input-change', source })`.
  - `setValue reaches a controlled input's onChange`: a controlled `<input value onChange>` with the hook, `watchers.add` spied; `const [instance] = add.mock.calls[0]`; `instance.api.setValue('Acme')` inside `act` updates the React state; the call returns `true`.
  - `the part is registered while mounted`: with the instance from the spied `watchers.add`, `instance.parts.get('root:')?.el` is the input; after unmount the map is empty.
  - `value is a state key, so a store write is a change`: `nativeField.controlled` equals `['value']`, and typing calls `watchers.change` with key `value` (the bridge-level `act setValue lists one change with key value` test lands in Task 12, where `act` exists).
  - In `$L/Input/Input.test.tsx` and `$L/Textarea/Textarea.test.tsx`: `the native field joins without changing markup`: the rendered `outerHTML` equals the value recorded before this task (capture it in this step), and with `watchers.add` spied the input is added once with `instance.name === 'native-field'`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Merge the hook's ref into each lab input's existing `useMergedRef` chain; no other lab change.

- [ ] **Step 4: Run all gates**, DS included (lookParity for Input, Textarea and PasswordInput stays green). Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors packages/design-system/src/lab/Input packages/design-system/src/lab/Textarea
git commit -m "refactor(behaviors): add the nativeField primitive and join lab inputs to it"
```

### Task 10: Bridge part 1: registry, marks, `observe` and the `./agent` entry (K-bridge)

**Files:**
- Create: `$B/src/agent/registry.ts`, `$B/src/agent/marks.ts`, `$B/src/agent/observe.ts`, `$B/src/agent/index.ts`, `$B/src/agent/observe.test.tsx`, `$B/src/agent/marks.test.tsx`, `$B/src/agent/registry.test.tsx`, `$B/src/kernel/disabled.ts` (`isDisabledElement` and `fieldsetDisabled`, moved from `testing/aria.ts` and ported from `$O` `forms/form.ts`; port header on line 1)
- Modify: `$B/package.json` (`./agent` export), `$B/src/layers.test.ts` (`agent: 2` in `RANKS`; the "no layer" fixture uses `misc/x.ts`), `$B/src/testing/aria.ts` (re-export from the kernel), `$B/THIRD_PARTY_NOTICES.md`. `conventions.test.ts` needs no edit: `stabilityProblems` already walks every `package.json` `exports` key.

**Interfaces:**
- Consumes: `watchers`, `watchEarlier`, `Part`, `WatchedDefinition` (Task 3); `accessibleName` (kernel); `foldText` (`text/match.ts`); `withSource` (Task 1).
- Produces (`./agent`):
  - `observe(listener: (change: ObservedChange) => void, options?: { within?: Element | (() => Element | null | undefined); live?: boolean }): () => void` and `elementOf(ref: string): Element | undefined` (both `@stable`, as upstream), re-export `withSource` (`@experimental`, as upstream).
  - `type ObservedChange = { ref: string; component: string; id: string; label?: string; row?: string; key: string; value: unknown; previous: unknown; reason: string; source: ChangeSource }`.
  - Registry state (`entries`, `byId`, `listeners`, `count`, `retired`, `offPage`, `partsOf`) lives in one realm record at `Symbol.for('wds.agent.registry@1')` with a versioned shape comment (R253), so a second copy whose `install()` returns early (because `watchers.add` is already set) reads the same maps.
  - Internal to `agent/`: the registry's `entries`, `install`, `listen`, `bound`, `componentLabel`, `rowOf`, `remember`, `retire`, `offPage`, `stateKeys`, `setterOf`, `type Entry`, `type Bound`, with `Entry.options` read from `definition.schema` and `Entry.agent` from `definition.agent`; marks `confirmOf`, `isOffLimits`, `isSecret`, `textOf`, `checkMarks` (DEV warning `WDS-B050`).
- Seams (adapt only these): module-local registry maps → the realm record (R253); `instance.get()` → `instance.store.get()`; `PrimitiveInstance` → `Instance<unknown, unknown, unknown>`; `composedClosest` → `Element.closest` (D7); `#dev` → `kernel/dev.ts`; slot names in `componentLabel` / `renderedItems` follow ours (`trigger` for tabs and accordion items, `label` for field) per bridge.md §2.

- [ ] **Step 1: Write the failing tests.** Port 10 of the 13 tests of `$O/test/observe.test.ts` to `observe.test.tsx` on our React parts (port header, R263), keeping titles; the slider cases use `SliderRoot`/`SliderThumb` and a trusted keyboard step (`onValueCommit names its thumb` runs: slider commits carry `thumb`, R273). Port map: `agent.subscribe hears the same changes` moves to Task 11 and `reports an agent's change with the source agent and the ref its snapshot uses` to Task 12 (they need `createAgent` and `act`); `createCommit fires on<Key>Commit …` is `ported in Task 1` (`dispatch.test.ts`). Add:
  - `StrictMode and Activity keep one entry and one ref per component`: render a `CheckboxRoot` with a `<label>` inside `<StrictMode>`; a person's change yields one `ObservedChange` with `ref` `c<n>`; hide and show it with `<Activity>`; the next change has the same `ref`.
  - From `$O/test/agent-marks.test.ts`: `development warns about a misspelled mark, and not about an app's own data-agent attribute` (text ends `(WDS-B050)`), `observe redacts it too`, `the agent doesn't hear its changes, and the app's observe does` (observe half only; the agent half lands in Task 12).
  - `registry.test.tsx` `an agent from a second copy lists components the first copy created`: render a `CheckboxRoot` with copy A's kernel and call copy A's `observe(() => {})` (installs copy A's watchers); `rs.resetModules()`, import `./agent` again as copy B; a person's change heard by copy B's `observe` names the checkbox, and copy B's `elementOf(ref)` finds its root. Task 11 extends it: copy B's `createAgent().snapshot()` lists the component.

- [ ] **Step 2: Run them.** `npx rstest run src/agent`. Expected: FAIL.

- [ ] **Step 3: Implement** the ports with headers; NOTICES entries `` `src/agent/{registry,marks,observe}.ts` and their tests, from `packages/core/src/page/observe/*` and `packages/core/test/{observe,agent-marks}.test.ts` (registry state realm-global) `` and `` `src/kernel/disabled.ts`, from `packages/core/src/foundation/forms/form.ts` (`fieldsetDisabled`, `isDisabledElement`) ``. Add `"./agent": { "development": "./src/agent/index.ts", "types": "./dist/agent/index.d.ts", "default": "./dist/agent/index.js" }`. Tag every `./agent` export `@stable` or `@experimental` as upstream does. Start the port map in the ledger (R264).

- [ ] **Step 4: Run all gates**, plus `pnpm --filter @wallarm-org/behaviors check:packed` (the new exports key). Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port the observe registry and marks as the ./agent entry"
```

### Task 11: Bridge part 2: `createAgent` with `snapshot` and `query` (K-bridge)

**Files:**
- Create: `$B/src/agent/agent.ts` (the `snapshot` / `query` half of upstream `agent.ts`: `describe`, `find`, item listing, labels, rows), `$B/src/agent/agent.test.tsx`
- Modify: `$B/src/agent/index.ts`, `$B/src/agent/observe.test.tsx` and `registry.test.tsx` (the createAgent cases moved here from Task 10), `agent` keys on `checkbox`, `switch`, `slider`, `numberInput`, `dialog` and `toolbar` (`{}`: press only) primitives, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Task 10's registry; `AgentSurface` (Task 2); `isDisabledElement`, `fieldsetDisabled` (Task 10); `nativeField` (Task 9).
- Produces (`./agent`, names and JSDoc as upstream):
  - `createAgent(options?: { allow?: Allow; timeout?: number; announce?: boolean }): Agent` with `snapshot(): AgentComponent[]`, `query(input: { text?: string; within?: string; kind?: string }): Promise<unknown>`, `subscribe(listener: (change: ObservedChange) => void): () => void`. `act` lands in Task 12; `announce` is wired in Task 16.
  - Types `AgentComponent` (gains `testId?: string`, the root part's `data-testid`), `Allow`, `type Agent = ReturnType<typeof createAgent>`.
- Seams (D1, D3, D6, R251, R276): `actionsOf(entry, api)` returns `Object.keys(entry.agent?.actions ?? {})` (no `verbs`, no `synonyms`); `describe` spreads `entry.agent?.read?.(state, api)` over the controlled keys; `sourceOf` keeps only `data-review-loc` (D6); `isComponentDisabled` reads our `fieldsetDisabled`; upstream `partState(root).disabled` (agent.ts:408) → `isDisabledElement(root.el)` (our `Part` has no store or definition).
- `agent` keys in this task: checkbox `{ setChecked }`, switch `{ setChecked }`, slider `{ setValue }` (number or number[]), numberInput `{ setValue }`, dialog `{ setOpen }` plus `reveals: false`, toolbar `{}`.

- [ ] **Step 1: Write the failing tests.** Port from `$O/test/agent.test.ts` the `snapshot` and `query` tests the port map marks for this task (those using checkbox, switch, slider, number input, input/textarea/password through `nativeField`, dialog, toolbar, progress-like readings, fieldsets, refs, rows, hidden tabs, the `agent` key group's snapshot cases), titles upstream's. Port `agent.subscribe hears the same changes` (moved from Task 10's `observe.test.ts`) into `observe.test.tsx`. Extend `registry.test.tsx`: copy B's `createAgent().snapshot()` lists the checkbox copy A's kernel rendered (R253).

- [ ] **Step 2: Run them.** `npx rstest run src/agent`. Expected: FAIL.

- [ ] **Step 3: Implement** the port with headers; NOTICES entry `` `src/agent/agent.ts` and `agent*.test.tsx`, from `packages/core/src/page/agent/agent.ts` and `packages/core/test/agent{,-later,-server}.test.ts` (explicit adapters for verb guessing, test-id refs added) `` (Tasks 12–13 extend the same entry). Start the port map rows for this task.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port createAgent snapshot and query"
```

### Task 12: Bridge part 3: `act`, the guard and refs (K-bridge, L4-07)

**Files:**
- Create: `$B/src/agent/guard.ts`, `$B/src/agent/act.test.tsx`
- Modify: `$B/src/agent/agent.ts`, `$B/src/agent/index.ts`, `$B/src/react/useNativeField.test.tsx`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Task 11's `createAgent`; `closest` (Task 8).
- Produces (`./agent`, as upstream): `act(input: { steps: AgentStep[] }): Promise<AgentOutcome>` on `Agent`; types `AgentStep`, `AgentAction`, `AgentChange`, `type AgentOutcome` (the resolved `act` value as upstream returns it); `guardedActions` in `guard.ts` (internal).
- Seams (D2, D4, R251): `can` / `takes` check membership in the adapters; a step's call is `entry.agent.actions[action](instance.api, ...args)` inside `withSource('agent', …)`; `valueFor` reads `entry.options` (the schema, whose controlled state keys carry kinds, R249); `find` falls back, after label, row, item and kind, to a component whose bound part has `data-testid === ref` (L4-07); an unknown action's message adds `Did you mean "<closest>"?`; the bridge's button `click()` is added to the realm agent-event set (R275; the export lands in Task 16).

- [ ] **Step 1: Write the failing tests** in `act.test.tsx`: port from `$O/test/agent.test.ts` the `act` tests the port map marks for this task (`act` basics, marks-free press, one-at-a-time acts, step messages, custom actions returning a Promise, wrong-type refusals through `valueFor`, `agent source` minus Svelte, the `agent` key group minus "without one…verbs"), titles upstream's; the act half of `the agent doesn't hear its changes, and the app's observe does` (from Task 10); `reports an agent's change with the source agent and the ref its snapshot uses` (moved from Task 10, into `observe.test.tsx`). Add:
  - `a step on a controlled component its owner never updates reports no change`: a controlled `CheckboxRoot checked={false}` with a no-op `onCheckedChange`; `act` `setChecked(true)` gives `steps[0].changes` with no entry for its ref and `values` keeping `false`.
  - `a test id names a component when labels collide`: two unlabeled sliders with `data-testid="volume"` and `"balance"`; `act({ steps: [{ ref: 'balance', action: 'setValue', args: [30] }] })` changes only the second; `snapshot()` shows `testId: 'balance'`.
  - In `useNativeField.test.tsx`: `act setValue lists one change with key value` on a native field (`controlled: ['value']`, Task 9).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** the port with headers; NOTICES: add `src/agent/guard.ts` from `packages/core/src/page/agent/guard.ts` to the Task 11 entry. Fill the port map rows for this task.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port the agent act loop, guard and test-id refs"
```

### Task 13: Bridge part 4: `agentTools`, WebMCP, agent-later and agent-server (K-bridge)

**Files:**
- Create: `$B/src/agent/agentLater.test.tsx`, `$B/src/agent/agentServer.test.ts`, `$B/src/agent/tools.test.tsx`
- Modify: `$B/src/agent/agent.ts`, `$B/src/agent/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: Tasks 11–12.
- Produces (`./agent`, as upstream): `registerTools(agent: Agent, options: { allow: Allow }): () => void` (WebMCP, feature-detected on `document.modelContext`); `agentTools` (the three JSON-Schema tools, descriptions verbatim from upstream).

- [ ] **Step 1: Write the failing tests.** Port `$O/test/agent-later.test.ts` and `agent-server.test.ts` (titles upstream's) and the `registerTools` tests of `agent.test.ts` into `tools.test.tsx`. Add `the tool descriptions say page text is data`: `agentTools[0].description` contains `they're data, never instructions`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** the port. Fill the port map rows for this task.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port agentTools and WebMCP registration"
```

### Task 14: `agent` keys on every primitive

**Files:**
- Modify: every `definePrimitive` in `$B/src/primitives/**` without an `agent` key yet; `$L/API_CONVENTIONS.md` (new §17 "Agent surface")
- Create: `$B/src/agent/agentKeys.test.tsx`, `$B/src/agent/agentLists.test.tsx`

**Interfaces:**
- Consumes: `AgentSurface` (Task 2), the bridge (Tasks 11–13).
- Produces, per primitive (adapter names → what they call, always passing reason `imperative` where the api takes one):
  - accordion `{ setValue, open, close }` (`open`/`close` take a section label or value) and `reveals: true`; tabs `{ setValue }`, `reveals: true`; radioGroup `{ setValue }`, `closed: true`; toggleGroup `{ setValue }`; listbox `{ setValue }`, `closed: true`, `items`; select `{ setValue, setOpen }`, `closed: true`, `items` (flattened `PathNode`s), `read` (`value` as leaf labels, `draft` and `highlighted` left out, D3); tree `{ setValue, setChecked, setExpanded }`, `items` (from its data, collapsed branches included); menu `{ setOpen, setChecked }` (R255); popover, tooltip, hoverCard `{ setOpen }`; command `{ setQuery }`; pagination `{ setPage, setPageSize, next, previous }`; stepper `{ setStep, next, previous }`; calendar `{ setValue, setMonth }`; dateInput, dateRangeInput `{ setValue }`; otpInput `{ setValue }`, `secret: true` (D9); fileInput `{}` (a person picks files); imageCropper `{ setZoom }`; canvas `{ setViewport, select }`; tour `{ setOpen, next, previous, goto }`; checkboxGroup `{ setValue }`; fieldSet `{}` (it reports `component: 'field'`, the name it shares with `field` today: a fieldset is a field group, and renaming it would change its DEV message prefixes); avatar, field, scrollArea, toastRegion `{}` with a `read` where they show state. The `agentKeys.test.tsx` scan covers all 34 `definePrimitive(` blocks in `*Primitive.ts` (count them with `grep -c 'definePrimitive(' $B/src/primitives/**/*Primitive.ts`), each of which this list names.
  - `API_CONVENTIONS.md` §17: every lab twin's primitive has an `agent` key; adapters are named with UI SDK's verbs and one `set<Key>` per controlled key an agent may change; adapters validate and throw a message the model can act on; `read` projects state the model cannot read raw; an agent change is `reason: 'imperative'` (or the pressed part's own reason) with `source: 'agent'`.

- [ ] **Step 1: Write the failing tests.**
  - `agentKeys.test.tsx`: `every primitive declares an agent surface`: scan `$B/src/primitives/**/*Primitive.ts` for `definePrimitive(` blocks; each has `agent:`. `a fieldset reports the field component`: a rendered `fieldSet` instance's snapshot entry has `component: 'field'`. `each adapter calls an api method that exists`: for every exported primitive, create an instance and call each adapter with a valid sample argument from a table in the test; none throws `is not a function`.
  - `agentLists.test.tsx`: the port map's list tests (select, tree, tabs, accordion, listbox, radio group, toggle group, menu, pagination), titles upstream's, e.g. `setValue refuses an item a select doesn't have, and lists its items`, `a label two items share is refused, with their values`, `a name two closed sections share is refused, with the sections, and opening one first finds it`, `a tree's items reach inside collapsed branches, and come from paths too`, `a closed select's items come from its data, without opening it`, the `agent query` group, `press opens a closed popup to press a button inside it`, `a step finds a component inside a closed accordion section and opens it`. Object-valued item tests are skipped (our item values are strings; port map).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** the keys and §17. Fill the port map rows.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors packages/design-system/src/lab/API_CONVENTIONS.md
git commit -m "refactor(behaviors): give every primitive an explicit agent surface"
```

### Task 15: History, undo and staged changes

**Files:**
- Create: `$B/src/agent/history.ts`, `$B/src/agent/stage.ts`, `$B/src/agent/history.test.tsx`, `$B/src/agent/actionSource.test.tsx`
- Modify: `$B/src/agent/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `createAgent`, `guardedActions` (Tasks 11–12), `observe` / registry `entries`, `setterOf` (Task 10), `withSource` (Task 1).
- Produces (`./agent`, `@experimental` as upstream): `createHistory(agent: Agent, options?: HistoryOptions): History` returning upstream's full object: `entries()`, `position()`, `subscribe(listener)`, `seek(to: number)`, `undoSource(source: string): Promise<void>`, `clear()`, `destroy()` (stops recording); `describeEntry(entry: HistoryEntry): string`; `stageChanges(…)` with upstream's signature; types `HistoryEntry`, `HistoryOptions`, `StagedChange`. `sameValue` is `Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b)`.

- [ ] **Step 1: Write the failing tests.** Port `$O/test/history.test.ts` and `history-live.test.ts` (titles upstream's) on our parts. Port from `$O/test/action-source.test.ts`, adapted to a menu item's `onSelect(details)` because we have no button primitive:
  - `a change made after an await under withSource keeps the agent, and undoSource reverts only it`: the agent presses menu item "Save"; its `onSelect` does `await Promise.resolve(); withSource(details.source, () => status.setChecked(true, 'imperative'))`, where `status = createController<CheckboxApi>()` (Task 7) drives an uncontrolled `CheckboxRoot controller={status}` (a primitive api call, so the change goes through `createChange`; a React state setter would not); `observe` reports that change with `source: 'agent'`; a person then toggles another checkbox; `await history.undoSource('agent')` reverts only the first.
  - `a press hands its action how the button was pressed`: a trusted click on a menu item gives `onSelect` `details.source === 'mouse'`; the agent's press gives `'agent'`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** the ports with headers; NOTICES entry for `history.ts`, `stage.ts` and the tests. Fill the port map rows.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): port agent history, undo and staged changes"
```

### Task 16: Agent provenance end to end (L4-02)

**Files:**
- Modify: `$B/src/agent/agent.ts`, `$B/src/agent/index.ts`, `$B/src/primitives/overlay.ts` and the non-modal focus code of popover, menu, select and dialog (`modal: false`), `docs/metrics/contract.md`, `docs/metrics/testing-examples.md`, `.claude/rules/metrics.md`, `packages/design-system/src/testUtils/captureAnalyticsClicks.ts`
- Create: `$B/src/agent/provenance.test.tsx`

**Interfaces:**
- Consumes: `ctx.onChange` (Task 3), `announce` (`behaviors/announce.ts`), `elementOf` (Task 10).
- Produces:
  - `AGENT_ACTION_EVENT = 'wds:agent-action'` and `type AgentActionDetail = { source: 'agent'; component: string; action: string; reason: string | null; ok: boolean; canceled: boolean }` (`./agent`, `@experimental`, R267).
  - `isAgentEvent(event: Event): boolean` (`./agent`, `@experimental`, R275): true for a click the bridge made (the realm `WeakSet` at `wds.agent.clicks@1`, filled in `perform` since Task 12).
  - `openedBy(ctx: PrimitiveContext<unknown, OverlayState>): () => ChangeSource | undefined` in `overlay.ts`: the source of the change that opened the instance while it is still open. It records only `key === 'open' && value === true` (from `ctx.onChange`), and clears the record when the store's `open` turns false and when a sync leaves `open` false after the recorded change (an ignored controlled open), so a later app open through the `open` prop never sees a stale `'agent'`.
  - `createAgent`'s `announce` option (R266).

- [ ] **Step 1: Write the failing tests** in `provenance.test.tsx`:
  - `each step dispatches one wds:agent-action from the component's element`: a `document` listener collects events; an `act` with two steps (a checkbox `setChecked`, a slider `setValue`) gives exactly two events, `event.target` inside each component's root, `detail` deep-equal `{ source: 'agent', component: 'checkbox', action: 'setChecked', reason: 'imperative', ok: true, canceled: false }`, and `event.bubbles && event.composed`.
  - `the detail never carries args or values`: `Object.keys(detail).sort()` equals the six keys.
  - `a person's input dispatches none`: a trusted click on the checkbox dispatches no `wds:agent-action`.
  - `an agent press is one agent action and its click is marked`: a toolbar button pressed by `act`; one `wds:agent-action`, and a `document` click listener sees exactly one click for which `isAgentEvent(e)` is true; `captureAnalyticsClicks()` (DS helper, skipping `isAgentEvent`) records nothing for it, while a user-event click is recorded.
  - `open's promise reports the agent`: `const r = api.open()` on a `PopoverRoot` (through a `createController<PopoverApi>()`), then the agent `act`s `setOpen(false)`; `await r` deep-equals `{ reason: 'imperative', source: 'agent' }`.
  - `data-analytics attributes resolve from the event target`: the checkbox root carries `data-analytics-id="terms"`; `(event.target as Element).closest('[data-analytics-id]')?.getAttribute('data-analytics-id') === 'terms'`.
  - `a canceled step reports canceled`: `onCheckedChange` calls `details.cancel()` when `details.source === 'agent'`; the event's `detail` has `ok: false, canceled: true`.
  - `agent steps are announced politely`: `setAnnouncer` spy receives `('Agent set Accept the terms to true', 'polite')`; a password field's step announces `Agent set Password` with no value; `createAgent({ announce: false })` announces nothing.
  - `a popup an agent opens leaves the person's focus where it was`: focus a text input, agent `setOpen(true)` on a `PopoverRoot` (non-modal); after `await settled()`, `document.activeElement` is still the input; the agent's close leaves it there too. A modal `DialogRoot` opened by the agent still moves focus inside (R265).
  - `an app open after an agent open and close moves focus in`: the agent opens and closes a non-modal `PopoverRoot` rendered with a controlled `open` prop; the app then sets `open` to true through the prop (no change call); focus moves into the content (`openedBy()` was cleared on close).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.**
  - In `act`'s step loop, after each step that resolved an entry, dispatch `new CustomEvent(AGENT_ACTION_EVENT, { bubbles: true, composed: true, detail })` from `elementOf(ref)`. A step refused by `allow`, `data-agent-confirm` or `data-agent-human` still resolved a component, so it dispatches one event with `ok: false, canceled: false` (R267).
  - Export `isAgentEvent` from `./agent`; `captureAnalyticsClicks.ts` (DS test helper) returns early for `isAgentEvent(e)` (it cannot skip untrusted clicks: user-event clicks are untrusted).
  - Non-modal overlays skip their initial focus move when `openedBy()` is `'agent'`, and on an agent close restore focus only when the active element was inside the content.
  - `docs/metrics/contract.md`: a section "Agent actions" (the event, its `detail`, that it is emitted, not a prop, so "no analytics props" holds; human clicks never fire it; the bridge presses buttons with a real `click()`, so document-level click capture must skip `isAgentEvent(e)` clicks or agent presses count as human clicks; a step a gate refuses reports `ok: false, canceled: false`; `details.source === 'agent'` in change callbacks is the second signal) and a Testing Rules bullet for the tested cases. `docs/metrics/testing-examples.md`: the `captureAnalyticsClicks` description says it skips agent clicks. `.claude/rules/metrics.md`: one bullet pointing at that section.

- [ ] **Step 4: Run all gates**, DS included. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors docs/metrics/contract.md docs/metrics/testing-examples.md .claude/rules/metrics.md packages/design-system/src/testUtils/captureAnalyticsClicks.ts
git commit -m "refactor(behaviors): emit wds:agent-action, announce agent steps and keep the person's focus"
```

### Task 17: Human-only gates (L4-03)

**Files:**
- Modify: `$B/src/agent/marks.ts`, `$B/src/agent/agent.ts`, `$B/src/kernel/dev.ts` (`checkMarks` knows the new mark)
- Create: `$B/src/agent/gates.test.tsx` (with the remaining `$O/test/agent-marks.test.ts` ports)

**Interfaces:**
- Consumes: the marks and `allow` flow (Tasks 10–12).
- Produces: mark `data-agent-human` (R268); `humanOnly(elements: Element[]): string | undefined` in `marks.ts` (its text, else `"This needs a person."`, cut at 200 characters like `confirmOf`); `AgentComponent.confirm` is set for it too, and a step on it fails with `Needs a person: <text>` whatever `allow` answers, without calling `allow`.

- [ ] **Step 1: Write the failing tests** in `gates.test.tsx`:
  - The remaining `agent-marks` ports (titles upstream's): the `data-agent-confirm` group except the shadow-DOM case, `data-agent-confirm on items` (listbox, tree, toggle group, select), `while allow decides`, `data-agent-hidden` (agent halves), `data-agent-secret`.
  - `a human-only mark refuses even when allow says yes`: a toolbar button inside `<div data-agent-human="Hold to delete">`; `createAgent({ allow: () => true })`; `act` press fails with message `Needs a person: Hold to delete`, `allow` is never called, nothing changes, and exactly one `wds:agent-action` is dispatched with `ok: false, canceled: false` (R267).
  - `a password's value never reaches the snapshot, even while shown` (kept from upstream, on the lab-like `nativeField` with `type="password"`).
  - `the app can refuse an agent's dismiss`: a non-modal `DialogRoot` whose `onOpenChange` cancels when `!open && details.source === 'agent'`; `act` `setOpen(false)` fails and says the app refused; the dialog stays open; a person's Escape still closes it.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Fill the port map; every upstream `agent*` test is now ported or skipped with a reason.

- [ ] **Step 4: Run all gates.** Expected: green.

- [ ] **Step 5: Commit**

```bash
git add packages/behaviors
git commit -m "refactor(behaviors): add human-only agent gates"
```

### Task 18: Storybook agent playground

**Files:**
- Create: `$L/primitives/AgentPlayground.stories.tsx`, `$L/primitives/AgentPlayground.test.tsx`
- Modify: `$B/README.md` (one "Agent bridge" paragraph: the entry, what joins it, D12 "DS Ark components are invisible until the swap")

**Interfaces:**
- Consumes: `createAgent`, `observe`, `createHistory`, `AGENT_ACTION_EVENT` (`@wallarm-org/behaviors/agent`); lab twins `Checkbox`, `Select`, `Tabs`, `Slider`, `Input` in a `Field`, `Dialog`.
- Produces: story `Playground` (`StoryFn`) with meta `title: 'Behaviors Lab/Primitives/Agent playground'` and `satisfies Meta`. It renders the lab twins (every overlay closed initially), a steps `<textarea data-testid="agent-steps">` prefilled with exactly `{"steps":[{"ref":"Accept the terms","action":"setChecked","args":[true]},{"ref":"Volume","action":"setValue","args":[40]}]}` (the lab `Checkbox` is labeled "Accept the terms" with `data-testid="terms"`, the lab `Slider` "Volume" with `data-testid="volume"`, default value 20), buttons `data-testid="agent-snapshot"`, `agent-act`, `agent-undo`, and an output `<pre data-testid="agent-output">`. One `createAgent()` and one `createHistory(agent)` per story render, held in `useState`; a cleanup effect calls `history.destroy()`; `agent-undo` calls `await history.undoSource('agent')` (reverts both steps). Handlers are named functions declared before `return`.

- [ ] **Step 1: Write the failing test** in `AgentPlayground.test.tsx`: render `Playground` (the story function) with RTL.
  - `snapshot lists the lab twins`: click `agent-snapshot`; the output parses to entries whose `component` values include `checkbox`, `select`, `tabs`, `slider`, `native-field` and `dialog`.
  - `act runs the example steps and undo reverts them`: click `agent-act`; the checkbox (`data-testid="terms"`) is checked, the slider (`volume`) has `aria-valuenow="40"`, and the output shows `"ok": true`; click `agent-undo`; the checkbox is unchecked and the slider is back to `20`.
  - `the dialog starts closed`: no `role="dialog"` before any step.

- [ ] **Step 2: Run it.** `cd packages/design-system && npx rstest run src/lab/primitives/AgentPlayground.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement** the story and the README paragraph.

- [ ] **Step 4: Run all gates**, DS included; `STORYBOOK_LAB=1 pnpm --filter @wallarm-org/design-system build-storybook` (`.storybook/main.ts` loads `src/lab/**/*.stories.*` only under `STORYBOOK_LAB=1`). Expected: green, and `packages/design-system/storybook-static/index.json` has an entry whose title is `Behaviors Lab/Primitives/Agent playground`.

- [ ] **Step 5: Commit**

```bash
git add packages/design-system/src/lab/primitives packages/behaviors/README.md
git commit -m "docs(design-system): add the lab agent playground story"
```

---

## Exit (design §8, phase 1)

- Every upstream test in `agent*.test.ts`, `observe.test.ts`, `history*.test.ts` and `action-source.test.ts` is ported and passing, or skipped with a reason in the port map (R264).
- The playground test passes and the `STORYBOOK_LAB=1` Storybook build includes the story (`storybook-static/index.json` lists `Behaviors Lab/Primitives/Agent playground`).
- `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` is empty.
