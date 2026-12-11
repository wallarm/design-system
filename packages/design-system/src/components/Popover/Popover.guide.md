---
examples: [WithTooltip, MinMaxWidth, MinMaxHeight]
---

## About

Popover is a small panel that opens from a click on its trigger and stays next to it. It holds content the user can act on: a short form, a few controls, a detail with a link. The page behind stays usable. For a label that only names something, `Tooltip` is the lighter sibling.

It has two parts: your own control as the trigger, and the content, which is an empty surface you fill. There is no built-in title, close button or arrow. It closes on a click outside or on [[Esc]].

| Option | What it gives |
| --- | --- |
| `open`, `onOpenChange` | Opening and closing from your own state, for example to close after a submit |
| `positioning` | The side and the distance from the trigger. It flips on its own to stay in view |
| `minWidth`, `maxWidth` on the content | The width limits, 256px to 560px by default |
| `minHeight`, `maxHeight` on the content | The height limits. Past 560px the content scrolls |
| `ids` | A shared trigger id, for a trigger that also has a `Tooltip` |

## Anatomy

| Element | Description |
| --- | --- |
| `PopoverTrigger` | Required. Pass `asChild` and wrap your own `Button`, which opens the popover. |
| `PopoverContent` | Required. The panel. You compose what is inside. |

## Best practices

- Do: Use for a few controls or a detail that belongs to one element and opens on a click.
- Do: Pass `asChild` to `PopoverTrigger` with your own `Button` inside. Without it the trigger is a bare, unstyled button.
- Do: Let the content set the size. If it often scrolls, it has outgrown a popover.
- Do: Close it from your own state when its task is done, for example after Apply.
- Do: Keep one popover open at a time. A task that needs a second level belongs in a `Dialog`.
- Don't: Use for a short label on hover. Use `Tooltip` instead.
- Don't: Use for a list of actions or of values to pick. Use `DropdownMenu` or `Select` instead: they bring the list keyboard and roles.
- Don't: Use for a decision that must block the page, or for the details of a whole object. Use `Dialog` or `Drawer` instead.
- Don't: Open it on page load. A popover answers a click; to point at a new feature, use `Tour`.

## Content

- Keep it to one subject: one small form, one group of settings, one detail.
- Give a form inside it a clear action button: "Apply", "Save".
- No title is needed when the trigger already names the content.

## Accessibility

Popover is a non-modal dialog: focus moves into it when it opens, and the rest of the page stays reachable.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens or closes the popover |
| [[Tab]] | Moves through the controls inside, then on to the page after the trigger |
| [[Shift]] [[Tab]] | Moves back |
| [[Esc]] | Closes the popover and returns focus to the trigger |

### Focus

- Opening moves focus to the first control inside, or to the panel itself when it has none.
- Focus is not trapped. Tabbing past the last control continues on the page.
- Closing with [[Esc]] returns focus to the trigger. A click on another control leaves focus on that control.

### Screen readers

- The panel is announced as a dialog. It has no title part, so it has no name unless you give one.
- The trigger says that it opens a dialog and whether it is open.

### Your part

- Do: Give `PopoverContent` an `aria-label` that says what it holds: "Column settings".
- Do: Give an icon-only trigger an `aria-label`, and a `Tooltip` when the icon is not obvious.
- Do: Label every field inside, as in any form.
- Don't: Put the only way to finish a critical task in a popover. One stray click closes it.

## Related

- `Tooltip`: a short label on hover or focus, nothing to click.
- `DropdownMenu`: a list of actions from a button.
- `HoverCard`: a preview of a person or an agent on hover.
- `Dialog`: a decision that blocks the page.
