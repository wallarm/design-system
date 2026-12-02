# Lab Calendar — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../docs/metrics/contract.md). Calendar is a compound
API: its analytics seams are the exported parts, and each forwards the consumer's `data-*`,
`aria-*` and events to its real node.

| Target | Resolves to | Node |
|---|---|---|
| Open / close | `CalendarTrigger`'s child (asChild) | the consumer's button |
| Reset | `CalendarResetButton` | `button` (DS Button) |
| Apply | `CalendarApplyButton` | `button` (DS Button) |
| Prev / Next / Jump to today | **gap**: no seam (internal to `CalendarGrids`) | `button` |
| A day | **gap**: no seam (28–42 cells per month, rendered by `CalendarGrids`) | `div[role=button]` in `td[role=gridcell]` |

**Day cells.** They are dynamic and not individually addressable, as in DS. **Workaround**: derive
the event from `onValueChange(value, details)`: `details.reason` (`item-press` for a grid pick) and
`details.event` (the click or keydown on the day). Month paging likewise from `onMonthChange`
(`previous-press`, `next-press`, `keyboard`, `action-press` for jump to today).

**Trigger `id`.** `CalendarTrigger` takes no `id` (the kernel popover owns the trigger id); every
other attribute reaches the child. DS forwarded `id` through Ark's
slot merge. Use `data-testid` or a `data-analytics-id` instead.

**Owner:** Design System team. **Next decision point:** a per-day seam (a `renderDay` or a day
part) if a consumer needs day-level analytics beyond `onValueChange`.
