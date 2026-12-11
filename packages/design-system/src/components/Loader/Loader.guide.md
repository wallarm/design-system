---
examples: [Types, Sizes, Colors, CircleBackground]
---

## About

Loader is a spinner for a short wait you cannot measure. It sits where the waiting happens: in a panel, a chart, a row. It is one of three loading indicators: `Skeleton` holds the shape of a page that is coming, and `Progress` shows how far a job has got.

It never shows a value. It spins until you remove it.

| Option | Values |
| --- | --- |
| Type | `circle` (default), `sonner` |
| Size | `sm`, `md`, `lg`, `xl` (default), `2xl`, `3xl`: 12px to 48px |
| Color | the text color around it by default; `primary`, `brand`, `danger`, `primary-alt` and `primary-alt-fixed` for dark surfaces |
| Track | `background={false}` drops the faint ring behind the circle |

## Best practices

- Do: Use for a wait of about one to five seconds, scoped to one thing: a panel refreshing, a chart fetching.
- Do: Place it where the content will appear, not in a corner of the page.
- Do: Show one spinner a region, in one type: `circle` or `sonner`. Several parts loading at once get one larger spinner or a `Skeleton`.
- Do: Match the size to the place: `sm` or `md` inside a row or a field, `xl` and up centered in a panel.
- Don't: Use for a page, list or table loading a layout you know. Use `Skeleton` instead.
- Don't: Use for a job you can measure or one that usually runs longer than about five seconds. Use `Progress` instead: a spinner that runs that long reads as frozen. A rare longer wait is fine.
- Don't: Show it for a wait under a second. A flash of spinner is noise.
- Don't: Put it in the same region as a `Skeleton`. Pick one.

### A button carries its own spinner

`Button` has a `loading` state that keeps its width and blocks a second click.

```dodont
do: ButtonLoading | The button itself shows that the action is running.
dont: LoaderBesideButton | A separate spinner leaves the button clickable and shifts the row.
```

## Accessibility

Loader is a bare animated picture: it has no label and announces nothing on its own.

### Screen readers

- The spinner is an SVG with no accessible name, so a screen reader user does not learn that something is loading unless you say so.
- Wrap it in an element with `role="status"` that also holds the words, for example a visually hidden "Loading attacks".

### Your part

- Do: Announce the wait in text from a `role="status"` element around the spinner.
- Do: Say what is loading: "Loading attacks", not "Loading".
- Don't: Rely on the spinner alone to say the page is busy.
- Don't: Leave it spinning after a failure. Replace it with the error.

## Related

- `Skeleton`: a page, list or table loading a known layout.
- `Progress`: a wait you can measure, or a long one.
- `Button`: has its own loading state.
