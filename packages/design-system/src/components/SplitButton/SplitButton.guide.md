---
examples: [Variants, Sizes, Content, WithDropdownMenu]
---

## About

SplitButton joins one main action with a menu of its variants: "Save" with "Save as draft" and "Save and publish" behind the arrow. The left half runs the common choice at once. The right half opens the rest.

It is only a wrapper. Both halves are ordinary `Button`s that you place inside it, and the menu is a `DropdownMenu` that you wire to the arrow half. SplitButton squares off the facing corners so the two read as one control.

| Option | Values |
| --- | --- |
| Halves | two `Button`s: the action, then an arrow-only button |
| Emphasis and meaning | set on both buttons, the same `variant` and `color` |
| Size | set on both buttons, the same `size` |
| Menu | a `DropdownMenu` around the group, with the arrow half as its trigger |

## Best practices

- Do: Use for one main action with a short list of variants of the same action: "Export", "Export as CSV", "Export as PDF".
- Do: Give both halves the same `variant`, `color` and `size`. A mismatch breaks the seam.
- Do: Make the left half the choice most people want. It runs on one click.
- Do: Keep the menu short: five variants at most. A longer or mixed list is a `DropdownMenu`.
- Do: When the main action is running, set `loading` on the left half and disable the arrow.
- Don't: Use for a single action. Use `Button` instead.
- Don't: Use for a set of unrelated actions, or when the left half would only open the menu. Use `DropdownMenu` with a plain `Button` trigger instead.
- Don't: Use for picking a value. Use `Select` instead.
- Don't: Add your own gap, border or radius between the halves. The join is automatic.

### Both halves match

The two buttons take the same variant, color and size, so they read as one control.

```dodont
do: MatchingHalves | Both halves are primary and brand. It reads as one button with an arrow.
dont: MismatchedHalves | An outline arrow next to a primary action looks like two separate buttons.
```

## Content

- The left half is labeled like any `Button`: a verb and an object, sentence case.
- Menu items repeat the verb, so each makes sense alone: "Save as draft", not "As draft".

## Accessibility

SplitButton adds a group around two native buttons. Each half keeps the keyboard and screen reader behavior of `Button`, and the menu behaves as `DropdownMenu`.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the action, then to the arrow |
| [[Enter]] or [[Space]] on the action | Runs the main action |
| [[Enter]] or [[Space]] on the arrow | Opens the menu |

### Focus

- Each half is its own stop for [[Tab]] and draws its own focus ring.
- A disabled or loading half is skipped.

### Screen readers

- The wrapper has the `group` role. It has no name unless you give it an `aria-label`.
- The arrow half holds only an icon, so it has no name of its own.

### Your part

- Do: Give the arrow half an `aria-label` that says what it opens: "More save options".
- Do: Give the group an `aria-label` when the page has several split buttons.
- Don't: Open your own floating list from the arrow. `DropdownMenuTrigger` brings the keyboard and the announcements.

## Related

- `Button`: a single action. Both halves are buttons.
- `DropdownMenu`: the menu behind the arrow, and the choice for unrelated actions.
- `Select`: picking a value.
