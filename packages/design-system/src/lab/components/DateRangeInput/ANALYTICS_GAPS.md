# Lab DateRangeInput — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md), as the DS DateRangeInput's
default path (wrapper-level, recorded in its test comments) and the lab DateInput precedent.

DateRangeInput is wrapper-level. The wrapper `<div data-slot="date-range-input">` is the analytics
target: it takes the rest props and `data-testid`. `id` and `aria-*` go to the group for
accessibility, not analytics. The fields, segments, Clear and the time options carry no analytics
attributes; an event on any of them resolves to the wrapper through SDK `closest()`.

| Target | Resolves to | Node |
|---|---|---|
| Typing, arrows, paste in a start segment | the wrapper's `data-analytics-id` | `span[role=spinbutton]` in `[data-field-type=start]` |
| The same in an end segment | the wrapper's `data-analytics-id` | `span[role=spinbutton]` in `[data-field-type=end]` |
| Clear | the wrapper's `data-analytics-id` | `button[aria-label=Clear]` |
| A time option (either end) | the wrapper's `data-analytics-id` | `div[role=option]` (TimeDropdown) |
| The ISO values (form) | not a target | `input[type=hidden]` ×2 |

**Removed per-field targets.** DS reached the start and end fields through the compound
`DateRangeStartValue` / `DateRangeEndValue` (consumer `data-*` / `aria-*` on each field wrapper,
`components/DateRangeInput/DateRangeInput.test.tsx:93-181`). The compound API is removed
(`date-range-input-api` row 4, 0 consumers), and with it those targets.

**Workaround** for telling the ends and events apart: `onValueChange` `details.field` (`'start'`,
`'end'`, `null` for Clear and reset), `details.reason` and `details.event`. **Follow-up:** start /
end parts as children of `DateRangeInput` (additive, conventions §0.1) bring per-field targets back.
**Owner:** Design System team. **Next decision point:** a consumer asks for per-field analytics.
