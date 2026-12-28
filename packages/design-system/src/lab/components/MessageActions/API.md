# Lab MessageActions — API sketch

`MessageActions` (a `role='toolbar'` row, one Tab stop) and `MessageTimestamp` (a `<time>`) are the DS files
re-exported: no Ark, so 1:1 by construction. `MessageAction` is the DS action rebuilt on the lab
Button (behaviors `button` primitive) inside the lab Tooltip; it composes with the lab `Copyable`
and `DropdownMenuTrigger asChild`. Same props.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `MessageActions` | `div` (`ref` lands here) | `toolbar` named "Message actions" | `message-actions` | the consumer's, or `{base}--actions` |
| `MessageAction` | `button` (`ref` lands here) | `button` named by `aria-label` | `button` (DS: `message-action`) | the consumer's, or `{base}--action` |
| its tooltip | `div`, portaled | `tooltip` | the lab Tooltip's | `{action}--content` |
| `MessageTimestamp` | `time` | none | `message-timestamp` | the consumer's, or `{base}--timestamp` |

## Tooltip anchoring

The DS passes Ark `ids={{ trigger }}` so the tooltip finds its button after an outer
`DropdownMenuTrigger asChild` swaps the id. The behaviors tooltip binds the trigger element, not an
id, so the lab needs no `ids`; the button keeps the menu trigger's id (`aria-labelledby` of the menu)
and `aria-describedby` points at the tooltip. A consumer `id` still wins.

An outer trigger's `data-state` (the menu's) wins over the tooltip's, as in the DS (Ark merges the
child's props last; behaviors `mergeProps` the part's), so an open menu keeps the button's
`data-[state=open]` look.

## Migration from `components/MessageActions`

`message-actions-api` #1: the action's `data-slot` is the kernel's `button`, not `message-action`.
