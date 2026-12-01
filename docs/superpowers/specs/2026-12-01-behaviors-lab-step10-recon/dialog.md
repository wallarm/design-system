# Step 10 recon: Dialog (modal) on the kernel

Read-only recon. Path shorthands:

- `DS/` = `packages/design-system/src/components/`
- `LAB/` = `packages/design-system/src/lab/`
- `BEH/` = `packages/behaviors/src/`
- `zag:<pkg>/` = `node_modules/.pnpm/@zag-js+<pkg>@1.43.3/node_modules/@zag-js/<pkg>/dist/`
- `ark/` = `node_modules/.pnpm/@ark-ui+react@5.39.2_.../node_modules/@ark-ui/react/dist/components/dialog/`
- `UISDK/` = scratchpad `uisdk/` (vercel-labs/ui 220c1a0)

**Headline: DS Dialog is not a component of its own. It is `Drawer` with `kind='dialog'`.**
Eight of its eleven parts are re-exports of Drawer parts (`DS/Dialog/DialogBody.tsx:6`,
`DialogClose.tsx:6`, `DialogDescription.tsx:6`, `DialogFooter.tsx:6`, `DialogFooterControls.tsx:6`,
`DialogHeader.tsx:6`, `DialogTitle.tsx:6`, `DialogTrigger.tsx:6`). The root is
`<Drawer kind='dialog' width=560 minWidth=400 maxWidth=1130/>` (`DS/Dialog/Dialog.tsx:7-12`). Only
`DialogContent` and `DialogPositioner` are its own code, and both are on Ark. So the Dialog twin and
the Drawer twin share one panel core, and that core has to be designed once (see §7 D1).

---

## 1. DS public API today

### 1.1 Parts and exports

`DS/Dialog/index.ts:1-11` exports eleven components and **no Props types**. `DialogProps` is
exported from `Dialog.tsx:5` but not from `index.ts`, so it is not public. `DIALOG_SIZES` /
`DIALOG_WIDTH_CONSTRAINTS` (`constants.ts:2-12`) are not exported either: consumers hard-code
`width={400}` and comment "`DIALOG_SIZES.small` in the DS".

| Part | Implementation | DOM / ref | data-slot | Test id (root `data-testid='dialog'`) |
| --- | --- | --- | --- | --- |
| `Dialog` | `Drawer kind='dialog'` (`Dialog.tsx:7-12`) → `DrawerProvider` + `DrawerRoot` (Ark `Dialog.Root`, `lazyMount unmountOnExit`, `DrawerRoot.tsx:84-100`) | none | — | base only (`Drawer.tsx:76`, `TestIdProvider`) |
| `DialogTrigger` | `DrawerTrigger` → Ark `Dialog.Trigger` (`DrawerTrigger.tsx:17-29`) | `button` / asChild child | none | `dialog--trigger`; own `data-testid` wins (`useTestId('trigger', testIdProp)`, `:23`) |
| `DialogContent` | own (`DialogContent.tsx:18-64`): `DrawerPortal` > `{overlay && DrawerOverlay}` + `DialogPositioner` > Ark `Dialog.Content` | content `div`, `ref` lands on it | none (Ark `data-scope=dialog data-part=content`) | `dialog--content`, **placed after `{...rest}` (`:37-39`), so a consumer `data-testid` on DialogContent is overwritten** |
| `DialogPositioner` | own (`DialogPositioner.tsx:8-19`), Ark `Dialog.Positioner`, takes only `children` | `div` | none | none |
| `DialogHeader` | `DrawerHeader` (`DrawerHeader.tsx:29-72`): groups Title + Description in a column, auto-renders `DrawerClose` unless an explicit one is a direct child (`:34,69`) | `div`, ref | `drawer-header` | `dialog--header` |
| `DialogTitle` | `DrawerTitle` → Ark `Dialog.Title` (`h2`) | `h2`, ref | `drawer-title` | `dialog--title` |
| `DialogDescription` | `DrawerDescription` → Ark `Dialog.Description` | `div`, ref | `drawer-description` | `dialog--description` |
| `DialogBody` | `DrawerBody` → DS `ScrollArea` (Ark scroll-area) (`DrawerBody.tsx:21-39`) | viewport `div` gets the ref | `drawer-body`, inner `drawer-scroll-area-content` | `dialog--body` |
| `DialogFooter` | `DrawerFooter` (`DrawerFooter.tsx:11-26`) | `div`, ref | `drawer-footer` | `dialog--footer` |
| `DialogFooterControls` | `DrawerFooterControls`, `placement: 'left' \| 'right'` (default right) | `div`, **no ref, no rest** | none | `dialog--footer-controls` |
| `DialogClose` | `DrawerClose` (`DrawerClose.tsx:20-67`) | `button` | `drawer-close` | default: `dialog--close` (own wins); **`asChild`: only the own `data-testid`, no cascade (`:41`)** |

Header / Title / Description / Body / Footer / FooterControls take only `children` (+ `ref`):
no `className`, no rest props. Trigger, Close and Content forward the full attribute surface
(tests `Dialog.test.tsx:17-216`).

### 1.2 Root props (`DialogProps = DrawerProps`, `Drawer.tsx:8-39`)

| Prop | Default | Notes |
| --- | --- | --- |
| `open` / `onOpenChange(open)` | uncontrolled `false` (`DrawerProvider.tsx:42-45`) | no `defaultOpen`; `onOpenChange` gets a bare boolean |
| `closeOnEscape` | `true` | also hides the `ESC` kbd in the close tooltip (`DrawerClose.tsx:64`) |
| `closeOnOutsideClick` | `true` | passed as Ark `closeOnInteractOutside` (`DrawerRoot.tsx:91`) |
| `overlay` | `true` | renders the backdrop (`DialogContent.tsx:30`) |
| `modal` | `true` | |
| `width` | `560` (Dialog default, `Dialog.tsx:8`) | **read once**: `useState(initialWidth)` (`DrawerProvider.tsx:50`), later changes are ignored |
| `minWidth` / `maxWidth` | 400 / 1130 | **dead on Dialog**: only `DrawerResizeHandle` reads them; Dialog has no resize handle |
| `kind` | `'drawer'` (Dialog forces `'dialog'`) | internal; documented "consumers should not need to touch this" |
| `onInteractOutside(event)` | — | Ark/Zag `DialogInteractOutsideEvent` type in the public API |
| `onEscapeKeyDown(event)` | — | raw `KeyboardEvent` |
| `data-testid` | — | cascade base |

### 1.3 Look (classes the twin must reproduce)

- Positioner: `drawerPositionerVariants` (`Drawer/classes.ts:57-68`: `flex w-full`,
  `z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]`)
  + `fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0`
  (`DialogPositioner.tsx:11-16`). Tokens `theme/components/drawer.css:2-4`: overlay 40, positioner
  50, level ratio 20.
- Backdrop: `Overlay` (`DS/Overlay/Overlay.tsx:10-21`): `fixed inset-0`, fade in/out on
  `data-state`, `backdrop-blur-xs bg-component-dialog-overlay`, `z = 40 + layer-index*20`.
- Content: `drawerContentVariants` (`Drawer/classes.ts:4-55`) + `flex flex-col min-h-0`,
  `slide-in-from-bottom-[25%] slide-out-to-bottom-[25%]`, `origin-top`, the pushed-back
  `scale`/`translate` on `data-[has-nested-same]` using `--nested-same-kind-count`, header padding
  override `**:data-[slot=drawer-header]:pt-20 pb-16 px-24`, inline `width`
  (`DialogContent.tsx:40-57`). Tokens `theme/components/dialog.css:2-4` (scale 0.98, ratio 0.02,
  offset 32px). Animations: open 300 ms, close 150 ms (`classes.ts:50-52`).
- CSS keyed on state the twin must emit: `data-state=open|closed` on content and backdrop;
  `data-has-nested-same` + `--nested-same-kind-count` on content; `--layer-index` on backdrop and
  positioner; inside the body `[data-part=viewport][data-overflow-y]`, `[data-at-top]`,
  `[data-at-bottom]` (`classes.ts:22-33`, from Ark scroll-area) and
  `[data-scope=tabs]` / `[data-slot=tabs-list]` in the header (`classes.ts:36-42`).

### 1.4 Stories (`DS/Dialog/Dialog.stories.tsx`, title `Overlay/Dialog`)

All overlays start closed (trigger button), except `Controlled` (external button + state).
Basic `:118`, WithFooter `:144`, WithDescription `:182`, WithFooterLeftActions `:220`, Sizes
`:261`, CustomSizes `:319` (`width='50%'`, `1000`), Scrollable `:369`, WithInputAtEdge `:410`,
WithInputAtEdgeScrollable `:447`, WithNestedDrawer `:490`, WithNestedSelect `:537` (Select +
DropdownMenu in a nested dialog), WithNestedCalendar `:616`, Controlled `:672`, NoClosableOnEsc
`:714`, NoOverlay `:740`, WithNested `:802` (3 levels), WithTabs `:908`. Story-file issues that
the lab copy must not inherit: inline arrow `onClick={() => setOpen(true)}` (`:677`), a local
`ContentPlaceholder` component with inline `style` (`:107-112`).

### 1.5 Unit tests (`DS/Dialog/Dialog.test.tsx`)

- Attribute pass-through on content / trigger / asChild trigger / default close / asChild close /
  footer buttons; `role=dialog` on content (`:17-216`).
- Explicit `DialogClose` suppresses the auto close; auto close labelled `Close drawer`
  (`:218-250`); ghost/neutral styling (`:252-270`); analytics across open/close (`:272-305`).
- Header groups title + description in a column; trailing child stays a row sibling (`:308-354`).
- `aria-describedby` points at the description; with none, no element answers the id (`:356-395`).
  Note: the test calls this "Ark always reserves a description id". Zag actually defaults
  `rendered = { title: true, description: true }` and corrects it a frame later
  (`zag:dialog/dialog.machine.mjs:37-39`, `checkRenderedElements` `:186-192`), so for one frame
  `aria-labelledby` / `aria-describedby` dangle.
- Nesting: a layer inside the content sees the content id in `DrawerAncestorIdsContext`
  (`:400-417`).
- Pattern baseline (`src/patternBaseline.test.tsx:103-118`, snapshot
  `__snapshots__/patternBaseline.test.tsx.snap:3-8`): in jsdom the DS dialog reports "Tab keeps
  focus on the dialog" ×2 and "Escape should close it". Those are jsdom artifacts of Zag's
  tabbable check, already listed as open in the kernel spec §12.

### 1.6 E2E (`DS/Dialog/Dialog.e2e.ts`, story id `overlay-dialog`)

Visual (`:45-115`): basic, with footer, with description, footer left actions, scrollable, no
overlay, tabs, focus ring of an edge input (keyboard focus), Select dropdown above a nested dialog.
Interactions (`:117-267`): Drawer inside a Dialog does **not** push the dialog back
(`data-has-nested-same` absent, `scale`/`translate` `none`); Select, DropdownMenu and Calendar
popups stack above a nested dialog (`elementFromPoint`) and stay interactive; trigger opens;
backdrop click at (10,10) closes, retried because Zag attaches the listener a frame late
(`:236-248`); close button closes; nested trigger opens level 2.
Accessibility (`:288-308`): Escape closes; `closeOnEscape={false}` keeps it open.
Locators already use `data-testid` for content/trigger, but 9 use
`[data-scope="dialog"][data-part="content"]`.

### 1.7 Analytics / metrics

Trigger, Close (default and asChild) and Content take `data-analytics-*` (`Dialog.test.tsx`).
Header/Title/Body/Footer are non-interactive. No `ANALYTICS_GAPS.md`.

---

## 2. What Ark/Zag does at runtime today

### 2.1 Machine defaults (`zag:dialog/dialog.machine.mjs:9-24`)

`role: 'dialog'`, `modal: true`, `trapFocus = modal`, `preventScroll = modal`,
`closeOnInteractOutside = modal && !alertdialog` (DS always passes it explicitly, so a
non-modal DS dialog still closes on outside press), `closeOnEscape: true`, `restoreFocus: true`. An
alertdialog's initial focus is its close trigger (`:12`). `open` is watched (`:46-50`):
`CONTROLLED.OPEN/CLOSE`. In controlled mode `CLOSE` only calls `onOpenChange(false)` and stays
open (`:58-68`).

### 2.2 While open: effects (`:55`, all torn down when the state leaves `open`)

1. **Dismissable layer** (`:122-149`), `type: 'dialog'`, `defer: true`, `pointerBlocking: modal`,
   `layerStyleTargets: [backdrop, positioner]`, `exclude: triggers`.
   - Layer stack (`zag:dismissable/layer-stack.mjs`): each layer and its style targets get
     `--layer-index` = stack position, `data-nested` / `data-has-nested` (type) and
     `--nested-layer-count` (`:127-141`). The targets also get `--z-index` copied from the content
     (`:96-100`). DS ignores `data-has-nested` because Drawer and Dialog are both type
     `dialog` (`DrawerNestingContext.tsx:17-26`).
   - Removing a layer dismisses every layer **above it in the stack**, not only its logical
     children (`layer-stack.mjs:80-83`). DS stops that with `onRequestDismiss =
     keepOpenUnlessAncestorCloses(ancestorIds)` (`DrawerRoot.tsx:40-44,94`): only a
     React-ancestor Drawer/Dialog may cascade-close this one. This fixes "Dialog closes and a sibling
     Drawer opens in the same commit".
   - Escape goes to the top-most layer only (`dismissable-layer.mjs:52-58`). With
     `closeOnEscape=false` the handler calls `preventDefault`, so the key is taken and nothing
     below closes (`dialog.machine.mjs:141-145`).
   - A pointer-down outside is ignored by a layer below a pointer-blocking layer
     (`dismissable-layer.mjs:32`).
   - `pointerBlocking`: `body.style.pointerEvents = 'none'` and `body[data-inert]`, set in a
     microtask; layers at or above the top blocking layer get `pointer-events: auto`
     (`pointer-event-outside.mjs:7,43-50`).
   - Focus outside: DS `onFocusOutside` (`DrawerRoot.tsx:51-56`) prevents dismissal when modal, or
     when focus lands in an exiting dialog layer.
2. **Focus trap** (`dialog.machine.mjs:154-176`, `zag:focus-trap/index.mjs:4-31`): activates in
   a `raf`. Initial focus is `getInitialFocus` = `initialFocusEl` ?? `[data-autofocus],[autofocus]`
   ?? first tabbable without `data-no-autofocus` ?? content
   (`zag:dom-query/initial-focus.mjs:6-16`). In DS that is the header's auto Close button. Tab
   wraps between the first and last tabbable. One shared trap stack: a newer trap pauses the older
   one, and deactivating unpauses the one below (`focus-trap.mjs:24-46`). Return focus on
   deactivate: `finalFocusEl` ?? the active trigger ?? the first `[data-scope=dialog][data-part=trigger]`
   owned by the scope ?? the element focused before activation (`dialog.machine.mjs:164-174`),
   with `preventScroll`. The trap follows `aria-controls` into portaled children.
3. **Scroll lock** (`zag:remove-scroll/index.mjs`), ref-counted per document (`:61-79`). The
   scroller is `html` if it overflows, else `body` (`:15-18`). It gets `overflow: hidden`, plus
   `padding-right: <scrollbar width>` unless `scrollbar-gutter: stable` is already set (`:27-34`).
   `--scrollbar-width` goes on `html`, `body[data-scroll-lock]`. iOS uses `position: fixed` on the
   body with top/left offsets and restores the scroll position (`:35-55`).
4. **Hide outside** (`dialog.machine.mjs:179-183`, `zag:aria-hidden/walk-tree-outside.mjs`):
   `aria-hidden="true"` + `data-aria-hidden` on every body-level branch that holds neither the
   content nor anything it `aria-controls`, ref-counted. It skips `script`, `output`, `status`,
   `[aria-live]`, `[data-live-announcer]` (`:16-22`). It is deferred a frame. This is **not**
   `inert`.

### 2.3 DOM / ARIA (`zag:dialog/dialog.connect.mjs`)

- Trigger (`:25-43`): `type=button`, `aria-haspopup=dialog`, `aria-expanded`, `aria-controls`
  = content id **always, even when closed**, `data-state`, `data-ownedby`, `data-value`,
  `data-current`, id `dialog:<id>:trigger`. Clicking toggles, or with a different `value` while open
  switches the trigger value.
- Backdrop (`:45-51`): `hidden={!open}`, `data-state`.
- Positioner (`:53-61`): `pointer-events: none` when closed (also during the exit animation) or
  non-modal.
- Content (`:63-82`): `role`, `tabIndex=-1`, `data-state`, `aria-modal={modal}`, `aria-label` if
  given, `aria-labelledby` = title id while a title is rendered, `aria-describedby` = description id
  while one is rendered, `pointer-events: auto` when non-modal. DS overrides the content id with
  `useId()` (`DrawerRoot.tsx:86`).
- Close trigger (`:96-107`): `type=button`, click → `stopPropagation` + `CLOSE`.
- Ark presence (`ark/dialog-root.js`, `dialog-content.js`, `dialog-backdrop.js`): `lazyMount` +
  `unmountOnExit`. Content and backdrop each stay mounted until their exit animation ends. The
  positioner unmounts with the presence (`dialog-positioner.js`).

### 2.4 Timing summary

| Thing | When |
| --- | --- |
| content mounted | same commit as `open` |
| title/description presence → aria ids | next `raf` |
| focus trap + initial focus | next `raf` |
| `aria-hidden` outside | next `raf` |
| outside-press listener | deferred (`defer: true`), about a frame; e2e retries for this (`Dialog.e2e.ts:239-247`) |
| body `pointer-events: none` | microtask |
| scroll lock | effect, synchronous |
| return focus | when the trap deactivates, i.e. on the close transition, **before** the exit animation |
| unmount | after the content's `animationend` (150 ms close) |

### 2.5 DS-side fixes layered on top (behavior the twin must keep)

- Same-kind nesting counter (`DrawerNestingContext.tsx:52-82`): transitive, per kind, React tree.
  It drives `data-has-nested-same` and `--nested-same-kind-count`.
- `DrawerAncestorIdsContext` (`DrawerRoot.tsx:17-30`) for the cascade filter.
- Non-modal focus return (`useNonModalFocusReturn.ts:31-80`): only for `modal={false}` (Drawer
  master-detail; 0 Dialog consumers use `modal`).
- `DrawerClose` swallows `focus` in the capture phase (`DrawerClose.tsx:29-31,51`), so the
  "Close ESC" tooltip never opens on focus, including the initial focus on open. It opens on hover
  only.
- Close-button tooltip text: `Close` + `<Kbd>ESC</Kbd>` when `closeOnEscape`.

### 2.6 Oracle bugs (named, fixed in the twin, each logged)

| # | Bug | Where |
| --- | --- | --- |
| O1 | Consumer `data-testid` on `DialogContent` is overwritten by the cascade (or erased when the root has none) | `DialogContent.tsx:35-37` |
| O2 | `width` changes after mount are ignored | `DrawerProvider.tsx:50` |
| O3 | `minWidth` / `maxWidth` are dead props on Dialog | `Dialog.tsx:9-10`; only `DrawerResizeHandle` reads them |
| O4 | The Dialog's close button is announced "Close drawer" | `DrawerClose.tsx:58` |
| O5 | `DialogClose asChild` drops the cascaded test id | `DrawerClose.tsx:41` |
| O6 | `DialogPositioner` is public but `DialogContent` already renders one: a consumer that wraps gets two nested `fixed inset-0` positioners | `index.ts:9`; consumer `rules-lib/.../KeyboardShortcutsDialog.tsx:86` |
| O7 | Trigger `aria-controls` names a content that is not in the page while closed, and `aria-labelledby`/`describedby` dangle for one frame | `dialog.connect.mjs:35`, `dialog.machine.mjs:37-39` |
| O8 | Zag cascades dismissal to unrelated layers above (worked around by `keepOpenUnlessAncestorCloses`, and by consumers' `preventDialogLayerDismissal` ×4 copies) | `layer-stack.mjs:80-83` |

---

## 3. UI SDK equivalent: what ports

UI SDK `dialog` (`UISDK/packages/core/src/components/dialog/dialog.ts`, 600 LOC) and
`alert-dialog.ts` sit on `foundation/popups/popup.ts` (1511 LOC), which is the whole popup engine:
top layer via `popover="manual"` (`popup.ts:905-917,1242`), sheets, payload, controllers, pending
close actions, `closeWatcher` (Android back), `<form method=dialog>`, shortcuts.

| UI SDK piece | Port? | Why |
| --- | --- | --- |
| `foundation/popups/modal.ts` (366): `lockScroll` (ref-counted, `scrollbar-gutter: stable` when supported else `padding-right`, `--scrollbar-width`, `scroll-behavior: auto`, iOS touch guard instead of `position: fixed`), `inertOutside(keep)` (ref-counted `inert` on siblings along each ancestor path; keeps live regions and persistent layers; `.keep(el)` exempts a later child popup), `measureScrollerEarly` | **yes, nearly verbatim** → `BEH/behaviors/modal.ts` | It is what kernel spec §6.4 already decided: "Modality = Tab trap + `inert` outside, both ref-counted; scroll lock ref-counted" (`docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md:113`) |
| Tab trap: `popup.ts:1269-1352` (`keydown`, trap mode: wrap at the ends, positive tabindex, radio-group step-in) | **yes**, the trap branch only (~40 LOC) → `BEH/behaviors/focusTrap.ts` | Zag's trap is a 637-LOC focus-trap port; UI SDK's is small because `inert` makes the page unfocusable, so only Tab needs handling |
| `focus/tabbable.ts` (215) | partial | kernel already has `tabbables` / `initialFocus` matching Zag's rules (`BEH/primitives/popover/popoverPrimitive.ts:32-53`); move them to a shared `BEH/behaviors/focus.ts` |
| `focus/focus-recovery.ts` (122), `returnChain` (`popup.ts:838-857`) | optional | Zag returns to trigger ?? element focused before opening; a survivor chain is a nicety, not parity |
| `dialog-parts.ts` nesting state (`nested`, `stack`, `--dialog-stack`, `data-nested-open`, `:90-168`) | idea only | DS needs a same-kind count, not a total |
| top layer (`popover=manual`) | **no** | kernel uses `--layer-index` z-order (spec §6.4); DS CSS and every popup inside a dialog depend on it (`Dialog.e2e.ts:137-267`) |
| sheet presentation, payload, controller, pending `action`, `closeWatcher`, `form method=dialog`, trigger `shortcut`, `confirm()` | **no** (additive, defer) | not in DS/Zag. Adding them would change behavior against the oracle; they can come later without a break |
| alert dialog (`alertDialogPreset`, role `alertdialog`, never closes on outside press, initial focus on the first Close) | later, additive | DS has no alertdialog (0 uses); Zag supports `role` |
| Trigger without `aria-expanded` when modal (`dialog-parts.ts:48-52`) | **no** | deviates from Zag; keep `aria-expanded` |
| tests `UISDK/tests/specs/dialog*.spec.ts` (2.5k LOC, Playwright) | mine for cases | focus trap / return / scroll-lock / nested cases to copy into lab unit tests |

Header for ported files: `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`
plus `BEH/../THIRD_PARTY_NOTICES.md` lines such as "`src/behaviors/modal.ts`, from
`packages/core/src/foundation/popups/modal.ts`" and "`src/behaviors/focusTrap.ts`, from the trap
mode of `packages/core/src/foundation/popups/popup.ts`".

---

## 4. Kernel fit

### 4.1 Already there

- Layer stack (`BEH/behaviors/layers.ts`): logical parents (`:14-16,57-61`), Escape to the top
  layer, a refusing popover still takes the key (`:157-167`), outside press on the next frame after
  pointerdown, touch waits for click (`:136-145`), focus-outside, "only layers open when the cause
  happened" (no deferred-listener race like Zag's), `--layer-index` on the element (`:196-200`).
- Presence: `whenExitEnds` (`BEH/behaviors/presence.ts:17-39`), `whileOpen` / `contentUpdate` /
  `stopExit` (`BEH/primitives/overlay.ts:12-52`).
- `initialFocus` / `tabbables` / `restoresFocus` (`popoverPrimitive.ts:32-103`), the same rules as
  Zag `getInitialFocus`.
- `Portal` (`BEH/react/Portal.tsx`), `LayerParentContext` (`BEH/react/LayerParentContext.ts`),
  lab `usePortalContainer` (`LAB/Popover/usePortalContainer.ts`).
- `createChange` / `ChangeDetails` (veto via `cancel()`), `definePrimitive`, `createParts`.
- `checkPattern` dialog / alertdialog rules (`BEH/testing/patternPopups.ts:265-361`): focus inside,
  Tab wraps, `aria-modal="true"` when trapped or the page is inert, Escape.

### 4.2 Missing (proposed names)

| Need | Proposal | Size |
| --- | --- | --- |
| Dialog layer preset | `LayerPreset = 'popover' \| 'tooltip' \| 'dialog'`; `'dialog'` defaults: dismiss on Escape and outside press, not on focus-outside when modal | small |
| Pointer blocking (Zag `isBelowPointerBlockingLayer`) | `LayerOptions.blocking?: () => boolean`: `dismissOutside` stops walking down after a blocking layer, so a popover below a modal never closes on a press in the backdrop | small, `layers.ts:115-130` |
| Mirror `--layer-index` onto the backdrop and positioner (Zag `layerStyleTargets`) | `LayerOptions.mirror?: () => readonly HTMLElement[]`; `sync()` writes `--layer-index` to each; cleared on remove | small, `layers.ts:196-200` |
| Cascade close to logical children | on `remove()`, call `onDismiss('parent-close', event)` for every open layer whose `parent` chain reaches it; new `DismissReason` `'parent-close'` (UI SDK's name) | small. This replaces `keepOpenUnlessAncestorCloses` and consumers' `preventDialogLayerDismissal`, because only logical children cascade (fixes O8) |
| Scroll lock + inert outside | `BEH/behaviors/modal.ts`: `lockScroll(doc, el)`, `inertOutside(keep)` (port, §3) | port ~300 LOC |
| Focus trap | `BEH/behaviors/focusTrap.ts`: `trapFocus(el, { initial, onDeactivate })` with a shared trap stack in the layers realm (`Symbol.for('wds.layers@1')`, add a `traps` key → bump to `@2` or add the key additively) | ~80 LOC |
| Shared focus helpers | move `tabbables`, `initialFocus`, `isFocusable` from `popoverPrimitive.ts` to `BEH/behaviors/focus.ts` (popover, menu and select import them) | move |
| Dialog primitive | `BEH/primitives/dialog/dialogPrimitive.ts` + `Dialog.tsx`; slots `root, trigger, backdrop, positioner, content, title, description, close`; options `open, defaultOpen, onOpenChange, modal, closeOnEscape, closeOnOutsidePress, role ('dialog' \| 'alertdialog'), initialFocus?, finalFocus?`; reasons `trigger-press \| close-press \| escape \| outside-press \| focus-outside \| parent-close \| imperative`; content `aria-modal`, `aria-labelledby` / `aria-describedby` only while the title/description part is bound (the "part is mounted" helper, README `:451+`), trigger `aria-controls` only while mounted (popover precedent `popoverPrimitive.ts:205`); positioner `pointer-events:none` when closing or non-modal; content `pointer-events:auto` when non-modal | medium, mostly `popoverPrimitive.ts` reshaped |
| Same-kind nesting count | keep it in the lab: move `DrawerNestingContext.tsx` (pure React, Ark-free) to the shared lab panel core. No kernel API needed | move |
| Ark-free scroll area with `data-overflow-y`, `data-at-top`, `data-at-bottom`, viewport `tabIndex=0` only when both axes overflow (`zag:scroll-area/scroll-area.connect.mjs:88-94`) | promote `LAB/DropdownMenu/DropdownMenuScrollArea.tsx` to a lab `ScrollArea` and add the two edge flags (it sets only `data-overflow-y` / `data-hover`, `:71-90`) | small, but a **blocker**: DialogBody's border-on-scroll CSS reads them |
| `persistentElements` (Zag) / kept layers | `inertOutside(...).keep(el)` covers child popups; lab overlays opened inside a dialog must call it, or portal into the dialog | covered by the port |

---

## 5. Forward public API (API_CONVENTIONS.md)

### 5.1 Sketch

```ts
type DialogOpenChangeReason =
  | 'trigger-press' | 'close-press' | 'escape' | 'outside-press'
  | 'focus-outside'   // only when modal={false}
  | 'parent-close' | 'imperative';
type DialogOpenChangeDetails = ChangeDetails<DialogOpenChangeReason>; // reason, event?, cancel(), canceled

interface DialogProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;                 // new
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  modal?: boolean;                       // default true
  closeOnEscape?: boolean;               // default true
  closeOnOutsidePress?: boolean;         // was closeOnOutsideClick; default true
  overlay?: boolean;                     // default true
  width?: number | string;               // default 560; now reactive (O2)
  id?: string;                           // seeds part ids (§11), new
}
interface DialogTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'children'|'color'|'value'>, TestableProps {
  children: ReactNode; asChild?: boolean; value?: string;
}
interface DialogContentProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  children: ReactNode; asChild?: boolean;
}
// Header/Title/Description/Body/Footer: ComponentPropsWithRef<tag> + TestableProps (additive: className + rest now forwarded)
interface DialogFooterControlsProps extends ComponentPropsWithRef<'div'> { placement?: 'left' | 'right' }
interface DialogCloseProps extends Omit<ComponentPropsWithRef<'button'>, 'color'>, TestableProps { asChild?: boolean }
```

Parts: `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`,
`DialogDescription`, `DialogBody`, `DialogFooter`, `DialogFooterControls`, `DialogClose`. Every part
exports `<Part>Props` (§13); types `DialogOpenChangeDetails` / `DialogOpenChangeReason` (§4).
Removed: `DialogPositioner`, `kind`, `minWidth`, `maxWidth`, `onInteractOutside`, `onEscapeKeyDown`.
New `data-slot`s: `dialog-content`, `dialog-positioner`, `dialog-backdrop`, `dialog-trigger`. The
inner parts keep `drawer-*` slots (shared with Drawer; the content CSS keys on them). New test ids
`--positioner`, `--backdrop` (Popover precedent).

Additive, deferred, kernel-ready: `role='alertdialog'`, `initialFocus` / `finalFocus` on
DialogContent, a controller, `confirm()`.

### 5.2 Breaks and recipes (`dialog-api`, for `MIGRATION.md`)

Consumer census: 202 files import `@wallarm-org/design-system/Dialog` (core-frontend 75,
wallarm-cloud-console 26 + 32 in the `agl-155` copy, agentic-layer 19, discovery 14,
rules-frontend 3 + 9 in `-wt`, deployment-mgmt 6, sessions-api 6, flow-mgmt 4, ip-acl 3,
security-testing-ui 3, ip-lists 2). `<Dialog` 194, `<DialogContent` 194, `<DialogTrigger` 3 (almost
all are controlled), `<DialogClose` 96 (86 `asChild`), `<DialogFooterControls` 127,
`<DialogDescription` 53, `width=` mostly `400`. 0 uses of `modal=`, `minWidth=`, `kind=`,
`onEscapeKeyDown=`, and 0 `onInteractOutside=` on a Dialog (all 15+ are on Drawer).

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `dialog-api` #1 | `closeOnOutsideClick` → `closeOnOutsidePress` (the lab Popover name, `LAB/Popover`; rule §0.2 "inconsistency inside the lab") | yes: rename the attribute on `Dialog` | 4 (core-frontend `AccountDeleteConfirmationDialog.tsx:97`, `NodeSyncDialog.tsx:117`, `IssuedCredentialDialog.tsx:74`, + the deployment-mgmt copy) |
| `dialog-api` #2 | `minWidth` / `maxWidth` removed (dead, O3) | yes: delete | 0 |
| `dialog-api` #3 | `kind` removed (internal) | yes: delete | 0 |
| `dialog-api` #4 | `onInteractOutside(e)` / `onEscapeKeyDown(e)` (Ark event types, §11) → `onOpenChange(open, d)` with `d.reason` `outside-press` / `focus-outside` / `escape`, `d.event`, `d.cancel()` | report: the handler body reads `e.detail.originalEvent` → `d.event` | 0 on Dialog (Drawer's are in the Drawer recon) |
| `dialog-api` #5 | `DialogPositioner` export removed (O6) | yes: unwrap `<DialogPositioner>{x}</DialogPositioner>` → `{x}`, drop the import | 2 files (`KeyboardShortcutsDialog.tsx:86` in core-frontend and rules-frontend `rules-lib`) |
| `dialog-api` #6 | consumer `data-slot` on `DialogContent` no longer lands (the kernel owns `data-slot`, Popover precedent) | report: use `className` or the content test id | same 2 files (`data-slot="keyboard-shortcuts-dialog"`) |
| `dialog-api` #7 | Ark DOM gone: `[data-scope="dialog"]`, `[data-part=content\|backdrop\|positioner\|trigger\|title\|description\|close-trigger]`, `dialog:` ids, `data-ownedby`, `data-nested` / `data-has-nested`, `--nested-layer-count`, `body[data-inert]`, `body[data-scroll-lock]`, `[data-aria-hidden]` → `[data-slot=dialog-content]` etc.; the page is `inert`, not `aria-hidden` | report. Suggested selector `[data-slot=dialog-content], [data-slot=drawer-content]`. The `preventDialogLayerDismissal` helpers (4 copies) and `useDetailDrawerClose` exist because of O8, and become deletable once Drawer is a twin too | 12 files match `data-scope="dialog"` (e.g. core-frontend `shared/lib/preventDialogLayerDismissal.ts:14`, `useDetailDrawerClose.ts`, `rules-lib/liftLayer.ts`, cloud-console e2e) |
| `dialog-api` #8 | default close label `Close drawer` → `Close dialog` (O4) | report: `getByRole('button', { name: 'Close drawer' })` / `getByLabelText` inside dialogs | about 2 Dialog sites (`rules-lib/e2e/pointSelector.ts:154` ×2 copies); most of the 14 `Close drawer` files are Drawer |
| `dialog-api` #9 | `DialogContent data-testid` now wins over the cascade (O1); `DialogClose asChild` now cascades (O5) | report (behavior fix) | `KeyboardShortcutsDialog` ×2 |
| `dialog-api` #10 | `width` reactive (O2); no dangling `aria-controls` / `aria-*by` (O7); only logical children close with a parent (O8) | report text only | — |

Not breaking: `onOpenChange(open)` → `(open, details)` (`onOpenChange={setOpen}` still type-checks;
13 such sites), `defaultOpen`, `id`, exported Props types, `className` / rest props on the inner
parts.

DS-internal work at the swap: `Dialog.figma.ts`, `patternBaseline.test.tsx:103-118` snapshot (the
jsdom artifacts should go away), `Dialog.e2e.ts` `[data-scope="dialog"]` locators → test ids,
guideline stories (`guidelines/patterns/confirmation-dialogs.stories.tsx`,
`create-edit-forms.stories.tsx`, `filtering.stories.tsx`, `templates/*`), Toast / InlineEdit /
Tooltip stories that open a Dialog.

---

## 6. Parity probe (Storybook :6007, DS story vs lab story, same viewport)

Lab stories: `Behaviors Lab/Components/Dialog/<Name>`, each with the DS story beside it, closed by
default, no wrappers, named handlers. Port Basic, WithFooter, WithDescription,
WithFooterLeftActions, Sizes, CustomSizes, Scrollable, WithInputAtEdge(+Scrollable), Controlled,
NoClosableOnEsc, NoOverlay, WithNested, WithTabs (lab Tabs), WithNestedSelect (lab Select + lab
DropdownMenu). **Blocked**: WithNestedCalendar (no lab Calendar) and WithNestedDrawer (needs the
Drawer twin). An Ark popup inside a lab modal is inert and unclickable, so a mixed story would
fail.

Per story, open via the trigger, then record for both:

1. DOM: content `role`, `aria-modal`, `tabindex=-1`, `data-state`; `aria-labelledby` /
   `aria-describedby` resolve to the title/description text (after 2 frames); trigger
   `aria-haspopup`, `aria-expanded`, `aria-controls` → content.
2. Initial focus: `document.activeElement` after 2 frames = header Close button (`dialog--close`),
   and its tooltip is **not** open. Hovering it shows `Close ESC` (no `ESC` when
   `closeOnEscape=false`).
3. Tab ×(stops+1) and Shift+Tab ×(stops+1): focus never leaves the content and wraps. Record the
   tab-stop list; the scroll viewport is a stop only when both axes overflow.
4. Escape: closes; focus returns to the trigger without scrolling; `onOpenChange(false)` once.
   NoClosableOnEsc: stays open, and a Select opened on the page beneath it does not close.
5. Backdrop press at (10,10): closes after one frame (lab: no retry needed). A press inside the
   content: stays open. A drag that starts in an input and ends on the backdrop: compare.
6. Page while open: `getComputedStyle(html).overflow`, `padding-right` vs `scrollbar-gutter`,
   `--scrollbar-width`; screenshot of a scrolled page with a classic scrollbar (no layout shift);
   the page's siblings: DS `aria-hidden=true` + body `pointer-events:none`, lab `inert`; a page
   button cannot be clicked or focused in either.
7. Z-order: positioner / backdrop computed `z-index` at levels 0/1/2 = 50/40, 70/60, 90/80
   (WithNested); `--layer-index` on positioner and backdrop.
8. Pushed back (WithNested): level 1 with level 2 open: `data-has-nested-same`,
   `--nested-same-kind-count: 1`, computed `scale` 0.98, `translate` `0 -32.65px`; with level 3
   open: count 2, scale 0.96. Close level 3 via Back: focus returns to the level-3 trigger and
   level 2 is interactive again.
9. Exit: content `data-state=closed` for 150 ms, positioner `pointer-events:none` during exit
   (the page is clickable while it fades), backdrop fades over 200 ms, both then unmount.
10. WithNestedSelect: the lab Select / DropdownMenu content wins `elementFromPoint` over the
    nested dialog, and choosing an option closes the popup only. Escape with the Select open closes
    the Select only.
11. Controlled: external button opens; Escape / backdrop / Cancel each fire
    `onOpenChange(false, { reason })`; `details.cancel()` keeps it open (lab only).
12. Cross-widget timing: a lab DropdownMenu item that opens a Dialog. Check the final focus after
    the dialog closes (Zag: the element focused before the trap activated, the menu trigger after
    the menu restored focus). This is the most common consumer pattern (3 `DialogTrigger` uses vs
    194 dialogs).
13. Toasts: a DS toast shown while a modal is open. Is it clickable today? The lab must match:
    `inertOutside` keeps live regions.
14. Screenshots (`animations: 'disabled'`): the 9 e2e visual states pixel-diffed DS vs lab.
15. `checkPattern(content, 'dialog')` = 0 problems on the lab (the DS baseline has 3 jsdom
    artifacts).

---

## 7. Risks and decisions

| # | Decision / risk | Recommendation |
| --- | --- | --- |
| D1 | Dialog = Drawer: one panel core | Build `lab/Drawer/` core parts (Header, Title, Description, Body, Footer, FooterControls, Close, the nesting context) with `kind`, and make `lab/Dialog` thin like today. Do Dialog and Drawer in **one step**, or design the core in step 10 with Drawer's resize and non-modal focus return in mind (the drag behavior exists) |
| D2 | `inert` (UI SDK, kernel spec §6.4) vs Zag's `aria-hidden` + body `pointer-events:none` | `inert`. It is the same for users and stronger for AT and find-in-page. Keep live regions and toasts usable (probe 13). Log it as a deliberate difference, not a bug |
| D3 | Scroll compensation: Zag `padding-right` vs UI SDK `scrollbar-gutter: stable` | Port UI SDK (no layout shift either way; no `position:fixed` jump on iOS). Verify with probe 6 screenshots |
| D4 | Cascade semantics | Logical-parent `parent-close` in the kernel. It makes `keepOpenUnlessAncestorCloses`, `DrawerAncestorIdsContext` and the consumers' `preventDialogLayerDismissal` unnecessary |
| D5 | Mixed stacks before the swap: Ark popups (DS Calendar/DatePicker, Toast, CodeSnippetFrame's Zag `trapFocus` + `trackDismissableElement`, `DS/CodeSnippet/internal/CodeSnippetFrame.tsx:4-5,115-119`) inside a lab modal become inert, and their traps fight | Lab stories use only lab overlays. At the swap, CodeSnippetFrame must move to `trapFocus` / `pushLayer` in the same release (kernel spec v3 row: "drop `@zag-js/focus-trap` from `CodeSnippetFrame`") |
| D6 | Blocker: lab ScrollArea with `data-at-top` / `data-at-bottom` | Promote `DropdownMenuScrollArea` to `lab/ScrollArea` first |
| D7 | `data-scope` compat attributes for consumers | Do not keep them (Popover precedent). Report-only migration with the `data-slot` selector |
| D8 | `Close drawer` label | Fix to `Close dialog` and log it (low use). Alternatively keep it until the swap and fix it in a follow-up |
| D9 | `--layer-index` counts tooltips in the kernel but not in Zag | Benign (monotonic). Accept, note in the README differences |
| D10 | Focus return target for dialogs without a `DialogTrigger` (most consumers) | Zag parity: the element focused before open. Probe 12 decides whether a UI SDK survivor chain is needed |
| D11 | `alertdialog` / `initialFocus` / `finalFocus` | Additive. The kernel primitive takes them now (cheap); expose them in the lab later |
| D12 | `width` default 560 vs Drawer default 640 | Keep the per-kind defaults; drop the min/max constraints only on Dialog |
