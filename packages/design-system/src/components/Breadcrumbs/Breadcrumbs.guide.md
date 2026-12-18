---
examples: [WithIcons, WithInteractiveItems, Folded, WithTruncation, IconsOnly, LongBreadcrumbs]
---

## About

Breadcrumbs shows where a page sits in a hierarchy: each parent level is a link back up, and the last item is the page the user is on. It lives in the page header. It only goes up and down the hierarchy; moving between pages of the same level is the job of `Tabs`.

You list the items and nothing else. The root puts a chevron between them and marks the last one as the current page.

A trail wider than its container folds by itself: the middle levels move into a "…" menu until the rest fits, and come back when there is room. The first level and the current page always stay.

| Option | What it gives |
| --- | --- |
| `href` on an item | A link to that level |
| `onClick` on an item | A button, for a trail wired to a router |
| An icon inside an item | The type of the level, shown next to its name |
| `BreadcrumbsEllipsis` | A trail folded by hand, where you decide what the "…" does |
| `BreadcrumbsScopeSwitcher` | A level that can be switched from a menu, such as a tenant |

## Anatomy

| Element | Description |
| --- | --- |
| `Breadcrumbs` | Required. The trail. Adds the chevrons and marks the last item as current. |
| `BreadcrumbsItem` | Required. One level: a link with `href`, a button with `onClick`. |
| `BreadcrumbsEllipsis` | Optional. A "…" button you place to fold by hand. With one in the trail the root folds nothing itself. |
| `BreadcrumbsScopeSwitcher` | Optional. A level that opens a menu of sibling scopes, with a check on the current one. |
| `BreadcrumbsSeparator` | Optional. Placed by the root. Use it yourself only to render a trail by hand. |

## Best practices

- Do: Use on a page three or more levels deep, so the user sees the path and can jump to a parent.
- Do: Start at the top level and end on the current page. The last item is always treated as current.
- Do: Let a long trail fold by itself. Give it a container with a width of its own: a block, or a row shared with other items.
- Do: Keep labels short. A long label is not cut.
- Don't: Use to switch between sections of the same level. Use `Tabs` instead.
- Don't: Use for the steps of a flow. Use `Stepper` instead.
- Don't: Use in place of the main navigation. Breadcrumbs sit beside the `AppShell` sidebar and never replace it.
- Don't: Place chevrons between items yourself. The root adds them, so they would double.

### Show a trail only when there is one

A single level says nothing the page title does not say already.

```dodont
do: DeepTrail | Three levels: the user sees the path and can go back up.
dont: SingleLevel | One item is only the page name again, and takes a row of the header.
```

## Content

- Use the name of the page or the object as it appears elsewhere: "API sessions", not "Back to sessions".
- Sentence case, no period at the end.
- An icon supports the label. An icon alone works only for a level everyone knows, such as home.

## Accessibility

Breadcrumbs is a navigation landmark with an ordered list inside, built from native links and buttons.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next item |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] | Follows the link or runs the item's action |
| [[Space]] | Runs the action of an item that is a button |
| [[Enter]] on the "…" | Opens the menu of folded levels; [[↓]] [[↑]] move through it, [[Esc]] closes it |

### Focus

- Every item takes focus, the current page included. Keyboard focus draws a 3px ring around the item.
- The chevrons are skipped.

### Screen readers

- The trail is announced as navigation named "Breadcrumb". Pass `aria-label` to rename it.
- The last item carries `aria-current="page"`. The chevrons are hidden.
- The "…" is a button named "Show more breadcrumbs". The root's one opens a menu of the folded levels, each still a link or a button.

### Your part

- Do: Give an icon-only item an `aria-label` with the name of the level.
- Do: Put the current page last. The root marks the last child, whatever it is.
- Don't: Rely on the `href` of the last item. The current page is rendered as a button and does not navigate.
- Don't: Use an icon as the only difference between two levels with the same label.

## Related

- `Tabs`: for sections of the same level.
- `Stepper`: for the steps of a flow.
- `AppShell`: the frame whose header holds the trail.
- [App layout](/patterns/app-layout): where the header and its trail sit on a page.
