# Lab Popover — API sketch

Popover on the behaviors `popover` primitive (a non-modal `dialog` on the kernel layer stack),
styled 1:1 like `components/Popover`. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Popover` | none (as Ark's root) | — | — | `{id}` (base only) |
| `PopoverTrigger` | `button` (or the `asChild` child) | `button`, `aria-haspopup="dialog"` | `popover-trigger` | `{id}--trigger` |
| `PopoverContent` | `div`, in a portaled positioner `div` | `dialog` | `popover-content` (positioner `popover-positioner`) | `{id}--content` (positioner `{id}--positioner`, new) |
| `PopoverTitle` (new) | `h2` (or the `asChild` child), unstyled | names the content (`aria-labelledby`) | none | `{id}--title` |

`usePopoverOpen()` (new) gives a part built inside a Popover its `{ open, close(event?) }`;
`close` reports `close-press`. It replaces Ark `usePopoverContext()` (`open`, `setOpen(false)`)
for the twins built on the Popover (NotificationCenter, ChatPermissions); see
`API_CONVENTIONS.md` §12.

## Props

```ts
type PopoverOpenChangeReason = PopoverReason;
  // | 'trigger-press' | 'close-press' | 'item-press' | 'action' | 'escape-key' | 'back' | 'outside-press'
  // | 'focus-out' | 'imperative'
  // | 'parent-close'                 // its logical parent (a lab Dialog or Drawer) closed, no event
type PopoverOpenChangeDetails = ChangeDetails<PopoverOpenChangeReason>; // reason, event, cancel()

interface PopoverProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;              // new
  onOpenChange?: (open: boolean, details: PopoverOpenChangeDetails) => void;
  dismissible?: boolean;              // default true (new); false: only the trigger, a parent and code close it
  onDismissAttempt?: (details: DismissAttemptDetails) => void; // new; a refused dismissal
  positioning?: PositionOptions;      // behaviors type; default { gutter: 8, offset: { mainAxis: 12 } }
}
interface PopoverTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'color' | 'value' | 'id'>, TestableProps {
  children: ReactNode;
  asChild?: boolean;
  value?: string;
}
interface PopoverContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'id' | 'style'>, TestableProps {
  children: ReactNode;
  minHeight?: PopoverSizeDimension;   // defaults as today: maxHeight 560px, minWidth 256px, maxWidth 560px
  maxHeight?: PopoverSizeDimension;
  minWidth?: PopoverSizeDimension;
  maxWidth?: PopoverSizeDimension;
}
```

`PositionOptions`: `placement`, `gutter`, `offset { mainAxis, crossAxis }`, `flip`,
`overflowPadding`, `sameWidth`, `strategy`. The content portals to the body, or into the
`PortalContainerContext` element, as today.

## Usage

```tsx
const [open, setOpen] = useState(false);

<Popover open={open} onOpenChange={setOpen}>
  <Tooltip disabled={open}>
    <TooltipTrigger asChild>
      <PopoverTrigger asChild>
        <Button>Actions</Button>
      </PopoverTrigger>
    </TooltipTrigger>
    <TooltipContent>More actions</TooltipContent>
  </Tooltip>
  <PopoverContent>…</PopoverContent>
</Popover>
```

## Migration (`MIGRATION.md` → `popover-api`)

| Today | Lab |
| --- | --- |
| `onOpenChange(open)` | `onOpenChange(open, details)` — `details.cancel()` vetoes |
| no `defaultOpen` | `defaultOpen` |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`; same names for what DS passes) |
| `ids={{ trigger }}` shared with `Tooltip` to put both triggers on one button | gone: nest `TooltipTrigger asChild` > `PopoverTrigger asChild`. In that order the button shows the popover's `data-state`, as Ark's does; the other order works too but shows the tooltip's |
| a consumer `data-slot` on `PopoverContent` (a wrapper's own slot) | not possible: the kernel owns `data-slot`; style a wrapper by `className` |
| `ref` on `PopoverContent` (synced to `--layer-index` by `useLayerZIndexRef`) | `ref` on the content; the kernel layer stack sets `--layer-index` |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` and state attributes |
| nests with Ark overlays (one Zag layer stack) | does not, until every DS overlay moves (spec step 3 §4): a press in an Ark overlay closes a lab popover, and the other way round |
