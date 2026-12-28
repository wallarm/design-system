# Lab Breadcrumbs — API sketch

Both implementations share the trail layout, `BreadcrumbsItem`, `BreadcrumbsSeparator` and
`BreadcrumbsEllipsis`. The lab uses its own `DropdownMenu` for the folded levels and
`BreadcrumbsScopeSwitcher`. When the trail is too wide, its middle levels move into the menu
in trail order. Each keeps its link or button, ref, accessible name and consumer attributes.
Supply a `BreadcrumbsEllipsis` to handle folding manually.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Breadcrumbs` | `nav aria-label="Breadcrumb"` > `ol` | navigation | — | the consumer's |
| `BreadcrumbsItem` | `a` (with `href`, not current) or `button` (`aria-current="page"` when last) | link / button | — | `--item` |
| `BreadcrumbsSeparator` | `li aria-hidden` | — | — | `--separator` |
| `BreadcrumbsEllipsis` | `button aria-label="Show more breadcrumbs"` | button | — | `--ellipsis` |
| Automatic fold | `li` with a button opening a menu of hidden levels | button, `aria-haspopup="menu"` | `breadcrumbs-fold` | `--ellipsis`, menu entries use `--item` |
| `BreadcrumbsScopeSwitcher` | `button`, the lab `DropdownMenuTrigger asChild` child; the menu the lab `DropdownMenuContent` | button, `aria-haspopup="menu"` | `breadcrumbs-scope-switcher` | `--scope-switcher` |

## Props

The DS's, unchanged. `BreadcrumbsScopeSwitcher`: `value`, `items: ScopeSwitcherItem[]`
(`id`, `label`, `description?`, `href`), `onSelect(item)`, `children`, `className`, `ref`;
`isCurrent` is set by the root, as for an item.

## Differences from DS

| DS | Lab |
| --- | --- |
| The scope switcher sets `aria-haspopup="dialog"` on its button, and Ark's `asChild` lets it win over the trigger's `menu` | `aria-haspopup="menu"` (the kernel's, which the child can't override): the popup is a `menu` |
| Ark markup on the switcher (`data-scope` / `data-part`, `dir`, `data-uid`, `data-controls`, `menu:…` id) | the kernel's (`…-trigger` id); `data-slot` kept as `breadcrumbs-scope-switcher` (OwnSlot) |

The menu's own behavior is the lab DropdownMenu's (`dropdown-menu-api` in `../MIGRATION.md`). The
rows are `breadcrumbs-api` in `../MIGRATION.md`.
