---
examples: [Sizes, Weights, Colors, Multiline, Italic, AsChild]
---

## About

Code is monospace text for values a machine reads: an ID, a hash, a path, a header value, a version. It is type only, with no background, no copy button and no highlighting. For a block of code to read or copy, use `CodeSnippet`.

It is the monospace sibling of `Text`: the same idea of size, weight and color, in Geist Mono.

| Option | Values |
| --- | --- |
| Size | `xs`, `s`, `m`, `l` (default): 10px to 16px |
| Weight | `light`, `regular` (default), `medium`, `bold` |
| Color | `primary` (default), `secondary`, `primary-alt` for dark surfaces, `destructive` |
| Modifiers | `italic`, `truncate`, `lineClamp` |
| Element | a paragraph by default; `asChild` puts the style on your own element |

## Best practices

- Do: Use for a literal value in the interface: a token, a path, a request ID, a version.
- Do: Match the size to the text around it, so the line does not grow.
- Do: Use `italic` for a placeholder the reader replaces, such as a name in a URL.
- Do: Use `truncate` or `lineClamp` where the value can be longer than its place.
- Don't: Use for a block of code, or for anything to copy or scan. Use `CodeSnippet` instead.
- Don't: Use for human words. Use `Text` instead.
- Don't: Use for a value that has its own component. Use `Ip`, `ParameterPath`, `HttpMethod` or `ResponseCode` instead.
- Don't: Use for a keyboard key. Use `Kbd` instead.

## Accessibility

Code is static text and is read like any other text.

### Screen readers

- It renders a paragraph, not a `<code>` element, so nothing tells a screen reader that the text is code.
- With `asChild` the style goes on the element you pass, and that element sets how it is announced.

### Your part

- Do: Pass a `<code>` through `asChild` when it matters that the fragment is code.
- Do: Pass a `<span>` through `asChild` to place a value inside a sentence. A paragraph cannot sit inside another paragraph.
- Do: Keep the full value reachable when it is cut, for example with `OverflowTooltip`.
- Don't: Use `destructive` as the only sign of an error. Say it in words.

## Related

- `CodeSnippet`: a block of code with highlighting and copy.
- `Text`: human words.
- `Kbd`: a keyboard key.
- [Typography](/foundations/typography): the type scale behind the sizes.
