# Lab DateInput — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md), as the DS DateInput (R71,
the `lab/components/NumberInput/ANALYTICS_GAPS.md` precedent).

DateInput is wrapper-level. The wrapper `<div data-slot="date-input">` is the analytics target: it
takes the rest props and `data-testid`. `id` and `aria-*` go to the segment group for
accessibility, not analytics. The segments, the Clear button and (with `showTimeDropdown`) the time
options carry no analytics attributes; an event on any of them resolves to the wrapper through SDK
`closest()`.

| Target | Resolves to | Node |
|---|---|---|
| Typing, arrows, paste in a segment | the wrapper's `data-analytics-id` | `span[role=spinbutton]`, one per segment |
| Clear | the wrapper's `data-analytics-id` | `button[aria-label=Clear]` |
| A time option | the wrapper's `data-analytics-id` | `div[role=option]` (TimeDropdown) |
| The ISO value (form) | not a target | `input[type=hidden]` |

**Workaround** for telling the events apart: `onValueChange` `details.reason` (`input-change`,
`step-key`, `paste`, `clear-press`, `item-press`, `reset`) and `details.event`. **Owner:** Design
System team. **Next decision point:** the DS DateInput's contract changes to per-segment targets.
