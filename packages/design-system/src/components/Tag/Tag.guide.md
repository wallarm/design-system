---
examples: [Sizes, WithIcons, Closable, WithOnClick, Disabled, Selectable]
---

## About

Tag is a chip for a value the user can act on: a label applied to a rule, a value picked into a field, a keyword that can be removed. It looks like a neutral `Badge`, but it takes focus and reacts to the pointer. A chip that only states something is a `Badge`.

A removable tag gets a `TagClose` as its last child: a small button with a cross.

| Option | Values |
| --- | --- |
| Size | `small`, `medium` (default), `large` |
| States | hover, pressed, focus, disabled |
| Content | text, an icon on either side, a `TagClose` at the end |
| Look | one neutral style. There is no color prop |

## Anatomy

| Element | Description |
| --- | --- |
| `Tag` | Required. The chip itself, with the text and optional icons. |
| `TagClose` | Optional. The remove button, placed last. Clicking it does not run the tag's own `onClick`. |

An inherited test-ID namespace gets a `--tag` suffix; an explicit `data-testid` overrides it. `TagClose` appends `--close` to that namespace.

## Best practices

- Do: Use for a value the user added and can remove or open: labels, recipients, picked options.
- Do: Give a tag one job: it is removed by its cross, or it does something on click.
- Do: Remove only through `TagClose`. The body of a tag never deletes it.
- Do: Put a row of tags that may not fit into `OverflowList`, so the extra ones fold into "+N".
- Don't: Use for a status or a category nobody acts on. Use `Badge` instead.
- Don't: Use for a count. Use `NumericBadge` instead.
- Don't: Use for a page action such as "Add" or "Save". Use `Button` instead.
- Don't: Build a chip that opens a list of values. Use `Select` instead: it has a tag-shaped trigger.

### Keep the label short

A tag is a name, not a sentence. One to three words keep a row of tags scannable.

```dodont
do: ShortLabel | Short names. The row is read at a glance.
dont: LongLabel | A sentence in a chip. It fills the row and hides its neighbors.
```

## Content

- One to three words, sentence case, no period.
- Write the value itself: "production", not "Environment is production".
- Keep the wording of a tag the same everywhere it appears.

## Accessibility

Tag takes keyboard focus and its remove button is a real button. The tag body itself is not a button: it has no role and does not answer to [[Enter]] or [[Space]].

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the tag, then to its remove button |
| [[Enter]] or [[Space]] on the remove button | Removes the tag |

### Focus

- A focused tag draws a 3px ring.
- A disabled tag is skipped by [[Tab]] and ignores the pointer.

### Screen readers

- The text of the tag is read as plain text. No role is announced.
- The remove button is announced as "Remove tag" for every tag unless you pass your own `aria-label`.

### Your part

- Do: Give each `TagClose` an `aria-label` that names its tag: "Remove production".
- Do: For a tag that acts on click, pass a real `<button>` through `asChild`, so it works from the keyboard.
- Don't: Rely on `onClick` on a plain tag for anything a keyboard user needs.
- Don't: Show that a tag is picked by color alone.

## Related

- `Badge`: a label that is only read.
- `NumericBadge`: a count.
- `Select`: a chip that opens a list of values.
- `OverflowList`: a row of tags that folds what does not fit.
