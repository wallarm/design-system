---
examples: [Basic, Loading, WithAside, WithTanStackRouter, LoginFlow]
---

## About

AppShell is the outermost frame of the platform: the top bar, the product rail on the left and the content surface that products mount into. There is one in an app, at the root, and it stays put while the content changes. A single product screen never renders it: a product renders `RemoteShell`.

It only places regions. What goes in the top bar and the rail is composed into the slots; the shell has no props for search, notifications or the account.

| Option | What it gives |
| --- | --- |
| `ambient` | The faint still texture behind the top bar and the rail. On by default; `false` leaves a flat fill |
| `AppShellAside` with `open` | A panel docked to the right of the content, for example the assistant |
| `reveal`, `expandFrom` | The entrance animation of the first load, after the splash screen |
| `onRevealed` | Called when the entrance has settled |

## Anatomy

| Element | Description |
| --- | --- |
| `AppShellHeader` | Required. The slot for the global top bar, across the full width. |
| `AppShellRail` | Required. The slot for the product rail, in the left column. |
| `AppShellRemote` | Required. The content surface: the rounded area that scrolls and holds the current product. |
| `AppShellAside` | Optional. A 480px panel to the right of the content. Place it after `AppShellRemote`. |

## Best practices

- Do: Render one AppShell at the root of the app and swap only what is inside `AppShellRemote`.
- Do: Put the current product in `AppShellRemote`, as a `RemoteShell` or, in a prototype, as page content directly.
- Do: Keep `AppShellAside` rendered while closed and drive it with `open`. Its content stays mounted, so a conversation survives a close and reopen.
- Do: Change the aside width with `--app-shell-aside-width` on the shell, not with a width class on the panel.
- Don't: Wrap a page or a product screen in AppShell. Use `RemoteShell` for a product and `Page` for a page.
- Don't: Use the rail for navigation inside a product. Use `RemoteShell` instead: it draws the product's own panel.
- Don't: Lay out the inside of a page with it. Use `Stack` or `Flex` instead.
- Don't: Set `reveal` or `expandFrom` on an ordinary screen. They are for the first load only.

## Accessibility

AppShell is layout: it adds landmarks and nothing to operate. The keyboard belongs to what you place in the slots.

### Focus

- A closed `AppShellAside` is hidden and inert, so [[Tab]] skips everything in it.
- Closing the aside while focus is inside drops focus to the document. Move focus first, for example back to the button that opened it.

### Screen readers

- `AppShellHeader` is a `<header>` and `AppShellAside` is an `<aside>`, so both are landmarks. The rail and the content surface are plain containers.
- The ambient texture is decoration and is hidden from screen readers.
- The aside slide is switched off under reduced motion.

### Your part

- Do: Give `AppShellAside` an `aria-label` that says what the panel is: "Assistant".
- Do: Return focus to the toggle when the aside closes.
- Do: Keep one `<main>` inside the content surface, in the product or the page.
- Do: Add a skip link to the content as the first focusable thing on the page. The shell does not render one.
- Don't: Mount an aside already open and expect a slide: it simply appears.

## Related

The boot reveal uses the `reveal` motion role (400ms). The docked aside uses
`sheet` (300ms), and NavRail width changes use `panel` (260ms). Rail labels stay
mounted and fade across collapse and expansion. Reduced motion skips boot and
layout movement while preserving the rail label fade.

- `RemoteShell`: the frame of one product inside the content surface.
- `Page`: the header and content of one page inside a product.
- `SplashScreen`: the loading screen that hands off to the entrance animation.
- [App layout](/patterns/app-layout): how the shell, the product frame and the page fit together.
