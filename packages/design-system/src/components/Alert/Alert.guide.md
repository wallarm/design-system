---
examples: [TitleOnly, WithCloseButton, WithControls, WithBottomActions, MaxLines, WithCode]
---

## About

Alert is a message box that sits inside the page, next to the thing it is about: above a form, in a `Drawer`, under a section header. It stays until the state changes or the user closes it.

Three siblings carry messages too. `Banner` is for the whole account and stays on every page. `Toast` confirms an action and leaves by itself. A single wrong field shows its own error under the input.

| Option | Values |
| --- | --- |
| Color | `primary` (neutral, default), `info`, `success`, `warning`, `destructive` |
| Icon | picked from the color; `icon` on `AlertIcon` replaces it |
| Text | a title, an optional description, both can be cut with `lineClamp` |
| Actions | small buttons on the right or under the text, a close button |
| Width | fills its container, between 256 and 980px |

## Anatomy

| Element | Description |
| --- | --- |
| `AlertIcon` | Optional. The leading icon. It follows the alert's color. |
| `AlertContent` | Required. Holds the title, the description and actions placed under the text. |
| `AlertTitle` | Required. The message in one line of medium weight. |
| `AlertDescription` | Optional. A second, quieter line with the detail. |
| `AlertControls` | Optional. A row of action buttons: inside `AlertContent` it sits under the text, beside it it sits on the right. |
| `AlertClose` | Optional. A close button. Hiding the alert is up to you, in its `onClick`. |

## Best practices

- Do: Use for a message about one part of the screen that should stay in view: a form that failed to save, a limit of this section.
- Do: Pick the color by meaning: `destructive` for a failure, `warning` for a risk, `info` for a note, `success` for a result that should stay, `primary` when there is nothing to signal.
- Do: Place it right above the content it talks about.
- Do: Offer one action, two at most: `variant='secondary'`, `size='small'`, in `neutral` or, in a destructive alert, `destructive`.
- Do: Add `AlertClose` only to a message that can be read and left. An error stays until it is fixed.
- Don't: Use for a message that matters on every page. Use `Banner` instead.
- Don't: Use to confirm that an action worked. Use `Toast` instead.
- Don't: Use to ask a question that blocks the flow. Use `Dialog` instead.
- Don't: Use for one invalid input. Use the error of `Field` instead.

### Actions stay quiet

The alert already draws the eye. Its buttons stay small and secondary.

```dodont
do: QuietAction | A small secondary button. The message leads, the action follows.
dont: LoudAction | A primary button in an alert fights with the main action of the page.
```

## Content

- The title is the whole message in one sentence: what happened or what to know.
- The description adds the cause or the next step. Leave it out when the title is enough. An error says how to recover.
- Sentence case. No "Error:" or "Warning:" in front: the color and the icon say that.
- Label an action with a verb: "Update node", "Retry".

## Accessibility

Alert has the `alert` role in every color, so a screen reader reads it as soon as it appears.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves through the action buttons and the close button |
| [[Enter]] or [[Space]] | Runs the button in focus |

### Focus

- The alert itself takes no focus. Showing it does not move focus.
- Its buttons are ordinary `Button`s.

### Screen readers

- An alert that appears after load is announced at once and interrupts the reader.
- The close button is announced as "close".
- Text cut by `lineClamp` shows in full in a tooltip on hover.

### Your part

- Do: Put the meaning in the title. Color and icon are not announced.
- Do: Move focus yourself when the user must act, for example to the first wrong field.
- Don't: Show several alerts at once after one action. Each one interrupts the reader.
- Don't: Hide text that matters behind `lineClamp`. A tooltip does not open from the keyboard here.

## Related

- `Banner`: a message for the whole account, above the header.
- `Toast`: a short confirmation that leaves by itself.
- `Dialog`: a question that has to be answered before going on.
- `Field`: the error of a single input.
