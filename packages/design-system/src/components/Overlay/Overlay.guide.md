---
examples: [Basic]
---

## About

Overlay is the dimmed, lightly blurred layer that covers the page behind a panel. It mutes everything else so the panel reads as the only thing to deal with. `Dialog`, `Drawer` and `Tour` render it themselves, so it is rarely placed by hand.

It is a look and nothing more: a fixed layer over the whole window. It does not hold focus, close on a click or stop the page from scrolling. Those come from the component that renders it.

| Option | Values |
| --- | --- |
| Look | One: the dialog dim with a light blur. There is no `className` |
| Size | Always the whole window |
| Motion | Fades in and out when its parent sets `data-state` to `open` or `closed` |
| Behavior | None of its own |

## Best practices

- Do: Use only when you build a blocking surface the system does not have, and wrap it in the part that owns the behavior.
- Do: Let the parent drive the fade through `data-state`. On its own the layer just sits there.
- Do: Leave the stacking to it. Its layer is worked out from how deep the panel is nested.
- Don't: Put it under a confirmation or a side panel by hand. Use `Dialog` or `Drawer` instead: they bring their own.
- Don't: Put it behind a `Popover`, a `Tooltip` or a `DropdownMenu`. They do not block the page and take no backdrop.
- Don't: Use as a loading veil over content. Use `Loader` or `Skeleton` instead.

## Accessibility

Overlay is a plain layer with no role, no name and nothing to focus.

### Screen readers

- Nothing is announced. The layer does not hide the page from assistive technology by itself.
- In `Dialog`, `Drawer` and `Tour` the parent traps focus and hides the page behind.

### Your part

- Do: Reach for `Dialog` or `Drawer` first. They already handle focus, [[Esc]] and scrolling.
- Do: When you render it yourself, trap focus in your panel, close on [[Esc]], stop the page from scrolling and return focus on close.
- Don't: Show it without a panel on top. A dimmed page with nothing to act on is a dead end.

## Related

- `Dialog`: a centered panel with its own backdrop.
- `Drawer`: a side panel with its own backdrop.
- `Tour`: a guided walk that dims the page around its target.
- [Layering](/foundations/layering): how overlays stack.
