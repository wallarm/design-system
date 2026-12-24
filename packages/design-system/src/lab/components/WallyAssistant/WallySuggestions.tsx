// components/WallyAssistant/parts/WallySuggestions.tsx on the lab twins: only the import lines change.
import type { FC } from 'react';

import { withItemAttributes } from '../../../components/WallyAssistant/lib/withItemAttributes';
import type { ChatSuggestionItem } from '../../../components/WallyAssistant/model/model';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import {
  ChatSuggestion,
  ChatSuggestions,
  type ChatSuggestionsPlacement,
  type ChatSuggestionsProps,
} from '../Chat';

export interface WallySuggestionsProps extends Omit<ChatSuggestionsProps, 'children' | 'onSelect'> {
  items: readonly ChatSuggestionItem[];
  placement: ChatSuggestionsPlacement;
  /** Group label (`ChatLabels.suggestions`). */
  label: string;
  /** Disables every pill. */
  disabled?: boolean;
  onSelect: (item: ChatSuggestionItem) => void;
}

const Pill: FC<{
  index: number;
  item: ChatSuggestionItem;
  disabled?: boolean;
  onSelect: () => void;
}> = ({ index, item, disabled, onSelect }) => (
  <ChatSuggestion
    {...withItemAttributes(item.attributes, {
      'data-testid': useTestId(`suggestion-${index}`),
      disabled,
    })}
    onClick={onSelect}
  >
    {item.label}
  </ChatSuggestion>
);

/** The suggestion pills. Root props land on `ChatSuggestions`; each item's `attributes` land on its
 *  pill `<button>`. Renders nothing for no items. */
export const WallySuggestions: FC<WallySuggestionsProps> = ({
  items,
  disabled,
  onSelect,
  'data-testid': testIdProp,
  ...props
}) => {
  // Pills derive from the root's test id when given, else from the enclosing cascade.
  const testId = useTestId(undefined, testIdProp);
  return items.length ? (
    <ChatSuggestions {...props} data-testid={testIdProp}>
      <TestIdProvider value={testId}>
        {items.map((s, i) => (
          <Pill key={s.id} index={i} item={s} disabled={disabled} onSelect={() => onSelect(s)} />
        ))}
      </TestIdProvider>
    </ChatSuggestions>
  ) : null;
};

WallySuggestions.displayName = 'WallySuggestions';
