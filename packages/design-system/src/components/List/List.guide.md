---
examples: [Ordered, WithDisc, WithIcons, Spacing]
---

## About

List is a plain vertical list of short items: a real `ul` or `ol` with its spacing and markers under control. Use it for a handful of points, steps or checks inside a page, a card or a dialog.

It has no markers by default. Bullets and numbers are turned on with `marker`, and an item can carry its own icon in place of a marker.

| Option | Values |
| --- | --- |
| Order | `unordered` (default), `ordered` |
| Marker | `none` (default), `disc`, `decimal` |
| Spacing | 0, 2, 4 (default), 8, 12, 16 or 24px between items |
| Content | text, or a `ListIcon` and text |

## Anatomy

| Element | Description |
| --- | --- |
| `ListItem` | Required. One item of the list. |
| `ListIcon` | Optional. An icon at the start of an item, in place of a marker. |

## Best practices

- Do: Use for a short group of parallel items: requirements, steps, results of a check.
- Do: Use `variant='ordered'` with `marker='decimal'` when the order matters, as in steps.
- Do: Use `ListIcon` when each item has a status of its own: passed, pending, failed.
- Do: Keep items short and alike in form.
- Don't: Use for items with several fields each. Use `Table` instead.
- Don't: Use for label and value pairs. Use `Attribute` instead.
- Don't: Use for events in the order they happened. Use `Timeline` instead.
- Don't: Use for items that open or expand. Use `Accordion` or `Tree` instead.

### Number only what has an order

Numbers promise a sequence. Use them for steps and nowhere else.

```dodont
do: NumberedSteps | The steps happen in this order, so they are numbered.
dont: NumberedFacts | These are unrelated facts. The numbers suggest an order that is not there.
```

## Content

- Start every item the same way: all with a verb, or all with a noun.
- Sentence case. No period after a fragment, a period after a full sentence.
- Do not end items with commas or "and".

## Accessibility

List is static: it renders a native list and takes no focus of its own.

### Screen readers

- The list is announced as a list with its number of items, with or without markers. `role='list'` is set so that hiding the markers does not remove the list semantics.
- An ordered list is an `ol`, so the position of each item is announced.
- `ListIcon` is a plain wrapper. What is announced depends on the icon inside it.

### Your part

- Do: Give a status icon a text equivalent in the item: "Failed check", not a red cross alone.
- Do: Use `variant='ordered'` whenever you show numbers, so the order is in the markup too.
- Don't: Tell items apart by icon color alone.
- Don't: Build a menu or a navigation out of `List`.

## Related

- `Table`: items with fields of their own.
- `Attribute`: label and value pairs of one object.
- `Timeline`: events in the order they happened.
- `Tree`: nested items that expand.
