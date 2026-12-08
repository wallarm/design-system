import type { FC } from 'react';
import { useTestId } from '../../../utils/testId';
import { ChatSuggestion, ChatSuggestions, type ChatSuggestionsPlacement } from '../../Chat';
import { withItemAttributes } from '../model/itemAttributes';
import type { ChatSuggestionItem } from '../model/model';

export interface WallySuggestionsProps {
  items: readonly ChatSuggestionItem[];
  placement: ChatSuggestionsPlacement;
  /** Group label (`ChatLabels.suggestions`). */
  label: string;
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

/** The suggestion pills; each item's `attributes` land on its `<button>`. Renders nothing for no items. */
export const WallySuggestions: FC<WallySuggestionsProps> = ({
  items,
  placement,
  label,
  disabled,
  onSelect,
}) =>
  items.length ? (
    <ChatSuggestions placement={placement} label={label}>
      {items.map((s, i) => (
        <Pill key={s.id} index={i} item={s} disabled={disabled} onSelect={() => onSelect(s)} />
      ))}
    </ChatSuggestions>
  ) : null;

WallySuggestions.displayName = 'WallySuggestions';
