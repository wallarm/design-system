---
examples: [Types, Sizes, Weight, Icons]
---

## About

Link takes the user somewhere: another page, a section, an external site, a file. It is a styled `<a>`, in running text or on its own. The test against `Button` is simple: if a click changes where you are, it is a link; if it does something in place, it is a button.

The underline is automatic: none at rest, shown on hover and while pressed. With `asChild` the styling goes onto your router's link.

| Option | Values |
| --- | --- |
| Type | `default`, `muted`, `alt` for dark surfaces, `table` for the title of a row in a `Table` |
| Size | `xs`, `sm`, `md`, `lg` (default), `xl`, each matched to a text size |
| Weight | `regular` (default), `medium` |
| States | hover, pressed, disabled |
| Content | text, an icon on either side |

## Best practices

- Do: Use for anything that navigates: a page, a section, an external site, a download.
- Do: Match the size and weight to the text around it. The default is `lg`, so a link in smaller text needs its size set.
- Do: Add a trailing icon as a cue: the external-link icon for a new tab, an arrow for "go further".
- Do: Open a new tab only when the link leaves the product or would lose the reader's work. Then set `target='_blank'` together with `rel='noopener noreferrer'`.
- Do: Use `type='table'` only for the title of a row: it reads as plain text and turns into a link on hover.
- Don't: Use for an action that changes something: save, delete, open a dialog. Use `Button` instead, `ghost` when it should stay quiet.
- Don't: Use a link with a click handler and no destination. That is a `Button`.
- Don't: Use when a link has to look like a button. Use `Button` with `asChild` around the link instead.
- Don't: Disable a link. Show plain `Text` instead, or say why the page is not available.

## Content

- Sentence case, no period at the end of a standalone link.
- Link a few words, not the whole sentence.
- Lead with the words that matter: name the page for information, start with a verb for a task.

### Say where the link goes

The text of a link has to make sense when read on its own.

```dodont
do: DescriptiveLink | The link names its destination, so it works out of context.
dont: ClickHereLink | "Click here" says nothing in a list of links and hides where it leads.
```

## Accessibility

Link is a native `<a>`, so it is reached and followed from the keyboard and announced as a link with nothing to wire.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the link |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] | Follows the link |

### Focus

- A link with an `href` is in the tab order like any anchor.
- A disabled link leaves the tab order and is marked `aria-disabled`.

### Screen readers

- The text is the accessible name. Screen reader users often browse a list of links alone, which is why "Click here" fails.
- An icon inside the link adds nothing to the name.
- With `asChild` the link becomes the element you pass and is announced as that element.

### Your part

- Do: Give every link a real `href`. Without one it is not announced as a link.
- Do: Say in the name that a link opens a new tab, in the text or with an `aria-label`.
- Do: Give an icon-only link an `aria-label`.
- Don't: Use the same text for two links that lead to different places.

## Related

- `Button`: for an action on the page.
- `Text`: the running text a link usually sits in.
- `Breadcrumbs`: links up the hierarchy of a page.
- [Typography](/foundations/typography): the text sizes the link sizes follow.
