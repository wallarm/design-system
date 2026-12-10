---
examples: [Default, Narrow, Handoff]
---

## About

WallySkeleton is the loading state of the Wally chat panel: gray placeholders in the shape of the empty chat, with its header, greeting, suggestions and input. It is shown in the place where `WallyAssistant` will appear.

One skeleton serves every loading stage: while the assistant's code downloads, while access is checked, while the connection opens. The placeholders do not animate, so replacing one stage with the next changes nothing on screen. It can be imported on its own, without loading the assistant.

| Option | What it gives |
| --- | --- |
| Size | It fills its parent. The parent sets the height |
| `aria-label` | The loading message for screen readers, "Loading Wally" by default |
| States | One. No animation and no controls |

## Best practices

- Do: Use while the Wally panel is not ready to show, at every loading stage.
- Do: Give the parent a height, the same one the chat will have. The skeleton fills it.
- Do: Show the same skeleton from the first moment to the last. The greeting placeholder has the size of Wally in the empty chat, so nothing moves when the chat appears.
- Don't: Use for a reply that is being written. `WallyAssistant` shows its own loader inside the conversation.
- Don't: Use for other loading content. Use `Skeleton` instead, or `Loader` for a short wait.
- Don't: Add a spinner or text on top. The skeleton is the whole loading state.

## Accessibility

WallySkeleton is announced as one loading status. It has nothing to focus and nothing to press.

### Screen readers

- The surface has the status role, the name "Loading Wally" and is marked busy.
- The placeholders inside are hidden from screen readers, so only the status is read.

### Your part

- Do: Pass a translated `aria-label` when the product is not in English.
- Do: Replace the skeleton with the chat in the same place, so the status ends when the chat is ready.
- Don't: Put buttons or links inside or over it.

## Related

- `WallyAssistant`: the chat panel the skeleton stands in for.
- `Skeleton`: placeholders for any other loading layout.
- `Loader`: a spinner for a short wait.
- `Chat`: the frame the skeleton is drawn in.
