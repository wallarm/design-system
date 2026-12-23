# Lab HoverCard — API sketch

DS `HoverCard` on the behaviors `hoverCard` primitive (a Zag transcript, R124), styled with the DS
classes (`components/Popover/classes.ts`, imported; Ark-free). `HoverCardHeader` and
`HoverCardAction` are the DS files, re-exported (Ark-free; `HoverCardAction` typed without DS
Button's `as`, R223). `HoverCardTitle` and
`HoverCardDescription` copy the DS ones on the lab `OverflowTooltip`. The root provides the lab
`SuppressTooltipsContext` and the DS `HoverCardReopenContext` / `HoverCardTriggerSideContext`
(Ark-free files), so the lab `Tooltip` and a lab or DS `AvatarName` behave as under the DS card.
No Ark/Zag type or import.

## Sketch

```tsx
<HoverCard data-testid='user-card'>
  <Avatar size='sm'>
    <AvatarFallback name={user.name} />
    <AvatarContent>
      <AvatarName>
        <HoverCardTrigger data-testid='user-card--trigger'>
          <Link href={user.url}>{user.name}</Link>
        </HoverCardTrigger>
      </AvatarName>
    </AvatarContent>
  </Avatar>
  <HoverCardContent>
    <HoverCardHeader>
      <Avatar size='xl'><AvatarFallback name={user.name} /></Avatar>
      <HoverCardTitle>{user.name}</HoverCardTitle>
      <HoverCardDescription>{user.email}</HoverCardDescription>
    </HoverCardHeader>
    <HoverCardAction onClick={openUser}>View user</HoverCardAction>
  </HoverCardContent>
</HoverCard>

{/* A trigger that already has a tooltip: nest the asChild triggers, either order, no ids. */}
<HoverCard>
  <Tooltip>
    <HoverCardTrigger>
      <TooltipTrigger asChild>
        <Link href='#'>Artem Miskevich</Link>
      </TooltipTrigger>
    </HoverCardTrigger>
    <TooltipContent>Signed in 5 minutes ago</TooltipContent>
  </Tooltip>
  <HoverCardContent>…</HoverCardContent>
</HoverCard>
```

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `HoverCard` | none | — | `{id}` (base only) |
| `HoverCardTrigger` | the child (always `asChild`); `data-state` only, no `type`, `id` or ARIA | the child's own, or none (as Ark) | `{id}--trigger` |
| `HoverCardContent` | `div` (`tabindex=-1`, no role) in a portaled positioner `div` | `hover-card-content` (positioner `hover-card-positioner`) | `{id}--content` (positioner `{id}--positioner`, new) |
| `HoverCardHeader` | `div` (DS file) | `hover-card-header` | `{id}--header` |
| `HoverCardTitle` | `span` on the lab OverflowTooltip | `hover-card-title` | `{id}--title`, tooltip `{id}--title--content` |
| `HoverCardDescription` | `span` on the lab OverflowTooltip | `hover-card-description` | `{id}--description`, tooltip `{id}--description--content` |
| `HoverCardAction` | `Button` (DS file) | `hover-card-action` | `{id}--action` |

## Props

```ts
/** What the public API can send, plus `imperative` for an agent's `setOpen`. The kernel's 'disabled' has no sender (no `disabled` prop). */
type HoverCardOpenChangeReason =
  | 'trigger-hover' | 'trigger-focus' | 'focus-out' | 'escape-key' | 'outside-press' | 'parent-close'
  | 'imperative' | 'window-blur' | 'anchor-hidden';
/** reason, event?, cancel(), canceled. The kernel's runtime `reopen` key is hidden by type only. */
type HoverCardOpenChangeDetails = ChangeDetails<HoverCardOpenChangeReason>;

interface HoverCardProps extends TestableProps {
  children: ReactNode;
  open?: boolean;          // controlled; undefined = uncontrolled
  defaultOpen?: boolean;   // uncontrolled start state, default false
  /** Before the change; details.cancel() keeps the current state. Never on mount, never for a
   *  card that never opened (H1). */
  onOpenChange?: (open: boolean, details: HoverCardOpenChangeDetails) => void;
}
interface HoverCardTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'value'>, TestableProps {
  children: ReactElement;  // always asChild
  value?: string;          // the TooltipTrigger shape
}
// HoverCardContentProps, HoverCardTitleProps, HoverCardDescriptionProps and HoverCardHeaderProps
// equal the DS types; HoverCardActionProps = Omit<DS HoverCardActionProps, 'as'> (R223).
```

Pinned, not props (as the DS): `openDelay` 600 (0 while the exit still plays), `closeDelay` 300,
`positioning { placement: 'bottom-start', offset: { mainAxis: 12 } }`, mount on open, unmount after
the exit animation.

## Behavior (Zag's, R124)

- Opens 600 ms after a pointer enter or **any** focus (D4, as Zag; a script `.focus()` too). UI SDK
  and the lab Tooltip open on keyboard focus only; the hover card does not follow them.
- Closes 300 ms after the pointer leaves the trigger or the content; re-entering either cancels it.
  No bridge and no safe area: the close delay covers the 12 px gap (D3).
- A blur closes a focus-opened card at once; once the pointer has entered, a blur keeps it open.
- Escape and an outside press close it from `open`. In `closing` both are ignored and the card
  closes when the delay ends (D5, copied from Zag). Focus moving out never closes it.
- Touch pointers are ignored. Focus never enters the card.
- A re-hover of the trigger or the fading content during the exit reopens it at 0 ms without
  unmounting, animated from the exit's frame (opacity and transform read from the content element
  by ref, then `el.animate` 150 ms `ease`, with `animate-none!` meanwhile), as the DS.
- While the card is up (open or fading), every lab `Tooltip` under the root outside the content is
  held closed; inside the content tooltips stay live.

## Migration (today → lab)

Ledger: `hover-card-api` in [`../MIGRATION.md`](../../MIGRATION.md) (rows #1–#4).

| Today | Lab |
| --- | --- |
| `onOpenChange(open)` | `onOpenChange(open, details)`: `details.reason` (`trigger-hover`, `trigger-focus`, `focus-out`, `escape-key`, `outside-press`, `parent-close`), `event`, `cancel()`, `canceled`. The consumer runs before the change and `cancel()` vetoes it; a vetoed reopen mid-exit lets the exit finish, a vetoed close leaves an in-flight reopen animation alone. `onOpenChange={setOpen}` still fits |
| — | `defaultOpen` (uncontrolled start state) |
| `HoverCardTrigger` takes the Ark trigger props, `value: string \| number \| readonly string[]` | button props, `value?: string` |
| `ids={{ trigger }}` shared with a `Tooltip`'s `ids.trigger` | gone: nest `HoverCardTrigger` and `TooltipTrigger asChild` on the one element, either order (the Tooltip/Popover precedent, R126) |
| a pointer leave or a blur while the card waits to open calls `onOpenChange(false)` for a card that never opened (H1, Zag bug) | not copied: no callback (R125) |
| one Escape with an in-card tooltip open closes the tooltip and the card (Ark tooltip is no layer) | not copied (D6): the tooltip first, the card on a second Escape |
| the DS Tooltip is held closed under the card | the lab Tooltip is (a DS Tooltip on the trigger side of a lab card is not) |
| the title and description tooltips need a second hover to open (DS OverflowTooltip, R75) | open on the first hover (lab OverflowTooltip) |
| `useLayerZIndexRef` copies the content z-index into the positioner | `autoPosition` copies `--z-index` on every update |
| trigger `data-scope`/`data-part`, `dir`, `id`, `data-ownedby`, `data-placement`, `data-side`; content `id`, `dir`, `data-scope`/`data-part`, inline `--nested-layer-count` and `pointer-events:auto`; positioner `id` | gone; style on `data-slot` and state attributes |
| — | content `data-floating-content` and `data-align`; positioner `data-placement`/`data-side`/`data-align` (kernel `autoPosition`) |
