---
examples: [Shapes, Wrap, Transparent]
---

## About

Skeleton is a placeholder in the shape of content that has not loaded yet. It makes the wait feel shorter and keeps the page from jumping when the data lands. Use it for a page, a list, a card or a table whose layout you know. For one small wait in place, `Loader` is enough.

It is a single box, used in two ways: wrapped around the real content, or drawn alone at a size you set.

| Option | What it gives |
| --- | --- |
| children | Wrap mode: the box takes the exact size of the content inside it |
| `width` and `height` | A standalone box, in px or % |
| `loading` | `false` shows the content and removes the placeholder |
| `rounded` | The corner radius, `6` by default; `full` for an avatar or a dot |
| `transparent={false}` | Fills the box with a surface color under the shimmer; by default the surface behind shows through |

## Best practices

- Do: Use for the first load of a page, list, card or table whose layout is known.
- Do: Wrap the real content and switch `loading` when you can. The sizes then match by themselves.
- Do: Match the real layout: the same number of lines, the same heights, the same corners.
- Do: Set `rounded` to the shape of what is coming.
- Don't: Use for one small wait in place. Use `Loader` instead.
- Don't: Use for a job you can measure. Use `Progress` instead.
- Don't: Show a skeleton and a spinner in the same region. Pick one.
- Don't: Show it for a wait under a second, or for content whose shape you cannot predict.

### Draw the shape of the content

A placeholder that matches the content tells the reader what is coming, and nothing jumps on arrival.

```dodont
do: ContentShaped | An avatar and two lines: the row that is about to appear.
dont: OneBigBlock | One gray block says nothing about the content and jumps when it lands.
```

## Accessibility

Skeleton is decoration: it is hidden from screen readers and never takes focus.

### Screen readers

- The placeholder is `aria-hidden`, and in wrap mode the content inside it is invisible and cannot be clicked or focused until `loading` is `false`.
- Nothing is announced, so the loading message has to come from you.
- The shimmer stops for users who prefer reduced motion. The placeholder stays, still.

### Your part

- Do: Announce the wait from a `role="status"` element of your own, for example a visually hidden "Loading attacks".
- Do: Move from skeleton to content or to an error. Never leave it up after a failure.
- Don't: Put text a user needs inside a skeleton. It is hidden from everyone.

## Related

- `Loader`: one small wait in place.
- `Progress`: a wait you can measure, or a long one.
- `EmptyState`: what the region shows when the load brings nothing back.
