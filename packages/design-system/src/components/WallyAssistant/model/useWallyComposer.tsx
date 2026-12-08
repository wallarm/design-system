import { createContext, type FC, type ReactNode, useContext, useState } from 'react';
import { type ChatViewState, deriveChatState } from './deriveChatState';
import type { ChatMessage, ChatStatus, ChatSuggestionItem } from './model';

export interface WallyComposerOptions {
  messages: readonly ChatMessage[];
  /** Default 'ready'. */
  status?: ChatStatus;
  /** Default 'docked'. */
  approvalPlacement?: 'docked' | 'inline';
  /** Controlled draft when set; otherwise internal and cleared after a send. */
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  /** Trimmed text. Not called when empty, disabled, running or awaiting an approval. */
  onSubmit: (text: string) => void;
  onStop?: () => void;
  /** Default: submit(suggestion.prompt ?? suggestion.label). */
  onSuggestionSelect?: (suggestion: ChatSuggestionItem) => void;
}

export interface WallyComposer {
  state: ChatViewState;
  draft: string;
  setDraft: (value: string) => void;
  submit: (text: string) => void;
  selectSuggestion: (suggestion: ChatSuggestionItem) => void;
  /** The draft has text and a send would go through. */
  canSend: boolean;
  /** Spread on `ChatInput`. */
  inputProps: {
    value: string;
    onValueChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onStop?: () => void;
    isRunning: boolean;
    disabled?: boolean;
  };
  /** Spread on `ChatInputSubmit` (Stop stays usable while the reply streams). */
  submitProps: { disabled: boolean };
}

/** The composer's state and rules — the same ones `WallyAssistant` uses. */
export const useWallyComposer = ({
  messages,
  status = 'ready',
  approvalPlacement = 'docked',
  value,
  onValueChange,
  disabled,
  onSubmit,
  onStop,
  onSuggestionSelect,
}: WallyComposerOptions): WallyComposer => {
  const [innerDraft, setInnerDraft] = useState('');
  const state = deriveChatState(messages, status, approvalPlacement);
  const draft = value ?? innerDraft;
  const blocked = !!disabled || state.running || state.awaitingApproval;

  const setDraft = (next: string) => {
    if (value === undefined) setInnerDraft(next);
    onValueChange?.(next);
  };

  const submit = (text: string) => {
    const trimmed = text.trim();
    // Enter still requests a submit while an approval is pending: guard here too.
    if (!trimmed || blocked) return;
    onSubmit(trimmed);
    if (value === undefined) setInnerDraft('');
  };

  return {
    state,
    draft,
    setDraft,
    submit,
    selectSuggestion: s =>
      onSuggestionSelect ? onSuggestionSelect(s) : submit(s.prompt ?? s.label),
    canSend: !!draft.trim() && !blocked,
    inputProps: {
      value: draft,
      onValueChange: setDraft,
      onSubmit: submit,
      onStop,
      isRunning: state.running,
      disabled,
    },
    submitProps: { disabled: state.awaitingApproval && !state.running },
  };
};

const WallyComposerContext = createContext<WallyComposer | null>(null);

/** Shares one composer with custom parts (`input`, `footerStart`, …). `WallyAssistant` provides it. */
export const WallyComposerProvider: FC<{ value: WallyComposer; children: ReactNode }> = ({
  value,
  children,
}) => <WallyComposerContext.Provider value={value}>{children}</WallyComposerContext.Provider>;

/** The panel's composer, inside `WallyAssistant` slots or a `WallyComposerProvider`. */
export const useWallyComposerContext = (): WallyComposer => {
  const composer = useContext(WallyComposerContext);
  if (!composer) {
    throw new Error(
      'useWallyComposerContext must be used inside WallyAssistant or WallyComposerProvider',
    );
  }
  return composer;
};
