# Lab DropdownMenu — API sketch

DropdownMenu on the behaviors `menu` primitive (APG `menu`: focus on the content,
`aria-activedescendant` + `data-highlighted` on the item, a `popover` layer on the kernel stack),
styled 1:1 like `components/DropdownMenu`. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `DropdownMenu` | none (as Ark's root) | — | — | `{id}` (base only) |
| `DropdownMenuTrigger` | `button` (or the `asChild` child) | `aria-haspopup="menu"` | `menu-trigger` | `{id}--trigger` |
| `DropdownMenuContextTrigger` | `button` (or the `asChild` child) | — | `menu-context-trigger` | `{id}--context-trigger` |
| `DropdownMenuContent` | `div`, in a portaled positioner `div` | `menu` | `menu-content`, or a consumer `data-slot` as on Ark (positioner `menu-positioner`) | `{id}--content` (positioner `{id}--positioner`, new) |
| `DropdownMenuItem` | `div` | `menuitem` | `menu-item` | `{id}--item` |
| `DropdownMenuCheckboxItem` | `div` | `menuitemcheckbox` | `menu-checkbox-item` | `{id}--checkbox-item` |
| `DropdownMenuRadioGroup` | `div` | `group` | `menu-item-group` | `{id}--radio-group` |
| `DropdownMenuRadioItem` | `div` | `menuitemradio` | `menu-radio-item` | `{id}--radio-item` |
| `DropdownMenuItemIndicator` | `div` (`hidden` while unchecked) | — | `menu-item-indicator` | `{id}--item-indicator` |
| `DropdownMenuTriggerItem` | `div` | `menuitem`, `aria-haspopup="menu"` | `menu-trigger-item` | `{id}--trigger-item` |
| `DropdownMenuGroup` | `div` | `group` | `menu-item-group` | `{id}--group` |
| `DropdownMenuSeparator` | `hr` | `separator` | `menu-separator` | `{id}--separator` |
| `DropdownMenuInput` | the `input` | — | `input` (in `input-group`) | consumer's |
| `DropdownMenuLabel`, `…Footer`, `…Shortcut`, `…ItemContent`, `…ItemText`, `…ItemDescription`, `…ItemIcon` | the DS parts themselves (no Ark in them) | — | as the DS | as the DS |

`DropdownMenuContent` draws the items in the lab `ScrollArea` (`../ScrollArea`, root `static`,
viewport `data-no-autofocus`, `tabStop={false}`), since the DS one is Ark's.

## Props

Every part keeps the DS props. `DropdownMenu` changes these:

```ts
type DropdownMenuOpenChangeReason = MenuReason;
  // | 'trigger-press' | 'item-press' | 'escape-key' | 'back' | 'outside-press' | 'focus-out' | 'trigger-hover'
  // | 'submenu-switch' | 'window-blur' | 'anchor-hidden' | 'imperative'
  // | 'parent-close'                 // parent-close: a parent menu, or its logical parent (a lab Dialog or Drawer), closed
                                      // UI SDK's words: a key or a context press that opens is trigger-press; ArrowLeft closing a submenu is escape-key
type DropdownMenuOpenChangeDetails = ChangeDetails<DropdownMenuOpenChangeReason>; // reason, event, cancel()
type DropdownMenuHighlightChangeReason = MenuHighlightReason; // 'item-hover' | 'list-navigation' | 'close' | 'imperative'; close: the menu closed

type DropdownMenuHighlightChangeDetails = ChangeDetails<DropdownMenuHighlightChangeReason>;

interface DropdownMenuProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: DropdownMenuOpenChangeDetails) => void;
  anchorPoint?: { x: number; y: number };
  positioning?: PositionOptions;      // behaviors type; default below
  highlightedValue?: string | null;   // controlled; null: controlled, nothing highlighted
  defaultHighlightedValue?: string | null;
  onHighlightChange?: (value: string | null, details: DropdownMenuHighlightChangeDetails) => void;
  closeOnSelect?: boolean;            // default true; checkbox and radio items stay open
  closeOnInteractOutside?: boolean;   // default true
}
type DropdownMenuRadioGroupValueChangeReason = 'item-press';
type DropdownMenuRadioGroupValueChangeDetails = ChangeDetails<DropdownMenuRadioGroupValueChangeReason>;
interface DropdownMenuRadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  value?: string;
  onValueChange?: (value: string, details: DropdownMenuRadioGroupValueChangeDetails) => void;
}
type DropdownMenuItemSelectDetails = ChangeDetails<'item-press'>;          // cancel() keeps the menu open
type DropdownMenuCheckboxItemCheckedChangeReason = 'item-press';
type DropdownMenuCheckboxItemCheckedChangeDetails = ChangeDetails<DropdownMenuCheckboxItemCheckedChangeReason>; // its own; cancel() vetoes nothing
// DropdownMenuItemProps / DropdownMenuCheckboxItemProps / DropdownMenuRadioItemProps:
//   onSelect?: (details: DropdownMenuItemSelectDetails) => void
// DropdownMenuCheckboxItemProps:
//   onCheckedChange?: (checked: boolean, details: DropdownMenuCheckboxItemCheckedChangeDetails) => void
```

Every part exports its `…Props` type (the DS parts the lab re-exports as `ComponentProps<typeof Part>`).

Defaults, as the DS: the root `{ placement: 'bottom-start', gutter: 4, overflowPadding: 4 }`, a
submenu (a `DropdownMenu` inside another, through `DropdownMenuContext`)
`{ placement: 'right-start', gutter: 4, offset: { crossAxis: -9 } }`. Content mounts on the first
open and unmounts after its exit animation (`lazyMount` + `unmountOnExit`).

### Dropped

| DS prop | Why |
| --- | --- |
| `onRequestDismiss` | The kernel layer stack has no "a layer below asks this one to dismiss" event yet. |
| `id` on `DropdownMenuTrigger`, `DropdownMenuContextTrigger`, `DropdownMenuTriggerItem`, `DropdownMenuContent` | The kernel owns those ids (`aria-controls`, `aria-labelledby` and `aria-activedescendant` name them); a consumer `id` throws in dev. |
| `ids` | It existed to share one trigger id with `Tooltip` / `Popover` (Zag finds its anchor by id). The kernel binds the trigger by element: nest `TooltipTrigger asChild` > `DropdownMenuTrigger asChild`. |
| `modal` | removed: it did nothing (`dropdown-menu-api` #1). Ark's menu was measured not modal: no `inert`, no scroll lock, the trigger keeps its pointer events. Tab is kept inside the content (as Ark's), which is not modality. |

## Usage

```tsx
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant='outline' color='neutral'>Open</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuInput placeholder='Search' />
    <DropdownMenuItem onSelect={handleEdit}>Edit</DropdownMenuItem>
    <DropdownMenu>
      <DropdownMenuTriggerItem>Invite users</DropdownMenuTriggerItem>
      <DropdownMenuContent>
        <DropdownMenuItem>Email</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </DropdownMenuContent>
</DropdownMenu>
```

## Behavior that differs from Ark (Ark bugs, not copied)

- Escape in a submenu closes that level only and re-highlights its trigger item. Ark closes the whole chain.
- After a pointer select, focus returns to the trigger. Ark leaves it on `BODY`.
- In `DropdownMenuInput`, Space, ArrowLeft/Right, Home and End type and move the caret. Ark
  swallows them (no space can be typed). ArrowUp/Down move the highlight, Enter selects, and
  typeahead never runs from the field, as in Ark.
- R98: the highlight scrolls into view on every keyboard and typeahead move while open (never
  under the pointer), and a controlled `highlightedValue` the parent accepts scrolls too. Ark
  never scrolls a long menu: Zag scrolls the content, and only the ScrollArea viewport inside it
  scrolls (L4). The menu is not windowed: every item renders.
- Right to left (a `dir="rtl"` ancestor of the trigger) swaps ArrowLeft and ArrowRight and opens
  submenus `left-start`, as Ark with `dir: 'rtl'`. The DS never gives Ark a `dir` (no
  `LocaleProvider`), so today's menu stays left to right on an RTL page.

## Look

- The scroll area is the lab `ScrollArea` (`ScrollArea/API.md`): Ark's hover thumb, thumb drag,
  track press, wheel over the bar and corner; the viewport is never a tab stop (`tabStop={false}`).
- Content `tabindex` is `-1` (Ark: `0`); Tab is trapped either way.

## Migration (`MIGRATION.md` → `dropdown-menu-api`)

| Today | Lab |
| --- | --- |
| `onOpenChange(open)` | `onOpenChange(open, details)` — `details.cancel()` vetoes |
| `onHighlightChange({ highlightedValue })` | `onHighlightChange(value, details)` |
| `highlightedValue={null}`: uncontrolled | `null` is controlled with nothing highlighted; `undefined` is uncontrolled; `defaultHighlightedValue` is new |
| `modal` (did nothing) | removed |
| `DropdownMenuRadioGroup onValueChange({ value })` | `onValueChange(value, details)` — `details.cancel()` keeps the old value |
| `DropdownMenuItem` `onSelect?: () => void`; `DropdownMenuCheckboxItem` / `DropdownMenuRadioItem` `onSelect` typed as the native `ReactEventHandler` (from `HTMLAttributes`; Ark calls it with no argument) | `onSelect?: (details: DropdownMenuItemSelectDetails) => void` (`details.cancel()` keeps the menu open); a checkbox or radio item calls it after the check changes |
| `DropdownMenuCheckboxItem onCheckedChange(checked)` | `onCheckedChange(checked, details)` |
| `DropdownMenuRadioGroup` accepts the native `defaultValue` type (it does nothing there) | omitted: the native type (`string \| number \| string[]`) doesn't fit the group's, and the DS group has no uncontrolled value |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`; same names for what DS passes) |
| `ids={{ trigger }}` | gone: nest the triggers with `asChild` |
| `id` on the trigger, context trigger, trigger item or content | gone: the kernel sets those ids; locate by `data-testid` |
| `onRequestDismiss` | gone (no layer event yet) |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` and state attributes. A checkbox / radio item is `menu-checkbox-item` / `menu-radio-item`, not Ark's `item` |
| nests with Ark overlays (one Zag layer stack) | does not, until every DS overlay moves (spec step 3 §4) |
