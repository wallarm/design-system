---
examples: [VariantsAndColors, Sizes, Icons, IconOnly, Disabled, Loading, Controlled]
---

## About

ToggleButton is a button that stays pressed. It flips something in place, and the result is visible at once: pin a panel, show a grid, hold a filter on. It looks and sizes like `Button`, but it remembers that it is on.

Left alone, the button tracks its own state and starts off. Own the state with `active` and `onToggle` when something else has to move with it.

| Option | Values |
| --- | --- |
| Emphasis | `outline` (default), `ghost` |
| Meaning | `brand` (default), `neutral` |
| Size | `small`, `medium`, `large` (default) |
| States | off, on, hover, pressed, focus, loading, disabled |
| Content | a label, an icon on either side, an icon alone, a `NumericBadge` |

## Best practices

- Do: Use for a view option that is on or off and applies at once: "Pin panel", "Show grid", "Only mine".
- Do: Start from `ghost` and `neutral` in toolbars. Use `outline` when the toggle needs a visible edge, `brand` for the one toggle whose on state should stand out.
- Do: Lay several independent toggles in a row. Each keeps its own state.
- Do: Listen to `onToggle`. It gives the new state and the event.
- Don't: Use for a setting in a form or on a settings page. Use `Switch` instead.
- Don't: Use for a set where exactly one option wins. Use `SegmentedControl` instead.
- Don't: Use for an action that runs once and does not stay on. Use `Button` instead.
- Don't: Use for a choice in a form or a list. Use `Checkbox` instead.

### The label names the thing, not the next step

The pressed look already says "on". A label that flips with the state says it twice, or says the opposite.

```dodont
do: StableLabel | "Pin panel" is pressed, so the panel is pinned.
dont: FlippingLabel | "Unpin panel" is pressed. Is it pinned now, or will a click pin it?
```

## Content

- Name what is switched on: "Pin panel", "Live updates". Sentence case, no period.
- Keep the same label in both states.

## Accessibility

ToggleButton is a native `<button>`, so focus and keys work as on `Button`. The pressed state is shown by color only: the component does not set `aria-pressed` itself.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the button |
| [[Enter]] | Flips the state |
| [[Space]] | Flips the state |

### Focus

- Keyboard focus draws a ring around the button.
- A disabled button is skipped by [[Tab]]. A loading button is disabled too.

### Screen readers

- The label is the accessible name.
- An icon-only toggle has no text, so it needs an `aria-label`.
- On and off are not announced unless you pass `aria-pressed`.

### Your part

- Do: Pass `aria-pressed` with the same value as `active`, so the state is announced.
- Do: Give every icon-only toggle an `aria-label` that names what it switches.
- Don't: Rely on the pressed color alone when the state matters. Show the result on the page too.
- Don't: Change the label between states when you set `aria-pressed`. The state would be said twice.

## Related

- `Button`: an action that runs once.
- `Switch`: a setting that is on or off, in a form or on a settings page.
- `SegmentedControl`: one option out of a few.
- `Checkbox`: a choice in a form or a list.
