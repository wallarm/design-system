---
examples: [Typing, Streaming, Disabled, WithContext, WithSettings, NoDisclaimer]
---

## About

ChatInput is the composer at the bottom of the Wally chat: a text box that grows as the user types and a send button. While a reply is streaming, the send button turns into Stop.

It is controlled. The app owns the draft and knows when a reply is running; the input only reports typing, sending and stopping. Extra controls, such as `ChatPermissions`, sit between the text box and the send button.

| Option | What it gives |
| --- | --- |
| `value`, `onValueChange` | The draft, kept by the app |
| `onSubmit` | Called with the trimmed text on send. Never called for an empty draft |
| `isRunning`, `onStop` | Stop in place of Send while a reply streams |
| `disabled` | The composer dimmed, with the text box and the send button disabled |
| `context` | Chips for attached context, in a blue bar behind the box |
| `disclaimer` | The line under the box. "Wally can make mistakes; always verify." by default; `null` hides it |

## Anatomy

| Element | Description |
| --- | --- |
| `ChatInput` | Required. The form, the box, the context bar and the disclaimer. |
| `ChatInputTextarea` | Required. The text box: one line when empty, up to eight lines, then it scrolls. |
| `ChatInputSubmit` | Required. Send, or Stop while a reply is running. |
| Actions | Optional. Your own controls between the two, such as `ChatPermissions`. |

## Best practices

- Do: Use for writing a message to Wally, in the footer of a `Chat`.
- Do: Clear `value` in `onSubmit`. The input does not clear the draft itself.
- Do: Pass `onStop` together with `isRunning`, so the user can always interrupt a reply.
- Do: Let the user keep typing while a reply runs. Only sending is blocked.
- Do: Pass `context` only when there are chips. An empty list hides the bar.
- Don't: Use for a multi-line field in a form. Use `Textarea` instead.
- Don't: Use for search or filtering. Use `SearchInput` instead.
- Don't: Use `disabled` for a running reply. Use `isRunning` instead, so Stop stays available.

## Content

- The placeholder invites a question: "Ask Wally...".
- Keep the disclaimer to one short line.
- A context chip names the thing attached: an endpoint, an attack, a rule.

## Accessibility

ChatInput is a real form with a labeled text box, so sending by keyboard works the way people expect from a chat.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] | Sends the message |
| [[Shift]] [[Enter]] | Adds a new line |
| [[Esc]] | Stops the reply while one is running |
| [[Tab]] | Moves from the text box to the actions and the send button |

### Focus

- The ring is drawn around the whole box, and only while the text box has focus.
- After a send, and after a click on Stop, focus returns to the text box.
- Send is disabled until the draft has something other than spaces, so [[Tab]] skips it.
- In a `Drawer` or `Dialog`, [[Esc]] in the text box stops a running reply first and leaves the layer open.

### Screen readers

- The text box is named "Message Wally" and described by the disclaimer.
- The button is named "Send", then "Stop response" while a reply runs. The Stop tooltip shows the [[Esc]] key.
- [[Enter]] during text composition in an input method does not send.

### Your part

- Do: Pass `aria-label` to `ChatInputTextarea`, and `sendLabel` and `stopLabel` to `ChatInputSubmit`, when the product is translated.
- Do: Give every extra control in the box its own accessible name.
- Do: Keep the disclaimer visible unless the same words are shown nearby.
- Don't: Change what [[Enter]] does. People send by habit.

## Related

- `Chat`: the panel whose footer holds the input.
- `ChatPermissions`: the settings button inside the box.
- `Textarea`: a multi-line field for forms.
- `UserMessage`: where the sent text appears.

The context wrapper stays mounted when the first chip appears or the last chip is removed. Its empty state has no border or padding, and the textarea keeps its node, focus, draft and selection.
