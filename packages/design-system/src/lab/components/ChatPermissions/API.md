# Lab ChatPermissions — API sketch

The DS `ChatPermissions` on the lab Popover (root, content, title), the lab Tooltip and Button
(trigger) and the lab Switch (rows); the DS classes (`components/ChatPermissions/classes`,
`dropdownMenuLabelVariants`) reused, so the look is 1:1.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `ChatPermissions` | none (the lab Popover root, `top-start`, gutter 8) | — | — | `{base}--permissions` or the consumer's |
| `ChatPermissionsTrigger` | `button` | `button`, `aria-haspopup="dialog"`, named "Permission settings" | `button` (DS: `chat-permissions-trigger`) | `{id}--trigger`; its tooltip `{id}--tooltip` |
| `ChatPermissionsContent` | `div`, portaled | `dialog`, named by its label (a `PopoverTitle` `<p>`) | `popover-content` (DS: `chat-permissions-content`) | `{id}--content` |
| `ChatPermissionsItem` | `input type=checkbox role=switch` (the `<label>` keeps `className`, `data-testid`) | `switch` | `switch` (DS: `chat-permissions-item`) | `{id}--item`, `--item--input`, `--item--label`, `--item--control` |

## Props (changes only)

```ts
interface ChatPermissionsProps {
  open?: boolean;
  defaultOpen?: boolean;                                   // new
  onOpenChange?: (open: boolean, details: PopoverOpenChangeDetails) => void;
}
type ChatPermissionsItemCheckedChangeDetails = ChangeDetails<SwitchCheckedChangeReason> & { name: string };
interface ChatPermissionsItemProps extends Omit<SwitchProps, 'children' | 'title' | 'name' | 'onCheckedChange'> {
  a11yMode?: boolean;                                      // kept: the row's SwitchIndicator variant='icons'
  onCheckedChange?: (checked: boolean, details: ChatPermissionsItemCheckedChangeDetails) => void;
}
```

The tooltip binds the trigger node, so no shared trigger id (DS Ark `ids`); a consumer `id` on the
trigger is still dropped, as the DS. The tooltip is disabled while the popover is open
(`usePopoverOpen`). Migration: `MIGRATION.md` → `chat-permissions-api`.
