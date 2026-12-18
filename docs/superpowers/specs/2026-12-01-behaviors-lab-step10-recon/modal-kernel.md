# Step 10 recon: modal kernel (Dialog / Drawer / SearchModal / Tour)

Read-only recon, 2026-12-01, branch `ispashkov/feat-behaviors`.

Path prefixes:
- `B/` = `packages/behaviors/src/`
- `DS/` = `packages/design-system/src/`
- `Z:<pkg>/` = `node_modules/.pnpm/@zag-js+<pkg>@1.43.3/node_modules/@zag-js/<pkg>/dist/`
- `U/` = UI SDK clone `.../scratchpad/uisdk/packages/core/src/`

Scope: what the kernel has and lacks for **modality**. Per-component API and parity detail is
covered only where it bears on the kernel. Other recon files cover each component in depth.

---

## 0. TL;DR

- The kernel has a layer stack (Escape, outside press, focus-outside, logical parents, `--layer-index`),
  presence (exit animation), positioning, a *flowing* Tab proxy, Zag's initial-focus rule and
  focus return on close. **It has no modality at all**: no Tab trap, no scroll lock, no
  `inert`/`aria-hidden` outside, no pointer blocking, no persistent layers (toasts), and no
  layer-style mirroring to backdrop/positioner. Step 3 spec §2 deferred all of these to "step 5
  with Dialog" (`docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md:37`).
- UI SDK `foundation/popups/modal.ts` (`lockScroll`, `inertOutside`, `measureScrollerEarly`) and the
  `trap` branch of `popup.ts` `keydown` (`U/foundation/popups/popup.ts:1269-1350`) are directly
  portable. They are framework-free and depend only on `on`, `setStyle`, `writeStyle`, `isIOS`
  and `persistentLayers`.
- Main parity deltas against Zag, which are named oracle bugs or decisions: iOS lock (Zag fixes
  `position: fixed` on the body, UI SDK guards touch); `aria-hidden` plus body
  `pointer-events: none` (Zag) against `inert` (UI SDK); a click on a toast dismisses an Ark
  modal (to probe).
- The transition is the real risk. Two independent stacks (`wds.layers@1` and Zag's module
  `layerStack`) mean independent `--layer-index`, double Escape and cross outside presses. An Ark
  modal also sets `pointer-events: none` on `<body>`, so **a lab popover portaled to the body
  inside a DS Ark Dialog cannot be clicked**. The user dropped the bridge (step 3 §4), so the lab
  Dialog story must hold lab overlays only. One cheap Zag-parity rule, "an `aria-controls` /
  `aria-expanded` controlled element counts as inside", makes most mixed cases tolerable.

---

## 1. DS public API (what the twins must cover)

### Dialog (`DS/components/Dialog/`)
- `Dialog` is a thin `Drawer` with `kind='dialog'` and width defaults small 400, medium 560, large 960,
  min 400, max 1130 (`Dialog.tsx:7-12`, `constants.ts`). `DialogProps = DrawerProps`, so it also exposes `kind`.
- Parts: `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`,
  `DialogBody`, `DialogFooter`, `DialogFooterControls`, `DialogClose`, `DialogPositioner`
  (`index.ts`). Most re-export the Drawer parts.
- `DialogContent` (`DialogContent.tsx:18-64`) renders `DrawerPortal` > `DrawerOverlay` (when
  `overlay`) > `DialogPositioner` (`fixed inset-0 flex center p-32`, `DialogPositioner.tsx:9-16`) >
  `Ark Dialog.Content`. It sets `data-has-nested-same` and `--nested-same-kind-count` (DS-owned, see
  `DrawerNestingContext.tsx`) for the pushed-back scale and translate. It has no `data-slot`
  (convention violation).
- Stories (`Dialog.stories.tsx`): Basic, WithFooter, WithDescription, WithFooterLeftActions,
  Sizes, CustomSizes, Scrollable, WithInputAtEdge, WithInputAtEdgeScrollable, WithNestedDrawer,
  WithNestedSelect, WithNestedCalendar, Controlled, NoClosableOnEsc, NoOverlay, WithNested,
  WithTabs.
- e2e (`Dialog.e2e.ts`): 9 visual tests. Interaction tests: no push-back for a nested drawer
  (`:117`); select, menu and calendar **stack above a nested dialog**, probed with
  `elementFromPoint` (`:138`, `:173`, `:202`); trigger opens; overlay click closes; close button
  closes; nested trigger opens. Accessibility tests: Escape closes; `closeOnEscape=false` keeps it
  open.
- Unit (`Dialog.test.tsx`): analytics pass-through on content, trigger, close and `asChild`. The
  header auto-renders a close unless one is given. `aria-describedby` follows the presence of a
  description. Nesting registers ancestor ids.

### Drawer (`DS/components/Drawer/`)
- Root props (`Drawer.tsx:8-41`): `open`, `onOpenChange(open)`, `closeOnEscape=true`,
  `closeOnOutsideClick=true`, `overlay=true`, `modal=true`, `width`, `minWidth`, `maxWidth`,
  `kind`, `onInteractOutside(ArkEvent)`, `onEscapeKeyDown(KeyboardEvent)` and `data-testid`. It
  has no `defaultOpen`; `useControlled` stands in for it (`DrawerContext/DrawerProvider.tsx:40`).
- `DrawerRoot` adds the following to Ark (`DrawerRoot.tsx:66-99`):
  - `ids.content`;
  - `onRequestDismiss=keepOpenUnlessAncestorCloses`, so only a React-ancestor layer may cascade a dismissal (`:39-43`);
  - `onFocusOutside=ignoreProgrammaticFocusOutside(modal)`: a modal never closes on focus-outside, and a non-modal one ignores focus landing in an exiting dialog (`:50-55`);
  - `lazyMount`, `unmountOnExit`;
  - `useNonModalFocusReturn`, because Zag returns focus only through the modal trap (`useNonModalFocusReturn.ts:30-87`).
- These all exist to work around Zag. The kernel's logical parents and its "only layers open when
  the cause happened" rule (`B/behaviors/layers.ts:109-131`) remove the first two by design.
- Unit (`Drawer.test.tsx`): onEscapeKeyDown and onInteractOutside fire (`:188-238`). Overlay
  hand-off (`:389-505`): a Dialog that closes while a Drawer mounts keeps the Drawer open; only an
  ancestor dismisses. Focus-outside, modal against non-modal (`:507-577`). Non-modal focus return,
  6 cases (`:579-748`). Stacking without a Zag layer: the `--layer-index` fallback (`:750`).
- e2e (`Drawer.e2e.ts`): non-modal Escape returns focus to the trigger (`:298`). The close button
  does not scroll the page (`:310`). A click on the page dismisses without refocusing the trigger
  (`:326`). There are also stacking tests like the Dialog ones.

### SearchModal (`DS/components/SearchModal/`)
- Root `open`, `onOpenChange(open)`, `onQueryChange`, `data-testid` (`SearchModal.tsx:8-13`). A
  global Cmd/Ctrl+K `keydown` listener on the document toggles it, never prevented by a modal
  (`:35-45`). `Ark Dialog.Root` runs with `closeOnEscape`, `closeOnInteractOutside`, `lazyMount`
  and `unmountOnExit`. The trap, scroll lock and aria-hidden come from Zag by default, since it
  is modal.
- Content: the input is focused a frame after mount (`SearchModalContent.tsx:27-31`), on top of
  Zag's trap initial focus. Up and Down rove a DOM-focused index; Enter clicks the item. The
  positioner `z-[calc(var(--drawer-overlay-z-index)+1)]` = 41 **ignores `--layer-index`**
  (`:61`). This is an oracle-bug candidate: a SearchModal opened above an open Drawer (overlay 40
  + 20k) sits under it.
- No e2e file.

### Tour (`DS/components/Tour/`)
- `TourProps extends Omit<ArkUiTour.RootProps,'children'>` (`Tour.tsx:7`), so Ark types sit in
  the public API, and `useTour` wraps Ark `useTour` (`useTour.ts:2`). Static `z-50` on content and
  positioner (`TourContent.tsx:7`, `TourPositioner.tsx:22-28`). Focus goes to the last action
  trigger per step (`TourContent.tsx:42-55`). ArrowRight is blocked while a step has an `effect`.
- The Zag tour is **not** a Zag layer. It is a branch (`Z:tour/tour.machine.mjs:456-461`). It
  traps focus over **two containers**, the content and the target, with no return focus
  (`:462-473`). Escape is handled in document capture with `stopPropagation` (`:408-420`). An
  outside press is ignored inside the target rect (`:439-444`). There is no scroll lock and no
  aria-hidden; `preventInteraction` sets `inert` on the target only (`:525`).
- e2e (`Tour.e2e.ts`): Escape dismisses (`:228`); **Tab is trapped within the content** (`:236`);
  Arrow keys navigate; ArrowRight is blocked during an effect (`:250`).

---

## 2. What Ark/Zag does today (modal path, Zag 1.43.3)

`Z:dialog/dialog.machine.mjs`:
- Props (`:10-24`): `modal` defaults to true. `trapFocus = modal`, `preventScroll = modal`,
  `closeOnInteractOutside = modal && role!=='alertdialog'` (DS overrides it with its own default
  `true`), `closeOnEscape = true`, `restoreFocus = true`. `alertdialog` sets `initialFocusEl` to
  the close trigger.
- `open` effects (`:55`): `trackDismissableElement`, `trapFocus`, `preventScroll`,
  `hideContentBelow`. Entry: `checkRenderedElements`, a rAF that sets `aria-labelledby` /
  `aria-describedby` only if the title or description exists, and `setInitialFocus` (non-trap
  only, rAF).
- `trackDismissableElement` (`:121-149`):
  - `type: 'dialog'`, `defer: true`: listeners attach a frame late, which the
    `Drawer.e2e.ts:331-337` retry loop works around.
  - `pointerBlocking: modal`; `layerStyleTargets: [backdrop, positioner]`.
  - `exclude`: all triggers.
  - `onEscapeKeyDown` and `onInteractOutside` let `preventDefault` veto. Each close sends
    `CLOSE` → `onOpenChange({open:false})`, with no reason.
- `trapFocus` (`:154-178`) → `Z:focus-trap`:
  - Activates in a rAF. Initial focus is `getInitialFocus`: `initialFocusEl`, then
    `[data-autofocus],[autofocus]`, then the first tabbable without `data-no-autofocus`, then the
    content (`Z:dom-query/initial-focus.mjs:6-16`). The kernel copy is
    `B/primitives/popover/popoverPrimitive.ts:50-53`.
  - On close it returns focus to `finalFocusEl`, then the active trigger, then the first trigger
    (`data-ownedby`), then the element focused before opening. It does so after
    `setTimeout(0)`, and only if focus is on `<body>`, inside the trap or inside another trap
    (`Z:focus-trap/focus-trap.mjs:288-296, 591-596`). It passes `{focusVisible:true}` only when
    the last interaction was the keyboard.
  - Focus is enforced by a capture `focusin` with `stopImmediatePropagation` and a refocus
    (`:71-127`). Controlled elements count as inside (`:483`). There is one trap stack: a new
    trap pauses the one below.
- `preventScroll` → `Z:remove-scroll/index.mjs`:
  - Ref-counted per document (`:61-80`).
  - Sets `data-scroll-lock` on the body and `--scrollbar-width` on the html element (`:25-27`).
  - The scroller is html if it overflows, else the body. It gets `overflow:hidden` and
    `padding-right: <scrollbar>px`, which **overwrites** any existing padding, unless the
    scrollbar gutter is stable (`:28-36`).
  - iOS: body `position:fixed; top:-scrollY; left; right:0`, then `scrollTo` back on release
    (`:37-55`).
- `hideContentBelow` → `Z:aria-hidden` `ariaHidden([content], {defer:true})`:
  - `hideOthers` sets `aria-hidden="true"` and `data-aria-hidden` on every sibling along the
    content's ancestor path.
  - It keeps elements controlled by expanded `aria-controls`, and skips script, `status`,
    `aria-live` and `[data-live-announcer]` (`walk-tree-outside.mjs:15-20, 36-41`).
  - It runs **once** a frame after opening, so nodes added later stay exposed.
  - It uses `aria-hidden`, **not** `inert`.
- Pointer blocking (`Z:dismissable/pointer-event-outside.mjs:37-74`): body `pointer-events:none`
  and `data-inert` in a microtask. Every Zag layer node at or above the top blocking layer gets
  `pointer-events:auto`, kept by a MutationObserver (`:6-27`). The backdrop and positioner inherit
  `none`. A backdrop "click" therefore targets `<html>`, which counts as an outside press, and the
  dialog closes.
- Layer metadata (`Z:dismissable/layer-stack.mjs:86-98, 132-145`): `--layer-index`, `data-nested`,
  `data-has-nested` and `--nested-layer-count` on the content, mirrored onto the style targets
  (backdrop and positioner) with `--z-index` = the content's computed z-index. Removing a layer
  that has layers above it **dismisses those** through `layer:request-dismiss` (`:72-77`). That
  is why `DrawerRoot` needs `keepOpenUnlessAncestorCloses`.
- Connect (`Z:dialog/dialog.connect.mjs`):
  - Trigger: `aria-haspopup=dialog`, `aria-expanded`, `aria-controls` (always), `data-state`.
  - Backdrop and content: `hidden` while closed, `data-state`.
  - Positioner: `pointer-events:none` when closed **or non-modal** (`:59`).
  - Content: `role`, `tabIndex=-1`, `aria-modal`, `aria-labelledby` / `aria-describedby` when
    rendered, `pointer-events:auto` when non-modal (`:78`).
  - The close trigger calls `stopPropagation` on click (`:117`).
- DS CSS reads only `data-state`, `--layer-index` (positioner and overlay) and the DS-owned
  `data-has-nested-same`. Nothing in DS or consumers reads `data-scroll-lock`, `data-inert`,
  `data-aria-hidden` or `--scrollbar-width`: a grep of `DS/` and `~/Projects/wallarm` finds 0.
- z-index (`DS/theme/components/drawer.css:1-8`): overlay `40 + i*20`, positioner `50 + i*20`,
  where `i` = the Zag `--layer-index` over **all** Zag layers. Selects, menus, popovers and
  calendars use the same positioner formula (`DS/components/{Popover,DropdownMenu}/classes.ts`,
  `Calendar/CalendarContent.tsx:36`, `Overlay/Overlay.tsx:19`).

---

## 3. UI SDK equivalent (what is portable)

- `U/foundation/popups/modal.ts` (366 LOC, framework-free). **Port as is.**
  - `lockScroll(doc, modal?)` (`:29-51`): ref-counted with a token. `freezeScroller` uses
    `scrollbar-gutter: stable` when supported, else `padding-right: padding + scrollbar` (keeps
    existing padding). It sets `scroll-behavior:auto` and `--scrollbar-width`.
  - `measureScrollerEarly(doc)` (`:113-119`) measures before the render (performance).
  - iOS: `guardTouch` contains overscroll through a `@layer` rule and `data-scroll-guard`, and
    cancels page-owning `touchmove` through `touchOwner` (`:209-275`). It **never** fixes the
    body.
  - `inertOutside(keep[])` (`:332-361`): `inert` on every sibling along each kept element's
    ancestor path, across shadow roots. Ref-counted per element through a shared WeakMap. It
    keeps live regions (`[aria-live]:not(off)`, `status`, `alert`, `log`, `output`) and
    `persistentLayers()`. It returns `release & { keep(el) }`, so a child popup opened later can
    be exempted.
- `U/foundation/popups/popup.ts`:
  - `Modal = boolean | 'pointer' | 'trap-focus'` and `modalTriple` → `{consumeOutsidePress,
    trapFocus, inertAndLock}` (`:75-136`).
  - `freezePage` / `thawPage`: the freeze waits until after paint, keeps the backdrop, persistent
    elements and layers above, then runs `lockScroll` and then `inertOutside`; focus left on the
    page moves in (`:1042-1105`).
  - Layers beneath call `layer.keep(part)` for a layer that shows above them (`:1127-1140`).
  - Tab modes `trap | flow | close | native` (`:1269-1350`, `popup-behavior.ts:4-60`). The trap
    handles positive tabindex and WebKit/Firefox radio-group skipping.
  - `initialFocusPlan(opener)` (`:157-165`): hover and initial-open move no focus; touch focuses
    the popup itself, so no on-screen keyboard appears. Zag has neither rule.
  - `PopupFocusTarget` for `finalFocus` (`:66-71`): trigger, then before-open element, then the
    parent popup's trigger, then the nearest survivor.
- `U/foundation/platform/layers.ts`:
  - Its `Layer` shape (`:7-48`) includes `modal`, `shield`, `keep`, `blocking`, `exiting`,
    `overBackdrop` and `returnTarget`.
  - `bindPersistentLayer(el)` (`:80-91`): toast regions stay live over modals, and presses in
    them never dismiss.
- `U/foundation/focus/tabbable.ts`: `tabbables`, `isTabbable`, `nextTabbable`,
  `positiveTabStops`, `radioGroup` and `focusables`. These replace the kernel's ad hoc
  `FOCUSABLE`/`tabbables` in `popoverPrimitive.ts:33-47`, which has a ponytail note about radio
  groups.
- `U/foundation/kernel/modality.ts`: `restoreFocus(el)` / `moveFocus(el)` mark programmatic focus,
  so a tooltip on the element that receives focus does not open. This is already a kernel concern
  through the Tooltip.
- **Not portable / do not adopt now:**
  - The top layer (`showPopover()` on the popup and backdrop, `popup.ts:905-935`): a top-layer
    lab Dialog would cover every z-index-stacked Ark overlay opened from inside it during the
    transition, and DS CSS z-index tokens would stop mattering.
  - `outsidePress: 'click'` for dialogs (`popup-behavior.ts:83`): Zag dismisses on pointerdown.
  - CloseWatcher / Android back, `blocking` (shortcut pausing) and sheets: no DS oracle;
    additive later.

---

## 4. Kernel fit

### Exists
| Need | Where |
| --- | --- |
| Layer stack, one realm across package copies (`wds.layers@1`) | `B/behaviors/layers.ts:50-54` |
| Escape to the top layer; a refusing popover still takes the key | `layers.ts:166-176` |
| Outside press (mouse: next frame after pointerdown; touch: on click), scrollbar exemption, box-hit rule, only layers open at the cause | `layers.ts:115-164` |
| Focus-outside dismissal | `layers.ts:158-163` |
| Logical parents through `LayerParentContext` (portal-agnostic nesting) | `layers.ts:56-60`, `B/react/LayerParentContext.ts` |
| `--layer-index` on the layer element | `layers.ts:196-200` |
| Positioner `--z-index` mirror | `B/behaviors/position.ts:119-121` |
| Presence / exit animation, `mounted` | `B/behaviors/presence.ts`, `B/primitives/overlay.ts:38-57` |
| Initial focus (Zag rule), focus return on close (Ark rules), proxy (flow) Tab | `popoverPrimitive.ts:50-53, 97-106, 68-87, 145-155` |
| Live-region announcer (`[data-announcer]`, `aria-live`), kept by any inert-outside | `B/behaviors/announce.ts:20-35` |
| Visual viewport / keyboard / safe area (iOS) | `B/behaviors/visualViewport.ts` |
| Portal, DS portal container | `B/react/Portal.tsx`, `DS/lab/Popover/usePortalContainer.ts` |

`B/behaviors/viewport.ts` is the canvas pan/zoom viewport; it is unrelated to modality.

### Missing, with proposed APIs (UI SDK names)

1. **`B/behaviors/modal.ts`**: a port of `U/foundation/popups/modal.ts`, with the realm key
   `Symbol.for('wds.modal@1')`.
   ```ts
   lockScroll(doc?: Document, modal?: HTMLElement): () => void
   measureScrollerEarly(doc: Document): void
   inertOutside(keep: HTMLElement[]): (() => void) & { keep(el: HTMLElement): () => void }
   scrollLockStyles(...), touchOwner(...) // exported for tests, as in UI SDK
   ```
   It needs a tiny `setStyle(el, prop, value) => restore` and `writeStyle(doc, id, css)` (port
   `U/foundation/platform/style.ts`), plus `isIOS()`, ported from `U/foundation/platform/env.ts`.
   The kernel has no `isIOS` today: `B/behaviors/keyboard.ts` does not define one.
2. **`B/behaviors/tabbable.ts`**: a port of `U/foundation/focus/tabbable.ts` (`tabbables`,
   `isTabbable`, `nextTabbable`, `positiveTabStops`, `radioGroup`, `focusables`). Move
   `initialFocus` and `isFocusable` from `popoverPrimitive.ts` here, and re-export them for the
   existing callers.
3. **`B/behaviors/popupTab.ts`**: `bindPopupTab(content, { mode: () => PopupTab, trigger })` with
   `type PopupTab = 'trap' | 'flow' | 'close' | 'native'`, ported from `popup.ts:1269-1350`.
   `proxyTab` (`popoverPrimitive.ts:68-87`) becomes `mode:'flow'`. Tour needs multi-container
   trap support (`containers: () => Element[]`, Zag tour: content + target).
4. **`layers.ts` extensions** (keep `wds.layers@1` compatible: add fields, never reshape;
   otherwise bump to `@2`):
   - `LayerPreset` += `'dialog'`.
   - `LayerOptions.modal?: () => boolean`. When true, the layer is `freezing`: it shields outside
     presses to the layers below and ignores focus-outside. This matches DS
     `ignoreProgrammaticFocusOutside` (`DrawerRoot.tsx:50-55`).
   - `LayerOptions.styleTargets?: () => Element[]` mirrors `--layer-index` onto the backdrop and
     positioner, as Zag `layerStyleTargets` does. DS CSS reads the index on the **overlay and
     positioner**, not the content (`Overlay.tsx:19`, `Drawer/classes.ts:59`).
   - `Layer.keep?: (el) => () => void` exposes the inert exemption to layers opened above.
     `pushLayer` calls `keep` of each modal below for a layer that shows above it, as UI SDK
     `popup.ts:1127-1140` does.
   - `bindPersistentLayer(el): () => void` (UI SDK name) for toast regions and, later, the lab
     Toaster. Persistent elements are never made inert and presses in them never dismiss.
   - `owns()` follows **controlled elements**: an element with `aria-expanded="true"` and
     `aria-controls=id`, whose target has a role in `{menu, listbox, dialog, grid, tree, region,
     application}` and no `aria-modal`, counts as inside. This is Zag parity
     (`Z:dom-query/controller.mjs:5-37`, used by `Z:interact-outside` `:72` and the focus trap
     `:483`). It is also the only cheap mitigation for an Ark popover inside a lab Dialog.
   - Not needed: Zag's "removing a layer dismisses the ones above" cascade. Its absence is the
     fix that `keepOpenUnlessAncestorCloses` and consumer `preventDialogLayerDismissal`
     hand-build today.
5. **Focus**:
   - `restoreFocus(el)` / `moveFocus(el)` (UI SDK `kernel/modality.ts:188-208`).
   - A `finalFocus` chain: trigger, then the before-open element, then the parent layer's
     trigger, then nothing.
   - Zag's guard: return focus only if focus is on the body or inside the closing layer or a
     layer still open. Zag returns `{focusVisible:true}` only after the keyboard.
   - The non-modal path folds in DS `useNonModalFocusReturn` (`:30-87`): track the last page
     opener, and do not return focus after a page click. This becomes a kernel rule rather than a
     DS hook.
6. **`B/primitives/dialog/dialogPrimitive.ts`** (`definePrimitive`):
   - Options: `open`, `defaultOpen`, `onOpenChange(open, ChangeDetails<DialogReason>)`, `modal`
     (boolean), `closeOnEscape`, `closeOnOutsidePress`, `role: 'dialog'|'alertdialog'`,
     `initialFocus`, `finalFocus`.
   - Slots: `trigger`, `backdrop`, `positioner`, `content`, `title`, `description`, `close`.
   - The content `bind` runs `pushLayer({preset:'dialog', modal, styleTargets:[backdrop,
     positioner]})`, plus `bindPopupTab(mode: modal?'trap':'flow')` when modal. After paint it
     runs `lockScroll` then `inertOutside([content, backdrop, ...persistent])`, all in
     `whileOpen`.
   - Attributes: `data-state`; `hidden`/`present` through `contentUpdate`; positioner
     `pointer-events:none` when non-modal or closed; content `pointer-events:auto` when
     non-modal; `aria-modal`; `aria-labelledby` / `aria-describedby` from
     `state.labelled`/`state.described` (the existing pattern, `checkboxPrimitive.ts:166-167`).
   - Reasons: `trigger-press | close-press | escape | outside-press | focus-outside |
     imperative`.
   - Drawer = the same primitive with a resize behavior (the kernel has `resize.ts`).
   - SearchModal = a Dialog plus the kernel listbox/combobox (a separate recon).
   - Tour = a `dialog` layer with `modal:'trap-focus'`-equivalent (trap, no lock, no inert),
     `inside: () => [target]` and a multi-container trap.

### Modal-specific behavior decisions (named oracle bugs where a deviation is proposed)
| # | Zag today | Proposed | Recommendation |
| --- | --- | --- | --- |
| M1 | iOS: body `position:fixed` + `scrollTo` back (jump; sticky breaks) | UI SDK `guardTouch`, no fixed body | Deviate. Oracle bug **OB-M1**. |
| M2 | `padding-right` overwrites existing scroller padding | UI SDK: `scrollbar-gutter:stable`, else padding + scrollbar | Deviate. **OB-M2**. Probe that the backdrop and positioner widths match DS with a classic scrollbar (Chromium with `--hide-scrollbars` off, or Windows). |
| M3 | `aria-hidden` once at open + body `pointer-events:none` | `inert` outside, ref-counted, with `keep()` for later layers | Adopt `inert`. Same for pointer and AT; it also blocks find-in-page and programmatic focus. Name it **OB-M3** (Zag lets page text be found and focused programmatically). |
| M4 | A press on a toast (Ark toast `pointer-events:auto`, `Z:toast/toast.utils.mjs:77`) is an outside press and dismisses the modal (unverified) | `bindPersistentLayer` on the Toaster region | Probe first. If confirmed, it is **OB-M4**. |
| M5 | Backdrop press targets `<html>` (backdrop has `pointer-events:none`) | Backdrop kept live, so it is the target | Same outcome (close). Note it for analytics: `event.target` differs. |
| M6 | Initial focus: Zag rule, trap rAF | Same rule; UI SDK `initialFocusPlan`: touch focuses the content | Keep Zag (parity). Touch rule as **OB-M6** only if the user wants it; default no. |
| M7 | Return focus after `setTimeout(0)`, `focusVisible` only after the keyboard | Same | Parity. |
| M8 | Non-modal: no focus return (DS hook patches it) | Kernel rule | Parity with the DS hook, not with raw Zag. |
| M9 | Removing a lower layer dismisses those above (cascade) | No cascade | Already the kernel's behavior; it fixes DS workarounds (`DrawerRoot.tsx:34-43`, consumer `preventDialogLayerDismissal`). |
| M10 | SearchModal positioner z = 41, not layer-aware | `--layer-index` formula | **OB-M10**: a SearchModal over an open Drawer sits under it. |
| M11 | Tour z-50 static | Layer-aware | **OB-M11**, same class as M10. |
| M12 | Freeze timing: Zag `aria-hidden` and trap a rAF after open; lock synchronous in the effect | UI SDK: after paint | Equivalent for users. Keep after paint. |

---

## 5. Transition: lab Dialog among Ark overlays

The user dropped the Zag bridge (step 3 §4). Every DS overlay swaps at once, so the two stacks
never meet in the shipped DS. They **do** meet in the lab period: stories, the :6007 probe, and
any DS component the lab Dialog's children still render through Ark. They also meet after the
swap in consumer apps that use Ark or Zag directly. The Ark/Zag overlays without a lab twin yet
are Calendar/DatePicker, FilterInput menus, FilterDropdown, the Table action bar and
EditableCell, NotificationCenter, ChatPermissions, Toast, and `CodeSnippetFrame`, which calls
`@zag-js/dismissable` and `@zag-js/focus-trap` directly (`DS/components/CodeSnippet/internal/CodeSnippetFrame.tsx:4-5, 97-119`).

| Case | What breaks | Mitigation |
| --- | --- | --- |
| A. Ark popover/select/menu inside a lab modal Dialog | (1) A press in the Ark content (body portal) dismisses the lab Dialog. (2) One Escape closes both: Zag's `trackEscapeKeydown` ignores `defaultPrevented` (`Z:dismissable/escape-keydown.mjs`), and both listen in document capture. (3) z-index: the Ark content index comes from the Zag stack (0 → 50) and the lab dialog from the kernel stack (0 → 50). That is a tie, and the later DOM node wins. With a **nested** lab dialog (1 → 70), the Ark content is hidden: the `Dialog.e2e.ts:138-247` scenario. (4) `inert` is applied at freeze time; an Ark portal mounted later is not inert (good), one mounted before is (bad, rare). | (1) is fixed by the controlled-element rule (item 4 above): Ark triggers set `aria-expanded` and `aria-controls`. (2) and (3) are not fixable without a bridge, so the story must say so. |
| B. Lab Popover/Select/Menu inside a DS Ark modal Dialog | **The lab content cannot be clicked**: Zag sets body `pointer-events:none` and only Zag layer nodes get `auto` (`pointer-event-outside.mjs:6-60`). Escape closes both. z-index as in A. The Zag focus trap and outside press accept the lab content only through the controlled-element rule (the kernel popover trigger sets `aria-expanded` and `aria-controls` while open, `popoverPrimitive.ts:206-211`, and the content has `role=dialog`). | None without a bridge. Do not ship lab overlays into Ark modals; the README already says they do not nest. |
| C. Lab Dialog over a DS page with an open Ark popover | Opening the lab dialog does not dismiss the Ark popover (Zag does not hear kernel layers); the Ark popover gets `inert`. | Acceptable for the lab. |
| D. Ark Toaster during a lab modal | Region `aria-live=polite` is kept by `inertOutside`. Z-order is not layer-aware. | `bindPersistentLayer` when the Toaster is twinned. |
| E. `CodeSnippetFrame` fullscreen inside a lab Dialog | It registers a Zag layer and a Zag trap. The lab trap is keydown-based, so they don't fight over focusin, but Escape and z-index are as in A. | Port it to `pushLayer` + `Layer.keep` at swap time; add it to the swap checklist. |

Recommendation: keep "no bridge". Add the controlled-element rule (Zag parity anyway). Lab Dialog
stories use only lab overlays: lab Select, DropdownMenu, Popover and Tooltip already exist. The
WithNestedCalendar twin waits for a lab Calendar; until then, mark it as an Ark mix that does not
nest. Swap-time checklist: every `@zag-js/*` / `@ark-ui/react/{dialog,popover,menu,select,
tooltip,hover-card,date-picker,toast}` import in `DS/components` and `DS/lib` (14 component
folders, grep above) moves in the same release. Otherwise case B ships to consumers.

---

## 6. Forward public API (API_CONVENTIONS.md) and breaks

Consumer counts are from a regex grep over `~/Projects/wallarm`, all repos, excluding
`node_modules`, `dist`, `.claude` and worktrees. They are **not** filtered by import source, so
treat them as upper bounds.

| Item | Today | Lab | Break | Count | Migration |
| --- | --- | --- | --- | --- | --- |
| Root triad | `open`, `onOpenChange(open)`, no `defaultOpen` | `open` / `defaultOpen` / `onOpenChange(open, DialogOpenChangeDetails)` (§1, §2) | no (extra arg, additive) | `<Dialog` 265, `<Drawer` 174 | none |
| Veto hooks | `onInteractOutside(ArkEvent)`, `onEscapeKeyDown(KeyboardEvent)` | removed: `details.reason` (`escape`, `outside-press`, `focus-outside`) + `details.cancel()` (§2, §11: no Ark types) | **yes** | `onInteractOutside` 59/42 files, `onEscapeKeyDown` 25/12, `DrawerInteractOutsideEvent\|DialogInteractOutsideEvent` 20/6 | `dialog-api`: delete `onInteractOutside={preventDialogLayerDismissal}` (core-frontend `features/iam/shared/lib/preventDialogLayerDismissal.ts` plus copies; it fixes the Zag cascade the kernel lacks, M9) automatically. Report other handlers, with the rewrite `onOpenChange={(o,d)=>{ if(!o && d.reason==='escape' && x) { d.cancel(); return; } setOpen(o) }}` (a controlled root must return before its own close). |
| `closeOnOutsideClick` | Drawer/Dialog name | keep (§0.2) | no | 62/41 | none. Lab inconsistency: DropdownMenu, Tour and the Ark menu use `closeOnInteractOutside`; the kernel option is `closeOnOutsidePress`. **Decision D1** below. |
| `closeOnEscape`, `modal`, `overlay`, `width/minWidth/maxWidth` | as is | keep | no | 54, 84 (`modal={false}`), 75 (`overlay={false}`) | none |
| `kind` | public on `DrawerProps`/`DialogProps` | internal | yes, type-only | `kind=` 82 (mostly unrelated components) | report |
| `DialogPositioner`, `DrawerPortal`, `DrawerOverlay` exports | Ark parts | keep `DrawerOverlay` (look), `DialogPositioner` as a plain styled part; `DrawerPortal` = kernel `Portal` + DS container | no if kept | 8, 4, 4 | none |
| Ark DOM | `[data-scope=dialog][data-part=content\|trigger\|positioner\|backdrop]`, `data-ownedby`, `data-aria-hidden`, `data-scroll-lock`, `data-inert` | `data-slot='dialog-content' \| 'drawer-content'` (new, convention rule 3), `data-state` kept | **yes** (selectors) | `data-scope=.dialog` 55/22 files (consumer tests and helpers) | report: `[data-scope="dialog"][data-part="content"]` → `[data-slot=dialog-content],[data-slot=drawer-content]` or `getByTestId('{id}--content')` |
| Details types | none exported | `DialogOpenChangeDetails` / `DialogOpenChangeReason`, `DrawerOpenChangeDetails` / `…Reason` (§4) | no | — | — |
| SearchModal | `onOpenChange(open)`; Cmd+K hardwired | same plus details; keep Cmd+K | no | 11 | none |
| Tour | `TourProps extends Ark Tour.RootProps`; `useTour` returns an Ark API | own props and `useTour` result (§11, §12) | **yes** | `<Tour` 8, `useTour(` 11 | `tour-api`: report (small, a separate recon) |
| `ids`, `dir`, `lazyMount`, `unmountOnExit` (Tour) | Ark | gone (§11) | yes | — | report |

---

## 7. Parity checks for the Storybook :6007 probe (DS story against lab story)

Run each on DS `Dialog`/`Drawer` and the lab twin, with a page taller than the viewport and a
classic (non-overlay) scrollbar.

1. Open the dialog, then read `getComputedStyle(scroller)`: `overflow`, `padding-right` /
   `scrollbar-gutter`, `--scrollbar-width` on html, the `document.documentElement.clientWidth`
   delta, and **backdrop and positioner `getBoundingClientRect().width`** (M2 gutter, fixed
   elements). Release: `scrollY` unchanged, no smooth-scroll animation.
2. Wheel and keyboard (Space, PageDown) over the backdrop and inside the content: the page does
   not scroll; the content scrolls (Scrollable story).
3. Tab and Shift+Tab cycle inside the content. List the first focus on open for pointer,
   keyboard and controlled open (Basic, WithTabs, WithInputAtEdge).
4. Close by Escape, close button and backdrop: `document.activeElement` is the trigger, and
   `:focus-visible` matches after the keyboard but not after the pointer.
5. Modal: page siblings are `inert` (lab) or `aria-hidden` (DS). The accessibility-tree snapshot
   (`page.accessibility.snapshot()`) holds only the dialog subtree.
6. Hit-tests: `elementFromPoint` on a page button under the backdrop returns the backdrop (lab) or
   `<html>` (DS). The click closes the dialog in both; no page handler fires.
7. Non-modal Drawer: the page is clickable beside the drawer (positioner `pointer-events:none`);
   focus-outside closes; there is no focus return after a page click; Escape returns focus to the
   opener (`Drawer.e2e.ts:298-341` scenarios).
8. Nested: Dialog > Dialog shows pushed-back scale and translate on the parent only;
   Dialog > Drawer shows no push-back. A select, menu or popover inside the nested dialog is on top
   (`elementFromPoint`) and works (`Dialog.e2e.ts:117-247`). Escape closes only the top layer.
9. `--layer-index` on the overlay and positioner, and their computed z-index, for 1 and 2 levels
   with a select open (40/50, 60/70, popover 90).
10. Hand-off: a Dialog that closes while a Drawer opens in the same commit leaves the Drawer open
    (`Drawer.test.tsx:393-505`).
11. Exit animation: content and backdrop stay mounted until `animationend`; `data-state=closed`
    during the exit; reduced motion unmounts at once.
12. Tour: Tab stays within the content plus the target; Escape dismisses; a press inside the
    target rect does not dismiss.
13. Toast (M4): with a modal open, click a toast's close button. Record whether DS closes the
    modal.
14. iOS (M1): Safari responsive mode is not enough. Mark it manual on a device, or skip with a
    named note.

---

## 8. Risks and decisions

| # | Risk / decision | Recommendation |
| --- | --- | --- |
| R1 | Mixed stacks during the lab period (§5, case B is fatal: unclickable) | Keep no bridge. Lab-only stories. The controlled-element rule (parity). Swap checklist with every Zag/Ark overlay import, including `CodeSnippetFrame`. |
| R2 | The realm shape of `wds.layers@1` changes (new fields `modal`, `keep`, `styleTargets`, `persistent`) | Additive fields only, read with `?.`. A shape change means a new key `@2`. A comment already says so (`layers.ts:49`). |
| R3 | `inert` against `aria-hidden` (M3) is visible to consumers that `focus()` page elements while a modal is open | Adopt `inert`. Log it in MIGRATION.md as behavior (report-only). |
| R4 | `scrollbar-gutter: stable` on the root may change fixed-element widths against Zag's padding | Probe check 1. Fall back to Zag-style padding (plus existing padding) if widths differ. |
| R5 | Top layer (UI SDK) would hide Ark overlays opened from a lab Dialog | Do not use the top layer until no Ark overlay is left. Revisit after the swap (additive). |
| R6 | The Tour two-container trap and target `inert` (`preventInteraction`) | Give `bindPopupTab` a `containers()`. Tour gets no inert-outside (Zag has none). |
| R7 | SearchModal's Cmd+K document listener keeps firing over other modals | Parity. Leave it, or name it OB-M13 if the user wants the UI SDK `blocking`. |
| D1 | Outside-press prop name: `closeOnOutsideClick` (Drawer, 62), `closeOnInteractOutside` (DropdownMenu/Tour, ~20), kernel `closeOnOutsidePress` | Keep each DS name (no break), or unify on one lab-wide name at swap time. Ask the user; my default is to keep `closeOnOutsideClick` on Dialog/Drawer. |
| D2 | `alertdialog` role | Additive (`role` option); no DS consumer. Defer. |
| D3 | `modal: 'trap-focus'` (UI SDK) | Use it internally for Tour; keep the public `modal` boolean (§0.1: additive later). |
| D4 | Freeze after paint against Zag's rAF | After paint (UI SDK). Same frame budget, no user-visible difference. |

THIRD_PARTY_NOTICES entries to add: `src/behaviors/modal.ts` (from `foundation/popups/modal.ts`),
`src/behaviors/tabbable.ts` (from `foundation/focus/tabbable.ts`), `src/behaviors/popupTab.ts`
(from `foundation/popups/popup.ts` keydown and `popup-behavior.ts`), the layer additions (from
`foundation/platform/layers.ts` `bindPersistentLayer`, `keep`) and the style helpers (from
`foundation/platform/style.ts`).
