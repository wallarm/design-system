# Lab ChainOfThought — API sketch

DS `ChainOfThought` and `ChainOfThoughtStep` on the behaviors `collapsible` primitive (ported from
UI SDK at `c0159a7b`). The list is the DS one. A step with children is a Collapsible: its `li` the
root, its row the trigger, its content the panel (`keepMounted`), all under the DS `data-slot`s
(`createParts` with `{ as, slot }`). The look is the DS one: `components/ChainOfThought/classes`
and the DS `Collapse` motion from `lab/lib/collapse.ts`, plus `data-closed` /
`data-starting-style` rows so the transition runs before the panel goes `hidden`.

## Sketch

```tsx
<ChainOfThought>
  <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
  <ChainOfThoughtStep icon={<Bot />} label='Ran the triage subagent' defaultOpen>
    <ChainOfThought>…</ChainOfThought>
  </ChainOfThoughtStep>
</ChainOfThought>
```

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `ChainOfThought` | `ol role="list"` | `chain-of-thought` | the consumer's |
| `ChainOfThoughtStep` | `li` (Collapsible root) › row `button` (trigger) or `div` | `chain-of-thought-step`, `chain-of-thought-step-row` | `…--step` on the row |
| content | `div` (Collapsible panel) | `chain-of-thought-step-content` | none |

## Props

The DS props, unchanged (`Equals` pinned in the test): `label`, `icon`, `metric`, `status`,
`open`, `defaultOpen`, `onOpenChange(open)`, `children`, every attribute on the row, `ref`,
`data-testid`. A consumer `onClick` that calls `preventDefault` still cancels the toggle.

- **Closed content (fix).** `hidden` once its closing transition ends (the DS kept a 0-height box
  with an `inert` child); focus inside a closing step moves to its row.
- **`id`.** Lands on the row through the root's `ids`.

## Migration from `components/ChainOfThought`

See `MIGRATION.md` → `chain-of-thought-api`.
