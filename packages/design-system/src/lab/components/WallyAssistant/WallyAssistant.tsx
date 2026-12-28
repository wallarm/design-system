// components/WallyAssistant/WallyAssistant.tsx on the lab twins: only the import lines change.
import { type FC, type ReactNode, type Ref, useState } from 'react';

import {
  useApprovalDockFocus,
  useChatLabels,
  useWallyComposer,
} from '../../../components/WallyAssistant/hooks';
import type {
  ChatContextItem,
  ChatMessage,
  ChatStatus,
  ChatSuggestionItem,
  ChatToolPermission,
} from '../../../components/WallyAssistant/model/model';
import { WallyContextChip } from '../../../components/WallyAssistant/parts/WallyContextChip';
import { WallyComposerProvider } from '../../../components/WallyAssistant/WallyComposerContext';
import { cn } from '../../../utils/cn';
import {
  Chat,
  ChatFooter,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderTitle,
  type ChatProps,
} from '../Chat';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '../Conversation';
import { ChatMessageView } from './ChatMessageView';
import { ChatPartView } from './ChatPartView';
import type { ChatViewConfig } from './ChatViewContext';
import { ChatViewProvider } from './ChatViewProvider';
import { WallyCodeHighlighting } from './WallyCodeHighlighting';
import { WallyFooterSection } from './WallyFooterSection';
import { WallyPermissionsMenu } from './WallyPermissionsMenu';
import { WallySuggestions } from './WallySuggestions';

/** DOM attribute names WallyAssistant keeps for its own props (now or later); they never reach the root. */
export type WallyAssistantReservedProps =
  | 'children'
  | 'onSubmit'
  | 'onCopy'
  | 'title'
  | 'defaultValue'
  | 'onError';

/** WallyAssistant's own props (everything that isn't a `Chat` root attribute). */
export interface WallyAssistantOwnProps extends Omit<ChatViewConfig, 'status'> {
  // ── data (a ChatSnapshot spreads straight in)
  messages: readonly ChatMessage[];
  /** Default 'ready'. */
  status?: ChatStatus;
  /** Each item's `attributes` land on its pill. */
  suggestions?: readonly ChatSuggestionItem[];
  /** Each item's `attributes` land on its switch row. */
  permissions?: readonly ChatToolPermission[];
  /** Each item's `attributes` land on its remove button. */
  context?: readonly ChatContextItem[];

  // ── draft: controlled when `value` is set; otherwise internal and cleared after a send
  value?: string;
  onValueChange?: (value: string) => void;
  /** Disables the textarea, Send and the suggestion pills (e.g. `!agent.isReady`). */
  disabled?: boolean;
  /** Focus management, e.g. focus the input after a thread switch. */
  textareaRef?: Ref<HTMLTextAreaElement>;

  // ── composer callbacks: a missing callback hides or disables its control
  /** Trimmed text. Not called when empty, while running, while an approval is pending, or when disabled. */
  onSubmit: (text: string) => void;
  /** Stop button, and Esc in the textarea while running (also inside a Drawer/Dialog: ChatInput
   *  claims that Esc from the layer, so no host recipe is needed). */
  onStop?: () => void;
  /** Default: onSubmit(suggestion.prompt ?? suggestion.label). */
  onSuggestionSelect?: (suggestion: ChatSuggestionItem) => void;
  /** Absent, or no permissions → no permissions button in the input. */
  onPermissionChange?: (permission: ChatToolPermission, allowed: boolean) => void;
  /** Absent → context chips aren't removable. */
  onContextRemove?: (item: ChatContextItem) => void;

  // ── slots: undefined = default, null = none, a node replaces it
  header?: ReactNode;
  /** ChatHeaderTitle children, e.g. a thread Select (Figma Variant2). */
  headerTitle?: ReactNode;
  /** New chat, history, close: your Buttons, so analytics land on them. */
  headerActions?: ReactNode;
  /** Replaces the greeting and its pills (e.g. a history-loading state). */
  emptyState?: ReactNode;
  /** Top of ChatFooter, above the suggestions (banners). */
  footerStart?: ReactNode;
  /** Extra toolbar items in the input, between permissions and Send. */
  inputTools?: ReactNode;
  /** Replaces the whole ChatInput composition. Read the panel's composer with
   *  `useWallyComposerContext()` (draft, submit, `inputProps`, `submitProps`). */
  input?: ReactNode;
}

export interface WallyAssistantProps
  extends Omit<ChatProps, WallyAssistantReservedProps>, WallyAssistantOwnProps {}

/**
 * The closed Wally panel (Figma 2:42): data and callbacks in, the whole chat out. A composition of
 * exported hooks (`useWallyComposer`, `useChatLabels`, `useApprovalDockFocus`) and parts
 * (`WallySuggestions`, `WallyContextChip`, `WallyPermissionsMenu`, `WallyCodeHighlighting`, `Chat*`,
 * `Conversation*`, `ChatMessageView`, `ChatPartView`, `ChatInput*`), so a custom layout reuses every
 * rule. Send stays blocked while the last message has a pending approval; a resolved card stays
 * docked until the next message.
 */
export const WallyAssistant: FC<WallyAssistantProps> = ({
  messages,
  status = 'ready',
  suggestions,
  permissions,
  context,
  value,
  onValueChange,
  disabled,
  textareaRef,
  onSubmit,
  onStop,
  onSuggestionSelect,
  onPermissionChange,
  onContextRemove,
  header,
  headerTitle,
  headerActions,
  emptyState,
  footerStart,
  inputTools,
  input,
  labels: labelsProp,
  icons,
  markdown,
  formatTimestamp,
  approvalPlacement = 'docked',
  renderPart,
  renderStepContent,
  renderMessageActions,
  onApprovalRespond,
  onFeedback,
  onCopy,
  onRetry,
  background,
  ...rest
}) => {
  const labels = useChatLabels(labelsProp);
  const composer = useWallyComposer({
    messages,
    status,
    approvalPlacement,
    value,
    onValueChange,
    disabled,
    onSubmit,
    onStop,
    onSuggestionSelect,
  });
  const { state } = composer;
  const [initialMessageIds] = useState(() => new Set(state.rows.map(row => row.id)));
  const lastRow = state.rows[state.rows.length - 1];
  const { ref: footerRef, onFocus: onFooterFocus, onBlur: onFooterBlur } = useApprovalDockFocus();

  const pills = (placement: 'greeting' | 'footer') => (
    <WallySuggestions
      items={suggestions ?? []}
      placement={placement}
      label={labels.suggestions}
      disabled={disabled}
      onSelect={composer.selectSuggestion}
    />
  );

  return (
    <ChatViewProvider
      status={status}
      labels={labelsProp}
      icons={icons}
      markdown={markdown}
      formatTimestamp={formatTimestamp}
      approvalPlacement={approvalPlacement}
      renderPart={renderPart}
      renderStepContent={renderStepContent}
      renderMessageActions={renderMessageActions}
      onApprovalRespond={onApprovalRespond}
      onFeedback={onFeedback}
      onCopy={onCopy}
      onRetry={onRetry}
    >
      <WallyComposerProvider value={composer}>
        <WallyCodeHighlighting>
          <Chat
            aria-label={labels.region}
            {...rest}
            background={background ?? (state.empty ? 'strong' : 'subtle')}
          >
            {header !== undefined ? (
              header
            ) : (
              <ChatHeader>
                <ChatHeaderTitle label={labels.title}>{headerTitle}</ChatHeaderTitle>
                {headerActions != null && <ChatHeaderActions>{headerActions}</ChatHeaderActions>}
              </ChatHeader>
            )}
            <Conversation autoScrollKey={state.lastUserMessageId}>
              <ConversationContent aria-label={labels.log} aria-busy={state.busy}>
                <div
                  key={state.empty ? 'empty' : 'rows'}
                  className={cn(
                    'flex flex-col',
                    state.empty && 'transition-opacity duration-fade ease-out starting:opacity-0',
                  )}
                >
                  {state.empty ? (
                    emptyState !== undefined ? (
                      emptyState
                    ) : (
                      <ConversationEmptyState title={labels.greeting}>
                        {pills('greeting')}
                      </ConversationEmptyState>
                    )
                  ) : (
                    state.rows.map((m, i) => (
                      <ChatMessageView
                        key={m.id}
                        message={m}
                        live={!initialMessageIds.has(m.id)}
                        index={i}
                        isLast={i === state.rows.length - 1}
                      />
                    ))
                  )}
                </div>
              </ConversationContent>
              <ConversationScrollButton label={labels.scrollToBottom} />
            </Conversation>
            <ChatFooter
              className='gap-0'
              ref={footerRef}
              onFocus={onFooterFocus}
              onBlur={onFooterBlur}
            >
              {footerStart != null && <div className='mb-16'>{footerStart}</div>}
              <WallyFooterSection
                slot='footer-suggestions'
                open={
                  !state.empty && !state.running && !state.awaitingApproval && !!suggestions?.length
                }
              >
                {pills('footer')}
              </WallyFooterSection>
              <WallyFooterSection
                slot='footer-approvals'
                open={!!state.dockedApprovals.length}
                reserveHeight
              >
                {lastRow &&
                  state.dockedApprovals.map(a => (
                    <ChatPartView key={a.id} part={a} message={lastRow} isLast placement='docked' />
                  ))}
              </WallyFooterSection>
              {input !== undefined ? (
                input
              ) : (
                <ChatInput
                  {...composer.inputProps}
                  disclaimer={labels.disclaimer}
                  context={
                    context?.length
                      ? context.map((item, i) => (
                          <WallyContextChip
                            key={item.id}
                            index={i}
                            item={item}
                            icons={icons}
                            label={labels.removeContext(item.label)}
                            onRemove={onContextRemove}
                          />
                        ))
                      : undefined
                  }
                >
                  <ChatInputTextarea
                    ref={textareaRef}
                    placeholder={labels.placeholder}
                    aria-label={labels.input}
                  />
                  {permissions?.length && onPermissionChange ? (
                    <WallyPermissionsMenu
                      items={permissions}
                      labels={labels}
                      onChange={onPermissionChange}
                    />
                  ) : null}
                  {inputTools}
                  <ChatInputSubmit
                    sendLabel={labels.send}
                    stopLabel={labels.stop}
                    // Stop stays usable while the reply streams.
                    {...composer.submitProps}
                  />
                </ChatInput>
              )}
            </ChatFooter>
          </Chat>
        </WallyCodeHighlighting>
      </WallyComposerProvider>
    </ChatViewProvider>
  );
};

WallyAssistant.displayName = 'WallyAssistant';
