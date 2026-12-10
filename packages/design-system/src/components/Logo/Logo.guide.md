---
examples: [Types, Styles, Sizes]
---

## About

Logo is the Wallarm logo, ready to place: the icon, the wordmark, or both together. Use it instead of an image file, so the logo stays sharp at any size and follows the theme. For the mark of the AI assistant, use `WallyIcon`.

You set the height with `size`, and the width follows.

| Option | Values |
| --- | --- |
| Type | `full` (default), `icon`, `wordmark` |
| Color | `default` follows the theme, `white` for a surface that is always dark, `full-white` for one flat color |
| Size | `xs`, `sm`, `md`, `lg` (default), `xl`, `2xl`: 10px to 32px tall |

## Best practices

- Do: Use for the Wallarm brand in a header, a sign-in page, a footer.
- Do: Use `full` by default. Use `icon` where space is tight and `wordmark` where the icon is already near.
- Do: Pick `color` by the surface under the logo, not by taste. `default` already turns its wordmark white in the dark theme; `white` is for a surface that stays dark in both themes and keeps the icon in its brand color.
- Do: Use `full-white` only where the whole logo has to be one color.
- Don't: Use for the AI assistant. Use `WallyIcon` instead.
- Don't: Use as a general icon or a bullet. Use an icon from the icon set instead.
- Don't: Stretch, recolor or rebuild the logo. `type`, `color` and `size` are the only options.

## Accessibility

Logo is a picture with no name of its own and nothing to operate.

### Screen readers

- The logo is an SVG with no accessible name and no role, so by default it is not announced as an image.
- Extra attributes go to the SVG, so you can name it or hide it.

### Your part

- Do: Add `role='img'` and `aria-label='Wallarm'` where the logo is the only thing that names the product.
- Do: Add `aria-hidden` where the name is already in text next to it.
- Do: Give the link an `aria-label` such as "Wallarm home" when the logo is the whole link.
- Don't: Place the default style on a surface that is dark in the light theme, or the white ones on a light surface. The wordmark sinks into it.

## Related

- `WallyIcon`: the mark of the AI assistant.
- `SplashScreen`: shows the logo while the app starts.
- [Color](/foundations/color): the surfaces the logo styles are made for.
