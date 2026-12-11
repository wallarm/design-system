---
examples: [WithDescription, WithKbd, WithNestedDialog]
---

## About

Tooltip is a short label that appears when the pointer rests on a control or the keyboard focuses it. It names what the interface has no room to spell out: an icon-only button, a shortcut, a brief hint. It holds nothing to click; content the user acts on belongs in a `Popover`.

It has two parts: the trigger, which wraps your own control, and the content. It opens after a short delay, closes when the pointer or focus leaves, and does not open on touch screens.

| Option | What it gives |
| --- | --- |
| Content | One short line, a title with one sentence, or a label with a `Kbd` shortcut |
| `positioning` | The side of the trigger. It flips on its own to stay in view |
| `openDelay`, `closeDelay` | The waiting time, 400 ms and 150 ms by default |
| `interactive` | Lets the pointer move onto the tooltip, to select its text |
| `disabled` | Turns the tooltip off without removing it |

## Anatomy

| Element | Description |
| --- | --- |
| `TooltipTrigger` | Required. Pass `asChild` and wrap the control the tooltip describes. |
| `TooltipContent` | Required. The label itself. |

## Best practices

- Do: Use to name an icon-only control, or to add a shortcut or a short hint to a control.
- Do: Give every icon-only button a tooltip. A bare icon is a guess.
- Do: Put a `Kbd` after the label for a shortcut. It takes the tooltip's dark style on its own.
- Do: Stop at a title and one sentence. More than that wants a `Popover`.
- Don't: Use for links, buttons or anything else to click. Use `Popover` instead.
- Don't: Use for the full text of a truncated value. Use `OverflowTooltip` instead: it shows only when the text is cut.
- Don't: Use for a preview of a person or an agent. Use `HoverCard` instead.
- Don't: Put anything the user needs in order to succeed in a tooltip. Write it on the page, for example in the field's description.

### Hang it on a control the keyboard can reach

The trigger is a real button or link. A bare icon cannot take focus, so the tooltip opens for the mouse only.

```dodont
do: FocusableTrigger | The icon sits in a ghost button, so Tab reaches it and the tooltip opens.
dont: BareIconTrigger | A bare icon is skipped by Tab, and keyboard users never see the hint.
```

## Content

- A few words in sentence case, no period: "Copy link", "Next page".
- Name the control or what it does. Do not repeat a label that is already visible.
- Skip the obvious. A tooltip on every element teaches people to ignore them.

## Accessibility

Tooltip opens on keyboard focus as well as on hover, and its text is tied to the trigger as a description.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the trigger, which opens the tooltip |
| [[Shift]] [[Tab]] | Moves focus back and closes it |
| [[Esc]] | Closes the tooltip. Focus stays on the trigger |

### Focus

- Focus never moves into the tooltip. It stays on the trigger.
- The tooltip opens on keyboard focus only, not when a mouse click focuses the trigger. Pressing the trigger closes it.
- Scrolling the page closes it.

### Screen readers

- The content has the tooltip role. While it is open, the trigger points to it as its description.
- A description is not a name. An icon-only trigger still needs its own `aria-label`.

### Your part

- Do: Give an icon-only trigger an `aria-label` with the same words as the tooltip.
- Do: Wrap a control that takes focus: a `Button`, a `Link`, an input.
- Don't: Add a tooltip to a disabled button to explain it. Focus never reaches a disabled button, so say why in text next to it.
- Don't: Rely on a tooltip on touch screens. It does not open there.

## Related

- `Popover`: a panel that opens on a click and holds controls.
- `OverflowTooltip`: the full value of truncated text, only when it is cut.
- `HoverCard`: a preview of a person or an agent on hover.
- `Kbd`: the key cap for a shortcut inside the tooltip.
