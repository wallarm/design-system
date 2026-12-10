---
examples: [HeaderDefault, HeaderWithThreadSelect, Greeting, Suggestions, Backgrounds, Trigger, EmptyPanel, Conversation, InDrawer]
---

## About

Chat is the panel of the Wally assistant: a header, a scrolling log of messages and a footer with the input. It is the frame only. It holds no messages and no state; the app renders `UserMessage`, `AssistantMessage` and `ChatInput` into it from its own data.

The panel fills the height it is given, and is made to sit in a right-hand `Drawer` about 480px wide. For the standard assistant, `WallyAssistant` is this panel already assembled and wired.

| Option | What it gives |
| --- | --- |
| `background='subtle'` | A faint decorative mesh, for a running conversation. The default |
| `background='strong'` | A stronger mesh, for an empty chat with the greeting |
| `background='none'` | No mesh |
| `ChatSuggestions` with `placement='footer'` | Small prompt pills, right-aligned above the input. The default |
| `ChatSuggestions` with `placement='greeting'` | Large prompt pills, centered under the greeting |

## Anatomy

| Element | Description |
| --- | --- |
| `Chat` | Required. The panel and its background. |
| `ChatHeader` | Optional. The top bar, with a title on the left and actions on the right. |
| `ChatHeaderTitle` | Optional. Wally's glyph and "Ask Wally", or the glyph, a slash and your own content, such as a thread `Select`. |
| `ChatHeaderActions` | Optional. Ghost icon buttons and vertical separators: history, new chat, close. |
| `ChatBody` | Required. The scrolling log of messages. `Conversation` takes its place when the log should follow new messages. |
| `ChatGreeting` | Optional. Wally's character and a heading, for an empty chat. |
| `ChatSuggestions` + `ChatSuggestion` | Optional. A group of prompt pills. |
| `ChatFooter` | Required. The bottom area for suggestions, a docked `ApprovalCard` and the `ChatInput`. |
| `ChatTrigger` | Optional. The button in the app header that opens the panel. Lives outside it. |

## Best practices

- Do: Use to lay out a conversation with Wally: header, log, input.
- Do: Host the panel in a right-hand `Drawer`, with `ChatTrigger` as the drawer's trigger.
- Do: Open an empty chat with `ChatGreeting` on the `strong` background, never a blank log. Switch to `subtle` once it has messages.
- Do: Build header actions from ghost neutral small `Button`s, with a vertical `Separator` before Close.
- Do: Dock a pending `ApprovalCard` in the footer, above the input, while the run waits for the user.
- Don't: Rebuild the standard assistant from these parts. Use `WallyAssistant` instead.
- Don't: Use `ChatBody` alone when answers stream. Use `Conversation` instead, so the view follows the answer.
- Don't: Use the greeting for an empty page or table. Use `EmptyState` instead.

## Content

- The greeting is one short question: "How can I help you today?".
- A suggestion is a full prompt the user could have typed, short enough for one line: "Show attacks from the last hour".
- A header action is named by what it does: "Chat history", "Close chat".

## Accessibility

Chat is a set of labeled regions. It has no keys of its own: the suggestion pills, the trigger and the header actions are ordinary buttons.

### Focus

- A suggestion pill and the trigger draw a 3px ring on keyboard focus.
- A disabled suggestion is skipped by [[Tab]].

### Screen readers

- The panel is a region named "Wally chat". The log is announced as "Chat messages", and new messages in it are read as they arrive.
- The suggestions are a group, named by the visible `label` or "Suggestions" without one.
- `ChatTrigger` is named by its `label`, "Ask Wally" by default, and shows the same words in a tooltip.
- The background and the slash in the title are hidden.

### Your part

- Do: Give every icon-only header action an `aria-label`: "Chat history", "More actions", "Close chat".
- Do: Set `aria-busy` on `ChatBody` while an answer streams.
- Do: Pass `aria-label` to `Chat` and `label` to `ChatTrigger` when the product is translated.
- Don't: Put analytics or click handlers on the `Chat` root. Put them on the buttons.

## Related

- `WallyAssistant`: the whole assistant, assembled and wired.
- `Conversation`: a log that follows the answer as it streams.
- `ChatInput`: the composer in the footer.
- `Drawer`: the layer the panel opens in.
