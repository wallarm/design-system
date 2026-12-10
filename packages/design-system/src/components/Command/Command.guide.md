---
examples: [Basic, EmptyRecents, SubList, ItemsAsLinks, DisabledItems, CloseOnSelectFalse, Scrollable]
---

## About

SearchModal is a command palette: a dialog with a search field on top and a list of results under it, opened from anywhere with [[Cmd]] [[K]] or [[Ctrl]] [[K]]. It is for jumping to a page, an object or an action across the whole product. For filtering one list in place, `SearchInput` is the right tool.

It is a shell, not a search engine. You get the query through `onQueryChange`, find the results yourself and render them as items. The query and the highlight reset every time it opens.

| Option | What it gives |
| --- | --- |
| `open` + `onOpenChange` | Control from your state. The keyboard shortcut needs both |
| `onQueryChange` | The text as the user types |
| `loading` on the input | A spinner in place of the search icon |
| `closeOnSelect={false}` on an item | The palette stays open after a pick, to go one level deeper |
| `asChild` on an item | The item becomes your own link |

## Anatomy

| Element | Description |
| --- | --- |
| `SearchModalTrigger` | Optional. Wraps your own button that opens the palette. |
| `SearchModalContent` | Required. The dialog itself, with the dimmed backdrop. |
| `SearchModalInput` | Required. The search field, with a clear button and an Esc key cap that closes. |
| `SearchModalBody` | Required. The scrolling list of results. |
| `SearchModalGroup` + `SearchModalGroupLabel` | Optional. A named cluster of items. |
| `SearchModalItem` | Required. One result: a button, or a link with `asChild`. |
| `SearchModalEmpty` | Optional. What shows when nothing matches. |
| `SearchModalFooter` | Optional. Key hints. With no children it shows the arrows and Enter. |

## Best practices

- Do: Use for one global search of the product: pages, objects, actions.
- Do: Control it with `open` and `onOpenChange`. Without them the trigger still works, but the shortcut does not.
- Do: Show something before the first keystroke: recent items or common destinations.
- Do: Render an item that goes to a page as a real link through `asChild`.
- Do: Group results by kind and keep groups short, so the list scans.
- Don't: Use for filtering a table or a list in place. Use `SearchInput` or `FilterInput` instead.
- Don't: Use for picking a value in a form. Use `Select` instead.

## Content

- The placeholder says what can be found: "Search APIs, hosts, rules".
- An item is the name of the thing, with its kind or path as secondary text. Actions start with a verb: "Create rule".
- The empty state repeats the query and suggests a next step: "No results for edge-01. Check the spelling or search by ID."

## Accessibility

SearchModal is a modal dialog operated from the search field: focus stays in the field while the arrows move a highlight through the results.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Cmd]] [[K]] or [[Ctrl]] [[K]] | Opens the palette, or closes it when open |
| [[↓]] [[↑]] | Move the highlight to the next or the previous item, wrapping at the ends |
| [[Enter]] | Picks the highlighted item |
| [[Esc]] | Closes the palette |
| [[Tab]] | Moves focus through the items |

### Focus

- Opening moves focus to the search field. Focus is kept inside the dialog while it is open.
- Typing moves the highlight back to the first item.
- Disabled items are skipped by the arrows.

### Screen readers

- The list is a listbox, the items are options, and the highlighted one is marked as selected.
- The clear button and the Esc key cap are named "Clear search" and "Close".
- The dialog has no title of its own, so its name comes from you.

### Your part

- Do: Put an `aria-label` on `SearchModalContent`: "Search".
- Do: Put an `aria-label` on `SearchModalInput`. A placeholder is not a name.
- Do: Give an icon-only trigger an `aria-label`, and show the shortcut next to it with `Kbd`.
- Don't: Bind [[Cmd]] [[K]] to anything else on the page. The palette listens for it on the whole document.

## Related

- `SearchInput`: a search field that filters one list in place.
- `FilterInput`: structured filtering of a table.
- `Kbd`: the key caps for the shortcut hint.
