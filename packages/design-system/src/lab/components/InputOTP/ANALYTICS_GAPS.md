# Lab OTPInput — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md), as the DS OTPInput (R71,
the `lab/components/NumberInput/ANALYTICS_GAPS.md` precedent).

OTPInput is wrapper-level. The root `<div data-slot="pin-input">` is the analytics target: it takes
the rest props, `ref` and `data-testid`. The cells, separators and hidden input take none, and
there are no derived test ids (`--input`, `--hidden-input`). An event on a cell resolves to the
root through SDK `closest()`.

| Target | Resolves to | Node |
|---|---|---|
| Typing, paste, focus in a cell | the root's `data-analytics-id` | `input` (role `textbox`), one per cell |
| The joined value (form) | not a target | `input[aria-hidden]` (`sr-only`) |

**Workaround** for telling the events apart: `onValueChange` `details.reason` (`input-change` or
`paste`), `details.event` for Backspace vs Delete (a `KeyboardEvent` key or an `InputEvent`
`inputType`), and `onValueCommit` for a finished code. **Owner:** Design
System team. **Next decision point:** the DS OTPInput's contract changes to per-cell targets.
