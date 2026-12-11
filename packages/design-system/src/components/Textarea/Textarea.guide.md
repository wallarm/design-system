---
examples: [Sizes, AutoResize, WithFooter, WithError, Disabled]
---

## About

Textarea is a box for plain text of several lines: a description, a comment, a message. It looks and behaves like `Input`, with room to wrap. The label and the error come from `Field`.

It works in two ways. By default it has a fixed starting height and a corner the user can drag. With `maxRows` it grows with the text up to that many rows, then scrolls.

| Option | What it gives |
| --- | --- |
| `size` | The padding and the starting height: `default`, `medium`, `small`, `inline-edit` |
| `maxRows` | Auto-grow up to this many rows. The drag corner is hidden |
| `minRows` | The starting number of rows |
| `error`, `disabled` | States, also taken from a wrapping `Field` |

## Best practices

- Do: Use when the answer may run over one line.
- Do: Size it for the answer you expect. The height tells the user how much to write.
- Do: Use `minRows` and `maxRows` for a message box that starts at one line and grows.
- Do: Wrap it in a `Field` with a `FieldLabel`.
- Don't: Use for a one-line value such as a name or a domain. Use `Input` instead.
- Don't: Use for code or configuration. Use `CodeEditor` instead.
- Don't: Expect formatting. It holds plain text only.

### Room for the whole answer

Long text in a single line scrolls out of view.

```dodont
do: RoomToWrap | The text wraps, and the user sees all of what they wrote.
dont: LongTextInInput | One line cuts the text off. It cannot be read or checked.
```

## Content

- A placeholder is a short example or a prompt: "Describe what the rule does".
- Limits and rules go to `FieldDescription`, where they stay visible while typing.

## Accessibility

Textarea is a native `<textarea>`, so typing, selection and screen readers work as in any text area.

### Focus

- Focus draws a 3px ring and a darker border. In the error state the ring is red.
- A disabled textarea is dimmed and skipped by [[Tab]].
- [[Tab]] leaves the field. [[Enter]] adds a line and does not submit the form.

### Screen readers

- Inside a `Field`, `FieldLabel` is the accessible name, and the description and error are read with it.
- `error` marks the textarea as invalid for screen readers as well as drawing the red border.

### Your part

- Do: Label every textarea with `FieldLabel`, or pass `aria-label` where no visible label fits.
- Do: Explain an error in `FieldError`.
- Do: Say a length limit in `FieldDescription` before the user hits it, with a running count when the limit is tight.
- Don't: Use the placeholder for instructions. It is gone once the user types.

## Related

- `Input`: a single line of text.
- `Field`: the label, description and error around the textarea.
- `InputGroup`: a row of actions under the textarea, as in a message composer.
- `CodeEditor`: code and configuration with highlighting.
