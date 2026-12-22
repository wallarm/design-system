# Agent bridge: UI SDK `createAgent` → `@wallarm-org/behaviors`

Paths: `uisdk/` = the UI SDK clone at 220c1a0 (`.../scratchpad/uisdk`), `bh/` = `packages/behaviors/src`,
`lab/` = `packages/design-system/src/lab`.

## 1. What UI SDK ships, and which parts the bridge needs

| File | Lines | Role | Needed for the bridge? |
|---|---|---|---|
| `uisdk/packages/core/src/page/agent/agent.ts` | 2037 | `createAgent` (snapshot / act / query / subscribe), `registerTools` (WebMCP), `agentTools` (JSON Schema) | **Yes, the core** |
| `uisdk/.../page/observe/registry.ts` | 461 | Shared registry: refs `c1…`, labels, row text, off-page memory, change fan-out | **Yes**. Agent and observe both sit on it |
| `uisdk/.../page/observe/marks.ts` | 58 | `data-agent-confirm` / `-hidden` / `-secret`, `textOf` | **Yes**. This is the permissions model |
| `uisdk/.../page/observe/observe.ts` | 64 | `observe(listener, { within, live })`, `elementOf(ref)`, re-exports `withSource` | **Yes**. "Observe changes" |
| `uisdk/.../page/agent/guard.ts` | 12 | WeakMap holding the original `act`, so history can pass a guard | Only together with history |
| `uisdk/.../page/history/history.ts` | 364 | `createHistory` (seek, undoSource, coalesce), `describeEntry` | **Yes**. "History / undo" |
| `uisdk/.../page/history/stage.ts` | 106 | `stageChanges` (preview and revert) | Optional. 100 lines, only through the public agent API |
| `uisdk/.../page/overlays/overlays.ts` | 115 | Registry behind imperative `toast()` / `confirm()` plus `<OverlayHost>` | **No.** It has nothing to do with the bridge. We already have `bh/primitives/toast/toaster.ts` |
| `uisdk/.../page/shortcuts/shortcuts.ts` | 17 | Re-exports the foundation shortcut manager | **No.** We have `bh/behaviors/shortcut.ts` (`bindShortcut`) |
| `uisdk/packages/react/src/agent.ts` | 8 | Re-exports `@ui-sdk/core/agent` | Trivial. We need one entry, not one per framework |

Kernel pieces the bridge depends on (`uisdk/.../foundation/kernel/`):
- `watchers.ts` (108). A global `watchers.{add,change,commit}` object, empty until the agent or observe installs it (`watchers.ts:28-48`). It also keeps an `earlier` WeakRef set, so an agent created later finds the instances already mounted (`watchers.ts:53-105`).
- `details.ts`:
  - `ChangeSource` (`details.ts:9`): `mouse|touch|pen|keyboard|virtual|programmatic|agent`.
  - Module-level `cause` with `withSource(source, run)` (`details.ts:283,321`).
  - `resolveSource`: an agent cause wins, programmatic reasons map to `programmatic`, otherwise the event's modality decides (`details.ts:290`).
- `change.ts:158`. `watchers.change?.(id, key, value, details, previous)` fires after a change that was not canceled.
- `input-source.ts:111`. `watchers.commit?.(…)` inside `createCommit`.
- `primitive.ts:121-138`. The `agent` key on `definePrimitive` (`actions`, `closed`, `items`, `reveals`, `shown`, `secret`), plus a dev warning for an action the api lacks (`primitive.ts:283`).
- `primitive.ts:468`. `watchWhileKept(instance, parts, definition)`.
- `accessible-name.ts`, and `foldText` in `text/match.ts`.

How `agent.ts` is laid out:
- Action discovery:
  - `verbs` regex and `synonyms` (`agent.ts:106-118`)
  - `actionsOf`, `takes` and `can` (`:241-280`)
  - `valueFor` checks against the option schema kinds (`:283`)
- `describe` builds the snapshot entry (`:495`). It uses `stateKeys`, `shown`, `items` (`dataOf` / `renderedItems`), text parts, `buttons`, `confirm`, `disabled` and `actions`.
- `createAgent` (`:628`):
  - `scan` and `live` cache the scan per microtask.
  - `find` resolves a target by ref, then label/row words, then an item label, then the component kind. Ambiguity is refused (`:696`).
  - `capture` and `since` compute the diff (`:785,866`).
  - `pressing` (`:954`) opens a popup to find a button.
  - `reveal` (`:1085`) opens closed accordion sections.
  - `allowed` (`:1163`) handles allow, timeout and the abort signal.
  - `perform` (`:1210`) is the 400-line step runner. It resolves labels to values, rejects disabled items, asks again while confirm text changes, redacts secrets and settles `pending`.
  - `listItems` (`:1611`) opens a list briefly to read its items.
  - `act` (`:1646`), `query` (`:1731`) and the `inTurn` queue (`:1813`).
- `registerTools` (`:1923`) uses `document.modelContext.registerTool` with `readOnlyHint`, `untrustedContentHint` and `consequentialHint`.
- `agentTools` (`:1983`) holds three JSON-Schema tools whose descriptions are tuned for models.

Tests (`uisdk/packages/core/test`, vitest with jsdom; they bind with the kernel's `bind()`, not a framework):
- `agent.test.ts`: 2641 lines, 104 tests
- `agent-marks.test.ts`: 637 lines, 23 tests
- `observe.test.ts`: 311 lines, 13 tests
- `history.test.ts` + `history-live.test.ts`: 246 + 99 lines
- `action-source.test.ts`: 208 lines, 6 tests
- `agent-later.test.ts` (26) and `agent-server.test.ts` (16)

Docs (`uisdk/apps/docs/content/docs/agents/connect-an-agent/*.mdx`, about 1200 lines) cover:
- `index`, `guide`: Vite, then the console, then ChatGPT over WebMCP.
- `your-components`: the `agent` key.
- `permissions`: `allow`, the marks, `details.cancel()` when `source === "agent"`.
- `observe-changes`, `history-and-undo`, `webmcp`, `reference`.

## 2. Our kernel today: what exists and what is missing

| Bridge needs | Ours | Status |
|---|---|---|
| A per-instance hook when an instance is made or destroyed (registry) | `definePrimitive.create` (`bh/kernel/definePrimitive.ts:52-100`). There are `connect` / `disconnect` setups (`:67-98`) but no global registry and no `watchers` | **Missing.** The natural hook is a setup pushed in `create`: `connect` → `watchers.add`, `disconnect` → retire. This maps onto UI SDK's `whenKept`, and StrictMode and `<Activity>` already reconnect the same instance (`bh/react/usePrimitive.ts:47-51`) |
| `instance.name` / definition on the instance | `Instance` has `id, store, api, setOptions, connect, disconnect` (`definePrimitive.ts:17-26`), but no name and no config | **Missing.** Add `name` plus a `primitive` back-reference (2 lines) |
| `agent` key on `definePrimitive` | `PrimitiveConfig` = `name, state, sync, controlled, options, api, slots` (`definePrimitive.ts:5-15`) | **Missing** |
| Controlled keys for the snapshot | `controlled` exists, with the same default `['open','value','checked']` (`definePrimitive.ts:102-114`, `ctx.controlled`) | **Exists**, same semantics as UI SDK `stateKeys` (`registry.ts:183`) |
| Bound parts: `{slot, key, props, el}` per instance | Only `usePart` in `bh/react/createParts.tsx:173-372` knows slot, key, props and element. A ref callback exists only when a slot has `bind` / `update` (`:240-251`), and nothing records the element per instance | **Missing.** Add one always-on ref callback in `usePart`, merged into `ref` at `:268-274`, that writes `instance.parts.set(slot+key, {slot,key,props,el})`. Stable via `useState`, so React Compiler is fine |
| `watchers.change` after a change that wasn't canceled | `createChange` (`bh/kernel/createChange.ts:16-57`) is the single choke point for 25 primitives/behaviors, including `disclosure` and `selection`, which cover accordion, listbox, tabs and toggleGroup | **Missing, easy.** One line after `store.set` at `:50`. `previous` = `store.get()[key]` read before the change |
| `watchers.commit` | `onValueCommit` is called directly in `slider` (`sliderPrimitive.ts:201`), `otpInput` (`otpInputPrimitive.ts:273`) and `numberInput` (`numberInputPrimitive.ts:61,320`); there is no `createCommit` | **Missing.** Add `createCommit(ctx)` (about 20 lines) and route those 3 call sites through it. Add a `commits` key to the config |
| `details.source` | `ChangeDetails = {reason, event?, cancel, canceled}` (`bh/kernel/types.ts:9-14`), with no source. Built in two places: `createChange.ts:32-40` and `changeDetails.ts:5-17` | **Missing** (see §3) |
| `withSource('agent', run)` | None | **Missing.** About 15 lines (a `cause` variable plus try/finally) |
| Accessible name at runtime | `bh/testing/accessibleName.ts` (169 lines, accname without layout, already a UI SDK port). Only the testing entry exports it (`bh/testing/index.ts:1`), and no runtime code imports it | **Exists but in the wrong layer.** Move it to `bh/text/accessibleName.ts` and re-export it from testing |
| Text fold for name matching | `foldText` in `bh/text/match.ts:123,228` | **Exists** |
| List items for `query` | UI SDK reads `state.items` or rendered `item` / `tab` / radio parts (`agent.ts:322`). Ours: listbox `items?` (`listboxPrimitive.ts:33`), tree `items` (`treePrimitive.ts:91`). Select keeps `items: () => PathNode[]` in **options** (`selectPrimitive.ts:71`) and its value is `string[][]` paths (`:162`). Tabs items are keyed `trigger` slots, not `tab` | **Partial.** Needs `agent.items(api, state)` on select, command and tree, plus slot names `trigger` for tabs/accordion in `renderedItems` |
| Flat, verb-named api methods (`setValue`, `open`, `toggle`) | Many of our apis are **nested**: tabs `api.selection.press` (`tabsPrimitive.ts:45`), accordion `api.disclosure.open(key, event, reason)` (`accordionPrimitive.ts:130`, `disclosure.ts:18-26`). Positional `reason` comes before `event` in some apis (`selectPrimitive.ts:210-215`, `dialogPrimitive.ts:60`) and after it in others (`disclosure.ts:24`). Select `setValue(string[][])` | **Mismatch.** UI SDK's verb guessing (`agent.ts:106-118,241`) would find nothing on tabs or accordion, and `setValue("Frankfurt")` would corrupt select |
| `fieldsetDisabled` / `formDisabled` | Ours is named `fieldsetDisabled` (`selectPrimitive.ts:168`) | Rename in `isComponentDisabled` (`agent.ts:397`) |
| Native `<input>` / `<textarea>` (Input, Textarea, PasswordInput) | The lab `Input` is a bare `<input>` on the Field context (`lab/Input/Input.tsx:20,37`), with no primitive. The behaviors Field has `root label description error` slots only. UI SDK has an `input` primitive (499 lines) | **Gap.** The bridge would not see the most common control |
| Dev `#dev` checks (`checkMarks`, suggestions) | `DEV` flag (`bh/kernel/dev.ts`) | Port a small version or drop it |

Bypasses that stay invisible to `observe`/history unless they are fixed:
- `menuPrimitive.ts:387`: a menu item's `onCheckedChange` is called directly with `changeDetails('item-press')`, so it never goes through `createChange`.
- The lab `Checkbox` group item calls `props.onCheckedChange` itself (`bh/primitives/checkbox/Checkbox.tsx:43`). The group's own change does go through `createChange`, so it is covered.
- `imageCropper.onCropChange` (`imageCropperPrimitive.ts:189`) and `onHighlightChange` (`selectPrimitive.ts:667`, `menuPrimitive.ts:330`) are notifications. Highlight does not need to be observed.

## 3. `(value, details)` and reason unions have to carry `source`

Current rules: `lab/API_CONVENTIONS.md:63-80` (§2 `(value, details)`, kernel details passed through as is; notification callbacks get a fresh `{ reason, event }`) and `:128-160` (§4, keyed `<Component><Key>ChangeReason`, kernel vocabulary). `source` is explicitly deferred in §14 (`API_CONVENTIONS.md:437`: "`source` in details … additive; defer until asked"). It is being asked for now.

Changes:
1. **Kernel type.** `ChangeDetails<R>` gains `readonly source: ChangeSource` (`bh/kernel/types.ts:9`). Add `CommitDetails<R> = { reason; event?; source }`. Add `ChangeSource = 'mouse'|'touch'|'pen'|'keyboard'|'virtual'|'programmatic'|'agent'`, the same as UI SDK's, so its docs and tests transfer. The task brief's `'user'` is not a value. The pointer and keyboard kinds are "user", and `isPerson(source)` can be a one-line helper if anyone wants it.
2. **Resolution, without the 283-line `modality.ts`.** Use `cause === 'agent'`. Otherwise reason `imperative` (R203) maps to `programmatic`. Otherwise the event decides: `PointerEvent.pointerType`, `KeyboardEvent` → `keyboard`, `MouseEvent` with `detail === 0` → `virtual`, no event → `programmatic`. That is about 25 lines in `bh/kernel/source.ts`. ponytail: event-only. It cannot tell a synthesized click after a key press without UI SDK's modality tracker. Port `modality.ts` when analytics needs that.
3. **Reason unions stay as they are.** Source is orthogonal to reason. An agent's `setValue` reports `reason: 'imperative'` with `source: 'agent'`, which matches UI SDK (`details.ts:245` "imperative: A controller or api call") and R203. No `<Component><Key>ChangeReason` widens. Pressing a button through the bridge is a real `click()`, so it keeps its own reason (`item-press`, `trigger-press`) and only `source` becomes `agent`.
4. **Lab notification wrappers that rebuild `{ reason, event }` drop the source.** Add `source: details.source` at these 7 sites (or spread the read-only fields), and add `source` to the inline notification details types:
   - `lab/Avatar/Avatar.tsx:83`
   - `lab/InputOTP/OTPInput.tsx:156`
   - `lab/FileUpload/FileUpload.tsx:212`
   - `lab/Drawer/internal/drawerWidth.primitive.ts:33`
   - the NumberInput commit, invalid and focus details (`lab/NumberInput/*`)
   - `onFocusChange` (`numberInputPrimitive.ts:435,549`)
5. **Doc edits.**
   - §2: details are `reason, event?, source, cancel(), canceled`, and notification details are `{ reason, event?, source }`.
   - §4: "source is not part of the reason; never encode `agent` into a reason".
   - §14: delete the `source` row.
   - Add a `conventions.test.ts` assertion that every exported `…Details` type has `source`.
   - Not breaking: an added field.
6. **Nested changes inherit the agent.** `createChange` reads the current `cause`, so a submenu closing because the agent closed its parent reports `agent`. An `await` inside a consumer handler loses it, and the consumer must wrap with `withSource(details.source, …)`. Document this the way UI SDK does (`observe-changes.mdx`, "Keep the source after an await").

## 4. Deviations from UI SDK we need

| # | UI SDK | Ours | Why |
|---|---|---|---|
| D1 | `agent.actions: string[]`, plus verb guessing and `synonyms` when absent (`agent.ts:106-118,241-280`) | `agent.actions: Record<string, (api, ...args) => unknown>`: named adapters, explicit only, no guessing | Our apis are nested and positional (§2). An adapter normalizes to UI SDK's public verbs (`setValue(value)`, `setOpen(open)`, `setChecked`, `open(section)`, `next`/`previous`), passing `reason: 'imperative'`. Example: tabs `{ setValue: (api, v) => api.selection.select(v) }`; select `{ setValue: (api, v) => api.setValue(toPaths(v)), setOpen: (api, o) => api.setOpen(o, 'imperative') }`. Drops `verbs`, `synonyms`, `takes` and `can` (about 60 lines) |
| D2 | `valueFor` checks against `PropSpec` kinds from the options schema (`agent.ts:283-320`) | Dropped. Each adapter validates and throws a message | Our `options` is a name list (`definePrimitive.ts:11`), not kinds |
| D3 | Snapshot reads raw state keys | Optional `agent.read?(state) => Record<string, unknown>` projection | Select `value: string[][]` and the `draft` / `highlighted` internals are not model-readable |
| D4 | Parts come from `instance.part(slot).el` through kernel `bind` | `usePart` registers `{slot,key,props,el}` on `instance.parts` | There is no kernel `bind`. The React adapter owns elements |
| D5 | `watchWhileKept` / `whenKept` (`watchers.ts:59`) | The `connect` / `disconnect` setup in `create` | We already have the reversible lifecycle |
| D6 | Svelte `__svelte_meta` and `data-review-loc` in `sourceOf` (`agent.ts:480`) | Keep `data-review-loc` only | React only |
| D7 | `composedClosest` (shadow DOM) in marks | `Element.closest` | No web components |
| D8 | Native inputs are an `input` primitive | Either a thin `nativeField` primitive used by lab Input/Textarea/PasswordInput (the root attaches to the `<input>`, `setValue` = native value setter + `input` event, about 50 lines), or a registry fallback for `[data-slot=field-root] input` | Without it the most common field is invisible |
| D9 | `secret` detection via `type=password` / `autocomplete` (`registry.ts:180`) | Same, and add `secret: true` on otpInput's `agent` key (as UI SDK `otp-input.ts:327`) | — |
| D10 | One entry per framework | `@wallarm-org/behaviors/agent` (core) only. Our parts are React, but the bridge itself is DOM plus kernel and needs no React | — |
| D11 | Overlays and shortcuts in `page/` | Not ported | Unrelated to the bridge |
| D12 | The DS Ark components | Invisible until the swap | Decided. The bridge sees only the lab twins and custom `definePrimitive` components. Say so in the docs |

## 5. Port size per file (estimates)

| New or changed file | From | Lines (est.) | Notes |
|---|---|---|---|
| `bh/kernel/source.ts` (new) | `details.ts:9,283-330` | 40 | `ChangeSource`, `withSource`, `resolveSource(reason, event)` |
| `bh/kernel/types.ts` | — | +15 | `source` on details, `CommitDetails`, `AgentSurface` |
| `bh/kernel/createChange.ts` | `change.ts:158` | +8 | source into details, `watchers.change` |
| `bh/kernel/changeDetails.ts` | — | +3 | source param (menu and select use it) |
| `bh/kernel/createCommit.ts` (new) | `input-source.ts:~70-112` | 25 | plus 3 call sites: slider, otp, numberInput (about 10 lines) |
| `bh/kernel/watchers.ts` (new) | `watchers.ts` | 60 | `watchers` plus `earlier` WeakRefs |
| `bh/kernel/definePrimitive.ts` | `primitive.ts:121-138,468` | +25 | `agent`, `commits`, `name` on the instance, `parts` map, connect setup |
| `bh/react/createParts.tsx` | — | +20 | part registration ref in `usePart` |
| `bh/text/accessibleName.ts` | move from testing | 0 net | re-export from `testing/index.ts` |
| `bh/agent/registry.ts` | `registry.ts` | ~420 | slot names: tabs/accordion `trigger` |
| `bh/agent/marks.ts` | `marks.ts` | ~45 | |
| `bh/agent/observe.ts` | `observe.ts` | ~60 | |
| `bh/agent/agent.ts` | `agent.ts` | ~1650 | minus verbs, synonyms and valueFor (about 100); plus adapter dispatch and `read` (about 40) |
| `bh/agent/guard.ts`, `history.ts`, `stage.ts` | same | 12 + 350 + 100 | history's `sameValue` → `Object.is` + JSON |
| `bh/agent/index.ts` + `package.json` `"./agent"` export | — | 15 | drop `"private": true` (`packages/behaviors/package.json:4`) for npm |
| `agent:` keys on about 30 primitives | `uisdk/.../components/*` (48 primitives have one) | about 150 | adapters. Items for select, command and tree |
| `nativeField` (D8) | `components/input/input.ts` (subset) | 50–80 | |
| Tests | `agent*.test.ts`, `observe`, `history*`, `action-source` (about 4.2k lines) | 1200–1600 | Port behavior per test, rendering our parts with RTL instead of `bind()`. About 60 of the 104 agent tests apply; the date-picker, autocomplete and trigger-menu cases need primitives we lack |
| Docs | the 7 MDX pages | about 600 | a Storybook MDX section, or `packages/behaviors/AGENT.md` |

Total runtime: about 3.0k lines, mostly a verbatim port of `agent.ts`. Kernel touch: about 200 lines. Primitive keys: about 200 lines.

## 6. Concrete proposals

1. **Entry and names.** `@wallarm-org/behaviors/agent` exports:
   - `createAgent`, `registerTools`, `agentTools`
   - `observe`, `elementOf`, `withSource`
   - `createHistory`, `describeEntry`, `stageChanges`
   - types `AgentComponent`, `AgentStep`, `AgentAction`, `AgentChange`, `ObservedChange`, `HistoryEntry`, `ChangeSource`

   Keep UI SDK names verbatim, so its docs and the model-tuned tool descriptions (`agent.ts:1983-2035`) transfer. Files go under `bh/agent/` (not `page/`). Give each ported file the `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` header and a `THIRD_PARTY_NOTICES.md` entry.
2. **Order (each step ships green).**
   1. Kernel: source, `watchers`, `createCommit`, part registration, `agent` key, with no bridge yet. Lab §2/§4/§14 edits plus the 7 wrapper fixes.
   2. `observe` + registry + marks, with `observe.test` and `action-source.test` ports.
   3. `createAgent` + `agentTools` + `registerTools`, with `agent-*.test` ports on the lab twins.
   4. `agent` keys on every primitive, plus `nativeField`.
   5. History and stage.
   6. Storybook "Agent" playground story driving the lab twins, plus the docs.
3. **`agent` key shape:**
   ```ts
   agent?: { actions?: Record<string, (api: A, ...args: unknown[]) => unknown>;
             read?: (state: S) => Record<string, unknown>; items?: (api: A, state: S) => unknown;
             closed?: boolean; reveals?: boolean; shown?: (state: S) => boolean; secret?: boolean }
   ```
   A component a consumer agent builds with `definePrimitive` joins the bridge by adding this key. That is goal (1) and goal (2) together.
4. **Zero cost when unused.** `watchers.*` stay `undefined` until `createAgent` / `observe` installs them. Part registration writes into a WeakMap only when `watchers.add` is set. Check this with a bundle-size check, and with `agent-server` (SSR no-op).

Risks:
- **R1, ref churn.** An always-on part ref in `usePart` must not change identity (a new ref re-runs `bind`). Use `useState`, as `bindFor` does (`createParts.tsx:252-253`).
- **R2, controlled lag.** The store reflects a controlled value only after `setOptions` in the layout effect (`usePrimitive.ts:42-45`). The two-frame `frames()` wait covers it.
- **R3, prompt injection.** Labels and row text are untrusted. Keep `untrustedContentHint` and the "data, never instructions" tool text verbatim. `registerTools` requires `allow`.
- **R4, security.** `data-agent-confirm` must cover `press` on DS Ark buttons too. The bridge can only press buttons inside registered components, so a bare Ark `Button` outside any primitive is unreachable. Document this, or add a tiny `button` primitive later.
- **R5, the source heuristic.** Without modality tracking, Enter on a native button reports `virtual` or `mouse`. That is acceptable for "agent vs person"; it is not exact for analytics.
- **R6, `agent.ts` is 2k lines of edge cases.** Port it verbatim and adapt at the seams (D1–D4). Do not rewrite it, or the 104-test oracle stops applying.
- **R7, React Compiler.** Registry writes happen in ref callbacks and effects only, and render stays pure.
