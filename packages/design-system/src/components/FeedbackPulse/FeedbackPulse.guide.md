---
examples: [Rating]
---

## About

FeedbackPulse is a small card in the bottom right corner that asks one question about a feature the user has just used, on a scale from 1 to 5. It measures how a change landed without sending anyone to a survey. For telling the user something, use `Toast`; this one asks.

It runs in three steps: the question with the scale, then an optional comment with Send, then a short thank-you that closes on its own. You decide when it opens and receive the answer in `onSubmit`. The user can close it at any point.

Hovering the thank-you pauses its progress bar and dismissal timer. With reduced motion the bar stays static while the timer still runs.

| Option | What it gives |
| --- | --- |
| `question` | The one question. By default it asks how easy the feature was to use |
| `scaleLabels` | The words under 1 and 5: "Very difficult" and "Very easy" by default |
| `showComment` | The comment field after a score. On by default |
| `confirmationText` | The thank-you line after Send |
| `dismissDuration` | How long the thank-you stays, 5 seconds by default |

## Best practices

- Do: Use to ask about a new page, a new workflow or a large redesign, once for each user.
- Do: Show it right after the user has finished the feature's main action for the first time, not on page load.
- Do: Keep the question to something one scale can answer, with the low end on the left.
- Do: Treat a close without a score as an answer too, and do not ask again. `onOpenChange` gives the reason: `dismiss` or `submit`.
- Don't: Use to confirm that an action worked. Use `Toast` instead.
- Don't: Use for a survey with several questions. Use `Dialog` instead, or a page.
- Don't: Use to show a user around a feature. Use `Tour` instead.
- Don't: Show it over an open dialog, drawer or popover, or in the middle of a flow with several steps.

## Content

- One question, in sentence case, about the experience and not about the team: "How easy was it to set up the trigger?"
- The two scale labels are opposites of one quality: "Very difficult" and "Very easy".
- The thank-you is one short line.

## Accessibility

FeedbackPulse does not take focus when it appears, so it never interrupts typing. Everything in it can be reached and answered from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the close button, the scale, then the comment and Send |
| [[→]] or [[↑]] | Picks the next score up |
| [[←]] or [[↓]] | Picks the next score down |
| [[Enter]] or [[Space]] on a score | Picks that score |
| [[Esc]] | Closes the question, from anywhere on the page |

### Focus

- The card opens without moving focus. The scale is one stop for [[Tab]]; the arrows move inside it.
- Picking a score reveals the comment and Send. Until then they are out of reach.
- After Send, focus moves to the close button of the thank-you.

### Screen readers

- The card is a dialog named by the question. The scale is a group of five radio buttons with the same name.
- The thank-you is announced when it replaces the form.
- The time bar behind the thank-you is hidden from screen readers.

### Your part

- Do: Write a question that makes sense when read alone, since it is also the name of the card.
- Do: Keep `dismissDuration` long enough to read the thank-you. Only pointer hover pauses it.
- Don't: Open it while another overlay is open. One [[Esc]] then closes only that overlay.
- Don't: Rely on the user noticing it. Nothing announces the card when it appears.

## Related

- `Toast`: a short message after an action, with nothing to answer.
- `Dialog`: a question that must be answered before going on.
- `Tour`: a guided walk through a feature.
- [Feedback toasts](/patterns/feedback-toasts): how the product confirms an action.
