---
examples: [AnyLook, Library]
---

## About

AgentLookBuilder is the kit for letting an admin choose how a custom agent looks: its shape, color, eyes and the prop on its head. It is data and helpers, not a ready picker. You build the picker from the form components, as the examples do with `Select`.

A look is four choices stored together. The same look draws the 3D `AgentAvatar` and the flat `AgentGlyph`, so an agent is recognized at every size.

| Option | What it gives |
| --- | --- |
| `AGENT_SHAPES`, `AGENT_COLORS`, `AGENT_EYES`, `AGENT_PROPS` | The choices, each with an id and a display name |
| `defaultLook` | A first look made from the agent's uid, the same on every screen |
| `lookIssues` | Warnings for a look that is too close to another agent or to Wally |
| `enableAgentLookLibrary` | Turns on the full set of props for custom looks |

## Best practices

- Do: Use when an admin creates or edits an agent that has no preset character.
- Do: Start from `defaultLook` with the agent's uid, so a new agent has a look before anyone picks one.
- Do: Show the look live next to the controls, as the character and as a glyph. Some props are too fine to draw on the glyph.
- Do: Show what `lookIssues` returns as warnings and still let the admin save. They are advice, not errors.
- Do: Call `enableAgentLookLibrary()` once when the app starts, in every app that shows stored looks. Without it only the presets' props are drawn.
- Don't: Offer coral in the color list. It belongs to Wally, and the kit marks it with `brand`.
- Don't: Use for the preset agents. Pass `agent` to `AgentAvatar` or `AgentGlyph` instead.
- Don't: Use for a person's picture. Use `Avatar` instead.

## Content

- Use the display names from the kit for the options: "Mochi", "Lavender".
- Mark a prop that the glyph does not draw, for example "Magnifier (3D only)".
- Write a warning as the reason, in one sentence: "Another agent has the same shape and color".

## Accessibility

The kit draws nothing by itself. The picker you build is as accessible as the form components you build it from.

### Screen readers

- The preview is decorative. `AgentGlyph` is always hidden, and `AgentAvatar` is hidden unless it has a `label`.
- The options are read by their display names from the kit.

### Your part

- Do: Label each control: "Shape", "Color", "Eyes", "Prop".
- Do: Show warnings as text next to the controls.
- Do: Name the colors in the list. A swatch alone tells a screen reader nothing.
- Don't: Rely on the preview to explain a choice. The option's name does that.

## Related

- `AgentAvatar`: the 3D character a look draws.
- `AgentGlyph`: the flat mark of the same look.
- `Select`: the control the example picker is built from.
- [Create and edit forms](/patterns/create-edit-forms): the layout of the form the picker sits in.
