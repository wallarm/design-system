# Lab AgentGlyph — API sketch

DS `AgentGlyph`, re-exported unchanged with the rest of its index (`defaultLook`, the look and size
types). A static svg that is always `aria-hidden`, with no role, keys or state: no behaviors
primitive to sit on and nothing to redesign. The DS files carry no Ark or Zag import, and the entry
still loads no bake, worker, queue or prop library (`import-graph.ds.test.ts`).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `AgentGlyph` | `svg` | none (`aria-hidden`) | `agent-glyph` | the consumer's |

## Props

The DS's, unchanged: `agent` or `look`, `size` (16 / 20 / 24 / 32), `state`, `hasApplications`,
`coverage`, `align` (`optical` / `box`), plus svg attributes but `role`, `tabIndex` and `children`.
`aria-label`, `aria-labelledby` and `role` are dropped, as in the DS.

## Migration

None: the same component.
