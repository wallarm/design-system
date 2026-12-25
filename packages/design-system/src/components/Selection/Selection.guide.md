---
examples: [WithSelectAll, Grid, WithDisabled, RangeSelection, BulkActions, CompoundActionBar, InsideDrawer]
---

## About

Selection turns a set of cards, rows or list items into a collection the user can select from: a checkbox on each item, a range with a shift-click, and a bar of bulk actions that rises once something is selected. It is for collections outside a table. `Table` has its own checkbox column and its own action bar.

The selection is controlled: you pass the list, the selected ids and a handler. The ids come back in the order of the list, not in the order of the clicks.

| Option | What it gives |
| --- | --- |
| `items`, `getItemId` | The list and how to read an id from an item |
| `value`, `onChange` | The selected ids and the handler that receives the next ones |
| `disabled` on `SelectionItem` | An item that cannot be selected and is left out of "select all" and ranges |
| `placement` on `SelectionActionBar` | `floating` at the bottom of the window (default) or `absolute` inside a container |

## Anatomy

| Element | Description |
| --- | --- |
| `SelectionItem` | Required. Wraps one item and puts a checkbox before it. |
| `SelectionAll` | Optional. A header checkbox that selects or clears everything, with a mixed state in between. |
| `SelectionActionBar` | Optional. The bar with the count, "Select all", "Clear" and your action buttons. Shown only while something is selected. |

## Best practices

- Do: Use when the user acts on many items at once: delete, move, duplicate, export.
- Do: Put only actions on the selection in the bar, each with a text label.
- Do: Emphasize at most one action in the bar with `color='brand'`. The others are ghost buttons in `neutral-alt`.
- Do: Use `placement='absolute'` inside a `Drawer` or another bounded area, so the bar stays within it.
- Do: Clear the selection yourself after a bulk action, and when the list changes if old picks no longer apply. Ids missing from `items` are kept.
- Don't: Use for rows of a `Table`. Use its `onRowSelectionChange` and `TableActionBar` instead.
- Don't: Use for an action on one item. Put a `Button` or a `DropdownMenu` on the item instead.
- Don't: Put create, filter or sort controls in the bar. They belong in the page header or above the list.
- Don't: Color a bar action `destructive`. In the bar, delete is shown by its icon and label.

## Content

- A bar action is a verb with an icon: "Duplicate", "Delete", "Move".
- The count, "Select all" and "Clear" are built in. Do not repeat them in your own words.

## Accessibility

Selection is built from standard checkboxes and a toolbar, so it works from the keyboard. Naming the item checkboxes is still open: see below.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves between the checkboxes, then enters the bar once |
| [[←]] / [[→]], [[Home]] / [[End]] | Moves between actions in the bar |
| [[Space]] | Selects or clears the item in focus |
| [[Shift]] [[Space]] | Selects or clears the range from the last toggled item |

### Focus

- Each checkbox is a tab stop. A disabled item is skipped.
- The floating bar is rendered at the end of the page, so [[Tab]] reaches it after the rest of the content.

### Screen readers

- The bar is a toolbar named "Bulk actions". Change the name with `aria-label`.
- `SelectionAll` is a checkbox named "Select all" that reports the mixed state.
- An item checkbox has no name of its own: it sits next to the item, not around it.

### Your part

- Do: Give every bar action a text label, not an icon alone.
- Do: Say in the page what was done after a bulk action, for example with a `Toast`.
- Do: Keep the item's own name the first text after its checkbox, so the two are read together.
- Don't: Rely on the bar alone to tell how many items are selected when it is far from the list on a large screen.

## Related

- `Table`: rows with their own checkbox column and `TableActionBar`.
- `Checkbox`: one option or a small group in a form.
- `Card`: the usual item of a selectable grid.
- [Resource list page](/patterns/resource-list-page): where a selectable collection sits on a page.
