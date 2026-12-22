---
examples: [Sizes, Weights, Colors, AsSpan, AsChild]
---

## About

Text is the text of the interface that is not a title: body copy, labels, captions, metadata. It gives a run of words the system font, a step of the type scale and a color token. Titles are `Heading`.

It renders a paragraph. `as` swaps the element, for example `as='span'` inside a sentence. `asChild` puts the same style on an element or component you pass, and `inline` lets it sit inside a line.

| Option | Values |
| --- | --- |
| Element | `as`: `p` (default), `span`, `div`, `label` or any other tag; `asChild` for your own element |
| Size | `xs` (12px), `sm` and `md` (14px), `lg` (default, 16px), `xl` (18px) |
| Weight | `light`, `regular` (default), `medium`, `bold` |
| Color | the color around it by default; `primary`, `secondary`, `danger`, and the `-alt` set for dark surfaces |
| Overflow | `truncate` for one line, `lineClamp` for several |
| Layout | `inline`, `align`, `grow`, `lineHeight` |
| Other | `decoration='dashed'` for a dashed underline, `textTransform` |

## Best practices

- Do: Use for any words that are not a title, instead of a bare paragraph or span.
- Do: Step down in color to make text quieter: `secondary` for supporting text. A caption may step down in size as well.
- Do: Use weight for emphasis inside a level: `medium` for a label or a key term.
- Do: Choose size by density: a dense table or a caption steps down.
- Don't: Use for a title. Use `Heading` instead.
- Don't: Use for text that navigates or runs an action. Use `Link` or `Button` instead.
- Don't: Use for the label of a form control. Use `Field` instead: its label is tied to the control.
- Don't: Use for a machine value or a formatted one. Use `Code`, `FormatDateTime` or `FormatNumber` instead.

### Quiet text steps down in color

Color is what makes a line quieter. A smaller size alone does not.

```dodont
do: QuietByColor | The second line is the same size in the secondary color.
dont: QuietBySize | A smaller size in full color is harder to read and no quieter.
```

## Accessibility

Text is static and is read like any paragraph.

### Screen readers

- It is a paragraph by default. With `as` the tag you choose sets how it is announced; with `asChild` the element you pass does.
- Text cut by `truncate` or `lineClamp` is still read in full.
- `textTransform` changes only the look. Some screen readers spell out text written in capitals in the source, so keep the source in sentence case.

### Your part

- Do: Keep cut text reachable for sighted users, for example with `OverflowTooltip`.
- Do: Use `as='span'` to put Text inside another paragraph.
- Don't: Use `danger` as the only sign of an error. Say what is wrong in words.
- Don't: Put a click handler on Text. It cannot be reached from the keyboard.

## Related

- `Heading`: titles and section headings.
- `Link`: text that navigates.
- `Code`: machine values in monospace.
- [Typography](/foundations/typography): the type scale and the color ladder.
