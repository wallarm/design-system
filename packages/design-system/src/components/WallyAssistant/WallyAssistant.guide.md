---
examples: [Empty, Conversation, StreamingSimulation, Approval, ErrorState, Overrides, CustomLayout, InDrawer]
---

## About

WallyAssistant is the whole Wally chat panel in one component: the header, the conversation, the greeting with suggestions, the steps of the assistant's work, approval requests and the input. You give it the conversation as data and a few callbacks, and it draws everything.

It keeps no conversation state. The app holds the messages and passes a new snapshot on every change, also while a reply is streaming. Send is blocked while a reply is running or an approval is waiting; typing still works.

| Option | What it gives |
| --- | --- |
| `messages`, `status` | The conversation and whether a reply is running |
| `suggestions` | Pills under the greeting, and above the input after a reply |
| `permissions` with `onPermissionChange` | A button in the input that lists the always allowed tools |
| `context` with `onContextRemove` | Chips in the input for what the question is about |
| `onFeedback`, `onRetry`, `onStop` | Thumbs under answers, Retry on an error, a Stop button |
| `labels` | Every text in the panel, for translation |

## Best practices

- Do: Use for the standard Wally panel, in a `Drawer` or a side column.
- Do: Map your backend's messages to the chat data once, in one function, and spread the result into the component.
- Do: Keep ids stable. A message, a part and a step keep the same id from the first snapshot to the last.
- Do: Pass a callback only for what your backend supports. Without `onFeedback` there are no thumbs, without `onRetry` no Retry.
- Do: Change one piece through its slot (`headerActions`, `emptyState`, `renderPart`) before you rebuild the panel.
- Don't: Use for a chat with another layout, such as a full page. Use `Chat`, `Conversation` and `ChatInput` instead, with `ChatMessageView` for the messages.
- Don't: Use for the time before the panel is ready. Use `WallySkeleton` instead.
- Don't: Keep an optimistic copy of an approval or a rating in the app's view. The panel shows what the next snapshot says.

## Content

- The greeting is a short question: "How can I help you today?".
- A suggestion is a full request the user could have typed: "Show blocked attacks for the last 24 hours".
- A step label says what was done, in the past tense when it is over: "Searched attacks".
- Keep the disclaimer under the input. It says that Wally can make mistakes.

## Accessibility

WallyAssistant is built from the chat components, so the regions, the message names and the keys come with it. Every name it announces is in `labels`.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves through the header actions, the messages' controls, the suggestions and the input |
| [[Enter]] in the input | Sends the message |
| [[Shift]] [[Enter]] in the input | Starts a new line |
| [[Esc]] in the input | Stops the reply while one is running, when `onStop` is set |

### Focus

- In a `Drawer` or a `Dialog`, [[Esc]] in the input stops a running reply and leaves the drawer open.
- When an approval card you answered leaves the area above the input and another is waiting, focus moves to the next card.
- `textareaRef` gives you the input, to focus it after the panel opens or the thread changes.

### Screen readers

- The panel is a region named "Wally chat". The conversation is a log named "Chat messages", marked busy while a reply is being written.
- Each message is an article named "You" or "Wally".
- The input is named "Message Wally", and the disclaimer is read as its description.

### Your part

- Do: Translate `labels` as a whole, the names for screen readers included.
- Do: Give every button you add to `headerActions` or `inputTools` an `aria-label` when it has only an icon.
- Do: Remount the panel with a new `key` when the user switches threads.
- Don't: Replace the input through `input` without wiring its value, send and stop yourself.

## Related

- `WallySkeleton`: the loading state of the panel.
- `Chat`: the frame, for a chat with your own layout.
- `ApprovalCard`: the request the panel shows above the input.
- `AssistantMessage`: the answer, with its text and actions.

Footer suggestions and docked approvals use the shared Collapse panel timing, with their spacing inside the clipped area. Items fade and remain inert during exit, then unmount. An approval keeps its measured pending height after resolving, until the dock closes; this prevents the composer from jumping during the decision. Reduced motion keeps the fade and removes the height transition. The empty state and the first conversation fade in. The existing stick-to-bottom observer and spring remain responsible for scroll position.

Message entrances share an opacity transition with optional small translation. WallyAssistant treats its initial rows as history and only animates subsequently mounted rows; remount with `key={threadId}` when switching threads. Streaming updates keep their existing DOM nodes and do not animate text. Resolved approvals and completed actions fade in, and the scroll-to-latest anchor fades and scales in. Reduced motion keeps opacity changes and drops translation and scale.
