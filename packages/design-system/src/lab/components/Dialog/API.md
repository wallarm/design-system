# Lab Dialog — API

DS `Dialog` (which is the DS `Drawer` with `kind='dialog'`) on the kernel `dialog` primitive
(`createDialogParts`, R151) and the shared lab panel core in `../Drawer/internal/` (R152): header,
title, description, body, footer, footer controls, close, trigger, content and the same-kind
nesting count. The lab Drawer reuses the core. No Ark/Zag type or import.

## Sketch

```tsx
<Dialog data-testid='delete' open={open} onOpenChange={setOpen} width={400}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Delete account</DialogTitle>
      <DialogDescription>This cannot be undone.</DialogDescription>
    </DialogHeader>
    <DialogBody>…</DialogBody>
    <DialogFooter>
      <DialogClose asChild>
        <Button variant='ghost' color='neutral' size='large'>Cancel</Button>
      </DialogClose>
      <Button variant='primary' color='destructive' size='large'>Delete</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

## Props

```ts
type DialogOpenChangeReason = DialogReason;   // 'trigger-press' | 'close-press' | 'escape-key' | 'back' | 'outside-press' | 'focus-out' | 'parent-close' | 'shortcut' | 'item-press' | 'imperative'
type DialogOpenChangeDetails = ChangeDetails<DialogOpenChangeReason>;   // the kernel object, as is
interface DialogProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  modal?: boolean; overlay?: boolean; closeOnEscape?: boolean;   // default true
  closeOnInteractOutside?: boolean;                              // default true; kernel closeOnOutsidePress
  dismissible?: boolean;                                         // default true; false: only triggers, close parts and code close it
  onDismissAttempt?: (details: DismissAttemptDetails) => void;   // a refused Escape, outside press or agent's close
  onActionError?: (error: unknown) => void;                      // a close part's `action` failed; it stays open
  width?: number | string;                                       // default 560; reactive (O2)
  onExitComplete?: () => void;                                   // DS, unchanged: after the last of the panel's and backdrop's exits
  id?: string;                                                   // seeds `${id}-trigger|content|title|description`
}
```

Parts (each exports `<Part>Props`): `DialogTrigger` (button props, `asChild`, `value?: string`;
no `id`, the root `id` seeds it), `DialogContent` (div props, `ref`, `asChild`, no `id`),
`DialogHeader`, `DialogTitle` (`h2`, no `id`), `DialogDescription` (no `id`), `DialogBody` (`ref`
on the scroll viewport; `className` and rest on the area root), `DialogFooter`,
`DialogFooterControls` (`placement`), `DialogClose` (`asChild`, `value?: string`,
`action?: (event, details) => unknown`). The inner parts
are the panel core parts re-exported (DS precedent: its Dialog parts are the Drawer ones), so their
`displayName` is `Panel…`.

## DOM

| Part | `data-slot` | test id |
| --- | --- | --- |
| trigger | `dialog-trigger` (new) | `--trigger` |
| backdrop (DS `Overlay`) | `dialog-backdrop` (new) | `--overlay` (new) |
| positioner | `dialog-positioner` (new) | `--positioner` (new) |
| content | `dialog-content` (new) | `--content` (a consumer one wins, O1) |
| header / title / description | `drawer-header` / `drawer-title` / `drawer-description` | `--header` / `--title` / `--description` |
| body | `drawer-body` > `scroll-area-viewport` > `drawer-scroll-area-content` | `--body` (its parts `--body--viewport`, …) |
| footer / footer controls | `drawer-footer` / `drawer-footer-controls` (new) | `--footer` / `--footer-controls` |
| close | `drawer-close` | `--close` (default and `asChild`, O5) |

Content: `role=dialog`, `tabindex=-1`, `aria-modal`, `aria-labelledby` / `aria-describedby` only
while the title / description is mounted (O7), `data-state`, `data-has-nested-same`, inline
`width` and `--nested-same-kind-count` (runtime geometry, R160; the count is written in a ref
callback). Backdrop and positioner get `--layer-index` (kernel `styleTargets`).

## Behavior (kernel `dialog`)

Modal by default: trap with Tab wrap, initial focus one frame after open (the header close),
scroll lock and an `inert` page one frame after open (M12), return focus to the trigger or the
element focused when the trap activated (a DropdownMenu item that opens a controlled dialog returns
to the menu trigger). Escape and outside press listen from open (no first-frame loss; the DS e2e
retry is unnecessary). `closeOnEscape={false}` still takes the key. Overlays rendered inside the
content are its logical children (`parent-close` when it closes); others are not (O8).
`onExitComplete` (DS, kept as is) fires when the kernel's `mounted` and, with a backdrop,
`backdropMounted` have both gone false after an open. While closed, the dialog keeps the `overlay`
it was last open with, so turning it off mid-fade still ends the exit (DS #517).

## Differences from DS (named)

- **O1** fixed: a consumer `data-testid` on `DialogContent` wins.
- **O2** fixed: `width` is reactive.
- **O4** fixed: the default close is labelled "Close dialog" (DS "Close drawer").
- **O5** fixed: `DialogClose asChild` gets the cascaded `--close`.
- **O6** fixed: `DialogPositioner` is not exported (a wrapper made two positioners).
- **O7** fixed: no dangling `aria-controls` / `aria-labelledby` / `aria-describedby`.
- **O8** fixed: only logical children close with the dialog (kernel cascade; no
  `keepOpenUnlessAncestorCloses`, no `DrawerAncestorIdsContext`).
- **OB-M2**: scroll lock keeps existing padding and uses `scrollbar-gutter: stable` when
  supported (R148; probe rows in the measurements doc).
- **OB-M3**: the page is `inert`, not `aria-hidden` + body `pointer-events:none` (R147).
- **OB-M5**: a backdrop press targets the backdrop, not `<html>` (same close).
- **M12**: the freeze (lock, then inert) lands one frame after open, as Zag's rAF.
- First-frame press: an Escape or outside press in the first frame after open closes it (DS loses it).
- Copied: the close tooltip ("Close" + `ESC` when `closeOnEscape`) opens on hover only (focus is
  swallowed in capture); non-modal Escape closes the top layer whatever has focus
  (`escapeWithFocusOutside`; Ark's pointerdown outside press: `outsidePress='pointerdown'`);
  `--layer-index` counts tooltips in the kernel (monotonic, benign).
- Copied: `DialogClose` stops its click from bubbling (Zag parity); see `ANALYTICS_GAPS.md`.
- WithTabs: DS `Tabs asChild` renders no element; the lab story's Tabs root is
  `className='contents'`, so header, list and body stay the content's flex items.
- Stories: WithNestedCalendar holds the lab Calendar (step 11, Task 18); WithNestedDrawer holds the
  lab Drawer.

## Migration (`MIGRATION.md` → `dialog-api`)

| # | Before → after |
| --- | --- |
| 1 | `closeOnOutsideClick` → `closeOnInteractOutside` |
| 2 | `minWidth` / `maxWidth` removed |
| 3 | `kind` removed |
| 4 | `onInteractOutside` / `onEscapeKeyDown` → `onOpenChange(open, d)` + `d.cancel()` |
| 5 | `DialogPositioner` removed |
| 6 | a consumer `data-slot` on `DialogContent` no longer lands |
| 7 | Ark DOM gone; new `data-slot`s; the page is `inert` |
| 8 | close label `Close drawer` → `Close dialog` |
| 9 | `DialogContent data-testid` wins; `DialogClose asChild` cascades |
| 10 | `width` reactive; no dangling aria refs; only logical children close; scroll lock |
| 11 | test ids under `DialogBody` lose `--body` |
| 12 | `id` on `DialogTrigger` / `DialogTitle` / `DialogDescription`, non-string `value` on `DialogTrigger` / `DialogClose` |
