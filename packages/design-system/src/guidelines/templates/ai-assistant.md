---
title: AI assistant
description: Use when building an AI security assistant screen: a full-page Wally conversation with reasoning and approvals, or Wally docked beside a product page.
components: [AppShell, AppShellHeader, AppShellRail, AppShellRemote, AppShellAside, TopHeader, NavRail, Chat, ChatHeader, ChatHeaderTitle, ChatHeaderActions, ChatFooter, ChatSuggestions, ChatSuggestion, ChatTrigger, Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton, UserMessage, UserMessageBubble, AssistantMessage, AssistantMessageContent, AssistantMessageMarkdown, ChainOfThought, ChainOfThoughtStep, MessageActions, MessageAction, MessageTimestamp, ApprovalCard, ApprovalCardContent, ApprovalCardActions, ChatInput, ChatInputTextarea, ChatInputSubmit, ChatPermissions, ChatPermissionsTrigger, ChatPermissionsContent, ChatPermissionsItem, Select, Copyable, InlineCodeSnippet, NotificationCenter, RemoteShell, Page, Table, DropdownMenu, Badge, Ip, HttpMethod, FormatDateTime]
keywords: [ai, assistant, wally, copilot, chat, conversation, agent, llm, reasoning, chain of thought, approval, human in the loop, streaming, prompts, suggestions, side panel, docked chat]
order: 60
---

# AI assistant

Wally, the security assistant, in two places: as a full page, and as a panel next to a product page. The screen only draws the conversation. Your app supplies the messages, the steps, the approvals and the run state.

## What it shows

- The console frame from [Application layout](../patterns/app-layout.md). The chat fills the page (`AppShellRemote`) or sits in the side panel (`AppShellAside`), opened by `ChatTrigger`.
- One turn of a conversation: the question (`UserMessage`), then the answer (`AssistantMessage`) with its steps (`ChainOfThought`), a text answer with a table, and the actions under it (`MessageActions`).
- Asking a person first: an `ApprovalCard` waits above the input. Allow or Reject settles it in place.
- The newest message stays in view (`Conversation`, `ConversationScrollButton`). On a wide page the messages keep a comfortable reading width.
- A reply in progress: the running step shimmers, the answer streams in, and Stop takes the place of Send.
- The input (`ChatInput`): which tools Wally may use (`ChatPermissions`) and a chip with the record the analyst picked.
- The panel variant keeps a whole [Resource list page](../patterns/resource-list-page.md) beside the chat. The row menu of its [Entity table](../patterns/entity-table.md) has "Ask Wally", which attaches the row to the chat.
- Before the first message: `ConversationEmptyState` with the Wally character and prompts to start from.

## Examples

The full-page investigation: reasoning, a summary and a denylist change waiting for approval.

```story
Default
```

Wally docked beside the Attacks page, with the picked attack attached as context.

```story
DockedPanel
```

A reply in flight: the running step, a streaming answer and Stop.

```story
Streaming
```

The landing state before the first message, with suggested prompts.

```story
Empty
```

## Related

- [Application layout](../patterns/app-layout.md)
- [Resource list page](../patterns/resource-list-page.md)
- [Entity table](../patterns/entity-table.md)
- [Filtering](../patterns/filtering.md)
- [Empty states](../patterns/empty-states.md)
