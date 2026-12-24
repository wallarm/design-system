---
examples: [Sorting, RowSelection, MasterCellWithActions, MasterCellWithDrawer, LoadingState, EmptyCollection, NoResults, ColumnPinning, InfiniteScroll]
---

## About

Table is the grid for many records of one shape: endpoints, events, users, rules. People scan it by column, sort it, select rows and open one. For the fields of a single record use `Attribute`, and for objects that read better as tiles use a grid of `Card`.

You pass `data` and `columns`. Every feature is opt-in: a state prop and a handler. The full recipes are in the patterns under Related.

| Option | What it gives |
| --- | --- |
| `data`, `columns`, `getRowId` | The rows, the columns and a stable id for each row |
| `sorting`, `onSortingChange` | Sortable headers. `manualSorting` leaves the sort to the server |
| `rowSelection`, `onRowSelectionChange` | A checkbox column with shift-click ranges |
| `onMasterCellClick`, `activeRowId` | A click on the first cell opens the row, and that row stays highlighted |
| `isLoading` | Skeleton rows while data loads |
| `onEndReached` | Infinite scroll |

## Anatomy

| Element | Description |
| --- | --- |
| `Table` | Required. The grid with its header, rows and frame. |
| `TableActionBar` | Optional. The bar of bulk actions, shown while rows are selected. |
| `TableEmptyState` | Optional. What to show when there are no rows and nothing is loading. |
| `TableSettingsMenu` | Optional. A menu to show and hide columns. |

## Best practices

- Do: Use for many records with the same fields, to compare, sort and act on.
- Do: Put the name of the record in the first column, the master cell. Row actions live there too, through `meta.renderMenuAction`. Never add a column of actions.
- Do: Keep filtering above the grid, in a `FilterInput` or a `SearchInput`.
- Do: Render each value with its own component: `FormatDateTime`, `HttpMethod`, `ResponseCode`, `Ip`, `Badge`.
- Do: Let a long list scroll and load more. Add `Pagination` only when the page number is part of the task.
- Don't: Use for the fields of one record. Use `Attribute` instead.
- Don't: Build your own bar for selected rows. Use `TableActionBar` instead.
- Don't: Wrap the table in a border or shrink its rows. The frame and the density are fixed.

## Content

- A column header is a short noun in sentence case: "Last seen".
- An empty value is a dash, never "N/A" or 0.
- Numbers sit on the right, so digits line up. A number `sortType` does it on its own.
- Tell "nothing here yet" from "nothing matches the filter": the first offers to create, the second to clear the filter.

## Accessibility

Table renders real table markup, and its controls are buttons and checkboxes. There is no arrow-key movement between cells. The action bar has one Tab stop; use Left and Right arrows, Home and End to move between its actions.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves through the sort buttons, the resize handles, the checkboxes, the row menus and the controls in cells |
| [[Enter]] or [[Space]] on a sort button | Sorts by that column, then reverses the order |
| [[Space]] on a checkbox | Selects or clears the row |
| [[←]] [[→]] on a resize handle | Narrows or widens the column by 10px |
| [[Home]] [[End]] on a resize handle | Sets the column to its `minSize`, or to its `maxSize` when one is set |

### Focus

- The row menu shows on hover and when keyboard focus reaches it.
- A column resize handle is a tab stop, announced as a separator named "Resize <column> column".

### Screen readers

- The table is named by `aria-label` on `Table`.
- A sorted column reports its direction, and a selected row is reported as selected.
- The built-in buttons are named: "Sort column", "Expand row", "Table settings".
- The row checkboxes and the "select all" checkbox have no name of their own.
- The master cell opens the row on a mouse click only. It is not a tab stop.

### Your part

- Do: Give every table an `aria-label` that says what it lists: "API endpoints".
- Do: Put a real `Link` or `Button` in the master cell when the row opens, so the keyboard can open it too.
- Do: Give the row menu trigger an `aria-label` that names its row: "Actions for /api/login".
- Don't: Show a status by color alone. Use a `Badge` with text.

## Related

- [Entity table](/patterns/entity-table): the cells, the row menu and the bulk bar in one recipe.
- [Resource list page](/patterns/resource-list-page): the page around the table, with filters above it.
- `Attribute`: the fields of one record.
- `Pagination`: pages under the table, when a page number matters.
