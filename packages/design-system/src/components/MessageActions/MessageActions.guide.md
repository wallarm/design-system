---
examples: [Wally, User, Visible, PressedFeedback]
---

## About

MessageActions is the small row under a chat message: copy, thumbs up and down, a more menu and the time the message was sent. It belongs to `UserMessage` and `AssistantMessage` and has no use outside a conversation.

The row holds no state of its own. Each action is a ghost icon button, and you compose what it does: copy with `Copyable`, a menu with `DropdownMenu`, feedback with `aria-pressed`. The row stays hidden until its message is hovered or focused, and keeps its height, so the conversation never jumps.

| Option | What it gives |
| --- | --- |
| `visible` | The row is always shown, for the latest answer |
| `aria-label` on an action | The name of the button and the text of its tooltip |
| `aria-pressed` on an action | A pressed look, for the thumb the user picked |
| `dateTime` on the timestamp | The exact time behind a short text like "2m ago" |

## Anatomy

| Element | Description |
| --- | --- |
| `MessageActions` | Required. The row. It groups the actions and shows or hides them. |
| `MessageAction` | Optional. One icon button with a tooltip. |
| `MessageTimestamp` | Optional. The time of the message, as text you format yourself. |

## Best practices

- Do: Use for the quick actions on one chat message: copy, rate, a short menu.
- Do: Keep the order. Under an answer: Copy, thumbs, more, then the time. Under a user message: the time, then Copy.
- Do: Set `visible` on the latest answer, so its actions are found without hovering.
- Do: Wrap the Copy action in `Copyable` and use `CopyableIcon` inside it. The icon turns into a check when the text is copied.
- Do: Put rare actions such as "Regenerate" in a `DropdownMenu` behind one more action.
- Don't: Use for the main actions of a page or a card. Use `Button` instead.
- Don't: Use for an approval inside the chat. Use `ApprovalCard` instead.
- Don't: Place the row outside a message. It appears on hover only inside `UserMessage`, `AssistantMessage` or your own element with the `group/message` class.

### Show which rating was given

A thumb that was clicked stays pressed, through `aria-pressed`.

```dodont
do: PressedThumb | The pressed thumb shows the rating that was sent.
dont: NoPressedThumb | Nothing shows that a rating was given, so the user clicks again.
```

## Content

- Name an action by what it does, in one or two words: "Copy", "Good response", "More actions".
- Keep the timestamp short and relative: "2m ago". Put the exact time in `dateTime`.

## Accessibility

Every action is a native button, and the row is announced as a toolbar named "Message actions".

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Enters the row once, then moves past it |
| [[←]] / [[→]], [[Home]] / [[End]] | Moves between actions |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] | Runs the action |
| [[Space]] | Runs the action |

### Focus

- A hidden row is transparent, not removed. Its last focused action stays in the tab order, and the row appears as soon as focus enters it.
- On touch screens, where there is no hover, the row is always shown.

### Screen readers

- The `aria-label` of an action is its accessible name. The same text is shown as the tooltip.
- A feedback action with `aria-pressed` is announced as pressed or not pressed.
- The timestamp is a `<time>` element. Screen readers read its text.

### Your part

- Do: Give every action an `aria-label`. It is required, and there is no visible caption to fall back on.
- Do: Set `aria-pressed` on both thumbs, true on the one that was picked.
- Do: Translate the row's own `aria-label` when the product is not in English.
- Don't: Show a rating by color alone. The pressed state carries it.

## Related

- `AssistantMessage`: the answer the row sits under.
- `UserMessage`: the user's message, with the time and Copy.
- `Copyable`: the copy behavior behind the Copy action.
- `DropdownMenu`: the menu behind the more action.
