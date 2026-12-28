# Lab AgentLookBuilder — API sketch

DS `AgentLookBuilder` kit, re-exported unchanged (`components/AgentLookBuilder`): `AGENT_SHAPES`,
`AGENT_COLORS`, `AGENT_EYES`, `AGENT_PROPS` with display names, `defaultLook`, `lookIssues`,
`enableAgentLookLibrary` and the look types. Data and functions only: no component, DOM, role or
Ark, so nothing for a behaviors primitive to own, and the kit is the DS's by construction.

## Parts

None. The kit ships no picker UI; the stories build one.

## Differences from DS

None in the kit. The stories' picker moves to the lab Select (on the lab `createListCollection`,
whose single `onValueChange` gives the value, not `{ value: [] }`), the lab Button, AgentAvatar and
AgentGlyph.

## Migration

None: the same kit.
