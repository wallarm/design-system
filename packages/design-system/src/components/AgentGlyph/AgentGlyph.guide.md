---
examples: [Cast, Sizes, InlineWithText, PartialCoverage, CustomAgent]
---

## About

AgentGlyph is the small flat mark of an AI agent, 16 to 32px, for text, chips and table rows. It has the same outline, color and eyes as the agent's 3D character, `AgentAvatar`, which takes over from 40px up.

The glyph never moves. It is always decorative and sits next to the agent's visible name, the way an icon sits next to a label.

| Option | What it gives |
| --- | --- |
| `agent` or `look` | One of the ten preset characters, or a custom look |
| `size` | 16 beside small text, 20 beside body text and in table rows, 24 and 32 for other compact places |
| `state` | The eyes of a state: on duty, working, needs you, done, failed, deactivated, not set up |
| `align` | `optical` sits the body on the text line, `box` keeps the box for grids and stacks |
| `coverage='partial'` | A gray top of the head, for an agent on duty that covers only some of its applications |

## Best practices

- Do: Use to mark an agent's name in running text, a chip, a history line or a table cell.
- Do: Match the size to the text: 20 beside `text-sm` and larger, 16 beside `text-xs`.
- Do: Keep `align='optical'` beside text. Use `box` when glyphs stand in a column or a grid with no text line.
- Do: Give an agent without a preset its look from `defaultLook` and its uid. The look is then the same everywhere.
- Don't: Use from 40px up, or where the character should move. Use `AgentAvatar` instead.
- Don't: Use for a person. Use `Avatar` instead.
- Don't: Use as a status icon on its own. Use `Badge` instead for a status in words.

### Keep the name beside the glyph

The glyph marks a name. It does not replace it.

```dodont
do: GlyphWithName | The name says who the agent is. The glyph helps find it in a list.
dont: GlyphAlone | A glyph alone names nobody, and a screen reader skips it.
```

## Accessibility

AgentGlyph is decorative. It is hidden from screen readers, never takes focus and has no keyboard interaction.

### Screen readers

- The glyph is always hidden. An `aria-label` or a `role` passed to it is dropped.
- The agent's name next to it is what gets read.
- The state shown by the eyes is not announced.

### Your part

- Do: Put the agent's visible name next to every glyph.
- Do: Say the state in text when it matters: "Radar needs you".
- Don't: Use a glyph as the only content of a button or a link.
- Don't: Tell two agents apart by the glyph's color alone.

## Related

- `AgentAvatar`: the 3D character, from 40px up.
- `AgentLookBuilder`: the kit for choosing a custom agent's look.
- `Avatar`: for people.
- `Badge`: a status in words.
