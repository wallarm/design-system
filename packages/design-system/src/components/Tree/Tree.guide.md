---
examples: [Basic, Nested, WithIcons, WithIconsNested, Collapsible, CollapsibleWithActions]
---

## About

Tree draws a hierarchy: a vertical rail down the left and an indent for every level, around content of any kind. It shows structure and does nothing else: the steps of a process, the chain of an agent's work, a nested breakdown. For rows the user selects or works in, use `TreeView`.

An item has a header and, optionally, content under it. A deeper level is another `Tree` placed inside an item. Any item can be made collapsible on its own.

| Option | What it gives |
| --- | --- |
| `indent`, `gap` | The step of each level and the space between items, in pixels. Nested trees inherit both |
| `icon` on a header | An icon on the rail, for a status or a type |
| `action` on a header | A slot at the right end of the row |
| `collapsible` on an item | The header becomes a toggle with a chevron. Open by default |

## Anatomy

| Element | Description |
| --- | --- |
| `TreeItem` | Required. One node. Holds a header, content and a nested `Tree`. |
| `TreeItemHeader` | Required. The row of the node: the label, an optional icon and action. |
| `TreeItemContent` | Optional. The body under the header. It is the part that folds in a collapsible item. |

## Best practices

- Do: Use to show how things nest or follow each other, when the reader only reads.
- Do: Put an icon on the rail when every item has a status or a type. Use them on all items of a level or on none.
- Do: Make an item collapsible when its content is long and secondary.
- Do: Keep header icons at one size across the tree, so they line up on the rail.
- Don't: Use for rows that are selected, checked or disabled. Use `TreeView` instead.
- Don't: Use for sections of a page that open and close. Use `Accordion` instead.
- Don't: Use for events in time order with dates. Use `Timeline` instead.

## Content

- A header is one short line. Details go into the content under it.
- Write sibling headers in the same form: all nouns, or all past actions ("Searched logs", "Created rule").

## Accessibility

Tree is a visual structure made of plain containers. Only a collapsible header is interactive, and it is a native button.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to a collapsible header |
| [[Enter]] or [[Space]] | Opens or closes the item |

### Screen readers

- The rail and the indent are visual only. A screen reader reads the content in order, without levels.
- The label of a collapsible header is the name of its button.
- An icon passed to `icon` gets no name from the tree.

### Your part

- Do: Say in the header text what an icon shows, when the icon carries a status.
- Do: Give an icon-only control in the `action` slot an `aria-label`.
- Don't: Rely on depth alone to carry meaning. If the level matters, say it in the text.

## Related

- `TreeView`: a hierarchy the user expands, selects and navigates.
- `Accordion`: sections that open and close.
- `Timeline`: events in time order.
- `ChainOfThought`: the ready-made view of an agent's steps.
