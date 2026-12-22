# Toolkit gap matrix: UI SDK (220c1a0) vs `@wallarm-org/behaviors` + DS

Merged from `gaps/{foundation-a,foundation-b,foundation-c,components,page-react,testing-tooling,critic}.md`, deduplicated.
Source keys: **fa** foundation-a, **fb** foundation-b, **fc** foundation-c, **co** components, **pr** page-react, **tt** testing-tooling, **cr** critic (`fb#K2` = row K2 in foundation-b).
Paths: `B/` = `packages/behaviors/src`, `DS/` = `packages/design-system/src/components`, `LAB/` = `packages/design-system/src/lab`, `U/` = uisdk clone.

**Priority.** P0: needed for the toolkit to be at least as good as UI SDK for agents. P1: makes us better than UI SDK, or blocks the Ark swap. P2: nice to have.
**Size.** S ≤ 1 day, M 1-3 days, L about a week or more.
**Known gaps** (only referenced, all P0, researched in `toolkit-recon/{bridge,docs-skill,recipes,publish-mcp}.md`):
- **K-bridge**: port `page/agent`, observe/registry, history/undo, guard, stage, watchers.
- **K-docs**: shipped docs/llms.txt and the skill.
- **K-recipes**: recipes export.
- **K-pub**: publishing behaviors.

Raw input counts (267 rows in 7 files): missing 92 · weaker 82 · parity 61 · better 32.
After dedupe: **94 matrix rows**: missing 50 · weaker 37 · mixed missing/weaker 2 · better-but-extend 5 · parity 0. Parity rows are dropped; they need no action.
By priority: **P0 23** (incl. X-16, +4 known gaps) · **P1 58** · **P2 13**. A further 16 items are skipped (see the skip list).

---

## Layer 1: behaviors and kernel (`B/kernel`, `B/behaviors`, `B/collections`, `B/text`, `B/date`, `B/number`)

| ID | Item (sources) | Ours today | Verdict | Pri | Size | After |
|---|---|---|---|---|---|---|
| L1-01 | **Change provenance.** Add `details.source` (`mouse/touch/pen/keyboard/virtual/programmatic/agent`), a shared reason→event map with a DEV check, `createCommit` (one entry per drag), `withSource`, and trusted marking (fb#K2, fb#K15, fc#2, tt#A3) | `B/kernel/createChange.ts` + `changeDetails.ts` carry `{reason,event,cancel}` only | weaker | P0 | M | L1-02 |
| L1-02 | Global **modality tracker**: `isFocusFromKeyboard`, `sourceOf`, SR virtual clicks (fb#K4) | per-primitive `:focus-visible` checks | weaker | P1 | S | — |
| L1-03 | **Generic controller.** `createController<Payload>()` with open/close/setValue/focus, a trigger outside its Root, row `payload`, and `open()` → `Promise<{reason,value}>`. Calls carry `reason: 'controller'\|'agent'` (fb#K6, co cross-cutting 1, pr#6, fc#15) | only `B/primitives/toast/toaster.ts` | missing | P0 | M | L1-01 |
| L1-04 | **Typed option schema** in `definePrimitive`: kinds (value/callback/action/id), `commits`, an `agent` surface, slot prop inheritance (`from`, `required`). Generate the MCP prop table from it (fb#K1) | `B/kernel/definePrimitive.ts` `options: string[]` | weaker | P0 | M-L | — |
| L1-05 | **Runtime accessible name in kernel** plus a DEV `checkName` that fails tests for unnamed controls. Includes the field-outside check: label without control, control without name (fc#34, fc#35, co field) | `B/testing/accessibleName.ts` exists only in `./testing` | missing | P0 | S | — |
| L1-06 | **Layer/overlay enumeration.** `activeLayers()`, `layerCount()`, `lastClosed()`, `subscribeLayers()`, plus a realm-global `createOverlays()` keyed by `Symbol.for('wallarm.overlays@1')` so it survives MF version groups. Entries carry `{type,owner,reason}` (fc#5, pr#1) | `B/behaviors/layers.ts` has a stack but no queries; no overlay registry | missing | P0 | S-M | — |
| L1-07 | **Presence settle.** Use `el.getAnimations()` (transitions count too), cap with a timeout, add `onOpenChangeComplete`, a `settled()` promise for the bridge, `keepMounted`, and `data-starting/ending-style` alongside `data-state` (fb#M1, pr#17) | `B/behaviors/presence.ts` listens for `animationend` only. A stuck animation never unmounts | weaker | P0 | S | — |
| L1-08 | **`writeValue` through the prototype setter** + `dispatchChange`, so agent fills fire React `onChange` (fb#F2) | private to `otpInputPrimitive.ts` | weaker | P0 | S | — |
| L1-09 | **Shortcut registry.** One listener, scoped by layers (page keys pause under a modal), `scope`, `when`, `inFields`, `list()` with an `owner` testid. A duplicate throws in DEV. Export `formatShortcut('mod+k')` and `ariaKeyshortcuts` (fc#8, fc#32, fc#33, pr#3, pr#5) | `B/behaviors/shortcut.ts` `bindShortcut` (one listener per call); 19 raw keydown listeners in DS; `Kbd` hardcodes ⌘ | weaker | P0 | M | L1-06 |
| L1-10 | **DEV checks.** `expectControlled` (value passed, never updated), `checkAria`/`warnMissing`, did-you-mean, stable `WDS-B0xx` codes, a 500-event history on `globalThis.__WDS__` (fb#K18) | `B/kernel/dev.ts` is a flag; `slotAttrs` checks exist | weaker; **done in phase 4** | P1 | M | L1-01 |
| L1-11 | **`runAction`.** A promise from a handler sets `aria-busy`/`data-pending`, blocks a second press, announces only after 1 s, and routes rejection to `onActionError` (fb#K5) | missing | missing; **done in phase 4** | P1 | S | L1-01 |
| L1-12 | **Form stack.** `watchFieldset`, `setValidity`/`claimInvalidFocus`, `reset` reason on every value primitive (asserted in `B/contract/adapterContract.ts`), native `validity`/`validationMessage` stored in field state. Fold the duplicated toggle glue in (fb#F1, fb#F4, pr#15, pr#16) | reset only in checkbox/radio; no `setCustomValidity`; fieldset tracking duplicated | weaker; **partial (phase 4)**: validity flags and `claimInvalidFocus` are not ported, since nothing reads them; InputOTP ignores a form reset, as DS | P1 | M | L1-08 |
| L1-13 | **Dismiss attempt**: `dismissible` + `onDismissAttempt(reason)`. Feeds the dirty-form guard and agent-close refusal (fc#17) | booleans `closeOnEscape`/`closeOnOutsidePress` | missing; **done in phase 4** | P1 | S | L1-06 |
| L1-14 | **Final-focus fallback chain** (trigger → previous → parent popup → next focusable) for every overlay. `opener: 'agent'` never moves the human's focus (pr#20) | `finalFocus` in dialog only | weaker; **done in phase 4** | P1 | S | — |
| L1-15 | **Findable disclosure.** `bindPanel` + `bindFindable` (`hidden="until-found"`, `beforematch`) in accordion, collapsible, tabs and tree groups, with a `find-in-page` reason and a checkPattern case (fa#14, fb#M2, co accordion/tabs/collapsible) | rows only (`B/behaviors/findableRows.ts`) | weaker; **partial (phase 4)**: accordion and tabs; left: tree groups, a collapsible primitive and the checkPattern case | P1 | S-M | — |
| L1-16 | **`isComposing(event)`** with the keyCode-229 Safari case, a lint/grep ban on bare `.isComposing`, and an IME case in checkPattern (fb#K14, fc#38) | bare checks in 7 places; only otp checks 229 | weaker | P1 | S | — |
| L1-17 | **Live attrs + keyed fanout.** Highlight/selected attrs written via subscribe; `select(key)` subscriptions; a perf budget at N=1000 (fb#K8) | every part recomputes + `JSON.stringify` per change (`B/react/createParts.tsx:231`) | weaker; **partial (phase 4)**: parts skip changes they do not read (`reads`); left: the same for parts inside an item and for groups, and the sleep kernel (R361) | P1 | M | — |
| L1-18 | **One index-based listbox engine** under Listbox/Select/Menu/Command, working with unmounted (virtual) items (fb#L1) | 4 separate engines; `selectPrimitive.ts` is 73K | weaker; **partial (phase 3)**: unmounted items only in Listbox data mode and new primitives; see backlog R334 pipeline merge | P0 | L | — |
| L1-19 | **List a11y extras**: `announceResults`, match-mark part, Select-all part (per group, filtered), `itemIcon` slot skipped by typeahead (fb#L3, fb#L4, fb#L5) | `selection.selectAll` only | weaker; **done in phase 3** | P1 | S-M | L1-18 |
| L1-20 | **Fuzzy ranking**: `fuzzyScore`/`fuzzyFilter` with weighted fields (label, keywords, path) on `foldText` + `pathSearch` (fc#36) | `B/text/match.ts` highlight-only fuzzy | weaker; **done in phase 3** | P1 | S | — |
| L1-21 | **Caret + text-editor adapters.** `caretRect`, `textDiff`, `textFieldAdapter` with an undoable replace (keeps Cmd+Z), and `TextEditorAdapter` for input/textarea/token/CodeEditor (fc#39, fc#40) | missing | missing; **partial (phase 3)**: input, textarea and token adapters; see backlog CodeEditor TextEditorAdapter | P0 | M | — |
| L1-22 | **Storage → preference → color scheme.** `createLocalStorage(id,{parse})` with mandatory parse, try/catch, cross-tab sync, TTL/versioned keys. `createPreference` mirrors to `data-*` with a pre-hydration script. `createColorScheme` is system/light/dark and realm-global (fc#24, fc#25, fc#27, pr#25) | raw `localStorage` + `as Theme` cast in `DS/ThemeProvider` | missing | P1 | M | — |
| L1-23 | **Popup presets as data** (dialog, alertDialog, drawer, menu, select, combobox, tooltip…) + `bindLayer(el,onDismiss)` sugar (fc#16, fc#6) | `LayerPreset` of 3 values; `pushLayer` needs full options | weaker | P1 | S | — |
| L1-24 | **Reorder stack**: `createReorder` + `draft-move` + `auto-scroll` + `drag-preview`, with `reorderMessage` and a dnd-kit keyboard parity test (fa#16, fa#19) | `@dnd-kit/*` in DS Table | missing | P1 | L | — |
| L1-25 | Tree-reorder + transfer lists, on the L1-24 core (fa#17, fa#18) | missing | missing | P2 | M | L1-24 |
| L1-26 | **Grid focus** (`byCell`, by index, virtualizer-ready), shared by Calendar and the lab Table (fa#22) | Calendar-only grid moves | missing; **done in phase 4** | P1 | M | — |
| L1-27 | **Focus utils**: `fieldKeepsKey` in roving focus (a search inside a Toolbar keeps its caret keys) + one exported `pressKeepsFocus` (fa#23, fa#25, co toolbar) | two drifting copies; no field handling | weaker | P1 | S | — |
| L1-28 | **Number module**: shared `steps` (snap/wrap/scrub), one `stepFromKey`, **log/custom scales** (1-1 000 000 RPS), `formatNumberRange`/`ToParts`, and compact notation replacing `abbreviateNumber` (fb#N1-N4) | slider/numberInput subsets | weaker | P1 | M | — |
| L1-29 | **Gauge helpers**: progressbar + meter ARIA, locale formatting (fb#G1) | hand-written in `LAB/Progress`, no meter | weaker | P1 | S | — |
| L1-30 | **Color module**: parse/convert (oklch, p3), `toGamut`, `mixColor`, `contrastRatio`. AnimatedBackground moves onto it (fa#1) | ad-hoc 1.4K parser | missing | P1 | M | — |
| L1-31 | **Preview session**: `preview ?? value`, scrub, Enter keeps, Escape restores. The contract for "agent proposes, human commits" (fa#7) | missing | missing; **done in phase 4** | P1 | S-M | — |
| L1-32 | **Hold + repeat**: `bindHold` (hold to confirm, long press) + a key path and `onEnd` (one commit) in `holdToRepeat` (fa#3, fa#4) | `B/behaviors/repeat.ts` pointer-only | missing | P1 | S | — |
| L1-33 | **Input hints** by kind, plus Wallarm kinds `ip`, `cidr`, `domain`, `url`, `regex`, `header`, `api-token` (fb#F6) | ad hoc per primitive | missing; **done in phase 4** | P1 | S | — |
| L1-34 | **Stick-to-bottom** (follow a growing log, "behind by N") for DS Chat and log viewers (fb#L7) | missing | missing; **done in phase 3** (R347) | P1 | S | — |
| L1-35 | **Inline edit** (F2/Enter, Escape restores, focus return) (fb#L6) | missing | missing | P1 | S | — |
| L1-36 | **CSP guarantee**: export `setStyle`; a test that `B/` never injects `<style>`/`adoptedStyleSheets`; document it (fc#13, pr#26) | holds in practice, untested | weaker | P1 | S | — |
| L1-37 | Date: move the date-fns-free relative/instant formatting from `LAB/lib/formatDateTime.ts` into `B/date` (fa#13) | lab-only | better, extend | P1 | S | — |
| L1-38 | Platform: export `isBrowser/isIOS/isRTL`, logical `start/end` sides, `prefersReducedMotion`, shadow-aware `composedContains` (fc#3, fc#9, fc#10, fc#12) | private/ad hoc | weaker | P2 | S | — |
| L1-39 | Kernel hygiene: `mounted(slot)` idrefs, a document-order parts registry, `asleep` instances for table tooltips (fb#K9-K11) | hand-written per primitive | weaker | P2 | M | — |
| L1-40 | Utility backlog: files `dragStatus`/`formatFileSize`/`relativePath` (fb#F7), `bindIndicator` (fc#31), hover intent + HoverCard safe area (fc#18), `pointerKind` (fc#26), input history (fc#41), crop circle/File (fb#I1) | partial | weaker; **partial (phase 4)**: input history, file helpers and `bindIndicator`; left: dropped folders, hover intent and the HoverCard safe area, `pointerKind`, crop circle/File | P2 | S each | — |
| L1-41 | Large P2: `createSpans` time-range brush that knows zones (fa#8), cell-range + TSV copy through column formatters (fc#30), 2D `createArea` (fa#2) | missing | missing; **partial (phase 4)**: grid focus and cell ranges; left: `createSpans`, 2D `createArea`, TSV through column formatters | P2 | L each | — |

## Layer 2: headless UI (`@wallarm-org/behaviors/react`, `B/primitives`)

| ID | Item (sources) | Ours today | Verdict | Pri | Size | After |
|---|---|---|---|---|---|---|
| L2-01 | **Public `usePart(handle, slot, props, tag)` + `useNearest`** so an agent can put one slot on its own element. DEV check that the rendered role/ARIA matches the slot role (pr#10) | `usePart` internal to `B/react/createParts.tsx` | weaker | P0 | S | — |
| L2-02 | **Data-driven lists**: `ListData`/`MenuData` + `ListItems`, `items` on Select/DropdownMenu/Command, a DEV schema check, and JSON Schema in the MCP (pr#13) | JSX only | missing | P0 | M | — |
| L2-03 | **Combobox primitive** with an autocomplete mode (`freeText`, inline completion), virtualized and tree/cascade-capable via `selectLevels` (co combobox/autocomplete, fb#L2) | missing; DS uses Ark | missing; **done in phase 3** | P0 | L | L1-18 |
| L2-04 | **Token input** with typed tokens `{field,op,value}`, paste parsing `field:value`, per-kind validation; the base for FilterInput (co token-input) | FilterInput hand-builds chips | missing; **partial (phase 3)**: token input and filter tokens; see backlog FilterInput twin on tokenInput + triggerMenu | P0 | L | L2-03, L1-21 |
| L2-05 | **Trigger menu** (`/`, `@`) for ChatInput/FilterInput. Items come from the agent tool registry, filtered by permissions (co trigger-menu) | missing | missing; **partial (phase 3)**: trigger menu and agent commands; see backlog ChatInput `/` and `@` on triggerMenu and FilterInput twin | P0 | L | L1-21 |
| L2-06 | **Awaitable confirm.** Alert-dialog controller + lab `OverlayHost` + `useConfirm({tone})` → `Promise`, one shared dialog with a row payload, `requiresHuman` flag (co dialog, pr#2, fc#15) | declarative Dialog only | missing | P0 | M | L1-03, L1-06 |
| L2-07 | `useShortcut` / `useShortcutHint` (hydration-safe), `shortcut` option on triggers/menu items, shortcut slot (pr#4, pr#5) | missing | missing | P1 | S | L1-09 |
| L2-08 | **Text field primitive**: Clear part, `data-filled`, value controller used by the bridge `fill` (fb#F3, co input) | lab Input is plain DOM | missing; **partial (phase 4)**: clearing, undoable text and validity on `nativeField`; left: a text field primitive with a Clear part and `data-filled` | P1 | S-M | L1-08 |
| L2-09 | **Button primitive + helper**: `focusableWhenDisabled`, `loading` via runAction, `opensElsewhere` (Ctrl/middle-click) (fc#2, co button) | DS Button hand-written | missing | P1 | S | L1-11 |
| L2-10 | **Password input**: re-hide on submit/reset/page-hide, optional hide on blur, value redacted from the snapshot (co password-input) | `LAB/PasswordInput` on useField | missing; **partial (phase 4)**: `hideOnLeave` and redaction; left: the lab PasswordInput takes it at the swap (parity) | P1 | S | — |
| L2-11 | **Date picker** composition (calendar + dateRangeInput + popover + Wallarm presets); the last Ark date dependency (co date-picker) | Ark in FilterInput | missing | P1 | M | — |
| L2-12 | **Resizable primitive** (group/panel/handle, `role=separator`, storage). NavPanel and Drawer handles move onto it; drop `react-resizable-panels` (co resizable, fa#6) | third-party + 3 ad-hoc handles | missing | P1 | M | L1-22 |
| L2-13 | **Navigation model** keyed by NavConfig (RemoteShell); no mega-menu (co navigation-menu) | hand-written NavPanel | missing | P1 | M | — |
| L2-14 | **Gauge primitive** (progress + meter), segmented-control recipe over radioGroup, tabs indicator as CSS vars (co progress/meter/segmented/tabs, fc#31) | Ark `progress`/`segment-group` | missing; **partial (phase 4)**: `bindIndicator` and the segmented-control recipe; left: the gauge primitive (progress and meter) | P1 | S | L1-29 |
| L2-15 | Toast `promise()` (loading → success/error), swipe, link to a history entry for undo (co toast) | pause + hotkey | weaker | P1 | S | — |
| L2-16 | Portal container inheritance (nested popups follow the parent container); Activity-hidden tree hides portaled open content (pr#19) | `Portal` takes an explicit container | weaker | P1 | S | — |
| L2-17 | `"use client"` banner on `./react` + a renderToString→hydrate-without-mismatch contract case for every primitive (pr#24) | ad-hoc in ~10 tests | weaker | P1 | S | — |
| L2-18 | Concurrency contract cases: a discarded transition leaves no store write; a Suspense-hidden subtree disconnects (pr#27) | StrictMode/Activity only | weaker | P2 | S | — |
| L2-19 | Backlog: `learnLabels` first-paint label (pr#12), single toggle, Drawer primitive + swipe, Collapsible parts, Timeline, Waterfall (agent traces), exported match helpers (pr#29), object item values (pr#11) | — | missing/weaker | P2 | S-M | — |

## Layer 3: DS components and recipes

| ID | Item (sources) | Ours today | Verdict | Pri | Size | After |
|---|---|---|---|---|---|---|
| L3-01 | **Generated part reference.** Each slot's `data-*` states and CSS vars (`--reference-width`, `--height`…) are dumped from `slotAttrs` into metadata → MCP `get_component`. A test fails when emitted attrs drift from it (cr#A7, pr#8) | MCP has props/variants/tokens only | missing | P0 | M | K-recipes |
| L3-02 | **DS wiring** of L1/L2: `<Kbd shortcut>` per platform, Menu/Tooltip `shortcut` prop, async Button `loading`, FieldError with native + localized messages, Drawer/Dialog `dirty` guard | — | missing | P1 | M | L1-09, L1-11, L1-12, L1-13 |
| L3-03 | ThemeProvider on the preference store: `'system'`, validated value, cross-tab, no flash, one store per realm (fc#24) | flash + unchecked cast | weaker | P1 | S | L1-22 |
| L3-04 | **Lab Recipes compositions** (attack event log, rule table with cell-range, incident timeline, filter builder) that double as MCP `get_example` (cr#A6) | Canvas examples only | weaker; **done in phase 4** | P1 | M | L1-34, L2-04 |
| L3-05 | **Swap blockers tracker**: dnd-kit (L1-24), react-resizable-panels (L2-12), Ark date-picker (L2-11), segment-group/progress (L2-14), fieldset (L1-12) (co cross-cutting 5) | — | missing | P1 | — | listed |
| L3-06 | **Twins in real browsers**: reuse each DS `*.e2e.ts` on the lab story (same testids) + screenshots per twin (tt#C1, cr#B1) | 0 lab e2e | weaker; **partial (phase 4)**: see backlog real-browser rerun of the DS specs and screenshots per twin | P1 | M | — |
| L3-07 | **Token contrast regression test** over `semantic.css` pairs, light and dark (fa#1) | missing | missing | P1 | S | L1-30 |
| L3-08 | Analytics gate in `LAB/conventions.test.ts`: every interactive twin has a forwarding test or `ANALYTICS_GAPS.md` (cr#B2) | 12/46 dirs | better, extend | P1 | S | — |
| L3-09 | Recipes: ConfirmHoldButton, TransferList, time-range brush (fa#3, fa#18, fa#8) | — | missing | P2 | S-M | L1-32, L1-25 |
| L3-10 | Code Connect for twins at swap (cr#B3) | 105 DS files | better, extend | P2 | S | — |

## Layer 4: agent layer

| ID | Item (sources) | Ours today | Verdict | Pri | Size | After |
|---|---|---|---|---|---|---|
| K | **K-bridge, K-docs, K-recipes, K-pub** (known) | — | missing | P0 | L | L1-01, L1-04, L1-06 |
| L4-01 | **`pnpm check:component <path>` + MCP tool.** Runs checkPattern, checkServer, checkDirection, axe, compiler:audit, the conventions scan and testid/metrics checks, and returns one report so an agent verifies its own component. UI SDK has nothing like it (tt#D4) | missing on both sides | missing | P0 | M | X-01, X-05, X-06 |
| L4-02 | **Agent provenance end to end**: `source:'agent'` in changes, controllers, analytics events and history; agent acts announced politely; agent-opened popups don't steal focus (fc#1, cr#B2, pr#20) | — | missing | P0 | S | K-bridge, L1-01 |
| L4-03 | **Human-only gates in the guard**: `requiresHuman` confirms, `requires:'hold'`, password redaction, refusal of agent-initiated dismiss (fa#3, pr#2, co password, fc#17) | — | missing | P1 | S | K-bridge, L2-06, L1-32, L2-10 |
| L4-04 | **Agent discovery via MCP**: app shortcuts `list()`, popup presets, behaviors API surface, `get_component_guarantees` from test titles, `check_contrast(fg,bg)` resolving tokens, compiler rules (tt#C8, tt#B9, fa#1, pr#28) | DS props/tokens/examples only | missing; **partial (phase 4)**: popup presets wait for L1-23 | P1 | M | L1-09, L1-23, X-09 |
| L4-05 | Reuse gen-ui `checkNodes`/`GuardedView` validation for agent-built components (tokens/recipes only, no raw colors) and route gen-ui actions through the guard (cr#B5) | `packages/gen-ui` guarded catalogs | better, extend; **done in phase 4** | P1 | M | K-bridge |
| L4-06 | `skills.sh.json` manifest; the skill also wires `@wallarm-org/mcp` in one step (cr#A8) | — | missing | P1 | S | K-docs |
| L4-07 | Testids as stable element refs in the snapshot (fallback after role+name) (pr#23) | testid cascade exists | better, extend | P1 | S | K-bridge |
| L4-08 | Agent-driven preview session (agent sets preview, human commits, one history entry) (fa#7) | — | missing; **done in phase 4** | P2 | S | L1-31, K-bridge |

## Cross-cutting: tooling, testing, packaging

| ID | Item (sources) | Ours today | Verdict | Pri | Size | After |
|---|---|---|---|---|---|---|
| X-01 | **Layer import gate** `layers.test.ts` on the `arkReach` walker: kernel ← behaviors/collections/text/date ← `*Primitive.ts` ← react ← lab. Shrink-only allowlist with reasons. Fixes `B/behaviors/resize.ts:7` → `primitives/slider/sliderValues` and the React files living in `primitives/` (tt#B2, fb#B3) | none; one violation today | missing | P0 | S | — |
| X-02 | **Coverage matrix** `coverage.test.ts`: every primitive/twin has checkPattern, checkServer, checkDirection (horizontal), lookParity, a story, e2e, metrics and testid tests, with shrink-only exemptions (tt#B7) | none | missing | P0 | M | X-05 |
| X-03 | **Packed-consumer typecheck** (pack, strict scratch app, bundler + node16, React 18/19 types, every `exports` key) + publish manifest check; `types`→`src` in the repo, `sideEffects:false` (tt#B8, cr#A10) | `checkPublicTypes.ts` (better on leaks), no pack test | weaker | P0 | M | gates K-pub |
| X-04 | **Framework-free testing kit**: `mount` + markup/schema + input `click/type/drag/hover` with trusted marking and an `agent` source. Doubles as the bridge test double (tt#A3-A5) | React-only tests; `input.ts` has keys/settle only | missing | P1 | M | L1-01, L1-04 |
| X-05 | `checkServer` + `checkDirection` as table-driven tests over all primitives; Storybook `dir` toolbar (tt#A6, tt#A7, tt#D1) | ad hoc | weaker | P1 | M | X-04 |
| X-06 | **Real-browser a11y**: axe + ARIA snapshot (twin must equal its Ark counterpart), checkPattern in Playwright (tt#C2, tt#A1) | no axe anywhere | missing; **done in phase 4** | P1 | M | — |
| X-07 | **Scheduled suites**: nightly/weekly workflows with WebKit + Firefox interaction/a11y projects, portal-container matrix reruns, a red-run reporter to Jira WDS (cr#A1-A3) | Chromium, per push only | missing | P1 | M | X-06 |
| X-08 | **Conventions scan** extended: public JSDoc, name-only docs, naming (`create*/bind*/is*`), named-api interfaces, enforced `@stable/@experimental` tied to `require-migration` (tt#B1, tt#B3) | `LAB/conventions.test.ts` (4 rules) | weaker | P1 | M | — |
| X-09 | Behaviors API report + metadata generation for behaviors entries (tt#B9) | DS only | weaker | P1 | M | X-03 |
| X-10 | **Size budgets** per entry/subpath, with a twin-vs-Ark diff in the job summary (tt#B10) | none | missing; **done in phase 4** | P1 | M | — |
| X-11 | **Leak checks**: open/close/mount ×200 leaves no listeners, frames or observers, for every overlay twin (tt#B12) | none | missing; **done in phase 4** | P1 | S | — |
| X-12 | Story smoke test over `index.json`: no `console.error`, every public prop covered (tt#C7) | Storybook build only | weaker; **partial (phase 4)**: every lab story renders in rstest with no `console.error`; left: the DS stories, and a check that every public prop has one | P1 | S | — |
| X-13 | Render/notify count budgets with a `why` per budget (tt#B11, fb#K8) | compiler audit only | missing; **partial (phase 4)**: an arrow key in a list recomputes 4 items at most (`updateBudget.test.tsx`); left: the other render and notify budgets | P2 | M | L1-17 |
| X-14 | Knowledge: `packages/behaviors/PITFALLS.md` with linked regression tests; kernel expert `knowledge/decisions.md` read by `/review-pr` (cr#A4, cr#A5) | specs + MIGRATION ledger | weaker | P2 | S | — |
| X-15 | DX backlog: affected-specs runner (tt#B13, M), per-worktree port hash (tt#B14), tsgo trial (tt#B17), Biome braces + `separatedType` (tt#B4, tt#B5), `oracle()` helper (cr#B6), dedupe `typeEquals` + move shims to `B/testing` (tt#A12, tt#A13), lab gate in the PR hook (cr#B7), SR phrase logs (tt#C3), SSR browser project (tt#C4) | — | missing/weaker | P2 | S-M | — |
| X-16 | Docs tutorials: define/compose/build-a-component ending in checkPattern + testid + metrics; platform/storage/text/number/testing/forms/controllers pages (fb#D1-D4, fc#42, pr#30, tt#A8) | internal notes only | missing | P0 (part of K-docs) | M | K-docs |

## Skipped on purpose (YAGNI, revisit on demand)

swipe-actions, sheets + theme-color + `measureViewportEarly`, scroll-picker, carousel, color-picker (until L1-41 area), menubar, rating, separator primitive, motion `sector`, `render` prop and state-function className, injected CSS layer, `keepFocus`, an own positioning engine (floating-ui stays), top-layer rendering, web-component bits (`form-internals`, `modal-attribute`, custom-elements json).

## Where we are already better (keep the lead)

- **Testing kit**: `checkPattern` adds spinbutton, tooltip, toggle-group, an `Act` hook and named `STRICTER_THAN_APG` rules; `B/contract/adapterContract.ts` is one suite every adapter must pass; `LAB/testing/lookParity.tsx` checks twins against Ark; the `noArk` import gate.
- **Kernel strictness**: `slotAttrs` throws in DEV on `data-slot/testid/analytics`; `RoleFocus` makes a missing focus rule a type error; `partId` encoding can't collide; `mergeProps` ownership rules + a DEV throw on a consumer `id`.
- **React adapter**: compiled by React Compiler with `compiler:audit` gating CI, versus hand-memoized UI SDK; test-id cascade; standalone `useVirtualizer`.
- **Behaviors/primitives**: dates (zones, presets, `noLocalMidnight` guard), roving focus data mode, Select levels (tree/cascade), DateRangeInput, lazy/virtual Tree, Canvas primitive + `edgePath`, Tour, Stepper, `pathSearch`, locale number parse/format.
- **DS/process**: 128 screenshot-regression e2e files, the metrics/analytics contract + `/metrics-audit`, 105 Code Connect files, `packages/migrator` + `require-migration` + `lab/MIGRATION.md`, gen-ui guarded catalogs, oracle tests for dependency-free replacements, and enforced (not advisory) agent hooks.

## Proposed phase order

0. **Guardrails, ~1 week.** X-01, X-08 (stability part), L1-05, L1-16, X-03 (before K-pub). Cheap, and they stop drift while everything else lands.
1. **Agent kernel.** L1-02 → L1-01 → L1-04 → L1-06 → L1-07 → L1-08 → L1-03 → L1-10, then **K-bridge** on top.
2. **Agent-ready headless.** L2-01, L2-02, L1-09 + L2-07, L2-06, L3-01, L4-02, X-04 → X-05 → X-02 → L4-01, together with **K-docs/K-recipes** (X-16, L4-06).
3. **Input family.** L1-18 → L2-03 → L1-21 → L2-04 + L2-05; L1-19, L1-20, L1-34 (Chat).
4. **Swap and "better".** L1-12, L1-13, L1-14, L1-15, L1-22 → L3-03, L1-24, L1-26, L2-08..L2-17, L3-02..L3-08, L4-03..L4-07, X-06, X-07, X-09..X-12.
5. **P2 backlog** as needed.
