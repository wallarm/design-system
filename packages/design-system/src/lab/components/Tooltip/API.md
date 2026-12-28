# Lab Tooltip — API sketch

Tooltip on the behaviors `tooltip` primitive (APG `tooltip`, a `tooltip` layer on the kernel
stack), styled 1:1 like `components/Tooltip`. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Tooltip` | none (as Ark's root) | — | — | `{id}` (base only) |
| `TooltipTrigger` | `button` (or the `asChild` child), `aria-describedby` the content while open | — | `tooltip-trigger`; an `asChild` child gets its own `data-slot` or none (Ark sets none) | `{id}--trigger` |
| `TooltipContent` | `div`, in a portaled positioner `div` | `tooltip` | `tooltip-content` (positioner `tooltip-positioner`) | `{id}--content` (positioner `{id}--positioner`, new) |

## Props

```ts
type TooltipOpenChangeReason = TooltipReason;   // the kernel's, as is
  // | 'trigger-hover' | 'trigger-focus' | 'focus-out' | 'escape-key' | 'trigger-press' | 'window-blur'
  // | 'anchor-hidden' | 'scroll'
  // | 'parent-close'                 // its logical parent closed, no event
  // | 'tooltip-switch'               // another tooltip opened (one open at a time), no event
  // | 'disabled'                     // `disabled` turned on while open, no event
  // | 'imperative'                   // an agent's `setOpen`, no event
type TooltipOpenChangeDetails = ChangeDetails<TooltipOpenChangeReason>; // reason, event, cancel()

interface TooltipProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: TooltipOpenChangeDetails) => void;
  openDelay?: number;                 // default 400, as Ark
  closeDelay?: number;                // default 150, as Ark
  closeOnPointerDown?: boolean;       // default true
  closeOnEscape?: boolean;            // default true
  closeOnScroll?: boolean;            // default true
  interactive?: boolean;
  disabled?: boolean;
  positioning?: PositionOptions;      // behaviors type; default { offset: { mainAxis: 6 }, overflowPadding: 8 }
}
interface TooltipTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  asChild?: boolean;
  value?: string;
}
interface TooltipContentProps extends Omit<ComponentPropsWithRef<'div'>, 'id'>, TestableProps {
  asChild?: boolean;
}
```

## Usage

```tsx
<Tooltip>
  <TooltipTrigger asChild>
    <Button aria-label='Next'>
      <ChevronRight />
    </Button>
  </TooltipTrigger>
  <TooltipContent>
    Next <Kbd>→</Kbd>
  </TooltipContent>
</Tooltip>
```

## Migration (`MIGRATION.md` → `tooltip-api`)

| Today | Lab |
| --- | --- |
| `onOpenChange(open)` | `onOpenChange(open, details)` — `details.cancel()` vetoes |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`) |
| `ids={{ trigger }}` shared with `Popover`, or the id an outer `DropdownMenuTrigger asChild` / `DrawerTrigger asChild` puts on the button (DS MessageAction, ChatTrigger) | gone: nest the triggers through `asChild` (see the lab Popover API). The tooltip trigger has no id of its own and binds the element, so the outer id stays on the button and the tooltip anchors to it (`Tooltip.test.tsx` → Under an outer trigger) |
| `TooltipTrigger` / `TooltipContent` take Ark part props | DOM `button` / `div` props, `asChild` |
| `SuppressTooltipsContext` (internal, HoverCard holds tooltips closed) | ported (HoverCard holds tooltips closed): an open request is canceled and not reported, an open uncontrolled tooltip closes (the kernel's `imperative`, which an agent's `setOpen` sends too) unreported; a controlled one renders hidden without `onOpenChange` and shows again once unsuppressed if `open` is still true, as the DS; the control mode never changes |
| a disabled tooltip ignores the pointer leaving and never opens on hover again once enabled (Ark bug) | not copied: it opens on the next hover |
| one Escape closes a tooltip and the popover around it (Ark bug) | not copied: the tooltip first, the popover on a second Escape |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` and state attributes |
