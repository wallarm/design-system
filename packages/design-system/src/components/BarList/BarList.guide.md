---
examples: [Selectable, Colored, Percentage, TruncatedLabelsWithTooltip, DataVariants, PercentVariants, Loading]
---

## About

BarList is a ranked list where every row is a bar: top endpoints, status codes, tags, countries. The label and the value sit on top of the bar, so a short list is compared at a glance. For amounts on an axis, or several series a category, use `BarChart`.

You render one row for each item and tell the list what counts as 100% through `max`. The list does not sort, cut or sum: rows appear in the order you give them.

| Option | What it gives |
| --- | --- |
| `max` | The value at which a bar is full: the largest value, the total, or 100 for percent data |
| `value` on a row | The length of its bar, as a share of `max` |
| `onClick` on a row | A row that works as a button, for example to filter the page |
| `selected` on a row | The highlight of the picked row |
| `color` on a bar | A hue from the chart palette in place of the neutral gray |

## Anatomy

| Element | Description |
| --- | --- |
| `BarList` | Required. The list. Holds `max` for all rows. |
| `BarListItem` | Required. One row, with its `value`. |
| `BarListBar` | Optional. The fill behind the row's text. Without it the row is plain text. |
| `BarListLabel` | Optional. The name on the left. Cut with an ellipsis when it is too long. |
| `BarListValue` | Optional. The number on the right. |
| `BarListPercent` | Optional. The row's share of `max`, counted for you. Goes inside `BarListValue`. |
| `BarListSkeleton` | Optional. The loading view, in place of the whole list. |

## Best practices

- Do: Use for a top list of five to ten items of one kind, ranked by one number.
- Do: Sort the rows from largest to smallest before you render them.
- Do: Choose `max` by what the reader compares. The largest value compares rows with each other. The total shows each row's share of the whole.
- Do: Show `BarListSkeleton` while data loads and `ChartEmpty` when there are no rows.
- Don't: Use for values over time. Use `LineChart` or `ColumnChart` instead.
- Don't: Use for a long or sortable list with several columns. Use `Table` instead.
- Don't: Use for two or three shares of one whole. Use `PieChart` or `HorizontalBarStack` instead.
- Don't: Expect `selected` to fill the bar. It only highlights the row. To show a filtered row as full, count `max` from the rows that are left.

## Content

- A label is the item's own name: a path, a code, a tag.
- Format the value the way the rest of the page does: "1.2k", "340 ms".
- When labels are often cut, wrap the label in an `OverflowTooltip` so the full name can be read.

## Accessibility

A list with no click handlers is static text. A clickable row is a button in the tab order.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next clickable row |
| [[Enter]] or [[Space]] | Presses the row in focus |

### Focus

- Only rows with `onClick` take focus. They show the focus ring inside the row.

### Screen readers

- The bar is hidden. The label, the value and the percent are read as text.
- A clickable row is announced as a button, named by its text. The selected row is announced as current.
- `BarListSkeleton` marks the list as busy and announces the change when data arrives.

### Your part

- Do: Keep the value or the percent in every row. The bar alone tells a screen reader nothing.
- Do: Add an `aria-label` to a clickable row when its text does not say what the click does.
- Don't: Use bar color as the only sign of a row's meaning.

## Related

- `Chart`: the card the list sits in, with the title and the empty state.
- `BarChart`: bars on an axis, with several series a category.
- `PieChart`: shares of one whole.
- `Table`: a long list with columns and sorting.
