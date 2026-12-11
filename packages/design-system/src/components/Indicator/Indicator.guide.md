---
examples: [AllVariants]
---

## About

Indicator is a small colored dot. It marks a state on something that already has a name: an unread row, a tab with changes, a node that is online. It carries no words, so it never stands alone.

When the state has to be named, use `Badge`. When it has to be counted, use `NumericBadge`.

| Option | Values |
| --- | --- |
| Color | `info` (default), `brand`, `success`, `warning`, `danger`, `ai` |
| Size | `sm` 6px (default), `md` 8px |

## Best practices

- Do: Use to mark one state on an item whose text already says what it is: unread, changed, online.
- Do: Keep one meaning to one color on a screen. `danger` for a failure, `success` for healthy, `info` for new or unread.
- Do: Put the dot right beside the text it belongs to, on the same line.
- Do: Keep to two or three states a screen. Past that, dots of different colors are hard to tell apart: write the state in a `Badge`.
- Don't: Use alone, with no text next to it. Use `Badge` instead: it names the state.
- Don't: Use to show how many. Use `NumericBadge` instead.
- Don't: Use for progress or loading. Use `Loader` instead.

### A dot needs words beside it

The dot adds a state to a name. On its own it says nothing.

```dodont
do: DotWithName | Each dot sits beside a name, and the state is written out.
dont: DotAlone | The same dots with no words. Nobody can tell which node is down.
```

## Accessibility

Indicator is a decoration: an empty element with a background color. It takes no focus and screen readers skip it.

### Screen readers

- Nothing is announced. The dot has no role and no text.
- The state has to reach screen reader users another way: in the text beside the dot, or in text that only they hear.

### Your part

- Do: Say the state in words next to the dot, or in visually hidden text.
- Do: Add `aria-hidden` when the words beside it already say the state.
- Don't: Rely on the color alone. Red and green dots look the same to many people.
- Don't: Make the dot the only sign of something the user has to act on.

## Related

- `Badge`: a state written as a word.
- `NumericBadge`: a count on a tab or a button.
- `NotificationCenter`: uses the dot to mark unread items.
