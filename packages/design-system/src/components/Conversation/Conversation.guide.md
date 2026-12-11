---
examples: [Default, Empty, Streaming]
---

## About

Conversation is the chat log that stays at the latest message. While an answer streams, the view follows it. When the reader scrolls up, it stops following and a button appears that brings them back.

It takes the place of `ChatBody` inside a `Chat`, between the header and the footer. The log inside it is the same `ChatBody`, with the scrolling behavior added. It holds no messages: the app renders them.

| Option | What it gives |
| --- | --- |
| `autoScrollKey` | When it changes, the view returns to the bottom, even after the reader scrolled up |
| `threshold` | How close to the bottom still counts as "at the bottom". 70px by default |
| `label` on the scroll button | Its name and tooltip, "Scroll to latest message" by default |
| `title` on the empty state | The greeting heading, "How can I help you today?" by default |

## Anatomy

| Element | Description |
| --- | --- |
| `Conversation` | Required. The wrapper that tracks where the reader is. |
| `ConversationContent` | Required. The scrolling log. Messages go inside it. |
| `ConversationScrollButton` | Optional. A small icon button at the bottom center, shown only while the reader is scrolled up. |
| `ConversationEmptyState` | Optional. The greeting for a chat with no messages, placed inside the content. |

## Best practices

- Do: Use for the message log of a `Chat` when answers stream or the history is long.
- Do: Pass the id of the last user message as `autoScrollKey`. Sending then always shows the answer.
- Do: Add `ConversationScrollButton`, so a reader who scrolled up has a way back.
- Do: Remount on a thread switch with a `key`, so the new thread opens at its latest message.
- Do: Put prompt pills under the greeting with `ChatSuggestions` and `placement='greeting'`.
- Don't: Use for a scrolling area outside the chat. Use `ScrollArea` instead.
- Don't: Use `ChatBody` and `Conversation` together. `ConversationContent` is the log.
- Don't: Change `autoScrollKey` on every piece of a streaming answer. It pulls a reader who scrolled up back down.

## Accessibility

Conversation keeps the log readable for everyone: it never moves a reader who chose to scroll away, and the way back is a real button.

### Keyboard

| Key | What it does |
| --- | --- |
| [[↑]] [[Page Up]] [[Home]] in the log | Scroll up and stop following the answer |
| [[Tab]] | Reaches the scroll button while it is shown |
| [[Enter]] or [[Space]] on the scroll button | Scrolls to the latest message |

### Focus

- The log can receive focus but is not a [[Tab]] stop. With keyboard focus it draws an inset ring.
- The scroll button exists only while the reader is scrolled up, so it is never an empty [[Tab]] stop.
- After the button is pressed it disappears, and focus moves to the end of the log. The next [[Tab]] goes on to the input.
- Typing in a field inside the log does not stop the following.

### Screen readers

- The log is announced as "Chat messages", and new messages are read as they arrive.
- The scroll button is named by its `label`, shown in a tooltip too.
- The greeting heading is a second-level heading.

### Your part

- Do: Set `aria-busy` on `ConversationContent` while an answer streams.
- Do: Pass `label` and `title` when the product is translated.
- Do: Give the log a `tabIndex` of 0 if keyboard users need to scroll a history that has nothing focusable in it.
- Don't: Force the view down while the reader is reading above. Change `autoScrollKey` only on a send.

## Related

- `Chat`: the panel the log sits in.
- `AssistantMessage`: an answer in the log.
- `UserMessage`: the user's message in the log.
- `ChatInput`: the composer under the log.
