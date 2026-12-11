---
examples: [User, WithoutAction, Loading, Unavailable, LongValues, InTable, WithTooltip]
---

## About

HoverCard is a preview of a person or an agent that opens when the pointer rests on their name: a picture, the name, a status, a subtitle, a few facts and at most one action. It saves a trip to the profile for a quick look. For a short label, `Tooltip` is enough; for a panel the user works in, use `Popover`.

It opens after 600 ms, under the name, and stays while the pointer is on the name or the card. The content is created only when the card opens, so data can load at that moment.

| Option | What it gives |
| --- | --- |
| Header | A picture, the name, a status `Badge`, one line of role or email |
| Rows | A few `Attribute` rows with facts and links |
| Action | One full-width button under the rows |
| `variant='agent'` on the title | The agent's name in pixel type |

## Anatomy

| Element | Description |
| --- | --- |
| `HoverCardTrigger` | Required. Wraps one element: the name the card opens from. |
| `HoverCardContent` | Required. The card. |
| `HoverCardHeader` | Required. The picture, the title, the badge and the description. |
| `HoverCardTitle` | Required. The name, on one line. |
| `HoverCardDescription` | Optional. The role or the email, on one line. |
| `HoverCardAction` | Optional. The one action, for example "View user". |

## Best practices

- Do: Use on a name where people read: a table, an attribute, a timeline, a history.
- Do: Keep the card a shortcut. The action leads where a click on the name leads, and every link in it also exists on that page.
- Do: Leave out a row that does not apply, and the action the viewer has no right to.
- Do: While data loads, keep the name and the row labels and put a `Skeleton` in place of the values.
- Don't: Use in a menu, a `Select` or a filter. Hovering a name there means choosing it.
- Don't: Use for a short label or a hint. Use `Tooltip` instead.
- Don't: Use for content with several actions or a form. Use `Popover` instead: it opens on a click and takes focus.
- Don't: Use for the details of any other object, such as a rule or an attack. Use `Drawer` instead.

## Content

- The status is a dotted secondary `Badge` with the product's own word: "Active", "Invited", "Working".
- The action names the destination: "View user", "View agent".

## Accessibility

HoverCard is an extra for pointer users. It opens on keyboard focus too, but focus never enters it, so nothing in it can be the only way to a fact or an action.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the name, which opens the card |
| [[Shift]] [[Tab]] | Moves focus away and closes the card |
| [[Esc]] | Closes the card |

### Focus

- Focus stays on the trigger. The links and the action inside the card cannot be reached with [[Tab]].
- Plain text needs `tabIndex={0}` to open the card from the keyboard. A link or a button already takes focus.
- The card does not open on touch.

### Screen readers

- The card is not announced when it opens and is not tied to the trigger. The page has to make sense without it.

### Your part

- Do: Make sure every fact and action in the card is also on the page the name leads to.
- Do: Pass a status as text in a `Badge`, not as a color alone.
- Don't: Put a form, a confirmation or the only copy of an action in the card.

## Related

- `Tooltip`: a short label on hover or focus.
- `Popover`: a panel on a click, with focus inside.
- `Avatar`: the picture and the name the card usually opens from.
- `Badge`: the status in the header.
