---
examples: [Styles, Sizes]
---

## About

WallyIcon is Wally, the mascot of the Wallarm AI assistant. It marks a place where the assistant speaks or can be opened. It is not a general icon: everything else uses the icon set, and the company brand uses `Logo`.

You set the height with `size`, and the width follows.

| Option | Values |
| --- | --- |
| Variant | `simple` (default): the bare mark; `circle`: the mark in its own round badge |
| Size | `xs`, `sm`, `md` (default), `lg`, `xl`: 16px to 64px tall |

## Best practices

- Do: Use to mark the AI assistant: its entry point, its messages, its empty state.
- Do: Use `simple` on a plain surface.
- Do: Use `circle` on a colored or busy surface, where the badge keeps the edge of the mark clear.
- Don't: Use as a general icon for automation, help or chat with people. Use an icon from the icon set instead.
- Don't: Use for the Wallarm brand. Use `Logo` instead.
- Don't: Use for other agents. Use `AgentAvatar` instead.

## Accessibility

WallyIcon is a picture with no name of its own and nothing to operate.

### Screen readers

- The icon is an SVG with no accessible name and no role, so by default it is not announced as an image.
- Extra attributes go to the SVG, so you can name it or hide it.

### Your part

- Do: Add `aria-hidden` when a text label sits next to it, such as "Ask Wally".
- Do: Give the control an `aria-label` when the icon is the only content of a button.
- Don't: Leave the icon as the only sign that a message comes from the assistant. Say it in text too.

## Related

- `WallyAssistant`: the assistant panel this icon stands for.
- `AgentAvatar`: the face of other agents.
- `Logo`: the Wallarm brand.
- [Icons](/foundations/icons): the icon set for everything else.
