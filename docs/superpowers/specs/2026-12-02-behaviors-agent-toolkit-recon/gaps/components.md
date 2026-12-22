# Components gap: UI SDK `packages/core/src/components/*` vs our primitives + DS

Paths: `U` = uisdk clone @220c1a0 `packages/core/src/components/`; `B` = `packages/behaviors/src/`; `DS` = `packages/design-system/src/components/`; `LAB` = `packages/design-system/src/lab/`.
Sizes = non-test `.ts` lines. UI SDK has **51** component dirs (not 49). Ours: 31 primitive dirs + `B/primitives/overlay.ts`.
Agent bridge, observe/registry, history, docs/llms.txt, recipes export, publishing: already known gaps, only referenced here.

## Verdict counts
| Verdict | Count | Items |
|---|---|---|
| missing | 20 | autocomplete, button, carousel, color-picker, combobox, date-picker, input, menubar, meter, navigation-menu, password-input, progress, rating, resizable, segmented-control, separator, timeline, token-input, trigger-menu, waterfall |
| weaker | 9 | accordion, collapsible, dialog, drawer, field, tabs, toast, toggle, toolbar |
| parity | 19 | avatar, calendar, checkbox, command, file-input, hover-card, image-cropper, label, listbox, menu, number-input, otp-input, pagination, popover, radio, scroll-area, slider, switch, tooltip |
| we're better | 3 (+3 ours-only) | date-input, select, tree; ours-only: canvas, stepper, tour |

## Table
Priority = need for DS swap (layer 3) and agent layer (layer 4). P0 = DS depends on it today / agent-critical, P1 = DS has a handwritten or third-party version, P2 = nice, P3 = skip.

| UI SDK (U/…, lines) | What it does | Ours | Verdict | Why it matters (layers) | Proposal | Pri |
|---|---|---|---|---|---|---|
| `token-input/` 2532 | chips + free text, paste splitting, in-place token editing, model/view split | MISSING (DS `FilterInput` hand-builds chips, `Select/SelectInput` tags, `Tag`) | missing | FilterInput is Wallarm's main query UI; agents that fill filters need a typed token model, not DOM typing | `B/primitives/tokenInput`: token model shared with FilterInput's field configs (`status_code` mask etc. in `DS/FilterInput/FilterInput.tsx`); typed tokens `{field, op, value}`, not just strings; paste parses `field:value` queries. Better than UI SDK: validation per token kind + `reason` on every change | P0 |
| `trigger-menu/` 2795 | `/` and `@` trigger chars in a text field, multi-level picks, args, `after: compose/continue/submit` | MISSING (DS `ChatInput` has no mentions/slash) | missing | Layer 4: chat with the agent needs `/commands` and `@entity` mentions; also FilterInput autocomplete | Port onto `B/behaviors/asyncOptions.ts` + `text/match.ts`; items backed by our MCP/agent tool registry so `/` lists the tools the agent may run (permission-filtered). Better: async levels reuse `lazyChildren` | P0 |
| `combobox/` 3047 | editable combobox, single/multi, chips, generic items, keyboard | MISSING (`B/primitives/select` is select-only; `command` is always-open) | missing | DS `Select` with `SelectSearchInput`/`SelectInput` behaves as a combobox; Ark select ships 24 imports in DS | Combobox primitive reusing `selectLevels.ts` (cascade/tree), `listbox`, `virtualizer`, `asyncOptions`; chips via token-input. Better: virtualized + tree-capable from day one (UI SDK combobox is flat) | P0 |
| `autocomplete/` 1446 | free text + suggestions, inline completion, `reason` (`input-change`…) | MISSING (DS `FilterInput` "autocomplete" ~180 refs, `SearchInput`) | missing | Same consumers as combobox; agent fills search by value | Mode of the combobox primitive (`freeText: true`, `inlineComplete`), not a separate tree of code | P0 |
| `resizable/` 2360 | split panel groups, handles, collapse, step keys, layout storage (localStorage/cookie for SSR first paint) | MISSING as primitive (`B/behaviors/resize.ts` is box/edge resize); DS `Resizable` uses `react-resizable-panels` 4.14.1, plus `NavPanelResizeHandle`, `DrawerResizeHandle`, lab `useDrawerResize` | missing | Drops a dependency; agent can read/set layouts by id; three ad-hoc resize handles in DS today | `B/primitives/resizable` (group/panel/handle, `role=separator` aria-valuenow), `storage` option; migrate NavPanel and Drawer handles onto it. Better: one resize model for panels, drawer and nav | P0 |
| `password-input/` 528 | visibility toggle; hides again on `form-submit`, `reset`, `page-hide` | MISSING (`LAB/PasswordInput` handwritten on `useField`) | missing | Wallarm is a security product: re-hiding on submit/page-hide is a security control; agents must never read a revealed password | Primitive with those reasons + agent bridge redaction flag (value never in snapshot). Better: stricter (hide on blur option, `autocomplete=new-password` checks) | P1 |
| `date-picker/` 1380 | date input + calendar popover glue, range | MISSING as primitive (`B/primitives/calendar`, `dateInput`, `popover` exist; DS `FilterInput` imports Ark `date-picker`) | missing | Last Ark date dependency; agents set dates through one api | Thin `datePicker` composition of our calendar + dateRangeInput + popover; keep Wallarm presets (`LAB/lib/datePresets`) | P1 |
| `input/` 499 | text field + `createInputController` (read/write from anywhere) | MISSING primitive (`LAB/Input` = `useField`/`useFieldControl`) | missing | Layer 4 `act` needs a uniform set-value path that fires native input events | Fold into `field` as `fieldControl` value controller; one setter used by agent bridge | P1 |
| `button/` 234 | native button, focusable-disabled, press options | MISSING primitive (DS `Button`, `ButtonBase` handwritten) | missing | Agent "click" needs to respect disabled/loading uniformly | Small `button` primitive: `disabled`, `focusableWhenDisabled`, `loading` (aria-busy), data-state; used by SplitButton/ToggleButton | P1 |
| `navigation-menu/` 2116 | site nav with hover/press open, focus mgmt, viewport | MISSING (DS `NavPanel`, `NavRail`, `TopHeader`, `RemoteShell` handwritten) | missing | AppShell/RemoteShell are what consumers use; agent navigation ("go to Attacks") wants a nav model | Primitive keyed by NavConfig (RemoteShell already data-driven) so the agent can list/act on routes; skip hover-viewport mega-menu | P1 |
| `segmented-control/` 309 | radio-like segmented, orientation | MISSING (`LAB/SegmentedControl` handwritten; DS uses Ark `segment-group`) | missing | Ark dependency in DS | Recipe over `radioGroup` (no new primitive) + indicator measurement shared with tabs | P1 |
| `progress/` 212 | status indeterminate/progressing/complete, value label | MISSING (`LAB/Progress` 116 lines handwritten; DS uses Ark `progress`) | missing | Ark dependency; agent long tasks report progress | Tiny `gauge` primitive covering progress + meter (UI SDK shares `GaugeLabelDetails`) | P1 |
| `meter/` 167 | `role=meter` gauge | MISSING (DS `PasswordComplexity`, `SimpleCharts`) | missing | PasswordComplexity is a meter semantically | Same `gauge` primitive as progress | P2 |
| `timeline/` 537 | focusable events list with controller ("jump to current") | MISSING (DS `Timeline` static, `ChainOfThought`) | missing | Agent activity log/ChainOfThought is a timeline; history/undo UI will be too | Roving-focus timeline on `rovingFocus.ts`; feed from agent history (known gap) | P2 |
| `waterfall/` 1373 | trace spans with start/duration, nesting, time axis | MISSING | missing | Wallarm: request/attack chain timings, agent tool-call traces | Build on `tree` (we have lazy/virtual tree) + time scale; aim at agent run traces | P2 |
| `carousel/` 2903 | slides, loop, autoplay, drag, indicators | MISSING, no DS consumer | missing | none today | skip until a DS component needs it | P3 |
| `color-picker/` 1778 | channels, area/track drag | MISSING; `AgentLookBuilder` uses presets, no picker | missing | none today | skip; `B/behaviors/drag.ts` covers it if needed | P3 |
| `menubar/` 480 | desktop-style menubar + F10 controller | MISSING, no DS consumer | missing | none | skip | P3 |
| `rating/` 418 | star rating | MISSING (`MessageActions`/`FeedbackPulse` use thumbs) | missing | none | skip; thumbs = toggleGroup | P3 |
| `separator/` 93 | role=separator orientation | DS `Separator` static | missing | trivial | skip; resizable handle carries the interactive separator | P3 |
| `accordion/` 826 | + `hiddenUntilFound` (find-in-page opens panel), controller | `B/primitives/accordion` 206 | weaker | Ctrl+F into closed panels; agent query can't see closed text without it | Add `hidden="until-found"` + `beforematch` open with reason `find-in-page` in `B/behaviors/disclosure.ts` (we already do it for rows: `findableRows.ts`) | P1 |
| `collapsible/` 359 | single disclosure, reasons incl. find-in-page | `B/behaviors/disclosure.ts` only, no part set | weaker | NavPanelGroup, Tree headers, InlineEdit sections | Expose `collapsible` parts over disclosure; same find-in-page | P2 |
| `dialog/` 1459 | + `alert-dialog` with `createAlertDialogController().open()` resolving `{reason, value}` | `B/primitives/dialog` 409 (alertdialog role) | weaker | Layer 4: `ChatPermissions`/`ApprovalCard` confirmations; an awaitable confirm is the agent guard's natural UI | `confirm()` promise api on dialog returning which Close part; wire to agent guard (known gap) so approvals are one code path | P0 |
| `drawer/` 1129 | dialog + swipe-to-dismiss reason | no primitive; `LAB/Drawer` = dialog + `useDrawerResize` | weaker (we have resize, they have swipe) | Mobile dismiss; DS Drawer is resizable + nested | Promote lab drawer to `B/primitives/drawer` reusing dialog + resizable; add swipe via `drag.ts` | P2 |
| `field/` 1310 | field-set, `checkFieldOutside` dev warning (label without control / control without name) | `B/primitives/field` 341 | weaker | Unnamed controls = agent can't target them; a11y | Port the dev check, but make it stricter: fail in `B/testing` contract tests (`B/contract/adapterContract.ts`) and expose the accessible name in agent snapshot | P1 |
| `tabs/` 907 | indicator geometry, direction, hiddenUntilFound, controller | `B/primitives/tabs` 130 (activationMode manual) | weaker | DS `Tabs`, `SegmentedTabs` draw an indicator | Add indicator measurement (paint as CSS vars like `move.ts`) and until-found panels | P1 |
| `toast/` 2198 | swipe, promise toasts (loading→success/error), timers | `B/primitives/toast` 823 (pause, hotkey) | weaker | Agent long-running actions = promise toasts | `toaster.promise(p, {loading, success, error})`; swipe via `drag.ts`. Better: link toast to agent history entry for undo | P1 |
| `toggle/` 914 | single toggle + group | `B/primitives/toggleGroup` 140, no single toggle | weaker | DS `ToggleButton` handwritten | Single `toggle` primitive (aria-pressed, reason) shared by group | P2 |
| `toolbar/` 659 | + `toolbar-fields` (text fields inside, arrows pass through) | `B/primitives/toolbar` 92 | weaker | `BulkBar`, Table toolbars with search | Let arrow keys pass through text inputs/selection | P2 |
| `avatar/` 283 | image status fallback | `B/primitives/avatar` 114 | parity | | | |
| `calendar/` 1827 | grid, model | `B/primitives/calendar` 1246 + `B/date` | parity | | keep dependency-free dates | |
| `checkbox/` 878 | + group, mixed parent | `B/primitives/checkbox` 249 (group, reasons) | parity | | | |
| `command/` 1313 | palette, data + scoring | `B/primitives/command` 245 + `B/text/match.ts` | parity | DS `SearchModal` | feed commands from agent tool registry | |
| `file-input/` 1518 | dropzone, file-drop | `B/primitives/fileInput` 319 + `B/behaviors/files.ts` | parity | | | |
| `hover-card/` 299 | | `B/primitives/hoverCard` 228 + `safeArea.ts` | parity | | | |
| `image-cropper/` 1762 | | `B/primitives/imageCropper` 897 + `B/image` | parity | | | |
| `label/` 219 | standalone label | covered by `field` | parity | | | |
| `listbox/` 1309 | | `B/primitives/listbox` 287 + `B/collections` | parity | | | |
| `menu/` 2812 | submenus, typed items, item hotkeys, swipe | `B/primitives/menu` 884 (submenu, checkbox/radio, typeahead) | parity | DS `DropdownMenu`, `SplitButton` | bind item shortcuts via `B/behaviors/shortcut.ts` so agent sees them | |
| `number-input/` 1183 | | `B/primitives/numberInput` 665 + `B/text/number.ts` | parity | | | |
| `otp-input/` 1289 | | `B/primitives/otpInput` 504 | parity | | | |
| `pagination/` 572 | range | `B/primitives/pagination` 259 | parity | | | |
| `popover/` 487 | | `B/primitives/popover` 235 + `overlay.ts`, `position.ts`, `layers.ts` | parity | | | |
| `radio/` 815 | | `B/primitives/radioGroup` 275 | parity | | | |
| `scroll-area/` 1831 | | `B/primitives/scrollArea` 593 | parity | | | |
| `slider/` 1357 | | `B/primitives/slider` 631 + `drag.ts` | parity | | | |
| `switch/` 137 | | `B/primitives/switch` 55 | parity | | | |
| `tooltip/` 618 | | `B/primitives/tooltip` 382 | parity | | | |
| `date-input/` 1962 | date + time input | `B/primitives/dateInput` 2071 incl. `DateRangeInput`, `segmentBinding` | we're better | DS DateRangeInput | range input UI SDK lacks | |
| `select/` 2265 | flat select | `B/primitives/select` 1823 + `selectLevels.ts` (tree/cascade, mixed checks) | we're better | replaces `@zag-js/cascade-select` in DS `FilterCascade` | | |
| `tree/` 2061 | | `B/primitives/tree` 582 + `treeNavigation`, `lazyChildren`, `collections/treeChecked`, `virtualizer` | we're better | | | |
| — | — | ours-only: `B/primitives/canvas` 649 (move/lasso/connect/viewport), `stepper` 131, `tour` 872 | we're better | Tour/Stepper/Canvas DS needs | | |

## Cross-cutting (affects every primitive)
1. **Controllers** (`createXController()` in nearly every U component: menubar, timeline, input, alert-dialog, tabs, accordion…): imperative open/focus/set from outside, typed. Ours: none (`grep createController` in `B` = 0). Layer 4 `act` needs exactly this per component. Proposal: one generic `controller` option in `B/kernel/definePrimitive.ts` exposing the primitive's api; agent bridge (known gap) consumes it. Better: permission-checked, logged into history.
2. **Change reasons**: U types `…ChangeReason` on every component. Ours: 29 primitive files carry reasons; audit the rest (tabs, toast, tooltip) so every `on*Change` has one. Agent history needs `reason: 'agent'`.
3. **find-in-page**: U accordion/tabs/collapsible; ours only `B/behaviors/findableRows.ts`. Generalize into disclosure.
4. **Dev checks**: U `field/field-outside.ts`. Ours stronger elsewhere (`B/contract/adapterContract.ts`, `LAB/noArk.test.ts`, `LAB/conventions.test.ts`); add a11y-name check to the contract.
5. **Ark still in DS** with no primitive yet: `segment-group`, `progress`, `date-picker` (FilterInput), `fieldset`, `presence` (have `B/behaviors/presence.ts`), `@zag-js/cascade-select` (covered by select levels), `react-resizable-panels`.

## Suggested order
P0: token-input + combobox/autocomplete (one family), trigger-menu (ChatInput), resizable, dialog `confirm()` + generic controller. P1: password-input, date-picker, gauge (progress/meter), segmented recipe, button, input controller, field dev check, tabs indicator, toast promise, find-in-page, navigation model. P2/P3 as tabled.
