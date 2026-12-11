---
examples: [Cast, BesideText, States, PartialCoverage, CustomAgent, LiveStates, Beats, Inviting, ReducedMotion]
---

## About

AgentAvatar is the 3D character of an AI agent, for places with room to show who is working: team cards, the agent drawer, the hover card and the empty chat. It starts at 40px. In text, chips and table rows the same agent is drawn by the flat `AgentGlyph`.

Each agent is told apart by its shape, color and the prop on its head. The eyes carry the state, so a status color never goes on the body. Size, motion and the shadow are set by the place the character sits in, not by taste.

| Option | What it gives |
| --- | --- |
| `agent` or `look` | One of the ten preset characters, or a custom look |
| `size` | 40, 48, 56, 72, 120 or 128px, one for each place |
| `state` | On duty, working, needs you, failed, deactivated, not set up, inviting |
| `live` | Motion: blinks, glances and small idle moves |
| `shadow` | A contact shadow, for the drawer header and the empty chat |
| `coverage='partial'` | A gray top of the head, for an agent that covers only some of its applications |

## Best practices

- Do: Use to show an agent as a character, next to its name and role.
- Do: Take the size, `live` and `shadow` from the place: 40 in overview rows, 48 in headers and toasts, 56 beside people and in the hover card, 72 on cards and in the drawer, 120 in the empty chat.
- Do: Pass the agent's uid as `seed`. It keeps the character's timing stable and different from its neighbors.
- Do: Wrap a row or a list of live characters in `AgentAvatarGroup`. On duty they then glance at each other.
- Do: Say the state in words next to the character. The eyes support the text and do not replace it.
- Don't: Use below 40px. Use `AgentGlyph` instead.
- Don't: Use for a person. Use `Avatar` instead.
- Don't: Use for Wally's mark in a button or a header. Use `WallyIcon` instead.
- Don't: Color the body or add a badge to show a status. The state is in the eyes.

### Line up the drawing with the text

Beside a name and role, set `align='drawing'`. It lines up what is drawn, not the box around it.

```dodont
do: DrawingAligned | The character sits level with its name and role.
dont: BoxAligned | A short character hangs below the text, because its box has empty space on top.
```

## Accessibility

AgentAvatar is a picture. It never takes focus and has no keyboard interaction.

### Screen readers

- Without `label` the character is hidden from screen readers. That is right next to the agent's visible name.
- With `label` it is announced as an image with that name.
- The state shown by the eyes is not announced.

### Your part

- Do: Set `label` only when the character stands alone, with no name beside it. Make it the agent's name and nothing else.
- Do: Put the agent's state in text near the character.
- Do: Leave motion to the user's setting. A live character is static under reduced motion, and `setAgentMotion(false)` stops all of them.
- Don't: Make the character the only way to tell agents apart. The name does that.

## Related

- `AgentGlyph`: the same agent at 16 to 32px, in text and tables.
- `AgentLookBuilder`: the kit for choosing a custom agent's look.
- `Avatar`: for people.
- `WallyIcon`: Wally's mark for buttons and headers.
