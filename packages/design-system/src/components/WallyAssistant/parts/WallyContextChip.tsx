import type { FC } from 'react';

import { Quote } from '../../../icons';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { Badge, type BadgeProps } from '../../Badge';
import { TagClose } from '../../Tag';
import { withItemAttributes } from '../lib/withItemAttributes';
import type { ChatContextItem } from '../model/model';
import type { ChatViewConfig } from '../views/ChatViewContext';
import { resolveIcon } from '../views/stepIcons';

export type WallyContextChipProps = Omit<BadgeProps, 'children' | 'type' | 'color'> & {
  index: number;
  item: ChatContextItem;
  icons?: ChatViewConfig['icons'];
  /** Remove button's accessible name, e.g. `labels.removeContext(item.label)`. */
  label: string;
  /** Absent → the chip is not removable. */
  onRemove?: (item: ChatContextItem) => void;
};

/** A context chip in the input bar. Root props land on the `Badge`; the item's `attributes` land on
 *  its remove button. */
export const WallyContextChip: FC<WallyContextChipProps> = ({
  index,
  item,
  icons,
  label,
  onRemove,
  'data-testid': testIdProp,
  ...props
}) => {
  const chipId = useTestId(`context-${index}`, testIdProp);
  return (
    <Badge {...props} type='secondary' color='blue' data-testid={chipId}>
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
