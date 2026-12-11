# Step 10 recon: Drawer (and Dialog, which is the same component)

Read-only recon, 2026-12-01, branch `ispashkov/feat-behaviors`. Paths: `DS/` = `packages/design-system/src/`,
`BH/` = `packages/behaviors/src/`, `ZAG/` = `node_modules/.pnpm/@zag-js+<pkg>@1.43.3/node_modules/@zag-js/<pkg>/dist/`,
`ARK/` = `node_modules/.pnpm/@ark-ui+react@5.39.2_…/node_modules/@ark-ui/react/dist/components/dialog/`,
`UISDK/` = the 220c1a0 clone `packages/core/src/`.

**The main finding:** DS `Dialog` is not a separate widget. It is `Drawer` with `kind='dialog'` and different default widths
(`DS/components/Dialog/Dialog.tsx:7-12`). Every Dialog part except `DialogContent` and `DialogPositioner` is the Drawer part
under another name (`DialogBody.tsx`, `DialogHeader.tsx`, `DialogClose.tsx`, … each `= DrawerX`). Both run on one Ark
`Dialog.Root`. So the lab needs **one** kernel `dialog` primitive and **one** lab modal shell, with `Drawer` and `Dialog` as two
thin styled skins. Ship both in the same step: their nesting rules, the overlay handoff and the push-back animation are
defined in terms of each other.

**Second finding:** the kernel has none of the modal machinery yet. `BH/behaviors/layers.ts` knows only the `popover` and `tooltip` presets
(`:7`). It has no pointer blocking, no Tab trap, no scroll lock, no aria-hidden/inert, no cascade on parent close and no
per-kind nesting. The step 3 spec deferred exactly these to "step 5 with Dialog"
(`docs/superpowers/specs/2026-11-16-behaviors-lab-step3-layers-design.md:37`), and that work never happened.

---

## 1. DS public API today

### 1.1 Exports

`DS/components/Drawer/index.ts:1-25` (subpath `@wallarm-org/design-system/Drawer`). The root `DS/index.ts:355-380`
re-exports Drawer only. **Dialog is not in the root index**: it is subpath-only (`@wallarm-org/design-system/Dialog`,
`package.json` `"./*"` export), and `Dialog/index.ts:1-11` exports **no Props types** at all (a gap; additive fix).

| Export | Kind | Notes |
| --- | --- | --- |
| `Drawer`, `DrawerProps` | root, renders no DOM | `Drawer.tsx:8-39` |
| `DrawerTrigger(+Props)` | Ark `Dialog.Trigger` | `DrawerTrigger.tsx`. `asChild` defaults to false. `value?: string` (which Ark treats as a *trigger value*, see §2.8) |
| `DrawerContent(+Props)` | portal + overlay + positioner + Ark `Dialog.Content` | `DrawerContent.tsx:17-22`. `id` is omitted from the props (the machine owns it). Has `asChild` and `ref` |
| `DrawerHeader(+Props)` | div | auto-renders `DrawerClose` unless an explicit one is a child (`DrawerHeader.tsx:33,70`) |
| `DrawerTitle(+Props)` | Ark `Dialog.Title` (h2) | `children` and `ref` only |
| `DrawerDescription(+Props)` | Ark `Dialog.Description` | `children` and `ref` only |
| `DrawerBody(+Props)` | DS `ScrollArea` (**Ark**) | `children` and `ref` only. `min-w-0!` (`DrawerBody.tsx:31`) |
| `DrawerFooter(+Props)` | div | `children` and `ref` only |
| `DrawerFooterControls(+Props)` | div | `placement: 'left' \| 'right'` (default `right`). No ref |
| `DrawerClose(+Props)` | Ark `CloseTrigger` (+ DS Tooltip "Close [ESC]") | Default: a ghost/neutral/small `Button` with `X` and `aria-label='Close drawer'` (`DrawerClose.tsx:56`). `asChild` gives a bare close |
| `DrawerResizeHandle` (Props not exported from index) | DS Tooltip trigger `<button>` | `onResizeStart()`, `onResizeEnd(width)` |
| `DrawerPositioner(+Props)` | Ark `Dialog.Positioner` | public but internal (`isResizing` is required) |
| `DrawerOverlay`, `DrawerPortal` | subpath only | internal |
| `useDrawerContext` | context hook | returns `{ isOpen, onOpenChange, closeOnEscape, overlay, modal, contentId, width, setWidth, isResizing, setIsResizing, minWidth, maxWidth }` (`DrawerContext/types.ts`) |
| `drawerContentVariants`, `drawerPositionerVariants` | cva | `classes.ts` |
| `DrawerInteractOutsideEvent` | Ark type re-export | `index.ts:1` |
| `DrawerKind`, `useNestedSameKindCount`, `DrawerAncestorIdsProvider` | internals Dialog needs | `index.ts:16,24` |

### 1.2 Root props and defaults (`Drawer.tsx:8-39,41-55`)

`kind='drawer'`, `open?`, `onOpenChange?(open: boolean)` (a bare boolean, no details), `closeOnEscape=true`,
`closeOnOutsideClick=true` (maps to Ark `closeOnInteractOutside`, `DrawerRoot.tsx:89`), `overlay=true`, `modal=true`,
`width` (number = px, string = CSS such as `'50%'`/`'900px'`), `minWidth`, `maxWidth`,
`onInteractOutside(event)`, `onEscapeKeyDown(event)`, `data-testid`. There is **no `defaultOpen`**.

- `width` is read **once**: `useState(initialWidth)` (`DrawerContext/DrawerProvider.tsx:48`). Changing the prop after mount is ignored, so
  in practice the prop is `defaultWidth`.
- Drawer defaults (`DrawerProvider.tsx:36-38`, `constants.ts`): width 640 (`DRAWER_SIZES.small`), min 400, max 1130. Presets are
  small 640, medium 960, large 1130.
- Dialog defaults (`Dialog/constants.ts`, `Dialog.tsx:8-10`): width 560 (`DIALOG_SIZES.medium`), min 400, max 1130. Presets are 400/560/960.
  `kind='dialog'` is forced after the spread.
- `DRAWER_SIZES` / `DIALOG_SIZES` are **not exported**. Consumers copy the numbers with comments ("`DIALOG_SIZES.small` in the DS").
- `open` controlled/uncontrolled goes through `useControlled` (`DrawerProvider.tsx:40-43`). `onOpenChange` fires only on user intent
  (zag `invokeOnOpen/Close`), never on a prop change.
- Ark is mounted with `lazyMount unmountOnExit` (`DrawerRoot.tsx:95-96`). The content id is `useId()` (`DrawerProvider.tsx:45`), passed as
  `ids.content` (`DrawerRoot.tsx:85`).

### 1.3 Test-id cascade

The root `data-testid` goes to `TestIdProvider` (`Drawer.tsx:75`). The slots are `{id}--trigger` (`DrawerTrigger.tsx:23`), `--content`
(`DrawerContent.tsx:32`), `--header`, `--title`, `--description`, `--body`, `--footer`, `--footer-controls`, `--close`
(the default close, `DrawerClose.tsx:25`) and `--resize-handle`. Overlay and positioner have none. **Quirk:** `DrawerClose asChild` gets only
the consumer's own `data-testid`, with no derived one (`DrawerClose.tsx:40`). Only Trigger, Close and ResizeHandle take a
`data-testid` override. **`DrawerContent` has no `data-slot`** (it breaks component rule 3; only Ark's `data-scope/part` are on it).

### 1.4 Analytics

There is no `ANALYTICS_GAPS.md`. `Drawer.test.tsx:21-105` pins these: the content takes consumer attrs; the trigger, the default close, `DrawerClose asChild`
and the resize handle take `data-analytics-id`. `Dialog.test.tsx:17-295` adds `data-analytics-props` verbatim and pins that "trigger analytics
are not stranded on footer buttons" and that analytics survive open/close. Auto-rendered close: the seam is the explicit `DrawerClose`
(`Dialog.test.tsx:210-244`).

### 1.5 Stories (`Drawer.stories.tsx`, title `Overlay/Drawer`, 19 stories)

Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions (Switch in `FooterControls placement=left`), Sizes,
CustomSizes, Resizable (`width` as 800, `'900px'` and `'50%'`, `:430-518`), ResizableWithOverflowList, LongValues, Scrollable, Controlled,
NoClosableOnEsc, NoOverlay, NonModal (`modal={false} overlay={false}` + a 1600 px page), WithNested (3 levels, nested
`<Drawer>` placed **inside `DrawerHeader`**), WithNestedDialog, WithNestedSelect (Ark `createListCollection` + DS Select and
DropdownMenu in a level 2 drawer, `:913-990`), WithTabs (`<Tabs asChild>` wrapping Header/List/Body/Footer, `:992-1046`).
Dialog (`Dialog.stories.tsx`, 17 stories) adds WithInputAtEdge(+Scrollable), WithNestedDrawer and WithNestedCalendar, and has
no Resizable or NonModal stories. Story violations the lab copies must not repeat: an inline `onClick={() => setOpen(true)}`
(`Drawer.stories.tsx:640`), the local wrapper `ContentPlaceholder` (`:104-115`), inline `style`.

### 1.6 Unit tests (`Drawer.test.tsx`, 758 lines; `Dialog.test.tsx`, 401)

They cover attribute pass-through and handler composition (consumer `onClick` on the trigger and on the close `asChild`, `onMouseDown` on the handle).
Then the dismissable callbacks (`onEscapeKeyDown`, `onInteractOutside`), the resize handle (`onResizeStart` on mousedown, `onResizeEnd(width)` on
mouseup), and header grouping with `aria-describedby` present only with a description (`:295-387`). The overlay handoff (`:389-576`): a closing
Dialog hands off to a freshly mounted Drawer, a Drawer beside a closing DialogContent, "only a React ancestor dismisses",
a modal drawer kept open on programmatic focus-out, a non-modal one closing on focus-out, and focus inside an *exiting* dialog layer.
Non-modal focus return (`:579-748`): return to the opener without scrolling, leave focus where the user moved it, no return after a page
click, the last retargeting opener, the trigger when the press did not focus it (Safari), another open drawer keeps focus, and a `modal` flip
keeps it open. Stacking (`:750-757`): the `var(--layer-index,0)` fallback.

### 1.7 E2E (`Drawer.e2e.ts`, 361 lines; `Dialog.e2e.ts`, 310)

Drawer Visual (screenshots): Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions, Resizable, Scrollable, NoOverlay,
WithTabs, and the select above a nested drawer (`:36-106`).
Interactions: no push-back when a dialog opens inside (`:109-128`, reads computed `scale`/`translate` = `none`); select and
dropdown above a nested drawer via `elementFromPoint` (`:130-192`); open; overlay click with a `toPass` retry loop because "Ark attaches that listener a frame after
opening" (`:201-214`); close button; nested open; OverflowList reflow after a 400 px drag on `drawer--resize-handle` with
the `data-resizing="true"` handshake (`:235-275`); long-value truncation (`:277-295`).
A11y: NonModal Escape returns focus to the trigger (`:298-308`); the close button returns focus without scrolling the page
(`:310-324`); a page click dismisses without refocus (`:326-341`); Escape closes; `closeOnEscape=false` keeps it open.
Dialog adds a focus-ring-at-edge screenshot, calendar/select/menu above a nested dialog, and "no push-back when a drawer opens inside".
**Several locators use `[data-scope="dialog"][data-part="content"]`** (`Drawer.e2e.ts:116,118,219,345`), which is legacy and breaks with the lab DOM.

---

## 2. Exact runtime behavior today (Ark 5.39.2 / zag 1.43.3)

### 2.1 DOM and ARIA (`ZAG/dialog/dialog.connect.mjs`)

- **Trigger:** `type=button`, `aria-haspopup="dialog"`, `aria-expanded`, `data-state`, `data-ownedby`, `id dialog:<id>:trigger`,
  `aria-controls`=content id **only while the content is mounted** (Ark clears it while `presence.unmounted`, `ARK/dialog-trigger.js`).
  Click toggles; with `value` set and a different trigger already current, it switches the trigger value instead.
- **Backdrop** (`DrawerOverlay` = `Dialog.Backdrop asChild` → DS `Overlay`): `hidden` while closed, `data-state`, **its own presence**
  (`ARK/dialog-backdrop.js`), so it fades out on its own clock.
- **Positioner:** inline `pointer-events:none` while closed **or non-modal** (`connect.mjs` `getPositionerProps`). Unmounted with the
  content presence (`ARK/dialog-positioner.js`).
- **Content:** `role="dialog"`, `tabIndex=-1`, `data-state`, `aria-modal={modal}`, `aria-labelledby`=title id **only when a title
  was rendered** (checked one rAF after open, `checkRenderedElements`), `aria-describedby` only with a description, and inline
  `pointer-events:auto` when non-modal. DS adds `data-testid`, `data-has-nested-same`, `--nested-same-kind-count` and the inline `width`
  (`DrawerContent.tsx:44-61`).
- **Title/Description:** ids `dialog:<id>:title|description`. The title is an `h2`.

### 2.2 Layer stack metadata the DS CSS reads (`ZAG/dismissable/layer-stack.mjs:118-130,137-150`)

The content, **backdrop and positioner** (`layerStyleTargets`, `dialog.machine.mjs`) get `--layer-index`, `--nested-layer-count`,
`data-nested="dialog"` and `data-has-nested="dialog"`. Backdrop and positioner also get `--z-index` copied from the content's computed z-index.
DS reads `--layer-index` on the positioner (`classes.ts:58`
`z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]`) and on the Overlay
(`Overlay.tsx:19`). The tokens are overlay 40, positioner 50 and level ratio 20 (`theme/components/drawer.css`). Zag's `data-has-nested` is
**ignored**, because it cannot tell a Drawer from a Dialog. DS recounts per kind through React context (`DrawerNestingContext.tsx`), transitively, as the
count of open same-kind descendants.

### 2.3 Modal side effects (`ZAG/dialog/dialog.machine.mjs`, open state effects)

- **`trackDismissableElement`** with `defer: true` (listeners one rAF late; this is why the e2e uses `toPass` loops), `pointerBlocking: modal`,
  `exclude: triggers`.
  - Modal: `disablePointerEventsOutside` → `body { pointer-events:none }` + `body[data-inert]` (microtask;
    `ZAG/dismissable/pointer-event-outside.mjs`). Each layer *below* the top blocking layer gets inline `pointer-events:none`, others `auto`
    (a MutationObserver keeps it set).
  - Escape: only the top-most layer handles it (`isTopMost`). `closeOnEscape:false` → `preventDefault`, so the key is **consumed** and no
    lower layer closes.
  - Outside press: ignored by layers below a blocking layer (`isBelowPointerBlockingLayer`). Targets inside nested layers are excluded, and
    during the tick after any layer was removed (`recentlyRemoved`) everything counts as "in a nested layer".
  - Focus outside: dismisses unless prevented. DS prevents it for modal (`DrawerRoot.tsx:51-56`) and for non-modal when the target is inside an
    exiting dialog layer.
  - **Removal cascade:** removing a layer that is not top-most fires `layer:request-dismiss` on every layer above (`layer-stack.mjs:79-82,107-121`).
    DS vetoes unless the requester is a React ancestor (`keepOpenUnlessAncestorCloses`, `DrawerRoot.tsx:40-44`), which fixes the
    "Create → Continue" race where zag ≥1.43.1 registered the new drawer above the closing dialog.
- **`trapFocus`** (modal only; `ZAG/focus-trap/index.mjs`, activated one rAF late). Tab/Shift+Tab wrap. `allowOutsideClick:true`,
  `escapeDeactivates:false`. Focus escaping by focusin is pulled back to the last focused node. A MutationObserver re-reads tabbables
  and *portal containers of expanded controls* (so a portaled Select list counts as inside). Traps stack: the top one pauses the one beneath.
  - Initial focus: `getInitialFocus` → `[autofocus]`/`data-autofocus` → first tabbable → content.
  - Return focus on deactivate (`setTimeout`): `finalFocusEl` → the current trigger value's trigger → the first `[data-scope=dialog][data-part=trigger]`
    owned by the scope → the element focused before activation. `focusVisible:true` when the last interaction was keyboard.
- **`preventScroll`** (modal; `ZAG/remove-scroll`): ref-counted per document. `body[data-scroll-lock]` plus `overflow:hidden` and
  `padding-right:<scrollbar>` on the scroller (`<html>` if it overflows, else `<body>`). `--scrollbar-width` goes on `<html>`. **iOS:** `body
  position:fixed` + top/left offsets, scroll restored on unlock.
- **`hideContentBelow`** (modal; `ZAG/aria-hidden`): one rAF late, `aria-hidden="true"` + `data-aria-hidden` on every sibling up
  the ancestor chain of the content (not `inert`). Controlled elements are followed.
- Non-modal: there is no trap. `setInitialFocus` runs in an rAF (the same initial-focus rule). Restore focus is **not** handled by zag, so the DS
  `useNonModalFocusReturn` (`useNonModalFocusReturn.ts:33-80`) does it. It tracks the last page opener while open (focusin capture). On close (microtask)
  it refocuses that opener or the trigger with `preventScroll`, only if focus was lost (body, inside, or an exiting dialog layer). It does nothing after
  a pointer press on the page.

### 2.4 Layout and animation (DS classes)

- Drawer positioner: `fixed inset-0 flex justify-end p-8` (8 px inset, full height), `w-full`, z-index as in §2.2.
  Non-modal adds `pointer-events-none [&>*]:pointer-events-auto` (`DrawerPositioner.tsx:17-22`).
  Dialog positioner: `fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0` (`DialogPositioner.tsx:9-17`).
- Content: `bg-bg-surface-2 border rounded-12 shadow-xl flex flex-col overflow-visible outline-none`, height `h-full` (Drawer),
  `min-h-0` (Dialog). Animation (`classes.ts:41-44`): `animate-in fade-in-0` 300 ms in, `animate-out fade-out-0` 150 ms out, plus
  `slide-in/out-to-right-[25%]` (Drawer, `DrawerContent.tsx:52`) or `-bottom-[25%]` (Dialog). Origin is left (Drawer) or top (Dialog).
  Unmount comes after `animationend` (Ark presence). Overlay: fade, `duration-200`, `backdrop-blur-xs bg-component-dialog-overlay`.
- Push-back while a same-kind descendant is open (`DrawerContent.tsx:55-56`, `DialogContent.tsx:47-48`). Drawer: `scale = 0.98 − n·0.02`,
  `translate-x = −(60px / scale)·n`. Dialog: the same scale with `translate-y = −(32px / scale)·n`. There is **no transition class**, so verify in the
  probe whether it jumps or animates.
- Body scroll-area borders (`classes.ts:14-38`): `drawer-scroll-area-content` `pb-24` (`pb-8` with a footer), `pt-8`. Body
  `border-y transparent` when the viewport has `data-overflow-y`. Top border when `:not([data-at-top])`, bottom when
  `:not([data-at-bottom])`. No top border when Tabs sit in/after the header (`[data-scope=tabs]` / `[data-slot=tabs-list]`). These
  attributes come from **Ark's ScrollArea** (`data-part=viewport`, `data-overflow-y`, `data-at-top`, `data-at-bottom`).
- Header: `pt-16 pb-12 pl-24 pr-16`. Dialog overrides it to `pt-20 pb-16 px-24` (`DialogContent.tsx:51`). Title/description stack in a
  column. A CSS fallback handles `display: contents` hosts (Claude Design).

### 2.5 Resize (`DrawerResizeHandle.tsx`)

It is a `<button>` (Ark `TooltipTrigger`) at the left edge, `w-12`, with a 3 px brand bar shown on hover or drag. `mousedown` (not pointer) → `preventDefault`,
start width = `closest('[role="dialog"]').offsetWidth` (`:117`). `mousemove` on the document is throttled to 16 ms (`:136`). Width =
`clamp(startWidth + (startX − x), min, max)` (`:140`), set as px, so `'50%'` becomes px on the first move. `mouseup` → `onResizeEnd(width)`.
While dragging: `data-resizing` on the handle, the content gets `transition-none`, the positioner `transition-transform`. Tooltip "Drag to resize",
`placement:'left'`, open only while hovered and not dragging (`:170`). **No keyboard, no accessible name** (the button has no label;
the tooltip describes it only while open).

### 2.6 Close button

The default `DrawerClose` wraps a DS `Tooltip`: "Close" + `<Kbd>ESC</Kbd>` when `closeOnEscape` (`DrawerClose.tsx:65`).
`onFocusCapture` + `stopPropagation` (`:28-30,50`) keeps the tooltip from opening on focus. The modal trap focuses this
button first, so the tooltip shows on hover only. Its `aria-label='Close drawer'` applies to **Dialog** as well.

### 2.7 Dismiss reasons as Ark reports them

`onOpenChange(false)` arrives with no reason: trigger toggle, close trigger, Escape, outside press, focus outside (non-modal) and parent-layer
removal all look the same. `onInteractOutside(event)` fires for pointer-down-outside **and** focus-outside, *before* the close check
(it fires even when `closeOnOutsideClick=false`). `event.detail.originalEvent.target` is what consumers read. `onEscapeKeyDown(KeyboardEvent)`
also fires before the check.

### 2.8 Edge cases worth pinning

- With a `value`, `DrawerTrigger` is a **multi-trigger** in zag (`connect.mjs` `getTriggerProps`). A second trigger with another value
  re-targets an open dialog instead of closing it. DS docs call it a "native button value". 0 consumer uses found.
- `aria-controls` dangles while closed: none. Ark removes it until mount.
- A press in the first frame after open is lost (defer).
- The `width` prop change is ignored after mount (§1.2).
- Nested `<Drawer>` inside `DrawerHeader` (WithNested) or beside `DrawerContent` (handoff test). Ark's Root renders no DOM, so React ancestry ≠
  DOM ancestry. DS tracks React ancestry (`DrawerAncestorIdsContext`, provided by `DrawerContent`, `DrawerRoot.tsx:13-26`).

---

## 3. UI SDK (220c1a0)

- `UISDK/components/drawer/drawer.ts` (669 lines) + `drawer-api.ts` (460) are a **sheet**: snap points, swipe with iOS physics, a handle,
  modality that follows the snap point, and stacked sheets pushing back. DS has none of this, so it is **not portable as a component** (YAGNI).
- `UISDK/components/dialog/*` (dialog.ts 600, dialog-api.ts 393, dialog-parts.ts 201) is the right reference for the kernel
  primitive:
  - reasons `trigger-press | close-press | outside-press | escape-key | parent-close | back | action | shortcut | swipe | imperative`
    (`dialog.ts:30-41`);
  - nesting: children close first with `parent-close`, `stack` depth, backdrop `data-nested` / `data-nested-open`
    (`dialog-api.ts:157-235`);
  - `modal: boolean | 'trap-focus'`;
  - a modal trigger drops `aria-expanded` (`dialog-parts.ts:44-52`; DS keeps it, so keep DS);
  - Escape on a non-modal dialog only when focus is inside (DS/Ark close the top layer regardless; keep DS).
- **Portable, small, Apache:**
  - `UISDK/foundation/popups/modal.ts` (366 lines): `lockScroll(doc, modal)` (ref-counted, `scrollbar-gutter`/padding,
    `--scrollbar-width`, iOS touch guard instead of `position:fixed`) and `inertOutside(keep)` (ref-counted `inert` on siblings
    up the ancestor chain, keeps live regions and persistent layers, `keep(el)` for late child popups).
  - The Tab trap in `UISDK/foundation/popups/popup.ts:1269-1340` (wrap, positive tabindex, radio-group skip).
  - `UISDK/foundation/focus/tabbable.ts` and `focus-recovery.ts`.
  - `popups/popup.ts` itself (1511 lines) is a full engine. Do not port it whole: the kernel already has its own layer stack.
- `UISDK/components/resizable/*` is a panel-group splitter, not a single-edge drawer handle. Not needed: kernel `bindDrag`
  (`BH/behaviors/drag.ts:95`) covers the handle.

---

## 4. Kernel fit

### Already there

- `pushLayer` / logical parents / Escape and outside-press routing (`BH/behaviors/layers.ts`).
- `LayerParentContext` (`BH/react/LayerParentContext.ts`).
- `whileOpen` / `contentUpdate` / `stopExit` (`BH/primitives/overlay.ts`).
- `whenExitEnds` (`BH/behaviors/presence.ts`).
- `Portal` (`BH/react/Portal.tsx`) with the lab `usePortalContainer` (`DS/lab/Popover/usePortalContainer.ts`).
- `initialFocus`, `tabbables`, `restoresFocus` (`BH/primitives/popover/popoverPrimitive.ts:39-115`).
- `bindDrag` (rAF-coalesced pointer drag).
- `createChange` / `ChangeDetails`.
- `checkPattern` already has a **modal** `dialog` pattern (`BH/testing/patternPopups.ts:265-361`): Tab wrap, `aria-modal`, focus inside.
- Lab Tooltip (the close and handle tooltips), lab Tabs (WithTabs; selectors already listed in `DS/lab/Tabs/API.md:104`).
- DS `Button`, `Kbd`, `Overlay` and `X` are Ark-free.

### Missing, with proposed names

1. **`layers.ts`: a `dialog` preset.** Avoid a second stack.
   - `LayerOptions.modal?: () => boolean` means pointer-blocking. A modal layer is a **wall**: the outside-press walk in `dismissOutside`
     (`layers.ts:113-129`) must stop at the first modal layer instead of dismissing every layer it passes. Today a backdrop click would also dismiss
     the parent drawer. This matches zag `isBelowPointerBlockingLayer`.
   - `LayerOptions.kind?: string`, plus `Layer.nestedCount(kind)`: the count of open logical descendants of that kind. This replaces
     `DrawerNestingContext` and makes `data-has-nested-same` / `--nested-same-kind-count` kernel-owned.
   - `LayerOptions.styleTargets?: () => Element[]`: `--layer-index` on the positioner and backdrop, which the DS CSS reads there.
   - **Cascade:** when a layer is removed, its open logical descendants get `onDismiss('parent-close')`. Reason `parent-close` is UI SDK's.
     It replaces zag's request-dismiss + `keepOpenUnlessAncestorCloses`. Logical parents already make "only an ancestor closes me" the
     default.
   - **Branches:** `addBranch(el)` / a `data-layer-branch` marker, so a toast region is "inside" every layer (zag `trackDismissableBranch`).
   - A way to ask "is this node in any layer" (`inAnyLayer(node)`), for the non-modal focus return. It replaces the `[data-part=positioner]`
     selector in `useNonModalFocusReturn.ts:4`.
2. **`behaviors/modal.ts`: `lockScroll` and `inertOutside`**, a port of `UISDK/foundation/popups/modal.ts` (see D2), or `hideOthers` for zag parity.
3. **`behaviors/focusTrap.ts`: `trapTab(content)`** (the UI SDK popup.ts Tab-trap port) plus `holdFocus` (pull a focusin outside back,
   as zag does). Move `tabbables` / `initialFocus` out of `popoverPrimitive.ts` into `behaviors/tabbable.ts`.
4. **`primitives/dialog/dialogPrimitive.ts`** (`definePrimitive`), React `primitives/dialog/Dialog.tsx`.
   - State `{ open, mounted }` (`OverlayState`).
   - Options: `open`, `defaultOpen`, `onOpenChange(open, details)`, `modal` (default true), `closeOnEscape`, `closeOnInteractOutside`, `kind`.
   - Reasons: `'trigger-press' | 'close-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close' | 'imperative'` (kernel spelling,
     `escape` not `escape-key`, per `API_CONVENTIONS.md` §4).
   - Slots: `root` (no DOM), `trigger`, `backdrop` (own exit presence), `positioner`, `content` (`role=dialog`, `aria-modal`, `tabIndex=-1`,
     `data-state`, `aria-labelledby` / `aria-describedby` only while the title/description is mounted), `title`, `description`, `close`.
   - Focus: modal returns to the trigger / pre-open element with `focusVisible` after keyboard; non-modal ports `useNonModalFocusReturn` as is.
   - Behaviors on bind: modal → `trapTab` + `lockScroll` + `inertOutside` (after paint, as zag's rAF). Focus-outside is ignored when modal.
5. **A scroll-area behavior or lab `ScrollArea`** that sets `data-overflow-y`, `data-at-top` and `data-at-bottom`. `DrawerBody` needs it. The lab
   `DropdownMenuScrollArea` sets only `data-overflow-y` (`DS/lab/DropdownMenu/DropdownMenuScrollArea.tsx:76-78`). It is already in the lab
   backlog (`DS/lab/README.md:468,480`).
6. Resize: no new kernel API. The lab `DrawerResizeHandle` uses `bindDrag` with `coalesce: true` (≈ the 16 ms throttle).

---

## 5. Forward-looking public API (`API_CONVENTIONS.md`) and the breaks

Consumer counts come from `~/Projects/wallarm`, 512 files that import the DS and mention Drawer/Dialog
(excluding node_modules, dist, `.claude`, the DS repo, and the `-wt` / `-agl-155` worktree copies):
`<Drawer` 50 files, `<Dialog` 140, `DrawerContent` 117, `DialogContent` 155, `DrawerClose` 63, `DialogClose` 66, `DrawerFooterControls` 47,
`DialogFooterControls` 102, `DrawerDescription` 14, `DialogDescription` 53, `width=` ≈59 (Drawer) / ≈89 (Dialog), `closeOnOutsideClick`
30/22 files, `closeOnEscape` 18, `modal={false}` 35, `overlay={false}` 29, `onInteractOutside` 26/24 files, `onEscapeKeyDown` 2,
`useDrawerContext` 8/4 files, `DrawerResizeHandle` 3, `onResizeStart|End` 5/2, `DrawerPositioner|DialogPositioner` 7/3,
`DrawerInteractOutsideEvent` 4/2, `kind=` on Drawer 2 (core-frontend `DestinationForm.tsx:107`, `ChannelForm.tsx:91`),
`[data-scope="dialog"]` 3/2 + the `preventDialogLayerDismissal` helper (4 copies, ≈65 call files).

### Proposed lab API

```tsx
<Drawer                      // also <Dialog>: same props, other defaults/skin
  open defaultOpen onOpenChange={(open, details: DrawerOpenChangeDetails) => …}  // details.reason, .event, .cancel()
  modal overlay closeOnEscape closeOnInteractOutside
  defaultWidth width onWidthChange={(w, d) => …} onWidthCommit={(w, d) => …} minWidth maxWidth
  data-testid
>
  <DrawerTrigger asChild />  <DrawerContent ref id? asChild>
    <DrawerResizeHandle onResizeStart />  <DrawerHeader><DrawerTitle/><DrawerDescription/><DrawerClose/></DrawerHeader>
    <DrawerBody/>  <DrawerFooter><DrawerFooterControls placement/></DrawerFooter>
  </DrawerContent>
</Drawer>
```

Types: `DrawerProps`, `<Part>Props`, `DrawerOpenChangeDetails` / `DrawerOpenChangeReason`, `DrawerWidthChangeDetails` / `…Reason` (`'drag' |
'imperative'`), `DrawerWidthCommitDetails`, and the same `Dialog*` set (the Dialog types are new exports, so additive).

### Breaks (one migrator id: `drawer-api`; Dialog shares it as `dialog-api`, or one `modal-api` covering both, see D1)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `width={x}` → `defaultWidth={x}` (today's real semantics). `width` becomes controlled with `onWidthChange` | yes: rename the attribute on `Drawer`/`Dialog` | ≈148 |
| 2 | `useDrawerContext()` removed (§12). `{width,setWidth}` → controlled `width` + `onWidthChange`; `isResizing` → `onResizeStart` + `onWidthCommit`, or CSS `[data-resizing]` on the content | report (sessions-api `drawer-width-clamp.tsx:19`, `drawer-width-persistence.tsx:9`, `attack-overview-tab.tsx:36`; agentic-layer `RunDrawer.tsx:24`) | 8/4 |
| 3 | `DrawerResizeHandle onResizeEnd(width)` → root `onWidthCommit(width, details)` (§3 commit naming; width is root state) | yes: move the attribute to the enclosing root when it is in the same file; report otherwise | 5/2 |
| 4 | `onInteractOutside` / `onEscapeKeyDown` removed → veto in `onOpenChange` via `details.reason` (`'outside-press' \| 'focus-outside' \| 'escape'`) + `details.event` + `details.cancel()` (§2 "one veto") | `onInteractOutside={preventDialogLayerDismissal}` → **delete** (the kernel treats child layers as inside); report the rest (agentic-layer `keepOpenOnRowClick`, flow-mgmt `PolicyDrawer.tsx:490` inline-edit Escape) | 26+2 |
| 5 | `DrawerInteractOutsideEvent` type removed | report | 4/2 |
| 6 | `closeOnOutsideClick` → `closeOnInteractOutside` (lab DropdownMenu already uses that name, `DS/lab/DropdownMenu/DropdownMenu.tsx:37`; it also covers focus-outside, as it always did) | yes: rename the attribute | 30/22 |
| 7 | `kind` removed (the component is the family) | report: core-frontend `<Drawer kind="dialog">` ×2 → `<Dialog defaultWidth={…}>` + review the look | 2 |
| 8 | `DrawerPositioner` / `DialogPositioner` (+Props), `DrawerOverlay`, `DrawerPortal`, `drawerContentVariants`, `drawerPositionerVariants`, `useNestedSameKindCount`, `DrawerKind`, `DrawerAncestorIdsProvider` removed | yes for `<DialogPositioner>` wrapping `<DialogContent>`: unwrap (rules-lib `KeyboardShortcutsDialog.tsx:86`, a double positioner today); report imports | 7/3 |
| 9 | Ark DOM gone: `data-scope/part`, `dialog:` ids, `data-ownedby`, `data-nested`, `data-has-nested`, `--nested-layer-count`, `data-aria-hidden` / body `data-inert` / `data-scroll-lock` (depending on D2). New: `data-slot='drawer-content' \| 'dialog-content'` on the content | report: `[data-scope="dialog"]` → `:is([data-slot=drawer-content],[data-slot=dialog-content])` (not `[role=dialog]`, which also matches popovers); wallarm-cloud-console `detail-panel.tsx:296,307`, `finding-detail-drawer/index.tsx:57`, the helper copies | 3 + helper |
| 10 | `DrawerTrigger value` = native attr only (no Ark multi-trigger switch) | report | 0 |
| 11 | `onOpenChange(open)` → `(open, details)` | none (an extra argument) | — |
| 12 | Behavior fixes (oracle bugs, §7): Dialog close label, the resize handle's name and keys | report text | — |

Additive (no migration): `defaultOpen`, controlled `width`, the details types, Dialog type exports, `id` on content, and later `size`
(`'small'|'medium'|'large'`, §9), plus exporting `DRAWER_SIZES` / `DIALOG_SIZES`.

At the swap (DS-internal): `Drawer.e2e.ts` / `Dialog.e2e.ts` `[data-scope=…]` locators → test ids; `Drawer.figma.ts` /
`Dialog.figma.ts`; the lab Stepper `InDrawer` story (it uses the DS Drawer, `DS/lab/Stepper/Stepper.stories.tsx:5-13,283`) moves to the lab Drawer;
Tooltip `WithNestedDialog` and HoverCard check 19 become possible (`DS/lab/Tooltip/Tooltip.stories.tsx:16`,
step 9 measurements `:164,296`); guideline stories (complex-drawer, detail-drawer, create-edit-forms, confirmation-dialogs, …).

---

## 6. Parity checks for the :6007 probe

DS stories: `overlay-drawer--<story>` and `overlay-dialog--<story>`. Lab: `behaviors-lab-components-drawer--<story>` / `…-dialog--…`. Each lab story
renders the same composition with lab parts. Overlays start closed; the probe opens them with a click.

1. ARIA on open: content `role=dialog`, `aria-modal`, `aria-labelledby`→title, `aria-describedby` only with a description, `tabindex=-1`,
   `data-state`. Trigger `aria-haspopup=dialog`, `aria-expanded`, `aria-controls` only while mounted.
2. Initial focus: the first tabbable (the close X; the **resize handle** in Resizable). No "Close" tooltip after autofocus.
3. Tab/Shift+Tab wrap (modal). Tab leaves when non-modal. `checkPattern('dialog')` with 0 problems.
4. Escape closes the top layer only. `closeOnEscape=false` keeps it open, does not close the layer below, and the tooltip shows no ESC kbd.
5. Backdrop click closes. Nested: an L2 backdrop click closes L2 only. A press inside a nested Select/Menu keeps both drawers.
6. Close X and `DrawerClose asChild` close. Focus returns to the trigger (modal; with focus-visible after a keyboard close).
7. NonModal: the page scrolls and clicks; Escape and close-button return focus without scrolling (`scrollY` unchanged); a page click closes without
   refocus; master-detail retarget; trigger fallback when the press did not focus it; another open drawer keeps focus.
8. Scroll lock: `<html>`/`<body>` `overflow:hidden`, `padding-right` = scrollbar width, `--scrollbar-width`; restored after the last
   modal closes (nested ref count).
9. Page behind: AT-hidden (`aria-hidden` or `inert`) and pointer-blocked; a toast stays clickable (if it is today: measure).
10. Animation: content 300 ms in / 150 ms out, fade + 25 % slide (right / bottom); overlay 200 ms fade on its own presence; the node
    leaves the DOM after `animationend`; reduced motion → immediate.
11. z-order: `--layer-index` on positioner + overlay. Nested drawer over parent. Select/Menu/Tooltip inside a nested drawer on top
    (`elementFromPoint`).
12. Push-back: Drawer→Drawer computed `scale`/`translate` (0.98, −60 px), 3 levels (count 2). Drawer→Dialog and Dialog→Drawer show `none`.
    Dialog→Dialog translate-y −32 px. Whether the change animates.
13. Resize: a 400 px drag widens within [min, max]; `data-resizing` handshake; `transition-none` while dragging; `'50%'`/`'900px'` → px on the
    first move; tooltip "Drag to resize" left on hover, hidden while dragging; `onWidthCommit` final width = the DS `onResizeEnd` value.
14. Widths: defaults 640 / 560; Sizes 640/960/1130 and 400/560/960; CustomSizes.
15. Body borders: top border after scrolling, bottom border before the end, none with Tabs; paddings `pt-8`, `pb-24` / `pb-8` with a footer.
16. LongValues: the value truncates, the input stays within the drawer.
17. Header: auto close unless explicit; title + description stack; the agent meta line (WithAgent).
18. Handoff: Dialog "Continue" → a fresh Drawer stays open. Parent close fires `onOpenChange(false)` on open children
    (`reason: 'parent-close'`, new).
19. Test ids: `drawer--trigger|content|header|title|description|body|footer|footer-controls|close|resize-handle`.
20. Analytics attrs on trigger/content/close/handle; `data-analytics-props` verbatim.
21. Pixel diff (animations disabled): Basic, WithFooter, WithDescription, WithAgent, WithFooterLeftActions, Resizable, Scrollable,
    NoOverlay, WithTabs, WithNestedSelect. Dialog: the same plus InputAtEdge.

---

## 7. Risks and decisions (with recommendations)

- **D1. One primitive, two skins. Recommendation: yes.**
  - One kernel `dialog` primitive and one lab internal shell (`lab/Drawer/internal/ModalShell.tsx`: portal, backdrop, positioner, content, test
    ids, header/body/footer parts).
  - `lab/Drawer` and `lab/Dialog` differ only in positioner classes, slide axis, push-back vars, header padding, sizes and the resize handle.
  - Ship together; use one migrator id per component (`drawer-api`, `dialog-api`) with a shared codemod.
- **D2. `inert` (UI SDK `modal.ts` port) or zag parity (`aria-hidden` + body `pointer-events:none` + focus pull-back).** Recommendation:
  port `lockScroll`, `inertOutside` and the Tab trap. Users see the same behavior (no clicks, Tab or AT on the page). It is less code than
  re-creating zag's three mechanisms, and `inert` also blocks programmatic focus, which the DS had to guard against (`DrawerRoot.tsx:46-56`).
  Risks:
  - third-party portals (Monaco widgets, toasts) become inert unless they are kept (live regions are kept automatically; add a branch API);
  - iOS uses a touch guard, not `position:fixed`;
  - markup attributes change (break #9).

  Check 9 in the probe decides. The alternative is `hideOthers` and costs 1:1 attributes.
- **D3. The veto lives in `onOpenChange(details.cancel())` (break #4). Recommendation: yes, with a codemod deleting
  `preventDialogLayerDismissal`.** That helper exists only because Ark re-dismisses parents on child clicks, and kernel logical parents fix that at the
  root. Keeping `onInteractOutside` would freeze an Ark event shape (`detail.originalEvent`) into the public API.
- **D4. Width (break #1/#2/#3). Recommendation:** `defaultWidth`/`width`/`onWidthChange`/`onWidthCommit`, keeping `onResizeStart` on the
  handle. The mechanical rename keeps every call site's behavior. Making `width` controlled without the rename would silently freeze ≈148
  drawers at their width.
- **D5. `closeOnOutsideClick` → `closeOnInteractOutside`** (rule 2: a lab inconsistency). Rename with a codemod.
- **D6. Drop `kind`.** 2 consumer uses; report-only.
- **Oracle bugs (named deviations):**
  - **O1:** `DrawerResizeHandle` is a focusable button with no name and no keys. Recommendation: add `aria-label` "Resize" (needed for the
    axe/`checkPattern` pass). Make ArrowLeft/Right resizing (kernel resize `resize-key`) a separate decision; it is additive.
  - **O2:** the Dialog close button says "Close drawer" (`DrawerClose.tsx:56` via `DialogClose.tsx`). The lab says "Close dialog".
  - **O3:** non-modal Escape when focus is outside the drawer: Ark closes the top layer anyway. Keep it (1:1); UI SDK differs.
  - **O4:** `width` ignored after mount, resolved by the API itself (#1).
  - **O5:** `DrawerContent` has no `data-slot`; fixed in the lab.
- **R1. The body needs a lab ScrollArea** (`data-at-top`/`-bottom`). Without it the border look differs. Build it once and move
  `DropdownMenuScrollArea` onto it.
- **R2. The modal is a wall in the outside-press walk.** The current `dismissOutside` (`BH/behaviors/layers.ts:113-129`) keeps walking and
  dismissing. Lab Popover/Select/Menu inside a lab Drawer depend on this being right; add kernel tests first.
- **R3. Timing:** zag attaches dismiss listeners and the trap one rAF after open, and aria-hidden one rAF later still. The kernel listens
  globally, so a very early click may *work* in the lab where it is lost in DS. This is harmless (e2e retries), but list it as a deviation if it is observed.
- **R4. Lab overlays do not nest with Ark overlays** (`DS/lab/README.md:237`). Lab Drawer stories must use lab Select / DropdownMenu /
  Tooltip / Tabs only; WithNestedCalendar (Dialog) waits for a lab Calendar.
- **R5. `<Tabs asChild>`** wraps four siblings in WithTabs (`Drawer.stories.tsx:1003`). Verify the lab Tabs `asChild` does the same before
  porting the story, or restructure the story (a story change, not an API change).
- **R6. Consumer selectors on Ark DOM** (`[data-scope="dialog"]`, ≈65 helper call sites) silently become no-ops. That is fine for the helper
  (D3), but `detail-panel.tsx` focus logic must be migrated by hand (report).
- **R7. Toaster** (Ark, `DS/components/Toast/Toaster.tsx`): with zag, toasts are a dismissable *branch*. The lab needs a branch API (§4.1) or every toast
  click closes an open drawer.
- **R8. React Compiler:** port `useNonModalFocusReturn` as a kernel bind (DOM listeners) rather than a layout effect with mutable locals.
  `DrawerResizeHandle` drops its `useMemo`/ref-sync (`DrawerResizeHandle.tsx:92-97,134-145`) in favour of `bindDrag`.
