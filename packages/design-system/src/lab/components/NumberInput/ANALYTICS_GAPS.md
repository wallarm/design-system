# Lab NumberInput — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md). A copy of the DS note
(`components/NumberInput/NumberInput.test.tsx`, R71):

NumberInput is wrapper-level by current contract. The wrapper `<div>` is the analytics target: it
takes the rest props, `ref` and `data-testid`. The internal `<input>`, increment and decrement
controls inherit the id via SDK `closest()` resolution and do NOT carry their own ids (no
`--input` or `--increment-trigger` test ids either).

| Target | Resolves to | Node |
|---|---|---|
| Typing, focus | the root's `data-analytics-id` | `input[role=spinbutton]` |
| Increment / decrement | the root's `data-analytics-id` | `button` |

**Workaround** for telling the targets apart: `onValueChange` `details.reason`
(`input-change`, `step-key`, `increment-press`, `decrement-press`, `wheel`, …). **Owner:** Design
System team. **Next decision point:** the DS NumberInput's contract changes to per-part targets.
