# Behaviors Lab, step 10: modality, ScrollArea, Dialog, Drawer, SearchModal, Toast, Tour

Parent specs: steps 1–9b in this folder. Step 9: `2026-12-01-behaviors-lab-step9-small-components-design.md` (R115–R131). Step 9b: `2026-12-01-behaviors-lab-step9b-api-design.md` (R132–R145; R132 supersedes R115). Their layout, story, gate, license, oracle-probe and no-Ark rules carry over unchanged, and [`lab/API_CONVENTIONS.md`](../../../packages/design-system/src/lab/API_CONVENTIONS.md) (R133) is binding for every API below.

Recon: `2026-12-01-behaviors-lab-step10-recon/{modal-kernel,dialog,drawer,searchmodal,scrollarea,toast,tour}.md` in this folder (copied from the session scratchpad by plan Task 0, `git add -f`). The SearchModal probe scripts (`step10-recon/probe/`) stay in the scratchpad (R97: probe scripts are never committed); their **[probe]** numbers are copied into the measurements doc by Task 0. Each recon file's parity section is the probe checklist and its risks section the open decisions; the rulings in §7 settle them. Where two recon files disagree (inert vs `aria-hidden`, the outside-press prop name, `width`), §7 says which one wins and why.

## 1. Intent

The goal of the whole effort is an Ark/Zag-free twin of every DS component, built on `packages/behaviors`, that behaves and looks 1:1 like the DS component it replaces. The DS component is the oracle. Any deviation is a named oracle bug.

The user's standing decisions:

> "да делай все по порядку но пока не уберай текущие компоненты а скалдывай все новые в Lab, в моменте заменим просто"

> "если что мы сделаем breaking change это не страшно, делай так что бы было максимально хорошо и продуманно на перед"

So:
- the DS components (`packages/design-system/src/components`) and theme stay untouched; they are the behavior and look oracle;
- every new twin lives in `packages/design-system/src/lab`, and the swap happens later in one go;
- the public API follows `API_CONVENTIONS.md` and may break the DS API; every break gets a row in `lab/MIGRATION.md` under one `<component>-api` id;
- behavior and look stay 1:1, except named oracle bugs.

This step is the overlay family the kernel deferred twice ("Modality … move to step 5 with Dialog", step 3 spec §Non-goals). It adds **modality** to the kernel (Tab trap, `inert` outside, scroll lock, persistent layers, cascade on parent close) and the six twins that need it or sit next to it: ScrollArea (DialogBody/DrawerBody depend on it), Dialog, Drawer, SearchModal, Toast and Tour.

## 2. What DS/Ark do today (the contract)

Ark 5.39.2 / Zag 1.43.3. File:line references are in the recon files.

- **Modal machinery (Zag `dialog`, shared by Dialog, Drawer, SearchModal).**
  - Defaults: `modal` true → `trapFocus`, `preventScroll`, pointer blocking, `hideContentBelow`; `closeOnEscape` true; `restoreFocus` true.
  - Dismissable layer (`type: 'dialog'`, `defer: true`, `pointerBlocking: modal`, `layerStyleTargets: [backdrop, positioner]`, triggers excluded): Escape to the top-most layer only, consumed even when `closeOnEscape=false`; outside press ignored below a blocking layer; listeners attach a frame late (e2e retries for it). Removing a layer dismisses **every layer above it in the stack** (DS vetoes with `keepOpenUnlessAncestorCloses`; consumers copy `preventDialogLayerDismissal` 4×).
  - Pointer blocking: body `pointer-events:none` + `data-inert` (microtask); a backdrop "click" targets `<html>`.
  - Focus trap (rAF late): initial focus `[autofocus]`/`data-autofocus` → first tabbable → content; Tab wraps; capture `focusin` pull-back; one trap stack; return focus (`setTimeout`) to the trigger → the element focused before open, only if focus is on body/inside a trap, `focusVisible` only after the keyboard. Controlled elements (`aria-controls` + `aria-expanded`) count as inside.
  - Scroll lock: ref-counted; `overflow:hidden` + `padding-right` that **overwrites** existing padding; `--scrollbar-width` on html; `body[data-scroll-lock]`; iOS fixes the body (`position:fixed`, scroll restored).
  - Hide outside: `aria-hidden` + `data-aria-hidden` on siblings up the tree, once, a frame late; live regions skipped. Not `inert`.
  - z-index: overlay `40 + i*20`, positioner `50 + i*20`, `i` = Zag `--layer-index` mirrored onto backdrop and positioner. Nothing in DS or consumers reads `data-scroll-lock`, `data-inert`, `data-aria-hidden` or `--scrollbar-width` (0 hits).
- **Drawer** (`components/Drawer`).
  - Root: `open`, `onOpenChange(open)` (bare boolean, no reason), no `defaultOpen`; `closeOnEscape`, `closeOnOutsideClick` (→ Ark `closeOnInteractOutside`, also covers focus-outside), `overlay`, `modal` (all default true); `width` (number px or CSS string) read **once** (`useState(initialWidth)`), `minWidth`/`maxWidth` (400/1130), `kind`, `onInteractOutside(ArkEvent)`, `onEscapeKeyDown(KeyboardEvent)` (both fire before the close check), `data-testid`. Defaults width 640; presets 640/960/1130 unexported.
  - Parts: Trigger (`value` = Ark multi-trigger), Content (portal + Overlay + positioner + Ark content, **no `data-slot`**, `ref`, `asChild`), Header (auto `DrawerClose` unless one is a direct child), Title (`h2`), Description, Body (Ark ScrollArea; border-on-scroll CSS reads `data-overflow-y` / `data-at-top` / `data-at-bottom`), Footer, FooterControls (`placement`), Close (ghost Button + Tooltip "Close" + `<Kbd>ESC</Kbd>` when `closeOnEscape`; focus swallowed in capture so the tooltip opens on hover only; `aria-label='Close drawer'`), ResizeHandle (`mousedown`, 16 ms throttle, clamp to min/max, `data-resizing`, tooltip "Drag to resize", **no name, no keys**), Positioner, Overlay, Portal, `useDrawerContext`, cva exports, `DrawerInteractOutsideEvent`, nesting internals.
  - DS fixes on top of Zag: same-kind push-back count (`data-has-nested-same`, `--nested-same-kind-count`; scale `0.98 − n·0.02`, translate-x `−60px/scale·n`), ancestor-only cascade, modal ignores focus-outside, non-modal focus return (`useNonModalFocusReturn`: last page opener, never after a page click).
  - Look: positioner `fixed inset-0 flex justify-end p-8`; content 300 ms in / 150 ms out, fade + 25 % slide right; Overlay 200 ms fade, `backdrop-blur-xs`.
  - Tests: `Drawer.test.tsx` (pass-through, veto hooks, hand-off: a Dialog closing while a Drawer mounts keeps the Drawer, non-modal focus return ×6, `--layer-index` fallback); `Drawer.e2e.ts` (screenshots, stacking via `elementFromPoint`, resize handshake, non-modal focus return). Several locators use `[data-scope="dialog"]`.
- **Dialog** (`components/Dialog`). Not a component of its own: `<Drawer kind='dialog' width=560 minWidth=400 maxWidth=1130>`; eight of its parts re-export Drawer parts. Own code: `DialogContent` (portal > Overlay > `DialogPositioner` `fixed inset-0 flex center p-32` > Ark content, slide from bottom, header padding override, push-back on the y axis) and the public `DialogPositioner`. `index.ts` exports no Props types. Oracle bugs: content `data-testid` overwritten by the cascade; `width` read once; `minWidth`/`maxWidth` dead; close announced "Close drawer"; `DialogClose asChild` drops the cascaded test id; `DialogPositioner` wrapped by a consumer gives two positioners; `aria-labelledby`/`describedby` dangle for one frame. Consumers: 194 `<Dialog`, 0 `modal=`/`kind=`/`onInteractOutside` on Dialog.
- **SearchModal** (`components/SearchModal`). Ark only for the modal Dialog; the list engine is hand-written (`activeIndex` in context, items from `querySelectorAll('[data-search-item]:not([disabled])')`, active state read from `ref.current` during render: 3 React Compiler bailouts).
  - Root: `<div class="contents" data-slot="search-modal" data-testid>`; `open`, `onOpenChange(open)`, `onQueryChange(query)`; no `defaultOpen`. Document `keydown` Cmd/Ctrl+K toggles via `onOpenChange` only (no-op when uncontrolled), `e.key === 'k'` (misses Cyrillic and Caps Lock), ignores `repeat`.
  - Parts: Trigger, Content (positioner `z-[calc(var(--drawer-overlay-z-index)+1)]` = 41, **not layer-aware**), Input (Clear and Close `tabIndex=-1` internal buttons), Body (`role=listbox`), Group, GroupLabel, Item (`button role=option aria-selected`, `asChild`, `onSelect()`, `closeOnSelect`), Empty, Footer, public `useSearchModalContext`.
  - Keys on the content: ArrowUp/Down wrap over enabled items; Enter `.click()`s `items[activeIndex]`; hover sets the index and scrolls it into view. Probed oracle bugs SM-B1…B13 (invisible highlight, pointer steals highlight on open, Enter runs the highlighted not the focused row, stale filter on reopen, hotkey layouts, uncontrolled can't close, nameless dialog/listbox, disabled link navigates, stale index, auto-repeat toggles, Enter during IME, z 41, hover scrolls). No unit tests, no e2e. One consumer (core-frontend `SearchWallarm`, 6 files) with two workarounds.
- **ScrollArea** (`components/ScrollArea`, Zag `scroll-area`).
  - Parts: root, Viewport (`className` stripped), Content, Scrollbar (`orientation`, one internal thumb, `className`/`style` stripped), Corner. No `data-slot`; root always resets the test-id cascade. Ark root renders `dir="ltr"` always and `id="scroll-area-${id}"`.
  - Behavior: data attrs `data-overflow-x|y`, viewport `data-at-*` (1 px rule), `data-hover` (enter and every move, touch too), `data-scrolling` (1000 ms), `data-dragging`; min thumb 20; strict overflow; ResizeObserver on content and root only (`setTimeout 1`); thumb drag on document without capture; track press jumps (no paging); wheel over a bar forwarded only to bars present at start, no `deltaMode`; viewport `tabIndex=0` only when both axes overflow; first render claims both overflows; content `min-width: fit-content` always.
  - Look: thumb fades to 50 % on hover only (DS CSS ignores `data-scrolling`); bar geometry 4 px from the edges.
  - 11 DS components use it internally; the lab has a hand copy (`lab/DropdownMenu/DropdownMenuScrollArea.tsx`) for DropdownMenu and Select.
- **Toast** (`components/Toast`, Zag `toast` + `toast-group`). A store plus a region, not a layer.
  - `toaster` (Ark `createToaster({ overlap: true, gap: 12 })` + DS `create`/`update` patches), `useToast()` (`{ create, update({ id, ...o }), dismiss({ id }?) }`), `Toaster`, `ToastActions`, `Toast`.
  - Options: `title`, `description`, `type` (default `info` when omitted), `actions`, `icon`, `variant` (description forces `extended`), `closable`, `duration` (DS 5000/10000; `loading` and `Infinity` persist; `Number.MAX_SAFE_INTEGER` works because Zag times by rAF), `id` (upsert; an update after removal resurrects).
  - Region: `role=region aria-live=polite`, label "Notifications, bottom (altKey+T)", Alt+T capture hotkey, hover/focus expands and pauses (remaining time kept), focus restore, dismissable **branch** (pointer in a toast never dismisses open Ark layers; Escape is not branch-aware). Exit is a CSS transition inside the 200 ms `removeDelay`. Max visible 3 is CSS only (`nth-child(n+4)` hidden while its timer runs). Stack look is Zag's inline CSS vars (`--x/--y/--scale/--z-index/--height/--opacity`, `data-first`, `data-stack`).
  - Oracle bugs O1–O10 (dangling labelledby, page-hidden pause unhandled, raw hotkey label, Escape ignores `closable`, `type: undefined` → no icon, hidden 4th+ toasts expire, update resurrects, progress bar not restarted, doubled region in ClickToCopy stories, `'text-'` substring test). No unit tests; e2e locates by `data-scope`.
- **Tour** (`components/Tour`, Zag `tour`). 0 consumer uses.
  - `useTour(options)` returns the whole Zag API; `<Tour tour={tour}>` takes Ark render-strategy props; `TourClose` is the only child read. Steps are Ark `StepDetails` (`type`, `target`, `placement`, `backdrop`, `actions`, `effect`, `meta.mediaSrc/mediaAlt/shape`).
  - Machine: resolve target (MutationObserver, 3000 ms → `not-found`), `scrollIntoView` + 100 ms, effect lifecycle (previous step stays until `show()`), `loop: true` next/prev, trap over **content + target** (no return focus), Escape in document capture with `stopPropagation`, outside press ignored inside the spotlight rect, clip-path backdrop hole, spotlight follows positioning updates. DS adds last-action focus per step and blocks ArrowRight during an effect.
  - Content `role=alertdialog aria-modal aria-live=polite`, actions' `aria-label` overrides visible labels. Oracle bugs O1–O10 (wrap on last `next()`, double status on last-step close, Skip fires `dismissed`, label-in-name, absolute backdrop on scrolled page (to verify), dead `floating`/`arrow`, progress vs wait steps, focus lost on close, dangling aria refs, `TourClose` missing from the root barrel).

## 3. Goals

### 3.1 Kernel (`packages/behaviors/src`)

Ported files start with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and get a `THIRD_PARTY_NOTICES.md` entry (R162). UI SDK names are kept.

- **`behaviors/modal.ts`** (port of `foundation/popups/modal.ts`, realm `Symbol.for('wds.modal@1')`): `lockScroll(doc, modal?) => release`, `measureScrollerEarly(doc)`, `inertOutside(keep[]) => release & { keep(el) }`, with the `setStyle` / `writeStyle` helpers (`foundation/platform/style.ts`) and `isIOS()` (`foundation/platform/env.ts`). Live regions, `[data-announcer]` and persistent layers are always kept (R147, R148).
- **`behaviors/tabbable.ts`** (port of `foundation/focus/tabbable.ts`): `tabbables`, `isTabbable`, `nextTabbable`, `positiveTabStops`, `radioGroup`, `focusables`. `tabbables` / `initialFocus` / `isFocusable` move here from `popoverPrimitive.ts`, which re-exports them (R150).
- **`behaviors/focusTrap.ts`**: `trapFocus(containers: () => readonly (HTMLElement | null)[], options?: { initialFocus?, contains?, onActivate? }) => release`, and `insideActiveTrap(node)` (true when the node is inside a container of any trap on the stack). Tab wrap ported from the UI SDK `trap` Tab mode (`popup.ts` keydown); capture `focusin` pull-back (Zag); one active trap, the newest; persistent layers count as inside every trap (R150). Activation is one rAF late; a release before it cancels the frame.
- **`behaviors/shortcut.ts`** (port of `foundation/platform/platform.ts`): `matchesShortcut`, `matchesKey`, `isApple`; `bindShortcut(doc, match, handler)` skipping `repeat`, `defaultPrevented`, `isComposing` (R157; for the SearchModal hotkey the last two are **SM-B14**).
- **`behaviors/layers.ts`**, additive in `wds.layers@1` (R149):
  - `LayerPreset` += `'dialog'`; defaults: outside press dismisses every preset but `tooltip`, focus-outside dismisses a `popover` and a non-modal `dialog`;
  - `LayerOptions.parent` may be a getter (`() => Layer | null`), resolved lazily in `owns()`, the cascade and `keep`, so a parent bound later in the same commit still counts;
  - `LayerOptions.modal?: () => boolean` (a wall: the outside-press walk stops at it; focus-outside ignored);
  - `LayerOptions.styleTargets?: () => readonly (Element | null)[]` (mirror `--layer-index`, Zag `layerStyleTargets`; never cleared on remove, the parts unmount with their last value); `Layer.sync()` for a target that binds late;
  - `LayerOptions.insideRect?: () => DOMRectLike | null` (Tour spotlight ring);
  - cascade: removing a layer sends `onDismiss('parent-close')` to its open logical descendants only; survivors (vetoed or controlled) are re-parented to the removed layer's parent;
  - `Layer.keep(el)` (exempts a layer above a modal from its `inertOutside`; `pushLayer` calls it for each modal below);
  - `bindPersistentLayer(el) => release` (UI SDK body: toast regions are inside every layer for outside press and focus-outside, never made inert, and on bind call `keep(el)` on every open layer that has one; not for Escape);
  - `layerOf(node)` (the top-most layer that owns a node) and `holdExiting(el) => release` (a dialog content still mounted for its exit: focus landing inside it is focus-outside for no layer, DS `ignoreProgrammaticFocusOutside`);
  - focus-outside re-checks `document.activeElement` at its rAF (a trap that pulled focus back dismisses nothing);
  - `owns()` follows controlled elements (`aria-expanded="true"` + `aria-controls`, target role in `menu | listbox | dialog | grid | tree | region | application`, no `aria-modal`), Zag parity.
- **`behaviors/position.ts`**: `PositionOptions.onUpdate?: ({ placement, reference }) => void` after each compute (Tour spotlight and clip path).
- **`primitives/dialog/`** (`definePrimitive`, React parts in `react/primitives.ts`, primitive story in `lab/primitives/`) (R151):
  - state `{ open, mounted }` (`OverlayState`); options `open` / `defaultOpen` / `onOpenChange(open, details)`, `modal` (true), `closeOnEscape` (true), `closeOnOutsidePress` (true; kernel name, internal), `role: 'dialog' | 'alertdialog'` (kernel only), `initialFocus?`, `finalFocus?`;
  - slots `root` (no DOM), `trigger`, `backdrop` (own presence), `positioner`, `content`, `title`, `description`, `close`;
  - reasons `trigger-press | close-press | escape | outside-press | focus-outside | parent-close | shortcut | item-press | imperative` (the last three for SearchModal and code);
  - `LayerParentContext` is provided by the `Content` wrapper (`layer ?? parent`), as `Popover.Content` does, never by the root: only overlays rendered inside the content are logical children (DS `Drawer.test.tsx:444-476`).
- **`primitives/scrollArea/`** (R156): `scrollAreaModel.ts` (port of `scroll-area-model.ts` math with Zag constants: `thumbGeometry` min 20, `draggedPosition`, `jumpPosition`, `scrollSides`, strict `overflows`) + test; `scrollAreaPrimitive.ts` (slots `root`, `viewport`, `content`, `scrollbar` (`orientation`), `thumb`, `corner`; rendered state `{ overflowX, overflowY }`; everything per frame written in `bind`); `bindTabStop` (port of the UI SDK tab-stop rule), with a kernel-only `tabStop: false` option for active-descendant lists (Select, DropdownMenu). Guards for missing `ResizeObserver` / `IntersectionObserver`.
- **`primitives/command/`** (R157): slim port of UI SDK `components/command` (keyboard, ARIA, highlight, query; no filter, items, pages, pending, controller). Slots `root`, `input` (combobox, `aria-activedescendant`), `list` (listbox labelled by the input), `item` (`focus: 'active-descendant'`, `data-highlighted`, `aria-disabled`, `pressKeepsFocus`), `group`, `group-label`, `empty`. Options `query` / `defaultQuery` / `onQueryChange`, `autoHighlight` (true), `loop` (true). The input handles only ArrowUp, ArrowDown and Enter: no Escape (left to the dialog layer; the UI SDK `escape-key` query clear is not ported), no PageUp/PageDown, Home/End or Cmd+Arrow (they stay with the input caret, DS). An item's key is `value ?? view.id('item', <mount order>)`.
- **`primitives/toast/`** (R158): `toaster.ts` (port of `toaster.ts`, realm `wds.toaster@1`), `toastTimers.ts` (port of `toast-timers.ts`, pause reasons `hover | focus | page-hidden`, overflow guard), `toastRegionPrimitive.ts` (Zag stacking vars, data attributes and the two ghost elements per toast written fresh; slots `root` (the region, `data-slot` `toast-region`), `toast` (per toast, `value` = id, `data-slot` `toast`), `title`, `description`, `close`). Persistence is derived at timer time from the current type and duration (`loading` or non-finite), never stored.
- **`primitives/tour/`** (R159): Zag tour semantics written fresh; state `{ open, mounted, step, phase }`; options `steps`, open and step triads, `closeOnInteractOutside`, `closeOnEscape`, `keyboardNavigation`; slots `backdrop`, `spotlight`, `positioner`, `content`, `title`, `description`, `close`, `action`, `progress`; `spotlightPath()` inside.
- **Kernel reasons** (R161): new `shortcut`, `clear-press`, `action-press`, `target-missing`; `parent-close` (menu today) becomes a layer reason and joins the `PopoverReason`, `SelectReason`, `HoverCardReason` and `TooltipReason` unions (the cascade reaches them; Tooltip maps it through instead of to `escape`; `restoresFocus('parent-close')` is false).

### 3.2 Lab (`packages/design-system/src/lab/<DS folder name>/`)

Each twin holds parts per `API_CONVENTIONS.md`, `index.ts`, `API.md` (final API, named oracle bugs, migration table), `<Name>.test.tsx` (every DS unit, a11y, testid and analytics case ported, type tests pinning the new API and removed names, `lookParity`), and `<Name>.stories.tsx` titled `Behaviors Lab/Components/<Name>` with one lab story per DS story above the DS half. Each task appends its rows to `lab/MIGRATION.md`. `lab/README.md` gets a widget row and "Differs" bullets per twin, and its "does not nest with Ark overlays" note grows to cover the modal case (R155).

Every API below is the final one. Callbacks are `(value, details)`; cancelable details are the kernel object passed through as is (R134); details and reason types are keyed per callback (R135).

**ScrollArea** (`scroll-area-api`):

```ts
interface ScrollAreaProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaViewportProps extends ComponentPropsWithRef<'div'>, TestableProps {}   // className now allowed
interface ScrollAreaContentProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface ScrollAreaScrollbarProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  orientation?: 'vertical' | 'horizontal'; // default 'vertical'; className / style now allowed
}
interface ScrollAreaCornerProps extends ComponentPropsWithRef<'div'>, TestableProps {}
```
`data-slot`s `scroll-area`, `scroll-area-viewport`, `-content`, `-scrollbar`, `-thumb`, `-corner`; Zag data attributes and CSS vars kept by name. Test ids `--viewport`, `--content`, `--scrollbar`, `--corner`, new `--thumb`. The exported `ScrollArea` is typed `(props: ScrollAreaProps) => ReactElement`; DrawerBody, the Select list and the DropdownMenu content use an internal `ScrollAreaRoot` (not in `index.ts`) that takes `slot` and `tabStop` (`<ScrollArea slot='drawer-body' />` is a type error). Zag's inline geometry becomes Tailwind: root `relative` (DropdownMenu keeps its `static` override), viewport `overflow-auto`, scrollbar `absolute touch-none select-none` + `end-0` (vertical) / `start-0` (horizontal), corner `absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)`, thumb `h-(--thumb-height)` / `w-(--thumb-width)`. `DropdownMenuScrollArea` is replaced in lab DropdownMenu and Select, and README backlog rows for "a scroll-area behavior" / "a lab `ScrollArea`" are dropped.

**Dialog** (`dialog-api`) and **Drawer** (`drawer-api`): one kernel primitive, one shared lab panel core in `lab/Drawer/internal/` (R152).

```ts
type DialogOpenChangeReason = 'trigger-press' | 'close-press' | 'escape' | 'outside-press' | 'focus-outside' | 'parent-close';
type DialogOpenChangeDetails = ChangeDetails<DialogOpenChangeReason>;           // Drawer: DrawerOpenChange*

interface DialogProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  modal?: boolean; overlay?: boolean; closeOnEscape?: boolean;                 // default true
  closeOnInteractOutside?: boolean;                                            // was closeOnOutsideClick; default true
  width?: number | string;                                                     // default 560; reactive
  id?: string;
}
interface DrawerProps extends Omit<DialogProps, 'width' | 'onOpenChange'> {
  onOpenChange?: (open: boolean, details: DrawerOpenChangeDetails) => void;
  width?: number | string; defaultWidth?: number | string;                     // default 640
  onWidthChange?: (width: number, details: DrawerWidthChangeDetails) => void;  // reason 'drag'
  onWidthCommit?: (width: number, details: DrawerWidthCommitDetails) => void;  // was DrawerResizeHandle onResizeEnd; the last accepted width
  minWidth?: number; maxWidth?: number;                                        // 400 / 1130
}
type DrawerResizeStartDetails = { event: MouseEvent };                         // DrawerResizeHandle onResizeStart
```
Parts (each exports `<Part>Props`): `Dialog|Drawer`, `…Trigger` (button props, `asChild`, `value?: string` native only), `…Content` (div props, `ref`, `asChild`; `data-slot` `dialog-content` / `drawer-content`), `…Header`, `…Title`, `…Description`, `…Body` (lab ScrollArea), `…Footer`, `…FooterControls` (`placement`), `…Close` (`asChild`), and `DrawerResizeHandle` (`onResizeStart?: (details: DrawerResizeStartDetails) => void`, `aria-label="Resize"`; mouse only, started from `mousedown` as DS). Drawer width lives in a lab Drawer-only primitive (`lab/Drawer/internal/drawerWidth.primitive.ts`, `definePrimitive`, controlled `['width']`), so `onWidthChange` details come from `createChange`. Inner parts take `className` and rest props (new) and keep the `drawer-*` slots in both. Test ids as DS plus `--positioner` and `--overlay` (the backdrop; DS `TourOverlay` and lab Tour precedent). Dialog `index.ts` exports the Props and details types (new).

**SearchModal** (`search-modal-api`):

```ts
type SearchModalOpenChangeReason = 'trigger-press' | 'shortcut' | 'escape' | 'outside-press' | 'close-press' | 'item-press' | 'parent-close';
type SearchModalQueryChangeReason = 'input-change' | 'clear-press' | 'imperative';
interface SearchModalProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SearchModalOpenChangeDetails) => void;
  query?: string; defaultQuery?: string;
  onQueryChange?: (query: string, details: SearchModalQueryChangeDetails) => void;
  autoHighlight?: boolean;                       // default true
}
interface SearchModalItemProps extends Omit<ComponentPropsWithRef<'button'>, 'onSelect'>, TestableProps {
  asChild?: boolean; disabled?: boolean; closeOnSelect?: boolean; value?: string;
  onSelect?: (details: SearchModalItemSelectDetails) => void;   // { event }
}
interface SearchModalInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'>, TestableProps {
  loading?: boolean;
}
```
`SearchModalInput`: `ref`, rest props (a consumer `data-testid`, analytics attributes), `className` and a consumer `onChange` (native event, composed with the kernel handler) land on the `<input>`, as DS; the cascaded `--input` test id stays on the wrapper div. A SearchModal inside a lab Drawer or Dialog is its logical child, so closing that parent closes it with `parent-close`.
Parts: `SearchModal` (keeps the `display:contents` root div), `SearchModalTrigger`, `SearchModalContent` (`aria-label` default `'Search'`, author wins), `SearchModalInput` (`loading`; Clear and Close stay internal, `ANALYTICS_GAPS.md`), `SearchModalBody`, `SearchModalGroup`, `SearchModalGroupLabel`, `SearchModalItem`, `SearchModalEmpty`, `SearchModalFooter`. It composes the kernel `dialog` and `command` primitives directly, not the styled lab Dialog. No context hook.

**Toast** (`toast-api`):

```ts
interface ToasterApi {
  create(options: ToastOptions): string;                     // upsert by id
  update(id: string, options: ToastUpdateOptions): string;
  dismiss(id?: string): void;                                // animated; no id = all
  isVisible(id: string): boolean;
}
export const toaster: ToasterApi;
export const useToast: () => ToasterApi;                     // the same object
type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
type ToastVariant = 'simple' | 'extended';
interface ToastOptions { id?: string; title?: string; description?: string; type?: ToastType; variant?: ToastVariant;
  icon?: ReactNode; actions?: ReactNode; closable?: boolean; duration?: number }
```
Exports `Toaster` (+ `ToasterProps`: `data-testid` only), `ToastActions` (+ `ToastActionsProps { children?: ReactNode }`; a lab-owned file, since the DS `ToastActions` is `FC<PropsWithChildren>` with no Props export), `toaster`, `useToast`, the types above. `data-slot` `toast-region` / `toast`; `data-state`, `data-type`, `data-first`, `data-stack`, `data-paused` and the stack CSS vars kept by name. A second `<Toaster>` on the same store renders nothing. `ANALYTICS_GAPS.md` for the auto-rendered Close.

**Tour** (`tour-api`):

```ts
type TourStatus = 'completed' | 'skipped' | 'dismissed' | 'not-found';   // kernel also has 'started'; no callback reports it
type TourOpenChangeReason = 'imperative' | 'close-press' | 'action-press' | 'escape' | 'outside-press' | 'focus-outside' | 'target-missing';
type TourOpenChangeDetails = ChangeDetails<TourOpenChangeReason> & { status: TourStatus; step: string | null };
type TourStepChangeReason = 'next-press' | 'previous-press' | 'keyboard' | 'action-press' | 'imperative';
type TourStepChangeDetails = ChangeDetails<TourStepChangeReason> & { index: number; total: number };
interface TourProps extends TestableProps {
  steps: TourStep[];
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details: TourOpenChangeDetails) => void;
  step?: string | null; defaultStep?: string; onStepChange?: (step: string | null, details: TourStepChangeDetails) => void;
  closeOnInteractOutside?: boolean;                // default true
  children?: ReactNode;                            // <TourClose> only
}
interface TourStep {
  id: string; type?: 'dialog' | 'tooltip' | 'wait'; target?: () => HTMLElement | null;
  title?: ReactNode; description?: ReactNode;
  positioning?: Pick<PositionOptions, 'placement' | 'offset' | 'gutter' | 'flip'>;   // conventions §7
  backdrop?: boolean; spotlight?: 'rect' | 'circle'; media?: { src: string; alt?: string };
  actions?: TourStepAction[]; effect?: (args: TourStepEffectArgs) => void | (() => void); meta?: Record<string, unknown>;
}
type TourStepAction = { label: string; action: 'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void) }
  & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>;
type TourStepEffectArgs = { show(): void; next(): void; goto(id: string): void; dismiss(): void; target?: () => HTMLElement | null };
```
Reasons (R159): default Next / Back → `next-press` / `previous-press`; arrows → `keyboard`; a custom action fn's `next` / `previous` / `goto` → step change `action-press`, its `dismiss` / `skip` → close `action-press`; effect calls → `imperative`; the last-step Next closes with `action-press`, status `completed`. `target-missing` is a notification in practice: `cancel()` on it is ignored and the tour closes anyway (documented, tested). The Tour layer has no logical parent (it is page-level), so no `parent-close` reaches it.
Exports `Tour`, `TourClose` (+ Props, also from the root barrel), `beaconStepEffect`, `waitForStepEvent` and their option types, the types above. Test ids as DS plus `--progress`. `data-tour-highlighted` stays on the target.

### 3.3 Probes

Against Storybook :6007, DS story vs lab story, following each recon file's parity checklist, recorded in `2026-12-01-behaviors-lab-step10-measurements.md` (R164).

## 4. Breaking changes vs DS

One `<component>-api` id per component (R136). Counts are consumer uses in `~/Projects/wallarm` from the recon (worktree copies excluded unless noted). "Report" means the migrator reports each site for a manual edit.

### `scroll-area-api` (ScrollArea)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | Ark markup gone: `[data-scope=scroll-area]`, `[data-part=…]`, Ark ids, `data-ownedby`, root `dir="ltr"` → `[data-slot=scroll-area(-…)]` | report | 6 sites (sessions-api, cloud-console CSS, 2× StepMenu) |
| 2 | root `id` lands verbatim (was `scroll-area-${id}`); `ids` removed | report | 0 |
| 3 | `asChild` removed on all parts | report | 0 |
| 4 | the root no longer re-provides the cascade: with no `data-testid` it does not reset it, and with one, children keep the outer cascade (DS DrawerBody/DialogBody passed `{id}--body`, so a cascading part in the body, e.g. a default close, goes from `{id}--body--close` to `{id}--close`); parts derive from a private context | report; DS workarounds become no-ops | descendants gain or change derived ids |
| 5 | behavior fixes O1, O2, O4–O8 (R156) | report text | StepMenu `tabindex` hack redundant |
| 6 | Props no longer extend Ark types | `tsc` | 0 |

### `dialog-api` (Dialog)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `closeOnOutsideClick` → `closeOnInteractOutside` | yes: rename the attribute | 4 on Dialog |
| 2 | `minWidth` / `maxWidth` removed (dead) | yes: delete | 0 |
| 3 | `kind` removed | yes: delete | 0 |
| 4 | `onInteractOutside` / `onEscapeKeyDown` removed → `onOpenChange(open, d)` with `d.reason`, `d.event`, `d.cancel()`. Recipes: `onInteractOutside={e => { if (c(e)) e.preventDefault() }}` → `onOpenChange={(open, d) => { if (!open && (d.reason === 'outside-press' \|\| d.reason === 'focus-outside') && c(d.event)) { d.cancel(); return; } setOpen(open); }}` (Ark's covers focus-outside too); `onEscapeKeyDown={e => e.preventDefault()}` (unconditional) → `closeOnEscape={false}`; a conditional one → `onOpenChange={(open, d) => { if (!open && d.reason === 'escape' && editing) { d.cancel(); return; } setOpen(open); }}`. With a controlled `open`, return before your own `setOpen(false)`: `d.cancel()` only vetoes the kernel's uncontrolled state change, so the parent's close still runs | `={preventDialogLayerDismissal}` deleted; report the rest with the recipe | 0 on Dialog |
| 5 | `DialogPositioner` removed | yes: unwrap `<DialogPositioner>{x}</DialogPositioner>`, drop the import | 2 files |
| 6 | a consumer `data-slot` on `DialogContent` no longer lands | report: `className` or the content test id | same 2 files |
| 7 | Ark DOM gone (`data-scope/part`, `dialog:` ids, `data-ownedby`, `data-nested`, `--nested-layer-count`, body `data-inert` / `data-scroll-lock`, `data-aria-hidden`); new `data-slot=dialog-content`; the page is `inert`, not `aria-hidden` (R147) | report: `:is([data-slot=dialog-content],[data-slot=drawer-content])` | 12 files match `data-scope="dialog"` (Dialog + Drawer) |
| 8 | close label `Close drawer` → `Close dialog` | report: role/label locators | ~2 |
| 9 | `DialogContent data-testid` wins; `DialogClose asChild` cascades | report (fix) | 2 |
| 10 | `width` reactive; no dangling aria refs; only logical children close with a parent; scroll lock keeps existing padding / uses `scrollbar-gutter` | report text | — |
| 11 | test ids under `DialogBody` lose the `--body` segment (`scroll-area-api` #4) | report | per test-id locator |

Not breaking: `(open, details)`, `defaultOpen`, `id`, exported Props and details types, `className` / rest on inner parts.

### `drawer-api` (Drawer)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `width={x}` → `defaultWidth={x}` (today's read-once semantics); `width` becomes controlled | yes: rename on `Drawer` | ≈59 |
| 2 | `useDrawerContext()` removed → controlled `width` + `onWidthChange`, `onResizeStart` + `onWidthCommit`, or CSS `[data-resizing]` | report | 8 / 4 files |
| 3 | `DrawerResizeHandle onResizeEnd(width)` → root `onWidthCommit(width, details)` | yes when the root is in the same file; report otherwise | 5 / 2 files |
| 4 | `onInteractOutside` / `onEscapeKeyDown` removed → veto in `onOpenChange`, with the `dialog-api` #4 recipes | `={preventDialogLayerDismissal}` deleted (logical children are inside by design); report the rest with the recipe | 26 + 2 |
| 5 | `DrawerInteractOutsideEvent` removed | report | 4 / 2 files |
| 6 | `closeOnOutsideClick` → `closeOnInteractOutside` | yes: rename | 30 / 22 files (Drawer + Dialog) |
| 7 | `kind` removed | report: `<Drawer kind="dialog">` → `<Dialog>` | 2 |
| 8 | `DrawerPositioner`, `DrawerOverlay`, `DrawerPortal`, `drawerContentVariants`, `drawerPositionerVariants`, `useNestedSameKindCount`, `DrawerKind`, `DrawerAncestorIdsProvider` removed | report imports | 7 / 3 files |
| 9 | Ark DOM gone, as `dialog-api` #7; new `data-slot=drawer-content` | report | 3 + helper |
| 10 | `DrawerTrigger value` is a native attribute only (no multi-trigger) | report | 0 |
| 11 | behavior fixes: resize handle named "Resize"; Dialog/Drawer fixes of R154 | report text | — |
| 12 | test ids under `DrawerBody` lose the `--body` segment (`scroll-area-api` #4) | report | per test-id locator |

Not breaking: `onResizeStart()` gets a `{ event }` details argument (an extra arg).

### `search-modal-api` (SearchModal)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| S1 | `useSearchModalContext` removed; recipes: `setActiveIndex(-1)` → `autoHighlight={false}`; refocusing the input → delete; `query` → root `query`; `close()` → `open` state | report | 2 files (core-frontend `SearchWallarmHighlightReset`, `…TenantSwitchItem`) |
| S2 | rows leave the Tab order (focus stays in the input) | report text | behavior |
| S3 | `SearchModalTrigger value` native only | report non-string | 0 |
| S4 | Ark DOM gone; `data-search-item` → `data-slot=search-modal-item`; `data-highlighted` added | report | 0 |
| S5 | SM-B1…B14 fixes; the hotkey matches the physical K on non-Latin layouts and Caps Lock, and (SM-B14) no longer opens when another handler already called `preventDefault` (e.g. an editor binding Ctrl+K) or during IME composition | report; **flag** local `code === 'KeyK'` fallbacks (with both, Cyrillic Ctrl+K toggles twice) | core-frontend `useSearchHotkeyLayoutFallback.ts` |

Not breaking: `(open, details)`, `onSelect(details)`, `onQueryChange(query, details)` (extra args), `defaultOpen`, `query` / `defaultQuery`, `autoHighlight`, item `value`, content `aria-label`.

### `toast-api` (Toast)

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `useToast().update({ id, ...o })` → `update(id, o)` | yes (object literal with `id`) | 0 |
| 2 | `dismiss({ id })` → `dismiss(id)` | yes | 2 |
| 3 | `remove`, `getCount`, `pause` / `resume`, `expand` / `collapse`, `promise`, typed shortcuts, `getVisibleToasts`, `isDismissed`, `subscribe`, `attrs`, `__arkToaster` removed | report; `remove(id)` → `dismiss(id)`, then advance `REMOVE_DELAY` (200 ms) in tests | 2 (one test file) |
| 4 | `priority` option removed | delete the key | 0 |
| 5 | `Toast` renderer unexported | report | 0 |
| 6 | Ark DOM gone: `[data-scope="toast"][data-part="root"\|"group"]`, `toast:<id>` element ids, `data-placement/side/align/mounted/sibling/overlap` → `data-slot=toast` / `toast-region` | report; outside-press guards become dead code (persistent layer) | 4 code + 3 e2e locators |
| 7 | behavior fixes O1–O4, O6, O8, O9 | report text | — |
| 8 | `UseToastReturn`, `CreateToastOptions`, `UpdateToastOptions`, `DismissToastOptions` → `ToasterApi`, `ToastOptions`, `ToastUpdateOptions` | rename type imports | 16 `vi.mock` factories to check |

### `tour-api` (Tour) — 0 consumer uses, all report-only

| # | Before → after |
| --- | --- |
| T1 | `useTour({…})` + `<Tour tour>` → `<Tour steps defaultOpen={autoStart} defaultStep={stepId} …>`; `tour.start()` → `setOpen(true)`; `next/prev/setStep` → controlled `step` |
| T2 | `onNext` / `onPrev` → `onStepChange(step, d)` with `d.reason` |
| T3 | `onFinish` / `onSkip` / `onDismiss` / `onStatusChange` → `onOpenChange(open, d)` with `d.status`; `onStatusChange` `'started'` → run that code where you set `open` to true (no callback reports a start; `'started'` is not in the public `TourStatus`) |
| T4 | `onStepChange({ stepId, stepIndex, totalSteps, complete, progress })` → `(step, { index, total, reason, event, cancel })` |
| T5 | `TourStepDetails` → `TourStep`; `TourStepChangeDetailsExtended`, `TourStatusChangeDetails` removed; `TourStepChangeDetails` keeps its name with a new shape (`{ stepIndex, stepId }` → `(step, { index, total, reason })`); `TourStepAction` and `TourStepEffectArgs` keep their names with changed shapes; report each import |
| T6 | `meta.mediaSrc/mediaAlt` → `media`; `meta.shape` → `spotlight` |
| T6b | step `placement` / `offset` → `positioning: { placement, offset }` (conventions §7) |
| T7 | action `'prev'` → `'previous'`; `attrs` removed; custom fn arg `prev` → `previous` |
| T8 | Ark render-strategy props and `tour` removed |
| T9 | step `arrow`, `type: 'floating'`, `placement: 'center'`, effect `update` removed |
| T10 | Ark markup and action `aria-label`s gone |
| T11 | behavior fixes of R159 |

### Existing lab overlays (Popover, Tooltip, HoverCard, Select, DropdownMenu)

Task 1 appends to each one's existing `MIGRATION.md` section: "Not breaking: the open-change reason union widened by `parent-close`; a nested overlay now gets one close callback when its logical parent (a lab Dialog or Drawer) closes."

"At the swap" (DS-internal, appended to `MIGRATION.md` by each task): e2e locators on `data-scope` → test ids (Dialog, Drawer, ScrollArea, Toast, Tour); `*.figma.ts`; `patternBaseline` snapshot for Dialog; guideline stories and `layering.md` (the SearchModal "Never" and z 41); `consuming.ts` `CONTROLLED_OPEN`; DS components that render ScrollArea internally (11) and their `[data-part=viewport]` CSS; `theme/index.css` scroll-area selector; lab Stepper `InDrawer` story moves to the lab Drawer; Tooltip `WithNestedDialog` and HoverCard check 19 become possible; every `@zag-js/*` / Ark overlay import in `components/` and `lib/` moves in the same release, `CodeSnippetFrame` included (R155).

## 5. Non-goals

- Editing, removing or re-exporting any DS component or theme file.
- The top layer (`popover="manual"`), sheets and snap points, CloseWatcher / Android back, `<form method=dialog>`, trigger `shortcut` props, `confirm()`, controllers. All additive later.
- `alertdialog`, `initialFocus` / `finalFocus` on the lab Dialog (the kernel primitive has them; exposing them is additive).
- Keyboard resizing of the Drawer handle (kernel `resize-key` exists; additive).
- Command filter/ranking, `items` data API, pages, pending; a SearchModal highlight triad; a configurable hotkey.
- Toast swipe, `promise`, `onDismiss`, assertive announcements, action objects, placements other than bottom.
- Tour controller, declarative beacon, arrow, `floating` type, `preventInteraction`.
- ScrollArea `type` / `scrollHideDelay`, `stickToEnd`, track paging, a `ScrollAreaThumb` export, `asChild`.
- The F1–F13 backlog of step 9b.
- A Zag bridge (dropped, step 3 §4). A lab Calendar (WithNestedCalendar waits for it).
- Committed e2e or screenshot baselines (R97).

## 6. Anti-goals

- Ark, Zag or `@tanstack/*` reachable from lab or behaviors code (`noArk.test.ts`), any new runtime dependency, or Zag source copied (MIT, and the no-Ark rule): Zag-derived logic is written fresh from observed behavior (R162).
- Any diff under `packages/design-system/src/components/**` or `src/theme/**`.
- A second layer stack, a second focus-trap stack, or both `inert` and `aria-hidden` + body `pointer-events:none`.
- An unnamed deviation from the oracle in DOM, ARIA, keys, focus, timing or look.
- Inline `style` outside runtime geometry (R160).
- Hand memoization and React Compiler bailouts (the DS SearchModal's render-time ref reads and `DrawerResizeHandle`'s `useMemo` are not copied).
- Lab stories that mix Ark overlays into a lab modal (they are inert and unclickable).
- A new visual style with no DS source.

## 7. Decisions (numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R146 | Order: (1) kernel modality (`modal.ts`, `tabbable.ts`, `focusTrap.ts`, layer extensions, `dialog` primitive); (2) ScrollArea; (3) Dialog with the shared panel core; (4) Drawer; (5) SearchModal (`shortcut.ts`, `command`); (6) Toast (`toast` primitives, `bindPersistentLayer` consumer); (7) Tour (`tour`, `insideRect`, `onUpdate`). (1) and (2) are independent; ScrollArea lands before Dialog because DialogBody's border-on-scroll look reads `data-at-top` / `data-at-bottom`. Tour is last because it composes the trap, a layer, positioning, the lab Tooltip and OverflowTooltip. Each step ships with green gates and is probed before the next. | Low. |
| R147 | The page outside a modal becomes `inert` (UI SDK `inertOutside`, ref-counted, `keep()` for later layers; live regions, `[data-announcer]` and persistent layers kept), not Zag's `aria-hidden` + body `pointer-events:none`. This is the kernel spec §6.4 decision; it overrules the SearchModal recon's "Zag parity" default. Users see the same (no click, no Tab, no AT); `inert` also blocks find-in-page and programmatic focus. Named **OB-M3**; a backdrop press now targets the backdrop, not `<html>` (**OB-M5**, same close). No `data-aria-hidden` / `data-inert` / `data-scroll-lock` (0 readers). Logged as a report-only `dialog-api` / `drawer-api` row. | Medium: a third-party portal opened before the modal is inert; `keep()` and the persistent-layer API are the exits. |
| R148 | Scroll lock is UI SDK `lockScroll`: ref-counted, `scrollbar-gutter: stable` when supported else `padding-right` added to the existing padding (**OB-M2**), `--scrollbar-width`, `scroll-behavior:auto`, and the iOS touch guard instead of a fixed body (**OB-M1**). The probe compares backdrop and positioner widths with a classic scrollbar; if they differ from DS, fall back to padding only (no plan change). iOS is a manual device check or a named skip. | Medium: fixed-element widths. |
| R149 | Layer extensions stay in `wds.layers@1`: new fields only, created with `??=` and read with `?.`; an older package copy ignores them (accepted: all overlays swap together). Added: `'dialog'` preset; `modal` (a wall in the outside-press walk, focus-outside ignored); `styleTargets`; `insideRect`; `Layer.keep`; `bindPersistentLayer`; the controlled-element rule in `owns()` (Zag parity, and the one cheap mitigation for an Ark popup in a lab modal); and `parent-close` to **logical descendants only**, of every preset (popovers, selects, hover cards, tooltips and menus too, whose reason unions gain `parent-close`, §3.1). Logical parents come from the content wrapper's `LayerParentContext`, never the root, and may be getters. There is no Zag stack-order cascade, which fixes O8 (the reason `keepOpenUnlessAncestorCloses` and `preventDialogLayerDismissal` exist). The Drawer hand-off tests pass by design. Persistent layers are inside for outside press and focus-outside, not for Escape (Zag parity). | Medium: the walk change touches every lab overlay; kernel tests for the wall come first. |
| R150 | Focus. `tabbable.ts` is ported and becomes the one home of `tabbables` / `initialFocus` / `isFocusable` (popover re-exports). `trapFocus(containers)` = UI SDK trap-mode Tab wrap + Zag `focusin` pull-back (needed by Tour, which has no inert); the newest trap is the only active one. Initial focus is Zag's rule, one frame after open; the UI SDK touch rule is not adopted (**OB-M6** not taken). Return focus follows Zag (`isSafeToOverrideFocus`): `finalFocus` → trigger → the element focused when the trap activated (one rAF after open, so a DropdownMenu item that opens a Dialog returns to the menu trigger; one frame after open for a non-modal dialog), only when focus is on body, inside the closing content, or `insideActiveTrap(activeElement)` (not merely inside another open layer: focus in an open lab Popover stays), `focusVisible` only after the keyboard. This modal rule does not run for a non-modal dialog: there the DS `useNonModalFocusReturn` rules (last page opener, none after a page click, trigger fallback) replace it, as a kernel bind. Persistent layers (toasts) count as inside every trap, so Alt+T and a toast's Close hold focus while a modal is open (the Task 0 baseline probe checks DS; a DS pull-back makes it a named fix). | High: focus is the widget for modals. |
| R151 | The `dialog` primitive: freeze (lock, then inert) one frame after open, as Zag's rAF (**M12**, no visible difference). Outside-press and Escape listen from open, not a frame late; a first-frame press that DS loses works in the lab (named, harmless; the e2e retry loops become unnecessary). `closeOnEscape=false` still takes the key. Trigger `aria-controls` only while mounted (Ark); `aria-labelledby` / `aria-describedby` only while the title / description part is bound (no one-frame dangle, O7). Positioner `pointer-events:none` while closing or non-modal; content `pointer-events:auto` when non-modal. Reasons as §3.1; `imperative` stays kernel-only. | Medium. |
| R152 | Dialog and Drawer are one kernel primitive and one lab panel core (`lab/Drawer/internal/`: header, title, description, body, footer, footer controls, close, nesting context), built in the Dialog task; `lab/Dialog` is a thin skin, the Drawer task adds root defaults, positioner, slide axis, resize and non-modal focus return. The same-kind push-back count stays the DS React context (Ark-free), moved into the core; no kernel `nestedCount`. `DrawerAncestorIdsContext` and `keepOpenUnlessAncestorCloses` are not ported (R149 covers them). `ignoreProgrammaticFocusOutside` is covered by the modal wall (modal half) and by `holdExiting` (§3.1): a closing dialog content holds itself as exiting until `whenExitEnds`, and focus landing in it is focus-outside for no layer (DS `Drawer.test.tsx:553-576`). | Low. |
| R153 | Dialog/Drawer API as §3.2. `closeOnOutsideClick` → `closeOnInteractOutside`: the name the lab DropdownMenu and Tour already use (conventions §0.2, an inconsistency inside the lab); the kernel option stays `closeOnOutsidePress` internally. Veto hooks go: one veto, `details.cancel()`, with `reason` / `event`. Drawer width is user state, so it gets the triad plus `onWidthCommit` (§3), and the codemod renames `width` → `defaultWidth` so every call site keeps today's read-once behavior; making `width` controlled without the rename would silently freeze ≈59 drawers. Dialog has no resize, so its `width` stays a plain look prop, now reactive (O2), and loses the dead `minWidth` / `maxWidth`. `kind` and the internal exports go; Dialog gains Props and details type exports and a root `id`. Overrules the Dialog recon's `closeOnOutsidePress` and the "ask the user" default of the kernel recon. | Medium: 22 files rename the prop, ≈59 rename `width`. |
| R154 | Dialog/Drawer oracle bugs. Fixed and named: content test id override wins (O1), `…Close asChild` cascades (O5), Dialog close label "Close dialog" (O4), no double positioner (export removed), content `data-slot`, resize handle `aria-label="Resize"`, no dangling aria refs. Copied: the close tooltip opens on hover only (focus swallowed), non-modal Escape closes the top layer whatever has focus, `--layer-index` counting tooltips in the kernel (monotonic, benign; README note). Dropped: Ark multi-trigger `value`. | Low. |
| R155 | No bridge (step 3 §4). Lab Dialog/Drawer/SearchModal/Tour stories use lab overlays only (Select, DropdownMenu, Popover, Tooltip, Tabs); WithNestedCalendar is omitted and named until a lab Calendar exists; WithNestedDrawer / WithNestedDialog land with the Drawer task. The README states that a lab overlay inside an Ark modal cannot be clicked (Zag body `pointer-events:none`). The swap checklist lists every `@zag-js/*` and Ark overlay import in `components/` and `lib/`, including `CodeSnippetFrame` (Zag `dismissable` + `focus-trap`), to move in one release. | High if the checklist misses one: an unclickable popover ships. |
| R156 | ScrollArea copies Zag's model (min thumb 20, strict overflow, 1 px at-sides rule, `data-hover` on any pointer incl. touch, 1000 ms `data-scrolling`, track press jumps, no drag Escape, hover-only DS look). Fixed and named: O1 RTL (`dir="ltr"` dropped), O2 tab stop (`bindTabStop`: stop when an axis overflows and nothing inside is focusable), O4 content growth (observe the viewport, the content's children and mutations), O5 wheel on late-mounted bars, O6 nested and foreign-part CSS leaks (scoped by `data-slot` and child combinators), O7 first-frame overflow flags (measure before paint), O8 `deltaMode`. **Not** fixed: O3 content `min-width: fit-content` always (a look change; additive on request). Per-frame values are written on the scrollbar and thumb in `bind`, never on the root. | Medium: 11 DS components swap with it. |
| R157 | SearchModal: kernel `command` (slim UI SDK) + `shortcut.ts`, composed with the kernel `dialog` primitive. `autoHighlight` defaults to true (what DS does: Enter runs row 0; the lab shows it, SM-B1). Rows are `button tabIndex=-1 role=option`, pointerdown keeps focus in the input (SM-B3); Enter `.click()`s the highlighted row (router `onClick` and native links keep working), not while composing (SM-B11); a disabled `asChild` link is prevented (SM-B8); pointer highlight on `pointermove`, never scrolls (SM-B2, SM-B13). Query: uncontrolled resets to `defaultQuery ?? ''` on open; a non-empty controlled query gets `onQueryChange('', { reason: 'imperative' })` on open (SM-B4). Hotkey: Meta **or** Ctrl + K on every platform (DS), plus the physical-key fallback (SM-B5), skipping `repeat` (SM-B10) and, through the shared `bindShortcut`, `defaultPrevented` and `isComposing` (SM-B14, named in `API.md`, the measurements doc and `MIGRATION.md` S5); it toggles uncontrolled state too (SM-B6). The command input handles only ArrowUp/ArrowDown/Enter (§3.1): Escape closes the dialog and leaves the query (DS). Positioner z follows `--layer-index` (SM-B12). The root keeps its `display:contents` div (no test-id break). Content `aria-label` defaults to "Search" (SM-B7). Clear and Close get `ANALYTICS_GAPS.md`. | Medium: core-frontend needs S1 and S5 by hand. |
| R158 | Toast: kernel queue and timers ported; the region's look is Zag's CSS-var math re-derived 1:1 (class strings unchanged except the selector `[data-scope=toast][data-part=root]` → `[data-slot=toast]`); exit is the fixed 200 ms `removeDelay` (CSS transition, not kernel presence); a remaining time that is non-finite or above 2^31−1 is persistent (stories use `MAX_SAFE_INTEGER`), and `loading` persists by its current type at timer time. `update` follows Zag `create({ ...toast, ...data })`: an absent `duration` key keeps the stored one, a present-but-`undefined` one takes the Zag type default (success 2000, loading Infinity, else 5000; DS `UpdateLoadingToSuccess`). Each toast renders Zag's two ghost elements (the hover bridge across the gap and the closing-front pointer keeper, runtime geometry), and the region re-collapses at ≤1 toast (Zag `collapsedIfEmpty`). The region is a persistent layer for its whole mounted lifetime. `useToast()` adopts the `(id, o)` / `(id)` shape DS's exported `toaster` already has (an inconsistency inside DS, conventions §0.2); `toaster.update` / `dismiss` calls are unchanged. Fixed and named: O1 real title/description ids, O2 pause while the page is hidden, O3 label "Notifications" + `aria-keyshortcuts="Alt+T"`, O4 Escape respects `closable` and `defaultPrevented`, O6 toasts past 3 wait in the queue with timers stopped, O8 the progress bar restarts with the timer, O9 one region per toaster. Copied: O5 omitted type is `info` (explicit `undefined` normalised to it), O7 update after removal recreates, O10 the `'text-'` substring test, Zag focus restore and the one-frame mouse ignore after removal. | Medium: the stack look is CSS-var exact. |
| R159 | Tour: no hook (conventions §12, Stepper precedent); status folds into `onOpenChange` details (one triad, vetoable) instead of `onStatusChange`. Zag semantics are kept: 3 s target resolution, `scrollIntoView` + 100 ms, effect timing (previous step visible until `show()`), trap over content + target, outside press ignored in the spotlight ring (`insideRect`), clip-path hole, `waitForStepEvent`'s public +150 ms target focus (its internal focus guard goes), the beacon's rAF loop (`ponytail:` note), `focus({ focusVisible: true })` with a fallback. Fixed and named: O1 `next()` on the last step completes, O2 one status per close (`completed` only from a next/dismiss action on the last step), O3 default Skip uses `skip`, O4 no `aria-label` on labelled actions (the X keeps "close tour"), O7 progress and default actions use the effective count, O8 focus returns to the element focused at start, O9 no dangling aria refs, O10 `TourClose` in the root barrel; O5 fixed only if the probe reproduces it; O6 dropped. Escape with a nested tooltip open closes the tooltip first (HoverCard precedent, named). z follows `--layer-index` on the backdrop, spotlight and positioner (all three are style targets; **OB-M11**; 40/50/50 at the top level, as DS). ArrowRight/ArrowLeft swap in RTL (Zag). The layer has no logical parent, so no `parent-close`. Reasons and `target-missing` as the §3.2 reason table; public `TourStatus` has no `'started'`; steps take `positioning` (conventions §7, T6b); kernel types are named `TourOpenChange` / `TourStepChange` so the kernel exports no `TourStepDetails`. | Medium: 0 consumers, but the e2e scenarios must hold. |
| R160 | R93 grows from virtual geometry to **runtime geometry**: inline `style` / CSS variables are allowed only for values measured at runtime — virtual rows, scroll-area thumb and corner vars, Dialog/Drawer `width`, toast stack vars, Tour clip path / spotlight / beacon, and `autoPosition` output. Everything else is Tailwind. The lab README rule is updated in the kernel-modality task. | Low. |
| R161 | Kernel reasons added kernel-wide (conventions §4): `shortcut` (UI SDK spelling), `clear-press`, `action-press`, `target-missing`; `parent-close` moves from the menu primitive into the layer `DismissReason`. No synonyms (`escape`, not `escape-key`). | Low: widening is minor. |
| R162 | Ports and notices. Header + `THIRD_PARTY_NOTICES.md` entry for: `behaviors/modal.ts` (`foundation/popups/modal.ts`, `platform/style.ts`, `platform/env.ts`), `behaviors/tabbable.ts` (`foundation/focus/tabbable.ts`), `behaviors/focusTrap.ts` (trap mode of `foundation/popups/popup.ts`), `behaviors/shortcut.ts` (`foundation/platform/platform.ts`), the `bindPersistentLayer` / `keep` additions (`foundation/platform/layers.ts`), `primitives/scrollArea/scrollAreaModel.ts` and the view binds (`components/scroll-area/*`), `primitives/command/*` and `pressKeepsFocus` (`components/command/*`, `foundation/focus/press-keeps-focus.ts`), `primitives/toast/toaster.ts`, `toastTimers.ts` and the attention / measure helpers (`components/toast/*`). The clone is pruned: re-clone 220c1a0 before porting. Zag-derived logic (dialog connect attributes, tour machine, clip path, toast stacking vars, scroll-area connect) is written fresh and carries no header. | Low. |
| R163 | Migration ids: `scroll-area-api`, `dialog-api`, `drawer-api`, `search-modal-api`, `toast-api`, `tour-api` (§4). Each lab task appends its rows and "At the swap" bullets to `lab/MIGRATION.md`; migrator entries, fixtures and DS-internal edits are swap-time only (R136). | Low. |
| R164 | Probes per recon checklist into `2026-12-01-behaviors-lab-step10-measurements.md`. Run first: does clicking a DS toast close an open DS modal (**M4**; if yes, the lab's persistent layer is a named fix); classic-scrollbar widths (R148). Toast and Tour run DS and lab in separate story loads (two Alt+T listeners, two traps). Trap, beacon and exit rows run in real time, not on a paused clock. The SearchModal probe numbers in the recon are the baseline (it has no tests). | Low. |

## 8. Constraints

Everything in steps 1–9b applies:
- the lab layout and the `index.ts` / `API.md` / test / story set per widget; `API_CONVENTIONS.md` binding;
- `noArk.test.ts`; React Compiler with 0 bailouts; no new dependencies;
- `data-testid` locators only, never `data-slot` or `data-scope`;
- behaviors tests with `cd packages/behaviors && npx rstest run <path>`, DS with `cd packages/design-system && npx rstest run src/lab`;
- probes against Storybook :6007 with headless playwright-core, scripts in the scratchpad, never committed (R97).

Stories: overlays start closed (the Tour `BeaconTriggered` auto-start is the beacon's closed state, named), no wrapper components (the DS `ContentPlaceholder`, `Box` and `SearchTriggerButton` wrappers are not copied), no inline arrow callbacks in JSX (named handlers at module scope or before `return`), real `…` characters in placeholders. The DS story halves are embedded as they are. Every file with ported code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry. No figma URLs. Commit types refactor / test / docs; never push.
