---
examples: [MultiLineAutoDetection, CustomTooltipContent, ForceTooltip, DifferentSides, DynamicContent]
---

## About

OverflowTooltip shows the full text of a value only when that value is cut off. A name that fits gets no tooltip; the same name in a narrow column gets one. It is a `Tooltip` that decides for itself whether it is needed.

Wrap the element that truncates in the trigger and pass the full value as the content. The check runs when the pointer enters the element and again when its size or its text changes, which keeps long tables light.

| Option | What it gives |
| --- | --- |
| One line | The trigger's child has `truncate` |
| Several lines | The trigger's child has `line-clamp` |
| `forceTooltip` | The tooltip shows even when the text fits |
| `maxWidth` on the content | The widest the tooltip gets, 400 px by default. Longer text wraps |
| `positioning` | The side of the trigger, as in `Tooltip` |

## Anatomy

| Element | Description |
| --- | --- |
| `OverflowTooltipTrigger` | Required. Wraps one element: the one that truncates. |
| `OverflowTooltipContent` | Required. The full value, shown when the text is cut. |

## Best practices

- Do: Use for a value whose length you do not control and that may not fit: a table cell, a list row, a tag, a card title.
- Do: Put `truncate` or `line-clamp` on the element the trigger wraps. With no clipping on that element, the tooltip never shows.
- Do: Pass the same text as the content. Format it only when the full value needs it, such as a path split over lines.
- Do: Use `forceTooltip` for the few rows of a list that fit, when every row should behave the same.
- Don't: Use for a label that should always show, such as the name of an icon button. Use `Tooltip` instead.
- Don't: Use to add information the element does not show. Use `Tooltip` instead, or `Popover` for content to click.
- Don't: Make it the only way to read a value people need in full, such as an IP address or an endpoint. Add `Copyable` or open the details.
- Don't: Use it to avoid fixing a layout. A heading, a label or an error message is never cut: give it room or let it wrap.

## Accessibility

OverflowTooltip changes nothing for screen readers: the full text stays in the page even when it is cut on screen.

### Focus

- The trigger's child keeps its own focus behavior. A plain piece of text is not focusable and is not made so.
- The check for cut text starts when the pointer enters. Keyboard focus alone does not start it, so do not count on the tooltip for keyboard users.

### Screen readers

- Truncation is visual only. A screen reader reads the whole value from the element itself.
- When the tooltip is open it has the tooltip role and describes the trigger, as in `Tooltip`.

### Your part

- Do: Keep the full value in the element's text. Do not shorten the string yourself and put the rest in the tooltip.
- Do: Give a value that people copy or compare a second way to reach it: a copy button, a detail view.
- Don't: Make a piece of text focusable only to show this tooltip.

## Related

- `Tooltip`: a label that always shows on hover or focus.
- `Copyable`: copies a value in one click, cut or not.
- `Table`: the usual home of truncated values.
