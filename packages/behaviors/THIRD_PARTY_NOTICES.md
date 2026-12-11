# Third-party notices

## UI SDK

Parts of `@wallarm-org/behaviors` are ported from UI SDK
(https://github.com/vercel-labs/ui), licensed under the Apache License 2.0
(full text below). They were ported at commit `220c1a0`; lines marked
(at `64223f12`) name files ported or re-synced at commit `64223f12`. Each
ported file starts with a header naming its commit:
`// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` or
`// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.`
(or `c0159a7b`, for lines marked (at `c0159a7b`)).
A line's `fixes from 64223f12: <shas>` names upstream fixes taken into a
`220c1a0` port, which keeps its `220c1a0` header.

Ported files (keep this list current):

- `src/behaviors/drag-and-drop/drag.ts`, from `packages/core/src/foundation/drag-and-drop/pointer.ts` (re-synced: `isDragPress`, `startOnMove`; `repeatWhileHeld` left to our `holdToRepeat`) (at `64223f12`); fixes from c0159a7b: `swallowNextClick`'s `spared` (for resizable); 3e5593a0 (the window's blur ends a drag as canceled, `lostPointer`)
- `src/behaviors/drag-and-drop/drag.test.ts` (the threshold-capture case) and `dragSession.test.ts`, from `packages/core/test/drag-session.test.ts` (the `createDragSession` and `startOnMove` cases) (at `64223f12`)
- `src/behaviors/drag-and-drop/dragHelpers.test.ts`, from `packages/core/test/drag-helpers.test.ts` (at `64223f12`); fixes from c0159a7b: 3e5593a0 (the window's blur case), 39a8b845 (the `settleDraft` waits)
- `src/behaviors/drag-and-drop/reorder.ts`, `draftMove.ts` and `reorder.test.ts`, from `packages/core/src/foundation/drag-and-drop/{reorder,draft-move}.ts` and `packages/core/test/reorder.test.ts` (a store subscription for `deriveState`; without the `instance.preview` case) (at `64223f12`); fixes from c0159a7b: 4e2314f9 (`keepingFocus`), 00917af9 (an item's newest props), c1f1e6f0 (focus leaving cancels a keyboard move; `onConnect` in place of `onDestroy`), 39a8b845 (a dropped draft waits for a late controlled value, `createSettle`; without e9dd5471's `step`)
- `src/behaviors/drag-and-drop/sortableMoveFocus.test.ts`, from `packages/core/test/sortable-move-focus.test.ts` (4e2314f9) (at `c0159a7b`)
- `src/behaviors/drag-and-drop/transfer.ts` and `transfer.test.ts`, from `packages/core/src/foundation/drag-and-drop/transfer.ts` and the `createTransfer` cases of `packages/core/test/rebuilt-blocks.test.ts` (at `64223f12`); fixes from c0159a7b: 4e2314f9, c1f1e6f0, 39a8b845 (a `dropped` flag where UI SDK empties `keys`; its `moveTo` case on keys)
- `src/behaviors/drag-and-drop/treeReorder.ts` and `treeReorder.test.ts`, from `packages/core/src/foundation/drag-and-drop/tree-reorder.ts` and `packages/core/test/tree-reorder.test.ts` (at `64223f12`); fixes from c0159a7b: e34eb88c (keys a picked-up row swallows), 1c7a88f4 (`maxDepth` keeps a neighbor's parent), 71f0d11f (a rebase keeps the parent), 4e2314f9, c1f1e6f0, 39a8b845
- `src/behaviors/drag-and-drop/bindDragPreview.ts` and `bindDragPreview.test.ts`, from `packages/core/src/foundation/drag-and-drop/drag-preview.ts` and the `bindDragPreview` cases of `packages/core/test/rebuilt-blocks.test.ts` (at `64223f12`)
- `src/behaviors/focus-and-keys/keepFocus.ts`, from `packages/core/src/foundation/focus/keep-focus.ts` and the focus-lost watch of `packages/core/src/foundation/popups/popup.ts` (`keepFocusInside`, 318b39bb) (at `c0159a7b`)
- `src/behaviors/platform/storage.ts`, `storage.test.ts`, `storageScript.test.ts` and `storageServer.test.ts`, from `packages/core/src/foundation/storage/storage.ts` and `packages/core/test/{storage,storage-script,storage-server}.test.ts` (the window cache is `__wdsStorage`) (at `c0159a7b`)
- `src/behaviors/platform/preference.ts`, `colorScheme.ts`, `pointerKind.ts` and their tests (`preference.test.ts`, `colorScheme.test.ts`, `colorSchemeServer.test.ts`, `pointerKind.test.ts`), from `packages/core/src/foundation/preferences/{preference,color-scheme,pointer-kind}.ts` and `packages/core/test/{preference,color-scheme,color-scheme-server,pointer-kind}.test.ts` (no `Preferences` component; the primitive case follows from `onConnect`) (at `c0159a7b`)
- `src/primitives/overlay/overlay.ts` (the `InitialFocus` / `FinalFocus` targets, the `method="dialog"` form close, `disabledTriggerAttrs`, and the trigger payload after `foundation/popups/popup-payload.ts`) and `src/primitives/overlay/overlayOptions.test.ts`, from `packages/core/src/foundation/popups/popup.ts`, `packages/core/src/components/dialog/{dialog,dialog-api}.ts` (`persistentElements`, `preferredFocus`, the alert dialog's defaults) and `packages/core/test/{popup-in-form,initial-focus-fallback,popup-title,dialog}.test.ts` (at `c0159a7b`)
- `src/behaviors/popups-and-layers/position.ts` (`onAnchorHidden` and its rendered check only), from `packages/core/src/foundation/platform/position.ts` (at `c0159a7b`)
- `src/primitives/tooltip/tooltipPrimitive.ts` (`type`, `toggleable`, `closeOnPress`, the trigger payload, the `window-blur` and `anchor-hidden` closes) and `src/react/parts/tooltip/TooltipUiSdk.test.tsx`, from `packages/core/src/components/tooltip/tooltip.ts` and `packages/core/test/tooltip.test.ts` (at `c0159a7b`)
- `src/primitives/hoverCard/hoverCardPrimitive.ts` (`disabled`, Tab `flow`, the trigger payload, the `window-blur` and `anchor-hidden` closes) and `src/react/parts/hoverCard/HoverCardUiSdk.test.tsx`, from `packages/core/src/components/hover-card/hover-card.ts`, `packages/core/src/foundation/popups/popup-behavior.ts` and `packages/core/test/tooltip.test.ts` (at `c0159a7b`)
- `src/react/parts/menu/MenuUiSdk.test.tsx`, from `packages/core/test/{menu-pending,popup-payload,popup-presets}.test.ts` (at `c0159a7b`)
- `src/kernel/draft.ts`, from `packages/core/src/foundation/kernel/draft.ts` (at `64223f12`); fixes from c0159a7b: 39a8b845 (`lateValueWait`, `createSettle`, `settleDraft`'s stop; `createSettle` not exported)
- `src/primitives/slider/sliderValues.ts`, from `packages/core/src/components/slider/slider-values.ts` and `packages/core/src/foundation/number/steps.ts`
- `src/behaviors/platform/announce.ts` and `announceClears.test.ts`, from `packages/core/src/foundation/platform/announce.ts` and `packages/core/test/announce-clears.test.ts` (re-synced: per-region timers, cleared after 7 s, 92e72b4a) (at `c0159a7b`)
- `src/behaviors/canvas/viewport.ts`, from `packages/core/src/foundation/canvas/viewport.ts` (at `64223f12`)
- `src/behaviors/canvas/viewportPan.test.ts`, from `packages/core/test/viewport-pan.test.ts` (at `64223f12`)
- `src/behaviors/canvas/viewport.test.tsx`, from `packages/core/test/canvas-blocks.test.ts`
- `src/behaviors/platform/keyboard.ts`, from `packages/core/src/foundation/platform/keyboard.ts` (re-synced: the touch-pointer guard and `isKeyboardOpen`, 1a84633b; the shared keyboard listeners moved here from `visualViewport.ts`) (at `c0159a7b`)
- `src/behaviors/platform/visualViewport.ts` and `src/behaviors/platform/visualViewport.test.ts`, from `packages/core/src/foundation/platform/viewport.ts` and `packages/core/test/viewport.test.ts` (re-synced: `data-keyboard` after an iOS pan, 1a84633b; its Dialog cases run on `bindViewport`) (at `c0159a7b`)
- `src/behaviors/moving-and-resizing/move.ts`, from `packages/core/src/foundation/direct-manipulation/move.ts` (at `64223f12`)
- `src/behaviors/moving-and-resizing/moveSnap.test.ts` and `moveKeyStep.test.ts`, from `packages/core/test/move-snap.test.ts` and `packages/core/test/move-key-step.test.ts` (at `64223f12`)
- `src/behaviors/moving-and-resizing/move.test.tsx`, from `packages/core/test/experiment-blocks.test.ts`
- `src/behaviors/moving-and-resizing/resize.ts`, from `packages/core/src/foundation/direct-manipulation/resize.ts` (at `64223f12`); fixes from c0159a7b: 7e9d0d34 (Home, End, Page Up and Page Down)
- `src/behaviors/moving-and-resizing/resizeKeys.test.ts`, from `packages/core/test/resize-keys.test.ts` (at `c0159a7b`)
- `src/behaviors/moving-and-resizing/resizeDraw.test.ts`, from `packages/core/test/resize-draw.test.ts` (at `64223f12`)
- `src/behaviors/moving-and-resizing/resize.test.tsx` (pins the resize examples' oracle measurements)
- `src/behaviors/selection/lasso.ts` and `src/behaviors/selection/lasso.test.tsx`, from `packages/core/src/foundation/selection/lasso.ts` (the tests pin the lasso examples' oracle measurements)
- `src/behaviors/canvas/connect.ts` and `src/behaviors/canvas/connect.test.tsx`, from `packages/core/src/foundation/canvas/connect.ts` (the tests pin the connect examples' oracle measurements)
- `src/behaviors/focus-and-keys/tabbable.ts` and `tabbable.test.ts`, from `packages/core/src/foundation/focus/tabbable.ts` and `packages/core/test/tab-stop.test.ts`; fixes from 64223f12: 4a222ce7 (`skipWhenUnwanted`, with `packages/core/test/scroll-area-tab-stop.test.ts`), 08b86f23 (`focusInto`); fixes from c0159a7b: 4f7198c4 (a modal's inert, with `packages/core/test/modal-live-region-tab-stop.test.ts`)
- The `bindPersistentLayer`, `persistentLayers` and `keep` additions to `src/behaviors/popups-and-layers/layers.ts`, from `packages/core/src/foundation/platform/layers.ts`; fixes from c0159a7b: f29cbc41 (`escapeLayer`, Escape on the content before its ancestors), 139307b4 and 26349672 (`takesEscape`), 2fe3fbe2 (targets inside shadow roots), `listenIn` (each document listens for its layers), the `iframe` window blur and ae79760a (`watchClose`, Android's back gesture closes the top layer with reason `back`, from `popups/{popup,popup-behavior}.ts`)
- `src/primitives/dialog/dialogEscape.test.ts`, from `packages/core/test/dialog-escape-outside.test.ts` (at `c0159a7b`)
- `src/behaviors/popups-and-layers/overlays.ts` and `overlays.test.ts`, from `packages/core/src/page/overlays/overlays.ts` and `packages/core/test/toast.test.ts` (the overlay host cases)
- `src/behaviors/popups-and-layers/modal.ts` and `modal.test.ts`, from `packages/core/src/foundation/popups/modal.ts`, `foundation/platform/style.ts` and `foundation/platform/env.ts`; fixes from 64223f12: c8bb0c57 (`--scrollbar-width` only with a gutter, with `packages/core/test/scroll-lock-gutter.test.ts`), 7d2667b0 (a wobbling tap clicks through the iOS touch guard, with `packages/core/test/scroll-lock-tap.test.ts`), 0c63e51e (an `inert` the page writes while a modal is open is kept, with `packages/core/test/modal-page-inert.test.ts`); fixes from c0159a7b: fff7a4b9 (a quiet live region goes inert), 1b96213e (content moved into an open modal leaves inert), 4f7198c4 (`inertByModal`), f06c87f2 (the iOS touch guard through shadow roots, with `packages/core/test/scroll-lock-tap.test.ts`), 71786c7d (a CSP nonce tag written late, with `packages/core/test/style-nonce.test.ts`)
- `src/behaviors/focus-and-keys/focusTrap.ts` and `focusTrap.test.ts`, from `packages/core/src/foundation/popups/popup.ts` (the Tab wrap from the trap mode) and `packages/core/test/focus-trap.test.ts` (the radio-group cases); fixes from 64223f12: 8060d16d (Safari's Tab, with `tests/specs/dialog.spec.ts` as a unit case), 08b86f23, af0d8464 (every input, as Zag; 07fc806f not ported, R288); fixes from c0159a7b: 1db765ac and ff207805 (`guardFrames`, Tab out of an iframe at the trap's edge, from `packages/core/src/foundation/popups/frame-guards.ts`, with `tests/specs/dialog.spec.ts` as a unit case)
- `src/primitives/scrollArea/scrollAreaModel.ts`, `scrollAreaModel.test.ts` and the view binds in `scrollAreaPrimitive.ts`, from `packages/core/src/components/scroll-area/*` and `packages/core/test/scroll-area.test.ts`; fixes from 64223f12: 4a222ce7 (the viewport's tab stop); `stickToEnd` and the `scroll-to-end` part from c0159a7b's `components/scroll-area/scroll-area.ts`, on our `createStickToBottom`
- `src/react/parts/scrollArea/ScrollArea.test.tsx` (the window's blur case; the rest are ours), from `packages/core/test/scroll-area-thumb.test.ts` (its Escape case left out: our thumb drag ignores Escape, as Zag's does) (at `c0159a7b`); fixes from c0159a7b: 3e5593a0
- `src/behaviors/focus-and-keys/shortcut.ts`, from `packages/core/src/foundation/platform/platform.ts` (the platform half: matching, `formatShortcut`, `ariaKeyshortcuts`, `setPlatform`, `initialApple`) and `adoptPlatform` of `packages/core/src/foundation/shortcuts/shortcut-slot.ts`, and `isAndroid` of `packages/core/src/foundation/platform/env.ts` (at `64223f12`); fixes from c0159a7b: 267ec0fc (punctuation by physical key)
- `src/behaviors/focus-and-keys/shortcut.test.ts`, from `packages/core/test/shortcuts.test.ts` (the matching cases); fixes from 64223f12: 4c9967d1, ac251ffb; fixes from c0159a7b: 267ec0fc
- `src/behaviors/focus-and-keys/shortcuts.ts` and `shortcuts.test.ts`, from `packages/core/src/foundation/shortcuts/{create-shortcuts,shortcut-order,shortcuts}.ts`, `bindPartShortcut` of `shortcut-slot.ts`, and `packages/core/test/{shortcuts,shortcut-keys,shortcut-repeat,shortcut-escape-layer}.test.ts`; fixes from c0159a7b: 7a980e3b (`runsShortcut`), c615d15f (a key listener per document, with `packages/core/test/shortcut-iframe.test.ts`) (at `64223f12`)
- `src/react/useShortcut.ts`, `useShortcut.test.tsx` and `shortcutPlatform.test.tsx`, from `packages/react/src/shortcuts.ts`, `packages/core/test/{part-shortcut,shortcut-slot}.test.ts` and `packages/react/test/menu-shortcut-platform.test.tsx` (the hooks only; the tests run on our dialog, popover and menu parts, and the trigger and menu item `shortcut` props bind through `bindSlotShortcut`) (at `64223f12`)
- `src/primitives/toast/toaster.ts`, `toastTimers.ts`, `toaster.test.ts` and `toastTimers.test.ts`, from `packages/core/src/components/toast/{toaster,toast-timers}.ts` and `packages/core/test/toast.test.ts`; from c0159a7b: `ToastPauseReason` takes any reason (an agent's)
- `src/behaviors/popups-and-layers/countdown.ts`, the countdown of `packages/core/src/components/toast/toast-timers.ts`, taken out of our toast timers
- `src/primitives/toast/toastRegionPrimitive.ts` (`naturalHeight`, the ResizeObserver measure and the attention listeners), from `packages/core/src/components/toast/toast-dom.ts` (`naturalHeight`, `watchAttention`) and `packages/core/src/components/toast/toast-api.ts` (`bindToast` measure); fixes from 64223f12: 2087c1e4; fixes from c0159a7b: 7d936093 (no `0px` height variables without layout, with `packages/core/test/toast-height.test.ts`'s case in `ToastRegion.test.tsx`); the `action` and `progress` slots, the per-toast timer hold and `--toast-duration` from c0159a7b `packages/core/src/components/toast/{toast-parts,toast-api,toast-timers}.ts` (82f88262 for progress); the api's `pause` / `resume` and the agent's `pause` from c0159a7b `toast-api.ts` and `toast.ts`
- `src/react/parts/toast/ToastParts.test.tsx`, from `packages/core/test/{toast-progress,toast-duration}.test.ts` and the action cases of `packages/core/test/toast.test.ts` (at `c0159a7b`)
- `src/behaviors/motion/presence.ts` (at `64223f12`), from `packages/core/src/foundation/motion/presence.ts` (`animateEntering`, `writeOpen` and `measured` left out; `whenFinished` takes options, and ignores transitions by default); fixes from c0159a7b: bbe59fb8, 40a6e137 (an exit waits only for the animations it starts)
- `src/behaviors/motion/presenceSettle.test.ts`, from `packages/core/test/building-blocks.test.ts`; fixes from 64223f12: f5d0ab3f (scroll-driven animations); fixes from c0159a7b: bbe59fb8, 40a6e137
- `src/behaviors/fields-and-forms/form.ts` and `form.test.tsx` (at `64223f12`), from `packages/core/src/foundation/forms/{value,form}.ts` (`afterReset`; `watchFieldsets` without `elementMoved`; `setComponentValidity` without its flag, `onValidityChange`), `packages/core/src/components/password-input/password-input.ts` (the leave handling, as `hideOnLeave`) and `packages/core/test/{fieldset-live,controlled-reset,reset-disabled,component-validity}.test.ts` (the cases of primitives we have; a select stands in for the button)
- `src/primitives/field/fieldValidity.ts`, from `packages/core/src/components/field/{field,field-control}.ts` (reading validity once a submit reveals it, with its `ValidityKey` flags; no focus or announcements) (at `c0159a7b`)
- `src/behaviors/motion/panel.ts` and `panel.test.ts` (at `64223f12`), from `packages/core/src/foundation/motion/panel.ts` (without `stateAndRenders`) and `packages/core/test/{building-blocks,animate-in}.test.ts`
- `src/primitives/command/commandPrimitive.ts` and its `pressKeepsFocus` item rule, from `packages/core/src/components/command/*` and `foundation/focus/press-keeps-focus.ts`, its highlight on the shared listbox engine (L1-18), with cf6c86f4 (`run`) and c6d8fea2 (the field's `aria-controls` only while the list is in the page); fixes from c0159a7b: 7a980e3b (a modified Enter a shortcut claims is left to it), the controlled highlight (`value` / `onValueChange` with `index`), the item `index`, `status` / `onLoadMore` and the result announcements, with `packages/core/test/command.test.ts` and `packages/react/test/command-empty-announced-once.test.tsx` ported into the c0159a7b block of `Command.test.tsx`, the agent's `setValue` (the highlight) (at `64223f12`)
- `src/behaviors/focus-and-keys/spatial.ts`, and the `move` option of `src/behaviors/focus-and-keys/rovingFocus.ts`, from `packages/core/src/foundation/focus/spatial.ts` and `packages/core/src/foundation/focus/roving-focus.ts`; fixes from 64223f12: 8636bcf7 (hidden items out of the keys' reach, from `packages/core/src/components/tabs/tabs.ts`)
- The pending-focus rule in `src/behaviors/focus-and-keys/rovingFocus.ts`, from `packages/core/src/foundation/focus/roving-focus.ts` (`moveTo`, `focusPending`); fixes from c0159a7b: 551f0d46 (a waiting move given up once the person moves on; `reveal` for a custom move's key; without the `late` stop)
- `src/behaviors/focus-and-keys/moveWait.ts`, from `packages/core/src/foundation/focus/move-wait.ts` (at `c0159a7b`)
- `src/behaviors/focus-and-keys/rovingFocus.test.tsx` (the 551f0d46 cases of 'custom move to a key that mounts later' and 'data mode'; the rest are ours), from `packages/core/test/roving-reveal.test.ts` (without its `late` stop cases) (at `c0159a7b`)
- The data mode of `src/behaviors/focus-and-keys/rovingFocus.ts` (late focus and "unmount is not removal"), from `packages/core/src/foundation/lists/listbox-engine.ts` (`focusWhenMounted`, `left`)
- `src/primitives/canvas/canvasPrimitive.ts`, `src/react/parts/canvas/Canvas.tsx` and `src/react/parts/canvas/Canvas.test.tsx`, from `examples/experiments/react/canvas.tsx` (the tests pin its oracle measurements)
- `src/primitives/canvas/edgePath.ts` and `edgePath.test.ts`, from `examples/experiments/edge-path.ts`
- `src/collections/collection.ts`, from `packages/core/src/foundation/focus/collection.ts`; from 64223f12: `scrollToShow` (unchanged since 220c1a0, taken for the listbox engine)
- `src/collections/listboxEngine.ts`, `listboxFilter.ts`, `listboxKeys.ts`, `listboxListing.ts` and `listboxEngine.test.ts`, from `packages/core/src/foundation/lists/{listbox-engine,listbox,listbox-keys,listbox-listing}.ts` and the cases of 2d5c7c32, a71389a2, 01de054e, 08027a8b and 437655d7 (string values, nested groups, `typeaheadTimeout`, `noFiltering` here; `deriveState` as a store subscription; ids through `partId`); fixes from c0159a7b: 6dc4e60b (an item known by "" alone matches by its value), 551f0d46 (a focused row scrolled out waits for its return only while the person stays put, `awaitReturn`, and the `onDestroy` cleanup wired in `behaviors/listbox.ts`, `autocompleteCore.ts`, `listboxControl.ts` and `triggerMenuPrimitive.ts` as an `onConnect` cleanup) (at `64223f12`)
- `src/collections/listboxScrolledOut.test.ts`, from `packages/core/test/listbox-scrolled-out.test.ts` (at `c0159a7b`)
- `src/collections/autocompleteCore.ts`, from `packages/core/src/foundation/lists/autocomplete-core.ts` (string values; the parts as plain slot definitions, the field writing its text in `bind`); fixes from c0159a7b: f7d6fed9, d75b312e (at `64223f12`)
- `src/collections/composition.ts`, from `packages/core/src/foundation/lists/composition.ts` (`endComposition` through the component's `createChange`, forced) (at `64223f12`)
- `src/collections/listboxSearch.ts`, from `packages/core/src/foundation/lists/listbox-search.ts` (`announceResults`, `describeList`, `itemTextPart`, `matchMode`, `opensIntoList`, `ListAnnouncement`, `ListItemTextState`; a count said once until it changes) (at `64223f12`)
- `src/collections/itemIcon.ts`, from `packages/core/src/foundation/lists/item-icon.ts` with 7b835b07 (plain slots, no `itemIconsFeature`) (at `64223f12`)
- `src/collections/listboxSelectAll.ts`, from `packages/core/src/foundation/lists/listbox-select-all.ts` (plain slot, no `selectAllFeature`; `checked: boolean | 'mixed'`) (at `64223f12`)
- `src/collections/listExtras.test.ts`, from `packages/core/test/item-icon.test.ts` and the "select all" cases of `packages/core/test/listbox-rows.test.ts` (at `64223f12`)
- `src/collections/listboxParts.ts`, from the slot helpers of `packages/core/src/foundation/lists/{listbox-parts,listbox-popup}.ts` and `submitImplicitly` of `foundation/forms/form.ts` that autocomplete needs; fixes from c0159a7b: 2b8c1074 (`createTouchPress` of `foundation/focus/press-keeps-focus.ts` and `leaveField` of `listbox-popup.ts`) (at `64223f12`)
- `src/collections/listboxValue.ts`, `listboxControl.ts`, `fieldName.ts` and `listboxControl.test.ts`, from `packages/core/src/foundation/lists/{listbox-value,listbox-control,field-name}.ts` and `packages/core/test/{list-named-by-field,labels-locale}.test.ts` (string values; the popup state and form-associated elements left out; the component hands its bound elements over); fixes from c0159a7b: f7d6fed9 (the list's query to `createLoadMore`), d75b312e (`bindFieldName` follows the field's name as it changes, with `list-named-by-field.test.ts`'s case) (at `64223f12`)
- `src/primitives/autocomplete/autocompletePrimitive.ts` and `autocomplete.test.ts`, from `packages/core/src/components/autocomplete/{autocomplete,autocomplete-api,autocomplete-parts}.ts` and `packages/core/test/{autocomplete,composition-highlight}.test.ts` (on our overlay, R338; the composition cases on autocomplete); fixes from c0159a7b: 37417f09 (the trigger opens before it focuses, with `packages/web/test/autocomplete.test.ts`'s case), 2b8c1074 (a touch press) (at `64223f12`)
- `src/primitives/combobox/comboboxPrimitive.ts`, `comboboxKeyboard.ts`, `comboboxChips.ts` and `combobox.test.ts`, from `packages/core/src/components/combobox/{combobox,combobox-api,combobox-parts,combobox-keyboard,combobox-chips}.ts` and `packages/core/test/{combobox,combobox-composition,combobox-highlight,combobox-enter-closed,combobox-focus-out,combobox-native-label,combobox-chip-role,combobox-chips-field-name,filter-rank}.test.ts` plus the "chips that fit" cases of `packages/core/test/listbox-rows.test.ts` (string values, R333; on our overlay, R338; flat slots, no features; a chips toolbar also takes the ids of the input's native labels); fixes from c0159a7b: 36ba4888 (a renamed selected item shows its new label), fc8889a2 (an input in the popup searches, with `combobox-popup-input.test.ts`), d75b312e, 2b8c1074 (a touch press), f7d6fed9 (`listbox-rows.test.ts`'s combobox case), 0129097e (the content closed to a field around it), 57c49f91 (the chips take the input's own `aria-label`), 6eb12cca (the trigger the field's control while the input is in the popup; no sheet, so no `inputBesideTrigger`) (at `64223f12`)
- `src/react/parts/popover/popoverMemory.test.tsx`, from `packages/core/test/popover-memory.test.ts` (181acce8; on the React parts) (at `64223f12`)
- `src/react/parts/combobox/Combobox.test.tsx`, from `packages/react/test/combobox-text-match.test.tsx` (at `64223f12`)
- `src/collections/listboxKeyboard.ts`, `src/behaviors/lists/listbox.ts` and `listbox.test.ts`, from `packages/core/src/foundation/lists/{listbox-keyboard,listbox-behavior}.ts` and `test/{create-listbox,listbox-keyboard,listbox-virtual-focus}.test.ts` (string values; the tests' picker through `definePrimitive` and `mount`, upstream's select, combobox and Listbox key cases on it); fixes from c0159a7b: 1f46b51a (a pointer highlight keeps the list's scroll, with `create-listbox.test.ts`'s cases) (at `64223f12`)
- `src/collections/listboxRange.ts` and `listboxRange.test.ts`, from `foundation/selection/listbox-range.ts` and `test/listbox-range.test.ts`
- `src/collections/selectionModel.ts`, from `foundation/selection/selection-model.ts` (`createKeySelection` only)
- `src/collections/treeChecked.ts` and `treeChecked.test.ts`, from `foundation/lists/tree-checked.ts` and `test/tree-checked.test.ts`
- `src/collections/treeCollection.ts` and `treeCollection.test.ts`, from `foundation/lists/tree-collection.ts` and `test/tree-collection.test.ts`
- `src/text/locale.ts` and `locale.test.ts`, from `foundation/text/locale.ts` and `test/locale.test.ts`; fixes from 64223f12: c0373e43 (the linear tag split; its token-input half has no counterpart here)
- `src/date/{plainDate,week,format}.ts` and `{plainDate,week,format}.test.ts`, from `packages/core/src/foundation/date/{plain-date,week,format}.ts` and `packages/core/test/date.test.ts`; fixes from c0159a7b: 29dd15f0 (`weekdayNames` `'two-letter'`)
- `src/date/parse.ts` and `parse.test.ts`, from `packages/core/src/foundation/date/parse.ts` and `packages/core/test/date.test.ts` (re-synced: multi-word months, the y-d-m order, a434feb5; eras, 24a5262a) (at `c0159a7b`)
- `src/date/parseEras.test.ts`, from `packages/core/test/parse-date-eras.test.ts` (at `c0159a7b`)
- `src/date/time.ts` and the ported cases of `time.test.ts`, from `packages/core/src/components/date-input/date-input-model.ts` and `packages/core/test/date-input.test.ts`
- `src/primitives/dateInput/dateInputModel.ts` and the ported cases of `dateInputModel.test.ts`, from `packages/core/src/components/date-input/date-input-model.ts` and `packages/core/test/date-input.test.ts`; 64223f12's e028570f not ported, its case kept as a skipped test (R288)
- `src/primitives/dateInput/dateInputPrimitive.ts` (the api and slots) and the api cases of `src/react/parts/dateInput/DateInput.test.tsx`, from `packages/core/src/components/date-input/{date-input-api,date-input-parts,date-input,time-input}.ts` and `packages/core/test/date-input.test.ts`; fixes from 64223f12: 13a20b7f (`input` and `change` on the form after a user's change, with `packages/react/test/date-input-form-events.test.tsx`); fixes from c0159a7b: 4c25b938 (Enter in a segment submits the form, in `segmentBinding.ts`; segments are spans here, so `bindSegmentSubmit` isn't needed)
- The range rules of `src/primitives/dateInput/dateRangeInputPrimitive.ts`, from `packages/core/src/components/date-picker/date-picker-api.ts`
- `src/primitives/calendar/calendarModel.ts` and the ported cases of `calendarModel.test.ts`, from `packages/core/src/components/calendar/calendar-model.ts` and `packages/core/test/calendar.test.ts`
- `src/primitives/calendar/calendarPrimitive.ts` (api and slots, controller dropped) and the api cases of `src/react/parts/calendar/Calendar.test.tsx`, from `packages/core/src/components/calendar/{calendar-api,calendar}.ts` and `packages/core/test/calendar.test.ts`; fixes from c0159a7b: 29dd15f0 (`weekdayFormat`), 7a875ae3 (today's month within `min` and `max`; ca6308f4's preview on pointer leave not taken, see the header), 0410825d (days past `min` and `max` take no focus); 82280139 and c52e8ad5 held already (the 'UI SDK 64223f12 calendar fixes' cases)
- The `pageLocale`, `bindPageLocale` and `localeOf` additions to `src/text/locale.ts`, from `packages/core/src/foundation/text/locale.ts`
- `src/kernel/controller.ts` and `controller.test.tsx`, from `packages/core/src/foundation/kernel/controller.ts` and `packages/core/test/controller-swap.test.ts`; `openResult` in `src/primitives/overlay/overlay.ts` after `foundation/popups/popup-steps.ts` (`result`, `unopened`, `PopupResult`); fixes from 64223f12: 2433a836 (`subscribe`, forwarding to the instance's store when its api has none)
- `src/primitives/dialog/confirm.ts` and `confirm.test.tsx`, from `packages/core/src/components/dialog/alert-dialog.ts` (`createAlertDialogController`, `createConfirm`, `confirm`; on our dialog with `role: 'alertdialog'`, and an `unmount` settle reopens) and `packages/core/test/alert-dialog.test.ts` (on our React dialog parts) (at `64223f12`); fixes from c0159a7b: 855ceed5 (`confirm(payload, { signal })`, with its `alert-dialog.test.ts` cases)
- `src/primitives/drawer/drawerPrimitive.ts`, from `packages/core/src/components/drawer/{drawer,drawer-api}.ts` (on our dialog's state, api and slots; no controller-only parts, outlets, `modalAbove`, `driver`, `physics`, `themeColor` or `preventEdgeSwipe`; a resize handle and a `size` triad from the lab Drawer) (at `64223f12`)
- `src/primitives/drawer/sheet.ts`, from `packages/core/src/foundation/popups/{sheet,sheet-axis,sheet-pointer}.ts` (one pointer driver on `bindDrag`, Web Animations on one curve instead of the fitted spring, a fade under reduced motion; no scroll-snap driver, keyboard inset or effects) (at `64223f12`)
- `src/primitives/drawer/snapPoints.ts`, from `packages/core/src/foundation/motion/snap-points.ts` (at `64223f12`)
- `src/behaviors/motion/gesture.ts` and `gesture.test.ts`, from `packages/core/src/foundation/motion/{spring,velocity,rubber-band,projection,sector}.ts` and `packages/core/test/gesture/{spring,velocity,rubber-band,projection}.test.ts` (one file; `chooseSnapTarget`'s rate, fling speed and skipping default to the drawer's; sector cases from its TSDoc; the drawer's sheet uses the tracker, band and projection) (at `c0159a7b`)
- `src/react/parts/drawer/Drawer.test.tsx` and `drawer.ssr.test.tsx`, from `packages/core/test/{drawer,drawer-snap-points}.test.ts` and `packages/react/test/drawer.ssr.test.tsx` (on our React parts; the `modalAbove`, option hand-over, shortcut and controller cases skipped) (at `64223f12`)
- `src/react/OverlayHost.tsx`, from `packages/react/src/overlays.tsx` (the confirm branch only, with a `confirm` component prop; toasts keep their own region) (at `64223f12`)
- `src/text/number.ts` and `number.test.ts`, from `foundation/number/format.ts`, `foundation/number/parse.ts` and `test/number.test.ts` (the format and parse cases); fixes from 64223f12: b67d81d2 (plural forms only; e7f240f2 and e844918d's cases kept as skipped tests, R288); from c0159a7b: `formatNumberRange` and `formatNumberToParts` (cases in `numberSteps.test.ts`)
- `src/text/numberSteps.ts` and `numberSteps.test.ts`, from `packages/core/src/foundation/number/{steps,scale,keys}.ts` (one file) and the steps, `@ui-sdk/core/number` and scrubbing cases of `packages/core/test/number.test.ts`; the slider's values, Number input, Resizable, gauge, resize and Image cropper take its `clamp` and step grid (at `c0159a7b`)
- `src/text/match.ts` and `match.test.ts`, from `foundation/text/match.ts` and `test/match.test.ts`; fixes from 64223f12: 1b184b44 (a window without events, with `packages/core/test/text-match-window.test.ts`, its `fuzzyScore` half in `fuzzy.test.ts`), f409cea6 (`matchVersion` and the `startsWord` table only)
- `src/text/fuzzy.ts` and `fuzzy.test.ts`, from `foundation/text/fuzzy.ts` and `test/match.test.ts` (the `fuzzyScore` case) (at `64223f12`)
- `src/text/inputHints.ts` and `inputHints.test.ts`, from `foundation/forms/input-hints.ts` and `test/input-hints.test.ts` (plus Wallarm's kinds) (at `64223f12`)
- `src/text/inputHistory.ts` and `inputHistory.test.ts`, from `packages/core/src/foundation/text/input-history.ts` and `packages/core/test/input-history.test.ts` (at `64223f12`)
- `src/text/typeahead.ts` and `typeahead.test.ts`, from `foundation/text/typeahead.ts` and `test/typeahead.test.ts`
- `src/behaviors/popups-and-layers/safeArea.ts`, from `foundation/popups/safe-area.ts`
- `src/primitives/tree/treePrimitive.ts` (`onAction`, `current`, `loadChildren`, the `item-press` expand reason), from `packages/core/src/components/tree/{tree,tree-api}.ts`, with `packages/core/test/tree.test.ts` ported into the c0159a7b block of `Tree.test.tsx` (at `c0159a7b`)
- `src/behaviors/trees/lazyChildren.ts`, from `components/tree/tree-api.ts` (`loadChildren`, lines 566-640)
- `src/behaviors/lists/loadMore.ts` and `loadMore.test.ts`, from `foundation/lists/listbox-search.ts` (`createLoadMore`, lines 227-269) and `test/listbox-rows.test.ts` ("loading more"), with an `accept` filter on `bind`, a re-arm when the count drops, and an optional `last` row key that re-arms a list landing on the asked count; fixes from c0159a7b: f7d6fed9 (a `query` option: a new search asks again at the same count)
- `src/behaviors/lists/asyncOptions.ts` and `asyncOptions.test.ts`, from `foundation/lists/async-options.ts` and `test/listbox.test.ts` ("async options"), with the page number advanced only when a page lands (R105); fixes from 64223f12: 91bea177, b7a82a20 (`minLength`, with `test/async-options-min-length.test.ts`); fixes from c0159a7b: bfa44706 (`setQuery` waits out a composition, with `test/async-options-composing.test.ts`)
- `src/react/usePart.test.tsx` (the upstream cases; the R301 cases are ours), from `packages/react/test/{compose-popover,slot-events}.test.tsx` and the `usePart` cases of `packages/react/test/concurrent.test.tsx` (at `64223f12`)
- `src/react/ListItems.tsx`, from `packages/react/src/list-items.tsx` and the `MenuItems` of `packages/react/src/menu.tsx` (the parts are passed in, the data is checked first, `keywords` dropped; R329) (at `64223f12`)
- `src/react/ListItems.test.tsx` (the late-items cases; the rest are ours), from `packages/react/test/placed-content-late-items.test.tsx` (our Listbox and Command stand in for upstream's `items` lists) (at `64223f12`)
- `src/collections/listData.test.ts` (the `data menu renderers` cases; the rest are ours), from `packages/core/test/menu-data.test.ts` (fields read from `MENU_DATA_SCHEMA`, not the TS checker) (at `64223f12`)
- `src/react/useAsyncOptions.ts` and `useAsyncOptions.test.tsx`, from `packages/react/src/async-options.ts` and `packages/react/test/lifecycle.test.tsx` (the `useAsyncOptions` case)
- `src/primitives/menu/menuPrimitive.ts`, from `components/menu/menu-api.ts`, its order, steps and typeahead on the shared listbox engine (L1-18), with f52f0494 (hidden items out of the keys' reach) (at `64223f12`); `modal`, `tab`, `onAction` with its pending item, the trigger payload and the `window-blur` / `anchor-hidden` closes from `components/menu/menu.ts` and `foundation/popups/popup-behavior.ts` at `c0159a7b`; the context trigger's long press on `bindHold`; fixes from c0159a7b: 16bca200 (a submenu held open after an Escape passes the next one to its parent, `takesEscape`)
- `src/react/parts/menu/Menu.test.tsx` (the hidden-item case), from `tests/specs/menu.spec.ts` (at `64223f12`), as a unit case; 64223f12's e23306f7 not ported, its case from `packages/react/test/author-attributes.test.tsx` kept as a skipped test (R288); the B19 probe cases, from 64223f12's `packages/core/test/{submenu-escape-hover,menu-lifecycle,busy-click,menu-trigger-element}.test.ts`, `packages/react/test/menu-unnamed-radio.test.tsx`, `tests/specs/{menu.enhancements,menubar,alignment}.spec.ts` (fac67bf4, 358d8456, 0da01a3e, 54b7c8d7, 26a13269, 145936f7 active; 2a961bc5 and f8f33019 skipped, R288); the C19 probe cases, from 64223f12's `tests/specs/menu.spec.ts` (553401b2, a07c1cc8); fixes from c0159a7b: 16bca200, its `packages/core/test/submenu-escape-controlled.test.ts` (the `dismissible: false` case left out, our menu has none)
- `src/react/parts/tabs/Tabs.test.tsx` (the hidden-tab case), from `tests/specs/tabs.spec.ts` (at `64223f12`), as a unit case; the `UI SDK c0159a7b disabled and default tabs` cases, from c0159a7b's `tests/specs/{tabs,tabs.enhancements}.spec.ts` and `packages/core/test/tabs-streamed-default.test.ts`; the indicator direction case, from c0159a7b's `packages/core/test/tabs-indicator-direction.test.ts`
- `src/react/parts/toolbar/Toolbar.test.tsx`, `src/react/parts/accordion/Accordion.test.tsx`, `src/react/parts/toggleGroup/ToggleGroup.test.tsx` and `src/react/parts/radioGroup/RadioGroup.test.tsx` (the disabled-but-focusable and read-only cases, and the toolbar cases of `packages/core/test/segmented-control-toolbar.test.ts`, 2d80edd8; the rest are ours), from `tests/specs/{toolbar,accordion,toggle.group,radio}.spec.ts` and `packages/core/test/toolbar-disabled.test.ts` (at `c0159a7b`), as unit cases; the accordion panel, item callback and `openAll` / `closeAll` cases, from c0159a7b's `packages/core/test/accordion.test.ts`, through the React parts
- `src/behaviors/moving-and-resizing/repeat.ts` and `bindRepeat.test.ts`, from `packages/core/src/foundation/direct-manipulation/repeat.ts` (`bindRepeat`; `holdToRepeat` is ours, the pointer hold only) and `packages/core/test/repeat.test.ts` (at `c0159a7b`)
- `src/behaviors/focus-and-keys/focusRecovery.ts` and `focusRecovery.test.ts`, from `packages/core/src/foundation/focus/focus-recovery.ts` and `packages/core/test/building-blocks.test.ts` (the `createFocusRecovery` cases, bound by hand) (at `c0159a7b`)
- `src/behaviors/moving-and-resizing/hold.ts` and `hold.test.ts`, from `packages/core/src/foundation/direct-manipulation/hold.ts` and `packages/core/test/hold.test.ts` (at `c0159a7b`)
- `src/behaviors/moving-and-resizing/spans.ts` and `spans.test.ts`, from `packages/core/src/foundation/direct-manipulation/spans.ts` and `packages/core/test/editor-blocks.test.ts` (the stackSpans, isSpanFree and createSpans cases; a store subscription for `deriveState`, `onConnect` in place of `onDestroy`) (at `c0159a7b`)
- `src/behaviors/moving-and-resizing/area.ts` and `area.test.ts`, from `packages/core/src/foundation/direct-manipulation/area.ts` and `packages/core/test/{rebuilt-blocks,drag-session}.test.ts` (the createArea cases; a disconnect flag for `isDestroying`) (at `c0159a7b`)
- `src/behaviors/lists/swipeActions.ts` and `swipeActions.test.ts`, from `packages/core/src/foundation/direct-manipulation/swipe-actions.ts` and `packages/core/test/editor-blocks.test.ts` (the createSwipeActions cases; `onConnect` in place of `onDestroy`, the offset as `style` and `bindContent` since our attrs carry no style) (at `c0159a7b`)
- `src/behaviors/lists/scrollPicker.ts` and `scrollPicker.test.ts`, from `packages/core/src/foundation/lists/scroll-picker.ts`, `packages/core/src/foundation/motion/wheel-rest.ts` and `packages/core/test/scroll-picker.test.ts` (at `c0159a7b`)
- `src/behaviors/lists/inlineEdit.ts` and `inlineEdit.test.ts`, from `packages/core/src/foundation/lists/inline-edit.ts` and `tests/docs/core/behaviors/create-inline-edit.spec.ts` (as jsdom cases; async commit, `draft`, `commitUnchanged`, `submitOn`, `submitKey`, `tab`, `stopEscape`, `onCancel` and `returnFocus` are ours) (at `c0159a7b`)
- `src/behaviors/lists/overflowFit.ts`, from `packages/core/src/components/combobox/combobox-chips.ts` (`chipsThatFit` and `bindChipsOverflow` lifted out of combobox; sides, a minimum, a tolerance and the `middle` fold are ours; the file is unchanged from `64223f12`) (at `c0159a7b`)
- `src/kernel/modality.ts`, `src/kernel/trusted.ts` and `src/kernel/modality.test.ts`, from `packages/core/src/foundation/kernel/{modality,trusted}.ts` (`trackModality` and `modalityOf` skipped) and `packages/core/test/details.test.ts`; fixes from c0159a7b: 99999a5f (`focusedBefore`)
- `src/kernel/source.ts`, `src/kernel/dispatch.ts`, `src/kernel/source.test.ts` and `src/kernel/dispatch.test.ts`, from `packages/core/src/foundation/kernel/details.ts` (`resolveSource`, `withSource`, `createDetails`; the cause kept per realm at `wds.source@1`) and `input-source.ts` (`changeSource`, `createCommit`, `dispatch`; `notify` added), with `packages/core/test/details.test.ts` and `observe.test.ts` ("createCommit fires …"); fixes from 64223f12: d5c6249e
- `src/kernel/reasons.ts`, from `packages/core/src/foundation/kernel/details.ts` (`ReasonVocabulary`, `ChangeReason`, `ChangeOptions`, `DismissReason`, `isDismissal`, the event type per reason; our event types where ours differ, `back` only for Android's back gesture (ae79760a); `REASON_EVENTS` and `checkEvent` ours) (at `c0159a7b`)
- `src/kernel/createChange.ts` (the source, `withSource`, the `requested` map and the prevented check), from `packages/core/src/foundation/kernel/change.ts` (`changeFrom`); fixes from 64223f12: 60c23848, 926dab87 (`event` takes `undefined` under `exactOptionalPropertyTypes`), a07c1cc8 (`changingTo`, from `packages/core/src/foundation/popups/popup-steps.ts`, as `change.to`)
- `src/kernel/dev.ts`, from `packages/core/src/foundation/kernel/dev.ts` (`expectControlled`, `heardControlled`, `forgetControlled`, `checkPrevented`, `checkFocus`, `exposeShortcuts`, the history ring and the `__UI_SDK__` console view as `__WDS__`, and `checkControlled`'s "both" rule as `checkBoth`; codes added, no strict mode, no devtools hook); fixes from 64223f12: 64223f12 (C2: loaded as `#dev`); fixes from c0159a7b: 39a8b845 (`lateValueWait`)
- `src/kernel/devStub.ts`, from `packages/core/src/foundation/kernel/dev-stub.ts` (our export names; `DEV_CODES` re-exported from `devCodes.ts`) (at `64223f12`)
- `src/kernel/env.ts`, from `packages/core/src/foundation/platform/env.ts` (`isBrowser`, `isRTL`) (at `c0159a7b`)
- `src/kernel/closest.ts`, from `packages/core/src/foundation/kernel/dev.ts` (`distance`, moved out of `dev.ts` with `closest`)
- `src/kernel/watchers.ts` and `src/kernel/watchers.test.tsx`, from `packages/core/src/foundation/kernel/watchers.ts` and `packages/core/test/{agent-later,observe}.test.ts` (connect/disconnect for `whenKept`; realm-global)
- `src/behaviors/core/action.ts`, `action.test.ts`, `src/react/useAction.ts` and `useAction.test.tsx`, from `packages/core/src/foundation/kernel/action.ts`, `packages/core/src/components/button/button.ts` (its press) and `packages/core/test/{toggle,action-source}.test.ts` (a hook instead of a button primitive; no `canceledAction`) (at `64223f12`)
- `src/behaviors/popups-and-layers/dismissal.ts` and `dismissal.test.ts`, from `packages/core/src/foundation/popups/dismissal.ts` and `packages/core/test/dismissal.test.ts` (without `sheet`; our reasons, and an agent's close counts as a dismissal, R356) (at `64223f12`); fixes from c0159a7b: ae79760a (`back`)
- `src/tests/androidBack.ts`, from `tests/fixtures/popup.ts` (`emulateAndroidBack`, `pressBack`, `openCloseWatchers`, ae79760a, on a fake CloseWatcher), used by the Android back cases of `src/behaviors/popups-and-layers/layers.test.ts` and `src/react/parts/{popover/Popover,menu/Menu,select/Select,combobox/Combobox,dialog/Dialog}.test.tsx`, from `tests/specs/{popover,menu,select,combobox,dialog.patterns}.spec.ts` (at `c0159a7b`)
- `src/tests/perf/counts.ts`, `budgets.ts` and `counts.test.ts`, from `tests/perf/{init,budgets}.ts` and `tests/specs/{menu,select,tooltip,popup-open,tabs,toolbar,timeline,accordion,tree}.counts.spec.ts` (the DOM call counters, run in jsdom in the test's own realm, an accessor catching the boxes `mount` assigns, the testing kit's own frames left out; `{ base, perItem, perPair }` bounds for known gaps; the renders, restyle traces, settle frames and docs generator left out; budgets measured here) (at `c0159a7b`)
- `src/behaviors/platform/files.ts` and `files.test.ts`, from `foundation/forms/files.ts` and `test/files.test.ts` (without the paths of dropped folders; Zag's results, R73); fixes from 64223f12: 22db74db (`validate` sees the accepted files), 1a703c3b (file sizes); `pastedFiles` and `pastesText` from c0159a7b's `components/file-input/file-drop.ts`
- `src/behaviors/platform/pasteFiles.test.ts`, from `packages/core/test/file-input-paste-text.test.ts` (at `c0159a7b`)
- `src/behaviors/lists/indicator.ts`, `indicator.test.ts` and `layout.ts`, from `packages/core/src/foundation/selection/indicator.ts` (`directionBetween` from c0159a7b), `packages/core/src/foundation/platform/layout.ts` and `packages/core/test/indicator-template-list.test.ts` (at `64223f12`)
- `src/kernel/writeValue.ts`, from `packages/core/src/foundation/forms/value.ts` (`writeValue`; the plain write also goes through the prototype setter, R258; `watchValue` and `writeFromScript` skipped) and `form.ts` (`dispatchChange`)
- `src/kernel/events.ts` and `src/kernel/events.test.ts`, from `packages/core/src/foundation/kernel/events.ts` (`isComposing` and `isEditing`) and `packages/core/test/is-composing.test.ts`; fixes from 64223f12: 4d5171e8 (`isEditing`, for stick-to-bottom's keys); fixes from c0159a7b: 1966070a, ab6d721a (`ignoredKey` of `foundation/kernel/part.ts`, which `createParts` and the testing kit's `mount` run before slot key handlers and keyboard presses)
- `src/kernel/nameCheck.ts`, from `packages/core/src/foundation/text/name-check.ts` (`checkName` only; `nameFrom` skipped, role list and label-for check added, a check a microtask after mount, confirmed a task later before warning)
- `src/agent/{registry,marks,observe}.ts`, `observe.test.tsx`, `marks.test.tsx` and `gates.test.tsx`, from `packages/core/src/page/observe/*` and `packages/core/test/{observe,agent-marks}.test.ts` (registry state realm-global; a keyless part inside a keyed one, like an accordion item's heading, never names its component; a `data-agent-human` mark that refuses whatever `allow` answers) (a trigger menu is named and disabled by its editor's field, 54187a73) (at `64223f12`)
- `src/kernel/disabled.ts`, from `packages/core/src/foundation/forms/form.ts` (`fieldsetDisabled`, `isDisabledElement`)
- `src/agent/agent.test.tsx`, `act.test.tsx`, `agentLists.test.tsx`, `tools.test.tsx`, `agentLater.test.tsx`, `agentServer.test.ts` and `src/agent/guard.ts`, from `packages/core/src/page/agent/agent.ts`, `packages/core/src/page/agent/guard.ts` and `packages/core/test/agent{,-later,-server}.test.ts` (explicit adapters for verb guessing, test-id refs added, agent clicks marked; `registerTools` warns through `devWarn` with `WDS-B051`; a tab is a keyed `trigger`, and rendered items come in page order); fixes from 64223f12: 75c3588f, 7cfedda2 (a closed combobox refuses an agent's value it lacks, unless `allowCustomValue`; a held value and `emptyItems` count; with `packages/core/test/agent.test.ts`'s combobox cases in `agentLists.test.tsx`; 7c659986's list-of-one cases in `agentLists.test.tsx` and 77a4cfeb's `agent-tools.test.ts` in `tools.test.tsx`) (a trigger menu is named and disabled by its editor's field, 54187a73) (at `64223f12`)
- `src/agent/history.ts`, `src/agent/stage.ts`, `history.test.tsx` and `actionSource.test.tsx`, from `packages/core/src/page/history/{history,stage}.ts` and `packages/core/test/{history,history-live,action-source}.test.ts` with the `stageChanges` cases of `canvas-blocks.test.ts` (a component's state read from its store; `Object.is` with a JSON fallback for `sameValue`; a menu item's `onSelect` stands in for a button's action) (at `64223f12`)
- `src/primitives/fileInput/fileInputPrimitive.ts`, `src/react/parts/fileInput/FileInput.tsx` and `src/react/parts/fileInput/FileInput.test.tsx`, from `components/file-input/file-input-api.ts`, `components/file-input/file-input.ts` and `components/file-input/file-input-dropzone.ts`; fixes from 64223f12: 90a50f2d (`remove` by a file's name); paste, `pasteTarget`, `added` / `removed` / `rejected`, the drag status and the `list` / `item` / `item-remove` parts (`removeItem`, `itemKeydown`, `fileKey`) and the agent's `setValue`, `addFiles` and `clear` (no `open`) from c0159a7b, with cases from c0159a7b's `packages/core/test/file-input.test.ts`, `packages/web/test/file-input-paste-target.test.ts` and `tests/specs/file-input.list.spec.ts`
- `src/primitives/numberInput/numberInputPrimitive.ts`, from `components/number-input/number-input-api.ts` and `components/number-input/number-input.ts`; fixes from 64223f12: 0e710429 (an uncontrolled commit reports the value an `onValueChange` handler replaced); 64223f12's c705ecf3 not ported, its case kept as a skipped test in the NumberInput part tests (R288); c0159a7b's cd5be03b not ported (a stepper press commits nothing here, as Zag), its case kept as a skipped test (R288)
- The B19 probe cases of the NumberInput part tests ('UI SDK 64223f12 number input fixes'), from `packages/core/test/number-input.test.ts` and `packages/react/test/number-input.test.tsx` (b8b25ff9, 5a356dc9, 0e710429, bceabfe9 and 33ce1e0a's cases with a value active, adapted to Zag's unsnapped steps and blur-only clamp; 88e304fe and 33ce1e0a's partial-text case skipped, R288) (at `64223f12`)
- The page-key case of the Listbox part tests, from `packages/core/test/page-keys.test.ts` (c1a9a865; the listbox already paged by 10, R85) and the B19 probe case of 35162ea9, from `packages/react/test/command-empty-announced-once.test.tsx` (at `64223f12`)
- The B19 probe cases of the Select part tests ('UI SDK 64223f12 select fixes'), from `tests/specs/select.search.spec.ts` and `packages/react/test/{select-resting-pointer,select-search-flush-sync,select-value-icon-items,command-empty-announced-once}.test.tsx` and `packages/core/test/busy-click.test.ts` (6d432b03, f1f87a34, f884ac52, 35162ea9 and 145936f7's select half active, adapted to an app-filtered list; 6d432b03's no-match half and b1dcc335 skipped, R288) (at `64223f12`)
- The B19 probe cases of the Field part tests ('UI SDK 64223f12 field fixes'), from `tests/specs/web-lifecycle.spec.ts` and `packages/react/test/{field-description-ids,field-error-ids}.test.tsx` (79d05d19 and e154eadf's first-error case active; 81943edd and e154eadf's own-ids case skipped, R288), and of the Checkbox part tests ('UI SDK 64223f12 checkbox fixes'), from `packages/react/test/checkbox-group-value-order.test.tsx` and `packages/web/test/checkbox-group.test.ts` (091efbe7 active; c81d2023 skipped, R288) (at `64223f12`)
- The B19 probe cases of the Toolbar, Tree, Popover, Command, OTPInput and Dialog part tests and of the toast store tests ('UI SDK 64223f12 <name> fixes'), from `tests/specs/{toolbar,otp-input.kitchen-sink}.spec.ts`, `packages/react/test/tree-hydration.test.tsx`, `packages/web/test/tree-rows.test.ts` and `packages/core/test/{popup-in-form,server-references,toast}.test.ts` (d6174a54, 0df3568a, 6c1ea680, 349836bd's popover half, c6d8fea2, 616434e5, ef6d8ce4 and cfd026e5 active, adapted to nested-mode trees, Zag's OTP cells and our toast store; 349836bd's command half and c4f14ac8 skipped, R288) (at `64223f12`)
- The C19 probe cases of the Dialog, Popover, HoverCard and Select part tests ('UI SDK 64223f12 <name> fixes'), from `packages/core/test/{create-popup,dialog-select-initial-text,popup-exit-release}.test.ts`, `packages/react/test/popover-nested-open-shows.test.tsx` and `tests/specs/{dialog,popover,popover.enhancements,select,hover-card,menu}.spec.ts` (57240688, 708ac1d5, 08e15380, af0d8464, f29cbc41, a07c1cc8 and e1ccd556 active, adapted to our layer stack and Zag's modal-only text selection; 9dca5e21, 07fc806f, 359cbf39, ddee2a45 and 28f70b21 skipped, R288) (at `64223f12`)
- The skipped other-script digits case of the OTPInput part tests, from `packages/core/test/otp-input.test.ts` (a2dfb9e4 not ported, R288) (at `64223f12`)
- `src/primitives/pagination/paginationRange.ts` and `paginationRange.test.ts`, from `packages/core/src/components/pagination/pagination-range.ts` and `packages/core/test/pagination.test.ts` (the range cases)
- `src/primitives/pagination/paginationPrimitive.ts`, `src/react/parts/pagination/Pagination.tsx` and the ported cases of `Pagination.test.tsx`, from `packages/core/src/components/pagination/pagination.ts`, `packages/react/src/pagination.tsx` and `packages/core/test/pagination.test.ts` (the primitive cases; on our kernel, without the focus restore; ours: a page size with its reset) (at `64223f12`)
- `src/primitives/avatar/avatarPrimitive.ts` and `src/react/parts/avatar/Avatar.test.tsx`, from `components/avatar/avatar.ts`, `components/avatar/image-status.ts` and `test/avatar.test.ts`, with Zag's status rules: back to loading on a src change, no idle, removal → error without a callback, `src`/`srcset` only, no delay
- `src/primitives/button/buttonPrimitive.ts`, `src/react/parts/button/Button.tsx` and `Button.test.tsx`, from `packages/core/src/components/button/button.ts`, `packages/core/src/foundation/platform/button.ts` (`buttonElement`, `buttonElementAttrs`), `packages/react/src/button.tsx`, `packages/core/test/button.test.ts`, `packages/react/test/button.test.tsx` and `packages/core/test/svg-button-keys.test.ts` (on our kernel: keys on another host click it, `asChild` for `render`, no `debug` log; ours: the `pending` and `onActionError` options) (at `c0159a7b`)
- `src/behaviors/text-and-numbers/gauge.ts` and `gauge.test.ts`, from `packages/core/src/foundation/gauge/gauge.ts` and `packages/core/test/gauge.test.ts` (the gauge values; style objects for `css()`; ours: `valueText`) (at `c0159a7b`)
- `src/primitives/progress/progressPrimitive.ts`, `src/react/parts/progress/Progress.tsx` and `Progress.test.tsx`, from `packages/core/src/components/progress/progress.ts`, `packages/react/src/progress.tsx`, `packages/core/test/gauge.test.ts` (the progress cases) and `gauge-value-hidden.test.ts` (ours: the value part's `live`; the name check through the kernel's `checkName`) (at `c0159a7b`)
- `src/primitives/meter/meterPrimitive.ts`, `src/react/parts/meter/Meter.tsx` and `Meter.test.tsx`, from `packages/core/src/components/meter/meter.ts`, `packages/react/src/meter.tsx`, `packages/core/test/meter.test.ts` and `gauge-value-hidden.test.ts` (at `c0159a7b`)
- `src/primitives/timeline/timelinePrimitive.ts`, `src/react/parts/timeline/Timeline.tsx` and `Timeline.test.tsx`, from `packages/core/src/components/timeline/timeline.ts`, `packages/react/src/timeline.tsx` and `packages/core/test/timeline.test.ts` (on our roving focus, which prefers a key and has no `onItemsChange`; ours: `interactive`, the marker's `decorative`) (at `c0159a7b`)
- `src/primitives/separator/separatorPrimitive.ts`, `src/react/parts/separator/Separator.tsx` and `Separator.test.tsx`, from `packages/core/src/components/separator/separator.ts`, `packages/react/src/separator.tsx`, `packages/react/test/separator.test.tsx` and `tests/specs/separator.spec.ts` (`decorative` kept in the state; `asChild` for `render`; ours: `separatorAttrs`) (at `c0159a7b`)
- `src/behaviors/fields-and-forms/value.ts`, from `packages/core/src/foundation/forms/value.ts` (`watchValue`, `pageDocument`; `writeValue` stays in `kernel/writeValue.ts` and `afterReset` in `behaviors/form.ts`, no `writeFromScript`) (at `c0159a7b`)
- `src/behaviors/fields-and-forms/textField.ts`, from `packages/core/src/foundation/forms/text-field.ts` (`textFieldApi`, `initialText`, `syncText`, `textFields`, `focusFromSurroundings`; ours: `setValue` in the focused field is one undoable edit, as `nativeField`; the reason type in `kernel/reasons.ts`) (at `c0159a7b`)
- `src/primitives/input/inputPrimitive.ts`, `src/primitives/inputGroup/inputGroupPrimitive.ts`, `src/react/parts/input/Input.tsx`, `src/react/parts/inputGroup/InputGroup.tsx`, `src/react/parts/input/Input.test.tsx` and `src/react/parts/inputGroup/InputGroup.test.tsx`, from `packages/core/src/components/input/input.ts`, `packages/core/src/foundation/kernel/input-source.ts` (as `createChange` and `trackInput`), `packages/react/src/input.tsx`, `packages/react/src/textarea.tsx`, `packages/core/test/input.test.ts`, `text-fields.test.ts` (the input cases), `text-field-default.test.ts`, `textarea.test.ts`, `packages/react/test/input-reset.test.tsx`, `input-cancel-types.test.tsx`, `input-clear-initial.test.tsx`, `agent-text-field-value.test.tsx` and `agent-input-read-only.test.tsx` (ours: `clearOnEscape`, the root writes its native states, `asChild` and `dataSlot` for `render`, no Field wiring) (at `c0159a7b`)
- `src/primitives/passwordInput/passwordInputPrimitive.ts`, `src/react/parts/passwordInput/PasswordInput.tsx` and `src/react/parts/passwordInput/PasswordInput.test.tsx`, from `packages/core/src/components/password-input/password-input.ts`, `packages/react/src/password-input.tsx` and `packages/core/test/password-input.test.ts` (ours: `pressedState`, no `platform/button`, no Field wiring) (at `c0159a7b`)
- `src/primitives/collapsible/collapsiblePrimitive.ts`, `src/react/parts/collapsible/Collapsible.tsx` and `Collapsible.test.tsx`, from `packages/core/src/components/collapsible/collapsible.ts`, `createPendingReason` and `focusPressedTrigger` of `packages/core/src/foundation/disclosure/disclosure.ts`, `packages/react/src/collapsible.tsx`, `packages/core/test/collapsible.test.ts` and `packages/react/test/collapsible-ssr.test.tsx` (on our `bindPanel` and `watchFieldsets`; no `data-state`, no `asleep`/`direct`, the adapter's keys for a non-button trigger) (at `c0159a7b`)
- `src/primitives/resizable/{resizablePrimitive,resizableApi,resizableDom,resizableHandles,resizableLayout,resizableStorage}.ts`, `resizable.test.ts`, `src/react/parts/resizable/Resizable.tsx` and `Resizable.test.tsx`, from `packages/core/src/components/resizable/{resizable,resizable-api,resizable-dom,resizable-handles,resizable-layout,resizable-storage}.ts`, `pressedScrollbar` of `packages/core/src/foundation/platform/scrollbar.ts`, and `packages/core/test/{resizable,resizable-props}.test.ts` (the props cases on React parts; `resizable-selects.test.ts` left out, our kernel has no `selects`; parts paint UI SDK's `live` attributes in `bind`; `em`/`vh`/`vw`, a panel's `disabled`, `doubleClick: 'reset'`, F6, `getIds`/`getPixelSize` and the `wds-resizable:` key are ours) (at `c0159a7b`)
- `src/primitives/rating/ratingPrimitive.ts`, `src/react/parts/rating/Rating.tsx` and `Rating.test.tsx`, from `packages/core/src/components/rating/rating.ts`, `packages/react/src/rating.tsx`, `packages/core/test/rating.test.ts` and `tests/specs/rating.spec.ts` (on our roving focus instead of UI SDK's radio internals; the score a number in the store; no form-associated element, field label or axe case) (at `c0159a7b`)
- `src/primitives/toggle/togglePrimitive.ts`, `src/react/parts/toggle/Toggle.tsx` and `Toggle.test.tsx`, from `packages/core/src/components/toggle/toggle.ts`, `packages/react/src/toggle.tsx`, `packages/core/test/toggle.test.ts` (the toggle cases) and `packages/react/test/toggle-ssr.test.tsx` (no group membership, toolbar membership through our `scope` option, no `data-state`, no `value`; the `icon` slot on our `collections/itemIcon.ts`) (at `c0159a7b`)
- `src/primitives/toggleGroup/toggleGroupPrimitive.ts` (its controller, `toggle` agent action, `data-pressed` and `item-icon` slot), from `packages/core/src/components/toggle/toggle-group.ts`, with the controller cases of `ToggleGroup.test.tsx` from `packages/react/test/toggle-group-controller-values.test.tsx` and the group cases of `packages/core/test/toggle.test.ts` (our `string | null` value kept) (at `c0159a7b`)
- `src/primitives/radioGroup/radioGroupPrimitive.ts` (its `scope` option: the radios join a toolbar's tab stop and arrows, and its disabled; Enter checks there), from `packages/core/src/components/radio/{radio-api,radio-parts}.ts` (2d80edd8) (at `c0159a7b`)
- `src/behaviors/focus-and-keys/rovingScope.ts`, `src/behaviors/focus-and-keys/fieldKeeps.ts` and `fieldKeeps.test.ts`, `src/primitives/toolbar/toolbarPrimitive.ts` (its `link`, `input` and `group` slots, text fields' arrows, the Shift guard and the member scope), `src/react/parts/toolbar/Toolbar.tsx` (`Group`, `Link`, `Input`), `src/react/RovingScopeContext.ts` and `src/react/parts/toolbar/ToolbarScope.test.tsx`, from `packages/core/src/foundation/focus/{roving-scope,collection}.ts` (`fieldKeepsKey`), `packages/core/src/components/toolbar/{toolbar,toolbar-fields}.ts`, `packages/react/src/{toolbar.tsx,toolbar-context.ts}` and the cases of `packages/core/test/{roving,toolbar,segmented-control-toolbar}.test.ts` and `packages/web/test/toolbar-rendered-toggle.test.ts` (a view over our `createRovingFocus`, no server `claim`, the button slot stays `item`, a toggle group's items join as our `item` parts) (at `c0159a7b`)
- `src/primitives/select/selectPrimitive.ts`, from `components/menu/menu-api.ts` (the content keymap; UI SDK has no select API at `220c1a0`), each open level's order and typeahead on the shared listbox engine (L1-18); from c0159a7b's `components/select/select-parts.ts`: the `separator` (`optionSeparatorPart`), `item-icon` / `value-icon`, `select-all` (`listbox-select-all.ts`, over one list's leaves) and `empty` / `status` parts with the result announcements, on the shared `collections/itemIcon.ts` and `listboxSearch.ts` (at `64223f12`)
- `src/primitives/field/fieldPrimitive.ts`, from `components/field/field.ts`, `components/field/field-attrs.ts` (`bindFoundControl`, `errorShown`, the control's `name`) and `components/field/field-set.ts`, with Ark's ids and attributes; fixes from 64223f12: 85b8ff81, 79d05d19 (a found control that takes its role after it arrives); re-synced for the Error part's opt-in `match`, `focused` and `valid`, `name`, a keyed description's own id and `required` read from the controls (at `c0159a7b`); fixes from c0159a7b: 57c49f91 (a control's own `aria-label` keeps the field's label off it), 0129097e (no control inside an element closed to fields), 6eb12cca (a plain button named by the label and its text; a label focuses a popup's button trigger)
- `src/primitives/checkbox/checkboxPrimitive.ts` and `src/react/parts/checkbox/Checkbox.tsx` (a group item's and a parent's write), from `packages/core/src/components/checkbox/{checkbox,checkbox-group}.ts` and `foundation/forms/toggle-control.ts` (the reasons `restore` and `imperative`, the controllers, the browser's restored state at bind, a group's parent with `allValues`, `aria-controls` and `setAll`, and its `required` hidden input and `form`; on our native input, not `toggle-control`; `parentCounts` ours) (at `c0159a7b`)
- The 'UI SDK c0159a7b' cases of the Checkbox and Field part tests, from `packages/core/test/{checkbox,switch,field,field-control-name}.test.ts` and `packages/react/test/field-description-ids.test.tsx` (React parts and real inputs stand in for stand-in elements; a description's own id is opt in by `value`) (at `c0159a7b`)
- `src/behaviors/lists/virtualizer.ts` and `virtualizer.test.ts`, from `foundation/lists/virtualizer.ts` and `test/rebuilt-blocks.test.ts` (the createVirtualizer cases), with a `layers` parent for the findable layers; fixes from 64223f12: 19916579 (a measure moves only the later rows, with `packages/core/test/virtualizer-measure-cost.test.ts`); fixes from c0159a7b: 527002e9 (a row's resize recorded in the next frame), 0bd6b25e (rows first measured after a jump leave the scroller where it was put; a smooth `scrollToIndex` aims at its row)
- `src/behaviors/lists/virtualizer.jump.test.ts`, from `packages/core/test/{virtualizer-jump,virtualizer-resize}.test.ts` (at `c0159a7b`)
- `src/collections/listTouchPress.test.ts`, from `packages/core/test/list-touch-press-blur.test.ts` (at `c0159a7b`)
- The modified-Enter cases of the Command part tests and the StrictMode and touch-press cases of the Autocomplete part tests, from `packages/react/test/{command-modified-enter,autocomplete-strict-mode,autocomplete-touch-blur}.test.tsx` (7a980e3b, 6dc4e60b, 2b8c1074) (at `c0159a7b`)
- The Escape-during-a-drag cases of the Slider part tests (`slider.keydown`'s Escape, 59d2e3f0), from `packages/react/test/slider-escape-drag.test.tsx` (at `c0159a7b`)
- `src/behaviors/lists/stickToBottom.ts` and `stickToBottom.test.ts`, from `foundation/lists/stick-to-bottom.ts` and `test/rebuilt-blocks.test.ts` (the createStickToBottom cases), with `options` as an object or a getter (at `64223f12`)
- `src/behaviors/moving-and-resizing/preview.ts` and `preview.test.tsx`, from `packages/core/src/foundation/direct-manipulation/preview.ts` and `packages/core/test/canvas-blocks.test.ts` (the createPreview cases; our reason names, the slide's cases added) (at `64223f12`)
- `src/behaviors/focus-and-keys/gridFocus.ts` and `gridFocus.test.tsx`, from `packages/core/src/foundation/focus/grid-focus.ts` and `packages/core/test/{rebuilt-blocks,grid-focus-ctrl-ends,grid-cell-moved}.test.ts` (the createGridFocus cases; without `byCell`) (at `64223f12`); fixes from c0159a7b: 551f0d46 (a waiting move given up once the person moves on, and `grid-focus-wait.test.ts`; a disconnect for `onDestroy`)
- `src/behaviors/selection/cellRange.ts` and `cellRange.test.ts`, from `packages/core/src/foundation/selection/cell-range.ts` and `packages/core/test/editor-blocks.test.ts` (the createCellRange cases; without `byCellRange`) (at `64223f12`)
- `src/behaviors/drag-and-drop/autoScroll.ts`, from `packages/core/src/foundation/drag-and-drop/auto-scroll.ts` (at `64223f12`)
- `src/behaviors/lists/findableRows.ts` and `virtualizer.find.test.ts`, from `foundation/lists/findable-rows.ts` (with `supportsHiddenUntilFound` from `foundation/motion/panel.ts`) and `test/virtualizer-find.test.ts`
- `src/behaviors/fields-and-forms/formControl.ts`, from `foundation/forms/control.ts` (`controlSelector`, narrowed, and `findControl`); fixes from c0159a7b: 6eb12cca (the combobox trigger)
- `src/image/cropImage.ts` and `cropImage.test.ts`, from `packages/core/src/foundation/image/crop.ts` and `packages/core/test/image.test.ts` (rotation, flips, circle, `name`/`File`, `ImageBitmap`/`OffscreenCanvas` dropped; DS `exportCrop` semantics)
- `src/primitives/imageCropper/imageCropperGeometry.ts` (`fullCrop`, `cropAt`), from `packages/core/src/components/image-cropper/image-cropper-geometry.ts`
- `src/primitives/imageCropper/imageCropperPrimitive.ts`, `src/react/parts/imageCropper/ImageCropper.tsx` and `src/react/parts/imageCropper/ImageCropper.test.tsx`, from `packages/core/src/components/image-cropper/image-cropper.ts`, `image-cropper-api.ts`, `image-cropper-parts.ts`, `packages/react/src/image-cropper.tsx` and `packages/core/test/image-cropper.test.ts` (frame mode only, with Zag's numbers and ARIA and DS's lifecycle; box mode, rotation, flips, handles and the controller dropped); fixes from c0159a7b: 3e5593a0 (the window's blur ends a pan, where it is, as pointercancel does); `setCrop` and its agent action (frame mode: the width sets the zoom)
- `src/kernel/accessibleName.ts` and `accessibleName.test.ts`, from `packages/core/src/foundation/text/accessible-name.ts` and `packages/core/test/accessible-name.test.ts` (at `64223f12`)
- `src/agent/agentSectionLandmarks.test.tsx` and `agentLabels.test.tsx`, from `packages/core/test/agent-section-landmarks.test.ts`, `packages/web/test/agent-labels.test.ts`, `packages/web/test/agent-labels-property.test.ts` and `packages/core/test/agent.test.ts` (at `64223f12`)
- `src/agent/agentSecurity.test.tsx`, from `packages/core/test/agent-security.test.ts` and `packages/core/test/agent-file-input.test.ts` (our parts stand in for `componentCases`; a plain `type="file"` field for the file input) (at `64223f12`)
- `src/behaviors/fields-and-forms/fieldRoot.ts` and `src/agent/agentSecretField.test.tsx`, from `packages/core/src/foundation/forms/field-root.ts` and `packages/web/test/agent-secret-field.test.ts` (roots in a realm `WeakMap` to each root's re-sync; `Field` parts and `useNativeField` inputs stand in for the web field) (at `64223f12`); fixes from c0159a7b: 0129097e (`closeToFields`, its re-find through the root's re-sync)
- `src/behaviors/fields-and-forms/fieldRoot.test.ts` and `src/react/parts/combobox/ComboboxField.test.tsx`, from `packages/core/test/{field-closed,combobox-field-trigger}.test.ts` and `packages/react/test/{combobox-field-popup-input,author-attributes}.test.tsx` (0129097e, 57c49f91, 6eb12cca; the sheet and server's HTML cases left out), with 57c49f91's cases in the 'UI SDK c0159a7b field' block of `Field.test.tsx` (at `c0159a7b`)
- `src/behaviors/core/looking.ts` and `src/agent/agentLookOpen.test.tsx`, from `packages/core/src/foundation/popups/popup.ts` (`looking`, `withoutFocus`), `packages/core/test/agent-look-open.test.ts` and `packages/web/test/agent-open-list.test.ts` (the set a realm record with `isLooking` added; React parts stand in for `bind`; an open modal `Dialog` around a select stands in for a modal select) (at `64223f12`)
- `src/behaviors/focus-and-keys/returnFocus.ts` and `returnFocus.test.tsx`, from `packages/core/src/foundation/popups/popup.ts` (`openedFrom`, `returnChain`, `returnTarget`, `neighbour` and `returnFocus`; our order, trigger first) and `packages/core/test/{focus-return-everywhere,focus-return-disabled-trigger,mounted-open-focus,initial-focus-fallback,create-popup}.test.ts` (the return-focus cases) (at `64223f12`); fixes from c0159a7b: 99999a5f (focus taken as the content mounted), 318b39bb (`keepFocusInside` while open)
- `src/agent/agentActions.test.tsx`, from `packages/core/test/{agent-file-input,image-cropper,agent}.test.ts` (the file input's `setValue` / `addFiles` refusals, `setCrop`'s limits and refusals in frame mode, the toast region's `pause`) (at `c0159a7b`)
- `src/agent/agentSecretFileInput.test.tsx`, from `packages/web/test/agent-secret-file-input.test.ts` (`FileInput` parts stand in for the web file input; a keyed stand-in lists its files as items) (at `64223f12`)
- `src/agent/agentGroups.test.tsx`, from `packages/core/test/agent-{toggle-value,secret-groups,tree-item-names,hidden-items,one-item-label}.test.ts`, `packages/react/test/{agent-toggle-group-disabled,agent-toggle-own-callback,agent-checkbox-group-items,agent-expand-nowhere,checkbox-group-set-all,toggle-group-controller-values}.test.tsx` and `packages/web/test/agent-hidden-name.test.ts` (React parts stand in for `bind`; a toggle group's items stand in for upstream's single toggles, a checkbox group's for a toggle's own callback, an accordion's open and close for expand and collapse, a listbox for the board primitive, a slider for the resizable) (at `64223f12`)
- `src/agent/agentControls.test.tsx`, from `packages/core/test/agent-{command-run,file-input,field-errors,toggle-value}.test.ts`, `packages/react/test/agent-{command-run,own-run,open-disabled-trigger,shared-dialog-row}.test.tsx`, `packages/web/test/{agent-labels,agent-file-input}.test.ts` and `packages/core/test/agent.test.ts` (React parts stand in for `bind`; a command's rendered items and their `onClick` for its data and `onAction`; a file named by its name only; a test-local primitive with keyed triggers for the dialog controller; the context-area, combobox, hover card and link-action cases skipped) (at `64223f12`)
- `src/agent/agentSweep.test.tsx`, from `packages/core/test/agent-sweep.test.ts` (React parts stand in for `bind`; a one-item Accordion for the collapsible; every action of every entry, and `observe` for secrets, added) (at `64223f12`)
- `src/agent/agent.ts`, from `packages/core/src/page/agent/agent.ts` (as the line for its tests above; re-synced to c0159a7b: b8d3fbbf, 6f2d219f, 4e833542, 49a1ba0a, 7f0ffe63, 7c659986, 77a4cfeb, 3afbcab7, 186f7483; 63621ef6's `withAgentFor` left out for our `by` (R282); a set our kernel's `change` answers true or nothing for counts as already done; a number for a closed list whose items are text is stored as text) (at `c0159a7b`)
- `src/agent/agentModalNames.test.tsx`, `agentNumberLabels.test.tsx` and `agentListing.test.tsx`, from `packages/react/test/agent-modal-names.test.tsx`, `packages/core/test/agent-number-labels.test.ts`, `packages/react/test/agent-{tooltip-on-popup-trigger,snapshot-remount}.test.tsx`, `tests/specs/agent.security.spec.ts`'s display: contents cases and `packages/core/test/agent.test.ts`'s empty-component case (React parts stand in; a test-local stepper for the number-valued lists, and a command's rendered items for its data; the number-valued select cases left out) (at `c0159a7b`)
- `src/agent/agentChangedNothing.test.tsx`, from `packages/core/test/agent-changed-nothing.test.ts` (a `useNativeField` input's set of `''` for an input's clear, `setOpen(false)` for a popover's close, test-local primitives for the number input's increment and the file input's clear; the menubar case skipped; with 4e833542's already-done cases) (at `64223f12`)
- `src/agent/agentLateTake.test.tsx`, from `packages/core/test/agent-late-take.test.ts` (React checkbox parts stand in for `bind`; the owner's late take is a rerender) (at `64223f12`)
- `src/agent/agentInputShape.test.tsx`, from `packages/react/test/agent-input-read-only.test.tsx`, `packages/react/test/agent-single-value.test.tsx`, `packages/core/test/agent-list-args.test.ts`, `packages/react/test/agent-text-field-value.test.tsx` and `packages/core/test/agent.test.ts` (React parts stand in for `bind`; a `useNativeField` input for the Input, Textarea and password input; the segmented control, token input and text-parsing list option left out) (at `64223f12`)
- `src/kernel/order.ts`, from `packages/core/src/foundation/kernel/order.ts` (`isAfter`, `documentOrder`, `inDocumentOrder`, `createOrder`) (at `64223f12`)
- `src/agent/agentPageOrder.test.tsx`, from `packages/core/test/agent-trigger-order.test.ts`, `packages/react/test/agent-nested-page-order.test.tsx`, `packages/web/test/agent-trigger-button.test.ts`, `packages/vue/test/agent-page-order.test.ts` and `packages/solid/test/agent-off-page-order.test.tsx` (React parts stand in for `bind`, Vue, Solid and custom elements; a portal binds a trigger after one it precedes; the collapsible case skipped) (at `64223f12`)
- `src/agent/agentPlaces.test.tsx`, from `packages/core/test/agent.test.ts` and `packages/web/test/agent-marked-places.test.ts` (React parts stand in for `bind` and the custom elements; a one-item Accordion for the collapsible; a select reads its value as its label) (at `64223f12`)
- `src/testing/aria.ts`, from `packages/core/src/testing/aria.ts`; fixes from 64223f12: 203f75c1, 0406bb16
- `src/testing/checkPattern.ts` and `checkPattern.test.ts`, from `packages/core/src/testing/check-pattern.ts` and `packages/core/test/check-pattern.test.ts`; fixes from 64223f12: 203f75c1, 83c18633, 0406bb16, a63834dc, b013fba0 (hand-made markup stands in for upstream's primitives; `settle`'s case from `packages/core/test/testing-settle.test.ts`)
- `src/testing/composite.ts`, from `packages/core/src/testing/composite.ts`
- `src/testing/input.ts`, from `packages/core/src/testing/input.ts` (re-synced: `click`, `hover`, `drag`, `nativeKey`, events marked trusted; `type` exported as `typeText`; our `trustedEvent`) (at `64223f12`)
- `src/testing/markup.ts`, from `packages/core/src/testing/markup.ts` (at `64223f12`)
- `src/testing/schema.ts`, from `packages/core/src/testing/schema.ts` (slot props read from a slot's `props` list and `specs`; a prop declared without a kind parses as a boolean or a string; a list splits on commas or spaces) (at `64223f12`)
- `src/testing/mount.ts` and `mount.test.ts`, from `packages/core/src/testing/mount.ts`, `packages/core/test/testing-kit.test.ts` (its mount and input cases), `packages/core/test/testing-settle.test.ts`, `packages/core/test/mount-announcements.test.ts` and `packages/core/test/mounted-open-focus.test.ts` (re-synced: `root`, `settle`, `settled`, `changes` as `observe` reports them, `drag` onto an element or by a distance; slots render from their definitions the way `createParts` does, with React's attribute and `onChange` semantics; parts land in `instance.parts` and the instance connects, so the agent sees a mount; a string target names a part; `asAgent`, `rerender`; the sortable cases and two dialog-only cases skipped) (at `c0159a7b`)
- `src/testing/parts.ts`, from `partAttrs`, `partState` and `partPresent` of `packages/core/src/foundation/kernel/part.ts`, as `packages/core/src/testing.ts` exports them (they take the instance, the slot and the part's props: our kernel has no part objects) (at `c0159a7b`)
- `src/testing/checkServer.ts`, `checkDirection.ts`, `checkServer.test.ts` and `checkServerNode.test.ts`, from `packages/core/src/testing/{check-server,check-direction}.ts` and `packages/core/test/{testing-kit,server-references,server-references-everywhere,server-kept-work}.test.ts` (their checkServer/checkDirection cases; slots render from their definitions as `mount` does, with React's attribute rules; generic like `mount`; the sortable, progress, meter, timeline and tab indicator cases skipped; every primitive's fixture comes from `src/tests/fixtures.ts`) (at `64223f12`)
- `src/testing/patternContext.ts`, from `packages/core/src/testing/pattern-context.ts`
- `src/testing/patternControls.ts`, from `packages/core/src/testing/pattern-controls.ts`; fixes from 64223f12: 0406bb16
- `src/testing/patternLists.ts`, from `packages/core/src/testing/pattern-lists.ts`; fixes from 64223f12: 203f75c1, 83c18633, 0406bb16
- `src/testing/patternPopups.ts`, from `packages/core/src/testing/pattern-popups.ts`; fixes from 64223f12: 203f75c1, a63834dc
- `src/tests/docs/render.ts`, from `apps/docs/lib/page-markdown.ts` (the page skeleton, `rowList` and `firstSentence`) (at `64223f12`)
- `src/layer.css` and `src/layer.test.ts`, from `packages/core/src/layer.css` and `packages/core/test/layer-css.test.ts` (our `wds-behaviors` layer holding the modal scroll guard rule) (at `64223f12`)
- `scripts/fixtures/consumer-primitive.ts`, from `scripts/package-consumers/core/rating.ts` (our `definePrimitive` and `createParts`) (at `64223f12`)
- `guides/define-a-primitive.md` (at `64223f12`), from `apps/docs/content/docs/core/kernel/define-a-primitive.mdx` (its outline; the rating is ours)
- `guides/customize-a-behavior.md` (at `64223f12`), from `apps/docs/content/docs/core/customize-a-behavior.mdx` (onto our rating, roving focus and React parts)
- `guides/overlays-from-other-code.md` (at `64223f12`), from `apps/docs/content/docs/core/behaviors/bind-layer.mdx` (the persistent layer and "Overlays From Other Code" sections)
- `guides/build-a-component.md` (at `64223f12`), from `packages/core/skills/ui-sdk/references/create-component.md` (the read-first list and the spec checklist) and `apps/docs/content/docs/core/build-a-component.mdx`
- `guides/testing.md` (at `64223f12`), from `packages/core/skills/ui-sdk/references/testing.md` (the tool table, break it on purpose and the jsdom section)
- `guides/agents.md` (at `64223f12`), from `apps/docs/content/docs/agents/connect-an-agent/{index,your-components}.mdx` (the bridge and the marks)
- `skills/wallarm-ui/SKILL.md` (at `64223f12`), from `packages/core/skills/ui-sdk/SKILL.md` (onto DS, behaviors and the DS recipes; the header follows the front matter)
- `skills/wallarm-ui/references/{build-from-ds,create-component,styles,agent-ready,testing,patterns,report-a-bug}.md` (at `64223f12`), from `packages/core/skills/ui-sdk/references/{build-interface,create-component,styles,agent-ready,testing,patterns,report-a-bug}.md` (build-from-ds goes through the DS MCP; patterns keeps the shapes our behaviors support; bugs go to `wallarm/design-system`)
- `src/text/caret.ts`, `textEditor.ts` and `caret.test.ts`, from `foundation/text/caret.ts`, `foundation/text/text-editor.ts` (types only), `test/caret-composition.test.ts` and `test/text-field-stopped-input.test.ts` (`activeElement` inlined; `text-field-shadow-root.test.ts` skipped, D12) (at `64223f12`)
- `src/kernel/undoStack.ts` and `undoStack.test.ts`, from `foundation/kernel/undo-stack.ts` and `test/rebuilt-blocks.test.ts` (the undo case) (at `64223f12`)
- `src/primitives/tokenInput/tokenInputModel.ts` and `tokenInputModel.test.ts`, from `components/token-input/token-input-model.ts` and `test/token-input-model.test.ts` (its `createUndoStack` cases run against `kernel/undoStack.ts`; `unescape` renamed `unescapeText`) (at `64223f12`)
- `src/primitives/tokenInput/tokenInputPrimitive.ts`, `tokenInputView.ts`, `tokenInputEditing.ts` and `tokenInput.test.ts`, from `components/token-input/{token-input,token-input-api,token-input-parts,token-input-view,token-input-editing}.ts` and `test/token-input.test.ts` (positional writes, R337; no controller or `bindInternals`; the editor rule in the `wds-behaviors` layer) (at `64223f12`); fixes from c0159a7b: c01fbeab (each inserted token announced, with `packages/core/test/token-input-insert-announce.test.ts`), ce1138f1 (a caret after a lone anchor that follows a host), 1b874abe (no hidden label in `renderStaticHtml`, with the `tests/specs/csp.spec.ts` case as a unit case)
- `src/react/parts/tokenInput/TokenInput.tsx` and `TokenInput.test.tsx`, from `packages/react/src/token-input.tsx` and `packages/react/test/token-input.test.tsx` (on `createParts`: a `div` root, its own `FormInput` part, no field context; tests locate by test id and `data-token-id`) (at `64223f12`); fixes from c0159a7b: ce1138f1 (with `packages/react/test/token-input-caret-after-token.test.tsx`), 1b874abe (`renderStaticHtml` without `describe`)
- `src/primitives/triggerMenu/triggerMatch.ts` and `triggerMatch.test.ts`, from `components/trigger-menu/trigger-match.ts` and `test/trigger-match.test.ts` (at `64223f12`)
- `src/primitives/triggerMenu/triggerMenuLevels.ts` and `triggerMenuSelect.ts`, from `components/trigger-menu/{trigger-menu-levels,trigger-menu-select}.ts` (string values; the types they need from `trigger-menu.ts` live in `triggerMenuPrimitive.ts`) (at `64223f12`); fixes from c0159a7b: a804a0a6
- `src/primitives/triggerMenu/triggerMenuPrimitive.ts`, `triggerMenuKeyboard.ts` and `triggerMenu.test.ts`, from `components/trigger-menu/{trigger-menu,trigger-menu-api,trigger-menu-parts,trigger-menu-keyboard}.ts`, `test/fake-editor.ts` and `test/trigger-menu{,-controlled-status,-editor-release,-parts-unbind}.test.ts` (positional writes, R337; our overlay, R338; no controller option) (at `64223f12`); fixes from c0159a7b: c58c9d09, e0a85bea, a804a0a6, e8f7407d, c615d15f (keys from the editor's own document, with `test/trigger-menu-iframe-keys.test.ts`; `checkEvent` in `src/kernel/reasons.ts` matches an iframe's event constructors) (and `test/trigger-menu-highlight.test.ts`, the `agent-trigger-menu.test.ts` case of a menu kept closed)
- `src/react/parts/triggerMenu/TriggerMenu.tsx` and `TriggerMenu.test.tsx`, from `packages/react/src/trigger-menu.tsx` and `packages/react/test/{trigger-menu-kept-empty,token-input-trigger-menu-aria,agent-trigger-menu-editor-name,agent-trigger-menu-read-only}.test.tsx` (on `createParts`: no root element, the nearest TokenInput's editor; tests locate by test id) (at `64223f12`); fixes from c0159a7b: the tests of c58c9d09 (`token-input-submit-menu-open`), e0a85bea (`trigger-menu-editor-escape`, `trigger-menu-escape-handled`) and a804a0a6 (`packages/core/test/agent-trigger-menu.test.ts`)
- The primitive Storybook virtualizer story (`packages/behaviors/stories/Virtualizer.stories.tsx`, `Ledger`), from `examples/behaviors/react/virtualizer.tsx`
- The primitive Storybook stick-to-bottom story (`packages/behaviors/stories/StickToBottom.stories.tsx`, `BuildLog`), from `examples/behaviors/react/stick-to-bottom.tsx` (on `useStickToBottom`, not a primitive) (at `64223f12`)
- The primitive Storybook preview story (`packages/behaviors/stories/Preview.stories.tsx`, the picker built on the page), and the lab's copy of its picker (`packages/design-system/src/lab/docs/behaviors/examples/preview.primitive.ts`), from `examples/behaviors/react/preview.tsx` (a table's density, with an agent's suggestion) (at `64223f12`)
- The primitive Storybook canvas story (`packages/behaviors/stories/Canvas.stories.tsx`, `NodeEditor`), from `examples/experiments/react/canvas.tsx`
- The Behaviors Lab agent view test (`packages/design-system/src/lab/tests/agentView.test.tsx`), from `tests/specs/agent.rules.spec.ts` (every lab story for the shared fixtures, in jsdom) (at `64223f12`)
- The primitive Storybook agent view test (`packages/behaviors/stories/agentView.test.tsx`), from `tests/specs/agent.rules.spec.ts` (every primitive story, in jsdom) (at `64223f12`)
- The Behaviors Lab canvas examples (`packages/design-system/src/lab/components/Canvas/examples/`), from `examples/behaviors/react/`, and the lab `Canvas` (`packages/design-system/src/lab/components/Canvas/`), from `examples/experiments/react/canvas.tsx`

---


                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright 2026 Vercel, Inc.

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
