import { type ChatLabels, DEFAULT_CHAT_LABELS } from '../model/labels';

/** The panel's labels: yours over `DEFAULT_CHAT_LABELS`, so a custom layout gets the same defaults. */
export const useChatLabels = (labels?: Partial<ChatLabels>): ChatLabels => ({
  ...DEFAULT_CHAT_LABELS,
  ...labels,
});
