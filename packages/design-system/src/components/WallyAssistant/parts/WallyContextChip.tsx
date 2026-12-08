import type { FC } from 'react';
import { Quote } from '../../../icons';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { Badge } from '../../Badge';
import { TagClose } from '../../Tag';
import { withItemAttributes } from '../model/itemAttributes';
import type { ChatContextItem } from '../model/model';
import type { ChatViewConfig } from '../views/ChatViewContext';
import { resolveIcon } from '../views/stepIcons';

export interface WallyContextChipProps {
  index: number;
  item: ChatContextItem;
  icons?: ChatViewConfig['icons'];
  /** Remove button's accessible name, e.g. `labels.removeContext(item.label)`. */
  label: string;
  /** Absent → the chip is not removable. */
  onRemove?: (item: ChatContextItem) => void;
}

/** A context chip in the input bar; the item's `attributes` land on its remove button. */
export const WallyContextChip: FC<WallyContextChipProps> = ({
  index,
  item,
  icons,
  label,
  onRemove,
}) => {
  const chipId = useTestId(`context-${index}`);
  return (
    <Badge type='secondary' color='blue' data-testid={chipId}>
      {resolveIcon(item.icon, icons, <Quote />)}
      {item.label}
      {item.removable !== false && onRemove && (
        <TestIdProvider value={chipId}>
          <TagClose
            {...withItemAttributes(item.attributes, {
              // DS-owned: TagClose derives its own `--close` test id; never consumer-disabled.
              'data-testid': undefined,
              disabled: undefined,
              'aria-label': label,
              className: 'rounded-4 focus-visible:ring-3 focus-visible:ring-focus-primary',
            })}
            onClick={() => onRemove(item)}
          />
        </TestIdProvider>
      )}
    </Badge>
  );
};

WallyContextChip.displayName = 'WallyContextChip';
