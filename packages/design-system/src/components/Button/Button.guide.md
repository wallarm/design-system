---
examples: [Variants, Sizes, Icons, IconOnly, Loading, Disabled, Badge, LinkAsButton, FullWidth]
---

## About

Button triggers an action: save, submit, open a dialog, run a scan. Every action in the system is built on it: the footers of `Dialog` and `Drawer` and the actions of `Alert`, `Banner` and `Toast` are all buttons.

Two props carry the meaning. `variant` says how loud the action is, `color` says what kind of action it is. An icon-only control is the same component with one icon inside.

| Option | Values |
| --- | --- |
| Emphasis | `primary`, `secondary`, `outline`, `ghost` |
| Meaning | `brand`, `neutral`, `neutral-alt` for dark surfaces, `destructive` |
| Size | `small`, `medium`, `large` (default) |
| States | hover, pressed, focus, loading, disabled |
| Content | a label, an icon on either side, an icon alone, a `NumericBadge` |

## Best practices

- Do: Use for an action on the page: save, submit, open a dialog, run a scan, cancel.
- Do: Keep one primary button a view. Every other action is ghost or outline.
- Do: Set both `variant` for emphasis and `color` for meaning. Only the designed pairs exist: brand has no outline, neutral has no primary.
- Do: Use `loading` for a running action. It keeps the width and blocks a second click.
- Do: Match the size to the neighbors: large on pages and in footers, medium in toolbars, small in tables.
- Don't: Use for going to a page or a URL. Use `Link` instead.
- Don't: Use for an option that stays on or off. Use `ToggleButton` instead.
- Don't: Line up more than three buttons in a row. Move the rest into a `DropdownMenu`, or use `SplitButton` for variants of one action.
- Don't: Wire a button to a list of values yourself. Use `Select` instead.

### One primary action a view

Every other action is ghost or outline, so the main one is found at a glance.

```dodont
do: OnePrimary | One primary action. Cancel stays quiet beside it.
dont: TwoPrimaries | Two primaries compete, and neither reads as the main one.
```

### Destructive actions wear the destructive color

Delete and other hard-to-undo actions are `color='destructive'`.

```dodont
do: DestructiveColor | The color warns before the click.
dont: DestructiveAsBrand | A brand button hides that the action cannot be undone.
```

## Content

- Sentence case, no period at the end.
- Keep it to a few words, on one line.
- Never "Click here" or "Learn more". That is navigation, so it is a `Link`.

### Say what happens

Write a verb and an object: "Add rule", "Delete API".

```dodont
do: SpecificLabel | The label says what happens.
dont: VagueLabel | A bare verb and Title Case say less and look louder.
```

## Accessibility

Button is a native `<button>`, so the keyboard and screen readers get the standard behavior with nothing to wire.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the button |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] | Runs the action |
| [[Space]] | Runs the action |

### Focus

- Keyboard focus draws a 3px ring around the button. A mouse click does not.
- A disabled button is skipped by [[Tab]]. A loading button is disabled too, so it cannot fire twice.

### Screen readers

- The label is the accessible name. Write it so it makes sense out of context: "Delete API", not "Delete".
- An icon-only button has no text, so it needs an `aria-label`.
- With `asChild` the button becomes the element you pass, for example a link, and is announced as that element.

### Your part

- Do: Give every icon-only button an `aria-label` that names the action, and a `Tooltip` that shows it.
- Do: Say why a button is disabled in text next to it.
- Do: Use a real link through `asChild` when the button navigates.
- Don't: Explain a disabled button only in a `Tooltip`. Keyboard focus never reaches a disabled button, so the tooltip never opens.
- Don't: Tell actions apart by color alone. The label carries the meaning; the color supports it.

## Related

- `Link`: for navigation, in text or on its own.
- `SplitButton`: one main action with a menu of related ones.
- `ToggleButton`: an option that stays pressed.
- [Confirmation dialogs](/patterns/confirmation-dialogs): how the confirm and cancel buttons are paired.
