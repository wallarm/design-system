---
examples: [WithReasoning, WithActionsVisible, WithApproval, Streaming, Loading, ErrorState, Markdown, MarkdownStreaming]
---

## About

AssistantMessage is one answer from Wally in the chat: the text, and whatever led up to it. It is left-aligned and has no bubble, which sets it apart from the user's own `UserMessage`.

It is a frame for parts stacked in a fixed order: the reasoning, an approval request, the answer, then the actions row. The message spaces them itself. The answer text is markdown, rendered by `AssistantMessageMarkdown` or by your own renderer.

| Option | What it gives |
| --- | --- |
| `AssistantMessageMarkdown` with `text` | Markdown shown with design-system elements: lists, tables, code, links |
| `streaming` on the markdown | A growing answer that renders cleanly while its last block is unfinished |
| `variant='chain-of-thought'` on the markdown | Smaller links and muted code, for text inside a `ChainOfThought` step |
| `AssistantMessageLoader` | The "Working..." row before the first output |
| `AssistantMessageError` with `action` | A failed answer with your own Retry button |

## Anatomy

| Element | Description |
| --- | --- |
| `AssistantMessage` | Required. The frame of one answer. |
| `ChainOfThought` | Optional. The steps Wally took, above the answer. |
| `ApprovalCard` | Optional. A request that waits for the user, stretched to the message width. |
| `AssistantMessageContent` | Required once there is text. Spaces and styles the answer's paragraphs, headings and lists. |
| `AssistantMessageMarkdown` | Optional. Turns a markdown string into the answer, inside the content. |
| `AssistantMessageLoader` | Optional. Shown alone, before anything has arrived. |
| `AssistantMessageError` | Optional. Goes after whatever text arrived before the failure. |
| `MessageActions` | Optional. Copy, feedback and the timestamp, under the answer. |

## Best practices

- Do: Use for every reply from Wally in a `Chat`, one message per answer.
- Do: Keep the order: reasoning, approval, answer, actions. The spacing is built for it.
- Do: Pass the whole text so far to `AssistantMessageMarkdown`, with `streaming` while it grows. Never pass only the new piece.
- Do: Show only the loader until the first output, then replace it with the real parts.
- Do: Keep the text that already arrived when an answer fails, and put the error after it.
- Don't: Use for the user's own words. Use `UserMessage` instead.
- Don't: Build the whole chat from these parts when the standard one fits. Use `WallyAssistant` instead.
- Don't: Render the model's output as raw HTML. `AssistantMessageMarkdown` drops HTML, unsafe links and images for a reason.

## Content

- The loader says what is happening in a word or two: "Working...". Pass children to change it.
- An error says what went wrong in one plain sentence: "The connection was lost before the answer finished."

## Accessibility

AssistantMessage is an article named "Wally", so a screen reader user can jump from answer to answer. Its own parts are text; the keys belong to the buttons and links placed inside.

### Focus

- The message takes no focus. [[Tab]] goes through what is inside: a collapsible step, links, the copy button of a code block, the actions row.
- A link in the answer draws a 3px ring on keyboard focus.

### Screen readers

- The loader is a status region, so "Working..." is announced without moving focus.
- The error is an alert and is announced as soon as it appears.
- A link to another site opens in a new tab. An image in the model's text is shown as its alt text.
- A task list item is read as a checked or unchecked checkbox that cannot be changed.

### Your part

- Do: Set `aria-busy` on the message while the answer streams, and remove it when it ends.
- Do: Give the Retry button a text label.
- Do: Pass your router's link through `components` for in-app paths. A plain link reloads the page.
- Don't: Leave the article named "Wally" for another assistant. Pass `aria-label`.

## Related

- `UserMessage`: the user's side of the conversation.
- `ChainOfThought`: the steps shown above the answer.
- `MessageActions`: the row of actions under the answer.
- `WallyAssistant`: the whole chat, already wired.

Set `live` only for a newly arriving message. It is frozen at mount: later text updates do not restart the entrance, and restored messages should leave it false. Reduced motion retains the fade without the small translation.
