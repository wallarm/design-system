# WallyAssistant — Analytics Gaps

The lab twin of `components/WallyAssistant`: the same targets and seams, on the lab parts. Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md) (Closed-Target Gaps). Covers `WallyAssistant`, its parts (`WallySuggestions`, `WallyContextChip`, `WallyPermissionsMenu`) and the L2 data views in this folder (`ChatViewProvider`, `ChatMessageView`, `ChatPartView`, `ChainOfThoughtView`, `ApprovalCardView`).

Audited: 2026-12-08 (WDS-211) · Owner: Design System team

## Already covered (not gaps)

| Target | Seam | Node |
|---|---|---|
| Panel root `data-*` / `aria-*` / `id` / `ref` / `className` | `WallyAssistant` `{...rest}` → `Chat` | `<section>` |
| Suggestion pills | `ChatSuggestionItem.attributes` (or `WallySuggestions` in your own layout) | pill `<button>` |
| Permission rows | `ChatToolPermission.attributes` | each row's switch `<input>` (lab ChatPermissionsItem, chat-permissions-api #3) |
| Context chip remove | `ChatContextItem.attributes` | the chip's remove `<button>` |
| Textarea, Send / Stop, permissions trigger | `input` slot composed from `useWallyComposerContext()` + `ChatInputTextarea`, `ChatInputSubmit`, `WallyPermissionsMenu trigger` (story "Analytics") | consumer nodes |
| Header, title, header actions, banners, input tools, empty state | Slot instances (`header`, `headerTitle`, `headerActions`, `footerStart`, `inputTools`, `emptyState`) | consumer nodes |
| Custom parts, step bodies, actions rows | Whatever `renderPart`, `renderStepContent`, `renderMessageActions` return | consumer nodes |
| View roots | `ApprovalCardView`, `ChainOfThoughtView` `{...rest}` | `div` / `ol` |

## Closed-target gaps

| Target | Callback workaround | Composition seam |
|---|---|---|
| Copy, thumbs | `onCopy(message, text)`, `onFeedback(message, value)` | `renderMessageActions` with `MessageAction`, or a tagged wrapper around the prebuilt nodes |
| Approval options | `onApprovalRespond(response, approval)` | `ApprovalCardView` children via `renderPart` |
| Retry | `onRetry(message, part)` | `renderPart` (error) with `AssistantMessageError action={<Button …/>}` |
| Scroll-to-latest button (always the default `ConversationScrollButton`) | — (pure UI scroll, no product event) | Custom layout with `Conversation` + `ConversationScrollButton` |
| Step and summary toggles, Show more | — | `renderPart` with `ChainOfThought*` or `UserMessageBubble showMore` |
| Links, inline-code copy and code-block copy inside markdown | — | `markdown` with `AssistantMessageMarkdown components={{ a, inlineCode, codeBlock }}` wrapping the exported parts |

## Rules

- No analytics-named props; `meta` is never written to the DOM; `data-analytics-props` is never parsed.
- `attributes` is plain data (no handlers); DS-owned props (`disabled`, `checked`, `data-testid`, …) win over it.
- Next decision point: when product asks for per-option analytics on the prebuilt approval card or message actions.
