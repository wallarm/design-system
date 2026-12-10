---
examples: [Collapsed, CollapseFromStart, MinVisibleItems, WithHeader, HiddenOnly, CoverPlacement, ResizableContainer]
---

## About

OverflowList lays a set of items out in one row and folds the ones that do not fit into a "+N more" chip. It is made for tags, roles and labels in a table cell or a header, where the width changes and a second line is not allowed. When the thing that does not fit is one run of text, use `OverflowTooltip`.

You give it `items` and a function that draws one item. It measures the row, keeps what fits and re-measures whenever the container changes width. The chip opens a popover with every item.

| Option | What it gives |
| --- | --- |
| `itemRenderer` | How one item is drawn, usually a `Tag` |
| `collapseFrom` | Which side folds first: `end` (default) or `start` |
| `minVisibleItems` | Items that stay in the row however narrow it gets |
| `overflowRenderer` | Your own overflow control, built from the `OverflowListMore` parts |
| `onOverflow` | A callback with the hidden items |

## Anatomy

The default chip and popover need no parts. Compose them only to change something.

| Element | Description |
| --- | --- |
| `OverflowListMore` | Optional. The overflow control: the chip and its popover. `placement='cover'` opens the popover over the row. |
| `OverflowListMoreTrigger` | Optional. The chip. Reads "+N more" unless you pass other content. |
| `OverflowListMoreContent` | Optional. The popover. |
| `OverflowListMoreHeader` | Optional. A caption above the items in the popover. |
| `OverflowListMoreItems` | Optional. The items in the popover: all of them, or only the hidden ones with `show='hidden'`. |
| `OverflowListMoreCount` | Optional. The number of hidden items, or of all items with `of='total'`. |

## Best practices

- Do: Use for a set of short items in one row of unknown width: tags, groups, roles.
- Do: Put the most important items first. The end of the row folds first.
- Do: Use `collapseFrom='start'` for a path or a history, where the latest items matter.
- Do: Keep the `items` array stable between renders. Measurements are cached by it.
- Do: Set the gap between items with a class on the list, such as `gap-4`.
- Don't: Use for one long text. Use `OverflowTooltip` instead.
- Don't: Use where every item must be seen at once. Let the items wrap in a `Flex` instead.
- Don't: Build your own "+3" counter in a table cell.

### Fold what does not fit

A row that is cut off hides items without saying so. The chip says how many are hidden and opens them.

```dodont
do: FoldedTags | The chip counts the hidden tags and opens the full list.
dont: ClippedTags | The row is cut mid-tag, and nothing says that more tags exist.
```

## Content

- Keep items short: one or two words each.
- The default chip text is "+N more". Change it only to localize.
- A header in the popover names the set and its size: "Tags: 9".

## Accessibility

The overflow chip is a real button that opens a popover, so the hidden items can be reached from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the chip |
| [[Enter]] or [[Space]] | Opens the popover with the items |
| [[Esc]] | Closes the popover |

### Focus

- The chip is the only stop the list adds. Items take focus only if they are interactive themselves.

### Screen readers

- The chip is announced as a button with its text, "+7 more" by default.
- By default the popover repeats every item, the visible ones first, so the full set is read in one place.

### Your part

- Do: Keep a count in a custom chip, so its name says how many items are hidden.
- Do: Give an icon-only custom trigger an `aria-label`.
- Don't: Hide the overflow with a custom renderer that shows nothing. The hidden items then cannot be reached.

## Related

- `OverflowTooltip`: one text that does not fit its line.
- `Tag`: the usual item of the list.
- `Popover`: what the chip opens.
- [Entity table](/patterns/entity-table): tags and roles in a table cell.
