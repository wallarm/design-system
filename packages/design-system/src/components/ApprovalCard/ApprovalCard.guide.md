---
examples: [WithRequester, PendingLongText, PendingWithCodeSnippet, Loading, Approved, Rejected]
---

## About

ApprovalCard asks the user to allow an action Wally wants to take, such as a tool call or a config change, before it runs. It lives in the chat: inside an `AssistantMessage`, or docked above the `ChatInput` while the run waits.

The app owns the decision. While `status` is `pending` the card shows what you put in it: the request and the buttons. Once the app sets `approved` or `rejected`, the card folds into a one-line status, so the buttons cannot be pressed twice.

| Option | What it gives |
| --- | --- |
| `status='pending'` | The request and its buttons. The default |
| `status='approved'` | One line with a green check and "Approved" |
| `status='rejected'` | One line with a red cross and "Rejected" |
| `caption` | The line above the card, "Requires your approval" by default. `null` hides it |
| `approvedLabel`, `rejectedLabel` | Your own words for the resolved line |

## Anatomy

| Element | Description |
| --- | --- |
| `ApprovalCard` | Required. The caption, the card surface and the resolved status line. |
| `ApprovalCardContent` | Required. What Wally wants to do: text, and a `CodeSnippet` for exact arguments. |
| `ApprovalCardActions` | Required. The row of buttons, composed from `Button`, `SplitButton` and `DropdownMenu`. |

## Best practices

- Do: Use when an agent needs a yes or a no from the user before it acts.
- Do: Put the approve action first and Reject second, as a secondary neutral `Button`.
- Do: Offer scopes through a `SplitButton`: "Always allow in this session" as the main action, "Allow once" in its menu.
- Do: Disable the buttons while the decision is being sent. The card has no loading state of its own.
- Do: Open the content with the agent's `AgentItem` when an agent other than Wally asks.
- Don't: Use for a confirmation the user started themselves, like deleting a rule. Use `Dialog` instead.
- Don't: Use to report something that already happened. Use `Alert` or `Toast` instead.
- Don't: Remove the card after the decision. Set `status` and let it show the outcome in place.

## Content

- Say the action, its target and its reach: "Add 203.0.113.42 to the denylist on all applications".
- Put a command or arguments the user should read exactly in a `CodeSnippet` under the text.
- Label the buttons with the scope of the permission: "Allow once", "Always allow in this session", "Reject".

### Say exactly what will happen

The user approves what they read, so the request names the action and its target.

```dodont
do: SpecificRequest | The request names the address and where the change applies.
dont: VagueRequest | A question with no details cannot be judged, so the user approves blind.
```

## Accessibility

ApprovalCard is a labeled group that announces its outcome. The buttons are your own, so they bring the standard `Button` keyboard.

### Focus

- The card itself takes no focus while pending. [[Tab]] goes through the buttons you put in it.
- When the card resolves while focus is on one of its buttons, focus moves to the status line instead of being lost.
- When the app resolves the card while focus is elsewhere, focus stays where it is.

### Screen readers

- The card is a group named by its caption. With the caption hidden, pass an `aria-label`.
- The resolved line sits in a live status region, so "Approved" or "Rejected" is announced when it appears.
- The outcome is an icon plus a word, never color alone.

### Your part

- Do: Give the icon-only half of a `SplitButton` an `aria-label`, for example "More approval options".
- Do: Keep the caption, or pass `aria-label` when you hide it.
- Do: Resolve the card in place, so the announcement and the focus handoff work.
- Don't: Unmount the card on click. Focus is then lost.

## Related

- `AssistantMessage`: the message a card sits in when the request is part of an answer.
- `Chat`: its footer holds a card docked above the input.
- `ChatPermissions`: the list of tools that no longer need to ask.
- `Dialog`: a confirmation for an action the user started.
