# Lab Drawer — API

DS `Drawer` on the kernel `drawer` primitive (`side='right'`, `motion='css'`) and the shared lab panel core in
`./internal/` (R152), the same machinery as the lab Dialog (the drawer extends the `dialog`
primitive: focus, layers, dismissal, scroll lock and nesting come from there). The Drawer adds its
root defaults, the right-aligned positioner, DS's slide and fade (CSS: `motion='css'` keeps the
kernel sheet out, so nothing writes `translate` and it never swipes), the x-axis push-back, the resize handle and the non-modal focus return (kernel bind). The width triad
is the kernel drawer's `size` triad (`size` / `defaultSize` / `onSizeChange`, `minSize` /
`maxSize`). No Ark/Zag type or import.

## Sketch

```tsx
<Drawer data-testid='details' defaultWidth={800} onWidthCommit={saveWidth}>
  <DrawerTrigger asChild>
    <Button>Details</Button>
  </DrawerTrigger>
  <DrawerContent>
    <DrawerResizeHandle />
    <DrawerHeader>
      <DrawerTitle>Request</DrawerTitle>
      <DrawerDescription>GET /search</DrawerDescription>
    </DrawerHeader>
    <DrawerBody>…</DrawerBody>
    <DrawerFooter>
      <DrawerClose asChild>
        <Button variant='ghost' color='neutral' size='large'>Close</Button>
      </DrawerClose>
    </DrawerFooter>
  </DrawerContent>
</Drawer>
```

## Props

```ts
type DrawerOpenChangeReason = DialogOpenChangeReason;   // same members, own name
type DrawerOpenChangeDetails = ChangeDetails<DrawerOpenChangeReason>;   // the kernel object, as is
type DrawerWidthChangeReason = 'drag';
type DrawerWidthChangeDetails = ChangeDetails<DrawerWidthChangeReason>; // createChange's object, as is
type DrawerWidthCommitReason = 'drag';
type DrawerWidthCommitDetails = { reason: DrawerWidthCommitReason; event?: Event };   // notification
type DrawerResizeStartDetails = { event: MouseEvent };

interface DrawerProps extends Omit<DialogProps, 'width' | 'onOpenChange'> {
  onOpenChange?: (open: boolean, details: DrawerOpenChangeDetails) => void;
  width?: number | string;          // controlled
  defaultWidth?: number | string;   // read once; default 640
  onWidthChange?: (width: number, details: DrawerWidthChangeDetails) => void;
  onWidthCommit?: (width: number, details: DrawerWidthCommitDetails) => void;   // the last accepted width
  minWidth?: number; maxWidth?: number;   // 400 / 1130
  onExitComplete?: () => void;   // DS, unchanged: after the last of the panel's and backdrop's exits
}
interface DrawerResizeHandleProps extends Omit<ComponentPropsWithRef<'button'>, 'children'>, TestableProps {
  onResizeStart?: (details: DrawerResizeStartDetails) => void;
}
```

`DialogProps` brings `children`, `open`, `defaultOpen`, `modal`, `overlay`, `closeOnEscape`,
`closeOnInteractOutside` (all default true but `defaultOpen`) and `id` (seeds
`${id}-trigger|content|title|description`).

Parts (each exports `<Part>Props`): `DrawerTrigger`, `DrawerContent`, `DrawerHeader`,
`DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, `DrawerFooterControls`,
`DrawerClose` (the panel core parts; see the lab Dialog API) and `DrawerResizeHandle`.

## Width

- Uncontrolled: `defaultWidth` is read once (DS `width`, which `useState` read once).
- Controlled: `width` follows the prop; a drag asks through `onWidthChange` and lands only when the
  owner passes the new value.
- `onWidthChange(width, details)`: each drag move, before it lands. `details` is the
  `createChange` object as is, so `details.cancel()` keeps the width (`details.canceled` reads it).
- `onWidthCommit(width, { reason: 'drag', event })` on release: the last width that was not
  canceled (equal to DS `onResizeEnd` when nothing cancels; the start width when every move was
  canceled).
- A string width (`'50%'`, `'900px'`) becomes px on the first move (DS).

## Resize handle

A `<button aria-label="Resize">` (O1) at the content's left edge with the DS classes (12 px wide,
the brand bar on hover or drag) and a lab Tooltip "Drag to resize" at `placement: 'left'`, open
while hovered and not dragging. DS mousedown contract:

1. The consumer `onMouseDown` runs first; if it calls `preventDefault`, nothing starts.
2. The mousedown is `preventDefault`ed: focus does not move, no text selection starts.
3. Start width = the content's `offsetWidth`; `onResizeStart({ event })`.
4. Document `mousemove`, coalesced to one per animation frame (≈ DS's 16 ms throttle):
   `clamp(start + startX − x, minWidth, maxWidth)` → `onWidthChange`.
5. Document `mouseup`: the pending move is applied, then `onWidthCommit`.

Mouse only: touch and pen do not resize (DS has no mousedown for them). No keyboard resizing
(non-goal; additive later). While dragging, the handle and the content carry
`data-resizing="true"`, the content `transition-none` and the positioner `transition-transform`
(`drawerPositionerVariants({ isResizing })`, as DS).

## DOM

| Part | `data-slot` | test id |
| --- | --- | --- |
| trigger | `dialog-trigger` (new) | `--trigger` |
| backdrop (DS `Overlay`) | `dialog-backdrop` (new) | `--overlay` (new) |
| positioner | `dialog-positioner` (new) | `--positioner` (new) |
| content | `drawer-content` (new, O5) | `--content` (a consumer one wins) |
| resize handle | `resize-handle` | `--resize-handle` |
| header / title / description | `drawer-header` / `drawer-title` / `drawer-description` | `--header` / `--title` / `--description` |
| body | `drawer-body` > `scroll-area-viewport` > `drawer-scroll-area-content` | `--body` (its parts `--body--viewport`, …) |
| footer / footer controls | `drawer-footer` / `drawer-footer-controls` (new) | `--footer` / `--footer-controls` |
| close | `drawer-close` | `--close` (default and `asChild`) |

Positioner: `fixed` full-viewport, `justify-end p-8`, z-index from `--layer-index` (kernel
`styleTargets`); the kernel drawer makes it `pointer-events: none` (the content `auto`), so a press
beside the panel reaches the backdrop. Content: `h-full`, slide in/out 25 % from the right with
the fade (DS classes; the kernel unmounts it once the exit animation ends), `origin-left`, pushed back (scale and `−translate-x`) while a
nested Drawer is open (a nested Dialog does not count), inline `width` and
`--nested-same-kind-count` (runtime geometry, R160).

## Behavior (kernel `dialog`)

As the lab Dialog: a modal drawer traps Tab, locks the scroll and makes the page `inert` one frame
after open, and returns focus to the trigger or the element focused when the trap activated.
`modal={false}`: no trap, lock or inert; focus moving out closes it (`focus-out`), and on close
the DS `useNonModalFocusReturn` rules (`Drawer.test.tsx:579-748`) return focus: to the last page
element that opened or retargeted it, else the trigger, with `preventScroll`; never after a page
press; not when the user moved focus elsewhere or into another open drawer. Overlays rendered
inside the content are its logical children (`parent-close` when it closes); a Drawer beside the
content (or a Dialog closing while a sibling Drawer mounts) stays open (O8).

## Differences from DS (named)

- **O1** fixed: the resize handle is named "Resize" (DS: a nameless button).
- **O2** (Dialog's "Close drawer" label): the Drawer close keeps "Close drawer".
- **O3** copied: non-modal Escape closes the top layer whatever has focus (UI SDK closes only with
  focus inside): the twin passes `escapeWithFocusOutside`, and `outsidePress='pointerdown'` keeps
  Ark's outside press over the primitive's close-on-release. A field inside that takes Escape
  (`preventDefault`) now goes first (MIGRATION.md → `escape-routing`).
- **O4** resolved by the API: DS ignored a `width` change after mount; it is now `defaultWidth`,
  and `width` is controlled (`drawer-api` #1).
- **O5** fixed: the content has `data-slot='drawer-content'` (DS: none).
- **R153**: `closeOnOutsideClick` → `closeOnInteractOutside`; one veto (`details.cancel()`) for
  the removed `onInteractOutside` / `onEscapeKeyDown`; the width triad plus `onWidthCommit`
  replaces `useDrawerContext` and the handle's `onResizeEnd`; `kind` and the internal exports go.
- **R154**: the content test id wins; `DrawerClose asChild` cascades `--close`; no dangling aria
  refs (O7 of the Dialog); the close tooltip opens on hover only (copied).
- New attributes from the kernel drawer: the content's `data-side="right"` and `data-snap-point`,
  and the positioner's inline `pointer-events: none` (a press beside the panel reaches the
  backdrop, which closes it as DS does) (`drawer-api` #13).
- Drag end: DS drops a throttled trailing move at release; the lab applies the pending move, so
  `onWidthCommit` gets the width at the release point.
- The rest as the lab Dialog: OB-M2 (scroll lock keeps padding, `scrollbar-gutter`), OB-M3 (`inert`
  page), OB-M5 (a backdrop press targets the backdrop), M12 (freeze one frame after open), Escape
  and outside press from open (no first-frame loss).
- `onExitComplete` (DS, kept as is): fires when the kernel's `mounted` and, with a backdrop,
  `backdropMounted` have both gone false after an open. While closed, the drawer keeps the
  `overlay` it was last open with, so turning it off mid-fade still ends the exit (DS #517).
- Stories: all 20 DS stories, with lab overlays only (R155). WithTabs uses the lab Tabs with
  `className='contents'` (DS `Tabs asChild` renders no element).

## Migration (`MIGRATION.md` → `drawer-api`)

| # | Before → after |
| --- | --- |
| 1 | `width` → `defaultWidth`; `width` is controlled |
| 2 | `useDrawerContext()` removed |
| 3 | `DrawerResizeHandle onResizeEnd(width)` → root `onWidthCommit(width, details)` |
| 4 | `onInteractOutside` / `onEscapeKeyDown` → `onOpenChange(open, d)` + `d.cancel()` |
| 5 | `DrawerInteractOutsideEvent` removed |
| 6 | `closeOnOutsideClick` → `closeOnInteractOutside` |
| 7 | `kind` removed |
| 8 | `DrawerPositioner`, `DrawerOverlay`, `DrawerPortal`, the cva exports, nesting internals removed |
| 9 | Ark DOM gone; new `data-slot`s; the page is `inert` |
| 10 | `DrawerTrigger value` is native only |
| 11 | the handle named "Resize"; the R154 fixes |
| 12 | test ids under `DrawerBody` lose `--body` |
| 13 | new kernel drawer attributes on the content and positioner |
