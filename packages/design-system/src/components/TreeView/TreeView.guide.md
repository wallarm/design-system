---
examples: [Basic, Nested, Selectable, WithCheckboxes, WithInlineBadge, WithTrailingContent, Disabled, WithHeaderAndSearch]
---

## About

TreeView is a hierarchy the user works in: rows that expand, collapse, get selected and can be disabled. It fits a file tree, a set of nested resources, the structure of an API. To only show nesting, with nothing to click, use `Tree`.

A row is whatever you put in a `TreeViewItem`: an icon, text, a badge, a checkbox. Items placed inside an item become its subtree, and that is what makes the parent a branch. Branches start closed.

| Option | What it gives |
| --- | --- |
| `selectable` | A click on a row selects it. One row at a time |
| `multiSelect` | More than one row can be selected |
| `selectedIds` + `onSelectionChange` | Selection kept in your state |
| `defaultOpen`, `open` on an item | A branch that starts open, or is opened from your state |
| `expandable` on an item | A toggle on a row whose children are not loaded yet |
| `disabled` on an item | A dimmed row that does nothing |

## Anatomy

| Element | Description |
| --- | --- |
| `TreeViewItem` | Required. One row and, when it holds nested items, its subtree. Needs an `id` to be selectable. |

## Best practices

- Do: Use for a hierarchy the user browses, expands and picks from.
- Do: Give every row an `id` in a selectable tree. A row without one cannot be selected.
- Do: Put an icon first in the row to say what kind of thing it is: a folder, a file. Use icons on every row or on none.
- Do: Put counts and tags after the label. They land at the right edge on their own.
- Do: Stop the click on a `Checkbox` inside a row from reaching the row. The tree has no checkbox logic: the checked set is yours.
- Don't: Use to show a static structure. Use `Tree` instead.
- Don't: Use for flat rows with columns. Use `Table` instead.
- Don't: Use for a list with one level, or for sections of a page that fold. Use `List` or `Accordion` instead.
- Don't: Use for the main navigation of a product. That is drawn by `RemoteShell`.

### Open the path to the current row

Branches start closed. Open the ones that lead to the selected row with `defaultOpen`.

```dodont
do: PathOpen | The branch is open, so the selected file is in view.
dont: PathClosed | Everything is closed. The selection exists but nobody can see it.
```

## Content

- A label is a name, not a sentence. A long one is cut with an ellipsis, so put the distinct part first.
- When a search leaves nothing, the tree shows "No results" on its own.

## Accessibility

TreeView exposes a tree to screen readers and every active row can be reached and operated from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next active row |
| [[Enter]] or [[Space]] | Selects the row in a selectable tree. Otherwise opens or closes the branch |
| [[→]] | Opens a closed branch |
| [[←]] | Closes an open branch |

### Focus

- Each active row is a tab stop. Rows inside a closed branch are skipped.
- A disabled row cannot be focused. A leaf in a tree that is not selectable has no action, so it is skipped too.

### Screen readers

- The container is a tree and each row a tree item. A branch says whether it is expanded, a row in a selectable tree whether it is selected, a disabled row that it is disabled.
- A row is named by the text inside it.
- The rails are hidden from screen readers.

### Your part

- Do: Give the tree an `aria-label` that says what it lists: "Project files".
- Do: Show selection in more than the row tint when it drives another panel, for example by repeating the name there.
- Don't: Put several buttons inside a row. Each adds a tab stop to every row.

## Related

- `Tree`: the same look for a structure that is only read.
- `Checkbox`: a tick inside a row, with the state kept by you.
- `SearchInput`: a search over the tree, placed above it.
- `Table`: flat rows with columns.
