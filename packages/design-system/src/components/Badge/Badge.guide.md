---
examples: [Types, ColorVariants, Sizes, Dotted, WithIconsLeft, IconsOnly, TextVariants, MutedVariants]
---

## About

Badge is a small label that states something about the thing next to it: a status, a category, a mark like "New". It is read, not clicked. The chip a user removes or acts on is a `Tag`, and a count is a `NumericBadge`.

Badge is also the base of the product chips. `HttpMethod`, `ResponseCode`, `Ip` and `Country` are badges with their look fixed, so reach for those first when the value is one of them.

| Option | Values |
| --- | --- |
| Type | `solid` (default), `secondary`, `outline`, `text`, `text-color` |
| Color | `slate` (default) and twenty more hues, from `red` to `stone` |
| Size | `small` 16px, `medium` 20px (default), `large` 24px |
| Extras | `variant='dotted'` for a leading dot, `muted`, `textVariant='code'` for machine values |
| Content | a word or two, an icon on either side, an icon alone |

## Best practices

- Do: Use for a short label read at a glance: "Active", "Blocked", "Beta".
- Do: Pick the color from what the value means, and keep one meaning to one color across the product. With nothing to encode, stay on `slate`.
- Do: Use `type='secondary'` for everyday statuses. Keep `solid` for the rare label that must stand out.
- Do: Use `textVariant='code'` for IDs and other machine values.
- Do: Badge only what the reader should notice. A date, a count of days or a state shared by every row stays plain text.
- Don't: Use for a value that has its own chip. Use `HttpMethod`, `ResponseCode`, `Ip` or `Country` instead.
- Don't: Use for a count. Use `NumericBadge` instead.
- Don't: Use for a chip the user removes or clicks. Use `Tag` instead.
- Don't: Use for a bare dot with no words. Use `Indicator` instead.

### Color follows meaning

The same status wears the same color everywhere, and the color agrees with the word.

```dodont
do: ColorByMeaning | Green for active, red for blocked, slate for a draft.
dont: ColorByTaste | Colors picked to look different. Red on "Active" reads as a problem.
```

## Content

- One or two words, sentence case, no period: "Active", "Needs review".
- Say the state, not the action: "Blocked", not "Block".
- Long text does not belong in a badge. Put it next to the badge.

## Accessibility

Badge is plain text in the page. It takes no focus and has no keyboard behavior.

### Screen readers

- The text inside is read as is. There is no role and nothing extra is announced.
- An icon-only badge has no text, so it has no name unless you give it one.
- Color is not announced. The word has to carry the meaning by itself.

### Your part

- Do: Write the status as a word. Color only supports it.
- Do: Give an icon-only badge an `aria-label`, and `role='img'` so the label is read.
- Don't: Put `onClick` on a badge. It does not become focusable, so keyboard users cannot reach it. Use `Tag` or put the badge inside a `Button` or `Link`.
- Don't: Tell two statuses apart by hue alone, for example red and green with the same word.

## Related

- `Tag`: a chip the user removes or acts on.
- `NumericBadge`: a count on a tab, a button or a menu item.
- `Indicator`: a dot beside something that already names the state.
- `HttpMethod`: one of the ready-made chips built on Badge.
