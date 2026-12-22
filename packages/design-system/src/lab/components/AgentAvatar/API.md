# Lab AgentAvatar — API sketch

DS `AgentAvatar` and `AgentAvatarGroup`, re-exported unchanged with the rest of the index
(`setAgentMotion`, `useAgentMotion`, the handle, beat, state and size types). An svg character
drawn and animated by the agent-characters engine: decorative (`aria-hidden`) without a `label`,
`role='img'` with one, and no keys or focus. There is no behaviors primitive to sit on and nothing
to redesign. The DS files carry no Ark or Zag import.

Only the lab stories differ: their demo buttons (Hello, Done, Activate, Set up, Cover all
applications, Reset, Turn motion off) are the lab `Button`.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `AgentAvatar` | `svg` | none (`aria-hidden`), `img` with `label` | `agent-avatar` | the consumer's |
| `AgentAvatarGroup` | none (context only) | — | — | — |

## Props

The DS's, unchanged: `agent` or `look`, `seed`, `size`, `state`, `shadow`, `hasApplications`,
`coverage`, `align`, `label`, `live`, `handleRef`, `cueRef`, `onBeatEnd`, plus svg attributes.

## Migration

None: the same component.
