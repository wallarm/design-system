---
examples: [Dot]
---

## About

Separator is a thin line between two groups of content, for the places where spacing alone does not show that one group has ended. It also has a dot form for a row of attributes in one line of text.

Many components ship their own separator, already set up for that place: menus, `Select` lists, `Field` groups, `NavRail`, `Breadcrumbs`. This one is for everything else.

| Option | Values |
| --- | --- |
| Variant | `line` (default), `dot` |
| Orientation | `horizontal` (default), `vertical` |
| Spacing | the space on both sides of the line, from the spacing scale: `8`, `16`, `24` and others |
| Meaning | decorative by default; `decorative={false}` makes it a real boundary for screen readers |

## Best practices

- Do: Use where a gap is not enough to show that a group ended: between sections of a panel, between links in a row.
- Do: Try spacing first. A line is a statement, and too many of them is noise.
- Do: Set the space around the line with `spacing`, not with a wrapper and margins.
- Do: Give the row of a vertical separator a height. The line stretches to its row.
- Do: Use `variant='dot'` between attributes in one line of text: "Completed • 2 min • run by Radar".
- Don't: Use inside a menu, a `Select` list, a `Field` group or `NavRail`. Use the separator that family exports instead, for example `DropdownMenuSeparator`.
- Don't: Use to add space between blocks. Use the gap of `Stack` or `Flex` instead.
- Don't: Draw a line between cards. Each `Card` already has its own edge.
- Don't: Type "•" or "·" into a string. The dot variant is hidden from screen readers; a typed one is read aloud.

## Accessibility

Separator is decoration by default: screen readers skip it, and it never takes focus.

### Screen readers

- The line has `role="none"` by default and is not announced.
- With `decorative={false}` it becomes a `separator` with its orientation, and a screen reader announces the boundary.
- The dot is always hidden. The reader hears the attributes, not the dots.

### Your part

- Do: Keep it decorative when the line only tidies the layout.
- Do: Set `decorative={false}` when the line splits two groups a listener should hear as separate.
- Don't: Rely on a line alone to tell two sections apart. Give each a heading.

## Related

- `Stack`: grouping by spacing, the first thing to try.
- `DropdownMenu`: has its own separator, as do `Select`, `Field` and `NavRail`.
- [Spacing](/foundations/spacing): the scale behind `spacing`.
