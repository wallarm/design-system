---
examples: [Types, Sizes, Content, Clickable]
---

## About

NumericBadge is a compact count that rides on another control: unread items on a tab, active filters on a button, findings on a menu item. It can also hold a single `!` or `?`, or one small icon, when the host needs a mark instead of a number.

Two props set its look. `type` is how heavy it is, `color` is what it means. Only the designed pairs exist.

| Option | Values |
| --- | --- |
| `type='secondary'` (default) | `neutral` (default), `neutral-alt` for dark surfaces, `info`, `success`, `danger`, `brand` |
| `type='solid'` | `brand` (default), `danger` |
| `type='outline'` | `neutral`, `success`, `danger`, `brand` |
| Size | `default` 20px, `small` 16px |
| Content | a number, `!` or `?`, one icon |

## Best practices

- Do: Use for a count attached to a tab, a button, a menu item or a step.
- Do: Stay on `secondary` and `neutral` by default. Use `solid` for the one count that calls for attention, such as unread notifications.
- Do: Cap a long count yourself: "99+". The badge shows the text you pass.
- Do: Use `neutral-alt` on a dark or filled host, so the count stays readable.
- Do: Match the size to the host: `small` in dense places and small buttons.
- Don't: Use for a word or a status. Use `Badge` instead.
- Don't: Use for an HTTP status code. Use `ResponseCode` instead.
- Don't: Use for a state with nothing to count. Use `Indicator` instead.

### Counts, not words

The badge is sized for a few digits. A word belongs in a `Badge`.

```dodont
do: CountOnButton | A number on the button: three filters are on.
dont: WordOnButton | A word squeezed into a count badge. It reads as a broken counter.
```

## Content

- Digits only, with no unit: "3", not "3 new".
- Past two digits, cap it: "99+".
- Show "0" or hide the badge: decide once per place and keep to it.

## Accessibility

NumericBadge is plain text by default and takes no focus. It becomes a control only when you make it clickable.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to a clickable badge |
| [[Enter]] | Runs its action |
| [[Space]] | Runs its action |

### Focus

- A badge with no `onClick` is skipped by [[Tab]].
- A clickable badge draws a 3px ring on keyboard focus.
- With `asChild` around a native button or link, focus and keys are the browser's own.

### Screen readers

- The number is read as plain text, right after the host's label: "Filters 3".
- A badge with `onClick` is announced as a button.
- An icon or a bare `!` has no clear meaning when read aloud.

### Your part

- Do: Give a badge with an icon, `!` or `?` an `aria-label`: "Needs attention".
- Do: Make sure the host's label and the number read well together, or put the full phrase in the host's `aria-label` and hide the badge with `aria-hidden`.
- Do: Use `asChild` with a real `<button>` or link when the badge itself is clickable.
- Don't: Signal a problem with the red color alone. Say it in the label.

## Related

- `Badge`: a status or a category written as a word.
- `Indicator`: a dot when there is nothing to count.
- `ResponseCode`: an HTTP status code.
- `Button`: the most common host of a count.
