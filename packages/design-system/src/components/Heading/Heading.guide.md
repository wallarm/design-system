---
examples: [Sizes, Weights, PolymorphicElements, AsChild, AsSpan]
---

## About

Heading is the text of a title: a page, a section, a card, a dialog. Everything that is not a title is `Text`.

Two props do separate jobs. `as` sets the level in the document outline, `h1` to `h6`. `size` sets how large it looks. A small heading can still be the `h2` the page needs.

| Option | Values |
| --- | --- |
| Level | `as`: `h1` (default) to `h6`, or `span` and `div` for a title that is not in the outline |
| Size | `sm` to `7xl`: 14px to 72px, `xl` (20px) by default |
| Weight | `light`, `regular`, `medium`, `bold` (default) |
| Color | the color around it by default; `primary`, `secondary`, and the `-alt` pair for dark surfaces |
| Modifiers | `align`, `truncate`, `lineClamp`, `grow` |

## Best practices

- Do: Use for every title: the page, a section, a card, a drawer.
- Do: Choose `as` by the structure and `size` by the look. Set both, each for its own reason.
- Do: Keep one `h1` a page, and go down one level at a time: `h1`, `h2`, `h3`.
- Do: Give a title inside a card or a dialog a lower level than the page title.
- Do: Build hierarchy with size steps. Weight is for emphasis inside one level.
- Don't: Use for body copy, labels or captions. Use `Text` instead.
- Don't: Pick a level to get a size. Use `size` instead: `h1` is `xl` by default at every level.
- Don't: Use for a large number or a metric. Use `Text` instead: a number is not a title.
- Don't: Style it with `className`. It is ignored; the props are the only options.

## Content

- Sentence case, no period at the end.
- Name what the section holds, in a few words: "Detected attacks", not "Here you can see the attacks".
- Keep a title on one line where you can. Use `truncate` or `lineClamp` where the place is tight.

## Accessibility

Heading renders a real heading element, so screen reader users can move through the page by its titles.

### Screen readers

- The level announced is the one in `as`. `size` changes nothing for a screen reader.
- With `as='span'` or `as='div'` the text is no longer a heading and leaves the outline.
- With `asChild` the element you pass sets the level.

### Your part

- Do: Check the outline of every page: one `h1`, no skipped levels.
- Do: Keep a visible heading on each section, so the page can be scanned by ear.
- Don't: Use `as='span'` on a title that is the real heading of its section.
- Don't: Use `secondary` for a title a reader needs to find. Dim text is harder to see.

## Related

- `Text`: body copy, labels and captions.
- `Link`: text that navigates.
- [Typography](/foundations/typography): the type scale and how hierarchy is built.
