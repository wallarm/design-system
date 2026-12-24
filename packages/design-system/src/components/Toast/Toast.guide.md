---
examples: [SimpleWithActions, ExtendedWithActions, UpdateLoadingToSuccess, LongText, WithoutCloseButton, CustomIcon]
---

## About

Toast is a short message that slides in at the bottom of the screen, says how the last action went, and leaves by itself: "User deleted", "Export started". It never blocks the page and never needs an answer.

You do not place a toast in the layout. One `Toaster` sits at the root of the app, and any code calls `useToast()` to show, update or dismiss a message. The `Toaster` owns position, stacking and the timer.

| Option | What it gives |
| --- | --- |
| `type` | `default` with no icon, `success`, `error`, `warning`, `info`, or `loading` with a spinner |
| `title` | The message, on one line |
| `description` | A second line. It switches the toast to the taller layout and a longer timer |
| `actions` | A next step as a small button, in `ToastActions` |
| `duration` | 5 seconds by default, 10 with a description |
| `closable` | The close button. On by default |
| `id` | A fixed id, so a repeated action updates one toast instead of stacking |

## Best practices

- Do: Use to confirm an action that just finished, or to report a background task: saved, deleted, sent, failed to send.
- Do: Always set `type`. Use `default` for the user's own finished action and `success` or `error` for a result that came back later.
- Do: Show a long request as a `loading` toast, then `update` the same toast with the result. A loading toast has no timer, so always resolve or dismiss it.
- Do: Offer at most one next step, such as "Undo" or "View". The toast may be gone before it is clicked.
- Do: Mount exactly one `Toaster`, at the root of the app.
- Don't: Use for something the user must not miss or must decide. Use `Dialog` instead.
- Don't: Use for a standing state of the account. Use `Banner` instead.
- Don't: Use alone for a failure the user has to fix, or a result that should stay with a section. Use `Alert` instead: a toast times out.
- Don't: Use for a wrong field. Use the error of `Field` instead.

## Content

- Say what happened in two to four words, object first: "User deleted", "Changes saved".
- For a running task use the -ing form and an ellipsis: "Exporting report…".
- Sentence case, no period, no "successfully" and no "please".
- A failure gets its reason in the description: the title "Rule not saved", the description "The name is already taken".

## Accessibility

Toasts are announced politely and can be reached and closed from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Alt]] [[T]] | Moves focus to the toasts |
| [[Tab]] | Moves between a toast, its actions and its close button |
| [[Esc]] | Closes the toast in focus |

### Focus

- A toast never takes focus when it appears. The user stays where they were.
- Hovering the stack pauses every timer and spreads the toasts out. Up to three are visible at once.
- The timer also shows as a thin progress bar on the toast, except while loading.
- The progress bar pauses with the timer on hover or focus. Changing the toast type or duration restarts both; updating only its text preserves elapsed time.
- Reduced motion keeps opacity fades and shows a static progress bar. Auto-dismiss still follows the timer.

### Screen readers

- The toasts live in a region named "Notifications" that announces new messages without interrupting.
- Each toast is a status named by its title and described by its description.
- The close button is announced as "Close".
- Long text is cut (one line for a simple title, two with a description, four for the description) and shows in full in a tooltip on hover.

### Your part

- Do: Keep anything important somewhere else too. A toast may be missed.
- Do: Give more time with `duration` when the toast carries an action.
- Do: Put the meaning in the title. The icon and its color are not announced.
- Don't: Make an action in a toast the only way to do something, such as the only "Undo".
- Don't: Stack a toast for every item of a bulk action. Report the batch once.

## Related

- [Feedback toasts](/patterns/feedback-toasts): which type to use when, and how to word it.
- `Alert`: a message that stays next to its section.
- `Banner`: a standing message for the whole account.
- `Dialog`: a question that has to be answered.
