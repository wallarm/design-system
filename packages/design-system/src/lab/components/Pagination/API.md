# Lab Pagination — API sketch

DS `Pagination` on the behaviors `pagination` primitive (UI SDK's, with our page size and its
Zag reset; UI SDK `paginationRange`: R116, R117), styled with the DS classes (`components/Pagination/classes.ts`, imported; Ark-free).
The markup is DS's: a `nav`, a `ul` of `li`s (the kernel item part, `data-slot="pagination-list-item"`; a bare `li` in DS), page `button`s, an `aria-hidden` ellipsis
`div` with the `Ellipsis` icon, Previous/Next on the DS ghost `Button`, and the rows-per-page
control on the lab `Select`. No Ark/Zag type or import.

## Sketch

```tsx
<Pagination total={120} page={page} pageSize={pageSize} onPageChange={nextPage => setPage(nextPage)}>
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
| `PaginationList` | `ul` > one `li` per entry, the kernel item part (rest props, `ref`) | `pagination-list`; each `li` `pagination-list-item` | `{id}--list`; each `li` `{id}--list-item` | `PaginationList` (no consumer writes an `li`; DS renders a bare one) |
| `PaginationItem` | `button` | `pagination-item` | `{id}--item` | the kernel `link` slot, `{ as: 'button', slot: 'pagination-item' }` (`internal/parts.ts`) |
| `PaginationEllipsis` | `div aria-hidden` (no `index`) | `pagination-ellipsis` | `{id}--ellipsis` | the kernel `ellipsis` slot as a `div` |
| `PaginationPrevious` / `PaginationNext` | DS `Button` (`asChild`), natively disabled at an end (`internal/StepButton.tsx`) | `pagination-previous` / `-next` | `{id}--previous` / `--next` | the kernel `previous` / `next` slots |
| `PaginationPageSize` | `div` (`className`) > label, lab `Select`, `Separator`; rest props and `ref` on the combobox | `pagination-page-size` | `{id}--page-size`, on the Select | `usePaginationState` |

A part's own `data-testid` wins over the cascade (O6, not copied). Also exported: the lab-owned
`useClientPagination` and the types below. `usePaginationSizeContext` is not exported (API
conventions §12); the parts use it internally, and custom parts style by `data-*`.

## Props (`pagination-api`, spec §3.1, R137)

```ts
type PaginationPageChangeReason = PaginationReason;
  // 'item-press' | 'previous-press' | 'next-press' | 'first-press' | 'last-press' | 'page-size-reset' | 'imperative'
type PaginationPageSizeChangeReason = 'item-press' | 'imperative';
type PaginationPageChangeDetails = ChangeDetails<PaginationPageChangeReason> & { pageSize: number };
type PaginationPageSizeChangeDetails = ChangeDetails<PaginationPageSizeChangeReason>;
type PaginationSize = 'medium' | 'small';
type PaginationAlign = 'left' | 'center' | 'right';
type PaginationPage = { type: 'page'; value: number } | { type: 'ellipsis' };

interface PaginationProps
  extends Omit<ComponentProps<'nav'>, 'aria-label' | 'children' | 'className' | 'ref'>, TestableProps {
  total?: number;            // items, default 1; at least one page (O4). Was `count`.
  page?: number;             // controlled, 1-based; past the end it reads as the last (O5)
  defaultPage?: number;      // 1
  pageSize?: number;
  defaultPageSize?: number;  // 10
  siblingCount?: number;     // 1 → kernel `siblings`
  boundaryCount?: number;    // 1 → kernel `boundaries`
  onPageChange?: (page: number, details: PaginationPageChangeDetails) => void;
  onPageSizeChange?: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
  size?: PaginationSize;     // 'medium'
  align?: PaginationAlign;   // 'left'
  'aria-label'?: string;     // 'Pagination'
  className?: string; children?: ReactNode; ref?: Ref<HTMLElement>;
}
```

- **Callbacks.** Never on mount; both run before the change. `details` is the kernel object as is, so `details.cancel()` vetoes an uncontrolled change; a
  controlled parent simply does not set it. `onPageChange` reasons: a page click `item-press`,
  the steps `previous-press` / `next-press`, a composed `PaginationFirst` / `PaginationLast` `first-press` / `last-press`, and `page-size-reset` after a page size commit that
  left the page out of range (one render stale, O5). `cancel()` on a reset leaves the
  out-of-range page, which reads as the last. `onPageSizeChange` reports `item-press` plus the Select's `event` (the
  Select's own reasons are not passed on). An agent's `setPage` / `setPageSize` sends `imperative`.
- **`PaginationPageSize`.** `options`, `label?` (`'Rows per page'`, also the combobox name unless
  `aria-label` is passed), `className?` (wrapper), `data-testid?` (the Select), plus the
  combobox's button props minus `children` / `className` / `color` / `value` / `defaultValue` /
  `onChange`, and `ref`. `color` is left out too: the legacy HTML attribute clashes with the
  SelectButton `color` variant.
- **`PaginationList`** adds the `ul`'s props (`Omit<HTMLAttributes<HTMLUListElement>, 'children'>`).
- **`useClientPagination<T>(data, initialPageSize = 10)`** returns `{ total, page, pageSize,
  pageData, onPageChange(page, details), onPageSizeChange(pageSize, details) }`; the page is
  `min(requested, max(1, ceil(total / pageSize)))` and a size change resets it to 1.
  `<Pagination {...pagination} />` works as before.

## Migration from `components/Pagination`

One migrator entry, `pagination-api`; rows in `../MIGRATION.md`.

| # | DS | Lab |
| --- | --- | --- |
| 1 | `count={n}` | `total={n}` |
| 2 | `onPageChange={d => f(d.page)}` | `onPageChange={nextPage => f(nextPage)}` |
| 3 | `onPageSizeChange={({ pageSize }) => …}` | `onPageSizeChange={pageSize => …}` |
| 4 | details carry `page` / `pageSize` | neither carries the value; `reason`, `event`, `cancel()`, `canceled`; new `…Reason` types |
| 5 | `type`, `getPageUrl` | gone (O1): they never worked |
| 6 | `<PaginationEllipsis index={i} />` | `<PaginationEllipsis />` |
| 7 | `usePaginationSizeContext` | not exported |
| 8 | `useClientPagination` returns `count`, `(details) =>` handlers | `total`, `(value, details)` handlers |
| 9 | root `id` (eaten as the Zag scope) | lands on the `nav` as given (O7) |

Not breaking: the root takes all `nav` props, a part's own `data-testid` wins (O6), and
`PaginationList` / `PaginationPageSize` forward rest props and `ref`.

## Oracle bugs and quirks

- **O1 `type='link'` (not copied, R118).** Ark keeps page `button`s with an inert `href`, and
  Previous/Next lose `disabled` and `type=button`. The props are left out; real `<a href>` links
  from UI SDK `getHref` come later, on request.
- **O2 fixed step labels (copied, R119).** Previous/Next are named "previous page"/"next page"
  whatever their children say, so a custom label such as "Go back" fails WCAG 2.5.3 label-in-name.
  A consumer `aria-label` on the part still wins. Follow-up: UI SDK's unnamed steps.
- **O3 focus drops to the body (copied, R119).** Previous/Next are natively `disabled` at the ends,
  so a step that disables itself under the keyboard (Enter on Next onto the last page) loses focus.
  The kernel's steps now stay focusable (`aria-disabled`, UI SDK); the lab keeps Ark's native
  `disabled` by its own choice (`internal/StepButton.tsx`), for parity.
- **O4 0 pages (no longer copied).** Ark gives `total=0` no pages (an empty list); the kernel
  (UI SDK) always has one, so the lab shows page 1 with both steps disabled.
- **O5 no re-validation on a total change (copied, R117).** The page size watch resets an
  out-of-range page to 1 after the commit that changed the page size (never on mount; one render
  shows the stale page). A `total` change does not reset the page. Display is no longer copied: Ark
  marks no page current past the end, the kernel (UI SDK) reads it as the last page.
- **O6 dropped part test ids (not copied, R120).** DS Item, Ellipsis, Previous, Next and List
  overwrite a consumer `data-testid`; the lab keeps it.
- **O7 root `id` and untyped root props (not copied, R120).** Ark eats `id` as the Zag scope and
  `PaginationProps` rejects `data-*`; the lab root takes `ComponentProps<'nav'>`.

## No keyboard model

Every button is a native tab stop (Enter and Space activate it); no roving focus, no timers. There
is no APG pattern for pagination, so no `checkPattern`: unit tests and the probe pin the landmark,
the list, `aria-current` and the labels.
