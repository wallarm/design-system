# Lab Breadcrumbs — API sketch

DS `Breadcrumbs` with the same API and look. `Breadcrumbs`, `BreadcrumbsItem`,
`BreadcrumbsSeparator` and `BreadcrumbsEllipsis` are the DS files, re-exported (a native `nav`,
links and buttons: no Ark, no state for a behaviors primitive to own). `BreadcrumbsScopeSwitcher`
is the DS file on the lab `DropdownMenu`. No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Breadcrumbs` | `nav aria-label="Breadcrumb"` > `ol` | navigation | — | the consumer's |
| `BreadcrumbsItem` | `a` (with `href`, not current) or `button` (`aria-current="page"` when last) | link / button | — | `--item` |
| `BreadcrumbsSeparator` | `li aria-hidden` | — | — | `--separator` |
| `BreadcrumbsEllipsis` | `button aria-label="Show more breadcrumbs"` | button | — | `--ellipsis` |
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
