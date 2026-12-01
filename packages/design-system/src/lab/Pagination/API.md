# Lab Pagination — API sketch

DS `Pagination` on the behaviors `pagination` primitive (Zag semantics, UI SDK `paginationRange`:
R116, R117), styled with the DS classes (`components/Pagination/classes.ts`, imported; Ark-free).
The markup is DS's: a `nav`, a `ul` of plain `li`s, page `button`s, an `aria-hidden` ellipsis
`div` with the `Ellipsis` icon, Previous/Next on the DS ghost `Button`, and the rows-per-page
control on the lab `Select`. No Ark/Zag type or import.

## Sketch

```tsx
<Pagination count={120} page={page} pageSize={pageSize} onPageChange={({ page }) => setPage(page)}>
  <PaginationPageSize options={[10, 25, 50]} />
  <PaginationPrevious />
  <PaginationList />            {/* or (entry, index) => ReactNode per entry */}
  <PaginationNext />
</Pagination>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `Pagination` | `nav` (rest props, `ref`) | `pagination` | the consumer's | `PaginationRoot` |
| `PaginationList` | `ul` > plain `li` per entry | `pagination-list` | `{id}--list` | `PaginationList` |
| `PaginationItem` | `button` | `pagination-item` | `{id}--item` | `PaginationItem` |
| `PaginationEllipsis` | `div aria-hidden` | `pagination-ellipsis` | `{id}--ellipsis` | `PaginationEllipsis` |
| `PaginationPrevious` / `PaginationNext` | DS `Button` (`asChild`) | `pagination-previous` / `-next` | `{id}--previous` / `--next` | `PaginationPrevious` / `PaginationNext` |
| `PaginationPageSize` | `div` > label, lab `Select`, `Separator` | `pagination-page-size` | `{id}--page-size`, on the Select | `usePaginationState` |

A part's own `data-testid` wins over the cascade (O6, not copied). Also exported, unchanged from
the DS files: `usePaginationSizeContext`, `useClientPagination` and the types `PaginationAlign`,
`PaginationPage`, `PaginationSize`.

## Props (R115)

The DS props, with `count` → the primitive's `total`, `siblingCount` → `siblings`,
`boundaryCount` → `boundaries`, plus the `nav`'s own props (`id`, `data-*`, `aria-*` land on it,
R120). Defaults as DS: `page` 1, `pageSize` 10, siblings and boundaries 1, `size` `medium`,
`align` `left`, `aria-label` `Pagination`.

```ts
onPageChange?(details: { page: number; pageSize: number; reason: PaginationReason }): void;
onPageSizeChange?(details: { pageSize: number; reason: PaginationReason }): void;
// PaginationReason: 'item-press' | 'previous-press' | 'next-press' | 'page-size-reset' | 'imperative'
```

A handler typed with the DS details (`{ page, pageSize }`, `{ pageSize }`) still fits.

## Migration from `components/Pagination`

| DS | Lab |
| --- | --- |
| `import { … } from '…/components/Pagination'` | the same names from the lab `Pagination` |
| `type='link'`, `getPageUrl` | gone (O1): no consumer, and they never worked |
| `onPageChange` / `onPageSizeChange` | unchanged; the details gain `reason` |
| root `id` (eaten as the Zag scope) | lands on the `nav` as given (O7) |

Everything else is an import change.

## Oracle bugs and quirks

- **O1 `type='link'` (not copied, R118).** Ark keeps page `button`s with an inert `href`, and
  Previous/Next lose `disabled` and `type=button`. The props are left out; real `<a href>` links
  from UI SDK `getHref` come later, on request.
- **O2 fixed step labels (copied, R119).** Previous/Next are named "previous page"/"next page"
  whatever their children say, so a custom label such as "Go back" fails WCAG 2.5.3 label-in-name.
  A consumer `aria-label` on the part still wins. Follow-up: UI SDK's unnamed steps.
- **O3 focus drops to the body (copied, R119).** Previous/Next are natively `disabled` at the ends,
  so a step that disables itself under the keyboard (Enter on Next onto the last page) loses focus.
  Follow-up: UI SDK `keepFocus` with `aria-disabled` steps that stay focusable.
- **O4 0 pages (copied, R117).** `count=0` gives `ceil(0 / pageSize) = 0` pages: an empty list,
  both steps disabled.
- **O5 no re-validation on a count change (copied, R117).** The page size watch resets an
  out-of-range page to 1 after the commit that changed the page size (never on mount; one render
  shows the stale page). A `count` change does not reset the page; the page is never clamped for
  display (no current item, Previous enabled).
- **O6 dropped part test ids (not copied, R120).** DS Item, Ellipsis, Previous, Next and List
  overwrite a consumer `data-testid`; the lab keeps it.
- **O7 root `id` and untyped root props (not copied, R120).** Ark eats `id` as the Zag scope and
  `PaginationProps` rejects `data-*`; the lab root takes `ComponentProps<'nav'>`.

## No keyboard model

Every button is a native tab stop (Enter and Space activate it); no roving focus, no timers. There
is no APG pattern for pagination, so no `checkPattern`: unit tests and the probe pin the landmark,
the list, `aria-current` and the labels.
