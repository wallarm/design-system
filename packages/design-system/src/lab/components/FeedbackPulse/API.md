# Lab FeedbackPulse — API sketch

DS `FeedbackPulse` on behaviors: the 1–5 scale is the `rating` primitive (ported from UI SDK at
`c0159a7b`; `max` 5, `loop` off, not deselectable, scores named "1"…"5"), each score a
`RatingRadio` with the DS ToggleButton classes (`buttonBaseRecipe`, `toggleButtonRecipe`: outline,
neutral, small, full width, pressed when picked). The card is a non-modal `pushLayer` (no focus on
open, outside presses and focus never close it), the submitted phase's countdown is
`createCountdown` (taken out of the toast timers; paused while the pointer rests on the card), the
mount is the lab `usePresence` on `whenExitEnds`, and the portal is the behaviors `Portal`. No Ark
import (the DS one had Ark `Presence`).

## Sketch

```tsx
<FeedbackPulse open={open} onOpenChange={(next, reason) => setOpen(next)} onSubmit={send} />
```

## Parts

| Part | Element | `data-slot` | Test id |
| --- | --- | --- | --- |
| card | `div` `role="dialog"` | `feedback-pulse` | the consumer's |
| scale | `div` `role="radiogroup"` | `rating` (kernel) | `--scale` |
| score | `button` `role="radio"` | `rating-radio` (kernel) | `--score-<n>` |
| comment, Send, Close, progress | as in DS | as in DS | `--comment`, `--send`, `--close`, `--progress` |

## Props

The DS `FeedbackPulseProps`, unchanged (`Equals` pinned in the test). A closed target, as in DS
(`components/FeedbackPulse/ANALYTICS_GAPS.md` CG-1).

## Differs from DS

- **Keys on the radio.** The scale's keys are the focused radio's, as on a native radio; DS listened
  on the radiogroup. A browser press on the group lands on the focused radio either way.
- **ArrowUp / ArrowDown, and no score yet (twin choice).** Kept as DS: Up raises the score, Down
  lowers it, and with no score every arrow starts from 1. The rating alone moves them as native
  radios do (Down to the next). Enter picks the focused score (the rating's Enter only submits a
  form), and an arrow with Shift or another modifier moves as in DS (the rating ignores it).
- **Right to left.** Left and Right swap in right-to-left text (the rating's); DS never flips them.
  Accepted as UI SDK's (MIGRATION.md).
- **Escape.** The card's layer takes Escape while focus is in it or no other layer is open; a lab
  overlay opened over it, or an Ark one that claims the key, keeps it. DS listened on the document
  and skipped a `defaultPrevented` key.
- **The morph.** DS's own height FLIP (the behaviors `createFlip` moves boxes, it doesn't size them).
- **Closed.** A closed card isn't rendered; DS kept it in the DOM with `hidden` (Ark `Presence`).
