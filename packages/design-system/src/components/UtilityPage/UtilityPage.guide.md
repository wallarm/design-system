---
examples: [Error403, Error500, Offline]
---

## About

UtilityPage is the whole-screen page for when the app itself cannot be shown: 404, 403, 500, offline, maintenance. It replaces the view and brings its own background, the `Logo` and a card with the message. When only a region is empty and the app still works, that is an `EmptyState`.

The layout is fixed. You supply three lines of text and the buttons that lead out.

| Option | What it gives |
| --- | --- |
| `title` | The large monospace line: an error code or one word, "404", "Offline" |
| `subtitle` | One short statement: "Page not found." |
| `description` | What it means and what to do next |
| children | The way out: one or two `Button`s, stacked full width |

## Best practices

- Do: Use when the whole screen is the state: a wrong address, no access, a server error, no connection.
- Do: Always give one primary `Button` that leads out: "Take me home", "Try again".
- Do: Add at most one secondary button, for example a link to the status page.
- Do: Render it in place of the app frame, not inside it. It fills the screen by itself.
- Don't: Use when one region came back empty or failed. Use `EmptyState` instead.
- Don't: Use for a notice while the app still works, such as planned maintenance. Use `Banner` instead.
- Don't: Use for an error tied to a form or a section. Use `Alert` instead.
- Don't: Rebuild the layout, move the logo or drop the background.

## Content

- `title` is a code or a single word. The sentence goes in `subtitle`.
- Reassure, do not blame. For a failure on our side, say so, and say that protection keeps running while the console does not.
- `description` ends with the next step: check the link, ask an admin, wait for the reconnect.
- Name a button by where it leads: "Take me home", not "OK".

## Accessibility

UtilityPage is static text with your buttons below it, so the keyboard and screen readers get the standard behavior of a page with a heading.

### Screen readers

- `title` is the `h1` of the page. `subtitle` and `description` are paragraphs right after it.
- The logo has no accessible name and is not announced as an image.
- The background is decoration and holds no content.

### Your part

- Do: Set the document title to match, for example "Page not found".
- Do: Write a `subtitle` that explains the code. "404" alone means nothing to many readers.
- Do: Keep the buttons real `Button`s, or links through `asChild` when they navigate.
- Don't: Leave the page without a way out.

## Related

- `EmptyState`: a region with nothing to show, inside a working app.
- `Banner`: a notice for the whole app while it still works.
- `Alert`: an error tied to a section or a form.
- `Button`: the way out of the page.
