---
examples: [Short, Multiline, LongCollapsed, WithActions, CustomShowMore]
---

## About

UserMessage is a message the user sent in a chat: a light brand bubble at the right edge of the conversation. Its sibling is `AssistantMessage`, the answer, which has no bubble and sits at the left.

The bubble shows the text exactly as typed, with its line breaks and indentation. A long message is cut at 11 lines under a fade, with a "Show more" toggle that opens and closes it.

| Option | What it gives |
| --- | --- |
| Text in `UserMessageBubble` | The message, with its whitespace kept |
| `showMore` | Your own toggle, with other labels or tracking attributes; `null` for no toggle |
| `showMoreLabel`, `showLessLabel` | The two labels of the toggle |
| A `MessageActions` row | The time and Copy under the bubble, shown on hover or focus |

## Anatomy

| Element | Description |
| --- | --- |
| `UserMessage` | Required. The message itself. It aligns its content to the right. |
| `UserMessageBubble` | Required. The bubble with the text. It adds the fade and the toggle when the text is long. |
| `UserMessageShowMore` | Optional. The toggle. The bubble renders one by default. |
| `MessageActions` | Optional. The row under the bubble: the time, then Copy. |

## Best practices

- Do: Use for every message the user sends in a chat, as plain text.
- Do: Pass the text as it was typed. The bubble keeps line breaks, so a pasted list or a log stays readable.
- Do: Put a `MessageActions` row after the bubble, with the time first and Copy second.
- Do: Leave the "Show more" toggle on. A long paste then takes 11 lines, not the whole screen.
- Don't: Use for the assistant's answers. Use `AssistantMessage` instead.
- Don't: Use for a request to confirm an action. Use `ApprovalCard` instead.
- Don't: Pass `showMore={null}` for text that can be long. The text is still cut at 11 lines, with no way to open it.

## Content

- The text is the user's own words. Do not trim, reformat or correct it.
- Keep the toggle labels short and paired: "Show more" and "Show less".

## Accessibility

UserMessage is an article named "You", so a screen reader user can tell who wrote each message. The only control of its own is the "Show more" toggle, a native button.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the "Show more" toggle, then to the actions under the bubble |
| [[Enter]] | Opens or closes the long text |
| [[Space]] | Opens or closes the long text |

### Focus

- Keyboard focus draws a 3px ring around the toggle.
- The toggle is present only when the text is longer than 11 lines.
- Focus inside the message reveals its `MessageActions` row.

### Screen readers

- The message is an `<article>` with the name "You".
- The toggle says whether the text is open through `aria-expanded`, and points at the text it controls.
- The clipped part of a long message is hidden only visually. A screen reader reads the whole text.

### Your part

- Do: Pass a translated `aria-label` to `UserMessage` when the product is not in English.
- Do: Keep the toggle labels as text. The label is the accessible name.
- Do: Give the Copy action in the row an `aria-label`.
- Don't: Replace the toggle with an element that is not a button.

## Related

- `AssistantMessage`: the answer to the message.
- `MessageActions`: the row with the time and Copy.
- `Conversation`: the scrolling list the messages sit in.
- `WallyAssistant`: the whole chat panel, which renders user messages for you.

Set `live` only for a newly arriving message. It is frozen at mount: later text updates do not restart the entrance, and restored messages should leave it false. Reduced motion retains the fade without the small translation.
