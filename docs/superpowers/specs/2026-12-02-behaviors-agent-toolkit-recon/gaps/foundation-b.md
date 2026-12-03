# Gaps: foundation-b (kernel, forms, gauge, image, lists, motion, number + their docs)

Read-only recon. UI SDK = `uisdk/packages/core/src/foundation/<area>` at 220c1a0 (`$U`); ours =
`packages/behaviors/src` (`$B`) and `packages/design-system/src/lab` (`$L`). Sizes are bytes.
Already-known gaps are only referenced: **[K-agent]** agent bridge (page/agent, observe/registry,
history, guard, stage), **[K-docs]** shipped docs/llms.txt + skill, **[K-recipes]** recipes export,
**[K-pub]** publishing behaviors.

Verdict counts (54 rows): **missing 17 · weaker 24 · parity 9 · we're better 4**.

Layers: L1 behaviors, L2 headless parts, L3 DS components, L4 agent layer.

## Kernel (`$U/kernel`, 222 KB vs `$B/kernel`, 20 KB)

| # | UI SDK item | Ours | Verdict | Why it matters (layers) | Proposal (≥ parity, aim better) |
|---|---|---|---|---|---|
| K1 | `primitive.ts` 19.4K + `primitive-types.ts` 24K: `definePrimitive` with typed option **schema** (`PropSchema`, `schemaOf`, kinds string/number/list/value/callback/action/id/key), `features`/`use()`, `asleep`, `label`, `commits`, `agent` surface, part props inherited from an enclosing part (`from: "item"`, `required: true` throws outside parent) | `$B/kernel/definePrimitive.ts` 6.2K: `options: string[]`, `slotProps` typing only | weaker | Schema is what L4 (agent snapshot, option discovery) and MCP prop docs read; item-scope inheritance is the README "Item scope" hand-written row (`$L/README.md` → "Hand-written instead of a behavior") | Turn `options` into a typed schema (`{ value: 'number', onValueChange: 'callback' }`) usable by MCP + agent; add `commits`, `agent`, and slot prop inheritance (`from`) + `required` with a dev error naming the parent. Better: generate the MCP component prop table from the schema so docs never drift |
| K2 | `change.ts` 5.8K + `details.ts` 15.9K + `input-source.ts` 4.9K: shared typed **reason vocabulary** (reason narrows `event` type), `details.source` (`mouse`/`touch`/`pen`/`keyboard`/`virtual`/`programmatic`/`agent`), `withSource`, `createCommit` / `on<Key>Commit`, `log`/debug | `$B/kernel/createChange.ts` 2.5K + `changeDetails.ts` 0.5K: `{reason, event, cancel, canceled}`, per-primitive reason unions | weaker | L4: a change made by an agent must say so (`source: 'agent'`) — for Wallarm (security product) that is an audit requirement, not a nicety; commits needed so observe/history report one entry per drag | Add `source` to `ChangeDetails`, a shared `ReasonMap` (reason → event type) with DEV check that event matches reason, and `createCommit`. Better: make `source` mandatory in the agent bridge path [K-agent] and log it to the DS audit hook |
| K3 | `details.ts` `DismissReason`, `DismissAttemptDetails`, `isDismissal` | `$B/behaviors/layers.ts` `DismissReason` | parity | L2 overlays | none |
| K4 | `modality.ts` 8.8K: one global tracker — `trackModality`, `isFocusFromKeyboard`, `sourceOf(event)`, `moveFocus`, `restoreFocus`; handles window refocus, SR virtual clicks, Enter/Space→click | per-primitive `el.matches(':focus-visible')` (`checkbox/checkboxPrimitive.ts:177`, `radioGroup`), `focusVisible` in `focusTrap`/`dialogPrimitive.ts:292` | weaker | README lists it as hand-written ("Hover / press / focus-visible tracking"); feeds K2 `source` | Port as `$B/behaviors/modality.ts`, make `data-focus-visible` and `details.source` read it. Better: expose `modality` in the agent snapshot so an agent knows whether the human is on keyboard |
| K5 | `action.ts` 4.8K: `runAction` — handler returning a Promise puts the part in pending (`aria-busy`, `data-pending`, blocks re-press), announces "Loading" only after 1 s; `popupResult` | MISSING | missing | L3 Button/Dialog confirm/Toast action are async everywhere in Wallarm (save rule, delete, apply filter); L4 agent awaits the same promise | Add `runAction` to kernel; DS Button/`DialogClose`/Toast action accept `onClick: () => Promise` → automatic `loading`. Better: on rejection, route to an optional `onActionError` (toast) instead of swallowing |
| K6 | `controller.ts` 5.8K: `createController` — imperative controller attached to an instance by symbol (`await confirm()`), `isControllerAttached` | only `$B/primitives/toast/toaster.ts` (toasts) | missing | L3 confirmation dialogs; L4 the agent bridge can drive a controller instead of synthetic clicks | Generic `createController` + `confirmDialog()` in DS. Better: typed result union (`'confirm'|'cancel'|'dismiss'`) |
| K7 | `undo-stack.ts` 3.5K: grouped undo (typing merges until pause/word/kind change), limit, injectable clock | MISSING | missing | L4 history/undo — **[K-agent]** | reference [K-agent]; also reuse for text fields (F3) |
| K8 | `store.ts` 12.6K + `live.ts` 11.2K + `selects.ts` 10.5K: held/followed/viewed state, `renders` counter, **`live` attrs** written straight to the DOM without a render, keyed **fanout** (a highlight change reaches only the 2 items it moves between) | `$B/kernel/store.ts` 0.7K; every part recomputes attrs + `JSON.stringify` on every store change (`$B/react/createParts.tsx:231-236`) | weaker | O(parts) work per change: a 1 000-option Select/Tree (Wallarm API inventory, endpoint lists) pays it per arrow key | Add slot `live()` attrs (data-highlighted, aria-selected) written via subscribe, and a keyed `select(key, partKey)` subscription. Better: a rstest perf budget (N=1 000 items, highlight move < X ms) in CI — UI SDK has no such guard |
| K9 | `keep.ts` 5.3K lifecycle record + `asleep` instances (api/`bind` wait for first event) | `connect`/`disconnect` (Activity/StrictMode safe) in `definePrimitive.ts`; no asleep | weaker | L3 tables render hundreds of `OverflowTooltip`/Tooltip/HoverCard; each binds eagerly | Add `asleep(options)` to config; use for tooltip, hoverCard, OverflowTooltip |
| K10 | `bound-keys.ts` 3.6K: `flagWhileBound`/`keyWhileBound` — idrefs (`aria-labelledby/-describedby`) point only at mounted parts, batched per microtask | hand-written `described`/`labelled` flags in `dialogPrimitive.ts:50`, `fieldPrimitive.ts:26`, checkbox, radioGroup, listbox | weaker | README row "Lists of mounted parts … so idrefs never dangle" | Kernel helper `mounted(slot)` / `mountedKeys(slot)`; delete the per-primitive copies |
| K11 | `elements.ts` + `order.ts` 5.8K: `elements(ctx, slot)` bound parts in document order; one subtree walk for long lists instead of O(n log n) `compareDocumentPosition` | ad hoc sorts in tree, menu, select, command, dateInput, segmentBinding, focusTrap | weaker | Duplication; perf for long lists (L2) | Port `inDocumentOrder` + a parts registry in the kernel (also README row "mounted-parts registry" for tree) |
| K12 | `derive.ts` 4.6K (`deriveState`, `deriveFromOptions`) | `sync(options, stored)` in `PrimitiveConfig` | parity | React-only adapter needs no follow pass | none |
| K13 | `draft.ts` `settleDraft` (no flicker between drop and controlled value) | draft types in `move`/`resize`/`connect`/`lasso` | parity | L1 drag | add one controlled-drop flicker test if missing |
| K14 | `events.ts` 1.5K: `on()`, **`isComposing`** (also keyCode 229 — Safari ends IME with `isComposing=false`), `selectEvent` | bare `event.isComposing` in `command:157`, `select:1272`, `shortcut.ts:114`, `layers.ts:290`, `rovingFocus.ts:434`, `treeNavigation.ts:99`, `numberInput`; only `otpInput:319` checks 229 | weaker | Real bug class: Safari + CJK IME, Enter confirming a candidate runs a command / Escape closes a layer | One `isComposing(event)` in kernel; Biome/grep check forbidding bare `.isComposing` |
| K15 | `trusted.ts` `trusted`/`trustSent` (testing kit can mark its events trusted) | `isTrusted` read directly in `tooltipPrimitive.ts` | weaker | Tests can't exercise trusted-only paths; L4 agent events are untrusted by design | Port; agent bridge marks its own events so guards can tell agent from script |
| K16 | `attrs.ts` `openAttrs`/`checkedAttrs`/`idPart` | `data-state` (DS/Ark convention, 181 uses) + `$B/kernel/ids.ts` `partId` (collision-safe `_`→`_5F` encoding) + root `ids` override per slot | we're better | L3 stays on DS selectors; ids are overridable and never collide | none |
| K17 | `inline-style.ts` `css()` | `Attrs.style` object | parity | – | none |
| K18 | `dev.ts` 22.8K + `dev-stub.ts`: devtools hook (`__UI_SDK__`, 500-event history), `checkRoles`/`checkAria` (required ARIA per role), `checkFocus`, `warnMissing` (required parts), **`expectControlled`** (controlled value never echoed back), `checkEvent`, `checkPrevented`, did-you-mean (`distance`), `exposeShortcuts` | `$B/kernel/dev.ts` 0.7K (flag), `slotAttrs.ts` checks, `warnUncontrolled` | weaker | "Passed `value` but never updates it" is the #1 consumer bug; a devtools history is what L4 observe and a Storybook panel would read | Port checkAria/warnMissing/expectControlled/did-you-mean behind `DEV`. Better: stable codes (`WDS-B0xx`) linking to docs/MCP, and expose history on `globalThis.__WDS__` for the agent bridge [K-agent] |
| K19 | `watchers.ts` 3.2K (registry every instance joins; observe/agent) | MISSING | missing | L4 | reference [K-agent] |
| B1 | – (no equivalent) | `slotAttrs.ts`: DEV throws if a slot emits `data-slot`, `data-testid` or `data-analytics-*` | we're better | Enforces the metrics/test-id contract at kernel level (L3) | keep; add same check to any `live()` attrs (K8) |
| B2 | role/focus checked at runtime only (`checkRoles`) | `RoleFocus` type: a focusable role without `focus` is a **type error** (`$B/kernel/types.ts`) | we're better | Catches it at author time, incl. agent-written primitives (L4) | keep |
| B3 | `import-layers` folder check | `$B/contract/adapterContract.ts` (adapter suite), `scripts/checkPublicTypes.ts` (no Ark/Zag/React leak in root entry), `scripts/compilerAudit.ts` | we're better | L1/L2 publish hygiene [K-pub] | add an import-layer rule (kernel ← behaviors ← primitives ← react) to checkPublicTypes |

## Forms (`$U/forms`, 64 KB)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| F1 | `form.ts` 18.3K: `bindHiddenInput`, `watchFieldsets`/`watchFormDisabled`, **`claimInvalidFocus`** (first invalid control of a submit gets focus), **`setComponentValidity`** + `onValidityChange` + `valueMissingMessage` (component-level invalid → native constraint validation), `submitImplicitly`, `dispatchChange`, `labelsOf`/`nameFromLabels` | hidden-input parts per primitive (parity); fieldset tracking duplicated (`numberInputPrimitive.ts:242`, `selectPrimitive.ts:1338`); no `setCustomValidity` anywhere; no invalid-focus claim | weaker | A DateInput with "31.02" or NumberInput out of range is invisible to `form.checkValidity()`/`:invalid`; L4 agent `act` needs to know a form is invalid | `$B/behaviors/form.ts`: `watchFieldset`, `afterReset`, `setValidity`, `claimInvalidFocus`, `dispatchChange`. Better: the DS Field shows the control's `validationMessage` in `FieldError` automatically |
| F2 | `value.ts` 4.6K: `writeValue` through the prototype setter (keeps React's tracker so `onChange` fires), `watchValue`, `afterReset` | prototype setter only inside `otpInputPrimitive.ts` | weaker | L4: agent typing into a React input must go through this, else `onChange` never fires | Port to kernel; agent bridge `act('fill')` uses it |
| F3 | `text-field.ts` 7.3K: text-field reasons, Clear part (`clear-press`), `focusFromSurroundings`, filled state | lab `Input`/`Textarea` are plain DOM (only `useMergedRef`) | missing | L2 Input/Textarea/PasswordInput/SearchInput clear (README row "SearchInput redrawn") | `textField` primitive with Clear and `data-filled`; reuse K7 for typing undo |
| F4 | `toggle-control.ts` 12.4K: one slot set for Checkbox + Switch, group, reset, indeterminate | `checkboxPrimitive.ts` 8.7K reused by `switchPrimitive.ts`; reset/indeterminate glue repeated in checkbox, checkboxGroup, radioGroup, switch (README row "Native form glue") | weaker | duplication | fold the glue into F1 `formControl` |
| F5 | `control.ts` `findControl`/`activateControl` | `$B/behaviors/formControl.ts` (ported) | parity | – | none |
| F6 | `input-hints.ts` 3.2K: `inputHints(kind)` → inputMode, enterKeyHint, autoComplete, autoCapitalize, autoCorrect, spellCheck per kind | ad hoc in otp/number/dateInput | missing | L3 consistency; L4 agent-built forms pick a kind, not six attrs | Port. Better: Wallarm kinds — `ip`, `cidr`, `domain`, `url`, `regex`, `header`, `api-token` (spellcheck/autocorrect off, `autocomplete=off`) |
| F7 | `files.ts` 8.5K: `formatFileSize` (locale), **`dragStatus`** (accept/reject by MIME before drop, Windows CSV quirk), `relativePath` (folder drops) | `$B/behaviors/files.ts` (`parseAccept`, `acceptsFile`, `validateFiles`); fileInput explicitly skips drag-accept/reject, folders, paste, announcements (`fileInputPrimitive.ts:9-13`); size formatting in `$L/FileUpload/lib` | weaker | OpenAPI/spec uploads (.yaml/.json, folders) | Port `formatFileSize`, `dragStatus` (→ `data-drag-reject`), `relativePath`; delete lab copy |
| – | `form-internals.ts` (custom elements) | – | n/a | web components only | skip |

## Gauge (`$U/gauge/gauge.ts` 6.3K)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| G1 | `percentBetween`, `roundPercent`, `gaugeAria` (progressbar **and meter**), `formatGaugeValue`, `indicatorStyle`, `labelId` | hand-written in `$L/Progress/Progress.tsx` (en-US percent formatter, no meter) | weaker | L3 Progress; Wallarm quotas/usage and risk/attack scores are meters, not progress bars | `$B/behaviors/gauge.ts` + Meter in DS; locale from `text/locale.ts` |

## Image (`$U/image/crop.ts` 6.5K)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| I1 | `cropImage`: rotation, flips, circle shape, `File` result with name, `ImageBitmap`/`OffscreenCanvas` sources | `$B/image/cropImage.ts` 3.8K: DS `exportCrop` semantics, `null` on any failure; rotation/flip/circle/File dropped on purpose | weaker | L3 avatar/logo upload | Add `shape: 'circle'` + `File` output when the DS Avatar upload needs them; keep null-on-failure |

## Lists (`$U/lists`, 212 KB)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| L1 | `listbox-engine.ts` 32K (+ `listbox`, `-parts` 16K, `-popup`, `-keyboard`, `-keys`, `-listing`, `-value` 11.5K): one index-based collection/highlight engine for Listbox, Select, Combobox, Autocomplete, Command, Menu; works without mounted items | separate: `listboxPrimitive.ts` 11K, `selectPrimitive.ts` **73K**, `menuPrimitive.ts` 36K, `commandPrimitive.ts` 9K | weaker | drift between four list widgets; L4 agent needs one list model to `query`/`act` | Extract `collections/listboxEngine.ts` from Select; move Listbox/Command/Menu onto it; index-based so `$L/virtual.tsx` works for all |
| L2 | `autocomplete-core.ts` 16K: input-filters-collection core (virtual focus, highlight cause, inline completion) | MISSING (no Combobox/Autocomplete primitive) | missing | L3 FilterInput, search fields | Combobox primitive on L1 |
| L3 | `listbox-search.ts` 8.9K: `announceResults` (counts on typing pause), `itemTextPart` with match marks, `opensIntoList` (touch SR ignore activedescendant) | `$B/text/match.ts` (matching) only | weaker | a11y of filtered Select/Command | Add `announceResults` (via `announce`) + match-mark part |
| L4 | `listbox-select-all.ts` 6.5K: "Select all" option (checked/unchecked/indeterminate, per group, over filtered items) | `selection.selectAll` (Ctrl/Cmd+A) only (`behaviors/selection.ts:38`) | weaker | Wallarm multi-select filters always show "Select all" | Select-all part on L1 using `collections/listboxRange.allToggled` |
| L5 | `item-icon.ts` 10.2K: icon part — `aria-hidden`, `data-has-icon`/`data-has-icons` for alignment, typeahead/filter text skips it, RTL flip | MISSING | missing | DS menus/selects with icons; typeahead reading icon titles | `itemIcon` slot; `text/typeahead.ts` skips `[data-item-icon]` |
| L6 | `inline-edit.ts` 7.6K: edit in place (Enter/F2 keep text, typing restarts, Enter/blur save, Escape restore, focus return) | MISSING | missing | Table cell / rule-name rename; L4 agent rename action | `createInlineEdit` behavior + DS recipe; agent `act('rename')` |
| L7 | `stick-to-bottom.ts` 7.8K: follow growing log while at bottom, "behind by N", keeps view when older content loads above | MISSING | missing | **L4 AI chat** (DS Chat components) and log viewers | Port first among lists; wire into lab ScrollArea + DS Chat |
| L8 | `scroll-picker.ts` 16K: iOS-style wheel picker with deceleration | MISSING | missing | low: TimeInput uses segments, console is desktop | skip (YAGNI) until a mobile need |
| L9 | `async-options.ts` 5.2K | `$B/behaviors/asyncOptions.ts` + `react/useAsyncOptions.ts` (ported) | parity | – | none |
| L10 | `tree-collection.ts` 9.3K, `tree-checked.ts` 5.4K | `$B/collections/treeCollection.ts`, `treeChecked.ts` (ported) | parity | – | none |
| L11 | `virtualizer.ts` 16.3K, `findable-rows.ts` 12.9K | `$B/behaviors/virtualizer.ts`, `findableRows.ts` (ported, lazy-loaded) + `react/useVirtualizer.ts` | parity | – | none |

## Motion (`$U/motion`, 60 KB)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| M1 | `presence.ts` 6K: `data-starting-style`/`data-ending-style`, waits for **every** running animation (transitions too), **timeout from computed durations** so an infinite/stuck animation can't block unmount | `$B/behaviors/presence.ts`: CSS `animationName` + `animationend`/`animationcancel` only | weaker | transitions ignored; an infinite animation inside exiting content (spinner on the element) never fires `animationend` → content never unmounts | Use `el.getAnimations()` + timeout cap; keep `data-state` |
| M2 | `panel.ts` 7.4K: closed panels `hidden="until-found"`, `beforematch` opens them, size vars, focus handling | accordion sets `--height` only (`accordionPrimitive.ts:55-57`) | weaker | Ctrl+F can't find text in closed Accordion/Tree groups; we already have `$L/testing/findInPage.ts` | Port `bindFindable` into accordion + tree group |
| M3 | sheet stack: `machine.ts` 17.5K, `physics`, `spring` (`springLinearEasing` → CSS `linear()`), `velocity` (least squares), `projection`, `snap-points`, `rubber-band`, `handoff`, `content-scroll`, `curves` (~50K) | MISSING (lab Drawer is a side panel with a resize handle) | missing | low for a desktop console | skip the sheet; port only `springLinearEasing` if DS motion tokens want spring curves |

## Number (`$U/number`, 25 KB)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| N1 | `steps.ts` 9K: `clamp`, `decimalsOf`, `roundTo`, `snapToStep`, `maxOnGrid`, `stepBy`, `wrap`, `scrubTo` with snap points + ease | subset inside `primitives/slider/sliderValues.ts`; NumberInput has its own `add`/`canStep` (`numberInputPrimitive.ts:171,183`) | weaker | not a shared L1 module; no wrap/scrub/snap | Move to `$B/number/steps.ts`, export, use from slider + numberInput |
| N2 | `keys.ts` `stepFromKey`: one APG key map (arrows, Shift large step, PageUp/Down, Home/End, orientation/RTL) | `sliderValues.keyTarget`; NumberInput separate | weaker | duplication | one `stepFromKey` |
| N3 | `scale.ts` `fractionOf`/`valueAt` with **log** and custom scales | MISSING | missing | Wallarm thresholds/rate limits span 1–1 000 000 RPS: a linear slider is unusable | Port; `scale` option on Slider |
| N4 | `format.ts` `formatNumberRange`, `formatNumberToParts`, `displayOptions` | `$B/text/number.ts` `formatNumber`, `numberFormatter` | weaker | ranges ("10–20 %") and parts styling | Add both; fold DS `utils/abbreviateNumber.ts` into `notation: 'compact'` |
| N5 | `parse.ts` `parseNumber`, `isPartialNumber`, `parseRange` | `$B/text/number.ts` (ported, Zag-aligned on percent rounding / trailing minus) | parity | – | add `parseRange` when a range field submits one value |

## Docs (`apps/docs/content/docs/core`)

| # | UI SDK item | Ours | Verdict | Why | Proposal |
|---|---|---|---|---|---|
| D1 | `kernel/define-a-primitive.mdx` 16.5K, `handle-changes.mdx` 19.8K, `render-a-primitive.mdx` 5.7K, `style-a-component.mdx` 3.8K | only internal notes: `$L/README.md`, `$L/API_CONVENTIONS.md`, code comments | missing | L4 agent can't build primitives without them | [K-docs]; better: every snippet is an rstest file, so docs can't rot |
| D2 | `compose-behaviors.mdx` 14K: rating built from shared state + roving focus, checked with `checkPattern` | MISSING (we have `$B/testing/checkPattern.ts`) | missing | the template an L4 agent copies | Same tutorial with a Wallarm example (severity picker) ending in `checkPattern` + test-id + analytics checks |
| D3 | `core/build-a-component.mdx` 10.2K + `guides/build-a-component.mdx` 17.3K: define → render → style | MISSING | missing | L4 "build your own component in DS style" | Guide: definePrimitive → createParts → DS cva recipe [K-recipes] → TestIdProvider → checkPattern; optional MCP `scaffold_component` tool checked by `$L/conventions.test.ts` |
| D4 | `number.mdx` 11.3K, `image.mdx` 3K | MISSING | missing | L1 utility discoverability | after N1–N4 / I1 land |

## Notes

- Priority for "not worse": K2 (source) + F2 (writeValue) + K18 (expectControlled) + L7
  (stick-to-bottom) unblock the agent layer; K14 and M1 are latent bugs; K8 matters once lists hit
  1 000 items.
- The lab README already names K4, K10, K11, F4 and item scope (K1) as hand-written duplication.
- Kept out as trivia or n/a: `option-names.ts`, `controlled-lists.ts` (Vue/Svelte/Solid),
  `form-internals.ts` (custom elements).
