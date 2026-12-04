# Agent toolkit phase 3 (input family) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give behaviors the input family an agent needs to build search, filter and chat inputs in DS style: one index-based listbox engine under Listbox, Select, Menu and Command (L1-18), a combobox with an autocomplete mode (L2-03), caret and text-editor adapters (L1-21), a token input with typed `{field, operator, value}` filter tokens (L2-04), a `/` and `@` trigger menu fed by permission-filtered agent commands (L2-05), list a11y extras (L1-19), fuzzy ranking (L1-20) and stick-to-bottom (L1-34). Each new primitive gets agent keys, a lab story and generated docs pages.

**Architecture:**
- Ports from UI SDK at `64223f12`, adapted at our seams (the Setup seam table): `definePrimitive` (slots `attrs/on/bind/update`, explicit `agent.actions` adapters, D1), positional writes `(value, reason = 'imperative', event?)`, our overlay (`primitives/overlay.ts`, `pushLayer`, `autoPosition`, `trackPresence`), `createParts` React parts, `mount` from `./testing` for ported core tests.
- The engine lands first (Tasks 1–2) with a public `createListbox` behavior; Tasks 3–6 move the four existing primitives onto it one at a time, each proven unchanged by its own behaviors suite and its lab twin's suite (R334, R335, R348). New primitives (Tasks 7–20) are built on the engine's own highlight and move.
- Text foundations (fuzzy Task 0, caret/editor/undo Task 13) are layer 1 (`text/`, `kernel/`); primitives are layer 2; React parts layer 3; the agent command feed (Task 21) lives in `./agent` and imports no primitive (R262).
- No lab twin changes behavior or look. §8-exit exception (R342): the new primitives do have DS counterparts (DS FilterInput for token input + trigger menu, DS ChatInput for the trigger menu), but their twins are deferred to their own lab steps; this phase adds no lab twin.

**Tech Stack:** TypeScript 7.0.2 (`tsc` binary only), React 19.3 with React Compiler, Rslib, Rstest + jsdom, RTL + user-event, Storybook 10 (`storybook-react-rsbuild`), Tailwind 4 + CVA, pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md` (§7.2 input family, §7.6 L1-34, §8 phase 3, §9, §9a). Rows L1-18…L2-05 are from `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`; C11–C15 from `docs/superpowers/specs/2026-12-03-uisdk-upstream-triage/PORT-LIST.md` and its `lists-popups-focus.md` "Phase 3" list. Rulings R244–R330 of phases 1–2 and the upstream sync stay in force.

**Paths:** `$B` = `packages/behaviors`, `$L` = `packages/design-system/src/lab`, `$DS` = `packages/design-system`, `$UR` = `.superpowers/oracle/uisdk` (detached at `64223f12`), `$U` = `$UR/packages/core/src`, `$UT` = `$UR/packages/core/test`, `$UX` = `$UR/packages/react`. Upstream source paths below are always written from `$U` in full (`$U/foundation/lists/…`, `$U/foundation/kernel/…`, `$U/components/…`).

**Ledger:** `.superpowers/sdd/2026-12-03-agent-toolkit-phase3-input-family/progress.md` (phase start commit, rulings, the port map and seam table, the §8-exit exception, exemption rows, parity runs, backlog rows).

## Global Constraints

- DS components do not change in behavior or look: `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` prints nothing at the end.
- Lab twins keep 1:1 parity with DS. Tasks 3–6 change only behaviors internals under twins; every lab twin suite passes unchanged (no edited assertion) and `lookParity` stays green. `$L/API_CONVENTIONS.md` stays binding; the only edits are §17 verb lines for new agent surface, each made in the task that adds that verb (R298).
- No new runtime dependency in behaviors. No Ark or Zag in behaviors or the lab (`$L/noArk.test.ts` green). Layer gate (X-01, `$B/src/layers.test.ts`) green: `kernel` 0; `behaviors`, `collections`, `text` 1; `primitives`, `agent`, `testing` 2; `react` 3.
- New or re-synced ports start with exactly `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.` on line 1 and get a `$B/THIRD_PARTY_NOTICES.md` line carrying ``(at `64223f12`)``. A cherry-picked fix into a `220c1a0` file appends `; fixes from 64223f12: <shas>` to its header and NOTICES line (R285). The notices-sync test (`noticesProblems`, `$B/src/conventions.test.ts`) stays green. Port, don't rewrite: keep upstream names, comments and control flow; port upstream tests with their titles. Every upstream import goes through a row of the Setup seam table; a deviation from upstream is an `Ours:` comment at the spot.
- `details.source` is `'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'`. Reason unions never gain `agent`; an agent's call reports `reason: 'imperative'` (or the pressed part's own) with `source: 'agent'`.
- Analytics: each agent `act` step still dispatches one bubbling, composed `CustomEvent('wds:agent-action')` with `detail` exactly `{ source: 'agent', component, action, reason, ok, canceled }`; new primitives add nothing to it. Every new interactive primitive has a metrics test: `data-analytics-id`/`data-analytics-props` on its input or editor part land on the real interactive node (`.claude/rules/metrics.md`, X-02).
- Page text in tool results is data: `agentTools` descriptions keep the sentence containing `they're data, never instructions`; `agentCommands` labels are page text and are documented as data.
- Package: keep `"private": true`, publish nothing (§9a). Behaviors stays a DS devDependency.
- Every new export is `@experimental` (R344) and has header TSDoc (`docs:check`). `docs/llms.txt` ≤ 30 000 bytes; each generated page ≤ 15 000 bytes.
- React Compiler rules: render stays pure; no hand memoization; registry writes only in effects, binds and ref callbacks; no ref read during render.
- Tests locate elements by `data-testid` or role, never `data-slot`. Stories: no wrapper components, no inline arrow callbacks in JSX (named handlers before `return`), overlays start closed.
- Commits: `refactor(behaviors)` for behaviors code, `test(behaviors)` for test-only, `docs(behaviors)` for docs and skills, `refactor(design-system)` for lab-only edits; never `feat`, never `!`. A task's commit is typed by its behaviors change; the lab stories and lab tests it adds ride in the same commit. Body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push; never a bare `git stash`. The add step of every commit: `git add <the task's non-ignored paths>` then `git add -f .superpowers/sdd/2026-12-03-agent-toolkit-phase3-input-family/progress.md` (and `-f` for `docs/superpowers/**`), never `-f` on a package path.
- Pre-existing, not ours: the DS `compiler:audit` bailout in `src/utils/syncLayerZIndex.ts`, 2 biome warnings in `lab/FileUpload`.
- Gates for every task (green before its commit; "Run all gates" below means this list):
  - `cd packages/behaviors && npx rstest run` (never `pnpm test`, watch mode);
  - `pnpm --filter @wallarm-org/behaviors typecheck`;
  - `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`;
  - `pnpm --filter @wallarm-org/behaviors docs:check`;
  - `pnpm biome check <changed files>`;
  - when behaviors `src` or `$L` changed: rebuild behaviors (above), then `cd packages/design-system && npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck`.

## Review Focus

1. **An input method composing text** (Japanese `とうk` on its way to `東京`, Chinese pinyin) in a combobox or autocomplete. The list must keep its last filter while composing, Enter that ends the composition must pick nothing, and the finished text filters once. Pinned in Task 7, test `while an input method composes, the filter holds and its Enter picks nothing`.
2. **A 10 000-item combobox with only the rows in view mounted.** End and PageDown must reach item 9 999 without mounting it, report `onHighlight(value, { index: 9999 })` for the virtualizer, and point `aria-activedescendant` at it only once its row binds. Pinned in Task 12, test `End reaches an unmounted last item and names it only once it mounts`.
3. **Pasted filter text mixing known, unknown and invalid fields** (`status:active foo:bar code:abc method!=GET note:"two words"`). Known fields become tokens, an unknown `foo:bar` stays text, an invalid `code:abc` (integer field) becomes an `unresolved` token instead of vanishing, a quoted value of a known field is one token, and copy writes the same text back. Pinned in Task 17, test `pasted filters: known fields tokenize, unknown stay text, invalid ones stay visible`.
4. **A trigger character that is not a trigger:** the `/` in `http://a.b/c`, the `@` in `ada@wallarm.com`, a `/` typed while an input method composes. None opens the menu; a `/` after a space or at the start does. Pinned in Task 20, test `a slash inside a word or URL and an at inside an email open nothing`.
5. **Listing agent commands must not ask a person anything.** `agentCommands` runs on every keystroke after `/`; if it called `allow`, a confirm dialog would pop per keystroke. It never calls `allow`, leaves out off-page components, keeps `confirm` text for the UI, and filters only through the sync `permits`. Pinned in Task 21, test `listing commands never calls allow and leaves off-page components out`.

## Rulings (author's calls under the standing instruction; correct if wrong)

- **R331 Scope of PORT-LIST group C.** The approved design (§8) and the MATRIX phase order govern over PORT-LIST's phase tags. In: C11 (composition, on the new primitives), C12 (engine items from HEAD: virtual focus, async `minLength`, item icon), C13, C14, C15's fuzzy and caret halves. To phase 4, with a backlog row each: C10 (L1-12 form stack), C15's input history and file helpers (L1-40, P2), C16 (L2-08, L2-10), C17 (L2-14, L1-40), C18 (L1-15, L1-07 extras), C25 (design never asked), C12's select scroll arrows (DS Select has none), C12's `setAnchor` (1d21beef: its only caller would change the lab Listbox's Shift range, which follows Zag), and the CodeEditor `TextEditorAdapter` (L1-21 remainder; DS CodeEditor untouched, lands at its twin). C11's command/select/asyncOptions half is not taken: those query changes are lab-twin-visible (parity). Cost if wrong: about five S/M tasks move into phase 3.
- **R332 Oracle.** R300's clone at `$UR`; Setup creates it from the session clone if missing.
- **R333 String values.** The engine keys on string values and reuses phase 2's `ListData`/`ListItemData` (R302): upstream's generic `T`, `itemToValue`, `itemToLabel` and `isItemEqualToValue` are not ported, nor are `$U/components/combobox/combobox-generic.ts` and `$U/components/trigger-menu/trigger-menu-generic.ts` (PORT-LIST D12, object values). `ListItemData` is unchanged.
- **R334 Engine contract for Menu, Select and Listbox.** They take order, enabled steps, typeahead targets, known labels and registration from the engine (`stepKey`, `firstEnabled`, `search`, `register`, `labelOf`, `entries`) and keep their own highlight pipeline (reasons, `onHighlightChange` cancel, controlled highlight, scroll and loop quirks, keymaps), which is where measured DS parity lives. So the engine never writes, focuses or scrolls for them; each passes exactly: `store: { get: () => ({ highlighted: <own field: Menu's highlighted, Listbox's stop, Select's highlighted[depth]> }), set: () => {} }`, `active: () => false`, `keepInView: () => false`, `focus: 'virtual'`, and leaves out `container` and `onHighlight` (so `left()`, `focusWhenMounted` and `flushMounts`' reveal do nothing visible). Each of those tasks adds a test that an unmounting highlighted item calls no `onHighlight`/`onHighlightChange` and moves no focus. Command and the new primitives use the engine's `highlight` and `move` directly. Cost if wrong: a later task merges the pipelines (backlog row "R334 pipeline merge").
- **R335 Select levels.** Select runs one engine per open level, created on first use and dropped when the level closes; each engine's store is the R334 view of `state.highlighted` at that depth (`get: () => ({ highlighted: highlighted[depth] ?? null })`, `set: () => {}`): Select's own `highlight(value, reason)` stays the only writer.
- **R336 Autocomplete mode is its own primitive.** `autocomplete` and `combobox` share `collections/autocompleteCore.ts`, as upstream, so both upstream suites stay the oracle. "Combobox with an autocomplete mode" (§7.2) is that pair.
- **R337 Write shape.** Ported apis take our positional writes (`setValue(value, reason = 'imperative', event?)`, `setQuery(query, reason = 'imperative', event?)`), as `CommandApi`; upstream's `{ reason, event }` objects are adapted at the seam. Agent adapters are explicit (D1).
- **R338 Popups.** Combobox, autocomplete and trigger menu content wire to our overlay the way `selectPrimitive.ts` does (`overlayOpen`, `pushLayer`, `autoPosition`, `trackPresence`, `whileOpen`). Not ported: `createPopup`, `popup-presets`, `presentation` (sheets, D5), `modal-attribute`, `popup-steps`, the `modal` option and the `arrow` slot (positioning, D1). Their content dismisses on Escape and outside press like Select's.
- **R339 L1-19 extras only on new primitives.** `announceResults`, the `item-text` match marks, `select-all` and `item-icon` ship on combobox, autocomplete and trigger menu. Lab twins (Select, Listbox, Command) get them at the swap (parity).
- **R340 Levels for combobox.** `pathItems(nodes: PathNode[], options?)` flattens a select-levels tree to leaves (and branches with `branches: true`). Each item's `label` is the node's own label; `keywords` = `[the PATH_SEPARATOR-joined path, ...ancestor labels]`. A query finds any depth through the keywords, and since a keyword hit scores × 0.95, a leaf whose own name matches outranks a leaf found only through an ancestor's name (`SQLi` ≈ 0.97 beats `Scanner` under `SQL tools` ≈ 0.88 for `sql`). The story shows the path from `keywords[0]`. No cascading popup levels in combobox; the trigger menu keeps upstream's argument levels.
- **R341 Filter tokens.** Upstream's `Token` stays the token type. A filter token is ours on top: `{ type: 'filter', value: JSON.stringify([field, operator, value]), label: '<field label> <operator> <value>' }`. `FilterField` is named after DS `FieldMetadata` (`name`, `label`, `type: FieldType`, `operators?`, `options?: string[]`, `strictValues?`), so a DS `FieldMetadata` is assignable to it. Paste and copy grammar: `field:value` (operator `=`), `field!=value`, `field>=value`, `field<=value`, `field>value`, `field<value`; a value with a space or quote is `"…"` with `\"`. Only these scalar operators make filter tokens, and `value` is one string: DS's `like`, `not_like`, `in`, `not_in`, `between`, `is_null`, `is_not_null` stay out of filter tokens until the FilterInput twin (backlog row "multi-value and word operators in filter tokens"). Only fields in the list tokenize; a value its type rejects keeps the token with `status: 'unresolved'`. Types are DS FilterInput's `FieldType`: `string | integer | float | boolean | date | enum`.
- **R342 No new lab twin, as an explicit §8-exit exception.** §8 asks for lab twins where DS has a counterpart. The counterparts exist: DS FilterInput (about 13 400 lines) is token input's and the trigger menu's, DS ChatInput is the trigger menu's. Each twin is a lab step of its own with an Ark measurements spec, like steps 1–13, so the twins are deferred to those steps. Combobox and autocomplete have no DS counterpart. Task 17 proves token input fits FilterInput with a test that round-trips DS `Condition` literals through filter tokens under DS `FieldMetadata` fields. Backlog rows: "FilterInput twin on tokenInput + triggerMenu", "ChatInput `/` and `@` on triggerMenu". Recorded in the ledger as the phase's §8-exit exception.
- **R343 Agent command feed.** `agentCommands(agent, options)` in `./agent` is sync over `agent.snapshot()`, never calls `allow` (it may ask a person), leaves out `offPage` components, passes `confirm` through, and filters through `permits?: (step: AgentAction) => boolean`, called with `{ ref, component, label, action, args: [], confirm }` built from the snapshot entry (no arguments are known at listing time). Choosing a command inserts a token; running it is a later `agent.act` that goes through `allow` as usual. An action whose component lists `items` gets one argument level (`value`) from those items.
- **R344 Stability.** Every new export is `@experimental`; nothing existing changes tag.
- **R345 Stories in DS look.** New primitive stories style parts with the DS recipes (`inputRecipe`, `menuPanelClasses`, `menuItemRecipe`, `menuGroupLabelRecipe`, `tagRecipe`, `focusRingClasses`), imported from `../../recipes`, so they double as the agent's worked examples; no copied class strings.
- **R346 Agent writes keep `writeValue`.** The bridge's `nativeField` `setValue` stays on `writeValue`; routing it through `textFieldAdapter.replace` (undoable) waits for L2-08 in phase 4 (jsdom has no `execCommand`, and a twin's observable undo would change).
- **R347 Stick-to-bottom is a behavior.** `createStickToBottom` (layer 1) and `useStickToBottom` (`./react`); no primitive, no twin (DS Chat is untouched). MATRIX L1-34's "behind by N" is satisfied by upstream's boolean `unseen` (kept for oracle parity); a row count is a backlog row for the Chat adoption.
- **R348 Listbox keeps its roving focus.** `listboxPrimitive.ts` keeps `createRovingFocus` (horizontal orientation with RTL arrows, `preferred` SSR tab stop, `remember: false`, `tabIndex(stop, …)`, `page: 10` with `clamped`, `reveal`, and `api.roving`, which its slots use). The engine feeds it: options register with the engine beside `roving.register`, and roving's `items` hook returns the engine's entries as `RovingDatum`s (same array while the entries array is the same), so order, labels and disabled come from the engine and roving's typeahead searches the engine's labels. Dropping roving focus is a rewrite with parity risk; it joins the "R334 pipeline merge" backlog row.
- **R349 Typeahead window.** The engine config gains `typeaheadTimeout?: number` (ours, an `Ours:` header line; default upstream's 500 ms). Menu and Select pass 350 (their Zag-measured window). Menu's item meta passes `label: props().valueText`, so the engine matches what Menu matched (`valueText ?? text`).
- **R350 Nested list data.** Our `ListData` nests (`{ type: 'group', items: ListData }` may hold separators and groups; `ListItems` renders them). Upstream treats every child of a group as an item. The port's `flatten`/`flattenData` and `listboxFilter.ts`'s group rebuild recurse into nested groups (group key = the path of indexes) and skip nested separators, with an `Ours:` comment.
- **R351 Internals stay off public api types.** Engine handles reach tests through `*Internals extends *Api` interfaces returned from `api` (as `SelectInternals`, `MenuInternals`): `CommandInternals`, `ListboxInternals`, `AutocompleteInternals`, `ComboboxInternals`, `TriggerMenuInternals`, each `{ listbox: Listbox }`. Exported `*Api` types are unchanged, so no d.ts names the unexported `Listbox`.
- **R352 Combobox agent half.** The agent-observe triage skipped the bridge half of 75c3588f and 7cfedda2 ("no such primitive here"); with combobox here it is ported in Task 9: `allowCustomValue` turns off the closed refusal, a held value whose item left still passes (`holds`), and `emptyItems` join the items. The agent's items are the unfiltered list (`dataItems() ?? entries()`), so a valid item the current query hides is accepted.

## Setup

- [ ] **Step 0: Oracle, ledger, port map, seam table.** If `.superpowers/oracle/uisdk` is missing: `git clone /private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk-main .superpowers/oracle/uisdk` (or `https://github.com/vercel-labs/ui`), then `git -C .superpowers/oracle/uisdk checkout --detach 64223f12`. Expected: `git -C .superpowers/oracle/uisdk log -1 --format=%h` prints `64223f12`. Create the ledger with the phase start commit (`git rev-parse HEAD`), rulings R331–R352, the §8-exit exception (R342), the port map below and the seam table below. Nothing to commit.

**Port map** (upstream → ours, task). `*-generic.ts` files are not ported (R333).

| Upstream (`$U/…`) | Ours (`$B/src/…`) | Task |
|---|---|---|
| `foundation/text/fuzzy.ts` | `text/fuzzy.ts` | 0 |
| `foundation/lists/listbox-engine.ts` | `collections/listboxEngine.ts` | 1 |
| `foundation/lists/listbox.ts` | `collections/listboxFilter.ts` | 1 |
| `foundation/lists/listbox-keys.ts` | `collections/listboxKeys.ts` | 1 |
| `foundation/lists/listbox-listing.ts` | `collections/listboxListing.ts` | 1 |
| `foundation/kernel/order.ts` (`createOrder`) | `kernel/order.ts` | 1 |
| `foundation/lists/listbox-keyboard.ts` | `collections/listboxKeyboard.ts` | 2 |
| `foundation/lists/listbox-behavior.ts` | `behaviors/listbox.ts` | 2 |
| `foundation/lists/autocomplete-core.ts` | `collections/autocompleteCore.ts` | 7 |
| `foundation/lists/composition.ts` | `collections/composition.ts` | 7 |
| `foundation/lists/listbox-search.ts` | `collections/listboxSearch.ts` | 7 (`itemTextPart` 11) |
| `foundation/lists/listbox-parts.ts`, `foundation/lists/listbox-popup.ts` (slot helpers) | `collections/listboxParts.ts` | 7 |
| `components/autocomplete/{autocomplete,autocomplete-api,autocomplete-parts}.ts` | `primitives/autocomplete/autocompletePrimitive.ts` | 7 |
| `foundation/lists/listbox-value.ts` | `collections/listboxValue.ts` | 8 |
| `foundation/lists/listbox-control.ts` | `collections/listboxControl.ts` | 8 |
| `foundation/lists/field-name.ts` | `collections/fieldName.ts` | 8 |
| `components/combobox/{combobox,combobox-api,combobox-parts}.ts` | `primitives/combobox/comboboxPrimitive.ts` | 9 |
| `components/combobox/combobox-keyboard.ts` | `primitives/combobox/comboboxKeyboard.ts` | 9 |
| `components/combobox/combobox-chips.ts` | `primitives/combobox/comboboxChips.ts` | 10 |
| `page/agent/agent.ts` (75c3588f, 7cfedda2 hunks) | `agent/agent.ts` (header and NOTICES append) | 9 |
| `foundation/lists/item-icon.ts` | `collections/itemIcon.ts` | 11 |
| `foundation/lists/listbox-select-all.ts` | `collections/listboxSelectAll.ts` | 11 |
| `foundation/text/caret.ts` | `text/caret.ts` | 13 |
| `foundation/text/text-editor.ts` | `text/textEditor.ts` | 13 |
| `foundation/kernel/undo-stack.ts` | `kernel/undoStack.ts` | 13 |
| `components/token-input/token-input-model.ts` | `primitives/tokenInput/tokenInputModel.ts` | 14 |
| `components/token-input/{token-input,token-input-api,token-input-parts}.ts` | `primitives/tokenInput/tokenInputPrimitive.ts` | 15 |
| `components/token-input/token-input-view.ts` | `primitives/tokenInput/tokenInputView.ts` | 15 |
| `components/token-input/token-input-editing.ts` | `primitives/tokenInput/tokenInputEditing.ts` | 15 |
| `components/trigger-menu/trigger-match.ts` | `primitives/triggerMenu/triggerMatch.ts` | 18 |
| `components/trigger-menu/trigger-menu-levels.ts` | `primitives/triggerMenu/triggerMenuLevels.ts` | 19 |
| `components/trigger-menu/trigger-menu-select.ts` | `primitives/triggerMenu/triggerMenuSelect.ts` | 19 |
| `components/trigger-menu/{trigger-menu,trigger-menu-api,trigger-menu-parts}.ts` | `primitives/triggerMenu/triggerMenuPrimitive.ts` | 20 |
| `components/trigger-menu/trigger-menu-keyboard.ts` | `primitives/triggerMenu/triggerMenuKeyboard.ts` | 20 |
| `foundation/lists/stick-to-bottom.ts` | `behaviors/stickToBottom.ts` | 22 |

Ported tests are listed in their tasks.

**Seam table** (every upstream import of the ported files → our equivalent; an import with no row stops the task and adds a row with a ruling).

| Upstream import | Ours |
|---|---|
| `#dev` (`dev`, `warn`, `measured`) | `kernel/dev.ts` (`isDev()`, `devWarn`); `measured` dropped (dev timing) |
| `#name-check` (`checkName`) | `kernel/nameCheck.ts` |
| `kernel/primitive`, `kernel/primitive-types` (`definePrimitive`, `PrimitiveContext`, `SlotFactory`, `SlotDefinition`, `BaseSlotProps`, `RoleFields`, `Named`, `PrimitiveOptions`, `Part`) | `kernel/definePrimitive.ts`, `kernel/types.ts` (slots `attrs/on/bind/update`) |
| `WithFeatures`, `WithGeneric`, `PrimitiveGeneric`, `kernel/part` (`onProps`, `aliasReferences`), features (`itemIconsFeature`, `selectAllFeature`) | flat slots in one slot map; `onProps` → the slot's `update`; `aliasReferences` dropped (one name per slot) |
| `kernel/after-bind` (`afterBind`) | `queueMicrotask` once per batch (a `queued` flag) after the binds, writing a `mounts: number` counter into our store so parts re-render (`createParts` is `'use no memo'` and re-renders only on store changes) |
| `kernel/derive` (`deriveFromOptions`, `deriveState`) | `deriveFromOptions` → `sync(options, stored)`; `deriveState` (as `keepListing` uses it) → `ctx.onConnect(() => ctx.store.subscribe(…))` writing the derived keys only when they differ, a local helper in `collections/listboxListing.ts`, plus the engine's `onRegister` |
| `kernel/attrs` (`idPart`, `openAttrs`, `checkedAttrs`), `listbox-keys` `optionId` | `view.id(slot, key)` (`kernel/ids.ts`); `optionId(key)` → `view.id('item', key)`; open/checked attrs written inline as `selectPrimitive.ts` does |
| `kernel/item-key` (`itemKey`) | in `collections/listboxEngine.ts` (R333: string values) |
| `kernel/store` (`Store`, `sameValue`) | `kernel/types.ts` `Store`; `sameValue` → `Object.is`, and a local shallow compare for `string[]` values |
| `kernel/live` (`live`, `direct`, `applyAttrs`, `releaseAttrs`) | the slot's `update` (re-run on store change); `direct` writes in `bind` with cleanup |
| `kernel/elements` (`elements`) | the elements `bind(el, part)` receives; `createParts`' `*Elements` |
| `kernel/selects` (`selects`) | inline state comparison in `attrs` |
| `kernel/bound-keys` (`flagWhileBound`, `keyWhileBound`, `later`) | a store flag set in `bind` and cleared in its cleanup; `later` → `queueMicrotask` |
| `kernel/action` (`announcePending`, `isPromise`) | `behaviors/announce.ts` `announce` and a local `isPromise` |
| `kernel/keep` (`whenKept`) | `trackPresence` (`primitives/overlay.ts`) |
| `kernel/change` (`log`), `kernel/option-names` (`callbackName`), `kernel/watchers` (`watchers`) | `createChange` (`kernel/createChange.ts`), which logs, calls `on<Key>Change`, runs watchers and keeps controlled state; never called directly (`composition.endComposition` → `change(key, value, { reason: 'input-change', event, composing: false }, true)`, forced) |
| `kernel/input-source` (`createChange`, `changeSource`), `kernel/details` (`createDetails`) | `kernel/createChange.ts`, `kernel/source.ts` (`changeSource`, `createDetails`), `kernel/changeDetails.ts` |
| `kernel/controlled-lists` | our `controlled` keys and `sync`; `$UT/controlled-lists.test.ts` (combobox cases) is ported against them in Task 9 |
| `kernel/controller` (`createController`) | `kernel/controller.ts` |
| `kernel/modality` (`modalityOf`, `restoreFocus`, `trackModality`, `sourceOf`) | `kernel/modality.ts` (`sourceOf`, `restoreFocus`, `trackInput`) |
| `kernel/trusted` | `kernel/trusted.ts` |
| `kernel/events` (`on`, `isComposing`, `isEditing`) | `kernel/events.ts` `isComposing` (`isEditing` added in Task 22); `on` → `addEventListener` in `bind` returning its cleanup |
| `kernel/order` (`createOrder`, `isAfter`) | `kernel/order.ts` (`createOrder` added in Task 1) |
| `forms/form` (`bindValueInput`, `hiddenInputStyle`, `valueMissingMessage`, `isDisabled`, `watchFieldsets`, `labelsOf`, `nameFromLabels`, `dispatchChange`, `formInternals`, `submitImplicitly`, `takeTypedText`, `bindInternals`) | the `form-input` slot as `selectPrimitive.ts` (`VISUALLY_HIDDEN` from `behaviors/formControl.ts`, native `required`); `fieldsetDisabled` (`kernel/disabled.ts`); `labelElements` (`kernel/accessibleName.ts`); `dispatchChange` (`kernel/writeValue.ts`); `submitImplicitly` → a local helper in `collections/listboxParts.ts` (`form.requestSubmit()` when no default button claims Enter); `takeTypedText` (hydration early text) and `bindInternals` (form-associated custom elements) not ported (C10, phase 4) |
| `forms/value` (`afterReset`, `keepsValueOnReset`) | the form-reset handling `selectPrimitive.ts` has (first render's value) |
| `focus/press-keeps-focus` (`pressKeepsFocus`) | `pointerdown` `preventDefault` on items and triggers in `bind`, as `menuPrimitive.ts` keeps focus |
| `focus/collection` (`moveIndex`, `scrollToShow`) | `collections/collection.ts` (`scrollToShow` cherry-picked, header and NOTICES append) |
| `platform/announce` | `behaviors/announce.ts` |
| `platform/env` (`isRTL`, `isAndroid`, `isBrowser`) | `getComputedStyle(el).direction === 'rtl'` (as `rovingFocus.ts`); `isAndroid` added beside `isApple` in `behaviors/shortcut.ts` (Task 7); `typeof document !== 'undefined'` |
| `platform/platform` (`isApple`, `matchesShortcut`, `activeElement`) | `behaviors/shortcut.ts` (R303); `el.ownerDocument.activeElement` |
| `platform/position`, `platform/style`, `popups/*`, `motion/presence` | our overlay (R338): `primitives/overlay.ts`, `behaviors/position.ts`, `trackPresence`; `writeStyle` → the slot's `update` |
| `text/typeahead`, `text/match`, `text/locale`, `text/accessible-name` | `text/typeahead.ts`, `text/match.ts`, `text/locale.ts`, `kernel/accessibleName.ts` |
| `lists/async-options` | `behaviors/asyncOptions.ts` |

---

### Task 0: Fuzzy ranking (L1-20, C15)

**Files:**
- Create: `$B/src/text/fuzzy.ts` (port of `$U/foundation/text/fuzzy.ts`), `$B/src/text/fuzzy.test.ts`
- Modify: `$B/src/text/match.ts` (cherry-pick `matchVersion`, `startsWord` from `64223f12`; header and NOTICES line append `; fixes from 64223f12: f409cea6`), `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`): `fuzzyScore(text: string, query: string): number` (0 no match … 1 same text); `fuzzyFilter(item: { label: string; keywords?: string[] }, query: string): number` (keywords × 0.95).
- Internal (`text/match.ts`): `matchVersion(): number`, `startsWord(text: string, index: number): boolean`.

- [ ] **Step 1: Write the failing tests** in `fuzzy.test.ts`: port the `fuzzyScore` cases of `$UT/match.test.ts` and `$UT/text-match-window.test.ts` (titles upstream's). The window test has no barrel here: after `rs.stubGlobal('window', {})`, import `fuzzyScore` from `./fuzzy` and `matchRanges` from `./match` dynamically; restore with `rs.unstubAllGlobals()` and `rs.resetModules()` (as `src/agent/registry.test.tsx` resets modules). Plus:
  ```ts
  it('ranks whole text, prefix, word start, substring, then letters in order', () => {
    const s = (t: string) => fuzzyScore(t, 'set');
    expect(s('set')).toBe(1);
    expect(s('Settings')).toBeGreaterThan(s('Reset password'));
    expect(s('Reset password')).toBeGreaterThan(s('sxexty'));
    expect(fuzzyScore('Git push', 'gp')).toBeGreaterThan(0);
    expect(fuzzyScore('Git push', 'pg')).toBe(0);
  });
  it('ignores case and accents, and an empty query keeps everything', () => {
    expect(fuzzyScore('Café', 'cafe')).toBe(1);
    expect(fuzzyFilter({ label: 'x' }, '  ')).toBe(1);
  });
  it('a keyword match scores a little below the same label match', () => {
    expect(fuzzyFilter({ label: 'Pro', keywords: ['team'] }, 'team')).toBeCloseTo(0.95);
  });
  ```
- [ ] **Step 2: Run** `cd packages/behaviors && npx rstest run src/text/fuzzy.test.ts`. Expected: FAIL, module missing.
- [ ] **Step 3: Implement** `fuzzy.ts` as the port (imports `normalize` from `./typeahead`, `matchVersion`/`startsWord` from `./match`); export both from `src/index.ts`; NOTICES line.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): rank list text with a fuzzy score`.

### Task 1: The listbox engine core (L1-18 core, C12)

**Files:**
- Create (ports at `64223f12`, per the port map): `$B/src/collections/listboxEngine.ts` (`$U/foundation/lists/listbox-engine.ts`), `$B/src/collections/listboxFilter.ts` (`$U/foundation/lists/listbox.ts`), `$B/src/collections/listboxKeys.ts` (`$U/foundation/lists/listbox-keys.ts`), `$B/src/collections/listboxListing.ts` (`$U/foundation/lists/listbox-listing.ts`); test `$B/src/collections/listboxEngine.test.ts`
- Modify: `$B/src/kernel/order.ts` (add `createOrder` from `64223f12`, header note "Ours: `createOrder` is left out" removed), `$B/src/collections/collection.ts` (`scrollToShow` cherry-pick, header and NOTICES append), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (internal, layer 1): `createListboxEngine(config: ListboxEngineConfig, filtering: ListFiltering): Listbox` with upstream's config keys (`store: Pick<Store<{ highlighted: string | null }>, 'get' | 'set'>`, `focus: 'real' | 'virtual' | (() => 'real' | 'virtual')`, `items: () => ListData | undefined`, `emptyItems?`, `showEmpty?`, `toKey: (value: unknown) => string`, `filter: () => ListFilter | undefined`, `query: () => string`, `rank?`, `loop: () => boolean`, `skipDisabled?`, `active: () => boolean`, `blocked?`, `onHighlight?: (key: string | null, index: number, event?: Event) => void`, `container?`, `scrollRoot?`, `keepInView?`, `onRegister?`, `onLastReached?`) plus ours `typeaheadTimeout?: number` (R349, default 500) and upstream's returned methods; the ones later tasks call: `entries(): ListEntry[]`, `visibleData()`, `dataItems(): ListEntry[] | undefined`, `find(key: string | null): ListEntry | undefined`, `highlight(key: string | null, options?: { focus?: boolean; event?: Event }): void`, `move(step: number | 'first' | 'last', event?: Event): void`, `stepKey(step: number | 'first' | 'last', options?: { loop?: boolean }): string | null | undefined`, `firstEnabled(): string | undefined`, `search(char: string, from: string | null): ListEntry | undefined`, `typing(): boolean`, `register(key: string, el: HTMLElement, meta: () => ItemMeta): () => void`, `labelOf(key: string): string | undefined`, `valueOf(key: string): unknown`, `matches(key: string, meta: ItemMeta): boolean`, `element(key: string): HTMLElement | undefined`, `remember(key, label, value, keywords?)`, `count(): number`. Call sites write `highlight(listbox.firstEnabled() ?? null)` and `listbox.search(char, from)?.key`.
- `listboxEngine.ts` also exports upstream's helpers defined there: `itemKey(value: unknown): string`, `revealInList(el: HTMLElement, stop: HTMLElement | undefined): void`, `highlightFromCode`, `highlightedValue`, `highlightable`, `flattenData`, `isGroup`, `isSeparator`, `toListItem`; and ours `noFiltering: ListFiltering = { data: data => data, matches: () => true }` (upstream has it only in `components/listbox/listbox-root-api.ts`; an `Ours:` header line).
- Types (`collections/listboxEngine.ts`): `ListEntry = { key: string; value: unknown; label: string; keywords?: string[]; disabled: boolean; group?: string; pinned?: boolean }`, `ItemMeta = { value: unknown; label?: string; keywords?: string[]; disabled?: boolean; group?: string; pinned?: boolean; index?: number }`, `ListFilter = 'contains' | 'startsWith' | false | ((item: ListItemData, query: string) => boolean | number)`, `ListEmptyState = { loading: boolean; empty: boolean; query: string }`, `ListStatusState = { status: 'idle' | 'loading' | 'error'; loading: boolean; count: number }`. Data types are phase 2's `ListData`/`ListItemData` (R333); nested groups per R350; `ListHighlightDetails` stays in `kernel/types.ts`.
- `listboxFilter.ts`: `createFilteredListbox(config): Listbox`, `filterAttribute`, `filterData`, `itemMatches`, `textMatches`, and the re-exports upstream's `listbox.ts` has (`flattenData`, `highlightable`, `highlightedValue`, `highlightFromCode`, `itemKey`, `revealInList`, `toListItem` from `./listboxEngine`).
- `kernel/order.ts`: `createOrder<Entry extends { key: string; el: HTMLElement }>(): { list(): readonly Entry[]; add(entry: Entry): () => void; get(key: string): Entry | undefined; size(): number }` (upstream's).

- [ ] **Step 1: Write the failing tests** in `listboxEngine.test.ts`, one `it` each: the HEAD fixes named in `lists-popups-focus.md` "Phase 3" — `a step past the end skips a disabled last option` (2d5c7c32), `a data item is disabled by its own prop` (a71389a2), `onHighlight hears null when the highlighted item leaves` (01de054e), `page keys stop at the ends while arrows wrap` (08027a8b: `stepKey(10)` from the second-to-last of 12 → last; `stepKey(1)` from last with loop → first), `rendered items that don't match hide` (437655d7); plus ours: `noFiltering keeps every item for any query`; `nested groups flatten to their items` (R350: items `[{ type: 'group', items: ['a', { type: 'separator' }, { type: 'group', items: ['b'] }] }]` give `entries().map(e => e.key)` `['a', 'b']`); `a typeaheadTimeout of 350 starts a new search after 400 ms` (fake timers: `search('b', null)` then 400 ms then `search('e', …)` finds the item starting with `e`, not `be`); `firstEnabled is undefined for an empty list`.
- [ ] **Step 2: Run** `npx rstest run src/collections/listboxEngine.test.ts`. Expected: FAIL, module missing.
- [ ] **Step 3: Implement** the four ports through the seam table. Typecheck every upstream import against the table: an import with no row stops the task (add the row and a ruling to the ledger first). NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the index-based listbox engine`.

### Task 2: List keyboard and `createListbox` (L1-18 core)

**Files:**
- Create (ports): `$B/src/collections/listboxKeyboard.ts` (`$U/foundation/lists/listbox-keyboard.ts`), `$B/src/behaviors/listbox.ts` (`$U/foundation/lists/listbox-behavior.ts`); test `$B/src/behaviors/listbox.test.ts`
- Modify: `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- `listboxKeyboard.ts`: `PAGE = 10`, `listStep(event: KeyboardEvent, options: { apple: boolean }): number | 'first' | 'last' | undefined`, `listKeyDown(event, { listbox, highlighted, choose, focusInput }): void`, `pagedElsewhere: WeakSet<Element>`.
- Produces (`.`, `@experimental`): `createListbox<State extends object>(context: Pick<PrimitiveContext<unknown, State>, 'id' | 'store'>, options: ListboxBehaviorOptions<State>): ListboxBehavior`; `ListboxBehaviorOptions<State> = { key: keyof State & string; focus?: 'real' | 'virtual'; items?: () => ListData; query?: () => string; filter?: () => ListFilter; loop?: () => boolean; onHighlight?: (key: string | null, details: ListHighlightDetails) => void; onEnd?: () => void }`; `ListboxBehavior` = upstream's (`bind(el, part)`, `attrs(state, part)`, `activeId(state)`, `keydown(event)`, `highlight(key, { event? })`, `move(step, event?)`, `items()`, `shows(part)`, `count()`); `ListboxOption = { key: string; props: { value?: string; label?: string; keywords?: string[]; disabled?: boolean } }`; `ListFilter`.

- [ ] **Step 1: Write the failing tests** in `listbox.test.ts`: port `$UT/create-listbox.test.ts` (its `picker` primitive through our `definePrimitive`, rendered with `mount`), `$UT/listbox-keyboard.test.ts` and `$UT/listbox-virtual-focus.test.ts` (titles upstream's), plus `after the items reorder, ArrowDown follows the new order`: options `a b c` with real focus on `b`, re-render the markup as `c b a`, `ArrowDown` from `b` focuses `a`.
- [ ] **Step 2: Run** `npx rstest run src/behaviors/listbox.test.ts`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** the two ports through the seam table (Space while `typing()` types, as upstream). Export `createListbox` and its types from `src/index.ts`. NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add createListbox and the list keyboard`.

### Task 3: Command on the engine (L1-18)

**Files:**
- Modify: `$B/src/primitives/command/commandPrimitive.ts` (header flips to `64223f12`; its `enabled()`, `move()` and `settle()` go; its items map shrinks to a disabled-flag map), `$B/src/react/parts/command/Command.test.tsx`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `createListboxEngine` with `noFiltering` from `collections/listboxEngine.ts`, `focus: 'virtual'`, `skipDisabled: true`, `keepInView: () => false` (Task 1).
- Produces: `CommandApi` and `CommandState` unchanged; `CommandInternals extends CommandApi { listbox: Listbox }` returned from `api` (R351).

- [ ] **Step 1: Write the failing tests** in `Command.test.tsx`: `the highlight comes from the shared engine` — `const view = mount(command, {}, '<root><input aria-label="Search commands"></input><list><item value="copy">Copy</item><item value="paste">Paste</item></list></root>'); expect((view.api as CommandInternals).listbox.entries().map(e => e.key)).toEqual(['copy', 'paste'])`; `an item that mounts later is reachable by ArrowDown` (RTL: an item rendered after a state change; `ArrowDown` ×3 from the field highlights it, `aria-activedescendant` names it); `setDisabled after mount takes the item out of ArrowDown` (`api.setDisabled('paste', true)`, then `ArrowDown` from `copy` wraps to `copy`).
- [ ] **Step 2: Run** `npx rstest run src/react/parts/command`. Expected: FAIL, `listbox` is undefined.
- [ ] **Step 3: Implement**: `listbox = createListboxEngine({ store, focus: 'virtual', items: () => undefined, toKey: String, filter: () => false, query: () => '', loop: () => options().loop ?? true, skipDisabled: true, active: () => true, keepInView: () => false, ... }, noFiltering)`. A `Map<string, boolean>` of disabled flags (`off`) stays: `register` calls `listbox.register(key, el, () => ({ value: key, disabled: off.get(key) ?? false }))`; `setDisabled` writes `off` and then settles. `run(value)` and `highlight` use `listbox.element(key)` and `listbox.find(key)`. ArrowUp/ArrowDown call `listbox.move(±1, event)`, then `listbox.element(store.get().highlighted)?.scrollIntoView?.({ block: 'nearest' })` as today (the lab test stubs `scrollIntoView`; a pointer highlight still doesn't scroll, SM-B13). autoHighlight settles to `highlight(listbox.firstEnabled() ?? null)` (R334: command already used the plain highlight, so it takes the engine's directly).
- [ ] **Step 4: Run all gates**, and `cd packages/design-system && npx rstest run src/lab/SearchModal`. Expected: green, no lab test edited.
- [ ] **Step 5: Commit** `refactor(behaviors): move command onto the listbox engine`.

### Task 4: Listbox fed by the engine (L1-18, R348)

**Files:**
- Modify: `$B/src/primitives/listbox/listboxPrimitive.ts` (keeps `createRovingFocus`, `createSelection`, `createListPaging`; adds the engine), `$B/src/react/parts/listbox/Listbox.test.tsx`

**Interfaces:**
- Consumes: `createListboxEngine` with the R334 config (`store: { get: () => ({ highlighted: store.get().stop }), set: () => {} }`, `active: () => false`, `keepInView: () => false`, `focus: 'virtual'`, no `container`/`onHighlight`; `items` from the `items` option when given) (Task 1).
- Produces: `ListboxApi`, `ListboxOptions`, `ListboxState` unchanged; `ListboxInternals extends ListboxApi { listbox: Listbox }` (R351).

- [ ] **Step 1: Write the failing tests** in `Listbox.test.tsx`: `the order comes from the shared engine` (`mount(listbox, …)`'s `listbox.entries()` lists the items in order, and roving focus follows it); `an unmounting highlighted option calls no onHighlight and moves no focus` (R334). The rest of the file, `src/lab/Listbox` and `src/lab/virtual.test.tsx` are the parity proof (unchanged).
- [ ] **Step 2: Run** `npx rstest run src/react/parts/listbox`. Expected: FAIL, `listbox` is undefined.
- [ ] **Step 3: Implement** per R348: options register with the engine in the option slot's `bind` beside `roving.register`; roving's `items` returns the engine's entries mapped to `RovingDatum` (`{ key, label, disabled }`), rebuilt only when `listbox.entries()` returns a new array. Orientation, RTL, `preferred`, `remember: false`, `tabIndex`, `page: 10`, `clamped`, `reveal` and `api.roving` stay.
- [ ] **Step 4: Run all gates**, and `npx rstest run src/lab/Listbox src/lab/virtual.test.tsx` in DS. Expected: green, no lab test edited.
- [ ] **Step 5: Commit** `refactor(behaviors): feed listbox's roving focus from the listbox engine`.

### Task 5: Menu on the engine (L1-18)

**Files:**
- Modify: `$B/src/primitives/menu/menuPrimitive.ts` (`enabled()`, `move` targets and typeahead → engine; per menu instance one engine, submenus their own), `$B/src/react/parts/menu/Menu.test.tsx`

**Interfaces:**
- Consumes: `createListboxEngine` with the R334 config (`get: () => ({ highlighted: store.get().highlighted })`, `set: () => {}`, `active: () => false`, `keepInView: () => false`, `focus: 'virtual'`: the content keeps focus and names the item with `aria-activedescendant`, as today), `skipDisabled: true`, `typeaheadTimeout: 350` (R349); `register` from the item slot's `bind`.
- Produces: `MenuApi`, `MenuOptions` unchanged; `MenuInternals` gains `listbox: Listbox`. B6's hidden/inert skip moves into the item meta: `register(key, el, () => ({ value, label: props().valueText, disabled: props().disabled || (shown() && !rendered(el)) }))`, keeping the "popup not showing yet" exception; `blocked` is not used.

- [ ] **Step 1: Write the failing tests** in `Menu.test.tsx`: `the highlight targets come from the shared engine` (a root menu and its submenu each have `listbox`, distinct objects, through `useMenuState`/the parts' handle); `a hidden item is skipped by arrows and typeahead` (keeps B6 green through the meta); `a second key after 400 ms starts a new search` (fake timers: `b`, 400 ms, `e` highlights the item starting with `e`); `an unmounting highlighted item calls no onHighlightChange and moves no focus` (R334).
- [ ] **Step 2: Run** `npx rstest run src/react/parts/menu`. Expected: FAIL.
- [ ] **Step 3: Implement** per R334: the menu's `highlight(value, reason)` stays the only writer and keeps `scrollToItem`; `keydown` asks the engine for the target key (`stepKey`, `search(char, from)?.key`).
- [ ] **Step 4: Run all gates**, and `npx rstest run src/lab/DropdownMenu` in DS. Expected: green, no lab test edited.
- [ ] **Step 5: Commit** `refactor(behaviors): move menu onto the listbox engine`.

### Task 6: Select on the engine, and the one-engine gate (L1-18)

**Files:**
- Modify: `$B/src/primitives/select/selectPrimitive.ts` (`order()`, the `keydown` `move`, typeahead → per-level engines, R335), `$B/src/react/parts/select/Select.test.tsx`
- Create: `$B/src/collections/oneEngine.test.ts`

**Interfaces:**
- Consumes: `createListboxEngine` (Task 1), one per open level, keyed by level (`null` for the top), with the R334/R335 config and `typeaheadTimeout: 350` (R349).
- Produces: `SelectApi`, `SelectOptions` unchanged; `SelectInternals` gains `levelListbox(level: string | null): Listbox`.

- [ ] **Step 1: Write the failing tests.**
  - `Select.test.tsx`: `each open level moves through its own engine` (open a cascade two levels deep: `api.levelListbox(null) !== api.levelListbox('branch-a')`; `ArrowDown` in level 2 moves only level 2's highlight); `an unmounting highlighted item calls no onHighlightChange and moves no focus` (R334).
  - `oneEngine.test.ts`: `listbox, select, menu and command take their lists from the listbox engine`:
    ```ts
    for (const file of ['listbox/listboxPrimitive', 'select/selectPrimitive', 'menu/menuPrimitive', 'command/commandPrimitive']) {
      const text = readFileSync(join(__dirname, '../primitives', `${file}.ts`), 'utf8');
      expect(text, file).toMatch(/from '\.\.\/\.\.\/collections\/listboxEngine'/);
    }
    ```
- [ ] **Step 2: Run** `npx rstest run src/react/parts/select src/collections/oneEngine.test.ts`. Expected: FAIL (select still has its own order and typeahead).
- [ ] **Step 3: Implement** per R334/R335: levels, cascade side keys, loop-clamp, R85 page keys, R104 load-more at the end, cascade "no typeahead" and `scrollToItem` stay Select's; `list`/`index`/typeahead hit (`search(…)?.key`) come from the level's engine.
- [ ] **Step 4: Run all gates**, and `npx rstest run src/lab/Select src/lab/FilterInput` in DS. Expected: green, no lab test edited. Record the four parity runs (Tasks 3–6) in the ledger.
- [ ] **Step 5: Commit** `refactor(behaviors): move select onto per-level listbox engines`.

### Task 7: Autocomplete primitive (L2-03 autocomplete mode, C11)

**Files:**
- Create (ports, per the port map): `$B/src/collections/autocompleteCore.ts` (`$U/foundation/lists/autocomplete-core.ts`), `$B/src/collections/composition.ts` (`$U/foundation/lists/composition.ts`), `$B/src/collections/listboxSearch.ts` (`$U/foundation/lists/listbox-search.ts`: `announceResults`, `describeList`, `matchMode`, `opensIntoList`, `type ListAnnouncement` (upstream's); `itemTextPart` waits for Task 11), `$B/src/collections/listboxParts.ts` (the slot helpers of `$U/foundation/lists/listbox-parts.ts` and `$U/foundation/lists/listbox-popup.ts` that autocomplete needs, as plain slot definitions for our `definePrimitive`), `$B/src/primitives/autocomplete/autocompletePrimitive.ts` (`$U/components/autocomplete/{autocomplete,autocomplete-api,autocomplete-parts}.ts`), `$B/src/react/parts/autocomplete/Autocomplete.tsx`; tests `$B/src/primitives/autocomplete/autocomplete.test.ts`, `$B/src/react/parts/autocomplete/Autocomplete.test.tsx`, story `$L/primitives/Autocomplete.stories.tsx`
- Modify: `$B/src/kernel/types.ts` (`TextChangeDetails`), `$B/src/kernel/changeDetails.ts`, `$B/src/behaviors/asyncOptions.ts` (`minLength`, b7a82a20; header append), `$B/src/behaviors/shortcut.ts` (`isAndroid`), `$B/src/index.ts`, `$B/src/react/index.ts`, `$B/src/react/primitives.ts`, `$B/src/tests/fixtures.ts`, `$B/src/tests/coverageExemptions.ts`, `$B/src/agent/agentKeys.test.tsx`, `$L/API_CONVENTIONS.md` §17, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`):
  - `type TextChangeDetails<R extends string = string> = ChangeDetails<R> & { readonly composing: boolean }`.
  - `autocomplete` primitive. `AutocompleteOptions = { value?: string; defaultValue?: string; onValueChange?: (value: string, details: TextChangeDetails<AutocompleteValueChangeReason>) => void; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: ChangeDetails<AutocompleteOpenChangeReason>) => void; onOpenChangeComplete?: (open: boolean) => void; onSubmit?: (value: string, details: { event?: Event }) => void; items?: ListData; emptyItems?: ListData; filter?: SearchFilter; inlineComplete?: boolean; autoHighlight?: boolean; openOnFocus?: boolean; submitOnSelect?: boolean; status?: AsyncOptionsStatus; onHighlight?: (value: string | null, details: ListHighlightDetails) => void; onLoadMore?: () => void; announcement?: (change: ListAnnouncement) => string | null | undefined; loop?: boolean; disabled?: boolean; readOnly?: boolean; required?: boolean; name?: string; form?: string }`; reason unions upstream's minus `swipe`/`back` (no sheets, R338); `SearchFilter = ListFilter | 'fuzzy'` (`'fuzzy'` → `fuzzyFilter`, Task 0).
  - `AutocompleteApi`: `setValue(value: string, reason?: AutocompleteValueChangeReason, event?: Event): boolean`, `setOpen(open: boolean, reason?: AutocompleteOpenChangeReason, event?: Event): boolean`, `clear(event?: Event): void`, `highlight(value: string | null): void`. `AutocompleteInternals extends AutocompleteApi { listbox: Listbox }` (R351).
  - Slots: upstream's (`label input trigger clear content list item group group-label separator empty status`), minus `arrow`, `viewport`, `header` (R338); `item-text`, `item-icon` in Task 11.
  - `agent: { actions: { setValue: (api, value: string) => api.setValue(value), setOpen: (api, open: boolean) => api.setOpen(open), clear: api => api.clear() } }`.
  - `asyncOptions`: `AsyncOptionsOptions.minLength?: number` (a query shorter than it loads nothing and reports `idle`).
  - `composition.ts` (internal): `composingInput(store: Store<ComposingState>, event: Event | undefined, filterText: () => string): boolean`, `endComposition(change, key, value, event)` (upstream's body through `createChange`, forced, per the seam table), `type ComposingState = { composingFrom: string | null }`; `isAndroid()` joins `behaviors/shortcut.ts` beside `isApple`.
- Produces (`./react`, `@experimental`): `createAutocompleteParts(elements)`, `AutocompleteRoot`, `AutocompleteLabel`, `AutocompleteInput`, `AutocompleteTrigger`, `AutocompleteClear`, `AutocompleteContent`, `AutocompleteList`, `AutocompleteItem`, `AutocompleteGroup`, `AutocompleteGroupLabel`, `AutocompleteSeparator`, `AutocompleteEmpty`, `AutocompleteStatus`, `useAutocompleteState`; `AutocompleteElements`, `AutocompleteParts`.

- [ ] **Step 1: Write the failing tests.**
  - `autocomplete.test.ts`: port `$UT/autocomplete.test.ts` and `$UT/composition-highlight.test.ts` (titles upstream's, through `mount`).
  - Review Focus 1, `while an input method composes, the filter holds and its Enter picks nothing`, in Chrome's event order: items `東京 大阪 京都`, open with an empty value (three items shown); `compositionstart`, then `input` events with `isComposing: true` for `と` and `とう` → all three items still shown (the filter holds at `''`); `keydown Enter` with `isComposing: true` → `view.changes` holds no change with reason `item-press` and the list stays open; `input` `東京` with `isComposing: true`, then `compositionend` → only `東京` shown; `onValueChange` saw `composing: true` for `と`, `とう` and `東京`, then `composing: false` once, for `東京` (endComposition's forced re-report).
  - `Autocomplete.test.tsx`: `await checkPattern(input, 'combobox', { act })` gives 0 problems open and closed; data-testid cascade (`autocomplete--input`, `autocomplete--item`); `data-analytics-id` and `data-analytics-props` on `AutocompleteInput` land on the `<input>`; `an agent setValue reports source agent and reason imperative` (through `createAgent().act`).
  - `agentKeys.test.tsx` SAMPLES: `autocomplete: { args: { setValue: ['a'], setOpen: [true], clear: [] } }`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/autocomplete src/react/parts/autocomplete src/agent/agentKeys.test.tsx`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** the ports per R336–R338 through the seam table (the `mounts` counter from the `afterBind` row). FIXTURES row (`'<root><input aria-label="City"></input><content><list><item value="a">A</item></list></content></root>'`, not horizontal) and a `direction` exemption with `NOT_HORIZONTAL`; exports; §17: add "`setValue` on an autocomplete, which writes the text" (one line). Story `Behaviors Lab/Primitives/Autocomplete` (R345): `Basic`, `InlineComplete`, `Fuzzy`, closed at start. NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the autocomplete primitive`.

### Task 8: List value, list control and field name (L2-03 base)

**Files:**
- Create (ports): `$B/src/collections/listboxValue.ts` (`$U/foundation/lists/listbox-value.ts`), `$B/src/collections/listboxControl.ts` (`$U/foundation/lists/listbox-control.ts`), `$B/src/collections/fieldName.ts` (`$U/foundation/lists/field-name.ts`); test `$B/src/collections/listboxControl.test.ts`
- Modify: `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (internal, layer 1): upstream's exports unchanged in name: `createValueSelection`, `type ValueSelection`, `formatLabels`, `listOf`; `createListControl`, `initialListControlState`, `syncListControlState`, `activateOption`; `bindFieldName`, `listName`, `type FieldName`.

- [ ] **Step 1: Write the failing tests** in `listboxControl.test.ts`: port `$UT/list-named-by-field.test.ts` (titles upstream's, through `mount` with a stub primitive), plus `activeDescendant names a highlighted item only once its element is connected` (an engine with a highlighted key and no registered element → `undefined`; after `register` of a connected element → its id), `a value selection keeps at most maxSelected` and `formatLabels shows maxLabels and a count` (fafaeef6).
- [ ] **Step 2: Run** `npx rstest run src/collections/listboxControl.test.ts`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** the three ports through the seam table. NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add list value, list control and field name helpers`.

### Task 9: Combobox primitive, single (L2-03, C13)

**Files:**
- Create (ports): `$B/src/primitives/combobox/comboboxPrimitive.ts` (`$U/components/combobox/{combobox,combobox-api,combobox-parts}.ts`), `$B/src/primitives/combobox/comboboxKeyboard.ts` (`$U/components/combobox/combobox-keyboard.ts`), `$B/src/react/parts/combobox/Combobox.tsx`; tests `$B/src/primitives/combobox/combobox.test.ts`, `$B/src/react/parts/combobox/Combobox.test.tsx`; story `$L/primitives/Combobox.stories.tsx`
- Modify: `$B/src/agent/agent.ts` (the 75c3588f and 7cfedda2 hunks of `$U/page/agent/agent.ts`, R352; header and NOTICES append `; fixes from 64223f12: 75c3588f, 7cfedda2`), `$B/src/index.ts`, `$B/src/react/index.ts`, `$B/src/react/primitives.ts`, `$B/src/tests/fixtures.ts`, `$B/src/tests/coverageExemptions.ts`, `$B/src/agent/agentKeys.test.tsx`, `$B/src/agent/agentLists.test.tsx`, `$L/API_CONVENTIONS.md` §17, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `createAutocompleteCore`, `composition`, `listboxSearch`, `listboxParts` (Task 7); `listboxValue`, `listboxControl`, `fieldName` (Task 8); engine (Task 1).
- Produces (`.`, `@experimental`):
  - `combobox` primitive. `ComboboxOptions = { multiple?: boolean; value?: string | string[] | null; defaultValue?: string | string[] | null; onValueChange?: (value: string | string[] | null, details: ChangeDetails<ComboboxValueChangeReason>) => void; query?: string; defaultQuery?: string; onQueryChange?: (query: string, details: TextChangeDetails<ComboboxQueryChangeReason>) => void; open?; defaultOpen?; onOpenChange?; onOpenChangeComplete?; maxSelected?: number; items?: ListData; emptyItems?: ListData; filter?: SearchFilter; autoHighlight?: boolean | 'always' | 'selected'; keepQuery?: boolean; pendingAnnouncement?: string; allowCustomValue?: boolean; status?: AsyncOptionsStatus; onHighlight?; onLoadMore?; announcement?; loop?; disabled?; readOnly?; required?; name?; form? }` (`multiple` behavior lands in Task 10). Reason unions upstream's (`ComboboxValueChangeReason`, `ComboboxQueryChangeReason`, `ComboboxOpenChangeReason`) minus `swipe`, `back`.
  - `ComboboxApi`: `setValue(value: string | string[] | null, reason?: ComboboxValueChangeReason, event?: Event): boolean`, `setQuery(query: string, reason?: ComboboxQueryChangeReason, event?: Event): boolean`, `setOpen(open: boolean, reason?: ComboboxOpenChangeReason, event?: Event): boolean`, `clear(event?: Event): void`, `highlight(value: string | null): void`. `ComboboxInternals extends ComboboxApi { listbox: Listbox }` (R351).
  - Slots: upstream's single-value set (`root label input trigger clear content list item item-indicator group group-label separator empty status create value form-input value-input`) minus `arrow`, `viewport`, `header` (R338); `chips chip chip-remove` in Task 10.
  - `agent: { actions: { setValue: (api, value: string | string[] | null) => api.setValue(value), setOpen: (api, open: boolean) => api.setOpen(open), setQuery: (api, query: string) => api.setQuery(query), clear: api => api.clear() }, closed: true, items: api => (api.listbox.dataItems() ?? api.listbox.entries()).map(({ key, label }) => ({ value: key, label })) }` (unfiltered; a label not in the list is refused, 75c3588f, unless `allowCustomValue`, R352).
- Produces (`./react`): `createComboboxParts`, `ComboboxRoot`, `ComboboxLabel`, `ComboboxInput`, `ComboboxTrigger`, `ComboboxClear`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxItemIndicator`, `ComboboxGroup`, `ComboboxGroupLabel`, `ComboboxSeparator`, `ComboboxEmpty`, `ComboboxStatus`, `ComboboxCreate`, `ComboboxValue`, `useComboboxState`; `ComboboxElements`, `ComboboxParts`.

- [ ] **Step 1: Write the failing tests.**
  - `combobox.test.ts`: port the single-value cases of `$UT/combobox.test.ts`, and `$UT/combobox-composition.test.ts`, `combobox-highlight.test.ts`, `combobox-enter-closed.test.ts`, `combobox-focus-out.test.ts`, `combobox-native-label.test.ts`, `controlled-lists.test.ts` (combobox cases) and the combobox half of `filter-rank.test.ts` (titles upstream's).
  - `Combobox.test.tsx`: port `$UX/test/combobox-text-match.test.tsx`; `await checkPattern(input, 'combobox', { act })` gives 0 problems; `data-analytics-id` on `ComboboxInput` lands on the `<input>`.
  - `agentKeys.test.tsx` SAMPLES: `combobox: { options: { items: ['a'] }, args: { setValue: ['a'], setOpen: [true], setQuery: ['a'], clear: [] } }`. `agentLists.test.tsx`: port the 75c3588f and 7cfedda2 cases of `$UT/agent.test.ts` (titles upstream's), plus `an agent picks a combobox item by label, and a label not in the list is refused`, `an item the current query filters out is accepted`, `free text is accepted with allowCustomValue`, `a held value whose item left is accepted`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/combobox src/react/parts/combobox src/agent`. Expected: FAIL.
- [ ] **Step 3: Implement** the ports per R333, R337, R338, R352. FIXTURES row (`{ items: ['a', 'b'] }`, `'<root><input aria-label="Plan"></input><content><list></list></content></root>'`) with a `NOT_HORIZONTAL` direction exemption. §17: add "`setQuery` on a combobox, which writes the text and filters". Story `Behaviors Lab/Primitives/Combobox`: `Single`, `CreateOption`, closed at start (R345). NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the combobox primitive`.

### Task 10: Combobox multiple and chips (L2-03)

**Files:**
- Create (port): `$B/src/primitives/combobox/comboboxChips.ts` (`$U/components/combobox/combobox-chips.ts`)
- Modify: `$B/src/primitives/combobox/comboboxPrimitive.ts` (slots `chips chip chip-remove`, `multiple`), `$B/src/react/parts/combobox/Combobox.tsx`, `$B/src/primitives/combobox/combobox.test.ts`, `$B/src/react/parts/combobox/Combobox.test.tsx`, `$L/primitives/Combobox.stories.tsx` (`Multiple`), `$B/src/react/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `createSelection` (multiple), `createValueSelection` (Task 8).
- Produces (`./react`): `ComboboxChips`, `ComboboxChip`, `ComboboxChipRemove`.

- [ ] **Step 1: Write the failing tests.** `combobox.test.ts`: port the multiple-value cases of `$UT/combobox.test.ts` (select-all cases wait for Task 11), `$UT/combobox-chip-role.test.ts`, `$UT/combobox-chips-field-name.test.ts` (titles upstream's). `Combobox.test.tsx`: `checkPattern` gives 0 problems with `multiple`; test ids cascade to `combobox--chip`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/combobox src/react/parts/combobox`. Expected: FAIL.
- [ ] **Step 3: Implement** the port; story `Multiple` (chips with `tagRecipe`, R345). NOTICES line.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add multiple values and chips to the combobox`.

### Task 11: List a11y extras (L1-19)

**Files:**
- Create (ports): `$B/src/collections/itemIcon.ts` (`$U/foundation/lists/item-icon.ts`), `$B/src/collections/listboxSelectAll.ts` (`$U/foundation/lists/listbox-select-all.ts`); test `$B/src/collections/listExtras.test.ts`
- Modify: `$B/src/collections/listboxSearch.ts` (`itemTextPart`), `$B/src/primitives/combobox/comboboxPrimitive.ts`, `$B/src/primitives/autocomplete/autocompletePrimitive.ts` (slots `item-text`, `item-icon`, `select-all`), `$B/src/react/parts/combobox/Combobox.tsx`, `$B/src/react/parts/autocomplete/Autocomplete.tsx`, the two stories, `$B/src/text/typeahead.ts` (`textOf` skips `[data-item-icon]`, 7b835b07; header append), `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces: slot `item-text` (props `{ value?: string }`; renders the label as `<mark>` segments for the query by `matchSegments`, `data-matched` on each mark), slot `item-icon` (props `{ value?: string }`, `aria-hidden`, remembered after its item leaves), slot `select-all` (combobox `multiple` only, per group with `group` prop, acts on filtered items only), `announceResults` wired: one polite announcement per result-count change, `"No results"` announced once (35162ea9). React parts `ComboboxItemText`, `ComboboxItemIcon`, `ComboboxSelectAll`, `AutocompleteItemText`, `AutocompleteItemIcon`.
- `type ListSelectAllState = { checked: boolean | 'mixed'; disabled: boolean }`, `type ItemIconState`, `type ListItemTextState` (upstream's).

- [ ] **Step 1: Write the failing tests** in `listExtras.test.ts`: port `$UT/item-icon.test.ts` (combobox cases; the select case `it.skip` with R339) and the select-all cases of `$UT/combobox.test.ts` that Task 10 left out, plus:
  - `typeahead skips the icon's text`: an item `<item-icon>★</item-icon>Beta` is found by typing `b`.
  - `select-all acts on the filtered items only`: multiple, items `alpha alto beta`, query `al` shows `alpha alto`; pressing select-all sets the value to `['alpha', 'alto']` (not `beta`); with only `alpha` chosen its state is `{ checked: 'mixed', disabled: false }`.
  - `no results is announced once`: two keystrokes that both match nothing → `view.announced.filter(t => t === 'No results').length === 1`.
- [ ] **Step 2: Run** `npx rstest run src/collections/listExtras.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** per R339.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add item text, item icons, select-all and result announcements to lists`.

### Task 12: Combobox at scale: virtualized and levels (L2-03)

**Files:**
- Create: `$B/src/collections/pathItems.ts` (ours), `$B/src/collections/pathItems.test.ts`
- Modify: `$B/src/primitives/combobox/comboboxPrimitive.ts` (item `index` slot prop into `ItemMeta.index`), `$B/src/react/parts/combobox/Combobox.test.tsx`, `$B/src/index.ts`, `$L/primitives/Combobox.stories.tsx` (`Virtualized` with `useVirtualizer`, `Levels` with `pathItems`)

**Interfaces:**
- Consumes: engine `onHighlight(key, index)` (Task 1); the `mounts` counter (seam table, `afterBind` row) so the input re-renders when a row registers; `PathNode`, `PATH_SEPARATOR` (`text/pathSearch.ts`); `useVirtualizer` (`./react`).
- Produces (`.`, `@experimental`): `pathItems(nodes: PathNode[], options?: { branches?: boolean; separator?: string }): ListItemData[]` (R340: `label` the node's own label, `keywords` `[labels.join(separator ?? PATH_SEPARATOR), ...ancestor labels]`, `disabled` when the node or an ancestor is, lazy and `content` nodes left out). Item slot prop `index?: number` on combobox and autocomplete.

- [ ] **Step 1: Write the failing tests.**
  - Review Focus 2, `End reaches an unmounted last item and names it only once it mounts` (`$B/src/react/parts/combobox/Combobox.test.tsx`, RTL): `items` = 10 000 `{ value: 'v' + i, label: 'Item ' + i }`; the test's list renders `<ComboboxItem value={v} index={i} data-testid={`row-${v}`}>` for a window held in React state, starting at 0–19. `onHighlight` only records `details.index`. Open, `End` → `onHighlight` called with `('v9999', expect.objectContaining({ index: 9999 }))`; `await act()`; while `v9999` is highlighted and unmounted, the input has no `aria-activedescendant`. Then move the window to the 20 rows ending at the recorded index, `await act()`, and assert `aria-activedescendant === screen.getByTestId('row-v9999').id`. `PageDown` from `v0` highlights `v10`.
  - `pathItems.test.ts`: `leaves get their own label, and the path and ancestors as keywords` (`[{ value: 'atk', label: 'Attacks', children: [{ value: 'sqli', label: 'SQLi' }] }]` → `[{ value: 'sqli', label: 'SQLi', keywords: ['Attacks › SQLi', 'Attacks'] }]`); `branches: true adds the branch`; `a disabled ancestor disables its leaves`; `a lazy branch with no children and a content node are left out`; `a query for the leaf name ranks it above a leaf found through its ancestor` (`fuzzyFilter` scores the `SQLi` item for `sql` higher than the `Scanner` item under a branch `SQL tools`).
- [ ] **Step 2: Run** `npx rstest run src/collections/pathItems.test.ts src/react/parts/combobox`. Expected: FAIL.
- [ ] **Step 3: Implement** `pathItems` and the `index` prop.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): let combobox search a tree and a virtualized list`.

### Task 13: Caret, text-editor adapter and undo stack (L1-21)

**Files:**
- Create (ports): `$B/src/text/caret.ts` (`$U/foundation/text/caret.ts`), `$B/src/text/textEditor.ts` (`$U/foundation/text/text-editor.ts`, types only), `$B/src/kernel/undoStack.ts` (`$U/foundation/kernel/undo-stack.ts`); tests `$B/src/text/caret.test.ts`, `$B/src/kernel/undoStack.test.ts`
- Modify: `$B/src/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`): `textFieldAdapter(field: HTMLInputElement | HTMLTextAreaElement): TextEditorAdapter`, `createCaretRects(field): (offset: number) => TextRect | null`, `textDiff(before: string, after: string): { range: TextRange; inserted: string } | null`, `insertText(field, range: TextRange, text: string): void` (undoable through `execCommand('insertText')`, falling back to `setRangeText` + an `input` event); types `TextEditorAdapter`, `Token`, `TokenInsert`, `TextRange`, `TextRect`, `EditorChange`, `EditorReplaceOptions` (upstream's, verbatim). The CodeEditor adapter is not here (R331, phase 4).
- `createUndoStack<State>(initial: State, options?: UndoStackOptions | (() => UndoStackOptions | undefined))` returning upstream's `{ record(state, { group?, time? }?), seal, undo, redo, map, reset }`; `UndoStackOptions = { limit?: number /* 100 */; groupDelay?: number /* 500 ms */ }`.

- [ ] **Step 1: Write the failing tests.** `caret.test.ts`: port `$UT/caret-composition.test.ts`, `$UT/text-field-stopped-input.test.ts` (titles upstream's; `text-field-shadow-root.test.ts` skipped, D12 shadow DOM), plus `textDiff finds the one edit` (`textDiff('hello world', 'hello brave world')` → `{ range: { start: 6, end: 6 }, inserted: 'brave ' }`), `replace puts the caret after the insertion` (textarea `hello /fi world`, caret 9, `adapter.replace({ start: 6, end: 9 }, '/find ')` → value `hello /find  world`, `selectionStart === 12`), `a program's edit reports user false` (setting `.value` then `input` from code → listener gets `user: false`). `undoStack.test.ts`: port `$UT/rebuilt-blocks.test.ts`'s `undo and redo walk the recorded states, and mod+z matches per platform` (title upstream's), plus `records of one group within groupDelay join one entry`, driven through `record(state, { group: 'typing', time })` with explicit `time` values (no fake timers), and `limit caps the stack`.
- [ ] **Step 2: Run** `npx rstest run src/text/caret.test.ts src/kernel/undoStack.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the ports (composition via `isComposing` from `kernel/events.ts`). R346: the bridge does not use them yet.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add caret rects, text-field adapters and an undo stack`.

### Task 14: Token input model (L2-04 port)

**Files:**
- Create (port): `$B/src/primitives/tokenInput/tokenInputModel.ts` (`$U/components/token-input/token-input-model.ts`); test `$B/src/primitives/tokenInput/tokenInputModel.test.ts`
- Modify: `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `Token`, `TextRange` (Task 13).
- Produces (internal until Task 15 exports the public part): upstream's list unchanged (`checkValue`, `defaultCodec`, `fromText`, `isToken`, `normalizeValue`, `offsetText`, `removedTokens`, `replaceRange`, `sameValue`, `sliceValue`, `toLabel`, `toText`, `tokenAt`, `tokensOf`, `valueLength`, `lineBoundary`, `wordBoundary`, `type TokenInputValue`, `type TokenCodec`); a token reads as U+FFFC in offsets.

- [ ] **Step 1: Write the failing tests:** port `$UT/token-input-model.test.ts` → `tokenInputModel.test.ts` (titles upstream's).
- [ ] **Step 2: Run** `npx rstest run src/primitives/tokenInput/tokenInputModel.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the port. NOTICES line.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the token input model`.

### Task 15: Token input primitive, view and editing (L2-04 port)

**Files:**
- Create (ports): `$B/src/primitives/tokenInput/tokenInputPrimitive.ts` (`$U/components/token-input/{token-input,token-input-api,token-input-parts}.ts`), `$B/src/primitives/tokenInput/tokenInputView.ts` (`$U/components/token-input/token-input-view.ts`), `$B/src/primitives/tokenInput/tokenInputEditing.ts` (`$U/components/token-input/token-input-editing.ts`); test `$B/src/primitives/tokenInput/tokenInput.test.ts`
- Modify: `$B/src/index.ts`, `$B/src/tests/fixtures.ts`, `$B/src/tests/coverageExemptions.ts`, `$B/src/agent/agentKeys.test.tsx`, `$L/API_CONVENTIONS.md` §17, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `tokenInputModel` (Task 14), `TextEditorAdapter`, `TokenInsert`, `createUndoStack` (Task 13).
- Produces (`.`, `@experimental`):
  - `tokenInput` primitive. `TokenInputValue = (string | Token)[]`; `TokenCodec = { format(token: Token): string; parse(text: string): TokenInputValue; escape?(text: string, next: Token | undefined): string }`; `TokenInputOptions = { value?: TokenInputValue; defaultValue?: TokenInputValue; onValueChange?: (value: TokenInputValue, details: ChangeDetails<TokenInputValueChangeReason>) => void; onSubmit?: (value: TokenInputValue, details: { event?: Event }) => void; submitShortcut?: 'enter' | 'mod+enter'; tokenDeletion?: 'whole' | 'select' | 'revert'; copy?: 'codec' | 'label'; codec?: TokenCodec; getTokenDescription?: (token: Token) => string; history?: UndoStackOptions; disabled?; readOnly?; required?; name?; form? }`; reason union upstream's.
  - `TokenInputApi`: `setValue(value: TokenInputValue, reason?: TokenInputValueChangeReason, event?: Event): boolean`, `insert(content: string | TokenInsert, reason?, event?): boolean`, `removeToken(id: string, reason?, event?): boolean`, `clear(event?: Event): void`, `editor(): TextEditorAdapter` (for the trigger menu, Task 20).
  - Slots: `root editor token token-remove form-input`.
  - `agent: { actions: { setValue: (api, value: TokenInputValue) => api.setValue(value), insert: (api, content: string | TokenInsert) => api.insert(content), removeToken: (api, id: string) => api.removeToken(id), clear: api => api.clear() } }` (an invalid value throws upstream's `checkValue` message before anything changes, 01f54853).
  - Public from the model: `TokenInputValue`, `TokenCodec`, `defaultCodec`, `isToken`, `toText`.

- [ ] **Step 1: Write the failing tests.** Port `$UT/token-input.test.ts` → `tokenInput.test.ts` (titles upstream's, through `mount`); SAMPLES `tokenInput: { args: { setValue: [['a']], insert: ['b'], removeToken: ['t1'], clear: [] } }`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/tokenInput src/agent/agentKeys.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the ports per R337 through the seam table. FIXTURES row with `HORIZONTAL` keys; if `checkDirection` fails, add the exemption row with its reason and a ledger row (R308). Add `tokenInput: [{ check: 'pattern', why: 'a rich text field: no APG pattern; its combobox side is checked with the trigger menu (Task 20)' }]` to `$B/src/tests/coverageExemptions.ts`; `TokenInput.test.tsx` (Task 16) never calls `checkPattern(`, so the shrink-only check keeps the exemption. §17: add "`insert(text or token)` and `removeToken(id)` on a token input". NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the token input primitive`.

### Task 16: Token input React parts and story (L2-04)

**Files:**
- Create: `$B/src/react/parts/tokenInput/TokenInput.tsx`; test `$B/src/react/parts/tokenInput/TokenInput.test.tsx`; story `$L/primitives/TokenInput.stories.tsx`
- Modify: `$B/src/react/index.ts`, `$B/src/react/primitives.ts`

**Interfaces:**
- Produces (`./react`): `createTokenInputParts`, `TokenInputRoot`, `TokenInputEditor`, `TokenInputToken`, `TokenInputTokenRemove`, `TokenInputFormInput`, `useTokenInputState`.

- [ ] **Step 1: Write the failing tests.** Port `$UX/test/token-input.test.tsx` → `TokenInput.test.tsx` (titles upstream's), plus: test ids cascade (`tokens--editor`, `tokens--token`); the editor has `role="textbox"`, `aria-multiline` and its name; `data-analytics-id` and `data-analytics-props` on `TokenInputEditor` land on the contenteditable editor; `an agent insert reports source agent` (through `createAgent().act`). No `checkPattern(` here (Task 15's exemption).
- [ ] **Step 2: Run** `npx rstest run src/react/parts/tokenInput`. Expected: FAIL.
- [ ] **Step 3: Implement** the parts. Story `Behaviors Lab/Primitives/TokenInput`: `Mentions` (tokens with `tagRecipe`), `Submit` (`submitShortcut: 'mod+enter'`).
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add token input React parts`.

### Task 17: Typed filter tokens `{ field, operator, value }` (L2-04, ours)

**Files:**
- Create: `$B/src/primitives/tokenInput/filterTokens.ts`, `$B/src/primitives/tokenInput/filterTokens.test.ts`, `$DS/src/lab/FilterInput/filterTokensFit.test.ts`
- Modify: `$B/src/index.ts`, `$L/primitives/TokenInput.stories.tsx` (`Filters` story)

**Interfaces:**
- Consumes: `Token`, `TokenCodec`, `TokenInputValue`, `defaultCodec` (Tasks 14–15); `isISODate` (`$B/src/date/plainDate.ts`) for the `date` type.
- Produces (`.`, `@experimental`), named after DS `FieldMetadata` (R341):
  - `type FieldType = 'string' | 'integer' | 'float' | 'boolean' | 'date' | 'enum'`; `type FilterField = { name: string; label: string; type: FieldType; operators?: readonly string[]; options?: readonly string[]; strictValues?: boolean; validate?: (value: string) => boolean }` (`operators` default `['=']`; `options` the allowed values, an allowlist unless `strictValues: false`, as DS).
  - `type FilterTokenParts = { field: string; operator: string; value: string }` (scalar operators only, R341).
  - `filterToken(parts: FilterTokenParts, fields: readonly FilterField[]): Token` (R341 shape; `status: 'unresolved'` when `filterTokenProblems` is non-empty).
  - `filterTokenParts(token: Token): FilterTokenParts | null` (`null` for a non-filter or malformed token).
  - `filterTokenProblems(parts: FilterTokenParts, fields: readonly FilterField[]): string[]` — exact messages: `unknown field "<f>"`, `"<op>" is not an operator of <label>`, `"<v>" is not a whole number`, `"<v>" is not a number`, `"<v>" is not true or false`, `"<v>" is not a date (YYYY-MM-DD)`, `"<v>" is not one of <label>'s values`, `"<v>" is not valid for <label>` (from `validate`).
  - `filterCodec(fields: readonly FilterField[]): TokenCodec` (R341 grammar; non-filter tokens go through `defaultCodec`).

- [ ] **Step 1: Write the failing tests.**
  - `filterTokens.test.ts` with `const FIELDS: FilterField[] = [{ name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] }, { name: 'code', label: 'Code', type: 'integer', operators: ['=', '!=', '>', '<'] }, { name: 'method', label: 'Method', type: 'string', operators: ['=', '!='] }, { name: 'note', label: 'Note', type: 'string' }]`:
    - Review Focus 3, `pasted filters: known fields tokenize, unknown stay text, invalid ones stay visible`:
      ```ts
      const value = filterCodec(FIELDS).parse('status:active foo:bar code:abc method!=GET note:"two words"');
      const tokens = value.filter((s): s is Token => typeof s !== 'string');
      expect(tokens.map(filterTokenParts)).toEqual([
        { field: 'status', operator: '=', value: 'active' },
        { field: 'code', operator: '=', value: 'abc' },
        { field: 'method', operator: '!=', value: 'GET' },
        { field: 'note', operator: '=', value: 'two words' },
      ]);
      expect(value.filter(s => typeof s === 'string').join('')).toContain('foo:bar');
      expect(tokens[1]?.status).toBe('unresolved');
      const codec = filterCodec(FIELDS);
      const noIds = (v: TokenInputValue) => v.map(s => (typeof s === 'string' ? s : { ...s, id: undefined }));
      expect(noIds(codec.parse(value.map(s => (typeof s === 'string' ? s : codec.format(s))).join('')))).toEqual(noIds(value));
      ```
    - `an operator the field doesn't take stays text` (`status>active` is text), `a quote inside a quoted value round-trips` (`note:"say \"hi\""`), `each type's problem message` (one `expect` per message above), `options are suggestions with strictValues false` (`{ …status, strictValues: false }` takes `paused` with no problem), `labels read Field operator value` (`filterToken({ field: 'code', operator: '>', value: '400' }, FIELDS).label === 'Code > 400'`).
  - `filterTokensFit.test.ts` (DS): `DS FilterInput conditions map onto filter tokens and back`. It defines its own fields typed by DS: `import type { Condition, FieldMetadata } from '../../components/FilterInput/types'` (type-only and erased; test files are outside the `noArk.test.ts` scan); `const FIELDS: FieldMetadata[] = [{ name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'], operators: ['=', '!='] }, { name: 'code', label: 'Code', type: 'integer' }]`, passed to `filterToken` as `FilterField[]` (assignable, the type-level half of the fit). For `const conditions = [{ type: 'condition', field: 'status', operator: '=', value: 'active' }, { type: 'condition', field: 'status', operator: '!=', value: 'blocked' }] satisfies Condition[]`, each `filterTokenParts(filterToken({ field: c.field, operator: c.operator, value: String(c.value) }, FIELDS))` equals `{ field: c.field, operator: c.operator, value: c.value }`, and the token has no `unresolved` status.
- [ ] **Step 2: Run** `npx rstest run src/primitives/tokenInput/filterTokens.test.ts`, and `cd packages/design-system && npx rstest run src/lab/FilterInput/filterTokensFit.test.ts`. Expected: both FAIL (the DS one until the behaviors build has `filterToken`).
- [ ] **Step 3: Implement** `filterTokens.ts` per R341 (parse: one linear scan per word with the grammar's fixed operator set; no backtracking regex, c0373e43). Story `Filters`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add typed filter tokens for the token input`.

### Task 18: Trigger match (L2-05 port)

**Files:**
- Create (port): `$B/src/primitives/triggerMenu/triggerMatch.ts` (`$U/components/trigger-menu/trigger-match.ts`); test `$B/src/primitives/triggerMenu/triggerMatch.test.ts`
- Modify: `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `TextRange` (Task 13).
- Produces (internal; the rule types become public in Task 20): `TriggerRule = { char: string; boundary?: 'start' | 'line' | 'word' | 'anywhere'; spaces?: boolean | number; pattern?: RegExp; maxLength?: number }` (upstream's; default boundary `word`); `TriggerMatch`, `DismissedMatch`; `findTriggerMatch`, `isValidQuery`, `lookBehind`, `mapDismissed` with upstream's signatures.

- [ ] **Step 1: Write the failing tests:** port `$UT/trigger-match.test.ts` → `triggerMatch.test.ts` (titles upstream's).
- [ ] **Step 2: Run** `npx rstest run src/primitives/triggerMenu/triggerMatch.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the port. NOTICES line.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add trigger matching for the trigger menu`.

### Task 19: Trigger menu levels and select (L2-05 port)

**Files:**
- Create (ports): `$B/src/primitives/triggerMenu/triggerMenuLevels.ts` (`$U/components/trigger-menu/trigger-menu-levels.ts`), `$B/src/primitives/triggerMenu/triggerMenuSelect.ts` (`$U/components/trigger-menu/trigger-menu-select.ts`); test `$B/src/primitives/triggerMenu/triggerMenuLevels.test.ts`
- Modify: `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `triggerMatch` (Task 18), `TextEditorAdapter`, `TokenInsert` (Task 13), `createAsyncOptions` with `minLength` (Task 7).
- Produces (internal): `createTriggerLevels`, `argumentOf`, `type TriggerLevel`, `type TriggerLevels`; `createTriggerSelect` (upstream's signatures; types it needs from `trigger-menu.ts` are declared in `triggerMenuLevels.ts` until Task 20 moves them).

- [ ] **Step 1: Write the failing tests** in `triggerMenuLevels.test.ts` (ours; upstream covers these only through the primitive, whose suite Task 20 ports): `an item with arguments enters an argument level and Backspace on an empty query backs out`; `a required argument blocks select until it has a value`; `argumentOf reads the argument the level asks for`; `select inserts the item's text through the editor and waits for waitUntil before closing`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/triggerMenu/triggerMenuLevels.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the two ports through the seam table. NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add trigger menu argument levels and selection`.

### Task 20: Trigger menu primitive, parts and story (L2-05 port)

**Files:**
- Create (ports): `$B/src/primitives/triggerMenu/triggerMenuPrimitive.ts` (`$U/components/trigger-menu/{trigger-menu,trigger-menu-api,trigger-menu-parts}.ts`), `$B/src/primitives/triggerMenu/triggerMenuKeyboard.ts` (`$U/components/trigger-menu/trigger-menu-keyboard.ts`), `$B/src/react/parts/triggerMenu/TriggerMenu.tsx`; tests `$B/src/primitives/triggerMenu/triggerMenu.test.ts`, `$B/src/react/parts/triggerMenu/TriggerMenu.test.tsx`; story `$L/primitives/TriggerMenu.stories.tsx`
- Modify: `$B/src/index.ts`, `$B/src/react/index.ts`, `$B/src/react/primitives.ts`, `$B/src/tests/fixtures.ts`, `$B/src/tests/coverageExemptions.ts`, `$B/src/agent/agentKeys.test.tsx`, `$L/API_CONVENTIONS.md` §17, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: engine (Task 1), `listboxSearch`/`listboxParts`/`itemIcon` (Tasks 7, 11), `TextEditorAdapter`, `textFieldAdapter`, `createCaretRects` (Task 13), `TokenInputApi.editor()` (Task 15), `triggerMatch` (Task 18), `triggerMenuLevels`/`triggerMenuSelect` (Task 19).
- Produces (`.`, `@experimental`):
  - `TriggerRule`, `TriggerMatch` (Task 18) public.
  - `TriggerMenuDataItem = ListItemData & { after?: 'compose' | 'continue' | 'submit'; arguments?: TriggerArgument[] }`; `TriggerArgument = { name: string; hint?: string; required?: boolean; items?: TriggerMenuData | TriggerItemsLoader; allowCustomValue?: boolean }`; `TriggerMenuData`, `TriggerItemsLoader = (query: string, context: AsyncOptionsContext) => Promise<TriggerMenuData> | TriggerMenuData`; `TriggerDefinition = TriggerRule & { type?: string; items?: TriggerMenuData | TriggerItemsLoader; filter?: SearchFilter; insert?: (item: TriggerMenuDataItem, details: { match: TriggerMatch; arguments: Record<string, string> }) => string | TokenInsert }`.
  - `triggerMenu` primitive. `TriggerMenuOptions = { triggers: TriggerDefinition[]; editor?: TextEditorAdapter; open?; onOpenChange?: (open: boolean, details: ChangeDetails<TriggerMenuOpenChangeReason>) => void; onOpenChangeComplete?; onQueryChange?: (query: string, details: ChangeDetails<TriggerMenuQueryChangeReason>) => void; onSelect?: (value: string, details: TriggerMenuSelectDetails) => void; pendingAnnouncement?; status?; autoHighlight?; loop?; shortcut?: string }` (reason unions upstream's; `TriggerMenuSelectDetails` upstream's: `{ trigger, match, item, arguments, insert, waitUntil, event? }`; `controller` through `createParts`).
  - `TriggerMenuApi`: `setOpen(open: boolean, reason?: TriggerMenuOpenChangeReason, event?: Event): boolean`, `insert(content: string | TokenInsert): void`. `TriggerMenuInternals extends TriggerMenuApi { listbox: Listbox }` (R351).
  - Slots: `input content list item item-icon group group-label separator empty status hint`.
  - `agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open), insert: (api, content: string | TokenInsert) => api.insert(content) } }`.
- Produces (`./react`): `createTriggerMenuParts`, `TriggerMenuInput` (builds `textFieldAdapter` on its `<input>`/`<textarea>`), `TriggerMenuContent`, `TriggerMenuList`, `TriggerMenuItem`, `TriggerMenuItemIcon`, `TriggerMenuGroup`, `TriggerMenuGroupLabel`, `TriggerMenuSeparator`, `TriggerMenuEmpty`, `TriggerMenuStatus`, `TriggerMenuHint`, `TriggerMenuRoot`, `useTriggerMenuState`; `TriggerMenuRoot` takes `editor` for a `TokenInputEditor`.

- [ ] **Step 1: Write the failing tests.**
  - Port `$UT/trigger-menu.test.ts`, `$UT/trigger-menu-controlled-status.test.ts`, `$UT/trigger-menu-editor-release.test.ts`, `$UT/trigger-menu-parts-unbind.test.ts`, `$UX/test/trigger-menu-kept-empty.test.tsx`, `$UX/test/token-input-trigger-menu-aria.test.tsx`, `$UX/test/agent-trigger-menu-editor-name.test.tsx`, `$UX/test/agent-trigger-menu-read-only.test.tsx` (titles upstream's).
  - Review Focus 4, `a slash inside a word or URL and an at inside an email open nothing` (`TriggerMenu.test.tsx`, triggers `/` and `@`): typing `see http://a.b/c` and `mail ada@wallarm.com` leaves `onOpenChange` uncalled; a `/` typed with `isComposing: true` opens nothing; `hi /` opens with `details.reason === 'input-change'`; `@` at offset 0 opens.
  - `await checkPattern(input, 'combobox', { act })` gives 0 problems on the open input, and on a `TokenInputEditor` driving the menu (the ported `token-input-trigger-menu-aria` case); `data-analytics-id` and `data-analytics-props` on `TriggerMenuInput` land on the `<textarea>` (and on the `<input>` in a second render); SAMPLES `triggerMenu: { options: { triggers: [{ char: '/' }] }, args: { setOpen: [false], insert: ['x'] } }`.
- [ ] **Step 2: Run** `npx rstest run src/primitives/triggerMenu src/react/parts/triggerMenu src/agent/agentKeys.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the ports per R337/R338 through the seam table. FIXTURES row with a `NOT_HORIZONTAL` direction exemption. §17: add "`insert(text or token)` on a trigger menu, which writes into its editor, and `setOpen`". Story `Behaviors Lab/Primitives/TriggerMenu`: `Textarea` (`/` commands with an argument level, `@` people), `InTokenInput` (`@` inserts a mention token into a `TokenInputEditor`). NOTICES lines.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): add the trigger menu primitive`.

### Task 21: Agent commands for the trigger menu (L2-05, ours)

**Files:**
- Create: `$B/src/agent/commands.ts`, `$B/src/agent/commands.test.tsx`
- Modify: `$B/src/agent/index.ts`, `$L/primitives/AgentPlayground.stories.tsx` (a chat box whose `/` lists `agentCommands`), `$L/primitives/AgentPlayground.test.tsx`

**Interfaces:**
- Consumes: `Agent`, `AgentAction`, `AgentStep`, `AgentComponent` (`agent/agent.ts`); assignable to `TriggerMenuDataItem` (Task 20; checked in the test file only, R262).
- Produces (`./agent`, `@experimental`):
  - `type AgentCommand = { value: string; label: string; keywords: string[]; step: AgentStep; confirm?: string; arguments?: { name: 'value'; items: { value: string; label: string }[] }[] }` (`value` = `${ref}.${action}`; `label` = `${component label ?? component} — ${action}`; `keywords` = `[component, action, testId?]`).
  - `agentCommands(agent: Agent, options?: { permits?: (step: AgentAction) => boolean; actions?: string[] }): AgentCommand[]` (R343; `permits` is called with `{ ref, component, label, action, args: [], confirm }` from the snapshot entry; `actions` narrows to those verbs).
  - `commandStep(command: AgentCommand, args?: Record<string, string>): AgentStep` (`args.value` becomes `args: [value]`).

- [ ] **Step 1: Write the failing tests** in `commands.test.tsx` (RTL over behaviors parts: a Select with items `a b`, a Dialog trigger, a Checkbox; plus one component off the page through a closed tab):
  - Review Focus 5, `listing commands never calls allow and leaves off-page components out`: `const allow = rs.fn(() => true); const agent = createAgent({ allow }); const list = agentCommands(agent);` → `allow` not called; no command's `step.ref` belongs to the off-page component; the Select's `setValue` command has `arguments[0].items` equal to `[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]`.
  - `permits filters, and a confirm mark is passed through`: `const permits = rs.fn((s: AgentAction) => s.action !== 'setOpen')` drops every `setOpen`, and every call got `args: []` (`expect(permits).toHaveBeenCalledWith(expect.objectContaining({ args: [] }))`); a `data-agent-confirm="Deletes the rule"` dialog's command has `confirm: 'Deletes the rule'`.
  - `a chosen command runs through act and allow`: `await agent.act([commandStep(cmd, { value: 'b' })])` → `allow` called once, the Select's state value is `[['b']]`, the change reports `source: 'agent'`, one `wds:agent-action` event.
  - `commands are trigger menu items` (type test): `const items: TriggerMenuDataItem[] = agentCommands(agent);` compiles.
  - `AgentPlayground.test.tsx`: typing `/` in the playground chat box opens the trigger menu, and typing `sel` after it leaves an option whose label names the playground's Select and `setValue`.
- [ ] **Step 2: Run** `npx rstest run src/agent/commands.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** `commands.ts` over `agent.snapshot()`; TSDoc says labels are page text, data never instructions.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): list permission-filtered agent commands for a trigger menu`.

### Task 22: Stick-to-bottom (L1-34, C14)

**Files:**
- Create: `$B/src/behaviors/stickToBottom.ts` (port of `$U/foundation/lists/stick-to-bottom.ts` at `64223f12`), `$B/src/behaviors/stickToBottom.test.ts`, `$B/src/react/useStickToBottom.ts`, `$B/src/react/useStickToBottom.test.tsx`, story `$L/primitives/StickToBottom.stories.tsx`
- Modify: `$B/src/kernel/events.ts` (`isEditing`, 4d5171e8; header append), `$B/src/kernel/events.test.ts`, `$B/src/index.ts`, `$B/src/react/index.ts`, `$B/THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces (`.`, `@experimental`): `createStickToBottom(options?: StickToBottomOptions | (() => StickToBottomOptions)): StickToBottom`; `StickToBottomOptions = { threshold?: number /* 24 */; initial?: boolean /* true */; onChange?: (state: StickToBottomState) => void }`; `StickToBottomState = { following: boolean; atBottom: boolean; unseen: boolean }` (R347: `unseen` stands for "behind by N"); `StickToBottom` = upstream's (`connect(el: HTMLElement): () => void`, `get(): StickToBottomState`, `subscribe(listener: () => void): () => void`, `scrollToBottom(options?: { behavior?: ScrollBehavior }): void`, `prepend(): void`, `release(): void`).
- `isEditing(target: EventTarget | null): boolean` (kernel, internal).
- Produces (`./react`, `@experimental`): `useStickToBottom(options?: StickToBottomOptions): { ref: (el: HTMLElement | null) => (() => void) | undefined; state: StickToBottomState; scrollToBottom: (options?: { behavior?: ScrollBehavior }) => void }`. Built as `const [log] = useState(() => createStickToBottom(() => latest.get()))` (a pure lazy init; `latest` a box updated in a layout effect, as `useVirtualizer`, so `onChange` stays fresh), `ref: el => (el ? log.connect(el) : undefined)` (React 19 ref cleanup), `state = useSyncExternalStore(log.subscribe, log.get, log.get)`.

- [ ] **Step 1: Write the failing tests.** `stickToBottom.test.ts`: port the whole `describe("createStickToBottom")` block of `$UT/rebuilt-blocks.test.ts` (lines 494–716, its `scroller` helper and all nine titles, among them `a key a field or a widget inside uses keeps following, and one for the scroller lets go` (4d5171e8), `content that pushes the end out of view while not following is unseen`, and the four prepend cases). `useStickToBottom.test.tsx`: `the hook's state follows the log and scrollToBottom follows again`. `events.test.ts`: `isEditing is true for inputs, textareas, selects and contenteditable`.
- [ ] **Step 2: Run** `npx rstest run src/behaviors/stickToBottom.test.ts src/react/useStickToBottom.test.tsx src/kernel/events.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** per R347. Story `Behaviors Lab/Primitives/StickToBottom`: a streaming log (an interval adding rows, cleared on unmount) with a "Jump to latest" `buttonRecipe` button shown while `!state.following`.
- [ ] **Step 4: Run all gates.** Expected: green.
- [ ] **Step 5: Commit** `refactor(behaviors): follow a growing log with stick-to-bottom`.

### Task 23: Docs, skill and the phase exit

**Files:**
- Modify: `$B/guides/text.md` (fuzzy, caret, `textFieldAdapter`, filter tokens), `$B/guides/compose-behaviors.md` (`createListbox` on a custom primitive), `$B/skills/wallarm-ui/references/patterns.md` (which list to pick: select, combobox, autocomplete, command, listbox; token input + trigger menu; stick-to-bottom), `$B/src/tests/skill.test.ts`, `$L/README.md` (an "Input family (agent toolkit phase 3)" section: the stories, the engine under four twins with the parity runs, the R342 §8-exit exception and its backlog rows), `.superpowers/sdd/2026-12-03-agent-toolkit-phase3-input-family/progress.md`, `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-recon/gaps/MATRIX.md`

**Interfaces:**
- Consumes: every export of Tasks 0–22.

- [ ] **Step 1: Write the failing test** in `skill.test.ts`: `patterns names every input-family primitive and its links resolve` — `patterns.md` mentions `combobox`, `autocomplete`, `tokenInput`, `triggerMenu`, `createListbox`, `createStickToBottom`, `agentCommands`; after `build`, every relative link in `patterns.md` resolves to an existing file under `packages/behaviors/docs/`, and the links include `docs/primitives/{combobox,autocomplete,tokenInput,triggerMenu}.md`, `docs/behaviors/{listbox,stickToBottom}.md` and the agent page that holds `agentCommands` (`docs/behaviors/agent.md`, or the page the docs build writes for `agent/commands.ts`).
- [ ] **Step 2: Run** `npx rstest run src/tests/skill.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write the guides and references** (snippets compile under R319; one `tsx` snippet per new guide section). Keep the header TSDoc first sentence of each new export short enough that `docs/llms.txt` stays ≤ 30 000 bytes (`render.test.ts` checks). Ledger backlog rows: each R331 item (C10, C15 history/files, C16, C17, C18, C25, select scroll arrows, `setAnchor`, "CodeEditor TextEditorAdapter (L1-21 remainder; DS CodeEditor untouched, lands at its twin)"), "R334 pipeline merge" (with R348's roving focus), "FilterInput twin on tokenInput + triggerMenu", "ChatInput `/` and `@` on triggerMenu", "multi-value and word operators in filter tokens" (R341), "stick-to-bottom row count for Chat" (R347). MATRIX rows: L1-19, L1-20, L1-34 (R347), L2-03 "done in phase 3"; L1-18 "partial (phase 3): unmounted items only in Listbox data mode and new primitives; see backlog R334 pipeline merge"; L1-21 "partial (phase 3): input, textarea and token adapters; see backlog CodeEditor TextEditorAdapter"; L2-04 "partial (phase 3): token input and filter tokens; see backlog FilterInput twin on tokenInput + triggerMenu"; L2-05 "partial (phase 3): trigger menu and agent commands; see backlog ChatInput `/` and `@` on triggerMenu and FilterInput twin".
- [ ] **Step 4: Run all gates**, plus `pnpm --filter @wallarm-org/mcp test:run` (after the behaviors build, the MCP behaviors test, which resolves the in-repo `packages/behaviors/dist/metadata/behaviors.json`, lists `combobox`, `autocomplete`, `tokenInput` and `triggerMenu` in `search_primitive`; the MCP bundle stays without a behaviors snapshot while behaviors is private, c062d983) and `git diff --stat <phase-start> -- packages/design-system/src/components packages/design-system/src/theme` (prints nothing). Expected: green, empty diff.
- [ ] **Step 5: Commit** `docs(behaviors): document the input family in the guides and the skill`.
