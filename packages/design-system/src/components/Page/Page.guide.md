---
examples: [Basic, StickyHeader, WithDescriptionAndToolbar]
---

## About

Page is the frame of one page inside a product: a header with the title and the page's actions, then the content. Every page of the console starts with it, so titles, paddings and actions sit in the same place everywhere.

A page also tells the shell around it how it wants to be laid out, for example at full width or at a fixed height. With no shell around, it works on its own.

| Option | What it gives |
| --- | --- |
| `title` | The title of the browser tab |
| `fullSize` | Asks the host for the full width |
| `fixedHeight` | The page fills the height it is given and the content scrolls inside |
| `contained` | The page scrolls by itself. Needed for a sticky header |
| `sticky` on the header | The header stays in view while the content scrolls |

## Anatomy

| Element | Description |
| --- | --- |
| `PageHeader` | Required. The top row: the title on the left, the actions on the right. |
| `PageTitle` | Required. The name of the page, as the main heading. |
| `PageHeaderGroup` + `PageDescription` | Optional. One line of explanation under the title. |
| `PageActions` | Optional. The buttons of the page, pushed to the right edge. |
| `PageToolbar` | Optional. A row for search and filters between the header and the content. |
| `PageContent` | Required. The padded area that holds everything else and scrolls. |

## Best practices

- Do: Use one Page for every routed page of a product, inside `RemoteShellContent`.
- Do: Put the main action of the page in `PageActions`, as the one primary `Button`.
- Do: Put search and filters that act on the whole page in `PageToolbar`, not in the header.
- Do: Set `contained` together with `sticky`. Without its own scroll the header leaves with the content.
- Do: Use `fixedHeight` for a page that is one tall thing: a table, a map, an editor.
- Don't: Crowd the header with actions. Past one primary and two or three others, move the rest into a `DropdownMenu`.
- Don't: Nest a Page in a Page. A section inside a page is a `Heading` and a `Stack`.
- Don't: Use for the body of a `Drawer` or a `Dialog`. They bring their own header and footer.
- Don't: Use for a full-page error or an empty product. Use `UtilityPage` instead.

## Content

- The title is the name of the page as it stands in the menu: "API sessions". Sentence case, no period.
- A long title is cut with an ellipsis, so keep it to a few words.
- The description is one sentence on what the page is for.

## Accessibility

Page adds structure, not behavior: the title is the main heading and the rest are plain containers.

### Screen readers

- `PageTitle` is an `<h1>`. `PageDescription` is a paragraph.
- `title` sets the document title, which is the first thing announced after navigation.
- The header, the toolbar and the content are not landmarks.

### Your part

- Do: Keep one `PageTitle` a page, and start the headings in the content from the second level.
- Do: Set `title` on every page, so browser tabs and history can be told apart.
- Do: Give icon-only buttons in `PageActions` an `aria-label`.
- Don't: Put the only copy of important text in a truncated title.

## Related

- `RemoteShell`: the product frame a page sits in.
- `Heading`: section titles inside the content.
- `UtilityPage`: full-page errors and states.
- [Resource list page](/patterns/resource-list-page): a page with a toolbar and a table.
