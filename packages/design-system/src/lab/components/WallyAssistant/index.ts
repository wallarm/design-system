// The DS WallyAssistant's exports. Twinned (the DS file with its imports on the lab twins): the
// panel, the data views and the context they read (it defaults the markdown to the lab
// AssistantMessageMarkdown), and the parts that compose an Ark-built DS part (suggestions on the
// lab Chat, the permissions menu on the lab ChatPermissions and Separator, code highlighting on the
// lab CodeSnippet). The rest is the DS files, re-exported: hooks, model, labels, the composer
// context, withItemAttributes and WallyContextChip (Badge and TagClose: no Ark). The mocks stay at
// components/WallyAssistant/mocks.
export {
  useApprovalDockFocus,
  useChatLabels,
  useWallyComposer,
  type WallyComposer,
  type WallyComposerOptions,
} from '../../../components/WallyAssistant/hooks';
export { withItemAttributes } from '../../../components/WallyAssistant/lib';
export {
  type ChatViewState,
  copyTextOf,
  deriveChatState,
} from '../../../components/WallyAssistant/model/deriveChatState';
export {
  type ChatLabels,
  DEFAULT_CHAT_LABELS,
} from '../../../components/WallyAssistant/model/labels';
export type {
  ChatApprovalOption,
  ChatApprovalOptionKind,
  ChatApprovalPart,
  ChatApprovalResponse,
  ChatApprovalStatus,
  ChatAssistantMessage,
  ChatAssistantPart,
  ChatChainOfThoughtPart,
  ChatContextItem,
  ChatCustomPart,
  ChatErrorPart,
  ChatFeedback,
  ChatIconKey,
  ChatId,
  ChatItemAttributes,
  ChatMessage,
  ChatMeta,
  ChatOpen,
  ChatPart,
  ChatSnapshot,
  ChatStatus,
  ChatStep,
  ChatStepKind,
  ChatStepStatus,
  ChatSuggestionItem,
  ChatTextPart,
  ChatToolPermission,
  ChatUserMessage,
  ChatUserPart,
} from '../../../components/WallyAssistant/model/model';
export {
  WallyContextChip,
  type WallyContextChipProps,
} from '../../../components/WallyAssistant/parts/WallyContextChip';
export {
  useWallyComposerContext,
  WallyComposerProvider,
  type WallyComposerProviderProps,
} from '../../../components/WallyAssistant/WallyComposerContext';
export { ApprovalCardView, type ApprovalCardViewProps } from './ApprovalCardView';
export { ChainOfThoughtView, type ChainOfThoughtViewProps } from './ChainOfThoughtView';
export { ChatMessageView, type ChatMessageViewProps } from './ChatMessageView';
export { ChatPartView, type ChatPartViewProps } from './ChatPartView';
export type {
  ChatMarkdownProps,
  ChatMessageActionNodes,
  ChatPartRenderContext,
  ChatStepRenderContext,
  ChatViewConfig,
} from './ChatViewContext';
export { ChatViewProvider, type ChatViewProviderProps } from './ChatViewProvider';
export { WallyAssistant, type WallyAssistantProps } from './WallyAssistant';
export { WallyCodeHighlighting, type WallyCodeHighlightingProps } from './WallyCodeHighlighting';
export { WallyPermissionsMenu, type WallyPermissionsMenuProps } from './WallyPermissionsMenu';
export { WallySuggestions, type WallySuggestionsProps } from './WallySuggestions';
