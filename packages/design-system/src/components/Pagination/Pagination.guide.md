---
examples: [Simple, LinksOnly, WithPageSize, Sizes, Alignment, ManyPages, InTable]
---

## About

Pagination moves through the pages of one data set: previous, next, numbered pages and an optional rows-per-page picker. It sits under a `Table` or a grid of cards. It is the deliberate choice for a set where the user gains from knowing their place, such as "page 3 of 20"; for a long list that is simply scrolled, loading more on scroll is the default.

It is built from parts. Place only the ones you need, in the order you want. The numbers and the ellipsis between them are worked out for you from the total and the page size.

| Option | What it gives |
| --- | --- |
| `count` | The total number of items. Pages are counted from it. |
| `page`, `pageSize` | The current page and rows per page, when the app holds them |
| `size` | `medium` (default) or `small` for a dense table footer |
| `align` | The row on the `left` (default), `center` or `right` |
| `siblingCount`, `boundaryCount` | How many numbers stay visible around the current page and at the ends |

## Anatomy

| Element | Description |
| --- | --- |
| `Pagination` | Required. The row. Holds the page and the page size. |
| `PaginationList` | Optional. The numbered pages, with an ellipsis where numbers are skipped. |
| `PaginationPrevious` | Optional. The "Previous" button. Disabled on the first page. |
| `PaginationNext` | Optional. The "Next" button. Disabled on the last page. |
| `PaginationPageSize` | Optional. A "Rows per page" `Select` with the `options` you pass. |

## Best practices

- Do: Use for a bounded set where the user returns to a page, jumps to one, or picks how many rows to see.
- Do: Place it under the collection it pages: on the right in a table footer, centered under a standalone list.
- Do: Keep the page in the URL when the list can be shared or reloaded. Hold it with `page` and `onPageChange`.
- Do: Use `useClientPagination` when all rows are already loaded. It cuts the page for you and feeds the control.
- Don't: Use for a long list that keeps growing. Use the scroll loading of `Table` instead.
- Don't: Use to move between sections of a page. Use `Tabs` instead.
- Don't: Use for the steps of a flow. Use `Stepper` instead.
- Don't: Build the page numbers by hand. Tune `siblingCount` and `boundaryCount` instead.

### Page only what does not fit

A set that fits on one page needs no pager.

```dodont
do: SeveralPages | Fifty items, ten a page: the pager shows where the user is.
dont: OnePage | Eight items fit on one page, so both arrows are dead and the row is noise.
```

## Content

- Keep "Previous" and "Next". Change them only to translate.
- The control shows no "1 to 10 of 200" text. Add your own `Text` beside it when the total matters.

## Accessibility

Pagination is a navigation landmark made of native buttons, so it works from the keyboard as is.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next button: previous, each page, next |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] or [[Space]] | Goes to that page |

### Focus

- Keyboard focus draws a 3px ring around a page button.
- "Previous" on the first page and "Next" on the last are disabled and skipped by [[Tab]].

### Screen readers

- The row is announced as navigation named "Pagination". Pass `aria-label` to name what is paged: "Search results".
- Each number is named "page 3"; the last one is "last page, page 12". The current page carries `aria-current="page"`.
- The arrows are named "previous page" and "next page". The ellipsis is hidden.
- The page size picker takes its name from its label, "Rows per page" by default.

### Your part

- Do: Give each `Pagination` on a page its own `aria-label`, so two pagers can be told apart.
- Do: Move focus or scroll to the top of the list after a page change, so the user starts at the first row.
- Don't: Move the pager between pages of the set. The buttons should stay under the pointer.

## Related

- `Table`: the collection it most often pages, and the home of scroll loading.
- `Select`: what the page size picker is built on.
- `Tabs`: for moving between sections, not pages.
- [Entity table](/patterns/entity-table): a table with its toolbar and footer.
