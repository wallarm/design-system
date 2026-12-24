---
examples: [Basic]
---

## About

RemoteShell is the frame of one product inside `AppShell`: the product's navigation panel on the left, breadcrumbs on top and the content area. `AppShell` is the level above: it switches between products, RemoteShell navigates inside one.

Everything is driven by one `config`. You describe the menu as data and the shell draws the panel, marks the active item and builds the breadcrumbs. The URL is the state: all three are matched from the current path.

| Option | What it gives |
| --- | --- |
| `config` | The product label, its menu items and optional header actions |
| `basePath` | A URL prefix removed before matching and added back when navigating |
| `pathname` + `onNavigate` | Hands the URL to your router, so links anywhere keep the menu in sync |
| `resizable` on the panel | A panel the user can drag wider or narrower |
| `isLoading` on the panel or the content | A skeleton menu, or a loader in place of the content |

Menu items come in four kinds: `link` is a destination, `section-header` is a heading over a cluster, `group` is a cluster that folds, and `drill` enters one entity (for example one data plane) with its own menu and a back row. `dividerAfter` on any item draws a line under it.

## Anatomy

| Element | Description |
| --- | --- |
| `RemoteShellPanel` | Required. The navigation panel, drawn from `config`. |
| `RemoteShellBreadcrumb` | Optional. The trail built from the URL. Children land after the trail. |
| `RemoteShellContent` | Required. The scrolling area that holds the page. |

## Best practices

- Do: Use one RemoteShell a product, inside `AppShellRemote`.
- Do: Start with plain `link` items. Add a `section-header` when a cluster has a name, a `group` when it is worth folding, a `drill` only when there is an entity to pick.
- Do: Pass `pathname` and `onNavigate` together when a router owns the URL. With `pathname` alone the menu stops following its own clicks.
- Do: Keep the menu shallow, two or three levels. The breadcrumbs and the back row carry the depth.
- Don't: Build the panel by hand from its inner parts. Describe it in `config`.
- Don't: Use for switching between products. That is the rail in `AppShell`.
- Don't: Lay out the page with it. Use `Page` inside `RemoteShellContent` instead.

## Content

- Name menu items with nouns, one or two words, in sentence case: "API sessions", "Settings".
- Name a section header after what its links share, not after a team.

## Accessibility

RemoteShell draws its navigation from links and buttons, so the panel and the breadcrumbs work from the keyboard with nothing to wire.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus into the panel, to the current item |
| [[↑]] [[↓]] | Move between menu items, wrapping at the ends |
| [[Home]] [[End]] | Go to the first or the last item |
| [[Enter]] | Opens the item in focus |
| [[←]] | Moves focus back to the product rail |

### Focus

- The menu is one tab stop: [[Tab]] lands on the current item and the arrows move from there.
- While the panel is loading it shows a skeleton with nothing to focus.

### Screen readers

- The panel is a landmark named "Product navigation" and the trail is a navigation landmark named "Breadcrumb".
- The current menu item is marked as the current page.
- Menu and breadcrumb names come from the `label` fields of `config`.

### Your part

- Do: Write labels that make sense out of context: "Edge nodes", not "Nodes".
- Do: Keep one `<h1>` in the content, for example a `PageTitle`.
- Don't: Leave a header action without a `label`. It is the only name of an icon-only button.

## Related

Drilling forward and back uses the `panel` motion role (260ms). The live navigation
tree stays mounted through completion, preserving its local state and keyboard focus.
The outgoing snapshot is inert; repeated drill actions are ignored until completion.
Reduced motion switches navigation immediately. Content fades in on pathname or
loading-state changes using `fade` timing (150ms), including under reduced motion;
there is no outgoing page animation.

- `AppShell`: the platform frame this mounts into.
- `Page`: the header and content of one page inside the content area.
- `Breadcrumbs`: the trail on its own, outside a product frame.
- [App layout](/patterns/app-layout): how the shell, the product frame and the page fit together.
