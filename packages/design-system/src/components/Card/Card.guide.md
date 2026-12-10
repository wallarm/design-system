---
examples: [Variants, VariousContent]
---

## About

Card holds one self-contained thing in a bordered block: a metric, an integration, a saved view. Cards are made to sit side by side in a grid, so the reader compares one object with its neighbors. When the same fields repeat down a long list, `Table` reads faster.

A card is a plain container until it gets a handler. Pass `onClick` and the whole card becomes the target: it takes focus and shows hover and pressed states, while a button or a link inside keeps its own click.

| Option | What it gives |
| --- | --- |
| `color='primary'` | The page surface. The default |
| `color='secondary'` | A tinted fill, for a card on a white surface |
| `onClick` | The whole card is clickable and focusable |
| `disabled` | A faded card that ignores the pointer |
| `asChild` | The card becomes the element you pass, for example a link |

## Anatomy

| Element | Description |
| --- | --- |
| `CardHeader` | Optional. The top row: the title on the left, a badge or a control on the right. |
| `CardTitle` | Optional. The name of the thing, with an optional `icon` before it. |
| `CardContent` | Optional. The body: text, fields, a snippet. |
| `CardFooter` | Optional. Actions at the bottom. One child sits on the right, several are spread apart. |

## Best practices

- Do: Use for one object a card: an integration, a cluster, a saved view.
- Do: Keep cards in one grid alike: the same parts in the same order, so they can be compared.
- Do: Make the whole card clickable when it opens the object, and keep footer buttons for other actions.
- Do: Use `secondary` when the card lies on a surface of the primary color.
- Don't: Use to split a page into sections or only to group content. Use `Heading` and spacing instead: a card is for an object, not for layout.
- Don't: Use for many records with the same fields. Use `Table` instead.
- Don't: Use for the label and value pairs of one object. Use `Attribute` instead.
- Don't: Put a card inside a card. Group with spacing or a `Separator`.

## Content

- The title is the name of the object, in sentence case, with no period.
- Keep the body to what tells this card from its neighbors.
- A footer button says what it does to this object: "Connect", "View rules".

## Accessibility

A card without a handler is a plain container with nothing to operate. A card with a handler takes keyboard focus, and the rest is the consumer's part.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to a card that has a handler, then to the controls inside it |

### Focus

- A card with a handler shows a 2px ring on keyboard focus.
- A disabled card leaves the tab order and gets `aria-disabled`.
- A click on a button, a link or a field inside the card does not fire the card's own `onClick`.

### Screen readers

- The card is a `div` with no role, so its content is read in order: title, body, footer.
- A clickable card is not announced as a button or a link on its own. Use `asChild` with a real link, or put a `Link` in the title.

### Your part

- Do: Render a card that opens a page through `asChild` with a link, so [[Enter]] works and the role is announced.
- Do: Give a card that runs an action a real `Button` in the footer for the same action.
- Do: Give icon-only controls inside the card an `aria-label`.
- Don't: Rely on `onClick` alone. The card does not answer [[Enter]] or [[Space]] by itself.

## Related

- `Table`: many records with the same fields, in rows.
- `Attribute`: the label and value pairs of one object.
- `Selection`: checkboxes and bulk actions over a grid of cards.
- `Heading`: a section of a page, with no frame.
